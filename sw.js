const CACHE_NAME = 'minimal-english-v8';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './src/audio-storage.js',
  './src/deepseek.js',
  './src/dictionary.js',
  './src/listening.js',
  './src/reading.js',
  './src/seed.js',
  './src/settings.js',
  './src/similar-words.js',
  './src/storage.js',
  './src/story.js',
  './src/ui.js',
  './src/vocabulary.js',
  './src/word-inspector.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './sample_lesson1.mp3',
  './sample_lesson2.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (/^minimal-english-v\d+$/.test(key) && key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Pass dynamic and API requests directly to network
  if (
    event.request.url.includes('api.deepseek.com') ||
    event.request.url.includes('api.dictionaryapi.dev') ||
    event.request.url.includes('mymemory.translated.net') ||
    event.request.method !== 'GET'
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Cache first with network fallback
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      });
    })
  );
});
