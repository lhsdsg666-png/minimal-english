import { state } from './src/storage.js';
import { showToast } from './src/ui.js';
import { openReader, closeReader, renderArticleList, initReading } from './src/reading.js';
import { openListener, closeListener, renderLessonList, initListening } from './src/listening.js';
import { initializeStoryGenerator } from './src/story.js';
import { openWordInspector, closeWordInspector, initWordInspector } from './src/word-inspector.js';
import { renderVocabList, updateVocabBadges, initVocabulary } from './src/vocabulary.js';
import { renderSimilarPage, showSimilarWord, showSimilarGroup, initSimilarWords } from './src/similar-words.js';
import { applySettings, initSettings } from './src/settings.js';

const views = {
  viewArticles: ['📖', '阅读', () => `${state.articles.length} 篇`, 'btnNewArticle', renderArticleList],
  viewLessons: ['🎧', '听力', () => `${state.lessons.length} 篇`, 'btnNewLesson', renderLessonList],
  viewVocab: ['📝', '生词本', () => `${state.vocab.length} 词`, 'btnExportVocabText', renderVocabList],
  viewSimilarWords: ['🧩', '形近词', () => 'AI 智记', null, renderSimilarPage],
  viewSettings: ['⚙️', '设置', () => '', null, applySettings]
};
let currentView = 'viewArticles';

function updateHeader() {
  const [icon, title, count, action] = views[currentView];
  document.getElementById('brandEmoji').textContent = icon;
  document.getElementById('brandName').textContent = `极简英文 · ${title}`;
  const badge = document.getElementById('brandBadge');
  badge.textContent = count();
  badge.hidden = !badge.textContent;
  for (const id of ['btnNewArticle', 'btnNewLesson', 'btnExportVocabText']) {
    document.getElementById(id).style.display = id === action ? 'inline-flex' : 'none';
  }
}

function showView(id) {
  currentView = id;
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.toggle('active', panel.id === id));
  document.querySelectorAll('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.tab === id));
  updateHeader();
  views[id][4]();
}

function openSimilar(word) {
  closeReader();
  closeListener();
  showView('viewSimilarWords');
  if (word) showSimilarWord(word);
}

function openSource(type, id) {
  if (type === 'article' && state.articles.some(article => article.id === id)) {
    openReader(id);
  } else if (type === 'lesson' && state.lessons.some(lesson => lesson.id === id)) {
    openListener(id);
  } else if (type === 'similar' && state.similarHistory.some(group => group.id === id)) {
    openSimilar();
    showSimilarGroup(id);
  } else {
    showToast('来源内容已不可用，仍可查看保存的原句。');
  }
}

function refreshVocabulary() {
  updateVocabBadges();
  updateHeader();
  renderVocabList();
}

initReading(openWordInspector);
initListening(openWordInspector);
initVocabulary({ showSimilar: openSimilar, openSource });
initWordInspector({ showSimilar: openSimilar });
initSimilarWords();
initSettings(() => {
  refreshVocabulary();
  views[currentView][4]();
});
initializeStoryGenerator({
  openStoryArticle(id) {
    showView('viewArticles');
    openReader(id);
  },
  openSettings: () => showView('viewSettings')
});

state.addEventListener('vocabchange', refreshVocabulary);
state.addEventListener('articleschange', updateHeader);
state.addEventListener('lessonschange', updateHeader);

document.querySelectorAll('.nav-item').forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.tab));
});
applySettings();
refreshVocabulary();
showView('viewArticles');
