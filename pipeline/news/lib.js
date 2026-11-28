// Motion-graphics kit for the "IA em 1 minuto" news format. Everything is a pure function of the time t (seconds):
// no CSS transitions, no requestAnimationFrame, so any frame can be drawn in any order.
export const FPS = 30;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const pr = (t, t0, d) => clamp((t - t0) / d);
export const E = {
  lin: (x) => x,
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outQuint: (x) => 1 - Math.pow(1 - x, 5),
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outBack: (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
  smooth: (x) => x * x * (3 - 2 * x),
  smoother: (x) => x * x * x * (x * (x * 6 - 15) + 10),
};
// 0 -> 1 with an overshoot (cards, tags, icons)
export const pop = (t, t0, d = 0.42, s = 2.0) => (t < t0 ? 0 : E.outBack(clamp((t - t0) / d), s));
// fade/slide-in amount with an ease
export const ein = (t, t0, d = 0.3, e = E.outCubic) => e(pr(t, t0, d));
// stamp slam: scale from `from` down to 1 (accelerating into the hit), then a small settle
export function slam(t, t0, d = 0.14, from = 2.3) {
  if (t < t0 - d) return { s: from, o: 0, hit: 0 };
  if (t < t0) { const x = E.inCubic(pr(t, t0 - d, d)); return { s: lerp(from, 1, x), o: clamp(x * 2.5), hit: 0 }; }
  const k = t - t0;
  return { s: 1 - 0.07 * Math.exp(-k / 0.05) * Math.cos(k * 40), o: 1, hit: Math.exp(-k / 0.12) };
}
// deterministic pseudo random
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ DOM helpers
export function el(tag, cls, parent, html) {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html !== undefined) d.innerHTML = html;
  if (parent) parent.appendChild(d);
  return d;
}
export function box(parent, x, y, w, h, cls = "", html) {
  const d = el("div", "abs " + cls, parent, html);
  Object.assign(d.style, { left: x + "px", top: y + "px" });
  if (w != null) d.style.width = w + "px";
  if (h != null) d.style.height = h + "px";
  return d;
}
// transform: c = centred on its left/top point
export function tf(d, { x = 0, y = 0, s = 1, sx, sy, r = 0, o, blur, rx, ry, c = false } = {}) {
  let t = c ? "translate(-50%,-50%) " : "";
  t += `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
  if (rx || ry) t += ` perspective(1400px) rotateX(${(rx || 0).toFixed(2)}deg) rotateY(${(ry || 0).toFixed(2)}deg)`;
  if (r) t += ` rotate(${r.toFixed(3)}deg)`;
  t += ` scale(${(sx ?? s).toFixed(4)},${(sy ?? s).toFixed(4)})`;
  d.style.transform = t;
  if (o !== undefined) { d.style.opacity = clamp(o).toFixed(3); d.style.visibility = o <= 0.001 ? "hidden" : "visible"; }
  if (blur !== undefined) d.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none";
}
export function svg(parent, x, y, w, h, inner, cls = "") {
  const d = box(parent, x, y, w, h, cls);
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible">${inner}</svg>`;
  d.q = (s) => d.querySelector(s);
  d.qa = (s) => [...d.querySelectorAll(s)];
  return d;
}

// ------------------------------------------------------------------ palette
export const COL = {
  ink: "#070A14", panel: "#121A30", white: "#F5F7FF", muted: "#9AA6C8",
  yellow: "#FFD23F", red: "#FF3D57", green: "#2EE59D", cyan: "#38C8FF", amber: "#FFB020", purple: "#9B6BFF", blue: "#3D7BFF",
};
export const MOOD = {
  green: [46, 229, 157], red: [255, 61, 87], cyan: [56, 200, 255], amber: [255, 176, 32], purple: [155, 107, 255], blue: [61, 123, 255],
};

