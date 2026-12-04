(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TEAL = [0, 201, 167], CHROME = [232, 232, 232];
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;

/* ---------- global device tilt (needs a tap on iOS/Android Chrome for sensors) ---------- */
const G = { on: false, tx: 0, ty: 0, gx: 0, gy: 0, base: null, last: null, lastShake: 0 };
const statusEl = $("#tiltStatus"), tiltBtn = $("#tiltBtn"), recenterBtn = $("#recenterBtn");
const shakeHandlers = [];

function onOri(e) {
  if (e.gamma == null || e.beta == null) return;
  G.last = { g: e.gamma, b: e.beta };
  if (!G.base) G.base = { ...G.last };
  G.on = true;
  G.tx = clamp((e.gamma - G.base.g) / 24, -1, 1);
  G.ty = clamp((e.beta - G.base.b) / 24, -1, 1);
}
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a) return;
  const mag = Math.abs(Math.hypot(a.x || 0, a.y || 0, a.z || 0) - 9.8);
  const now = performance.now();
  if (mag > 13 && now - G.lastShake > 350) { G.lastShake = now; shakeHandlers.forEach(f => f(clamp(mag / 28, 0.5, 1))); }
}
tiltBtn.addEventListener("click", async () => {
  let ok = true;
  try {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      ok = (await DeviceOrientationEvent.requestPermission()) === "granted";
      if (ok && typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") await DeviceMotionEvent.requestPermission();
    }
  } catch (err) { ok = false; }
  if (!ok) { statusEl.textContent = "Motion permission was denied. Dragging still works."; return; }
  if (!("DeviceOrientationEvent" in window) || !window.isSecureContext) { statusEl.textContent = "This browser has no tilt sensor over this connection. Dragging still works."; return; }
  window.addEventListener("deviceorientation", onOri, true);
  window.addEventListener("devicemotion", onMotion, true);
  tiltBtn.hidden = true; recenterBtn.hidden = false;
  statusEl.textContent = "Tilt on. Tilt the phone, or shake it to wiggle the letters.";
  setTimeout(() => { if (!G.on) statusEl.textContent = "No tilt sensor reported (desktop?). Dragging still works."; }, 1500);
});
recenterBtn.addEventListener("click", () => { if (G.last) G.base = { ...G.last }; });

/* ---------- spring rig: pointer drag / hover / device tilt -> smoothed x,y in about [-1,1] ---------- */
class Rig {
  constructor(stage, onFrame) {
    Object.assign(this, { stage, onFrame, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, drag: false, hover: false, visible: true, t0: Math.random() * 6, touched: 0 });
    const upd = (e) => {
      const r = stage.getBoundingClientRect();
      this.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.2, 1.2);
      this.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.2, 1.2);
      this.touched = performance.now();
    };
    stage.addEventListener("pointerdown", (e) => { this.drag = true; try { stage.setPointerCapture(e.pointerId); } catch (_) {} upd(e); this.onDown && this.onDown(e); });
    stage.addEventListener("pointermove", (e) => { if (this.drag || e.pointerType === "mouse") { this.hover = e.pointerType === "mouse"; upd(e); } });
    const end = (e) => { this.drag = false; if (e.pointerType !== "mouse") { this.tx = 0; this.ty = 0; } };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end); stage.addEventListener("lostpointercapture", end);
    stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { this.hover = false; this.tx = 0; this.ty = 0; } });
    rigs.push(this);
  }
  step(dt, t) {
    const idle = !REDUCED && !G.on && !this.drag && !this.hover && performance.now() - this.touched > 1800;
    const tgx = (this.drag || this.hover ? this.tx : 0) + G.gx * (this.drag ? 0.3 : 1) + (idle ? 0.1 * Math.sin(t * 0.8 + this.t0) : 0);
    const tgy = (this.drag || this.hover ? this.ty : 0) + G.gy * (this.drag ? 0.3 : 1) + (idle ? 0.07 * Math.cos(t * 0.65 + this.t0) : 0);
    const k = this.drag ? 160 : 85, c = this.drag ? 18 : 8.5;
    this.vx += (k * (tgx - this.x) - c * this.vx) * dt; this.x += this.vx * dt;
    this.vy += (k * (tgy - this.y) - c * this.vy) * dt; this.y += this.vy * dt;
    this.onFrame && this.onFrame(this, t);
  }
}
const rigs = [];
const wigglers = [];
let last = performance.now(), frame = 0;
function updateVisibility() {
  const h = innerHeight;
  const chk = (o) => { const r = o.stage.getBoundingClientRect(); o.visible = r.bottom > -100 && r.top < h + 100; };
  rigs.forEach(chk); wigglers.forEach(chk);
}
function loop(now) {
  const dt = Math.min(0.034, (now - last) / 1000); last = now; const t = now / 1000;
  if (frame++ % 6 === 0) updateVisibility();
  G.gx = lerp(G.gx, G.tx, 0.18); G.gy = lerp(G.gy, G.ty, 0.18);
  for (const r of rigs) if (r.visible) r.step(dt, t);
  for (const w of wigglers) if (w.visible) w.step(dt);
  requestAnimationFrame(loop);
}

