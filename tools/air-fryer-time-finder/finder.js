/* AKS Air Fryer Time Finder — searchable cooking estimates. */
(() => {
  "use strict";
  const data = Array.isArray(window.AKS_AIR_FRYER_DATA) ? window.AKS_AIR_FRYER_DATA : [];
  const $ = id => document.getElementById(id);
  const search = $("aft-search"), category = $("aft-category"), units = $("aft-units");
  const clear = $("aft-clear"), results = $("aft-results"), count = $("aft-count");
  const heading = $("aft-results-heading"), emptyState = $("aft-empty-state");
  const safety = $("aft-safety");
  if (![search, category, units, clear, results, count, heading, emptyState, safety].every(Boolean)) return;
  const normalize = input => String(input || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  // Search aliases are index-only: these never create unsupported cooking records.
  const aliasGroups = [
    ["brussels sprouts", "brussel sprouts", "brussel sprout", "brussels sprout"],
    ["pot stickers", "potstickers", "potsticker", "dumplings"],
    ["hash browns", "hashbrowns", "hash brown"],
    ["bell pepper", "bell peppers", "capsicum", "sweet pepper", "peppers"],
    ["eggplant", "aubergine"],
    ["zucchini", "courgette"],
    ["chickpeas", "chickpea", "garbanzo", "garbanzo beans"],
    ["scallions", "scallion", "green onions", "green onion"],
    ["shrimp", "prawns", "prawn"],
    ["rib eye", "ribeye"],
    ["fillet", "filet"],
    ["tater tots", "potato tots"],
    ["reheat", "reheating", "leftovers", "leftover"],
    ["doughnuts", "donuts"],
    ["hot dogs", "hotdog", "hotdogs"],
    ["cilantro", "coriander"]
  ];
  const aliases = aliasGroups.map(group => group.map(normalize));
  const stem = word => /^(eggs|dogs|tots|peas|lbs)$/.test(word) ? word.slice(0,-1) :
    word.endsWith("ies") && word.length > 4 ? word.slice(0,-3) + "y" :
    word.endsWith("es") && /(?:oes|ches|shes|sses)$/.test(word) ? word.slice(0,-2) :
    word.endsWith("s") && !word.endsWith("ss") && word.length > 4 ? word.slice(0,-1) : word;
  const categories = [...new Set(data.map(food => food.category))].sort((a,b) => a.localeCompare(b));
  categories.forEach(name => {
    const option = document.createElement("option");
    option.value = name; option.textContent = name; category.appendChild(option);
  });
  const make = (tag, className, content) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  };
  function searchTextFor(food) {
    // A combined filter label cannot identify the meat in a particular cut.
    const group = food.category === "Pork & Lamb" ? "" : food.category;
    const name = normalize(headingFor(food));
    const fields = [name, group, food.previousPortion ? "fully cooked" : food.portion, food.keywords];
    const words = " " + name + " ";
    for (const terms of aliases) {
      if (terms.some(term => words.includes(" " + term + " "))) fields.push(...terms);
    }
    if (name === "baby back ribs") fields.push("pork ribs");
    // Only expand fries to chips, never the reverse.
    if (/\bfries\b/.test(name)) fields.push("french fries chips");
    return normalize(fields.filter(Boolean).join(" "));
  }
  const indexed = data.map(food => {
    const searchText = normalizeForSearch(searchTextFor(food));
    return {...food, searchText, terms: searchText.split(" ").map(stem)};
  });
  function normalizeForSearch(text) {
    return normalize(text).replace(/\bair fryer\b/g, " ").replace(/ +/g, " ").trim();
  }
  const fToC = f => Math.round((f - 32) * 5 / 9);
  function headingFor(food) {
    if (food.category === "Poultry" && /^(Breast|Thighs|Wings|Tenders|Drumsticks|Legs)/.test(food.name)) {
      return "Chicken " + food.name.toLowerCase();
    }
    return food.name;
  }

  // Visual catalog: one 4-column atlas, grouped by category (8 illustrations each).
  // A photo is intentionally omitted when no food-accurate illustration exists.
  function foodPhotoIndex(food) {
    const n = food.name.toLowerCase();
    const match = rules => {
      for (const [re, idx] of rules) if (re.test(n)) return idx;
      return null;
    };
    switch (food.category) {
      case "Poultry": return match([
        [/duck/,7], [/whole chicken|game hen/,2], [/wing/,1],
        [/drumstick|legs?/,4], [/tender|strip/,5],
        [/breaded|cutlet/,6], [/meatball/,80], [/burger/,3],
        [/breast|thigh|turkey|buffalo/,0]
      ]);
      case "Seafood": return match([
        [/salmon/,8], [/coconut shrimp|breaded shrimp/,9],
        [/shrimp|prawn/,9], [/crab cake|fish cake/,11],
        [/tuna|swordfish/,12], [/lobster/,13], [/calamari/,14],
        [/scallop/,15], [/fish|cod|tilapia|halibut|mahi/,10]
      ]);
      case "Vegetables": return match([
        [/asparagus/,72], [/cauliflower/,73], [/carrot/,74],
        [/corn/,75], [/green bean|snap pea|edamame/,76],
        [/eggplant|aubergine/,77], [/onion|garlic/,78],
        [/tomato/,79], [/broccoli/,16], [/brussel/,17],
        [/sweet potato/,20], [/baked potato|potato \\(large\\)/,19],
        [/potato|fries/,18], [/zucchini|courgette|summer squash/,21],
        [/pepper/,22], [/mushroom|portobello/,23],
        [/plant.based.*burger/,3], [/tofu/,null]
      ]);
      case "Frozen Foods": return match([
        [/salmon/,8], [/breaded shrimp|frozen shrimp/,9],
        [/chicken burger/,3], [/chicken nugget|popcorn chicken|chicken dipper/,26],
        [/chicken strips/,5], [/buffalo wings|\\bwings\\b/,1],
        [/fish cake|fish goujon|fish stick|fish fillet/,10],
        [/meatball/,80], [/french toast/,46], [/sausage patt/,44],
        [/hash brown/,27], [/fries|home fries|potato wedge/,24],
        [/onion ring/,25], [/mozzarella|mac and cheese bites/,31],
        [/tater tot|potato pops/,30], [/pizza|bagel bites/,28],
        [/egg roll|spring roll/,29], [/taquito/,29],
        [/mini quiche/,null], [/pastr|strudel/,48],
        [/potato skin/,18], [/burrito/,69], [/hot pocket/,49]
      ]);
      case "Pork & Lamb": return match([
        [/bacon/,33], [/kielbasa/,39], [/pork belly/,38],
        [/pork tenderloin|roast/,35], [/ham steak/,37],
        [/lamb/,36], [/chop|pork steak/,32],
        [/bratwurst|sausage|hot dog/,34]
      ]);
      case "Breakfast": return match([
        [/soft.boiled/,47], [/hard.boiled/,40], [/fried egg/,41],
        [/scrambled egg/,42], [/waffle/,43],
        [/sausage/,44], [/turkey bacon|bacon/,45]
      ]);
      case "Breads & Baking": return match([
        [/crescent/,48], [/grilled cheese|texas toast/,49],
        [/quesadilla/,50], [/nacho|pita chip/,51],
        [/biscuit/,52], [/brownie/,53], [/cheesecake/,54],
        [/muffin/,55], [/cinnamon apple/,56],
        [/cake/,58], [/quick bread/,null]
      ]);
      case "Sweets": return match([
        [/apple/,56], [/cake|cupcake/,61],
        [/cookie/,60], [/donut/,59]
      ]);
      case "Reheating": return match([
        [/pizza/,64], [/fries/,65], [/wing/,66],
        [/steak/,67], [/egg roll/,68]
      ]);
      default: return null;
    }
  }

  // 31 food-specific, illustrated subjects completing the remaining text-only cards.
  // Exact food names prevent one illustration being applied to the wrong preparation.
  const finalFoodPhotos = new Map([["Baby back ribs",0],["Beets",1],["Cabbage wedges",2],["Kale",3],["Okra",4],["Radishes",5],["Parsnips",6],["Squash",7],["Corn dogs",8],["Frozen pot pie",9],["Frozen pot stickers",10],["Sausage rolls",11],["Churros",12],["Cinnamon rolls",13],["Roasted bananas",14],["Roasted chickpeas",15],["Frozen jalapeño poppers",16],["Frozen samosas",17],["Crispy tofu cubes",18],["Spaghetti squash (halved)",19],["Falafel balls",20],["Frozen pierogies",21],["Bagel (toasted)",22],["Quick bread (mini loaf)",23],["Celeriac cubes",24],["Parsnips (cut)",25],["Turnip (cubes)",26],["Beetroot (whole)",27],["Fennel (quartered)",28],["Frozen mini quiche",29],["Frozen bagels",30]]);
  // Reviewed Poultry corrections: do not replace approved chicken breast or wing images.
  function poultryCorrectionIndex(food) {
    if (food.category !== "Poultry") return null;
    const name = food.name.toLowerCase();
    if (/buffalo chicken thighs/.test(name)) return 4;
    if (/thigh/.test(name)) return /bone-in/.test(name) ? 0 : 1;
    if (/turkey tenderloin/.test(name)) return 3;
    if (/turkey breast/.test(name)) return /bone-in/.test(name) ? 5 : 2;
    return null;
  }
  // Carefully audited Vegetables replacements; only explicitly reviewed foods change.
  const vegetableCorrectionPhotos = new Map([["Acorn squash (CookTiming)",0],["Baked sweet potato (large)",1],["Baked whole potatoes",2],["Baked potato (large)",2],["Bell peppers (whole)",3],["Homemade fresh fries",4],["Homemade potato chips",5],["Loaded potato skins",6],["Mushrooms (whole)",7],["Peppers (1-inch chunks)",8],["Portobello mushrooms (whole)",9],["Potatoes (1-inch cubes)",10],["Potatoes (1-inch chunks)",10],["Roasted baby potatoes",11],["Baby potatoes (small)",11],["Stuffed mushrooms",12],["Sweet potato",13],["Tomato halves",14],["Zucchini",15]]);
  function vegetableCorrectionIndex(food) {
    return food.category === "Vegetables" ? (vegetableCorrectionPhotos.get(food.name) ?? null) : null;
  }
  // Frozen Foods audit: replace only the nine mismatched or clipped food illustrations.
  const frozenCorrectionPhotos = new Map([["Corn dogs",0],["Curly fries",1],["Fish sticks",2],["Frozen chicken burger",3],["Frozen fish cakes",4],["Frozen pizza",5],["Frozen pizza snack rolls",6],["Frozen potato wedges",7],["Frozen waffle fries",8]]);
  function frozenCorrectionIndex(food) {
    return food.category === "Frozen Foods" ? (frozenCorrectionPhotos.get(food.name) ?? null) : null;
  }
  // Follow-up: cleaned Frozen jalapeño poppers and samosas, unclipped sausage rolls.
  const frozenFollowupPhotos = new Map([["Frozen samosas",0],["Frozen jalapeño poppers",1],["Sausage rolls",2]]);
  function frozenFollowupIndex(food) {
    return food.category === "Frozen Foods" ? (frozenFollowupPhotos.get(food.name) ?? null) : null;
  }
  // The approved Beef images remain unchanged.
  function beefPhotoIndex(food) {
    const name = food.name.toLowerCase();
    if (/burger|patty/.test(name)) return 0;
    if (/roast|eye round|tri-tip/.test(name)) return 1;
    if (/rib.?eye/.test(name)) return 3;
    if (/meatball/.test(name)) return 4;
    if (/sausage/.test(name)) return 5;
    if (/fajita/.test(name)) return 6;
    if (/steak bites/.test(name)) return 7;
    return 2; // New York strip photo represents other whole steaks.
  }
  // Use preparation as well as name: e.g. two tuna steaks have different thicknesses.
  // Never accept cooking instructions or temperatures from the incoming URL.
  const base = document.querySelector('link[rel="canonical"]').href;
  const byKey = new Map();
  for (const food of indexed) {
    const keyPortion = food.previousPortion ? "fully cooked" : food.portion;
    food.key = normalize([food.category, headingFor(food), keyPortion].join(" ")).replace(/ /g, "-");
    // Fail closed on a future collision rather than silently selecting the wrong food.
    byKey.set(food.key, byKey.has(food.key) ? null : food);
    if (food.previousPortion) {
      const previous = normalize([food.category, headingFor(food), food.previousPortion].join(" ")).replace(/ /g, "-");
      byKey.set(previous, byKey.has(previous) ? null : food);
    }
  }
  const fragmentFor = food => "#food=" + food.key + "&unit=" + units.value;
  let shared = null;
  let invalidLink = false;

  function addCopyControl(article, food) {
    if (byKey.get(food.key) !== food) return;
    const group = make("div", "aft-share");
    const button = make("button", "aft-copy", "Copy result link");
    const description = headingFor(food) + ", " + food.portion;
    button.type = "button";
    button.setAttribute("aria-label", "Copy result link for " + description);
    const status = make("span", "aft-copy-status");
    status.setAttribute("role", "status");
    group.append(button, status);
    article.append(group);
    button.addEventListener("click", async () => {
      const link = base + fragmentFor(food);
      try {
        await navigator.clipboard.writeText(link);
        status.textContent = "Link copied.";
        group.querySelector("input")?.remove();
      } catch {
        if (!article.isConnected) return;
        let input = group.querySelector("input");
        if (!input) {
          input = make("input", "aft-copy-link");
          input.type = "text";
          input.readOnly = true;
          input.setAttribute("aria-label", "Result link for " + description);
          group.append(input);
        }
        input.value = link;
        status.textContent = "Select and copy the link below.";
        input.focus();
        input.select();
      }
    });
  }

  function makeCard(food) {
    const article = make("article", "aft-result-card");
    const atlasIndex = food.category === "Beef" ? null : foodPhotoIndex(food);
    const poultryIndex = poultryCorrectionIndex(food);
    const vegetableIndex = vegetableCorrectionIndex(food);
    const frozenIndex = frozenCorrectionIndex(food);
    const frozenFollowup = frozenFollowupIndex(food);
    const hotDogFix = food.category === "Pork & Lamb" && food.name === "Hot dogs";
    const sweetsFix = food.category === "Sweets" ? (food.name === "Churros" ? 0 : food.name === "Cinnamon rolls" ? 1 : null) : null;
    const finalIndex = atlasIndex === null && food.category !== "Beef" ? finalFoodPhotos.get(food.name) : undefined;
    if (food.category === "Beef" || atlasIndex !== null || finalIndex !== undefined) {
      const headingRow = make("div", "aft-beef-heading");
      const labels = make("div", "aft-beef-heading-text");
      labels.append(make("span", "aft-result-category", food.category));
      labels.append(make("h3", "aft-result-name", headingFor(food)));
      const isBeef = food.category === "Beef";
      const photo = make("span", isBeef
        ? "aft-beef-photo aft-beef-photo-" + beefPhotoIndex(food)
        : hotDogFix
          ? "aft-hotdog-photo"
        : sweetsFix !== null
          ? "aft-sweets-photo aft-sweets-photo-" + sweetsFix
        : poultryIndex !== null
          ? "aft-poultry-photo aft-poultry-photo-" + poultryIndex
          : vegetableIndex !== null
            ? "aft-vegetable-photo aft-vegetable-photo-" + vegetableIndex
          : frozenIndex !== null
            ? "aft-frozen-photo aft-frozen-photo-" + frozenIndex
          : frozenFollowup !== null
            ? "aft-frozen-followup aft-frozen-followup-" + frozenFollowup
          : atlasIndex === 80
            ? "aft-beef-photo aft-beef-photo-4"
            : atlasIndex !== null
              ? "aft-food-photo aft-food-photo-" + atlasIndex
              : "aft-last-photo aft-last-photo-" + finalIndex);
      photo.setAttribute("aria-hidden", "true");
      headingRow.append(labels, photo);
      article.append(headingRow);
    } else {
      article.append(make("span", "aft-result-category", food.category));
      article.append(make("h3", "aft-result-name", headingFor(food)));
    }
    const stats = make("div", "aft-result-stats");
    const temp = make("div", "aft-stat");
    if (food.cookingMode === "Max Crisp") {
      temp.append(make("span", "aft-stat-label", "Ninja cooking program"),
        make("strong", "aft-stat-value aft-max-crisp", "Max Crisp"));
    } else {
      temp.append(make("span", "aft-stat-label", "Temperature"), make("strong", "aft-stat-value",
        units.value === "C" ? fToC(food.fahrenheit) + "°C" : food.fahrenheit + "°F"));
    }
    const time = make("div", "aft-stat");
    time.append(make("span", "aft-stat-label", "Estimated cook time"), make("strong", "aft-stat-value", food.minutes + " min"));
    stats.append(temp, time);
    const portion = make("p", "aft-result-portion");
    portion.append(make("strong", "", "Preparation: "), document.createTextNode(food.portion));
    if (food.previousPortion) article.append(portion, stats);
    else article.append(stats, portion);
    if (food.sourceContext) article.append(make("p", "aft-result-note", food.sourceContext));
    if (food.safeTemp) {
      const safe = make("p", "aft-result-safe");
      safe.append(make("strong", "", "Safe doneness: "), document.createTextNode(food.safeTemp));
      article.append(safe);
    }
    if (food.appliance || food.cookingMode) {
      const model = make("p", "aft-result-model");
      model.textContent = [food.appliance, food.cookingMode ? food.cookingMode + " mode" : ""].filter(Boolean).join(" · ");
      article.append(model);
    }
    if (food.note) article.append(make("p", "aft-result-note", food.note));
    const credit = make("p", "aft-result-note aft-credit");
    if (food.referenceUrl) {
      const link = make("a", "", food.referenceLabel);
      link.href = food.referenceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      credit.append(document.createTextNode(food.source ? "Cooking chart from " : "AKS estimate · Compare with "), link);
      if (!food.source) credit.append(document.createTextNode(" (portions may differ)"));
    } else {
      credit.textContent = "AKS estimate · No matching external chart confirmed";
    }
    article.append(credit);
    addCopyControl(article, food);
    return article;
  }
  let visibleLimit = 32;
  const loadMore = make("button", "aft-show-all", "Show more matches");
  loadMore.type = "button";
  loadMore.addEventListener("click", () => { visibleLimit += 32; render(); });
  const moreWrapper = make("div", "aft-more");
  moreWrapper.append(loadMore);
  results.insertAdjacentElement("afterend", moreWrapper);
  
  function matches(food, words) {
    return words.every((word, i) => food.terms.includes(word) ||
      (i === words.length - 1 && word !== "egg" && food.terms.some(term => term.startsWith(word))));
  }

  function rank(food, query, words) {
    const name = normalize(headingFor(food));
    if (name === query) return 0;
    if (words.length === 1 && words[0] === "egg" && food.category === "Breakfast") return 1;
    if (name.startsWith(query + " ")) return 2;
    if ((" " + name + " ").includes(" " + query + " ")) return 3;
    if (words.every(word => food.terms.includes(word))) return 4;
    return 5;
  }

  // Only offer a broader preparation on request. Never substitute its settings.
  function suggest(empty, words, eligible) {
    const key = [...words].sort().join(" ");
    let label, message;
    if (key === "chicken frozen wing") {
      label = "Frozen buffalo wings";
      message = "We have a separate entry for frozen buffalo wings. Check the preparation and package directions before using it.";
    } else if (key === "boneless breast chicken skinless" || key === "breast chicken skinless") {
      label = key.includes("boneless") ? "Boneless chicken breast" : "Chicken breast";
      message = "These entries do not specify whether the skin is removed. Compare the preparation and portion before using them.";
    } else return;
    const next = normalize(label).split(" ").map(stem);
    if (!eligible.some(food => matches(food, next))) return;
    empty.append(make("p", "", message));
    const button = make("button", "aft-clear aft-related", "Show related results for " + label);
    button.type = "button";
    button.addEventListener("click", () => {
      search.value = label;
      filterChanged();
      search.focus();
    });
    empty.append(button);
  }
  // Only match whole recipe titles or curated phrases. Never derive a URL from input.
  const recipes = new Map();
  const recipeKey = text => normalizeForSearch(text).split(" ").map(stem).join(" ");
  for (const [title, path, ...phrases] of [
    ["Air Fryer Brussels Sprouts", "air-fryer/air-fryer-brussels-sprouts/", "brussel sprouts"],
    ["Air Fryer Chicken Tenders", "air-fryer/air-fryer-chicken-tenders/"],
    ["Air Fryer Chicken Thighs", "air-fryer/air-fryer-chicken-thighs/"],
    ["Air Fryer Chicken Wings", "air-fryer/air-fryer-chicken-wings/"],
    ["Air Fryer Crispy Broccoli", "air-fryer/air-fryer-crispy-broccoli/", "broccoli"],
    ["Air Fryer Crispy Potatoes", "air-fryer/air-fryer-crispy-potatoes/"],
    ["Air Fryer Crispy Tofu", "air-fryer/air-fryer-crispy-tofu/", "tofu"],
    ["Air Fryer French Fries", "air-fryer/air-fryer-french-fries/", "homemade french fries", "homemade fries"],
    ["Air Fryer Garlic Shrimp", "air-fryer/air-fryer-garlic-shrimp/", "shrimp", "garlic prawns"],
    ["Air Fryer Pork Chops", "air-fryer/air-fryer-pork-chops/"],
    ["Air Fryer Salmon", "air-fryer/air-fryer-salmon/"],
    ["Air Fryer Chicken Breast", "high-protein/air-fryer-chicken-breast/"],
    ["Almond-Crusted Cod", "keto-air-fryer/almond-crusted-cod/", "almond crusted fish"],
    ["Cheddar Almond Flour Biscuits", "keto-air-fryer/cheddar-almond-flour-biscuits/", "almond flour biscuits"],
    ["Cheddar Jalapeño Poppers", "keto-air-fryer/cheddar-jalapeno-poppers/", "jalapeno poppers", "homemade jalapeno poppers", "fresh jalapeno poppers"],
    ["Chicken Parmesan", "keto-air-fryer/chicken-parmesan/", "chicken parm"],
    ["Garlic Butter Roasted Radishes", "keto-air-fryer/garlic-butter-roasted-radishes/", "roasted radishes"],
    ["Garlic Herb Pork Tenderloin", "keto-air-fryer/garlic-herb-pork-tenderloin/", "garlic pork tenderloin"],
    ["Greek Turkey Burgers", "keto-air-fryer/greek-turkey-burgers/", "turkey burgers"],
    ["Italian Beef Meatballs", "keto-air-fryer/italian-beef-meatballs/", "beef meatballs"],
    ["Mini Lemon Cheesecakes", "keto-air-fryer/mini-lemon-cheesecakes/", "lemon cheesecakes"],
    ["Parmesan Zucchini Fries", "keto-air-fryer/parmesan-zucchini-fries/", "zucchini fries", "courgette fries"],
    ["Philly Cheesesteak Stuffed Peppers", "keto-air-fryer/philly-cheesesteak-stuffed-peppers/", "stuffed peppers"],
    ["Prosciutto-Wrapped Asparagus", "keto-air-fryer/prosciutto-wrapped-asparagus/", "prosciutto asparagus"],
    ["Air Fryer Banana Peanut Butter Baked Oats", "vegan-air-fryer/air-fryer-banana-peanut-butter-baked-oats/", "baked oats", "banana baked oats"],
    ["Air Fryer Buffalo Cauliflower Bites", "vegan-air-fryer/air-fryer-buffalo-cauliflower-bites/", "buffalo cauliflower", "cauliflower bites"],
    ["Air Fryer Caramelized Cinnamon Pineapple", "vegan-air-fryer/air-fryer-caramelized-cinnamon-pineapple/", "pineapple", "cinnamon pineapple"],
    ["Air Fryer Chili Lime Corn on the Cob", "vegan-air-fryer/air-fryer-chili-lime-corn-on-the-cob/", "chili lime corn"],
    ["Air Fryer Cinnamon Oat Stuffed Apples", "vegan-air-fryer/air-fryer-cinnamon-oat-stuffed-apples/", "stuffed apples"],
    ["Air Fryer Crispy Black Bean Taquitos", "vegan-air-fryer/air-fryer-crispy-black-bean-taquitos/", "black bean taquitos", "homemade taquitos", "taquitos"],
    ["Air Fryer Crispy Breaded Eggplant", "vegan-air-fryer/air-fryer-crispy-breaded-eggplant/", "breaded eggplant"],
    ["Air Fryer Crispy Falafel", "vegan-air-fryer/air-fryer-crispy-falafel/", "falafel", "homemade falafel"],
    ["Air Fryer Maple Glazed Carrots", "vegan-air-fryer/air-fryer-maple-glazed-carrots/", "glazed carrots"],
    ["Air Fryer Portobello Mushroom Burgers", "vegan-air-fryer/air-fryer-portobello-mushroom-burgers/", "portobello burgers", "mushroom burgers"],
    ["Air Fryer Smoky Roasted Chickpeas", "vegan-air-fryer/air-fryer-smoky-roasted-chickpeas/", "roasted chickpeas"],
    ["Air Fryer Vegetable Spring Rolls", "vegan-air-fryer/air-fryer-vegetable-spring-rolls/", "spring rolls", "homemade spring rolls", "homemade vegetable spring rolls"]
  ]) {
    for (const phrase of [title, ...phrases]) recipes.set(recipeKey(phrase), {title, path});
  }

  function recipePanel(recipe, hasChart) {
    const panel = make("div", "aft-recipe");
    const link = make("a", "", recipe.title);
    link.href = "../../recipes/" + recipe.path;
    panel.append(make("strong", "", "AKS recipe"), link);
    if (!hasChart) panel.append(make("p", "", "This dish has a full recipe. Open it for ingredients, cooking times and step-by-step instructions."));
    return panel;
  }

  function render() {
    const query = normalizeForSearch(search.value);
    const selectedCategory = category.value;
    const active = Boolean(shared || invalidLink || query || selectedCategory);
    results.replaceChildren();
    heading.hidden = !active;
    emptyState.hidden = active;
    safety.hidden = !active || invalidLink;
    clear.hidden = !active;
    moreWrapper.hidden = true;
    if (!active) {
      count.textContent = "";
      clear.hidden = !search.value;
      return;
    }
    if (invalidLink) {
      count.textContent = "0 matches";
      const message = make("div", "aft-empty");
      message.append(make("h3", "", "This result link is unavailable"),
        make("p", "", "Search for your food above and check the preparation and portion."));
      results.append(message);
      return;
    }
    if (shared) {
      count.textContent = "Shared result";
      results.append(makeCard(shared));
      return;
    }
    const eligible = indexed.filter(food => !selectedCategory || food.category === selectedCategory);
    const words = query.split(" ").filter(Boolean).map(stem);
    // A number alone cannot identify a food or its intended preparation.
    const numericOnly = query && !/[a-z]/.test(query);
    const filtered = numericOnly ? [] : eligible.filter(food => matches(food, words));
    filtered.sort((a, b) => (query ? rank(a, query, words) - rank(b, query, words) : 0) ||
      a.name.localeCompare(b.name));
    const fragment = document.createDocumentFragment();
    // Recipes have their own categories and never replace a chart preparation.
    const recipe = !selectedCategory && recipes.get(recipeKey(query));
    if (recipe) fragment.append(recipePanel(recipe, filtered.length > 0));
    filtered.slice(0, visibleLimit).forEach(food => fragment.append(makeCard(food)));
    if (!filtered.length && !recipe) {
      const empty = make("div", "aft-empty");
      empty.append(make("h3", "", "No matching foods found"));
      empty.append(make("p", "", numericOnly ? "Include a food name with the portion." : "Try a shorter search or select another category."));
      suggest(empty, words, eligible);
      fragment.append(empty);
    }
    results.append(fragment);
    count.textContent = filtered.length + (filtered.length === 1 ? " match" : " matches");
    if (recipe) count.textContent = filtered.length
      ? count.textContent + " + 1 recipe" : "1 recipe";
    if (filtered.length > visibleLimit) {
      moreWrapper.hidden = false;
      loadMore.textContent = "Show more matches (" + (filtered.length - visibleLimit) + " remaining)";
    }
  }
  function replaceFragment(hash) {
    try {
      history.replaceState(history.state, "", location.pathname + location.search + hash);
    } catch { /* Keep local controls working if history changes are restricted. */ }
  }
  function filterChanged() {
    if (location.hash.startsWith("#food=")) replaceFragment("");
    shared = null;
    invalidLink = false;
    visibleLimit = 32;
    render();
  }
  function restoreLink() {
    const hash = location.hash;
    if (!hash.startsWith("#food=")) {
      if (!hash && (shared || invalidLink)) {
        search.value = "";
        category.value = "";
        filterChanged();
      }
      return;
    }
    const match = hash.length <= 512 && /^#food=([a-z0-9-]+)&unit=([FC])$/.exec(hash);
    shared = (match && byKey.get(match[1])) || null;
    invalidLink = !shared;
    search.value = shared ? headingFor(shared) : "";
    category.value = "";
    if (shared) units.value = match[2];
    visibleLimit = 32;
    render();
    heading.scrollIntoView({block:"start"});
  }
  search.addEventListener("input", filterChanged);
  category.addEventListener("change", filterChanged);
  units.addEventListener("change", () => {
    if (shared) replaceFragment(fragmentFor(shared));
    render();
  });
  clear.addEventListener("click", () => {
    search.value = "";
    category.value = "";
    filterChanged();
    search.focus();
  });
  window.addEventListener("hashchange", restoreLink);
  if (location.hash.startsWith("#food=")) restoreLink();
  else render();
})();
