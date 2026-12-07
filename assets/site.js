// Landing page: two sliders (air temperature, soil moisture) pick one of six soil modes.
(function () {
  const $ = (id) => document.getElementById(id);
  const wins = [...document.querySelectorAll(".poster .win")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fmt = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2);

  // photos (and the grazing loop) into the windows
  wins.forEach((el) => {
    el.style.backgroundImage = `url("${el.dataset.photo}")`;
    if (el.dataset.video && !still) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, preload: "metadata" });
      v.src = el.dataset.video; v.poster = el.dataset.photo; v.setAttribute("aria-hidden", "true");
      el.prepend(v);
    }
  });

  // ---- chooser ----
  const temp = $("temp"), soil = $("soil");
  const modeOf = (t, w) => (t < 0 ? 0 : t < 15 ? 1 : 2) * 2 + (w >= 50 ? 0 : 1);
  let current = -1;

  function render() {
    const t = +temp.value, w = +soil.value;
    $("temp-out").textContent = `${t} °C`;
    $("soil-out").textContent = `${w} / 100`;
    temp.style.setProperty("--p", ((t + 15) / 40) * 100 + "%");
    soil.style.setProperty("--p", w + "%");
    const i = modeOf(t, w);
    if (i === current) return;
    current = i;
    wins.forEach((el, k) => { el.classList.toggle("on", k === i); el.setAttribute("aria-pressed", k === i); });
  }
  temp.addEventListener("input", render);
  soil.addEventListener("input", render);

  // clicking a window sets the sliders to the middle of that mode
  const T = [-8, 7, 19], W = [75, 25];
  wins.forEach((el) => el.addEventListener("click", () => {
    const i = +el.dataset.mode;
    temp.value = T[Math.floor(i / 2)]; soil.value = W[i % 2];
    render();
  }));
  render();

  // ---- the six plates below ----
  const plates = $("plates");
  MODES.forEach((m, i) => {
    const li = document.createElement("li");
    li.className = "plate";
    li.id = "mode-" + m.id;
    li.innerHTML = `
      <div class="frame" style="background-image:url('${wins[i].dataset.photo}')"></div>
      <div class="text">
        <p class="num">No. ${m.id} · ${m.name}</p>
        <h3>${m.mood}</h3>
        <p>${m.why}</p>
        <p class="voice"><i>Voice:</i> ${m.voice}</p>
        <dl>
          <div><dt>Rhythm</dt><dd>${m.rhythm}</dd></div>
          <div><dt>Most often</dt><dd>${m.months}</dd></div>
          <div><dt>Share of months</dt><dd>${m.share.toFixed(0)}%</dd></div>
          <div><dt>Growth, median</dt><dd>${m.gpp.toFixed(2)}</dd></div>
          <div><dt>Carbon exchange, median</dt><dd>${fmt(m.nee)}</dd></div>
          <div><dt>Months storing carbon</dt><dd>${m.storing}%</dd></div>
        </dl>
      </div>`;
    plates.appendChild(li);
  });
})();