/* ---------- fit text to the stage ---------- */
const fitters = [];
function fit(stage, measureEl, setOn, frac, hFrac) {
  const run = () => {
    setOn.style.setProperty("--fs", "100px");
    const w = measureEl.offsetWidth || 1;
    const px = Math.min(100 * (stage.clientWidth * frac) / w, stage.clientHeight * hFrac);
    setOn.style.setProperty("--fs", px.toFixed(1) + "px");
  };
  fitters.push(run); run();
}

/* ---------- 1. 3D extruded heading ---------- */
function buildExtrude(stage) {
  const text = stage.dataset.text;
  const wrap = el("div", "ex"), obj = el("div", "ex-obj"), shadow = el("div", "ex-shadow");
  const N = 16, D = 1.7;
  for (let i = 0; i < N; i++) {
    const l = el("div", "ex-l " + (i === 0 ? "ex-face" : i === 1 ? "ex-rim" : "ex-side"), text);
    const z = (N / 2 - i) * D;
    l.style.transform = `translateZ(${z.toFixed(2)}px)`;
    if (i > 1) l.style.color = mix([0, 168, 138], [2, 46, 40], (i - 2) / (N - 3));
    if (i > 0) l.setAttribute("aria-hidden", "true");
    obj.append(l);
  }
  wrap.append(obj); stage.append(shadow, wrap); stage.setAttribute("role", "img"); stage.setAttribute("aria-label", text);
  fit(stage, obj, obj, 0.86, 0.5);
  new Rig(stage, (r) => {
    obj.style.transform = `rotateX(${(-r.y * 32).toFixed(2)}deg) rotateY(${(r.x * 46).toFixed(2)}deg)`;
    shadow.style.transform = `translateX(${(-r.x * 34).toFixed(1)}px) scaleX(${(1 + Math.abs(r.x) * 0.25).toFixed(3)})`;
  });
}

