import { state } from './src/storage.js';
import { saveAudioBlob, getAudioBlob } from './src/audio-storage.js';
import { requestDeepSeek, DeepSeekError } from './src/deepseek.js';
import { lookupWord } from './src/dictionary.js';
import { DEFAULT_ARTICLE, DEFAULT_LESSONS, DEFAULT_SIMILAR_PRESETS } from './src/seed.js';

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toastMsg');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}

function speakWord(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

// Update Top Badge & Bottom Navigation Badges
function updateVocabBadges() {
  const unmasteredCount = state.vocab.filter(v => !v.mastered).length;
  const badge = document.getElementById('vocabBadgeCount');
  if (badge) {
    if (unmasteredCount > 0) {
      badge.textContent = unmasteredCount > 99 ? '99+' : unmasteredCount;
      badge.style.display = 'block';
    } else {
      badge.style.display = 'none';
    }
  }

  const vocabTotal = document.getElementById('vocabTotalCount');
  if (vocabTotal) vocabTotal.textContent = `${state.vocab.length} 词`;

  // Update top brand badge if currently in Vocab tab
  if (state.currentTab === 'viewVocab') {
    const topBadge = document.getElementById('brandBadge');
    if (topBadge) topBadge.textContent = `${state.vocab.length} 词`;
  }
}

// Apply settings to DOM
function applySettings() {
  document.body.setAttribute('data-theme', state.settings.theme);
  document.body.setAttribute('data-font', state.settings.font);
  document.documentElement.style.setProperty('--article-font-size', `${state.settings.fontSize}px`);

  // Update settings inputs if present
  const fontDisplay = document.getElementById('fontSizeDisplay');
  if (fontDisplay) fontDisplay.textContent = `${state.settings.fontSize}px`;
  const fontSlider = document.getElementById('fontSizeSlider');
  if (fontSlider) fontSlider.value = state.settings.fontSize;

  const pauseSelect = document.getElementById('settingAutoPauseSec');
  if (pauseSelect) pauseSelect.value = state.settings.autoPauseSec;
  const rewindSelect = document.getElementById('settingRewindStep');
  if (rewindSelect) rewindSelect.value = state.settings.rewindStep;

  // Active theme pill
  document.querySelectorAll('.theme-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.themeVal === state.settings.theme);
  });
  document.querySelectorAll('.font-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.fontVal === state.settings.font);
  });

  // DeepSeek status tag
  const statusTag = document.getElementById('deepseekStatusTag');
  const clearBtn = document.getElementById('btnClearDeepseekKey');
  if (statusTag) {
    if (state.settings.deepseekKey) {
      statusTag.textContent = '已连接';
      statusTag.style.backgroundColor = 'var(--success-light)';
      statusTag.style.color = 'var(--success)';
      if (clearBtn) clearBtn.style.display = 'block';
    } else {
      statusTag.textContent = '未开启';
      statusTag.style.backgroundColor = 'var(--accent-light)';
      statusTag.style.color = 'var(--accent)';
      if (clearBtn) clearBtn.style.display = 'none';
    }
  }
}

// ==================== 6. WORD INSPECTOR BOTTOM SHEET ====================
let currentInspectorData = null;

async function openWordInspector(word, sentence, sourceType, sourceId, sourceTitle) {
  const clean = word.toLowerCase().trim();
  if (!clean) return;

  currentInspectorData = {
    word: clean,
    sentence: sentence || '',
    sourceType: sourceType || 'article',
    sourceId: sourceId || '',
    sourceTitle: sourceTitle || '极简英文'
  };

  const sheet = document.getElementById('wordBottomSheet');
  const backdrop = document.getElementById('sheetBackdrop');
  const wordEl = document.getElementById('sheetWord');
  const phoneticEl = document.getElementById('sheetPhonetic');
  const transText = document.getElementById('sheetTranslationText');
  const transInput = document.getElementById('sheetTranslationInput');
  const aiBox = document.getElementById('sheetAiContextBox');
  const aiText = document.getElementById('sheetAiContextText');
  const ctxBox = document.getElementById('sheetContextBox');
  const ctxText = document.getElementById('sheetContextText');
  const defsContainer = document.getElementById('sheetDefinitionsContainer');
  const btnSave = document.getElementById('btnToggleSaveWord');

  wordEl.textContent = clean;
  phoneticEl.textContent = '/.../';
  transText.textContent = '查询释义中...';
  transInput.value = '';
  transInput.style.display = 'none';
  aiBox.style.display = 'none';
  defsContainer.innerHTML = '';

  // Context sentence with target word highlighted
  if (sentence) {
    ctxBox.style.display = 'block';
    const regex = new RegExp(`(\\b${clean}\\w*\\b)`, 'gi');
    ctxText.innerHTML = escapeHtml(sentence).replace(regex, '<span style="background:var(--highlight-word-bg); font-weight:700; color:var(--highlight-word-text); padding:0 2px; border-radius:3px;">$1</span>');
  } else {
    ctxBox.style.display = 'none';
  }

  // Check if word is already saved in vocabulary
  const existing = state.getWord(clean);
  if (existing) {
    btnSave.textContent = existing.mastered ? '已掌握 · 点击重新学习' : '✓ 已在生词本 · 标记掌握/移出';
    btnSave.style.backgroundColor = 'var(--text-secondary)';
    if (existing.translation) {
      transText.textContent = existing.translation;
      transInput.value = existing.translation;
    }
    if (existing.phonetic) {
      phoneticEl.textContent = existing.phonetic;
    }
  } else {
    btnSave.textContent = '+ 记入生词本';
    btnSave.style.backgroundColor = 'var(--accent)';
  }

  // Open Sheet
  sheet.classList.add('active');
  backdrop.classList.add('active');

  // Async fetch definition
  try {
    const res = await lookupWord(clean, sentence);
    phoneticEl.textContent = res.phonetic || `/${clean}/`;
    
    if (res.contextMeaning) {
      aiBox.style.display = 'block';
      aiText.textContent = res.contextMeaning;
    }

    if (!existing || !existing.translation) {
      transText.textContent = res.contextMeaning || res.generalTranslation || '常用词汇';
      transInput.value = transText.textContent;
    }

    if (res.definitions && res.definitions.length > 0) {
      defsContainer.innerHTML = res.definitions.map(d => `
        <div class="meaning-item">
          <strong>${escapeHtml(d.pos)}</strong> ${escapeHtml(d.def)}
        </div>
      `).join('');
    }
  } catch (err) {
    transText.textContent = '已就绪（支持手动添加释义笔记）';
  }
}

function closeWordInspector() {
  document.getElementById('wordBottomSheet')?.classList.remove('active');
  document.getElementById('sheetBackdrop')?.classList.remove('active');
}

// ==================== 7. ARTICLE MANAGEMENT & READER VIEW ====================
function renderArticleList() {
  const container = document.getElementById('articleListContainer');
  const countEl = document.getElementById('articleTotalCount');
  const query = (document.getElementById('articleSearchInput')?.value || '').toLowerCase().trim();

  let list = state.articles;
  if (query) {
    list = list.filter(a => a.title.toLowerCase().includes(query) || a.content.toLowerCase().includes(query));
  }

  if (countEl) countEl.textContent = `${state.articles.length} 篇`;

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px 16px; color: var(--text-muted);">
        <p style="font-size:32px; margin-bottom:8px;">📖</p>
        <p style="font-size:14px;">暂无匹配文章，点击右上角「+ 存文章」开始存入你的第一篇英文文章！</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(art => {
    const totalWords = art.content.trim() ? art.content.trim().split(/\s+/).length : 0;
    const unknownCount = state.vocab.filter(v => v.sourceType === 'article' && v.sourceId === art.id && !v.mastered).length;
    const snippet = art.content.replace(/\s+/g, ' ').slice(0, 110) + '...';

    return `
      <div class="article-card" data-article-id="${art.id}">
        <div class="article-card-header">
          <h3 class="article-card-title">${escapeHtml(art.title)}</h3>
          <span class="badge-tag">${totalWords} 词</span>
        </div>
        <div class="article-card-meta">
          ${art.story ? `<span class="reader-story-scope">🍉 ${escapeHtml(art.story.scope)}</span><span>•</span>` : ''}
          <span>${unknownCount} 个生词标记</span>
          <span>•</span>
          <span>${art.createdAt ? new Date(art.createdAt).toLocaleDateString() : '近期'}</span>
        </div>
        <p class="article-card-snippet">${escapeHtml(snippet)}</p>
      </div>
    `;
  }).join('');
}

