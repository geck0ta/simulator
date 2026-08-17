import { exportCharts, exportCSV, exportPDF } from "../utils/export.js";
import { setScenario } from "../ambient.js";

let flightCharts = [];
let mcChart = null;

const chartColor = (i) => ["#00a8d6", "#456fe8", "#00a86b"][i % 3];

const animateCountUp = (el, to, duration = 1500) => {
  const target = Number.isFinite(to) ? to : 0;
  if (!Number.isFinite(to)) { el.textContent = "0"; return; }
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = (target * eased).toFixed(1);
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const registerAnnotation = () => {
  const plugin = (typeof window !== "undefined") && (window.ChartAnnotation ?? window.chartjsPluginAnnotation);
  if (plugin && window.Chart && !window.__annotationRegistered) { window.Chart.register(plugin); window.__annotationRegistered = true; }
};

const trailPlugin = {
  id: "trail",
  afterDraw(chart) {
    const meta = chart._metasets?.[0];
    if (!meta) return;
    const drawn = meta._dataset?.data?.length ?? 0;
    const total = chart.data.datasets[0].data.length;
    if (total < 3 || drawn >= total) return;
    const { ctx } = chart;
    const sx = chart.scales.x, sy = chart.scales.y;
    if (!sx || !sy) return;
    const head = meta._dataset.data[drawn - 1];
    if (head === undefined) return;
    const hx = sx.getPixelForValue(drawn - 1), hy = sy.getPixelForValue(head);
    const color = chart.data.datasets[0].borderColor;
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const idx = Math.max(0, drawn - 1 - Math.ceil(t * 4));
      const p = meta._dataset.data[idx];
      if (p === undefined) continue;
      const px = hx + (sx.getPixelForValue(idx) - hx) * 0.7;
      const py = hy + (sy.getPixelForValue(p) - hy) * 0.7;
      const r = (1 - t) * 2.2 * (drawn / total);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.35 * (drawn / total);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 6.3); ctx.fill();
      ctx.restore();
    }
  },
};

const renderMonteCarloResult = (resultDiv, mc) => {
  const dist = Array.isArray(mc.apogeeDistribution) ? mc.apogeeDistribution : [];
  if (dist.length === 0) { resultDiv.textContent = "Monte Carlo returned no data."; return; }
  const histogramBins = 30;
  const min = Math.min(...dist);
  const max = Math.max(...dist);
  const binSize = (max - min) / histogramBins || 1;
  const bins = Array(histogramBins).fill(0);
  dist.forEach(v => { const idx = Math.min(histogramBins - 1, Math.max(0, Math.floor((v - min) / binSize))); bins[idx]++; });
  resultDiv.innerHTML = `<div class="mc-stats"><div>Mean: <strong>${mc.mean.toFixed(1)} m</strong></div><div>Std Dev: <strong>${mc.stdDev.toFixed(1)} m</strong></div><div>P10 / P50 / P90: <strong>${mc.p10.toFixed(1)} / ${mc.p50.toFixed(1)} / ${mc.p90.toFixed(1)} m</strong></div><div class="badge-large">${mc.successRate.toFixed(1)}% success rate</div></div><canvas id="mcChart" height="200"></canvas>`;
  const ctx = resultDiv.querySelector("#mcChart").getContext("2d");
  if (mcChart) mcChart.destroy();
  mcChart = new Chart(ctx, {
    type: "bar",
    data: { labels: bins.map((_, i) => (min + i * binSize).toFixed(0)), datasets: [{ label: "Frequency", data: bins, backgroundColor: "rgba(0,168,214,.75)" }] },
    options: { animation: false, scales: { x: { grid: { color: "#1e293b14" }, ticks: { color: "#5d6874" }, title: { display: true, text: "Apogee (m)", color: "#111820" } }, y: { grid: { color: "#1e293b14" }, ticks: { color: "#5d6874" }, title: { display: true, text: "Count", color: "#111820" } } }, plugins: { legend: { display: false } } },
  });
};


