import { state } from './storage.js';
import { escapeHtml, showToast, speakWord } from './ui.js';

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
}

const sources = { article: ['📖', '阅读'], lesson: ['🎧', '听力'], similar: ['🧩', '形近词'] };

export function renderVocabList() {
  const container = document.getElementById('vocabListContainer');
  const query = (document.getElementById('vocabSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#vocabFilterPills .pill.active')?.dataset.vfilter || 'all';

  let list = state.vocab;

  if (activePill === 'article') {
    list = list.filter(v => v.sourceType === 'article');
  } else if (activePill === 'lesson') {
    list = list.filter(v => v.sourceType === 'lesson');
  } else if (activePill === 'similar') {
    list = list.filter(v => v.sourceType === 'similar');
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
    const [tagEmoji, label] = sources[v.sourceType] || ['📝', '生词'];
    const tagText = `${tagEmoji} ${escapeHtml(v.sourceTitle || label)}`;
    const sourceTag = v.sourceId && sources[v.sourceType]
      ? `<button type="button" class="vocab-source-tag" data-source-type="${escapeHtml(v.sourceType)}" data-source-id="${escapeHtml(v.sourceId)}">${tagText}</button>`
      : `<span class="vocab-source-tag">${tagText}</span>`;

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
          ${sourceTag}
        </div>

        <div class="vocab-trans-text">${escapeHtml(v.translation || '自定义生词')}</div>
        ${v.contextSentence ? `<div class="vocab-ctx-text">“${escapeHtml(v.contextSentence)}”</div>` : ''}

        <div class="vocab-footer-actions">
          <button class="btn-subtle btn-sm btn-vocab-similar" data-word="${escapeHtml(v.word)}" title="查看形近词辨析与趣味串记">
            🧩 形近词
          </button>
          <button class="btn-subtle btn-sm btn-vocab-story" data-word="${escapeHtml(v.word)}" title="用这个词生成故事">🍉 吃瓜背词</button>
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
    return `${v.word}  ${v.phonetic || ''}\n【释义】${v.translation || ''}\n【语境】${v.contextSentence || ''}\n【来源】${sources[v.sourceType]?.[1] || '生词'} - ${v.sourceTitle || ''}\n${'-'.repeat(40)}`;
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

export function initVocabulary({ showSimilar, openSource, openStory }) {
  document.getElementById('btnExportVocabText')?.addEventListener('click', exportVocabAsText);
  document.getElementById('vocabSearchInput')?.addEventListener('input', renderVocabList);
  document.querySelectorAll('#vocabFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#vocabFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderVocabList();
    });
  });
  // --- Vocab List Action Delegations ---
  document.getElementById('vocabListContainer')?.addEventListener('click', (e) => {
    const storyButton = e.target.closest('.btn-vocab-story');
    if (storyButton) {
      openStory(storyButton.dataset.word);
      return;
    }
    // Jump to Similar Words from Vocab card
    if (e.target.closest('.btn-vocab-similar')) {
      const word = e.target.closest('.btn-vocab-similar').dataset.word;
      showSimilar(word);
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
      }
      return;
    }

    // Delete word
    if (e.target.closest('.btn-delete-vocab')) {
      const word = e.target.closest('.btn-delete-vocab').dataset.word;
      state.removeWord(word);
      showToast(`已移除「${word}」`);
      return;
    }

    // Jump to source
    if (e.target.closest('button.vocab-source-tag')) {
      const tag = e.target.closest('button.vocab-source-tag');
      const sType = tag.dataset.sourceType;
      const sId = tag.dataset.sourceId;
      openSource(sType, sId);
    }
  });
}
