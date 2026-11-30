import { DEFAULT_ARTICLE, DEFAULT_LESSONS, DEFAULT_SETTINGS, DEFAULT_SIMILAR_PRESETS, DEFAULT_VOCAB } from './seed.js';

class AppState extends EventTarget {
  constructor() {
    super();
    this.articles = this.loadArticles();
    this.lessons = this.loadLessons();
    this.vocab = this.loadVocab();
    this.settings = this.loadSettings();
    this.cache = this.loadStorage('minimal_word_cache', {});
    this.similarHistory = this.loadStorage('minimal_similar_history', DEFAULT_SIMILAR_PRESETS.slice(0, 4));
    this.currentSimilarGroup = DEFAULT_SIMILAR_PRESETS[0];

    // Runtime state
    this.currentTab = 'viewArticles';
    this.currentArticleId = null;
    this.currentLessonId = null;
    this.activeInspectorWord = null;
    this.showArticleTranslation = false;
    this.showLessonTranslation = false;
    this.isBlindMode = false;
    this.loopMode = 'single'; // 'sequential', 'single', 'ab'
    this.playbackRate = 1.0;
    this.abRange = { a: null, b: null };
    this.currentSentenceIndex = -1;
    this.dictationIndex = 0;
    this.activeAudioUrl = null;
    this.autoPauseTimeout = null;
    this.isPausedForRepeat = false;
  }

  loadStorage(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  loadArticles() {
    const articles = this.loadStorage('minimal_articles', null);
    if (Array.isArray(articles)) return articles;
    localStorage.setItem('minimal_articles', JSON.stringify([DEFAULT_ARTICLE]));
    return [DEFAULT_ARTICLE];
  }

  loadLessons() {
    const lessons = this.loadStorage('minimal_listener_lessons', null);
    if (Array.isArray(lessons)) return lessons;
    localStorage.setItem('minimal_listener_lessons', JSON.stringify(DEFAULT_LESSONS));
    return JSON.parse(JSON.stringify(DEFAULT_LESSONS));
  }

  loadVocab() {
    // 1. Check unified vocab
    const unified = this.loadStorage('minimal_unified_vocab', null);
    if (Array.isArray(unified)) return unified;

    // 2. Migration from individual old apps
    const oldReaderWords = this.loadStorage('minimal_words', []);
    const oldListenerVocab = this.loadStorage('minimal_listener_vocab', []);

    const merged = [];
    const seen = new Set();

    if (Array.isArray(oldReaderWords)) {
      for (const w of oldReaderWords) {
        const clean = (w.word || '').toLowerCase().trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          merged.push({
            id: w.id || 'word_' + Math.random().toString(36).slice(2, 9),
            word: w.word,
            phonetic: w.phonetic || '',
            translation: w.translation || '',
            contextSentence: w.contextSentence || '',
            sourceType: 'article',
            sourceId: w.articleId || '',
            sourceTitle: w.articleTitle || '阅读文章',
            mastered: !!w.mastered,
            createdAt: w.createdAt || new Date().toISOString()
          });
        }
      }
    }

    if (Array.isArray(oldListenerVocab)) {
      for (const v of oldListenerVocab) {
        const clean = (v.word || '').toLowerCase().trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          merged.push({
            id: 'word_' + Math.random().toString(36).slice(2, 9),
            word: v.word,
            phonetic: v.phonetic || '',
            translation: v.meaning || '',
            contextSentence: v.contextSentence || '',
            sourceType: 'lesson',
            sourceId: '',
            sourceTitle: '精听课程',
            mastered: false,
            createdAt: new Date(v.date || Date.now()).toISOString()
          });
        }
      }
    }

    if (merged.length > 0) {
      localStorage.setItem('minimal_unified_vocab', JSON.stringify(merged));
      return merged;
    }

    localStorage.setItem('minimal_unified_vocab', JSON.stringify(DEFAULT_VOCAB));
    return JSON.parse(JSON.stringify(DEFAULT_VOCAB));
  }

  loadSettings() {
    const saved = this.loadStorage('minimal_settings', null);
    const oldListenerSettings = this.loadStorage('minimal_listener_settings', {});
    return {
      ...DEFAULT_SETTINGS,
      ...(oldListenerSettings || {}),
      ...(saved || {})
    };
  }

  cacheDefinition(key, value) {
    this.cache[key] = value;
    try {
      localStorage.setItem('minimal_word_cache', JSON.stringify(this.cache));
    } catch {
      // The in-memory definition remains usable if browser storage is full.
    }
  }

  saveArticles() {
    localStorage.setItem('minimal_articles', JSON.stringify(this.articles));
  }

  saveLessons() {
    localStorage.setItem('minimal_listener_lessons', JSON.stringify(this.lessons));
  }

  saveVocab() {
    localStorage.setItem('minimal_unified_vocab', JSON.stringify(this.vocab));
    this.dispatchEvent(new Event('vocabchange'));
  }

  saveSettings() {
    localStorage.setItem('minimal_settings', JSON.stringify(this.settings));
  }

  saveSimilarHistory() {
    localStorage.setItem('minimal_similar_history', JSON.stringify(this.similarHistory));
  }

  getWord(wordStr) {
    if (!wordStr) return null;
    const clean = wordStr.toLowerCase().trim();
    return this.vocab.find(v => v.word.toLowerCase().trim() === clean);
  }

  addOrUpdateWord(item) {
    const clean = item.word.toLowerCase().trim();
    const idx = this.vocab.findIndex(v => v.word.toLowerCase().trim() === clean);
    if (idx >= 0) {
      this.vocab[idx] = { ...this.vocab[idx], ...item };
    } else {
      this.vocab.unshift(item);
    }
    this.saveVocab();
  }

  removeWord(wordStr) {
    const clean = wordStr.toLowerCase().trim();
    this.vocab = this.vocab.filter(v => v.word.toLowerCase().trim() !== clean);
    this.saveVocab();
  }
}

export const state = new AppState();