function openReader(articleId) {
  const article = state.articles.find(a => a.id === articleId);
  if (!article) return;

  state.currentArticleId = articleId;
  const container = document.getElementById('readerContainer');
  const titleEl = document.getElementById('readerArticleTitle');
  const headerTitleEl = document.getElementById('readerHeaderTitle');
  const wordsEl = document.getElementById('readerArticleWords');
  const savedWordsEl = document.getElementById('readerArticleSavedWords');
  const contentArea = document.getElementById('readerContentArea');
  const storyWords = getArticleStoryWords(article);
  renderStoryReview(article.story?.scope, storyWords);

  titleEl.textContent = article.title;
  headerTitleEl.textContent = article.title;

  const totalWords = article.content.trim() ? article.content.trim().split(/\s+/).length : 0;
  const unknownInArticle = state.vocab.filter(w => w.sourceId === articleId && !w.mastered);

  wordsEl.textContent = `${totalWords} 词`;
  savedWordsEl.textContent = `${unknownInArticle.length} 个生词已标记`;

  state.showArticleTranslation = false;
  contentArea.classList.remove('show-translation');
  const btnTranslate = document.getElementById('btnToggleTranslate');
  if (btnTranslate) {
    btnTranslate.classList.remove('active');
    btnTranslate.querySelector('span').textContent = '译';
  }

  // Tokenize paragraphs & words
  const paragraphs = article.content.split(/\n\s*\n/);
  const transParagraphs = article.translation ? article.translation.split(/\n\s*\n/) : [];

  contentArea.innerHTML = paragraphs.map((para, pIdx) => {
    const tokens = para.split(storyWords.size ? STORY_WORD_SPLITTER : /([a-zA-Z]+(?:'[a-zA-Z]+)?)/g);
    const tokenHtml = tokens.map(token => {
      const clean = storyWords.size ? normalizeStoryWord(token) : token.toLowerCase();
      const isWord = storyWords.size ? STORY_WORD_PATTERN.test(clean) : /^[a-z]+(?:'[a-z]+)?$/.test(clean);
      if (isWord) {
        const wordObj = state.getWord(clean);
        const isUnknown = wordObj && !wordObj.mastered;
        const storyWord = storyWords.get(clean);
        const storyRole = storyWord ? ` data-story-role="${storyWord.target ? 'target' : 'extra'}"` : '';
        return `<span class="word-token ${isUnknown ? 'unknown-highlight' : ''}" data-word="${escapeHtml(clean)}" data-para-idx="${pIdx}"${storyRole}>${escapeHtml(token)}</span>`;
      }
      return escapeHtml(token);
    }).join('');

    const trans = transParagraphs[pIdx] ? `<div class="para-trans">${escapeHtml(transParagraphs[pIdx])}</div>` : '';
    return `<p class="reader-para" data-p-idx="${pIdx}">${tokenHtml}</p>${trans}`;
  }).join('');

  container.classList.add('active');
}

function closeReader() {
  document.getElementById('readerContainer')?.classList.remove('active');
  state.currentArticleId = null;
  state.showArticleTranslation = false;
  renderArticleList();
}

async function toggleArticleTranslation() {
  if (!state.currentArticleId) return;
  const article = state.articles.find(a => a.id === state.currentArticleId);
  if (!article) return;

  const btn = document.getElementById('btnToggleTranslate');
  const contentArea = document.getElementById('readerContentArea');
  const span = btn?.querySelector('span');

  if (state.showArticleTranslation) {
    state.showArticleTranslation = false;
    contentArea.classList.remove('show-translation');
    btn?.classList.remove('active');
    showToast('已隐藏中文对照');
    return;
  }

  if (article.translation) {
    state.showArticleTranslation = true;
    contentArea.classList.add('show-translation');
    btn?.classList.add('active');
    showToast('已显示全文中文对照');
    return;
  }

  // Translate with DeepSeek
  if (!state.settings.deepseekKey) {
    showToast('请先在「设置」中配置 DeepSeek API Key 开启一键全文翻译');
    return;
  }

  showToast('🤖 DeepSeek 正在翻译全文，请稍候...');
  if (span) span.textContent = '...';

  try {
    const translatedText = (await requestDeepSeek(state.settings.deepseekKey, {
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: '你是一个高水平的中英翻译大师。请将用户提供的英文文章翻译为优雅、地道、信达雅的中文。必须严格保持段落数量与原文一一对应，段落间用两个换行分隔。不要输出任何多余的寒暄或解释。'
        },
        {
          role: 'user',
          content: article.content
        }
      ]
    })).trim();

    article.translation = translatedText;
    state.saveArticles();

    // Re-render reader with cached translation
    openReader(state.currentArticleId);
    state.showArticleTranslation = true;
    contentArea.classList.add('show-translation');
    btn?.classList.add('active');
    if (span) span.textContent = '译';
    showToast('✨ 全文对照翻译完成！');
  } catch (e) {
    if (span) span.textContent = '译';
    showToast('翻译请求失败，请检查网络或 API Key');
  }
}

// Add/Edit Article Modal
function openArticleModal(articleId = null) {
  const modal = document.getElementById('articleModalBackdrop');
  const titleInput = document.getElementById('articleTitleInput');
  const contentInput = document.getElementById('articleContentInput');
  const modalTitle = document.getElementById('articleModalTitle');
  const storyEditNote = document.getElementById('articleStoryEditNote');

  if (articleId) {
    const art = state.articles.find(a => a.id === articleId);
    if (!art) return;
    modalTitle.textContent = '编辑英语文章';
    titleInput.value = art.title;
    contentInput.value = art.content;
    storyEditNote.hidden = !art.story;
    modal.dataset.editId = articleId;
  } else {
    modalTitle.textContent = '存入新英语文章';
    titleInput.value = '';
    contentInput.value = '';
    storyEditNote.hidden = true;
    delete modal.dataset.editId;
  }

  updateModalWordCount();
  modal.classList.add('active');
}

function closeArticleModal() {
  document.getElementById('articleModalBackdrop')?.classList.remove('active');
}

function updateModalWordCount() {
  const content = document.getElementById('articleContentInput')?.value || '';
  const count = content.trim() ? content.trim().split(/\s+/).length : 0;
  const countEl = document.getElementById('modalWordCount');
  if (countEl) countEl.textContent = `${count} 词`;
}

function saveArticleFromModal() {
  const modal = document.getElementById('articleModalBackdrop');
  const title = document.getElementById('articleTitleInput').value.trim();
  const content = document.getElementById('articleContentInput').value.trim();

  if (!title || !content) {
    showToast('请填写文章标题和英文正文');
    return;
  }

  const editId = modal.dataset.editId;
  if (editId) {
    const art = state.articles.find(a => a.id === editId);
    if (art) {
      art.title = title;
      if (art.content !== content) {
        art.content = content;
        art.translation = null;
        delete art.story;
      }
    }
  } else {
    const newArt = {
      id: 'article_' + Date.now(),
      title,
      content,
      translation: null,
      createdAt: new Date().toISOString()
    };
    state.articles.unshift(newArt);
  }

  state.saveArticles();
  closeArticleModal();
  renderArticleList();
  showToast('文章已保存！');

  if (editId && state.currentArticleId === editId) {
    openReader(editId);
  }
}

// ==================== 7.1 VOCABULARY STORIES ====================
const STORY_WORD_PATTERN = /^[a-z]+(?:['-][a-z]+)*$/;
const STORY_WORD_SPLITTER = /([a-z0-9]+(?:['’‐‑-][a-z0-9]+)*)/gi;
const MAX_STORY_TARGETS = 16;

function normalizeStoryWord(word) {
  return word.trim().toLowerCase().replace(/’/g, "'").replace(/[‐‑]/g, '-');
}

function getArticleStoryWords(article) {
  const words = Array.isArray(article.story?.words) ? article.story.words : [];
  return new Map(words.filter(item => typeof item?.word === 'string').map(item => [item.word, item]));
}

function renderStoryReview(scope, words) {
  const scopeLabel = document.getElementById('readerStoryScope');
  const review = document.getElementById('readerStoryReview');
  scopeLabel.hidden = review.hidden = words.size === 0;
  scopeLabel.textContent = words.size ? `🍉 ${scope}` : '';
  review.innerHTML = words.size ? `
    <h2>故事记忆卡</h2>
    <p class="story-help">先回想故事里的意思，再点开核对。</p>
    ${Array.from(words.values(), item => `
      <details>
        <summary><b lang="en">${escapeHtml(item.word)}</b> <span>${item.target ? '目标词' : '拓展词'}</span></summary>
        <p><strong>${escapeHtml(item.meaning)}</strong></p>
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
    && !/\p{Script=Han}/u.test(paragraph.en)
    && typeof paragraph?.zh === 'string' && /\p{Script=Han}/u.test(paragraph.zh);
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
    const target = targets.includes(word);
    if (STORY_WORD_PATTERN.test(word) && bodyWords.has(word) && meaning && anchor
      && (target || !candidates || candidates.includes(word))) {
      cards.set(word, { word, meaning, anchor, target });
    }
  }
  const extras = Array.from(cards.values()).filter(item => !item.target);
  if (!targets.every(word => cards.has(word)) || extras.length < 3 || extras.length > 5) {
    throw new Error('请为每个目标词和 3–5 个出现在正文的合规拓展词提供释义及记忆线索。');
  }
  return { title, content, translation, words: [...targets.map(word => cards.get(word)), ...extras] };
}

async function generateVocabularyStory(targets, scope, apiKey, signal, onRetry) {
  const candidates = await getStoryCandidates(scope, targets, signal);
  const system = `你为中文母语的英语学习者写让人想转发的虚构爆料故事。开头就抛出一个大瓜，中段让角色的选择带出词义，结尾的反转重新解释之前的线索。用虚构人物和地点。可以写群聊翻车、身份互换、聚会揭穿秘密等离谱但自洽的剧情。
使用自然口语和这个范围的常见英语，正文约 ${targets.length > 10 ? '180–260' : '120–180'} 个词，分成 3–5 段。每个目标词都必须保留原拼写（可以改变大小写），作为完整的英文词自然出现在正文至少一次。根据故事需要，选 3–5 个不同的拓展词，词形同样要完整出现在正文里。${candidates ? '所有拓展词从用户消息的候选词表中挑选。' : '挑选剧情相关、值得记忆的常用词。'}
每段英文配对应中文，所有学习词（目标词和拓展词）都提供剧情中的精准中文义，以及一句把词义钉在具体情节或画面上的中文记忆线索。标题用中文，有悬念。
仅输出合法 JSON。不要在字段里添加 Markdown。结构为 {"title":"中文故事标题","paragraphs":[{"en":"英文段落","zh":"对应中文段落"}],"words":[{"word":"词","meaning":"该词在故事里的中文义","anchor":"结合剧情的一句中文记忆线索"}]}。`;
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify({ 词汇范围: scope, 目标词: targets, 候选拓展词: candidates }) }
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const content = await requestDeepSeek(apiKey, {
      max_tokens: 4096,
      response_format: { type: 'json_object' },
      messages
    }, signal);
    try {
      return parseStoryResult(content, targets, candidates);
    } catch (error) {
      if (attempt === 1) throw new Error('这次故事没有覆盖全部目标词或词汇范围，请重新生成。');
      const correction = error instanceof SyntaxError ? '返回完整且合法的 JSON 对象。' : error.message;
      messages.push({ role: 'user', content: `请重写一篇完整故事并修正这个问题：${correction}` });
      onRetry();
    }
  }
}

function initializeStoryGenerator() {
  const dialog = document.getElementById('storyDialog');
  const form = document.getElementById('storyForm');
  const input = document.getElementById('storyWords');
  const scopeInput = document.getElementById('storyScope');
  const status = document.getElementById('storyStatus');
  const submit = document.getElementById('btnGenerateStory');
  const settings = document.getElementById('btnStorySettings');
  let pending = null;

  document.getElementById('btnOpenStory').addEventListener('click', () => {
    const hasKey = Boolean((state.settings.deepseekKey || '').trim());
    input.removeAttribute('aria-invalid');
    status.textContent = hasKey ? '' : '请先在设置中保存 DeepSeek API Key。';
    settings.hidden = hasKey;
    submit.disabled = !hasKey;
    dialog.showModal();
  });

  document.getElementById('btnCloseStory').addEventListener('click', () => dialog.close());
  settings.addEventListener('click', () => {
    dialog.close();
    switchTab('viewSettings');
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
    status.textContent = '正在编故事并检查单词覆盖情况…';

    try {
      const result = await generateVocabularyStory(targets, scope, apiKey, request.signal, () => {
        if (pending === request && dialog.open) status.textContent = '正在补齐词汇并重写故事…';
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
      switchTab('viewArticles');
      openReader(article.id);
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
}

// ==================== 8. LESSON MANAGEMENT & LISTENER VIEW ====================
let nativeAudio = null;

function renderLessonList() {
  const container = document.getElementById('lessonListContainer');
  const countEl = document.getElementById('lessonTotalCount');
  const query = (document.getElementById('lessonSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#lessonFilterPills .pill.active')?.dataset.filter || 'all';

  let list = state.lessons;

  if (activePill === 'in_progress') {
    list = list.filter(l => !l.completed);
  } else if (activePill === 'favorite') {
    list = list.filter(l => l.favorite);
  } else if (activePill === 'completed') {
    list = list.filter(l => l.completed);
  }

  if (query) {
    list = list.filter(l =>
      l.title.toLowerCase().includes(query) ||
      (l.category && l.category.toLowerCase().includes(query)) ||
      (l.sentences && l.sentences.some(s => s.text.toLowerCase().includes(query)))
    );
  }

  if (countEl) countEl.textContent = `${state.lessons.length} 篇`;

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px 16px; color: var(--text-muted);">
        <p style="font-size:32px; margin-bottom:8px;">🎧</p>
        <p style="font-size:14px;">暂无匹配听力，点击右上角「+ 存听力」存入你的专属精听素材！</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(lesson => {
    const sentenceCount = lesson.sentences ? lesson.sentences.length : 0;
    const durStr = formatTime(lesson.duration || 0);
    const preview = lesson.sentences && lesson.sentences[0] ? lesson.sentences[0].text : '暂无原文预览';

    return `
      <div class="lesson-card" data-lesson-id="${lesson.id}">
        <div class="lesson-card-header">
          <span class="lesson-badge">${escapeHtml(lesson.category || '日常精听')}</span>
          <span class="lesson-meta-text">⏱ ${durStr} · ${sentenceCount} 句</span>
        </div>
        <h3 class="lesson-title-text">${escapeHtml(lesson.title)}</h3>
        <p class="lesson-preview-box">${escapeHtml(preview)}</p>
        <div class="lesson-footer-row">
          <span>${lesson.audioSourceType === 'tts' ? '🗣️ 智能朗读' : '🎵 原生音频'}</span>
          <span style="cursor:pointer;" class="btn-toggle-fav" data-fav-id="${lesson.id}">${lesson.favorite ? '❤️ 已收藏' : '🤍 收藏'}</span>
        </div>
      </div>
    `;
  }).join('');
}

async function openListener(lessonId) {
  const lesson = state.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  state.currentLessonId = lessonId;
  const container = document.getElementById('listenerContainer');
  const titleEl = document.getElementById('listenerHeaderTitle');
  const streamEl = document.getElementById('sentencesStream');

  titleEl.textContent = lesson.title;
  state.currentSentenceIndex = -1;
  state.dictationIndex = 0;
  state.showLessonTranslation = false;
  state.isBlindMode = false;
  container.classList.remove('show-translation', 'blind-mode');

  document.getElementById('transModeLabel').textContent = '译';
  document.getElementById('blindModeLabel').textContent = '🙈 盲听';

  // Render Sentences
  streamEl.innerHTML = (lesson.sentences || []).map((sent, sIdx) => {
    const words = sent.text.split(/([a-zA-Z0-9'-]+)/g);
    const wordsHtml = words.map(w => {
      if (/^[a-zA-Z0-9'-]+$/.test(w)) {
        const clean = w.toLowerCase();
        const wordObj = state.getWord(clean);
        const isUnknown = wordObj && !wordObj.mastered;
        return `<span class="sentence-word ${isUnknown ? 'unknown-highlight' : ''}" data-word="${escapeHtml(clean)}" data-sent-idx="${sIdx}">${escapeHtml(w)}</span>`;
      }
      return escapeHtml(w);
    }).join('');

    const transHtml = sent.trans ? `<div class="sentence-trans">${escapeHtml(sent.trans)}</div>` : '';
    const tsStr = formatTime(sent.startTime);

    return `
      <div class="sentence-card" id="sentCard_${sIdx}" data-sent-idx="${sIdx}">
        <div class="sentence-header-row">
          <span class="sentence-ts" data-time="${sent.startTime}">[${tsStr}]</span>
          <button class="sentence-repeat-btn" data-repeat-idx="${sIdx}" title="单句循环重放">🔂</button>
        </div>
        <div class="sentence-text">${wordsHtml}</div>
        ${transHtml}
      </div>
    `;
  }).join('');

  // Setup Audio
  if (!nativeAudio) {
    nativeAudio = document.getElementById('nativeAudio');
  }

  if (state.activeAudioUrl) {
    URL.revokeObjectURL(state.activeAudioUrl);
    state.activeAudioUrl = null;
  }

  if (lesson.audioSourceType === 'file' && lesson.audioBlobId) {
    const blob = await getAudioBlob(lesson.audioBlobId);
    if (blob) {
      state.activeAudioUrl = URL.createObjectURL(blob);
      nativeAudio.src = state.activeAudioUrl;
    }
  } else if (lesson.audioUrl) {
    nativeAudio.src = lesson.audioUrl;
  } else {
    nativeAudio.removeAttribute('src');
  }

  nativeAudio.playbackRate = state.playbackRate;
  updatePlayPauseUI(false);
  container.classList.add('active');
}

function closeListener() {
  if (nativeAudio) {
    nativeAudio.pause();
    updatePlayPauseUI(false);
  }
  clearTimeout(state.autoPauseTimeout);
  document.getElementById('listenerContainer')?.classList.remove('active');
  state.currentLessonId = null;
  renderLessonList();
}

function updatePlayPauseUI(isPlaying) {
  const iconPlay = document.getElementById('iconPlay');
  const iconPause = document.getElementById('iconPause');
  if (iconPlay && iconPause) {
    iconPlay.style.display = isPlaying ? 'none' : 'block';
    iconPause.style.display = isPlaying ? 'block' : 'none';
  }
}

// Add/Edit Lesson Modal
let pendingAudioBlob = null;
let pendingAudioFilename = null;

function openLessonModal(lessonId = null) {
  const modal = document.getElementById('modalEditLesson');
  const titleInput = document.getElementById('editTitle');
  const catInput = document.getElementById('editCategory');
  const transInput = document.getElementById('editTranscript');
  const notesInput = document.getElementById('editNotes');
  const urlInput = document.getElementById('editAudioUrl');
  const modalTitle = document.getElementById('editLessonModalTitle');

  pendingAudioBlob = null;
  pendingAudioFilename = null;
  document.getElementById('fileDropText').textContent = '点击或拖放音频文件 (MP3, M4A, WAV)';

  // Reset source tab to file
  document.querySelectorAll('.source-tab').forEach(b => b.classList.remove('active'));
  document.querySelector('.source-tab[data-source="file"]')?.classList.add('active');
  document.getElementById('panelSourceFile').style.display = 'block';
  document.getElementById('panelSourceUrl').style.display = 'none';
  document.getElementById('panelSourceTts').style.display = 'none';

  if (lessonId) {
    const lesson = state.lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    modalTitle.textContent = '编辑听力素材与原文';
    titleInput.value = lesson.title;
    catInput.value = lesson.category || '日常学习';
    notesInput.value = lesson.notes || '';
    urlInput.value = lesson.audioUrl || '';

    // Reconstruct transcript
    if (lesson.sentences) {
      transInput.value = lesson.sentences.map(s => {
        const ts = formatTime(s.startTime);
        return `[${ts}] ${s.text}\n${s.trans || ''}`;
      }).join('\n\n');
    }

    modal.dataset.editId = lessonId;
  } else {
    modalTitle.textContent = '新增听力素材与原文';
    titleInput.value = '';
    catInput.value = '日常学习';
    transInput.value = '';
    notesInput.value = '';
    urlInput.value = '';
    delete modal.dataset.editId;
  }

  modal.classList.add('active');
}

function closeLessonModal() {
  document.getElementById('modalEditLesson')?.classList.remove('active');
}

function parseTranscript(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const sentences = [];
  let curTime = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tsMatch = line.match(/^\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);

    if (tsMatch) {
      const min = parseFloat(tsMatch[1]);
      const sec = parseFloat(tsMatch[2]);
      const content = tsMatch[3].trim();
      const nextLine = lines[i + 1];
      let trans = '';

      if (nextLine && !nextLine.startsWith('[')) {
        trans = nextLine;
        i++;
      }

      sentences.push({
        id: 's_' + (sentences.length + 1),
        startTime: min * 60 + sec,
        endTime: (min * 60 + sec) + 5, // Default 5s length
        text: content,
        trans
      });
    } else {
      // Plain text sentences: auto split by punctuation
      const subSentences = line.match(/[^.!?]+[.!?]+|\S+/g) || [line];
      subSentences.forEach(sub => {
        const clean = sub.trim();
        if (clean) {
          sentences.push({
            id: 's_' + (sentences.length + 1),
            startTime: curTime,
            endTime: curTime + 5,
            text: clean,
            trans: ''
          });
          curTime += 5;
        }
      });
    }
  }

  // Adjust end times to match next start time
  for (let i = 0; i < sentences.length - 1; i++) {
    sentences[i].endTime = sentences[i + 1].startTime;
  }

  return sentences;
}

async function saveLessonFromModal(e) {
  e.preventDefault();
  const modal = document.getElementById('modalEditLesson');
  const title = document.getElementById('editTitle').value.trim();
  const category = document.getElementById('editCategory').value.trim() || '日常学习';
  const transcript = document.getElementById('editTranscript').value.trim();
  const notes = document.getElementById('editNotes').value.trim();
  const activeSourceTab = document.querySelector('.source-tab.active')?.dataset.source || 'file';
  const audioUrl = document.getElementById('editAudioUrl').value.trim();

  if (!title || !transcript) {
    showToast('请填写素材标题与听力原文');
    return;
  }

  const sentences = parseTranscript(transcript);
  if (sentences.length === 0) {
    showToast('听力原文格式未能识别，请检查内容');
    return;
  }

  const editId = modal.dataset.editId;
  let lesson = editId ? state.lessons.find(l => l.id === editId) : null;

  let audioBlobId = lesson ? lesson.audioBlobId : null;
  if (activeSourceTab === 'file' && pendingAudioBlob) {
    audioBlobId = 'blob_' + Date.now();
    await saveAudioBlob(audioBlobId, pendingAudioBlob, pendingAudioFilename);
  }

  const duration = sentences.length > 0 ? sentences[sentences.length - 1].endTime : 30;

  if (lesson) {
    lesson.title = title;
    lesson.category = category;
    lesson.audioSourceType = activeSourceTab;
    lesson.audioBlobId = audioBlobId;
    if (activeSourceTab === 'url') lesson.audioUrl = audioUrl;
    lesson.sentences = sentences;
    lesson.notes = notes;
    lesson.duration = duration;
    lesson.updatedAt = Date.now();
  } else {
    lesson = {
      id: 'lesson_' + Date.now(),
      title,
      category,
      audioSourceType: activeSourceTab,
      audioUrl: activeSourceTab === 'url' ? audioUrl : null,
      audioBlobId,
      duration,
      favorite: false,
      completed: false,
      updatedAt: Date.now(),
      sentences,
      notes
    };
    state.lessons.unshift(lesson);
  }

  state.saveLessons();
  closeLessonModal();
  renderLessonList();
  showToast('听力素材已保存！');

  openListener(lesson.id);
}

// ==================== 9. LISTENER AUDIO TIMELINE & PLAYBACK ====================
function setupAudioListeners() {
  nativeAudio = document.getElementById('nativeAudio');
  if (!nativeAudio) return;

  nativeAudio.addEventListener('timeupdate', () => {
    if (!state.currentLessonId) return;
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
    if (!lesson) return;

    const cur = nativeAudio.currentTime;
    const dur = nativeAudio.duration || lesson.duration || 1;

    // Update timeline
    const progressEl = document.getElementById('timelineProgress');
    const thumbEl = document.getElementById('timelineThumb');
    const curTimeEl = document.getElementById('timeCurrent');
    const durTimeEl = document.getElementById('timeDuration');

    const pct = Math.min(100, Math.max(0, (cur / dur) * 100));
    if (progressEl) progressEl.style.width = `${pct}%`;
    if (thumbEl) thumbEl.style.left = `${pct}%`;
    if (curTimeEl) curTimeEl.textContent = formatTime(cur);
    if (durTimeEl) durTimeEl.textContent = formatTime(dur);

    // Active sentence check
    const sIdx = (lesson.sentences || []).findIndex(s => cur >= s.startTime && cur < s.endTime);
    if (sIdx !== -1 && sIdx !== state.currentSentenceIndex) {
      highlightActiveSentence(sIdx);
    }

    // Check sentence end auto-pause & single sentence repeat
    if (state.currentSentenceIndex !== -1 && lesson.sentences[state.currentSentenceIndex]) {
      const curSent = lesson.sentences[state.currentSentenceIndex];
      if (cur >= curSent.endTime - 0.15 && !state.isPausedForRepeat) {
        if (state.loopMode === 'single') {
          nativeAudio.currentTime = curSent.startTime;
          nativeAudio.play();
        } else if (state.settings.autoPauseSec > 0) {
          state.isPausedForRepeat = true;
          nativeAudio.pause();
          updatePlayPauseUI(false);
          clearTimeout(state.autoPauseTimeout);
          state.autoPauseTimeout = setTimeout(() => {
            state.isPausedForRepeat = false;
            nativeAudio.play();
            updatePlayPauseUI(true);
          }, state.settings.autoPauseSec * 1000);
        }
      }
    }
  });

  nativeAudio.addEventListener('play', () => updatePlayPauseUI(true));
  nativeAudio.addEventListener('pause', () => updatePlayPauseUI(false));
  nativeAudio.addEventListener('ended', () => {
    updatePlayPauseUI(false);
    if (state.loopMode === 'single' && state.currentSentenceIndex !== -1) {
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      if (lesson && lesson.sentences[state.currentSentenceIndex]) {
        nativeAudio.currentTime = lesson.sentences[state.currentSentenceIndex].startTime;
        nativeAudio.play();
      }
    }
  });
}

function highlightActiveSentence(idx) {
  state.currentSentenceIndex = idx;
  document.querySelectorAll('.sentence-card').forEach((card, i) => {
    card.classList.toggle('active-sentence', i === idx);
  });

  const activeCard = document.getElementById(`sentCard_${idx}`);
  if (activeCard) {
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// ==================== 10. DICTATION DRAWER ====================
function openDictationDrawer() {
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson || !lesson.sentences || lesson.sentences.length === 0) {
    showToast('当前课程无原文句子');
    return;
  }

  const sheet = document.getElementById('dictationSheet');
  const backdrop = document.getElementById('dictationBackdrop');
  state.dictationIndex = Math.max(0, state.currentSentenceIndex);

  updateDictationStep();
  sheet.classList.add('active');
  backdrop.classList.add('active');
}

function closeDictationDrawer() {
  document.getElementById('dictationSheet')?.classList.remove('active');
  document.getElementById('dictationBackdrop')?.classList.remove('active');
}

function updateDictationStep() {
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson) return;

  const badge = document.getElementById('dictationStepBadge');
  const textarea = document.getElementById('dictationTextarea');
  const diffBox = document.getElementById('dictationDiffBox');

  badge.textContent = `句 ${state.dictationIndex + 1}/${lesson.sentences.length}`;
  textarea.value = '';
  diffBox.style.display = 'none';

  // Play this sentence
  const sent = lesson.sentences[state.dictationIndex];
  if (sent && nativeAudio) {
    nativeAudio.currentTime = sent.startTime;
    nativeAudio.play();
  }
}

function checkDictation() {
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson) return;
  const sent = lesson.sentences[state.dictationIndex];
  if (!sent) return;

  const typed = document.getElementById('dictationTextarea').value.trim();
  const diffBox = document.getElementById('dictationDiffBox');
  const diffContent = document.getElementById('diffViewContent');
  const diffTrans = document.getElementById('diffViewTrans');
  const scoreBadge = document.getElementById('diffScoreBadge');

  const targetTokens = sent.text.split(/\s+/);
  const typedTokens = typed.split(/\s+/).filter(Boolean);

  let matchCount = 0;
  const htmlParts = targetTokens.map((targetWord, i) => {
    const cleanTarget = targetWord.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const cleanTyped = typedTokens[i] ? typedTokens[i].replace(/[^a-zA-Z0-9]/g, '').toLowerCase() : '';

    if (cleanTarget === cleanTyped) {
      matchCount++;
      return `<span class="diff-correct">${escapeHtml(targetWord)}</span>`;
    } else if (!cleanTyped) {
      return `<span class="diff-missing">${escapeHtml(targetWord)}</span>`;
    } else {
      return `<span class="diff-wrong" title="你键入了: ${escapeHtml(typedTokens[i])}">${escapeHtml(targetWord)}</span>`;
    }
  });

  const score = Math.round((matchCount / Math.max(1, targetTokens.length)) * 100);
  scoreBadge.textContent = `准确率: ${score}%`;
  diffContent.innerHTML = htmlParts.join(' ');
  diffTrans.textContent = sent.trans || '暂无中文翻译';
  diffBox.style.display = 'block';
}

// ==================== 11. UNIFIED VOCABULARY TAB ====================
function renderVocabList() {
  const container = document.getElementById('vocabListContainer');
  const query = (document.getElementById('vocabSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#vocabFilterPills .pill.active')?.dataset.vfilter || 'all';

  let list = state.vocab;

  if (activePill === 'article') {
    list = list.filter(v => v.sourceType === 'article');
  } else if (activePill === 'lesson') {
    list = list.filter(v => v.sourceType === 'lesson');
  } else if (activePill === 'mastered') {
    list = list.filter(v => v.mastered);
  }

  if (query) {
    list = list.filter(v =>
      v.word.toLowerCase().includes(query) ||
      (v.translation && v.translation.toLowerCase().includes(query)) ||
      (v.contextSentence && v.contextSentence.toLowerCase().includes(query))
    );
  }

  updateVocabBadges();

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px 16px; color: var(--text-muted);">
        <p style="font-size:32px; margin-bottom:8px;">📝</p>
        <p style="font-size:14px;">生词本空空如也，在阅读文章或听力精听中轻点任意单词即可收录！</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(v => {
    const isArt = v.sourceType === 'article';
    const tagEmoji = isArt ? '📖' : '🎧';
    const tagText = `${tagEmoji} ${escapeHtml(v.sourceTitle || (isArt ? '阅读' : '听力'))}`;

    return `
      <div class="vocab-card ${v.mastered ? 'mastered' : ''}" data-word="${escapeHtml(v.word)}">
        <div class="vocab-card-header">
          <div class="vocab-word-row">
            <span class="vocab-word-title">${escapeHtml(v.word)}</span>
            <span class="vocab-phonetic-text">${escapeHtml(v.phonetic || '')}</span>
            <button class="btn-icon-subtle btn-speak-vocab" data-word="${escapeHtml(v.word)}" title="点击发音" style="width:26px; height:26px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            </button>
          </div>
          <span class="vocab-source-tag" data-source-type="${v.sourceType}" data-source-id="${v.sourceId}">${tagText}</span>
        </div>

        <div class="vocab-trans-text">${escapeHtml(v.translation || '自定义生词')}</div>
        ${v.contextSentence ? `<div class="vocab-ctx-text">“${escapeHtml(v.contextSentence)}”</div>` : ''}

        <div class="vocab-footer-actions">
          <button class="btn-subtle btn-sm btn-vocab-similar" data-word="${escapeHtml(v.word)}" title="查看形近词辨析与趣味串记">
            🧩 形近词
          </button>
          <button class="btn-subtle btn-sm btn-toggle-master" data-word="${escapeHtml(v.word)}">
            ${v.mastered ? '重学' : '✓ 标记掌握'}
          </button>
          <button class="btn-subtle btn-sm btn-delete-vocab" data-word="${escapeHtml(v.word)}" style="color:var(--danger)">
            移除
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function exportVocabAsText() {
  if (state.vocab.length === 0) {
    showToast('生词本暂无内容可导出');
    return;
  }

  const content = state.vocab.map(v => {
    return `${v.word}  ${v.phonetic || ''}\n【释义】${v.translation || ''}\n【语境】${v.contextSentence || ''}\n【来源】${v.sourceType === 'article' ? '阅读' : '听力'} - ${v.sourceTitle || ''}\n${'-'.repeat(40)}`;
  }).join('\n\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `极简英文_生词本_${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('生词本文本已导出！');
}

// ==================== 12. DATA BACKUP & RESTORE ====================
function exportUnifiedBackup() {
  const data = {
    appName: 'Minimal English',
    version: 2,
    exportDate: new Date().toISOString(),
    articles: state.articles,
    lessons: state.lessons,
    vocab: state.vocab,
    similarHistory: state.similarHistory,
    settings: state.settings
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `极简英文_完整备份_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('备份文件已下载！');
}

function importUnifiedBackup(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.articles && Array.isArray(data.articles)) {
        state.articles = data.articles;
        state.saveArticles();
      }
      if (data.lessons && Array.isArray(data.lessons)) {
        state.lessons = data.lessons;
        state.saveLessons();
      }
      if (data.vocab && Array.isArray(data.vocab)) {
        state.vocab = data.vocab;
        state.saveVocab();
      }
      if (data.similarHistory && Array.isArray(data.similarHistory)) {
        state.similarHistory = data.similarHistory;
        state.saveSimilarHistory();
      }
      if (data.settings && typeof data.settings === 'object') {
        state.settings = { ...state.settings, ...data.settings };
        state.saveSettings();
        applySettings();
      }

      renderArticleList();
      renderLessonList();
      renderVocabList();
      renderSimilarHistory();
      showToast('数据备份恢复成功！');
    } catch (err) {
      showToast('备份文件格式有误，恢复失败');
    }
  };
  reader.readAsText(file);
}

// ==================== 12. SIMILAR WORDS (形近词智记 & 故事串记) ====================
function renderSimilarGroup(group) {
  if (!group) return;
  state.currentSimilarGroup = group;
  const container = document.getElementById('similarResultContainer');
  if (!container) return;

  const wordsHtml = (group.words || []).map((w, idx) => {
    const isSaved = !!state.getWord(w.word);

    let derivativesHtml = '';
    if (w.derivatives) {
      if (Array.isArray(w.derivatives) && w.derivatives.length > 0) {
        const pills = w.derivatives.map(d => {
          const dWord = typeof d === 'string' ? d : d.word;
          const dPos = typeof d === 'object' && d.pos ? `<span class="sim-deriv-pos">${escapeHtml(d.pos)}</span>` : '';
          const dMeaning = typeof d === 'object' && d.meaning ? `<span class="sim-deriv-meaning">${escapeHtml(d.meaning)}</span>` : '';
          const isDerivSaved = !!state.getWord(dWord);
          return `
            <span class="sim-deriv-item">
              <span class="sim-deriv-word">${escapeHtml(dWord)}</span>
              ${dPos}
              ${dMeaning}
              <button class="btn-speak-deriv" data-word="${escapeHtml(dWord)}" title="发音">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
              </button>
              <button class="btn-add-deriv-vocab ${isDerivSaved ? 'saved' : ''}" data-word="${escapeHtml(dWord)}" data-pos="${escapeHtml(typeof d === 'object' ? d.pos || '' : '')}" data-meaning="${escapeHtml(typeof d === 'object' ? d.meaning || '' : '')}" title="${isDerivSaved ? '已在生词本' : '记入生词本'}">
                ${isDerivSaved ? '✓' : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>'}
              </button>
            </span>
          `;
        }).join('');
        derivativesHtml = `
          <div class="sim-derivatives-box">
            <span class="sim-derivatives-label">🌱 <strong>派生变形与词族：</strong></span>
            <div class="sim-derivatives-list">${pills}</div>
          </div>
        `;
      } else if (typeof w.derivatives === 'string' && w.derivatives.trim()) {
        derivativesHtml = `
          <div class="sim-derivatives-box">
            <span class="sim-derivatives-label">🌱 <strong>派生变形与词族：</strong></span>
            <span class="sim-derivatives-text" style="font-size:12px; color:var(--text-secondary);">${escapeHtml(w.derivatives)}</span>
          </div>
        `;
      }
    }

    return `
      <div class="similar-word-card">
        <div class="word-main-row">
          <div class="word-main-left">
            <span class="sim-word-head">${escapeHtml(w.word)}</span>
            <span class="sim-word-phonetic">${escapeHtml(w.phonetic || '')}</span>
            <span class="sim-word-pos">${escapeHtml(w.pos || '')}</span>
            <button class="btn-icon-subtle btn-speak-sim-word" data-word="${escapeHtml(w.word)}" title="发音" style="width:24px; height:24px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            </button>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button class="btn-subtle btn-sm btn-save-sim-word" data-word-idx="${idx}">
              ${isSaved ? '✓ 已收录' : '+ 生词本'}
            </button>
            ${(group.words && group.words.length > 2) ? `
              <button class="btn-icon-subtle btn-remove-group-word" data-word="${escapeHtml(w.word)}" title="从本组移出此词" style="width:24px; height:24px;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            ` : ''}
          </div>
        </div>

        <div class="sim-word-meaning">${escapeHtml(w.meaning || '')}</div>

        ${w.anchor ? `
          <div class="sim-anchor-badge">
            <span>💡 <strong>记忆锚点：</strong>${escapeHtml(w.anchor)}</span>
          </div>
        ` : ''}

        ${derivativesHtml}

        ${w.collocation ? `
          <div class="sim-collocation-text">🎯 <strong>考点搭配：</strong>${escapeHtml(w.collocation)}</div>
        ` : ''}
      </div>
    `;
  }).join('');

  // Format markdown bold in story text
  const enStoryFormatted = (group.story?.en || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  const cnStoryFormatted = (group.story?.cn || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  container.innerHTML = `
    <div class="similar-group-card">
      <div class="similar-group-header">
        <h3 class="similar-title-text">${escapeHtml(group.groupTitle || '形近易混词群')}</h3>
        <span class="similar-level-badge">${escapeHtml(group.level || '四级 (CET-4)')}</span>
      </div>

      ${group.confusePoint ? `
        <div class="similar-pain-banner">
          ⚠️ <strong>混淆痛点：</strong>${escapeHtml(group.confusePoint)}
        </div>
      ` : ''}

      <div class="similar-words-stack">
        ${wordsHtml}
      </div>

      <!-- Add & Expand Word Card -->
      <div class="similar-add-card">
        <div class="sim-add-header">
          <span class="sim-add-title">➕ 拓展本组形近词</span>
          <span class="sim-add-hint">输入未收录的相似词，让 AI 重新为您串联整组记忆</span>
        </div>
        <div class="sim-add-body">
          <div class="sim-add-input-wrapper">
            <input type="text" class="form-input sim-add-input" id="inputAddSimilarWord" placeholder="输入你想加入的新形近词，如 clinic 或 cynic..." />
          </div>
          <div class="sim-add-btns">
            <button class="btn-primary btn-sm" id="btnAddWordAndReai">
              ✨ 加入并 AI 重构整组
            </button>
            <button class="btn-secondary btn-sm" id="btnRerunStoryAI" title="重新为当前所有词生成专属小故事与口诀">
              🔄 AI 重新串记
            </button>
          </div>
        </div>
      </div>

      ${group.story ? `
        <div class="similar-story-card">
          <div class="story-header-row">
            <span>📖 趣味串记小故事 · 一网打尽</span>
            ${group.story.title ? `<span style="font-size:11.5px; opacity:0.85;">「${escapeHtml(group.story.title)}」</span>` : ''}
          </div>
          <div class="story-en-text">${enStoryFormatted}</div>
          <div class="story-cn-text">${cnStoryFormatted}</div>
        </div>
      ` : ''}

      ${group.mnemonicFormula ? `
        <div class="similar-formula-box">
          ✨ <strong>速记口诀：</strong>${escapeHtml(group.mnemonicFormula)}
        </div>
      ` : ''}

      ${group.examTips ? `
        <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; padding: 2px 4px;">
          📌 <strong>考点锦囊：</strong>${escapeHtml(group.examTips)}
        </div>
      ` : ''}

      <div class="similar-actions-row">
        <button class="btn-primary btn-sm" id="btnSaveAllSimWords" style="flex:1; justify-content:center; padding:8px 12px;">
          📥 一键全组入生词本
        </button>
        <button class="btn-secondary btn-sm" id="btnCopySimCard" style="padding:8px 14px;">
          📋 复制文本
        </button>
      </div>
    </div>
  `;
}

function addToSimilarHistory(group) {
  if (!group || !group.words) return;
  const existingIdx = state.similarHistory.findIndex(h => h.groupTitle === group.groupTitle || h.id === group.id);
  if (existingIdx >= 0) {
    state.similarHistory.splice(existingIdx, 1);
  }
  state.similarHistory.unshift(group);
  if (state.similarHistory.length > 20) {
    state.similarHistory.pop();
  }
  state.saveSimilarHistory();
  renderSimilarHistory();
}

function renderSimilarHistory() {
  const container = document.getElementById('similarHistoryList');
  const countEl = document.getElementById('similarHistoryCount');
  if (!container) return;

  const list = state.similarHistory || [];
  if (countEl) countEl.textContent = `${list.length} 组`;

  if (list.length === 0) {
    container.innerHTML = '<div style="font-size:12px; color:var(--text-muted); padding:10px 0;">暂无记录，输入单词或点击上方真题精选开始探索！</div>';
    return;
  }

  container.innerHTML = list.map((item, idx) => {
    const wordsPreview = (item.words || []).map(w => w.word).join(' · ');
    return `
      <div class="similar-history-item" data-history-idx="${idx}">
        <div style="display:flex; flex-direction:column; gap:2px;">
          <div style="font-weight:700; font-size:13.5px; color:var(--text-primary);">${escapeHtml(item.groupTitle || wordsPreview)}</div>
          <div style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(wordsPreview)}</div>
        </div>
        <span class="badge-tag" style="font-size:10.5px;">${escapeHtml(item.level || '四级')}</span>
      </div>
    `;
  }).join('');
}

async function generateSimilarWords(rawInput, scope = 'CET-4', options = {}) {
  const input = (rawInput || '').trim();
  const loadingBox = document.getElementById('similarLoadingBox');
  const resultBox = document.getElementById('similarResultContainer');

  if (!input) {
    showToast('请输入想要辨析的单词或形近词组');
    return;
  }

  // 1. Check if matches preset (only when not forced AI)
  const inputClean = input.toLowerCase().replace(/[\/,\s]+/g, ' ').trim();
  const matchedPreset = DEFAULT_SIMILAR_PRESETS.find(p => {
    const pWords = p.words.map(w => w.word.toLowerCase());
    return pWords.some(w => inputClean.includes(w)) || p.groupTitle.toLowerCase().includes(inputClean);
  });

  // If no deepseek key
  if (!state.settings.deepseekKey) {
    if (!options.forceAi && matchedPreset) {
      renderSimilarGroup(matchedPreset);
      addToSimilarHistory(matchedPreset);
      showToast(`已加载精选真题形近词：${matchedPreset.groupTitle}`);
    } else {
      showToast('未检测到 DeepSeek Key，可在「设置」填入 Key 启用任意词扩充与 AI 生成！');
      if (!state.currentSimilarGroup) {
        renderSimilarGroup(DEFAULT_SIMILAR_PRESETS[0]);
        addToSimilarHistory(DEFAULT_SIMILAR_PRESETS[0]);
      }
    }
    return;
  }

  // 2. Call DeepSeek AI
  const loadingTitleEl = document.getElementById('similarLoadingTitle');
  const loadingSubtitleEl = document.getElementById('similarLoadingSubtitle');
  if (loadingTitleEl) {
    loadingTitleEl.textContent = options.loadingTitle || '🤖 DeepSeek 正在梳理形近易混词群...';
  }
  if (loadingSubtitleEl) {
    loadingSubtitleEl.textContent = options.loadingSubtitle || '提炼字母微差记忆锚点 · 构思趣味情景小故事';
  }

  if (loadingBox) loadingBox.style.display = 'block';
  if (resultBox) resultBox.style.opacity = '0.35';

  try {
    const wordList = input.split(/[\s,\/·•+]+/).map(w => w.trim()).filter(Boolean);
    let prompt = '';

    if (wordList.length > 1) {
      const wordsFormatted = wordList.join(' · ');
      prompt = `用户明确要求对比辨析以下一组指定的形近易混词（共 ${wordList.length} 个单词）：
【${wordsFormatted}】
学习/考试范围要求: "${scope}"

请对这组【指定的全部 ${wordList.length} 个单词】展开全方位的深度对比辨析与趣味智记：
1. 【混淆痛点】：深入分析这 ${wordList.length} 个词在拼写、读音或词义上为何极易混淆，指出核心切入点。
2. 【单词逐个解析】：返回的 words 数组必须完整包含以上指定的全部 ${wordList.length} 个单词（一个不漏！）：
   - 音标、词性、精准核心中文释义
   - 绝妙的【关键字母差异与记忆锚点】（通过字母微差、形象联想等彻底区分彼此）
   - 【同根派生变形与词族（derivatives）】（核心高频的名词、形容词、副词等派生词，如 clinical ➔ clinic, clinician, clinically）
   - 真题常用搭配、典型例句
3. 【趣味串记小故事/情景例句】：编写一段紧凑、连贯且画面感强的趣味情景故事，必须将这 ${wordList.length} 个单词全部自然融入其中（重点词用 **包裹加粗**），并附带对应中文对照翻译。
4. 【辨析速记口诀】：编写朗朗上口的一句话辨析口诀，精准提炼每个词的辨识特征。
5. 【考点锦囊】：提示该组词在真题中的常考题型或避坑要点。

请严格返回合法的 JSON 对象，不包含任何 Markdown 代码块标签，格式如下：
{
  "groupTitle": "${wordsFormatted}",
  "level": "${scope}",
  "confusePoint": "混淆痛点说明...",
  "words": [
    {
      "word": "单词",
      "phonetic": "/音标/",
      "pos": "词性如 v.",
      "meaning": "核心中文释义",
      "anchor": "关键字母差异与记忆锚点",
      "derivatives": [
        {"word": "变形派生词1", "pos": "词性如 n.", "meaning": "中文简释"},
        {"word": "变形派生词2", "pos": "词性如 adv.", "meaning": "中文简释"}
      ],
      "collocation": "真题常用搭配",
      "example": "典型例句"
    }
  ],
  "story": {
    "title": "故事小标题",
    "en": "英文小故事（重点词加粗）",
    "cn": "对应中文翻译（重点词加粗）"
  },
  "mnemonicFormula": "一句话速记口诀",
  "examTips": "考点提示"
}`;
    } else {
      prompt = `用户输入目标单词: "${input}"\n学习/考试范围要求: "${scope}"\n\n请针对以上输入执行：
1. 若输入为单个单词，请在「${scope}」范围内找出与其拼写最形似、极易在阅读/听力中混淆的 1~3 个形近词构成词群；若为多个词，直接对此组词展开深度辨析。
2. 提炼出本组词在考试中的核心【混淆痛点】。
3. 对每个单词提炼出极为巧妙的【字母差异与记忆锚点】（例如通过关键不同字母联想到相关单词或图像，如 adapt 中的 a 联想 action 去适应）。
4. 对每个单词，必须提供其核心高频的【同根派生变形与词族（derivatives）】（例如：输入 clinical 必须提供 clinic (n. 诊所)、clinician (n. 临床医生)、clinically (adv. 临床上) 等）。
5. 编写一段妙趣横生、紧凑好记的【趣味串记小故事/情景例句】（把这组单词全部自然融入其中，重点词用 **包裹加粗**），并附带对应高亮中文翻译。
6. 给出简练易诵的【辨析速记口诀】与真题考点提示。

请严格返回合法的 JSON 对象，不包含任何 Markdown 代码块标签，格式如下：
{
  "groupTitle": "词1 · 词2 · 词3",
  "level": "${scope}",
  "confusePoint": "混淆痛点说明...",
  "words": [
    {
      "word": "单词",
      "phonetic": "/音标/",
      "pos": "词性如 v.",
      "meaning": "核心中文释义",
      "anchor": "关键字母差异与记忆锚点",
      "derivatives": [
        {"word": "变形派生词1", "pos": "词性如 n.", "meaning": "中文简释"},
        {"word": "变形派生词2", "pos": "词性如 adv.", "meaning": "中文简释"}
      ],
      "collocation": "真题常用搭配",
      "example": "典型例句"
    }
  ],
  "story": {
    "title": "故事小标题",
    "en": "英文小故事（重点词加粗）",
    "cn": "对应中文翻译（重点词加粗）"
  },
  "mnemonicFormula": "一句话速记口诀",
  "examTips": "考点提示"
}`;
    }

    let content = (await requestDeepSeek(state.settings.deepseekKey, {
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: '你是一位精通认知心理学与英语词汇记忆的大师。擅长用字母微差拆解、记忆锚点与趣味情景故事帮助学生彻底攻克形近混淆词。只输出合法 JSON，不输出任何多余废话。'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    })).trim();
    if (content.startsWith('```')) {
      content = content.replace(/^```json\s*|^```\s*|```$/g, '');
    }

    const parsed = JSON.parse(content);
    parsed.id = 'ai_' + Date.now();
    parsed.createdAt = new Date().toISOString();

    renderSimilarGroup(parsed);
    addToSimilarHistory(parsed);

    if (options.addedWord) {
      showToast(`🎉 成功将「${options.addedWord}」加入本组，AI 已重构整组小故事与口诀！`);
    } else if (options.isRegen) {
      showToast(`✨ DeepSeek 已为当前词群重新构思了全新的记忆故事与辨析！`);
    } else {
      showToast(`✨ DeepSeek 已为「${parsed.groupTitle}」生成专属记忆故事与辨析！`);
    }
  } catch (err) {
    console.error('DeepSeek AI generate failed:', err);
    showToast(`AI 生成失败: ${err.message || '请检查网络或 API Key'}`);
    if (matchedPreset && !state.currentSimilarGroup) renderSimilarGroup(matchedPreset);
  } finally {
    if (loadingBox) loadingBox.style.display = 'none';
    if (resultBox) resultBox.style.opacity = '1';
  }
}

// ==================== 13. APP INITIALIZATION & EVENT BINDINGS ====================
function switchTab(tabId) {
  state.currentTab = tabId;

  // View panels
  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(tabId)?.classList.add('active');

  // Bottom nav
  document.querySelectorAll('.nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });

  // Top header elements
  const brandEmoji = document.getElementById('brandEmoji');
  const brandName = document.getElementById('brandName');
  const brandBadge = document.getElementById('brandBadge');
  const btnNewArticle = document.getElementById('btnNewArticle');
  const btnNewLesson = document.getElementById('btnNewLesson');
  const btnExportVocabText = document.getElementById('btnExportVocabText');

  btnNewArticle.style.display = 'none';
  btnNewLesson.style.display = 'none';
  btnExportVocabText.style.display = 'none';

  if (tabId === 'viewArticles') {
    brandEmoji.textContent = '📖';
    brandName.textContent = '极简英文 · 阅读';
    brandBadge.textContent = `${state.articles.length} 篇`;
    btnNewArticle.style.display = 'inline-flex';
    renderArticleList();
  } else if (tabId === 'viewLessons') {
    brandEmoji.textContent = '🎧';
    brandName.textContent = '极简英文 · 听力';
    brandBadge.textContent = `${state.lessons.length} 篇`;
    btnNewLesson.style.display = 'inline-flex';
    renderLessonList();
  } else if (tabId === 'viewSimilarWords') {
    brandEmoji.textContent = '🧩';
    brandName.textContent = '极简英文 · 形近词';
    brandBadge.textContent = 'AI 智记';
    if (!state.currentSimilarGroup) {
      renderSimilarGroup(DEFAULT_SIMILAR_PRESETS[0]);
    } else {
      renderSimilarGroup(state.currentSimilarGroup);
    }
    renderSimilarHistory();
  } else if (tabId === 'viewVocab') {
    brandEmoji.textContent = '📝';
    brandName.textContent = '极简英文 · 生词本';
    brandBadge.textContent = `${state.vocab.length} 词`;
    btnExportVocabText.style.display = 'inline-flex';
    renderVocabList();
  } else if (tabId === 'viewSettings') {
    brandEmoji.textContent = '⚙️';
    brandName.textContent = '极简英文 · 设置';
    brandBadge.textContent = '100% 本地';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  state.addEventListener('vocabchange', updateVocabBadges);
  applySettings();
  setupAudioListeners();
  initializeStoryGenerator();

  // Initial renders
  renderArticleList();
  renderLessonList();
  renderVocabList();
  updateVocabBadges();
  switchTab('viewArticles');

  // --- Bottom Navigation Tab Click ---
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // --- Quick Theme Cycle Button in Header ---
  document.getElementById('btnQuickTheme')?.addEventListener('click', () => {
    const themes = ['warm', 'light', 'dark'];
    const curIdx = themes.indexOf(state.settings.theme);
    state.settings.theme = themes[(curIdx + 1) % themes.length];
    state.saveSettings();
    applySettings();
  });

  // --- Top Action Buttons ---
  document.getElementById('btnNewArticle')?.addEventListener('click', () => openArticleModal());
  document.getElementById('btnNewLesson')?.addEventListener('click', () => openLessonModal());
  document.getElementById('btnExportVocabText')?.addEventListener('click', exportVocabAsText);

  // --- Search & Filters ---
  document.getElementById('articleSearchInput')?.addEventListener('input', renderArticleList);
  document.getElementById('lessonSearchInput')?.addEventListener('input', renderLessonList);
  document.getElementById('vocabSearchInput')?.addEventListener('input', renderVocabList);

  document.querySelectorAll('#lessonFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#lessonFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderLessonList();
    });
  });

  document.querySelectorAll('#vocabFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#vocabFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderVocabList();
    });
  });

  // --- Click Article Card ---
  document.getElementById('articleListContainer')?.addEventListener('click', (e) => {
    const card = e.target.closest('.article-card');
    if (card) openReader(card.dataset.articleId);
  });

  // --- Click Lesson Card ---
  document.getElementById('lessonListContainer')?.addEventListener('click', (e) => {
    if (e.target.closest('.btn-toggle-fav')) {
      const id = e.target.closest('.btn-toggle-fav').dataset.favId;
      const lesson = state.lessons.find(l => l.id === id);
      if (lesson) {
        lesson.favorite = !lesson.favorite;
        state.saveLessons();
        renderLessonList();
      }
      return;
    }
    const card = e.target.closest('.lesson-card');
    if (card) openListener(card.dataset.lessonId);
  });

  // --- Reader Event Delegations ---
  document.getElementById('btnReaderBack')?.addEventListener('click', closeReader);
  document.getElementById('btnToggleTranslate')?.addEventListener('click', toggleArticleTranslation);
  document.getElementById('btnReaderEdit')?.addEventListener('click', () => {
    if (state.currentArticleId) openArticleModal(state.currentArticleId);
  });
  document.getElementById('btnReaderOptions')?.addEventListener('click', () => {
    const box = document.getElementById('readerTypographyBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btnCloseReaderTypo')?.addEventListener('click', () => {
    document.getElementById('readerTypographyBox').style.display = 'none';
  });

  // Word Click Delegation in Reader
  document.getElementById('readerContentArea')?.addEventListener('click', (e) => {
    const target = e.target.closest('.word-token');
    if (!target) return;
    const word = target.dataset.word;
    const para = target.closest('.reader-para');
    const sentence = para ? para.textContent : '';
    const article = state.articles.find(a => a.id === state.currentArticleId);
    openWordInspector(word, sentence, 'article', state.currentArticleId, article ? article.title : '文章阅读');
  });

  // --- Listener Event Delegations ---
  document.getElementById('btnListenerBack')?.addEventListener('click', closeListener);
  document.getElementById('btnToggleBlind')?.addEventListener('click', () => {
    state.isBlindMode = !state.isBlindMode;
    const container = document.getElementById('listenerContainer');
    const label = document.getElementById('blindModeLabel');
    container.classList.toggle('blind-mode', state.isBlindMode);
    label.textContent = state.isBlindMode ? '👀 显现' : '🙈 盲听';
    showToast(state.isBlindMode ? '已开启磨耳朵盲听模式（轻触句子可刮开）' : '已恢复精听对照模式');
  });

  document.getElementById('btnToggleTrans')?.addEventListener('click', () => {
    state.showLessonTranslation = !state.showLessonTranslation;
    const container = document.getElementById('listenerContainer');
    container.classList.toggle('show-translation', state.showLessonTranslation);
    document.getElementById('btnToggleTrans')?.classList.toggle('active', state.showLessonTranslation);
  });

  document.getElementById('btnToggleDictation')?.addEventListener('click', openDictationDrawer);
  document.getElementById('btnEditCurrentLesson')?.addEventListener('click', () => {
    if (state.currentLessonId) openLessonModal(state.currentLessonId);
  });

  // Sentence interactions in Listener
  document.getElementById('sentencesStream')?.addEventListener('click', (e) => {
    // Reveal blurred sentence in blind mode
    if (state.isBlindMode && e.target.closest('.sentence-text')) {
      const textEl = e.target.closest('.sentence-text');
      textEl.classList.toggle('unmasked');
      return;
    }

    // Word click
    if (e.target.closest('.sentence-word')) {
      const wordEl = e.target.closest('.sentence-word');
      const word = wordEl.dataset.word;
      const card = wordEl.closest('.sentence-card');
      const sIdx = parseInt(card.dataset.sentIdx, 10);
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      const sentence = (lesson && lesson.sentences[sIdx]) ? lesson.sentences[sIdx].text : '';
      openWordInspector(word, sentence, 'lesson', state.currentLessonId, lesson ? lesson.title : '听力课程');
      return;
    }

    // Single repeat button
    if (e.target.closest('.sentence-repeat-btn')) {
      const sIdx = parseInt(e.target.closest('.sentence-repeat-btn').dataset.repeatIdx, 10);
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      if (lesson && lesson.sentences[sIdx] && nativeAudio) {
        nativeAudio.currentTime = lesson.sentences[sIdx].startTime;
        nativeAudio.play();
        highlightActiveSentence(sIdx);
      }
      return;
    }

    // Timestamp click
    if (e.target.closest('.sentence-ts')) {
      const time = parseFloat(e.target.closest('.sentence-ts').dataset.time);
      if (!isNaN(time) && nativeAudio) {
        nativeAudio.currentTime = time;
        nativeAudio.play();
      }
    }
  });

  // --- Player Bar Controls ---
  document.getElementById('btnPlayPause')?.addEventListener('click', () => {
    if (!nativeAudio) return;
    if (nativeAudio.paused) {
      nativeAudio.play().catch(() => {});
    } else {
      nativeAudio.pause();
    }
  });

  document.getElementById('btnRewind')?.addEventListener('click', () => {
    if (!nativeAudio) return;
    nativeAudio.currentTime = Math.max(0, nativeAudio.currentTime - state.settings.rewindStep);
  });

  document.getElementById('btnForward')?.addEventListener('click', () => {
    if (!nativeAudio) return;
    nativeAudio.currentTime = Math.min(nativeAudio.duration || 9999, nativeAudio.currentTime + state.settings.rewindStep);
  });

  document.getElementById('btnLoopMode')?.addEventListener('click', () => {
    const modes = ['sequential', 'single'];
    const curIdx = modes.indexOf(state.loopMode);
    state.loopMode = modes[(curIdx + 1) % modes.length];
    document.getElementById('loopModeText').textContent = state.loopMode === 'single' ? '单句' : '顺序';
    showToast(state.loopMode === 'single' ? '已开启「单句循环」' : '已开启「顺序播放」');
  });

  // Speed Menu
  const btnSpeed = document.getElementById('btnSpeedPicker');
  const speedMenu = document.getElementById('speedMenu');
  btnSpeed?.addEventListener('click', (e) => {
    e.stopPropagation();
    speedMenu?.classList.toggle('show');
  });

  document.addEventListener('click', () => {
    speedMenu?.classList.remove('show');
  });

  document.querySelectorAll('.speed-item').forEach(item => {
    item.addEventListener('click', () => {
      const rate = parseFloat(item.dataset.rate);
      state.playbackRate = rate;
      if (nativeAudio) nativeAudio.playbackRate = rate;
      document.getElementById('speedValueLabel').textContent = `${rate}x`;
      document.querySelectorAll('.speed-item').forEach(i => i.classList.toggle('active', i === item));
    });
  });

  // Timeline scrubber seek
  document.getElementById('timelineBar')?.addEventListener('click', (e) => {
    if (!nativeAudio || !nativeAudio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    nativeAudio.currentTime = pos * nativeAudio.duration;
  });

  // --- Dictation Drawer Events ---
  document.getElementById('btnDictationClose')?.addEventListener('click', closeDictationDrawer);
  document.getElementById('dictationBackdrop')?.addEventListener('click', closeDictationDrawer);
  document.getElementById('btnDictationReplay')?.addEventListener('click', () => {
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
    if (lesson && lesson.sentences[state.dictationIndex] && nativeAudio) {
      nativeAudio.currentTime = lesson.sentences[state.dictationIndex].startTime;
      nativeAudio.play();
    }
  });
  document.getElementById('btnDictationCheck')?.addEventListener('click', checkDictation);
  document.getElementById('btnDictationNext')?.addEventListener('click', () => {
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
    if (!lesson) return;
    if (state.dictationIndex < lesson.sentences.length - 1) {
      state.dictationIndex++;
      updateDictationStep();
    } else {
      showToast('🎉 本篇听写已完成全部句子！');
    }
  });

  // --- Word Sheet Events ---
  document.getElementById('sheetBackdrop')?.addEventListener('click', closeWordInspector);
  document.getElementById('btnPronounceWord')?.addEventListener('click', () => {
    if (currentInspectorData?.word) speakWord(currentInspectorData.word);
  });

  document.getElementById('btnToggleEditDef')?.addEventListener('click', () => {
    const transInput = document.getElementById('sheetTranslationInput');
    const isHidden = transInput.style.display === 'none';
    transInput.style.display = isHidden ? 'block' : 'none';
    if (isHidden) transInput.focus();
  });

  document.getElementById('btnToggleSaveWord')?.addEventListener('click', () => {
    if (!currentInspectorData?.word) return;
    const word = currentInspectorData.word;
    const existing = state.getWord(word);

    if (existing && !existing.mastered) {
      state.removeWord(word);
      showToast(`已将「${word}」移出生词本`);
    } else {
      const transInput = document.getElementById('sheetTranslationInput');
      const trans = transInput.value.trim() || document.getElementById('sheetTranslationText').textContent.trim() || '自定义生词';
      const phonetic = document.getElementById('sheetPhonetic').textContent.trim();

      state.addOrUpdateWord({
        id: 'word_' + Date.now(),
        word,
        phonetic,
        translation: trans,
        contextSentence: currentInspectorData.sentence,
        sourceType: currentInspectorData.sourceType,
        sourceId: currentInspectorData.sourceId,
        sourceTitle: currentInspectorData.sourceTitle,
        mastered: false,
        createdAt: new Date().toISOString()
      });
      showToast(`已将「${word}」加入生词本！`);
    }

    closeWordInspector();
    renderVocabList();
    // Refresh highlights in reader/listener
    if (state.currentArticleId) openReader(state.currentArticleId);
  });

  // Jump from Word Inspector to Similar Words AI
  document.getElementById('btnInspectSimilar')?.addEventListener('click', () => {
    if (!currentInspectorData?.word) return;
    const word = currentInspectorData.word;
    closeWordInspector();
    closeReader();
    closeListener();
    switchTab('viewSimilarWords');
    const input = document.getElementById('inputSimilarTarget');
    if (input) input.value = word;
    const scope = document.getElementById('selectSimilarScope')?.value || 'CET-4';
    generateSimilarWords(word, scope);
  });

  // --- Vocab List Action Delegations ---
  document.getElementById('vocabListContainer')?.addEventListener('click', (e) => {
    // Jump to Similar Words from Vocab card
    if (e.target.closest('.btn-vocab-similar')) {
      const word = e.target.closest('.btn-vocab-similar').dataset.word;
      switchTab('viewSimilarWords');
      const input = document.getElementById('inputSimilarTarget');
      if (input) input.value = word;
      const scope = document.getElementById('selectSimilarScope')?.value || 'CET-4';
      generateSimilarWords(word, scope);
      return;
    }

    // Speak word
    if (e.target.closest('.btn-speak-vocab')) {
      const word = e.target.closest('.btn-speak-vocab').dataset.word;
      speakWord(word);
      return;
    }

    // Toggle master
    if (e.target.closest('.btn-toggle-master')) {
      const word = e.target.closest('.btn-toggle-master').dataset.word;
      const v = state.getWord(word);
      if (v) {
        v.mastered = !v.mastered;
        state.saveVocab();
        renderVocabList();
      }
      return;
    }

    // Delete word
    if (e.target.closest('.btn-delete-vocab')) {
      const word = e.target.closest('.btn-delete-vocab').dataset.word;
      state.removeWord(word);
      renderVocabList();
      showToast(`已移除「${word}」`);
      return;
    }

    // Jump to source
    if (e.target.closest('.vocab-source-tag')) {
      const tag = e.target.closest('.vocab-source-tag');
      const sType = tag.dataset.sourceType;
      const sId = tag.dataset.sourceId;
      if (sType === 'article' && sId) {
        openReader(sId);
      } else if (sType === 'lesson' && sId) {
        openListener(sId);
      }
    }
  });

  // --- Article Modal Events ---
  document.getElementById('btnCloseArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnCancelArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnSaveArticle')?.addEventListener('click', saveArticleFromModal);
  document.getElementById('articleContentInput')?.addEventListener('input', updateModalWordCount);

  // --- Lesson Modal Events ---
  document.getElementById('btnCloseEditModal')?.addEventListener('click', closeLessonModal);
  document.getElementById('btnCancelEditLesson')?.addEventListener('click', closeLessonModal);
  document.getElementById('formEditLesson')?.addEventListener('submit', saveLessonFromModal);

  // Audio source tabs inside modal
  document.querySelectorAll('.source-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.source-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const src = tab.dataset.source;
      document.getElementById('panelSourceFile').style.display = src === 'file' ? 'block' : 'none';
      document.getElementById('panelSourceUrl').style.display = src === 'url' ? 'block' : 'none';
      document.getElementById('panelSourceTts').style.display = src === 'tts' ? 'block' : 'none';
    });
  });

  // File Drop / Upload
  const fileDrop = document.getElementById('fileDropZone');
  const fileInput = document.getElementById('editAudioFile');
  fileDrop?.addEventListener('click', () => fileInput.click());
  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      pendingAudioBlob = file;
      pendingAudioFilename = file.name;
      document.getElementById('fileDropText').textContent = `已选音频: ${file.name}`;
    }
  });

  // Smart Format & Sample Template tools
  document.getElementById('btnToolFormat')?.addEventListener('click', () => {
    const textarea = document.getElementById('editTranscript');
    if (!textarea.value.trim()) return;
    const sentences = parseTranscript(textarea.value);
    textarea.value = sentences.map(s => {
      const ts = formatTime(s.startTime);
      return `[${ts}] ${s.text}${s.trans ? '\n' + s.trans : ''}`;
    }).join('\n\n');
    showToast('已完成智能规范分句！');
  });

  document.getElementById('btnToolSample')?.addEventListener('click', () => {
    document.getElementById('editTranscript').value = `[00:00.00] Welcome to today's English listening practice.
欢迎收听今天的英语精听练习。

[00:06.00] Consistent daily practice will bring amazing progress.
每天坚持练习会带来惊人的进步。

[00:12.00] Keep moving forward and never give up.
保持前进，永不放弃。`;
  });

  // --- Settings Events ---
  // Theme Panning
  document.querySelectorAll('.theme-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      state.settings.theme = pill.dataset.themeVal;
      state.saveSettings();
      applySettings();
    });
  });

  // Font Family
  document.querySelectorAll('.font-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      state.settings.font = pill.dataset.fontVal;
      state.saveSettings();
      applySettings();
    });
  });

  // Font Size Slider
  document.getElementById('fontSizeSlider')?.addEventListener('input', (e) => {
    state.settings.fontSize = parseInt(e.target.value, 10);
    state.saveSettings();
    applySettings();
  });

  // Font Smaller/Bigger inside Reader
  document.getElementById('btnFontSmaller')?.addEventListener('click', () => {
    state.settings.fontSize = Math.max(15, state.settings.fontSize - 1);
    state.saveSettings();
    applySettings();
  });
  document.getElementById('btnFontBigger')?.addEventListener('click', () => {
    state.settings.fontSize = Math.min(24, state.settings.fontSize + 1);
    state.saveSettings();
    applySettings();
  });

  // Listening Preferences
  document.getElementById('settingAutoPauseSec')?.addEventListener('change', (e) => {
    state.settings.autoPauseSec = parseInt(e.target.value, 10);
    state.saveSettings();
  });
  document.getElementById('settingRewindStep')?.addEventListener('change', (e) => {
    state.settings.rewindStep = parseInt(e.target.value, 10);
    state.saveSettings();
    const lbl = document.getElementById('pRewindLabel');
    if (lbl) lbl.textContent = `${state.settings.rewindStep}s`;
    const fwd = document.getElementById('pForwardLabel');
    if (fwd) fwd.textContent = `${state.settings.rewindStep}s`;
  });

  // DeepSeek Key Management
  const inputKey = document.getElementById('inputDeepseekKey');
  if (inputKey && state.settings.deepseekKey) {
    inputKey.value = state.settings.deepseekKey;
  }

  document.getElementById('btnToggleKeyVisibility')?.addEventListener('click', () => {
    if (inputKey) inputKey.type = inputKey.type === 'password' ? 'text' : 'password';
  });

  document.getElementById('btnSaveDeepseekKey')?.addEventListener('click', async () => {
    const key = inputKey.value.trim();
    if (!key) {
      showToast('请输入有效的 API Key');
      return;
    }
    const testEl = document.getElementById('deepseekTestResult');
    testEl.style.display = 'block';
    testEl.style.color = 'var(--text-muted)';
    testEl.textContent = '正在测试连接 DeepSeek API...';

    try {
      await requestDeepSeek(key, {
        max_tokens: 5,
        messages: [{ role: 'user', content: 'hi' }]
      });
      state.settings.deepseekKey = key;
      state.saveSettings();
      applySettings();
      testEl.style.color = 'var(--success)';
      testEl.textContent = '✓ 连接成功！可以使用吃瓜背词和其他 AI 功能。';
      showToast('DeepSeek 连接成功并已保存！');
    } catch (error) {
      testEl.style.color = 'var(--danger)';
      testEl.textContent = error instanceof DeepSeekError ? error.message : '网络连接异常，无法连通 api.deepseek.com';
    }
  });

  document.getElementById('btnClearDeepseekKey')?.addEventListener('click', () => {
    state.settings.deepseekKey = '';
    state.saveSettings();
    if (inputKey) inputKey.value = '';
    const testEl = document.getElementById('deepseekTestResult');
    if (testEl) testEl.style.display = 'none';
    applySettings();
    showToast('已清除 DeepSeek API Key');
  });

  // Backup Export & Import
  document.getElementById('btnBackupExport')?.addEventListener('click', exportUnifiedBackup);
  const backupFileInput = document.getElementById('backupFileInput');
  document.getElementById('btnBackupImportTrigger')?.addEventListener('click', () => {
    backupFileInput?.click();
  });
  backupFileInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) importUnifiedBackup(file);
  });

  // Reset Demos
  document.getElementById('btnResetDemos')?.addEventListener('click', () => {
    if (confirm('确定要恢复官方示范素材吗？这将重新加载示例文章和听力课程。')) {
      state.articles = [DEFAULT_ARTICLE];
      state.lessons = JSON.parse(JSON.stringify(DEFAULT_LESSONS));
      state.saveArticles();
      state.saveLessons();
      renderArticleList();
      renderLessonList();
      showToast('已恢复官方示范素材！');
    }
  });

  // --- Similar Words Tab Events ---
  document.getElementById('btnGenSimilarAI')?.addEventListener('click', () => {
    const input = document.getElementById('inputSimilarTarget').value.trim();
    const scope = document.getElementById('selectSimilarScope').value;
    generateSimilarWords(input, scope);
  });

  document.getElementById('inputSimilarTarget')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const input = e.target.value.trim();
      const scope = document.getElementById('selectSimilarScope').value;
      generateSimilarWords(input, scope);
    }
  });

  document.getElementById('presetChipsContainer')?.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip-btn');
    if (!chip) return;
    document.querySelectorAll('#presetChipsContainer .chip-btn').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    const words = chip.dataset.words;
    document.getElementById('inputSimilarTarget').value = words;
    const scope = document.getElementById('selectSimilarScope').value;
    generateSimilarWords(words, scope);
  });

  document.getElementById('btnRandomSimilarPreset')?.addEventListener('click', () => {
    const randomPreset = DEFAULT_SIMILAR_PRESETS[Math.floor(Math.random() * DEFAULT_SIMILAR_PRESETS.length)];
    document.getElementById('inputSimilarTarget').value = randomPreset.words.map(w => w.word).join(' ');
    renderSimilarGroup(randomPreset);
    addToSimilarHistory(randomPreset);
    showToast(`已切换至真题组：${randomPreset.groupTitle}`);
  });

  // Similar Result Delegations: speak word, save single word, save all words, copy text
  document.getElementById('similarResultContainer')?.addEventListener('click', (e) => {
    // Speak main word
    if (e.target.closest('.btn-speak-sim-word')) {
      const word = e.target.closest('.btn-speak-sim-word').dataset.word;
      speakWord(word);
      return;
    }

    // Speak derivative word
    if (e.target.closest('.btn-speak-deriv')) {
      const word = e.target.closest('.btn-speak-deriv').dataset.word;
      speakWord(word);
      return;
    }

    // Save derivative word to vocab
    if (e.target.closest('.btn-add-deriv-vocab')) {
      const btn = e.target.closest('.btn-add-deriv-vocab');
      const dWord = btn.dataset.word;
      const dPos = btn.dataset.pos || '';
      const dMeaning = btn.dataset.meaning || '';
      const isSaved = !!state.getWord(dWord);

      if (isSaved) {
        state.removeWord(dWord);
        btn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
        btn.classList.remove('saved');
        btn.title = '记入生词本';
        showToast(`已将「${dWord}」移出生词本`);
      } else {
        state.addOrUpdateWord({
          id: 'word_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          word: dWord,
          phonetic: '',
          translation: (dPos ? `${dPos} ` : '') + (dMeaning || '派生变形词'),
          contextSentence: state.currentSimilarGroup?.story?.en?.replace(/\*\*/g, '') || '',
          sourceType: 'similar',
          sourceId: state.currentSimilarGroup?.id || '',
          sourceTitle: `派生词: ${dWord} (${state.currentSimilarGroup?.groupTitle || ''})`,
          mastered: false,
          createdAt: new Date().toISOString()
        });
        btn.textContent = '✓';
        btn.classList.add('saved');
        btn.title = '已在生词本';
        showToast(`已将派生词「${dWord}」加入生词本！`);
      }
      renderVocabList();
      return;
    }

    // Save single word to vocab
    if (e.target.closest('.btn-save-sim-word')) {
      const btn = e.target.closest('.btn-save-sim-word');
      const idx = parseInt(btn.dataset.wordIdx, 10);
      const group = state.currentSimilarGroup;
      if (!group || !group.words || !group.words[idx]) return;

      const w = group.words[idx];
      const isSaved = !!state.getWord(w.word);

      if (isSaved) {
        state.removeWord(w.word);
        btn.textContent = '+ 生词本';
        showToast(`已将「${w.word}」移出生词本`);
      } else {
        state.addOrUpdateWord({
          id: 'word_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          word: w.word,
          phonetic: w.phonetic || '',
          translation: w.meaning || '',
          contextSentence: (group.story && group.story.en) ? group.story.en.replace(/\*\*/g, '') : (w.example || ''),
          sourceType: 'similar',
          sourceId: group.id || '',
          sourceTitle: `形近词: ${group.groupTitle}`,
          mastered: false,
          createdAt: new Date().toISOString()
        });
        btn.textContent = '✓ 已收录';
        showToast(`已将「${w.word}」加入生词本！`);
      }
      renderVocabList();
      return;
    }

    // Save all words in group to vocab
    if (e.target.closest('#btnSaveAllSimWords')) {
      const group = state.currentSimilarGroup;
      if (!group || !group.words) return;
      let addedCount = 0;
      group.words.forEach(w => {
        state.addOrUpdateWord({
          id: 'word_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          word: w.word,
          phonetic: w.phonetic || '',
          translation: w.meaning || '',
          contextSentence: (group.story && group.story.en) ? group.story.en.replace(/\*\*/g, '') : (w.example || ''),
          sourceType: 'similar',
          sourceId: group.id || '',
          sourceTitle: `形近词: ${group.groupTitle}`,
          mastered: false,
          createdAt: new Date().toISOString()
        });
        addedCount++;
      });
      renderSimilarGroup(group);
      renderVocabList();
      showToast(`🎉 已将全组 ${addedCount} 个形近词全部记入生词本！`);
      return;
    }

    // Remove single word from group
    if (e.target.closest('.btn-remove-group-word')) {
      const btn = e.target.closest('.btn-remove-group-word');
      const wordToRemove = btn.dataset.word;
      const group = state.currentSimilarGroup;
      if (!group || !group.words || group.words.length <= 2) {
        showToast('形近词组至少保留 2 个单词以供辨析');
        return;
      }

      group.words = group.words.filter(w => w.word !== wordToRemove);
      group.groupTitle = group.words.map(w => w.word).join(' · ');
      renderSimilarGroup(group);
      state.saveSimilarHistory();
      showToast(`已从本组移出「${wordToRemove}」。点击下方「🔄 AI 重新串记」即可更新小故事！`);
      return;
    }

    // Add new word & re-weave with AI
    if (e.target.closest('#btnAddWordAndReai')) {
      const inputEl = document.getElementById('inputAddSimilarWord');
      const newWordRaw = inputEl ? inputEl.value.trim() : '';
      if (!newWordRaw) {
        showToast('请输入要加入本组的形近词');
        inputEl?.focus();
        return;
      }

      const group = state.currentSimilarGroup;
      if (!group || !group.words) {
        showToast('当前没有活动的形近词群');
        return;
      }

      const currentWords = group.words.map(w => w.word.toLowerCase());
      const newWords = newWordRaw.split(/[\s,\/·•+]+/).map(w => w.trim().toLowerCase()).filter(Boolean);
      const toAdd = newWords.filter(w => !currentWords.includes(w));

      if (toAdd.length === 0) {
        showToast('输入的单词已在当前词群中！');
        return;
      }

      if (!state.settings.deepseekKey) {
        showToast('使用 AI 扩充词组并重构记忆故事需要 DeepSeek API Key，请在「设置」中填入！');
        return;
      }

      const combinedWords = [...group.words.map(w => w.word), ...toAdd];
      const scope = group.level || document.getElementById('selectSimilarScope')?.value || 'CET-4';

      generateSimilarWords(combinedWords.join(' '), scope, {
        forceAi: true,
        addedWord: toAdd.join(', '),
        loadingTitle: `🤖 DeepSeek 正在将「${toAdd.join(', ')}」融入当前词群...`,
        loadingSubtitle: `深度辨析 ${combinedWords.length} 词微差 · 为全组重构专属串记小故事与口诀`
      });
      return;
    }

    // Rerun AI story and formula for current words
    if (e.target.closest('#btnRerunStoryAI')) {
      const group = state.currentSimilarGroup;
      if (!group || !group.words || group.words.length === 0) {
        showToast('当前没有可串记的单词');
        return;
      }

      if (!state.settings.deepseekKey) {
        showToast('重新生成记忆故事需要 DeepSeek API Key，请在「设置」中填入！');
        return;
      }

      const words = group.words.map(w => w.word);
      const scope = group.level || document.getElementById('selectSimilarScope')?.value || 'CET-4';

      generateSimilarWords(words.join(' '), scope, {
        forceAi: true,
        isRegen: true,
        loadingTitle: `🤖 DeepSeek 正在为这 ${words.length} 个单词重构全新情景故事...`,
        loadingSubtitle: `换个角度记单词 · 提炼全新记忆锚点与趣味口诀`
      });
      return;
    }

    // Copy card text
    if (e.target.closest('#btnCopySimCard')) {
      const group = state.currentSimilarGroup;
      if (!group) return;
      let text = `【${group.level || '形近词'}】${group.groupTitle}\n痛点：${group.confusePoint || ''}\n\n`;
      (group.words || []).forEach(w => {
        text += `• ${w.word} [${w.phonetic || ''}] (${w.pos || ''}) ${w.meaning || ''}\n  记忆锚点: ${w.anchor || ''}\n`;
        if (w.derivatives && Array.isArray(w.derivatives) && w.derivatives.length > 0) {
          const dStr = w.derivatives.map(d => typeof d === 'string' ? d : `${d.word} (${d.pos || ''} ${d.meaning || ''})`).join(', ');
          text += `  派生变形: ${dStr}\n`;
        }
        text += `  搭配: ${w.collocation || ''}\n\n`;
      });
      if (group.story) {
        text += `【情景小故事】${group.story.title || ''}\n${group.story.en}\n${group.story.cn}\n\n`;
      }
      if (group.mnemonicFormula) {
        text += `【速记口诀】${group.mnemonicFormula}\n`;
      }
      navigator.clipboard.writeText(text).then(() => {
        showToast('卡片文本已复制到剪贴板！');
      }).catch(() => {
        showToast('复制成功');
      });
    }
  });

  // History item click
  document.getElementById('similarHistoryList')?.addEventListener('click', (e) => {
    const item = e.target.closest('.similar-history-item');
    if (!item) return;
    const idx = parseInt(item.dataset.historyIdx, 10);
    const group = state.similarHistory[idx];
    if (group) {
      renderSimilarGroup(group);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // Enter key trigger for add word input inside similar card
  document.getElementById('similarResultContainer')?.addEventListener('keydown', (e) => {
    if (e.target && e.target.id === 'inputAddSimilarWord' && e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('btnAddWordAndReai')?.click();
    }
  });
});
