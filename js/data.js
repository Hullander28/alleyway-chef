/* Alleyway Chef — assembly kits, regions, shop, and scaling */
(function (global) {
  "use strict";

  const SAVE_KEY = "alleyway-chef-save-v1";

  const UPGRADES = [
    { id: "plates", name: "Extra Plate", blurb: "Add a prep plate. Start with 2, max 4.", max: 2, baseCost: 36, costStep: 40, sprite: "assets/foods/burger.webp" },
    { id: "burners", name: "Extra Burner", blurb: "Add a grill or cook slot. Start with 2, max 4.", max: 2, baseCost: 42, costStep: 48, sprite: "assets/foods/prop_chili.webp" },
    { id: "fryers", name: "Extra Fryer", blurb: "Add a fryer or side basket. Start with 1, max 3.", max: 2, baseCost: 40, costStep: 46, sprite: "assets/foods/fries.webp" },
    { id: "cookSpeed", name: "Burner Speed", blurb: "Each level cooks grill and simmer dishes clearly faster.", max: 8, baseCost: 28, costStep: 22, sprite: "assets/foods/prop_chili.webp" },
    { id: "frySpeed", name: "Fryer Speed", blurb: "Each level finishes sides clearly faster.", max: 8, baseCost: 26, costStep: 20, sprite: "assets/foods/fries.webp" },
    { id: "burnGuard", name: "Warmer / Burn-Guard", blurb: "Ready food waits longer before it burns.", max: 8, baseCost: 32, costStep: 24, sprite: "assets/foods/prop_star.webp" },
    { id: "payout", name: "Ingredient Quality", blurb: "Every topping and dish pays more.", max: 8, baseCost: 30, costStep: 26, sprite: "assets/foods/prop_coin.webp" },
    { id: "flair", name: "Cart Flair", blurb: "Regulars wait longer and tip bigger.", max: 8, baseCost: 26, costStep: 20, sprite: "assets/foods/prop_star.webp" },
    { id: "drinks", name: "Drink Dispenser", blurb: "Add a drink cup. Start with 1, max 3.", max: 2, baseCost: 34, costStep: 38, sprite: "assets/foods/milkshake.webp" },
    { id: "drinkSpeed", name: "Refill Speed", blurb: "Each level refills drinks clearly faster.", max: 8, baseCost: 24, costStep: 18, sprite: "assets/foods/milkshake.webp" },
  ];

  const CUSTOMERS = [
    { id: "office", name: "Sleepy Office" },
    { id: "biker", name: "Gentle Biker" },
    { id: "medic", name: "Cheerful Medic" },
    { id: "bear", name: "Hoodie Bear" },
    { id: "panda", name: "Scarf Panda" },
    { id: "calico", name: "Beanie Calico" },
  ];

  const CUSTOMER_SPRITES = {
    office: "assets/characters/cust_office.webp",
    biker: "assets/characters/cust_biker.webp",
    medic: "assets/characters/cust_paramedic.webp",
    bear: "assets/characters/cust_bear.webp",
    panda: "assets/characters/cust_panda.webp",
    calico: "assets/characters/cust_cat.webp",
  };

  const PROPS = {
    coin: "assets/foods/prop_coin.webp",
    star: "assets/foods/prop_star.webp",
    chili: "assets/foods/prop_chili.webp",
    chef: "assets/characters/chef.webp",
    cat: "assets/characters/cat_mascot.webp",
    title: "assets/backgrounds/bg_title.webp?v=33",
  };

  function sprite(name) {
    return "assets/foods/" + name;
  }

  function topping(id, name, color, unlock) {
    return { id: id, name: name, color: color, unlock: unlock || 0, start: !unlock };
  }

  function dish(id, name, spriteName, pay, cook, extra) {
    const item = Object.assign(
      {
        id: id,
        name: name,
        sprite: sprite(spriteName),
        pay: pay,
        cook: cook,
        burn: 3.6,
        start: true,
        unlock: 0,
        kind: "build",
        base: null,
        cookable: null,
        station: "cook",
      },
      extra || {}
    );
    if (item.unlock > 0) item.start = false;
    return item;
  }

  const REMOVE_ADS_PRICE = "$6.99";
  const APP_PRICE_LABEL = "Free";

  const REGIONS = [
    {
      id: "american",
      name: "American Alley",
      short: "American",
      bg: "assets/backgrounds/bg_american.webp",
      cookName: "Grill",
      sideName: "Fryer",
      drinkName: "Shake",
      drinkSprite: "milkshake.webp",
      bases: [
        { id: "burgerbun", name: "Bun", dish: "burger" },
        { id: "dogbun", name: "Dog Bun", dish: "hotdog" },
      ],
      cookables: [
        { id: "patty", name: "Patty", dish: "burger", station: "cook" },
        { id: "dog", name: "Hot Dog", dish: "hotdog", station: "cook" },
      ],
      sides: [
        { id: "fries", name: "Fries", dish: "fries", station: "side" },
        { id: "rings", name: "Onion Rings", dish: "rings", station: "side" },
      ],
      drinks: [{ id: "shake", name: "Milkshake", dish: "shake", station: "blend" }],
      toppings: [
        topping("cheese", "Cheese", "#f2c14e"),
        topping("chili", "Chili", "#c4452d"),
      ],
      foods: [
        dish("burger", "Hamburger", "burger.webp", 14, 3.0, { base: "burgerbun", cookable: "patty", topping: "cheese" }),
        dish("hotdog", "Hot Dog", "hotdog.webp", 12, 3.0, { base: "dogbun", cookable: "dog", topping: "chili", start: false, unlock: 36 }),
        dish("fries", "Fries", "fries.webp", 11, 3.0, { kind: "side", station: "side" }),
        dish("rings", "Onion Rings", "onion_rings.webp", 12, 3.0, { kind: "side", station: "side", start: false, unlock: 34 }),
        dish("shake", "Milkshake", "milkshake.webp", 12, 1.2, { kind: "drink", station: "blend" }),
      ],
      foodsLegacy: ["cheeseburger", "chilidog"],
    },
    {
      id: "mexican",
      name: "Mexican Street Cart",
      short: "Mexican",
      bg: "assets/backgrounds/bg_mexican.webp",
      cookName: "Plancha",
      sideName: "Fryer",
      bases: [
        { id: "tortilla", name: "Tortilla", dish: "taco" },
        { id: "shell", name: "Quesa Shell", dish: "quesadilla" },
      ],
      cookables: [
        { id: "tacoFill", name: "Taco Fill", dish: "taco", station: "cook" },
        { id: "quesaFill", name: "Quesa Fill", dish: "quesadilla", station: "cook" },
        { id: "corn", name: "Corn", dish: "elote", station: "cook" },
      ],
      sides: [
        { id: "churro", name: "Churro", dish: "churro", station: "side" },
        { id: "nachos", name: "Loaded Fries", dish: "nachos", station: "side", unlock: 58 },
      ],
      drinkName: "Horchata",
      drinkSprite: "mex_horchata.webp",
      drinks: [{ id: "horchata", name: "Horchata", dish: "horchata", station: "blend" }],
      toppings: [
        topping("cheese", "Cheese", "#f2c14e"),
        topping("salsa", "Salsa", "#d7263d"),
      ],
      foods: [
        dish("taco", "Street Taco", "mex_taco.webp", 15, 3.0, { base: "tortilla", cookable: "tacoFill" }),
        dish("elote", "Elote", "mex_elote.webp", 14, 3.0, { cookable: "corn" }),
        dish("quesadilla", "Quesadilla", "mex_quesadilla.webp", 16, 3.0, { base: "shell", cookable: "quesaFill" }),
        dish("churro", "Churro", "mex_churro.webp", 13, 3.0, { kind: "side", station: "side" }),
        dish("nachos", "Loaded Fries", "mex_fries.webp", 20, 3.0, { kind: "side", station: "side", unlock: 58 }),
        dish("horchata", "Horchata", "mex_horchata.webp", 12, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
    {
      id: "smoothie",
      name: "Smoothie & Juice Cart",
      short: "Smoothie",
      bg: "assets/backgrounds/bg_smoothie.webp",
      cookName: "Blender",
      sideName: "Bowl Bar",
      bases: [
        { id: "cup", name: "Cup", dish: "berry" },
        { id: "bowlcup", name: "Bowl", dish: "acai" },
      ],
      cookables: [
        { id: "berryBase", name: "Berry Base", dish: "berry", station: "cook" },
        { id: "mangoBase", name: "Mango Base", dish: "mango", station: "cook" },
        { id: "greenBase", name: "Green Base", dish: "detox", station: "cook" },
        { id: "pbBase", name: "PB Base", dish: "pbbanana", station: "cook" },
      ],
      sides: [{ id: "acai", name: "Acai Bowl", dish: "acai", station: "side" }],
      drinkName: "Juice",
      drinkSprite: "sm_juice.webp",
      drinks: [{ id: "juice", name: "Juice", dish: "juice", station: "blend" }],
      toppings: [
        topping("whip", "Whip", "#fff6e8"),
        topping("granola", "Granola", "#c9843a"),
      ],
      foods: [
        dish("berry", "Berry Blast", "smoothie_berry.webp", 14, 3.0, { base: "cup", cookable: "berryBase" }),
        dish("mango", "Mango-Pineapple", "smoothie_mango.webp", 15, 3.0, { base: "cup", cookable: "mangoBase" }),
        dish("detox", "Green Detox", "smoothie_green.webp", 14, 3.0, { base: "cup", cookable: "greenBase" }),
        dish("pbbanana", "PB-Banana", "smoothie_pb.webp", 16, 3.0, { base: "cup", cookable: "pbBase" }),
        dish("acai", "Acai Bowl", "acai_bowl.webp", 18, 3.0, { kind: "side", station: "side", unlock: 52 }),
        dish("juice", "Juice", "sm_juice.webp", 11, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
    {
      id: "veggie",
      name: "Vegetarian Street Stand",
      short: "Veggie",
      bg: "assets/backgrounds/bg_vegetarian.webp",
      cookName: "Grill",
      sideName: "Fryer",
      bases: [
        { id: "wrap", name: "Wrap", dish: "falafel" },
        { id: "pitaBase", name: "Pita", dish: "pita" },
      ],
      cookables: [
        { id: "falafelRaw", name: "Falafel", dish: "falafel", station: "cook" },
        { id: "skewerRaw", name: "Skewer", dish: "skewer", station: "cook" },
        { id: "pitaRaw", name: "Pita Fill", dish: "pita", station: "cook" },
      ],
      sides: [{ id: "cauli", name: "Cauli Bites", dish: "cauli", station: "side" }],
      drinkName: "Cooler",
      drinkSprite: "vg_cooler.webp",
      drinks: [{ id: "cooler", name: "Cooler", dish: "cooler", station: "blend" }],
      toppings: [
        topping("hummus", "Hummus", "#e8c98a"),
        topping("sauce", "Sauce", "#d7263d"),
      ],
      foods: [
        dish("falafel", "Falafel Wrap", "falafel_wrap.webp", 15, 3.0, { base: "wrap", cookable: "falafelRaw" }),
        dish("skewer", "Veggie Skewer", "veggie_skewer.webp", 14, 3.0, { cookable: "skewerRaw" }),
        dish("pita", "Loaded Pita", "loaded_pita.webp", 16, 3.0, { base: "pitaBase", cookable: "pitaRaw" }),
        dish("cauli", "Cauli Bites", "cauliflower_bites.webp", 13, 3.0, { kind: "side", station: "side" }),
        dish("cooler", "Cooler", "vg_cooler.webp", 11, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
    {
      id: "tokyo",
      name: "Tokyo Night Market",
      short: "Tokyo",
      bg: "assets/backgrounds/bg_tokyo.webp",
      cookName: "Grill",
      sideName: "Pot",
      bases: [
        { id: "ramenBowl", name: "Ramen Bowl", dish: "ramen" },
        { id: "skewerStick", name: "Skewer", dish: "yakitori" },
      ],
      cookables: [
        { id: "yakitoriRaw", name: "Yakitori", dish: "yakitori", station: "cook" },
        { id: "ramenRaw", name: "Ramen", dish: "ramen", station: "side" },
        { id: "gyozaRaw", name: "Gyoza", dish: "gyoza", station: "side" },
        { id: "taiyakiRaw", name: "Taiyaki", dish: "taiyaki", station: "cook" },
      ],
      sides: [],
      drinkName: "Tea",
      drinkSprite: "tk_tea.webp",
      drinks: [{ id: "tea", name: "Tea", dish: "tea", station: "blend" }],
      toppings: [
        topping("egg", "Egg", "#f2c14e"),
        topping("glaze", "Glaze", "#6a3218"),
      ],
      foods: [
        dish("yakitori", "Yakitori", "yakitori.webp", 15, 3.0, { base: "skewerStick", cookable: "yakitoriRaw" }),
        dish("ramen", "Ramen Bowl", "ramen.webp", 18, 3.0, { base: "ramenBowl", cookable: "ramenRaw", station: "side" }),
        dish("gyoza", "Gyoza", "gyoza.webp", 14, 3.0, { kind: "side", station: "side" }),
        dish("taiyaki", "Taiyaki", "taiyaki.webp", 13, 3.0, { cookable: "taiyakiRaw" }),
        dish("tea", "Tea", "tk_tea.webp", 11, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
    {
      id: "italian",
      name: "Italian Backstreet",
      short: "Italian",
      bg: "assets/backgrounds/bg_italian.webp",
      cookName: "Oven",
      sideName: "Flat Top",
      bases: [
        { id: "dough", name: "Dough", dish: "pizza" },
        { id: "subbun", name: "Sub Bun", dish: "meatball" },
      ],
      cookables: [
        { id: "pizzaRaw", name: "Pizza", dish: "pizza", station: "cook" },
        { id: "meatRaw", name: "Meatballs", dish: "meatball", station: "side" },
        { id: "knotRaw", name: "Knots", dish: "knots", station: "cook" },
      ],
      sides: [{ id: "cannoli", name: "Cannoli", dish: "cannoli", station: "side" }],
      drinkName: "Soda",
      drinkSprite: "it_soda.webp",
      drinks: [{ id: "soda", name: "Soda", dish: "soda", station: "blend" }],
      toppings: [
        topping("cheese", "Cheese", "#f2c14e"),
        topping("marinara", "Marinara", "#d7263d"),
      ],
      foods: [
        dish("pizza", "Pizza Slice", "pizza_slice.webp", 16, 3.0, { base: "dough", cookable: "pizzaRaw" }),
        dish("meatball", "Meatball Sub", "meatball_sub.webp", 17, 3.0, { base: "subbun", cookable: "meatRaw", station: "side" }),
        dish("knots", "Garlic Knots", "garlic_knots.webp", 13, 3.0, { cookable: "knotRaw" }),
        dish("cannoli", "Cannoli", "cannoli.webp", 15, 3.0, { kind: "side", station: "side" }),
        dish("soda", "Soda", "it_soda.webp", 11, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
    {
      id: "bbq",
      name: "Southern BBQ Alley",
      short: "BBQ",
      bg: "assets/backgrounds/bg_bbq.webp",
      cookName: "Smoker",
      sideName: "Skillet",
      bases: [{ id: "sliderbun", name: "Slider Bun", dish: "slider" }],
      cookables: [
        { id: "pork", name: "Pulled Pork", dish: "slider", station: "cook" },
        { id: "ribsRaw", name: "Ribs", dish: "ribs", station: "cook" },
        { id: "macRaw", name: "Mac", dish: "mac", station: "side" },
        { id: "breadRaw", name: "Cornbread", dish: "cornbread", station: "side" },
      ],
      sides: [],
      drinkName: "Tea",
      drinkSprite: "bb_tea.webp",
      drinks: [{ id: "sweetTea", name: "Sweet Tea", dish: "sweetTea", station: "blend" }],
      toppings: [
        topping("bbq", "BBQ Sauce", "#8a2a18"),
        topping("slaw", "Slaw", "#d9c27a"),
      ],
      foods: [
        dish("slider", "Pork Slider", "pork_slider.webp", 16, 3.0, { base: "sliderbun", cookable: "pork" }),
        dish("ribs", "Ribs", "bbq_ribs.webp", 20, 3.0, { cookable: "ribsRaw" }),
        dish("mac", "Mac & Cheese", "mac_cheese.webp", 15, 3.0, { cookable: "macRaw", station: "side" }),
        dish("cornbread", "Cornbread", "cornbread.webp", 13, 3.0, { cookable: "breadRaw", station: "side" }),
        dish("sweetTea", "Sweet Tea", "bb_tea.webp", 11, 1.2, { kind: "drink", station: "blend" }),
      ],
    },
  ];

  function regionByIndex(index) {
    return REGIONS[((index % REGIONS.length) + REGIONS.length) % REGIONS.length];
  }

  function foodById(region, id) {
    return region.foods.find(function (f) { return f.id === id; }) || null;
  }

  function toppingById(region, id) {
    return region.toppings.find(function (t) { return t.id === id; }) || null;
  }

  function startingFoods(region) {
    return region.foods.filter(function (f) { return f.start; }).map(function (f) { return f.id; });
  }

  function startingToppings(region) {
    return region.toppings.filter(function (t) { return t.start; }).map(function (t) { return t.id; });
  }

  function upgradeCost(upgrade, level, tour) {
    const t = Math.max(0, tour - 1);
    return Math.round(upgrade.baseCost + level * upgrade.costStep + t * 16 + level * t * 5);
  }

  function unlockCost(amount, tour) {
    return Math.round(amount + Math.max(0, tour - 1) * 18);
  }

  function roundsPerRegion() {
    return 2;
  }

  function roundDuration(globalRound, qa) {
    if (qa) return 16;
    return Math.max(60, 74 - Math.min(14, Math.floor((globalRound - 1) * 0.7)));
  }

  function cashGoal(globalRound, tour, regionIndex) {
    const base = 72 + globalRound * 16 + (tour - 1) * 55 + regionIndex * 6;
    if (tour <= 1 && globalRound <= 1) return Math.round(base);
    const ramp = 1 + Math.min(0.34, (globalRound - 1) * 0.07 + (tour - 1) * 0.06 + regionIndex * 0.015);
    return Math.round(base * ramp);
  }

  function spawnInterval(globalRound, tour) {
    if (tour <= 1 && globalRound <= 1) return 3.2;
    return Math.max(1.15, 2.72 - (globalRound - 2) * 0.11 - (tour - 1) * 0.16);
  }

  function patienceBase(globalRound, tour, flair) {
    const raw = 18 - globalRound * 0.16 - (tour - 1) * 0.6;
    let boost = 1;
    if (tour <= 1) {
      if (globalRound <= 1) boost = 1.38;
      else if (globalRound === 2) boost = 1.2;
      else if (globalRound <= 4) boost = 1.12;
      else if (globalRound <= 6) boost = 1.06;
      else boost = 1.02;
    } else if (tour === 2) {
      boost = 1.04;
    }
    return Math.max(8, raw) * (1 + flair * 0.07) * boost;
  }

  function cookPace(globalRound, tour) {
    const round = Math.max(1, globalRound || 1);
    const t = Math.max(1, tour || 1);
    if (t <= 1 && round <= 1) return 1.14;
    if (t <= 1 && round === 2) return 1.46;
    return 1.52 + Math.min(0.22, (round - 3) * 0.03 + (t - 1) * 0.08);
  }

  function cookTime(foodItem, speedLevel, qa, globalRound, tour) {
    const speed = Math.max(0, Math.min(8, Number(speedLevel) || 0));
    const t = (foodItem.cook * cookPace(globalRound, tour)) / (1 + speed * 0.14);
    return qa ? t * 0.28 : t;
  }

  function burnWindow(foodItem, burnGuard, qa) {
    const t = foodItem.burn + burnGuard * 0.45;
    return qa ? t * 0.5 : t;
  }

  function dishPay(foodItem, toppingCount, payout, tour) {
    const base = foodItem.pay + toppingCount * 3;
    return Math.round(base * (1 + payout * 0.09) * (1 + (tour - 1) * 0.18));
  }

  function starThresholds(goal) {
    return { one: goal, two: Math.round(goal * 1.28), three: Math.round(goal * 1.62) };
  }

  function starsForCash(cash, goal) {
    const t = starThresholds(goal);
    if (cash >= t.three) return 3;
    if (cash >= t.two) return 2;
    if (cash >= t.one) return 1;
    return 0;
  }

  function plateCount(save) {
    return Math.min(4, 2 + (save.upgrades.plates | 0));
  }

  function burnerCount(save) {
    return Math.min(4, 2 + (save.upgrades.burners | 0));
  }

  function fryerCount(save) {
    return Math.min(3, 1 + (save.upgrades.fryers | 0));
  }

  function drinkCount(save) {
    return Math.min(3, 1 + (save.upgrades.drinks | 0));
  }

  function drinkRefillTime(save, qa) {
    const speed = Math.max(0, Math.min(8, save.upgrades.drinkSpeed | 0));
    const round = Math.max(1, save.globalRound || 1);
    const tour = Math.max(1, save.tour || 1);
    let base = 5.2;
    if (tour <= 1 && round <= 1) base = 3.8;
    else if (tour <= 1 && round === 2) base = 4.8;
    else base = 5.2 + Math.min(0.8, (round - 3) * 0.08 + (tour - 1) * 0.25);
    const t = Math.max(1.35, base - speed * 0.42);
    return qa ? t * 0.35 : t;
  }

  const CHEF_SKINS = [
    {
      id: "classic",
      name: "Alley Classic",
      blurb: "Crisp white chef toque & midnight apron.",
      productId: null,
      hat: "#fff7ea",
      hatBand: "#d94e2a",
      coat: "#2c2a35",
      scarf: "#e85d3a",
      accent: "#f7c96b",
      spark: "#ffd76e",
    },
    {
      id: "gold",
      name: "Golden Toque Chef",
      blurb: "Gold-trimmed toque, royal jacket & golden combo aura.",
      productId: "com.crucibleworks.alleywaychef.skin_chef_gold",
      hat: "#ffe8a3",
      hatBand: "#c98b18",
      coat: "#1d1824",
      scarf: "#d42b3c",
      accent: "#ffd54f",
      spark: "#ffe066",
    },
    {
      id: "neon",
      name: "Neon Street Chef",
      blurb: "Cyber visor cap, neon-trim apron & electric sparks.",
      productId: "com.crucibleworks.alleywaychef.skin_chef_neon",
      hat: "#1a1830",
      hatBand: "#00f0ff",
      coat: "#161428",
      scarf: "#ff2e93",
      accent: "#00f0ff",
      spark: "#ff4db8",
    },
    {
      id: "sushi",
      name: "Tokyo Master Chef",
      blurb: "Hachimaki headband, indigo happi coat & warm embers.",
      productId: "com.crucibleworks.alleywaychef.skin_chef_sushi",
      hat: "#fff8ee",
      hatBand: "#d92b3a",
      coat: "#1b3358",
      scarf: "#f2b84b",
      accent: "#ff6b4a",
      spark: "#ff8c5a",
    },
  ];

  const CART_THEMES = [
    {
      id: "classic",
      name: "Alley Classic",
      blurb: "Signature regional street cart look for every alley.",
      productId: null,
      palette: null,
    },
    {
      id: "neon",
      name: "Neon Cyberpunk Cart",
      blurb: "Obsidian steel counter with glowing cyan & magenta neon.",
      productId: "com.crucibleworks.alleywaychef.theme_cart_neon",
      palette: {
        bar0: "#282048",
        bar1: "#140e28",
        trim: "#00f0ff",
        tile: "#241942",
        steel0: "#2b2548",
        steel1: "#151226",
        glow: "#ff2e93",
      },
    },
    {
      id: "gold",
      name: "Royal Gold Cart",
      blurb: "Brushed brass counter, crimson trim & marquee bulbs.",
      productId: "com.crucibleworks.alleywaychef.theme_cart_gold",
      palette: {
        bar0: "#f5cf70",
        bar1: "#9e6816",
        trim: "#c92038",
        tile: "#6b222a",
        steel0: "#f5e3b0",
        steel1: "#a67d34",
        glow: "#ffe184",
      },
    },
    {
      id: "sakura",
      name: "Sakura Lantern Cart",
      blurb: "Warm cedar counter, blossom tiles & drifting petals.",
      productId: "com.crucibleworks.alleywaychef.theme_cart_sakura",
      palette: {
        bar0: "#e6a89c",
        bar1: "#8f4e48",
        trim: "#ffc9d9",
        tile: "#f2c6d4",
        steel0: "#fff1f5",
        steel1: "#cfa0ae",
        glow: "#ff9ebb",
      },
    },
  ];

  function skinById(id) {
    return CHEF_SKINS.find(function (s) { return s.id === id; }) || CHEF_SKINS[0];
  }

  function themeById(id) {
    return CART_THEMES.find(function (t) { return t.id === id; }) || CART_THEMES[0];
  }

  function defaultSave() {
    const unlockedFoods = {};
    const unlockedToppings = {};
    REGIONS.forEach(function (region) {
      unlockedFoods[region.id] = startingFoods(region);
      unlockedToppings[region.id] = startingToppings(region);
    });
    return {
      version: 2,
      cash: 0,
      lifetimeCash: 0,
      tour: 1,
      regionIndex: 0,
      roundInRegion: 1,
      globalRound: 1,
      upgrades: {
        plates: 0,
        burners: 0,
        fryers: 0,
        cookSpeed: 0,
        frySpeed: 0,
        burnGuard: 0,
        payout: 0,
        flair: 0,
        extraSlots: 0,
        drinks: 0,
        drinkSpeed: 0,
      },
      unlockedFoods: unlockedFoods,
      unlockedToppings: unlockedToppings,
      bestStars: {},
      bestCash: {},
      masteryClaimed: {},
      lastDailyDate: "",
      dailyStreak: 0,
      muted: false,
      musicMuted: false,
      tutorialSeen: false,
      roundsCleared: 0,
      adsRemoved: false,
      allKitchensUnlocked: false,
      ownedSkins: ["classic"],
      equippedSkin: "classic",
      ownedThemes: ["classic"],
      equippedTheme: "classic",
      processedTxIds: [],
    };
  }

  global.AC = global.AC || {};
  global.AC.SAVE_KEY = SAVE_KEY;
  global.AC.UPGRADES = UPGRADES;
  global.AC.CUSTOMERS = CUSTOMERS;
  global.AC.CUSTOMER_SPRITES = CUSTOMER_SPRITES;
  global.AC.PROPS = PROPS;
  global.AC.REGIONS = REGIONS;
  global.AC.regionByIndex = regionByIndex;
  global.AC.foodById = foodById;
  global.AC.toppingById = toppingById;
  global.AC.startingFoods = startingFoods;
  global.AC.startingToppings = startingToppings;
  global.AC.upgradeCost = upgradeCost;
  global.AC.unlockCost = unlockCost;
  global.AC.foodUnlockCost = function (foodItem, tour) { return unlockCost(foodItem.unlock, tour); };
  global.AC.roundsPerRegion = roundsPerRegion;
  global.AC.roundDuration = roundDuration;
  global.AC.cashGoal = cashGoal;
  global.AC.spawnInterval = spawnInterval;
  global.AC.patienceBase = patienceBase;
  global.AC.cookPace = cookPace;
  global.AC.cookTime = cookTime;
  global.AC.burnWindow = burnWindow;
  global.AC.dishPay = dishPay;
  global.AC.starThresholds = starThresholds;
  global.AC.starsForCash = starsForCash;
  global.AC.plateCount = plateCount;
  global.AC.burnerCount = burnerCount;
  global.AC.fryerCount = fryerCount;
  global.AC.drinkCount = drinkCount;
  global.AC.drinkRefillTime = drinkRefillTime;
  global.AC.CHEF_SKINS = CHEF_SKINS;
  global.AC.CART_THEMES = CART_THEMES;
  global.AC.skinById = skinById;
  global.AC.themeById = themeById;
  global.AC.defaultSave = defaultSave;
  global.AC.REMOVE_ADS_PRICE = REMOVE_ADS_PRICE;
  global.AC.APP_PRICE_LABEL = APP_PRICE_LABEL;
})(window);
