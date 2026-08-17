const G = 9.81;
const DT_FINE = 0.01;
const DT_FAST = 0.1;

export const CD_CORRECTION = 1.08;

export const ENG_CURVES = {
  'Estes A8-3': [
    {t:0,thrust:0},{t:0.02,thrust:9.5},{t:0.05,thrust:12.3},
    {t:0.10,thrust:11.8},{t:0.15,thrust:11.2},{t:0.25,thrust:10.8},
    {t:0.35,thrust:10.1},{t:0.45,thrust:9.6},{t:0.50,thrust:0}
  ],
  'Estes B6-4': [
    {t:0,thrust:0},{t:0.02,thrust:13.4},{t:0.05,thrust:15.8},
    {t:0.10,thrust:14.2},{t:0.20,thrust:13.1},{t:0.50,thrust:12.4},
    {t:0.80,thrust:11.8},{t:0.90,thrust:11.2},{t:1.00,thrust:0}
  ],
  'Estes C6-5': [
    {t:0,thrust:0},{t:0.02,thrust:14.1},{t:0.05,thrust:17.2},
    {t:0.10,thrust:15.8},{t:0.30,thrust:14.6},{t:0.60,thrust:13.9},
    {t:0.90,thrust:13.1},{t:1.20,thrust:12.4},{t:1.70,thrust:0}
  ],
  'Estes D12-5': [
    {t:0,thrust:0},{t:0.02,thrust:22.1},{t:0.05,thrust:29.4},
    {t:0.10,thrust:27.8},{t:0.30,thrust:25.2},{t:0.70,thrust:23.8},
    {t:1.20,thrust:22.1},{t:1.50,thrust:20.4},{t:1.70,thrust:0}
  ],
  'AeroTech F24': [
    {t:0,thrust:0},{t:0.05,thrust:38.2},{t:0.10,thrust:42.1},
    {t:0.20,thrust:39.8},{t:0.50,thrust:36.4},{t:1.00,thrust:33.2},
    {t:1.50,thrust:30.8},{t:2.00,thrust:28.1},{t:2.50,thrust:0}
  ]
};

export const motorLibrary = {
  estesA8: { name: "Estes A8-3", thrust: 8, thrustCurve: ENG_CURVES["Estes A8-3"], burnTime: 0.5, totalImpulse: 4.970, propellantMass: 0.004 },
  estesB6: { name: "Estes B6-4", thrustCurve: ENG_CURVES["Estes B6-4"], burnTime: 1.0, totalImpulse: 11.852, propellantMass: 0.01 },
  estesC6: { name: "Estes C6-5", thrustCurve: ENG_CURVES["Estes C6-5"], burnTime: 1.7, totalImpulse: 19.726, propellantMass: 0.012 },
  estesD12: { name: "Estes D12-5", thrustCurve: ENG_CURVES["Estes D12-5"], burnTime: 1.7, totalImpulse: 37.413, propellantMass: 0.018 },
  aerotechF24: { name: "AeroTech F24", thrustCurve: ENG_CURVES["AeroTech F24"], burnTime: 2.5, totalImpulse: 73.638, propellantMass: 0.035 }
};

export function parseDotEng(text) {
  const curve = [];
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(";")) continue;
    if (!/^-?\d/.test(trimmed)) continue;
    const [t, thrust] = trimmed.split(/\s+/).map(Number);
    if (Number.isFinite(t) && Number.isFinite(thrust)) curve.push({ t, thrust });
  }
  return curve;
}

export function getThrustAtTime(t, curve) {
  if (!curve || curve.length === 0 || t < curve[0].t || t >= curve[curve.length - 1].t) return 0;
  for (let i = 0; i < curve.length - 1; i++) {
    const p1 = curve[i], p2 = curve[i + 1];
    if (t >= p1.t && t < p2.t) {
      const frac = (t - p1.t) / (p2.t - p1.t);
      return p1.thrust + (p2.thrust - p1.thrust) * frac;
    }
  }
  return 0;
}

