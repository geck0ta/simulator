import { estimateApogee } from "../physics/simulation.js";

const safeParse = (raw) => { try { return JSON.parse(raw); } catch { return null; } };
const loadDesigns = () => Object.keys(localStorage).filter(k => k.startsWith("rocket_")).map(k => ({ key: k, ...(safeParse(localStorage.getItem(k)) ?? {}) })).filter(d => d.params);

export function renderLibrary() {
  const root = document.getElementById("phase-library");
  const designs = loadDesigns().map(d => ({ ...d, apogee: estimateApogee(d.params).metrics.apogee })).sort((a, b) => b.apogee - a.apogee);

  root.innerHTML = `
    <h1>DESIGN LIBRARY</h1>
    ${designs.length === 0 ? `<div class="card">No saved designs yet. Open the Rocket Builder and click "Save design".</div>` : `
    <div class="library-grid">
      ${designs.map(d => `
        <div class="card">
          <h2>${d.name}</h2>
          <p class="muted">Saved: ${new Date(d.timestamp).toLocaleDateString()}</p>
          <p>Est. apogee: <span class="metric" style="font-size:1.4rem">${d.apogee.toFixed(1)}</span> m</p>
          <div class="actions">
            <button data-load="${d.key}">Load into builder</button>
             <button data-delete="${d.key}" class="button-secondary">Delete</button>
          </div>
        </div>`).join("")}
    </div>`}
    <div class="actions" style="margin-top:24px"><button id="backToBuilder">BACK TO BUILDER</button></div>
  `;

  root.querySelectorAll("[data-load]").forEach(btn => btn.onclick = () => {
    const saved = safeParse(localStorage.getItem(btn.dataset.load));
    if (!saved?.params) return;
    window.missionState.params.rocket = saved.params;
    window.showPhase("builder");
  });
  root.querySelectorAll("[data-delete]").forEach(btn => btn.onclick = () => {
    if (!confirm(`Delete design "${btn.dataset.delete.replace("rocket_", "")}"?`)) return;
    localStorage.removeItem(btn.dataset.delete);
    renderLibrary();
  });
  root.querySelector("#backToBuilder").onclick = () => window.showPhase("builder");
}