/* ---------- 2. springy letter wiggle ---------- */
function buildWiggle(stage) {
  const text = stage.dataset.text;
  const outer = el("div", "wline"), line = el("div", "wtxt");
  outer.append(line);
  const L = [...text].map((ch) => { const s = el("span", "wl", ch); line.append(s); return { s, y: 0, vy: 0, r: 0, vr: 0, sc: 0, vsc: 0, x: 0, vx: 0, cx: 0, cool: 0 }; });
  stage.append(outer); stage.setAttribute("role", "img"); stage.setAttribute("aria-label", text);
  fit(stage, line, outer, 0.88, 0.5);
  const W = { visible: true, active: false, L };
  const measure = () => { L.forEach((l) => { l.cx = l.s.offsetLeft + l.s.offsetWidth / 2; }); };
  fitters.push(measure); document.fonts.ready.then(() => requestAnimationFrame(measure)); setTimeout(measure, 300);
  W.stage = stage;
  const kick = (i, p, delay) => {
    const go = () => { const l = L[i]; if (!l) return;
      l.vy -= 420 * p; l.vr += (Math.random() < 0.5 ? -1 : 1) * (280 + Math.random() * 240) * p; l.vsc += 5.2 * p; l.vx += (Math.random() - 0.5) * 150 * p; W.active = true; };
    delay ? setTimeout(go, delay) : go();
  };
  const ripple = (i, p) => { kick(i, p); for (let d = 1; d < L.length; d++) { const q = p * Math.pow(0.62, d); if (q < 0.08) break; kick(i - d, q, d * 55); kick(i + d, q, d * 55); } };
  const nearest = (clientX) => { const lr = line.getBoundingClientRect(); const px = clientX - lr.left; let best = 0, bd = 1e9; L.forEach((l, i) => { const d = Math.abs(l.cx - px); if (d < bd) { bd = d; best = i; } }); return best; };
  let lx = null, lt = 0;
  stage.addEventListener("pointerdown", (e) => { try { stage.setPointerCapture(e.pointerId); } catch (_) {} lx = e.clientX; lt = performance.now(); ripple(nearest(e.clientX), 1); });
  stage.addEventListener("pointermove", (e) => {
    if (lx == null && e.pointerType !== "mouse") return;
    const now = performance.now(), dx = e.clientX - (lx ?? e.clientX), dtm = Math.max(8, now - lt), speed = Math.abs(dx) / dtm * 1000;
    lx = e.clientX; lt = now;
    const lr = line.getBoundingClientRect(), px = e.clientX - lr.left;
    L.forEach((l, i) => { const prox = clamp(1 - Math.abs(l.cx - px) / 46, 0, 1); if (prox > 0 && speed > 220 && now - l.cool > 140) { l.cool = now; kick(i, clamp(speed / 1600, 0.18, 0.9) * prox); } });
  });
  const up = () => { lx = null; };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  W.all = (p = 1) => L.forEach((_, i) => kick(i, p * (0.7 + Math.random() * 0.4), i * 28));
  W.step = (dt) => {
    if (!W.active) return;
    let moving = false;
    for (const l of L) {
      l.vy += (-230 * l.y - 10 * l.vy) * dt; l.y += l.vy * dt;
      l.vr += (-210 * l.r - 8 * l.vr) * dt; l.r += l.vr * dt;
      l.vsc += (-270 * l.sc - 11 * l.vsc) * dt; l.sc += l.vsc * dt;
      l.vx += (-200 * l.x - 9 * l.vx) * dt; l.x += l.vx * dt;
      const e = clamp(Math.abs(l.y) / 22 + Math.abs(l.r) / 34 + Math.abs(l.sc), 0, 1);
      const small = Math.abs(l.y) + Math.abs(l.vy) * 0.05 + Math.abs(l.r) + Math.abs(l.vr) * 0.05 + Math.abs(l.sc) * 20 + Math.abs(l.x) < 0.08;
      if (small) { l.y = l.r = l.sc = l.x = l.vy = l.vr = l.vsc = l.vx = 0; l.s.style.transform = ""; l.s.style.color = ""; l.s.style.textShadow = ""; }
      else { moving = true;
        l.s.style.transform = `translate3d(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px,0) rotate(${l.r.toFixed(2)}deg) scale(${(1 + l.sc).toFixed(3)})`;
        l.s.style.color = mix(CHROME, TEAL, e);
        l.s.style.textShadow = e > 0.12 ? `0 0 ${(e * 16).toFixed(1)}px rgba(0,201,167,${(e * 0.8).toFixed(2)})` : ""; }
    }
    W.active = moving;
  };
  wigglers.push(W);
  shakeHandlers.push((p) => W.all(p));
  return W;
}
$$("[data-wiggle-all]").forEach((b) => b.addEventListener("click", () => wigglers.forEach((w) => w.all(1))));

/* ---------- 3. parallax depth layers ---------- */
function buildParallax(stage) {
  const layers = [];
  const add = (cls, depth, inner) => { const d = el("div", "px-l " + cls); if (inner) inner(d); stage.append(d); layers.push({ d, depth }); return d; };
  add("px-grid", 6);
  add("px-ghost", 14, (d) => { d.textContent = "SKR"; });
  add("px-logo", 30, (d) => { const i = el("img"); i.src = "logo.jpg"; i.alt = ""; d.append(i); });
  const hin = el("div", "px-hin"); hin.append(el("span", "", "Seeker"), el("span", "t", "Passport"));
  const head = add("px-head", 52, (d) => { d.append(hin); });
  add("", 78, (d) => { const c = el("span", "px-chip", "READ-ONLY"); c.style.cssText = "position:absolute;right:8%;bottom:11%"; d.append(c); });
  add("px-dots", 100, (d) => {
    [[16, 22, 6, 0], [62, 14, 4, 1], [84, 70, 7, 0], [30, 82, 4, 1], [50, 52, 3, 0], [92, 30, 3, 1]].forEach(([x, y, s, c]) => { const i = el("i", c ? "c" : ""); i.style.cssText = `left:${x}%;top:${y}%;width:${s}px;height:${s}px`; d.append(i); });
  });
  const ghost = layers[1].d;
  fit(stage, hin, head, 0.64, 0.3);
  fitters.push(() => { ghost.style.setProperty("--gfs", (stage.clientHeight * 0.95) + "px"); }); ghost.style.setProperty("--gfs", (stage.clientHeight * 0.95) + "px");
  new Rig(stage, (r) => { layers.forEach(({ d, depth }) => { d.style.transform = `translate3d(${(-r.x * depth * 0.42).toFixed(2)}px,${(-r.y * depth * 0.32).toFixed(2)}px,0)`; }); });
}

