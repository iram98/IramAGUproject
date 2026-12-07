// Read the range: the poem first, starting at the month that felt like the landing page's sliders.
// Everything else (ranch, navigation, how each line was chosen) sits under the "How this poem was made" toggle.
// Data: assets/ranches.json (RangeSTAR monthly values per ranch, Jan 2002 – Dec 2025).
// Words: assets/voices.js (Iram's passages per mode). Mode text: assets/modes.js.
(function () {
  const $ = (id) => document.getElementById(id);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const N = 288;
  const PHOTO = ["cold-wet", "cold-dry", "mild-wet", "mild-dry", "hot-wet", "hot-dry"];
  const VIDEO = { "mild-wet": 1, "mild-dry": 1, "hot-wet": 1 };
  const V = "?v=1796622714";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const yearOf = (i) => 2002 + Math.floor(i / 12), label = (i) => MON[i % 12] + " " + yearOf(i);
  const days = (i) => new Date(yearOf(i), (i % 12) + 1, 0).getDate();
  const tri = (z, lo, mid, hi) => (z < -0.67 ? lo : z > 0.67 ? hi : mid);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // same rule as the landing page: 0 cold-wet, 1 cold-dry, 2 mild-wet, 3 mild-dry, 4 hot-wet, 5 hot-dry
  const modeOf = (t, w) => (t < 0 ? 0 : t < 15 ? 1 : 2) * 2 + (w >= 50 ? 0 : 1);
  const EVENT_MODE = { drought: 5, heatwave: 5, "deep-freeze": 1, downpour: 4, boom: 4, bust: 3 };
  const RANGES = [
    ["−10.9 to −0.9 °C", "57–96", "0.00–0.11", "0.02–0.17"],
    ["−10.5 to −0.9 °C", "9–47", "0.00–0.07", "0.02–0.15"],
    ["1.3 to 13.0 °C", "55–95", "0.11–1.92", "−0.69–0.18"],
    ["1.7 to 13.8 °C", "6–46", "0.07–0.94", "−0.15–0.34"],
    ["15.5 to 21.7 °C", "53–88", "1.35–3.71", "−1.33–0.07"],
    ["16.4 to 23.4 °C", "3–43", "0.35–2.25", "−0.36–0.51"],
  ];

  // Iram's passages per mode, sorted short / medium / long by word count
  const BANK = window.MODES.map((m) => {
    const lines = (window.VOICES[m.name] || { lines: [] }).lines.map((text) => ({ text, words: text.split(/\s+/).filter(Boolean).length }));
    const w = lines.map((l) => l.words).sort((a, b) => a - b);
    const lo = w[Math.floor(w.length / 3)] || 0, hi = w[Math.floor((2 * w.length) / 3)] || 0;
    lines.forEach((l) => (l.len = l.words < lo ? "short" : l.words >= hi && hi > lo ? "long" : "medium"));
    return lines;
  });

  let D = null, ranch = null, M = [], CH = [], POEM = [], sel = 0, symbol = "soc";
  let playing = false, timer = null;

  // ---------- per-month reading of the data ----------
  function segment(x, pen = 0.8, minlen = 3) {
    const n = x.length, cs = [0], cs2 = [0];
    for (const v of x) { cs.push(cs[cs.length - 1] + v); cs2.push(cs2[cs2.length - 1] + v * v); }
    const cost = (a, b) => cs2[b] - cs2[a] - (cs[b] - cs[a]) ** 2 / (b - a);
    const best = Array(n + 1).fill(Infinity), prev = Array(n + 1).fill(0); best[0] = 0;
    for (let b = minlen; b <= n; b++) for (let a = 0; a <= b - minlen; a++) {
      if (best[a] === Infinity) continue; const v = best[a] + cost(a, b) + pen; if (v < best[b]) { best[b] = v; prev[b] = a; }
    }
    const cuts = []; let b = n; while (b > 0) { cuts.unshift([prev[b], b]); b = prev[b]; } return cuts;
  }
  function compute(r) {
    const out = []; let ledger = 0;
    for (let i = 0; i < N; i++) {
      const m = i % 12; if (m === 0) ledger = 0;
      const g = r.g[i], n = r.n[i], t = r.t[i], sw = r.sw[i], smz = r.sm[i] ?? 0, vpz = r.vp[i] ?? 0, p = r.p[i];
      const ppz = (r.pp[i] - r.ppmu[m]) / (r.ppsd[m] || 1), tz = (t - r.tmu[m]) / (r.tsd[m] || 1);
      const gz = r.gsd[m] ? (g - r.gmu[m]) / r.gsd[m] : 0;
      ledger += n * days(i);
      const grow = g >= 0.2, storing = n < 0;
      const state = grow ? (storing ? "growing & storing" : "growing but losing") : storing ? "barely growing but storing" : "barely growing & losing";
      const mood = !grow ? "resting" : tri(gz, "lean", "usual", "lush");
      const water = tri(smz, "dry", "normal", "wet"), air = tri(vpz, "humid", "usual", "parched"), rain = tri(ppz, "scant", "usual", "soaking");
      const stress = { thirst: -smz, heat: vpz, cold: -tz }, top = Object.entries(stress).sort((a, b) => b[1] - a[1])[0];
      const limit = grow && gz < -0.67 && top[1] > 0.5 ? top[0] : "none";
      const image = t < 0 ? "frozen" : water === "dry" && air === "parched" ? "parched" : water === "dry" ? "dry" : water === "wet" || rain === "soaking" ? "wet" : air === "parched" ? "hot" : "mild";
      const feeling = !grow ? "rest" : state === "growing & storing" ? (mood !== "lean" ? "abundance" : "strain") : mood === "lean" || limit !== "none" ? "loss" : "release";
      const sc = r.soc[yearOf(i) - 2002], soil = sc < -0.02 ? "losing" : sc > 0.02 ? "gaining" : "steady";
      const event = r.pmu[m] && p / r.pmu[m] > 3 && p > 2.5 ? "downpour" : grow && smz < -2 ? "drought" : grow && tz > 2 ? "heatwave" : tz < -2 && t < -5 ? "deep-freeze" : grow && gz > 2.2 ? "boom" : grow && gz < -2 ? "bust" : "";
      out.push({ i, g, n, t, sw, smz, vpz, pp: r.pp[i], p, c: r.c[i], ledger, mode: modeOf(t, sw), state, mood, limit, image, feeling, soil, event, comp: (gz + smz - vpz) / 3 });
    }
    for (let k = 0; k < 6; k++) { // meter: growth tertile within this mode on this ranch
      const gs = out.filter((x) => x.mode === k).map((x) => x.g).sort((a, b) => a - b);
      const lo = gs[Math.floor(gs.length / 3)] ?? 0, hi = gs[Math.floor((2 * gs.length) / 3)] ?? 0;
      out.forEach((x) => { if (x.mode === k) x.length = x.g < lo ? "short" : x.g >= hi && hi > lo ? "long" : "medium"; });
    }
    { // rhythm: how big this month's carbon swing is, against the ranch's own months
      const ns = out.map((x) => Math.abs(x.n)).sort((a, b) => a - b), lo = ns[Math.floor(N / 3)], hi = ns[Math.floor((2 * N) / 3)];
      out.forEach((x) => (x.swing = Math.abs(x.n) < lo ? "small" : Math.abs(x.n) >= hi ? "big" : "middle"));
    }
    const comp = []; for (let y = 0; y < 24; y++) { let s = 0; for (let m = 3; m <= 8; m++) s += out[y * 12 + m].comp; comp.push(s / 6); }
    const chapters = segment(comp).map(([a, b]) => {
      const mean = comp.slice(a, b).reduce((u, v) => u + v, 0) / (b - a);
      return { from: 2002 + a, to: 2001 + b, kind: mean < -0.2 ? "lean" : mean > 0.2 ? "green" : "steady" };
    });
    out.forEach((x) => (x.chapter = chapters.find((c) => yearOf(x.i) >= c.from && yearOf(x.i) <= c.to)));
    return { M: out, chapters };
  }
  const RANK = { short: 0, medium: 1, long: 2 };
  function pick(k, len, counters) {
    const lines = BANK[k]; if (!lines.length) return "";
    let pool = lines.filter((l) => l.len === len);
    if (!pool.length) { const d = Math.min(...lines.map((l) => Math.abs(RANK[l.len] - RANK[len]))); pool = lines.filter((l) => Math.abs(RANK[l.len] - RANK[len]) === d); }
    const key = k + len, c = counters.get(key) || 0; counters.set(key, c + 1);
    return pool[c % pool.length].text;
  }
  function compose() {
    const counters = new Map(), out = [];
    for (const x of M) {
      if (x.i % 12 === 0 && yearOf(x.i) === x.chapter.from) out.push({ kind: "chapter", i: x.i, ch: x.chapter });
      if (x.i % 12 === 0) out.push({ kind: "year", i: x.i });
      if (x.i === 0 || x.state !== M[x.i - 1].state) out.push({ kind: "stanza", i: x.i });
      const src = pick(x.mode, x.length, counters), e = edit(src, x);
      out.push({ kind: "line", i: x.i, mode: x.mode, src, text: e.text, steps: e.steps });
      if (x.event) { const em = EVENT_MODE[x.event], src2 = pick(em, "short", counters); out.push({ kind: "event", i: x.i, mode: em, name: x.event, src: src2, text: src2.split("\n")[0], steps: ["interruption: one line, in the voice of another mode"] }); }
    }
    return out;
  }
  const isStanzaStart = (i) => i === 0 || M[i].state !== M[i - 1].state;

  // ---------- the editor: the data reshapes Iram's lines, using only Iram's own words ----------
  // Each element is one kind of edit. Nothing is added except spacing, line breaks, an ellipsis and repeats of Iram's words.
  const SMALL = new Set(["the", "a", "an", "and", "of", "to", "in", "on", "with", "for", "is", "are", "has", "have", "been", "be", "it", "its", "that", "so"]);
  const phrases = (t) => t.split("\n").flatMap((l) => l.split(/(?<=[.!?\/])\s+/)).map((s) => s.trim()).filter(Boolean);
  const words = (l) => l.split(/\s+/).filter(Boolean);
  function chunk(l, n) { const w = words(l), out = []; for (let k = 0; k < w.length; k += n) out.push(w.slice(k, k + n).join(" ")); return out; }
  function edit(text, x) {
    let u = phrases(text); const steps = [], total = u.length;
    // Meter: growth sets how much of the passage the month can hold
    const keep = x.length === "short" ? 1 : x.length === "medium" ? 2 : total;
    if (total > keep) { u = u.slice(0, keep); steps.push(`meter: a ${x.length}-growth month keeps ${keep} of ${total} phrases`); }
    else steps.push(`meter: a ${x.length}-growth month keeps the whole passage`);
    // Imagery: the sensory palette weathers the words
    if (x.image === "dry" || x.image === "parched") {
      u = u.map((l) => words(l).filter((w, k) => k === 0 || !SMALL.has(w.toLowerCase().replace(/[^a-z']/g, ""))).join(" "));
      steps.push(`imagery: ${x.image}, the small words dry out`);
    } else if (x.image === "frozen") { u = u.map((l) => l.toLowerCase()); steps.push("imagery: frozen, the capitals fall away"); }
    let lines = u;
    if (x.image === "wet") { lines = [u.map((l) => l.replace(/[.!?\/]+$/, "")).join(", ") + "."]; steps.push("imagery: wet, the phrases run together"); }
    // Rhythm: a big carbon swing breaks the line into short breaths; a small one lets it run
    if (x.swing === "big") { lines = lines.flatMap((l) => chunk(l, 4)); steps.push("rhythm: big carbon swing, short breaths of four words"); }
    else if (x.swing === "small") { lines = [lines.join(" ")]; steps.push("rhythm: small carbon swing, one unbroken line"); }
    // Form: when the land grows but loses, a gap opens inside the line
    if (x.state === "growing but losing") {
      lines = lines.map((l) => { const w = words(l); if (w.length < 4) return l; const h = Math.ceil(w.length / 2); return w.slice(0, h).join(" ") + "      " + w.slice(h).join(" "); });
      steps.push("form: growing but losing, a gap opens mid-line");
    } else if (x.state.startsWith("barely")) { lines = lines.map((l) => "   " + l); steps.push("form: barely growing, the line steps back"); }
    // Emotion: the feeling decides how the passage ends
    const last = lines.length - 1, lw = words(lines[last].trim());
    if (x.feeling === "loss" && lw.length > 3) { lines[last] = lines[last].replace(/\S+(\s+\S+)*$/, "") + lw.slice(0, Math.ceil(lw.length * 0.6)).join(" ") + " …"; steps.push("emotion: loss, the last line breaks off"); }
    else if (x.feeling === "strain" && lw.length > 1) { lines.push(lw.slice(-2).join(" ").replace(/[.,!?\/]+$/, "") + ", " + lw.slice(-2).join(" ").replace(/[.,!?\/]+$/, "")); steps.push("emotion: strain, the last words repeat"); }
    else if (x.feeling === "release" && lw.length > 2) { lines[last] = lines[last].replace(/\s*\S+\s*$/, ""); lines.push("            " + lw[lw.length - 1]); steps.push("emotion: release, the last word lets go"); }
    else if (x.feeling === "abundance") steps.push("emotion: abundance, nothing is held back");
    else steps.push("emotion: rest, left as it is");
    return { text: lines.join("\n"), steps };
  }

  // ---------- windows (photo or loop) ----------
  function fillFrame(el, k) {
    const name = PHOTO[k];
    if (el.dataset.k === String(k)) return;
    el.dataset.k = k;
    el.style.backgroundImage = `url("assets/photos/${name}.jpg${V}")`;
    el.querySelector("video")?.remove();
    if (VIDEO[name] && !still) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, preload: "metadata" });
      v.src = `assets/photos/${name}.mp4${V}`; v.poster = `assets/photos/${name}.jpg${V}`; v.setAttribute("aria-hidden", "true");
      el.prepend(v);
    }
  }

  function setFacts(dl, rows) {
    dl.textContent = "";
    for (const [a, b] of rows) { const d = document.createElement("div"); const dt = document.createElement("dt"); dt.textContent = a; const dd = document.createElement("dd"); dd.textContent = b; d.append(dt, dd); dl.append(d); }
  }
  // the landing page passes its slider values (read.html?t=19&w=25): start at the month on this ranch that felt most like that
  const q = new URLSearchParams(location.search);
  const T = q.has("t") ? +q.get("t") : null, W = q.has("w") ? +q.get("w") : null;
  function startMonth() {
    if (T === null || W === null || isNaN(T) || isNaN(W)) return 0;
    const k = modeOf(T, W);
    const best = M.filter((x) => x.mode === k).sort((a, b) => Math.hypot((a.t - T) / 8, (a.sw - W) / 25) - Math.hypot((b.t - T) / 8, (b.sw - W) / 25))[0];
    return best ? best.i : 0;
  }

  // ---------- the poem ----------
  function symbolValue(i) {
    if (symbol === "soc") { const v = M[i].c; return { frac: clamp(0.5 + v * 0.6, 0.02, 1), text: `soil carbon ${v >= 0 ? "+" : ""}${v.toFixed(2)}% since 2002 · ${M[i].soil} this year` }; }
    const y = yearOf(i) - 2002, led = M[y * 12 + 11].ledger;
    const mx = Math.max(1, ...Array.from({ length: 24 }, (_, k) => Math.abs(M[k * 12 + 11].ledger)));
    return { frac: clamp(0.5 - led / mx / 2, 0.02, 1), text: `this year the land ${led < 0 ? "breathed in" : "breathed out"} ${Math.abs(led).toFixed(0)} g C/m²` };
  }
  function ink(x) { // meter: the ink darkens with growth; dry months spread the letters
    const gmax = Math.max(0.5, ...M.map((m) => m.g)), a = 0.55 + 0.45 * Math.min(1, x.g / gmax);
    const sp = x.image === "dry" || x.image === "parched" ? ".035em" : x.image === "wet" ? "-.005em" : ".01em";
    return `color: color-mix(in srgb, var(--ink) ${Math.round(a * 100)}%, transparent); letter-spacing: ${sp}`;
  }
  function renderPoem(scroll) {
    const y = yearOf(sel), box = $("poem"); box.textContent = "";
    let stanza = null, selEl = null;
    const yt = document.createElement("h1"); yt.className = "yeartitle"; yt.textContent = String(y); box.append(yt);
    $("yearlabel").textContent = `${ranch} · ${y}`;
    $("prevY").disabled = y <= 2002; $("nextY").disabled = y >= 2025;
    for (const p of POEM) {
      if (yearOf(p.i) !== y) continue;
      if (p.kind === "chapter") { const h = document.createElement("p"); h.className = "chapterhead"; h.textContent = `Chapter · ${p.ch.from}–${p.ch.to} · ${p.ch.kind} years`; box.append(h); stanza = null; continue; }
      if (p.kind === "year") {
        const el = document.createElement("div"); el.className = "yearhead"; const sv = symbolValue(p.i);
        const h = document.createElement("p"); h.className = "num"; h.textContent = `${y} · ${sv.text}`;
        const rule = document.createElement("div"); rule.className = "symrule"; const f = document.createElement("i"); f.style.width = sv.frac * 100 + "%"; rule.append(f);
        el.append(h, rule); box.append(el); stanza = null; continue;
      }
      if (p.kind === "stanza" || !stanza) {
        stanza = document.createElement("div"); stanza.className = "stanza";
        const h = document.createElement("span"); h.className = "st-h"; h.textContent = (p.kind === "stanza" ? "new stanza · the land is " : "stanza continues · ") + M[p.i].state;
        stanza.append(h); box.append(stanza); if (p.kind === "stanza") continue;
      }
      const x = M[p.i];
      const b = document.createElement("button"); b.type = "button";
      b.className = "ml" + (p.kind === "event" ? " event" : "") + (p.i === sel && p.kind === "line" ? " sel" : "");
      b.style.setProperty("--wash", `var(--i-${x.image})`);
      b.addEventListener("click", () => select(p.i, false));
      const w = document.createElement("span"); w.className = "when"; w.textContent = p.kind === "event" ? "" : MON[p.i % 12];
      const tx = document.createElement("span"); tx.className = "txt";
      const body = document.createElement("span"); body.textContent = p.text || "(no passage yet for this mode)"; if (p.kind === "line") body.style.cssText = ink(x);
      const meta = document.createElement("span"); meta.className = "meta";
      meta.textContent = p.kind === "line" ? `${window.MODES[p.mode].mood.toLowerCase()} · ${x.feeling} · ${x.image} · ${x.length} line` : `interruption · ${p.name} · in the voice of ${window.MODES[p.mode].mood.toLowerCase()}`;
      tx.append(body, meta); b.append(w, tx); stanza.append(b);
      if (p.i === sel && p.kind === "line") selEl = b;
    }
    $("year").value = String(y);
    const chs = $("chapters"); chs.textContent = "";
    for (const c of CH) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = `${c.from}–${c.to} ${c.kind}`;
      if (y >= c.from && y <= c.to) b.className = "cur";
      b.addEventListener("click", () => select((c.from - 2002) * 12)); chs.append(b);
    }
    if (scroll && selEl) selEl.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }
  function renderCard() {
    const x = M[sel], m = window.MODES[x.mode];
    fillFrame($("win"), x.mode); $("win-tag").textContent = `${label(sel)} · ${PHOTO[x.mode].replace("-", " · ")}`;
    const c = $("card"); c.textContent = "";
    const h = document.createElement("h3"); h.textContent = m.mood; c.append(h);
    const sg = (v) => (v > 0 ? "+" : "") + v;
    const dl = document.createElement("dl");
    setFacts(dl, [
      ["form", `${m.name}: ${x.t.toFixed(1)} °C, soil ${x.sw.toFixed(0)}/100 · ${x.state}`],
      ["rhythm", `${x.length} line · growth ${x.g.toFixed(2)} · stays ${pace(sel).toFixed(1)}× on Play`],
      ["imagery", `${x.image} · soil ${sg(x.smz.toFixed(1))} SD, air ${sg(x.vpz.toFixed(1))} SD, rain before ${x.pp.toFixed(1)} mm/d`],
      ["symbol", symbolValue(sel).text],
      ["emotion", `${x.feeling} · growth ${x.mood}${x.limit !== "none" ? ", held back by " + x.limit : ""}`],
      ["carbon", `NEE ${sg(x.n.toFixed(2))} g C/m²/day (${x.n < 0 ? "storing" : "losing"})`],
    ]);
    c.append(dl);
    const line = POEM.find((p) => p.kind === "line" && p.i === sel);
    if (line) {
      const h4 = document.createElement("p"); h4.className = "num"; h4.textContent = "how the data edited this month's lines"; c.append(h4);
      const ul = document.createElement("ul"); ul.className = "steps"; for (const st of line.steps) { const li = document.createElement("li"); li.textContent = st; ul.append(li); } c.append(ul);
      const o = document.createElement("p"); o.className = "orig"; o.textContent = line.src; const oh = document.createElement("p"); oh.className = "num"; oh.textContent = "Iram's passage, before editing"; c.append(oh, o);
    }
    if (x.event) { const n = document.createElement("p"); n.className = "note"; n.textContent = `Extreme month: ${x.event}. An extra passage interrupts the stanza.`; c.append(n); }
  }

  // ---------- navigation ----------
  function pace(i) { const mx = Math.max(0.1, ...M.map((x) => Math.abs(x.n))); return 1 + (2 * Math.abs(M[i].n)) / mx; }
  function select(i, scroll = true) { sel = clamp(i, 0, N - 1); renderPoem(scroll); renderCard(); }
  function stanzaStep(dir) {
    let i = sel;
    if (dir > 0) { i++; while (i < N - 1 && !isStanzaStart(i)) i++; }
    else { while (i > 0 && !isStanzaStart(i)) i--; i--; while (i > 0 && !isStanzaStart(i)) i--; }
    select(i);
  }
  function step() { if (sel >= N - 1) { stop(); return; } select(sel + 1); timer = setTimeout(step, 1600 * pace(sel)); }
  function stop() { playing = false; clearTimeout(timer); $("play").textContent = "Play from here"; }
  $("play").addEventListener("click", () => { if (playing) stop(); else { playing = true; $("play").textContent = "Pause"; timer = setTimeout(step, 1600 * pace(sel)); } });
  $("prevS").addEventListener("click", () => stanzaStep(-1)); $("nextS").addEventListener("click", () => stanzaStep(1));
  for (let y = 2002; y <= 2025; y++) $("year").add(new Option(String(y), String(y)));
  $("year").addEventListener("change", (e) => select((+e.target.value - 2002) * 12 + (sel % 12)));
  $("symbol").addEventListener("change", (e) => { symbol = e.target.value; select(sel, false); });

  function loadRanch(name) { stop(); ranch = name; ({ M, chapters: CH } = compute(D[name])); POEM = compose(); }
  $("ranch").addEventListener("change", (e) => { loadRanch(e.target.value); select(startMonth(), false); });
  $("info").addEventListener("toggle", () => document.body.classList.toggle("show", $("info").open));
  $("prevY").addEventListener("click", () => select((yearOf(sel) - 2003) * 12, false));
  $("nextY").addEventListener("click", () => { select((yearOf(sel) - 2001) * 12, false); window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); });

  fetch("assets/ranches.json" + V).then((r) => r.json()).then((data) => {
    D = data;
    const names = Object.keys(D).sort((a, b) => a.localeCompare(b));
    for (const n of names) $("ranch").add(new Option(n, n));
    const first = names.includes(q.get("ranch")) ? q.get("ranch") : names.includes("H6 Mill Iron") ? "H6 Mill Iron" : names[0];
    $("ranch").value = first; loadRanch(first); select(startMonth(), false);
  }).catch(() => { $("poem").textContent = "The ranch data could not be loaded."; });
})();
