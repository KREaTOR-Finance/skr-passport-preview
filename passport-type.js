// Passport type treatments (Inter 800): a 3D extruded "Seeker Passport" title and a chrome-sheen holder name.
// They react to drag, hover and (after an explicit tap on "Enable tilt") device tilt.
// prefers-reduced-motion: no extrusion layers, no rig, a static chrome gradient instead.
import { mountFlips } from "./flipnum.js";

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const mq = matchMedia("(prefers-reduced-motion: reduce)");
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;

mountFlips(document);

/* ---------- device tilt: only starts after the user taps the button ---------- */
const G = { on: false, tx: 0, ty: 0, gx: 0, gy: 0, base: null, last: null };
const tiltBtn = $("#tiltBtn"), recenterBtn = $("#recenterBtn"), statusEl = $("#tiltStatus");
function onOri(e) {
  if (e.gamma == null || e.beta == null) return;
  G.last = { g: e.gamma, b: e.beta };
  if (!G.base) G.base = { ...G.last };
  G.on = true;
  G.tx = clamp((e.gamma - G.base.g) / 24, -1, 1);
  G.ty = clamp((e.beta - G.base.b) / 24, -1, 1);
}
tiltBtn.addEventListener("click", async () => {
  let ok = true;
  try {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function")
      ok = (await DeviceOrientationEvent.requestPermission()) === "granted";
  } catch (_) { ok = false; }
  if (!ok) { statusEl.textContent = "Motion permission was denied. Dragging still works."; return; }
  if (!("DeviceOrientationEvent" in window) || !window.isSecureContext) { statusEl.textContent = "No tilt sensor on this connection. Dragging still works."; return; }
  window.addEventListener("deviceorientation", onOri, true);
  tiltBtn.hidden = true; recenterBtn.hidden = false;
  statusEl.textContent = "Tilt on. Tilt the phone.";
  setTimeout(() => { if (!G.on) statusEl.textContent = "No tilt sensor reported. Dragging still works."; }, 1500);
});
recenterBtn.addEventListener("click", () => { if (G.last) G.base = { ...G.last }; });

