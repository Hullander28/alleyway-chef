/* Alleyway Chef — versioned offline shell */
const CACHE = "alleyway-chef-v34";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=33",
  "./css/game.css?v=33",
  "./js/data.js?v=33",
  "./js/save.js?v=33",
  "./js/audio.js?v=33",
  "./js/assets.js?v=33",
  "./js/art.js?v=33",
  "./js/mexican.js?v=33",
  "./assets/foods/mex_churro.webp",
  "./assets/foods/mex_corn.webp",
  "./assets/foods/mex_elote.webp",
  "./assets/foods/mex_fries.webp",
  "./assets/foods/mex_horchata.webp",
  "./assets/foods/mex_quesa_fill.webp",
  "./assets/foods/mex_quesa_shell.webp",
  "./assets/foods/mex_quesadilla.webp",
  "./assets/foods/mex_salsa.webp",
  "./assets/foods/mex_taco.webp",
  "./assets/foods/mex_taco_fill.webp",
  "./assets/foods/mex_tortilla.webp",
  "./assets/foods/sm_cup.webp",
  "./assets/foods/sm_bowl.webp",
  "./assets/foods/sm_berry_full.webp",
  "./assets/foods/sm_mango.webp",
  "./assets/foods/sm_green.webp",
  "./assets/foods/sm_pb.webp",
  "./assets/foods/sm_juice.webp",
  "./assets/foods/sm_whip.webp",
  "./assets/foods/sm_granola.webp",
  "./assets/foods/vg_wrap.webp",
  "./assets/foods/vg_pita.webp",
  "./assets/foods/vg_falafel.webp",
  "./assets/foods/vg_pita_fill.webp",
  "./assets/foods/vg_cooler.webp",
  "./assets/foods/vg_hummus.webp",
  "./assets/foods/vg_sauce.webp",
  "./assets/foods/tk_bowl.webp",
  "./assets/foods/tk_stick.webp",
  "./assets/foods/tk_yakitori.webp",
  "./assets/foods/tk_noodles.webp",
  "./assets/foods/tk_gyoza.webp",
  "./assets/foods/tk_taiyaki.webp",
  "./assets/foods/tk_tea.webp",
  "./assets/foods/tk_egg.webp",
  "./assets/foods/tk_glaze.webp",
  "./assets/foods/it_dough.webp",
  "./assets/foods/it_sub.webp",
  "./assets/foods/it_meat.webp",
  "./assets/foods/it_soda.webp",
  "./assets/foods/it_marinara.webp",
  "./assets/foods/it_knots.webp",
  "./assets/foods/bb_bun.webp",
  "./assets/foods/bb_pork.webp",
  "./assets/foods/bb_tea.webp",
  "./assets/foods/bb_sauce.webp",
  "./assets/foods/bb_slaw.webp",
  "./js/game.js?v=33",
  "./js/main.js?v=33",
  "./mobile-monetization-config.js?v=33",
  "./mobile-monetization.js?v=33",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/backgrounds/bg_title.webp?v=33",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key.indexOf("alleyway-chef-") === 0 && key !== CACHE;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isMediaAsset(url) {
  return url.pathname.indexOf("/assets/") !== -1 && /\.(webp|png|jpe?g|gif|svg|mp3|ogg|wav|m4a)$/i.test(url.pathname);
}

function isNetworkFirst(request, url) {
  if (request.mode === "navigate" || request.destination === "document") return true;
  return /\.(html|js|css|webmanifest)$/i.test(url.pathname) || url.pathname.endsWith("/") || url.pathname.endsWith("manifest.webmanifest");
}

function networkFirst(request) {
  return caches.open(CACHE).then(function (cache) {
    return fetch(request)
      .then(function (response) {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      })
      .catch(function () {
        return cache.match(request).then(function (cached) {
          if (cached) return cached;
          if (request.mode === "navigate") return cache.match("./index.html");
          return Promise.reject(new Error("offline"));
        });
      });
  });
}

function cacheFirst(request) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      });
    });
  });
}

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isMediaAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (isNetworkFirst(request, url)) {
    event.respondWith(networkFirst(request));
  }
});
