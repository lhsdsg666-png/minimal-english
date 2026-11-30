import { state } from './storage.js';
import { requestDeepSeek } from './deepseek.js';
import { escapeHtml, showToast } from './ui.js';

export const STORY_WORD_PATTERN = /^[a-z]+(?:['-][a-z]+)*$/;
export const STORY_WORD_SPLITTER = /([a-z0-9]+(?:['’‐‑-][a-z0-9]+)*)/gi;
const MAX_STORY_TARGETS = 16;
const CHINESE_TEXT = /\p{Script=Han}/u;

export function normalizeStoryWord(word) {
  return word.trim().toLowerCase().replace(/’/g, "'").replace(/[‐‑]/g, '-');
}

export function getArticleStoryWords(article) {
  const words = Array.isArray(article.story?.words) ? article.story.words : [];
  return new Map(words.filter(item => typeof item?.word === 'string').map(item => [item.word, item]));
}

export function renderStoryReview(scope, words) {
  const scopeLabel = document.getElementById('readerStoryScope');
  const review = document.getElementById('readerStoryReview');
  const hasTips = Array.from(words.values()).some(item => item.tip);
  scopeLabel.hidden = review.hidden = words.size === 0;
  scopeLabel.textContent = words.size ? `🍉 ${scope}` : '';
  review.innerHTML = words.size ? `
    <h2 id="readerStoryReviewTitle">${hasTips ? '中文记忆小技巧' : '故事记忆卡'}</h2>
    <p class="story-help">${hasTips ? '看完故事，试着用下面的联想复述一遍。点开拓展词可以一起复习。' : '先回想故事里的意思，再点开核对。'}</p>
    ${Array.from(words.values(), item => `
      <details${item.tip && item.target ? ' open' : ''}>
        <summary><b lang="en">${escapeHtml(item.word)}</b> <span>${item.target ? '目标词' : '拓展词'}</span></summary>
        <p><strong>${escapeHtml(item.meaning)}</strong></p>
        ${item.tip ? `<p class="story-tip">${escapeHtml(item.tip)}</p>` : ''}
        <p>${escapeHtml(item.anchor)}</p>
      </details>
    `).join('')}
  ` : '';
}

async function getStoryCandidates(scope, targets, signal) {
  if (scope === '不限') return null;
  const loadError = '词表加载失败，请刷新页面后重试。';
  const response = await fetch(`wordlists/${encodeURIComponent(scope)}.txt`, { signal });
  if (!response.ok) throw new Error(loadError);
  const words = (await response.text()).split(/\s+/).filter(word =>
    word.length >= 5 && STORY_WORD_PATTERN.test(word) && !targets.includes(word)
  );
  if (words.length < 5) throw new Error(loadError);

  // Shuffle only the portion we send. A fresh sample keeps the stories varied.
  const sampleSize = Math.min(words.length, 160);
  for (let i = 0; i < sampleSize; i++) {
    const j = i + Math.floor(Math.random() * (words.length - i));
    [words[i], words[j]] = [words[j], words[i]];
  }
  return words.slice(0, sampleSize);
}

function parseStoryResult(raw, targets, candidates) {
  const story = JSON.parse(raw || '');
  const title = typeof story?.title === 'string' ? story.title.trim() : '';
  const paragraphs = Array.isArray(story?.paragraphs) ? story.paragraphs : [];
  const words = Array.isArray(story?.words) ? story.words : [];
  const validParagraph = paragraph => typeof paragraph?.en === 'string' && /[a-z]/i.test(paragraph.en)
    && !CHINESE_TEXT.test(paragraph.en)
    && typeof paragraph?.zh === 'string' && CHINESE_TEXT.test(paragraph.zh);
  if (!title || paragraphs.length < 2 || !paragraphs.every(validParagraph)) {
    throw new Error('请返回标题和至少两段一一对应的中英文段落。');
  }

  const content = paragraphs.map(({ en }) => en.replace(/\s+/g, ' ').trim()).join('\n\n');
  const translation = paragraphs.map(({ zh }) => zh.replace(/\s+/g, ' ').trim()).join('\n\n');
  const bodyWords = new Set((content.match(STORY_WORD_SPLITTER) || []).map(normalizeStoryWord));
  const missing = targets.filter(word => !bodyWords.has(word));
  if (missing.length) throw new Error(`这些目标词必须以原拼写出现在英文正文里：${missing.join(', ')}。`);

  const cards = new Map();
  for (const item of words) {
    const word = typeof item?.word === 'string' ? normalizeStoryWord(item.word) : '';
    const meaning = typeof item?.meaning === 'string' ? item.meaning.trim() : '';
    const anchor = typeof item?.anchor === 'string' ? item.anchor.trim() : '';
    const tip = typeof item?.tip === 'string' ? item.tip.trim() : '';
    const target = targets.includes(word);
    if (STORY_WORD_PATTERN.test(word) && bodyWords.has(word) && meaning && anchor
      && (target || !candidates || candidates.includes(word))) {
      cards.set(word, { word, meaning, anchor, tip, target });
    }
  }
  const extras = Array.from(cards.values()).filter(item => !item.target);
  if (!targets.every(word => cards.has(word)) || extras.length < 3 || extras.length > 5) {
    throw new Error('请为每个目标词和 3–5 个出现在正文的合规拓展词提供释义及记忆线索。');
  }
  const missingTips = Array.from(cards.values()).filter(({ tip, meaning, anchor }) =>
    !CHINESE_TEXT.test(tip) || tip === meaning || tip === anchor);
  if (missingTips.length) {
    throw new Error(`请为这些词分别补一条具体的中文记忆小技巧（tip）：${missingTips.map(item => item.word).join(', ')}。`);
  }
  return { title, content, translation, words: [...targets.map(word => cards.get(word)), ...extras] };
}

async function generateVocabularyStory(targets, scope, apiKey, signal, onRetry) {
  const candidates = await getStoryCandidates(scope, targets, signal);
  const system = `你为中文母语的英语学习者写让人想转发的虚构爆料故事。开头就抛出一个大瓜，中段让角色的选择带出词义，结尾的反转重新解释之前的线索。用虚构人物和地点。可以写群聊翻车、身份互换、聚会揭穿秘密等离谱但自洽的剧情。
使用自然口语和这个范围的常见英语，正文约 ${targets.length > 10 ? '180–260' : '120–180'} 个词，分成 3–5 段。每个目标词都必须保留原拼写（可以改变大小写），作为完整的英文词自然出现在正文至少一次。根据故事需要，选 3–5 个不同的拓展词，词形同样要完整出现在正文里。${candidates ? '所有拓展词从用户消息的候选词表中挑选。' : '挑选剧情相关、值得记忆的常用词。'}
每段英文配对应中文，标题用中文，要有悬念。为每个学习词（包括目标词和拓展词）写三项内容：
- meaning：它在故事里的中文义。
- anchor：一句话指出故事里发生了哪件事，让读者对应上词义。
- tip：用一两句通俗中文给一个脱离文章也能用的小技巧。优先用具体画面联想、简短口诀、易混词对比或常见搭配，选最适合这个词的一种，并说清怎么用。例如 reveal：“想象把假名单上的遮盖布一掀，真相就露出来了。揭露秘密就想到 reveal a secret。” 不要复述释义或剧情句，也不要编造词根、词源。
仅输出合法 JSON。不要在字段里添加 Markdown。结构为 {"title":"中文故事标题","paragraphs":[{"en":"英文段落","zh":"对应中文段落"}],"words":[{"word":"词","meaning":"故事里的中文义","anchor":"对应的剧情线索","tip":"具体可复述的中文记忆小技巧"}]}。`;
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify({ 词汇范围: scope, 目标词: targets, 候选拓展词: candidates }) }
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const content = await requestDeepSeek(apiKey, {
      max_tokens: 6144,
      response_format: { type: 'json_object' },
      messages
    }, signal);
    try {
      return parseStoryResult(content, targets, candidates);
    } catch (error) {
      if (attempt === 1) throw new Error('这次生成的故事或中文记忆小技巧不完整，请重新生成。');
      const correction = error instanceof SyntaxError ? '返回完整且合法的 JSON 对象。' : error.message;
      messages.push({ role: 'user', content: `请重写一篇完整故事并修正这个问题：${correction}` });
      onRetry();
    }
  }
}

export function initializeStoryGenerator({ openStoryArticle, openSettings }) {
  const dialog = document.getElementById('storyDialog');
  const form = document.getElementById('storyForm');
  const input = document.getElementById('storyWords');
  const scopeInput = document.getElementById('storyScope');
  const status = document.getElementById('storyStatus');
  const submit = document.getElementById('btnGenerateStory');
  const settings = document.getElementById('btnStorySettings');
  let pending = null;

  function openStory(word) {
    if (typeof word === 'string') input.value = word;
    if (dialog.open) return;
    const hasKey = Boolean((state.settings.deepseekKey || '').trim());
    input.removeAttribute('aria-invalid');
    status.textContent = hasKey ? '' : '请先在设置中保存 DeepSeek API Key。';
    settings.hidden = hasKey;
    submit.disabled = !hasKey;
    dialog.showModal();
  }

  document.getElementById('btnOpenStory').addEventListener('click', () => openStory());

  document.getElementById('btnCloseStory').addEventListener('click', () => dialog.close());
  settings.addEventListener('click', () => {
    dialog.close();
    openSettings();
    document.getElementById('inputDeepseekKey').focus();
  });
  dialog.addEventListener('close', () => {
    pending?.abort();
    pending = null;
    input.disabled = scopeInput.disabled = false;
    submit.textContent = '生成并阅读';
  });
  input.addEventListener('input', () => {
    if (!input.hasAttribute('aria-invalid')) return;
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const apiKey = (state.settings.deepseekKey || '').trim();
    if (pending || !apiKey) return;

    const targets = [...new Set(input.value.split(/[\s,，、;；]+/).filter(Boolean).map(normalizeStoryWord))];
    const invalid = targets.find(word => !STORY_WORD_PATTERN.test(word));
    if (invalid || !targets.length || targets.length > MAX_STORY_TARGETS) {
      status.textContent = invalid ? `「${invalid}」不是有效的英文单词。` : `请输入 1–${MAX_STORY_TARGETS} 个英文单词。`;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    const scope = scopeInput.value;
    const request = new AbortController();
    const timer = setTimeout(() => request.abort('timeout'), 60000);
    pending = request;
    input.disabled = scopeInput.disabled = submit.disabled = true;
    submit.textContent = '生成中…';
    status.textContent = '正在编故事和中文记忆小技巧…';

    try {
      const result = await generateVocabularyStory(targets, scope, apiKey, request.signal, () => {
        if (pending === request && dialog.open) status.textContent = '正在补齐词汇和记忆小技巧…';
      });
      if (pending !== request || request.signal.aborted || !dialog.open) return;
      const { words, ...article } = result;
      article.id = 'story_' + Date.now();
      article.createdAt = new Date().toISOString();
      article.story = { scope, words };
      state.articles.unshift(article);
      try {
        state.saveArticles();
      } catch (error) {
        state.articles.shift();
        throw new Error('手机本地存储写入失败，故事暂未保存。');
      }
      document.getElementById('articleSearchInput').value = '';
      dialog.close();
      openStoryArticle(article.id);
      showToast('故事已保存到「我的文章」');
    } catch (error) {
      if (pending !== request || !dialog.open) return;
      status.textContent = request.signal.reason === 'timeout' ? '生成时间过长，请重试。'
        : error instanceof TypeError ? '网络连接失败，请联网后重试。'
        : error.message;
    } finally {
      clearTimeout(timer);
      if (pending === request) {
        pending = null;
        input.disabled = scopeInput.disabled = submit.disabled = false;
        submit.textContent = '生成并阅读';
      }
    }
  });
  return openStory;
}
