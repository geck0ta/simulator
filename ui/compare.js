const chartColor = (i) => ["#00a8d6", "#456fe8", "#00a86b", "#b7791f", "#7d3c98"][i % 5];
const METRICS = ["apogee", "maxVelocity", "landingVelocity", "flightTime"];
const METRIC_LABELS = { apogee: "Apogee", maxVelocity: "Max velocity", landingVelocity: "Landing velocity", flightTime: "Flight time" };
const METRIC_UNITS = { apogee: "m", maxVelocity: "m/s", landingVelocity: "m/s", flightTime: "s" };

const safeParse = (raw) => { try { return JSON.parse(raw); } catch { return null; } };
const downsample = (arr, factor = 10) => (arr ?? []).filter((_, i) => i % factor === 0);
const formatVal = (v, metric) => metric === "flightTime" ? v.toFixed(1) + " s" : v.toFixed(1);

let overlayChart = null;

export function renderCompare() {
  const root = document.getElementById("phase-compare");
  if (overlayChart) { overlayChart.destroy(); overlayChart = null; }
  const stored = Object.entries(localStorage).filter(([k]) => k.startsWith("design_")).map(([k, v]) => ({ key: k, ...(safeParse(v) ?? {}) })).filter(d => d.results?.metrics);
  if (stored.length === 0) {
    root.innerHTML = `<h1>COMPARE DESIGNS</h1><div class="card">No saved designs yet. Run a mission then click "SAVE & COMPARE" in the debrief screen.</div><div class="actions"><button id="back">BACK TO DEBRIEF</button></div>`;
    root.querySelector("#back").onclick = () => window.showPhase("debrief");
    return;
  }
  const top5 = stored.slice(-5);
  const designs = top5.map((d, idx) => ({
    ...d,
    id: idx,
    name: d.missionName || d.key.replace("design_", ""),
    color: chartColor(idx),
    series: { time: downsample(d.results.timeData), altitude: downsample(d.results.altitudeData) },
  }));

  root.innerHTML = `
    <h1>COMPARE DESIGNS <span style="font-size:0.8rem;font-weight:normal;margin-left:12px;color:var(--muted)">${stored.length} designs total (showing latest 5)</span></h1>
    <div class="card">
      <table><thead><tr><th>Metric</th>${designs.map(d=>`<th>${d.name}</th>`).join("")}</thead><tbody>
        ${METRICS.map(m=>`<tr><td>${METRIC_LABELS[m]}</td>${designs.map(d=>`<td class="${d.results.metrics[m]===Math.max(...designs.map(x=>x.results.metrics[m]))?'best':''}">${formatVal(d.results.metrics[m],m)} ${METRIC_UNITS[m]}</td>`).join("")}</tr>`).join("")}
      </tbody></table>
      <div class="chart-container" style="margin-top:24px;height:300px"><canvas id="overlayChart" height="300"></canvas></div>
      <div class="actions" style="margin-top:24px"><button id="clearAll" class="button-secondary">Clear all saved designs</button><button id="back">BACK TO DEBRIEF</button></div>
    </div>`;

  overlayChart = new Chart(root.querySelector("#overlayChart").getContext("2d"), {
    type: "line",
    data: { datasets: designs.map((d, i) => ({ label: d.name, data: d.series.time.map((x, j) => ({ x, y: d.series.altitude[j] })), borderColor: d.color, borderWidth: 2, pointRadius: 0 })) },
    options: { animation: false, scales: { x: { type: "linear", grid: { color: "#1e293b14" }, ticks: { color: "#5d6874", callback: (v) => Number.isInteger(v) ? String(v) : "" }, title: { display: true, text: "Time (s)", color: "#111820" } }, y: { grid: { color: "#1e293b14" }, ticks: { color: "#5d6874" }, title: { display: true, text: "Altitude (m)", color: "#111820" } } }, plugins: { legend: { labels: { color: "#111820" } } } },
  });

  root.querySelector("#clearAll").onclick = () => {
    if (!confirm("Clear all saved designs?")) return;
    Object.keys(localStorage).filter(k => k.startsWith("design_")).forEach(k => localStorage.removeItem(k));
    renderCompare();
  };
  root.querySelector("#back").onclick = () => window.showPhase("debrief");
}
