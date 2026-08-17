/* ambient.js — phase atmosphere engine (pure visual, zero logic/physics) */

const canvas = document.getElementById("ambient") || (() => {
  const c = document.createElement("canvas"); c.id = "ambient";
  c.className = "ambient"; c.setAttribute("aria-hidden", "true");
  document.body.prepend(c); return c;
})();
const ctx = canvas.getContext("2d");
const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let W = 0, H = 0, DPR = 1, mode = "none", raf = 0, lastTs = 0;
let storm = false, redLevel = 0, confetti = [], sparks = [];
let nextStatic = 0, flash = 0;
let apogeePause = 0;
let altFrac = 0, burning = false, rain = false;

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpC = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));

function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  initScene();
}
addEventListener("resize", resize);
setTimeout(resize, 0);

/* ---- scene data ---- */
let stars = [], clouds = [], dust = [], monitors = [], drops = [];
let meteorActive = false, meteorT = 0, meteorNext = 0;
let meteorX = 0, meteorY = 0, meteorDx = 0, meteorDy = 0;
let lastMeteor = 0;

function initScene() {
  if (mode === "launchPad" || mode === "launch" || mode === "debriefOk" || mode === "debriefFail") {
    stars = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.85, r: rnd(0.6, 1.8), p: rnd(0, 6.28), s: rnd(0.5, 1.6) }));
  } else stars = [];
  if (mode === "launchPad") {
    clouds = Array.from({ length: 5 }, () => ({ y: rnd(H * 0.12, H * 0.44), w: rnd(140, 360), h: rnd(16, 48), a: rnd(0.03, 0.10), s: rnd(0.003, 0.009), x: rnd(-100, W) }));
    meteorNext = performance.now() + rnd(7000, 10000); lastMeteor = performance.now(); meteorActive = false;
  } else clouds = [];
  if (mode === "hangar") {
    dust = Array.from({ length: 55 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: rnd(0.6, 2), a: rnd(0.04, 0.11), v: rnd(6, 18) }));
  } else dust = [];
  if (mode === "controlRoom") {
    monitors = Array.from({ length: 6 }, () => ({ x: rnd(60, W - 200), y: rnd(80, H - 240), w: rnd(80, 220), h: rnd(50, 130), a: rnd(0.02, 0.045) }));
    nextStatic = performance.now() + rnd(10000, 15000);
  } else monitors = [];
  if (mode === "launch" || mode === "debriefFail") {
    drops = Array.from({ length: mode === "launch" && rain ? 160 : 0 }, () => ({ y: rnd(-10, H), x: rnd(0, W), s: rnd(2, 4), v: rnd(220, 340) }));
  } else drops = [];
  confetti = []; sparks = [];
}

