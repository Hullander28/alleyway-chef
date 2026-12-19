/* Alleyway Chef — round loop, cooking, serving, shop, progression */
(function (global) {
  "use strict";

  const AC = global.AC;
  const ART = AC.art;

  const W = 390;
  const H = 844;

  function uid() {
    return Math.random().toString(36).slice(2, 9);
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function Game(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;
    this.qa = !!ui.qa;
    this.save = AC.save.load();
    this.muted = !!this.save.muted;
    AC.audio.setMuted(this.muted);
    this.mode = "title";
    this.t = 0;
    this.last = 0;
    this.region = AC.regionByIndex(this.save.regionIndex);
    this.round = null;
    this.shopNote = "";
    this.hits = [];
    this.dpr = 1;
    this.scale = 1;
    this.ox = 0;
    this.oy = 0;
    this.bind();
    this.resize();
    this.syncMuteButton();
    this.showTitle();
    if (AC.assets) AC.assets.preload();
    requestAnimationFrame(this.frame.bind(this));
  }

  Game.prototype.bind = function () {
    const self = this;
    window.addEventListener("resize", function () {
      self.resize();
    });
    this.canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      AC.audio.unlock();
      const p = self.toLocal(ev);
      self.onTap(p.x, p.y);
    });
    this.ui.playBtn.addEventListener("click", function () {
      AC.audio.unlock();
      AC.audio.tap();
      self.startRound();
    });
    this.ui.settingsBtn.addEventListener("click", function () {
      AC.audio.tap();
      self.openSettings();
    });
    this.ui.closeSettings.addEventListener("click", function () {
      self.ui.settings.classList.add("hidden");
    });
    this.ui.muteBtn.addEventListener("click", function () {
      self.toggleMute();
    });
    this.ui.settingsMute.addEventListener("click", function () {
      self.toggleMute();
    });
    this.ui.tutorial.addEventListener("click", function () {
      self.ui.tutorial.classList.add("hidden");
      self.save.tutorialSeen = true;
      AC.save.persist(self.save);
    });
    this.ui.resetBtn.addEventListener("click", function () {
      if (confirm("Reset all Alleyway Chef progress?")) {
        self.save = AC.save.reset();
        self.muted = false;
        AC.audio.setMuted(false);
        self.syncMuteButton();
        self.ui.settings.classList.add("hidden");
        self.showTitle();
      }
    });
    this.ui.nextRoundBtn.addEventListener("click", function () {
      AC.audio.tap();
      self.leaveShop();
    });
    this.ui.shopContinue.addEventListener("click", function () {
      AC.audio.tap();
      self.leaveShop();
    });
  };

  Game.prototype.resize = function () {
    const stage = this.ui.stage;
    const rect = stage.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.canvas.style.width = rect.width + "px";
    this.canvas.style.height = rect.height + "px";
    this.scale = Math.min(rect.width / W, rect.height / H);
    this.ox = (rect.width - W * this.scale) / 2;
    this.oy = (rect.height - H * this.scale) / 2;
    this.ctx.setTransform(
      this.dpr * this.scale,
      0,
      0,
      this.dpr * this.scale,
      this.dpr * this.ox,
      this.dpr * this.oy
    );
  };

  Game.prototype.toLocal = function (ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - this.ox) / this.scale,
      y: (ev.clientY - rect.top - this.oy) / this.scale,
    };
  };

  Game.prototype.toggleMute = function () {
    this.muted = !this.muted;
    this.save.muted = this.muted;
    AC.save.persist(this.save);
    AC.audio.setMuted(this.muted);
    this.syncMuteButton();
    if (!this.muted) AC.audio.tap();
  };

  Game.prototype.syncMuteButton = function () {
    const label = this.muted ? "🔇" : "🔊";
    this.ui.muteBtn.textContent = label;
    this.ui.settingsMute.textContent = this.muted ? "Unmute sounds" : "Mute sounds";
  };

  Game.prototype.openSettings = function () {
    this.ui.settings.classList.remove("hidden");
    this.ui.settingsCash.textContent = "$" + this.save.cash;
    this.ui.settingsTour.textContent =
      "World Tour " + this.save.tour + " · " + AC.regionByIndex(this.save.regionIndex).name;
  };

  Game.prototype.showTitle = function () {
    this.mode = "title";
    this.round = null;
    AC.audio.stopLoops();
    this.ui.hud.classList.add("hidden");
    this.ui.title.classList.remove("hidden");
    this.ui.shop.classList.add("hidden");
    this.ui.results.classList.add("hidden");
    this.ui.tutorial.classList.add("hidden");
    this.region = AC.regionByIndex(this.save.regionIndex);
    this.ui.titleRegion.textContent =
      "World Tour " + this.save.tour + " · " + this.region.name;
    this.ui.titleCash.textContent = "$" + this.save.cash;
  };

  Game.prototype.unlockedFoods = function () {
    const ids = this.save.unlockedFoods[this.region.id] || AC.startingFoods(this.region);
    return this.region.foods.filter(function (f) {
      return ids.indexOf(f.id) !== -1;
    });
  };

  Game.prototype.activeStations = function () {
    const stations = this.region.stations.slice();
    const unlocked = this.unlockedFoods();
    const extra = this.region.unlockStations || {};
    unlocked.forEach(function (food) {
      if (extra[food.id] && !stations.some(function (s) { return s.id === extra[food.id].id; })) {
        stations.push(extra[food.id]);
      }
    });
    const needed = {};
    unlocked.forEach(function (food) {
      needed[food.station] = true;
    });
    return stations.filter(function (s) {
      return needed[s.id] || s.id === "blender2";
    });
  };

  Game.prototype.startRound = function () {
    this.region = AC.regionByIndex(this.save.regionIndex);
    if (AC.assets) {
      const paths = [this.region.bg, AC.PROPS.cat, AC.PROPS.coin, AC.PROPS.star, AC.PROPS.chili];
      this.region.foods.forEach(function (food) {
        paths.push(food.sprite);
      });
      Object.keys(AC.CUSTOMER_SPRITES).forEach(function (id) {
        paths.push(AC.CUSTOMER_SPRITES[id]);
      });
      AC.assets.preload(paths);
    }
    const duration = AC.roundDuration(this.save.globalRound, this.qa);
    const goal = AC.cashGoal(this.save.globalRound, this.save.tour, this.save.regionIndex % 7);
    const slotCount = 1 + (this.save.upgrades.extraSlots | 0);
    const stations = this.activeStations().map(function (def) {
      const slots = [];
      for (let i = 0; i < slotCount; i++) slots.push({ item: null });
      return { id: def.id, name: def.name, verb: def.verb, kind: def.id, slots: slots };
    });
    this.round = {
      timeLeft: duration,
      duration: duration,
      goal: goal,
      cash: 0,
      served: 0,
      missed: 0,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      spawnTimer: 0.4,
      customers: [null, null, null],
      stations: stations,
      plates: [null, null, null, null],
      held: null,
      popups: [],
      particles: [],
      warnBeeped: {},
      tips: 0,
    };
    this.spawnCustomer();
    this.spawnCustomer();
    this.mode = "playing";
    this.ui.title.classList.add("hidden");
    this.ui.shop.classList.add("hidden");
    this.ui.results.classList.add("hidden");
    this.ui.hud.classList.remove("hidden");
    if (!this.save.tutorialSeen) {
      this.ui.tutorial.classList.remove("hidden");
    }
    this.updateHud();
  };

  Game.prototype.updateHud = function () {
    if (!this.round) return;
    const r = this.round;
    const pct = Math.max(0, r.timeLeft / r.duration);
    this.ui.timerFill.style.width = pct * 100 + "%";
    this.ui.timerFill.style.background = pct < 0.22 ? "#ff5d5d" : pct < 0.45 ? "#ffd166" : "#7CFFB2";
    this.ui.timerText.textContent = Math.ceil(r.timeLeft) + "s";
    this.ui.cashText.textContent = "$" + r.cash;
    this.ui.goalText.textContent = "Goal $" + r.goal;
    this.ui.comboText.textContent = r.combo > 1 ? "x" + r.combo : "";
    const stars = AC.starsForCash(r.cash, r.goal);
    this.ui.starsText.textContent = String(stars);
    if (this.ui.chiliHud) {
      const rush = r.customers.some(function (c) {
        return c && c.chili && c.leave <= 0;
      });
      this.ui.chiliHud.classList.toggle("hot", rush);
    }
    this.ui.regionLabel.textContent =
      this.region.short + " · Tour " + this.save.tour + " · R" + this.save.roundInRegion;
  };

  Game.prototype.frame = function (now) {
    if (!this.last) this.last = now;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    if (this.mode === "playing") this.update(dt);
    this.draw();
    requestAnimationFrame(this.frame.bind(this));
  };

  Game.prototype.update = function (dt) {
    const r = this.round;
    r.timeLeft -= dt;
    if (r.comboTimer > 0) {
      r.comboTimer -= dt;
      if (r.comboTimer <= 0) r.combo = 0;
    }
    r.spawnTimer -= dt;
    if (r.spawnTimer <= 0) {
      this.spawnCustomer();
      r.spawnTimer = AC.spawnInterval(this.save.globalRound, this.save.tour) * (this.qa ? 0.45 : 1);
    }
    this.updateCustomers(dt);
    this.updateCooking(dt);
    this.updateFx(dt);
    this.syncAudioLoops();
    this.updateHud();
    if (r.timeLeft <= 0) this.endRound();
  };

  Game.prototype.syncAudioLoops = function () {
    const active = { sizzle: false, fry: false, blend: false };
    this.round.stations.forEach(function (st) {
      const busy = st.slots.some(function (s) {
        return s.item && s.item.state !== "burnt";
      });
      if (!busy) return;
      if (st.kind === "fryer") active.fry = true;
      else if (st.kind === "blender" || st.kind === "blender2") active.blend = true;
      else active.sizzle = true;
    });
    AC.audio.syncLoops(active);
  };

  Game.prototype.spawnCustomer = function () {
    const r = this.round;
    const slot = r.customers.findIndex(function (c) {
      return !c;
    });
    if (slot < 0) return;
    const foods = this.unlockedFoods();
    const tour = this.save.tour;
    const round = this.save.globalRound;
    let count = 1;
    if (round >= 3 || tour > 1) count = Math.random() < 0.35 + tour * 0.05 ? 2 : 1;
    if (round >= 8 || tour > 2) count = Math.random() < 0.28 ? 3 : count;
    if (this.qa && round >= 2) count = Math.max(count, Math.random() < 0.5 ? 2 : 1);
    const needed = [];
    for (let i = 0; i < count; i++) {
      const food = pick(foods);
      needed.push({ id: food.id, icon: food.icon, done: false, food: food });
    }
    const vip = Math.random() < 0.12 + Math.min(0.1, tour * 0.02);
    const chili = !vip && Math.random() < 0.1 + Math.min(0.08, round * 0.005);
    let patience = AC.patienceBase(round, tour, this.save.upgrades.flair);
    if (vip) patience *= 0.92;
    if (chili) patience *= 0.7;
    if (this.qa) patience *= 1.4;
    const type = pick(AC.CUSTOMERS).id;
    r.customers[slot] = {
      id: uid(),
      type: type,
      needed: needed,
      patience: patience,
      patienceMax: patience,
      vip: vip,
      chili: chili,
      mood: "wait",
      leave: 0,
      age: 0,
    };
  };

  Game.prototype.updateCustomers = function (dt) {
    const r = this.round;
    for (let i = 0; i < r.customers.length; i++) {
      const c = r.customers[i];
      if (!c) continue;
      c.age = (c.age || 0) + dt;
      if (c.leave > 0) {
        c.leave -= dt;
        if (c.leave <= 0) r.customers[i] = null;
        continue;
      }
      c.patience -= dt;
      const ratio = c.patience / c.patienceMax;
      c.mood = ratio < 0.28 ? "impatient" : "wait";
      if (c.patience <= 0) {
        c.mood = "impatient";
        c.leave = 0.45;
        r.missed += 1;
        r.combo = 0;
        AC.audio.fail();
        this.popup(70 + i * 125, 150, "Too slow!", "#ff8a8a");
      }
    }
  };

  Game.prototype.updateCooking = function (dt) {
    const self = this;
    const r = this.round;
    r.stations.forEach(function (st) {
      st.slots.forEach(function (slot) {
        if (!slot.item) return;
        const item = slot.item;
        if (item.state === "burnt") return;
        item.elapsed += dt;
        if (item.state === "cooking") {
          item.progress = item.elapsed / item.cookTime;
          if (item.elapsed >= item.cookTime) {
            item.state = "ready";
            item.progress = 1;
            item.readyFor = 0;
            AC.audio.sizzleBurst();
          }
        } else if (item.state === "ready" || item.state === "warning") {
          item.readyFor += dt;
          const warnAt = item.burnTime * 0.62;
          if (item.readyFor >= warnAt) {
            item.state = "warning";
            if (!r.warnBeeped[item.uid]) {
              r.warnBeeped[item.uid] = true;
              AC.audio.burnBeep();
            }
          }
          if (item.readyFor >= item.burnTime) {
            item.state = "burnt";
            AC.audio.burnBeep();
            self.popup(195, 400, "Burnt!", "#ffb4a8");
          }
        }
      });
    });
  };

  Game.prototype.updateFx = function (dt) {
    const r = this.round;
    r.popups.forEach(function (p) {
      p.y -= 28 * dt;
      p.life -= dt * 0.7;
    });
    r.popups = r.popups.filter(function (p) {
      return p.life > 0;
    });
    r.particles.forEach(function (p) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      p.life -= dt;
    });
    r.particles = r.particles.filter(function (p) {
      return p.life > 0;
    });
  };

  Game.prototype.popup = function (x, y, text, color, big) {
    this.round.popups.push({ x: x, y: y, text: text, color: color, life: 1, big: !!big });
  };

  Game.prototype.burst = function (x, y, color) {
    for (let i = 0; i < 10; i++) {
      this.round.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 120,
        vy: -40 - Math.random() * 80,
        r: 2 + Math.random() * 3,
        color: color,
        life: 0.5 + Math.random() * 0.3,
      });
    }
  };

  Game.prototype.layout = function () {
    const stations = this.round ? this.round.stations : [];
    const n = Math.max(1, stations.length);
    const gap = 8;
    const sw = (W - 24 - gap * (n - 1)) / n;
    const stationBoxes = stations.map(function (st, i) {
      return { st: st, x: 12 + i * (sw + gap), y: 348, w: sw, h: 176 };
    });
    const foods = this.mode === "playing" ? this.unlockedFoods() : [];
    const foodBoxes = foods.map(function (food, i) {
      const cols = Math.min(4, foods.length);
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bw = 84;
      const bh = 54;
      const totalW = cols * bw + (cols - 1) * 8;
      const x0 = (W - totalW) / 2;
      return { food: food, x: x0 + col * (bw + 8), y: 670 + row * 58, w: bw, h: bh };
    });
    const toppings = foods.filter(function (f) {
      return f.comboOf && f.topping;
    });
    const toppingBoxes = toppings.map(function (food, i) {
      return { food: food, x: 18 + i * 70, y: 634, w: 62, h: 30 };
    });
    return {
      customers: [0, 1, 2].map(function (i) {
        return { i: i, x: 70 + i * 125, y: 198, w: 110, h: 160 };
      }),
      stations: stationBoxes,
      plates: [0, 1, 2, 3].map(function (i) {
        return { i: i, x: 46 + i * 68, y: 552, r: 26 };
      }),
      trash: { x: 338, y: 552, r: 28 },
      foods: foodBoxes,
      toppings: toppingBoxes,
      hold: { x: 195, y: 598, r: 26 },
    };
  };

  Game.prototype.onTap = function (x, y) {
    if (this.mode !== "playing" || !this.round) return;
    if (!this.ui.tutorial.classList.contains("hidden")) {
      this.ui.tutorial.classList.add("hidden");
      this.save.tutorialSeen = true;
      AC.save.persist(this.save);
    }
    AC.audio.tap();
    const L = this.layout();

    if (this.hitCircle(x, y, L.trash.x, L.trash.y, L.trash.r + 6)) {
      this.trashHeldOrBurnt();
      return;
    }

    for (let i = 0; i < L.toppings.length; i++) {
      const b = L.toppings[i];
      if (this.hitRect(x, y, b.x, b.y, b.w, b.h)) {
        this.applyTopping(b.food);
        return;
      }
    }

    for (let i = 0; i < L.foods.length; i++) {
      const b = L.foods[i];
      if (this.hitRect(x, y, b.x, b.y, b.w, b.h)) {
        this.startCook(b.food);
        return;
      }
    }

    for (let s = 0; s < L.stations.length; s++) {
      const box = L.stations[s];
      if (!this.hitRect(x, y, box.x, box.y, box.w, box.h)) continue;
      const slotCount = box.st.slots.length;
      const rel = (x - box.x) / box.w;
      const idx = Math.min(slotCount - 1, Math.max(0, Math.floor(rel * slotCount)));
      this.tapSlot(box.st, idx);
      return;
    }

    for (let i = 0; i < L.plates.length; i++) {
      const p = L.plates[i];
      if (this.hitCircle(x, y, p.x, p.y, p.r)) {
        this.tapPlate(i);
        return;
      }
    }

    if (this.hitCircle(x, y, L.hold.x, L.hold.y, L.hold.r + 4) && this.round.held) {
      this.tryCombineOrServeHeld();
      return;
    }

    for (let i = 0; i < L.customers.length; i++) {
      const c = L.customers[i];
      if (this.hitRect(x, y, c.x - 55, c.y - 90, 110, 180)) {
        this.tapCustomer(i);
        return;
      }
    }
  };

  Game.prototype.hitRect = function (x, y, rx, ry, w, h) {
    return x >= rx && x <= rx + w && y >= ry && y <= ry + h;
  };

  Game.prototype.hitCircle = function (x, y, cx, cy, r) {
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= r * r;
  };

  Game.prototype.findStationFor = function (food) {
    return this.round.stations.find(function (s) {
      return s.id === food.station;
    });
  };

  Game.prototype.startCook = function (food) {
    const station = this.findStationFor(food);
    if (!station) {
      this.popup(195, 640, "Need a station!", "#ffd166");
      return;
    }
    const slot = station.slots.find(function (s) {
      return !s.item;
    });
    if (!slot) {
      this.popup(195, 400, station.name + " full", "#ffd166");
      return;
    }
    slot.item = {
      uid: uid(),
      food: food,
      state: "cooking",
      elapsed: 0,
      cookTime: AC.cookTime(food, this.save.upgrades.cookSpeed, this.qa),
      burnTime: AC.burnWindow(food, this.save.upgrades.burnGuard, this.qa),
      progress: 0,
      readyFor: 0,
    };
    if (food.station === "fryer") AC.audio.fryBubble();
    else if (food.station === "blender" || food.station === "blender2") AC.audio.blenderWhirr();
    else AC.audio.sizzleBurst();
  };

  Game.prototype.tapSlot = function (station, idx) {
    const slot = station.slots[idx];
    if (!slot || !slot.item) return;
    const item = slot.item;
    if (item.state === "cooking") {
      this.popup(195, 400, "Not ready!", "#ffe08a");
      return;
    }
    if (item.state === "burnt") {
      slot.item = null;
      this.popup(338, 530, "Trashed", "#ddd");
      return;
    }
    this.placeOnPlateOrHold(item);
    slot.item = null;
  };

  Game.prototype.placeOnPlateOrHold = function (item) {
    const empty = this.round.plates.findIndex(function (p) {
      return !p;
    });
    const plated = { food: item.food, burnt: false, uid: item.uid };
    if (!this.round.held) this.round.held = plated;
    else if (empty >= 0) this.round.plates[empty] = plated;
    else this.round.held = plated;
  };

  Game.prototype.tapPlate = function (i) {
    const plate = this.round.plates[i];
    if (!plate) {
      if (this.round.held) {
        this.round.plates[i] = this.round.held;
        this.round.held = null;
      }
      return;
    }
    if (this.round.held && this.tryCombo(this.round.held, plate)) {
      this.round.plates[i] = null;
      return;
    }
    const prev = this.round.held;
    this.round.held = plate;
    this.round.plates[i] = prev;
  };

  Game.prototype.tryCombo = function (a, b) {
    const foods = this.unlockedFoods();
    const combo = foods.find(function (f) {
      return f.comboOf && ((f.comboOf === a.food.id && f.topping) || (f.comboOf === b.food.id && f.topping));
    });
    if (!combo) return false;
    const base = a.food.id === combo.comboOf ? a : b.food.id === combo.comboOf ? b : null;
    if (!base) return false;
    this.round.held = { food: combo, burnt: false, uid: uid() };
    AC.audio.unlockSparkle();
    this.popup(195, 590, combo.name + "!", "#ffe08a", true);
    return true;
  };

  Game.prototype.applyTopping = function (comboFood) {
    if (!this.round.held) {
      this.popup(195, 600, "Hold the base dish", "#ffe08a");
      return;
    }
    if (this.round.held.food.id !== comboFood.comboOf) {
      this.popup(195, 600, "Needs " + comboFood.comboOf, "#ffd166");
      return;
    }
    this.round.held = { food: comboFood, burnt: false, uid: uid() };
    AC.audio.unlockSparkle();
    this.popup(195, 590, comboFood.name + "!", "#ffe08a", true);
  };

  Game.prototype.tryCombineOrServeHeld = function () {
    if (!this.round.held) return;
    const match = this.findCustomerFor(this.round.held.food.id);
    if (match >= 0) this.serveTo(match, this.round.held);
  };

  Game.prototype.tapCustomer = function (index) {
    const customer = this.round.customers[index];
    if (!customer || customer.leave > 0) return;
    if (this.round.held) {
      this.serveTo(index, this.round.held);
      return;
    }
    const need = customer.needed.find(function (n) {
      return !n.done;
    });
    if (!need) return;
    const plateIndex = this.round.plates.findIndex(function (p) {
      return p && p.food.id === need.id;
    });
    if (plateIndex >= 0) {
      const plate = this.round.plates[plateIndex];
      this.round.plates[plateIndex] = null;
      this.serveTo(index, plate);
      return;
    }
    this.popup(70 + index * 125, 150, "Need " + need.food.name, "#fff");
  };

  Game.prototype.findCustomerFor = function (foodId) {
    return this.round.customers.findIndex(function (c) {
      return c && c.leave <= 0 && c.needed.some(function (n) { return !n.done && n.id === foodId; });
    });
  };

  Game.prototype.serveTo = function (index, dish) {
    const customer = this.round.customers[index];
    if (!customer || customer.leave > 0) return;
    const need = customer.needed.find(function (n) {
      return !n.done && n.id === dish.food.id;
    });
    if (!need) {
      this.popup(70 + index * 125, 150, "Wrong order", "#ffb4a8");
      AC.audio.fail();
      return;
    }
    need.done = true;
    if (this.round.held && this.round.held.uid === dish.uid) this.round.held = null;
    const pay = AC.dishPay(dish.food, this.save.upgrades.payout, this.save.tour);
    this.round.combo = Math.min(8, (this.round.combo || 0) + 1);
    this.round.comboTimer = 4.2;
    this.round.maxCombo = Math.max(this.round.maxCombo, this.round.combo);
    const comboMult = 1 + (this.round.combo - 1) * 0.15;
    let tip = Math.round(pay * 0.18 * (1 + this.save.upgrades.flair * 0.08) * (customer.patience / customer.patienceMax));
    if (customer.vip) tip += Math.round(pay * 0.45);
    if (customer.chili) tip += Math.round(pay * 0.3);
    const gained = Math.round(pay * comboMult) + tip;
    this.round.cash += gained;
    this.round.tips += tip;
    this.round.served += 1;
    AC.audio.serveChime();
    AC.audio.cash();
    if (this.round.combo >= 3) AC.audio.comboFanfare(this.round.combo);
    const cx = 70 + index * 125;
    this.popup(cx, 150, "+$" + gained, "#ffe08a", true);
    if (this.round.combo > 1) this.popup(cx, 132, "COMBO x" + this.round.combo, "#7CFFB2");
    this.burst(cx, 180, customer.vip ? "#ffd166" : "#ff8a65");
    customer.mood = "happy";
    const done = customer.needed.every(function (n) {
      return n.done;
    });
    if (done) customer.leave = 0.55;
  };

  Game.prototype.trashHeldOrBurnt = function () {
    let trashed = false;
    if (this.round.held) {
      this.round.held = null;
      trashed = true;
    }
    this.round.stations.forEach(function (st) {
      st.slots.forEach(function (slot) {
        if (slot.item && slot.item.state === "burnt") {
          slot.item = null;
          trashed = true;
        }
      });
    });
    this.round.plates.forEach(function (p, i, arr) {
      if (p && p.burnt) {
        arr[i] = null;
        trashed = true;
      }
    });
    if (trashed) this.popup(338, 530, "Trashed", "#ddd");
  };

  Game.prototype.endRound = function () {
    if (this.mode !== "playing") return;
    this.mode = "results";
    AC.audio.stopLoops();
    const r = this.round;
    const stars = AC.starsForCash(r.cash, r.goal);
    const earned = r.cash;
    this.save.cash += earned;
    this.save.lifetimeCash += earned;
    this.save.roundsCleared += 1;
    const key = this.save.tour + "-" + this.region.id + "-" + this.save.roundInRegion;
    this.save.bestStars[key] = Math.max(this.save.bestStars[key] || 0, stars);
    AC.save.persist(this.save);
    this.ui.hud.classList.add("hidden");
    this.ui.results.classList.remove("hidden");
    this.ui.resultsStars.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const img = document.createElement("img");
      img.src = AC.PROPS.star;
      img.alt = "";
      img.className = i < stars ? "star-on" : "star-off";
      this.ui.resultsStars.appendChild(img);
    }
    this.ui.resultsCash.textContent = "+$" + earned;
    this.ui.resultsGoal.textContent = "Goal $" + r.goal + " · Served " + r.served;
    this.ui.resultsCombo.textContent = "Best combo x" + Math.max(1, r.maxCombo);
    const self = this;
    setTimeout(function () {
      if (self.mode === "results") self.openShop();
    }, this.qa ? 250 : 900);
  };

  Game.prototype.openShop = function () {
    this.mode = "shop";
    this.ui.results.classList.add("hidden");
    this.ui.shop.classList.remove("hidden");
    this.renderShop();
  };

  Game.prototype.renderShop = function () {
    const self = this;
    this.ui.shopCash.textContent = "$" + this.save.cash;
    this.ui.shopTitle.textContent = this.region.name + " · Upgrade Shop";
    const next = this.nextDestinationLabel();
    this.ui.nextRoundBtn.textContent = next;
    this.ui.shopContinue.textContent = next;

    this.ui.upgradeList.innerHTML = "";
    AC.UPGRADES.forEach(function (up) {
      const level = self.save.upgrades[up.id] | 0;
      const maxed = level >= up.max + (self.save.tour - 1) * 2;
      const cost = AC.upgradeCost(up, level, self.save.tour);
      const btn = document.createElement("button");
      btn.className = "shop-card";
      btn.type = "button";
      btn.dataset.upgrade = up.id;
      const upSprite =
        up.id === "payout" || up.id === "flair"
          ? AC.PROPS.coin
          : up.id === "burnGuard"
            ? AC.PROPS.star
            : AC.PROPS.chili;
      btn.innerHTML =
        "<img class='shop-sprite' alt='' src='" +
        upSprite +
        "'><span class='shop-copy'><strong>" +
        up.name +
        " · Lv " +
        level +
        "</strong><em>" +
        up.blurb +
        "</em></span><span class='shop-cost'>" +
        (maxed
          ? "MAX"
          : "<img class='coin-ico' alt='' src='" + AC.PROPS.coin + "'>" + cost) +
        "</span>";
      btn.disabled = maxed || self.save.cash < cost;
      btn.addEventListener("click", function () {
        self.buyUpgrade(up.id);
      });
      self.ui.upgradeList.appendChild(btn);
    });

    this.ui.foodList.innerHTML = "";
    const unlocked = this.save.unlockedFoods[this.region.id] || [];
    const unlockables = this.region.foods.filter(function (f) {
      return !f.start;
    });
    if (!unlockables.length) {
      this.region.foods.forEach(function (food) {
        const card = document.createElement("div");
        card.className = "shop-card";
        card.innerHTML =
          "<img class='shop-sprite' alt='' src='" +
          food.sprite +
          "'><span class='shop-copy'><strong>" +
          food.name +
          "</strong><em>On the menu</em></span><span class='shop-cost'>READY</span>";
        self.ui.foodList.appendChild(card);
      });
    }
    unlockables.forEach(function (food) {
        const have = unlocked.indexOf(food.id) !== -1;
        const cost = AC.foodUnlockCost(food, self.save.tour);
        const btn = document.createElement("button");
        btn.className = "shop-card";
        btn.type = "button";
        btn.dataset.food = food.id;
        btn.innerHTML =
          "<img class='shop-sprite' alt='' src='" +
          food.sprite +
          "'><span class='shop-copy'><strong>" +
          food.name +
          "</strong><em>" +
          (have ? "On the menu · pays more" : "Unlock for this alley") +
          "</em></span><span class='shop-cost'>" +
          (have
            ? "OWNED"
            : "<img class='coin-ico' alt='' src='" + AC.PROPS.coin + "'>" + cost) +
          "</span>";
        btn.disabled = have || self.save.cash < cost;
        btn.addEventListener("click", function () {
          self.unlockFood(food.id);
        });
        self.ui.foodList.appendChild(btn);
      });
  };

  Game.prototype.buyUpgrade = function (id) {
    const up = AC.UPGRADES.find(function (u) {
      return u.id === id;
    });
    if (!up) return false;
    const level = this.save.upgrades[id] | 0;
    const cap = up.max + (this.save.tour - 1) * 2;
    if (level >= cap) return false;
    const cost = AC.upgradeCost(up, level, this.save.tour);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.upgrades[id] = level + 1;
    AC.save.persist(this.save);
    AC.audio.unlockSparkle();
    this.renderShop();
    return true;
  };

  Game.prototype.unlockFood = function (id) {
    const food = AC.foodById(this.region, id);
    if (!food || food.start) return false;
    const list = this.save.unlockedFoods[this.region.id];
    if (list.indexOf(id) !== -1) return false;
    const cost = AC.foodUnlockCost(food, this.save.tour);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    list.push(id);
    AC.save.persist(this.save);
    AC.audio.unlockSparkle();
    this.renderShop();
    return true;
  };

  Game.prototype.nextDestinationLabel = function () {
    if (this.save.roundInRegion < AC.roundsPerRegion()) {
      return "Start Round " + (this.save.roundInRegion + 1);
    }
    const nextIndex = this.save.regionIndex + 1;
    if (nextIndex >= 7) return "Start World Tour " + (this.save.tour + 1);
    return "Travel to " + AC.regionByIndex(nextIndex).name;
  };

  Game.prototype.advanceProgress = function () {
    if (this.save.roundInRegion < AC.roundsPerRegion()) {
      this.save.roundInRegion += 1;
      this.save.globalRound += 1;
    } else {
      this.save.roundInRegion = 1;
      this.save.regionIndex += 1;
      this.save.globalRound += 1;
      if (this.save.regionIndex >= 7) {
        this.save.regionIndex = 0;
        this.save.tour += 1;
      }
    }
    AC.save.persist(this.save);
  };

  Game.prototype.leaveShop = function () {
    this.advanceProgress();
    this.ui.shop.classList.add("hidden");
    this.startRound();
  };

  Game.prototype.draw = function () {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);
    ctx.setTransform(
      this.dpr * this.scale,
      0,
      0,
      this.dpr * this.scale,
      this.dpr * this.ox,
      this.dpr * this.oy
    );
    if (this.mode === "title" || !this.round) {
      ART.drawTitleScene(ctx, W, H, this.t);
      return;
    }

    ART.drawBackdrop(ctx, W, H, this.region);

    const L = this.layout();
    const r = this.round;

    r.customers.forEach(function (c, i) {
      if (!c) return;
      const x = 70 + i * 125;
      ART.drawCustomer(ctx, c, x, 214, this.t);
      if (c.leave <= 0) ART.drawOrderBubble(ctx, x, 112, c, c.vip, c.chili);
    }, this);

    ART.drawCounter(ctx);
    ART.drawCat(ctx, 358, 348, this.t, r.combo);

    L.stations.forEach(function (box) {
      ART.drawStation(ctx, box.st, box.x, box.y, box.w, box.h, this.t, this.region);
    }, this);

    L.plates.forEach(function (p) {
      ART.drawPlate(ctx, r.plates[p.i], p.x, p.y, this.t);
    }, this);

    const burntWaiting = r.stations.some(function (st) {
      return st.slots.some(function (s) {
        return s.item && s.item.state === "burnt";
      });
    });
    ART.drawTrash(ctx, L.trash.x, L.trash.y, burntWaiting || (r.held && r.held.burnt));

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ART.roundRect(ctx, 150, 580, 90, 38, 12);
    ctx.fill();
    if (r.held) ART.drawFoodSprite(ctx, r.held.food, 195, 598, 36, r.held.burnt ? "burnt" : "ready");
    else {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "bold 10px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HANDS", 195, 603);
    }

    L.toppings.forEach(function (b) {
      ctx.fillStyle = "rgba(80, 40, 20, 0.7)";
      ART.roundRect(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ART.drawSprite(
        ctx,
        b.food.topping === "chili" ? AC.PROPS.chili : b.food.sprite,
        b.x + 16,
        b.y + 15,
        22,
        22
      );
      ctx.fillStyle = "#fff6e8";
      ctx.font = "bold 9px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.food.topping, b.x + 40, b.y + 19);
    });

    L.foods.forEach(function (b) {
      ctx.fillStyle = "rgba(20,12,10,0.62)";
      ART.roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      ART.gloss(ctx, b.x, b.y, b.w, b.h, 12);
      ART.drawFoodSprite(ctx, b.food, b.x + b.w / 2, b.y + 22, 32, "ready");
      ctx.fillStyle = "#fff6e8";
      ctx.font = "bold 10px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.food.name, b.x + b.w / 2, b.y + 46);
    });

    r.particles.forEach(function (p) {
      ART.drawParticle(ctx, p);
    });
    r.popups.forEach(function (p) {
      ART.drawPopup(ctx, p);
    });
  };

  Game.prototype.debug = function () {
    const self = this;
    return {
      getState: function () {
        return {
          mode: self.mode,
          save: AC.save.clone(self.save),
          region: self.region.id,
          round: self.round
            ? {
                timeLeft: self.round.timeLeft,
                cash: self.round.cash,
                goal: self.round.goal,
                combo: self.round.combo,
                served: self.round.served,
                customers: self.round.customers,
                stations: self.round.stations,
                plates: self.round.plates,
                held: self.round.held,
              }
            : null,
        };
      },
      startRound: function () {
        self.startRound();
      },
      cook: function (foodId) {
        const food = AC.foodById(self.region, foodId) || self.unlockedFoods()[0];
        self.startCook(food);
      },
      finishCooking: function () {
        if (!self.round) return;
        self.round.stations.forEach(function (st) {
          st.slots.forEach(function (slot) {
            if (slot.item && slot.item.state === "cooking") {
              slot.item.elapsed = slot.item.cookTime;
              slot.item.state = "ready";
              slot.item.progress = 1;
              slot.item.readyFor = 0;
            }
          });
        });
      },
      burnReady: function () {
        if (!self.round) return;
        self.round.stations.forEach(function (st) {
          st.slots.forEach(function (slot) {
            if (slot.item && (slot.item.state === "ready" || slot.item.state === "warning" || slot.item.state === "cooking")) {
              slot.item.state = "burnt";
            }
          });
        });
      },
      pickupFirstReady: function () {
        if (!self.round) return false;
        for (let i = 0; i < self.round.stations.length; i++) {
          const st = self.round.stations[i];
          for (let j = 0; j < st.slots.length; j++) {
            const item = st.slots[j].item;
            if (item && (item.state === "ready" || item.state === "warning")) {
              self.placeOnPlateOrHold(item);
              st.slots[j].item = null;
              return true;
            }
          }
        }
        return false;
      },
      serveMatching: function () {
        if (!self.round) return false;
        if (!self.round.held) self.debug().pickupFirstReady();
        if (!self.round.held) return false;
        const idx = self.findCustomerFor(self.round.held.food.id);
        if (idx < 0) return false;
        self.serveTo(idx, self.round.held);
        return true;
      },
      trashBurnt: function () {
        self.trashHeldOrBurnt();
      },
      spawnNow: function () {
        self.spawnCustomer();
      },
      forceCustomer: function (foodId) {
        self.spawnCustomer();
        const c = self.round.customers.find(function (x) {
          return x;
        });
        if (!c) return;
        const food = AC.foodById(self.region, foodId) || self.unlockedFoods()[0];
        c.needed = [{ id: food.id, icon: food.icon, done: false, food: food }];
        c.patience = 30;
        c.patienceMax = 30;
      },
      addCash: function (n) {
        if (self.round) self.round.cash += n;
        else {
          self.save.cash += n;
          AC.save.persist(self.save);
        }
      },
      endRound: function () {
        if (self.round) self.round.timeLeft = 0;
        self.endRound();
      },
      openShop: function () {
        self.openShop();
      },
      buyUpgrade: function (id) {
        return self.buyUpgrade(id);
      },
      unlockFood: function (id) {
        return self.unlockFood(id);
      },
      leaveShop: function () {
        self.leaveShop();
      },
      giveShopCash: function (n) {
        self.save.cash += n;
        AC.save.persist(self.save);
        if (self.mode === "shop") self.renderShop();
      },
      scaling: function () {
        return {
          duration1: AC.roundDuration(1, false),
          duration12: AC.roundDuration(12, false),
          goal1: AC.cashGoal(1, 1, 0),
          goalTour2: AC.cashGoal(15, 2, 0),
          spawn1: AC.spawnInterval(1, 1),
          spawnTour3: AC.spawnInterval(20, 3),
          roundsPerRegion: AC.roundsPerRegion(),
          regionCount: AC.REGIONS.length,
        };
      },
    };
  };

  AC.Game = Game;
})(window);