// ------------------------------------------------------------------ components
export function Tag(parent, x, y, text, { bg = COL.yellow, fg = "#111", size = 34, dot = null, c = true } = {}) {
  const d = box(parent, x, y, null, null, "tag");
  d.style.background = bg; d.style.color = fg; d.style.fontSize = size + "px";
  d.innerHTML = (dot ? `<span class="tdot" style="background:${dot}"></span>` : "") + text;
  return {
    el: d,
    draw(t, t0, { dy = 26, d: dur = 0.36, out = null } = {}) {
      const k = pop(t, t0, dur, 1.8), o = clamp((t - t0) / 0.12) * (out == null ? 1 : 1 - pr(t, out, 0.2));
      tf(d, { c, y: (1 - Math.min(1, k)) * dy, s: 0.6 + 0.4 * k, o });
    },
  };
}
export function Stamp(parent, x, y, text, { color = COL.red, size = 150, rot = -7, fill = "rgba(8,10,20,0.55)" } = {}) {
  const d = box(parent, x, y, null, null, "stamp");
  Object.assign(d.style, { color, borderColor: color, fontSize: size + "px", background: fill, boxShadow: `inset 0 0 0 6px ${fill}, inset 0 0 0 10px ${color}55` });
  d.textContent = text;
  return {
    el: d, rot,
    draw(t, t0, extraR = 0) { const k = slam(t, t0); tf(d, { c: true, s: k.s, r: rot + extraR, o: k.o }); return k.hit; },
  };
}
// a big number (Anton) with a label
export function Big(parent, x, y, { size = 300, color = COL.white, cls = "" } = {}) {
  const d = box(parent, x, y, null, null, "big " + cls);
  d.style.fontSize = size + "px"; d.style.color = color;
  return d;
}
// line chart: pts in [0..1]^2 (x right, y up), drawn into w x h; returns draw(progress)
export function Chart(parent, x, y, w, h, pts, { color = COL.green, width = 12, area = true, id = "c" + Math.floor(Math.random() * 1e9), dot = true } = {}) {
  const P = pts.map(([u, v]) => [u * w, (1 - v) * h]);
  let dpath = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 1; i < P.length; i++) dpath += ` L${P[i][0].toFixed(1)},${P[i][1].toFixed(1)}`;
  const grid = [0.25, 0.5, 0.75].map((v) => `<line x1="0" x2="${w}" y1="${v * h}" y2="${v * h}" stroke="rgba(255,255,255,0.07)" stroke-width="2" stroke-dasharray="10 12"/>`).join("");
  const inner = `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}k"><rect class="clip" x="-20" y="-400" width="0" height="${h + 800}"/></clipPath></defs>${grid}
    ${area ? `<path class="area" d="${dpath} L${w},${h + 30} L0,${h + 30} Z" fill="url(#${id}g)" clip-path="url(#${id}k)"/>` : ""}
    <path class="glow" d="${dpath}" fill="none" stroke="${color}" stroke-opacity="0.35" stroke-width="${width * 2.6}" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="line" d="${dpath}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>
    ${dot ? `<g class="head"><circle r="34" fill="${color}" fill-opacity="0.25"/><circle r="17" fill="#fff"/><circle r="11" fill="${color}"/></g>` : ""}`;
  const s = svg(parent, x, y, w, h, inner, "chart");
  const line = s.q(".line"), glow = s.q(".glow"), head = s.q(".head"), clip = s.q(".clip");
  const L = line.getTotalLength();
  line.style.strokeDasharray = glow.style.strokeDasharray = `${L} ${L}`;
  return {
    el: s, L,
    draw(p, t = 0) {
      p = clamp(p);
      line.style.strokeDashoffset = glow.style.strokeDashoffset = (L * (1 - p)).toFixed(1);
      const q = line.getPointAtLength(L * p);
      if (clip) clip.setAttribute("width", (q.x + 20).toFixed(1));
      if (head) { const pulse = 1 + 0.18 * Math.sin(t * 9); head.setAttribute("transform", `translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) scale(${pulse.toFixed(3)})`); head.style.opacity = p > 0.01 ? 1 : 0; }
      return q;
    },
    color(c) { line.setAttribute("stroke", c); glow.setAttribute("stroke", c); },
  };
}
// a random walk that ends where we want, for charts
export function walk(n, seed, y0, y1, jitter = 0.05, shape = (u) => u) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const base = lerp(y0, y1, shape(u));
    out.push([u, base + (i === 0 || i === n - 1 ? 0 : (r() - 0.5) * 2 * jitter)]);
  }
  return out;
}

