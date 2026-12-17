(()=>{"use strict";const $=id=>document.getElementById(id),data=window.AKS_IPT_DATA,sources=window.AKS_IPT_SOURCES;const search=$("ipt-search"),category=$("ipt-category"),prep=$("ipt-prep"),grid=$("ipt-results"),clear=$("ipt-clear");const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
function state(e) {
  if (/^frozen\b/i.test(e.prep)) return "Frozen";
  if (/\b(fresh|thawed)\b/i.test(e.prep)) return "Fresh / thawed";
  if (/^soaked\b/i.test(e.prep)) return "Soaked";
  if (/^dry\b/i.test(e.prep)) return "Dry / unsoaked";
  return "Other";
}

// Search normalization is independent of the stable shared-link keys.
function singular(word) {
  if (/^(asparagus|couscous|bass|brussels|gandules)$/.test(word)) return word;
  if (/(atoes|ches|shes)$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}
function tokens(text) {
  return norm(text).split(" ").filter(Boolean).map(singular);
}
const searchIndex = new Map();
const vocabulary = new Set();
for (const e of data) {
  const name = tokens(e.food);
  // Combined category labels are filters, not synonyms for every row.
  const group = e.category === "Beans & legumes" ? "legumes" :
    e.category === "Rice & grains" ? "grains" :
    e.category === "Pork & lamb" ? "" : e.category;
  const terms = new Set([...name, ...tokens([e.prep, e.aliases, group].join(" "))]);
  if (e.food === "Chickpeas" || e.food === "Soybeans") terms.add("bean");
  if (e.food === "Brussels sprouts") terms.add("brussel");
  if (e.prep.startsWith("Dry")) terms.add("dried");
  if (state(e) === "Fresh / thawed") terms.add("fresh");
  for (const term of terms) vocabulary.add(term);
  searchIndex.set(e, {name, terms});
}
function searchWords(value) {
  const query = norm(value).replace(/\binstant pot\b/g, " ")
    .replace(/\b(?:un soaked|not soaked|no soak)\b/g, "unsoaked")
    .replace(/\b(?:pre soaked|presoaked)\b/g, "soaked")
    .replace(/\b(?:chick peas?|chickpeas?)\b/g, "chickpea")
    .replace(/\bsoy beans?\b/g, "soybean")
    .replace(/\bblackeyed\b/g, "black eyed");
  return /[a-z]/.test(query) ? tokens(query) : [];
}
function matches(entry, words) {
  const {terms} = searchIndex.get(entry);
  // Allow unfinished last words, but never expand a known term like egg or soaked.
  return words.every((word, i) => terms.has(word) ||
    (i === words.length - 1 && !vocabulary.has(word) &&
      [...terms].some(term => term.startsWith(word))));
}
function rank(entry, words) {
  const {name} = searchIndex.get(entry);
  if (name.join(" ") === words.join(" ")) return 0;
  if (words.every(word => name.includes(word))) return 1;
  return 2;
}
for(const c of [...new Set(data.map(e=>e.category))].sort()){const o=el("option","",c);o.value=c;category.append(o);}
const base = document.querySelector('link[rel="canonical"]').href;
const keyFor = e => norm([e.category, e.food, e.prep].join(" ")).replace(/ /g, "-");
const entries = new Map();
for (const e of data) {
  const key = keyFor(e);
  // Never pick between two preparations that have the same key.
  entries.set(key, entries.has(key) ? null : e);
}

function addCopyControl(article, e) {
  const key = keyFor(e);
  if (entries.get(key) !== e) return;
  const link = base + "#food=" + key;
  const description = [e.food, e.prep].join(", ");
  const group = el("div", "ipt-share");
  const copy = el("button", "ipt-copy", "Copy result link");
  copy.type = "button";
  copy.setAttribute("aria-label", "Copy result link for " + description);
  const status = el("span", "ipt-copy-status");
  status.setAttribute("role", "status");
  group.append(copy, status);
  article.append(group);

  let field;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link);
      if (field) field.hidden = true;
      status.textContent = "Link copied.";
    } catch {
      if (!article.isConnected) return;
      if (!field) {
        field = el("input", "ipt-copy-link");
        field.type = "text";
        field.readOnly = true;
        field.setAttribute("aria-label", "Result link for " + description);
        field.value = link;
        group.append(field);
      }
      field.hidden = false;
      status.textContent = "Select and copy the link below.";
      field.focus();
      field.select();
    }
  });
}