/* ---- helpers ---- */
function drawStars(ts, fade) {
  const f = fade ?? 1;
  ctx.fillStyle = "#f0f0ee";
  for (const st of stars) {
    const a = clamp01((0.22 + 0.78 * Math.abs(Math.sin(ts * 0.0012 * st.s + st.p))) * f);
    ctx.globalAlpha = a; ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  ctx.globalAlpha = 1;
}

function drawClouds(dt) {
  ctx.fillStyle = "#e8e8e6";
  for (const c of clouds) {
    const x = ((c.x + dt * c.s * W * 0.001) % (W + c.w + 200)) - c.w * 0.4;
    ctx.globalAlpha = c.a; ctx.beginPath(); ctx.ellipse(x, c.y, c.w / 2, c.h / 2, 0, 0, 6.3); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFog(ts) {
  for (let i = 0; i < 3; i++) {
    const y = H - 40 - i * 36, xOff = Math.sin(ts * 0.0003 + i) * 40;
    const g = ctx.createLinearGradient(0, y, W, y);
    g.addColorStop(0, "rgba(168,180,192,0)");
    g.addColorStop(0.5, "rgba(168,180,192,0.09)");
    g.addColorStop(1, "rgba(168,180,192,0)");
    ctx.fillStyle = g; ctx.fillRect(xOff - 30, y - 18, W + 60, 36);
  }
}

function drawSpotlight(ts) {
  const cx = W / 2, sway = Math.sin(ts * 0.0009) * W * 0.04, bx = cx + sway;
  const topY = H * 0.30, baseY = H * 0.93, half = W * 0.11;
  ctx.beginPath(); ctx.moveTo(bx - half * 0.15, topY); ctx.lineTo(bx + half * 0.15, topY);
  ctx.lineTo(cx + half, baseY); ctx.lineTo(cx - half, baseY); ctx.closePath();
  const g = ctx.createLinearGradient(bx, topY, cx, baseY);
  g.addColorStop(0, "rgba(240,240,238,0)"); g.addColorStop(1, "rgba(240,240,238,0.06)");
  ctx.fillStyle = g; ctx.fill();
}

function drawPad() {
  const cx = W / 2, y = H * 0.87, w = W * 0.48;
  ctx.fillStyle = "rgba(28,28,30,0.12)";
  ctx.fillRect(cx - w / 2, y, w, H - y);
  ctx.beginPath(); ctx.moveTo(cx - 34, y); ctx.lineTo(cx - 82, y - 110);
  ctx.lineTo(cx - 34, y - 110); ctx.fill();
  drawRocketSilhouette(cx, y);
}

function drawRocketSilhouette(cx, y) {
  const h = Math.min(H * 0.20, 130), rw = h * 0.14;
  const top = y - h;
  ctx.fillStyle = "rgba(28,28,30,0.85)";
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx - rw * 0.5, top + h * 0.18);
  ctx.lineTo(cx - rw, top + h * 0.22);
  ctx.lineTo(cx - rw, y);
  ctx.lineTo(cx + rw, y);
  ctx.lineTo(cx + rw, top + h * 0.22);
  ctx.lineTo(cx + rw * 0.5, top + h * 0.18);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - rw, y); ctx.lineTo(cx - rw * 1.8, y + h * 0.16);
  ctx.lineTo(cx - rw * 0.5, y); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + rw, y); ctx.lineTo(cx + rw * 1.8, y + h * 0.16);
  ctx.lineTo(cx + rw * 0.5, y); ctx.closePath(); ctx.fill();
}

function drawMeteor(ts) {
  if (!meteorActive) {
    if (ts < meteorNext) return;
    meteorActive = true; meteorT = 0;
    meteorX = rnd(W * 0.2, W * 0.7); meteorY = rnd(20, H * 0.24);
    const angle = rnd(0.35, 0.55);
    meteorDx = rnd(220, 400); meteorDy = meteorDx * angle;
  }
  meteorT += 1 / 60;
  const dur = 0.65, p = clamp01(meteorT / dur);
  if (p >= 1) { meteorActive = false; meteorNext = ts + rnd(7500, 10500); return; }
  const x = meteorX + meteorDx * meteorT * 2, y = meteorY + meteorDy * meteorT * 2;
   const g = ctx.createLinearGradient(x, y, x - meteorDx * 0.18, y - meteorDy * 0.18);
  g.addColorStop(0, `rgba(240,240,238,${0.78 * (1 - p)})`); g.addColorStop(1, "rgba(240,240,238,0)");
  ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x - meteorDx * 0.15, y - meteorDy * 0.15); ctx.stroke();
}

function drawBlueprint() {
  const step = 44; ctx.strokeStyle = "rgba(74,158,255,0.07)"; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}

function drawDust(ts) {
  ctx.fillStyle = "rgba(168,180,192,0.13)";
  for (const d of dust) {
    d.y -= d.v / 60; d.x += Math.sin(ts * 0.0004 + d.v) * 0.12;
    if (d.y < -5) { d.y = H + 5; d.x = Math.random() * W; }
    ctx.fillRect(d.x, d.y, d.s, d.s);
  }
}

function drawRedTint(dt) {
  const tgt = mode === "hangar" && redLevel > 0 ? redLevel : 0;
  if (Math.abs(tgt - redLevel) < 0.005 && tgt === 0) return;
  redLevel = lerp(redLevel, tgt, dt * 3);
  if (redLevel > 0.003) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    g.addColorStop(0, `rgba(255,69,58,${redLevel})`); g.addColorStop(1, "rgba(255,69,58,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.55);
  }
}

