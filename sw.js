/* Alleyway Chef — versioned offline shell */
const CACHE = "alleyway-chef-v30";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=30",
  "./css/game.css?v=30",
  "./js/data.js?v=30",
  "./js/save.js?v=30",
  "./js/audio.js?v=30",
  "./js/assets.js?v=30",
  "./js/art.js?v=30",
  "./js/game.js?v=30",
  "./js/main.js?v=30",
  "./mobile-monetization-config.js?v=30",
  "./mobile-monetization.js?v=30",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/backgrounds/bg_title.webp?v=30",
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
