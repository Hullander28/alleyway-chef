/* Alleyway Chef — boot */
(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const qa = params.get("qa") === "1";

  function $(id) {
    return document.getElementById(id);
  }

  const ui = {
    qa: qa,
    stage: $("stage"),
    hud: $("hud"),
    title: $("titleScreen"),
    shop: $("shopScreen"),
    results: $("resultsScreen"),
    settings: $("settingsModal"),
    tutorial: $("tutorial"),
    playBtn: $("playBtn"),
    shopBtn: $("shopBtn"),
    settingsBtn: $("settingsBtn"),
    hudSettingsBtn: $("hudSettingsBtn"),
    closeSettings: $("closeSettings"),
    muteBtn: $("muteBtn"),
    settingsMute: $("settingsMute"),
    resetBtn: $("resetBtn"),
    nextRoundBtn: $("nextRoundBtn"),
    shopContinue: $("shopContinue"),
    timerFill: $("timerFill"),
    timerText: $("timerText"),
    cashText: $("cashText"),
    goalText: $("goalText"),
    comboText: $("comboText"),
    starsText: $("starsText"),
    chiliHud: $("chiliHud"),
    regionLabel: $("regionLabel"),
    titleRegion: $("titleRegion"),
    titleRegionText: $("titleRegionText"),
    titleCash: $("titleCash"),
    dailyBonusBtn: $("dailyBonusBtn"),
    dailyBonusTitle: $("dailyBonusTitle"),
    dailyBonusMeta: $("dailyBonusMeta"),
    dailyBonusCash: $("dailyBonusCash"),
    pauseBtn: $("pauseBtn"),
    pauseModal: $("pauseModal"),
    resumeBtn: $("resumeBtn"),
    restartBtn: $("restartBtn"),
    pauseAudioBtn: $("pauseAudioBtn"),
    pauseSfxToggle: $("pauseSfxToggle"),
    quitBtn: $("quitBtn"),
    tourMap: $("tourMap"),
    tourMapClose: $("tourMapClose"),
    tourMapMeta: $("tourMapMeta"),
    tourMapCash: $("tourMapCash"),
    tourMapList: $("tourMapList"),
    bonusToast: $("bonusToast"),
    goalFill: $("goalFill"),
    resultsTitle: $("resultsTitle"),
    resultsStars: $("resultsStars"),
    resultsCash: $("resultsCash"),
    resultsGoal: $("resultsGoal"),
    resultsCombo: $("resultsCombo"),
    resultsMastery: $("resultsMastery"),
    resultsMissions: $("resultsMissions"),
    resultsBonus: $("resultsBonus"),
    resultsNudge: $("resultsNudge"),
    resultsShopBtn: $("resultsShopBtn"),
    resultsContinueBtn: $("resultsContinueBtn"),
    missionStrip: $("missionStrip"),
    lastCallBanner: $("lastCallBanner"),
    missionToast: $("missionToast"),
    timerWrap: document.querySelector(".timer-wrap"),
    shopCash: $("shopCash"),
    shopTitle: $("shopTitle"),
    shopRegion: $("shopRegion"),
    shopBackSpacer: $("shopBackSpacer"),
    shopTabEquip: $("shopTabEquip"),
    shopTabFoods: $("shopTabFoods"),
    shopTabStore: $("shopTabStore"),
    titleStoreBtn: $("titleStoreBtn"),
    shopTabEquipDot: $("shopTabEquipDot"),
    shopTabFoodsDot: $("shopTabFoodsDot"),
    upgradeList: $("upgradeList"),
    foodList: $("foodList"),
    storeList: $("storeList"),
    settingsCash: $("settingsCash"),
    settingsTour: $("settingsTour"),
    settingsMusic: $("settingsMusic"),
    sfxToggle: $("sfxToggle"),
    musicToggle: $("musicToggle"),
    resetConfirm: $("resetConfirm"),
    resetCancel: $("resetCancel"),
    resetConfirmBtn: $("resetConfirmBtn"),
    landTray: $("landTray"),
    iapBlock: $("iapBlock"),
    iapPrice: $("iapPrice"),
    removeAdsBtn: $("removeAdsBtn"),
    restorePurchasesBtn: $("restorePurchasesBtn"),
  };

  const canvas = $("game");
  const game = new window.AC.Game(canvas, ui);
  window.AlleywayChef = game.debug();
  window.AlleywayChef.game = game;

  const isNativeCapacitor = !!(
    window.Capacitor &&
    typeof window.Capacitor.isNativePlatform === "function" &&
    window.Capacitor.isNativePlatform()
  );
  if (!isNativeCapacitor && "serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }
})();
