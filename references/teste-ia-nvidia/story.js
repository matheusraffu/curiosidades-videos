// "IA em 1 minuto": a volta do chefe da Nvidia. One scene per beat; cut = phrase start - 0.12 s, reactions = word - 2 frames.
import { PHRASES } from "../web/timing.js";
import { E, clamp, lerp, pr, pop, ein, slam, el, box, tf, svg, COL, Tag, Stamp, Big, Chart, ICON, rng, hash } from "./lib.js";

const PH = PHRASES;
const pa = (i) => PH[i].a;
const W = (i, w) => {
  const k = PH[i].words.findIndex((x) => x.w.toLowerCase() === w.toLowerCase());
  if (k < 0) throw new Error(`word ${w} not in phrase ${i}: ${PH[i].text}`);
  return PH[i].words[k].a;
};
const C = (i) => pa(i) - 0.12;
const R = (i, w) => W(i, w) - 2 / 30;

// ---------------------------------------------------------------- shared pieces
function src(root, text, y = 1212) { const d = box(root, 540, y, null, null, "src"); d.textContent = text; return d; }
function showSrc(d, t, t0) { tf(d, { c: true, o: ein(t, t0, 0.3), y: 10 * (1 - ein(t, t0, 0.3)) }); }
function Calendar(root, cx, cy, w, h, month, head = COL.red) {
  const c = box(root, cx, cy, w, h, "card");
  Object.assign(c.style, { background: "#F5F7FF", overflow: "hidden", border: "none" });
  const hd = box(c, 0, 0, w, Math.round(h * 0.24));
  hd.style.background = head;
  hd.innerHTML = `<div class="k" style="color:#fff;font-size:${Math.round(w * 0.085)}px;text-align:center;line-height:${Math.round(h * 0.24)}px;letter-spacing:6px">${month}</div>`;
  for (const rx of [0.1, 0.9]) { const ring = box(c, w * rx - 14, 14, 28, 60); Object.assign(ring.style, { background: "#0b0f1c", borderRadius: "14px", opacity: 0.8 }); }
  const nb = box(c, 0, Math.round(h * 0.24), w, Math.round(h * 0.76));
  nb.style.perspective = "900px";
  const num = box(nb, 0, 0, w, Math.round(h * 0.76), "big");
  Object.assign(num.style, { color: "#111522", fontSize: Math.round(h * 0.56) + "px", textAlign: "center", lineHeight: Math.round(h * 0.76) + "px", transformOrigin: "50% 50%" });
  return {
    el: c,
    draw(t, t0, d, from, to) {
      const v = lerp(from, to, E.inOutCubic(pr(t, t0, d)));
      let day = Math.floor(v + 1e-6), fr = v - day, rx = 0;
      if (day >= to) { day = to; fr = 0; }
      if (fr > 0 && fr < 0.5) rx = -180 * fr; else if (fr >= 0.5) { day += 1; rx = 180 * (1 - fr); }
      num.textContent = String(day);
      num.style.transform = `rotateX(${rx.toFixed(1)}deg)`;
    },
  };
}
function chipSvg(root, x, y, size) {
  const s = svg(root, x, y, 640, 640, ICON.chip(640));
  s.style.transformOrigin = "0 0";
  s.style.transform = `scale(${size / 640})`;
  const wrap = box(root, x, y, size, size);
  root.removeChild(s); wrap.appendChild(s); s.style.left = "0px"; s.style.top = "0px";
  wrap.q = (q) => s.querySelector(q); wrap.qa = (q) => [...s.querySelectorAll(q)];
  return wrap;
}
function chipLight(chip, t, t0) {
  const g = clamp((t - t0) / 0.5);
  chip.q(".dieglow").setAttribute("opacity", (0.55 * g * (0.75 + 0.25 * Math.sin(t * 8))).toFixed(3));
  chip.qa(".core").forEach((c, i) => {
    const on = g > 0 && hash(i * 1.7 + Math.floor(t * 8)) > 0.45;
    c.setAttribute("fill", on ? COL.cyan : "#33416a");
  });
  chip.q(".ia").setAttribute("fill", g > 0 ? COL.yellow : "#fff");
}
const pts = (arr) => arr.map(([u, v]) => [u, v]);

