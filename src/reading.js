import { state } from './storage.js';
import { requestDeepSeek } from './deepseek.js';
import { escapeHtml, showToast } from './ui.js';
import { getArticleStoryWords, normalizeStoryWord, renderStoryReview, STORY_WORD_PATTERN, STORY_WORD_SPLITTER } from './story.js';

let currentArticleId = null;
let showArticleTranslation = false;
let translationRequest = null;

function setTranslationVisible(visible) {
  showArticleTranslation = visible;
  document.getElementById('readerContentArea').classList.toggle('show-translation', visible);
  document.getElementById('btnToggleTranslate').classList.toggle('active', visible);
}

function updateReaderHighlights() {
  if (!currentArticleId) return;
  const unknown = new Set(state.vocab.filter(word => !word.mastered).map(word => word.word.toLowerCase().trim()));
  document.querySelectorAll('#readerContentArea .word-token').forEach(token => {
    token.classList.toggle('unknown-highlight', unknown.has(token.dataset.word));
  });
  const count = state.vocab.filter(word => word.sourceType === 'article' && word.sourceId === currentArticleId && !word.mastered).length;
  document.getElementById('readerArticleSavedWords').textContent = `${count} 个生词已标记`;
}

export function renderArticleList() {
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

export function openReader(articleId) {
  const article = state.articles.find(a => a.id === articleId);
  if (!article) return;

  const container = document.getElementById('readerContainer');
  if (currentArticleId !== articleId) {
    translationRequest?.abort();
    translationRequest = null;
    container.querySelector('.reader-body').scrollTop = 0;
  }
  currentArticleId = articleId;
  const titleEl = document.getElementById('readerArticleTitle');
  const headerTitleEl = document.getElementById('readerHeaderTitle');
  const wordsEl = document.getElementById('readerArticleWords');
  const contentArea = document.getElementById('readerContentArea');
  const storyWords = getArticleStoryWords(article);
  renderStoryReview(article.story?.scope, storyWords);

  titleEl.textContent = article.title;
  headerTitleEl.textContent = article.title;

  const totalWords = article.content.trim() ? article.content.trim().split(/\s+/).length : 0;
  wordsEl.textContent = `${totalWords} 词`;

  setTranslationVisible(false);
  const btnTranslate = document.getElementById('btnToggleTranslate');
  btnTranslate.querySelector('span').textContent = '译';

  // Tokenize paragraphs & words
  const paragraphs = article.content.split(/\n\s*\n/);
  const transParagraphs = article.translation ? article.translation.split(/\n\s*\n/) : [];

  contentArea.innerHTML = paragraphs.map((para, pIdx) => {
    const tokens = para.split(storyWords.size ? STORY_WORD_SPLITTER : /([a-zA-Z]+(?:'[a-zA-Z]+)?)/g);
    const tokenHtml = tokens.map(token => {
      const clean = storyWords.size ? normalizeStoryWord(token) : token.toLowerCase();
      const isWord = storyWords.size ? STORY_WORD_PATTERN.test(clean) : /^[a-z]+(?:'[a-z]+)?$/.test(clean);
      if (isWord) {
        const storyWord = storyWords.get(clean);
        const storyRole = storyWord ? ` data-story-role="${storyWord.target ? 'target' : 'extra'}"` : '';
        return `<span class="word-token" data-word="${escapeHtml(clean)}" data-para-idx="${pIdx}"${storyRole}>${escapeHtml(token)}</span>`;
      }
      return escapeHtml(token);
    }).join('');

    const trans = transParagraphs[pIdx] ? `<div class="para-trans">${escapeHtml(transParagraphs[pIdx])}</div>` : '';
    return `<p class="reader-para" data-p-idx="${pIdx}">${tokenHtml}</p>${trans}`;
  }).join('');

  container.classList.add('active');
  updateReaderHighlights();
}

export function closeReader() {
  if (!currentArticleId) return;
  translationRequest?.abort();
  translationRequest = null;
  document.getElementById('readerContainer')?.classList.remove('active');
  currentArticleId = null;
  showArticleTranslation = false;
  renderArticleList();
}

async function toggleArticleTranslation() {
  if (!currentArticleId || translationRequest) return;
  const article = state.articles.find(a => a.id === currentArticleId);
  if (!article) return;

  const btn = document.getElementById('btnToggleTranslate');
  const span = btn?.querySelector('span');

  if (showArticleTranslation) {
    setTranslationVisible(false);
    showToast('已隐藏中文对照');
    return;
  }

  if (article.translation) {
    setTranslationVisible(true);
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

  const request = new AbortController();
  translationRequest = request;
  const sourceText = article.content;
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
          content: sourceText
        }
      ]
    }, request.signal)).trim();
    if (request.signal.aborted || article.content !== sourceText) return;

    article.translation = translatedText;
    state.saveArticles();

    openReader(article.id);
    setTranslationVisible(true);
    showToast('✨ 全文对照翻译完成！');
  } catch {
    if (!request.signal.aborted) showToast('翻译请求失败，请检查网络或 API Key');
  } finally {
    if (translationRequest === request) {
      translationRequest = null;
      if (span) span.textContent = '译';
    }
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

  if (editId && currentArticleId === editId) {
    openReader(editId);
  }
}

export function initReading(openWordInspector) {
  state.addEventListener('vocabchange', updateReaderHighlights);
  document.getElementById('btnNewArticle')?.addEventListener('click', () => openArticleModal());
  document.getElementById('articleSearchInput')?.addEventListener('input', renderArticleList);
  // --- Click Article Card ---
  document.getElementById('articleListContainer')?.addEventListener('click', (e) => {
    const card = e.target.closest('.article-card');
    if (card) openReader(card.dataset.articleId);
  });
  // --- Reader Event Delegations ---
  document.getElementById('btnReaderBack')?.addEventListener('click', closeReader);
  document.getElementById('btnToggleTranslate')?.addEventListener('click', toggleArticleTranslation);
  document.getElementById('btnReaderEdit')?.addEventListener('click', () => {
    if (currentArticleId) openArticleModal(currentArticleId);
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
    const article = state.articles.find(a => a.id === currentArticleId);
    openWordInspector(word, sentence, 'article', currentArticleId, article ? article.title : '文章阅读');
  });
  // --- Article Modal Events ---
  document.getElementById('btnCloseArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnCancelArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnSaveArticle')?.addEventListener('click', saveArticleFromModal);
  document.getElementById('articleContentInput')?.addEventListener('input', updateModalWordCount);
}
