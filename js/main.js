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
    titleCash: $("titleCash"),
    resultsStars: $("resultsStars"),
    resultsCash: $("resultsCash"),
    resultsGoal: $("resultsGoal"),
    resultsCombo: $("resultsCombo"),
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
    shopTabEquipDot: $("shopTabEquipDot"),
    shopTabFoodsDot: $("shopTabFoodsDot"),
    upgradeList: $("upgradeList"),
    foodList: $("foodList"),
    settingsCash: $("settingsCash"),
    settingsTour: $("settingsTour"),
  };

  const canvas = $("game");
  const game = new window.AC.Game(canvas, ui);
  window.AlleywayChef = game.debug();
  window.AlleywayChef.game = game;
})();
