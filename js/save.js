/* Alleyway Chef — localStorage persistence */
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
    save.unlockedFoods = Object.assign(base.unlockedFoods, raw.unlockedFoods || {});
    AC.REGIONS.forEach((region) => {
      const valid = new Set(region.foods.map((f) => f.id));
      const have = new Set((save.unlockedFoods[region.id] || []).filter((id) => valid.has(id)));
      AC.startingFoods(region).forEach((id) => have.add(id));
      save.unlockedFoods[region.id] = Array.from(have);
    });
    save.bestStars = raw.bestStars || {};
    save.tour = Math.max(1, save.tour | 0);
    save.regionIndex = Math.max(0, save.regionIndex | 0);
    save.roundInRegion = Math.max(1, save.roundInRegion | 0);
    save.globalRound = Math.max(1, save.globalRound | 0);
    save.cash = Math.max(0, save.cash | 0);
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
      /* private mode or quota — keep playing in memory */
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

  AC.save = { load, persist, reset, clone, migrate };
})(window);
