const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function renderBriefing() {
  const root = document.getElementById("phase-briefing");
  const m = window.missionState.params.mission ?? {};
  root.innerHTML = `
    <section class="form card briefing-hud" data-arrived="false">
      <div class="hud-underline"></div>
      <h1>MISSION BRIEFING</h1>
      <p class="intro">Tetapkan sasaran misi dan kriteria keberhasilan sebelum merancang roket Anda. Sistem akan mengevaluasi performa roket Anda.</p>
      <div class="dossier card">
        <div class="dossier-head"><span class="dot-label">MISSION DOSSIER</span></div>
        <div class="dossier-body">
          <div class="dossier-row"><span>Target</span><b id="dossierApogee" class="metric">${m.targetApogee ?? 300}</b></div>
          <div class="dossier-row"><span>Recovery</span><span id="dossierRecovery" class="status-badge error">—</span></div>
          <div class="dossier-row"><span>Brief</span><b id="dossierWords" class="metric">0</b><small>words</small></div>
        </div>
      </div>
      <label>Mission title<input id="missionName" type="text" placeholder="Name your mission" value="${m.name ?? ""}"></label>
      <label class="slider-label">Target apogee (m)<input id="targetApogee" type="range" min="50" max="1000" step="10" value="${m.targetApogee ?? 300}"><output id="targetApogeeOut">${m.targetApogee ?? 300}</output></label>
      <label class="check-row"><input id="requireRecovery" type="checkbox" ${m.requireRecovery ? "checked" : ""}><span>Successful parachute deployment required</span></label>
      <label>Mission brief<textarea id="missionBrief" rows="5" placeholder="Describe mission objectives...">${m.brief ?? ""}</textarea></label>
      <div class="begin-wrap">
        <svg class="charge-ring" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="none" stroke="rgba(74,158,255,.22)" stroke-width="2" stroke-dasharray="69 69" stroke-dashoffset="69"></circle></svg>
        <button id="beginMission">BEGIN MISSION</button>
      </div>
      <p id="briefingError" class="error"></p>
    </section>
  `;

  const nameEl = root.querySelector("#missionName");
  const apogeeEl = root.querySelector("#targetApogee");
  const apogeeOut = root.querySelector("#targetApogeeOut");
  const recoveryEl = root.querySelector("#requireRecovery");
  const briefEl = root.querySelector("#missionBrief");
  const beginEl = root.querySelector("#beginMission");
  const errorEl = root.querySelector("#briefingError");
  const ring = root.querySelector(".charge-ring circle");
  const dApogee = root.querySelector("#dossierApogee");
  const dRecovery = root.querySelector("#dossierRecovery");
  const dWords = root.querySelector("#dossierWords");

  const PERIM = (2 * Math.PI * 11).toFixed(2);
  ring.setAttribute("stroke-dasharray", `${PERIM} ${PERIM}`);
  const CIRC = parseFloat(PERIM);

  function setCharge(valid) {
    const off = (1 - valid) * CIRC;
    ring.style.transition = reduced() ? "none" : "stroke-dashoffset .28s ease";
    ring.style.strokeDashoffset = off.toFixed(2);
    beginEl.disabled = valid < 1;
    beginEl.classList.toggle("begin-armed", valid >= 1);
  }

  function syncDossier() {
    const apogee = Number(apogeeEl.value);
    const recov = recoveryEl.checked;
    const brief = briefEl.value.trim();
    const words = brief ? brief.split(/\s+/).length : 0;
    dApogee.textContent = apogee;
    dRecovery.textContent = recov ? "REQUIRED" : "—";
    dRecovery.className = "status-badge " + (recov ? "ok" : "error");
    dWords.textContent = words;
    const name = nameEl.value.trim();
    const valid = name && apogee > 0 ? 1 : 0;
    setCharge(valid);
  }

  function flipOutput() {
    apogeeOut.textContent = apogeeEl.value;
    apogeeOut.classList.remove("flip-tick");
    void apogeeOut.offsetWidth;
    apogeeOut.classList.add("flip-tick");
  }

  apogeeEl.addEventListener("input", () => { flipOutput(); syncDossier(); });
  [nameEl, recoveryEl, briefEl].forEach(el => el.addEventListener("input", syncDossier));

  beginEl.onclick = () => {
    const name = nameEl.value.trim();
    const targetApogee = Number(apogeeEl.value);
    if (!name || targetApogee <= 0) {
      errorEl.textContent = "Nama misi wajib dan target apogee harus > 0.";
      return;
    }
    window.missionState.params.mission = {
      name,
      targetApogee,
      requireRecovery: recoveryEl.checked,
      brief: briefEl.value.trim(),
    };
    root.style.transition = reduced() ? "none" : "opacity .22s ease, transform .28s ease";
    root.style.opacity = "0";
    root.style.transform = "translateY(14px)";
    setTimeout(() => window.showPhase("builder"), reduced() ? 0 : 240);
  };

  syncDossier();

  if (!reduced() && root.dataset.arrived !== "true") {
    root.dataset.arrived = "true";
    const reveals = root.querySelectorAll("label, .dossier, .begin-wrap");
    reveals.forEach((node, i) => {
      node.style.opacity = "0";
      node.style.transform = "translateY(18px)";
      node.style.transition = "none";
      setTimeout(() => {
        node.animate(
          [
            { opacity: 0, transform: "translateY(18px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)", delay: i * 60 }
        );
        node.style.opacity = "";
        node.style.transform = "";
      }, 14);
    });
  }
}
