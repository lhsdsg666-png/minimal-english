const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, devices } = require('playwright-core');

const url = process.env.APP_URL || 'http://127.0.0.1:8765/';
const baseline = process.argv.includes('--baseline');
const screenshots = process.env.SCREENSHOT_DIR;

async function run(browser) {
  const context = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const articles = [
    { id: 'test-article', title: '验收用文章', content: 'The evidence was clear. We could adapt.' },
    { id: 'test-story', title: '验收用吃瓜故事', content: 'They reveal the witness and the message.', translation: '他们公开了证人和消息。',
      story: { scope: '四级', words: [{ word: 'reveal', meaning: '揭露', anchor: '消息被公开', target: true }] } }
  ];
  const lessons = [{
    id: 'test-lesson', title: '验收用本地音频', audioSourceType: 'file', audioBlobId: 'test-audio',
    duration: 20, sentences: [{ id: '1', startTime: 0, endTime: 5, text: 'Listen to this evidence.', trans: '听听这个证据。' }, { id: '2', startTime: 5, endTime: 20, text: 'The record was clear.' }]
  }];
  const similar = { id: 'test-similar', groupTitle: '验收用形近词', level: 'CET-4', words: [{ word: 'adopt', meaning: '采用' }, { word: 'adapt', meaning: '适应' }] };
  const vocab = [
    { word: 'evidence', sourceType: 'article', sourceId: 'test-article', contextSentence: 'The evidence was clear.' },
    { word: 'listen', sourceType: 'lesson', sourceId: 'test-lesson', contextSentence: 'Listen to this evidence.' },
    { word: 'adopt', sourceType: 'similar', sourceId: 'test-similar', contextSentence: 'We adopt a plan.' }
  ];
  const fixture = { articles, lessons, vocab, similarHistory: [similar], settings: { theme: 'light', deepseekKey: 'sk-fixture-only' } };
  let finishTranslation;
  let finishLookup;
  let storyRequests = 0;
  await page.addInitScript(fixture => {
    if (localStorage.getItem('test-fixture-installed')) return;
    for (const [key, value] of Object.entries({
      minimal_articles: fixture.articles,
      minimal_listener_lessons: fixture.lessons,
      minimal_unified_vocab: fixture.vocab,
      minimal_similar_history: fixture.similarHistory,
      minimal_settings: fixture.settings
    })) localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem('test-fixture-installed', '1');
  }, fixture);
  await context.route('https://api.deepseek.com/chat/completions', async route => {
    const payload = route.request().postDataJSON();
    const text = payload.messages[0].content;
    const respond = content => route.fulfill({ json: { choices: [{ message: { content } }] } });
    if (text.includes('中英翻译大师')) {
      await new Promise(resolve => { finishTranslation = resolve; });
      return respond('这条延迟译文属于第一篇文章。').catch(() => {});
    }
    const lookup = payload.messages[1]?.content.match(/目标单词: "([^"]+)"/)?.[1];
    if (lookup === 'adapt') await new Promise(resolve => { finishLookup = resolve; });
    const content = text.includes('虚构爆料故事') ? JSON.stringify({
      title: '谁偷换了演讲稿',
      paragraphs: [
        { en: 'We saw the witness reveal the evidence.', zh: '我们看见证人公开了证据。' },
        { en: 'I suspect the message exposed a public record.', zh: '我怀疑那条消息曝光了一份公开记录。' }
      ],
      words: ['evidence', 'suspect', 'reveal', ...JSON.parse(payload.messages[1].content).候选拓展词.slice(0, 3)].map(word => ({
        word, meaning: '故事里的词义', anchor: '剧情线索',
        tip: word === 'reveal' ? '想象掀开遮盖布，真相露出来。揭露秘密就用 reveal a secret。' : '先在脑中过一遍画面，再自己造个短句。'
      }))
    }) : text.includes('形近词') ? JSON.stringify(similar) : JSON.stringify({
      phonetic: `/${lookup || 'test'}/`, contextMeaning: '语境释义', generalTranslation: '释义', definitions: []
    });
    if (text.includes('虚构爆料故事')) {
      const result = JSON.parse(content);
      storyRequests++;
      if (!baseline && storyRequests === 1) delete result.words[2].tip;
      result.paragraphs[1].en += ' The note said ' + result.words.slice(3).map(card => card.word).join(', ') + '.';
      return respond(JSON.stringify(result));
    }
    return respond(content);
  });

  await page.goto(url);
  await page.evaluate(async () => {
    const blob = await (await fetch('sample_lesson1.mp3')).blob();
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('MinimalEnglishDB', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('audio_files', { keyPath: 'id' });
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('audio_files', 'readwrite');
        transaction.objectStore('audio_files').put({ id: 'test-audio', blob, filename: 'test.mp3', type: 'audio/mpeg' });
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onerror = () => reject(transaction.error);
      };
    });
  });
  if (screenshots) await page.screenshot({
    path: path.join(screenshots, baseline ? 'before.png' : 'after.png'), animations: 'disabled'
  });

  const tab = name => page.locator(`.nav-item[data-tab="${name}"]`);
  const readTitle = () => page.locator('#readerArticleTitle').textContent();
  const openSettings = () => page.locator(baseline ? '.nav-item[data-tab="viewSettings"]' : '#btnOpenSettings').click();
  await page.getByText('验收用吃瓜故事', { exact: true }).click();
  assert.equal(await readTitle(), '验收用吃瓜故事');
  await page.locator('#btnToggleTranslate').click();
  assert(await page.getByText('他们公开了证人和消息。', { exact: true }).isVisible());
  await page.locator('#readerStoryReview summary').click();
  assert(await page.getByText('消息被公开', { exact: true }).isVisible());
  await page.locator('#btnReaderBack').click();
  if (!baseline) {
    await page.getByText('验收用文章', { exact: true }).click();
    const translationRequest = page.waitForRequest(request => request.postData()?.includes('中英翻译大师'));
    await page.locator('#btnToggleTranslate').click();
    await translationRequest;
    await page.locator('#btnReaderBack').click();
    await page.getByText('验收用吃瓜故事', { exact: true }).click();
    await page.locator('#btnToggleTranslate').click();
    finishTranslation();
    assert(await page.getByText('他们公开了证人和消息。', { exact: true }).isVisible());
    assert.equal(await readTitle(), '验收用吃瓜故事');
    await page.locator('#readerContentArea [data-word="reveal"]').click();
    await page.locator('#btnInspectSimilar').click();
    await page.locator('#viewSimilarWords.active').waitFor();
    assert.equal(await page.locator('#inputSimilarTarget').inputValue(), 'reveal');
    await page.locator('#btnBackFromSimilar').click();
    assert(await page.getByText('他们公开了证人和消息。', { exact: true }).isVisible());
    await page.locator('#btnReaderBack').click();

    await page.getByText('验收用文章', { exact: true }).click();
    const lookupRequest = page.waitForRequest(request => request.postData()?.includes('adapt'));
    await page.locator('#readerContentArea [data-word="adapt"]').click();
    await lookupRequest;
    await page.locator('#sheetBackdrop').click({ position: { x: 8, y: 8 } });
    await page.locator('#readerContentArea [data-word="evidence"]').click();
    await page.waitForFunction(() => document.getElementById('sheetPhonetic').textContent === '/evidence/');
    const lookupResponse = page.waitForResponse(response => response.request().postData()?.includes('目标单词') &&
      JSON.parse(response.request().postData()).messages[1].content.includes('"adapt"'));
    finishLookup();
    await lookupResponse;
    assert.equal(await page.locator('#sheetPhonetic').textContent(), '/evidence/');
    await page.locator('#sheetBackdrop').click({ position: { x: 8, y: 8 } });
    await page.locator('#btnReaderBack').click();
  }
  await page.locator('#btnOpenStory').click();
  await page.locator('#storyWords').fill('evidence, suspect, reveal');
  await page.locator('#btnGenerateStory').click();
  await page.locator('#readerContainer.active').waitFor();
  assert.equal(await readTitle(), '谁偷换了演讲稿');
  assert.equal(await page.locator('[data-story-role="target"]').count(), 3);
  if (!baseline) {
    assert.equal(storyRequests, 2);
    const review = page.locator('#readerStoryReview');
    assert.equal(await review.getByRole('heading').textContent(), '中文记忆小技巧');
    assert(await review.getByText(/揭露秘密就用 reveal a secret/).isVisible());
    assert.equal(await review.locator('details[open]').count(), 3);
    const extra = review.locator('details').nth(3);
    assert(!(await extra.locator('.story-tip').isVisible()));
    await extra.locator('summary').click();
    assert(await extra.locator('.story-tip').isVisible());
    assert(await page.locator('#readerContentArea + #readerStoryReview').isVisible());
    assert(await page.evaluate(() =>
      JSON.parse(localStorage.minimal_articles)[0].story.words.every(word => Boolean(word.tip))));
  }
  await page.locator('[data-word="reveal"].word-token').click();
  await page.getByText('语境释义', { exact: true }).last().waitFor();
  await page.locator('#btnToggleSaveWord').click();
  await page.locator('#btnReaderBack').click();
  await tab('viewVocab').click();
  await page.locator('.vocab-card[data-word="reveal"] .vocab-source-tag').click();
  assert.equal(await readTitle(), '谁偷换了演讲稿');
  if (!baseline) assert(await page.locator('#readerStoryReview').getByText(/揭露秘密就用 reveal a secret/).isVisible());
  await page.locator('#btnReaderBack').click();
  if (!baseline) {
    await page.locator('.vocab-card[data-word="adopt"] .vocab-source-tag').click();
    await page.locator('#viewSimilarWords.active').waitFor();
    assert(await page.getByText('验收用形近词', { exact: true }).first().isVisible());
    await page.locator('#btnBackFromSimilar').click();
    await page.locator('.vocab-card[data-word="adopt"] .btn-vocab-story').click();
    assert.equal(await page.locator('#storyWords').inputValue(), 'adopt');
    await page.locator('#btnCloseStory').click();
  }

  await tab('viewLessons').click();
  await page.getByText('验收用本地音频', { exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#nativeAudio').readyState >= 2);
  await page.locator('#btnPlayPause').click();
  await page.waitForFunction(() => !document.querySelector('#nativeAudio').paused);
  await page.locator('.sentence-repeat-btn').nth(1).click();
  await page.waitForFunction(() => document.querySelector('#nativeAudio').currentTime >= 5);
  await page.locator('#btnToggleDictation').click();
  await page.locator('#btnDictationClose').click();
  await page.locator('#btnListenerBack').click();
  if (!baseline) {
    await page.reload();
    await tab('viewLessons').click();
    await page.locator('#btnContinueListening').click();
    await page.waitForFunction(() => document.querySelector('#nativeAudio').currentTime >= 5);
    await page.locator('#btnListenerBack').click();
  }

  await openSettings();
  await page.locator('#backupFileInput').setInputFiles({
    name: 'backup-v2.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, ...fixture }))
  });
  await page.getByText('数据备份恢复成功！', { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => ({
    articles: JSON.parse(localStorage.minimal_articles),
    lessons: JSON.parse(localStorage.minimal_listener_lessons),
    vocab: JSON.parse(localStorage.minimal_unified_vocab),
    similarHistory: JSON.parse(localStorage.minimal_similar_history)
  })), { articles, lessons, vocab, similarHistory: [similar] });
  if (!baseline) {
    await page.locator('#backupFileInput').setInputFiles({
      name: 'invalid.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 2, articles: [], vocab: [{}] }))
    });
    await page.getByText('备份文件格式有误，恢复失败', { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.minimal_articles)), articles);
    await page.locator('#btnBackFromSettings').click();
    assert(await page.locator('#viewLessons.active').isVisible());
    assert.equal(await page.locator('.nav-item').count(), 3);
  }
  assert.deepEqual(errors, []);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  try {
    await run(browser);
    console.log(baseline ? 'PASS baseline' : 'PASS refactor');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
