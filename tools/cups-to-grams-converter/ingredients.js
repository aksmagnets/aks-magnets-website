/* The visible chart is the source of truth. Keep names and weights in its cells,
   and filter terms and reference codes in the row attributes. */
window.AKS_CUP_WEIGHTS = Array.from(document.querySelectorAll("#ctg-weights tbody tr"), row => ({
  name: row.cells[0].textContent.trim(),
  grams: Number(row.cells[1].textContent),
  aliases: row.dataset.aliases,
  category: row.dataset.category,
  source: row.dataset.source,
  fdc: row.dataset.fdc,
  portion: row.dataset.portion
}));
