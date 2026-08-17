import { runSimulation } from "../physics/simulation.js";
import { setWeather, setStorm, setLaunchState, trigger } from "../ambient.js";

const COLORS = { altitude: "#4a9eff", velocity: "#34c759", acceleration: "#ffd60a" };

let currentT = 0;
const playheadPlugin = {
  id: "playhead",
  afterDraw(chart) {
    if (!chart.scales?.x) return;
    const x = chart.scales.x.getPixelForValue(currentT);
    chart.ctx.save();
    chart.ctx.setLineDash([6, 4]);
    chart.ctx.strokeStyle = "rgba(28,28,30,.33)";
    chart.ctx.lineWidth = 1.5;
    chart.ctx.beginPath();
    chart.ctx.moveTo(x, chart.scales.y.top);
    chart.ctx.lineTo(x, chart.scales.y.bottom);
    chart.ctx.stroke();
    chart.ctx.restore();
  },
};

const makeChart = (ctx, label, color) => new Chart(ctx, {
  type: "line",
  data: { labels: [], datasets: [{ label, data: [], borderColor: color, backgroundColor: color + "22", borderWidth: 2.5, pointRadius: 0, fill: true, tension: .35 }] },
  options: {
    animation: false,
    plugins: { legend: { labels: { color: "#1c1c1e" } }, annotation: { annotations: {} } },
    scales: { x: { grid: { color: "rgba(28,28,30,.08)" }, ticks: { color: "#6b7280", stepSize: 1, callback: (v) => Number.isInteger(v) ? String(v) : "" } }, y: { grid: { color: "rgba(28,28,30,.08)" }, ticks: { color: "#6b7280" } } },
  },
});

export function renderLaunch() {
  const root = document.getElementById("phase-launch");
  const r = window.missionState.params.rocket ?? {};
  root.innerHTML = `<h1>LAUNCH SEQUENCE</h1><div class="grid launch-grid"><div class="card rocket-panel"><canvas id="rocketCanvas" width="300" height="500"></canvas><div id="phaseBanner" class="phase-banner">HOLD</div></div><div class="card chart-stack"><canvas id="altChart" height="150"></canvas><canvas id="velChart" height="150"></canvas><canvas id="accChart" height="150"></canvas></div></div><button id="debriefBtn" class="button-secondary">VIEW MISSION DEBRIEF</button>`;
  const canvas = root.querySelector("#rocketCanvas"); const ctx = canvas.getContext("2d");
  const banners = ["HOLD", "THREE", "TWO", "ONE", "POWERED ASCENT", "COAST", "DESCENT", "TOUCHDOWN"];
  const banner = root.querySelector("#phaseBanner");
  const phases = ["POWERED ASCENT", "BURNOUT", "COAST", "APOGEE", "CHUTE", "TOUCHDOWN"];
  let bannerState = banners[0];

  const updateBanner = (phase) => { if (phase && phases.includes(phase)) bannerState = phase; banner.textContent = bannerState; };
  const drawRocket = (height, time) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(28,28,30,.07)";
    ctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) { const gy = canvas.height - 60 - g * 70; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke(); }
    const ground = canvas.height - 40;
    ctx.fillStyle = "rgba(28,28,30,.06)";
    ctx.fillRect(0, ground, canvas.width, canvas.height - ground);
    ctx.strokeStyle = "rgba(28,28,30,.3)";
    ctx.strokeRect(canvas.width / 2 - 18, ground - 4, 36, 4);
    const y = ground - height;
    if (time <= (r.burnTime ?? 0)) { ctx.fillStyle = "#4a9eff"; ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 4, y + 28); ctx.lineTo(canvas.width / 2, y + 42); ctx.lineTo(canvas.width / 2 + 4, y + 28); ctx.closePath(); ctx.fill(); }
    if (result.events.chuteDeployment && time >= result.events.chuteDeployment.t) { ctx.fillStyle = "#34c759"; ctx.beginPath(); ctx.arc(canvas.width / 2, y - 12, 15, Math.PI, 0); ctx.fill(); ctx.strokeStyle = "#1c1c1e"; ctx.beginPath(); ctx.moveTo(canvas.width / 2 - 15, y - 12); ctx.lineTo(canvas.width / 2 - 4, y); ctx.moveTo(canvas.width / 2 + 15, y - 12); ctx.lineTo(canvas.width / 2 + 4, y); ctx.stroke(); }
    ctx.fillStyle = "#1c1c1e"; ctx.fillRect(canvas.width / 2 - 4, y, 8, 28);
  };
  const result = runSimulation(r);
  window.missionState.results = result;
  setWeather(!(window.missionState.flags?.weather));
  setStorm((result.metrics.landingVelocity ?? 0) > 10);

  if (!window.__playheadRegistered) { Chart.register(playheadPlugin); window.__playheadRegistered = true; }
  const altChart = makeChart(root.querySelector("#altChart").getContext("2d"), "Altitude (m)", COLORS.altitude);
  const velChart = makeChart(root.querySelector("#velChart").getContext("2d"), "Velocity (m/s)", COLORS.velocity);
  const accChart = makeChart(root.querySelector("#accChart").getContext("2d"), "Acceleration (m/s²)", COLORS.acceleration);