const timeSources = {
  official: "Instant Pot US",
  benelux: "Instant Pot Benelux",
  extension: "Mississippi State Extension",
  eggs: "Instant Pot egg recipe"
};
function card(e){const c=el("article","aft-result-card");const heading=el("div","aft-beef-heading ipt-food-heading"),labels=el("div","aft-beef-heading-text");labels.append(el("span","aft-result-category",e.category),el("h3","aft-result-name",e.food),el("p","ipt-preparation",e.prep));let art=window.AKS_IPT_ART[e.food];const beefFix={"Beef stew meat":0,"Beef":1,"Beef shank":2,"Oxtail":3};if(e.category==="Beef"&&Object.hasOwn(beefFix,e.food))art=["beeffix",beefFix[e.food]];if(e.category==="Vegetables"&&e.food==="Endive")art=["endivepeas",0];if(e.category==="Vegetables"&&e.food==="Peas")art=["endivepeas",1];const vegFix={"Artichoke":0,"Butternut squash":1,"Celery":2,"Escarole":3,"Green peas":4,"Leafy greens":5,"Leeks":6,"Pumpkin":7,"Spinach":8,"Wax beans":9};if(e.category==="Vegetables"&&Object.hasOwn(vegFix,e.food))art=["vegfix",vegFix[e.food]];const fruitFix={"Apples":0,"Apricots":1,"Peaches":2,"Pears":3,"Plums":4,"Raisins":5};if(e.category==="Fruit"&&Object.hasOwn(fruitFix,e.food))art=["fruitfix",fruitFix[e.food]];const vealFix={"Veal chops":0,"Veal roast":1};if(e.category==="Other meats"&&Object.hasOwn(vealFix,e.food))art=["vealfix",vealFix[e.food]];const lambFix={"Lamb":0,"Lamb leg":1,"Lamb stew meat":2};if(e.category==="Pork & lamb"&&Object.hasOwn(lambFix,e.food))art=["lambfix",lambFix[e.food]];if(e.category==="Poultry"&&e.food==="Cornish hen")art=["poultryfix",0];if(e.category==="Poultry"&&e.food==="Turkey drumsticks")art=["poultryfix",1];if(e.category==="Beef"&&e.food==="Beef ribs")art=["ribs",0];const seafoodFix={"Crab":0,"Shrimp / prawns":1,"Whole fish":2};if(e.category==="Seafood"&&Object.hasOwn(seafoodFix,e.food))art=["seafood",seafoodFix[e.food]];if(e.food==="Potatoes"&&/cubed/i.test(e.prep))art=["potatoclean",0];if(e.food==="Sweet potato"&&/cubed/i.test(e.prep))art=["food",20];if(e.food==="Beets"&&/whole/i.test(e.prep))art=["last",27];if(e.food==="Bell pepper"&&/pieces/i.test(e.prep))art=["vegetable",8];if(e.food==="Turkey breast"&&/bone-in/i.test(e.prep))art=["poultry",5];if(art){const [kind,index]=art;const photo=el("span",kind==="beeffix"?"ipt-beef-fix ipt-beef-fix-"+index:kind==="potatoclean"?"aft-vegetable-photo aft-vegetable-photo-10 ipt-potato-clean":kind==="endivepeas"?"ipt-endive-peas ipt-endive-peas-"+index:kind==="vegfix"?"ipt-veg-fix ipt-veg-fix-"+index:kind==="fruitfix"?"ipt-fruit-fix ipt-fruit-fix-"+index:kind==="vealfix"?"ipt-veal-fix ipt-veal-fix-"+index:kind==="lambfix"?"ipt-lamb-fix ipt-lamb-fix-"+index:kind==="poultryfix"?"ipt-poultry-fix ipt-poultry-fix-"+index:kind==="ribs"?"ipt-ribs-photo":kind==="seafood"?"ipt-seafood-photo ipt-seafood-photo-"+index:kind==="new"?"ipt-food-photo":"aft-"+kind+"-photo aft-"+kind+"-photo-"+index);photo.setAttribute("aria-hidden","true");if(kind==="new"){const {cols,rows}=window.AKS_IPT_ART_GRID;photo.style.backgroundPosition=(index%cols)*100/(cols-1)+"% "+Math.floor(index/cols)*100/(rows-1)+"%";}heading.append(labels,photo);}else heading.append(labels);c.append(heading);const stats=el("div","aft-result-stats");for(const [label,value] of [["Cook time",e.time.includes("/")?e.time:e.time+" min"],["Pressure",e.pressure]]){const stat=el("div","aft-stat");stat.append(el("span","aft-stat-label",label),el("span","aft-stat-value",value));stats.append(stat);}c.append(stats,el("p","ipt-release","AKS release guidance: "+e.release),el("p","aft-result-note",e.note));const a=el("a","ipt-source","Cooking time: "+timeSources[e.source]+" ↗");a.href=sources[e.source];a.target="_blank";a.rel="noopener noreferrer";c.append(a);
  if (e.source === "benelux" && e.release !== "Quick release") {
    c.append(el("p", "aft-result-note", "The chart assumes quick release. Food continues cooking during natural release."));
  }
  addCopyControl(c, e);
  return c;
}

