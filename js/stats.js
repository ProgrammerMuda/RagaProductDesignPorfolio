// Real views and likes, from /api/stats. Markup to fill:
//   <span class="stats" data-stats="slug" hidden>  ... shown once numbers arrive
//   <span data-views="slug"></span>                ... view count
//   <button class="like-btn" data-like="slug">     ... like toggle, holds <span data-likes="slug">
// If the API cannot be reached the stats stay hidden: no made-up numbers.
(function () {
  const API = "/api/stats";
  let state = null;
  const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(0) + "k" : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n));

  function paint() {
    if (!state) return;
    document.querySelectorAll("[data-stats]").forEach((el) => (el.hidden = false));
    document.querySelectorAll("[data-views]").forEach((el) => (el.textContent = fmt(state.views[el.dataset.views] || 0)));
    document.querySelectorAll("[data-views-label]").forEach((el) => (el.textContent = (state.views[el.dataset.viewsLabel] || 0) === 1 ? "view" : "views"));
    document.querySelectorAll("[data-likes]").forEach((el) => (el.textContent = fmt(state.likes[el.dataset.likes] || 0)));
    document.querySelectorAll("[data-like]").forEach((b) => {
      const on = state.liked.includes(b.dataset.like);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Unlike this project" : "Like this project");
    });
  }

  async function call(body) {
    const r = await fetch(API, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    state = await r.json();
    paint();
  }

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-like]");
    if (!b || !state) return;
    e.preventDefault();
    e.stopPropagation();
    const slug = b.dataset.like, was = state.liked.includes(slug);
    // Show the change at once, then confirm with the server; roll back if it fails.
    const before = JSON.parse(JSON.stringify(state));
    state.liked = was ? state.liked.filter((s) => s !== slug) : [...state.liked, slug];
    state.likes[slug] = Math.max(0, (state.likes[slug] || 0) + (was ? -1 : 1));
    paint();
    if (!was) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
    try { await call({ slug, action: was ? "unlike" : "like" }); } catch { state = before; paint(); }
  });

  window.Stats = {
    // Call after cards are (re)rendered so new elements get numbers.
    paint,
    load: () => call().catch(() => {}),
    view: (slug) => call({ slug, action: "view" }).catch(() => call().catch(() => {}))
  };
})();
