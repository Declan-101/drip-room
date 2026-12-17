
// Import Required Node.js Modules
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

// Initialise Test Variables
const handlers = {};
let networkCalls = 0;

const cachedShell = {
  body: 'public app shell'
};

let removed = [];

// Create Mock Service Worker Environment
const context = {
  URL,
  Promise,

  self: {
    location: {
      origin: 'https://drip.example'
    },

    addEventListener: (name, fn) => handlers[name] = fn,

    clients: {
      claim: () => Promise.resolve()
    },

    skipWaiting: () => {}
  },

  caches: {
    match: async key =>
      key === '/index.html' ? cachedShell : undefined,

    keys: async () => [
      'drip-shell-old',
      'other-app-cache'
    ],

    delete: async key => removed.push(key),

    open: async () => ({
      addAll: async () => {}
    })
  },

  fetch: async () => {
    networkCalls++;
    throw new Error('offline');
  }
};

// Load Generated Service Worker into Test Environment
vm.runInNewContext(
  fs.readFileSync(
    path.resolve(__dirname, '../build/sw.js'),
    'utf8'
  ),
  context
);

// Run PWA Tests
(async () => {

  // Test Private API and External Request Bypass
  for (const request of [
    {
      url: 'https://drip.example/api/wardrobe',
      method: 'GET'
    },
    {
      url: 'https://drip.example/api/photos/123',
      method: 'GET'
    },
    {
      url: 'https://drip.example/api/auth/login',
      method: 'POST'
    },
    {
      url: 'https://other.example/file',
      method: 'GET'
    }
  ]) {
    let intercepted = false;

    handlers.fetch({
      request,
      respondWith: () => intercepted = true
    });

    assert.equal(
      intercepted,
      false,
      'Private/API/external requests must bypass cache'
    );
  }

  // Test Offline App Shell Fallback
  let result;

  handlers.fetch({
    request: {
      url: 'https://drip.example/builder',
      method: 'GET',
      mode: 'navigate'
    },

    respondWith: promise => result = promise
  });

  assert.equal(await result, cachedShell);
  assert.equal(networkCalls, 1);

  // Test Scoped Cache Cleanup
  let activated;

  handlers.activate({
    waitUntil: promise => activated = promise
  });

  await activated;

  assert.deepEqual(removed, ['drip-shell-old']);

  // Display Successful Test Results
  console.log(
    'PWA checks passed: private API bypass, offline shell fallback, scoped cache cleanup.'
  );

})().catch(error => {

  // Handle Test Failures
  console.error(error);
  process.exit(1);

});