let countdownIndex = 0;
  let running = true;
  let playTimer = null;
  let countdownTimer = null;
  const cleanup = () => { running = false; if (playTimer) clearTimeout(playTimer); if (countdownTimer) clearTimeout(countdownTimer); };
  const countdown = () => {
    if (!running) return;
    if (countdownIndex < 4) { updateBanner(banners[countdownIndex]); countdownIndex++; countdownTimer = setTimeout(countdown, 1000); return; }
    startPlayback();
  };
  const startPlayback = () => {
    const events = result.events;
    const addAnn = (name, label) => {
      const t = events[name]?.t;
      if (t) [altChart, velChart, accChart].forEach(c => {
         c.options.plugins.annotation.annotations[name] = { type: "line", xMin: t, xMax: t, borderColor: "#34c759", borderWidth: 2, borderDash: [4, 4], label: { content: label, display: true, position: "center", color: "#1c1c1e", backgroundColor: "rgba(240,240,238,.9)", borderWidth: .5 } };
        c.update("none");
      });
    };
    addAnn("burnout", "BURNOUT");
    addAnn("apogee", "APOGEE");
    addAnn("chuteDeployment", "CHUTE");
    addAnn("touchdown", "LAND");
    let i = 0; const total = result.timeData.length; const duration = 10; const step = Math.max(1, Math.floor(total / (duration * 60)));
    let firedApogee = false, firedChute = false;
    const firedClouds = new Set();
    let apogeeHoldUntil = 0;
    const play = () => {
      if (!running) return;
      const now = performance.now();
      if (now < apogeeHoldUntil) { playTimer = setTimeout(play, 16); return; }
      if (i >= total) { updateBanner("TOUCHDOWN"); root.querySelector("#debriefBtn").style.display = "block"; return; }
      currentT = result.timeData[i];
      const frac = result.altitudeData[i] / Math.max(result.metrics.apogee, 1);
      [0.32, 0.52, 0.68].forEach(layer => { if (frac >= layer && !firedClouds.has(layer)) { firedClouds.add(layer); trigger("cloud"); } });
      setLaunchState(frac, currentT <= (r.burnTime ?? 0));
      if (!firedApogee && events.apogee && currentT >= events.apogee.t) { firedApogee = true; trigger("apogee"); apogeeHoldUntil = now + 1200; }
      if (!firedChute && events.chuteDeployment && currentT >= events.chuteDeployment.t) { firedChute = true; trigger("chute"); }
      const event = currentT >= events.chuteDeployment?.t ? "CHUTE" : currentT >= events.apogee?.t ? "APOGEE" : currentT >= events.burnout?.t ? "COAST" : "POWERED ASCENT";
      updateBanner(event);
      drawRocket(result.altitudeData[i] / Math.max(result.metrics.apogee, 1) * (canvas.height - 80), currentT);
      [altChart, velChart, accChart].forEach(c => { c.data.labels.push(Math.round(currentT)); c.data.datasets[0].data.push(result[c == altChart ? "altitudeData" : c == velChart ? "velocityData" : "accelerationData"][i]); c.update("none"); });
      i += step;
      playTimer = setTimeout(play, 16);
    };
    playTimer = setTimeout(play, 500);
  };
  if (window.__launchCleanup) window.removeEventListener("popstate", window.__launchCleanup);
  window.__launchCleanup = cleanup;
  window.addEventListener("popstate", cleanup);
  root.querySelector("#debriefBtn").style.display = "none";
  root.querySelector("#debriefBtn").onclick = () => window.showPhase("debrief");
  setTimeout(() => { if (running) root.querySelector("#debriefBtn").style.display = "block"; }, (banners.length) * 1000 + 13000);

  countdown();
}
