export const DEFAULT_ARTICLE = {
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

export const DEFAULT_LESSONS = [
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

export const DEFAULT_VOCAB = [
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

export const DEFAULT_SETTINGS = {
  theme: 'warm',
  font: 'serif',
  fontSize: 18,
  deepseekKey: '',
  autoPauseSec: 2,
  rewindStep: 5
};

// ==================== 2.1 SIMILAR WORDS PRESET REPO (形近词真题库) ====================
export const DEFAULT_SIMILAR_PRESETS = [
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
