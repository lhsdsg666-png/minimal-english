import { state } from './storage.js';
import { escapeHtml, formatTime, showToast } from './ui.js';
import { getAudioBlob, saveAudioBlob } from './audio-storage.js';

const player = {
  currentLessonId: null,
  showLessonTranslation: false,
  isBlindMode: false,
  loopMode: 'single',
  playbackRate: 1,
  currentSentenceIndex: -1,
  dictationIndex: 0,
  activeAudioUrl: null,
  autoPauseTimeout: null,
  isPausedForRepeat: false
};

let nativeAudio = null;
let audioLoadVersion = 0;
let resumeRequest = null;

function rememberPlayback() {
  if (player.currentLessonId && Number.isFinite(nativeAudio?.currentTime) && nativeAudio.currentTime > 0) {
    state.saveListeningPosition(player.currentLessonId, nativeAudio.currentTime);
  }
}

function playAudio() {
  if (nativeAudio?.hasAttribute('src')) nativeAudio.play().catch(() => {});
}

function updateListeningHighlights() {
  if (!player.currentLessonId) return;
  const unknown = new Set(state.vocab.filter(word => !word.mastered).map(word => word.word.toLowerCase().trim()));
  document.querySelectorAll('#sentencesStream .sentence-word').forEach(token => {
    token.classList.toggle('unknown-highlight', unknown.has(token.dataset.word));
  });
}

export function pauseListener() {
  resumeRequest?.abort();
  resumeRequest = null;
  rememberPlayback();
  clearTimeout(player.autoPauseTimeout);
  player.isPausedForRepeat = false;
  nativeAudio?.pause();
}

function unloadAudio() {
  pauseListener();
  nativeAudio.removeAttribute('src');
  nativeAudio.load();
  if (player.activeAudioUrl) {
    URL.revokeObjectURL(player.activeAudioUrl);
    player.activeAudioUrl = null;
  }
}

