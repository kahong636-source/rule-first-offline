import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, webcrypto } from 'node:crypto';
import vm from 'node:vm';

const template = await readFile(new URL('../scripts/sw-template.js', import.meta.url), 'utf8');
const assets = ['index.html', 'app.js', 'style.css'].map(file => ({ file, sha256: createHash('sha256').update(`file:${file}`).digest('hex') }));

function harness(scope = 'https://example.test/rule-first/', offline = false, canonicalHosting = false) {
  const handlers = new Map();
  const stores = new Map();
  const calls = [];
  let networkOffline = offline;
  let failedFile = '';
  let redirectedFile = '';
  let corruptedFile = '';
  let skipped = 0;
  let claimed = 0;
  const cacheAPI = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async put(key, response) { entries.set(typeof key === 'string' ? key : key.url, response.clone()); },
        async match(key) { return entries.get(typeof key === 'string' ? key : key.url)?.clone(); }
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };
  const context = vm.createContext({
    URL, Request, Response, Uint8Array, crypto: webcrypto, caches: cacheAPI,
    fetch: async request => {
      const url = typeof request === 'string' ? request : request.url;
      calls.push(url);
      if (networkOffline) throw new TypeError('Offline');
      const path = url.slice(scope.length);
      const file = path || 'index.html';
      if (file === failedFile) return new Response('Not found', { status: 404 });
      const response = new Response(file === corruptedFile ? 'Unexpected HTML' : `file:${file}`);
      if (file === redirectedFile || (canonicalHosting && path === 'index.html')) Object.defineProperty(response, 'redirected', { value: true });
      return response;
    },
    self: {
      registration: { scope },
      addEventListener: (name, listener) => handlers.set(name, listener),
      clients: { claim: async () => { claimed++; } },
      skipWaiting: async () => { skipped++; }
    }
  });
  vm.runInContext(template.replace('__BUILD_ID__', 'test-v1').replace('__ASSETS__', JSON.stringify(assets)), context);
  async function lifecycle(type) { let task; handlers.get(type)({ waitUntil: promise => task = promise }); await task; }
  async function status(type = 'OFFLINE_STATUS') {
    let task, result;
    handlers.get('message')({ data: { type }, ports: [{ postMessage: data => result = data }], waitUntil: promise => task = promise });
    await task;
    return result;
  }
  async function request(path, mode = 'navigate') {
    let response;
    handlers.get('fetch')({ request: { url: new URL(path, scope).href, method: 'GET', mode }, respondWith: promise => response = promise });
    return response;
  }
  return { stores, cacheAPI, calls, lifecycle, status, request, setOffline: value => networkOffline = value, fail: value => failedFile = value, redirect: value => redirectedFile = value, corrupt: value => corruptedFile = value, get skipped() { return skipped; }, get claimed() { return claimed; } };
}

test('canonical static hosting installs at root and subpaths without following index redirects', async () => {
  for (const scope of ['https://example.test/', 'https://example.test/rule-first/']) {
    const app = harness(scope, false, true);
    await app.lifecycle('install');
    await app.lifecycle('activate');
    assert.equal((await app.status()).ready, true);
    assert.ok(app.calls.includes(scope));
    assert.ok(!app.calls.includes(new URL('index.html', scope).href));
    app.setOffline(true);
    assert.equal(await (await app.request('./')).text(), 'file:index.html');
    assert.equal(await (await app.request('index.html')).text(), 'file:index.html');
  }
});

test('canonical page downloads still reject authentication redirects and mismatched HTML', async () => {
  for (const failure of ['redirect', 'corrupt']) {
    const app = harness();
    app[failure]('index.html');
    await assert.rejects(app.lifecycle('install'));
    assert.equal((await app.status()).ready, false);
    assert.equal(app.stores.values().next().value.size, 0);
  }
});

test('a complete installation supports cold navigation and every app asset with no server', async () => {
  const app = harness();
  await app.lifecycle('install');
  await app.lifecycle('activate');
  assert.equal((await app.status()).ready, true);
  assert.equal(app.claimed, 1);
  assert.equal(app.skipped, 0);
  app.setOffline(true);
  const downloads = app.calls.length;
  assert.equal(await (await app.request('./?from=home')).text(), 'file:index.html');
  assert.equal(await (await app.request('index.html')).text(), 'file:index.html');
  assert.equal(await (await app.request('app.js', 'cors')).text(), 'file:app.js');
  assert.equal(await (await app.request('style.css', 'cors')).text(), 'file:style.css');
  assert.equal(app.calls.length, downloads, 'cache hits must not depend on any network call');
});

test('failed or mismatched downloads never report offline-ready', async () => {
  const app = harness();
  app.fail('style.css');
  await assert.rejects(app.lifecycle('install'));
  assert.equal((await app.status()).ready, false);
  assert.equal(app.stores.values().next().value.size, 0);
});

test('activation only removes this app scope caches, never unrelated app caches', async () => {
  const app = harness();
  await app.cacheAPI.open('rule-first-offline:/another-app/:v1');
  await app.cacheAPI.open('unrelated');
  await app.cacheAPI.open('rule-first-offline:/rule-first/:old');
  await app.lifecycle('install');
  await app.lifecycle('activate');
  assert.deepEqual(await app.cacheAPI.keys(), ['rule-first-offline:/another-app/:v1', 'unrelated', 'rule-first-offline:/rule-first/:test-v1']);
});

test('missing cached files are detected, can be repaired, and failed repair preserves good files', async () => {
  const app = harness();
  await app.lifecycle('install');
  const entries = app.stores.get('rule-first-offline:/rule-first/:test-v1');
  entries.delete('https://example.test/rule-first/app.js');
  assert.equal((await app.status()).ready, false);
  app.fail('style.css');
  assert.ok((await app.status('REPAIR_OFFLINE')).error);
  assert.equal(entries.size, 2);
  app.fail('');
  assert.equal((await app.status('REPAIR_OFFLINE')).ready, true);
});

test('a cached navigation fallback is honest when the offline cache is incomplete', async () => {
  const app = harness('https://example.test/', true);
  const result = await app.request('./');
  assert.equal(result.status, 503);
  assert.match(await result.text(), /離線檔案未齊/);
  assert.equal(await app.request('https://outside.example/'), undefined);
});

test('updates only activate immediately when explicitly requested', async () => {
  const app = harness();
  await app.lifecycle('install');
  assert.equal(app.skipped, 0);
  await app.status('ACTIVATE_UPDATE');
  assert.equal(app.skipped, 1);
});

test('the built release contains an exact hash for every required offline file', async () => {
  const built = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
  const match = built.match(/const ASSETS = (\[[\s\S]*?\]);/);
  const list = JSON.parse(match[1]);
  assert.ok(list.some(asset => asset.file === 'offline.js'));
  assert.ok(list.some(asset => asset.file === 'icons/apple-touch-icon.png'));
  for (const asset of list) {
    const bytes = await readFile(new URL('../dist/' + asset.file, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.file);
  }
  const manifest = JSON.parse(await readFile(new URL('../dist/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
});
