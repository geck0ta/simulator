import { CD_CORRECTION } from "../physics/simulation.js";

const safeName = (name) => String(name || "mission").trim().replace(/[^a-z0-9_-]/gi, "_");

const download = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function exportCharts(charts, missionName) {
  const visibleCharts = charts.filter(chart => chart?.canvas);
  if (visibleCharts.length === 0) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = visibleCharts.length * 300;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0d0d0f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  visibleCharts.forEach((chart, i) => ctx.drawImage(chart.canvas, 0, i * 300, 1200, 280));
  canvas.toBlob(blob => download(blob, `mission_${safeName(missionName)}_charts.png`), "image/png");
}

export function exportCSV(results, params, missionName) {
  const quote = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;
  const row = (...values) => values.map(quote).join(";");
  const rows = [];
  rows.push(row("Mission parameters", "", ""));
  rows.push(row("Parameter", "Value", "Unit"));
  const rocket = params.rocket ?? {};
  const units = { thrust: "N", burnTime: "s", propellantMass: "kg", dryMass: "kg", diameter: "m", "Cd (input)": "", "Cd (effective)": "", chuteArea: "m²", chuteDiameter: "cm", "CdChute (input)": "", "CdChute (effective)": "", chuteDelay: "s" };
  for (const [key, value] of Object.entries(rocket)) {
    if (key === "Cd" || key === "CdChute") continue;
    rows.push(row(key, Number.isFinite(value) ? value.toFixed(3) : value, units[key] ?? ""));
  }
  if (Number.isFinite(rocket.Cd)) {
    rows.push(row("Cd (input)", rocket.Cd.toFixed(3), units["Cd (input)"]));
    rows.push(row("Cd (effective)", (rocket.Cd * CD_CORRECTION).toFixed(3), units["Cd (effective)"]));
  }
  if (Number.isFinite(rocket.CdChute)) {
    rows.push(row("CdChute (input)", rocket.CdChute.toFixed(3), units["CdChute (input)"]));
    rows.push(row("CdChute (effective)", (rocket.CdChute * CD_CORRECTION).toFixed(3), units["CdChute (effective)"]));
  }
  rows.push("", row("Flight metrics", "", ""), row("Metric", "Value", "Unit"));
  const metricUnits = { apogee: "m", maxVelocity: "m/s", landingVelocity: "m/s", flightTime: "s" };
  for (const [key, value] of Object.entries(results.metrics ?? {})) rows.push(row(key, Number(value).toFixed(2), metricUnits[key] ?? ""));
  rows.push("", row("Time-series data", "", "", ""), row("Time (s)", "Altitude (m)", "Velocity (m/s)", "Acceleration (m/s²)"));
  const n = results.timeData?.length ?? 0;
  for (let i = 0; i < n; i += 10) rows.push(row(Number(results.timeData[i]).toFixed(2), Number(results.altitudeData[i]).toFixed(2), Number(results.velocityData[i]).toFixed(2), Number(results.accelerationData[i]).toFixed(2)));
  download(new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" }), `mission_${safeName(missionName)}_data.csv`);
}

const drawSeries = (ctx, time, values, color, chartTop, chartHeight) => {
  const max = Math.max(...values, 1e-9);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const pad = 30;
  const plotW = 800 - pad * 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = pad + (time[i] / Math.max(time[time.length - 1], 1e-9)) * plotW;
    const y = chartTop + (1 - (v - min) / range) * chartHeight;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
};

export function exportPDF(state, missionName) {
  const div = document.createElement("div");
  div.id = "pdfReport";
  document.body.appendChild(div);
  const m = state.params.mission ?? {}; const r = state.results ?? {}; const metrics = r.metrics ?? {};
  const success = metrics.apogee >= m.targetApogee * 0.9 && metrics.apogee <= m.targetApogee * 1.1;
  const escapeHtml = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  div.innerHTML = `
    <div class="pdf-page">
      <h1>MISSION TECHNICAL REPORT</h1>
      <h2>${escapeHtml(m.name ?? missionName)}</h2>
      <p>Date: ${new Date().toLocaleDateString()}</p>
      <table>
        <tr><th>Parameter</th><th>Value</th></tr>
        ${Object.entries(state.params.rocket ?? {}).map(([k,v]) => `<tr><td>${escapeHtml(k)}</td><td>${Number(v).toFixed(3)}</td></tr>`).join("")}
      </table>
      <div class="badge-large" style="background:${success ? "#1d9e75" : "#ff6b5a"}">${success ? "MISSION SUCCESS" : "MISSION FAILED"}</div>
      <table>
        <tr><th>Target</th><th>Achieved</th></tr>
        <tr><td>${Number(m.targetApogee).toFixed(1)} m</td><td>${Number(metrics.apogee).toFixed(1)} m</td></tr>
      </table>
    </div>
    <div class="pdf-page">
      <h2>Flight charts</h2>
      <canvas id="pdfCharts" width="800" height="600"></canvas>
      <h3>Events</h3>
      <table>
        <tr><th>Event</th><th>Time (s)</th><th>Altitude (m)</th><th>Velocity (m/s)</th></tr>
        ${Object.entries(r.events ?? {}).filter(([,v]) => v).map(([k,v]) => `<tr><td>${escapeHtml(k)}</td><td>${Number(v.t).toFixed(2)}</td><td>${Number(v.alt).toFixed(2)}</td><td>${Number(v.vel).toFixed(2)}</td></tr>`).join("")}
      </table>
    </div>`;
  const ctx = div.querySelector("#pdfCharts").getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 800, 600);
  const time = r.timeData ?? []; const labels = [["Altitude (m)", r.altitudeData ?? [], "#e8593c"], ["Velocity (m/s)", r.velocityData ?? [], "#378add"], ["Acceleration (m/s²)", r.accelerationData ?? [], "#1d9e75"]];
  labels.forEach(([label, data, color], i) => {
    const top = 12 + i * 196;
    ctx.fillStyle = "#111";
    ctx.font = "14px Arial";
    ctx.fillText(label, 8, top + 8);
    drawSeries(ctx, time, data, color, top + 16, 172);
  });
  div.style.display = "block";
  window.print();
  setTimeout(() => div.remove(), 1000);
}