export function renderLessonList() {
  const container = document.getElementById('lessonListContainer');
  const countEl = document.getElementById('lessonTotalCount');
  const query = (document.getElementById('lessonSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#lessonFilterPills .pill.active')?.dataset.filter || 'all';
  const position = state.listeningPosition;
  const recentLesson = state.lessons.find(lesson => lesson.id === position?.lessonId);
  document.getElementById('btnContinueListening').hidden = !recentLesson;
  if (recentLesson) {
    document.getElementById('continueLessonTitle').textContent = `${recentLesson.title} · ${formatTime(position.time)}`;
  }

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
      <div class="lesson-card" data-lesson-id="${escapeHtml(lesson.id)}">
        <div class="lesson-card-header">
          <span class="lesson-badge">${escapeHtml(lesson.category || '日常精听')}</span>
          <span class="lesson-meta-text">⏱ ${durStr} · ${sentenceCount} 句</span>
        </div>
        <h3 class="lesson-title-text">${escapeHtml(lesson.title)}</h3>
        <p class="lesson-preview-box">${escapeHtml(preview)}</p>
        <div class="lesson-footer-row">
          <span>${lesson.audioSourceType === 'tts' ? '🗣️ 智能朗读' : '🎵 原生音频'}</span>
          <span style="cursor:pointer;" class="btn-toggle-fav" data-fav-id="${escapeHtml(lesson.id)}">${lesson.favorite ? '❤️ 已收藏' : '🤍 收藏'}</span>
        </div>
      </div>
    `;
  }).join('');
}

export async function openListener(lessonId, { resumeAt = 0, autoplay = false } = {}) {
  const lesson = state.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  const loadVersion = ++audioLoadVersion;
  unloadAudio();
  const resume = autoplay ? new AbortController() : null;
  resumeRequest = resume;
  player.currentLessonId = lessonId;
  const container = document.getElementById('listenerContainer');
  const titleEl = document.getElementById('listenerHeaderTitle');
  const streamEl = document.getElementById('sentencesStream');

  titleEl.textContent = lesson.title;
  player.currentSentenceIndex = -1;
  player.dictationIndex = 0;
  player.showLessonTranslation = false;
  player.isBlindMode = false;
  container.classList.remove('show-translation', 'blind-mode');
  document.getElementById('btnToggleTrans').classList.remove('active');
  document.getElementById('timelineProgress').style.width = '0%';
  document.getElementById('timelineThumb').style.left = '0%';
  document.getElementById('timeCurrent').textContent = '00:00';
  document.getElementById('timeDuration').textContent = formatTime(lesson.duration || 0);

  document.getElementById('transModeLabel').textContent = '译';
  document.getElementById('blindModeLabel').textContent = '🙈 盲听';

  // Render Sentences
  streamEl.innerHTML = (lesson.sentences || []).map((sent, sIdx) => {
    const words = sent.text.split(/([a-zA-Z0-9'-]+)/g);
    const wordsHtml = words.map(w => {
      if (/^[a-zA-Z0-9'-]+$/.test(w)) {
        const clean = w.toLowerCase();
        return `<span class="sentence-word" data-word="${escapeHtml(clean)}" data-sent-idx="${sIdx}">${escapeHtml(w)}</span>`;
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

  updateListeningHighlights();
  updatePlayPauseUI(false);
  container.classList.add('active');

  if (lesson.audioSourceType === 'file') {
    try {
      const blob = lesson.audioBlobId ? await getAudioBlob(lesson.audioBlobId) : null;
      if (loadVersion !== audioLoadVersion) return;
      if (blob) {
        player.activeAudioUrl = URL.createObjectURL(blob);
        nativeAudio.src = player.activeAudioUrl;
      } else {
        showToast('本机缺少此音频，请编辑课程并重新选择文件。');
      }
    } catch {
      if (loadVersion === audioLoadVersion) showToast('音频读取失败，请重新打开课程。');
    }
  } else if (lesson.audioUrl) {
    nativeAudio.src = lesson.audioUrl;
  }

  nativeAudio.playbackRate = player.playbackRate;
  if (resume && !resume.signal.aborted && nativeAudio.hasAttribute('src')) {
    const continuePlayback = () => {
      resumeRequest = null;
      if (resumeAt < nativeAudio.duration - 0.25) nativeAudio.currentTime = resumeAt;
      nativeAudio.play().catch(() => {
        if (loadVersion === audioLoadVersion) showToast('轻点播放继续听力。');
      });
    };
    if (nativeAudio.readyState >= 1) continuePlayback();
    else nativeAudio.addEventListener('loadedmetadata', continuePlayback, { once: true, signal: resume.signal });
  }
}

export function closeListener() {
  if (!player.currentLessonId) return;
  audioLoadVersion++;
  unloadAudio();
  closeDictationDrawer();
  document.getElementById('listenerContainer')?.classList.remove('active');
  player.currentLessonId = null;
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
    if (!player.currentLessonId) return;
    const lesson = state.lessons.find(l => l.id === player.currentLessonId);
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
    if (sIdx !== -1 && sIdx !== player.currentSentenceIndex) {
      highlightActiveSentence(sIdx);
    }

    // Check sentence end auto-pause & single sentence repeat
    if (player.currentSentenceIndex !== -1 && lesson.sentences[player.currentSentenceIndex]) {
      const curSent = lesson.sentences[player.currentSentenceIndex];
      if (cur >= curSent.endTime - 0.15 && !player.isPausedForRepeat) {
        if (player.loopMode === 'single') {
          nativeAudio.currentTime = curSent.startTime;
          playAudio();
        } else if (state.settings.autoPauseSec > 0) {
          player.isPausedForRepeat = true;
          nativeAudio.pause();
          updatePlayPauseUI(false);
          clearTimeout(player.autoPauseTimeout);
          player.autoPauseTimeout = setTimeout(() => {
            player.isPausedForRepeat = false;
            playAudio();
          }, state.settings.autoPauseSec * 1000);
        }
      }
    }
  });

  nativeAudio.addEventListener('play', () => updatePlayPauseUI(true));
  nativeAudio.addEventListener('pause', () => updatePlayPauseUI(false));
  window.addEventListener('pagehide', rememberPlayback);
  nativeAudio.addEventListener('ended', () => {
    updatePlayPauseUI(false);
    if (player.loopMode === 'single' && player.currentSentenceIndex !== -1) {
      const lesson = state.lessons.find(l => l.id === player.currentLessonId);
      if (lesson && lesson.sentences[player.currentSentenceIndex]) {
        nativeAudio.currentTime = lesson.sentences[player.currentSentenceIndex].startTime;
        playAudio();
      }
    }
  });
}

function highlightActiveSentence(idx) {
  player.currentSentenceIndex = idx;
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
  const lesson = state.lessons.find(l => l.id === player.currentLessonId);
  if (!lesson || !lesson.sentences || lesson.sentences.length === 0) {
    showToast('当前课程无原文句子');
    return;
  }

  const sheet = document.getElementById('dictationSheet');
  const backdrop = document.getElementById('dictationBackdrop');
  player.dictationIndex = Math.max(0, player.currentSentenceIndex);

  updateDictationStep();
  sheet.classList.add('active');
  backdrop.classList.add('active');
}

function closeDictationDrawer() {
  document.getElementById('dictationSheet')?.classList.remove('active');
  document.getElementById('dictationBackdrop')?.classList.remove('active');
}

function updateDictationStep() {
  const lesson = state.lessons.find(l => l.id === player.currentLessonId);
  if (!lesson) return;

  const badge = document.getElementById('dictationStepBadge');
  const textarea = document.getElementById('dictationTextarea');
  const diffBox = document.getElementById('dictationDiffBox');

  badge.textContent = `句 ${player.dictationIndex + 1}/${lesson.sentences.length}`;
  textarea.value = '';
  diffBox.style.display = 'none';

  // Play this sentence
  const sent = lesson.sentences[player.dictationIndex];
  if (sent && nativeAudio) {
    nativeAudio.currentTime = sent.startTime;
    playAudio();
  }
}

function checkDictation() {
  const lesson = state.lessons.find(l => l.id === player.currentLessonId);
  if (!lesson) return;
  const sent = lesson.sentences[player.dictationIndex];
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

export function initListening(openWordInspector) {
  setupAudioListeners();
  state.addEventListener('vocabchange', updateListeningHighlights);
  document.getElementById('btnNewLesson')?.addEventListener('click', () => openLessonModal());
  document.getElementById('btnContinueListening').addEventListener('click', () => {
    const position = state.listeningPosition;
    if (position) openListener(position.lessonId, { resumeAt: position.time, autoplay: true });
  });
  document.getElementById('lessonSearchInput')?.addEventListener('input', renderLessonList);
  document.querySelectorAll('#lessonFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#lessonFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderLessonList();
    });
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
  // --- Listener Event Delegations ---
  document.getElementById('btnListenerBack')?.addEventListener('click', closeListener);
  document.getElementById('btnToggleBlind')?.addEventListener('click', () => {
    player.isBlindMode = !player.isBlindMode;
    const container = document.getElementById('listenerContainer');
    const label = document.getElementById('blindModeLabel');
    container.classList.toggle('blind-mode', player.isBlindMode);
    label.textContent = player.isBlindMode ? '👀 显现' : '🙈 盲听';
    showToast(player.isBlindMode ? '已开启磨耳朵盲听模式（轻触句子可刮开）' : '已恢复精听对照模式');
  });

  document.getElementById('btnToggleTrans')?.addEventListener('click', () => {
    player.showLessonTranslation = !player.showLessonTranslation;
    const container = document.getElementById('listenerContainer');
    container.classList.toggle('show-translation', player.showLessonTranslation);
    document.getElementById('btnToggleTrans')?.classList.toggle('active', player.showLessonTranslation);
  });

  document.getElementById('btnToggleDictation')?.addEventListener('click', openDictationDrawer);
  document.getElementById('btnEditCurrentLesson')?.addEventListener('click', () => {
    if (player.currentLessonId) openLessonModal(player.currentLessonId);
  });

  // Sentence interactions in Listener
  document.getElementById('sentencesStream')?.addEventListener('click', (e) => {
    // Reveal blurred sentence in blind mode
    if (player.isBlindMode && e.target.closest('.sentence-text')) {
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
      const lesson = state.lessons.find(l => l.id === player.currentLessonId);
      const sentence = (lesson && lesson.sentences[sIdx]) ? lesson.sentences[sIdx].text : '';
      openWordInspector(word, sentence, 'lesson', player.currentLessonId, lesson ? lesson.title : '听力课程');
      return;
    }

    // Single repeat button
    if (e.target.closest('.sentence-repeat-btn')) {
      const sIdx = parseInt(e.target.closest('.sentence-repeat-btn').dataset.repeatIdx, 10);
      const lesson = state.lessons.find(l => l.id === player.currentLessonId);
      if (lesson && lesson.sentences[sIdx] && nativeAudio) {
        nativeAudio.currentTime = lesson.sentences[sIdx].startTime;
        playAudio();
        highlightActiveSentence(sIdx);
      }
      return;
    }

    // Timestamp click
    if (e.target.closest('.sentence-ts')) {
      const time = parseFloat(e.target.closest('.sentence-ts').dataset.time);
      if (!isNaN(time) && nativeAudio) {
        nativeAudio.currentTime = time;
        playAudio();
      }
    }
  });

  // --- Player Bar Controls ---
  document.getElementById('btnPlayPause')?.addEventListener('click', () => {
    if (!nativeAudio) return;
    if (nativeAudio.paused) {
      playAudio();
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
    const curIdx = modes.indexOf(player.loopMode);
    player.loopMode = modes[(curIdx + 1) % modes.length];
    document.getElementById('loopModeText').textContent = player.loopMode === 'single' ? '单句' : '顺序';
    showToast(player.loopMode === 'single' ? '已开启「单句循环」' : '已开启「顺序播放」');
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
      player.playbackRate = rate;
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
    const lesson = state.lessons.find(l => l.id === player.currentLessonId);
    if (lesson && lesson.sentences[player.dictationIndex] && nativeAudio) {
      nativeAudio.currentTime = lesson.sentences[player.dictationIndex].startTime;
      playAudio();
    }
  });
  document.getElementById('btnDictationCheck')?.addEventListener('click', checkDictation);
  document.getElementById('btnDictationNext')?.addEventListener('click', () => {
    const lesson = state.lessons.find(l => l.id === player.currentLessonId);
    if (!lesson) return;
    if (player.dictationIndex < lesson.sentences.length - 1) {
      player.dictationIndex++;
      updateDictationStep();
    } else {
      showToast('🎉 本篇听写已完成全部句子！');
    }
  });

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
}
