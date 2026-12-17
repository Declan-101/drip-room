
// Import Required Node.js Modules
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Define Build Directory
const build = path.resolve(__dirname, '../build');

// Recursively Collect Files from a Directory
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .flatMap(entry =>
      entry.isDirectory()
        ? walk(path.join(dir, entry.name))
        : [path.join(dir, entry.name)]
    );
}

// Collect Public Assets for Offline Caching
const assets = [
  '/',
  ...walk(build)
    .filter(file =>
      !file.endsWith('.map') &&
      !file.endsWith('/sw.js')
    )
    .map(file =>
      '/' + path.relative(build, file).split(path.sep).join('/')
    )
];

// Generate a Unique Cache Version
const hash = crypto.createHash('sha256');

for (const asset of assets) {
  if (asset !== '/') {
    hash.update(
      fs.readFileSync(path.join(build, asset.slice(1)))
    );
  }
}

const version = hash.digest('hex').slice(0, 12);

// Generate Service Worker Code
const code = `
// Cache Configuration
const CACHE = 'drip-shell-${version}';

const ASSETS = ${JSON.stringify(assets, null, 2)};

// Install Service Worker and Cache Assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
  );
});

// Activate Service Worker and Remove Old Caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith('drip-shell-') && key !== CACHE
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Handle Service Worker Update Messages
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Handle Network Requests
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ignore API Requests and External Resources
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // Handle Page Navigation and Offline Fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .catch(() =>
          caches.match('/index.html')
            .then(response =>
              response || caches.match('/offline.html')
            )
        )
    );

    return;
  }

  // Serve Cached Assets When Available
  if (ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(url.pathname)
        .then(response =>
          response || fetch(event.request)
        )
    );
  }
});
`;

// Write Generated Service Worker to Build Directory
fs.writeFileSync(path.join(build, 'sw.js'), code);

// Display Build Confirmation
console.log(
  'Generated versioned service worker with',
  assets.length,
  'public assets.'
);
