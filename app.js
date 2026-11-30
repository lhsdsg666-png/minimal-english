/**
   ===================================================================
   极简英文 (Minimal English · Read & Listen)
   Pure & Distraction-Free English Learning Application Logic
   ===================================================================
 */

// ==================== 1. INDEXEDDB AUDIO STORAGE ====================
const DB_NAME = 'MinimalEnglishDB';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';

function openAudioDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveAudioBlob(id, blob, filename) {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ id, blob, filename, type: blob.type, updatedAt: Date.now() });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function getAudioBlob(id) {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result ? req.result.blob : null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

async function deleteAudioBlob(id) {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}

// ==================== 2. SEED DEFAULT DATA ====================
const DEFAULT_ARTICLE = {
  id: 'seed-article-1',
  title: 'Stay Hungry, Stay Foolish (求知若饥，虚心若愚)',
  content: `Your time is limited, so don't waste it living someone else's life. Don't be trapped by dogma — which is living with the results of other people's thinking. Don't let the noise of others' opinions drown out your own inner voice.

And most important, have the courage to follow your heart and intuition. They somehow already know what you truly want to become. Everything else is secondary.

Stay Hungry. Stay Foolish. I have always wished that for myself. And now, as you graduate to begin anew, I wish that for you.`,
  translation: `你的时间有限，所以不要浪费时间去过别人的生活。不要被教条所束缚——那意味着生活在别人思考的结果里。不要让其他人观点的杂音淹没你内心的声音。

最重要的是，要有勇气跟随你的心与直觉。它们早已在某种程度上知晓你真正渴望成为怎样的人。其余的一切都是次要的。

求知若饥，虚心若愚。我一直以此自勉。如今在你们毕业重新启程之际，我亦将此作为对你们的期许。`,
  createdAt: new Date().toISOString()
};

const DEFAULT_LESSONS = [
  {
    id: "lesson_1",
    title: "The Art of Active Listening (倾听的艺术)",
    category: "哲理美文",
    audioSourceType: "builtin",
    audioUrl: "sample_lesson1.mp3",
    audioBlobId: null,
    duration: 26.22,
    favorite: true,
    completed: false,
    updatedAt: Date.now(),
    sentences: [
      {
        id: "s_1",
        startTime: 0.0,
        endTime: 5.52,
        text: "To listen well is as powerful a means of influence as to talk well.",
        trans: "善于倾听和善于言辞具有同等强大的感染力。"
      },
      {
        id: "s_2",
        startTime: 5.52,
        endTime: 11.6,
        text: "True listening requires patience, curiosity, and an open heart.",
        trans: "真正的倾听需要耐心、好奇心和开放的心胸。"
      },
      {
        id: "s_3",
        startTime: 11.6,
        endTime: 19.34,
        text: "When you listen with focused attention, you notice the subtle nuances in pronunciation and tone.",
        trans: "当你全神贯注地倾听时，你会注意到发音与语调中的微妙细节。"
      },
      {
        id: "s_4",
        startTime: 19.34,
        endTime: 26.22,
        text: "Small daily habits of active listening will quietly transform your English fluency.",
        trans: "每天坚持主动精听的微小习惯，会悄然重塑你的英语流利度。"
      }
    ],
    notes: "倾听的4个要点，重点练习弱读与连读"
  },
  {
    id: "lesson_2",
    title: "Airport Travel & Check-in (实用日常 · 机场值机)",
    category: "日常生活",
    audioSourceType: "builtin",
    audioUrl: "sample_lesson2.mp3",
    audioBlobId: null,
    duration: 27.98,
    favorite: false,
    completed: false,
    updatedAt: Date.now() - 3600000,
    sentences: [
      {
        id: "s_1",
        startTime: 0.0,
        endTime: 6.64,
        text: "Excuse me, could you tell me where I can check in for flight BA two four nine?",
        trans: "打扰一下，请问我在哪里可以办理英国航空 BA249 航班的值机手续？"
      },
      {
        id: "s_2",
        startTime: 6.64,
        endTime: 15.18,
        text: "Sure thing! Economy check-in is at counter C twelve, just past the security checkpoint.",
        trans: "没问题！经济舱值机在 C12 柜台，就在安检通道的正前方。"
      },
      {
        id: "s_3",
        startTime: 15.18,
        endTime: 21.8,
        text: "Thank you so much. Do I need to weigh my carry-on bag here as well?",
        trans: "非常感谢。请问我的随身行李也需要在这里称重吗？"
      },
      {
        id: "s_4",
        startTime: 21.8,
        endTime: 27.98,
        text: "Only if it looks oversized. Have a wonderful and safe flight today!",
        trans: "只有看起来超规时才需要。祝您今天旅途愉快、飞行平安！"
      }
    ],
    notes: "机场出行高频日常对话，适合影子跟读与听写"
  }
];

const DEFAULT_VOCAB = [
  {
    id: 'seed-word-1',
    word: 'dogma',
    phonetic: '/ˈdɒɡ.mə/',
    translation: '教条，教义',
    contextSentence: "Don't be trapped by dogma — which is living with the results of other people's thinking.",
    sourceType: 'article',
    sourceId: 'seed-article-1',
    sourceTitle: 'Stay Hungry, Stay Foolish',
    mastered: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 'seed-word-2',
    word: 'intuition',
    phonetic: '/ˌɪn.tʃuːˈɪʃ.ən/',
    translation: '直觉，本能感知',
    contextSentence: "And most important, have the courage to follow your heart and intuition.",
    sourceType: 'article',
    sourceId: 'seed-article-1',
    sourceTitle: 'Stay Hungry, Stay Foolish',
    mastered: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 'seed-word-3',
    word: 'nuances',
    phonetic: '/ˈnjuː.ɒns/',
    translation: '微妙差异，细微之处',
    contextSentence: "When you listen with focused attention, you notice the subtle nuances in pronunciation and tone.",
    sourceType: 'lesson',
    sourceId: 'lesson_1',
    sourceTitle: 'The Art of Active Listening',
    mastered: false,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_SETTINGS = {
  theme: 'warm',
  font: 'serif',
  fontSize: 18,
  deepseekKey: '',
  autoPauseSec: 2,
  rewindStep: 5
};

const DEEPSEEK_CHAT_OPTIONS = { model: 'deepseek-flash', thinking: { type: 'disabled' } };

// ==================== 2.1 SIMILAR WORDS PRESET REPO (形近词真题库) ====================
const DEFAULT_SIMILAR_PRESETS = [
  {
    id: "preset_adapt_adopt_adept",
    groupTitle: "adapt · adopt · adept",
    level: "四级 (CET-4) / 考研",
    confusePoint: "核心元音字母 a / o / e 微差，极易在阅读中视线扫过造成语义误判，在写作中拼写混淆。",
    words: [
      {
        word: "adapt",
        phonetic: "/əˈdæpt/",
        pos: "v.",
        meaning: "适应，适合；改编，改造",
        anchor: "字母 a ➔ 联想 action (采取行动) 才能【适应】新环境；alter (改变) 成为【改编】",
        derivatives: [
          { word: "adaptation", pos: "n.", meaning: "适应；改编本" },
          { word: "adaptable", pos: "adj.", meaning: "适应力强的" },
          { word: "adapter", pos: "n.", meaning: "适配器" }
        ],
        collocation: "adapt to the new environment (适应新环境) / adapt a novel into a movie (把小说改编成电影)",
        example: "It took him several months to adapt to the university life."
      },
      {
        word: "adopt",
        phonetic: "/əˈdɒpt/",
        pos: "v.",
        meaning: "采纳，采用；收养，领养",
        anchor: "字母 o ➔ 联想 option (做出选项) 从而【采纳】建议；圈出孩子【领养】",
        derivatives: [
          { word: "adoption", pos: "n.", meaning: "采纳；收养" },
          { word: "adoptive", pos: "adj.", meaning: "收养的" }
        ],
        collocation: "adopt a new approach (采纳新方法) / adopt a child (领养孩子)",
        example: "The school decided to adopt a more flexible teaching schedule."
      },
      {
        word: "adept",
        phonetic: "/əˈdept/",
        pos: "adj. / n.",
        meaning: "熟练的，精通的；内行，老手",
        anchor: "字母 e ➔ 联想 expert (专家)，代表技能【熟练、内行】",
        derivatives: [
          { word: "adeptly", pos: "adv.", meaning: "熟练地" },
          { word: "adeptness", pos: "n.", meaning: "熟练，熟谙" }
        ],
        collocation: "be adept at communication (精于沟通) / an adept negotiator (熟练的谈判专家)",
        example: "She is particularly adept at handling difficult customer complaints."
      }
    ],
    story: {
      title: "达人的职场蜕变",
      en: "The **adept** engineer decided to **adopt** a brand-new framework, and then quickly **adapted** his legacy code to the updated system.",
      cn: "这位**经验熟练的 (adept)** 工程师决定**采纳 (adopt)** 一套全新的技术架构，随后迅速**调整改造 (adapted)** 了原有的旧代码以适应该系统。"
    },
    mnemonicFormula: "a (action) 行动求适应，o (option) 选择来采纳，e (expert) 专家最熟练！",
    examTips: "四级高频考点：adapt to 必接介词 to（适应于...）；adopt 为及物动词（adopt measures 采纳措施）。"
  },
  {
    id: "preset_clinical_critical_cynical",
    groupTitle: "clinical · critical · cynical",
    level: "四级 (CET-4) / 考研",
    confusePoint: "三词拼写相近，均含 -ical 后缀，但词根和含义迥异：clinical 强调客观冷静或临床；critical 强调关键或批评；cynical 强调愤世嫉俗。阅读中极易因形似而误解作者态度或逻辑关系。",
    words: [
      {
        word: "clinical",
        phonetic: "/ˈklɪnɪkl/",
        pos: "adj.",
        meaning: "临床的；冷静客观的，无感情的",
        anchor: "词根 clin 来自 clinic (诊所)，联想医生在诊所里冷静客观地进行医学诊断 ➔ 【临床的 / 冷静客观的】",
        derivatives: [
          { word: "clinic", pos: "n.", meaning: "诊所，门诊部" },
          { word: "clinician", pos: "n.", meaning: "临床医生，门诊医师" },
          { word: "clinically", pos: "adv.", meaning: "临床上；客观冷静地" }
        ],
        collocation: "clinical trial (临床试验) / clinical attitude (冷静客观的态度) / clinical practice (临床实习)",
        example: "The new medicine has passed all phases of strict clinical trials."
      },
      {
        word: "critical",
        phonetic: "/ˈkrɪtɪkl/",
        pos: "adj.",
        meaning: "关键的，决定性的；批判的，爱挑剔的；危急的",
        anchor: "词根 crit 来自 critic (批评家)，联想关键时刻需要批评家指出关键问题 ➔ 【关键的 / 批判的】",
        derivatives: [
          { word: "critic", pos: "n.", meaning: "批评家，评论员" },
          { word: "criticism", pos: "n.", meaning: "批评，指责；评论" },
          { word: "criticize", pos: "v.", meaning: "批评，挑剔，苛责" },
          { word: "critically", pos: "adv.", meaning: "批判性地；极其，严重地" }
        ],
        collocation: "critical thinking (批判性思维) / play a critical role (起关键作用) / critical condition (病危状况)",
        example: "Critical thinking is an essential skill for university research."
      },
      {
        word: "cynical",
        phonetic: "/ˈsɪnɪkl/",
        pos: "adj.",
        meaning: "愤世嫉俗的，怀疑人性的，冷嘲热讽的",
        anchor: "cyn 来自希腊犬儒派 (cynic，狗一样鄙视世俗)，联想总觉得别人动机不纯 ➔ 【愤世嫉俗的】",
        derivatives: [
          { word: "cynic", pos: "n.", meaning: "愤世嫉俗者，怀疑论者" },
          { word: "cynicism", pos: "n.", meaning: "愤世嫉俗，犬儒主义" },
          { word: "cynically", pos: "adv.", meaning: "冷嘲热讽地，怀疑地" }
        ],
        collocation: "cynical attitude (玩世不恭的态度) / a cynical smile (冷嘲的冷笑)",
        example: "He has a cynical view of politics, believing all leaders only care about power."
      }
    ],
    story: {
      title: "诊断室里的观点碰撞",
      en: "While reviewing the medical report, the doctor maintained a calm and **clinical** attitude, but the **cynical** journalist questioned the test data, failing to see its **critical** breakthrough for public health.",
      cn: "在审视医疗报告时，医生保持着冷静而**客观专业 (clinical)** 的态度，但那位**愤世嫉俗 (cynical)** 的记者却无端质疑检测数据，未能意识到这项试验对公共卫生所起到的**决定性关键 (critical)** 突破。"
    },
    mnemonicFormula: "clinic (诊所) 出 clinical (临床/客观)，critic (批评家) 抓 critical (关键/批判)，cynic (犬儒) 叹 cynical (愤世嫉俗)！",
    examTips: "四级/六级阅读态度题常考：作者态度常为 critical (批判的) 或 clinical/objective (客观冷静的)，少选 cynical (极度愤世嫉俗)。"
  },
  {
    id: "preset_defect_defend_defeat_desert",
    groupTitle: "defect · defend · defeat · desert · deficit",
    level: "四级 / 考研 / 雅思",
    confusePoint: "全部以 de- 开头且辅音高度近似，听力极易听串，阅读中若扫读过快极易判断相反或误读逻辑。",
    words: [
      {
        word: "defect",
        phonetic: "/ˈdiːfekt/ (n.) /dɪˈfekt/ (v.)",
        pos: "n. / v.",
        meaning: "n. 缺点，瑕疵，缺陷；v. 变节，背叛",
        anchor: "词根 fect (= do 做)，做坏了、掉落了 ➔ 【缺陷】",
        derivatives: [
          { word: "defective", pos: "adj.", meaning: "有缺陷的，有瑕疵的" },
          { word: "defection", pos: "n.", meaning: "背叛，变节" }
        ],
        collocation: "manufacturing defect (制造缺陷) / genetic defect (基因缺陷)",
        example: "The software had a fatal defect that caused sudden crashes."
      },
      {
        word: "defend",
        phonetic: "/dɪˈfend/",
        pos: "v.",
        meaning: "保卫，防御；辩护",
        anchor: "词根 fend (= strike 击打/抵挡) ➔ 抵挡住敌人的攻击 ➔ 【防御/保卫】",
        derivatives: [
          { word: "defense", pos: "n.", meaning: "防御，保卫；辩护" },
          { word: "defensive", pos: "adj.", meaning: "防御的；有戒心的" },
          { word: "defendant", pos: "n.", meaning: "被告人" }
        ],
        collocation: "defend against attacks (防御攻击) / defend one's opinion (为观点辩护)",
        example: "The lawyer defended his client with compelling evidence."
      },
      {
        word: "defeat",
        phonetic: "/dɪˈfiːt/",
        pos: "v. / n.",
        meaning: "击败，战胜；失败",
        anchor: "de- + feat (做到底)，彻底做掉对手 ➔ 【击败/战胜对手】",
        derivatives: [
          { word: "defeated", pos: "adj.", meaning: "战败的；受挫的" },
          { word: "defeatism", pos: "n.", meaning: "失败主义" }
        ],
        collocation: "suffer a defeat (遭受失败) / defeat the opponent (击败对手)",
        example: "Our team defeated the rival team in the final match."
      },
      {
        word: "desert",
        phonetic: "/ˈdezət/ (n.) /dɪˈzɜːt/ (v.)",
        pos: "n. / v.",
        meaning: "n. 沙漠，荒原；v. 遗弃，抛弃",
        anchor: "一个 s 是沙漠 (desert)，两个 s 是甜点甜品 (dessert，吃甜品想要双份)",
        derivatives: [
          { word: "deserted", pos: "adj.", meaning: "荒芜的，被遗弃的" },
          { word: "deserter", pos: "n.", meaning: "逃兵，开小差者" }
        ],
        collocation: "desert island (荒岛) / desert one's post (擅离职守)",
        example: "He refused to desert his teammates during the crisis."
      },
      {
        word: "deficit",
        phonetic: "/ˈdefɪsɪt/",
        pos: "n.",
        meaning: "赤字，亏损，不足额",
        anchor: "词根 fic (= make/do 做)，做出来的数额不够 ➔ 【财政赤字/亏损】",
        derivatives: [
          { word: "deficient", pos: "adj.", meaning: "不足的，有缺陷的" },
          { word: "deficiency", pos: "n.", meaning: "缺乏，不足；缺陷" }
        ],
        collocation: "trade deficit (贸易逆差) / budget deficit (财政预算赤字)",
        example: "The company managed to turn the financial deficit into a surplus."
      }
    ],
    story: {
      title: "边疆卫士的坚守",
      en: "Despite a severe equipment **defect** and a heavy budget **deficit**, the soldiers swore never to **desert** their post, but to **defend** their border territory and completely **defeat** any invaders.",
      cn: "尽管装备存在严重**缺陷 (defect)** 且预算陷入**赤字 (deficit)**，战士们誓死绝不**擅离/抛弃 (desert)** 阵地，定要誓死**保卫 (defend)** 边疆领土并彻底**击败 (defeat)** 任何侵略者。"
    },
    mnemonicFormula: "fect 做坏有缺陷，fend 挡击来防卫；feat 彻底击败之，单 s 沙漠双 s 甜！",
    examTips: "四级听力与阅读常考：deserted (废弃的荒无人烟的)；trade deficit (贸易赤字)。"
  },
  {
    id: "preset_stationery_stationary",
    groupTitle: "stationery · stationary",
    level: "四级 (CET-4) / 高考",
    confusePoint: "读音完全一模一样（同音词），仅倒数第二个字母 e 与 a 之差，写作拼写致命陷阱。",
    words: [
      {
        word: "stationery",
        phonetic: "/ˈsteɪʃənri/",
        pos: "n.",
        meaning: "文具，信纸信封",
        anchor: "含有字母 **e** ➔ 联想 **Envelope (信封)** 或 **Eraser (橡皮)**、**pEn (钢笔)**，文具都带 e！",
        collocation: "stationery shop (文具店) / office stationery (办公文具)",
        example: "She bought notebooks and pens at the local stationery store."
      },
      {
        word: "stationary",
        phonetic: "/ˈsteɪʃənri/",
        pos: "adj.",
        meaning: "静止的，不动的，固定的",
        anchor: "含有字母 **a** ➔ 联想 **Anchor (船锚)**，抛锚之后船就【静止不动】了！",
        collocation: "stationary vehicle (停着的静止车辆) / remain stationary (保持静止)",
        example: "The traffic was completely stationary for over an hour."
      }
    ],
    story: {
      title: "堵车中的文具采购",
      en: "While the bus remained completely **stationary** in the highway jam, Tom sketched his new book cover on a sheet of fine **stationery**.",
      cn: "当公交车在高速路堵车中完全**静止不动 (stationary)** 时，汤姆在一张精致的**信纸/文具 (stationery)** 上勾勒了他的新书封面。"
    },
    mnemonicFormula: "e 是 Envelope 信纸做文具，a 是 Anchor 锚定不动成静止！",
    examTips: "四级阅读和写作真题常考：stationary bicycle (健身房动感单车/固定自行车)。"
  },
  {
    id: "preset_complement_compliment",
    groupTitle: "complement · compliment",
    level: "四级 / 六级 / 考研",
    confusePoint: "发音几乎相同，仅中间字母 e 与 i 的区别，极难分辨。",
    words: [
      {
        word: "complement",
        phonetic: "/ˈkɒmplɪment/",
        pos: "v. / n.",
        meaning: "补充，补足；互补物",
        anchor: "含有字母 **e** ➔ 联想 **complete (完成/健全)**，用来补齐使之完整的 ➔ 【补充/互补】",
        derivatives: [
          { word: "complementary", pos: "adj.", meaning: "补充的，互补的" }
        ],
        collocation: "complement each other (互相补充，相得益彰) / a nice complement to (对...的良好补充)",
        example: "Their unique skills complement each other perfectly in teamwork."
      },
      {
        word: "compliment",
        phonetic: "/ˈkɒmplɪmənt/",
        pos: "n. / v.",
        meaning: "赞美，称赞，恭维",
        anchor: "含有字母 **i** ➔ 联想 **I (我)**，我最喜欢听别人的【夸奖和赞美】！",
        derivatives: [
          { word: "complimentary", pos: "adj.", meaning: "赞美的；免费赠送的" }
        ],
        collocation: "pay sb a compliment (赞赏某人) / return the compliment (礼尚往来)",
        example: "He paid her a sincere compliment on her excellent presentation."
      }
    ],
    story: {
      title: "搭档间的默契",
      en: "Whenever John paid Mary a heartfelt **compliment** on her design, she replied that their mutual collaboration was the ideal **complement** that brought the project to perfection.",
      cn: "每当约翰真诚地**称赞 (compliment)** 玛丽的设计时，玛丽总会回应说，彼此的默契协作才是让项目趋于完美的绝佳**互补 (complement)**。"
    },
    mnemonicFormula: "e 是 complete 求补充，i 是 爱我 (I) 爱赞美！",
    examTips: "四级常见语法：主语补足语叫 subject complement；写作高频词组：complement each other (相辅相成)。"
  },
  {
    id: "preset_access_assess_excess",
    groupTitle: "access · assess · excess",
    level: "四级 / 六级 / 考研",
    confusePoint: "双写字母（cc / ss）与前缀混淆，发音与外观极度形似。",
    words: [
      {
        word: "access",
        phonetic: "/ˈækses/",
        pos: "n. / v.",
        meaning: "进入；接触/使用的机会或权利；访问",
        anchor: "ac- (向着) + cess (行走) ➔ 走过去 ➔ 【进入/获取权限】",
        collocation: "have access to the internet (有权使用互联网) / easy access (便捷通道)",
        example: "Students have free access to the university digital library."
      },
      {
        word: "assess",
        phonetic: "/əˈses/",
        pos: "v.",
        meaning: "评估，评定，估算",
        anchor: "as- + sess (坐)，坐在旁边审查考核 ➔ 【评估/评定】",
        collocation: "assess the damage (评估损失) / assess student performance (评估学生表现)",
        example: "The committee will carefully assess the environmental impact of the project."
      },
      {
        word: "excess",
        phonetic: "/ɪkˈses/ (n.) /ˈekses/ (adj.)",
        pos: "n. / adj.",
        meaning: "过度，过量，无节制；额外的",
        anchor: "ex- (超出) + cess (走) ➔ 走过头了 ➔ 【过量/超出】",
        collocation: "in excess of (超过) / excess baggage (超重行李)",
        example: "An excess of sugar in one's diet can lead to serious health issues."
      }
    ],
    story: {
      title: "数据审计师的提醒",
      en: "Before granting database **access**, the security officer must **assess** the user risk to prevent an **excess** of confidential downloads.",
      cn: "在授予数据库**访问权限 (access)** 之前，安全主管必须全面**评估 (assess)** 用户风险，以防出现**过度/过量 (excess)** 的机密数据下载。"
    },
    mnemonicFormula: "access 走通有权限，assess 坐下细评估，ex 走过头成过量！",
    examTips: "四级阅读最高频搭配：have access to (可以利用/获取)；assess the situation (审时度势)。"
  },
  {
    id: "preset_principal_principle",
    groupTitle: "principal · principle",
    level: "四级 / 六级 / 高考",
    confusePoint: "结尾 pal 与 ple 的差异，读音相同，词性与词义极其容易在写作中写反。",
    words: [
      {
        word: "principal",
        phonetic: "/ˈprɪnsəpl/",
        pos: "adj. / n.",
        meaning: "adj. 主要的，最重要的；n. 校长；资本，本金",
        anchor: "结尾 **pal** ➔ 联想 **pal (好朋友/人)**，校长是你的好朋友 (The principal is your pal)；人最重要的 ➔ 【主要的】",
        collocation: "principal reason (主要原因) / school principal (中小学校长)",
        example: "Lack of funding is the principal obstacle to our research."
      },
      {
        word: "principle",
        phonetic: "/ˈprɪnsəpl/",
        pos: "n.",
        meaning: "原则，准则；科学原理",
        anchor: "结尾 **ple** ➔ 联想 **rule (规则)**，都是以 **le** 结尾！代表处事的【准则/原则】",
        collocation: "in principle (原则上) / stick to principles (坚守原则) / basic principles (基本原理)",
        example: "He refused to compromise his moral principles for money."
      }
    ],
    story: {
      title: "校长的育人准则",
      en: "Our school **principal** gave a speech emphasizing that integrity is the **principal** **principle** all students should uphold.",
      cn: "我们学校的**校长 (principal)** 发表讲话强调：诚信是全体学生应当秉持的最**主要的 (principal)** 道德**准则 (principle)**。"
    },
    mnemonicFormula: "pal 是朋友当校长/主要的，ple 类似 rule 是原则原理！",
    examTips: "四级完型/选词填空高频：on principle (出于原则)；principal cause (首要诱因)。"
  },
  {
    id: "preset_emigrate_immigrate_migrate",
    groupTitle: "emigrate · immigrate · migrate",
    level: "四级 / 六级 / 雅思",
    confusePoint: "迁出 (e-) 与迁入 (im-) 经常混淆，阅读社科类文章容易理解反方向。",
    words: [
      {
        word: "emigrate",
        phonetic: "/ˈemɪɡreɪt/",
        pos: "v.",
        meaning: "移居国外，迁居他乡（强调迁出）",
        anchor: "前缀 **e-** (= exit 迁出/离开)，从本国离开去往外国 ➔ 常用搭配 **emigrate from**",
        collocation: "emigrate from China to Canada (从中国移居加拿大)",
        example: "His grandparents emigrated from Europe in the early 1900s."
      },
      {
        word: "immigrate",
        phonetic: "/ˈɪmɪɡreɪt/",
        pos: "v.",
        meaning: "移入，迁入（强调迁入并定居）",
        anchor: "前缀 **im-** (= in 进内/迁入)，进入新国家定居 ➔ 常用搭配 **immigrate to / into**",
        collocation: "immigrate to Australia (移民进入澳大利亚)",
        example: "Thousands of skilled workers immigrate to this country every year."
      },
      {
        word: "migrate",
        phonetic: "/maɪˈɡreɪt/",
        pos: "v.",
        meaning: "迁徙（鸟类/动物季节性迁徙）；随工作流动",
        anchor: "无特定内外前缀，泛指鸟类每年季节性【迁徙】或农民工人口流动",
        collocation: "birds migrate south for winter (鸟类南迁过冬) / migrate to urban areas (涌入城市)",
        example: "These swallows migrate thousands of miles each autumn."
      }
    ],
    story: {
      title: "候鸟与迁徙者",
      en: "Watching the birds **migrate** south across the horizon, Maria recalled how her family **emigrated** from their homeland and finally **immigrated** into a peaceful coastal city.",
      cn: "望着鸟群在天际向南**迁徙 (migrate)**，玛丽亚回想起自己的家庭当年如何从祖国**迁出移居 (emigrated)**，并最终作为新移民**迁入定居 (immigrated)** 在这座宁静的沿海城市。"
    },
    mnemonicFormula: "e (exit) 离开故土迁出，im (in) 迁入新国定居，migrate 候鸟四海迁徙！",
    examTips: "四级/雅思常见名词：immigrant (入境移民)；emigrant (移居国外的侨民)；migration (迁徙)。"
  },
  {
    id: "preset_sensible_sensitive",
    groupTitle: "sensible · sensitive",
    level: "四级 (CET-4) / 高考",
    confusePoint: "同源自 sense，但后缀 -ible 与 -itive 赋予了完全不同的褒贬与性格指向。",
    words: [
      {
        word: "sensible",
        phonetic: "/ˈsensəbl/",
        pos: "adj.",
        meaning: "明智的，通情达理的，实用的",
        anchor: "sense (理智) + ible (能够有理智的) ➔ 头脑清醒、做事【明智有分寸】",
        collocation: "a sensible decision (明智的决定) / sensible advice (切合实际的建议)",
        example: "It is sensible to save a portion of your income every month."
      },
      {
        word: "sensitive",
        phonetic: "/ˈsensətɪv/",
        pos: "adj.",
        meaning: "敏感的；易受伤害的；灵敏的",
        anchor: "sense (感觉) + itive (极其容易感应的) ➔ 情感细腻【敏感】、皮肤过敏或仪器灵敏",
        collocation: "sensitive skin (敏感肌) / sensitive to criticism (对批评敏感脆弱)",
        example: "She is very sensitive and easily gets upset by harsh words."
      }
    ],
    story: {
      title: "明智的沟通艺术",
      en: "It is always **sensible** to choose your words gently when talking with a deeply **sensitive** friend.",
      cn: "在与一位内心极度**敏感脆弱 (sensitive)** 的朋友交谈时，慎重委婉地斟酌措辞永远是极其**明智分寸 (sensible)** 的做法。"
    },
    mnemonicFormula: "sensible 有理智是明智，sensitive 太感应是敏感！",
    examTips: "四级常考写作：make a sensible choice (做出明智抉择)；be sensitive to (对...极其敏锐/敏感)。"
  }
];

// ==================== 3. APP STATE & STORAGE ====================
class AppState {
  constructor() {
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
    if (articles && Array.isArray(articles) && articles.length > 0) return articles;
    localStorage.setItem('minimal_articles', JSON.stringify([DEFAULT_ARTICLE]));
    return [DEFAULT_ARTICLE];
  }

  loadLessons() {
    const lessons = this.loadStorage('minimal_listener_lessons', null);
    if (lessons && Array.isArray(lessons) && lessons.length > 0) return lessons;
    localStorage.setItem('minimal_listener_lessons', JSON.stringify(DEFAULT_LESSONS));
    return JSON.parse(JSON.stringify(DEFAULT_LESSONS));
  }

  loadVocab() {
    // 1. Check unified vocab
    const unified = this.loadStorage('minimal_unified_vocab', null);
    if (unified && Array.isArray(unified) && unified.length > 0) return unified;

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

  saveArticles() {
    localStorage.setItem('minimal_articles', JSON.stringify(this.articles));
  }

  saveLessons() {
    localStorage.setItem('minimal_listener_lessons', JSON.stringify(this.lessons));
  }

  saveVocab() {
    localStorage.setItem('minimal_unified_vocab', JSON.stringify(this.vocab));
    updateVocabBadges();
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

const state = new AppState();

// ==================== 4. UTILITIES & HELPERS ====================
let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toastMsg');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}

function speakWord(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

// Update Top Badge & Bottom Navigation Badges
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

  // Update top brand badge if currently in Vocab tab
  if (state.currentTab === 'viewVocab') {
    const topBadge = document.getElementById('brandBadge');
    if (topBadge) topBadge.textContent = `${state.vocab.length} 词`;
  }
}

// Apply settings to DOM
function applySettings() {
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

// ==================== 5. DICTIONARY & AI DEFINITIONS ====================
async function fetchDeepSeekDefinition(word, sentence, apiKey) {
  const normWord = word.toLowerCase().trim();
  const cleanSentence = sentence ? sentence.trim() : '';

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey.trim()}`
    },
    body: JSON.stringify({
      ...DEEPSEEK_CHAT_OPTIONS,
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
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const content = data.choices[0].message.content;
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

async function lookupWord(word, sentence) {
  const clean = word.toLowerCase().trim();
  const cacheKey = `${clean}:::${(sentence || '').slice(0, 50)}`;

  if (state.cache[cacheKey]) {
    return state.cache[cacheKey];
  }

  // 1. Try DeepSeek AI if configured
  if (state.settings.deepseekKey) {
    try {
      const aiResult = await fetchDeepSeekDefinition(clean, sentence, state.settings.deepseekKey);
      state.cache[cacheKey] = aiResult;
      try { localStorage.setItem('minimal_word_cache', JSON.stringify(state.cache)); } catch (e) {}
      return aiResult;
    } catch (e) {
      console.warn('DeepSeek query failed, falling back:', e);
    }
  }

  // 2. Try Free Dictionary API
  try {
    const freeResult = await fetchFreeDictionaryDefinition(clean);
    state.cache[cacheKey] = freeResult;
    try { localStorage.setItem('minimal_word_cache', JSON.stringify(state.cache)); } catch (e) {}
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

// ==================== 6. WORD INSPECTOR BOTTOM SHEET ====================
let currentInspectorData = null;

async function openWordInspector(word, sentence, sourceType, sourceId, sourceTitle) {
  const clean = word.toLowerCase().trim();
  if (!clean) return;

  currentInspectorData = {
    word: clean,
    sentence: sentence || '',
    sourceType: sourceType || 'article',
    sourceId: sourceId || '',
    sourceTitle: sourceTitle || '极简英文'
  };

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
    transText.textContent = '已就绪（支持手动添加释义笔记）';
  }
}

function closeWordInspector() {
  document.getElementById('wordBottomSheet')?.classList.remove('active');
  document.getElementById('sheetBackdrop')?.classList.remove('active');
}

// ==================== 7. ARTICLE MANAGEMENT & READER VIEW ====================
function renderArticleList() {
  const container = document.getElementById('articleListContainer');
  const countEl = document.getElementById('articleTotalCount');
  const query = (document.getElementById('articleSearchInput')?.value || '').toLowerCase().trim();

  let list = state.articles;
  if (query) {
    list = list.filter(a => a.title.toLowerCase().includes(query) || a.content.toLowerCase().includes(query));
  }

  if (countEl) countEl.textContent = `${state.articles.length} 篇`;

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 40px 16px; color: var(--text-muted);">
        <p style="font-size:32px; margin-bottom:8px;">📖</p>
        <p style="font-size:14px;">暂无匹配文章，点击右上角「+ 存文章」开始存入你的第一篇英文文章！</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(art => {
    const totalWords = art.content.trim() ? art.content.trim().split(/\s+/).length : 0;
    const unknownCount = state.vocab.filter(v => v.sourceType === 'article' && v.sourceId === art.id && !v.mastered).length;
    const snippet = art.content.replace(/\s+/g, ' ').slice(0, 110) + '...';

    return `
      <div class="article-card" data-article-id="${art.id}">
        <div class="article-card-header">
          <h3 class="article-card-title">${escapeHtml(art.title)}</h3>
          <span class="badge-tag">${totalWords} 词</span>
        </div>
        <div class="article-card-meta">
          ${art.story ? `<span class="reader-story-scope">🍉 ${escapeHtml(art.story.scope)}</span><span>•</span>` : ''}
          <span>${unknownCount} 个生词标记</span>
          <span>•</span>
          <span>${art.createdAt ? new Date(art.createdAt).toLocaleDateString() : '近期'}</span>
        </div>
        <p class="article-card-snippet">${escapeHtml(snippet)}</p>
      </div>
    `;
  }).join('');
}

function openReader(articleId) {
  const article = state.articles.find(a => a.id === articleId);
  if (!article) return;

  state.currentArticleId = articleId;
  const container = document.getElementById('readerContainer');
  const titleEl = document.getElementById('readerArticleTitle');
  const headerTitleEl = document.getElementById('readerHeaderTitle');
  const wordsEl = document.getElementById('readerArticleWords');
  const savedWordsEl = document.getElementById('readerArticleSavedWords');
  const contentArea = document.getElementById('readerContentArea');
  const storyWords = getArticleStoryWords(article);
  renderStoryReview(article.story?.scope, storyWords);

  titleEl.textContent = article.title;
  headerTitleEl.textContent = article.title;

  const totalWords = article.content.trim() ? article.content.trim().split(/\s+/).length : 0;
  const unknownInArticle = state.vocab.filter(w => w.sourceId === articleId && !w.mastered);

  wordsEl.textContent = `${totalWords} 词`;
  savedWordsEl.textContent = `${unknownInArticle.length} 个生词已标记`;

  state.showArticleTranslation = false;
  contentArea.classList.remove('show-translation');
  const btnTranslate = document.getElementById('btnToggleTranslate');
  if (btnTranslate) {
    btnTranslate.classList.remove('active');
    btnTranslate.querySelector('span').textContent = '译';
  }

  // Tokenize paragraphs & words
  const paragraphs = article.content.split(/\n\s*\n/);
  const transParagraphs = article.translation ? article.translation.split(/\n\s*\n/) : [];

  contentArea.innerHTML = paragraphs.map((para, pIdx) => {
    const tokens = para.split(storyWords.size ? STORY_WORD_SPLITTER : /([a-zA-Z]+(?:'[a-zA-Z]+)?)/g);
    const tokenHtml = tokens.map(token => {
      const clean = storyWords.size ? normalizeStoryWord(token) : token.toLowerCase();
      const isWord = storyWords.size ? STORY_WORD_PATTERN.test(clean) : /^[a-z]+(?:'[a-z]+)?$/.test(clean);
      if (isWord) {
        const wordObj = state.getWord(clean);
        const isUnknown = wordObj && !wordObj.mastered;
        const storyWord = storyWords.get(clean);
        const storyRole = storyWord ? ` data-story-role="${storyWord.target ? 'target' : 'extra'}"` : '';
        return `<span class="word-token ${isUnknown ? 'unknown-highlight' : ''}" data-word="${escapeHtml(clean)}" data-para-idx="${pIdx}"${storyRole}>${escapeHtml(token)}</span>`;
      }
      return escapeHtml(token);
    }).join('');

    const trans = transParagraphs[pIdx] ? `<div class="para-trans">${escapeHtml(transParagraphs[pIdx])}</div>` : '';
    return `<p class="reader-para" data-p-idx="${pIdx}">${tokenHtml}</p>${trans}`;
  }).join('');

  container.classList.add('active');
}

function closeReader() {
  document.getElementById('readerContainer')?.classList.remove('active');
  state.currentArticleId = null;
  state.showArticleTranslation = false;
  renderArticleList();
}

async function toggleArticleTranslation() {
  if (!state.currentArticleId) return;
  const article = state.articles.find(a => a.id === state.currentArticleId);
  if (!article) return;

  const btn = document.getElementById('btnToggleTranslate');
  const contentArea = document.getElementById('readerContentArea');
  const span = btn?.querySelector('span');

  if (state.showArticleTranslation) {
    state.showArticleTranslation = false;
    contentArea.classList.remove('show-translation');
    btn?.classList.remove('active');
    showToast('已隐藏中文对照');
    return;
  }

  if (article.translation) {
    state.showArticleTranslation = true;
    contentArea.classList.add('show-translation');
    btn?.classList.add('active');
    showToast('已显示全文中文对照');
    return;
  }

  // Translate with DeepSeek
  if (!state.settings.deepseekKey) {
    showToast('请先在「设置」中配置 DeepSeek API Key 开启一键全文翻译');
    return;
  }

  showToast('🤖 DeepSeek 正在翻译全文，请稍候...');
  if (span) span.textContent = '...';

  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.settings.deepseekKey.trim()}`
      },
      body: JSON.stringify({
        ...DEEPSEEK_CHAT_OPTIONS,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: '你是一个高水平的中英翻译大师。请将用户提供的英文文章翻译为优雅、地道、信达雅的中文。必须严格保持段落数量与原文一一对应，段落间用两个换行分隔。不要输出任何多余的寒暄或解释。'
          },
          {
            role: 'user',
            content: article.content
          }
        ]
      })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const translatedText = data.choices[0].message.content.trim();

    article.translation = translatedText;
    state.saveArticles();

    // Re-render reader with cached translation
    openReader(state.currentArticleId);
    state.showArticleTranslation = true;
    contentArea.classList.add('show-translation');
    btn?.classList.add('active');
    if (span) span.textContent = '译';
    showToast('✨ 全文对照翻译完成！');
  } catch (e) {
    if (span) span.textContent = '译';
    showToast('翻译请求失败，请检查网络或 API Key');
  }
}

// Add/Edit Article Modal
function openArticleModal(articleId = null) {
  const modal = document.getElementById('articleModalBackdrop');
  const titleInput = document.getElementById('articleTitleInput');
  const contentInput = document.getElementById('articleContentInput');
  const modalTitle = document.getElementById('articleModalTitle');
  const storyEditNote = document.getElementById('articleStoryEditNote');

  if (articleId) {
    const art = state.articles.find(a => a.id === articleId);
    if (!art) return;
    modalTitle.textContent = '编辑英语文章';
    titleInput.value = art.title;
    contentInput.value = art.content;
    storyEditNote.hidden = !art.story;
    modal.dataset.editId = articleId;
  } else {
    modalTitle.textContent = '存入新英语文章';
    titleInput.value = '';
    contentInput.value = '';
    storyEditNote.hidden = true;
    delete modal.dataset.editId;
  }

  updateModalWordCount();
  modal.classList.add('active');
}

function closeArticleModal() {
  document.getElementById('articleModalBackdrop')?.classList.remove('active');
}

function updateModalWordCount() {
  const content = document.getElementById('articleContentInput')?.value || '';
  const count = content.trim() ? content.trim().split(/\s+/).length : 0;
  const countEl = document.getElementById('modalWordCount');
  if (countEl) countEl.textContent = `${count} 词`;
}

function saveArticleFromModal() {
  const modal = document.getElementById('articleModalBackdrop');
  const title = document.getElementById('articleTitleInput').value.trim();
  const content = document.getElementById('articleContentInput').value.trim();

  if (!title || !content) {
    showToast('请填写文章标题和英文正文');
    return;
  }

  const editId = modal.dataset.editId;
  if (editId) {
    const art = state.articles.find(a => a.id === editId);
    if (art) {
      art.title = title;
      if (art.content !== content) {
        art.content = content;
        art.translation = null;
        delete art.story;
      }
    }
  } else {
    const newArt = {
      id: 'article_' + Date.now(),
      title,
      content,
      translation: null,
      createdAt: new Date().toISOString()
    };
    state.articles.unshift(newArt);
  }

  state.saveArticles();
  closeArticleModal();
  renderArticleList();
  showToast('文章已保存！');

  if (editId && state.currentArticleId === editId) {
    openReader(editId);
  }
}

// ==================== 7.1 VOCABULARY STORIES ====================
const STORY_WORD_PATTERN = /^[a-z]+(?:['-][a-z]+)*$/;
const STORY_WORD_SPLITTER = /([a-z0-9]+(?:['’‐‑-][a-z0-9]+)*)/gi;
const MAX_STORY_TARGETS = 16;

function normalizeStoryWord(word) {
  return word.trim().toLowerCase().replace(/’/g, "'").replace(/[‐‑]/g, '-');
}

function getArticleStoryWords(article) {
  const words = Array.isArray(article.story?.words) ? article.story.words : [];
  return new Map(words.filter(item => typeof item?.word === 'string').map(item => [item.word, item]));
}

function renderStoryReview(scope, words) {
  const scopeLabel = document.getElementById('readerStoryScope');
  const review = document.getElementById('readerStoryReview');
  scopeLabel.hidden = review.hidden = words.size === 0;
  scopeLabel.textContent = words.size ? `🍉 ${scope}` : '';
  review.innerHTML = words.size ? `
    <h2>故事记忆卡</h2>
    <p class="story-help">先回想故事里的意思，再点开核对。</p>
    ${Array.from(words.values(), item => `
      <details>
        <summary><b lang="en">${escapeHtml(item.word)}</b> <span>${item.target ? '目标词' : '拓展词'}</span></summary>
        <p><strong>${escapeHtml(item.meaning)}</strong></p>
        <p>${escapeHtml(item.anchor)}</p>
      </details>
    `).join('')}
  ` : '';
}

async function getStoryCandidates(scope, targets, signal) {
  if (scope === '不限') return null;
  const loadError = '词表加载失败，请刷新页面后重试。';
  const response = await fetch(`wordlists/${encodeURIComponent(scope)}.txt`, { signal });
  if (!response.ok) throw new Error(loadError);
  const words = (await response.text()).split(/\s+/).filter(word =>
    word.length >= 5 && STORY_WORD_PATTERN.test(word) && !targets.includes(word)
  );
  if (words.length < 5) throw new Error(loadError);

  // Shuffle only the portion we send. A fresh sample keeps the stories varied.
  const sampleSize = Math.min(words.length, 160);
  for (let i = 0; i < sampleSize; i++) {
    const j = i + Math.floor(Math.random() * (words.length - i));
    [words[i], words[j]] = [words[j], words[i]];
  }
  return words.slice(0, sampleSize);
}

function parseStoryResult(raw, targets, candidates) {
  const story = JSON.parse(raw || '');
  const title = typeof story?.title === 'string' ? story.title.trim() : '';
  const paragraphs = Array.isArray(story?.paragraphs) ? story.paragraphs : [];
  const words = Array.isArray(story?.words) ? story.words : [];
  const validParagraph = paragraph => typeof paragraph?.en === 'string' && /[a-z]/i.test(paragraph.en)
    && !/\p{Script=Han}/u.test(paragraph.en)
    && typeof paragraph?.zh === 'string' && /\p{Script=Han}/u.test(paragraph.zh);
  if (!title || paragraphs.length < 2 || !paragraphs.every(validParagraph)) {
    throw new Error('请返回标题和至少两段一一对应的中英文段落。');
  }

  const content = paragraphs.map(({ en }) => en.replace(/\s+/g, ' ').trim()).join('\n\n');
  const translation = paragraphs.map(({ zh }) => zh.replace(/\s+/g, ' ').trim()).join('\n\n');
  const bodyWords = new Set((content.match(STORY_WORD_SPLITTER) || []).map(normalizeStoryWord));
  const missing = targets.filter(word => !bodyWords.has(word));
  if (missing.length) throw new Error(`这些目标词必须以原拼写出现在英文正文里：${missing.join(', ')}。`);

  const cards = new Map();
  for (const item of words) {
    const word = typeof item?.word === 'string' ? normalizeStoryWord(item.word) : '';
    const meaning = typeof item?.meaning === 'string' ? item.meaning.trim() : '';
    const anchor = typeof item?.anchor === 'string' ? item.anchor.trim() : '';
    const target = targets.includes(word);
    if (STORY_WORD_PATTERN.test(word) && bodyWords.has(word) && meaning && anchor
      && (target || !candidates || candidates.includes(word))) {
      cards.set(word, { word, meaning, anchor, target });
    }
  }
  const extras = Array.from(cards.values()).filter(item => !item.target);
  if (!targets.every(word => cards.has(word)) || extras.length < 3 || extras.length > 5) {
    throw new Error('请为每个目标词和 3–5 个出现在正文的合规拓展词提供释义及记忆线索。');
  }
  return { title, content, translation, words: [...targets.map(word => cards.get(word)), ...extras] };
}

async function generateVocabularyStory(targets, scope, apiKey, signal, onRetry) {
  const candidates = await getStoryCandidates(scope, targets, signal);
  const system = `你为中文母语的英语学习者写让人想转发的虚构爆料故事。开头就抛出一个大瓜，中段让角色的选择带出词义，结尾的反转重新解释之前的线索。用虚构人物和地点。可以写群聊翻车、身份互换、聚会揭穿秘密等离谱但自洽的剧情。
使用自然口语和这个范围的常见英语，正文约 ${targets.length > 10 ? '180–260' : '120–180'} 个词，分成 3–5 段。每个目标词都必须保留原拼写（可以改变大小写），作为完整的英文词自然出现在正文至少一次。根据故事需要，选 3–5 个不同的拓展词，词形同样要完整出现在正文里。${candidates ? '所有拓展词从用户消息的候选词表中挑选。' : '挑选剧情相关、值得记忆的常用词。'}
每段英文配对应中文，所有学习词（目标词和拓展词）都提供剧情中的精准中文义，以及一句把词义钉在具体情节或画面上的中文记忆线索。标题用中文，有悬念。
仅输出合法 JSON。不要在字段里添加 Markdown。结构为 {"title":"中文故事标题","paragraphs":[{"en":"英文段落","zh":"对应中文段落"}],"words":[{"word":"词","meaning":"该词在故事里的中文义","anchor":"结合剧情的一句中文记忆线索"}]}。`;
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify({ 词汇范围: scope, 目标词: targets, 候选拓展词: candidates }) }
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        ...DEEPSEEK_CHAT_OPTIONS,
        max_tokens: 4096,
        response_format: { type: 'json_object' },
        messages
      }),
      signal
    });
    if (!response.ok) {
      const errors = {
        401: 'DeepSeek API Key 无效，请在设置中检查。',
        402: 'DeepSeek 账户余额不足。',
        429: '请求太多，请稍等一下再试。'
      };
      throw new Error(errors[response.status] || `DeepSeek 返回错误（HTTP ${response.status}），请重试。`);
    }
    const responseData = await response.json();
    try {
      return parseStoryResult(responseData.choices?.[0]?.message?.content, targets, candidates);
    } catch (error) {
      if (attempt === 1) throw new Error('这次故事没有覆盖全部目标词或词汇范围，请重新生成。');
      const correction = error instanceof SyntaxError ? '返回完整且合法的 JSON 对象。' : error.message;
      messages.push({ role: 'user', content: `请重写一篇完整故事并修正这个问题：${correction}` });
      onRetry();
    }
  }
}

function initializeStoryGenerator() {
  const dialog = document.getElementById('storyDialog');
  const form = document.getElementById('storyForm');
  const input = document.getElementById('storyWords');
  const scopeInput = document.getElementById('storyScope');
  const status = document.getElementById('storyStatus');
  const submit = document.getElementById('btnGenerateStory');
  const settings = document.getElementById('btnStorySettings');
  let pending = null;

  document.getElementById('btnOpenStory').addEventListener('click', () => {
    const hasKey = Boolean((state.settings.deepseekKey || '').trim());
    input.removeAttribute('aria-invalid');
    status.textContent = hasKey ? '' : '请先在设置中保存 DeepSeek API Key。';
    settings.hidden = hasKey;
    submit.disabled = !hasKey;
    dialog.showModal();
  });

  document.getElementById('btnCloseStory').addEventListener('click', () => dialog.close());
  settings.addEventListener('click', () => {
    dialog.close();
    switchTab('viewSettings');
    document.getElementById('inputDeepseekKey').focus();
  });
  dialog.addEventListener('close', () => {
    pending?.abort();
    pending = null;
    input.disabled = scopeInput.disabled = false;
    submit.textContent = '生成并阅读';
  });
  input.addEventListener('input', () => {
    if (!input.hasAttribute('aria-invalid')) return;
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const apiKey = (state.settings.deepseekKey || '').trim();
    if (pending || !apiKey) return;

    const targets = [...new Set(input.value.split(/[\s,，、;；]+/).filter(Boolean).map(normalizeStoryWord))];
    const invalid = targets.find(word => !STORY_WORD_PATTERN.test(word));
    if (invalid || !targets.length || targets.length > MAX_STORY_TARGETS) {
      status.textContent = invalid ? `「${invalid}」不是有效的英文单词。` : `请输入 1–${MAX_STORY_TARGETS} 个英文单词。`;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    const scope = scopeInput.value;
    const request = new AbortController();
    const timer = setTimeout(() => request.abort('timeout'), 60000);
    pending = request;
    input.disabled = scopeInput.disabled = submit.disabled = true;
    submit.textContent = '生成中…';
    status.textContent = '正在编故事并检查单词覆盖情况…';

    try {
      const result = await generateVocabularyStory(targets, scope, apiKey, request.signal, () => {
        if (pending === request && dialog.open) status.textContent = '正在补齐词汇并重写故事…';
      });
      if (pending !== request || request.signal.aborted || !dialog.open) return;
      const { words, ...article } = result;
      article.id = 'story_' + Date.now();
      article.createdAt = new Date().toISOString();
      article.story = { scope, words };
      state.articles.unshift(article);
      try {
        state.saveArticles();
      } catch (error) {
        state.articles.shift();
        throw new Error('手机本地存储写入失败，故事暂未保存。');
      }
      document.getElementById('articleSearchInput').value = '';
      dialog.close();
      switchTab('viewArticles');
      openReader(article.id);
      showToast('故事已保存到「我的文章」');
    } catch (error) {
      if (pending !== request || !dialog.open) return;
      status.textContent = request.signal.reason === 'timeout' ? '生成时间过长，请重试。'
        : error instanceof TypeError ? '网络连接失败，请联网后重试。'
        : error.message;
    } finally {
      clearTimeout(timer);
      if (pending === request) {
        pending = null;
        input.disabled = scopeInput.disabled = submit.disabled = false;
        submit.textContent = '生成并阅读';
      }
    }
  });
}

// ==================== 8. LESSON MANAGEMENT & LISTENER VIEW ====================
let nativeAudio = null;

function renderLessonList() {
  const container = document.getElementById('lessonListContainer');
  const countEl = document.getElementById('lessonTotalCount');
  const query = (document.getElementById('lessonSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#lessonFilterPills .pill.active')?.dataset.filter || 'all';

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
      <div class="lesson-card" data-lesson-id="${lesson.id}">
        <div class="lesson-card-header">
          <span class="lesson-badge">${escapeHtml(lesson.category || '日常精听')}</span>
          <span class="lesson-meta-text">⏱ ${durStr} · ${sentenceCount} 句</span>
        </div>
        <h3 class="lesson-title-text">${escapeHtml(lesson.title)}</h3>
        <p class="lesson-preview-box">${escapeHtml(preview)}</p>
        <div class="lesson-footer-row">
          <span>${lesson.audioSourceType === 'tts' ? '🗣️ 智能朗读' : '🎵 原生音频'}</span>
          <span style="cursor:pointer;" class="btn-toggle-fav" data-fav-id="${lesson.id}">${lesson.favorite ? '❤️ 已收藏' : '🤍 收藏'}</span>
        </div>
      </div>
    `;
  }).join('');
}

async function openListener(lessonId) {
  const lesson = state.lessons.find(l => l.id === lessonId);
  if (!lesson) return;

  state.currentLessonId = lessonId;
  const container = document.getElementById('listenerContainer');
  const titleEl = document.getElementById('listenerHeaderTitle');
  const streamEl = document.getElementById('sentencesStream');

  titleEl.textContent = lesson.title;
  state.currentSentenceIndex = -1;
  state.dictationIndex = 0;
  state.showLessonTranslation = false;
  state.isBlindMode = false;
  container.classList.remove('show-translation', 'blind-mode');

  document.getElementById('transModeLabel').textContent = '译';
  document.getElementById('blindModeLabel').textContent = '🙈 盲听';

  // Render Sentences
  streamEl.innerHTML = (lesson.sentences || []).map((sent, sIdx) => {
    const words = sent.text.split(/([a-zA-Z0-9'-]+)/g);
    const wordsHtml = words.map(w => {
      if (/^[a-zA-Z0-9'-]+$/.test(w)) {
        const clean = w.toLowerCase();
        const wordObj = state.getWord(clean);
        const isUnknown = wordObj && !wordObj.mastered;
        return `<span class="sentence-word ${isUnknown ? 'unknown-highlight' : ''}" data-word="${escapeHtml(clean)}" data-sent-idx="${sIdx}">${escapeHtml(w)}</span>`;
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

  // Setup Audio
  if (!nativeAudio) {
    nativeAudio = document.getElementById('nativeAudio');
  }

  if (state.activeAudioUrl) {
    URL.revokeObjectURL(state.activeAudioUrl);
    state.activeAudioUrl = null;
  }

  if (lesson.audioSourceType === 'file' && lesson.audioBlobId) {
    const blob = await getAudioBlob(lesson.audioBlobId);
    if (blob) {
      state.activeAudioUrl = URL.createObjectURL(blob);
      nativeAudio.src = state.activeAudioUrl;
    }
  } else if (lesson.audioUrl) {
    nativeAudio.src = lesson.audioUrl;
  } else {
    nativeAudio.removeAttribute('src');
  }

  nativeAudio.playbackRate = state.playbackRate;
  updatePlayPauseUI(false);
  container.classList.add('active');
}

function closeListener() {
  if (nativeAudio) {
    nativeAudio.pause();
    updatePlayPauseUI(false);
  }
  clearTimeout(state.autoPauseTimeout);
  document.getElementById('listenerContainer')?.classList.remove('active');
  state.currentLessonId = null;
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
    if (!state.currentLessonId) return;
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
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
    if (sIdx !== -1 && sIdx !== state.currentSentenceIndex) {
      highlightActiveSentence(sIdx);
    }

    // Check sentence end auto-pause & single sentence repeat
    if (state.currentSentenceIndex !== -1 && lesson.sentences[state.currentSentenceIndex]) {
      const curSent = lesson.sentences[state.currentSentenceIndex];
      if (cur >= curSent.endTime - 0.15 && !state.isPausedForRepeat) {
        if (state.loopMode === 'single') {
          nativeAudio.currentTime = curSent.startTime;
          nativeAudio.play();
        } else if (state.settings.autoPauseSec > 0) {
          state.isPausedForRepeat = true;
          nativeAudio.pause();
          updatePlayPauseUI(false);
          clearTimeout(state.autoPauseTimeout);
          state.autoPauseTimeout = setTimeout(() => {
            state.isPausedForRepeat = false;
            nativeAudio.play();
            updatePlayPauseUI(true);
          }, state.settings.autoPauseSec * 1000);
        }
      }
    }
  });

  nativeAudio.addEventListener('play', () => updatePlayPauseUI(true));
  nativeAudio.addEventListener('pause', () => updatePlayPauseUI(false));
  nativeAudio.addEventListener('ended', () => {
    updatePlayPauseUI(false);
    if (state.loopMode === 'single' && state.currentSentenceIndex !== -1) {
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      if (lesson && lesson.sentences[state.currentSentenceIndex]) {
        nativeAudio.currentTime = lesson.sentences[state.currentSentenceIndex].startTime;
        nativeAudio.play();
      }
    }
  });
}

function highlightActiveSentence(idx) {
  state.currentSentenceIndex = idx;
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
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson || !lesson.sentences || lesson.sentences.length === 0) {
    showToast('当前课程无原文句子');
    return;
  }

  const sheet = document.getElementById('dictationSheet');
  const backdrop = document.getElementById('dictationBackdrop');
  state.dictationIndex = Math.max(0, state.currentSentenceIndex);

  updateDictationStep();
  sheet.classList.add('active');
  backdrop.classList.add('active');
}

function closeDictationDrawer() {
  document.getElementById('dictationSheet')?.classList.remove('active');
  document.getElementById('dictationBackdrop')?.classList.remove('active');
}

function updateDictationStep() {
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson) return;

  const badge = document.getElementById('dictationStepBadge');
  const textarea = document.getElementById('dictationTextarea');
  const diffBox = document.getElementById('dictationDiffBox');

  badge.textContent = `句 ${state.dictationIndex + 1}/${lesson.sentences.length}`;
  textarea.value = '';
  diffBox.style.display = 'none';

  // Play this sentence
  const sent = lesson.sentences[state.dictationIndex];
  if (sent && nativeAudio) {
    nativeAudio.currentTime = sent.startTime;
    nativeAudio.play();
  }
}

function checkDictation() {
  const lesson = state.lessons.find(l => l.id === state.currentLessonId);
  if (!lesson) return;
  const sent = lesson.sentences[state.dictationIndex];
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

// ==================== 11. UNIFIED VOCABULARY TAB ====================
function renderVocabList() {
  const container = document.getElementById('vocabListContainer');
  const query = (document.getElementById('vocabSearchInput')?.value || '').toLowerCase().trim();
  const activePill = document.querySelector('#vocabFilterPills .pill.active')?.dataset.vfilter || 'all';

  let list = state.vocab;

  if (activePill === 'article') {
    list = list.filter(v => v.sourceType === 'article');
  } else if (activePill === 'lesson') {
    list = list.filter(v => v.sourceType === 'lesson');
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
    const isArt = v.sourceType === 'article';
    const tagEmoji = isArt ? '📖' : '🎧';
    const tagText = `${tagEmoji} ${escapeHtml(v.sourceTitle || (isArt ? '阅读' : '听力'))}`;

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
          <span class="vocab-source-tag" data-source-type="${v.sourceType}" data-source-id="${v.sourceId}">${tagText}</span>
        </div>

        <div class="vocab-trans-text">${escapeHtml(v.translation || '自定义生词')}</div>
        ${v.contextSentence ? `<div class="vocab-ctx-text">“${escapeHtml(v.contextSentence)}”</div>` : ''}

        <div class="vocab-footer-actions">
          <button class="btn-subtle btn-sm btn-vocab-similar" data-word="${escapeHtml(v.word)}" title="查看形近词辨析与趣味串记">
            🧩 形近词
          </button>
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
    return `${v.word}  ${v.phonetic || ''}\n【释义】${v.translation || ''}\n【语境】${v.contextSentence || ''}\n【来源】${v.sourceType === 'article' ? '阅读' : '听力'} - ${v.sourceTitle || ''}\n${'-'.repeat(40)}`;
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

// ==================== 12. DATA BACKUP & RESTORE ====================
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

function importUnifiedBackup(file) {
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

      renderArticleList();
      renderLessonList();
      renderVocabList();
      renderSimilarHistory();
      showToast('数据备份恢复成功！');
    } catch (err) {
      showToast('备份文件格式有误，恢复失败');
    }
  };
  reader.readAsText(file);
}

// ==================== 12. SIMILAR WORDS (形近词智记 & 故事串记) ====================
function renderSimilarGroup(group) {
  if (!group) return;
  state.currentSimilarGroup = group;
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
      if (!state.currentSimilarGroup) {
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

    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.settings.deepseekKey.trim()}`
      },
      body: JSON.stringify({
        ...DEEPSEEK_CHAT_OPTIONS,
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
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    let content = data.choices[0].message.content.trim();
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
    if (matchedPreset && !state.currentSimilarGroup) renderSimilarGroup(matchedPreset);
  } finally {
    if (loadingBox) loadingBox.style.display = 'none';
    if (resultBox) resultBox.style.opacity = '1';
  }
}

// ==================== 13. APP INITIALIZATION & EVENT BINDINGS ====================
function switchTab(tabId) {
  state.currentTab = tabId;

  // View panels
  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(tabId)?.classList.add('active');

  // Bottom nav
  document.querySelectorAll('.nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });

  // Top header elements
  const brandEmoji = document.getElementById('brandEmoji');
  const brandName = document.getElementById('brandName');
  const brandBadge = document.getElementById('brandBadge');
  const btnNewArticle = document.getElementById('btnNewArticle');
  const btnNewLesson = document.getElementById('btnNewLesson');
  const btnExportVocabText = document.getElementById('btnExportVocabText');

  btnNewArticle.style.display = 'none';
  btnNewLesson.style.display = 'none';
  btnExportVocabText.style.display = 'none';

  if (tabId === 'viewArticles') {
    brandEmoji.textContent = '📖';
    brandName.textContent = '极简英文 · 阅读';
    brandBadge.textContent = `${state.articles.length} 篇`;
    btnNewArticle.style.display = 'inline-flex';
    renderArticleList();
  } else if (tabId === 'viewLessons') {
    brandEmoji.textContent = '🎧';
    brandName.textContent = '极简英文 · 听力';
    brandBadge.textContent = `${state.lessons.length} 篇`;
    btnNewLesson.style.display = 'inline-flex';
    renderLessonList();
  } else if (tabId === 'viewSimilarWords') {
    brandEmoji.textContent = '🧩';
    brandName.textContent = '极简英文 · 形近词';
    brandBadge.textContent = 'AI 智记';
    if (!state.currentSimilarGroup) {
      renderSimilarGroup(DEFAULT_SIMILAR_PRESETS[0]);
    } else {
      renderSimilarGroup(state.currentSimilarGroup);
    }
    renderSimilarHistory();
  } else if (tabId === 'viewVocab') {
    brandEmoji.textContent = '📝';
    brandName.textContent = '极简英文 · 生词本';
    brandBadge.textContent = `${state.vocab.length} 词`;
    btnExportVocabText.style.display = 'inline-flex';
    renderVocabList();
  } else if (tabId === 'viewSettings') {
    brandEmoji.textContent = '⚙️';
    brandName.textContent = '极简英文 · 设置';
    brandBadge.textContent = '100% 本地';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  applySettings();
  setupAudioListeners();
  initializeStoryGenerator();

  // Initial renders
  renderArticleList();
  renderLessonList();
  renderVocabList();
  updateVocabBadges();
  switchTab('viewArticles');

  // --- Bottom Navigation Tab Click ---
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // --- Quick Theme Cycle Button in Header ---
  document.getElementById('btnQuickTheme')?.addEventListener('click', () => {
    const themes = ['warm', 'light', 'dark'];
    const curIdx = themes.indexOf(state.settings.theme);
    state.settings.theme = themes[(curIdx + 1) % themes.length];
    state.saveSettings();
    applySettings();
  });

  // --- Top Action Buttons ---
  document.getElementById('btnNewArticle')?.addEventListener('click', () => openArticleModal());
  document.getElementById('btnNewLesson')?.addEventListener('click', () => openLessonModal());
  document.getElementById('btnExportVocabText')?.addEventListener('click', exportVocabAsText);

  // --- Search & Filters ---
  document.getElementById('articleSearchInput')?.addEventListener('input', renderArticleList);
  document.getElementById('lessonSearchInput')?.addEventListener('input', renderLessonList);
  document.getElementById('vocabSearchInput')?.addEventListener('input', renderVocabList);

  document.querySelectorAll('#lessonFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#lessonFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderLessonList();
    });
  });

  document.querySelectorAll('#vocabFilterPills .pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#vocabFilterPills .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderVocabList();
    });
  });

  // --- Click Article Card ---
  document.getElementById('articleListContainer')?.addEventListener('click', (e) => {
    const card = e.target.closest('.article-card');
    if (card) openReader(card.dataset.articleId);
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

  // --- Reader Event Delegations ---
  document.getElementById('btnReaderBack')?.addEventListener('click', closeReader);
  document.getElementById('btnToggleTranslate')?.addEventListener('click', toggleArticleTranslation);
  document.getElementById('btnReaderEdit')?.addEventListener('click', () => {
    if (state.currentArticleId) openArticleModal(state.currentArticleId);
  });
  document.getElementById('btnReaderOptions')?.addEventListener('click', () => {
    const box = document.getElementById('readerTypographyBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btnCloseReaderTypo')?.addEventListener('click', () => {
    document.getElementById('readerTypographyBox').style.display = 'none';
  });

  // Word Click Delegation in Reader
  document.getElementById('readerContentArea')?.addEventListener('click', (e) => {
    const target = e.target.closest('.word-token');
    if (!target) return;
    const word = target.dataset.word;
    const para = target.closest('.reader-para');
    const sentence = para ? para.textContent : '';
    const article = state.articles.find(a => a.id === state.currentArticleId);
    openWordInspector(word, sentence, 'article', state.currentArticleId, article ? article.title : '文章阅读');
  });

  // --- Listener Event Delegations ---
  document.getElementById('btnListenerBack')?.addEventListener('click', closeListener);
  document.getElementById('btnToggleBlind')?.addEventListener('click', () => {
    state.isBlindMode = !state.isBlindMode;
    const container = document.getElementById('listenerContainer');
    const label = document.getElementById('blindModeLabel');
    container.classList.toggle('blind-mode', state.isBlindMode);
    label.textContent = state.isBlindMode ? '👀 显现' : '🙈 盲听';
    showToast(state.isBlindMode ? '已开启磨耳朵盲听模式（轻触句子可刮开）' : '已恢复精听对照模式');
  });

  document.getElementById('btnToggleTrans')?.addEventListener('click', () => {
    state.showLessonTranslation = !state.showLessonTranslation;
    const container = document.getElementById('listenerContainer');
    container.classList.toggle('show-translation', state.showLessonTranslation);
    document.getElementById('btnToggleTrans')?.classList.toggle('active', state.showLessonTranslation);
  });

  document.getElementById('btnToggleDictation')?.addEventListener('click', openDictationDrawer);
  document.getElementById('btnEditCurrentLesson')?.addEventListener('click', () => {
    if (state.currentLessonId) openLessonModal(state.currentLessonId);
  });

  // Sentence interactions in Listener
  document.getElementById('sentencesStream')?.addEventListener('click', (e) => {
    // Reveal blurred sentence in blind mode
    if (state.isBlindMode && e.target.closest('.sentence-text')) {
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
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      const sentence = (lesson && lesson.sentences[sIdx]) ? lesson.sentences[sIdx].text : '';
      openWordInspector(word, sentence, 'lesson', state.currentLessonId, lesson ? lesson.title : '听力课程');
      return;
    }

    // Single repeat button
    if (e.target.closest('.sentence-repeat-btn')) {
      const sIdx = parseInt(e.target.closest('.sentence-repeat-btn').dataset.repeatIdx, 10);
      const lesson = state.lessons.find(l => l.id === state.currentLessonId);
      if (lesson && lesson.sentences[sIdx] && nativeAudio) {
        nativeAudio.currentTime = lesson.sentences[sIdx].startTime;
        nativeAudio.play();
        highlightActiveSentence(sIdx);
      }
      return;
    }

    // Timestamp click
    if (e.target.closest('.sentence-ts')) {
      const time = parseFloat(e.target.closest('.sentence-ts').dataset.time);
      if (!isNaN(time) && nativeAudio) {
        nativeAudio.currentTime = time;
        nativeAudio.play();
      }
    }
  });

  // --- Player Bar Controls ---
  document.getElementById('btnPlayPause')?.addEventListener('click', () => {
    if (!nativeAudio) return;
    if (nativeAudio.paused) {
      nativeAudio.play().catch(() => {});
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
    const curIdx = modes.indexOf(state.loopMode);
    state.loopMode = modes[(curIdx + 1) % modes.length];
    document.getElementById('loopModeText').textContent = state.loopMode === 'single' ? '单句' : '顺序';
    showToast(state.loopMode === 'single' ? '已开启「单句循环」' : '已开启「顺序播放」');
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
      state.playbackRate = rate;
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
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
    if (lesson && lesson.sentences[state.dictationIndex] && nativeAudio) {
      nativeAudio.currentTime = lesson.sentences[state.dictationIndex].startTime;
      nativeAudio.play();
    }
  });
  document.getElementById('btnDictationCheck')?.addEventListener('click', checkDictation);
  document.getElementById('btnDictationNext')?.addEventListener('click', () => {
    const lesson = state.lessons.find(l => l.id === state.currentLessonId);
    if (!lesson) return;
    if (state.dictationIndex < lesson.sentences.length - 1) {
      state.dictationIndex++;
      updateDictationStep();
    } else {
      showToast('🎉 本篇听写已完成全部句子！');
    }
  });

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
    renderVocabList();
    // Refresh highlights in reader/listener
    if (state.currentArticleId) openReader(state.currentArticleId);
  });

  // Jump from Word Inspector to Similar Words AI
  document.getElementById('btnInspectSimilar')?.addEventListener('click', () => {
    if (!currentInspectorData?.word) return;
    const word = currentInspectorData.word;
    closeWordInspector();
    closeReader();
    closeListener();
    switchTab('viewSimilarWords');
    const input = document.getElementById('inputSimilarTarget');
    if (input) input.value = word;
    const scope = document.getElementById('selectSimilarScope')?.value || 'CET-4';
    generateSimilarWords(word, scope);
  });

  // --- Vocab List Action Delegations ---
  document.getElementById('vocabListContainer')?.addEventListener('click', (e) => {
    // Jump to Similar Words from Vocab card
    if (e.target.closest('.btn-vocab-similar')) {
      const word = e.target.closest('.btn-vocab-similar').dataset.word;
      switchTab('viewSimilarWords');
      const input = document.getElementById('inputSimilarTarget');
      if (input) input.value = word;
      const scope = document.getElementById('selectSimilarScope')?.value || 'CET-4';
      generateSimilarWords(word, scope);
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
        renderVocabList();
      }
      return;
    }

    // Delete word
    if (e.target.closest('.btn-delete-vocab')) {
      const word = e.target.closest('.btn-delete-vocab').dataset.word;
      state.removeWord(word);
      renderVocabList();
      showToast(`已移除「${word}」`);
      return;
    }

    // Jump to source
    if (e.target.closest('.vocab-source-tag')) {
      const tag = e.target.closest('.vocab-source-tag');
      const sType = tag.dataset.sourceType;
      const sId = tag.dataset.sourceId;
      if (sType === 'article' && sId) {
        openReader(sId);
      } else if (sType === 'lesson' && sId) {
        openListener(sId);
      }
    }
  });

  // --- Article Modal Events ---
  document.getElementById('btnCloseArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnCancelArticleModal')?.addEventListener('click', closeArticleModal);
  document.getElementById('btnSaveArticle')?.addEventListener('click', saveArticleFromModal);
  document.getElementById('articleContentInput')?.addEventListener('input', updateModalWordCount);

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
      const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          ...DEEPSEEK_CHAT_OPTIONS,
          max_tokens: 5,
          messages: [{ role: 'user', content: 'hi' }]
        })
      });

      if (res.ok) {
        state.settings.deepseekKey = key;
        state.saveSettings();
        applySettings();
        testEl.style.color = 'var(--success)';
        testEl.textContent = '✓ 连接成功！可以使用吃瓜背词和其他 AI 功能。';
        showToast('DeepSeek 连接成功并已保存！');
      } else {
        const err = await res.json().catch(() => ({}));
        testEl.style.color = 'var(--danger)';
        testEl.textContent = `连接失败: ${err.error?.message || '请检查 Key 是否有效'}`;
      }
    } catch (e) {
      testEl.style.color = 'var(--danger)';
      testEl.textContent = '网络连接异常，无法连通 api.deepseek.com';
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
    if (file) importUnifiedBackup(file);
  });

  // Reset Demos
  document.getElementById('btnResetDemos')?.addEventListener('click', () => {
    if (confirm('确定要恢复官方示范素材吗？这将重新加载示例文章和听力课程。')) {
      state.articles = [DEFAULT_ARTICLE];
      state.lessons = JSON.parse(JSON.stringify(DEFAULT_LESSONS));
      state.saveArticles();
      state.saveLessons();
      renderArticleList();
      renderLessonList();
      showToast('已恢复官方示范素材！');
    }
  });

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
          contextSentence: state.currentSimilarGroup?.story?.en?.replace(/\*\*/g, '') || '',
          sourceType: 'similar',
          sourceId: state.currentSimilarGroup?.id || '',
          sourceTitle: `派生词: ${dWord} (${state.currentSimilarGroup?.groupTitle || ''})`,
          mastered: false,
          createdAt: new Date().toISOString()
        });
        btn.textContent = '✓';
        btn.classList.add('saved');
        btn.title = '已在生词本';
        showToast(`已将派生词「${dWord}」加入生词本！`);
      }
      renderVocabList();
      return;
    }

    // Save single word to vocab
    if (e.target.closest('.btn-save-sim-word')) {
      const btn = e.target.closest('.btn-save-sim-word');
      const idx = parseInt(btn.dataset.wordIdx, 10);
      const group = state.currentSimilarGroup;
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
      renderVocabList();
      return;
    }

    // Save all words in group to vocab
    if (e.target.closest('#btnSaveAllSimWords')) {
      const group = state.currentSimilarGroup;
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
      renderVocabList();
      showToast(`🎉 已将全组 ${addedCount} 个形近词全部记入生词本！`);
      return;
    }

    // Remove single word from group
    if (e.target.closest('.btn-remove-group-word')) {
      const btn = e.target.closest('.btn-remove-group-word');
      const wordToRemove = btn.dataset.word;
      const group = state.currentSimilarGroup;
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

      const group = state.currentSimilarGroup;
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
      const group = state.currentSimilarGroup;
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
      const group = state.currentSimilarGroup;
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
});
