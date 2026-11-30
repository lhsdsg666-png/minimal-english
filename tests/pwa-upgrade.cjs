const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join, resolve } = require('node:path');
const { chromium, devices } = require('playwright-core');

const prefix = '/minimal-english/';
const project = resolve(__dirname, '..');
const oldVersion = process.env.BASELINE_DIR;
const oldCache = process.env.BASELINE_CACHE || 'minimal-english-v6';
if (!oldVersion) throw new Error('Set BASELINE_DIR to the extracted 78b06a7 checkout.');
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.mp3': 'audio/mpeg', '.png': 'image/png'
};
let files = resolve(oldVersion);
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const pathname = decodeURIComponent(url.pathname);
  const name = pathname.slice(prefix.length) || 'index.html';
  const file = join(files, name);
  if (!pathname.startsWith(prefix) || !file.startsWith(files + '/')) {
    response.writeHead(404).end();
    return;
  }
  try {
    const contents = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain', 'Cache-Control': 'no-store' });
    response.end(contents);
  } catch {
    response.writeHead(404).end();
  }
});

async function seed(page) {
  await page.evaluate(async () => {
    localStorage.setItem('minimal_articles', JSON.stringify([{
      id: 'pwa-story', title: '升级前保存的吃瓜故事', content: 'We reveal the evidence.',
      translation: '我们揭露了证据。',
      story: { scope: '四级', words: [{ word: 'reveal', meaning: '揭露', anchor: '公开证据', target: true }] }
    }]));
    localStorage.setItem('minimal_listener_lessons', JSON.stringify([{
      id: 'pwa-audio', title: '升级前保存的本地音频', audioSourceType: 'file', audioBlobId: 'pwa-blob', duration: 5,
      sentences: [{ text: 'We reveal the evidence.', startTime: 0, endTime: 5 }]
    }]));
    localStorage.setItem('minimal_unified_vocab', JSON.stringify([{
      word: 'reveal', translation: '揭露', sourceType: 'article', sourceId: 'pwa-story'
    }]));
    const audio = await (await fetch('sample_lesson1.mp3')).blob();
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('MinimalEnglishDB', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('audio_files', { keyPath: 'id' });
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('audio_files', 'readwrite');
        transaction.objectStore('audio_files').put({ id: 'pwa-blob', blob: audio, filename: 'practice.mp3', type: 'audio/mpeg' });
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onabort = () => reject(transaction.error);
      };
    });
    await caches.open('other-app-cache');
  });
}

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  try {
    const context = await browser.newContext(devices['iPhone 13']);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = `http://127.0.0.1:${server.address().port}${prefix}`;
    await page.goto(url);
    await page.waitForFunction(async cache =>
      navigator.serviceWorker.controller && (await caches.keys()).includes(cache), oldCache);
    await seed(page);
    await page.reload();
    assert(await page.getByText('升级前保存的吃瓜故事', { exact: true }).isVisible());

    files = project;
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const activated = new Promise(resolve =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
      await registration.update();
      await activated;
    });
    await page.waitForFunction(async cache => {
      const names = await caches.keys();
      return names.includes('minimal-english-v10') && !names.includes(cache);
    }, oldCache);
    assert(await page.evaluate(async () => (await caches.keys()).includes('other-app-cache')));

    await context.setOffline(true);
    await page.goto(url + '?offline');
    assert.equal(await page.locator('.nav-item').count(), 3);
    await page.getByText('升级前保存的吃瓜故事', { exact: true }).click();
    assert(await page.locator('[data-story-role="target"][data-word="reveal"]').isVisible());
    await page.locator('#readerStoryReview summary').click();
    assert(await page.locator('#readerStoryReview').getByText('公开证据', { exact: true }).isVisible());
    await page.locator('#btnToggleTranslate').click();
    assert(await page.getByText('我们揭露了证据。', { exact: true }).isVisible());
    await page.locator('#btnReaderBack').click();
    await page.locator('.nav-item[data-tab="viewVocab"]').click();
    assert(await page.locator('.vocab-card[data-word="reveal"]').isVisible());
    await page.locator('.nav-item[data-tab="viewLessons"]').click();
    await page.getByText('升级前保存的本地音频', { exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#nativeAudio').readyState >= 2);
    await page.locator('#btnPlayPause').click();
    await page.waitForFunction(() => document.querySelector('#nativeAudio').currentTime > 0);
    assert.deepEqual(errors, []);
    console.log('PASS same-origin PWA upgrade, offline modules, existing story, vocabulary and audio');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
