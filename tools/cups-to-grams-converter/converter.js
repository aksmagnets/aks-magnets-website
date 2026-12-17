(()=>{"use strict";
const $=id=>document.getElementById(id), data=window.AKS_CUP_WEIGHTS;
const search=$("ctg-search"), category=$("ctg-category"), ingredient=$("ctg-ingredient"), amount=$("ctg-amount"), result=$("ctg-result"), detail=$("ctg-detail"), source=$("ctg-source"), count=$("ctg-count"), label=$("ctg-amount-label"), fractions=$("ctg-fractions");
let direction="cups";
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function option(value,text){const el=document.createElement("option");el.value=value;el.textContent=text;return el;}
const categories=[...new Set(data.map(e=>e.category))].sort();
categories.forEach(c=>category.append(option(c,c)));
function fmt(n,d){if(n>0&&n<Math.pow(10,-d))return "<"+Math.pow(10,-d);return n.toLocaleString("en-US",{maximumFractionDigits:d});}
function normalizeAmount(raw) {
  const input = raw.trim();
  // Expand a single trailing fraction only. Normalizing the whole string
  // would turn 1½ into 11/2 instead of the mixed number 1 1/2.
  const glyph = input.match(/^(?:(\d+)\s*)?([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
  if (glyph) {
    const whole = glyph[1] ? glyph[1] + " " : "";
    return whole + glyph[2].normalize("NFKC").replace("⁄", "/");
  }
  return input.replaceAll("⁄", "/").replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ");
}

function parseAmount(raw) {
  const input = normalizeAmount(raw);
  const mixed = input.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
  if (mixed) {
    const denominator = Number(mixed[3]);
    return denominator > 0 && Number.isFinite(denominator)
      ? Number(mixed[1] || 0) + Number(mixed[2]) / denominator : NaN;
  }
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input) ? Number(input) : NaN;
}

// Only the ingredient and one quantity are shared. Never include search text or referral parameters.
const copyButton = $("ctg-copy"), feedback = $("ctg-feedback"), manualLink = $("ctg-link");
const slug = entry => norm(entry.name).replaceAll(" ", "-");
const keys = data.map(slug);
const valid = n => Number.isFinite(n) && n >= 0 && n <= 1e9;
const base = document.querySelector('link[rel="canonical"]').href;
let currentLink = "", revision = 0;

function updateLink(entry, value) {
  revision++;
  currentLink = "";
  manualLink.hidden = true;
  manualLink.value = "";
  feedback.textContent = "";
  const quantity = normalizeAmount(amount.value);
  if (entry && valid(value) && quantity.length <= 64) {
    const key = slug(entry);
    if (key && keys.indexOf(key) === keys.lastIndexOf(key)) {
      const params = new URLSearchParams({convert: key, [direction]: quantity});
      currentLink = base + "#" + params;
    }
  }
  copyButton.disabled = !currentLink;
}

copyButton.addEventListener("click", async () => {
  if (!currentLink) return;
  const request = revision;
  try {
    await navigator.clipboard.writeText(currentLink);
    if (revision === request) feedback.textContent = "Conversion link copied.";
  } catch {
    if (revision !== request) return;
    manualLink.value = currentLink;
    manualLink.hidden = false;
    feedback.textContent = "Select and copy the link below.";
    manualLink.focus();
    manualLink.select();
  }
});

function convert(){const e=ingredient.value===""?null:data[Number(ingredient.value)], n=parseAmount(amount.value);
updateLink(e, n);
amount.setAttribute("aria-invalid",String(amount.value.trim()!==""&&!valid(n)));
if(!e){result.textContent="—";detail.textContent="Choose an ingredient.";source.textContent="";return;}
if(!valid(n)){result.textContent="—";detail.textContent="Enter a nonnegative quantity up to 1 billion.";source.textContent="";return;}
const converted=direction==="cups"?n*e.grams:n/e.grams;
result.textContent=fmt(converted,direction==="cups"?1:3)+(direction==="cups"?" g":converted===1?" cup":" cups");
const unit = direction === "grams" ? "g" : n === 1 ? "US cup" : "US cups";
detail.textContent = e.name + " · " + amount.value.trim() + " " + unit + " · 1 US cup ≈ " + e.grams + " g";
source.textContent=e.source==="Range midpoint"?"Reference: midpoint of published baking-weight range.":e.source==="Secondary"?"Reference: USDA-derived household portion estimates.":e.source==="Water"?"Reference: US cup volume; approximate water density.":"Reference: baking ingredient weight estimates.";
}
function filter() {
  const old = ingredient.value;
  const query = norm(search.value);
  const words = query.split(" ").filter(Boolean);
  const list = data.map((e, i) => ({e, i})).filter(({e}) =>
    (!category.value || e.category === category.value) &&
    words.every(word => norm(e.name + " " + e.aliases).includes(word)));
  ingredient.replaceChildren(...list.map(({e, i}) => option(String(i), e.name)));
  const exact = list.find(({e}) => norm(e.name) === query);
  if (!list.length) ingredient.append(option("", "No matching ingredients"));
  else if (exact) ingredient.value = String(exact.i);
  else if (list.some(({i}) => String(i) === old)) ingredient.value = old;
  count.textContent = list.length + " of " + data.length + " ingredients";
}

function setDirection(mode) {
  direction = mode;
  document.querySelectorAll("[data-ctg-mode]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.ctgMode === mode)));
  label.textContent = mode === "cups" ? "Quantity in US cups" : "Quantity in grams";
  fractions.hidden = mode !== "cups";
}

function refresh() {
  convert();
  // Replace shared state on edits without adding a history entry for every keystroke.
  const hash = currentLink ? currentLink.slice(base.length) : "";
  if (location.hash !== hash) {
    try { history.replaceState(history.state, "", location.pathname + location.search + hash); }
    catch { /* Copying still works if a browser limits history updates. */ }
  }
}

function populate(index, mode, quantity) {
  search.value = "";
  category.value = "";
  setDirection(mode);
  amount.value = quantity;
  filter();
  ingredient.value = String(index);
  convert();
}

const defaultIndex = data.findIndex(e => e.name === "All-purpose flour");
function restore() {
  const hash = location.hash;
  if (!hash.startsWith("#convert=")) {
    if (!hash) populate(defaultIndex, "cups", "1");
    return;
  }
  const params = new URLSearchParams(hash.length <= 384 ? hash.slice(1) : "");
  const key = params.get("convert");
  const index = keys.indexOf(key);
  const mode = params.has("grams") ? "grams" : "cups";
  const quantity = params.get(mode) || "";
  if (Array.from(params).length !== 2 || !key || index < 0 || keys.lastIndexOf(key) !== index ||
      quantity.length > 64 || /[\r\n]/.test(quantity) || !valid(parseAmount(quantity))) {
    populate(defaultIndex, "cups", "");
    feedback.textContent = "This link has an unknown ingredient or quantity. Choose a new conversion or reset.";
    return;
  }
  populate(index, mode, quantity);
  result.scrollIntoView({block: "center"});
}

search.addEventListener("input", () => { filter(); refresh(); });
category.addEventListener("change", () => { filter(); refresh(); });
ingredient.addEventListener("change", refresh);
amount.addEventListener("input", refresh);
document.querySelectorAll("[data-ctg-mode]").forEach(button => button.addEventListener("click", () => {
  if (direction === button.dataset.ctgMode) return;
  setDirection(button.dataset.ctgMode);
  amount.value = direction === "cups" ? "1" : "100";
  refresh();
}));
fractions.addEventListener("click", event => {
  const button = event.target.closest("button[data-amount]");
  if (button) { amount.value = button.dataset.amount; refresh(); }
});
$("ctg-reset").addEventListener("click", () => {
  populate(defaultIndex, "cups", "1");
  if (location.hash.startsWith("#convert=")) {
    try { history.replaceState(history.state, "", location.pathname + location.search); }
    catch { /* Keep the converter usable when history changes are unavailable. */ }
  }
});
window.addEventListener("hashchange", restore);
if (location.hash.startsWith("#convert=")) restore();
else populate(defaultIndex, "cups", "1");
})();