function drawMonitors() {
  for (const m of monitors) {
    ctx.fillStyle = `rgba(74,158,255,${m.a})`;
    ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 6); ctx.fill();
    ctx.fillStyle = `rgba(28,28,30,${m.a * 0.2})`; ctx.fillRect(m.x + 6, m.y + 8, m.w - 12, 10);
  }
}

function drawScanlines() {
  ctx.fillStyle = "rgba(28,28,30,0.013)";
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
}

function drawStatic(ts, now) {
  if (now > nextStatic) nextStatic = now + rnd(11000, 16000);
  const active = now < nextStatic - 200;
  if (!active) return;
  const n = Math.floor(W * H / 1800);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * W, y = Math.random() * H;
    ctx.fillStyle = `rgba(${168 + Math.random() * 24|0},${180 + Math.random() * 24|0},${192 + Math.random() * 24|0},0.016)`;
    ctx.fillRect(x, y, rnd(1, 4), rnd(1, 4));
  }
}

function drawSky() {
  const f = clamp01(altFrac);
  const dayTop = [182, 222, 250], dayBot = [234, 245, 255];
  const nightTop = [25, 40, 62], nightBot = [30, 56, 86];
  const t = Math.pow(f, 0.8);
  const topC = lerpC(dayTop, nightTop, t), botC = lerpC(dayBot, nightBot, t);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgb(${topC})`); g.addColorStop(1, `rgb(${botC})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function drawRain(dt) {
  if (!rain) { drops = []; return; }
  ctx.strokeStyle = "rgba(168,180,192,0.22)"; ctx.lineWidth = 1;
  for (const d of drops) {
    d.y += d.v * dt; d.x += 28 * dt;
    if (d.y > H) { d.y = rnd(-40, -10); d.x = rnd(0, W); }
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 2, d.y + d.s * 5); ctx.stroke();
  }
}

function drawCloudLayers() {
  const f = clamp01(altFrac);
  const alpha = Math.max(0, 0.09 - f * 0.18);
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha; ctx.fillStyle = "#e8e8e6";
  const layers = [0.32, 0.52, 0.68];
  for (let i = 0; i < 3; i++) {
    const y = H * layers[i], w = W * (1.2 - i * 0.15), h = 26 + i * 8;
    ctx.beginPath(); ctx.ellipse((W * 0.5 + Math.sin(i) * 180) % W, y, w / 2, h / 2, 0, 0, 6.3); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSparks(dt) {
  for (const s of sparks) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; s.life -= dt * 2;
    if (s.life <= 0) continue;
    ctx.fillStyle = s.color ?? "rgba(255,218,10,0.85)";
    ctx.globalAlpha = clamp01(s.life * s.a); ctx.fillRect(s.x, s.y, s.w ?? 2.5, s.w ?? 2.5);
  }
  ctx.globalAlpha = 1;
  sparks = sparks.filter(s => s.life > 0);
}

function drawExhaust(dt, ts) {
  if (!burning) return;
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + rnd(-2, 2), y = H * 0.84;
    sparks.push({ x, y, vx: rnd(-10, 10), vy: rnd(8, 22), life: 1, a: rnd(0.4, 0.6) });
  }
  drawSparks(dt);
}

