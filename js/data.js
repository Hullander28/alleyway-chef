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
    { id: "tabby", name: "Alley Tabby", kind: "animal" },
  ];

  function food(id, name, station, icon, pay, cook, extra) {
    return Object.assign(
      {
        id,
        name,
        station,
        icon,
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
        food("burger", "Hamburger", "grill", "🍔", 14, 4.4),
        food("hotdog", "Hot Dog", "grill", "🌭", 12, 3.8),
        food("fries", "Fries", "fryer", "🍟", 11, 3.6),
        food("rings", "Onion Rings", "fryer", "🧅", 12, 4.0),
        food("cheeseburger", "Cheeseburger", "grill", "🧀", 20, 4.6, {
          start: false,
          unlock: 42,
          comboOf: "burger",
          topping: "cheese",
        }),
        food("chilidog", "Chili Dog", "grill", "🌶️", 19, 4.2, {
          start: false,
          unlock: 48,
          comboOf: "hotdog",
          topping: "chili",
        }),
        food("shake", "Milkshake", "blender", "🥤", 18, 3.4, {
          start: false,
          unlock: 56,
        }),
        food("corndog", "Corn Dog", "fryer", "🌽", 17, 4.1, {
          start: false,
          unlock: 64,
        }),
      ],
    },
    {
      id: "mexican",
      name: "Mexican Street Cart",
      short: "Mexican",
      tagline: "Tacos, elote, and cinnamon sugar.",
      stations: [
        { id: "grill", name: "Plancha", verb: "Grill" },
        { id: "fryer", name: "Fryer", verb: "Fry" },
      ],
      unlockStations: { horchata: { id: "blender", name: "Agua", verb: "Blend" } },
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
        food("taco", "Street Taco", "grill", "🌮", 15, 4.0),
        food("elote", "Elote", "grill", "🌽", 14, 4.3),
        food("quesadilla", "Quesadilla", "grill", "🫓", 16, 4.5),
        food("churro", "Churro", "fryer", "🥖", 13, 3.7),
        food("burrito", "Burrito", "grill", "🌯", 21, 4.8, { start: false, unlock: 50 }),
        food("nachos", "Loaded Nachos", "fryer", "🧀", 20, 4.0, { start: false, unlock: 58 }),
        food("horchata", "Horchata", "blender", "🥛", 17, 3.2, { start: false, unlock: 66 }),
        food("tamale", "Tamale", "grill", "🫔", 19, 4.6, { start: false, unlock: 74 }),
      ],
    },
    {
      id: "smoothie",
      name: "Smoothie & Juice Cart",
      short: "Smoothie",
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
        food("berry", "Berry Blast", "blender", "🫐", 14, 3.0),
        food("mango", "Mango-Pineapple", "blender", "🥭", 15, 3.1),
        food("detox", "Green Detox", "blender2", "🥬", 14, 3.2),
        food("pbbanana", "PB-Banana", "blender2", "🍌", 16, 3.3),
        food("acai", "Acai Bowl", "bowl", "🍇", 18, 3.4, { start: false, unlock: 52 }),
        food("citrus", "Citrus Cooler", "blender", "🍊", 17, 2.9, { start: false, unlock: 60 }),
        food("coconut", "Coconut Wave", "blender2", "🥥", 18, 3.0, { start: false, unlock: 68 }),
        food("dragon", "Dragonfruit Bowl", "bowl", "🐉", 22, 3.5, { start: false, unlock: 76 }),
      ],
    },
    {
      id: "veggie",
      name: "Vegetarian Street Stand",
      short: "Veggie",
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
        food("falafel", "Falafel Wrap", "fryer", "🧆", 15, 3.8),
        food("skewer", "Veggie Skewer", "grill", "🍢", 14, 4.2),
        food("pita", "Loaded Pita", "grill", "🥙", 16, 4.4),
        food("cauli", "Cauli Bites", "fryer", "🥦", 13, 3.6),
        food("hummus", "Hummus Plate", "oven", "🥣", 18, 3.5, { start: false, unlock: 54 }),
        food("pepper", "Stuffed Pepper", "oven", "🫑", 20, 4.6, { start: false, unlock: 62 }),
        food("vegburger", "Veggie Burger", "grill", "🍔", 21, 4.5, { start: false, unlock: 70 }),
        food("kale", "Kale Chips", "fryer", "🥗", 17, 3.3, { start: false, unlock: 78 }),
      ],
    },
    {
      id: "tokyo",
      name: "Tokyo Night Market",
      short: "Tokyo",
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
        food("yakitori", "Yakitori", "grill", "🍢", 15, 3.9),
        food("ramen", "Ramen Bowl", "pot", "🍜", 18, 4.8),
        food("gyoza", "Gyoza", "pot", "🥟", 14, 4.0),
        food("taiyaki", "Taiyaki", "oven", "🐟", 13, 3.7),
        food("onigiri", "Onigiri", "oven", "🍙", 16, 3.2, { start: false, unlock: 56 }),
        food("takoyaki", "Takoyaki", "grill", "🐙", 19, 4.1, { start: false, unlock: 64 }),
        food("matcha", "Matcha Latte", "pot", "🍵", 17, 3.0, { start: false, unlock: 72 }),
        food("karaage", "Karaage", "grill", "🍗", 20, 4.3, { start: false, unlock: 80 }),
      ],
    },
    {
      id: "italian",
      name: "Italian Backstreet",
      short: "Italian",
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
        food("pizza", "Pizza Slice", "oven", "🍕", 16, 4.6),
        food("meatball", "Meatball Sub", "grill", "🥖", 17, 4.4),
        food("knots", "Garlic Knots", "oven", "🧄", 13, 3.8),
        food("cannoli", "Cannoli", "prep", "🍦", 15, 3.3),
        food("lasagna", "Lasagna", "oven", "🫕", 22, 5.0, { start: false, unlock: 58 }),
        food("gelato", "Gelato", "prep", "🍨", 18, 3.1, { start: false, unlock: 66 }),
        food("espresso", "Espresso", "prep", "☕", 14, 2.8, { start: false, unlock: 74 }),
        food("arancini", "Arancini", "grill", "🍘", 19, 4.0, { start: false, unlock: 82 }),
      ],
    },
    {
      id: "bbq",
      name: "Southern BBQ Alley",
      short: "BBQ",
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
        food("slider", "Pork Slider", "grill", "🍔", 16, 4.3),
        food("ribs", "Ribs", "grill", "🍖", 20, 5.2),
        food("mac", "Mac & Cheese", "pot", "🧀", 15, 4.4),
        food("cornbread", "Cornbread", "oven", "🍞", 13, 3.9),
        food("brisket", "Brisket Plate", "grill", "🥩", 24, 5.4, { start: false, unlock: 60 }),
        food("beans", "BBQ Beans", "pot", "🫘", 16, 4.0, { start: false, unlock: 68 }),
        food("tea", "Sweet Tea", "pot", "🍹", 14, 2.9, { start: false, unlock: 76 }),
        food("cobbler", "Peach Cobbler", "oven", "🍑", 21, 4.2, { start: false, unlock: 84 }),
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
