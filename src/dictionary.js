import { requestDeepSeek } from './deepseek.js';
import { state } from './storage.js';

async function fetchDeepSeekDefinition(word, sentence, apiKey) {
  const normWord = word.toLowerCase().trim();
  const cleanSentence = sentence ? sentence.trim() : '';

  const content = await requestDeepSeek(apiKey, {
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `你是一个极简英文词典引擎。请根据用户提供的目标单词及其所在原句上下文，返回合法的 JSON 对象。格式严格如下：
{
"phonetic": "/美音国际音标/",
"contextMeaning": "该单词在本文句子语境下的精准中文释义（简练核心）",
"generalTranslation": "该单词最常用的中文释义（2-3个常用义项，顿号分隔）",
"definitions": [
  {"pos": "词性如 vt. 或 n.", "def": "简短中文释义与英文要点"}
]
}`
      },
      {
        role: 'user',
        content: `目标单词: "${normWord}"\n原句语境: "${cleanSentence}"`
      }
    ]
  });
  return JSON.parse(content);
}

async function fetchFreeDictionaryDefinition(word) {
  const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  if (!res.ok) throw new Error('Not found in free dictionary');
  const data = await res.json();
  const entry = data[0];

  let phonetic = entry.phonetic || '';
  if (!phonetic && entry.phonetics && entry.phonetics.length > 0) {
    const pWithText = entry.phonetics.find(p => p.text);
    if (pWithText) phonetic = pWithText.text;
  }

  const definitions = [];
  if (entry.meanings) {
    for (const m of entry.meanings.slice(0, 3)) {
      if (m.definitions && m.definitions[0]) {
        definitions.push({
          pos: m.partOfSpeech || '',
          def: m.definitions[0].definition
        });
      }
    }
  }

  return {
    phonetic: phonetic || `/${word}/`,
    contextMeaning: '',
    generalTranslation: '常用词汇',
    definitions
  };
}

export async function lookupWord(word, sentence) {
  const clean = word.toLowerCase().trim();
  const cacheKey = `${clean}:::${(sentence || '').slice(0, 50)}`;

  if (state.cache[cacheKey]) {
    return state.cache[cacheKey];
  }

  // 1. Try DeepSeek AI if configured
  if (state.settings.deepseekKey) {
    try {
      const aiResult = await fetchDeepSeekDefinition(clean, sentence, state.settings.deepseekKey);
      state.cacheDefinition(cacheKey, aiResult);
      return aiResult;
    } catch (e) {
      console.warn('DeepSeek query failed, falling back:', e);
    }
  }

  // 2. Try Free Dictionary API
  try {
    const freeResult = await fetchFreeDictionaryDefinition(clean);
    state.cacheDefinition(cacheKey, freeResult);
    return freeResult;
  } catch (e) {}

  // 3. Fallback default
  return {
    phonetic: `/${clean}/`,
    contextMeaning: '',
    generalTranslation: '英文重点生词',
    definitions: []
  };
}
