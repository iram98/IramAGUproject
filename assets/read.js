// Read the range: one poem per soil mode, shaped by every month of all 64 ranches that fell in that mode.
// Data: assets/modes_agg.json (built by tools/aggregate_modes.js from assets/ranches.json).
// Words: assets/voices.js (Iram's passages per mode). Mode names and moods: assets/modes.js.
(function () {
  const $ = (id) => document.getElementById(id);
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const PHOTO = ["cold-wet", "cold-dry", "mild-wet", "mild-dry", "hot-wet", "hot-dry"];
  const VIDEO = { "mild-wet": 1, "mild-dry": 1, "hot-wet": 1 };
  const V = "?v=1796770000";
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
    if (total > keep) { sents = sents.slice(0, keep); steps.push(`meter: ${x.length} (${x.length === "short" ? "little" : "some"} growth), so ${keep} of your ${total} sentences are kept`); }
    else steps.push(`meter: ${x.length} (${x.length === "long" ? "strong" : x.length === "medium" ? "some" : "little"} growth), so the whole passage is kept`);
    let lines;
    if (r === "build") { lines = sents.flat(); steps.push("rhythm: your own line breaks are kept, building as it opens"); }
    else if (r === "flow") { lines = [sents.flat().join(" ")]; steps.push("rhythm: lines run together, full and overflowing"); }
    else if (r === "tense") {
      lines = sents.flat().flatMap((l) => { const m = l.match(/^(.{20,}?),?\s+(but|and yet|and)\s+(.{12,})$/); return m ? [m[1] + ",", m[2] + " " + m[3]] : [l]; });
      steps.push("rhythm: long lines split where they turn, holding on");
    } else { lines = sents.flat(); steps.push("rhythm: one phrase to a line, slow and still"); }
    const k = lines.length - 1;
    if (x.feeling === "loss" || r === "trail") { lines[k] = lines[k].replace(/[.,;:!?…]*$/, "…"); steps.push(`emotion: ${x.feeling}, so the last line trails off`); }
    else { if (!/[.!?…]$/.test(lines[k])) lines[k] = lines[k].replace(/[,;:]*$/, "."); steps.push(`emotion: ${x.feeling}`); }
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
    // when there are more months than passages, keep the months with the largest share of the mode
    const keepN = Math.min(M.slices.length, Math.max(1, BANK[k].length));
    const top = new Set([...M.slices].sort((a, b) => b.share - a.share).slice(0, keepN));
    const S = M.slices.filter((s) => top.has(s));
    const B = Math.max(BANK[k].length, S.length);
    const counts = S.map((s) => Math.max(1, Math.round(s.share * B)));
    while (counts.reduce((a, b) => a + b, 0) > B) { const j = counts.indexOf(Math.max(...counts)); if (counts[j] <= 1) break; counts[j]--; }
    S.forEach((s, si) => {
      const x = { mode: k, length: s.length, feeling: feelingOf(k, s), image: imageOf(k, s) };
      const st = { slice: s, x, lines: [] };
      for (let j = 0; j < counts[si]; j++) { const src = take(k, s.length); if (!src) break; const e = edit(src, x); st.lines.push({ src, text: e.text, steps: e.steps }); }
      out.push(st);
    });
    // extreme months interrupt, after every stanza has its own lines, so an interruption never starves a stanza
    for (const st of out) {
      const s = st.slice;
      if (s.extreme >= 0.15 && s.event) { const em = EVENT_MODE[s.event], src = take(em, "short"); if (src) st.event = { name: s.event, mode: em, src, text: src.split("\n")[0] }; }
    }
    return out.filter((st) => st.lines.length || st.event);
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
        meta.textContent = l.event ? `form: an extreme month interrupts. ${pct(s.extreme)} of these months had ${EVENT_WORD[l.name] || l.name}` : l.steps.join(" · ");
        tx.append(body, meta); b.append(w, tx); wrap.append(b);
        if (!l.event) b.addEventListener("click", () => { selected = [si, l.li]; render(); });
      }
      box.append(wrap);
    });
    $("yearlabel").textContent = `all 64 ranches · ${M.months.toLocaleString()} months`;
    $("prevY").textContent = "← " + window.MODES[(cur + 5) % 6].mood;
    $("nextY").textContent = window.MODES[(cur + 1) % 6].mood + " →";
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
    renderWhy();
    const tb = $("modestable"); tb.textContent = "";
    A.modes.forEach((X, k) => {
      const tr = document.createElement("tr"); if (k === cur) tr.className = "here";
      const peak = [...X.slices].sort((a, b) => b.share - a.share).slice(0, 3).sort((a, b) => a.mon - b.mon).map((s) => short3(s.mon)).join(", ");
      for (const v of [window.MODES[k].mood, X.months.toLocaleString(), pct(X.share), X.temp.toFixed(1) + " °C", X.soil, X.gpp.toFixed(2), (X.nee > 0 ? "+" : "") + X.nee.toFixed(2), pct(X.storing), pct(X.extreme), peak]) {
        const td = document.createElement("td"); td.textContent = v; tr.append(td);
      }
      tb.append(tr);
    });
  }
  // ---------- plain-language explanation, written from this poem's own numbers ----------
  const RHYTHM_WHY = [
    "\u201cI wait\u201d is slow and patient, so each phrase gets its own line and nothing is rushed or joined.",
    "\u201cI go quiet\u201d is bare and still, so each phrase stands alone on its own line, with nothing joined.",
    "\u201cI open\u201d builds, so your own line breaks are kept, each thought growing out of the one before.",
    "\u201cI let go\u201d is fading, so the last line of every stanza trails off with \u201c\u2026\u201d.",
    "\u201cI am more than enough\u201d is full, so your lines run together into long, unbroken lines.",
    "\u201cI hold on\u201d is growing while losing, so long lines are split where they turn (at \u201cbut\u201d or \u201cand\u201d): the growing half on one line, the losing half on the next.",
  ];
  const EVENT_WORD = { drought: "a drought", heatwave: "a heatwave", "deep-freeze": "a deep freeze", downpour: "a downpour", boom: "a growth boom", bust: "a growth crash" };
  const FEEL_WHY = {
    rest: "almost nothing grows, so the land is resting",
    abundance: "the land stored carbon in most of those months",
    release: "the land gave carbon back about as often as it stored it",
    letgo: "the land gave its carbon back, letting it go",
    strain: "plants are growing, but the land often gives off more carbon than it stores",
    loss: "the land gave off more carbon than it stored in most of those months",
  };
  const short3 = (k) => MON[k].slice(0, 3);
  const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  function renderWhy() {
    const m = window.MODES[cur], M = A.modes[cur], box = $("why"); box.textContent = "";
    const months = POEM.map((st) => MON[st.slice.mon]);
    const big = POEM.reduce((a, b) => (b.slice.share > a.slice.share ? b : a));
    const used = POEM.reduce((n, st) => n + st.lines.length + (st.event && st.event.mode === cur ? 1 : 0), 0);
    const ev = POEM.filter((st) => st.event);
    const by = (f) => { const o = {}; POEM.forEach((st) => (o[f(st)] = o[f(st)] || []).push(st)); return o; };
    const mons = (sts) => list(sts.map((st) => short3(st.slice.mon)));
    const verb = (sts, one, many) => (sts.length > 1 ? many : one);

    // 1. form & structure: stanza on state change, chapters, extreme months interrupt
    const form =
      `\u201c${m.mood}\u201d is the ${m.name.toLowerCase()} mode: ${M.months.toLocaleString()} months (${pct(M.share)} of all months on the 64 ranches, 2002–2025). ` +
      `A new stanza starts each time the land changes state, so each stanza is one month the mode lives in: ${list(months)}, in the order they come in the year. ` +
      (POEM.length > 1 ? `${MON[big.slice.mon]} holds the largest share of the mode (${pct(big.slice.share)}), so its stanza is the longest. ` : "") +
      `You wrote ${BANK[cur].length} passages for this mode, and none repeats, so the poem uses ${used === BANK[cur].length ? "all of them" : used}. ` +
      (ev.length
        ? "Extreme months interrupt. " + ev.map((st) => `In ${MON[st.slice.mon]}, ${pct(st.slice.extreme)} of these months had ${EVENT_WORD[st.event.name] || st.event.name}, so ${st.event.mode === cur ? "one extra short line of this mode" : `a line from \u201c${window.MODES[st.event.mode].mood}\u201d`} breaks in, in red.`).join(" ")
        : "No month had enough extremes (at least 15% of its months) to interrupt, so there is no red line.");

    // 2. meter & rhythm: GPP sets short / medium / long; each mode keeps its own pace
    const byLen = by((st) => st.slice.length);
    const lenTxt = [["long", "the whole passage"], ["medium", "two sentences"], ["short", "one sentence"]].filter(([k]) => byLen[k]).map(([k, t]) => `${mons(byLen[k])} ${verb(byLen[k], "is", "are")} ${k} and ${verb(byLen[k], "keeps", "keep")} ${t}`);
    const meter = `Growth (GPP) sets the meter: the more the land grows that month, the more of your words stay. ${lenTxt.join("; ")}. Rhythm: ${RHYTHM_WHY[cur]}`;

    // 3. imagery: palette frozen / wet / mild / hot / dry / parched
    const byImg = by((st) => st.x.image);
    let imagery = `The palette comes from the soil and that month's air: ` + Object.entries(byImg).map(([im, sts]) => `${mons(sts)} ${verb(sts, "is", "are")} ${im} (${list(sts.map((st) => st.slice.temp.toFixed(0) + " °C"))})`).join("; ") + `. That palette tints the paper behind each stanza and picks the photo above.`;
    if (POEM.length > 1) {
      const hi = POEM.reduce((a, b) => (b.slice.gpp > a.slice.gpp ? b : a)), lo = POEM.reduce((a, b) => (b.slice.gpp < a.slice.gpp ? b : a));
      if (hi !== lo) imagery += ` The ink darkens with growth, so ${MON[hi.slice.mon]} is darkest and ${MON[lo.slice.mon]} is palest.`;
    }

    // 4. symbolism: soil carbon
    const symbol = `Soil carbon is the symbol. The thin bar over each stanza fills with how often the land took carbon in and stored it: ` +
      POEM.map((st) => `${short3(st.slice.mon)} ${pct(st.slice.storing)}`).join(", ") + `. Across the whole mode the land stored carbon in ${pct(M.storing)} of months.`;

    // 5. emotion: rest / abundance / strain / release / loss
    const emotion = Object.entries(by((st) => st.x.feeling)).map(([f, sts]) => `${mons(sts)} ${verb(sts, "provokes", "provoke")} ${f}: ${FEEL_WHY[f === "release" && sts.every((st) => st.slice.storing < 0.4) ? "letgo" : f]}.`).join(" ") +
      (cur === 3 ? " Every stanza ends trailing off." : POEM.some((st) => st.x.feeling === "loss") ? " In loss the last line trails off." : "");

    const paras = [["Form & structure", form], ["Meter & rhythm", meter], ["Imagery", imagery], ["Symbolism", symbol], ["Emotion", emotion]];
    paras.forEach(([t, d], i) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = `${i + 1}. ${t}`; p.append(b, document.createElement("br"), d); box.append(p); });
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
