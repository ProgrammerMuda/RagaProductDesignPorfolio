(function () {
  const list = window.PROJECTS;
  const filters = ["All", "Mobile App", "Web App"];
  const count = (f) => (f === "All" ? list.length : list.filter((p) => p.tags.includes(f)).length);
  const fEl = document.getElementById("filters"), grid = document.getElementById("grid");
  let active = "All";

  function card(p) {
    const stats = `<span class="stats" data-stats="${p.slug}" hidden><span><i class="ph-duotone ph-eye"></i><span data-views="${p.slug}">0</span><span class="sr-only"> views</span></span><button type="button" class="like-btn" data-like="${p.slug}" aria-pressed="false" aria-label="Like this project"><i class="ph-duotone ph-heart"></i><span data-likes="${p.slug}">0</span></button></span>`;
    return `<article class="proj-card reveal"><a class="card-link" href="project.html?p=${p.slug}" aria-label="${p.name}, ${p.subtitle}"></a>
      <div class="cover"><img src="assets/covers/${p.cover || p.slug + '.jpg'}" alt="" loading="lazy" /></div>
      <div class="body">
        <div class="meta"><span class="tags-row">${platformBadges(p.tags, "tag")}</span>${stats}</div>
        <div class="title-row"><h3>${p.name}<span>${p.subtitle}</span></h3><span class="arrow"><i class="ph-duotone ph-arrow-up-right"></i></span></div>
      </div></article>`;
  }
  const behance = `<a class="proj-card behance-card reveal" href="${window.LINKS.behance}" target="_blank" rel="noopener">
      <i class="ph-duotone ph-behance-logo be"></i>
      <h3 class="grad-text">See process, case studies and more on Behance.</h3>
      <span class="btn-shine glow">Visit my Behance<i class="ph-duotone ph-behance-logo"></i></span></a>`;

  function render() {
    if (!fEl.children.length) fEl.innerHTML = filters.map((f) => `<button class="filter" data-f="${f}">${f}<span class="n">${count(f)}</span></button>`).join("");
    for (const button of fEl.children) {
      const selected = button.dataset.f === active;
      button.classList.toggle("on", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    const shown = active === "All" ? list : list.filter((p) => p.tags.includes(active));
    document.getElementById("count").textContent = shown.length;
    grid.innerHTML = shown.map(card).join("") + behance;
    window.initReveal();
    window.Stats && window.Stats.paint();
  }
  fEl.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; active = b.dataset.f; render(); });
  render();
  window.Stats && window.Stats.load();
})();
