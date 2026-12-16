(() => {
  "use strict";
  const $ = id => document.getElementById("lsd-" + id);
  const search = $("search"), category = $("category"), clear = $("clear");
  const result = $("result"), copy = $("copy"), feedback = $("feedback");
  const manual = $("link"), invalid = $("invalid");
  const groups = [...document.querySelectorAll(".lsd-group")];
  const buttons = [...document.querySelectorAll(".lsd-symbol")];
  const base = document.querySelector('link[rel="canonical"]').href;
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g," ").trim();
  const groupOf = b => b.closest(".lsd-group");
  const nameOf = b => b.querySelector(".lsd-symbol-name").textContent;
  // Repeated names such as "Low" have different meanings in different groups.
  const keyFor = b => groupOf(b).dataset.category + "-" + norm(nameOf(b)).replace(/ /g, "-");
  const symbols = new Map();
  for (const button of buttons) {
    const key = keyFor(button);
    symbols.set(key, symbols.has(key) ? null : button);
  }
  let selected = null;
  let revision = 0;

  function select(button) {
    revision++;
    feedback.textContent = "";
    manual.value = "";
    manual.hidden = true;
    if (selected) selected.setAttribute("aria-pressed", "false");
    selected = button;
    if (!button) {
      result.hidden = true;
      return;
    }
    button.setAttribute("aria-pressed", "true");
    const group = groupOf(button);
    $("result-icon").replaceChildren(button.querySelector("svg").cloneNode(true));
    $("result-category").textContent = group.querySelector("h3").textContent;
    $("result-title").textContent = nameOf(button);
    $("result-description").textContent = button.querySelector(".lsd-description").textContent;
    copy.hidden = symbols.get(keyFor(button)) !== button;
    group.querySelector(".lsd-grid").before(result);
    result.hidden = false;
  }

  function filter() {
    const words = norm(search.value).split(" ").filter(Boolean);
    let count = 0;
    for (const group of groups) {
      let visible = 0;
      for (const button of group.querySelectorAll(".lsd-symbol")) {
        const show = (!category.value || group.dataset.category === category.value) &&
          words.every(word => norm(button.dataset.search).includes(word));
        button.hidden = !show;
        if (show) { visible++; count++; }
      }
      group.hidden = !visible;
    }
    if (selected && selected.hidden) select(null);
    $("count").textContent = count + " of " + buttons.length + " symbols";
    $("empty").hidden = count !== 0;
    clear.hidden = !search.value && !category.value && !selected && invalid.hidden;
  }

  function reveal(element) {
    const rect = element.getBoundingClientRect();
    const header = document.querySelector(".site-header");
    const top = (header ? header.getBoundingClientRect().bottom : 0) + 12;
    if (rect.top < top || rect.bottom > window.innerHeight - 12) {
      window.scrollBy({top:rect.top - top, behavior:"instant"});
    }
  }

  function syncLink() {
    const hash = selected && !copy.hidden ? "#symbol=" + keyFor(selected) : "";
    if (location.hash === hash || (!hash && !location.hash.startsWith("#symbol="))) return;
    try {
      history.replaceState(history.state, "", location.pathname + location.search + hash);
    } catch { /* Copy and filters still work if history updates are unavailable. */ }
  }

  function restore() {
    const hash = location.hash;
    if (hash && !hash.startsWith("#symbol=")) return;
    search.value = "";
    category.value = "";
    const button = hash.length <= 128 && symbols.get(hash.slice(8));
    invalid.hidden = !hash || !!button;
    select(button || null);
    filter();
    if (hash) reveal(button ? result : invalid);
  }

  copy.addEventListener("click", async () => {
    if (!selected || copy.hidden) return;
    const version = revision;
    const url = base + "#symbol=" + keyFor(selected);
    try {
      await navigator.clipboard.writeText(url);
      if (version !== revision) return;
      manual.hidden = true;
      feedback.textContent = "Link copied.";
    } catch {
      if (version !== revision) return;
      manual.value = url;
      manual.hidden = false;
      feedback.textContent = "Select and copy the link below.";
      manual.focus();
      manual.select();
    }
  });

  for (const button of buttons) {
    button.addEventListener("click", () => {
      invalid.hidden = true;
      select(button);
      filter();
      syncLink();
      reveal(result);
    });
  }
  function updateFilters() {
    invalid.hidden = true;
    filter();
    syncLink();
  }
  search.addEventListener("input", updateFilters);
  category.addEventListener("change", updateFilters);
  clear.addEventListener("click", () => {
    search.value = "";
    category.value = "";
    select(null);
    updateFilters();
    search.focus();
  });
  window.addEventListener("hashchange", restore);
  if (location.hash.startsWith("#symbol=")) restore();
  else filter();
})();
