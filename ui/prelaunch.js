export function renderPrelaunch() {
  const root = document.getElementById("phase-prelaunch");
  const r = window.missionState.params.rocket ?? {};
  const m = window.missionState.params.mission ?? {};
  const checks = [["Motor", r.thrust > 0 && r.burnTime > 0 && r.propellantMass > 0], ["Airframe", r.dryMass > 0 && r.diameter > 0], ["Recovery", r.chuteDiameter > 0 && r.CdChute > 0], ["Mission", Boolean(m.name) && m.targetApogee > 0]];
  root.innerHTML = `<h1>PRE-LAUNCH CHECKLIST</h1><div class="card prelaunch-card"><table><tr><th>Section</th><th>Status</th></tr>${checks.map(([name, ok]) => `<tr><td>${name}</td><td><span class="status-badge ${ok ? "ok" : "error"}">${ok ? "GO" : "NO-GO"}</span></td></tr>`).join("")}</table><div class="checklist"><label class="check-row"><input type="checkbox"><span>Motor installed and secured</span></label><label class="check-row"><input type="checkbox"><span>Recovery system packed</span></label><label class="check-row"><input type="checkbox"><span>Launch site cleared</span></label><label class="check-row"><input type="checkbox"><span>Weather conditions nominal</span></label></div><button id="launchBtn" ${checks.every(([,ok]) => ok) ? "" : "disabled"}>INITIATE LAUNCH SEQUENCE</button></div>`;
  root.querySelector("#launchBtn").onclick = () => window.showPhase("launch");
  const inputs = root.querySelectorAll(".checklist input");
  const updateGo = () => {
    const all = [...inputs].every(i => i.checked);
    document.querySelector("#missionClock").classList.toggle("go", all);
    window.missionState.flags = { ...(window.missionState.flags ?? {}), weather: inputs[3]?.checked ?? true };
  };
  inputs.forEach(inp => inp.addEventListener("change", () => {
    if (inp.checked) {
      const label = inp.closest("label");
      const ripple = document.createElement("span"); ripple.className = "go-ripple";
      label.appendChild(ripple); ripple.addEventListener("animationend", () => ripple.remove());
    }
    updateGo();
  }));
  updateGo();
}