export function renderDebrief() {
  const root = document.getElementById("phase-debrief");
  const m = window.missionState.params.mission ?? {};
  const r = window.missionState.results ?? { metrics: {}, events: {} };
  registerAnnotation();
  if (!window.__trailRegistered) { Chart.register(trailPlugin); window.__trailRegistered = true; }
  const metrics = r.metrics ?? {};
  if (flightCharts.length) { flightCharts.forEach(c => c.destroy()); flightCharts = []; }
  if (mcChart) { mcChart.destroy(); mcChart = null; }

  root.innerHTML = `<div class="debrief-top"><div style="display:flex;align-items:center;justify-content:space-between"><h1 style="margin:0">MISSION DEBRIEF</h1><div class="actions"><button id="iterate" class="button-secondary">ITERATE DESIGN</button><button id="newMission" class="button-secondary">NEW MISSION</button></div></div></div><div class="grid metrics-grid"><div class="card"><h2>Apogee</h2><span class="metric" id="mApogee">0</span> m</div><div class="card"><h2>Max velocity</h2><span class="metric" id="mVelocity">0</span> m/s</div><div class="card"><h2>Landing velocity</h2><span class="metric" id="mLanding">0</span> m/s</div><div class="card"><h2>Flight time</h2><span class="metric" id="mFlightTime">0</span> s</div></div><div class="debrief-stats"><div class="card"><h2>Mission status</h2><p>Target: ${(m.targetApogee ?? 0)} m — Achieved: <span id="mApogeeFinal">${(metrics.apogee ?? 0)}</span> m</p><p id="missionResult"></p><p>Recovery: <span id="recoveryStatus"></span></p>${(metrics.apogee ?? 0) < (m.targetApogee ?? 0) ? `<p>${((m.targetApogee ?? 0) - (metrics.apogee ?? 0)).toFixed(1)} m short of target</p>` : ""}</div><div class="card mc-card"><h2>Monte Carlo Simulation</h2><p id="mcStatus">Run 500 simulations with parameter variations to analyze uncertainty.</p><div id="mcResult"></div><button id="runMC">Run Monte Carlo (500 sims)</button></div></div>`;

  animateCountUp(root.querySelector("#mApogee"), metrics.apogee);
  animateCountUp(root.querySelector("#mVelocity"), metrics.maxVelocity);
  animateCountUp(root.querySelector("#mLanding"), metrics.landingVelocity);
  animateCountUp(root.querySelector("#mFlightTime"), metrics.flightTime);

  const result = metrics.apogee >= m.targetApogee * 0.9 && metrics.apogee <= m.targetApogee * 1.1 ? "MISSION SUCCESS" : "MISSION FAILED";
  setScenario(result === "MISSION SUCCESS" ? "debriefOk" : "debriefFail");
  document.getElementById("missionResult").innerHTML = `<span class="mission-badge ${result === "MISSION SUCCESS" ? "ok" : "error"}">${result}</span>`;
  document.getElementById("recoveryStatus").innerHTML = `<span class="mission-badge ${r.events.chuteDeployment ? "ok" : "error"}">${r.events.chuteDeployment ? "DEPLOYED" : "NOT DEPLOYED"}</span>`;

  const chartLabel = ["Altitude (m)", "Velocity (m/s)", "Acceleration (m/s²)"];
  const ctxs = ["altitudeData", "velocityData", "accelerationData"].map((k, i) => {
    root.insertAdjacentHTML("beforeend", `<canvas id="chart${i}" height="150"></canvas>`);
    const ctx = document.getElementById(`chart${i}`).getContext("2d");
    const data = r[k] ?? [];
    const chart = new Chart(ctx, { type: "line", data: { labels: (r.timeData ?? []).map(t => Math.round(t)), datasets: [{ label: chartLabel[i], data, borderColor: chartColor(i), backgroundColor: chartColor(i) + "22", borderWidth: 2.5, pointRadius: 0, tension: .35, fill: true }] }, options: { animation: { duration: 3000, easing: "easeOutQuart" }, scales: { x: { grid: { color: "#1e293b14" }, ticks: { color: "#5d6874", callback: (v) => Number.isInteger(v) ? String(v) : "" } }, y: { grid: { color: "#1e293b14" }, ticks: { color: "#5d6874" } } }, plugins: { legend: { labels: { color: "#111820" } } } } });
    flightCharts.push(chart); return chart;
  });

  const annLabel = { burnout: "BURNOUT", apogee: "APOGEE", chuteDeployment: "CHUTE", touchdown: "LAND" };
  ["burnout", "apogee", "chuteDeployment", "touchdown"].forEach(name => { if (r.events[name]) { const label = annLabel[name]; flightCharts.forEach(chart => { if (!chart.canvas || !chart.ctx) return; if (!chart.options.plugins) chart.options.plugins = {}; if (!chart.options.plugins.annotation) chart.options.plugins.annotation = { annotations: {} }; chart.options.plugins.annotation.annotations[name] = { type: "line", xMin: r.events[name].t, xMax: r.events[name].t, borderColor: "#087f68", borderWidth: 2, label: { content: label, display: true, color: "#064d48", backgroundColor: "rgba(244,246,248,.9)", borderWidth: .5 } }; chart.update("none"); }); } });

  root.querySelector("#iterate").onclick = () => window.showPhase("builder");
  root.querySelector("#newMission").onclick = () => { window.missionState = { phase: "briefing", params: {}, results: null }; window.showPhase("briefing"); };
  root.insertAdjacentHTML("beforeend", `<div class="action-group"><span class="group-label">Export</span><button id="exportCharts" class="button-secondary">Export charts (PNG)</button><button id="exportCsv" class="button-secondary">Export CSV</button><button id="exportPdf" class="button-secondary">Export technical report (PDF)</button></div>`);
  root.querySelector("#exportCharts").onclick = () => exportCharts(flightCharts, m.name ?? "mission");
  root.querySelector("#exportCsv").onclick = () => exportCSV(r, window.missionState.params, m.name ?? "mission");
  root.querySelector("#exportPdf").onclick = () => exportPDF(window.missionState, m.name ?? "mission");
  root.insertAdjacentHTML("beforeend", `<div class="action-group"><span class="group-label">Design comparison</span><button id="saveCompare" class="button-accent">SAVE & COMPARE</button><button id="compareDesigns" class="button-secondary">COMPARE DESIGNS</button></div>`);
  root.querySelector("#saveCompare").onclick = () => {
    const timestamp = Date.now();
    const downsample = (arr, factor = 10) => (arr ?? []).filter((_, i) => i % factor === 0);
    const snapshot = { missionName: m.name, timestamp, params: window.missionState.params, results: { ...r, timeData: downsample(r.timeData), altitudeData: downsample(r.altitudeData), velocityData: downsample(r.velocityData), accelerationData: downsample(r.accelerationData) } };
    try { localStorage.setItem(`design_${timestamp}`, JSON.stringify(snapshot)); } catch { alert("Storage full — could not save design."); return; }
    window.showPhase("compare");
  };
  root.querySelector("#compareDesigns").onclick = () => window.showPhase("compare");
  root.querySelector("#runMC").onclick = () => {
    const btn = root.querySelector("#runMC");
    const status = root.querySelector("#mcStatus");
    const resultDiv = root.querySelector("#mcResult");
    btn.disabled = true;
    status.innerHTML = `<span class="spinner"></span> Running 500 simulations...`;
    const worker = new Worker("./workers/montecarlo.worker.js", { type: "module" });
    worker.postMessage({ params: { ...window.missionState.params.rocket, targetApogee: m.targetApogee }, n: 500 });
    worker.onmessage = (e) => {
      const mc = e.data;
      status.textContent = "Monte Carlo complete.";
      btn.disabled = false;
      window.missionState.monteCarlo = mc;
      renderMonteCarloResult(resultDiv, mc);
      worker.terminate();
    };
  };
  if (window.missionState.monteCarlo) {
    const status = root.querySelector("#mcStatus");
    status.textContent = "Monte Carlo complete.";
    renderMonteCarloResult(root.querySelector("#mcResult"), window.missionState.monteCarlo);
  }
}