// ---------------------------------------------------------------- the film
export function buildScenes(ctx, DUR) {
  const cue = (k, t) => { ctx.cues[k] = t; return t; };
  const S = [];

  // 1. HOOK: the comeback was worth almost a trillion
  S.push({
    name: "hook", t0: 0, mood: "green", wm: "TRILHÃO", still: false,
    build(r) {
      const P1 = [[0, 0.16], [0.06, 0.2], [0.12, 0.17], [0.18, 0.24], [0.25, 0.22], [0.31, 0.3], [0.37, 0.27], [0.43, 0.35], [0.5, 0.33], [0.56, 0.42],
        [0.62, 0.4], [0.68, 0.48], [0.74, 0.45], [0.8, 0.55], [0.86, 0.52], [0.9, 0.62], [1, 0.96]];
      this.cam = box(r, 0, 0, 1080, 1920); this.cam.style.transformOrigin = "330px 960px";
      this.ch = Chart(this.cam, 70, 560, 860, 560, P1, { color: COL.green, width: 16, id: "h1" });
      this.av = svg(this.cam, 0, 0, 200, 200, `<circle cx="100" cy="100" r="98" fill="#F5F7FF"/><g transform="translate(22,26) scale(0.78)">${ICON.person("#0b0f1c")}</g>`);
      this.cnt = Big(r, 540, 425, { size: 170, color: COL.green, cls: "glowtxt" });
      this.lbl = box(r, 540, 305, null, null, "k"); this.lbl.style.fontSize = "38px"; this.lbl.style.color = "#cfe9dc"; this.lbl.textContent = "VALOR DE MERCADO";
      this.panel = box(r, 70, 520, 940, 600, "card"); this.panel.style.background = "rgba(6,10,20,0.88)";
      this.quase = Tag(r, 540, 590, "QUASE", { bg: COL.yellow, fg: "#111", size: 42 });
      this.tri1 = Big(r, 540, 760, { size: 230, color: COL.yellow, cls: "glowtxt" }); this.tri1.textContent = "US$ 1";
      this.tri = Big(r, 540, 965, { size: 230, color: COL.yellow, cls: "glowtxt" }); this.tri.textContent = "TRILHÃO";
      this.sub = box(r, 540, 1170, null, null, "k"); this.sub.style.fontSize = "42px"; this.sub.textContent = "A MAIS EM UM DIA";
      this.tHit = cue("trilhao", R(1, "um"));
      ctx.shake(this.tHit, 26); ctx.flash(this.tHit, 0.55);
      cue("volta", pa(1));
    },
    draw(t) {
      const p = 0.42 + 0.58 * E.inOutCubic(pr(t, 0, 2.6));
      tf(this.cam, { s: 1 + 0.7 * (1 - E.inOutCubic(pr(t, 0, 1.5))) });
      const q = this.ch.draw(p, t);
      const punch = 1 + 0.06 * Math.exp(-Math.max(0, t - pa(1)) / 0.18) * (t >= pa(1) ? 1 : 0);
      tf(this.ch.el, { s: punch, o: 1 - 0.75 * ein(t, this.tHit, 0.2) });
      const ap = pop(t, pa(1) + 0.1, 0.45);
      tf(this.av, { x: 70 + q.x - 100 - 40, y: 560 + q.y - 100 - 95, s: 0.6 * ap, o: ap > 0 ? 1 - ein(t, this.tHit, 0.2) : 0 });
      const v = lerp(240, 952, E.outExpo(pr(t, 0.0, this.tHit - 0.05)));
      this.cnt.textContent = `+US$ ${Math.round(v)} BI`;
      tf(this.cnt, { c: true, s: 1 + 0.04 * Math.sin(t * 10) * (t < this.tHit ? 1 : 0) });
      tf(this.lbl, { c: true });
      const k = slam(t, this.tHit, 0.14, 2.2);
      tf(this.panel, { o: ein(t, this.tHit - 0.08, 0.12), s: 0.92 + 0.08 * ein(t, this.tHit - 0.08, 0.2) });
      tf(this.tri1, { c: true, s: k.s, o: k.o });
      const k2 = slam(t, this.tHit + 0.1, 0.14, 2.2);
      tf(this.tri, { c: true, s: k2.s, o: k2.o });
      this.quase.draw(t, this.tHit + 0.25);
      tf(this.sub, { c: true, o: ein(t, this.tHit + 0.35, 0.3), y: 16 * (1 - ein(t, this.tHit + 0.35, 0.3)) });
    },
  });

  // 2. ...and he had fallen in an espionage scandal
  S.push({
    name: "espionagem", t0: C(2), mood: "red", wm: "ESPIONAGEM", tin: "glitch",
    build(r) {
      ctx.glitch(this.t0, 0.22);
      const P2 = [[0, 0.3], [0.08, 0.36], [0.16, 0.33], [0.24, 0.45], [0.32, 0.42], [0.4, 0.55], [0.48, 0.52], [0.56, 0.66], [0.64, 0.62], [0.7, 0.78], [0.76, 0.6], [0.82, 0.5], [0.88, 0.3], [0.94, 0.22], [1, 0.06]];
      this.ch = Chart(r, 60, 560, 960, 560, P2, { color: COL.red, width: 14, id: "e2" });
      this.tag = Tag(r, 540, 335, "ESCÂNDALO", { bg: COL.red, fg: "#fff", size: 40, dot: "#fff" });
      this.spy = svg(r, 340, 420, 400, 420, ICON.spy());
      this.st = Stamp(r, 540, 1020, "ESPIONAGEM", { color: COL.red, size: 150, rot: -7 });
      this.tHit = cue("espionagem", R(2, "espionagem"));
      ctx.shake(this.tHit, 24);
      cue("spy", W(2, "escândalo") - 0.15);
    },
    draw(t) {
      this.ch.draw(0.62 + 0.38 * E.inCubic(pr(t, this.t0, 0.75)), t);
      tf(this.ch.el, { o: 1 - 0.7 * ein(t, ctx.cues.spy, 0.3) });
      this.tag.draw(t, ctx.cues.spy);
      const k = pop(t, ctx.cues.spy, 0.5, 1.6);
      tf(this.spy, { s: 0.4 + 0.6 * k, o: k > 0 ? 1 : 0, y: 30 * (1 - Math.min(1, k)), r: 3 * Math.sin(t * 2.2) });
      this.st.draw(t, this.tHit);
    },
  });

  // 3. who he is
  S.push({
    name: "nome", t0: C(3), mood: "cyan", wm: "NVIDIA", tin: "zoom",
    build(r) {
      this.tag = Tag(r, 540, 335, "QUEM É ELE", { bg: COL.cyan, fg: "#06121c", size: 38 });
      const mk = (txt, y) => { const m = box(r, 0, y, 1080, 250); m.style.overflow = "hidden"; const b = Big(m, 540, 125, { size: 250 }); b.textContent = txt; return b; };
      this.n1 = mk("JENSEN", 395); this.n2 = mk("HUANG", 625);
      this.n2.style.color = COL.cyan;
      this.ceo = Tag(r, 540, 935, "CEO DA NVIDIA", { bg: "#F5F7FF", fg: "#0b0f1c", size: 44 });
      this.num = Big(r, 395, 1105, { size: 190, color: COL.yellow, cls: "glowtxt" });
      this.lab = box(r, 520, 1045, null, null, "k"); this.lab.style.fontSize = "46px"; this.lab.style.lineHeight = "1.12"; this.lab.style.textAlign = "left";
      this.lab.innerHTML = "ANOS NO<br>COMANDO";
      this.tNum = cue("anos", W(3, "há"));
    },
    draw(t) {
      this.tag.draw(t, this.t0 + 0.05);
      const a = ein(t, W(3, "jensen") - 0.05, 0.35, E.outQuint), b = ein(t, W(3, "huang") - 0.05, 0.35, E.outQuint);
      tf(this.n1, { c: true, y: 250 * (1 - a) }); tf(this.n2, { c: true, y: 250 * (1 - b) });
      this.ceo.draw(t, W(3, "nvidia") - 0.1);
      const v = Math.round(33 * E.outCubic(pr(t, this.tNum, 0.75)));
      this.num.textContent = String(v);
      const kk = pop(t, this.tNum - 0.05, 0.4);
      tf(this.num, { c: true, s: kk, o: kk > 0 ? 1 : 0 });
      tf(this.lab, { o: ein(t, this.tNum + 0.1, 0.3), x: -20 * (1 - ein(t, this.tNum + 0.1, 0.3)) });
    },
  });

  // 4. what the company makes: the chips
  S.push({
    name: "chip", t0: C(4), mood: "green", wm: "CHIPS", tin: "whip",
    build(r) {
      this.tag = Tag(r, 540, 335, "O QUE A NVIDIA FAZ", { bg: COL.green, fg: "#04140d", size: 38 });
      const R_ = rng(7), lines = [];
      for (let i = 0; i < 14; i++) {
        const side = i % 4, k = 0.15 + 0.7 * R_();
        let d;
        if (side === 0) { const y = 440 + k * 600; d = `M220 ${y} L ${150 - R_() * 60} ${y} L ${60 - R_() * 30} ${y + (R_() - 0.5) * 200} L -40 ${y + (R_() - 0.5) * 200}`; }
        else if (side === 1) { const y = 440 + k * 600; d = `M860 ${y} L ${930 + R_() * 60} ${y} L ${1020 + R_() * 30} ${y + (R_() - 0.5) * 200} L 1120 ${y + (R_() - 0.5) * 200}`; }
        else if (side === 2) { const x = 240 + k * 600; d = `M${x} 420 L ${x} ${370 - R_() * 30} L ${x + (R_() - 0.5) * 160} 300 L ${x + (R_() - 0.5) * 160} 200`; }
        else { const x = 240 + k * 600; d = `M${x} 1060 L ${x} ${1110 + R_() * 30} L ${x + (R_() - 0.5) * 160} 1180 L ${x + (R_() - 0.5) * 160} 1230`; }
        lines.push(d);
      }
      this.tr = svg(r, 0, 0, 1080, 1300, lines.map((d) => `<path d="${d}" fill="none" stroke="${COL.cyan}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>`).join("") +
        lines.map(() => `<circle r="9" fill="#fff"/>`).join(""));
      this.paths = this.tr.qa("path"); this.dots = this.tr.qa("circle");
      this.L = this.paths.map((p) => p.getTotalLength());
      this.paths.forEach((p, i) => { p.style.strokeDasharray = `${this.L[i]} ${this.L[i]}`; });
      this.chip = chipSvg(r, 220, 420, 640);
      this.lab = Tag(r, 540, 1135, "CHIPS DE IA", { bg: COL.yellow, fg: "#111", size: 42 });
      this.tChip = cue("chips", W(4, "chips")); this.tIA = cue("ia", W(4, "inteligência"));
    },
    draw(t) {
      this.tag.draw(t, this.t0 + 0.08);
      const k = pop(t, this.t0 + 0.05, 0.55, 1.5);
      const beat = 1 + 0.05 * Math.exp(-Math.max(0, t - this.tChip) / 0.15) * (t >= this.tChip ? 1 : 0);
      tf(this.chip, { s: (0.55 + 0.45 * k) * beat, r: -14 * (1 - Math.min(1, k)), o: k > 0 ? 1 : 0 });
      this.chip.style.transformOrigin = "320px 320px";
      chipLight(this.chip, t, this.tIA - 0.05);
      const g = pr(t, this.tIA - 0.1, 0.8);
      this.paths.forEach((p, i) => {
        const pp = clamp(g * 1.3 - i * 0.02);
        p.style.strokeDashoffset = (this.L[i] * (1 - pp)).toFixed(1);
        const dpos = ((t * 0.9 + i * 0.13) % 1) * this.L[i];
        const q = p.getPointAtLength(dpos);
        this.dots[i].setAttribute("cx", q.x.toFixed(1)); this.dots[i].setAttribute("cy", q.y.toFixed(1));
        this.dots[i].setAttribute("opacity", pp >= 1 ? "0.9" : "0");
      });
      this.lab.draw(t, this.tChip - 0.05);
    },
  });

  // 5. the ChatGPT you use was trained on its chips
  S.push({
    name: "chatgpt", t0: C(5), mood: "purple", wm: "CHATGPT", tin: "slide",
    build(r) {
      const ph = box(r, 90, 330, 450, 860, "card");
      Object.assign(ph.style, { borderRadius: "64px", background: "#0c1222", border: "10px solid #2b3556" });
      this.ph = ph;
      const top = box(ph, 0, 0, 430, 120); top.innerHTML = `<div class="k" style="position:absolute;left:34px;top:46px;font-size:34px;letter-spacing:1px;text-transform:none">ChatGPT</div><div style="position:absolute;left:210px;top:56px;width:16px;height:16px;border-radius:8px;background:${COL.green}"></div>`;
      const sep = box(ph, 24, 118, 382, 2); sep.style.background = "rgba(255,255,255,0.1)";
      this.ub = box(ph, 120, 170, 280, null, "k"); Object.assign(this.ub.style, { background: COL.cyan, color: "#06121c", fontSize: "34px", padding: "22px 26px", borderRadius: "30px 30px 6px 30px", letterSpacing: "0px", textTransform: "none", fontWeight: "800" });
      this.ub.textContent = "oi, chat! me explica a IA?";
      this.ub.style.whiteSpace = "normal";
      this.dotsB = box(ph, 30, 330, 150, 70); Object.assign(this.dotsB.style, { background: "#222c48", borderRadius: "30px 30px 30px 6px" });
      this.tdots = [0, 1, 2].map((i) => { const d = box(this.dotsB, 30 + i * 34, 26, 18, 18); Object.assign(d.style, { borderRadius: "9px", background: "#cfd7f0" }); return d; });
      this.ab = box(ph, 30, 330, 330, 250); Object.assign(this.ab.style, { background: "#222c48", borderRadius: "30px 30px 30px 6px" });
      this.abl = [0, 1, 2, 3, 4].map((i) => { const d = box(this.ab, 28, 34 + i * 40, [270, 250, 280, 200, 140][i], 16); Object.assign(d.style, { borderRadius: "8px", background: "#5d6a92" }); return d; });
      this.you = Tag(r, 700, 545, "← VOCÊ", { bg: COL.yellow, fg: "#111", size: 36 });
      const inp = box(ph, 24, 730, 382, 84); Object.assign(inp.style, { background: "#1a2340", borderRadius: "42px" });
      inp.innerHTML = `<div style="position:absolute;left:30px;top:24px;font-family:Inter;font-weight:600;font-size:28px;color:#7f8bb0">Pergunte alguma coisa…</div><div style="position:absolute;right:14px;top:14px;width:56px;height:56px;border-radius:28px;background:#F5F7FF"></div>`;
      this.chip = chipSvg(r, 640, 600, 300);
      this.chip.style.transformOrigin = "150px 150px";
      const wires = [0, 1, 2, 3].map((i) => `<path d="M640 ${660 + i * 60} L 590 ${660 + i * 60} L 560 ${640 + i * 70} L 520 ${640 + i * 70}" fill="none" stroke="${COL.purple}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
      this.w = svg(r, 0, 0, 1080, 1300, wires + [0, 1, 2, 3].map(() => `<circle r="10" fill="#fff"/>`).join(""));
      this.wp = this.w.qa("path"); this.wd = this.w.qa("circle"); this.wl = this.wp.map((p) => p.getTotalLength());
      this.wp.forEach((p, i) => { p.style.strokeDasharray = `${this.wl[i]} ${this.wl[i]}`; });
      this.lab = Tag(r, 790, 960, "CHIPS DA NVIDIA", { bg: COL.purple, fg: "#fff", size: 32 });
      this.tYou = cue("voce", W(5, "você")); this.tTrain = cue("treinado", W(5, "treinado")); this.tDela = W(5, "dela");
    },
    draw(t) {
      const a = ein(t, this.t0, 0.4);
      tf(this.ph, { y: 60 * (1 - a), o: a });
      const u = pop(t, pa(5) + 0.15, 0.4);
      tf(this.ub, { s: u, o: u > 0 ? 1 : 0 }); this.ub.style.transformOrigin = "100% 100%";
      const typing = t > pa(5) + 0.5 && t < this.tTrain - 0.1;
      tf(this.dotsB, { o: typing ? 1 : 0 });
      this.tdots.forEach((d, i) => tf(d, { y: -8 * Math.max(0, Math.sin(t * 12 - i * 0.9)) }));
      const ab = pop(t, this.tTrain - 0.1, 0.4);
      tf(this.ab, { s: ab, o: ab > 0 ? 1 : 0 }); this.ab.style.transformOrigin = "0% 100%";
      this.abl.forEach((d, i) => tf(d, { sx: clamp((t - this.tTrain - i * 0.08) / 0.25), sy: 1 })); this.abl.forEach((d) => (d.style.transformOrigin = "0 50%"));
      this.you.draw(t, this.tYou - 0.08);
      const c = pop(t, this.tTrain - 0.25, 0.5);
      tf(this.chip, { s: c, o: c > 0 ? 1 : 0 });
      chipLight(this.chip, t, this.tTrain);
      const g = pr(t, this.tTrain, 0.5);
      this.wp.forEach((p, i) => {
        p.style.strokeDashoffset = (this.wl[i] * (1 - g)).toFixed(1);
        const q = p.getPointAtLength(((t * 1.6 + i * 0.27) % 1) * this.wl[i]);
        this.wd[i].setAttribute("cx", q.x.toFixed(1)); this.wd[i].setAttribute("cy", q.y.toFixed(1)); this.wd[i].setAttribute("opacity", g >= 1 ? "1" : "0");
      });
      this.lab.draw(t, this.tDela - 0.2);
    },
  });

  // 6. then the bomb dropped (Sunday Nov 8)
  S.push({
    name: "bomba", t0: C(6), mood: "amber", wm: "BOMBA",
    build(r) {
      this.date = Tag(r, 540, 335, "DOMINGO, 8 DE NOVEMBRO", { bg: "#F5F7FF", fg: "#111", size: 36 });
      this.alert = svg(r, 340, 520, 400, 400, `<circle cx="200" cy="200" r="190" fill="${COL.amber}" opacity="0.18"/><circle cx="200" cy="200" r="140" fill="${COL.amber}"/><rect x="182" y="100" width="36" height="140" rx="16" fill="#111"/><circle cx="200" cy="290" r="22" fill="#111"/>`);
      const np = box(r, 120, 430, 840, 720, "paper");
      np.innerHTML = `<div style="position:absolute;left:40px;top:28px;right:40px;border-bottom:4px solid #15161c;padding-bottom:10px;font-family:'Crimson Text',serif;font-weight:700;font-size:72px;text-align:center;letter-spacing:2px">O NOTICIÁRIO</div>
        <div style="position:absolute;left:40px;top:140px;right:40px;font-family:Inter;font-weight:700;font-size:22px;letter-spacing:3px;display:flex;justify-content:space-between"><span>DOMINGO, 8 DE NOVEMBRO DE 2026</span><span>EDIÇÃO EXTRA</span></div>
        <div style="position:absolute;left:40px;top:180px;right:40px;height:4px;background:#15161c"></div>
        <div class="big" style="position:absolute;left:40px;top:212px;right:40px;font-size:118px;line-height:1.0;white-space:normal;color:#15161c">ESCÂNDALO NA NVIDIA</div>
        <div style="position:absolute;left:40px;top:470px;width:330px;height:210px;background:#cfc8b8"></div>
        ${Array.from({ length: 7 }, (_, i) => `<div style="position:absolute;left:400px;top:${474 + i * 30}px;width:${i === 6 ? 220 : 400}px;height:12px;background:#b8b2a4;border-radius:6px"></div>`).join("")}`;
      const ph = svg(np, 135, 480, 200, 200, `<g transform="translate(0,6)">${ICON.person("#9e9789")}</g>`);
      ph.style.overflow = "hidden";
      this.np = np;
      this.tHit = cue("bomba", R(6, "bomba"));
      ctx.shake(this.tHit, 30, 0.45); ctx.flash(this.tHit, 0.75, 0.3);
    },
    draw(t) {
      this.date.draw(t, pa(6));
      const pulse = 1 + 0.08 * Math.sin(t * 16);
      tf(this.alert, { s: pop(t, this.t0, 0.35) * pulse, o: 1 - (t >= this.tHit ? 1 : 0) });
      this.alert.style.transformOrigin = "200px 200px";
      const k = slam(t, this.tHit, 0.16, 2.4);
      tf(this.np, { s: k.s, r: lerp(-22, -3, clamp((t - (this.tHit - 0.16)) / 0.16)), o: k.o });
    },
  });

  // 7. he admitted an affair
  S.push({
    name: "caso", t0: C(7), mood: "red", wm: "CASO", tin: "whip",
    build(r) {
      this.tag = Tag(r, 540, 335, "ELE ADMITIU", { bg: COL.yellow, fg: "#111", size: 40 });
      this.left = svg(r, 340, 490, 400, 460, `<defs><clipPath id="hl"><rect x="-10" y="-10" width="210" height="500"/></clipPath></defs><g clip-path="url(#hl)">${ICON.ring()}</g>`);
      this.right = svg(r, 340, 490, 400, 460, `<defs><clipPath id="hr"><rect x="200" y="-10" width="220" height="500"/></clipPath></defs><g clip-path="url(#hr)">${ICON.ring()}</g>`);
      this.gem = svg(r, 340, 405, 400, 160, ICON.gem());
      this.crack = svg(r, 520, 440, 40, 520, `<path d="M20 0 L 6 90 L 30 170 L 8 260 L 28 350 L 10 440 L 22 520" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`);
      this.l1 = Big(r, 540, 1030, { size: 150, color: COL.white }); this.l1.textContent = "CASO";
      this.l2 = Big(r, 540, 1150, { size: 100, color: COL.red }); this.l2.textContent = "EXTRACONJUGAL";
      this.tCaso = cue("caso", W(7, "caso")); this.tBreak = cue("casamento", W(7, "casamento"));
      ctx.shake(this.tBreak + 0.05, 14);
    },
    draw(t) {
      this.tag.draw(t, W(7, "admitiu") - 0.1);
      const k = pop(t, this.t0 + 0.05, 0.5, 1.4);
      const br = E.outCubic(pr(t, this.tBreak, 0.45));
      [this.left, this.right].forEach((s, i) => { s.style.transformOrigin = "200px 230px"; tf(s, { s: k, o: k > 0 ? 1 : 0, x: (i ? 1 : -1) * 90 * br, r: (i ? 1 : -1) * 16 * br, y: 30 * br }); });
      this.gem.style.transformOrigin = "200px 80px";
      tf(this.gem, { s: k, o: k > 0 ? 1 : 0, y: -10 * Math.sin(t * 3) + 260 * E.inCubic(pr(t, this.tBreak, 0.5)), x: 40 * br, r: 70 * br });
      tf(this.crack, { o: t >= this.tBreak - 0.05 && t < this.tBreak + 0.25 ? 1 - pr(t, this.tBreak + 0.05, 0.2) : 0 });
      const a = slam(t, this.tCaso, 0.12, 1.8);
      tf(this.l1, { c: true, s: a.s, o: a.o });
      tf(this.l2, { c: true, o: ein(t, this.tCaso + 0.2, 0.25), y: 20 * (1 - ein(t, this.tCaso + 0.2, 0.25)) });
    },
  });

  // 8. reports say the woman would be a Chinese spy; China denies
  S.push({
    name: "espia", t0: C(8), mood: "red", wm: "ESPIÃ?", tin: "whip",
    build(r) {
      this.tag = Tag(r, 540, 335, "SEGUNDO REPORTAGENS", { bg: "#F5F7FF", fg: "#111", size: 36 });
      const f = box(r, 150, 430, 780, 650);
      f.innerHTML = `<svg width="780" height="650" viewBox="0 0 780 650"><path d="M0 60 Q0 40 20 40 L 250 40 L 290 0 L 520 0 Q 540 0 540 20 L 540 40 L 760 40 Q 780 40 780 60 L 780 630 Q 780 650 760 650 L 20 650 Q 0 650 0 630 Z" fill="#D9B77A"/>
        <rect x="30" y="80" width="720" height="545" rx="10" fill="#F4EFE4"/></svg>`;
      this.folder = f;
      const ph = box(f, 70, 130, 250, 300); Object.assign(ph.style, { background: "#222a3f", borderRadius: "10px", overflow: "hidden" });
      ph.innerHTML = `<svg width="250" height="300" viewBox="0 0 250 300"><g transform="translate(25,70) scale(1)">${ICON.person("#3c4766")}</g><text x="125" y="170" text-anchor="middle" font-family="Anton" font-size="150" fill="${COL.yellow}">?</text></svg>`;
      this.lines = [0, 1, 2, 3, 4, 5].map((i) => { const d = box(f, 360, 150 + i * 46, [330, 300, 340, 260, 320, 200][i], 22); Object.assign(d.style, { background: i % 2 ? "#15161c" : "#c9c2b2", borderRadius: "4px", transformOrigin: "0 50%" }); return d; });
      this.lines2 = [0, 1, 2].map((i) => { const d = box(f, 70, 470 + i * 46, [620, 560, 480][i], 22); Object.assign(d.style, { background: i === 1 ? "#15161c" : "#c9c2b2", borderRadius: "4px", transformOrigin: "0 50%" }); return d; });
      const conf = box(f, 600, 95, null, null, "k"); Object.assign(conf.style, { color: COL.red, fontSize: "26px", border: `4px solid ${COL.red}`, padding: "6px 12px", transform: "rotate(6deg)" }); conf.textContent = "CONFIDENCIAL";
      this.st = Stamp(r, 400, 760, "ESPIÃ?", { color: COL.red, size: 160, rot: -9 });
      this.st2 = Stamp(r, 540, 1085, "A CHINA NEGA", { color: "#F5F7FF", size: 112, rot: 4, fill: "rgba(8,10,20,0.85)" });
      this.tSpy = cue("espia", R(8, "espiã")); this.tNega = cue("nega", R(9, "nega"));
      ctx.shake(this.tSpy, 22); ctx.shake(this.tNega, 16);
      this.s = src(r, "Fonte: The New York Times, via CBS e ABC News", 1212);
    },
    draw(t) {
      this.tag.draw(t, W(8, "reportagens") - 0.1);
      const a = ein(t, this.t0, 0.4, E.outQuint);
      [...this.lines, ...this.lines2].forEach((d, i) => tf(d, { sx: clamp((t - this.t0 - 0.35 - i * 0.07) / 0.2), sy: 1 }));
      this.st.draw(t, this.tSpy);
      this.st2.draw(t, this.tNega);
      tf(this.folder, { y: 500 * (1 - a) - 40 * ein(t, this.tNega - 0.2, 0.3), r: -3 + 3 * (1 - a), o: a });
      showSrc(this.s, t, pa(8) + 0.6);
    },
  });

  // 9. four days later, he resigned
  S.push({
    name: "renuncia", t0: C(10), mood: "red", wm: "RENÚNCIA", tin: "zoom",
    build(r) {
      this.tag = Tag(r, 540, 335, "4 DIAS DEPOIS", { bg: COL.yellow, fg: "#111", size: 40 });
      this.cal = Calendar(r, 290, 420, 500, 560, "NOVEMBRO", COL.red);
      this.st = Stamp(r, 540, 1040, "RENUNCIOU", { color: COL.red, size: 150, rot: -6 });
      this.tHit = cue("renunciou", R(11, "renunciou")); ctx.shake(this.tHit, 24);
      cue("flip1", pa(10));
    },
    draw(t) {
      this.tag.draw(t, pa(10));
      const k = pop(t, this.t0, 0.45, 1.5);
      tf(this.cal.el, { s: k, o: k > 0 ? 1 : 0 }); this.cal.el.style.transformOrigin = "250px 280px";
      this.cal.draw(t, pa(10) + 0.05, 0.85, 8, 12);
      this.st.draw(t, this.tHit);
    },
  });

  // 10. the stock plunged
  S.push({
    name: "despencou", t0: C(12), mood: "red", wm: "DESPENCOU", tin: "glitch",
    build(r) {
      ctx.glitch(this.t0, 0.18);
      const P3 = [[0, 0.78], [0.1, 0.8], [0.2, 0.76], [0.3, 0.79], [0.4, 0.74], [0.5, 0.77], [0.58, 0.7], [0.64, 0.73], [0.7, 0.5], [0.76, 0.42], [0.82, 0.3], [0.88, 0.26], [0.94, 0.15], [1, 0.08]];
      this.ch = Chart(r, 60, 600, 960, 520, P3, { color: COL.red, width: 14, id: "d3" });
      this.num = Big(r, 540, 450, { size: 280, color: COL.red, cls: "glowtxt" });
      this.lab = Tag(r, 540, 1165, "NA ABERTURA DE 12/11", { bg: "#F5F7FF", fg: "#111", size: 34 });
      this.tHit = cue("despencou", R(12, "despencou")); ctx.shake(this.tHit, 18);
    },
    draw(t) {
      this.ch.draw(0.35 + 0.65 * E.inOutCubic(pr(t, this.t0, 1.0)), t);
      const v = Math.round(13 * E.outCubic(pr(t, this.tHit - 0.1, 0.5)));
      this.num.textContent = `−${v}%`;
      const k = pop(t, this.tHit - 0.12, 0.35);
      tf(this.num, { c: true, s: k, o: k > 0 ? 1 : 0 });
      this.lab.draw(t, this.tHit + 0.2);
    },
  });

  // 11. the board: he is NOT coming back
  S.push({
    name: "naovolta", t0: C(13), mood: "red", wm: "NÃO VOLTA", tin: "whip",
    build(r) {
      this.tag = Tag(r, 540, 335, "CONSELHO DA NVIDIA · 17/11", { bg: "#F5F7FF", fg: "#111", size: 34 });
      const fr = svg(r, 330, 430, 420, 640, `<defs><radialGradient id="light" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#fff7d1"/><stop offset="1" stop-color="#f5b94a"/></radialGradient></defs>${ICON.door()}`);
      this.frame = fr;
      const pw = box(r, 348, 448, 384, 622); pw.style.perspective = "1500px";
      this.panel = box(pw, 0, 0, 384, 622);
      this.panel.innerHTML = `<svg width="384" height="622" viewBox="0 0 384 622">${ICON.doorPanel()}</svg>`;
      this.panel.style.transformOrigin = "0 50%";
      this.st = Stamp(r, 540, 1085, "NÃO VOLTA", { color: COL.red, size: 160, rot: -5 });
      this.tHit = cue("naovolta", R(14, "não")); ctx.shake(this.tHit, 30, 0.45);
      this.s = src(r, "Fonte: CBS News e The Independent", 1212);
    },
    draw(t) {
      this.tag.draw(t, W(13, "conselho") - 0.1);
      const close = E.inCubic(pr(t, this.tHit - 0.18, 0.18));
      const ang = t < this.tHit ? lerp(-78, 0, close) : 4 * Math.exp(-(t - this.tHit) / 0.06) * Math.sin((t - this.tHit) * 50);
      this.panel.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
      this.st.draw(t, this.tHit + 0.03);
      showSrc(this.s, t, this.tHit + 0.3);
    },
  });

  // 12. but then the twist
  S.push({
    name: "virada", t0: C(15), mood: "red", mood2: "green", wm: "VIRADA",
    build(r) {
      this.ar = svg(r, 340, 410, 400, 520, `<path d="M200 500 L 380 290 L 270 290 L 270 20 L 130 20 L 130 290 L 20 290 Z" fill="#fff" stroke="#0b0f1c" stroke-width="10" stroke-linejoin="round"/>`);
      this.ar.style.transformOrigin = "200px 260px";
      this.arP = this.ar.q("path");
      this.txt = Big(r, 540, 1060, { size: 210, color: COL.yellow, cls: "glowtxt" }); this.txt.textContent = "A VIRADA";
      this.tHit = cue("virada", R(15, "virada"));
      this.moodT = this.tHit - 0.2;
      ctx.shake(this.tHit + 0.05, 20); ctx.flash(this.tHit + 0.05, 0.4);
    },
    draw(t) {
      const k = pop(t, this.t0, 0.4);
      const sp = E.inOutCubic(pr(t, this.tHit - 0.3, 0.35));
      const col = sp < 0.5 ? COL.red : COL.green;
      this.arP.setAttribute("fill", col);
      tf(this.ar, { s: k * (1 + 0.15 * Math.sin(Math.PI * sp)), r: 180 * sp, o: k > 0 ? 1 : 0, y: 10 * Math.sin(t * 5) });
      const a = slam(t, this.tHit + 0.05, 0.14, 2.0);
      tf(this.txt, { c: true, s: a.s, o: a.o });
    },
  });

  // 13. the US government stepped in
  S.push({
    name: "governo", t0: C(16), mood: "blue", wm: "GOVERNO", tin: "zoom",
    build(r) {
      this.tag = Tag(r, 540, 335, "GOVERNO DOS EUA", { bg: "#F5F7FF", fg: "#111", size: 40 });
      this.dome = svg(r, 60, 560, 400, 410, ICON.dome());
      this.bld = svg(r, 700, 520, 280, 440, ICON.building("#F5F7FF", "NVIDIA"));
      this.bub = [0, 1, 2].map((i) => {
        const b = box(r, i % 2 ? 560 : 300, 430 + i * 0, 220, 100); Object.assign(b.style, { background: i % 2 ? COL.yellow : "#F5F7FF", borderRadius: i % 2 ? "40px 40px 8px 40px" : "40px 40px 40px 8px" });
        b.innerHTML = [0, 1, 2].map((j) => `<div style="position:absolute;left:${48 + j * 46}px;top:40px;width:22px;height:22px;border-radius:11px;background:#111"></div>`).join("");
        return b;
      });
      this.bub[0].style.top = "470px"; this.bub[1].style.top = "590px"; this.bub[2].style.top = "710px";
      this.s = src(r, "Fonte: comunicado da Nvidia, 23/11", 1212);
      this.tGov = cue("governo", W(16, "governo")); this.tConv = cue("conversa", W(16, "entrou"));
    },
    draw(t) {
      this.tag.draw(t, this.tGov - 0.1);
      const d = pop(t, this.t0 + 0.05, 0.5, 1.4), b = pop(t, this.t0 + 0.2, 0.5, 1.4);
      this.dome.style.transformOrigin = "200px 410px"; this.bld.style.transformOrigin = "140px 440px";
      tf(this.dome, { s: d, o: d > 0 ? 1 : 0 }); tf(this.bld, { s: b, o: b > 0 ? 1 : 0 });
      this.bub.forEach((x, i) => {
        const k = pop(t, this.tConv - 0.15 + i * 0.28, 0.35);
        x.style.transformOrigin = i % 2 ? "100% 100%" : "0% 100%";
        tf(x, { s: k, o: k > 0 ? 1 : 0, y: -4 * Math.sin(t * 6 + i) });
        [...x.children].forEach((dd, j) => (dd.style.transform = `translateY(${(-7 * Math.max(0, Math.sin(t * 11 - j))).toFixed(1)}px)`));
      });
      showSrc(this.s, t, this.tConv);
    },
  });

  // 14. on the 23rd... he was back
  S.push({
    name: "voltou", t0: C(17), mood: "green", wm: "VOLTOU", tin: "whip",
    build(r) {
      this.cal = Calendar(r, 290, 400, 500, 560, "NOVEMBRO", COL.green);
      this.st = Stamp(r, 540, 1020, "VOLTOU", { color: COL.green, size: 180, rot: -6 });
      this.tag = Tag(r, 540, 1172, "VOTO UNÂNIME DO CONSELHO", { bg: "#F5F7FF", fg: "#111", size: 34 });
      this.tHit = cue("voltou", R(18, "voltou")); ctx.shake(this.tHit, 24); ctx.flash(this.tHit, 0.35);
      cue("flip2", pa(17) + 0.1);
    },
    draw(t) {
      const k = pop(t, this.t0, 0.4, 1.4);
      tf(this.cal.el, { s: k, o: k > 0 ? 1 : 0 }); this.cal.el.style.transformOrigin = "250px 280px";
      this.cal.draw(t, pa(17) + 0.12, W(17, "23") - pa(17) + 0.12, 12, 23);
      this.st.draw(t, this.tHit);
      this.tag.draw(t, this.tHit + 0.3);
    },
  });

  // 15. eleven days later
  S.push({
    name: "onzedias", t0: C(19), mood: "green", wm: "11 DIAS", tin: "zoom",
    build(r) {
      this.n = Big(r, 400, 690, { size: 560, color: COL.white });
      this.d = Big(r, 800, 800, { size: 200, color: COL.yellow }); this.d.textContent = "DIAS";
      this.bar = svg(r, 120, 1040, 840, 160, `<line x1="40" y1="40" x2="800" y2="40" stroke="rgba(255,255,255,0.18)" stroke-width="16" stroke-linecap="round"/>
        <line class="fill" x1="40" y1="40" x2="800" y2="40" stroke="${COL.green}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="40" cy="40" r="22" fill="${COL.red}"/><circle class="end" cx="800" cy="40" r="22" fill="${COL.green}"/>
        <text x="40" y="112" text-anchor="start" font-family="Inter" font-weight="900" font-size="34" fill="#fff" letter-spacing="2">12/11 SAIU</text>
        <text x="800" y="112" text-anchor="end" font-family="Inter" font-weight="900" font-size="34" fill="#fff" letter-spacing="2">23/11 VOLTOU</text>`);
      this.fill = this.bar.q(".fill"); this.fill.style.strokeDasharray = "760 760";
      this.t1_ = cue("onze", pa(19));
    },
    draw(t) {
      const v = Math.max(1, Math.round(11 * E.outCubic(pr(t, this.t0 + 0.05, 0.6))));
      this.n.textContent = String(v);
      const k = pop(t, this.t0, 0.4, 1.4);
      tf(this.n, { c: true, s: k, o: k > 0 ? 1 : 0 });
      tf(this.d, { c: true, o: ein(t, this.t0 + 0.25, 0.25), x: 30 * (1 - ein(t, this.t0 + 0.25, 0.25)) });
      const g = E.inOutCubic(pr(t, this.t1_, 0.9));
      this.fill.style.strokeDashoffset = (760 * (1 - g)).toFixed(1);
      tf(this.bar, { o: ein(t, this.t0 + 0.1, 0.3) });
    },
  });

  // 16. +31% in a single day, the biggest jump in more than 20 years
  S.push({
    name: "alta", t0: C(20), mood: "green", wm: "+31%", tin: "flash",
    build(r) {
      ctx.flash(this.t0, 0.35, 0.2);
      const P4 = [[0, 0.62], [0.08, 0.6], [0.16, 0.52], [0.24, 0.5], [0.32, 0.4], [0.4, 0.42], [0.48, 0.3], [0.56, 0.27], [0.64, 0.2], [0.72, 0.22], [0.78, 0.17], [0.84, 0.18], [0.9, 0.62], [0.95, 0.85], [1, 0.97]];
      this.ch = Chart(r, 60, 700, 960, 470, P4, { color: COL.green, width: 14, id: "a4" });
      this.num = Big(r, 540, 455, { size: 300, color: COL.green, cls: "glowtxt" });
      this.tag = Tag(r, 540, 650, "NUM DIA SÓ · 23/11", { bg: "#F5F7FF", fg: "#111", size: 34 });
      const cd = box(r, 90, 760, 900, 380, "card"); this.cd = cd;
      cd.innerHTML = `<div class="k" style="position:absolute;left:0;right:0;top:44px;text-align:center;font-size:48px">A MAIOR ALTA EM</div>
        <div class="big" style="position:absolute;left:0;right:0;top:118px;text-align:center;font-size:150px;color:${COL.yellow}">+ DE 20 ANOS</div>`;
      this.s = src(r, "Fontes: Motley Fool e Fox Business", 1212);
      this.tHit = cue("alta31", R(20, "31")); this.tMaior = cue("maior", pa(21));
      ctx.shake(this.tHit, 18); ctx.flash(this.tHit, 0.3);
    },
    draw(t) {
      this.ch.draw(0.5 + 0.5 * E.inOutCubic(pr(t, this.t0 + 0.1, this.tHit - this.t0 + 0.2)), t);
      tf(this.ch.el, { o: 1 - 0.6 * ein(t, this.tMaior - 0.1, 0.3) });
      const v = Math.round(31 * E.outCubic(pr(t, this.tHit - 0.05, 0.6)));
      this.num.textContent = `+${v}%`;
      const k = pop(t, this.tHit - 0.15, 0.4);
      tf(this.num, { c: true, s: k, o: k > 0 ? 1 : 0 });
      this.tag.draw(t, W(20, "num") - 0.1);
      const a = ein(t, this.tMaior - 0.12, 0.4, E.outQuint);
      tf(this.cd, { y: 700 * (1 - a), o: a });
      showSrc(this.s, t, this.tMaior + 0.3);
    },
  });

  // 17. why?
  S.push({
    name: "porque", t0: C(22), mood: "amber", wm: "POR QUÊ?",
    build(r) {
      this.q = Big(r, 540, 760, { size: 250, color: COL.white });
      this.q.innerHTML = `POR QUÊ<span style="color:${COL.yellow}">?</span>`;
      ctx.shake(pa(22), 16);
    },
    draw(t) {
      const k = slam(t, pa(22), 0.12, 1.9);
      tf(this.q, { c: true, s: k.s * (1 + 0.04 * (t - this.t0)), o: k.o, r: -2 });
    },
  });

  // 18. the AI race against China
  S.push({
    name: "corrida", t0: C(23), mood: "blue", wm: "CORRIDA", tin: "whip",
    build(r) {
      this.tag = Tag(r, 540, 335, "A CORRIDA DA IA", { bg: COL.yellow, fg: "#111", size: 40 });
      this.lanes = [0, 1].map((i) => {
        const y = 470 + i * 330;
        const lane = box(r, 60, y, 960, 270, "card");
        const fl = box(lane, 30, 40, 300, 190); fl.innerHTML = `<svg width="300" height="190" viewBox="0 0 300 190">${i ? ICON.cnFlag() : ICON.usFlag()}</svg>`;
        fl.style.transform = "scale(0.62)"; fl.style.transformOrigin = "0 0";
        const nm = box(lane, 30, 172, null, null, "k"); nm.style.fontSize = "40px"; nm.textContent = i ? "CHINA" : "EUA";
        const tr = box(lane, 250, 128, 640, 10); Object.assign(tr.style, { background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.28) 0 30px, transparent 30px 52px)", borderRadius: "5px" });
        const fin = box(lane, 880, 20, 40, 230); fin.style.background = "repeating-conic-gradient(#fff 0 25%, #111 0 50%) 0 0 / 20px 20px"; fin.style.opacity = 0.85;
        const ch = chipSvg(lane, 250, 70, 130); ch.style.transformOrigin = "65px 65px";
        return { lane, ch };
      });
      this.ia = Tag(r, 900, 420, "IA", { bg: COL.yellow, fg: "#111", size: 40 });
      cue("corrida", W(23, "corrida"));
    },
    draw(t) {
      this.tag.draw(t, W(23, "corrida") - 0.1);
      this.lanes.forEach((L, i) => {
        const a = ein(t, this.t0 + i * 0.08, 0.35, E.outQuint);
        tf(L.lane, { x: (i ? 1 : -1) * 900 * (1 - a), o: a });
        const prog = E.inOutCubic(pr(t, this.t0 + 0.2, 1.7));
        const lead = (i ? 1 : -1) * 18 * Math.sin(t * 4.5);
        tf(L.ch, { x: 560 * prog + lead, y: -6 * Math.abs(Math.sin(t * 14 + i)), r: 8 * Math.sin(t * 14 + i) });
        chipLight(L.ch, t, this.t0 + 0.3);
      });
      this.ia.draw(t, W(23, "ia") - 0.1);
    },
  });

  // 19. chips became a national-security matter
  S.push({
    name: "seguranca", t0: C(24), mood: "cyan", wm: "SEGURANÇA", tin: "zoom",
    build(r) {
      this.sh = svg(r, 340, 420, 400, 420, ICON.shield()); this.sh.style.transformOrigin = "200px 210px";
      this.chip = chipSvg(r, 430, 500, 220); this.chip.style.transformOrigin = "110px 110px";
      this.lock = svg(r, 610, 640, 400, 340, ICON.lock()); this.lock.style.transformOrigin = "200px 260px";
      this.l1 = Big(r, 540, 1000, { size: 118, color: COL.white }); this.l1.textContent = "SEGURANÇA";
      this.l2 = Big(r, 540, 1120, { size: 118, color: COL.cyan, cls: "glowtxt" }); this.l2.textContent = "NACIONAL";
      this.tSeg = cue("seguranca", W(24, "segurança")); ctx.shake(this.tSeg, 14);
    },
    draw(t) {
      const k = pop(t, this.t0 + 0.02, 0.5, 1.5);
      tf(this.sh, { s: k * (1 + 0.02 * Math.sin(t * 3)), o: k > 0 ? 1 : 0 });
      const c = pop(t, this.t0 + 0.2, 0.45);
      tf(this.chip, { s: c, o: c > 0 ? 1 : 0 });
      chipLight(this.chip, t, this.t0 + 0.3);
      const l = pop(t, this.tSeg - 0.1, 0.4, 2.2);
      tf(this.lock, { s: 0.55 * l, o: l > 0 ? 1 : 0, r: 8 * Math.sin(t * 2) });
      const a = slam(t, this.tSeg, 0.12, 1.7);
      tf(this.l1, { c: true, s: a.s, o: a.o });
      tf(this.l2, { c: true, o: ein(t, W(24, "nacional") - 0.05, 0.2), y: 24 * (1 - ein(t, W(24, "nacional") - 0.05, 0.2)) });
    },
  });

  // 20. but the investigation goes on
  S.push({
    name: "investigacao", t0: C(25), mood: "amber", wm: "INVESTIGAÇÃO", tin: "slide",
    build(r) {
      const doc = box(r, 200, 380, 680, 760, "paper"); this.doc = doc;
      doc.innerHTML = `<div class="k" style="position:absolute;left:50px;top:50px;font-size:44px;color:#15161c">RELATÓRIO</div>
        <div style="position:absolute;left:50px;top:118px;width:580px;height:5px;background:#15161c"></div>
        ${Array.from({ length: 11 }, (_, i) => `<div style="position:absolute;left:50px;top:${160 + i * 50}px;width:${[560, 520, 580, 480, 540, 300, 560, 510, 570, 420, 260][i]}px;height:16px;border-radius:8px;background:${i === 4 || i === 8 ? "#15161c" : "#c9c2b2"}"></div>`).join("")}`;
      this.mag = svg(r, 0, 0, 300, 380, ICON.magnifier());
      const tape = box(r, -150, 960, 1380, 104); this.tape = tape;
      Object.assign(tape.style, { background: `repeating-linear-gradient(-45deg, ${COL.yellow} 0 46px, #111 46px 92px)`, boxShadow: "0 20px 50px rgba(0,0,0,0.5)" });
      const band = box(tape, 0, 16, 1380, 72); band.style.background = COL.yellow;
      band.innerHTML = `<div class="k" style="color:#111;font-size:44px;line-height:72px;text-align:center;letter-spacing:5px">INVESTIGAÇÃO EM ANDAMENTO</div>`;
      this.tInv = cue("investigacao", W(25, "investigação"));
    },
    draw(t) {
      const a = ein(t, this.t0, 0.4, E.outQuint);
      tf(this.doc, { y: 300 * (1 - a), r: -3, o: a });
      const u = pr(t, this.t0 + 0.15, 1.6);
      tf(this.mag, { x: 230 + 420 * E.inOutCubic(u) - 60 * Math.sin(u * 6.28), y: 470 + 180 * Math.sin(u * 3.14) + 20 * Math.sin(t * 3), o: ein(t, this.t0 + 0.1, 0.2) });
      const b = ein(t, this.tInv - 0.1, 0.35, E.outQuint);
      tf(this.tape, { x: -1400 * (1 - b), r: -8 });
    },
  });

  // 21. in December he testifies in Congress
  S.push({
    name: "congresso", t0: C(26), mood: "blue", wm: "CONGRESSO", tin: "whip",
    build(r) {
      const cal = box(r, 90, 420, 460, 520, "card"); this.cal = cal;
      Object.assign(cal.style, { background: "#F5F7FF", overflow: "hidden", border: "none" });
      const days = [];
      const start = 2; // 1 Dec 2026 is a Tuesday
      for (let d = 1; d <= 31; d++) {
        const k = start + d - 1, x = 26 + (k % 7) * 58, y = 186 + Math.floor(k / 7) * 62;
        days.push(`<text x="${x + 26}" y="${y + 36}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="30" fill="#2a3046">${d}</text>`);
      }
      cal.innerHTML = `<div class="k" style="position:absolute;left:0;right:0;top:0;height:120px;background:${COL.blue};color:#fff;font-size:44px;line-height:120px;text-align:center;letter-spacing:6px">DEZEMBRO</div>
        <svg width="460" height="520" viewBox="0 0 460 520" style="position:absolute;left:0;top:0">
        ${"DSTQQSS".split("").map((c, i) => `<text x="${52 + i * 58}" y="164" text-anchor="middle" font-family="Inter" font-weight="900" font-size="24" fill="#8a91a8">${c}</text>`).join("")}
        <circle class="c1" cx="${26 + 2 * 58 + 26}" cy="${186 + 24}" r="30" fill="none" stroke="${COL.red}" stroke-width="7"/>
        <circle class="c3" cx="${26 + 4 * 58 + 26}" cy="${186 + 24}" r="30" fill="none" stroke="${COL.red}" stroke-width="7"/>${days.join("")}</svg>`;
      this.c1 = cal.querySelector(".c1"); this.c3 = cal.querySelector(".c3");
      [this.c1, this.c3].forEach((c) => { c.style.strokeDasharray = "190 190"; });
      this.dome = svg(r, 600, 420, 400, 410, ICON.dome()); this.dome.style.transformOrigin = "200px 410px";
      this.mic = svg(r, 700, 650, 240, 300, ICON.mic()); this.mic.style.transformOrigin = "120px 300px";
      this.tag = Tag(r, 540, 1110, "DEPOIMENTO NO CONGRESSO", { bg: "#F5F7FF", fg: "#111", size: 36 });
      this.s = src(r, "Fontes: Fox News e Bloomberg", 1212);
      this.tDep = cue("depor", W(27, "depor")); this.tCong = cue("congresso", W(27, "congresso"));
    },
    draw(t) {
      const k = pop(t, this.t0 + 0.05, 0.45, 1.5);
      tf(this.cal, { s: k, o: k > 0 ? 1 : 0, r: -3 }); this.cal.style.transformOrigin = "230px 260px";
      const g1 = E.outCubic(pr(t, W(26, "dezembro"), 0.35)), g3 = E.outCubic(pr(t, W(26, "dezembro") + 0.3, 0.35));
      this.c1.style.strokeDashoffset = (190 * (1 - g1)).toFixed(1); this.c3.style.strokeDashoffset = (190 * (1 - g3)).toFixed(1);
      const d = pop(t, this.tCong - 0.5, 0.5, 1.4);
      tf(this.dome, { s: 0.8 * d, o: d > 0 ? 1 : 0 });
      const m = pop(t, this.tDep - 0.1, 0.4, 1.8);
      tf(this.mic, { s: 0.9 * m, o: m > 0 ? 1 : 0, r: 4 * Math.sin(t * 2.5) });
      this.tag.draw(t, this.tCong - 0.1);
      showSrc(this.s, t, this.tCong + 0.2);
    },
  });

  // 22. and you: can a trillion-dollar company depend on ONE person? comment
  S.push({
    name: "final", t0: C(28), mood: "purple", wm: "COMENTA", tin: "zoom",
    build(r) {
      this.tag = Tag(r, 540, 335, "E VOCÊ?", { bg: COL.yellow, fg: "#111", size: 44 });
      const sc = svg(r, 90, 420, 900, 640, `<rect x="438" y="110" width="24" height="470" rx="10" fill="#c9d2ee"/><path d="M330 600 L 570 600 L 530 560 L 370 560 Z" fill="#c9d2ee"/><circle cx="450" cy="100" r="26" fill="${COL.yellow}"/>`);
      this.sc = sc;
      this.beam = box(r, 90, 420, 900, 640);
      this.beam.innerHTML = `<svg width="900" height="640" viewBox="0 0 900 640" overflow="visible"><rect x="150" y="92" width="600" height="18" rx="9" fill="#c9d2ee"/></svg>`;
      this.beam.style.transformOrigin = "450px 101px";
      const pan = (cx, inner, label, col) => {
        const p = box(r, 90 + cx - 170, 420 + 100, 340, 460);
        p.innerHTML = `<svg width="340" height="460" viewBox="0 0 340 460" overflow="visible"><line x1="170" y1="0" x2="40" y2="300" stroke="#c9d2ee" stroke-width="5"/><line x1="170" y1="0" x2="300" y2="300" stroke="#c9d2ee" stroke-width="5"/>
          <path d="M20 300 L 320 300 C 300 350, 40 350, 20 300 Z" fill="#c9d2ee"/>${inner}</svg>
          <div class="k" style="position:absolute;left:0;right:0;top:360px;text-align:center;font-size:40px;color:${col}">${label}</div>`;
        return p;
      };
      this.pl = pan(150, `<g transform="translate(50,60)">${ICON.coins()}</g>`, "US$ TRILHÕES", COL.yellow);
      this.pr_ = pan(750, `<g transform="translate(80,92) scale(0.9)">${ICON.person("#F5F7FF")}</g>`, "1 PESSOA", COL.white);
      this.bub = box(r, 540, 1115, null, null, "big");
      Object.assign(this.bub.style, { fontSize: "104px", background: "#F5F7FF", color: "#111", padding: "26px 44px 18px", borderRadius: "48px 48px 48px 12px", boxShadow: "0 30px 70px rgba(0,0,0,0.5)" });
      this.bub.innerHTML = `COMENTA AÍ <span style="font-family:'Noto Color Emoji';font-size:86px">👇</span>`;
      this.tTri = cue("trilhoes", W(29, "trilhões")); this.tUma = cue("uma", PH[29].words.find((w) => w.w === "UMA").a - 2 / 30);
      this.tCom = cue("comenta", pa(30) - 0.15);
      ctx.shake(this.tUma + 0.1, 12);
    },
    draw(t) {
      this.tag.draw(t, W(28, "você") - 0.1);
      const k = pop(t, this.t0 + 0.05, 0.5, 1.3);
      const tilt = -9 * E.outCubic(pr(t, this.tTri, 0.5)) + 23 * E.outBack(pr(t, this.tUma, 0.6), 2.4);
      const a = (tilt * Math.PI) / 180;
      [this.sc, this.beam].forEach((x) => { x.style.transformOrigin = "450px 101px"; });
      tf(this.sc, { s: 1, o: k > 0 ? 1 : 0 });
      this.beam.style.transform = `rotate(${tilt.toFixed(2)}deg)`; this.beam.style.opacity = k > 0 ? 1 : 0;
      // pans hang from the beam ends (beam half length 360)
      const ly = -300 * Math.sin(a), ry = 300 * Math.sin(a), lx = 300 * (1 - Math.cos(a)), rx = -300 * (1 - Math.cos(a));
      tf(this.pl, { x: lx, y: ly, o: k > 0 ? 1 : 0, s: 1 }); tf(this.pr_, { x: rx, y: ry, o: k > 0 ? 1 : 0, s: 1 });
      const b = pop(t, this.tCom, 0.4, 2.0);
      this.bub.style.transformOrigin = "0% 100%";
      tf(this.bub, { c: true, s: b, o: b > 0 ? 1 : 0, r: -2 });
    },
  });

  return S;
}