/* ---------- 4. chrome sheen ---------- */
function buildChrome(stage) {
  const text = stage.dataset.text;
  const w = el("div", "ch-wrap"), t = el("div", "ch-text", text);
  w.append(t); stage.append(w); stage.setAttribute("role", "img"); stage.setAttribute("aria-label", text);
  fit(stage, t, t, 0.86, 0.42);
  new Rig(stage, (r, time) => {
    const drift = REDUCED ? 0 : Math.sin(time * 0.6) * 0.08;
    t.style.setProperty("--mx", (50 + (r.x + drift) * 52).toFixed(1) + "%");
    t.style.setProperty("--my", (38 + r.y * 55).toFixed(1) + "%");
    t.style.setProperty("--sx", (50 + (r.x + drift) * 70).toFixed(1) + "%");
    t.style.setProperty("--ang", (172 + r.x * 26 - r.y * 14).toFixed(1) + "deg");
    t.style.transform = `perspective(500px) rotateY(${(r.x * 10).toFixed(2)}deg) rotateX(${(-r.y * 9).toFixed(2)}deg)`;
  });
}

/* ---------- 5. live counter with 3D flip digits ---------- */
const counters = [];
let counterValue = 2868455;
function buildCounter(stage) {
  const wrap = el("div", "cn"), row = el("div", "cn-row");
  wrap.append(row); stage.append(wrap);
  const cells = [];
  const fmt = (n) => n.toLocaleString("en-US");
  const make = (str) => { row.textContent = ""; cells.length = 0;
    [...str].forEach((ch) => { if (ch === ",") { row.append(el("span", "cn-c", ",")); cells.push(null); return; }
      const d = el("div", "cn-d"), f = el("div", "cn-f", ch); d.append(f); row.append(d); cells.push({ d, f, ch }); }); };
  make(fmt(counterValue));
  fit(stage, row, row, 0.9, 0.55);
  const set = (n) => {
    const s = fmt(n);
    if (s.length !== cells.length) { make(s); fitters.forEach((f) => f()); return; }
    [...s].forEach((ch, i) => { const c = cells[i]; if (!c || c.ch === ch) return; c.ch = ch;
      const old = c.f, nw = el("div", "cn-f", ch); c.d.append(nw); c.f = nw;
      if (!REDUCED) {
        old.animate([{ transform: "rotateX(0)", opacity: 1 }, { transform: "rotateX(95deg) translateZ(6px)", opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,.1,.6,1)", fill: "forwards" }).onfinish = () => old.remove();
        nw.animate([{ transform: "rotateX(-95deg) translateZ(6px)", opacity: 0, color: "#00c9a7" }, { transform: "rotateX(8deg)", opacity: 1, color: "#00c9a7", offset: 0.72 }, { transform: "rotateX(0)", opacity: 1, color: "#e8e8e8" }], { duration: 640, easing: "cubic-bezier(.2,.8,.3,1)", delay: 40, fill: "backwards" });
      } else old.remove();
    });
  };
  counters.push(set);
  stage.addEventListener("pointerdown", () => { counterValue += 20000 + Math.floor(Math.random() * 70000); counters.forEach((f) => f(counterValue)); });
  new Rig(stage, (r) => { row.style.transform = `rotateX(${(-r.y * 24).toFixed(2)}deg) rotateY(${(r.x * 34).toFixed(2)}deg)`; });
}
setInterval(() => { if (document.hidden) return; counterValue += 5 + Math.floor(Math.random() * 140); counters.forEach((f) => f(counterValue)); }, 1500);

/* ---------- boot ---------- */
$$(".stage").forEach((st) => {
  st.style.height = (st.dataset.h || 150) + "px";
  ({ extrude: buildExtrude, wiggle: buildWiggle, parallax: buildParallax, chrome: buildChrome, counter: buildCounter })[st.dataset.kind](st);
});
const refit = () => fitters.forEach((f) => f());
addEventListener("resize", refit);
document.fonts.ready.then(refit);
Promise.all(["800 40px Inter", "800 40px Syne", "600 40px 'JetBrains Mono'"].map((f) => document.fonts.load(f))).then(refit).catch(() => {});
requestAnimationFrame(loop);
window.__lab = { G, rigs, wigglers, refit };
})();
