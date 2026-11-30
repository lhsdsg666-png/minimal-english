import { state } from './storage.js';
import { requestDeepSeek } from './deepseek.js';
import { escapeHtml, showToast, speakWord } from './ui.js';
import { DEFAULT_SIMILAR_PRESETS } from './seed.js';

let currentSimilarGroup = DEFAULT_SIMILAR_PRESETS[0];

function renderSimilarGroup(group) {
  if (!group) return;
  currentSimilarGroup = group;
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
      if (!currentSimilarGroup) {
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
    if (matchedPreset && !currentSimilarGroup) renderSimilarGroup(matchedPreset);
  } finally {
    if (loadingBox) loadingBox.style.display = 'none';
    if (resultBox) resultBox.style.opacity = '1';
  }
}

export function renderSimilarPage() {
  renderSimilarGroup(currentSimilarGroup);
  renderSimilarHistory();
}

export function showSimilarWord(word) {
  const input = document.getElementById('inputSimilarTarget');
  input.value = word;
  const scope = document.getElementById('selectSimilarScope').value;
  generateSimilarWords(word, scope);
}

export function findSimilarGroup(id) {
  return state.similarHistory.find(item => item.id === id) || DEFAULT_SIMILAR_PRESETS.find(item => item.id === id);
}

export { renderSimilarGroup as showSimilarGroup };

export function initSimilarWords() {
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
          contextSentence: currentSimilarGroup?.story?.en?.replace(/\*\*/g, '') || '',
          sourceType: 'similar',
          sourceId: currentSimilarGroup?.id || '',
          sourceTitle: `派生词: ${dWord} (${currentSimilarGroup?.groupTitle || ''})`,
          mastered: false,
          createdAt: new Date().toISOString()
        });
        btn.textContent = '✓';
        btn.classList.add('saved');
        btn.title = '已在生词本';
        showToast(`已将派生词「${dWord}」加入生词本！`);
      }
      return;
    }

    // Save single word to vocab
    if (e.target.closest('.btn-save-sim-word')) {
      const btn = e.target.closest('.btn-save-sim-word');
      const idx = parseInt(btn.dataset.wordIdx, 10);
      const group = currentSimilarGroup;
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
      return;
    }

    // Save all words in group to vocab
    if (e.target.closest('#btnSaveAllSimWords')) {
      const group = currentSimilarGroup;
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
      showToast(`🎉 已将全组 ${addedCount} 个形近词全部记入生词本！`);
      return;
    }

    // Remove single word from group
    if (e.target.closest('.btn-remove-group-word')) {
      const btn = e.target.closest('.btn-remove-group-word');
      const wordToRemove = btn.dataset.word;
      const group = currentSimilarGroup;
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

      const group = currentSimilarGroup;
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
      const group = currentSimilarGroup;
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
      const group = currentSimilarGroup;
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
}
