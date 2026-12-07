// Builds assets/modes_agg.json: every ranch-month of all 64 ranches, grouped by soil mode and calendar month.
// Run: node tools/aggregate_modes.js   (reads assets/ranches.json)
const fs = require("fs");
const D = JSON.parse(fs.readFileSync(__dirname + "/../assets/ranches.json", "utf8"));
const N = 288, tri = (z, lo, mid, hi) => (z < -0.67 ? lo : z > 0.67 ? hi : mid);
const modeOf = (t, w) => (t < 0 ? 0 : t < 15 ? 1 : 2) * 2 + (w >= 50 ? 0 : 1);
const rows = [];
for (const [name, r] of Object.entries(D)) for (let i = 0; i < N; i++) {
  const m = i % 12, g = r.g[i], n = r.n[i], t = r.t[i], sw = r.sw[i], smz = r.sm[i] ?? 0, vpz = r.vp[i] ?? 0, p = r.p[i];
  const ppz = (r.pp[i] - r.ppmu[m]) / (r.ppsd[m] || 1), tz = (t - r.tmu[m]) / (r.tsd[m] || 1), gz = r.gsd[m] ? (g - r.gmu[m]) / r.gsd[m] : 0;
  const grow = g >= 0.2, storing = n < 0;
  const state = grow ? (storing ? "growing & storing" : "growing but losing") : storing ? "barely growing but storing" : "barely growing & losing";
  const mood = !grow ? "resting" : tri(gz, "lean", "usual", "lush");
  const water = tri(smz, "dry", "normal", "wet"), air = tri(vpz, "humid", "usual", "parched"), rain = tri(ppz, "scant", "usual", "soaking");
  const stress = { thirst: -smz, heat: vpz, cold: -tz }, top = Object.entries(stress).sort((a, b) => b[1] - a[1])[0];
  const limit = grow && gz < -0.67 && top[1] > 0.5 ? top[0] : "none";
  const image = t < 0 ? "frozen" : water === "dry" && air === "parched" ? "parched" : water === "dry" ? "dry" : water === "wet" || rain === "soaking" ? "wet" : air === "parched" ? "hot" : "mild";
  const feeling = !grow ? "rest" : state === "growing & storing" ? (mood !== "lean" ? "abundance" : "strain") : mood === "lean" || limit !== "none" ? "loss" : "release";
  const event = r.pmu[m] && p / r.pmu[m] > 3 && p > 2.5 ? "downpour" : grow && smz < -2 ? "drought" : grow && tz > 2 ? "heatwave" : tz < -2 && t < -5 ? "deep-freeze" : grow && gz > 2.2 ? "boom" : grow && gz < -2 ? "bust" : "";
  rows.push({ mode: modeOf(t, sw), mon: m, g, n, t, sw, state, image, feeling, event, soc: r.c[i] });
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const top = (a) => { const c = {}; a.forEach((v) => (c[v] = (c[v] || 0) + 1)); return Object.entries(c).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k, +(v / a.length).toFixed(3)]); };
const out = { total: rows.length, ranches: Object.keys(D).length, modes: [] };
for (let k = 0; k < 6; k++) {
  const R = rows.filter((x) => x.mode === k), gs = R.map((x) => x.g).sort((a, b) => a - b);
  const lo = gs[Math.floor(gs.length / 3)], hi = gs[Math.floor((2 * gs.length) / 3)];
  const slices = [];
  for (let m = 0; m < 12; m++) {
    const S = R.filter((x) => x.mon === m); if (S.length / R.length < 0.05) continue;
    const g = med(S.map((x) => x.g)), ev = S.filter((x) => x.event);
    slices.push({ mon: m, months: S.length, share: +(S.length / R.length).toFixed(3), gpp: +g.toFixed(3), nee: +(S.reduce((s, x) => s + x.n, 0) / S.length).toFixed(3),
      storing: +(S.filter((x) => x.n < 0).length / S.length).toFixed(3), temp: +med(S.map((x) => x.t)).toFixed(1), soil: Math.round(med(S.map((x) => x.sw))),
      length: g < lo ? "short" : g >= hi && hi > lo ? "long" : "medium", state: top(S.map((x) => x.state))[0][0], image: top(S.map((x) => x.image))[0][0],
      feeling: top(S.map((x) => x.feeling))[0][0], feelings: top(S.map((x) => x.feeling)), extreme: +(ev.length / S.length).toFixed(3), event: ev.length ? top(ev.map((x) => x.event))[0][0] : "" });
  }
  // the mode's own year: start with the month it most often begins in (the biggest jump from the month before)
  slices.sort((a, b) => a.mon - b.mon);
  let start = 0; for (let j = 0; j < slices.length; j++) { const prev = slices[(j - 1 + slices.length) % slices.length]; if ((slices[j].mon - prev.mon + 12) % 12 > 1) { start = j; break; } }
  out.modes.push({ months: R.length, share: +(R.length / rows.length).toFixed(3), storing: +(R.filter((x) => x.n < 0).length / R.length).toFixed(3),
    temp: +med(R.map((x) => x.t)).toFixed(1), soil: Math.round(med(R.map((x) => x.sw))), extreme: +(R.filter((x) => x.event).length / R.length).toFixed(3),
    gpp: +med(R.map((x) => x.g)).toFixed(3), nee: +(R.reduce((s, x) => s + x.n, 0) / R.length).toFixed(3), feelings: top(R.map((x) => x.feeling)), images: top(R.map((x) => x.image)),
    slices: slices.slice(start).concat(slices.slice(0, start)) });
}
fs.writeFileSync(__dirname + "/../assets/modes_agg.json", JSON.stringify(out));
for (const [k, m] of out.modes.entries()) console.log(k, m.months, m.share, m.storing, m.slices.map((s) => `${s.mon + 1}:${Math.round(s.share * 100)}%/${s.length}/${s.feeling}/${s.image}/${s.event}${Math.round(s.extreme * 100)}`).join(" "));
