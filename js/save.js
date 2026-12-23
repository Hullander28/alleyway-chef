/* Alleyway Chef — localStorage persistence and save migration */
(function (global) {
  "use strict";

  const AC = global.AC;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function migrate(raw) {
    const base = AC.defaultSave();
    if (!raw || typeof raw !== "object") return base;
    const save = Object.assign(base, raw);
    save.upgrades = Object.assign(base.upgrades, raw.upgrades || {});
    if (!raw.upgrades || raw.upgrades.burners == null) {
      save.upgrades.burners = Math.min(2, (raw.upgrades && raw.upgrades.extraSlots) | 0);
    }
    save.upgrades.plates = Math.min(2, Math.max(0, save.upgrades.plates | 0));
    save.upgrades.burners = Math.min(2, Math.max(0, save.upgrades.burners | 0));
    save.upgrades.fryers = Math.min(2, Math.max(0, save.upgrades.fryers | 0));
    save.upgrades.drinks = Math.min(2, Math.max(0, save.upgrades.drinks | 0));
    save.upgrades.drinkSpeed = Math.min(8, Math.max(0, save.upgrades.drinkSpeed | 0));
    save.upgrades.cookSpeed = Math.min(8, Math.max(0, save.upgrades.cookSpeed | 0));
    save.upgrades.frySpeed = Math.min(8, Math.max(0, save.upgrades.frySpeed | 0));
    save.unlockedFoods = Object.assign(base.unlockedFoods, raw.unlockedFoods || {});
    save.unlockedToppings = Object.assign(base.unlockedToppings, raw.unlockedToppings || {});
    AC.REGIONS.forEach(function (region) {
      const validFoods = new Set(region.foods.map(function (f) { return f.id; }));
      const foods = new Set((save.unlockedFoods[region.id] || []).filter(function (id) { return validFoods.has(id); }));
      AC.startingFoods(region).forEach(function (id) { foods.add(id); });
      save.unlockedFoods[region.id] = Array.from(foods);

      const validTops = new Set(region.toppings.map(function (t) { return t.id; }));
      const tops = new Set((save.unlockedToppings[region.id] || []).filter(function (id) { return validTops.has(id); }));
      AC.startingToppings(region).forEach(function (id) { tops.add(id); });
      save.unlockedToppings[region.id] = Array.from(tops);
    });
    save.bestStars = raw.bestStars || {};
    save.bestCash = raw.bestCash || {};
    save.masteryClaimed = raw.masteryClaimed || {};
    save.lastDailyDate = raw.lastDailyDate || "";
    save.dailyStreak = Math.max(0, save.dailyStreak | 0);
    save.musicMuted = !!save.musicMuted;
    save.tour = Math.max(1, save.tour | 0);
    save.regionIndex = Math.max(0, save.regionIndex | 0);
    save.roundInRegion = Math.max(1, save.roundInRegion | 0);
    save.globalRound = Math.max(1, save.globalRound | 0);
    save.cash = Math.max(0, save.cash | 0);
    save.regionIndex = save.regionIndex % 7;
    save.version = 5;
    return save;
  }

  function load() {
    try {
      const raw = localStorage.getItem(AC.SAVE_KEY);
      if (!raw) return AC.defaultSave();
      return migrate(JSON.parse(raw));
    } catch (err) {
      return AC.defaultSave();
    }
  }

  function persist(save) {
    try {
      localStorage.setItem(AC.SAVE_KEY, JSON.stringify(save));
    } catch (err) {
      /* private mode or quota */
    }
  }

  function reset() {
    try {
      localStorage.removeItem(AC.SAVE_KEY);
    } catch (err) {
      /* ignore */
    }
    return AC.defaultSave();
  }

  AC.save = { load: load, persist: persist, reset: reset, clone: clone, migrate: migrate };
})(window);
