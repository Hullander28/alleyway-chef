/* Alleyway Chef — region, food, upgrade, and scaling data */
(function (global) {
  "use strict";

  const SAVE_KEY = "alleyway-chef-save-v1";

  const UPGRADES = [
    {
      id: "cookSpeed",
      name: "Hotter Stations",
      blurb: "Cook and blend faster.",
      icon: "🔥",
      max: 10,
      baseCost: 28,
      costStep: 22,
    },
    {
      id: "extraSlots",
      name: "Extra Burners",
      blurb: "Add a cooking slot to every station.",
      icon: "🍳",
      max: 3,
      baseCost: 55,
      costStep: 70,
    },
    {
      id: "burnGuard",
      name: "Warm Tray",
      blurb: "Ready food waits longer before it burns.",
      icon: "🛡️",
      max: 8,
      baseCost: 32,
      costStep: 24,
    },
    {
      id: "payout",
      name: "Secret Sauce",
      blurb: "Every dish pays more cash.",
      icon: "💰",
      max: 10,
      baseCost: 30,
      costStep: 26,
    },
    {
      id: "flair",
      name: "Cart Flair",
      blurb: "Regulars wait longer and tip bigger.",
      icon: "✨",
      max: 10,
      baseCost: 26,
      costStep: 20,
    },
  ];

  const CUSTOMERS = [
    { id: "office", name: "Sleepy Office", kind: "human" },
    { id: "biker", name: "Gentle Biker", kind: "human" },
    { id: "medic", name: "Cheerful Medic", kind: "human" },
    { id: "bear", name: "Hoodie Bear", kind: "animal" },
    { id: "panda", name: "Scarf Panda", kind: "animal" },
    { id: "calico", name: "Beanie Calico", kind: "animal" },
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
    title: "assets/backgrounds/bg_title.webp",
  };

  function food(id, name, station, sprite, pay, cook, extra) {
    return Object.assign(
      {
        id,
        name,
        station,
        sprite: "assets/foods/" + sprite,
        icon: sprite,
        pay,
        cook,
        burn: 3.4,
        unlock: 0,
        start: true,
        topping: null,
        comboOf: null,
      },
      extra || {}
    );
  }

  const REGIONS = [
    {
      id: "american",
      name: "American Alley",
      short: "American",
      bg: "assets/backgrounds/bg_american.webp",
      tagline: "Burgers, dogs, and a midnight grill.",
      stations: [
        { id: "grill", name: "Grill", verb: "Grill" },
        { id: "fryer", name: "Fryer", verb: "Fry" },
      ],
      unlockStations: { shake: { id: "blender", name: "Blender", verb: "Blend" } },
      palette: {
        skyTop: "#1b2450",
        skyBot: "#3a2a4a",
        wall: "#6b3a32",
        wallDark: "#3d221c",
        brick: "#8a4a3a",
        accent: "#ffcc4d",
        lantern: "#ff6b4a",
        neon: "#ffd36a",
        floor: "#2a1c18",
        cart: "#c43b32",
        cartTrim: "#f4e2b8",
        glow: "rgba(255, 170, 70, 0.35)",
      },
      foods: [
        food("burger", "Hamburger", "grill", "burger.webp", 14, 4.4),
        food("hotdog", "Hot Dog", "grill", "hotdog.webp", 12, 3.8),
        food("fries", "Fries", "fryer", "fries.webp", 11, 3.6),
        food("rings", "Onion Rings", "fryer", "onion_rings.webp", 12, 4.0),
        food("cheeseburger", "Cheeseburger", "grill", "cheeseburger.webp", 20, 4.6, {
          start: false,
          unlock: 42,
          comboOf: "burger",
          topping: "cheese",
        }),
        food("chilidog", "Chili Dog", "grill", "chilidog.webp", 19, 4.2, {
          start: false,
          unlock: 48,
          comboOf: "hotdog",
          topping: "chili",
        }),
        food("shake", "Milkshake", "blender", "milkshake.webp", 18, 3.4, {
          start: false,
          unlock: 56,
        }),
      ],
    },
    {
      id: "mexican",
      name: "Mexican Street Cart",
      short: "Mexican",
      bg: "assets/backgrounds/bg_mexican.webp",
      tagline: "Tacos, elote, and cinnamon sugar.",
      stations: [
        { id: "grill", name: "Plancha", verb: "Grill" },
        { id: "fryer", name: "Fryer", verb: "Fry" },
      ],
      palette: {
        skyTop: "#2a1848",
        skyBot: "#c45a2a",
        wall: "#c46a3a",
        wallDark: "#6e3018",
        brick: "#e08a4a",
        accent: "#2ec4b6",
        lantern: "#ff4d8d",
        neon: "#ffe066",
        floor: "#3a2218",
        cart: "#1f8a7a",
        cartTrim: "#ffe8a3",
        glow: "rgba(255, 120, 60, 0.38)",
      },
      foods: [
        food("taco", "Street Taco", "grill", "taco.webp", 15, 4.0),
        food("elote", "Elote", "grill", "elote.webp", 14, 4.3),
        food("quesadilla", "Quesadilla", "grill", "quesadilla.webp", 16, 4.5),
        food("churro", "Churro", "fryer", "churros.webp", 13, 3.7),
        food("nachos", "Loaded Fries", "fryer", "loaded_fries.webp", 20, 4.0, { start: false, unlock: 58 }),
      ],
    },
    {
      id: "smoothie",
      name: "Smoothie & Juice Cart",
      short: "Smoothie",
      bg: "assets/backgrounds/bg_smoothie.webp",
      tagline: "Fast blenders, bright cups, happy regulars.",
      stations: [
        { id: "blender", name: "Blender A", verb: "Blend" },
        { id: "blender2", name: "Blender B", verb: "Blend" },
        { id: "bowl", name: "Bowl Bar", verb: "Scoop" },
      ],
      palette: {
        skyTop: "#12324a",
        skyBot: "#1f8a78",
        wall: "#2a9d8f",
        wallDark: "#145e56",
        brick: "#3dbeb0",
        accent: "#ff5d8f",
        lantern: "#ffd166",
        neon: "#80ffdb",
        floor: "#16352f",
        cart: "#ff6b9a",
        cartTrim: "#fff3c4",
        glow: "rgba(80, 255, 210, 0.32)",
      },
      foods: [
        food("berry", "Berry Blast", "blender", "smoothie_berry.webp", 14, 3.0),
        food("mango", "Mango-Pineapple", "blender", "smoothie_mango.webp", 15, 3.1),
        food("detox", "Green Detox", "blender2", "smoothie_green.webp", 14, 3.2),
        food("pbbanana", "PB-Banana", "blender2", "smoothie_pb.webp", 16, 3.3),
        food("acai", "Acai Bowl", "bowl", "acai_bowl.webp", 18, 3.4, { start: false, unlock: 52 }),
      ],
    },
    {
      id: "veggie",
      name: "Vegetarian Street Stand",
      short: "Veggie",
      bg: "assets/backgrounds/bg_vegetarian.webp",
      tagline: "Crisp falafel, skewers, and warm pita.",
      stations: [
        { id: "grill", name: "Grill", verb: "Grill" },
        { id: "fryer", name: "Fryer", verb: "Fry" },
        { id: "oven", name: "Oven", verb: "Bake" },
      ],
      palette: {
        skyTop: "#1a2e24",
        skyBot: "#4a6b3a",
        wall: "#6b8f4e",
        wallDark: "#2f4a28",
        brick: "#8aaa62",
        accent: "#f4d35e",
        lantern: "#ee964b",
        neon: "#d8f3a0",
        floor: "#24301c",
        cart: "#3d6b3a",
        cartTrim: "#f3e9c8",
        glow: "rgba(180, 230, 90, 0.3)",
      },
      foods: [
        food("falafel", "Falafel Wrap", "fryer", "falafel_wrap.webp", 15, 3.8),
        food("skewer", "Veggie Skewer", "grill", "veggie_skewer.webp", 14, 4.2),
        food("pita", "Loaded Pita", "grill", "loaded_pita.webp", 16, 4.4),
        food("cauli", "Cauli Bites", "fryer", "cauliflower_bites.webp", 13, 3.6),
      ],
    },
    {
      id: "tokyo",
      name: "Tokyo Night Market",
      short: "Tokyo",
      bg: "assets/backgrounds/bg_tokyo.webp",
      tagline: "Lanterns, ramen steam, and sweet taiyaki.",
      stations: [
        { id: "grill", name: "Yakitori", verb: "Grill" },
        { id: "pot", name: "Ramen Pot", verb: "Simmer" },
        { id: "oven", name: "Taiyaki Iron", verb: "Bake" },
      ],
      palette: {
        skyTop: "#0b1028",
        skyBot: "#2a1850",
        wall: "#2c2458",
        wallDark: "#14102c",
        brick: "#3d3470",
        accent: "#ff4fa3",
        lantern: "#ff5a5a",
        neon: "#5cf0ff",
        floor: "#12101f",
        cart: "#d7263d",
        cartTrim: "#ffe8a3",
        glow: "rgba(255, 70, 140, 0.34)",
      },
      foods: [
        food("yakitori", "Yakitori", "grill", "yakitori.webp", 15, 3.9),
        food("ramen", "Ramen Bowl", "pot", "ramen.webp", 18, 4.8),
        food("gyoza", "Gyoza", "pot", "gyoza.webp", 14, 4.0),
        food("taiyaki", "Taiyaki", "oven", "taiyaki.webp", 13, 3.7),
      ],
    },
    {
      id: "italian",
      name: "Italian Backstreet",
      short: "Italian",
      bg: "assets/backgrounds/bg_italian.webp",
      tagline: "Brick oven glow and garlic in the air.",
      stations: [
        { id: "oven", name: "Brick Oven", verb: "Bake" },
        { id: "grill", name: "Flat Top", verb: "Grill" },
        { id: "prep", name: "Sweet Bench", verb: "Plate" },
      ],
      palette: {
        skyTop: "#2a1830",
        skyBot: "#8a3a28",
        wall: "#b85a38",
        wallDark: "#5a2818",
        brick: "#d4784a",
        accent: "#f2c14e",
        lantern: "#e23d3d",
        neon: "#ffe6a7",
        floor: "#2c1814",
        cart: "#2f6b3a",
        cartTrim: "#f7efe0",
        glow: "rgba(255, 140, 60, 0.36)",
      },
      foods: [
        food("pizza", "Pizza Slice", "oven", "pizza_slice.webp", 16, 4.6),
        food("meatball", "Meatball Sub", "grill", "meatball_sub.webp", 17, 4.4),
        food("knots", "Garlic Knots", "oven", "garlic_knots.webp", 13, 3.8),
        food("cannoli", "Cannoli", "prep", "cannoli.webp", 15, 3.3),
      ],
    },
    {
      id: "bbq",
      name: "Southern BBQ Alley",
      short: "BBQ",
      bg: "assets/backgrounds/bg_bbq.webp",
      tagline: "Smoke, sliders, and skillet cornbread.",
      stations: [
        { id: "grill", name: "Smoker", verb: "Smoke" },
        { id: "pot", name: "Sauce Pot", verb: "Simmer" },
        { id: "oven", name: "Skillet", verb: "Bake" },
      ],
      palette: {
        skyTop: "#1a1020",
        skyBot: "#6a2a18",
        wall: "#6e3a28",
        wallDark: "#321810",
        brick: "#8a4a30",
        accent: "#ffb703",
        lantern: "#fb8500",
        neon: "#ffddd2",
        floor: "#241410",
        cart: "#9b2226",
        cartTrim: "#f4e1c1",
        glow: "rgba(255, 110, 40, 0.4)",
      },
      foods: [
        food("slider", "Pork Slider", "grill", "pork_slider.webp", 16, 4.3),
        food("ribs", "Ribs", "grill", "bbq_ribs.webp", 20, 5.2),
        food("mac", "Mac & Cheese", "pot", "mac_cheese.webp", 15, 4.4),
        food("cornbread", "Cornbread", "oven", "cornbread.webp", 13, 3.9),
      ],
    },
  ];

  function regionByIndex(index) {
    return REGIONS[((index % REGIONS.length) + REGIONS.length) % REGIONS.length];
  }

  function foodById(region, id) {
    return region.foods.find((f) => f.id === id) || null;
  }

  function startingFoods(region) {
    return region.foods.filter((f) => f.start).map((f) => f.id);
  }

  function upgradeCost(upgrade, level, tour) {
    const t = Math.max(0, tour - 1);
    return Math.round(upgrade.baseCost + level * upgrade.costStep + t * 18 + level * t * 6);
  }

  function foodUnlockCost(foodItem, tour) {
    return Math.round(foodItem.unlock + Math.max(0, tour - 1) * 22);
  }

  function roundsPerRegion() {
    return 2;
  }

  function roundDuration(globalRound, qa) {
    if (qa) return 14;
    const base = 74 - Math.min(14, Math.floor((globalRound - 1) * 0.7));
    return Math.max(60, base);
  }

  function cashGoal(globalRound, tour, regionIndex) {
    const r = globalRound;
    return Math.round(68 + r * 16 + (tour - 1) * 55 + regionIndex * 6);
  }

  function spawnInterval(globalRound, tour) {
    return Math.max(1.15, 3.15 - globalRound * 0.07 - (tour - 1) * 0.12);
  }

  function patienceBase(globalRound, tour, flair) {
    const raw = 16.5 - globalRound * 0.18 - (tour - 1) * 0.7;
    return Math.max(7.2, raw) * (1 + flair * 0.07);
  }

  function cookTime(foodItem, cookSpeed, qa) {
    const speed = 1 + cookSpeed * 0.07;
    const t = foodItem.cook / speed;
    return qa ? t * 0.32 : t;
  }

  function burnWindow(foodItem, burnGuard, qa) {
    const t = foodItem.burn + burnGuard * 0.45;
    return qa ? t * 0.45 : t;
  }

  function dishPay(foodItem, payout, tour) {
    return Math.round(foodItem.pay * (1 + payout * 0.09) * (1 + (tour - 1) * 0.18));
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

  function defaultSave() {
    const unlocked = {};
    REGIONS.forEach((region) => {
      unlocked[region.id] = startingFoods(region);
    });
    return {
      version: 1,
      cash: 0,
      lifetimeCash: 0,
      tour: 1,
      regionIndex: 0,
      roundInRegion: 1,
      globalRound: 1,
      upgrades: { cookSpeed: 0, extraSlots: 0, burnGuard: 0, payout: 0, flair: 0 },
      unlockedFoods: unlocked,
      bestStars: {},
      muted: false,
      tutorialSeen: false,
      roundsCleared: 0,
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
  global.AC.startingFoods = startingFoods;
  global.AC.upgradeCost = upgradeCost;
  global.AC.foodUnlockCost = foodUnlockCost;
  global.AC.roundsPerRegion = roundsPerRegion;
  global.AC.roundDuration = roundDuration;
  global.AC.cashGoal = cashGoal;
  global.AC.spawnInterval = spawnInterval;
  global.AC.patienceBase = patienceBase;
  global.AC.cookTime = cookTime;
  global.AC.burnWindow = burnWindow;
  global.AC.dishPay = dishPay;
  global.AC.starThresholds = starThresholds;
  global.AC.starsForCash = starsForCash;
  global.AC.defaultSave = defaultSave;
})(window);