// Match complete dish names. Search input never supplies a destination.
const recipePanel = $("ipt-recipe");
const recipes = new Map();
for (const [title, slug, detail, ...aliases] of [
  ["Beef Chili", "beef-chili", "Ground beef and canned beans", "chili", "beef chilli", "chilli"],
  ["Beef Stew", "beef-stew", "Beef chuck, potatoes and carrots"],
  ["Black Beans", "black-beans", "Dry, unsoaked beans", "dry black beans", "dried black beans", "unsoaked black beans"],
  ["Chicken and Rice", "chicken-and-rice", "Cubed chicken breast and long-grain white rice", "chicken rice"],
  ["Chicken Breast", "chicken-breast", "Boneless, skinless chicken breasts", "boneless chicken breast", "boneless skinless chicken breast", "skinless boneless chicken breast"],
  ["Garlic Mashed Potatoes", "garlic-mashed-potatoes", "Russet potatoes and garlic", "mashed potatoes"],
  ["Hard-Boiled Eggs", "hard-boiled-eggs", "Large eggs, straight from the refrigerator", "hardboiled eggs", "boiled eggs", "eggs"],
  ["Lentil Soup", "lentil-soup", "Brown or green lentils"],
  ["Pulled Pork", "pulled-pork", "Boneless pork shoulder"],
  ["Steamed Broccoli", "steamed-broccoli", "Fresh broccoli florets", "broccoli", "fresh broccoli", "broccoli florets"],
  ["Steel-Cut Oats", "steel-cut-oats", "Traditional steel-cut oats", "steelcut oats"],
  ["White Rice", "white-rice", "Long-grain white rice at low pressure", "long grain white rice"]
]) {
  for (const phrase of [title, ...aliases]) {
    recipes.set(searchWords(phrase).join(" "), {title, slug, detail});
  }
}

function showRecipe(recipe, hasEntries) {
  recipePanel.replaceChildren();
  recipePanel.hidden = !recipe;
  if (!recipe) return;
  const link = el("a", "", "Instant Pot " + recipe.title);
  link.href = "../../recipes/instant-pot/instant-pot-" + recipe.slug + "/";
  recipePanel.append(el("strong", "", "AKS recipe"), link, el("p", "", recipe.detail));
  if (hasEntries) {
    recipePanel.append(el("p", "ipt-method", "For this dish, follow the recipe’s cooking and pressure-release steps. The chart below lists separate preparations."));
  }
}

const heading = $("ipt-heading");
const count = $("ipt-count");
const empty = $("ipt-empty");
const message = $("ipt-empty-text");
let hasSharedView = false;

function render(shared = null, invalid = false) {
  const words = searchWords(search.value);
  const active = Boolean(shared || invalid || words.length || category.value || prep.value);
  let rows = [];
  if (shared) {
    rows = [shared];
  } else if (active && !invalid) {
    rows = data.filter(e =>
      (!category.value || e.category === category.value) &&
      (!prep.value || state(e) === prep.value) &&
      matches(e, words)
    ).sort((a,b) => rank(a, words) - rank(b, words) ||
      a.food.localeCompare(b.food) || a.prep.localeCompare(b.prep));
  }
  // Chart filters and shared links always refer to individual preparations.
  const recipe = !shared && !invalid && !category.value && !prep.value &&
    recipes.get(words.join(" ").replace(/ recipe$/, ""));
  showRecipe(recipe, rows.length > 0);
  grid.replaceChildren(...rows.map(card));
  heading.hidden = !active;
  let summary = shared ? "Shared result" : rows.length + (rows.length === 1 ? " matching entry" : " matching entries");
  if (recipe) summary = rows.length ? summary + " + 1 recipe" : "1 recipe";
  if (count.textContent !== summary) count.textContent = summary;
  empty.hidden = rows.length > 0 || Boolean(recipe);
  const excludedBean = /\b(kidneys?|lima|cannellini|butter beans?)\b/.test(norm(search.value));
  message.textContent = invalid ? "This result link is unavailable. Search above and check the preparation."
    : !active ? "Search for a food or recipe. Category and preparation filters show chart entries only."
    : excludedBean && !rows.length ? "We omit general times for dry kidney, cannellini and lima beans. See the bean preparation guidance below."
    : "No matches. Try another food or clear your filters.";
  $("ipt-safety").hidden = !rows.length;
  clear.hidden = !active && !search.value;
}

function filterChanged() {
  hasSharedView = false;
  if (location.hash.startsWith("#food=")) {
    try {
      history.replaceState(history.state, "", location.pathname + location.search);
    } catch { /* Filtering still works if the browser restricts history changes. */ }
  }
  render();
}

function restore() {
  // Chart anchors stay native. Only a recognized key may select an entry.
  const hash = location.hash;
  if (!hash.startsWith("#food=")) {
    if (!hash && hasSharedView) {
      search.value = "";
      filterChanged();
    }
    return;
  }
  const entry = hash.length <= 256 && entries.get(hash.slice(6));
  hasSharedView = true;
  category.value = "";
  prep.value = "";
  search.value = entry ? entry.food : "";
  render(entry, !entry);
  heading.scrollIntoView({block:"start"});
}

search.addEventListener("input", filterChanged);
category.addEventListener("change", filterChanged);
prep.addEventListener("change", filterChanged);
clear.addEventListener("click", () => {
  search.value = "";
  category.value = "";
  prep.value = "";
  filterChanged();
  search.focus();
});
window.addEventListener("hashchange", restore);
if (location.hash.startsWith("#food=")) restore();
else render();
})();
