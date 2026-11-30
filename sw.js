const CACHE_NAME = 'minimal-english-v10';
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

self.addEventListener('install', event => {
  // Fetch a complete version of the app shell, including every imported module.
  const requests = ASSETS_TO_CACHE.map(path => new Request(
    new URL(path, self.registration.scope), { cache: 'reload' }
  ));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => /^minimal-english-v\d+$/.test(key) && key !== CACHE_NAME)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

async function serveAppRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200 && response.type === 'basic') {
      // A cache write failure must not turn a working network response into an error.
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    if (request.mode === 'navigate') {
      const appShell = await cache.match(new URL('index.html', self.registration.scope));
      if (appShell) return appShell;
    }
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(serveAppRequest(request));
  }
});