const getThrust = (params, time) => {
  if (params.thrustCurve && params.thrustCurve.length > 0) {
    return getThrustAtTime(time, params.thrustCurve);
  }
  return time <= (params.burnTime ?? 0) ? params.thrust ?? 0 : 0;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const areaFromDiameter = (diameter) => Math.PI * Math.pow(diameter / 2, 2);
const roundMetric = (value) => Number(value.toFixed(2));

export function airDensity(altitudeM) {
  const T0 = 288.15;
  const L  = 0.0065;
  const P0 = 101325;
  const R  = 287.05;
  const g0 = 9.81;
  const T = T0 - L * altitudeM;
  const P = P0 * Math.pow(T / T0, g0 / (L * R));
  return P / (R * T);
}

const getMass = (params, time) => {
  const dryMass = params.dryMass ?? 0;
  const propellantMass = params.propellantMass ?? 0;
  const burnTime = Math.max(params.burnTime ?? 0, 0.001);
  if (time >= burnTime) return dryMass;
  const fraction = 1 - time / burnTime;
  return dryMass + propellantMass * clamp(fraction, 0, 1);
};

const getState = (params, time) => {
  const burnTime = params.burnTime ?? 0;
  const chuteDeployTime = params.chuteDeployTime;
  const bodyArea = areaFromDiameter(params.diameter ?? 0);
  const chuteArea = params.chuteArea ?? bodyArea;
  const useChute = chuteDeployTime != null && time >= chuteDeployTime;
  return {
    thrust: getThrust(params, time),
    Cd: useChute ? params.CdChute ?? params.Cd ?? 0.45 : params.Cd ?? 0.45,
    area: useChute ? chuteArea : bodyArea,
    mass: getMass(params, time),
  };
};

export function validateParams(params) {
  const errors = [];
  const check = (name, value, min) => { if (!Number.isFinite(value) || value <= min) errors.push(`${name} harus > ${min}`); };
  check("thrust", params.thrust, 0);
  check("burnTime", params.burnTime, 0);
  check("dryMass", params.dryMass, 0);
  check("diameter", params.diameter, 0);
  check("Cd", params.Cd, 0);
  return errors;
}

const sanitizeParams = (params) => {
  const clean = { ...params };
  Object.keys(clean).forEach(k => { if (typeof clean[k] === "number" && !Number.isFinite(clean[k])) clean[k] = 0; });
  return clean;
};

const stepSimulation = (params, dt) => {
  params = sanitizeParams(params);
  if ((params.dryMass ?? 0) + (params.propellantMass ?? 0) <= 0) return { timeData: [0], altitudeData: [0], velocityData: [0], accelerationData: [0], events: { burnout: null, apogee: null, chuteDeployment: null, touchdown: null }, metrics: { apogee: 0, maxVelocity: 0, landingVelocity: 0, flightTime: 0 } };
  const timeData = [0];
  const altitudeData = [0];
  const velocityData = [0];
  const accelerationData = [0];
  const events = { burnout: null, apogee: null, chuteDeployment: null, touchdown: null };

  let t = 0;
  let alt = 0;
  let vel = 0;
  let maxVelocity = 0;
  let apogeeCaptured = false;
  let chuteDeployTime = null;
  let landingVelocity = 0;

  while (t < 1200) {
    const state = getState({ ...params, chuteDeployTime }, t);
    const drag = 0.5 * airDensity(alt) * vel * vel * (state.Cd * CD_CORRECTION) * state.area * Math.sign(vel);
    const weight = state.mass * G;
    const netForce = state.thrust - drag - weight;
    const mass = Math.max(state.mass, 0.001);
    const acc = netForce / mass;

    if (!events.burnout && t >= (params.burnTime ?? 0)) {
      events.burnout = { t: roundMetric(t), alt: roundMetric(alt), vel: roundMetric(vel) };
    }

    maxVelocity = Math.max(maxVelocity, Math.abs(vel));

    const nextVel = vel + acc * dt;
    const nextAlt = alt + nextVel * dt;
    const nextT = t + dt;

    timeData.push(roundMetric(nextT));
    altitudeData.push(roundMetric(Math.max(nextAlt, 0)));
    velocityData.push(roundMetric(nextVel));
    accelerationData.push(roundMetric(acc));

    if (!apogeeCaptured && vel > 0 && nextVel <= 0) {
      apogeeCaptured = true;
      events.apogee = { t: roundMetric(nextT), alt: roundMetric(nextAlt), vel: roundMetric(nextVel) };
      chuteDeployTime = nextT + (params.chuteDelay ?? 0);
    }

    if (apogeeCaptured && !events.chuteDeployment && chuteDeployTime != null && nextT >= chuteDeployTime) {
      events.chuteDeployment = { t: roundMetric(nextT), alt: roundMetric(nextAlt), vel: roundMetric(nextVel) };
    }

    t = nextT;
    alt = nextAlt;
    vel = nextVel;

    if (apogeeCaptured && alt <= 0 && t > 0.2) {
      landingVelocity = vel;
      events.touchdown = { t: roundMetric(t), alt: 0, vel: roundMetric(landingVelocity) };
      altitudeData[altitudeData.length - 1] = 0;
      break;
    }
  }

  const metrics = {
    apogee: roundMetric(altitudeData.reduce((max, value) => Math.max(max, value), 0)),
    maxVelocity: roundMetric(maxVelocity),
    landingVelocity: roundMetric(landingVelocity),
    flightTime: roundMetric(timeData[timeData.length - 1] ?? 0),
  };

  return { timeData, altitudeData, velocityData, accelerationData, events, metrics };
};

export function runSimulation(params) {
  return stepSimulation(params, DT_FINE);
}

export function estimateApogee(params) {
  return stepSimulation(params, DT_FINE);
}

export function randomNormal(mean = 0, std = 1) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return mean + z * std;
}

export function runMonteCarlo(params, n = 500) {
  const apogeeDistribution = [];
  for (let i = 0; i < n; i++) {
    const varied = {
      ...params,
      thrust: params.thrust * (1 + randomNormal(0, 0.05)),
      Cd: params.Cd * (1 + randomNormal(0, 0.1)),
      propellantMass: params.propellantMass * (1 + randomNormal(0, 0.03)),
      chuteDelay: Math.max(0, params.chuteDelay + randomNormal(0, 0.2)),
    };
    apogeeDistribution.push(stepSimulation(varied, DT_FINE).metrics.apogee);
  }
  apogeeDistribution.sort((a, b) => a - b);
  const mean = apogeeDistribution.reduce((s, v) => s + v, 0) / n;
  const stdDev = Math.sqrt(apogeeDistribution.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / n);
  const percentile = (p) => apogeeDistribution[Math.min(n - 1, Math.max(0, Math.round((p / 100) * (n - 1))))];
  const target = params.targetApogee;
  const successRate = target > 0
    ? (apogeeDistribution.filter(v => v >= target * 0.9 && v <= target * 1.1).length / n) * 100
    : 0;
  return {
    apogeeDistribution,
    mean,
    stdDev,
    p10: percentile(10),
    p50: percentile(50),
    p90: percentile(90),
    successRate,
  };
}
