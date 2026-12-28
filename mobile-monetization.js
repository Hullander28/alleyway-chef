(function () {
  "use strict";

  var cfg = window.CRUCIBLE_MONETIZATION_CONFIG || {
    ADMOB_APP_ID: "ca-app-pub-9080659165255670~6976054880",
    INTERSTITIAL_AD_UNIT_ID: "ca-app-pub-9080659165255670/6780100416",
    PRODUCT_ID: "remove_ads",
    PRICE_LABEL: "$6.99",
    COOLDOWN_SECONDS: 105,
    SKIP_FIRST_UNITS: 1,
    MOUNT_SELECTORS: []
  };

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

  var state = {
    initialized: false,
    adsRemoved: false,
    price: cfg.PRICE_LABEL || "$6.99",
    lastAdAtMs: 0,
    completedCount: 0,
    busy: false
  };

  function showToast(msg) {
    var existing = document.getElementById("crucible-iap-toast");
    if (existing) existing.remove();
    var el = document.createElement("div");
    el.id = "crucible-iap-toast";
    el.className = "crucible-iap-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2600);
  }

  function injectToastStyles() {
    if (document.getElementById("crucible-iap-styles")) return;
    var style = document.createElement("style");
    style.id = "crucible-iap-styles";
    style.textContent = ".crucible-iap-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(16,16,22,0.94);color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:10px;padding:10px 16px;font:600 13px/1.3 system-ui,sans-serif;z-index:99999;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,0.45)}";
    document.head.appendChild(style);
  }

  function syncGameUi() {
    if (window.AlleywayChef && window.AlleywayChef.game && window.AlleywayChef.game.syncIapUi) {
      window.AlleywayChef.game.syncIapUi();
    }
  }

  var api = {
    isNative: isNative,
    isAdsRemoved: function () {
      return state.adsRemoved;
    },
    priceLabel: function () {
      return state.price || cfg.PRICE_LABEL || "$6.99";
    },
    init: function () {
      injectToastStyles();
      if (!isNative() || state.initialized) {
        syncGameUi();
        return Promise.resolve({ native: false });
      }
      state.initialized = true;
      var plugin = getPlugin();
      if (!plugin) {
        syncGameUi();
        return Promise.resolve({ native: false });
      }

      if (typeof plugin.addListener === "function") {
        plugin.addListener("entitlementChanged", function (ev) {
          if (ev && typeof ev.adsRemoved === "boolean") {
            state.adsRemoved = ev.adsRemoved;
          }
          if (ev && ev.price) {
            state.price = ev.price;
          }
          syncGameUi();
        });
      }

      return plugin
        .initialize({
          interstitialAdUnitId: cfg.INTERSTITIAL_AD_UNIT_ID,
          productId: cfg.PRODUCT_ID || "remove_ads"
        })
        .then(function (res) {
          if (res) {
            state.adsRemoved = !!res.adsRemoved;
            if (res.price) state.price = res.price;
          }
          syncGameUi();
          return res;
        })
        .catch(function () {
          syncGameUi();
          return { native: true, adsRemoved: state.adsRemoved };
        });
    },
    maybeShowInterstitial: function (opts) {
      if (!isNative() || state.adsRemoved) return Promise.resolve({ shown: false });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ shown: false });

      opts = opts || {};
      state.completedCount += 1;
      var unitNumber = typeof opts.level === "number" && opts.level > 0 ? opts.level : state.completedCount;
      var skipUnits = typeof cfg.SKIP_FIRST_UNITS === "number" ? cfg.SKIP_FIRST_UNITS : 1;
      if (unitNumber <= skipUnits) {
        return Promise.resolve({ shown: false, reason: "first_level_skipped" });
      }

      var now = Date.now();
      var cooldownMs = (cfg.COOLDOWN_SECONDS || 105) * 1000;
      if (state.lastAdAtMs > 0 && now - state.lastAdAtMs < cooldownMs) {
        return Promise.resolve({ shown: false, reason: "cooldown" });
      }

      return plugin
        .showInterstitial()
        .then(function (res) {
          if (res && res.shown) {
            state.lastAdAtMs = Date.now();
          }
          return res || { shown: false };
        })
        .catch(function () {
          return { shown: false };
        });
    },
    purchaseRemoveAds: function () {
      if (!isNative()) {
        showToast("Remove Ads is " + api.priceLabel() + " in the App Store and Google Play.");
        return Promise.resolve({ purchased: false });
      }
      if (state.busy) return Promise.resolve({ purchased: false });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ purchased: false });
      state.busy = true;
      return plugin
        .purchaseRemoveAds()
        .then(function (res) {
          state.busy = false;
          if (res && (res.purchased || res.adsRemoved)) {
            state.adsRemoved = true;
            syncGameUi();
            showToast("Ads removed! Thank you for supporting Crucible Works.");
          } else if (res && !res.canceled && res.message) {
            showToast(res.message);
          }
          return res;
        })
        .catch(function () {
          state.busy = false;
          showToast("Unable to complete purchase right now.");
          return { purchased: false };
        });
    },
    restorePurchases: function () {
      if (!isNative()) {
        showToast("Restore Purchases is available in the store app.");
        return Promise.resolve({ restored: false });
      }
      if (state.busy) return Promise.resolve({ restored: false });
      var plugin = getPlugin();
      if (!plugin) return Promise.resolve({ restored: false });
      state.busy = true;
      return plugin
        .restorePurchases()
        .then(function (res) {
          state.busy = false;
          if (res && (res.restored || res.adsRemoved)) {
            state.adsRemoved = true;
            syncGameUi();
            showToast("Purchases restored — ads removed!");
          } else {
            showToast("No previous Remove Ads purchase found.");
          }
          return res;
        })
        .catch(function () {
          state.busy = false;
          showToast("Could not check purchases right now.");
          return { restored: false };
        });
    }
  };

  window.CrucibleMonetization = api;
  api.init();
})();
