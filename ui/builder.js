import { estimateApogee, motorLibrary, ENG_CURVES } from "../physics/simulation.js";
import { setSky, addSpark } from "../ambient.js";

const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const defaults = { thrust: 100, burnTime: 1.5, propellantMass: 0.05, dryMass: 0.12, diameter: 0.038, Cd: 0.45, chuteDiameter: 30, CdChute: 1.2, chuteDelay: 0 };
const presets = {
  nominal300: { thrust: 20, burnTime: 0.6, propellantMass: 0.011, dryMass: 0.098, diameter: 0.038, Cd: 0.34, chuteDiameter: 30, CdChute: 1.2, chuteDelay: 0 },
  safeRecovery: { thrust: 20, burnTime: 0.6, propellantMass: 0.011, dryMass: 0.098, diameter: 0.038, Cd: 0.34, chuteDiameter: 40, CdChute: 1.5, chuteDelay: 0 },
  highApogee: { thrust: 30, burnTime: 1.2, propellantMass: 0.025, dryMass: 0.1, diameter: 0.038, Cd: 0.34, chuteDiameter: 30, CdChute: 1.2, chuteDelay: 0 }
};

const paramDefs = [
  { id: "thrust", label: "Thrust", unit: "N", min: 10, max: 500, step: 1, scale: 1, angle: 0 },
  { id: "burnTime", label: "Burn", unit: "s", min: 0.5, max: 5, step: 0.1, scale: 1, angle: 40 },
  { id: "propellantMass", label: "Propellant", unit: "g", min: 5, max: 50, step: 1, scale: 1000, angle: 80 },
  { id: "dryMass", label: "Dry mass", unit: "g", min: 50, max: 300, step: 1, scale: 1000, angle: 120 },
  { id: "diameter", label: "Diameter", unit: "mm", min: 20, max: 80, step: 1, scale: 1000, angle: 160 },
  { id: "Cd", label: "Cd", unit: "", min: 0.3, max: 0.8, step: 0.01, scale: 1, angle: 200 },
  { id: "chuteDiameter", label: "Chute Ø", unit: "cm", min: 20, max: 60, step: 1, scale: 1, angle: 240 },
  { id: "CdChute", label: "Chute Cd", unit: "", min: 0.7, max: 1.5, step: 0.05, scale: 1, angle: 280 },
  { id: "chuteDelay", label: "Delay", unit: "s", min: 0, max: 3, step: 0.1, scale: 1, angle: 320 }
];

const buildParams = (values, thrustCurve) => ({
  thrust: values.thrust,
  burnTime: values.burnTime,
  propellantMass: values.propellantMass / 1000,
  dryMass: values.dryMass / 1000,
  diameter: values.diameter / 1000,
  Cd: values.Cd,
  chuteArea: Math.PI * Math.pow(values.chuteDiameter / 100 / 2, 2),
  chuteDiameter: values.chuteDiameter,
  CdChute: values.CdChute,
  chuteDelay: values.chuteDelay,
  ...(thrustCurve ? { thrustCurve } : {})
});

