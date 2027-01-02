/* Alleyway Chef — step-by-step assembly, serving, shop, and world tour */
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
  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    const left = a.slice().sort().join("|");
    const right = b.slice().sort().join("|");
    return left === right;
  }
  function haptic(pattern) {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
    } catch (err) {
      /* iOS and desktop ignore vibration */
    }
  }
  function springPop(age) {
    if (age == null || age > 0.32) return 1;
    const t = Math.max(0, Math.min(1, age / 0.32));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const back = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    return 0.82 + 0.18 * back;
  }

  function Game(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;
    this.qa = !!ui.qa;
    this.save = AC.save.load();
    this.muted = !!this.save.muted;
    this.musicMuted = !!this.save.musicMuted;
    AC.audio.setMuted(this.muted);
    AC.audio.setMusicMuted(this.musicMuted);
    this.shift = null;
    this.paused = false;
    this.replaying = false;
    this.mode = "title";
    this.t = 0;
    this.last = 0;
    this.region = AC.regionByIndex(this.save.regionIndex);
    this.round = null;
    this.dpr = 1;
    this.scale = 1;
    this.ox = 0;
    this.oy = 0;
    const self = this;
    this._monetizationBound = false;
    this.bind();
    this.bindMonetization();
    setTimeout(function () { self.bindMonetization(); }, 0);
    window.addEventListener("load", function () { self.bindMonetization(); });
    this.resize();
    this.syncMuteButton();
    this.showTitle();
    if (AC.assets) AC.assets.preload();
    requestAnimationFrame(this.frame.bind(this));
  }

  Game.prototype.bind = function () {
    const self = this;
    window.addEventListener("resize", function () { self.resize(); });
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
    this.ui.shopBtn.addEventListener("click", function () {
      AC.audio.unlock();
      AC.audio.tap();
      self.openShop(true, "equip");
    });
    if (this.ui.titleStoreBtn) {
      this.ui.titleStoreBtn.addEventListener("click", function () {
        AC.audio.unlock();
        AC.audio.tap();
        self.openShop(true, "store");
      });
    }
    this.ui.settingsBtn.addEventListener("click", function () {
      AC.audio.tap();
      self.openSettings();
    });
    if (this.ui.titleRegion) {
      this.ui.titleRegion.addEventListener("click", function () {
        AC.audio.tap();
        self.openTourMap();
      });
    }
    if (this.ui.dailyBonusBtn) {
      this.ui.dailyBonusBtn.addEventListener("click", function () {
        AC.audio.unlock();
        self.claimDailyBonus();
      });
    }
    if (this.ui.pauseBtn) {
      this.ui.pauseBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.pauseGame();
      });
    }
    if (this.ui.resumeBtn) {
      this.ui.resumeBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.resumeGame();
      });
    }
    if (this.ui.restartBtn) {
      this.ui.restartBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.resumeGame();
        self.startRound();
      });
    }
    if (this.ui.pauseAudioBtn) {
      this.ui.pauseAudioBtn.addEventListener("click", function () { self.toggleMute(); });
    }
    if (this.ui.quitBtn) {
      this.ui.quitBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.paused = false;
        if (self.ui.pauseModal) self.ui.pauseModal.classList.add("hidden");
        self.showTitle();
      });
    }
    if (this.ui.tourMapClose) {
      this.ui.tourMapClose.addEventListener("click", function () {
        AC.audio.tap();
        self.closeTourMap();
      });
    }
    if (this.ui.settingsMusic) {
      this.ui.settingsMusic.addEventListener("click", function () { self.toggleMusic(); });
    }
    if (this.ui.resetCancel) {
      this.ui.resetCancel.addEventListener("click", function () {
        if (self.ui.resetConfirm) self.ui.resetConfirm.classList.add("hidden");
      });
    }
    if (this.ui.resetConfirmBtn) {
      this.ui.resetConfirmBtn.addEventListener("click", function () { self.confirmReset(); });
    }
    if (this.ui.hudSettingsBtn) {
      this.ui.hudSettingsBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.openSettings();
      });
    }
    this.ui.closeSettings.addEventListener("click", function () {
      self.ui.settings.classList.add("hidden");
    });
    this.ui.muteBtn.addEventListener("click", function () { self.toggleMute(); });
    this.ui.settingsMute.addEventListener("click", function () { self.toggleMute(); });
    this.ui.tutorial.addEventListener("click", function () {
      self.ui.tutorial.classList.add("hidden");
      self.save.tutorialSeen = true;
      AC.save.persist(self.save);
    });
    this.ui.resetBtn.addEventListener("click", function () {
      if (self.ui.resetConfirm) self.ui.resetConfirm.classList.remove("hidden");
    });
    this.ui.nextRoundBtn.addEventListener("click", function () {
      AC.audio.tap();
      if (self.shopFromTitle) {
        self.ui.shop.classList.add("hidden");
        self.shopFromTitle = false;
        self.startRound();
        return;
      }
      self.leaveShop();
    });
    if (this.ui.resultsShopBtn) {
      this.ui.resultsShopBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.openShop();
      });
    }
    if (this.ui.resultsContinueBtn) {
      this.ui.resultsContinueBtn.addEventListener("click", function () {
        AC.audio.tap();
        self.continueFromResults();
      });
    }
    this.ui.shopContinue.addEventListener("click", function () {
      AC.audio.tap();
      self.shopFromTitle = false;
      self.showTitle();
    });
    if (this.ui.shopTabEquip) {
      this.ui.shopTabEquip.addEventListener("click", function () {
        AC.audio.tap();
        self.setShopTab("equip");
      });
    }
    if (this.ui.shopTabFoods) {
      this.ui.shopTabFoods.addEventListener("click", function () {
        AC.audio.tap();
        self.setShopTab("foods");
      });
    }
    if (this.ui.shopTabStore) {
      this.ui.shopTabStore.addEventListener("click", function () {
        AC.audio.tap();
        self.setShopTab("store");
      });
    }
    if (this.ui.removeAdsBtn) {
      this.ui.removeAdsBtn.addEventListener("click", function () {
        AC.audio.tap();
        if (window.CrucibleMonetization) window.CrucibleMonetization.purchaseRemoveAds();
      });
    }
    if (this.ui.restorePurchasesBtn) {
      this.ui.restorePurchasesBtn.addEventListener("click", function () {
        AC.audio.tap();
        if (window.CrucibleMonetization) window.CrucibleMonetization.restorePurchases();
      });
    }
  };

  Game.prototype.resize = function () {
    const rect = this.ui.stage.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.canvas.style.width = rect.width + "px";
    this.canvas.style.height = rect.height + "px";
    this.landscape = rect.width > rect.height + 24;
    document.body.classList.toggle("landscape", this.landscape);
    const trayReserve = this.landscape && this.mode === "playing" ? 86 : 0;
    const availH = Math.max(160, rect.height - trayReserve);
    const fitH = this.landscape && this.mode === "playing" ? 648 : H;
    this.scale = Math.min(rect.width / W, availH / fitH);
    this.ox = (rect.width - W * this.scale) / 2;
    this.oy = this.landscape && this.mode === "playing" ? 8 : (availH - H * this.scale) / 2;
    this.ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.dpr * this.ox, this.dpr * this.oy);
    this.syncLandTray();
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
    if (this.ui.muteBtn) this.ui.muteBtn.textContent = this.muted ? "🔇" : "🔊";
    if (this.ui.sfxToggle) this.ui.sfxToggle.classList.toggle("on", !this.muted);
    if (this.ui.pauseSfxToggle) this.ui.pauseSfxToggle.classList.toggle("on", !this.muted);
    if (this.ui.musicToggle) this.ui.musicToggle.classList.toggle("on", !this.musicMuted);
  };

  Game.prototype.toggleMusic = function () {
    this.musicMuted = !this.musicMuted;
    this.save.musicMuted = this.musicMuted;
    AC.save.persist(this.save);
    AC.audio.setMusicMuted(this.musicMuted);
    this.syncMuteButton();
  };

  Game.prototype.confirmReset = function () {
    this.save = AC.save.reset(true);
    this.muted = false;
    this.musicMuted = false;
    AC.audio.setMuted(false);
    AC.audio.setMusicMuted(false);
    this.shift = null;
    this.replaying = false;
    this.syncMuteButton();
    if (this.ui.resetConfirm) this.ui.resetConfirm.classList.add("hidden");
    this.ui.settings.classList.add("hidden");
    this.showTitle();
  };

  Game.prototype.playTour = function () { return (this.shift && this.shift.tour) || this.save.tour; };
  Game.prototype.playRegionIndex = function () { return (this.shift && this.shift.regionIndex) || this.save.regionIndex; };
  Game.prototype.playRound = function () { return (this.shift && this.shift.roundInRegion) || this.save.roundInRegion; };
  Game.prototype.playGlobal = function () { return (this.shift && this.shift.globalRound) || this.save.globalRound; };
  Game.prototype.roundKey = function (tour, regionIndex, roundInRegion) {
    return tour + "-" + regionIndex + "-" + roundInRegion;
  };
  Game.prototype.localDateStamp = function (date) {
    const d = date || new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  };
  Game.prototype.dailyReward = function (streak) {
    const table = [35, 40, 45, 50, 55, 60, 80];
    return table[Math.max(0, Math.min(6, (streak || 1) - 1))];
  };

  Game.prototype.openSettings = function () {
    this.ui.settings.classList.remove("hidden");
    this.ui.settingsCash.textContent = "$" + this.save.cash;
    this.ui.settingsTour.textContent = "World Tour " + this.save.tour + " · " + AC.regionByIndex(this.save.regionIndex).name;
    this.syncMuteButton();
    this.syncIapUi();
    if (this.ui.resetConfirm) this.ui.resetConfirm.classList.add("hidden");
  };

  Game.prototype.isStoreAvailable = function () {
    return !!(
      window.CrucibleMonetization &&
      typeof window.CrucibleMonetization.isBillingAvailable === "function" &&
      window.CrucibleMonetization.isBillingAvailable()
    );
  };

  Game.prototype.bindMonetization = function () {
    if (this._monetizationBound || !window.CrucibleMonetization) return;
    const self = this;
    this._monetizationBound = true;
    const mon = window.CrucibleMonetization;
    if (typeof mon.onStateChange === "function") {
      mon.onStateChange(function () {
        self.syncEntitlementsFromStore();
        self.syncIapUi();
        if (self.mode === "shop") self.renderShop();
        if (self.mode === "map") self.renderTourMap();
      });
    }
    if (typeof mon.onGrant === "function") {
      mon.onGrant(function (productId, meta) {
        self.applyPurchaseGrant(productId, meta);
      });
    }
    this.syncEntitlementsFromStore();
    this.syncIapUi();
  };

  Game.prototype.syncEntitlementsFromStore = function () {
    const mon = window.CrucibleMonetization;
    if (!mon || typeof mon.getOwnedProductIds !== "function") return;
    let changed = false;
    if (mon.isAdsRemoved && mon.isAdsRemoved() && !this.save.adsRemoved) {
      this.save.adsRemoved = true;
      changed = true;
    }
    const owned = mon.getOwnedProductIds();
    const self = this;
    owned.forEach(function (pid) {
      if (self.applyNonConsumableEntitlement(pid, false)) changed = true;
    });
    if (changed) {
      AC.save.persist(this.save);
    }
  };

  Game.prototype.applyNonConsumableEntitlement = function (productId, autoEquip) {
    let changed = false;
    if (productId === "com.crucibleworks.alleywaychef.remove_ads" || productId === "remove_ads") {
      if (!this.save.adsRemoved) {
        this.save.adsRemoved = true;
        changed = true;
      }
    } else if (productId === "com.crucibleworks.alleywaychef.unlock_kitchens") {
      if (!this.save.allKitchensUnlocked) {
        this.save.allKitchensUnlocked = true;
        changed = true;
      }
    } else {
      const skin = (AC.CHEF_SKINS || []).find(function (s) { return s.productId === productId; });
      if (skin) {
        if (this.save.ownedSkins.indexOf(skin.id) === -1) {
          this.save.ownedSkins.push(skin.id);
          changed = true;
        }
        if (autoEquip && this.save.equippedSkin !== skin.id) {
          this.save.equippedSkin = skin.id;
          changed = true;
        }
      }
      const theme = (AC.CART_THEMES || []).find(function (t) { return t.productId === productId; });
      if (theme) {
        if (this.save.ownedThemes.indexOf(theme.id) === -1) {
          this.save.ownedThemes.push(theme.id);
          changed = true;
        }
        if (autoEquip && this.save.equippedTheme !== theme.id) {
          this.save.equippedTheme = theme.id;
          changed = true;
        }
      }
    }
    return changed;
  };

  Game.prototype.applyPurchaseGrant = function (productId, meta) {
    const mon = window.CrucibleMonetization;
    const cat = (mon && typeof mon.getCatalog === "function") ? mon.getCatalog() : [];
    const item = cat.find(function (p) { return p.id === productId; });
    if (item && item.type === "consumable" && item.coins) {
      const txId = (meta && meta.transactionId) || "";
      if (txId) {
        if (!Array.isArray(this.save.processedTxIds)) this.save.processedTxIds = [];
        if (this.save.processedTxIds.indexOf(txId) !== -1) return;
        this.save.processedTxIds.push(txId);
        if (this.save.processedTxIds.length > 200) {
          this.save.processedTxIds = this.save.processedTxIds.slice(-200);
        }
      }
      this.save.cash += item.coins;
      this.save.lifetimeCash = (this.save.lifetimeCash || 0) + item.coins;
      AC.save.persist(this.save);
      AC.audio.unlockSparkle();
      haptic([14, 30, 14]);
      if (this.ui.titleCash) this.ui.titleCash.textContent = "$" + this.save.cash;
      if (this.ui.shopCash) this.ui.shopCash.textContent = "$" + this.save.cash;
      if (this.mode === "shop") this.renderShop();
      return;
    }
    const isFresh = !(meta && meta.restored);
    if (this.applyNonConsumableEntitlement(productId, isFresh)) {
      AC.save.persist(this.save);
      if (isFresh) {
        AC.audio.unlockSparkle();
        haptic([14, 30, 14]);
      }
    }
    this.syncIapUi();
    if (this.mode === "shop") this.renderShop();
    if (this.mode === "map") this.renderTourMap();
  };

  Game.prototype.syncIapUi = function () {
    const mon = window.CrucibleMonetization;
    const price = (mon && mon.priceLabel) ? mon.priceLabel() : (AC.REMOVE_ADS_PRICE || "$6.99");
    if (this.ui.iapPrice) this.ui.iapPrice.textContent = "Remove Ads " + price + " one-time";
    if (this.ui.removeAdsBtn) this.ui.removeAdsBtn.textContent = "Remove Ads (" + price + ")";
    const show = this.isStoreAvailable();
    if (this.ui.iapBlock) this.ui.iapBlock.classList.toggle("hidden", !show);
    if (this.ui.titleStoreBtn) this.ui.titleStoreBtn.classList.toggle("hidden", !show);
    if (this.ui.shopTabStore) this.ui.shopTabStore.classList.toggle("hidden", !show);
    const removed = !!(this.save.adsRemoved || (mon && mon.isAdsRemoved && mon.isAdsRemoved()));
    if (this.ui.removeAdsBtn) this.ui.removeAdsBtn.classList.toggle("hidden", removed);
  };

  Game.prototype.showTitle = function () {
    this.mode = "title";
    this.shopFromTitle = false;
    this.round = null;
    AC.audio.stopLoops();
    this.ui.hud.classList.add("hidden");
    if (this.ui.landTray) this.ui.landTray.classList.add("hidden");
    this.ui.title.classList.remove("hidden");
    this.ui.shop.classList.add("hidden");
    this.ui.results.classList.add("hidden");
    this.ui.tutorial.classList.add("hidden");
    if (this.ui.pauseModal) this.ui.pauseModal.classList.add("hidden");
    if (this.ui.tourMap) this.ui.tourMap.classList.add("hidden");
    this.paused = false;
    this.shift = null;
    this.replaying = false;
    this.hideCallouts();
    this.syncIapUi();
    if (this.ui.timerWrap) this.ui.timerWrap.classList.remove("last-call");
    this.region = AC.regionByIndex(this.save.regionIndex);
    const regionText = "Tour " + this.save.tour + " · " + this.region.name;
    if (this.ui.titleRegionText) this.ui.titleRegionText.textContent = regionText;
    else this.ui.titleRegion.textContent = regionText;
    this.ui.titleCash.textContent = "$" + this.save.cash;
    this.syncShopReadyBadge();
    this.syncDailyBonus();
  };

  Game.prototype.canAffordShopItem = function () {
    const cash = this.save.cash;
    const tour = this.save.tour;
    const region = this.region || AC.regionByIndex(this.save.regionIndex);
    for (let i = 0; i < AC.UPGRADES.length; i++) {
      const up = AC.UPGRADES[i];
      const level = this.save.upgrades[up.id] | 0;
      if (level < up.max && cash >= AC.upgradeCost(up, level, tour)) return true;
    }
    const tops = region.toppings || [];
    for (let i = 0; i < tops.length; i++) {
      const top = tops[i];
      if (top.start) continue;
      const have = (this.save.unlockedToppings[region.id] || []).indexOf(top.id) !== -1;
      if (!have && cash >= AC.unlockCost(top.unlock, tour)) return true;
    }
    const foods = region.foods || [];
    for (let i = 0; i < foods.length; i++) {
      const food = foods[i];
      if (food.start) continue;
      const have = (this.save.unlockedFoods[region.id] || []).indexOf(food.id) !== -1;
      if (!have && cash >= AC.unlockCost(food.unlock, tour)) return true;
    }
    return false;
  };

  Game.prototype.syncShopReadyBadge = function () {
    const badge = document.getElementById("shopReadyBadge");
    if (!badge) return;
    badge.classList.toggle("hidden", !this.canAffordShopItem());
  };

  Game.prototype.unlockedFoods = function () {
    const ids = (this.save.unlockedFoods[this.region.id] || AC.startingFoods(this.region)).slice();
    if (this.region.id === "american" && this.playTour() === 1) {
      if (this.playGlobal() >= 2 && ids.indexOf("hotdog") === -1) ids.push("hotdog");
      if (this.playGlobal() >= 2 && ids.indexOf("fries") === -1) ids.push("fries");
      if (this.playGlobal() >= 3 && ids.indexOf("rings") === -1) ids.push("rings");
    } else if (this.region.id === "american") {
      ["hotdog", "fries", "rings"].forEach(function (id) {
        if (ids.indexOf(id) === -1) ids.push(id);
      });
    }
    return this.region.foods.filter(function (f) { return ids.indexOf(f.id) !== -1; });
  };

  Game.prototype.unlockedToppings = function () {
    const ids = this.save.unlockedToppings[this.region.id] || AC.startingToppings(this.region);
    return this.region.toppings.filter(function (t) { return ids.indexOf(t.id) !== -1; });
  };

  Game.prototype.startRound = function () {
    if (!this.shift) {
      this.shift = {
        tour: this.save.tour,
        regionIndex: this.save.regionIndex,
        roundInRegion: this.save.roundInRegion,
        globalRound: this.save.globalRound,
      };
      this.replaying = false;
    }
    this.paused = false;
    if (this.ui.pauseModal) this.ui.pauseModal.classList.add("hidden");
    this.region = AC.regionByIndex(this.playRegionIndex());
    if (AC.assets) AC.assets.preload();
    const plates = [];
    for (let i = 0; i < AC.plateCount(this.save); i++) plates.push(this.emptyPlate());
    const cook = [];
    for (let i = 0; i < AC.burnerCount(this.save); i++) cook.push({ item: null });
    const side = [];
    for (let i = 0; i < AC.fryerCount(this.save); i++) side.push({ item: null });
    const drinks = [];
    for (let i = 0; i < AC.drinkCount(this.save); i++) drinks.push({ ready: true, refill: 0 });
    this.round = {
      timeLeft: AC.roundDuration(this.playGlobal(), this.qa),
      duration: AC.roundDuration(this.playGlobal(), this.qa),
      goal: AC.cashGoal(this.playGlobal(), this.playTour(), this.playRegionIndex() % 7),
      cash: 0,
      served: 0,
      missed: 0,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      fever: 0,
      spawnTimer: 0.3,
      customers: [null, null, null],
      plates: plates,
      selected: 0,
      cook: cook,
      side: side,
      blend: [],
      drinks: drinks,
      coins: [null, null, null],
      held: null,
      popups: [],
      particles: [],
      flash: 0,
      hint: "",
      plateShake: 0,
      flights: [],
      pops: [],
      lastCall: false,
      burned: 0,
      coinsCollected: 0,
      vipsServed: 0,
      feverHit: false,
      missionBonus: 0,
      missions: this.buildMissions(),
    };
    this.pressed = null;
    this.hideCallouts();
    if (this.ui.timerWrap) this.ui.timerWrap.classList.remove("last-call");
    this.spawnCustomer();
    this.spawnCustomer();
    this.mode = "playing";
    this.ui.title.classList.add("hidden");
    this.ui.shop.classList.add("hidden");
    this.ui.results.classList.add("hidden");
    if (this.ui.tourMap) this.ui.tourMap.classList.add("hidden");
    this.ui.hud.classList.remove("hidden");
    if (!this.save.tutorialSeen) this.ui.tutorial.classList.remove("hidden");
    this.resize();
    this.updateHud();
  };

  Game.prototype.emptyPlate = function () {
    return { base: null, dishId: null, sideId: null, toppings: [], food: null, ready: false, burnt: false };
  };

  Game.prototype.updateHud = function () {
    if (!this.round) return;
    const r = this.round;
    const pct = Math.max(0, r.timeLeft / r.duration);
    this.ui.timerFill.style.width = pct * 100 + "%";
    this.ui.timerFill.style.background = r.lastCall ? "#ffb703" : pct < 0.22 ? "#ff5d5d" : pct < 0.45 ? "#ffd166" : "#7CFFB2";
    this.ui.timerText.textContent = Math.ceil(r.timeLeft) + "s";
    this.ui.cashText.textContent = "$" + (r.cash + (r.missionBonus || 0));
    this.ui.goalText.textContent = "Goal $" + r.goal;
    this.ui.comboText.textContent = r.fever > 0 ? "FEVER x" + r.combo : (r.combo > 1 ? "x" + r.combo : "");
    this.ui.comboText.classList.toggle("fever", r.fever > 0);
    this.ui.starsText.textContent = String(AC.starsForCash(r.cash + (r.missionBonus || 0), r.goal));
    if (this.ui.timerWrap) this.ui.timerWrap.classList.toggle("last-call", !!r.lastCall);
    this.renderMissionStrip();
    this.ui.regionLabel.textContent = this.region.short + " R" + this.playRound();
    if (this.ui.goalFill) {
      const goalPct = Math.max(0, Math.min(1, (r.cash + (r.missionBonus || 0)) / Math.max(1, r.goal)));
      this.ui.goalFill.style.width = goalPct * 100 + "%";
    }
    this.syncLandTray();
    if (this.ui.chiliHud) {
      const rush = r.customers.some(function (c) { return c && c.chili && c.leave <= 0; });
      this.ui.chiliHud.classList.toggle("hot", rush);
    }
  };

  Game.prototype.frame = function (now) {
    if (!this.last) this.last = now;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!(this.mode === "playing" && this.paused)) this.t += dt;
    if (this.mode === "playing" && !this.paused) this.update(dt);
    this.draw();
    requestAnimationFrame(this.frame.bind(this));
  };

  Game.prototype.update = function (dt) {
    const r = this.round;
    r.timeLeft -= dt;
    if (!r.lastCall && r.timeLeft <= 15) this.triggerLastCall();
    if (r.comboTimer > 0) {
      r.comboTimer -= dt;
      if (r.comboTimer <= 0) {
        r.combo = 0;
        r.fever = 0;
      }
    }
    if (r.fever > 0) {
      r.fever -= dt;
      if (r.fever <= 0) r.fever = 0;
    }
    if (r.flash > 0) r.flash -= dt;
    if (r.plateShake > 0) r.plateShake -= dt;
    r.flights.forEach(function (f) { f.t += dt; });
    r.flights = r.flights.filter(function (f) { return f.t < f.dur; });
    r.pops.forEach(function (p) { p.age += dt; });
    r.pops = r.pops.filter(function (p) { return p.age < 0.34; });
    if (this.cashBump > 0) this.cashBump -= dt;
    r.spawnTimer -= dt;
    if (r.spawnTimer <= 0) {
      this.spawnCustomer();
      r.spawnTimer = AC.spawnInterval(this.playGlobal(), this.playTour()) * (this.qa ? 0.45 : 1);
    }
    this.updateCustomers(dt);
    const pace = r.fever > 0 ? 1.18 : 1;
    this.updateSlots(r.cook, dt * pace, this.save.upgrades.cookSpeed);
    this.updateSlots(r.side, dt * pace, this.save.upgrades.frySpeed);
    this.spawnCookFx(dt);
    this.updateDrinks(dt);
    this.updateFx(dt);
    this.syncAudioLoops();
    this.updateHud();
    if (r.timeLeft <= 0) this.endRound();
  };

  Game.prototype.syncAudioLoops = function () {
    const busy = function (slots) {
      return slots.some(function (s) { return s.item && s.item.state !== "burnt"; });
    };
    AC.audio.syncLoops({
      sizzle: busy(this.round.cook),
      fry: busy(this.round.side),
      blend: busy(this.round.blend),
    });
  };

  Game.prototype.toppingCountForRound = function () {
    const n = this.playGlobal();
    const chance = n <= 1 && this.playTour() <= 1 ? 0.42 : 0.62;
    return Math.random() < chance ? 1 : 0;
  };

  Game.prototype.makeOrderItem = function () {
    const foods = this.unlockedFoods();
    const food = pick(foods);
    const tops = [];
    if (food.kind === "build" && this.toppingCountForRound() === 1) {
      const allowed = food.topping ? [food.topping] : this.region.toppings.map(function (t) { return t.id; });
      if (allowed.length) tops.push(pick(allowed));
    }
    return { id: food.id, food: food, toppings: tops, done: false, sprite: food.sprite };
  };

  Game.prototype.spawnCustomer = function () {
    const r = this.round;
    const slot = r.customers.findIndex(function (c, i) { return !c && !r.coins[i]; });
    if (slot < 0) return;
    const n = this.playGlobal();
    const tour = this.playTour();
    let count = 1;
    if (n <= 1 && tour <= 1) {
      count = 1;
    } else if (n === 2 && tour <= 1) {
      count = Math.random() < 0.52 ? 2 : 1;
    } else {
      count = Math.random() < 0.62 ? 2 : 1;
      if (n >= 4 || tour > 1) count = Math.random() < 0.34 ? 3 : count;
    }
    const needed = [];
    for (let i = 0; i < count; i++) needed.push(this.makeOrderItem());
    const drinkChance = n <= 1 && tour <= 1 ? 0.34 : 0.5;
    if (needed.length === 1 && Math.random() < drinkChance) {
      const drink = this.unlockedFoods().find(function (f) { return f.kind === "drink"; });
      if (drink) needed.push({ id: drink.id, food: drink, toppings: [], done: false, sprite: drink.sprite });
    }
    const vip = Math.random() < 0.12;
    const chili = !vip && Math.random() < 0.1;
    let patience = AC.patienceBase(n, this.playTour(), this.save.upgrades.flair);
    if (chili) patience *= 0.72;
    if (this.qa) patience *= 1.5;
    r.customers[slot] = {
      id: uid(),
      type: pick(AC.CUSTOMERS).id,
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
        if (c.leave <= 0) {
          if (c.purse) this.dropCoins(i, c.purse);
          r.customers[i] = null;
        }
        continue;
      }
      c.patience -= dt;
      c.mood = c.patience / c.patienceMax < 0.28 ? "impatient" : "wait";
      if (c.patience <= 0) {
        c.leave = 0.45;
        r.missed += 1;
        r.combo = 0;
        r.fever = 0;
        AC.audio.fail();
        this.popup(70 + i * 125, 150, "Too slow!", "#ff8a8a");
      }
    }
  };

  Game.prototype.updateSlots = function (slots, dt, speed) {
    const self = this;
    slots.forEach(function (slot) {
      if (!slot.item || slot.item.state === "burnt") return;
      const item = slot.item;
      item.elapsed += dt;
      if (item.state === "cooking") {
        item.progress = item.elapsed / item.cookTime;
        if (item.elapsed >= item.cookTime) {
          item.state = "ready";
          item.progress = 1;
          item.readyFor = 0;
        }
      } else {
        item.readyFor += dt;
        if (item.readyFor >= item.burnTime * 0.62) item.state = "warning";
        if (item.readyFor >= item.burnTime) {
          item.state = "burnt";
          self.round.burned = (self.round.burned || 0) + 1;
          AC.audio.burnBeep();
          self.popup(195, 400, "Burnt!", "#ffb4a8");
          self.refreshMissions(false);
        }
      }
    });
  };

  Game.prototype.updateFx = function (dt) {
    const r = this.round;
    r.popups.forEach(function (p) { p.y -= 28 * dt; p.life -= dt * 0.7; });
    r.popups = r.popups.filter(function (p) { return p.life > 0; });
    r.particles.forEach(function (p) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    r.particles = r.particles.filter(function (p) { return p.life > 0; });
  };

  Game.prototype.spawnCookFx = function (dt) {
    const r = this.round;
    if (!r) return;
    r.fxWait = (r.fxWait || 0) - dt;
    if (r.fxWait > 0) return;
    r.fxWait = 0.12;
    const fxRegion = this.region && this.region.id;
    const L = this.layout();
    L.cook.forEach(function (s) {
      const item = r.cook[s.i].item;
      if (!item || item.state === "burnt") return;
      if (item.state !== "cooking" && item.state !== "warning") return;
      if (fxRegion === "smoothie" && item.state === "cooking") return;
      r.particles.push({
        x: s.x + (Math.random() * 10 - 5),
        y: s.y - 16,
        vx: Math.random() * 10 - 5,
        vy: -22 - Math.random() * 16,
        life: item.state === "warning" ? 0.7 : 0.55,
        r: item.state === "warning" ? 4.2 : 3.4,
        color: item.state === "warning" ? "rgba(255, 92, 64, 0.9)" : "rgba(255, 248, 230, 0.92)",
      });
    });
    L.side.forEach(function (s) {
      const item = r.side[s.i].item;
      if (!item || (item.state !== "cooking" && item.state !== "warning")) return;
      r.particles.push({
        x: s.x + (Math.random() * 16 - 8),
        y: s.y + 6,
        vx: Math.random() * 8 - 4,
        vy: -18 - Math.random() * 12,
        life: 0.45,
        r: 2.2,
        color: item.state === "warning" ? "rgba(255, 120, 60, 0.9)" : "rgba(255, 236, 170, 0.9)",
      });
    });
  };

  Game.prototype.popup = function (x, y, text, color, big) {
    this.round.popups.push({ x: x, y: y, text: text, color: color, life: 1, big: !!big });
  };

  Game.prototype.pop = function (x, y) {
    if (!this.round) return;
    this.round.pops.push({ x: x, y: y, age: 0 });
  };

  Game.prototype.popScale = function (x, y) {
    if (!this.round) return 1;
    let scale = 1;
    this.round.pops.forEach(function (p) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < 40 * 40) scale = Math.max(scale, springPop(p.age));
    });
    return scale;
  };

  Game.prototype.fly = function (sprite, x0, y0, x1, y1, size) {
    if (!this.round || !sprite) return;
    this.round.flights.push({ sprite: sprite, x0: x0, y0: y0, x1: x1, y1: y1, size: size || 36, t: 0, dur: 0.4 });
  };

  Game.prototype.sparkle = function (x, y) {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      this.round.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * 70,
        vy: Math.sin(a) * 70 - 20,
        life: 0.4,
      });
    }
  };

  function fryerTrayY(sides) {
    const s = sides[0].size;
    const bh = s * 1.28;
    let maxY = -Infinity;
    sides.forEach(function (slot) {
      maxY = Math.max(maxY, slot.y + 8 + bh * 0.38);
    });
    const oilBottom = maxY + 4;
    return oilBottom + 16;
  }

  Game.prototype.layout = function () {
    const r = this.round;
    const plateN = r ? r.plates.length : 2;
    const plates = [];
    for (let i = 0; i < plateN; i++) {
      plates.push({ i: i, x: 40 + i * 74, y: 292, r: 28 });
    }
    const cook = [];
    const cookN = r ? r.cook.length : 2;
    const cookSize = 59.4;
    if (cookN <= 2) {
      for (let i = 0; i < cookN; i++) {
        cook.push({
          i: i,
          x: 62 + i * 108,
          y: 392,
          r: 30,
          size: cookSize,
        });
      }
    } else {
      const spots = cookN === 3
        ? [{ x: 74, y: 384 }, { x: 162, y: 384 }, { x: 118, y: this.region && this.region.id === "smoothie" ? 466 : 436 }]
        : [{ x: 74, y: 384 }, { x: 162, y: 384 }, { x: 80, y: 452 }, { x: 162, y: 452 }];
      for (let i = 0; i < cookN; i++) {
        cook.push({ i: i, x: spots[i].x, y: spots[i].y, r: 30, size: cookSize });
      }
    }
    const side = [];
    const sideN = r ? r.side.length : 1;
    const sideSize = sideN === 1 ? 118 : sideN === 2 ? 88 : 74;
    const basketW = sideSize * 1.22;
    const stackedGrill = cookN > 2;
    if (sideN === 3) {
      const rowY = stackedGrill ? 548 : 536;
      side.push({ i: 0, x: 72, y: rowY, r: 48, size: sideSize });
      side.push({ i: 1, x: 172, y: rowY, r: 48, size: sideSize });
      side.push({ i: 2, x: 122, y: rowY + 62, r: 48, size: sideSize });
    } else {
      const basketSpan = sideN * basketW + (sideN - 1) * 4;
      const basketStart = 122 - basketSpan / 2 + basketW / 2;
      for (let i = 0; i < sideN; i++) {
        side.push({
          i: i,
          x: basketStart + i * (basketW + 4),
          y: sideN === 1 ? 528 : (stackedGrill ? 578 : 548),
          r: Math.max(32, sideSize * 0.7),
          size: sideSize,
        });
      }
    }
    const blend = [];
    const drinks = [];
    const drinkN = r ? r.drinks.length : 1;
    const drinkSlots = drinkN === 1
      ? [{ x: 312, y: 500, r: 58, size: 136 }]
      : drinkN === 2
        ? [{ x: 312, y: 430, r: 42, size: 92 }, { x: 312, y: 545, r: 42, size: 92 }]
        : [{ x: 312, y: 400, r: 32, size: 70 }, { x: 312, y: 490, r: 32, size: 70 }, { x: 312, y: 575, r: 32, size: 70 }];
    for (let i = 0; i < drinkN; i++) {
      drinks.push({ i: i, x: drinkSlots[i].x, y: drinkSlots[i].y, r: drinkSlots[i].r, size: drinkSlots[i].size });
    }

    const buttons = [];
    let trayY = null;
    const addRow = function (items, y, kind) {
      items.forEach(function (item, i) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        buttons.push({
          kind: kind,
          item: item,
          x: 12 + col * 186,
          y: y + row * 58,
          w: 176,
          h: 52,
        });
      });
    };
    if (this.mode === "playing") {
      const bases = this.region.bases.filter(function (b) {
        const food = AC.foodById(this.region, b.dish);
        return food && this.unlockedFoods().some(function (f) { return f.id === food.id; });
      }, this);
      const cooks = this.region.cookables.filter(function (c) {
        return this.unlockedFoods().some(function (f) { return f.id === c.dish; });
      }, this);
      const sides = this.region.sides.concat(this.region.foods.filter(function (f) {
        return f.kind === "side";
      }).map(function (f) {
        return { id: f.id, name: f.name, dish: f.id, station: "side" };
      })).filter(function (s, idx, arr) {
        return arr.findIndex(function (x) { return x.dish === s.dish; }) === idx &&
          this.unlockedFoods().some(function (f) { return f.id === s.dish; });
      }, this);
      // A cookable can already start the same dish at the side station (Tokyo gyoza).
      // Keep one button, matching the ingredient shown on the order ticket.
      const uniqueSides = sides.filter(function (s) {
        return !cooks.some(function (c) { return c.dish === s.dish && c.station === "side"; });
      });
      // Side dishes arrive complete; an unused base for one only occupies a plate.
      const usedBases = bases.filter(function (b) {
        const food = AC.foodById(this.region, b.dish);
        return food && food.base === b.id;
      }, this);
      const tray = [];
      usedBases.forEach(function (item) { tray.push({ kind: "base", item: item }); });
      cooks.forEach(function (item) { tray.push({ kind: "cook", item: item }); });
      uniqueSides.forEach(function (item) { tray.push({ kind: "side", item: item }); });
      this.unlockedToppings().forEach(function (item) { tray.push({ kind: "top", item: item }); });
      const buttonY = sideN === 1 && !stackedGrill ? 684 : Math.min(756, Math.max(684, fryerTrayY(side) + 50));
      trayY = buttonY - 48;
      const trayBottom = Math.min(trayY + 204, 840);
      const padTop = 10;
      const padBottom = 8;
      const rowGap = 6;
      const rowH = Math.max(56, (trayBottom - trayY - padTop - padBottom - rowGap) / 2);
      const topN = Math.ceil(tray.length / 2);
      const rows = [tray.slice(0, topN), tray.slice(topN)];
      const trayLeft = 18;
      const trayRight = 372;
      rows.forEach(function (row, rowIndex) {
        const n = row.length;
        if (!n) return;
        const slotW = Math.min(112, (trayRight - trayLeft) / n);
        const startX = trayLeft + ((trayRight - trayLeft) - slotW * n) / 2;
        const y = trayY + padTop + rowIndex * (rowH + rowGap);
        row.forEach(function (entry, i) {
          buttons.push({
            kind: entry.kind,
            item: entry.item,
            x: startX + i * slotW + 1,
            y: y,
            w: slotW - 2,
            h: rowH,
          });
        });
      });
    }
    return {
      customers: [0, 1, 2].map(function (i) { return { i: i, x: 70 + i * 125, y: 176 }; }),
      plates: plates,
      cook: cook,
      side: side,
      blend: blend,
      drinks: drinks,
      trash: { x: 352, y: 292, r: 24 },
      buttons: buttons,
      trayY: trayY,
    };
  };

  Game.prototype.buttonSprite = function (item) {
    if (this.region && AC.mex && AC.mex.buttonSprite) {
      const readable = AC.mex.buttonSprite(item, this.region);
      if (readable) return readable;
    }
    const food = item.dish ? AC.foodById(this.region, item.dish) : null;
    let sprite = food && food.sprite;
    if (item.id === "burgerbun") sprite = "assets/foods/bun_burger.webp";
    else if (item.id === "dogbun") sprite = "assets/foods/bun_hotdog.webp";
    else if (item.id === "patty") sprite = "assets/foods/patty_raw.webp";
    else if (item.id === "dog") sprite = "assets/foods/frank_raw.webp";
    else if (item.id === "fries" || item.dish === "fries") sprite = "assets/foods/fries.webp";
    else if (item.id === "rings" || item.dish === "rings") sprite = "assets/foods/onion_rings.webp";
    else if (item.id === "cheese") sprite = "assets/foods/topping_cheese.webp";
    else if (item.id === "chili") sprite = "assets/foods/topping_chili.webp";
    return sprite;
  };

  Game.prototype.syncLandTray = function () {
    const tray = this.ui.landTray;
    if (!tray) return;
    const show = this.landscape && this.mode === "playing" && this.round && !this.paused;
    tray.classList.toggle("hidden", !show);
    if (AC.mex) AC.mex.syncLandscape(this);
    if (!show) {
      tray.innerHTML = "";
      return;
    }
    const buttons = this.layout().buttons;
    const key = this.region.id + ":" + buttons.map(function (b) { return b.item.id; }).join("|");
    if (tray.dataset.key === key && tray.childElementCount === buttons.length) return;
    tray.dataset.key = key;
    tray.innerHTML = "";
    const self = this;
    buttons.forEach(function (b) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "land-tray-btn";
      btn.dataset.item = b.item.id;
      btn.setAttribute("aria-label", b.item.name || b.item.id);
      const sprite = self.buttonSprite(b.item);
      if (sprite) {
        const img = document.createElement("img");
        img.src = sprite;
        img.alt = "";
        btn.appendChild(img);
      } else {
        btn.textContent = b.item.name || b.item.id;
      }
      if (AC.mex) AC.mex.decorateLandButton(self, btn, b);
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (self.mode !== "playing" || self.paused) return;
        if (!self.ui.tutorial.classList.contains("hidden")) {
          self.ui.tutorial.classList.add("hidden");
          self.save.tutorialSeen = true;
          AC.save.persist(self.save);
        }
        AC.audio.tap();
        self.pressed = b.item.id;
        haptic(8);
        self.tapButton(b);
      });
      tray.appendChild(btn);
    });
  };

  Game.prototype.hit = function (x, y, cx, cy, r) {
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= r * r;
  };

  Game.prototype.onTap = function (x, y) {
    if (this.mode !== "playing" || !this.round || this.paused) return;
    if (!this.ui.tutorial.classList.contains("hidden")) {
      this.ui.tutorial.classList.add("hidden");
      this.save.tutorialSeen = true;
      AC.save.persist(this.save);
    }
    AC.audio.tap();
    const L = this.layout();
    if (this.hit(x, y, L.trash.x, L.trash.y, L.trash.r + 4)) {
      this.trashSelected();
      return;
    }
    for (let i = 0; i < L.buttons.length; i++) {
      const b = L.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.pressed = b.item.id;
        this.pop(b.x + b.w / 2, b.y + b.h / 2);
        haptic(8);
        this.tapButton(b);
        return;
      }
    }
    for (let i = 0; i < L.plates.length; i++) {
      if (this.hit(x, y, L.plates[i].x, L.plates[i].y, L.plates[i].r + 6)) {
        this.tapPlate(i);
        return;
      }
    }
    if (this.tapStation(x, y, L.cook, this.round.cook, 34)) return;
    if (this.tapStation(x, y, L.side, this.round.side, 36)) return;
    for (let i = 0; i < L.blend.length; i++) {
      if (this.hit(x, y, L.blend[i].x, L.blend[i].y, L.blend[i].r + 4)) {
        this.tapCookSlot(this.round.blend, i);
        return;
      }
    }
    for (let i = 0; i < L.drinks.length; i++) {
      if (this.hit(x, y, L.drinks[i].x, L.drinks[i].y, L.drinks[i].r + 6)) {
        this.serveDrink(i);
        return;
      }
    }
    for (let i = 0; i < 3; i++) {
      if (this.round.coins[i] && this.hit(x, y, 70 + i * 125, 250, 28)) {
        this.collectCoins(i);
        return;
      }
    }
    for (let i = 0; i < L.customers.length; i++) {
      const c = L.customers[i];
      if (x >= c.x - 58 && x <= c.x + 58 && y >= 62 && y <= 248) {
        this.tapCustomer(i);
        return;
      }
    }
  };

  Game.prototype.tapButton = function (b) {
    if (b.kind === "base") this.placeBase(b.item);
    else if (b.kind === "cook") {
      const slots = b.item.station === "side" ? this.round.side : this.round.cook;
      const speed = b.item.station === "side" ? this.save.upgrades.frySpeed : this.save.upgrades.cookSpeed;
      this.startCook(b.item, slots, speed);
    }
    else if (b.kind === "side") this.startCook(b.item, this.round.side, this.save.upgrades.frySpeed);
    else if (b.kind === "top") this.addTopping(b.item.id);
  };

  Game.prototype.placeBase = function (base) {
    let idx = this.round.selected;
    if (this.round.plates[idx] && (this.round.plates[idx].base || this.round.plates[idx].dishId || this.round.plates[idx].sideId)) {
      idx = this.round.plates.findIndex(function (p) { return !p.base && !p.dishId && !p.sideId; });
    }
    if (idx < 0) {
      this.popup(195, 300, "No open plate", "#ffd166");
      return;
    }
    const plate = this.emptyPlate();
    plate.base = base.id;
    plate.food = null;
    this.round.plates[idx] = plate;
    this.round.selected = idx;
    const spot = this.layout().plates[idx];
    this.pop(spot.x, spot.y);
    haptic(8);
  };

  Game.prototype.sideFoods = function () {
    return this.unlockedFoods().filter(function (food) {
      return food.station === "side" || food.kind === "side";
    });
  };

  Game.prototype.startSideFromTap = function () {
    const choices = this.sideFoods();
    if (!choices.length) {
      this.popup(195, 468, "Unlock a fryer item", "#ffd166");
      return;
    }
    let food = null;
    const customer = this.lowestPatienceMatch(function (c) {
      return c.needed.some(function (n) {
        return !n.done && choices.some(function (choice) { return choice.id === n.id; });
      });
    });
    if (customer >= 0) {
      const need = this.round.customers[customer].needed.find(function (n) {
        return !n.done && choices.some(function (choice) { return choice.id === n.id; });
      });
      food = need && need.food;
    }
    if (!food) food = choices.find(function (choice) { return choice.id === "fries"; }) || choices[0];
    this.startCook({ dish: food.id, station: "side" }, this.round.side, this.save.upgrades.frySpeed);
  };

  Game.prototype.startCook = function (item, slots, speed) {
    const slot = slots.find(function (s) { return !s.item; });
    if (!slot) {
      this.popup(195, 400, "Station full", "#ffd166");
      return;
    }
    const food = AC.foodById(this.region, item.dish);
    if (!food) {
      this.popup(195, 400, "Can't cook that", "#ffd166");
      return;
    }
    slot.item = {
      uid: uid(),
      source: item,
      food: food,
      state: "cooking",
      elapsed: 0,
      cookTime: AC.cookTime(food, speed, this.qa, this.playGlobal(), this.playTour()),
      burnTime: AC.burnWindow(food, this.save.upgrades.burnGuard, this.qa),
      progress: 0,
      readyFor: 0,
    };
    const L = this.layout();
    const list = slots === this.round.side ? L.side : L.cook;
    const spot = list[slots.indexOf(slot)];
    if (spot) this.pop(spot.x, spot.y);
    haptic(8);
  };

  Game.prototype.tapStation = function (x, y, layoutSlots, slots, radius) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < layoutSlots.length; i++) {
      const rad = Math.max(radius, layoutSlots[i].r || 0);
      const dx = x - layoutSlots[i].x;
      const dy = y - layoutSlots[i].y;
      const dist = dx * dx + dy * dy;
      if (dist <= rad * rad && dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    if (best < 0) return false;
    this.tapCookSlot(slots, best);
    return true;
  };

  Game.prototype.lowestPatienceMatch = function (predicate) {
    let best = -1;
    let patience = Infinity;
    this.round.customers.forEach(function (c, i) {
      if (!c || c.leave > 0) return;
      if (!predicate(c)) return;
      if (c.patience < patience) {
        patience = c.patience;
        best = i;
      }
    });
    return best;
  };

  Game.prototype.plateWantedBy = function (plate) {
    const self = this;
    return this.lowestPatienceMatch(function (c) {
      return c.needed.some(function (n) { return !n.done && self.plateMatches(plate, n); });
    });
  };

  Game.prototype.serveHint = function (dishId, toppings) {
    const wants = [];
    this.round.customers.forEach(function (c) {
      if (!c || c.leave > 0) return;
      c.needed.forEach(function (n) {
        if (!n.done && n.id === dishId) wants.push(n);
      });
    });
    if (!wants.length) return "No match!";
    const need = wants[0];
    const missing = (need.toppings || []).filter(function (t) { return (toppings || []).indexOf(t) === -1; });
    if (missing.length) {
      const top = AC.toppingById(this.region, missing[0]);
      return "Add " + (top ? top.name : missing[0]) + "!";
    }
    return "No match!";
  };

  Game.prototype.tapPlate = function (index) {
    const plate = this.round.plates[index];
    this.round.selected = index;
    if (!plate || !plate.ready) return;
    const match = this.plateWantedBy(plate);
    if (match >= 0) {
      this.serveCustomer(match);
      return;
    }
    this.flashHint(this.serveHint(plate.dishId, plate.toppings || []));
  };

  Game.prototype.tapCustomer = function (index) {
    const customer = this.round.customers[index];
    if (!customer || customer.leave > 0) return;
    const self = this;
    const plateIndex = this.round.plates.findIndex(function (plate) {
      return plate && plate.ready && customer.needed.some(function (n) {
        return !n.done && self.plateMatches(plate, n);
      });
    });
    if (plateIndex >= 0) {
      this.round.selected = plateIndex;
      this.serveCustomer(index);
      return;
    }
    const wantsDrink = customer.needed.some(function (n) { return !n.done && n.food && n.food.kind === "drink"; });
    if (wantsDrink) {
      const cup = this.round.drinks.findIndex(function (d) { return d && d.ready; });
      if (cup >= 0) {
        this.serveDrink(cup, index);
        return;
      }
    }
    const stationHit = this.takeReadyForCustomer(index);
    if (stationHit) return;

    const plain = this.round.plates.find(function (plate) {
      return plate && plate.ready && customer.needed.some(function (n) { return !n.done && n.id === plate.dishId; });
    });
    if (plain) {
      this.flashHint(this.serveHint(plain.dishId, plain.toppings || []));
      return;
    }
    this.flashHint("No match!");
  };

  Game.prototype.takeReadyForCustomer = function (index) {
    const customer = this.round.customers[index];
    const groups = [this.round.side, this.round.cook];
    for (let g = 0; g < groups.length; g++) {
      for (let i = 0; i < groups[g].length; i++) {
        const item = groups[g][i].item;
        if (!item || (item.state !== "ready" && item.state !== "warning")) continue;
        const food = item.food;
        const wants = customer.needed.some(function (n) {
          if (n.done || n.id !== food.id) return false;
          if (food.kind !== "build") return true;
          return !(n.toppings && n.toppings.length);
        });
        if (!wants) continue;
        this.tapCookSlot(groups[g], i);
        const plateIndex = this.round.plates.findIndex(function (plate) {
          return plate && plate.ready && plate.dishId === food.id;
        });
        if (plateIndex >= 0 && this.plateWantedBy(this.round.plates[plateIndex]) === index) {
          this.round.selected = plateIndex;
          this.serveCustomer(index);
        } else if (plateIndex >= 0 && this.plateMatches(this.round.plates[plateIndex], customer.needed.find(function (n) { return !n.done && n.id === food.id; }) || {})) {
          this.round.selected = plateIndex;
          this.serveCustomer(index);
        }
        return true;
      }
    }
    return false;
  };

  Game.prototype.tapCookSlot = function (slots, idx) {
    const slot = slots[idx];
    if (!slot) return;
    if (!slot.item) {
      if (slots === this.round.side) this.startSideFromTap();
      return;
    }
    const item = slot.item;
    if (item.state === "cooking") {
      this.popup(195, 400, "Not ready!", "#ffe08a");
      return;
    }
    if (item.state === "burnt") {
      slot.item = null;
      this.puff(195, slots === this.round.side ? 468 : 378);
      this.popup(195, 360, "Trashed", "#ddd");
      AC.audio.fail();
      return;
    }
    const L = this.layout();
    const list = slots === this.round.side ? L.side : L.cook;
    const from = list[idx] || { x: 52, y: 378 };
    if (this.placeCooked(item)) {
      slot.item = null;
      const plate = this.layout().plates[this.round.selected];
      const sprite = item.food.id === "burger" ? "assets/foods/patty_cooked.webp"
        : item.food.id === "hotdog" ? "assets/foods/frank_cooked.webp"
        : item.food.id === "fries" ? "assets/foods/basket_fries.webp"
        : item.food.id === "rings" ? "assets/foods/basket_rings.webp"
        : item.food.sprite;
      if (plate) this.fly(sprite, from.x, from.y, plate.x, plate.y - 6, 34);
      this.pop(plate ? plate.x : from.x, plate ? plate.y : from.y);
    }
  };

  Game.prototype.platesFull = function () {
    this.round.plateShake = 0.35;
    this.popup(195, 300, "Plates full!", "#ffd166", true);
    AC.audio.fail();
  };

  Game.prototype.puff = function (x, y) {
    for (let i = 0; i < 8; i++) {
      this.round.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 80,
        vy: -30 - Math.random() * 50,
        life: 0.45,
      });
    }
  };

  Game.prototype.emptyPlateIndex = function () {
    const selected = this.round.selected;
    const chosen = this.round.plates[selected];
    if (chosen && !chosen.base && !chosen.dishId && !chosen.sideId) return selected;
    return this.round.plates.findIndex(function (p) {
      return !p.base && !p.dishId && !p.sideId;
    });
  };

  Game.prototype.customerWants = function (food, toppings) {
    return this.lowestPatienceMatch(function (c) {
      return c.needed.some(function (n) {
        return !n.done && n.id === food.id && (food.kind !== "build" || sameSet(n.toppings || [], toppings || []));
      });
    });
  };

  Game.prototype.placeCooked = function (item) {
    const food = item.food;
    if (!food) return false;

    if (food.kind === "side" || food.kind === "drink" || !food.base) {
      const customer = this.customerWants(food, []);
      if (customer >= 0) {
        const before = this.round.served;
        this.round.held = { food: food, toppings: [], dishId: food.id };
        this.serveCustomer(customer);
        if (this.round.served > before) return true;
        this.round.held = null;
      }
      const idx = this.emptyPlateIndex();
      if (idx < 0) {
        this.platesFull();
        return false;
      }
      this.round.plates[idx] = {
        base: null,
        dishId: food.id,
        sideId: food.kind === "side" ? food.id : null,
        toppings: [],
        food: food,
        ready: true,
        burnt: false,
      };
      this.round.selected = idx;
      return true;
    }

    let idx = this.round.plates.findIndex(function (p) {
      return p.base === food.base && !p.dishId;
    });
    if (idx < 0) idx = this.emptyPlateIndex();
    if (idx < 0) {
      this.platesFull();
      return false;
    }
    const plate = this.round.plates[idx].base ? this.round.plates[idx] : this.emptyPlate();
    if (!plate.base) plate.base = food.base;
    plate.dishId = food.id;
    plate.toppings = plate.toppings || [];
    plate.food = this.displayFood(food, plate.toppings);
    plate.ready = true;
    plate.burnt = false;
    this.round.plates[idx] = plate;
    this.round.selected = idx;
    return true;
  };

  Game.prototype.displayFood = function (food, toppings) {
    if (food.id === "burger" && toppings.indexOf("cheese") !== -1) {
      return { id: "burger", name: "Cheeseburger", sprite: "assets/foods/cheeseburger.webp", pay: food.pay, kind: "build" };
    }
    if (food.id === "hotdog" && toppings.indexOf("chili") !== -1) {
      return { id: "hotdog", name: "Chili Dog", sprite: "assets/foods/chilidog.webp", pay: food.pay, kind: "build" };
    }
    return food;
  };

  Game.prototype.addTopping = function (toppingId) {
    let idx = this.round.plates.findIndex(function (p) {
      if (!p.ready || !p.dishId || p.toppings.indexOf(toppingId) !== -1) return false;
      const food = AC.foodById(this.region, p.dishId);
      return food && food.kind === "build" && (!food.topping || food.topping === toppingId);
    }, this);
    if (idx < 0) idx = this.round.selected;
    this.round.selected = idx;
    const plate = this.round.plates[idx];
    if (!plate || !plate.ready || !plate.dishId) {
      this.popup(195, 300, "Build the dish first", "#ffd166");
      return;
    }
    const food = AC.foodById(this.region, plate.dishId);
    if (!food || food.kind !== "build") {
      this.popup(195, 300, "No toppings on that", "#ffd166");
      return;
    }
    if (food.topping && food.topping !== toppingId) {
      this.flashHint("That topping is for another dish");
      return;
    }
    if (plate.toppings.indexOf(toppingId) !== -1) return;
    plate.toppings = [toppingId];
    plate.food = this.displayFood(food, plate.toppings);
    const spot = this.layout().plates[idx];
    if (spot) {
      this.pop(spot.x, spot.y);
      this.fly(AC.mex && AC.mex.toppingSprite(toppingId) ? AC.mex.toppingSprite(toppingId) : "assets/foods/topping_cheese.webp", spot.x, spot.y + 40, spot.x, spot.y - 4, 22);
    }
    haptic(8);
  };

  Game.prototype.tryAutoServe = function () {
    const plate = this.round.plates[this.round.selected];
    if (!plate || !plate.ready) return;
    const idx = this.round.customers.findIndex(function (c) {
      return c && c.leave <= 0 && c.needed.some(function (n) {
        return !n.done && this.plateMatches(plate, n);
      }, this);
    }, this);
    if (idx >= 0) this.serveCustomer(idx);
  };

  Game.prototype.plateMatches = function (plate, need) {
    if (!plate || !plate.ready) return false;
    if (plate.dishId !== need.id) return false;
    if (need.food.kind !== "build") return true;
    return sameSet(plate.toppings || [], need.toppings || []);
  };

  Game.prototype.serveCustomer = function (index) {
    const customer = this.round.customers[index];
    if (!customer || customer.leave > 0) return;
    const plate = this.round.plates[this.round.selected];
    const held = this.round.held;
    let source = null;
    if (held && held.food && (held.food.kind === "drink" || held.food.kind === "side" || !held.food.base)) {
      source = { held: held, dishId: held.dishId || held.food.id, toppings: [] };
    } else if (plate && plate.ready) source = { plate: plate, dishId: plate.dishId, toppings: plate.toppings || [] };
    else if (held && held.food) source = { held: held, dishId: held.dishId || held.food.id, toppings: held.toppings || [] };
    if (!source) {
      this.popup(70 + index * 125, 140, "Select a plate", "#fff");
      return;
    }
    const need = customer.needed.find(function (n) { return !n.done && n.id === source.dishId; });
    if (!need) {
      this.flashHint("Wrong dish");
      return;
    }
    if (need.food.kind === "build" && !sameSet(source.toppings, need.toppings)) {
      const missing = need.toppings.filter(function (t) { return source.toppings.indexOf(t) === -1; });
      const extra = source.toppings.filter(function (t) { return need.toppings.indexOf(t) === -1; });
      const bits = [];
      if (missing.length) bits.push("Need " + missing.join(", "));
      if (extra.length) bits.push("Extra " + extra.join(", "));
      this.flashHint(bits.join(" · ") || "Toppings don't match");
      return;
    }
    need.done = true;
    const serveSprite = (source.plate && source.plate.food && source.plate.food.sprite) || (source.held && source.held.food && source.held.food.sprite);
    const fromPlate = this.layout().plates[this.round.selected];
    const drinkServe = source.held && source.held.food && source.held.food.kind === "drink";
    if (source.plate) this.round.plates[this.round.selected] = this.emptyPlate();
    if (source.held) this.round.held = null;
    this.fly(serveSprite, drinkServe ? 322 : (fromPlate ? fromPlate.x : 195), drinkServe ? 418 : (fromPlate ? fromPlate.y : 292), 70 + index * 125, 168, 36);
    this.sparkle(70 + index * 125, 168);
    haptic(this.round.combo >= 1 ? [12, 30, 12] : 14);
    const pay = AC.dishPay(need.food, need.toppings.length, this.save.upgrades.payout, this.playTour());
    this.round.combo = Math.min(8, (this.round.combo || 0) + 1);
    this.round.comboTimer = 4.2;
    this.round.maxCombo = Math.max(this.round.maxCombo, this.round.combo);
    let gained = Math.round(pay * (1 + (this.round.combo - 1) * 0.15)) + Math.round(pay * 0.15);
    if (this.round.fever > 0 || this.round.combo >= 3) gained = Math.round(gained * 1.25);
    if (customer.vip) {
      const quick = customer.patience / customer.patienceMax > 0.45;
      gained += Math.round(pay * (quick ? 0.85 : 0.35));
      if (quick) this.popup(70 + index * 125, 118, "VIP tip!", "#ffd166", true);
    }
    if (this.round.lastCall) gained *= 2;
    if (this.round.combo >= 3) {
      this.round.fever = 6;
      this.round.feverHit = true;
      this.popup(195, 168, "COMBO FEVER", "#ffd166", true);
    } else if (this.round.combo >= 2) {
      this.popup(195, 168, "Combo x" + this.round.combo, "#7CFFB2", true);
    }
    this.round.served += 1;
    if (customer.needed.every(function (n) { return n.done; }) && customer.vip) {
      this.round.vipsServed = (this.round.vipsServed || 0) + 1;
    }
    AC.audio.serveChime();
    this.popup(70 + index * 125, 140, "+$" + gained, "#ffe08a", true);
    customer.mood = "happy";
    customer.purse = (customer.purse || 0) + gained;
    if (customer.needed.every(function (n) { return n.done; })) {
      customer.leave = 0.45;
      customer.paid = false;
    }
    this.refreshMissions(false);
  };

  Game.prototype.dropCoins = function (index, amount) {
    this.round.coins[index] = { amount: amount, age: 0 };
  };

  Game.prototype.collectCoins = function (index) {
    const pile = this.round.coins[index];
    if (!pile) return false;
    this.round.cash += pile.amount;
    this.round.coinsCollected = (this.round.coinsCollected || 0) + 1;
    this.round.coins[index] = null;
    AC.audio.cash();
    this.refreshMissions(false);
    if (this.round.combo >= 2) {
      AC.audio.comboFanfare(this.round.combo);
      haptic([12, 30, 12]);
    } else haptic(14);
    this.fly(AC.PROPS.coin, 70 + index * 125, 250, 292, 28, 22);
    this.cashBump = 0.28;
    if (this.ui.cashText && this.ui.cashText.parentElement) {
      this.ui.cashText.parentElement.classList.remove("bump");
      void this.ui.cashText.parentElement.offsetWidth;
      this.ui.cashText.parentElement.classList.add("bump");
    }
    this.popup(70 + index * 125, 250, "+$" + pile.amount, "#ffe08a", true);
    return true;
  };

  Game.prototype.collectAllCoins = function () {
    for (let i = 0; i < this.round.coins.length; i++) this.collectCoins(i);
  };

  Game.prototype.updateDrinks = function (dt) {
    const refill = AC.drinkRefillTime({
      upgrades: this.save.upgrades,
      globalRound: this.playGlobal(),
      tour: this.playTour(),
    }, this.qa);
    this.round.drinks.forEach(function (cup) {
      if (cup.ready) return;
      cup.refill += dt;
      if (cup.refill >= refill) {
        cup.ready = true;
        cup.refill = 0;
      }
    });
  };

  Game.prototype.serveDrink = function (cupIndex, customerIndex) {
    const cup = this.round.drinks[cupIndex];
    if (!cup || !cup.ready) {
      this.popup(310, 500, "Refilling...", "#ffe08a");
      return;
    }
    const drink = this.unlockedFoods().find(function (f) { return f.kind === "drink"; });
    if (!drink) return;
    let idx = customerIndex;
    if (idx == null || idx < 0) {
      idx = this.lowestPatienceMatch(function (c) {
        return c.needed.some(function (n) { return !n.done && n.id === drink.id; });
      });
    }
    if (idx < 0) {
      this.flashHint("No match!");
      return;
    }
    cup.ready = false;
    cup.refill = 0;
    this.round.held = { food: drink, dishId: drink.id, toppings: [] };
    const before = this.round.served;
    this.serveCustomer(idx);
    if (this.round.served === before) {
      cup.ready = true;
      this.round.held = null;
    }
  };

  Game.prototype.flashHint = function (text) {
    this.round.flash = 0.8;
    this.round.hint = text;
    this.popup(195, 250, text, "#ffb4a8", true);
    AC.audio.fail();
  };

  Game.prototype.trashSelected = function () {
    let trashed = false;
    const plate = this.round.plates[this.round.selected];
    if (plate && (plate.base || plate.dishId || plate.sideId)) {
      this.round.plates[this.round.selected] = this.emptyPlate();
      trashed = true;
    }
    if (this.round.held) {
      this.round.held = null;
      trashed = true;
    }
    [this.round.cook, this.round.side, this.round.blend].forEach(function (slots) {
      slots.forEach(function (slot) {
        if (slot.item && slot.item.state === "burnt") {
          slot.item = null;
          trashed = true;
        }
      });
    });
    if (trashed) this.popup(348, 250, "Trashed", "#ddd");
  };

  Game.prototype.buildMissions = function () {
    const n = this.playGlobal();
    const tour = this.playTour();
    const comboNeed = n <= 2 ? 2 : n >= 8 || tour > 1 ? 4 : 3;
    const orderNeed = n <= 2 ? 4 : n <= 5 ? 5 : 6 + Math.min(2, Math.max(0, tour - 1));
    const coinNeed = n <= 2 ? 4 : n <= 5 ? 6 : 8;
    const vipNeed = n <= 3 && tour === 1 ? 1 : 2;
    const bonus = 6 + Math.min(12, n + (tour - 1) * 2);
    const pool = [
      { id: "combo", label: "Hit a " + comboNeed + "x Combo", short: comboNeed + "x Combo", target: comboNeed, bonus: bonus },
      { id: "orders", label: "Serve " + orderNeed + " Orders", short: "Orders", target: orderNeed, bonus: bonus },
      { id: "coins", label: "Collect " + coinNeed + " Coins", short: "Coins", target: coinNeed, bonus: bonus },
      { id: "noburn", label: "Burn Zero Food", short: "No Burns", target: 1, bonus: bonus + 2, endOnly: true },
    ];
    if (n >= 2 || tour > 1) {
      pool.push({
        id: "vip",
        label: vipNeed === 1 ? "Serve a VIP" : "Serve " + vipNeed + " VIPs",
        short: "VIP",
        target: vipNeed,
        bonus: bonus + 2,
      });
      pool.push({ id: "fever", label: "Trigger Combo Fever", short: "Fever", target: 1, bonus: bonus + 1 });
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const count = n <= 1 ? 2 : 3;
    return pool.slice(0, count).map(function (mission) {
      return {
        id: mission.id,
        label: mission.label,
        short: mission.short,
        target: mission.target,
        bonus: mission.bonus,
        endOnly: !!mission.endOnly,
        progress: 0,
        done: false,
        failed: false,
      };
    });
  };

  Game.prototype.missionValue = function (mission) {
    const r = this.round;
    if (!r) return 0;
    if (mission.id === "combo") return r.maxCombo || 0;
    if (mission.id === "orders") return r.served || 0;
    if (mission.id === "coins") return r.coinsCollected || 0;
    if (mission.id === "vip") return r.vipsServed || 0;
    if (mission.id === "fever") return r.feverHit ? 1 : 0;
    if (mission.id === "noburn") return (r.burned || 0) > 0 ? 0 : 1;
    return 0;
  };

  Game.prototype.refreshMissions = function (allowEnd) {
    const r = this.round;
    if (!r || !r.missions) return;
    const self = this;
    r.missions.forEach(function (mission) {
      if (mission.done || mission.failed) return;
      if (mission.id === "noburn") {
        if ((r.burned || 0) > 0) {
          mission.failed = true;
          mission.progress = 0;
          return;
        }
        if (allowEnd) self.completeMission(mission);
        return;
      }
      mission.progress = Math.min(mission.target, self.missionValue(mission));
      if (mission.progress >= mission.target) self.completeMission(mission);
    });
    this.renderMissionStrip();
  };

  Game.prototype.completeMission = function (mission) {
    if (!mission || mission.done) return;
    mission.done = true;
    mission.failed = false;
    mission.progress = mission.target;
    this.round.missionBonus = (this.round.missionBonus || 0) + mission.bonus;
    this.save.cash += mission.bonus;
    this.save.lifetimeCash += mission.bonus;
    AC.save.persist(this.save);
    if (this.mode === "playing") {
      AC.audio.missionComplete();
      haptic([10, 24, 10]);
      this.showMissionToast("Mission complete · +$" + mission.bonus);
      this.popup(195, 268, mission.short + " +$" + mission.bonus, "#7CFFB2", true);
    }
  };

  Game.prototype.renderMissionStrip = function () {
    if (!this.ui.missionStrip || !this.round || !this.round.missions) return;
    const html = this.round.missions.map(function (mission) {
      let text = mission.short;
      if (mission.id === "combo") text = mission.target + "x";
      else if (mission.id === "orders") text = "Ord";
      else if (mission.id === "coins") text = "Coin";
      else if (mission.id === "noburn") text = "No Burn";
      else if (mission.id === "vip") text = "VIP";
      else if (mission.id === "fever") text = "Fever";
      let cls = "mission-pill";
      if (mission.done) {
        text += " ✓";
        cls += " done";
      } else if (mission.failed) {
        text += " ✗";
        cls += " failed";
      } else if (mission.target > 1) {
        text += " " + mission.progress + "/" + mission.target;
      }
      return "<span class='" + cls + "'>" + text + "</span>";
    }).join("");
    if (this._missionHtml !== html) {
      this._missionHtml = html;
      this.ui.missionStrip.innerHTML = html;
    }
  };

  Game.prototype.renderResultsMissions = function () {
    const r = this.round;
    if (!this.ui.resultsMissions) return;
    const missions = (r && r.missions) || [];
    this.ui.resultsMissions.innerHTML = missions.map(function (mission) {
      const state = mission.done ? "done" : "miss";
      const mark = mission.done ? "✓" : "○";
      const reward = mission.done ? "+$" + mission.bonus : "Missed";
      return "<div class='results-mission " + state + "'><span>" + mark + " " + mission.label +
        "</span><span>" + reward + "</span></div>";
    }).join("");
    if (this.ui.resultsBonus) {
      const bonus = (r && r.missionBonus) || 0;
      this.ui.resultsBonus.textContent = bonus ? "Mission bonus +$" + bonus : "No mission bonus this shift";
    }
  };

  Game.prototype.shopNudge = function (stars, earned, goal) {
    const cash = this.save.cash;
    const options = [];
    const self = this;
    AC.UPGRADES.forEach(function (up) {
      const level = self.save.upgrades[up.id] | 0;
      if (level >= up.max) return;
      options.push({ name: up.name, cost: AC.upgradeCost(up, level, self.save.tour) });
    });
    this.region.toppings.filter(function (t) { return !t.start; }).forEach(function (top) {
      const have = (self.save.unlockedToppings[self.region.id] || []).indexOf(top.id) !== -1;
      if (!have) options.push({ name: top.name, cost: AC.unlockCost(top.unlock, self.save.tour) });
    });
    this.region.foods.filter(function (f) { return !f.start; }).forEach(function (food) {
      const have = (self.save.unlockedFoods[self.region.id] || []).indexOf(food.id) !== -1;
      if (!have) options.push({ name: food.name, cost: AC.unlockCost(food.unlock, self.save.tour) });
    });
    options.sort(function (a, b) { return a.cost - b.cost; });
    const affordable = options.filter(function (item) { return cash >= item.cost; });
    if (affordable.length) {
      const pickItem = affordable[0];
      return "Ready in Shop: " + pickItem.name + " ($" + pickItem.cost + ")!";
    }
    if (options.length) {
      const next = options[0];
      return "$" + Math.max(0, next.cost - cash) + " away from " + next.name + "!";
    }
    const thresholds = AC.starThresholds(goal);
    if (stars < 1) return "$" + Math.max(0, thresholds.one - earned) + " away from 1 star!";
    if (stars < 2) return "$" + Math.max(0, thresholds.two - earned) + " away from 2 stars!";
    if (stars < 3) return "$" + Math.max(0, thresholds.three - earned) + " away from 3 stars!";
    return "Cart is fully upgraded. Chase a cleaner combo next shift!";
  };

  Game.prototype.triggerLastCall = function () {
    if (!this.round || this.round.lastCall) return;
    this.round.lastCall = true;
    if (this.ui.timerWrap) this.ui.timerWrap.classList.add("last-call");
    this.showLastCallBanner();
    AC.audio.lastCall();
    haptic([16, 40, 16]);
  };

  Game.prototype.showLastCallBanner = function () {
    const el = this.ui.lastCallBanner;
    if (!el) return;
    el.classList.remove("hidden");
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    clearTimeout(this.lastCallTimer);
    this.lastCallTimer = setTimeout(function () {
      el.classList.add("hidden");
    }, 1500);
  };

  Game.prototype.showMissionToast = function (text) {
    const el = this.ui.missionToast;
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden");
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    clearTimeout(this.missionToastTimer);
    this.missionToastTimer = setTimeout(function () {
      el.classList.add("hidden");
    }, 1600);
  };

  Game.prototype.hideCallouts = function () {
    clearTimeout(this.lastCallTimer);
    clearTimeout(this.missionToastTimer);
    if (this.ui.lastCallBanner) this.ui.lastCallBanner.classList.add("hidden");
    if (this.ui.missionToast) this.ui.missionToast.classList.add("hidden");
  };

  Game.prototype.endRound = function () {
    if (this.mode !== "playing") return;
    this.mode = "results";
    this.paused = false;
    if (this.ui.pauseModal) this.ui.pauseModal.classList.add("hidden");
    AC.audio.stopLoops();
    this.collectAllCoins();
    this.refreshMissions(true);
    const r = this.round;
    const earned = r.cash + (r.missionBonus || 0);
    const stars = AC.starsForCash(earned, r.goal);
    const key = this.roundKey(this.playTour(), this.playRegionIndex(), this.playRound());
    const prevStars = this.save.bestStars[key] | 0;
    const prevCash = this.save.bestCash[key] | 0;
    if (stars > prevStars) this.save.bestStars[key] = stars;
    if (earned > prevCash) this.save.bestCash[key] = earned;
    let mastery = 0;
    if (stars >= 3 && !this.save.masteryClaimed[key]) {
      mastery = 25;
      this.save.masteryClaimed[key] = true;
      this.save.cash += mastery;
      this.save.lifetimeCash += mastery;
    }
    this.lastStars = stars;
    this.save.cash += r.cash;
    this.save.lifetimeCash += r.cash;
    this.save.roundsCleared += 1;
    AC.save.persist(this.save);
    this.hideCallouts();
    this.ui.hud.classList.add("hidden");
    this.ui.tutorial.classList.add("hidden");
    if (this.ui.landTray) this.ui.landTray.classList.add("hidden");
    this.ui.results.classList.remove("hidden");
    if (this.ui.resultsTitle) this.ui.resultsTitle.textContent = stars > 0 ? "Shift Complete!" : "Shift Failed";
    this.ui.resultsStars.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const img = document.createElement("img");
      img.src = AC.PROPS.star;
      img.alt = "";
      img.className = i < stars ? "star-on" : "star-off";
      this.ui.resultsStars.appendChild(img);
    }
    this.rollResultsCash(earned + mastery);
    this.ui.resultsGoal.textContent = "Goal $" + r.goal + " · Served " + r.served;
    this.ui.resultsCombo.textContent = "Best combo x" + Math.max(1, r.maxCombo);
    if (this.ui.resultsMastery) this.ui.resultsMastery.classList.toggle("hidden", !mastery);
    this.renderResultsMissions();
    if (this.ui.resultsNudge) this.ui.resultsNudge.textContent = this.shopNudge(stars, earned, r.goal);
    if (this.ui.resultsContinueBtn) {
      this.ui.resultsContinueBtn.textContent = stars > 0 ? (this.replaying ? "Back to Menu" : "Next Round") : "Retry";
    }
    if (this.qa) {
      const self = this;
      setTimeout(function () {
        if (self.mode === "results") self.openShop();
      }, 250);
    }
  };

  Game.prototype.rollResultsCash = function (total) {
    const el = this.ui.resultsCash;
    if (!el) return;
    const start = performance.now();
    const dur = this.qa ? 120 : 700;
    const tick = function (now) {
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      el.textContent = "+$" + Math.round(total * t);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  Game.prototype.continueFromResults = function () {
    if ((this.lastStars | 0) <= 0) {
      this.ui.results.classList.add("hidden");
      this.startRound();
      return;
    }
    if (this.replaying) {
      this.showTitle();
      return;
    }
    this.advanceProgress();
    this.shift = null;
    this.ui.results.classList.add("hidden");
    this.startRound();
  };

  Game.prototype.pauseGame = function () {
    if (this.mode !== "playing" || this.paused) return;
    this.paused = true;
    AC.audio.stopLoops();
    this.hideCallouts();
    if (this.ui.pauseModal) this.ui.pauseModal.classList.remove("hidden");
    this.syncMuteButton();
    this.syncLandTray();
  };

  Game.prototype.resumeGame = function () {
    this.paused = false;
    if (this.ui.pauseModal) this.ui.pauseModal.classList.add("hidden");
    this.syncLandTray();
  };

  Game.prototype.syncDailyBonus = function () {
    if (!this.ui.dailyBonusBtn) return;
    const today = this.localDateStamp();
    const claimed = this.save.lastDailyDate === today;
    this.ui.dailyBonusBtn.classList.toggle("hidden", claimed);
    if (claimed) return;
    const yesterday = this.localDateStamp(new Date(Date.now() - 86400000));
    const streak = this.save.lastDailyDate === yesterday ? (this.save.dailyStreak | 0) + 1 : 1;
    const reward = this.dailyReward(streak);
    if (this.ui.dailyBonusMeta) this.ui.dailyBonusMeta.textContent = "Day " + Math.min(7, streak) + " streak";
    if (this.ui.dailyBonusCash) this.ui.dailyBonusCash.textContent = "+$" + reward;
  };

  Game.prototype.claimDailyBonus = function () {
    const today = this.localDateStamp();
    if (this.save.lastDailyDate === today) return;
    const yesterday = this.localDateStamp(new Date(Date.now() - 86400000));
    const streak = this.save.lastDailyDate === yesterday ? (this.save.dailyStreak | 0) + 1 : 1;
    const reward = this.dailyReward(streak);
    this.save.dailyStreak = streak;
    this.save.lastDailyDate = today;
    this.save.cash += reward;
    this.save.lifetimeCash += reward;
    AC.save.persist(this.save);
    this.ui.titleCash.textContent = "$" + this.save.cash;
    this.syncShopReadyBadge();
    this.syncDailyBonus();
    AC.audio.cash();
    this.showBonusToast("Daily Bonus +$" + reward);
  };

  Game.prototype.showBonusToast = function (text) {
    const el = this.ui.bonusToast || this.ui.missionToast;
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden");
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    clearTimeout(this.bonusToastTimer);
    this.bonusToastTimer = setTimeout(function () {
      el.classList.add("hidden");
    }, 1600);
  };

  Game.prototype.openTourMap = function () {
    if (!this.ui.tourMap) return;
    this.mode = "map";
    this.ui.title.classList.add("hidden");
    if (this.ui.bonusToast) this.ui.bonusToast.classList.add("hidden");
    this.ui.tourMap.classList.remove("hidden");
    this.renderTourMap();
  };

  Game.prototype.closeTourMap = function () {
    if (this.ui.tourMap) this.ui.tourMap.classList.add("hidden");
    this.showTitle();
  };

  Game.prototype.renderTourMap = function () {
    const self = this;
    if (!this.ui.tourMapList) return;
    if (this.ui.tourMapMeta) this.ui.tourMapMeta.textContent = "World Tour " + this.save.tour;
    if (this.ui.tourMapCash) this.ui.tourMapCash.textContent = "$" + this.save.cash;
    const frontier = this.save.globalRound;
    this.ui.tourMapList.innerHTML = "";
    const tours = Math.max(1, this.save.tour);
    for (let tour = 1; tour <= tours; tour++) {
      AC.REGIONS.forEach(function (region, regionIndex) {
        const block = document.createElement("div");
        block.className = "tour-alley";
        block.innerHTML = "<h3>Tour " + tour + " · " + region.name + "</h3>";
        for (let round = 1; round <= AC.roundsPerRegion(); round++) {
          const globalRound = (tour - 1) * 14 + regionIndex * 2 + round;
          const unlocked = globalRound <= frontier || !!self.save.allKitchensUnlocked;
          const key = self.roundKey(tour, regionIndex, round);
          const stars = self.save.bestStars[key] | 0;
          const best = self.save.bestCash[key] | 0;
          const btn = document.createElement("button");
          btn.className = "tour-round";
          btn.type = "button";
          btn.disabled = !unlocked;
          btn.innerHTML =
            "<span>Round " + round + (unlocked ? "" : " · Locked") +
            "<br><small>Best $" + best + "</small></span>" +
            "<span class='tour-round-stars'>" + (unlocked ? ("★".repeat(stars) + "☆".repeat(3 - stars)) : "🔒") + "</span>";
          if (unlocked) {
            btn.addEventListener("click", function () {
              AC.audio.tap();
              self.startMappedRound(tour, regionIndex, round, globalRound);
            });
          }
          block.appendChild(btn);
        }
        self.ui.tourMapList.appendChild(block);
      });
    }
    if (!this.save.allKitchensUnlocked && this.isStoreAvailable()) {
      const banner = document.createElement("button");
      banner.type = "button";
      banner.className = "tour-unlock-banner";
      const price = (window.CrucibleMonetization && window.CrucibleMonetization.getProductPrice)
        ? window.CrucibleMonetization.getProductPrice("com.crucibleworks.alleywaychef.unlock_kitchens")
        : "$2.99";
      banner.innerHTML =
        "<span><strong>Unlock All 7 Kitchens</strong><small>Play any street food alley right away</small></span>" +
        "<span class='tour-unlock-price'>" + price + "</span>";
      banner.addEventListener("click", function () {
        AC.audio.tap();
        if (self.ui.tourMap) self.ui.tourMap.classList.add("hidden");
        self.openShop(true, "store");
      });
      this.ui.tourMapList.appendChild(banner);
    }
  };

  Game.prototype.startMappedRound = function (tour, regionIndex, roundInRegion, globalRound) {
    this.shift = {
      tour: tour,
      regionIndex: regionIndex,
      roundInRegion: roundInRegion,
      globalRound: globalRound,
    };
    this.replaying = globalRound < this.save.globalRound;
    if (this.ui.tourMap) this.ui.tourMap.classList.add("hidden");
    this.startRound();
  };

  Game.prototype.openShop = function (fromTitle, initialTab) {
    this.shopFromTitle = !!fromTitle;
    const allowStore = this.isStoreAvailable();
    if (initialTab === "store" && allowStore) this.shopTab = "store";
    else if (initialTab === "foods") this.shopTab = "foods";
    else this.shopTab = "equip";
    this.mode = "shop";
    this.region = AC.regionByIndex(fromTitle ? this.save.regionIndex : this.playRegionIndex());
    this.ui.title.classList.add("hidden");
    this.ui.results.classList.add("hidden");
    this.ui.hud.classList.add("hidden");
    if (this.ui.landTray) this.ui.landTray.classList.add("hidden");
    this.ui.shop.classList.remove("hidden");
    this.renderShop();
    const scroller = this.ui.shop.querySelector(".shop-scroll");
    if (scroller) scroller.scrollTop = 0;
  };

  Game.prototype.setShopTab = function (tab) {
    if (tab === "store" && this.isStoreAvailable()) this.shopTab = "store";
    else if (tab === "foods") this.shopTab = "foods";
    else this.shopTab = "equip";
    this.syncShopTabs();
    const scroller = this.ui.shop && this.ui.shop.querySelector(".shop-scroll");
    if (scroller) scroller.scrollTop = 0;
  };

  Game.prototype.syncShopTabs = function () {
    const allowStore = this.isStoreAvailable();
    if (this.shopTab === "store" && !allowStore) this.shopTab = "equip";
    const tab = this.shopTab;
    if (this.ui.upgradeList) this.ui.upgradeList.classList.toggle("hidden", tab !== "equip");
    if (this.ui.foodList) this.ui.foodList.classList.toggle("hidden", tab !== "foods");
    if (this.ui.storeList) this.ui.storeList.classList.toggle("hidden", tab !== "store");
    if (this.ui.shopTabEquip) {
      this.ui.shopTabEquip.classList.toggle("active", tab === "equip");
      this.ui.shopTabEquip.setAttribute("aria-selected", tab === "equip" ? "true" : "false");
    }
    if (this.ui.shopTabFoods) {
      this.ui.shopTabFoods.classList.toggle("active", tab === "foods");
      this.ui.shopTabFoods.setAttribute("aria-selected", tab === "foods" ? "true" : "false");
    }
    if (this.ui.shopTabStore) {
      this.ui.shopTabStore.classList.toggle("hidden", !allowStore);
      this.ui.shopTabStore.classList.toggle("active", tab === "store");
      this.ui.shopTabStore.setAttribute("aria-selected", tab === "store" ? "true" : "false");
    }
    if (this.ui.shopTitle) {
      this.ui.shopTitle.textContent = tab === "store" ? "Chef Store" : "Upgrade Shop";
    }
  };

  Game.prototype.equipSkin = function (skinId) {
    if (this.save.ownedSkins.indexOf(skinId) === -1) return;
    this.save.equippedSkin = skinId;
    AC.save.persist(this.save);
    AC.audio.tap();
    this.renderStore();
  };

  Game.prototype.equipTheme = function (themeId) {
    if (this.save.ownedThemes.indexOf(themeId) === -1) return;
    this.save.equippedTheme = themeId;
    AC.save.persist(this.save);
    AC.audio.tap();
    this.renderStore();
  };

  Game.prototype.renderStore = function () {
    const self = this;
    const container = this.ui.storeList;
    if (!container) return;
    container.innerHTML = "";
    const mon = window.CrucibleMonetization;
    if (!this.isStoreAvailable() || !mon) return;

    const catalog = mon.getCatalog ? mon.getCatalog() : [];
    const busy = mon.isBusy ? mon.isBusy() : false;
    const busyId = mon.getBusyProductId ? mon.getBusyProductId() : null;
    const restoring = mon.isRestoring ? mon.isRestoring() : false;

    function addHeading(text, sub) {
      const h = document.createElement("div");
      h.className = "store-section-head";
      h.innerHTML = "<h3>" + text + "</h3>" + (sub ? "<span>" + sub + "</span>" : "");
      container.appendChild(h);
    }

    // 1. Featured Upgrades (Remove Ads & Unlock All Kitchens)
    addHeading("Featured Unlocks", "One-time purchases");
    const bundles = catalog.filter(function (p) { return p.category === "bundles"; });
    bundles.forEach(function (item) {
      const owned = item.id === "com.crucibleworks.alleywaychef.remove_ads"
        ? (self.save.adsRemoved || item.owned)
        : (self.save.allKitchensUnlocked || item.owned);
      const isItemBusy = busy && busyId === item.id;
      const card = document.createElement("div");
      card.className = "store-card store-featured" + (owned ? " is-owned" : "");
      const icon = item.id.indexOf("remove_ads") !== -1 ? "🚫" : "🗺️";
      card.innerHTML =
        "<div class='store-card-icon'>" + icon + "</div>" +
        "<div class='store-card-copy'><strong>" + item.name + "</strong><em>" + item.shortDesc + "</em></div>";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "store-btn" + (owned ? " owned" : " buy");
      btn.disabled = owned || busy || !item.available;
      btn.textContent = owned ? "Owned ✓" : isItemBusy ? "Buying…" : (item.price || item.fallbackPrice);
      if (!owned) {
        btn.addEventListener("click", function () {
          AC.audio.tap();
          mon.purchaseProduct(item.id);
        });
      }
      card.appendChild(btn);
      container.appendChild(card);
    });

    // 2. Tip Coin Packs
    addHeading("Tip Coin Packs", "Spend on upgrades & menu");
    const coinGrid = document.createElement("div");
    coinGrid.className = "store-coin-grid";
    const coins = catalog.filter(function (p) { return p.category === "coins"; });
    coins.forEach(function (item) {
      const isItemBusy = busy && busyId === item.id;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "store-coin-card" + (item.badge ? " has-badge" : "");
      card.disabled = busy || !item.available;
      card.innerHTML =
        (item.badge ? "<span class='store-badge'>" + item.badge + "</span>" : "") +
        "<img class='store-coin-img' src='" + AC.PROPS.coin + "' alt='' />" +
        "<strong class='store-coin-amt'>+$" + item.coins.toLocaleString() + "</strong>" +
        "<span class='store-coin-name'>" + item.name + "</span>" +
        "<span class='store-btn buy store-coin-price'>" + (isItemBusy ? "Buying…" : (item.price || item.fallbackPrice)) + "</span>";
      card.addEventListener("click", function () {
        AC.audio.tap();
        mon.purchaseProduct(item.id);
      });
      coinGrid.appendChild(card);
    });
    container.appendChild(coinGrid);

    // 3. Chef Skins
    addHeading("Chef Skins", "Cosmetic look · equip anytime");
    const skinGrid = document.createElement("div");
    skinGrid.className = "store-cosmetic-grid";
    (AC.CHEF_SKINS || []).forEach(function (skin) {
      const prod = skin.productId ? catalog.find(function (p) { return p.id === skin.productId; }) : null;
      const owned = !skin.productId || self.save.ownedSkins.indexOf(skin.id) !== -1 || (prod && prod.owned);
      const equipped = self.save.equippedSkin === skin.id;
      const isItemBusy = prod && busy && busyId === prod.id;
      const card = document.createElement("div");
      card.className = "store-cosmetic-card" + (equipped ? " is-equipped" : "");

      const preview = document.createElement("canvas");
      preview.width = 160;
      preview.height = 76;
      preview.className = "store-preview-canvas";
      if (ART.renderSkinPreview) ART.renderSkinPreview(preview, skin.id);
      card.appendChild(preview);

      const copy = document.createElement("div");
      copy.className = "store-cosmetic-copy";
      copy.innerHTML = "<strong>" + skin.name + "</strong><em>" + skin.blurb + "</em>";
      card.appendChild(copy);

      const btn = document.createElement("button");
      btn.type = "button";
      if (equipped) {
        btn.className = "store-btn equipped";
        btn.textContent = "Equipped ✓";
        btn.disabled = true;
      } else if (owned) {
        btn.className = "store-btn equip";
        btn.textContent = "Equip";
        btn.disabled = busy;
        btn.addEventListener("click", function () { self.equipSkin(skin.id); });
      } else {
        btn.className = "store-btn buy";
        btn.disabled = busy || !prod || !prod.available;
        btn.textContent = isItemBusy ? "Buying…" : ((prod && prod.price) || "$1.99");
        btn.addEventListener("click", function () {
          AC.audio.tap();
          if (prod) mon.purchaseProduct(prod.id);
        });
      }
      card.appendChild(btn);
      skinGrid.appendChild(card);
    });
    container.appendChild(skinGrid);

    // 4. Cart Themes
    addHeading("Cart Themes", "Custom counter style in all 7 alleys");
    const themeGrid = document.createElement("div");
    themeGrid.className = "store-cosmetic-grid";
    (AC.CART_THEMES || []).forEach(function (theme) {
      const prod = theme.productId ? catalog.find(function (p) { return p.id === theme.productId; }) : null;
      const owned = !theme.productId || self.save.ownedThemes.indexOf(theme.id) !== -1 || (prod && prod.owned);
      const equipped = self.save.equippedTheme === theme.id;
      const isItemBusy = prod && busy && busyId === prod.id;
      const card = document.createElement("div");
      card.className = "store-cosmetic-card" + (equipped ? " is-equipped" : "");

      const preview = document.createElement("canvas");
      preview.width = 160;
      preview.height = 76;
      preview.className = "store-preview-canvas";
      if (ART.renderThemePreview) ART.renderThemePreview(preview, theme.id);
      card.appendChild(preview);

      const copy = document.createElement("div");
      copy.className = "store-cosmetic-copy";
      copy.innerHTML = "<strong>" + theme.name + "</strong><em>" + theme.blurb + "</em>";
      card.appendChild(copy);

      const btn = document.createElement("button");
      btn.type = "button";
      if (equipped) {
        btn.className = "store-btn equipped";
        btn.textContent = "Equipped ✓";
        btn.disabled = true;
      } else if (owned) {
        btn.className = "store-btn equip";
        btn.textContent = "Equip";
        btn.disabled = busy;
        btn.addEventListener("click", function () { self.equipTheme(theme.id); });
      } else {
        btn.className = "store-btn buy";
        btn.disabled = busy || !prod || !prod.available;
        btn.textContent = isItemBusy ? "Buying…" : ((prod && prod.price) || "$1.99");
        btn.addEventListener("click", function () {
          AC.audio.tap();
          if (prod) mon.purchaseProduct(prod.id);
        });
      }
      card.appendChild(btn);
      themeGrid.appendChild(card);
    });
    container.appendChild(themeGrid);

    // 5. Restore Purchases footer (required for App Store / iOS)
    const footer = document.createElement("div");
    footer.className = "store-restore-wrap";
    const restoreBtn = document.createElement("button");
    restoreBtn.type = "button";
    restoreBtn.className = "store-restore-btn";
    restoreBtn.disabled = busy || restoring;
    restoreBtn.textContent = restoring ? "Restoring…" : "Restore Purchases";
    restoreBtn.addEventListener("click", function () {
      AC.audio.tap();
      mon.restorePurchases();
    });
    const note = document.createElement("p");
    note.className = "store-restore-note";
    note.textContent = "Non-consumable unlocks (Remove Ads, Kitchens, Skins & Themes) restore across reinstalls.";
    footer.appendChild(restoreBtn);
    footer.appendChild(note);
    container.appendChild(footer);
  };

  Game.prototype.shopBuyPill = function (label, cost, state) {
    if (state === "maxed") return "<span class='shop-buy maxed'>MAXED</span>";
    if (state === "owned") return "<span class='shop-buy owned'>OWNED</span>";
    const afford = state === "ready" ? " ready" : " locked";
    return "<span class='shop-buy" + afford + "'><img class='coin-ico' alt='' src='" + AC.PROPS.coin + "'>$" + cost + "</span>";
  };

  Game.prototype.renderShop = function () {
    const self = this;
    this.ui.shopCash.textContent = "$" + this.save.cash;
    this.ui.titleCash.textContent = "$" + this.save.cash;
    this.syncShopReadyBadge();
    this.ui.shopTitle.textContent = "Upgrade Shop";
    if (this.ui.shopRegion) this.ui.shopRegion.textContent = this.region.name;
    if (this.shopFromTitle) {
      this.ui.nextRoundBtn.textContent = "Start Shift";
      this.ui.shopContinue.classList.remove("hidden");
      if (this.ui.shopBackSpacer) this.ui.shopBackSpacer.classList.add("hidden");
    } else {
      this.ui.nextRoundBtn.textContent = this.nextDestinationLabel();
      this.ui.shopContinue.classList.add("hidden");
      if (this.ui.shopBackSpacer) this.ui.shopBackSpacer.classList.remove("hidden");
    }
    let equipReady = false;
    let foodReady = false;
    this.ui.upgradeList.innerHTML = "";
    AC.UPGRADES.forEach(function (up) {
      const level = self.save.upgrades[up.id] | 0;
      const maxed = level >= up.max;
      const cost = AC.upgradeCost(up, level, self.save.tour);
      const canBuy = !maxed && self.save.cash >= cost;
      if (canBuy) equipReady = true;
      const btn = document.createElement("button");
      btn.className = "shop-card" + (canBuy ? " ready" : "");
      btn.type = "button";
      btn.dataset.upgrade = up.id;
      btn.innerHTML =
        "<span class='shop-icon-tile'><img class='shop-sprite' alt='' src='" + up.sprite + "'></span>" +
        "<span class='shop-copy'><span class='shop-name-row'><strong>" + up.name +
        "</strong><span class='shop-level'>" + (maxed ? "MAX" : "Lv " + level + "/" + up.max) +
        "</span></span><em>" + up.blurb +
        "</em><span class='shop-bar'><i style='width:" + Math.round((level / up.max) * 100) + "%'></i></span></span>" +
        self.shopBuyPill(up.name, cost, maxed ? "maxed" : canBuy ? "ready" : "locked");
      btn.disabled = maxed || self.save.cash < cost;
      btn.addEventListener("click", function () { self.buyUpgrade(up.id); });
      self.ui.upgradeList.appendChild(btn);
    });

    this.ui.foodList.innerHTML = "";
    this.region.toppings.filter(function (t) { return !t.start; }).forEach(function (top) {
      const have = (self.save.unlockedToppings[self.region.id] || []).indexOf(top.id) !== -1;
      const cost = AC.unlockCost(top.unlock, self.save.tour);
      const canBuy = !have && self.save.cash >= cost;
      if (canBuy) foodReady = true;
      const btn = document.createElement("button");
      btn.className = "shop-card" + (canBuy ? " ready" : "");
      btn.type = "button";
      btn.dataset.topping = top.id;
      btn.innerHTML =
        "<span class='shop-icon-tile shop-badge' style='background:" + top.color + "'>" + top.name.slice(0, 2) +
        "</span><span class='shop-copy'><span class='shop-name-row'><strong>" + top.name +
        "</strong><span class='shop-level'>" + (have ? "OWNED" : "Unlock") +
        "</span></span><em>Topping · pays more when ordered</em></span>" +
        self.shopBuyPill(top.name, cost, have ? "owned" : canBuy ? "ready" : "locked");
      btn.disabled = have || self.save.cash < cost;
      btn.addEventListener("click", function () { self.unlockTopping(top.id); });
      self.ui.foodList.appendChild(btn);
    });
    this.region.foods.filter(function (f) { return !f.start; }).forEach(function (food) {
      const have = (self.save.unlockedFoods[self.region.id] || []).indexOf(food.id) !== -1;
      const cost = AC.unlockCost(food.unlock, self.save.tour);
      const canBuy = !have && self.save.cash >= cost;
      if (canBuy) foodReady = true;
      const btn = document.createElement("button");
      btn.className = "shop-card" + (canBuy ? " ready" : "");
      btn.type = "button";
      btn.dataset.food = food.id;
      btn.innerHTML =
        "<span class='shop-icon-tile'><img class='shop-sprite' alt='' src='" + food.sprite + "'></span>" +
        "<span class='shop-copy'><span class='shop-name-row'><strong>" + food.name +
        "</strong><span class='shop-level'>" + (have ? "OWNED" : "Unlock") +
        "</span></span><em>Unlock for this alley</em></span>" +
        self.shopBuyPill(food.name, cost, have ? "owned" : canBuy ? "ready" : "locked");
      btn.disabled = have || self.save.cash < cost;
      btn.addEventListener("click", function () { self.unlockFood(food.id); });
      self.ui.foodList.appendChild(btn);
    });
    if (this.ui.shopTabEquipDot) this.ui.shopTabEquipDot.classList.toggle("hidden", !equipReady);
    if (this.ui.shopTabFoodsDot) this.ui.shopTabFoodsDot.classList.toggle("hidden", !foodReady);
    this.renderStore();
    this.syncShopTabs();
  };

  Game.prototype.buyUpgrade = function (id) {
    const up = AC.UPGRADES.find(function (u) { return u.id === id; });
    if (!up) return false;
    const level = this.save.upgrades[id] | 0;
    if (level >= up.max) return false;
    const cost = AC.upgradeCost(up, level, this.save.tour);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.upgrades[id] = level + 1;
    AC.save.persist(this.save);
    AC.audio.unlockSparkle();
    haptic([12, 30, 12]);
    this.renderShop();
    return true;
  };

  Game.prototype.unlockTopping = function (id) {
    const top = AC.toppingById(this.region, id);
    if (!top || top.start) return false;
    const list = this.save.unlockedToppings[this.region.id];
    if (list.indexOf(id) !== -1) return false;
    const cost = AC.unlockCost(top.unlock, this.save.tour);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    list.push(id);
    AC.save.persist(this.save);
    this.renderShop();
    return true;
  };

  Game.prototype.unlockFood = function (id) {
    const food = AC.foodById(this.region, id);
    if (!food || food.start) return false;
    const list = this.save.unlockedFoods[this.region.id];
    if (list.indexOf(id) !== -1) return false;
    const cost = AC.unlockCost(food.unlock, this.save.tour);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    list.push(id);
    AC.save.persist(this.save);
    this.renderShop();
    return true;
  };

  Game.prototype.nextDestinationLabel = function () {
    if (this.save.roundInRegion < AC.roundsPerRegion()) return "Start Round " + (this.save.roundInRegion + 1);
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
    this.shopFromTitle = false;
    this.ui.shop.classList.add("hidden");
    if (this.replaying) {
      this.showTitle();
      return;
    }
    this.advanceProgress();
    this.shift = null;
    this.startRound();
  };

  Game.prototype.drawSlot = function (ctx, slot, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (!slot.item) {
      ctx.strokeStyle = "rgba(255,230,180,0.75)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const item = slot.item;
    ART.drawFoodSprite(ctx, item.food, 0, 0, 40, item.state);
    ctx.lineWidth = 4;
    ctx.strokeStyle = item.state === "burnt" ? "#444" : item.state === "ready" ? "#7CFFB2" : item.state === "warning" ? "#ff9f1c" : "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (item.state === "cooking" ? item.progress : 1));
    ctx.stroke();
    ctx.fillStyle = "#fff6e8";
    ctx.font = "bold 9px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    if (item.state === "ready") ctx.fillText("READY", 0, 36);
    if (item.state === "warning") ctx.fillText("HOT", 0, 36);
    if (item.state === "burnt") ctx.fillText("BURNT", 0, 36);
    ctx.restore();
  };

  Game.prototype.draw = function () {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.dpr * this.ox, this.dpr * this.oy);

    if (this.mode === "title" || !this.round) {
      if (this.landscape) {
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ART.drawTitleScene(ctx, this.canvas.width / this.dpr, this.canvas.height / this.dpr, this.t);
      } else {
        ART.drawTitleScene(ctx, W, H, this.t);
      }
      return;
    }

    ART.drawBackdrop(ctx, W, H, this.region);
    const L = this.layout();
    const r = this.round;

    r.customers.forEach(function (c, i) {
      if (!c) return;
      c.slot = i;
      ART.drawCustomer(ctx, c, 70 + i * 125, 198, this.t);
    }, this);

    ART.drawKitchen(ctx, this.region, L, this.t, this.save.equippedTheme);
    ART.drawCat(ctx, 28, 246, this.t, r.combo);
    if (ART.drawChefBadge) {
      ART.drawChefBadge(ctx, 358, 248, this.t, r.combo, this.save.equippedSkin);
    }
    r.customers.forEach(function (c, i) {
      if (!c) return;
      ART.drawPatience(ctx, c, 70 + i * 125);
      if (c.leave <= 0) this.drawOrder(ctx, 70 + i * 125, 102, c);
    }, this);

    const grillBusy = this.region.id !== "smoothie" && r.cook.some(function (s) { return s.item && s.item.state !== "burnt"; });
    ART.drawGrillBed(ctx, 8, 326, 228, L.cook.length > 2 ? 186 : 118, grillBusy, this.t);
    ctx.font = "bold 11px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(20, 12, 8, 0.7)";
    ctx.strokeText(this.region.cookName, 18, 340);
    ctx.fillStyle = "#fff6e8";
    ctx.fillText(this.region.cookName, 18, 340);
    const shake = r.plateShake > 0 ? Math.sin(this.t * 40) * 4 : 0;
    L.plates.forEach(function (p) {
      const plate = r.plates[p.i];
      const canServe = plate && plate.ready && this.plateWantedBy(plate) >= 0;
      const scale = this.popScale(p.x, p.y);
      ctx.save();
      ctx.translate(p.x + shake, p.y);
      ctx.scale(scale, scale);
      ART.drawAssembledPlate(ctx, plate, 0, 0, r.selected === p.i, this.region, canServe, this.t);
      ctx.restore();
    }, this);
    ART.drawTrash(ctx, L.trash.x, L.trash.y, true);

    if (this.region.id === "smoothie") {
      L.cook.forEach(function (s) {
        const warn = r.cook[s.i].item && r.cook[s.i].item.state === "warning";
        ctx.save();
        ctx.translate(s.x + (warn ? Math.sin(this.t * 28) * 1.8 : 0), s.y);
        const scale = this.popScale(s.x, s.y);
        ctx.scale(scale, scale);
        ART.drawBlenderSlot(ctx, r.cook[s.i], 0, 0, false);
        ctx.restore();
      }, this);
    }
    L.cook.forEach(function (s) {
      const warn = r.cook[s.i].item && r.cook[s.i].item.state === "warning";
      const scale = this.popScale(s.x, s.y);
      ctx.save();
      ctx.translate(s.x + (warn ? Math.sin(this.t * 28) * 1.8 : 0), s.y);
      ctx.scale(scale, scale);
      ART.drawGrillSlot(ctx, r.cook[s.i], 0, 0, this.t, s.size, this.region);
      ctx.restore();
    }, this);
    L.side.forEach(function (s) {
      const item = r.side[s.i].item;
      const ready = item && (item.state === "ready" || item.state === "warning");
      const warn = item && item.state === "warning";
      const scale = ready ? this.popScale(s.x, s.y) * (1 + Math.sin(this.t * 7) * 0.03) : this.popScale(s.x, s.y);
      ctx.save();
      ctx.translate(s.x + (warn ? Math.sin(this.t * 28) * 1.8 : 0), s.y);
      ctx.scale(scale, scale);
      ART.drawFryerVat(ctx, r.side[s.i], 0, 0, this.t, s.size, this.region);
      ctx.restore();
    }, this);
    if (this.region.sideName === "Fryer") {
      const frying = r.side.some(function (s) { return s.item && s.item.state === "cooking"; });
      ART.drawFryerFront(ctx, frying, this.t, L);
    }
    if (AC.mex && AC.mex.active(this.region)) {
      const sideRegion = this.region;
      L.side.forEach(function (s) {
        AC.mex.stationLabel(ctx, r.side[s.i].item, s.x, s.y + s.size * 0.43, s.size * 1.2, sideRegion);
      });
    }
    L.drinks.forEach(function (d) {
      const cup = r.drinks[d.i];
      const food = this.unlockedFoods().find(function (f) { return f.kind === "drink"; });
      const drinkWanted = food && this.lowestPatienceMatch(function (c) {
        return c.needed.some(function (n) { return !n.done && n.id === food.id; });
      }) >= 0;
      ctx.save();
      ctx.globalAlpha = cup && cup.ready ? 1 : 0.35;
      if (cup && cup.ready && drinkWanted) {
        ctx.strokeStyle = "rgba(124, 255, 178, " + (0.55 + Math.sin(this.t * 6) * 0.35) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(d.x, d.y, (d.size || 56) * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (food) ART.drawFoodSprite(ctx, food, d.x, d.y, d.size || 64, "ready");
      ctx.restore();
      if (food && AC.mex && AC.mex.active(this.region)) {
        AC.mex.drinkLabel(ctx, this.region, d.x, d.y + d.size * 0.43, d.size || 64);
      }
    }, this);

    r.coins.forEach(function (pile, i) {
      if (!pile) return;
      ART.drawSprite(ctx, AC.PROPS.coin, 70 + i * 125, 250, 34, 34);
    });

    if (!this.landscape) L.buttons.forEach(function (b) {
      const pressed = this.pressed === b.item.id;
      const scale = this.popScale(b.x + b.w / 2, b.y + b.h / 2);
      const y = b.y + (pressed ? 2 : 0);
      ctx.save();
      ctx.translate(b.x + b.w / 2, y + b.h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-(b.x + b.w / 2), -(y + b.h / 2));
      const food = b.item.dish ? AC.foodById(this.region, b.item.dish) : null;
      let sprite = food && food.sprite;
      if (b.item.id === "burgerbun") sprite = "assets/foods/bun_burger.webp";
      else if (b.item.id === "dogbun") sprite = "assets/foods/bun_hotdog.webp";
      else if (b.item.id === "patty") sprite = "assets/foods/patty_raw.webp";
      else if (b.item.id === "dog") sprite = "assets/foods/frank_raw.webp";
      else if (b.item.id === "fries" || b.item.dish === "fries") sprite = "assets/foods/fries.webp";
      else if (b.item.id === "rings" || b.item.dish === "rings") sprite = "assets/foods/onion_rings.webp";
      else if (b.item.id === "cheese") sprite = "assets/foods/topping_cheese.webp";
      else if (b.item.id === "chili") sprite = "assets/foods/topping_chili.webp";
      if (AC.mex && AC.mex.active(this.region) && AC.mex.drawTrayButton(this, ctx, b, y)) {
        ctx.restore();
        return;
      }
      const icon = Math.min(76, b.w - 8, b.h - 8);
      if (sprite) ART.drawSprite(ctx, sprite, b.x + b.w / 2, y + b.h / 2, icon, icon);
      ctx.restore();
    }, this);

    r.flights.forEach(function (f) {
      const u = Math.min(1, f.t / f.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      const x = f.x0 + (f.x1 - f.x0) * ease;
      const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(u * Math.PI) * 64;
      ART.drawSprite(ctx, f.sprite, x, y, f.size, f.size);
    });

    if (r.flash > 0) {
      ctx.fillStyle = "rgba(180, 30, 30, " + Math.min(0.28, r.flash) + ")";
      ctx.fillRect(0, 0, W, H);
    }

    if (AC.mex) AC.mex.syncLandscape(this);
    r.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = "#f4efe6";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    r.popups.forEach(function (p) { ART.drawPopup(ctx, p); });
  };

  Game.prototype.drawOrder = function (ctx, x, y, customer) {
    if (AC.mex && AC.mex.active(this.region)) {
      AC.mex.drawOrder(ctx, x, y, customer, this);
      return;
    }
    const items = customer.needed;
    const icon = 36;
    const gap = items.length >= 3 ? 3 : 8;
    const pad = 6;
    const w = Math.min(122, Math.max(62, pad * 2 + items.length * icon + Math.max(0, items.length - 1) * gap));
    const inner = w - pad * 2;
    const step = items.length > 1 ? Math.min(icon + gap, (inner - icon) / (items.length - 1)) : 0;
    ctx.save();
    ctx.translate(x, y);
    if (customer.vip) {
      ctx.shadowColor = "rgba(255, 196, 64, 0.95)";
      ctx.shadowBlur = 12;
    }
    ctx.fillStyle = customer.vip ? "#ffe7a3" : "#fffaf2";
    ART.roundRect(ctx, -w / 2, -28, w, 58, 16);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (customer.vip) {
      ctx.strokeStyle = "#e0b040";
      ctx.lineWidth = 3;
      ART.roundRect(ctx, -w / 2, -28, w, 58, 16);
      ctx.stroke();
    }
    items.forEach(function (item, i) {
      const ix = -((items.length - 1) * step) / 2 + i * step;
      ART.drawSprite(ctx, item.sprite, ix, -6, icon, icon, { alpha: item.done ? 0.28 : 1 });
      if (item.done) {
        ctx.fillStyle = "#1f9d55";
        ctx.font = "bold 18px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✓", ix + 12, 10);
      }
      (item.toppings || []).forEach(function (id, ti) {
        const top = AC.toppingById(this.region, id);
        if (top) ART.drawToppingBadge(ctx, top, ix - 12 + ti * 10, 16, 7);
      }, this);
    }, this);
    if (customer.vip) ART.drawSprite(ctx, AC.PROPS.star, w / 2 - 8, -22, 16, 16);
    if (customer.chili) ART.drawSprite(ctx, AC.PROPS.chili, -w / 2 + 8, -22, 16, 16);
    ctx.restore();
  };

  Game.prototype.debug = function () {
    const self = this;
    return {
      getState: function () {
        return { mode: self.mode, save: AC.save.clone(self.save), region: self.region.id, round: self.round };
      },
      forceOrder: function (dishId, toppings) {
        self.spawnCustomer();
        const c = self.round.customers.find(function (x) { return x; });
        const food = AC.foodById(self.region, dishId);
        c.needed = [{ id: food.id, food: food, toppings: toppings || [], done: false, sprite: food.sprite }];
        c.patience = 40;
        c.patienceMax = 40;
        return c;
      },
      placeBase: function (id) {
        const base = self.region.bases.find(function (b) { return b.id === id; }) || self.region.bases[0];
        self.placeBase(base);
      },
      cook: function (id) {
        const item = self.region.cookables.find(function (c) { return c.id === id; }) || self.region.sides[0];
        const slots = item.station === "side" ? self.round.side : self.round.cook;
        self.startCook(item, slots, self.save.upgrades.cookSpeed);
      },
      finishCooking: function () {
        [self.round.cook, self.round.side, self.round.blend].forEach(function (slots) {
          slots.forEach(function (slot) {
            if (slot.item && slot.item.state === "cooking") {
              slot.item.elapsed = slot.item.cookTime;
              slot.item.state = "ready";
              slot.item.progress = 1;
              slot.item.readyFor = 0;
            }
          });
        });
      },
      takeReady: function (which) {
        const slots = which === "side" ? self.round.side : self.round.cook;
        const idx = slots.findIndex(function (s) { return s.item && (s.item.state === "ready" || s.item.state === "warning"); });
        if (idx >= 0) self.tapCookSlot(slots, idx);
      },
      addTopping: function (id) { self.addTopping(id); },
      serveFirst: function () {
        const idx = self.round.customers.findIndex(function (c) { return c && c.leave <= 0; });
        if (idx >= 0) self.serveCustomer(idx);
      },
      serveDrink: function () { self.serveDrink(0); },
      collectCoins: function (i) { self.collectCoins(i == null ? 0 : i); },
      finishLeave: function () {
        self.round.customers.forEach(function (c, i) {
          if (c && c.leave > 0) {
            if (c.purse) self.dropCoins(i, c.purse);
            self.round.customers[i] = null;
          }
        });
      },
      selectPlate: function (i) { self.round.selected = i; },
      addCash: function (n) {
        if (self.round) self.round.cash += n;
        self.save.cash += n;
        AC.save.persist(self.save);
      },
      endRound: function () { self.endRound(); },
      openShop: function (fromTitle, tab) { self.openShop(fromTitle, tab); },
      openStore: function () { self.openShop(true, "store"); },
      setTimeLeft: function (n) {
        if (self.round) self.round.timeLeft = n;
      },
      forceLastCall: function () { self.triggerLastCall(); },
      missions: function () { return self.round && self.round.missions; },
      buyUpgrade: function (id) { return self.buyUpgrade(id); },
      giveShopCash: function (n) {
        self.save.cash += n;
        AC.save.persist(self.save);
        if (self.mode === "shop") self.renderShop();
      },
      leaveShop: function () { self.leaveShop(); },
      unlockTopping: function (id) { return self.unlockTopping(id); },
    };
  };

  AC.Game = Game;
})(window);
