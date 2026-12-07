// Read the range: one poem per soil mode, shaped by every month of all 64 ranches that fell in that mode.
// Data: assets/modes_agg.json (built by tools/aggregate_modes.js from assets/ranches.json).
// Words: assets/voices.js (Iram's passages per mode). Mode names and moods: assets/modes.js.
(function () {
  const $ = (id) => document.getElementById(id);
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const PHOTO = ["cold-wet", "cold-dry", "mild-wet", "mild-dry", "hot-wet", "hot-dry"];
  const VIDEO = { "mild-wet": 1, "mild-dry": 1, "hot-wet": 1 };
  const V = "?v=1796700500";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const modeOf = (t, w) => (t < 0 ? 0 : t < 15 ? 1 : 2) * 2 + (w >= 50 ? 0 : 1);
  const EVENT_MODE = { drought: 5, heatwave: 5, "deep-freeze": 1, downpour: 4, boom: 4, bust: 3 };
  const pct = (v) => Math.round(v * 100) + "%";

  // Iram's passages per mode, sorted short / medium / long by word count
  const BANK = window.MODES.map((m) => {
    const lines = (window.VOICES[m.name] || { lines: [] }).lines.map((text) => ({ text, words: text.split(/\s+/).filter(Boolean).length }));
    const w = lines.map((l) => l.words).sort((a, b) => a - b);
    const lo = w[Math.floor(w.length / 3)] || 0, hi = w[Math.floor((2 * w.length) / 3)] || 0;
    lines.forEach((l) => (l.len = l.words < lo ? "short" : l.words >= hi && hi > lo ? "long" : "medium"));
    return lines;
  });

  // ---------- imagery and emotion, read from the aggregate of one calendar month within a mode ----------
  function imageOf(k, s) {
    if (k <= 1 || s.temp < 0) return "frozen";
    if (k === 2) return "wet";
    if (k === 3) return s.temp >= 8 ? "dry" : "mild";
    if (k === 4) return "hot";
    return s.temp >= 18 ? "parched" : "dry";
  }
  function feelingOf(k, s) {
    if (s.gpp < 0.2) return "rest";
    if (s.storing >= 0.6) return "abundance";
    if (s.storing >= 0.4) return k === 5 ? "strain" : "release";
    return k === 5 ? "strain" : k === 3 ? "release" : "loss";
  }

  // ---------- the editor: the data shapes Iram's lines gently, in the mood of each mode ----------
  function sentences(t) {
    const out = []; let cur = [];
    for (const l of t.split("\n").map((x) => x.trim()).filter(Boolean)) for (const piece of l.split(/(?<=[.!?])\s+/)) {
      cur.push(piece); if (/[.!?…]$/.test(piece)) { out.push(cur); cur = []; }
    }
    if (cur.length) out.push(cur);
    return out;
  }
  const RHYTHM = ["slow", "sparse", "build", "trail", "flow", "tense"];
  function edit(text, x) {
    const steps = [], r = RHYTHM[x.mode];
    let sents = sentences(text);
    const total = sents.length, keep = x.length === "short" ? 1 : x.length === "medium" ? 2 : total;
    if (total > keep) { sents = sents.slice(0, keep); steps.push(`meter: ${x.length} growth keeps ${keep} of ${total} sentences`); }
    else steps.push(`meter: ${x.length} growth keeps the whole passage`);
    let lines;
    if (r === "build") { lines = sents.flat(); steps.push("rhythm: awakening, Iram's own line breaks"); }
    else if (r === "flow") { lines = [sents.flat().join(" ")]; steps.push("rhythm: abundance, the lines run together"); }
    else if (r === "tense") {
      lines = sents.flat().flatMap((l) => { const m = l.match(/^(.{20,}?),?\s+(but|and yet|and)\s+(.{12,})$/); return m ? [m[1] + ",", m[2] + " " + m[3]] : [l]; });
      steps.push("rhythm: strain, long lines split where they turn");
    } else { lines = sents.flat(); steps.push(`rhythm: ${window.MODES[x.mode].mood.toLowerCase()}, one phrase to a line`); }
    const k = lines.length - 1;
    if (x.feeling === "loss" || r === "trail") { lines[k] = lines[k].replace(/[.,;:!?…]*$/, "…"); steps.push("emotion: the last line trails off"); }
    else { if (!/[.!?…]$/.test(lines[k])) lines[k] = lines[k].replace(/[,;:]*$/, "."); steps.push(`emotion: ${x.feeling}, the ending is left as written`); }
    return { text: lines.join("\n"), steps };
  }

  // ---------- composing one mode's poem: a stanza for each calendar month the mode lives in ----------
  const RANK = { short: 0, medium: 1, long: 2 };
  function compose(k, A) {
    const M = A.modes[k], used = new Set(), out = [];
    function take(mode, len) {
      const lines = BANK[mode]; if (!lines.length) return "";
      const order = [...lines].sort((a, b) => Math.abs(RANK[a.len] - RANK[len]) - Math.abs(RANK[b.len] - RANK[len]));
      const fresh = order.find((l) => !used.has(l.text));
      if (!fresh) return null; // never repeat a passage within a poem
      used.add(fresh.text); return fresh.text;
    }
    // form: Iram's passages for the mode are shared out between the stanzas by each month's share of the mode,
    // at least one each, so no passage repeats while there are enough to go round
    const B = Math.max(BANK[k].length, M.slices.length);
    const counts = M.slices.map((s) => Math.max(1, Math.round(s.share * B)));
    while (counts.reduce((a, b) => a + b, 0) > B) { const j = counts.indexOf(Math.max(...counts)); if (counts[j] <= 1) break; counts[j]--; }
    M.slices.forEach((s, si) => {
      const x = { mode: k, length: s.length, feeling: feelingOf(k, s), image: imageOf(k, s) };
      const count = counts[si];
      const st = { slice: s, x, lines: [] };
      for (let j = 0; j < count; j++) { const src = take(k, s.length); if (!src) break; const e = edit(src, x); st.lines.push({ src, text: e.text, steps: e.steps }); }
      if (s.extreme >= 0.15 && s.event) { const em = EVENT_MODE[s.event], src = take(em, "short"); if (src) st.event = { name: s.event, mode: em, src, text: src.split("\n")[0] }; }
      if (st.lines.length || st.event) out.push(st);
    });
    return out;
  }

  // ---------- rendering ----------
  let A = null, cur = 0, POEM = [], selected = null;
  function fillFrame(el, k) {
    const name = PHOTO[k];
    if (el.dataset.k === String(k)) return;
    el.dataset.k = k; el.style.backgroundImage = `url("assets/photos/${name}.jpg${V}")`;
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
  function render() {
    const m = window.MODES[cur], M = A.modes[cur], box = $("poem"); box.textContent = "";
    const kick = document.createElement("p"); kick.className = "num"; kick.textContent = `Mode ${cur + 1} of 6 · ${m.name}`;
    const h = document.createElement("h1"); h.className = "yeartitle"; h.textContent = m.mood;
    box.append(kick, h);
    const gmax = Math.max(...A.modes.flatMap((x) => x.slices.map((s) => s.gpp)), 0.5);
    POEM.forEach((st, si) => {
      const s = st.slice, wrap = document.createElement("div"); wrap.className = "stanza";
      const sh = document.createElement("span"); sh.className = "st-h";
      sh.textContent = `${MON[s.mon]} · ${pct(s.share)} of this mode's months · ${st.x.feeling} · ${st.x.image}`;
      const rule = document.createElement("div"); rule.className = "symrule yearhead"; rule.title = `${pct(s.storing)} of these months stored carbon`;
      const f = document.createElement("i"); f.style.width = s.storing * 100 + "%"; rule.append(f);
      wrap.append(sh, rule);
      const lines = st.lines.map((l, li) => ({ ...l, li }));
      if (st.event) lines.splice(Math.min(1, lines.length), 0, { ...st.event, event: true });
      for (const l of lines) {
        const b = document.createElement("button"); b.type = "button"; b.className = "ml" + (l.event ? " event" : "");
        if (selected && selected[0] === si && selected[1] === l.li && !l.event) b.classList.add("sel");
        b.style.setProperty("--wash", `var(--i-${st.x.image})`);
        const w = document.createElement("span"); w.className = "when"; w.textContent = l.event ? "" : MON[s.mon].slice(0, 3);
        const tx = document.createElement("span"); tx.className = "txt";
        const body = document.createElement("span"); body.textContent = l.text || "(no passage yet for this mode)";
        if (!l.event) { const a = 0.55 + 0.45 * Math.min(1, s.gpp / gmax); body.style.color = `color-mix(in srgb, var(--ink) ${Math.round(a * 100)}%, transparent)`; }
        const meta = document.createElement("span"); meta.className = "meta";
        meta.textContent = l.event ? `interruption · ${pct(s.extreme)} of these months were extreme (${l.name}) · in the voice of ${window.MODES[l.mode].mood.toLowerCase()}` : l.steps.join(" · ");
        tx.append(body, meta); b.append(w, tx); wrap.append(b);
        if (!l.event) b.addEventListener("click", () => { selected = [si, l.li]; render(); });
      }
      box.append(wrap);
    });
    $("yearlabel").textContent = `all 64 ranches · ${M.months.toLocaleString()} months`;
    $("prevY").textContent = "← " + window.MODES[(cur + 5) % 6].mood.toLowerCase();
    $("nextY").textContent = window.MODES[(cur + 1) % 6].mood.toLowerCase() + " →";
    renderInfo();
  }
  function renderInfo() {
    const m = window.MODES[cur], M = A.modes[cur];
    fillFrame($("win"), cur); $("win-tag").textContent = PHOTO[cur].replace("-", " · ");
    const c = $("card"); c.textContent = "";
    const h = document.createElement("h3"); h.textContent = m.mood; c.append(h);
    const dl = document.createElement("dl");
    setFacts(dl, [
      ["months", `${M.months.toLocaleString()} of ${A.total.toLocaleString()} ranch-months (${pct(M.share)}), all 64 ranches, 2002–2025`],
      ["growth", `median GPP ${M.gpp.toFixed(2)} g C/m²/day`],
      ["carbon", `mean NEE ${M.nee > 0 ? "+" : ""}${M.nee.toFixed(2)} g C/m²/day · stored carbon in ${pct(M.storing)} of months`],
      ["stanzas", POEM.map((st) => MON[st.slice.mon].slice(0, 3)).join(" → ")],
    ]);
    c.append(dl);
    if (selected) {
      const st = POEM[selected[0]], l = st && st.lines[selected[1]];
      if (l) {
        const p1 = document.createElement("p"); p1.className = "num"; p1.textContent = `how the data shaped this ${MON[st.slice.mon]} passage`;
        const ul = document.createElement("ul"); ul.className = "steps"; for (const s of l.steps) { const li = document.createElement("li"); li.textContent = s; ul.append(li); }
        const p2 = document.createElement("p"); p2.className = "num"; p2.textContent = "Iram's passage, before shaping";
        const o = document.createElement("p"); o.className = "orig"; o.textContent = l.src;
        c.append(p1, ul, p2, o);
      }
    }
    const tb = $("slices"); tb.textContent = "";
    for (const st of POEM) {
      const s = st.slice, tr = document.createElement("tr");
      for (const v of [MON[s.mon].slice(0, 3), pct(s.share), s.temp.toFixed(1) + " °C", s.soil, s.gpp.toFixed(2), (s.nee > 0 ? "+" : "") + s.nee.toFixed(2), pct(s.storing), s.length, st.x.image, st.x.feeling, s.extreme >= 0.1 ? `${s.event} ${pct(s.extreme)}` : "–"]) {
        const td = document.createElement("td"); td.textContent = v; tr.append(td);
      }
      tb.append(tr);
    }
  }
  function show(k) { cur = (k + 6) % 6; selected = null; POEM = compose(cur, A); render(); }

  $("prevY").addEventListener("click", () => { show(cur - 1); window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); });
  $("nextY").addEventListener("click", () => { show(cur + 1); window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); });
  $("info").addEventListener("toggle", () => document.body.classList.toggle("show", $("info").open));

  // the landing page passes its slider values (read.html?t=19&w=25), which pick the mode
  const q = new URLSearchParams(location.search);
  const T = parseFloat(q.get("t")), W = parseFloat(q.get("w"));
  const start = q.has("mode") ? +q.get("mode") - 1 : !isNaN(T) && !isNaN(W) ? modeOf(T, W) : 0;

  fetch("assets/modes_agg.json" + V).then((r) => r.json()).then((data) => { A = data; show(start); })
    .catch(() => { $("poem").textContent = "The mode data could not be loaded."; });
})();