/* ---------- spring rig (drag / hover / tilt -> smoothed x,y in about [-1,1]) ---------- */
const rigs = [];
class Rig {
  constructor(stage, onFrame) {
    Object.assign(this, { stage, onFrame, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, drag: false, hover: false, visible: false, t0: Math.random() * 6, touched: 0 });
    const upd = (e) => {
      const r = stage.getBoundingClientRect();
      this.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.2, 1.2);
      this.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.2, 1.2);
      this.touched = performance.now();
    };
    stage.addEventListener("pointerdown", (e) => { this.drag = true; try { stage.setPointerCapture(e.pointerId); } catch (_) {} upd(e); });
    stage.addEventListener("pointermove", (e) => { if (this.drag || e.pointerType === "mouse") { this.hover = e.pointerType === "mouse"; upd(e); } });
    const end = (e) => { this.drag = false; if (e.pointerType !== "mouse") { this.tx = 0; this.ty = 0; } };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end); stage.addEventListener("lostpointercapture", end);
    stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { this.hover = false; this.tx = 0; this.ty = 0; } });
    rigs.push(this);
  }
  step(dt, t) {
    const idle = !G.on && !this.drag && !this.hover && performance.now() - this.touched > 1800;
    const tgx = (this.drag || this.hover ? this.tx : 0) + G.gx * (this.drag ? 0.3 : 1) + (idle ? 0.1 * Math.sin(t * 0.8 + this.t0) : 0);
    const tgy = (this.drag || this.hover ? this.ty : 0) + G.gy * (this.drag ? 0.3 : 1) + (idle ? 0.07 * Math.cos(t * 0.65 + this.t0) : 0);
    const k = this.drag ? 160 : 85, c = this.drag ? 18 : 8.5;
    this.vx += (k * (tgx - this.x) - c * this.vx) * dt; this.x += this.vx * dt;
    this.vy += (k * (tgy - this.y) - c * this.vy) * dt; this.y += this.vy * dt;
    this.onFrame(this, t);
  }
}
let last = performance.now(), n = 0, running = false;
function loop(now) {
  const dt = Math.min(0.034, (now - last) / 1000); last = now;
  if (mq.matches || document.hidden) { running = false; return; }
  if (n++ % 6 === 0) rigs.forEach((r) => { const b = r.stage.getBoundingClientRect(); r.visible = b.width > 0 && b.bottom > -80 && b.top < innerHeight + 80; });
  G.gx = lerp(G.gx, G.tx, 0.18); G.gy = lerp(G.gy, G.ty, 0.18);
  for (const r of rigs) if (r.visible) r.step(dt, now / 1000);
  requestAnimationFrame(loop);
}
function kick() { if (!running && !mq.matches) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
document.addEventListener("visibilitychange", kick);

/* ---------- fit text to its stage ---------- */
const fitters = [];
function fit(stage, measureEl, setOn, frac, hFrac) {
  const run = () => {
    if (!stage.clientWidth) return;
    setOn.style.setProperty("--fs", "100px");
    const w = measureEl.offsetWidth || 1;
    setOn.style.setProperty("--fs", Math.min(100 * (stage.clientWidth * frac) / w, stage.clientHeight * hFrac).toFixed(1) + "px");
  };
  fitters.push(run);
  new ResizeObserver(run).observe(stage); // also fires when the Passport tab becomes visible
  document.fonts.ready.then(run);
  run();
}

/* ---------- 3D extruded title ---------- */
function buildExtrude(stage) {
  const text = stage.dataset.text;
  const wrap = el("div", "ppx"), obj = el("div", "ppx-obj");
  if (mq.matches) {
    obj.append(el("div", "ppx-l ppx-face ppx-static", text));
  } else {
    const N = 12, D = 1.6; // 12 layers keeps this light on mid-range Android
    for (let i = 0; i < N; i++) {
      const l = el("div", "ppx-l " + (i === 0 ? "ppx-face" : i === 1 ? "ppx-rim" : "ppx-side"), text);
      l.style.transform = `translateZ(${((N / 2 - i) * D).toFixed(2)}px)`;
      if (i > 1) l.style.color = mix([0, 168, 138], [2, 46, 40], (i - 2) / (N - 3));
      obj.append(l);
    }
  }
  wrap.append(obj); stage.append(wrap);
  fit(stage, obj, obj, 0.9, 0.62);
  if (!mq.matches) new Rig(stage, (r) => { obj.style.transform = `rotateX(${(-r.y * 26).toFixed(2)}deg) rotateY(${(r.x * 40).toFixed(2)}deg)`; });
  return { setText(t) { stage.dataset.text = t; wrap.querySelectorAll(".ppx-l").forEach((l) => { l.textContent = t; }); fitters.forEach((f) => f()); } };
}

/* ---------- chrome-sheen holder name ---------- */
function buildChrome(stage) {
  const text = stage.dataset.text;
  const w = el("div", "ch-wrap"), t = el("div", "ch-text", text);
  w.append(t); stage.append(w);
  fit(stage, t, t, 0.8, 0.7);
  if (mq.matches) { t.classList.add("ch-static"); }
  else new Rig(stage, (r, time) => {
    const drift = Math.sin(time * 0.6) * 0.08;
    t.style.setProperty("--mx", (50 + (r.x + drift) * 52).toFixed(1) + "%");
    t.style.setProperty("--my", (38 + r.y * 55).toFixed(1) + "%");
    t.style.setProperty("--sx", (50 + (r.x + drift) * 70).toFixed(1) + "%");
    t.style.setProperty("--ang", (172 + r.x * 26 - r.y * 14).toFixed(1) + "deg");
    t.style.transform = `perspective(500px) rotateY(${(r.x * 10).toFixed(2)}deg) rotateX(${(-r.y * 9).toFixed(2)}deg)`;
  });
  return { setText(s) { stage.dataset.text = s; t.textContent = s; fitters.forEach((f) => f()); } };
}

const title = buildExtrude($("#ppTitle"));
const name = buildChrome($("#ppName"));
window.addEventListener("pp-name", (e) => name.setText(e.detail));
void title;
mq.addEventListener?.("change", () => location.reload());
kick();
