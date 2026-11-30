import { state } from './storage.js';
import { escapeHtml, showToast, speakWord } from './ui.js';
import { lookupWord } from './dictionary.js';

let currentInspectorData = null;

export async function openWordInspector(word, sentence, sourceType, sourceId, sourceTitle) {
  const clean = word.toLowerCase().trim();
  if (!clean) return;

  currentInspectorData = {
    word: clean,
    sentence: sentence || '',
    sourceType: sourceType || 'article',
    sourceId: sourceId || '',
    sourceTitle: sourceTitle || '极简英文'
  };
  const inspection = currentInspectorData;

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
    if (currentInspectorData !== inspection) return;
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
    if (currentInspectorData === inspection) transText.textContent = '已就绪（支持手动添加释义笔记）';
  }
}

export function closeWordInspector() {
  currentInspectorData = null;
  document.getElementById('wordBottomSheet')?.classList.remove('active');
  document.getElementById('sheetBackdrop')?.classList.remove('active');
}

export function initWordInspector({ showSimilar }) {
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
  });

  document.getElementById('btnInspectSimilar')?.addEventListener('click', () => {
    const word = currentInspectorData?.word;
    if (!word) return;
    closeWordInspector();
    showSimilar(word);
  });
}
