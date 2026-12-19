/* Alleyway Chef — WebP sprite preloader with graceful fallback */
(function (global) {
  "use strict";

  const AC = global.AC;
  const cache = {};
  const failed = {};

  function allPaths() {
    const paths = [
      AC.PROPS.title,
      AC.PROPS.chef,
      AC.PROPS.cat,
      AC.PROPS.coin,
      AC.PROPS.star,
      AC.PROPS.chili,
    ];
    Object.keys(AC.CUSTOMER_SPRITES).forEach(function (id) {
      paths.push(AC.CUSTOMER_SPRITES[id]);
    });
    AC.REGIONS.forEach(function (region) {
      paths.push(region.bg);
      region.foods.forEach(function (food) {
        paths.push(food.sprite);
      });
    });
    return paths.filter(function (path, i, arr) {
      return path && arr.indexOf(path) === i;
    });
  }

  function loadOne(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    if (failed[path]) return Promise.resolve(null);
    return new Promise(function (resolve) {
      const img = new Image();
      img.decoding = "async";
      img.onload = function () {
        cache[path] = img;
        resolve(img);
      };
      img.onerror = function () {
        failed[path] = true;
        resolve(null);
      };
      img.src = path;
    });
  }

  function preload(paths) {
    return Promise.all((paths || allPaths()).map(loadOne));
  }

  function get(path) {
    return cache[path] || null;
  }

  function ready(path) {
    const img = cache[path];
    return !!(img && img.complete && img.naturalWidth);
  }

  AC.assets = {
    allPaths: allPaths,
    preload: preload,
    get: get,
    ready: ready,
    failed: failed,
  };
})(window);