// ------------------------------------------------------------------ SVG icons (strings)
export const ICON = {
  person: (fill = "#fff") => `<circle cx="100" cy="70" r="44" fill="${fill}"/><path d="M18 200 C 22 135, 60 118, 100 118 C 140 118, 178 135, 182 200 Z" fill="${fill}"/>`,
  spy: () => `<g><ellipse cx="200" cy="128" rx="190" ry="26" fill="#0b0f1c" stroke="#fff" stroke-width="6"/>
      <path d="M78 128 C 84 40, 120 18, 200 18 C 280 18, 316 40, 322 128 Z" fill="#0b0f1c" stroke="#fff" stroke-width="6"/>
      <path d="M86 104 C 150 92, 250 92, 314 104 L 318 124 C 250 112, 150 112, 82 124 Z" fill="${COL.red}"/>
      <path d="M110 150 C 112 250, 150 300, 200 300 C 250 300, 288 250, 290 150 Z" fill="#0b0f1c" stroke="#fff" stroke-width="6"/>
      <rect x="112" y="176" width="78" height="44" rx="20" fill="#000" stroke="#fff" stroke-width="6"/>
      <rect x="210" y="176" width="78" height="44" rx="20" fill="#000" stroke="#fff" stroke-width="6"/>
      <line x1="190" y1="192" x2="210" y2="192" stroke="#fff" stroke-width="6"/>
      <path d="M40 420 L 120 300 L 200 360 L 280 300 L 360 420 Z" fill="#0b0f1c" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
      <path d="M120 300 L 200 420 L 280 300" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></g>`,
  chip: (s = 640) => {
    const pins = [];
    for (let i = 0; i < 9; i++) {
      const p = 110 + i * 52.5;
      pins.push(`<rect x="${p - 11}" y="22" width="22" height="70" rx="6"/>`, `<rect x="${p - 11}" y="${s - 92}" width="22" height="70" rx="6"/>`,
        `<rect x="22" y="${p - 11}" width="70" height="22" rx="6"/>`, `<rect x="${s - 92}" y="${p - 11}" width="70" height="22" rx="6"/>`);
    }
    const cores = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) cores.push(`<rect class="core" x="${190 + i * 45}" y="${190 + j * 45}" width="38" height="38" rx="5"/>`);
    return `<defs><linearGradient id="pkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3350"/><stop offset="1" stop-color="#121829"/></linearGradient>
      <linearGradient id="die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4d5a80"/><stop offset="0.5" stop-color="#23304f"/><stop offset="1" stop-color="#3a4668"/></linearGradient></defs>
      <g fill="#E8B34B">${pins.join("")}</g>
      <rect x="80" y="80" width="${s - 160}" height="${s - 160}" rx="38" fill="url(#pkg)" stroke="#5b6890" stroke-width="5"/>
      <rect class="dieglow" x="150" y="150" width="${s - 300}" height="${s - 300}" rx="22" fill="${COL.cyan}" opacity="0"/>
      <rect x="160" y="160" width="${s - 320}" height="${s - 320}" rx="18" fill="url(#die)" stroke="#8090c0" stroke-width="3"/>
      <g class="cores" fill="#33416a">${cores.join("")}</g>
      <text class="ia" x="${s / 2}" y="${s / 2 + 62}" text-anchor="middle" font-family="Anton" font-size="190" fill="#fff" opacity="0.92">IA</text>`;
  },
  dome: (c = "#F5F7FF") => `<g fill="${c}"><rect x="196" y="0" width="8" height="46"/><path d="M204 4 L 250 16 L 204 28 Z" fill="${COL.red}"/>
      <rect x="182" y="44" width="36" height="34" rx="4"/><path d="M110 170 C 110 96, 290 96, 290 170 Z"/><rect x="96" y="168" width="208" height="20" rx="4"/>
      <g>${Array.from({ length: 7 }, (_, i) => `<rect x="${112 + i * 28}" y="192" width="14" height="72" rx="3"/>`).join("")}</g>
      <rect x="20" y="262" width="360" height="22" rx="4"/>${Array.from({ length: 11 }, (_, i) => `<rect x="${34 + i * 32}" y="290" width="14" height="70" rx="3"/>`).join("")}
      <rect x="0" y="358" width="400" height="30" rx="5"/><rect x="-20" y="386" width="440" height="20" rx="5" opacity="0.6"/></g>`,
  building: (c = "#F5F7FF", label = "") => `<g><rect x="40" y="40" width="200" height="380" rx="10" fill="#18213a" stroke="${c}" stroke-width="6"/>
      ${Array.from({ length: 24 }, (_, i) => `<rect x="${70 + (i % 4) * 40}" y="${80 + Math.floor(i / 4) * 52}" width="22" height="30" rx="3" fill="${COL.yellow}" opacity="${0.35 + 0.5 * ((i * 7) % 5) / 5}"/>`).join("")}
      <rect x="110" y="370" width="60" height="50" fill="${c}" opacity="0.8"/>${label ? `<text x="140" y="26" text-anchor="middle" font-family="Inter" font-weight="900" font-size="34" fill="${c}" letter-spacing="3">${label}</text>` : ""}</g>`,
  door: () => `<g><rect x="0" y="0" width="420" height="640" rx="8" fill="#0d1222" stroke="#c9d2ee" stroke-width="10"/>
      <rect x="18" y="18" width="384" height="622" fill="#ffefb0" opacity="0.85"/><rect x="18" y="18" width="384" height="622" fill="url(#light)"/></g>`,
  doorPanel: () => `<g><rect x="0" y="0" width="384" height="622" rx="4" fill="#3a2a22" stroke="#1d140f" stroke-width="6"/>
      <rect x="40" y="40" width="304" height="230" rx="10" fill="none" stroke="#5a4335" stroke-width="10"/><rect x="40" y="320" width="304" height="250" rx="10" fill="none" stroke="#5a4335" stroke-width="10"/>
      <circle cx="330" cy="310" r="18" fill="#E8B34B"/><rect x="300" y="300" width="34" height="12" rx="6" fill="#E8B34B"/></g>`,
  shield: () => `<path d="M200 10 L 380 70 C 380 220, 330 340, 200 410 C 70 340, 20 220, 20 70 Z" fill="#101a33" stroke="${COL.cyan}" stroke-width="12" stroke-linejoin="round"/>
      <path d="M200 50 L 345 98 C 343 222, 300 318, 200 372 C 100 318, 57 222, 55 98 Z" fill="none" stroke="${COL.cyan}" stroke-opacity="0.35" stroke-width="5"/>`,
  lock: () => `<g><path d="M150 210 L 150 160 C 150 110, 250 110, 250 160 L 250 210" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/>
      <rect x="120" y="200" width="160" height="130" rx="20" fill="${COL.yellow}"/><circle cx="200" cy="255" r="18" fill="#111"/><rect x="192" y="262" width="16" height="40" rx="6" fill="#111"/></g>`,
  magnifier: () => `<g><circle cx="150" cy="150" r="118" fill="rgba(120,200,255,0.12)" stroke="#fff" stroke-width="22"/><circle cx="150" cy="150" r="98" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="5"/>
      <path d="M100 95 C 120 75, 150 70, 175 78" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.7"/>
      <rect x="236" y="226" width="44" height="150" rx="20" fill="#E8B34B" transform="rotate(-45 258 300)"/></g>`,
  mic: () => `<g><rect x="70" y="0" width="100" height="170" rx="50" fill="#d9dfef"/><g stroke="#8a93ad" stroke-width="5">${Array.from({ length: 6 }, (_, i) => `<line x1="78" x2="162" y1="${30 + i * 22}" y2="${30 + i * 22}"/>`).join("")}</g>
      <path d="M40 120 C 40 230, 200 230, 200 120" fill="none" stroke="#d9dfef" stroke-width="14"/><rect x="113" y="215" width="14" height="70" fill="#d9dfef"/><rect x="60" y="280" width="120" height="16" rx="8" fill="#d9dfef"/></g>`,
  ring: () => `<g><circle cx="200" cy="230" r="150" fill="none" stroke="#E8B34B" stroke-width="36"/><circle cx="200" cy="230" r="150" fill="none" stroke="#fff3c0" stroke-width="6" stroke-dasharray="40 900" stroke-dashoffset="-120"/></g>`,
  gem: () => `<g><path d="M150 0 L 250 0 L 290 50 L 200 140 L 110 50 Z" fill="#bfe9ff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="M110 50 L 290 50 M150 0 L 175 50 L 200 140 L 225 50 L 250 0" fill="none" stroke="#7cc6ec" stroke-width="5"/></g>`,
  usFlag: () => `<g><rect width="300" height="190" rx="10" fill="#fff"/>${Array.from({ length: 7 }, (_, i) => `<rect y="${i * 27.2}" width="300" height="13.6" fill="#D22F3F"/>`).join("")}
      <rect width="130" height="102" fill="#2B4EA2"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${20 + (i % 4) * 30}" cy="${20 + Math.floor(i / 4) * 30}" r="6" fill="#fff"/>`).join("")}</g>`,
  cnFlag: () => `<g><rect width="300" height="190" rx="10" fill="#DE2910"/><path d="M60 30 L 70 60 L 102 60 L 76 78 L 86 108 L 60 90 L 34 108 L 44 78 L 18 60 L 50 60 Z" fill="#FFDE00"/>
      ${[[125, 22], [145, 46], [145, 78], [125, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#FFDE00"/>`).join("")}</g>`,
  coins: () => `<g>${Array.from({ length: 7 }, (_, i) => `<ellipse cx="120" cy="${200 - i * 26}" rx="100" ry="30" fill="#E8B34B" stroke="#9c6f1b" stroke-width="5"/>`).join("")}
      <text x="120" y="52" text-anchor="middle" font-family="Anton" font-size="60" fill="#7a5512">$</text></g>`,
};
