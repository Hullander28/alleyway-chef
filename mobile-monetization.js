(function () {
  "use strict";

  var cfg = window.CRUCIBLE_MONETIZATION_CONFIG || {
    ADMOB_APP_ID: "ca-app-pub-9080659165255670~6976054880",
    INTERSTITIAL_AD_UNIT_ID: "ca-app-pub-9080659165255670/6780100416",
    PRODUCT_ID: "com.crucibleworks.alleywaychef.remove_ads",
    LEGACY_PRODUCT_IDS: ["remove_ads"],
    PRICE_LABEL: "$6.99",
    COOLDOWN_SECONDS: 105,
    SKIP_FIRST_UNITS: 1,
    MOUNT_SELECTORS: [],
    STORE_PRODUCTS: []
  };

  function isStorePreview() {
    try {
      var p = new URLSearchParams(window.location.search);
      return p.get("store_preview") === "1" || p.get("iap") === "1";
    } catch (e) {
      return false;
    }
  }

  function isNative() {
    return !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform()
    );
  }

  function getPlugin() {
    if (!isNative()) return null;
    return (window.Capacitor.Plugins && window.Capacitor.Plugins.CrucibleMonetization) || null;
  }

  var storeDefs = Array.isArray(cfg.STORE_PRODUCTS) ? cfg.STORE_PRODUCTS : [];
  var defById = {};
  storeDefs.forEach(function (d) { defById[d.id] = d; });

  var state = {
    initialized: false,
    adsRemoved: false,
    billingAvailable: isStorePreview(),
    price: cfg.PRICE_LABEL || "$6.99",
    products: {},
    ownedProductIds: [],
    lastAdAtMs: 0,
    completedCount: 0,
    busy: false,
    busyProductId: null,
    restoring: false,
    adActive: false,
    backgrounded: false,
    lifecyclePaused: false
  };

  var stateListeners = [];
  var grantListeners = [];

  function emitState() {
    updateBars();
    stateListeners.forEach(function (fn) {
      try { fn(api.getState()); } catch (e) {}
    });
  }

  function emitGrant(productId, meta) {
    grantListeners.forEach(function (fn) {
      try { fn(productId, meta || {}); } catch (e) {}
    });
  }

  var lifecycleHooks = {
    pause: null,
    resume: null
  };

  function syncLifecycle(reason) {
    var shouldPause = state.adActive || state.backgrounded;
    if (shouldPause && !state.lifecyclePaused) {
      state.lifecyclePaused = true;
      if (typeof lifecycleHooks.pause === "function") {
        try { lifecycleHooks.pause(reason); } catch (err) {}
      }
    } else if (!shouldPause && state.lifecyclePaused) {
      state.lifecyclePaused = false;
      if (typeof lifecycleHooks.resume === "function") {
        try { lifecycleHooks.resume(reason); } catch (err) {}
      }
    }
  }

  function setBackgrounded(bg, reason) {
    if (state.backgrounded === !!bg) return;
    state.backgrounded = !!bg;
    syncLifecycle(reason || (bg ? "background" : "foreground"));
  }

  function setAdActive(active, reason) {
    if (state.adActive === !!active) return;
    state.adActive = !!active;
    syncLifecycle(reason || (active ? "interstitial_open" : "interstitial_close"));
  }

  function bindLifecycleListeners() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", function () {
        setBackgrounded(document.hidden, document.hidden ? "visibility_hidden" : "visibility_visible");
      });
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", function () {
        setBackgrounded(true, "pagehide");
      });
      window.addEventListener("pageshow", function () {
        if (typeof document === "undefined" || !document.hidden) {
          setBackgrounded(false, "pageshow");
        }
      });
      window.addEventListener("blur", function () {
        if (isNative() && typeof document !== "undefined" && document.hidden) {
          setBackgrounded(true, "blur");
        }
      });
    }
    var appPlugin =
      window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.App;
    if (appPlugin && typeof appPlugin.addListener === "function") {
      appPlugin.addListener("appStateChange", function (ev) {
        if (ev && typeof ev.isActive === "boolean") {
          setBackgrounded(!ev.isActive, ev.isActive ? "app_active" : "app_inactive");
        }
      });
    }
  }

  function injectStyles() {
    if (document.getElementById("crucible-iap-styles")) return;
    var style = document.createElement("style");
    style.id = "crucible-iap-styles";
    style.textContent = [
      ".crucible-iap-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin-top:12px;width:100%;z-index:20;pointer-events:auto}",
      ".crucible-iap-bar.hidden{display:none!important}",
      ".crucible-iap-btn{appearance:none;border:1px solid rgba(255,215,128,.55);background:linear-gradient(180deg,rgba(48,32,14,.92),rgba(24,16,8,.95));color:#ffe5a3;font-family:inherit;font-size:13px;font-weight:700;padding:8px 14px;border-radius:999px;cursor:pointer;letter-spacing:.3px;box-shadow:0 2px 10px rgba(0,0,0,.35)}",
      ".crucible-iap-btn:active{transform:scale(.97)}",
      ".crucible-iap-restore{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.25);color:#ddd;font-weight:600}",
      ".crucible-iap-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(16,18,26,.95);color:#fff;padding:10px 16px;border-radius:12px;border:1px solid rgba(255,215,128,.45);font-size:13px;font-weight:600;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:88vw;text-align:center}"
    ].join("");
    document.head.appendChild(style);
  }

  function showToast(msg) {
    if (!msg) return;
    injectStyles();
    var prev = document.getElementById("crucible-iap-toast");
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    var el = document.createElement("div");
    el.id = "crucible-iap-toast";
    el.className = "crucible-iap-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function mountBars() {
    if (!isNative()) return;
    injectStyles();
    var selectors = Array.isArray(cfg.MOUNT_SELECTORS) ? cfg.MOUNT_SELECTORS : [];
    selectors.forEach(function (sel) {
      var host = document.querySelector(sel);
      if (!host || host.querySelector(".crucible-iap-bar")) return;
      var bar = document.createElement("div");
      bar.className = "crucible-iap-bar";
      var buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "crucible-iap-btn crucible-iap-buy";
      buyBtn.textContent = "Remove Ads · " + state.price;
      buyBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        api.purchaseRemoveAds();
      });
      var restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "crucible-iap-btn crucible-iap-restore";
      restoreBtn.textContent = "Restore";
      restoreBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        api.restorePurchases();
      });
      bar.appendChild(buyBtn);
      bar.appendChild(restoreBtn);
      host.appendChild(bar);
    });
    updateBars();
  }

  function updateBars() {
    var bars = document.querySelectorAll(".crucible-iap-bar");
    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      if (!state.billingAvailable || state.adsRemoved) {
        bar.classList.add("hidden");
      } else {
        bar.classList.remove("hidden");
        var buyBtn = bar.querySelector(".crucible-iap-buy");
        if (buyBtn) buyBtn.textContent = "Remove Ads · " + state.price;
      }
    }
  }

  function mergeNativePayload(res) {
    if (!res) return;
    if (typeof res.adsRemoved === "boolean") {
      state.adsRemoved = res.adsRemoved;
    }
    if (res.price) {
      state.price = res.price;
    }
    if (typeof res.billingAvailable === "boolean") {
      state.billingAvailable = res.billingAvailable || isStorePreview();
    }
    if (res.products && typeof res.products === "object") {
      Object.keys(res.products).forEach(function (k) {
        state.products[k] = res.products[k];
      });
      if (state.products[cfg.PRODUCT_ID] && state.products[cfg.PRODUCT_ID].price) {
        state.price = state.products[cfg.PRODUCT_ID].price;
      }
    }
    if (Array.isArray(res.ownedProductIds)) {
      var merged = new Set(state.ownedProductIds);
      res.ownedProductIds.forEach(function (id) { merged.add(id); });
      if (state.adsRemoved) merged.add(cfg.PRODUCT_ID);
      state.ownedProductIds = Array.from(merged);
    }
  }

  var api = {
    isNative: isNative,
    isAdsRemoved: function () { return !!state.adsRemoved; },
    isBillingAvailable: function () { return !!state.billingAvailable; },
    isBusy: function () { return !!(state.busy || state.restoring); },
    getBusyProductId: function () { return state.busyProductId; },
    isRestoring: function () { return !!state.restoring; },
    priceLabel: function () { return state.price || cfg.PRICE_LABEL || "$6.99"; },
    hasEntitlement: function (productId) {
      if (productId === cfg.PRODUCT_ID && state.adsRemoved) return true;
      return state.ownedProductIds.indexOf(productId) !== -1;
    },
    getOwnedProductIds: function () {
      return state.ownedProductIds.slice();
    },
    getProductPrice: function (productId) {
      if (state.products[productId] && state.products[productId].price) {
        return state.products[productId].price;
      }
      var def = defById[productId];
      return (def && def.fallbackPrice) || "";
    },
    getCatalog: function () {
      return storeDefs.map(function (def) {
        var nativeProd = state.products[def.id];
        return Object.assign({}, def, {
          price: (nativeProd && nativeProd.price) || def.fallbackPrice || "",
          title: (nativeProd && nativeProd.title) || def.name,
          owned: def.type !== "consumable" && api.hasEntitlement(def.id),
          available: isStorePreview() || !!nativeProd || !isNative()
        });
      });
    },
    getState: function () {
      return {
        initialized: state.initialized,
        adsRemoved: state.adsRemoved,
        billingAvailable: state.billingAvailable,
        price: state.price,
        ownedProductIds: state.ownedProductIds.slice(),
        busy: state.busy,
        busyProductId: state.busyProductId,
        restoring: state.restoring
      };
    },
    onStateChange: function (fn) {
      if (typeof fn === "function") stateListeners.push(fn);
    },
    onGrant: function (fn) {
      if (typeof fn === "function") grantListeners.push(fn);
    },
    setLifecycleHooks: function (hooks) {
      if (!hooks || typeof hooks !== "object") return;
      if (typeof hooks.pause === "function") lifecycleHooks.pause = hooks.pause;
      if (typeof hooks.resume === "function") lifecycleHooks.resume = hooks.resume;
    },
    init: function () {
      if (state.initialized) return Promise.resolve();
      state.initialized = true;
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountBars);
      } else {
        mountBars();
      }
      if (!isNative()) {
        if (isStorePreview()) {
          state.billingAvailable = true;
        }
        emitState();
        return Promise.resolve();
      }
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve();

      var allIds = storeDefs.map(function (d) { return d.id; });
      if (allIds.indexOf(cfg.PRODUCT_ID) === -1) allIds.push(cfg.PRODUCT_ID);
      var consumableIds = storeDefs
        .filter(function (d) { return d.type === "consumable"; })
        .map(function (d) { return d.id; });

      if (typeof plugin.addListener === "function") {
        plugin.addListener("entitlementChanged", function (ev) {
          mergeNativePayload(ev);
          if (ev && ev.grantedProductId) {
            emitGrant(ev.grantedProductId, { restored: true });
          }
          emitState();
        });
        plugin.addListener("consumableGranted", function (ev) {
          if (ev && ev.productId) {
            emitGrant(ev.productId, { consumable: true, transactionId: ev.transactionId || "" });
            emitState();
          }
        });
        plugin.addListener("interstitialOpened", function () {
          setAdActive(true, "interstitial_open");
        });
        plugin.addListener("interstitialClosed", function () {
          setAdActive(false, "interstitial_close");
        });
      }

      return plugin
        .initialize({
          interstitialAdUnitId: cfg.INTERSTITIAL_AD_UNIT_ID,
          productId: cfg.PRODUCT_ID,
          legacyProductIds: cfg.LEGACY_PRODUCT_IDS || ["remove_ads"],
          productIds: allIds,
          consumableProductIds: consumableIds
        })
        .then(function (res) {
          mergeNativePayload(res);
          emitState();
          if (typeof plugin.queryProducts === "function") {
            return plugin.queryProducts({
              productIds: allIds,
              consumableProductIds: consumableIds
            }).then(function (qRes) {
              mergeNativePayload(qRes);
              emitState();
              return qRes;
            }).catch(function () { return res; });
          }
          return res;
        })
        .catch(function () {
          emitState();
        });
    },
    onGameplayUnitCompleted: function () {
      state.completedCount += 1;
      if (state.adsRemoved || !isNative()) return Promise.resolve({ shown: false });
      var skipFirst = typeof cfg.SKIP_FIRST_UNITS === "number" ? cfg.SKIP_FIRST_UNITS : 1;
      if (state.completedCount <= skipFirst) return Promise.resolve({ shown: false, reason: "grace" });
      var cooldownMs = (typeof cfg.COOLDOWN_SECONDS === "number" ? cfg.COOLDOWN_SECONDS : 105) * 1000;
      var now = Date.now();
      if (now - state.lastAdAtMs < cooldownMs) return Promise.resolve({ shown: false, reason: "cooldown" });
      return api.showInterstitialIfReady();
    },
    showInterstitialIfReady: function () {
      if (state.adsRemoved || !isNative() || state.busy) return Promise.resolve({ shown: false });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ shown: false });
      var proceed = function () {
        state.busy = true;
        return new Promise(function (resolve) {
          var settled = false;
          var finish = function (res) {
            if (settled) return;
            settled = true;
            clearTimeout(safetyTimer);
            state.busy = false;
            setAdActive(false, "interstitial_finish");
            if (res && res.shown) {
              state.lastAdAtMs = Date.now();
            }
            resolve(res || { shown: false });
          };
          // Safety net if native showInterstitial never resolves (e.g. hung SDK callback)
          var safetyTimer = setTimeout(function () {
            finish({ shown: false, reason: "js_timeout" });
          }, 4500);
          Promise.resolve()
            .then(function () { return plugin.showInterstitial(); })
            .then(function (res) { finish(res); })
            .catch(function () { finish({ shown: false, reason: "error" }); });
        });
      };
      if (typeof plugin.getStatus !== "function") return proceed();
      return new Promise(function (resolve) {
        var done = false;
        var t = setTimeout(function () {
          if (done) return;
          done = true;
          resolve({ shown: false, reason: "status_timeout" });
        }, 1500);
        Promise.resolve()
          .then(function () { return plugin.getStatus(); })
          .then(function (st) {
            if (done) return;
            done = true;
            clearTimeout(t);
            if (st && st.adsRemoved) {
              state.adsRemoved = true;
              resolve({ shown: false, reason: "ads_removed" });
              return;
            }
            if (st && st.adLoaded === false) {
              if (typeof plugin.preloadInterstitial === "function") {
                try { Promise.resolve(plugin.preloadInterstitial()).catch(function () {}); } catch (e) {}
              }
              resolve({ shown: false, reason: "not_loaded" });
              return;
            }
            resolve(proceed());
          })
          .catch(function () {
            if (done) return;
            done = true;
            clearTimeout(t);
            resolve(proceed());
          });
      });
    },
    purchaseProduct: function (productId) {
      if (state.busy || state.restoring) return Promise.resolve({ purchased: false, reason: "busy" });
      var def = defById[productId];
      var isConsumable = !!(def && def.type === "consumable");

      // Preview/QA simulation when ?store_preview=1 in a non-native browser
      if (!isNative() && isStorePreview()) {
        state.busy = true;
        state.busyProductId = productId;
        emitState();
        return new Promise(function (resolve) {
          setTimeout(function () {
            state.busy = false;
            state.busyProductId = null;
            if (!isConsumable) {
              if (state.ownedProductIds.indexOf(productId) === -1) state.ownedProductIds.push(productId);
              if (productId === cfg.PRODUCT_ID) state.adsRemoved = true;
            }
            var txId = "preview-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
            emitGrant(productId, { consumable: isConsumable, transactionId: txId, preview: true });
            emitState();
            showToast((def ? def.name : "Purchase") + " unlocked!");
            resolve({ purchased: true, productId: productId, consumable: isConsumable, transactionId: txId });
          }, 220);
        });
      }

      if (!isNative()) return Promise.resolve({ purchased: false, message: "Store unavailable on web." });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ purchased: false, message: "Billing plugin unavailable." });

      state.busy = true;
      state.busyProductId = productId;
      emitState();

      var callPromise = (typeof plugin.purchaseProduct === "function")
        ? plugin.purchaseProduct({ productId: productId, consumable: isConsumable })
        : (productId === cfg.PRODUCT_ID ? plugin.purchaseRemoveAds() : Promise.resolve({ purchased: false, message: "Update required." }));

      return callPromise
        .then(function (res) {
          state.busy = false;
          state.busyProductId = null;
          mergeNativePayload(res);
          if (res && res.purchased) {
            if (!isConsumable && state.ownedProductIds.indexOf(productId) === -1) {
              state.ownedProductIds.push(productId);
            }
            if (productId === cfg.PRODUCT_ID) state.adsRemoved = true;
            emitGrant(productId, {
              consumable: isConsumable,
              transactionId: (res && res.transactionId) || ""
            });
            showToast((def ? def.name : "Item") + " purchased! Thank you!");
          } else if (res && !res.canceled && res.message) {
            showToast(res.message);
          }
          emitState();
          return res || { purchased: false };
        })
        .catch(function () {
          state.busy = false;
          state.busyProductId = null;
          emitState();
          showToast("Unable to complete purchase right now.");
          return { purchased: false };
        });
    },
    purchaseRemoveAds: function () {
      return api.purchaseProduct(cfg.PRODUCT_ID);
    },
    restorePurchases: function () {
      if (state.busy || state.restoring) return Promise.resolve({ restored: false });
      if (!isNative() && isStorePreview()) {
        state.restoring = true;
        emitState();
        return new Promise(function (resolve) {
          setTimeout(function () {
            state.restoring = false;
            emitState();
            showToast(state.ownedProductIds.length ? "Purchases restored!" : "No previous purchases found.");
            resolve({ restored: state.ownedProductIds.length > 0, ownedProductIds: state.ownedProductIds.slice() });
          }, 220);
        });
      }
      if (!isNative()) return Promise.resolve({ restored: false });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ restored: false });
      state.restoring = true;
      emitState();
      return plugin
        .restorePurchases()
        .then(function (res) {
          state.restoring = false;
          mergeNativePayload(res);
          if (res && (res.restored || res.adsRemoved || (res.ownedProductIds && res.ownedProductIds.length > 0))) {
            state.ownedProductIds.forEach(function (pid) {
              emitGrant(pid, { restored: true });
            });
            showToast("Purchases restored!");
          } else {
            showToast("No previous purchases found.");
          }
          emitState();
          return res || { restored: false };
        })
        .catch(function () {
          state.restoring = false;
          emitState();
          showToast("Could not check purchases right now.");
          return { restored: false };
        });
    }
  };

  if (window.CrucibleGameLifecycle) {
    api.setLifecycleHooks(window.CrucibleGameLifecycle);
  }
  bindLifecycleListeners();
  window.CrucibleMonetization = api;
  api.init();
})();
