// Six plates, built from MODES. Each reuses its window's sketch (or photo) from the poster.
(function () {
  const plates = document.getElementById("plates");
  const wins = document.querySelectorAll(".poster .win");
  const fmt = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
  MODES.forEach((m, i) => {
    const li = document.createElement("li");
    li.className = "plate";
    li.id = "mode-" + m.id;
    const art = wins[i] ? wins[i].querySelector("svg").cloneNode(true) : document.createElement("div");
    const frame = document.createElement("div");
    frame.className = "frame";
    if (wins[i]) frame.dataset.photo = wins[i].dataset.photo;
    frame.appendChild(art);
    li.appendChild(frame);
    li.insertAdjacentHTML("beforeend", `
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
      </div>`);
    plates.appendChild(li);
  });

  // Grazing video in the hot, wet window (poster frame only if motion is reduced).
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-video]").forEach((el) => {
    if (still) return;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, autoplay: true, playsInline: true, preload: "metadata" });
    v.src = el.dataset.video; v.poster = el.dataset.photo; v.setAttribute("aria-hidden", "true");
    el.prepend(v);
  });

  // Swap a sketch for a photo when the photo exists.
  document.querySelectorAll("[data-photo]").forEach((el) => {
    const img = new Image();
    img.onload = () => { el.style.backgroundImage = `url("${el.dataset.photo}")`; el.classList.add("has-photo"); };
    img.src = el.dataset.photo;
  });
})();
