import { state } from './src/storage.js';
import { showToast } from './src/ui.js';
import { openReader, closeReader, renderArticleList, initReading } from './src/reading.js';
import { openListener, closeListener, pauseListener, renderLessonList, initListening } from './src/listening.js';
import { initializeStoryGenerator } from './src/story.js';
import { openWordInspector, closeWordInspector, initWordInspector } from './src/word-inspector.js';
import { renderVocabList, initVocabulary } from './src/vocabulary.js';
import { renderSimilarPage, showSimilarWord, findSimilarGroup, showSimilarGroup, initSimilarWords } from './src/similar-words.js';
import { applySettings, initSettings } from './src/settings.js';

const views = {
  viewArticles: {
    icon: '📖', title: '阅读', count: () => `${state.articles.length} 篇`, action: 'btnNewArticle', render: renderArticleList
  },
  viewLessons: {
    icon: '🎧', title: '听力', count: () => `${state.lessons.length} 篇`, action: 'btnNewLesson', render: renderLessonList
  },
  viewVocab: {
    icon: '📝', title: '生词本', count: () => `${state.vocab.length} 词`, action: 'btnExportVocabText', render: renderVocabList
  },
  viewSimilarWords: { icon: '🧩', title: '形近词', render: renderSimilarPage },
  viewSettings: { icon: '⚙️', title: '设置', render: applySettings }
};
let currentView = 'viewArticles';
let primaryView = currentView;
const backStack = [];

function updateHeader() {
  const { icon, title, count, action } = views[currentView];
  document.getElementById('brandEmoji').textContent = icon;
  document.getElementById('brandName').textContent = `极简英文 · ${title}`;
  const badge = document.getElementById('brandBadge');
  badge.textContent = count?.() || '';
  badge.hidden = !badge.textContent;
  document.getElementById('btnOpenSettings').hidden = currentView === 'viewSettings';
  for (const id of ['btnNewArticle', 'btnNewLesson', 'btnExportVocabText']) {
    document.getElementById(id).style.display = id === action ? 'inline-flex' : 'none';
  }
}

function showView(id) {
  currentView = id;
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.toggle('active', panel.id === id));
  const parentView = id === 'viewSettings' ? backStack.at(-1)?.view : id;
  const activeTab = parentView === 'viewSimilarWords' ? 'viewVocab' : primaryView;
  document.querySelectorAll('.nav-item').forEach(button => {
    const active = button.dataset.tab === activeTab;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const detailHidden = backStack.length > 0;
  document.body.classList.toggle('subpage-open', detailHidden);
  document.getElementById('readerContainer').inert = detailHidden;
  document.getElementById('listenerContainer').inert = detailHidden;
  updateHeader();
  views[id].render();
}

function navigateToPrimary(id) {
  closeWordInspector();
  closeReader();
  closeListener();
  backStack.length = 0;
  primaryView = id;
  showView(id);
  window.scrollTo(0, 0);
}

function openSubpage(id, backButton) {
  if (id === currentView) return;
  pauseListener();
  backStack.push({ view: currentView, scrollTop: window.scrollY, trigger: document.activeElement });
  showView(id);
  window.scrollTo(0, 0);
  document.getElementById(backButton).focus({ preventScroll: true });
}

function closeSubpage() {
  const previous = backStack.pop();
  if (!previous) return;
  showView(previous.view);
  window.scrollTo(0, previous.scrollTop);
  if (previous.trigger?.isConnected) previous.trigger.focus({ preventScroll: true });
}

function openSettings() {
  openSubpage('viewSettings', 'btnBackFromSettings');
}

function openSimilar(word) {
  openSubpage('viewSimilarWords', 'btnBackFromSimilar');
  if (word) showSimilarWord(word);
}

function openSource(type, id) {
  if (type === 'article' && state.articles.some(article => article.id === id)) {
    openReader(id);
  } else if (type === 'lesson' && state.lessons.some(lesson => lesson.id === id)) {
    openListener(id);
  } else {
    const group = type === 'similar' ? findSimilarGroup(id) : null;
    if (group) {
      openSimilar();
      showSimilarGroup(group);
      return;
    }
    showToast('来源内容已不可用，仍可查看保存的原句。');
  }
}

function refreshVocabulary() {
  updateHeader();
  renderVocabList();
}

initReading(openWordInspector);
initListening(openWordInspector);
initVocabulary({ showSimilar: openSimilar, openSource, openStory: word => openStory(word) });
initWordInspector({ showSimilar: openSimilar });
initSimilarWords();
initSettings(() => {
  closeReader();
  closeListener();
  refreshVocabulary();
  views[currentView].render();
});
const openStory = initializeStoryGenerator({
  openStoryArticle(id) {
    navigateToPrimary('viewArticles');
    openReader(id);
  },
  openSettings
});

state.addEventListener('vocabchange', refreshVocabulary);
state.addEventListener('articleschange', updateHeader);
state.addEventListener('lessonschange', updateHeader);

document.querySelectorAll('.nav-item').forEach(button => {
  button.addEventListener('click', () => navigateToPrimary(button.dataset.tab));
});
document.getElementById('btnOpenSettings').addEventListener('click', openSettings);
document.getElementById('btnOpenSimilar').addEventListener('click', () => openSimilar());
document.getElementById('btnBackFromSettings').addEventListener('click', closeSubpage);
document.getElementById('btnBackFromSimilar').addEventListener('click', closeSubpage);
applySettings();
refreshVocabulary();
showView('viewArticles');
