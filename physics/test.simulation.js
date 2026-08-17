import assert from "node:assert";
import { runSimulation, estimateApogee, runMonteCarlo, validateParams, motorLibrary, parseDotEng, getThrustAtTime, airDensity, CD_CORRECTION, ENG_CURVES } from "./simulation.js";

const validParams = { thrust: 20, burnTime: 0.6, propellantMass: 0.011, dryMass: 0.098, diameter: 0.038, Cd: 0.34, chuteArea: Math.PI * 0.15 ** 2, CdChute: 1.2, chuteDelay: 0 };

const sim = runSimulation(validParams);
assert.ok(sim.metrics.apogee > 0, "apogee > 0");
assert.ok(sim.metrics.maxVelocity > 0, "maxVelocity > 0");
assert.ok(sim.metrics.flightTime > 0, "flightTime > 0");
assert.ok(sim.metrics.landingVelocity < 0, "landingVelocity < 0 (descends)");
assert.strictEqual(sim.metrics.apogee, runSimulation(validParams).metrics.apogee, "deterministic");

const invalid = runSimulation({});
assert.strictEqual(invalid.metrics.apogee, 0, "empty params → apogee 0");

assert.deepStrictEqual(validateParams({}), ["thrust harus > 0", "burnTime harus > 0", "dryMass harus > 0", "diameter harus > 0", "Cd harus > 0"], "validateParams errors");
assert.strictEqual(validateParams(validParams).length, 0, "valid params no errors");

const est = estimateApogee(validParams);
assert.strictEqual(est.metrics.apogee, sim.metrics.apogee, "estimate == full sim");
assert.ok(Array.isArray(est.altitudeData) && est.altitudeData.length > 1, "estimate returns altitude series");

const mc = runMonteCarlo({ ...validParams, targetApogee: 300 }, 100);
assert.strictEqual(mc.apogeeDistribution.length, 100, "MC n=100");
assert.ok(mc.p10 < mc.p50 && mc.p50 < mc.p90, "p10 < p50 < p90");
assert.ok(mc.mean > 0 && mc.stdDev >= 0, "mean/stdDev sane");
assert.ok(mc.successRate >= 0 && mc.successRate <= 100, "successRate in range");

for (const [key, motor] of Object.entries(motorLibrary)) {
  const curve = motor.thrustCurve;
  const impulse = curve.reduce((sum, p, i) => i ? sum + (curve[i - 1].thrust + p.thrust) * (p.t - curve[i - 1].t) / 2 : sum, 0);
  const tolerance = motor.totalImpulse * 0.15;
  assert.ok(Math.abs(impulse - motor.totalImpulse) <= tolerance, `${key} impulse ${impulse.toFixed(2)} ~ ${motor.totalImpulse} (±15%)`);
  const motorSim = runSimulation({ ...motor, dryMass: 0.098, diameter: 0.038, Cd: 0.34, chuteArea: Math.PI * 0.15 ** 2, CdChute: 1.2, chuteDelay: 0 });
  assert.ok(motorSim.metrics.apogee > 0, `${key} apogee > 0`);
}

const chuteBig = runSimulation({ ...validParams, chuteArea: Math.PI * 0.4 ** 2, CdChute: 1.5 });
const chuteSmall = runSimulation({ ...validParams, chuteArea: Math.PI * 0.05 ** 2, CdChute: 0.7 });
assert.ok(Math.abs(chuteBig.metrics.landingVelocity) < Math.abs(chuteSmall.metrics.landingVelocity), "bigger chute → slower landing");

assert.strictEqual(CD_CORRECTION, 1.08, "CD_CORRECTION is 1.08");

const engText = "; comment line\nMy Motor 100 1.0 5.0 MM\n0 0\n0.1 10\n0.2 0\n\n; trailing\n0.30 5\n";
const parsed = parseDotEng(engText);
assert.deepStrictEqual(parsed, [{t:0,thrust:0},{t:0.1,thrust:10},{t:0.2,thrust:0},{t:0.30,thrust:5}], "parseDotEng skips comments/blank/header");
assert.deepStrictEqual(parseDotEng(""), [], "parseDotEng empty string");
assert.deepStrictEqual(parseDotEng("; only comment\n"), [], "parseDotEng comment only");

assert.strictEqual(getThrustAtTime(0, []), 0, "getThrustAtTime empty curve → 0");
assert.strictEqual(getThrustAtTime(-1, ENG_CURVES["Estes A8-3"]), 0, "getThrustAtTime before first point → 0");
assert.strictEqual(getThrustAtTime(0.5, ENG_CURVES["Estes A8-3"]), 0, "getThrustAtTime at/after last point → 0");
const expectedInterp = 9.5 + (12.3 - 9.5) * (0.035 - 0.02) / (0.05 - 0.02);
assert.ok(Math.abs(getThrustAtTime(0.035, ENG_CURVES["Estes A8-3"]) - expectedInterp) < 1e-9, "getThrustAtTime interpolates");
const midThrust = getThrustAtTime(0.035, ENG_CURVES["Estes A8-3"]);
assert.ok(midThrust > 0 && midThrust < 15, "getThrustAtTime midpoint value sane");

assert.ok(Math.abs(airDensity(0) - 1.225) < 0.01, "airDensity ~1.225 at sea level");
assert.ok(airDensity(11000) < 0.5, "airDensity decreases with altitude");
assert.ok(airDensity(5000) > airDensity(10000), "airDensity monotonic decreasing");
assert.ok(airDensity(0) > 0 && airDensity(8000) > 0, "airDensity positive in range");

const curveSim = runSimulation({ ...validParams, thrustCurve: ENG_CURVES["Estes A8-3"] });
assert.ok(curveSim.metrics.apogee > 0, "curve-driven sim apogee > 0");
assert.strictEqual(curveSim.metrics.apogee, runSimulation({ ...validParams, thrustCurve: ENG_CURVES["Estes A8-3"] }).metrics.apogee, "curve sim deterministic");
assert.ok(curveSim.timeData.length > 2, "curve sim produces trajectory");

const noCurveSim = runSimulation(validParams);
assert.notStrictEqual(curveSim.metrics.apogee, noCurveSim.metrics.apogee, "curve vs constant thrust differ");

assert.deepStrictEqual(parseDotEng("; only comment\n"), [], "parseDotEng comment only");

console.log("All physics tests passed.");