export function renderBuilder() {
  const root = document.getElementById("phase-builder");
  const r = { ...defaults, ...presets.nominal300, ...(window.missionState.params.rocket ?? {}) };
  let thrustCurve = r.thrustCurve;
  const values = {
    thrust: r.thrust,
    burnTime: r.burnTime,
    propellantMass: r.propellantMass * 1000,
    dryMass: r.dryMass * 1000,
    diameter: r.diameter * 1000,
    Cd: r.Cd,
    chuteDiameter: r.chuteDiameter,
    CdChute: r.CdChute,
    chuteDelay: r.chuteDelay
  };

  root.innerHTML = `
    <div class="builder-toolbar">
      <select id="motorPreset"><option value="">Motor preset...</option><option value="estesA8">Estes A8-3</option><option value="estesB6">Estes B6-4</option><option value="estesC6">Estes C6-5</option><option value="estesD12">Estes D12-5</option><option value="aerotechF24">AeroTech F24</option></select>
      <select id="presetSelect"><option value="">Demo presets...</option><option value="nominal300">300m Nominal</option><option value="safeRecovery">Safe Recovery</option><option value="highApogee">High Apogee</option></select>
      <button id="saveDesign" class="button-accent">Save design</button>
      <button id="loadDesign">Load design</button>
      <select id="designSelect" hidden></select>
      <button id="resetDesign">Reset to defaults</button>
      <button id="goLibrary" class="button-secondary">Design Library</button>
    </div>
    <div id="saveForm" class="card builder-saveform" hidden><h2>Name your design</h2><input id="designName" type="text" placeholder="Design name"><div class="actions"><button id="confirmSave">Save</button><button id="cancelSave">Cancel</button></div></div>
    <h1>ROCKET BUILDER</h1>
    <div class="orbit-container">
      <canvas id="orbitCanvas" class="orbit-grid-canvas" width="340" height="340" aria-hidden="true"></canvas>
      <div class="orbit-ring" id="orbitRing">
        ${paramDefs.map(p => `
          <div class="orbit-node" data-id="${p.id}" data-angle="${p.angle}" style="--angle:${p.angle}deg">
            <div class="node-handle"></div>
            <div class="node-label">${p.label}</div>
            <div class="node-value" id="val-${p.id}">${values[p.id].toFixed(p.step < 1 ? 1 : 0)}</div>
            <div class="node-unit">${p.unit}</div>
          </div>
        `).join('')}
      </div>
      <div class="orbit-nucleus" id="nucleus">
        <div class="nucleus-label">APOGEE ESTIMATE</div>
        <div class="nucleus-value" id="nucleusApogee">0</div>
        <div class="nucleus-unit">m</div>
        <div class="nucleus-badge" id="targetStatus">—</div>
      </div>
    </div>
    <div class="builder-preview card">
      <h2>Trajectory + Rocket</h2>
      <canvas id="sparkline3d" class="sparkline-3d" width="640" height="240"></canvas>
      <div class="preview-metrics">
        <div class="metric-row"><span>Max velocity</span><b id="estVelocity" class="metric">0</b><span class="unit">m/s</span></div>
        <div class="metric-row"><span>Flight time</span><b id="estFlightTime" class="metric">0</b><span class="unit">s</span></div>
        <div class="metric-row"><span>Landing speed</span><b id="estLanding" class="metric">0</b><span class="unit">m/s</span></div>
      </div>
    </div>
    <div class="actions"><button id="goPrelaunch">PROCEED TO PRE-LAUNCH CHECK</button></div>`;

  const orbitRing = root.querySelector("#orbitRing");
  const nucleus = root.querySelector("#nucleus");
  const canvas = root.querySelector("#sparkline3d");
  const ctx = canvas.getContext("2d");
  const gridCanvas = root.querySelector("#orbitCanvas");
  const gctx = gridCanvas.getContext("2d");
  let dragging = null;

  const drawOrbitGrid = () => {
    const W = gridCanvas.width, H = gridCanvas.height;
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) / 2 - 12;
    gctx.clearRect(0, 0, W, H);
    gctx.save();
    gctx.translate(cx, cy);
    const radGrad = gctx.createRadialGradient(0, 0, 0, 0, 0, R);
    radGrad.addColorStop(0, "rgba(74,158,255,.12)");
    radGrad.addColorStop(1, "rgba(74,158,255,0)");
    gctx.fillStyle = radGrad;
    gctx.fillRect(-R, -R, R * 2, R * 2);
    gctx.strokeStyle = "rgba(74,158,255,.11)";
    gctx.lineWidth = 1.2;
    for (let i = 1; i <= 4; i++) {
      const r2 = (R / 4) * i;
      gctx.beginPath();
      gctx.arc(0, 0, r2, 0, 6.28);
      gctx.stroke();
    }
    gctx.strokeStyle = "rgba(74,158,255,.07)";
    for (let a = 0; a < 360; a += 30) {
      const rad = a * Math.PI / 180;
      gctx.beginPath();
      gctx.moveTo(0, 0);
      gctx.lineTo(Math.cos(rad) * R, Math.sin(rad) * R);
      gctx.stroke();
    }
    paramDefs.forEach(p => {
      const rad = p.angle * Math.PI / 180;
      gctx.strokeStyle = "rgba(74,158,255,.18)";
      gctx.lineWidth = 1.5;
      gctx.beginPath();
      gctx.moveTo(0, 0);
      gctx.lineTo(Math.cos(rad) * R, Math.sin(rad) * R);
      gctx.stroke();
    });
    if (!reduced()) {
      gctx.fillStyle = "rgba(240,240,238,.22)";
      for (let i = 0; i < 28; i++) {
        const x = (Math.random() - 0.5) * R * 2, y = (Math.random() - 0.5) * R * 2;
        if (x * x + y * y > R * R) continue;
        const s = Math.random() * 1.6 + 0.5;
        gctx.fillRect(x, y, s, s);
      }
    }
    gctx.restore();
  };

  const fitGrid = () => {
    const w = Math.round(orbitRing.getBoundingClientRect().width);
    gridCanvas.width = w;
    gridCanvas.height = w;
    drawOrbitGrid();
  };
  window.addEventListener("resize", fitGrid);
  fitGrid();

  const update = () => {
    const params = buildParams(values, thrustCurve);
    const est = estimateApogee(params);
    window.missionState.params.rocket = params;
    const target = window.missionState.params.mission?.targetApogee ?? 0;
    const low = target * 0.9, high = target * 1.1;
    const apogee = est.metrics?.apogee ?? 0;
    const status = target ? (apogee < low ? "TOO LOW" : apogee > high ? "TOO HIGH" : "NOMINAL") : "—";
    const statusClass = status === "NOMINAL" ? "ok" : status === "—" ? "" : "error";

    const prevStatus = nucleus.dataset.status;
    nucleus.dataset.status = status;

    setSky(status === "TOO HIGH" ? "red" : "normal");

    root.querySelector("#nucleusApogee").textContent = apogee.toFixed(1);
    root.querySelector("#estVelocity").textContent = (est.metrics?.maxVelocity ?? 0).toFixed(1);
    root.querySelector("#estFlightTime").textContent = (est.metrics?.flightTime ?? 0).toFixed(1);
    root.querySelector("#estLanding").textContent = Math.abs(est.metrics?.landingVelocity ?? 0).toFixed(1);
    root.querySelector("#targetBand").textContent = target ? `Target band: ${low.toFixed(0)} – ${high.toFixed(0)} m` : "";
    root.querySelector("#targetStatus").textContent = status;
    root.querySelector("#targetStatus").className = `nucleus-badge ${statusClass}`;

    if (!reduced() && prevStatus && prevStatus !== status && status !== "—") {
      const badge = root.querySelector("#targetStatus");
      badge.classList.remove("badge-bounce");
      void badge.offsetWidth;
      badge.classList.add("badge-bounce");
    }

    const glow = Math.min(1, apogee / 2000) * 0.52;
    nucleus.style.setProperty("--nucleus-glow", `0 0 ${14 + glow * 42}px rgba(74,158,255,${Math.min(1, glow)})`);

    if (!reduced() && prevStatus && status !== prevStatus && status !== "—") {
      orbitRing.classList.toggle("tilted", status === "TOO HIGH");
      orbitRing.classList.add("status-shift");
      orbitRing.querySelectorAll(".orbit-node").forEach((node, i) => {
        node.style.animation = "none";
        void node.offsetWidth;
        node.style.animation = `node-bounce .52s cubic-bezier(.2,.8,.2,1) ${i * 30}ms both`;
      });
      void orbitRing.offsetWidth;
      orbitRing.classList.remove("status-shift");
    }

    drawOrbitGrid();
    drawSparkline(est.altitudeData?.slice(0, 42) ?? [0]);
    drawCleanRocket();
  };

  const drawSparkline = (data) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    const max = Math.max(...data, 1);
    ctx.strokeStyle = "rgba(74,158,255,.18)";
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      const y = -canvas.height * 0.28 + g * 34;
      ctx.beginPath();
      ctx.moveTo(-canvas.width * 0.42, y);
      ctx.lineTo(canvas.width * 0.42, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#4a9eff";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    data.forEach((alt, i) => {
      const x = (i / Math.max(data.length - 1, 1) - 0.5) * canvas.width * 0.82;
      const y = -(alt / max) * (canvas.height * 0.54);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  };

  const drawCleanRocket = () => {
    ctx.save();
    ctx.translate(canvas.width * 0.14, canvas.height * 0.74);
    ctx.scale(0.92, 0.92);
    const noseLen = 16;
    ctx.fillStyle = "rgba(28,28,30,.82)";
    ctx.strokeStyle = "rgba(28,28,30,.9)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-6, noseLen);
    ctx.lineTo(-6, 42);
    ctx.lineTo(6, 42);
    ctx.lineTo(6, noseLen);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 42);
    ctx.lineTo(-16, 52);
    ctx.lineTo(16, 52);
    ctx.lineTo(6, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(74,158,255,.34)";
    ctx.fillRect(-6, 8, 12, 5);
    ctx.restore();
  };

  const updateNodeVisuals = () => {
    paramDefs.forEach(p => {
      const node = root.querySelector(`[data-id="${p.id}"]`);
      const val = values[p.id];
      const frac = (val - p.min) / (p.max - p.min);
      node.querySelector(".node-value").textContent = val.toFixed(p.step < 1 ? 1 : 0);
      node.style.setProperty("--intensity", frac.toFixed(2));
    });
  };

  orbitRing.addEventListener("pointerdown", (e) => {
    const node = e.target.closest(".orbit-node");
    if (!node) return;
    dragging = node.dataset.id;
    node.classList.add("dragging");
    e.preventDefault();
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const param = paramDefs.find(p => p.id === dragging);
    if (!param) return;
    const rect = orbitRing.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const range = param.max - param.min;
    const newVal = param.min + Math.max(0, Math.min(1, (dist - 80) / 180)) * range;
    values[dragging] = Math.round(newVal / param.step) * param.step;
    updateNodeVisuals();
    update();
  });

  window.addEventListener("pointerup", () => {
    if (dragging) {
      const node = root.querySelector(`[data-id="${dragging}"]`);
      if (node) node.classList.remove("dragging");
      dragging = null;
    }
  });

  root.querySelector("#motorPreset").onchange = () => {
    const m = motorLibrary[root.querySelector("#motorPreset").value];
    if (!m) return;
    thrustCurve = ENG_CURVES[m.name] ?? m.thrustCurve;
    const p = { ...defaults, ...m };
    ["thrust","burnTime","propellantMass","Cd","diameter","chuteDiameter","CdChute","chuteDelay"].forEach(k => {
      if (k === "propellantMass" || k === "dryMass" || k === "diameter") {
        if (k in p) values[k] = p[k] * 1000;
      } else if (k in p) { values[k] = p[k]; }
    });
    updateNodeVisuals();
    update();
    root.querySelector("#motorPreset").value = "";
  };

  root.querySelector("#presetSelect").onchange = () => {
    const p = presets[root.querySelector("#presetSelect").value];
    if (!p) return;
    Object.keys(p).forEach(k => {
      if (k in values) {
        if (k === "propellantMass" || k === "dryMass" || k === "diameter") values[k] = p[k] * 1000;
        else values[k] = p[k];
      }
    });
    updateNodeVisuals();
    update();
    root.querySelector("#presetSelect").value = "";
  };

  const refreshDesignSelect = () => {
    const select = root.querySelector("#designSelect");
    const designs = Object.keys(localStorage).filter(k => k.startsWith("rocket_"));
    select.innerHTML = `<option value="">Select design...</option>` + designs.map(k => `<option value="${k}">${k.replace("rocket_", "")}</option>`).join("");
    select.hidden = designs.length === 0;
  };

  root.querySelector("#saveDesign").onclick = () => { root.querySelector("#saveForm").hidden = false; root.querySelector("#designName").focus(); };
  root.querySelector("#cancelSave").onclick = () => { root.querySelector("#saveForm").hidden = true; root.querySelector("#designName").value = ""; };
  root.querySelector("#confirmSave").onclick = () => {
    const name = root.querySelector("#designName").value.trim();
    if (!name) return;
    update();
    localStorage.setItem(`rocket_${name}`, JSON.stringify({ name, params: buildParams(values, thrustCurve), timestamp: Date.now() }));
    root.querySelector("#saveForm").hidden = true;
    root.querySelector("#designName").value = "";
    refreshDesignSelect();
  };
  root.querySelector("#loadDesign").onclick = () => {
    const select = root.querySelector("#designSelect");
    if (!select.value) return;
    const saved = JSON.parse(localStorage.getItem(select.value));
    Object.keys(saved.params).forEach(k => {
      if (k === "propellantMass" || k === "dryMass" || k === "diameter") { values[k] = saved.params[k] * 1000; }
      else if (k in values) values[k] = saved.params[k];
    });
    if (saved.params.thrustCurve) thrustCurve = saved.params.thrustCurve;
    updateNodeVisuals();
    update();
  };
  root.querySelector("#designSelect").onchange = () => root.querySelector("#loadDesign").click();
  root.querySelector("#resetDesign").onclick = () => {
    Object.keys(defaults).forEach(k => {
      if (k === "propellantMass" || k === "dryMass" || k === "diameter") values[k] = defaults[k] * 1000;
      else if (k in values) values[k] = defaults[k];
    });
    thrustCurve = null;
    updateNodeVisuals();
    update();
  };
  root.querySelector("#goPrelaunch").onclick = () => { update(); window.showPhase("prelaunch"); };
  refreshDesignSelect();
  updateNodeVisuals();
  update();
}
