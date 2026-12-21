// Makes the app open with no internet.
// It always tries the internet first, so updates you upload show up right away,
// and falls back to the saved copy when you're offline.
const CACHE = 'daily-v12';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/main.js',
  './js/store.js',
  './js/ui.js',
  './js/photos.js',
  './js/home.js',
  './js/todo.js',
  './js/workouts.js',
  './js/rank.js',
  './js/exercises.js',
  './js/demo.js',
  './js/scanner.js',
  './js/food.js',
  './js/foods-data.js',
  './js/foods-db.js',
  './js/meal-parser.js',
  './js/outfits.js',
  './js/clothes-art.js',
  './js/more.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MODEL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The scanner's recognition model comes from these sites. Save it after the
// first download so scanning works offline and doesn't download again.
const MODEL_HOSTS = ['cdn.jsdelivr.net', 'tfhub.dev', 'www.kaggle.com', 'storage.googleapis.com'];
const MODEL_CACHE = 'daily-scanner-model';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (MODEL_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(MODEL_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(
    // 'no-cache' = always ask the server if there's a newer version.
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
