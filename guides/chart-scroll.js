(() => {
  const charts = document.querySelectorAll(".ip-table-wrap, .vp-table-wrap, .keto-table-wrap");
  charts.forEach((box, index) => {
    const table = box.querySelector("table");
    if (!table) return;
    const hint = document.createElement("p");
    hint.id = "chart-scroll-" + index;
    hint.className = "guide-scroll-hint";
    hint.textContent = "Swipe or scroll sideways for more columns.";
    hint.hidden = true;
    box.before(hint);
    const update = () => {
      const wide = box.scrollWidth > box.clientWidth + 1;
      hint.hidden = !wide;
      if (wide) {
        box.tabIndex = 0;
        box.setAttribute("role", "region");
        box.setAttribute("aria-label", box.closest("section")?.querySelector("h2")?.textContent.trim() || "Scrollable chart");
        box.setAttribute("aria-describedby", hint.id);
      } else {
        for (const attr of ["tabindex", "role", "aria-label", "aria-describedby"]) box.removeAttribute(attr);
      }
    };
    update();
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(update);
      observer.observe(box);
      observer.observe(table);
    } else {
      window.addEventListener("resize", update);
    }
  });
})();
