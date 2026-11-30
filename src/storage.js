import { DEFAULT_ARTICLE, DEFAULT_LESSONS, DEFAULT_SETTINGS, DEFAULT_SIMILAR_PRESETS, DEFAULT_VOCAB } from './seed.js';

const backupKeys = {
  articles: 'minimal_articles',
  lessons: 'minimal_listener_lessons',
  vocab: 'minimal_unified_vocab',
  similarHistory: 'minimal_similar_history',
  settings: 'minimal_settings'
};
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const backupValidators = {
  articles: value => Array.isArray(value) && value.every(article =>
    isRecord(article) && typeof article.id === 'string' && typeof article.title === 'string' && typeof article.content === 'string'),
  lessons: value => Array.isArray(value) && value.every(lesson =>
    isRecord(lesson) && typeof lesson.id === 'string' && typeof lesson.title === 'string'
    && Array.isArray(lesson.sentences) && lesson.sentences.every(sentence => typeof sentence?.text === 'string')),
  vocab: value => Array.isArray(value) && value.every(entry => typeof entry?.word === 'string' && entry.word.trim()),
  similarHistory: value => Array.isArray(value) && value.every(group =>
    typeof group?.groupTitle === 'string' && Array.isArray(group.words) && group.words.every(entry => typeof entry?.word === 'string')),
  settings: isRecord
};

class AppState extends EventTarget {
  constructor() {
    super();
    this.articles = this.loadArticles();
    this.lessons = this.loadLessons();
    this.listeningPosition = this.loadStorage('minimal_listener_resume', null);
    this.vocab = this.loadVocab();
    this.settings = this.loadSettings();
    this.cache = this.loadStorage('minimal_word_cache', {});
    this.similarHistory = this.loadStorage(backupKeys.similarHistory, structuredClone(DEFAULT_SIMILAR_PRESETS.slice(0, 4)));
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
    const articles = this.loadStorage(backupKeys.articles, null);
    if (Array.isArray(articles)) return articles;
    localStorage.setItem(backupKeys.articles, JSON.stringify([DEFAULT_ARTICLE]));
    return [structuredClone(DEFAULT_ARTICLE)];
  }

  loadLessons() {
    const lessons = this.loadStorage(backupKeys.lessons, null);
    if (Array.isArray(lessons)) return lessons;
    localStorage.setItem(backupKeys.lessons, JSON.stringify(DEFAULT_LESSONS));
    return JSON.parse(JSON.stringify(DEFAULT_LESSONS));
  }

  loadVocab() {
    // 1. Check unified vocab
    const unified = this.loadStorage(backupKeys.vocab, null);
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
      localStorage.setItem(backupKeys.vocab, JSON.stringify(merged));
      return merged;
    }

    localStorage.setItem(backupKeys.vocab, JSON.stringify(DEFAULT_VOCAB));
    return JSON.parse(JSON.stringify(DEFAULT_VOCAB));
  }

  loadSettings() {
    const saved = this.loadStorage(backupKeys.settings, null);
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
    localStorage.setItem(backupKeys.articles, JSON.stringify(this.articles));
    this.dispatchEvent(new Event('articleschange'));
  }

  saveLessons() {
    localStorage.setItem(backupKeys.lessons, JSON.stringify(this.lessons));
    this.dispatchEvent(new Event('lessonschange'));
  }

  saveListeningPosition(lessonId, time) {
    this.listeningPosition = { lessonId, time };
    try {
      localStorage.setItem('minimal_listener_resume', JSON.stringify(this.listeningPosition));
    } catch {
      // Playback can still continue during the current session.
    }
  }

  saveVocab() {
    localStorage.setItem(backupKeys.vocab, JSON.stringify(this.vocab));
    this.dispatchEvent(new Event('vocabchange'));
  }

  saveSettings() {
    localStorage.setItem(backupKeys.settings, JSON.stringify(this.settings));
  }

  saveSimilarHistory() {
    localStorage.setItem(backupKeys.similarHistory, JSON.stringify(this.similarHistory));
  }

  restoreBackup(data) {
    if (!isRecord(data)) throw new Error('Invalid backup');
    const fields = Object.keys(backupKeys).filter(field => Object.hasOwn(data, field));
    if (!fields.length || !fields.every(field => backupValidators[field](data[field]))) {
      throw new Error('Invalid backup data');
    }
    const updates = fields.map(field => ({
      field,
      key: backupKeys[field],
      value: field === 'settings' ? { ...this.settings, ...data.settings } : data[field],
      before: localStorage.getItem(backupKeys[field])
    }));
    const written = [];
    try {
      for (const entry of updates) {
        localStorage.setItem(entry.key, JSON.stringify(entry.value));
        written.push(entry);
      }
    } catch (error) {
      for (const entry of written.reverse()) {
        if (entry.before === null) localStorage.removeItem(entry.key);
        else localStorage.setItem(entry.key, entry.before);
      }
      throw error;
    }
    for (const entry of updates) this[entry.field] = entry.value;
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