function drawLightning(ts) {
  if (!storm) return;
  flash *= 0.85;
  if (flash < 0.01) {
    if (Math.random() < 0.002) flash = 0.6;
    return;
  }
  ctx.fillStyle = `rgba(180,200,230,${flash})`; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(140,170,210,${flash * 1.5})`; ctx.lineWidth = 2;
  let x = rnd(W * 0.2, W * 0.8), y = 0;
  ctx.beginPath(); ctx.moveTo(x, y);
  while (y < H * 0.52) { x += rnd(-40, 40); y += rnd(18, 48); ctx.lineTo(x, y); }
  ctx.stroke();
}

function drawSunrise() {
  const g = ctx.createRadialGradient(W / 2, H * 0.25, 20, W / 2, H * 0.4, H);
  g.addColorStop(0, "rgba(240,240,238,0.10)"); g.addColorStop(0.5, "rgba(210,220,235,0.06)"); g.addColorStop(1, "rgba(225,230,240,0.02)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function drawGrayRain(dt) {
  ctx.fillStyle = "rgba(168,180,192,0.12)";
  for (let i = 0; i < 110; i++) {
    const x = (i * 19 + performance.now() * 0.04 * ((i % 3) + 1)) % (W + 40) - 20;
    const y = (i * 31 + performance.now() * 0.12) % (H + 40) - 20;
    ctx.fillRect(x, y, 1.2, rnd(8, 16));
  }
}

function drawConfettiFailsafe() {
  for (const p of confetti) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp01(p.life);
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  ctx.globalAlpha = 1;
}

function updateConfetti(dt) {
  for (const p of confetti) {
    p.y += p.vy * dt; p.x += Math.sin(p.t * p.w) * 1.2 * dt;
    p.t += dt; p.life -= dt * 0.35;
  }
  confetti = confetti.filter(p => p.life > 0);
}

function spawnConfetti(count, ok) {
  for (let i = 0; i < count; i++) {
    confetti.push({
      x: rnd(W * 0.15, W * 0.85), y: rnd(-30, 10), vx: rnd(-18, 18), vy: rnd(22, 55),
      w: rnd(4, 8), h: rnd(3, 5), life: 1, t: rnd(0, 6),
      color: ok ? (Math.random() > 0.5 ? "rgba(255,69,58,0.88)" : "rgba(240,240,238,0.78)") : "rgba(168,180,192,0.45)"
    });
  }
}

/* ---- main loop ---- */
function frame(ts) {
  if (mode === "none") { raf = 0; return; }
  const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000); lastTs = ts;
  ctx.clearRect(0, 0, W, H);
  if (apogeePause > ts) { /* frozen state — just stars */ drawStars(ts); raf = requestAnimationFrame(frame); return; }
  switch (mode) {
    case "launchPad": drawSky(); drawStars(ts, 0.75); drawClouds(dt); drawSpotlight(ts); drawPad(); drawFog(ts); drawMeteor(ts); break;
    case "hangar": drawBlueprint(); drawDust(ts); drawSparks(dt); drawRedTint(dt); break;
    case "controlRoom": drawMonitors(); drawScanlines(); drawStatic(ts, ts); break;
    case "launch": drawSky(); drawCloudLayers(); drawRain(dt); drawStars(ts, clamp01(altFrac * 1.2)); drawExhaust(dt, ts); drawLightning(ts); break;
    case "debriefOk": drawSunrise(); drawStars(ts, 0.3); drawConfettiFailsafe(); updateConfetti(dt); if (!confetti.length) spawnConfetti(18, true); break;
    case "debriefFail": drawGrayRain(dt); break;
  }
  raf = requestAnimationFrame(frame);
}

function startLoop() { if (!reduced && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); } }

/* ---- public API ---- */
export function setScenario(m) {
  mode = m || "none";
  if (reduced) { ctx.clearRect(0, 0, W, H); return; }
  redLevel = 0; confetti = []; sparks = []; flash = 0;
  initScene(); startLoop();
}

export function setSky(v) { redLevel = v === "red" ? 0.18 : 0; }
export function setWeather(v) { rain = !!v; }
export function setStorm(v) { storm = !!v; }

export function setLaunchState(frac, burn) {
  altFrac = clamp01(frac);
  burning = !!burn;
}

export function trigger(name) {
  if (name === "apogee") apogeePause = performance.now() + 1200;
  if (name === "chute") spawnConfetti(42, true);
  if (name === "cloud") {
    for (let i = 0; i < 34; i++) {
      sparks.push({ x: W / 2 + rnd(-8, 8), y: H * rnd(0.25, 0.72), vx: rnd(-55, 55), vy: rnd(-28, 10), life: rnd(0.5, 1), a: rnd(0.3, 0.6), w: 2, color: "rgba(225,235,245,0.8)" });
    }
  }
}

export function addSpark(x, y) {
  for (let i = 0; i < 6; i++) sparks.push({ x: x + rnd(-3, 3), y: y + rnd(-2, 2), vx: rnd(-22, 22), vy: rnd(-28, -6), life: 1, a: 0.75 });
}

export function stop() {
  mode = "none"; if (raf) cancelAnimationFrame(raf); raf = 0;
  ctx.clearRect(0, 0, W, H);
}
