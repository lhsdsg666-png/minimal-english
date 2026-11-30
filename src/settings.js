import { state } from './storage.js';
import { requestDeepSeek, DeepSeekError } from './deepseek.js';
import { DEFAULT_ARTICLE, DEFAULT_LESSONS } from './seed.js';
import { showToast } from './ui.js';

export function applySettings() {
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

function importUnifiedBackup(file, onDataChanged) {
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

      onDataChanged();
      showToast('数据备份恢复成功！');
    } catch (err) {
      showToast('备份文件格式有误，恢复失败');
    }
  };
  reader.readAsText(file);
}

export function initSettings(onDataChanged) {
  // --- Quick Theme Cycle Button in Header ---
  document.getElementById('btnQuickTheme')?.addEventListener('click', () => {
    const themes = ['warm', 'light', 'dark'];
    const curIdx = themes.indexOf(state.settings.theme);
    state.settings.theme = themes[(curIdx + 1) % themes.length];
    state.saveSettings();
    applySettings();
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
    if (file) importUnifiedBackup(file, onDataChanged);
  });

  // Reset Demos
  document.getElementById('btnResetDemos')?.addEventListener('click', () => {
    if (confirm('确定要恢复官方示范素材吗？这将重新加载示例文章和听力课程。')) {
      state.articles = [DEFAULT_ARTICLE];
      state.lessons = JSON.parse(JSON.stringify(DEFAULT_LESSONS));
      state.saveArticles();
      state.saveLessons();
      onDataChanged();
      showToast('已恢复官方示范素材！');
    }
  });
}
