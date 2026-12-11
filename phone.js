/**
 * 酒馆助手 (JS-Slash-Runner) 前端状态栏脚本骨架 — 时尚安卓手机主页版
 *
 * 适用环境：SillyTavern + 酒馆助手 (JS-Slash-Runner) + MagVarUpdate (MVU)
 * 使用方式：在酒馆助手的「脚本库」中新建脚本并粘贴本文件全部内容，启用即可。
 *
 * 功能模块：
 * 1. 悬浮手机入口 + 现代安卓主屏幕（实时同步 MVU 世界时间、时段、章节、地点、模式）
 * 2. 日历 App（继承月历网格、节日事件、近期日程）
 * 3. 人物状态 App（三大女主 / 三小跟班 / 其他角色分组切换，含神态、穿着、滑动剥开隐私防线、Record 暗示展示）
 * 4. 课程表 App（周一至周五完整课表，自动高亮今日与当前节次）
 * 5. 通讯 App（添加好友、创建群聊、读取世界书人设+正文+MVU状态、调用副API聊天、同步保存到世界书）
 * 6. 微博 App（调用副API结合剧情生成校园微博/论坛动态与角色评论、支持发帖/点赞/评论）
 * 7. API设置 App（统一配置副API接口、密钥、模型、正文读取楼层数、世界书同步条目名）
 */

(() => {
  'use strict';

  // ==================== 0. 热重载清理 ====================
  const HOST_ID = 'st-android-phone-host';
  const STORAGE_KEY_CFG = 'st_android_phone_cfg_v1';
  const STORAGE_KEY_CHAT = 'st_android_phone_chats_v1';
  const STORAGE_KEY_WEIBO = 'st_android_phone_weibo_v1';
  const STORAGE_KEY_POS = 'st_android_phone_pos_v2';

  const parentWin = window.parent || window;
  const parentDoc = parentWin.document || document;

  if (typeof parentWin.__ST_ANDROID_PHONE_CLEANUP__ === 'function') {
    try {
      parentWin.__ST_ANDROID_PHONE_CLEANUP__();
    } catch (e) {
      console.warn('[AndroidPhone] 清理旧实例失败:', e);
    }
  }

  // ==================== 1. 常量与分组配置 ====================
  const CHAR_GROUPS = [
    {
      id: 'heroines',
      label: '三大女主',
      color: '#d49fff',
      members: [
        { name: '日高舞夜', tag: '女主', color: '#8e54e9', avatar: '舞' },
        { name: '鹦川流衣', tag: '教师', color: '#4776e6', avatar: '流' },
        { name: '静内萤火', tag: '元气', color: '#f857a6', avatar: '萤' },
      ],
    },
    {
      id: 'sidekicks',
      label: '三小跟班',
      color: '#ffdf85',
      members: [
        { name: '丰乡沙流', tag: '跟班', color: '#11998e', avatar: '沙' },
        { name: '富川紫云', tag: '跟班', color: '#9d50bb', avatar: '紫' },
        { name: '田浦汐见', tag: '跟班', color: '#f2994a', avatar: '汐' },
      ],
    },
    {
      id: 'others',
      label: '其他角色',
      color: '#8ec5ff',
      members: [], // 动态从 stat_data.其他角色 读取
    },
  ];

  const FIXED_CHAR_NAMES = CHAR_GROUPS.slice(0, 2).flatMap(g => g.members.map(m => m.name));

  // 继承原正则状态栏课表数据
  const TIMETABLE_DATA = {
    1: [
      { period: '1限', time: '08:45-09:35', name: '国语(现代文)' },
      { period: '2限', time: '09:45-10:35', name: '世界史' },
      { period: '3限', time: '10:45-11:35', name: '英语(读写)' },
      { period: '4限', time: '11:45-12:35', name: '体育(室外)' },
      { period: '5限', time: '13:20-14:10', name: '数学Ⅱ' },
      { period: '6限', time: '14:20-15:10', name: '化学' },
    ],
    2: [
      { period: '1限', time: '08:45-09:35', name: '物理' },
      { period: '2限', time: '09:45-10:35', name: '古典文学' },
      { period: '3限', time: '10:45-11:35', name: '数学Ⅱ' },
      { period: '4限', time: '11:45-12:35', name: '地理' },
      { period: '5限', time: '13:20-14:10', name: '家庭科' },
      { period: '6限', time: '14:20-15:10', name: '保健体育' },
    ],
    3: [
      { period: '1限', time: '08:45-09:35', name: '英语会话' },
      { period: '2限', time: '09:45-10:35', name: '日本史' },
      { period: '3限', time: '10:45-11:35', name: '生物' },
      { period: '4限', time: '11:45-12:35', name: '数学演习' },
      { period: '5限', time: '13:20-14:10', name: '艺术(音乐/美术)' },
      { period: '6限', time: '14:20-15:10', name: '综合探究' },
    ],
    4: [
      { period: '1限', time: '08:45-09:35', name: '数学' },
      { period: '2限', time: '09:45-10:35', name: '英语会话(外教)' },
      { period: '3限', time: '10:45-11:35', name: '现代社会' },
      { period: '4限', time: '11:45-12:35', name: '国语(汉文)' },
      { period: '5限', time: '13:20-14:10', name: '物理实验' },
      { period: '6限', time: '14:20-15:10', name: '信息技术' },
    ],
    5: [
      { period: '1限', time: '08:45-09:35', name: '英语表现' },
      { period: '2限', time: '09:45-10:35', name: '数学Ⅱ' },
      { period: '3限', time: '10:45-11:35', name: '地学' },
      { period: '4限', time: '11:45-12:35', name: '国语演习' },
      { period: '5限', time: '13:20-14:10', name: '伦理政治' },
      { period: '6限', time: '14:20-15:10', name: '班级自主活动' },
    ],
  };

  // 继承原正则状态栏学园节日数据
  const SPECIFIC_EVENTS = {
    '1-1': '元旦・新年参拜',
    '1-7': '人日节・七草粥',
    '1-14': '成人之日',
    '2-3': '节分・撒豆驱邪',
    '2-11': '建国纪念之日',
    '2-14': '情人节・赠送巧克力',
    '3-3': '雏祭・女儿节',
    '3-14': '白色情人节',
    '3-20': '春分之日・学期结业典礼',
    '4-8': '新学期开学典礼・入学仪式',
    '4-29': '昭和之日',
    '5-3': '宪法纪念日',
    '5-4': '绿之日',
    '5-5': '端午・儿童节',
    '6-15': '第一学期期中考试周',
    '7-7': '七夕祭・竹枝许愿',
    '7-20': '第一学期结业・暑假开始',
    '8-11': '山之日',
    '8-15': '盂兰盆节・夏日祭花火大会',
    '9-1': '第二学期开学典礼',
    '9-15': '敬老之日',
    '9-23': '秋分之日',
    '10-10': '学园秋季体育祭',
    '10-31': '万圣节・南瓜灯与糖果',
    '11-3': '文化之日・学园文化祭',
    '11-11': 'Pocky节・分享零食',
    '11-14': '图书周特别阅读日',
    '11-15': '七五三节',
    '11-23': '勤劳感谢之日',
    '12-23': '天皇诞生日',
    '12-24': '平安夜',
    '12-25': '圣诞节',
    '12-31': '除夕・除夜钟声',
  };

  const WEEKDAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // ==================== 2. 全局响应式状态 ====================
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('[AndroidPhone] 本地存储写入失败:', e);
    }
  }

  const defaultConfig = {
    apiBaseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.85,
    contextFloors: 8,
    autoSaveLorebook: true,
    lorebookEntryName: '聊天记录',
    acuIndexEntryName: 'TavernDB-ACU-CustomExport-纪要索引',
    acuIndexCount: 3,
    acuUseSubApiIndex: true,
  };

  const defaultChats = {
    contacts: FIXED_CHAR_NAMES.map(name => ({
      id: 'char_' + name,
      type: 'single',
      name,
      members: [name],
      bio: '',
      messages: [],
    })),
  };

  const defaultWeibo = {
    posts: [
      {
        id: 'wb_init_1',
        author: '学园吃瓜君',
        tag: '校园匿名墙',
        time: '18:10',
        content: '今天图书周特别阅读日，图书馆三楼靠窗的位置居然一直被占着，气氛有点微妙啊……',
        likes: 14,
        liked: false,
        comments: [
          { author: '路人甲', content: '我也看到了！好像是学生会那边的人。' },
        ],
      },
    ],
  };

  const state = {
    isOpen: false,
    activeApp: 'home', // home | calendar | characters | timetable | chat | weibo | settings
    statData: null,

    // 人物状态子状态
    charGroup: 'heroines', // heroines | sidekicks | others
    selectedChar: null, // null 表示角色列表页，字符串表示进入角色详情页
    charDetailTab: 'face', // face | clothes | privacy | hints
    privacyMode: 'skirt', // skirt | shirt
    privacyRevealed: false,
    peekProgress: 0,
    snapTimer: null,

    // 日历子状态
    calYear: 2013,
    calMonth: 11,
    calSelectedDay: 14,

    // 课程表子状态
    timetableDay: 4, // 1-5
    timetableMode: 'day', // day | week

    // 通讯子状态（微信风）
    chatData: loadJSON(STORAGE_KEY_CHAT, defaultChats),
    chatTab: 'chats', // chats | contacts
    chatMenuOpen: false,
    activeChatId: null,
    chatModal: null, // null | 'add_friend' | 'create_group'
    chatSending: false,
    chatSyncStatus: '',

    // 拖拽坐标持久化
    pos: loadJSON(STORAGE_KEY_POS, { fabX: null, fabY: null, winX: null, winY: null }),

    // 微博子状态
    weiboData: loadJSON(STORAGE_KEY_WEIBO, defaultWeibo),
    weiboLoading: false,
    weiboDraft: '',
    weiboCommentTarget: null,

    // 副 API 设置
    config: Object.assign({}, defaultConfig, loadJSON(STORAGE_KEY_CFG, {})),
    apiTestStatus: '',
  };

  // ==================== 3. 酒馆助手 & MVU 桥接层 ====================
  function getStatData() {
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const res = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (res && res.stat_data) return res.stat_data;
      }
      if (typeof getVariables === 'function') {
        const vars = getVariables({ type: 'chat' }) || getVariables();
        if (vars && vars.stat_data) return vars.stat_data;
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取 MVU 变量失败:', e);
    }
    return null;
  }

  function getCharRecord(name) {
    const sd = state.statData;
    if (!sd || !name) return null;
    if (sd[name] && typeof sd[name] === 'object') return sd[name];
    if (sd.其他角色 && sd.其他角色[name]) return sd.其他角色[name];
    return null;
  }

  function getOtherCharNames() {
    const others = state.statData?.其他角色;
    if (!others || typeof others !== 'object') return [];
    return Object.keys(others).filter(k => !k.startsWith('$'));
  }

  function parseGameTime() {
    const raw = String(state.statData?.世界?.当前时间 || '2013年11月14日 星期四 18:29');
    const y = Number((raw.match(/(\d{4})年/) || [])[1]) || 2013;
    const m = Number((raw.match(/(\d{1,2})月/) || [])[1]) || 11;
    const d = Number((raw.match(/(\d{1,2})日/) || [])[1]) || 14;
    const wMatch = raw.match(/星期([一二三四五六日天])/);
    const weekday = wMatch ? '星期' + wMatch[1] : '星期四';
    const tMatch = raw.match(/(\d{1,2}):(\d{2})/);
    const hour = tMatch ? Number(tMatch[1]) : 18;
    const minute = tMatch ? Number(tMatch[2]) : 29;
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const weekMap = { 星期日: 0, 星期天: 0, 星期一: 1, 星期二: 2, 星期三: 3, 星期四: 4, 星期五: 5, 星期六: 6 };
    const weekDayNum = weekMap[weekday] ?? 4;
    return { raw, year: y, month: m, day: d, weekday, weekDayNum, timeStr, hour, minute };
  }

  function getCurrentPeriod(parsed) {
    if (parsed.weekDayNum === 0 || parsed.weekDayNum === 6) return '休日';
    const total = parsed.hour * 60 + parsed.minute;
    if (total < 510) return '上学前';
    if (total < 520) return '晨会';
    if (total < 575) return '1限';
    if (total < 635) return '2限';
    if (total < 695) return '3限';
    if (total < 755) return '4限';
    if (total < 800) return '午休';
    if (total < 850) return '5限';
    if (total < 910) return '6限';
    if (total < 930) return '清扫时间';
    if (total < 945) return '放学班会';
    return '放学后';
  }

  // 兼容 Record 与 Array 的暗示格式化（适配你的新 Zod Schema）
  function normalizeShortHints(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map((item, idx) =>
        typeof item === 'object' && item !== null
          ? { key: `指令${idx + 1}`, content: item.具体内容 || '', end: item.结束时间 || '' }
          : { key: `指令${idx + 1}`, content: String(item), end: '' }
      );
    }
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => !k.startsWith('$'))
        .map(([k, v]) => {
          if (typeof v === 'object' && v !== null) {
            return { key: k, content: v.具体内容 || '', end: v.结束时间 || '' };
          }
          return { key: k, content: String(v || ''), end: '' };
        });
    }
    return [];
  }

  function normalizePermHints(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map((v, i) => ({ key: `印记${i + 1}`, content: String(v) }));
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => !k.startsWith('$'))
        .map(([k, v]) => ({ key: k, content: String(v || '') }));
    }
    return [];
  }

  // 清理 EJS 模板语法与变量标签（防止主 API 的 ST-Prompt-Template 编译报错，也避免废代码污染副 API）
  function sanitizePromptText(raw) {
    return String(raw ?? '')
      .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, '')
      .replace(/<status_bar>[\s\S]*?<\/status_bar>/gi, '')
      .replace(/<%[\s\S]*?%>/g, '')
      .replace(/<%|%>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // 读取最近正文楼层（用于通讯与微博上下文）
  async function getRecentStoryContext(limit = 8) {
    try {
      if (typeof getChatMessages === 'function') {
        const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : 0;
        const start = Math.max(0, lastId - limit + 1);
        const msgs = await getChatMessages(`${start}-${lastId}`);
        if (Array.isArray(msgs) && msgs.length) {
          return msgs
            .map(m => {
              const clean = sanitizePromptText(m.message || '');
              return `[${m.name || m.role}]: ${clean.slice(0, 600)}`;
            })
            .join('\n\n');
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取正文失败:', e);
    }
    return '（未读取到正文，请确保酒馆助手消息读取权限已开启）';
  }

  // 提取中文/英文检索词（供类脑记忆索引与自动生成世界书触发词）
  function extractKeywords(text, extra = []) {
    const stop = new Set([
      '什么', '怎么', '没有', '不是', '这个', '那个', '我们', '你们', '他们', '她们',
      '可以', '已经', '现在', '今天', '明天', '昨天', '一下', '一起', '还是', '因为',
      '所以', '但是', '如果', '知道', '觉得', '真的', '好像', '应该', '就是', '然后',
      '还有', '不过', '这样', '那样', '这里', '那里', '时候', '地方', '东西', '事情',
    ]);
    const tokens = new Set(extra.map(s => String(s || '').trim()).filter(Boolean));
    const clean = sanitizePromptText(text || '');
    // 提取连续中文词块中的 2-4 字片段及英文/数字词
    const zhBlocks = clean.match(/[\u4e00-\u9fa5]{2,}/g) || [];
    for (const blk of zhBlocks) {
      if (blk.length <= 4) {
        if (!stop.has(blk)) tokens.add(blk);
      } else {
        for (let i = 0; i <= blk.length - 2 && tokens.size < 28; i += 2) {
          const seg = blk.slice(i, i + 2);
          if (!stop.has(seg)) tokens.add(seg);
        }
      }
    }
    const enBlocks = clean.match(/[A-Za-z0-9_]{2,}/g) || [];
    for (const w of enBlocks) tokens.add(w);
    return Array.from(tokens).slice(0, 24);
  }

  // 生成「几年几月几日几点几分的聊天记录」标准时间戳条目名
  function buildChatMemoryTitle(sessionTitle) {
    const p = parseGameTime();
    const hh = String(p.hour).padStart(2, '0');
    const mm = String(p.minute).padStart(2, '0');
    const suffix = (state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    const base = `${p.year}年${p.month}月${p.day}日${hh}点${mm}分的${suffix}`;
    return sessionTitle ? `${base}（${sessionTitle}）` : base;
  }

  // 获取角色绑定的全部世界书条目（主世界书 + 附加世界书）
  async function loadAllCharLorebookEntries() {
    const all = [];
    try {
      const bookNames = new Set();
      if (typeof getCurrentCharPrimaryLorebook === 'function') {
        const primary = await getCurrentCharPrimaryLorebook();
        if (primary) bookNames.add(primary);
      }
      if (typeof getCharWorldbookNames === 'function') {
        const wb = await getCharWorldbookNames('current');
        if (wb?.primary) bookNames.add(wb.primary);
        if (Array.isArray(wb?.additional)) wb.additional.forEach(n => n && bookNames.add(n));
      }
      if (typeof getLorebookEntries !== 'function') return all;
      for (const bn of bookNames) {
        try {
          const entries = await getLorebookEntries(bn);
          if (Array.isArray(entries)) {
            entries.forEach(e => all.push({ bookName: bn, entry: e }));
          }
        } catch {}
      }
    } catch (e) {
      console.warn('[AndroidPhone] 加载世界书失败:', e);
    }
    return all;
  }

  // 解析蓝灯「纪要索引」条目中的 Markdown 表格（提取每条概要与 AMxxxx 编号）
  function parseAcuIndexTable(content) {
    const clean = sanitizePromptText(content || '');
    const items = [];
    const lines = clean.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^\|?[\s:-]+\|/.test(line)) continue;
      const codeMatch = line.match(/\b([A-Z]{1,4}\d{3,6})\b/);
      if (!codeMatch) continue;
      const code = codeMatch[1];
      const summary = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map(s => s.trim())
        .filter(s => s && s !== code)
        .join(' | ');
      if (summary) items.push({ code, summary });
    }
    return items;
  }

  // 两段式类脑纪要索引：读取蓝灯「纪要索引」→ 副 API 挑选最相关的 N 条 AMxxxx → 精准拉取对应绿灯纪要详情
  async function retrieveAcuSummaries({ members = [], queryText = '', storySnippet = '' } = {}) {
    const count = Math.max(0, Math.min(10, Number(state.config.acuIndexCount ?? 3)));
    if (count === 0) return { codes: [], text: '' };

    const rows = await loadAllCharLorebookEntries();
    if (!rows.length) return { codes: [], text: '' };

    const targetName = (state.config.acuIndexEntryName || 'TavernDB-ACU-CustomExport-纪要索引').trim();
    const indexRow = rows.find(
      ({ entry }) =>
        entry &&
        entry.enabled !== false &&
        (String(entry.comment || '').trim() === targetName ||
          String(entry.comment || '').includes(targetName) ||
          String(entry.comment || '').includes('纪要索引'))
    );
    if (!indexRow) return { codes: [], text: '' };

    const indexItems = parseAcuIndexTable(indexRow.entry.content || '');
    if (!indexItems.length) return { codes: [], text: '' };

    const validCodes = new Set(indexItems.map(x => x.code));
    let pickedCodes = [];

    // 1. 优先用副 API（或主 API）看蓝灯纪要概要表智能挑选最相关的 N 条编号
    if (state.config.acuUseSubApiIndex) {
      try {
        const indexText = indexItems.map(x => `${x.code}: ${x.summary}`).join('\n').slice(0, 9000);
        const sysPrompt = `你是记忆检索助手。下面是一份剧情纪要总索引（每行包含编号和一句话概要）。请根据当前对话对象与聊天内容，挑出最相关的最多 ${count} 条记忆编号。只输出编号，用英文逗号分隔（例如：AM0001, AM0005）。如果没有相关的，输出 NONE。不要输出任何其他解释。`;
        const usrPrompt = [
          `【当前聊天对象】${members.join('、') || '校园日常'}`,
          `【当前地点/时间】${state.statData?.世界?.当前地点 || ''} ${state.statData?.世界?.当前时间 || ''}`,
          `【当前发言/意图】${sanitizePromptText(queryText).slice(0, 400)}`,
          storySnippet ? `【最近剧情片段】${sanitizePromptText(storySnippet).slice(0, 400)}` : '',
          `【蓝灯纪要总索引】\n${indexText}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const raw = await callSubApi(sysPrompt, usrPrompt);
        const found = raw.match(/\b[A-Z]{1,4}\d{3,6}\b/g) || [];
        pickedCodes = Array.from(new Set(found.filter(c => validCodes.has(c)))).slice(0, count);
      } catch (e) {
        console.warn('[AndroidPhone] 副API纪要选号失败，回退本地关键词匹配:', e);
      }
    }

    // 2. 回退策略：若关闭副API选号或选号失败，按本地关键词对蓝灯概要打分挑 Top N
    if (!pickedCodes.length) {
      const kws = extractKeywords(`${queryText} ${storySnippet}`, [
        ...members,
        state.statData?.世界?.当前地点 || '',
      ]);
      const scored = indexItems
        .map(item => {
          let s = 0;
          for (const kw of kws) {
            if (item.summary.includes(kw)) s += members.includes(kw) ? 5 : 2;
          }
          return { ...item, s };
        })
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s);
      pickedCodes = scored.slice(0, count).map(x => x.code);
    }

    if (!pickedCodes.length) return { codes: [], text: '' };

    // 3. 按挑出的 AMxxxx 编号，精准拉取对应的绿灯纪要详情条目
    const detailBlocks = [];
    for (const code of pickedCodes) {
      const matched = rows.find(({ entry }) => {
        if (!entry || entry === indexRow.entry) return false;
        const keys = Array.isArray(entry.keys) ? entry.keys : [];
        if (keys.some(k => String(k || '').trim() === code)) return true;
        return String(entry.comment || '').includes(code);
      });
      if (matched) {
        const body = sanitizePromptText(matched.entry.content || '').slice(0, 1200);
        if (body) detailBlocks.push(`【纪要 ${code} · ${matched.entry.comment || '详情'}】\n${body}`);
      } else {
        const fallback = indexItems.find(x => x.code === code);
        if (fallback) detailBlocks.push(`【纪要概要 ${code}】\n${fallback.summary}`);
      }
    }

    return {
      codes: pickedCodes,
      text: detailBlocks.join('\n\n'),
    };
  }

  // 类脑记忆检索：同时索引「人物设定/背景」与「关联历史记忆/往期聊天记录」
  async function retrieveBrainMemories({ members = [], queryText = '', maxPersona = 5, maxMemories = 5 } = {}) {
    const rows = await loadAllCharLorebookEntries();
    if (!rows.length) return { personaCtx: '', memoryCtx: '', hitCount: 0 };

    const skipTitleRe = /(ejs|变量|格式|系统规则|提示词|模板|mvu|updatevariable|taverndb-acu-customexport)/i;
    const chatTitleRe = /聊天记录|通讯记录|微信记录/;
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const dateKey = `${parsed.year}年${parsed.month}月${parsed.day}日`;
    const shortDateKey = `${parsed.month}月${parsed.day}日`;

    const queryTokens = extractKeywords(queryText, [
      ...members,
      world.当前地点,
      world.当前章节,
      dateKey,
      shortDateKey,
    ]);

    const scoredPersona = [];
    const scoredMemories = [];

    for (const { entry } of rows) {
      if (!entry || entry.enabled === false) continue;
      const title = String(entry.comment || '');
      if (skipTitleRe.test(title)) continue;

      const keysStr = (entry.keys || []).join(' ');
      const cleanBody = sanitizePromptText(entry.content || '');
      if (!cleanBody) continue;

      let score = 0;
      const isChatMem = chatTitleRe.test(title);
      const isMemEntry = isChatMem || /记忆|回忆|日记|事件|经历|摘要/.test(title);

      for (const kw of queryTokens) {
        if (!kw) continue;
        const isMember = members.includes(kw);
        if (keysStr.includes(kw)) score += isMember ? 9 : 6;
        if (title.includes(kw)) score += isMember ? 8 : 5;
        if (cleanBody.includes(kw)) score += isMember ? 3 : 1.5;
      }

      // 与当前聊天对象直接相关的往期聊天记录给予额外记忆加权
      if (isChatMem && members.some(m => title.includes(m) || keysStr.includes(m))) {
        score += 5;
      }

      if (score <= 0) continue;

      const item = {
        score,
        title: title || (entry.keys || [])[0] || '设定',
        body: cleanBody.slice(0, isChatMem ? 700 : 800),
      };

      if (isMemEntry) scoredMemories.push(item);
      else scoredPersona.push(item);
    }

    scoredPersona.sort((a, b) => b.score - a.score);
    scoredMemories.sort((a, b) => b.score - a.score);

    const topPersona = scoredPersona.slice(0, maxPersona);
    const topMemories = scoredMemories.slice(0, maxMemories);

    return {
      personaCtx: topPersona.map(x => `【${x.title}】\n${x.body}`).join('\n\n'),
      memoryCtx: topMemories.map(x => `【${x.title}】\n${x.body}`).join('\n\n'),
      hitCount: topPersona.length + topMemories.length,
    };
  }

  // 兼容微博等调用的快捷接口
  async function getLorebookPersona(keywords = []) {
    const res = await retrieveBrainMemories({
      members: keywords,
      queryText: keywords.join(' '),
      maxPersona: 5,
      maxMemories: 3,
    });
    return [res.personaCtx, res.memoryCtx].filter(Boolean).join('\n\n');
  }

  // 保存通讯内容到角色主世界书：独立时间戳条目「几年几月几日几点几分的聊天记录（对象）」+ 绿灯关键词索引
  async function saveChatToLorebook(session, transcriptLine) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') {
        return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      }
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) {
        return { ok: false, msg: '当前角色卡未绑定主世界书' };
      }

      const sessionTitle = typeof session === 'string' ? session : session.name;
      const members = typeof session === 'object' && Array.isArray(session.members) ? session.members : [sessionTitle];
      const entryTitle = buildChatMemoryTitle(sessionTitle);
      const parsed = parseGameTime();
      const world = state.statData?.世界 || {};
      const dateStr = `${parsed.year}年${parsed.month}月${parsed.day}日`;
      const shortDateStr = `${parsed.month}月${parsed.day}日`;

      const autoKeys = extractKeywords(transcriptLine, [
        sessionTitle,
        ...members,
        dateStr,
        shortDateStr,
        world.当前地点 || '',
        '聊天记录',
        '微信',
      ]).slice(0, 16);

      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === entryTitle);
      const cleanTranscript = sanitizePromptText(transcriptLine);

      if (existing) {
        existing.content = `${existing.content || ''}\n${cleanTranscript}`;
        existing.keys = Array.from(new Set([...(existing.keys || []), ...autoKeys])).slice(0, 20);
        if (typeof setLorebookEntries === 'function') {
          await setLorebookEntries(bookName, [existing]);
        } else if (typeof replaceLorebookEntries === 'function') {
          await replaceLorebookEntries(bookName, entries);
        }
        return { ok: true, title: entryTitle, msg: `已更新「${entryTitle}」` };
      } else if (typeof createLorebookEntries === 'function') {
        const header = [
          `# ${entryTitle}`,
          `时间：${world.当前时间 || `${dateStr} ${parsed.timeStr}`}`,
          `地点：${world.当前地点 || '未知'}`,
          `参与人：我、${members.join('、')}`,
          '',
          cleanTranscript,
        ].join('\n');

        await createLorebookEntries(bookName, [
          {
            comment: entryTitle,
            keys: autoKeys,
            content: header,
            enabled: true,
            strategy: { type: 'selective' },
          },
        ]);
        return { ok: true, title: entryTitle, msg: `已新建「${entryTitle}」` };
      }
      return { ok: false, msg: '当前酒馆助手版本不支持写入世界书条目' };
    } catch (e) {
      console.error('[AndroidPhone] 写入世界书失败:', e);
      return { ok: false, msg: '写入世界书异常: ' + e.message };
    }
  }

  // ==================== 4. 副 API 请求层（含酒馆主 API 回退） ====================
  async function callSubApi(systemPrompt, userPrompt) {
    const { apiBaseUrl, apiKey, model, temperature } = state.config;

    // 优先使用用户配置的 OpenAI 兼容副 API
    if (apiBaseUrl && apiKey && model) {
      const endpoint = apiBaseUrl.replace(/\/+$/, '') + '/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: Number(temperature) || 0.85,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`副API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('副API 返回内容为空');
      return text.trim();
    }

    // 若未填副 API Key，尝试回退到酒馆助手内置 generateRaw（发送前再次清洗 EJS 标签，彻底杜绝编译报错）
    if (typeof generateRaw === 'function') {
      const res = await generateRaw({
        ordered_prompts: [
          { role: 'system', content: sanitizePromptText(systemPrompt) },
          { role: 'user', content: sanitizePromptText(userPrompt) },
        ],
      });
      return String(res || '').trim();
    }

    throw new Error('请先在「API设置」中填写副 API 地址、Key 与模型名');
  }

  // ==================== 5. 业务逻辑（通讯 & 微博） ====================
  function ensureDynamicContacts() {
    const others = getOtherCharNames();
    let changed = false;
    for (const name of others) {
      const id = 'char_' + name;
      if (!state.chatData.contacts.some(c => c.id === id)) {
        state.chatData.contacts.push({
          id,
          type: 'single',
          name,
          members: [name],
          bio: '剧情中登场的角色',
          messages: [],
        });
        changed = true;
      }
    }
    if (changed) saveJSON(STORAGE_KEY_CHAT, state.chatData);
  }

  async function sendChatMessage(chatId, text) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    if (!session || !text.trim() || state.chatSending) return;

    const parsed = parseGameTime();
    session.messages.push({
      sender: '我',
      isMe: true,
      text: text.trim(),
      time: parsed.timeStr,
    });
    saveJSON(STORAGE_KEY_CHAT, state.chatData);
    state.chatSending = true;
    state.chatSyncStatus = '对方正在输入...';
    render();

    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const recentSnippet = session.messages
        .slice(-3)
        .map(m => m.text)
        .join(' ');
      state.chatSyncStatus = '正在检索类脑纪要与记忆...';
      render();

      const [brain, acu] = await Promise.all([
        retrieveBrainMemories({
          members: session.members,
          queryText: `${text} ${recentSnippet}`,
          maxPersona: 5,
          maxMemories: 4,
        }),
        retrieveAcuSummaries({
          members: session.members,
          queryText: `${text} ${recentSnippet}`,
          storySnippet: storyCtx.slice(-500),
        }),
      ]);

      state.chatSyncStatus = acu.codes.length
        ? `已调取纪要 [${acu.codes.join(', ')}]，对方正在输入...`
        : '对方正在输入...';
      render();

      // 汇总参与角色当前 MVU 数值状态
      const memberStates = session.members
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return `【${name}】${session.bio || '普通联系人'}`;
          const shortH = normalizeShortHints(rec.短期暗示)
            .map(h => `${h.key}:${h.content}(至${h.end || '未知'})`)
            .join('；');
          const permH = normalizePermHints(rec.永久暗示)
            .map(h => `${h.key}:${h.content}`)
            .join('；');
          return `【${name}】好感度:${rec.好感度 ?? 0} 催眠度:${rec.催眠度 ?? 0} 催眠深度:${rec.催眠深度 ?? 0} 当前状态:${rec.当前状态 || '正常'} 短期暗示:${shortH || '无'} 永久暗示:${permH || '无'}`;
        })
        .join('\n');

      const recentChat = session.messages
        .slice(-10)
        .map(m => `${m.sender}: ${m.text}`)
        .join('\n');

      const isGroup = session.type === 'group';
      const systemPrompt = isGroup
        ? `你正在扮演手机群聊「${session.name}」里的角色们（成员：${session.members.join('、')}）。请结合人设、当前数值状态与最近正文剧情，以自然真实的手机聊天口吻回复。严格按每行「角色名：消息内容」的格式输出 1 到 3 条回复，不要输出旁白或多余解释。`
        : `你正在扮演「${session.name}」在手机聊天软件中与用户私聊。请严格贴合人设、当前好感度/催眠深度/暗示与最近正文剧情，用自然的手机聊天短句回复，不要输出动作描写或多余前后缀。`;

      const userPrompt = [
        `【当前世界】时间：${state.statData?.世界?.当前时间 || '未知'}；地点：${state.statData?.世界?.当前地点 || '未知'}；章节：${state.statData?.世界?.当前章节 || '第1章'}`,
        `【角色状态】\n${memberStates}`,
        brain.personaCtx ? `【世界书人设与背景】\n${brain.personaCtx}` : '',
        acu.text ? `【蓝灯→绿灯精确索引纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.memoryCtx ? `【往期微信聊天记录与关联记忆】\n${brain.memoryCtx}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【本次微信聊天上下文】\n${recentChat}`,
        `请结合人设、索引到的历史记忆与最近剧情，回复用户的最后一条消息。`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const replyRaw = await callSubApi(systemPrompt, userPrompt);
      const replyLines = [];

      if (isGroup) {
        const lines = replyRaw.split('\n').map(s => s.trim()).filter(Boolean);
        for (const line of lines) {
          const match = line.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
          const sender = match ? match[1].trim() : session.members[0];
          const content = match ? match[2].trim() : line;
          session.messages.push({ sender, isMe: false, text: content, time: parsed.timeStr });
          replyLines.push(`${sender}: ${content}`);
        }
      } else {
        session.messages.push({ sender: session.name, isMe: false, text: replyRaw, time: parsed.timeStr });
        replyLines.push(`${session.name}: ${replyRaw}`);
      }

      saveJSON(STORAGE_KEY_CHAT, state.chatData);

      const idxTip = acu.codes.length ? `已索引纪要 ${acu.codes.join(',')}` : (brain.hitCount > 0 ? `已索引 ${brain.hitCount} 条记忆` : '已关联正文');
      if (state.config.autoSaveLorebook) {
        const transcript = `我: ${text.trim()}\n${replyLines.join('\n')}`;
        const syncRes = await saveChatToLorebook(session, transcript);
        state.chatSyncStatus = syncRes.ok
          ? `✓ ${idxTip} · ${syncRes.msg}`
          : `⚠ ${idxTip} · ${syncRes.msg}`;
      } else {
        state.chatSyncStatus = `✓ ${idxTip}`;
      }
    } catch (e) {
      state.chatSyncStatus = `❌ ${e.message}`;
    } finally {
      state.chatSending = false;
      render();
    }
  }

  async function generateWeiboFeed() {
    if (state.weiboLoading) return;
    state.weiboLoading = true;
    render();

    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const [loreCtx, acu] = await Promise.all([
        getLorebookPersona(FIXED_CHAR_NAMES),
        retrieveAcuSummaries({
          members: FIXED_CHAR_NAMES,
          queryText: '校园日常 近期事件 八卦',
          storySnippet: storyCtx.slice(-600),
        }),
      ]);
      const parsed = parseGameTime();

      const systemPrompt = `你是校园微博/论坛内容生成器。请根据当前世界时间、人设与最新正文剧情，生成 3 条贴合校园日常与剧情氛围的微博/匿名论坛帖子（可包含角色本人发帖、小跟班八卦或匿名墙吃瓜）。
必须严格输出合法 JSON 数组（不要加 markdown 代码块或多余说明），格式如下：
[
  {
    "author": "发帖人昵称或角色名",
    "tag": "校园匿名墙/学生会动态/日常吐槽等",
    "time": "HH:MM",
    "content": "帖子正文",
    "likes": 18,
    "comments": [
      { "author": "评论人", "content": "评论内容" }
    ]
  }
]`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}`,
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书参考】\n${loreCtx.slice(0, 1500)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `请生成 3 条新的校园微博动态。`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const raw = await callSubApi(systemPrompt, userPrompt);
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('返回内容不是有效的 JSON 数组');
      const items = JSON.parse(jsonMatch[0]);

      if (Array.isArray(items) && items.length) {
        const mapped = items.map((p, idx) => ({
          id: `wb_${Date.now()}_${idx}`,
          author: String(p.author || '匿名同学'),
          tag: String(p.tag || '校园热议'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 30 + 3),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map(c => ({ author: String(c.author || '路人'), content: String(c.content || '') }))
            : [],
        }));
        state.weiboData.posts = [...mapped, ...state.weiboData.posts].slice(0, 30);
        saveJSON(STORAGE_KEY_WEIBO, state.weiboData);
      }
    } catch (e) {
      alert('生成微博失败：' + e.message);
    } finally {
      state.weiboLoading = false;
      render();
    }
  }

  // ==================== 6. Shadow DOM 挂载与极简安卓 / 微信样式 ====================
  const host = parentDoc.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999;';
  parentDoc.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  // 精致矢量 SVG 图标集（告别 Emoji 图标）
  const ICONS = {
    signal: `<svg width="14" height="11" viewBox="0 0 16 12" fill="currentColor"><rect x="0" y="8" width="2.5" height="4" rx="0.8"/><rect x="4.2" y="5.5" width="2.5" height="6.5" rx="0.8"/><rect x="8.4" y="3" width="2.5" height="9" rx="0.8"/><rect x="12.6" y="0.5" width="2.5" height="11.5" rx="0.8"/></svg>`,
    wifi: `<svg width="14" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.2 9.2 0 0 1 13 0"/><path d="M4.2 7a5.4 5.4 0 0 1 7.6 0"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    battery: `<svg width="20" height="11" viewBox="0 0 24 12" fill="none"><rect x="0.8" y="1" width="19.4" height="10" rx="2.6" stroke="currentColor" stroke-width="1.3" opacity="0.85"/><rect x="2.6" y="2.8" width="14.2" height="6.4" rx="1.2" fill="currentColor"/><path d="M21.8 4.2v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/></svg>`,
    calendar: `<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/><circle cx="8.5" cy="14.5" r="1" fill="#18181b" stroke="none"/><circle cx="12" cy="14.5" r="1" fill="#18181b" stroke="none"/><circle cx="15.5" cy="14.5" r="1" fill="#18181b" stroke="none"/></svg>`,
    characters: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2" fill="#fff" stroke="none"/></svg>`,
    timetable: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 9v11M15 9v11"/></svg>`,
    wechat: `<svg width="29" height="29" viewBox="0 0 24 24" fill="#fff"><path d="M9.2 4.5C5.2 4.5 2 7.2 2 10.6c0 1.9 1 3.6 2.6 4.7l-.7 2.2 2.4-1.2c.9.2 1.9.4 2.9.4.3 0 .6 0 .9-.1-.2-.6-.3-1.2-.3-1.9 0-3.2 2.9-5.8 6.6-5.8.3 0 .7 0 1 .1C16.6 6.4 13.2 4.5 9.2 4.5zm-2.4 5a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4.8 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/><path d="M16.4 10c-3.1 0-5.6 2.1-5.6 4.8s2.5 4.8 5.6 4.8c.7 0 1.4-.1 2.1-.3l1.9 1-.5-1.8c1.3-.9 2.1-2.2 2.1-3.7 0-2.7-2.5-4.8-5.6-4.8zm-1.8 4.1a.85.85 0 1 1 0-1.7.85.85 0 0 1 0 1.7zm3.6 0a.85.85 0 1 1 0-1.7.85.85 0 0 1 0 1.7z"/></svg>`,
    weibo: `<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M2.5 12h19"/><path d="M12 3a13.5 13.5 0 0 1 3.6 9 13.5 13.5 0 0 1-3.6 9 13.5 13.5 0 0 1-3.6-9A13.5 13.5 0 0 1 12 3z"/></svg>`,
    settings: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    phoneFab: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`,
    back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    plusCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    wxTabChat: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.8 3 2.5 6.6 2.5 11c0 2.3 1.2 4.4 3.1 5.9l-.9 2.9 3.1-1.5c1.3.4 2.7.7 4.2.7 5.2 0 9.5-3.6 9.5-8S17.2 3 12 3z"/></svg>`,
    wxTabContacts: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  };

  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    :host { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif; color: #f4f2f8; }

    /* 可拖动悬浮胶囊（左侧专用拖动手柄 + 右侧稳定点击展开，绝不误触） */
    .fab-wrap {
      pointer-events: auto;
      position: fixed;
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: linear-gradient(135deg, rgba(22, 24, 52, 0.94), rgba(62, 18, 96, 0.94));
      color: #fff;
      user-select: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(14px);
      overflow: hidden;
    }
    .fab-drag-handle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 8px 10px 12px;
      color: rgba(255, 255, 255, 0.58);
      cursor: grab;
      touch-action: none;
      font-size: 13px;
      line-height: 1;
      border-right: 1px solid rgba(255, 255, 255, 0.12);
    }
    .fab-drag-handle:active { cursor: grabbing; color: #fff; background: rgba(255, 255, 255, 0.08); }
    .fab-open-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 10px 14px 10px 11px;
      background: transparent;
      border: none;
      color: #fff;
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0.3px;
      cursor: pointer;
    }
    .fab-open-btn:active { background: rgba(255, 255, 255, 0.12); }
    .fab-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; }

    /* 可自由拖动的手机悬浮窗（不强制锁死全屏） */
    .phone-window {
      pointer-events: auto;
      position: fixed;
      width: 368px;
      max-width: calc(100vw - 16px);
      height: 720px;
      max-height: calc(100vh - 24px);
      border-radius: 38px;
      padding: 8px;
      background: linear-gradient(160deg, #272c3f, #11131d);
      box-shadow: 0 26px 68px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.15);
      display: flex;
      flex-direction: column;
      user-select: none;
    }
    .android-screen {
      flex: 1;
      min-height: 0;
      border-radius: 31px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
      background: linear-gradient(180deg, #131830 0%, #1c1542 36%, #3c0e62 72%, #11061c 100%);
    }
    .android-screen.light-mode {
      background: #EDEDED;
      color: #191919;
    }

    /* 极简状态栏（也是手机窗口拖拽手柄） */
    .sys-bar {
      height: 36px;
      padding: 0 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12.5px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.92);
      flex-shrink: 0;
      cursor: grab;
      touch-action: none;
      position: relative;
      z-index: 5;
    }
    .sys-bar:active { cursor: grabbing; }
    .android-screen.light-mode .sys-bar {
      background: #EDEDED;
      color: #191919;
    }
    .sys-drag-hint {
      position: absolute;
      left: 50%;
      top: 7px;
      transform: translateX(-50%);
      width: 34px;
      height: 3.5px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.22);
      pointer-events: none;
    }
    .android-screen.light-mode .sys-drag-hint {
      background: rgba(0, 0, 0, 0.16);
    }
    .sys-icons { display: flex; align-items: center; gap: 6px; }
    .close-phone-btn {
      margin-left: 4px;
      background: rgba(255, 255, 255, 0.14);
      border: none;
      color: inherit;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      font-size: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;
    }
    .close-phone-btn:hover { background: rgba(255, 255, 255, 0.28); }
    .android-screen.light-mode .close-phone-btn { background: rgba(0, 0, 0, 0.08); }
    .android-screen.light-mode .close-phone-btn:hover { background: rgba(0, 0, 0, 0.16); }

    /* 内容视口 */
    .screen-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 12px 18px 18px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 255, 255, 0.22) transparent;
      user-select: text;
    }
    .screen-body.wechat-mode {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      background: #EDEDED;
      color: #191919;
    }

    /* 现代极简底部手势横条 */
    .gesture-bar {
      height: 22px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      background: transparent;
    }
    .android-screen.light-mode .gesture-bar { background: #F7F7F7; }
    .gesture-pill {
      width: 112px;
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.48);
      transition: background 0.15s, width 0.15s;
    }
    .gesture-bar:hover .gesture-pill { background: rgba(255, 255, 255, 0.85); width: 124px; }
    .android-screen.light-mode .gesture-pill { background: rgba(0, 0, 0, 0.28); }

    /* ── 主页（复刻图3清爽无框质感） ── */
    .home-hero {
      padding: 20px 6px 28px;
    }
    .hero-clock {
      font-size: 62px;
      font-weight: 200;
      letter-spacing: -1.5px;
      line-height: 1;
      color: rgba(255, 255, 255, 0.96);
    }
    .hero-date {
      margin-top: 8px;
      font-size: 16px;
      font-weight: 400;
      color: rgba(255, 255, 255, 0.86);
      letter-spacing: 0.4px;
    }
    .hero-meta {
      margin-top: 8px;
      font-size: 12px;
      color: rgba(226, 218, 245, 0.65);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .hero-sep { opacity: 0.45; }
    .hero-event {
      margin-top: 6px;
      display: inline-block;
      font-size: 11.5px;
      color: rgba(255, 223, 145, 0.88);
    }

    .app-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 22px 10px;
      padding: 4px 2px;
    }
    .app-tile {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      cursor: pointer;
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.92);
      padding: 0;
    }
    .app-icon {
      width: 54px;
      height: 54px;
      border-radius: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.25);
      transition: transform 0.16s ease, filter 0.16s ease;
    }
    .app-tile:hover .app-icon { transform: scale(1.06); }
    .app-tile:active .app-icon { transform: scale(0.95); filter: brightness(0.9); }
    .app-name {
      font-size: 11.5px;
      font-weight: 400;
      letter-spacing: 0.2px;
      color: rgba(255, 255, 255, 0.9);
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
      white-space: nowrap;
    }

    .ic-cal { background: #ffffff; box-shadow: 0 8px 18px rgba(0, 0, 0, 0.32); }
    .ic-char { background: linear-gradient(135deg, #d91c9c, #7e22ce); }
    .ic-table { background: linear-gradient(135deg, #10b981, #059669); }
    .ic-chat { background: linear-gradient(135deg, #09ce66, #06ad56); }
    .ic-weibo { background: linear-gradient(135deg, #ff5858, #e11d48); }
    .ic-set { background: linear-gradient(135deg, #64748b, #475569); }

    /* ── 通用暗色 App 顶栏与卡片 ── */
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .app-head-left { display: flex; align-items: center; gap: 6px; }
    .icon-back-btn {
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.85);
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .icon-back-btn:hover { background: rgba(255, 255, 255, 0.1); }
    .app-title { font-size: 16px; font-weight: 600; letter-spacing: 0.3px; }
    .btn-sm {
      padding: 5px 11px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background 0.15s;
    }
    .btn-sm:hover { background: rgba(255, 255, 255, 0.2); }
    .btn-sm:disabled { opacity: 0.45; cursor: not-allowed; }
    .pill-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: rgba(255, 223, 133, 0.18);
      color: #ffdf85;
      border: 1px solid rgba(255, 223, 133, 0.3);
    }
    .card {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 14px;
      padding: 13px;
      margin-bottom: 10px;
    }

    /* ── 人物状态 App ── */
    .seg-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: rgba(0, 0, 0, 0.3);
      padding: 4px;
      border-radius: 11px;
      margin-bottom: 12px;
    }
    .seg-btn {
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.65);
      padding: 7px 4px;
      border-radius: 8px;
      font-size: 12px;
      cursor: pointer;
    }
    .seg-btn.active {
      background: rgba(255, 255, 255, 0.16);
      color: #fff;
      font-weight: 600;
    }
    .char-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 12px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      margin-bottom: 8px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .char-card:hover { background: rgba(255, 255, 255, 0.12); }
    .avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 16px;
      color: #fff;
      flex-shrink: 0;
    }
    .char-meta { flex: 1; min-width: 0; }
    .char-name-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 600; }
    .char-sub { font-size: 11.5px; color: rgba(255, 255, 255, 0.65); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-bars { display: flex; gap: 8px; margin-top: 5px; font-size: 10.5px; color: #ffdf85; }
    .prog-track { height: 7px; border-radius: 99px; background: rgba(0, 0, 0, 0.45); overflow: hidden; margin-top: 4px; }
    .prog-favor { height: 100%; background: linear-gradient(90deg, #d99b1e, #ffdf85); }
    .prog-hypno { height: 100%; background: linear-gradient(90deg, #8b3dff, #e0aaff); }
    .sub-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 10px 0; }
    .sub-tab {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid transparent;
      color: rgba(255, 255, 255, 0.68);
      padding: 6px 2px;
      border-radius: 8px;
      font-size: 11.5px;
      cursor: pointer;
    }
    .sub-tab.active { color: #ffdf85; border-color: rgba(255, 223, 133, 0.4); background: rgba(255, 255, 255, 0.14); }
    /* ── 掀衣服 / 掀裙子 互动小游戏 ── */
    .garment-mode-bar {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
      margin-bottom: 10px;
    }
    .garment-mode-btn {
      padding: 7px 8px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: rgba(255, 255, 255, 0.72);
      font-size: 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .garment-mode-btn.active {
      background: rgba(236, 72, 153, 0.22);
      border-color: rgba(244, 114, 182, 0.6);
      color: #fbcfe8;
      font-weight: 600;
    }
    .garment-stage {
      position: relative;
      height: 196px;
      border-radius: 16px;
      overflow: hidden;
      background: radial-gradient(circle at 50% 65%, #3a1236 0%, #19091f 68%, #100614 100%);
      border: 1px solid rgba(244, 114, 182, 0.28);
      user-select: none;
      touch-action: none;
    }
    .garment-secret {
      position: absolute;
      inset: 0;
      padding: 18px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 8px;
    }
    .garment-secret-label {
      font-size: 11px;
      letter-spacing: 1px;
      color: rgba(244, 114, 182, 0.8);
      padding: 2px 10px;
      border-radius: 99px;
      background: rgba(244, 114, 182, 0.14);
      border: 1px solid rgba(244, 114, 182, 0.3);
    }
    .garment-secret-val {
      font-size: 14px;
      line-height: 1.6;
      color: #fce7f3;
      font-weight: 500;
      max-height: 108px;
      overflow-y: auto;
    }
    .garment-secret-val.sealed {
      color: rgba(255, 255, 255, 0.55);
      font-size: 13px;
    }
    .garment-curtain {
      position: absolute;
      inset: 0;
      cursor: grab;
      touch-action: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      padding-bottom: 14px;
      will-change: transform;
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.55);
    }
    .garment-curtain:active { cursor: grabbing; }
    .garment-curtain.snapping {
      transition: transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .garment-curtain.skirt-fabric {
      background:
        repeating-linear-gradient(
          90deg,
          rgba(255, 255, 255, 0.94) 0px,
          rgba(241, 238, 248, 0.96) 14px,
          rgba(205, 198, 222, 0.95) 18px,
          rgba(248, 246, 252, 0.96) 22px
        );
      color: #3b2454;
      border-bottom: 4px solid #6b3fa0;
    }
    .garment-curtain.shirt-fabric {
      background:
        linear-gradient(180deg, #3c2647 0%, #2d1b36 45%, #f5f3f7 45%, #e8e4ee 100%);
      color: #2d1b36;
      border-bottom: 4px solid #d49fff;
    }
    .garment-collar-detail {
      position: absolute;
      top: 16px;
      width: 44px;
      height: 54px;
      background: linear-gradient(180deg, #f59e0b, #d97706);
      clip-path: polygon(25% 0%, 75% 0%, 100% 78%, 50% 100%, 0% 78%);
      opacity: 0.9;
      pointer-events: none;
    }
    .garment-waist-band {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 20px;
      background: linear-gradient(90deg, #4b2569, #6b3fa0, #4b2569);
      pointer-events: none;
    }
    .garment-pull-pill {
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(24, 14, 38, 0.82);
      color: #fff;
      font-size: 12px;
      font-weight: 500;
      letter-spacing: 0.4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
      pointer-events: none;
    }
    .garment-toast {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(20, 8, 30, 0.85);
      border: 1px solid rgba(244, 114, 182, 0.45);
      color: #fbcfe8;
      font-size: 11.5px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.18s;
      z-index: 6;
    }
    .garment-toast.show { opacity: 1; }
    .garment-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 10px;
      font-size: 11.5px;
      color: rgba(255, 255, 255, 0.68);
    }

    /* ── 日历 & 课程表 ── */
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center; }
    .cal-cell {
      padding: 6px 2px;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.05);
      font-size: 12px;
      cursor: pointer;
      min-height: 38px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .cal-cell.today { background: #2563eb; color: #fff; font-weight: 700; }
    .cal-cell.selected { outline: 1.5px solid #ffdf85; }
    .cal-dot { width: 4px; height: 4px; border-radius: 50%; background: #ffdf85; margin-top: 2px; }
    .tt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 12px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.06);
      margin-bottom: 7px;
      font-size: 12.5px;
    }
    .tt-row.current { background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.55); color: #a7f3d0; }

    /* ── 通用输入控件（暗色 App） ── */
    .input-row { display: flex; gap: 8px; margin-top: 8px; align-items: center; }
    .text-input {
      flex: 1;
      min-width: 0;
      width: 100%;
      padding: 8px 11px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(10, 10, 20, 0.55);
      color: #fff;
      font-size: 12.5px;
      outline: none;
    }
    .field-label { display: block; font-size: 11.5px; color: rgba(255, 255, 255, 0.7); margin: 9px 0 4px; }

    /* ── 微博 App ── */
    .wb-post { background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 14px; padding: 12px; margin-bottom: 10px; }
    .wb-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; margin-bottom: 6px; }
    .wb-content { font-size: 13px; line-height: 1.55; color: rgba(255, 255, 255, 0.92); margin-bottom: 8px; }
    .wb-actions { display: flex; gap: 16px; font-size: 11.5px; color: rgba(255, 255, 255, 0.65); }
    .wb-action-btn { background: transparent; border: none; color: inherit; cursor: pointer; font-size: 11.5px; }
    .wb-comments { margin-top: 8px; padding-top: 7px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11.5px; color: rgba(255, 255, 255, 0.82); display: flex; flex-direction: column; gap: 4px; }

    /* ==================== 微信高还原度样式 ==================== */
    .wx-app {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      background: #EDEDED;
      color: #191919;
      position: relative;
    }
    .wx-header {
      height: 44px;
      padding: 0 12px;
      background: #EDEDED;
      border-bottom: 1px solid #DFDFDF;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
      position: relative;
      z-index: 10;
    }
    .wx-header-title {
      font-size: 16px;
      font-weight: 600;
      color: #191919;
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      max-width: 62%;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wx-icon-btn {
      background: transparent;
      border: none;
      color: #191919;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .wx-icon-btn:hover { background: rgba(0, 0, 0, 0.06); }

    /* 微信右上角 + 号黑色气泡菜单 */
    .wx-popover {
      position: absolute;
      top: 42px;
      right: 10px;
      width: 136px;
      background: #4C4C4C;
      border-radius: 6px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      z-index: 25;
      overflow: hidden;
    }
    .wx-popover-item {
      width: 100%;
      padding: 11px 14px;
      background: transparent;
      border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      color: #fff;
      font-size: 13.5px;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .wx-popover-item:last-child { border-bottom: none; }
    .wx-popover-item:hover { background: rgba(255, 255, 255, 0.08); }

    /* 微信列表容器 */
    .wx-scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      background: #FFFFFF;
      scrollbar-width: thin;
      scrollbar-color: rgba(0, 0, 0, 0.18) transparent;
    }
    .wx-scroll-gray {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      background: #EDEDED;
      scrollbar-width: thin;
      scrollbar-color: rgba(0, 0, 0, 0.18) transparent;
    }

    /* 微信会话行 */
    .wx-row {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 10px 14px;
      background: #FFFFFF;
      cursor: pointer;
      position: relative;
    }
    .wx-row:hover { background: #F5F5F5; }
    .wx-row::after {
      content: '';
      position: absolute;
      left: 69px;
      right: 0;
      bottom: 0;
      height: 1px;
      background: #ECECEC;
    }
    .wx-avatar {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 17px;
      font-weight: 600;
      color: #fff;
      flex-shrink: 0;
      overflow: hidden;
    }
    .wx-avatar-sm {
      width: 38px;
      height: 38px;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      font-weight: 600;
      color: #fff;
      flex-shrink: 0;
    }
    .wx-group-grid {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      background: #DDDEE0;
      padding: 2px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 2px;
      flex-shrink: 0;
    }
    .wx-group-cell {
      border-radius: 2px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 600;
      color: #fff;
    }
    .wx-row-main { flex: 1; min-width: 0; }
    .wx-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .wx-row-name { font-size: 15px; font-weight: 500; color: #191919; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-row-time { font-size: 11px; color: #B2B2B2; flex-shrink: 0; }
    .wx-row-sub { font-size: 12.5px; color: #9A9A9A; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* 微信通讯录分组条 */
    .wx-sec-title {
      padding: 5px 14px;
      font-size: 11.5px;
      color: #888;
      background: #EDEDED;
    }

    /* 微信聊天室消息区 */
    .wx-msg-area {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 12px 12px 14px;
      background: #EDEDED;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .wx-time-chip {
      align-self: center;
      font-size: 11px;
      color: #9A9A9A;
      background: rgba(0, 0, 0, 0.05);
      padding: 2px 8px;
      border-radius: 4px;
    }
    .wx-msg-row {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      max-width: 100%;
    }
    .wx-msg-row.me { flex-direction: row-reverse; }
    .wx-msg-col { display: flex; flex-direction: column; max-width: 72%; }
    .wx-msg-row.me .wx-msg-col { align-items: flex-end; }
    .wx-sender-name { font-size: 11px; color: #888; margin-bottom: 3px; padding-left: 2px; }
    .wx-bubble {
      position: relative;
      padding: 9px 12px;
      border-radius: 6px;
      font-size: 14px;
      line-height: 1.5;
      color: #191919;
      word-break: break-word;
      white-space: pre-wrap;
    }
    .wx-bubble.other {
      background: #FFFFFF;
      border: 1px solid #E5E5E5;
    }
    .wx-bubble.other::before {
      content: '';
      position: absolute;
      left: -6px;
      top: 12px;
      border-width: 5px 6px 5px 0;
      border-style: solid;
      border-color: transparent #FFFFFF transparent transparent;
    }
    .wx-bubble.me {
      background: #95EC69;
    }
    .wx-bubble.me::after {
      content: '';
      position: absolute;
      right: -6px;
      top: 12px;
      border-width: 5px 0 5px 6px;
      border-style: solid;
      border-color: transparent transparent transparent #95EC69;
    }
    .wx-sync-tip {
      text-align: center;
      font-size: 11px;
      color: #07C160;
      padding: 4px 10px;
      background: #EDEDED;
      flex-shrink: 0;
    }

    /* 微信底部输入栏（严格吸底） */
    .wx-input-bar {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      background: #F7F7F7;
      border-top: 1px solid #DFDFDF;
    }
    .wx-input {
      flex: 1;
      min-width: 0;
      height: 36px;
      padding: 0 11px;
      border-radius: 6px;
      border: 1px solid #E4E4E4;
      background: #FFFFFF;
      color: #191919;
      font-size: 14px;
      outline: none;
    }
    .wx-input:focus { border-color: #07C160; }
    .wx-send-btn {
      height: 36px;
      padding: 0 14px;
      border-radius: 6px;
      border: none;
      background: #07C160;
      color: #FFFFFF;
      font-size: 13.5px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;
      cursor: pointer;
    }
    .wx-send-btn:hover { background: #06AD56; }
    .wx-send-btn:disabled { background: #A7E3C3; cursor: not-allowed; }

    /* 微信底部 Tab 栏 */
    .wx-tabbar {
      height: 52px;
      flex-shrink: 0;
      background: #F7F7F7;
      border-top: 1px solid #E2E2E2;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
    }
    .wx-tab {
      background: transparent;
      border: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      font-size: 10.5px;
      color: #555;
      cursor: pointer;
    }
    .wx-tab.active { color: #07C160; font-weight: 500; }

    /* 微信表单弹窗页 */
    .wx-form-box { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .wx-form-card { background: #FFFFFF; border-radius: 8px; padding: 12px 14px; border: 1px solid #E5E5E5; }
    .wx-form-label { display: block; font-size: 12px; color: #666; margin-bottom: 5px; }
    .wx-form-input {
      width: 100%;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid #DCDCDC;
      background: #FAFAFA;
      color: #191919;
      font-size: 13.5px;
      outline: none;
    }
    .wx-form-input:focus { border-color: #07C160; background: #fff; }
    .wx-primary-btn {
      width: 100%;
      padding: 10px;
      border-radius: 6px;
      border: none;
      background: #07C160;
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .wx-primary-btn:hover { background: #06AD56; }
  `;

  const styleEl = parentDoc.createElement('style');
  styleEl.textContent = CSS;
  shadow.appendChild(styleEl);

  const rootEl = parentDoc.createElement('div');
  shadow.appendChild(rootEl);

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getDepthStage(depth) {
    const d = Number(depth) || 0;
    if (d <= 20) return { label: '清醒', color: '#94a3b8' };
    if (d <= 50) return { label: '浅层', color: '#38bdf8' };
    if (d <= 100) return { label: '中度', color: '#c084fc' };
    return { label: '深度', color: '#f472b6' };
  }

  function getCharColor(name) {
    for (const g of CHAR_GROUPS) {
      const m = g.members.find(item => item.name === name);
      if (m) return m.color;
    }
    const palette = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
    let h = 0;
    for (const ch of String(name || 'A')) h = (h * 31 + ch.charCodeAt(0)) % palette.length;
    return palette[h];
  }

  function renderWxAvatar(session, small = false) {
    if (session.type === 'group') {
      const members = (session.members || []).slice(0, 4);
      const cells = members
        .map(m => `<div class="wx-group-cell" style="background:${getCharColor(m)};">${esc(m[0] || '友')}</div>`)
        .join('');
      return `<div class="wx-group-grid">${cells}</div>`;
    }
    const cls = small ? 'wx-avatar-sm' : 'wx-avatar';
    return `<div class="${cls}" style="background:${getCharColor(session.name)};">${esc(session.name[0] || '聊')}</div>`;
  }

  // ==================== 7. 各应用页面渲染 ====================
  function renderHome(parsed) {
    const world = state.statData?.世界 || {};
    const period = getCurrentPeriod(parsed);
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`];

    return `
      <div class="home-hero">
        <div class="hero-clock">${esc(parsed.timeStr)}</div>
        <div class="hero-date">${parsed.month}月${parsed.day}日 ${esc(parsed.weekday)}</div>
        <div class="hero-meta">
          <span>${esc(world.当前章节 || '第1章')}</span>
          <span class="hero-sep">·</span>
          <span>${esc(world.当前地点 || '图书馆')}</span>
          <span class="hero-sep">·</span>
          <span>${esc(period)}</span>
          <span class="hero-sep">·</span>
          <span>${esc(world.游戏模式 || '自由模式')}</span>
        </div>
        ${eventToday ? `<div class="hero-event">今日日程 · ${esc(eventToday)}</div>` : ''}
      </div>

      <div class="app-grid">
        <button class="app-tile" data-open-app="calendar">
          <div class="app-icon ic-cal">${ICONS.calendar}</div>
          <span class="app-name">日历</span>
        </button>
        <button class="app-tile" data-open-app="characters">
          <div class="app-icon ic-char">${ICONS.characters}</div>
          <span class="app-name">人物状态</span>
        </button>
        <button class="app-tile" data-open-app="timetable">
          <div class="app-icon ic-table">${ICONS.timetable}</div>
          <span class="app-name">课程表</span>
        </button>
        <button class="app-tile" data-open-app="chat">
          <div class="app-icon ic-chat">${ICONS.wechat}</div>
          <span class="app-name">微信</span>
        </button>
        <button class="app-tile" data-open-app="weibo">
          <div class="app-icon ic-weibo">${ICONS.weibo}</div>
          <span class="app-name">微博</span>
        </button>
        <button class="app-tile" data-open-app="settings">
          <div class="app-icon ic-set">${ICONS.settings}</div>
          <span class="app-name">API设置</span>
        </button>
      </div>
    `;
  }

  function renderCalendar(parsed) {
    const y = state.calYear;
    const m = state.calMonth;
    const daysInMonth = new Date(y, m, 0).getDate();
    const firstWeek = new Date(y, m - 1, 1).getDay();

    let cellsHtml = '';
    for (let i = 0; i < firstWeek; i++) cellsHtml += `<div></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = y === parsed.year && m === parsed.month && d === parsed.day;
      const isSel = d === state.calSelectedDay;
      const ev = SPECIFIC_EVENTS[`${m}-${d}`];
      cellsHtml += `
        <div class="cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-day="${d}">
          <span>${d}</span>
          ${ev ? `<span class="cal-dot" title="${esc(ev)}"></span>` : ''}
        </div>`;
    }

    const selDate = new Date(y, m - 1, state.calSelectedDay);
    const selEv = SPECIFIC_EVENTS[`${m}-${state.calSelectedDay}`] || '普通日程，无特殊节日';

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">学园日历</div>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn-sm" data-cal-nav="-1">‹</button>
          <button class="btn-sm" data-cal-nav="0">今天</button>
          <button class="btn-sm" data-cal-nav="1">›</button>
        </div>
      </div>

      <div class="card">
        <div style="text-align:center;font-weight:600;margin-bottom:10px;color:#ffdf85;">${y}年 ${m}月</div>
        <div class="cal-grid" style="margin-bottom:6px;font-size:11px;color:rgba(255,255,255,0.55);">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">${cellsHtml}</div>
      </div>

      <div class="card">
        <div style="font-size:12px;color:rgba(255,255,255,0.65);">${m}月${state.calSelectedDay}日 · ${WEEKDAY_NAMES[selDate.getDay()]}</div>
        <div style="margin-top:6px;font-size:13.5px;color:#ffdf85;font-weight:600;">${esc(selEv)}</div>
      </div>
    `;
  }

  function renderCharacters() {
    if (state.selectedChar) {
      return renderCharacterDetail(state.selectedChar);
    }

    const activeGroup = CHAR_GROUPS.find(g => g.id === state.charGroup) || CHAR_GROUPS[0];
    let members = [];
    if (activeGroup.id === 'others') {
      const othersObj = state.statData?.其他角色 || {};
      members = Object.keys(othersObj).map(name => ({
        name,
        tag: '动态',
        color: getCharColor(name),
        avatar: name[0] || '角',
      }));
    } else {
      members = activeGroup.members;
    }

    const listHtml = members.length
      ? members
          .map(m => {
            const rec = getCharRecord(m.name) || {};
            const depth = Number(rec.催眠深度) || 0;
            const stage = getDepthStage(depth);
            return `
              <div class="char-card" data-select-char="${esc(m.name)}">
                <div class="avatar" style="background:${m.color};">${esc(m.avatar)}</div>
                <div class="char-meta">
                  <div class="char-name-row">
                    <span>${esc(m.name)} <span class="pill-tag" style="margin-left:4px;">${esc(m.tag)}</span></span>
                    <span style="font-size:11px;color:${stage.color};">${esc(stage.label)}</span>
                  </div>
                  <div class="char-sub">状态：${esc(rec.当前状态 || '未知')}</div>
                  <div class="mini-bars">
                    <span>好感 ${Number(rec.好感度) || 0}</span>
                    <span>催眠 ${Number(rec.催眠度) || 0}%</span>
                    <span>深度 ${depth}/150</span>
                  </div>
                </div>
              </div>`;
          })
          .join('')
      : `<div class="card" style="text-align:center;color:rgba(255,255,255,0.6);font-size:12.5px;">当前「其他角色」容器中暂无记录</div>`;

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">人物状态</div>
        </div>
        <button class="btn-sm" data-refresh-mvu="1">刷新</button>
      </div>

      <div class="seg-bar">
        ${CHAR_GROUPS.map(
          g => `<button class="seg-btn ${state.charGroup === g.id ? 'active' : ''}" data-char-group="${g.id}">${esc(g.label)}</button>`
        ).join('')}
      </div>

      ${listHtml}
    `;
  }

  function renderCharacterDetail(name) {
    const rec = getCharRecord(name) || {};
    const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
    const stage = getDepthStage(depth);

    const shortHints = rec.短期暗示 && typeof rec.短期暗示 === 'object' ? Object.entries(rec.短期暗示) : [];
    const permHints = rec.永久暗示 && typeof rec.永久暗示 === 'object' ? Object.entries(rec.永久暗示) : [];

    let tabHtml = '';
    if (state.charDetailTab === 'face') {
      tabHtml = `<div class="card" style="font-size:13px;line-height:1.65;">${esc(rec.脸部描写 || '暂无神态描写')}</div>`;
    } else if (state.charDetailTab === 'clothes') {
      tabHtml = `<div class="card" style="font-size:13px;line-height:1.65;">${esc(rec.当前穿着 || '暂无穿着描写')}</div>`;
    } else if (state.charDetailTab === 'privacy') {
      const underwear = String(rec.内衣 || '未暴露');
      const sealed = underwear === '未暴露';
      const isSkirt = state.privacyMode !== 'shirt';
      const isRevealed = !sealed && state.privacyRevealed;
      const initLift = isRevealed ? -92 : 0;

      tabHtml = `
        <div class="card">
          <div class="garment-mode-bar">
            <button class="garment-mode-btn ${isSkirt ? 'active' : ''}" data-privacy-mode="skirt">掀裙摆</button>
            <button class="garment-mode-btn ${!isSkirt ? 'active' : ''}" data-privacy-mode="shirt">掀上衣</button>
          </div>

          <div id="st-garment-stage" class="garment-stage" data-sealed="${sealed ? '1' : '0'}">
            <div class="garment-secret">
              <span class="garment-secret-label">${sealed ? '防线未破' : '隐私变量 · 内衣'}</span>
              <div class="garment-secret-val ${sealed ? 'sealed' : ''}">
                ${sealed ? '当前未暴露，无法强行掀开' : esc(underwear)}
              </div>
            </div>

            <div id="st-garment-toast" class="garment-toast"></div>

            <div id="st-garment-curtain"
                 class="garment-curtain ${isSkirt ? 'skirt-fabric' : 'shirt-fabric'}"
                 style="transform: translateY(${initLift}%);">
              ${isSkirt ? '<div class="garment-waist-band"></div>' : '<div class="garment-collar-detail"></div>'}
              <div id="st-garment-pill" class="garment-pull-pill">
                ${isRevealed ? '▼ 向下拉整理好衣物' : isSkirt ? '▲ 按住裙摆向上掀起' : '▲ 按住衣摆向上掀起'}
              </div>
            </div>
          </div>

          <div class="garment-footer">
            <span id="st-garment-status">
              ${sealed ? '状态：未暴露（拉动会有弹性阻力）' : isRevealed ? '状态：已掀起显露' : '状态：已暴露（向上拉过 55% 即可掀起）'}
            </span>
            ${isRevealed ? '<button class="btn-sm" data-privacy-reset="1">整理好</button>' : ''}
          </div>
        </div>`;
    } else {
      const shortHtml = shortHints.length
        ? shortHints
            .map(
              ([k, v]) =>
                `<div style="margin-bottom:6px;"><b style="color:#ffdf85;">${esc(k)}</b>：${esc(v?.具体内容 || '')} <span style="font-size:11px;color:rgba(255,255,255,0.55);">(截止: ${esc(v?.结束时间 || '未知')})</span></div>`
            )
            .join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;">暂无短期暗示</div>';

      const permHtml = permHints.length
        ? permHints.map(([k, v]) => `<div style="margin-bottom:6px;"><b style="color:#d8b4fe;">${esc(k)}</b>：${esc(v)}</div>`).join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;">暂无永久暗示</div>';

      tabHtml = `
        <div class="card" style="font-size:12.5px;line-height:1.55;">
          <div style="font-weight:600;color:#ffdf85;margin-bottom:6px;">短期暗示</div>
          ${shortHtml}
          <div style="font-weight:600;color:#d8b4fe;margin:10px 0 6px;">永久暗示</div>
          ${permHtml}
        </div>`;
    }

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-back-charlist="1">${ICONS.back}</button>
          <div class="app-title">${esc(name)}</div>
        </div>
        <span class="pill-tag" style="color:${stage.color};border-color:${stage.color};">${esc(stage.label)} · ${depth}/150</span>
      </div>

      <div class="card">
        <div style="font-size:12.5px;color:#ffdf85;margin-bottom:10px;">当前状态：${esc(rec.当前状态 || '正常')}</div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;"><span>好感度</span><span>${favor}/100</span></div>
        <div class="prog-track"><div class="prog-favor" style="width:${favor}%;"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:8px;"><span>催眠度</span><span>${hypno}/100</span></div>
        <div class="prog-track"><div class="prog-hypno" style="width:${hypno}%;"></div></div>
      </div>

      <div class="sub-tabs">
        <button class="sub-tab ${state.charDetailTab === 'face' ? 'active' : ''}" data-char-tab="face">神态</button>
        <button class="sub-tab ${state.charDetailTab === 'clothes' ? 'active' : ''}" data-char-tab="clothes">穿着</button>
        <button class="sub-tab ${state.charDetailTab === 'privacy' ? 'active' : ''}" data-char-tab="privacy">隐私</button>
        <button class="sub-tab ${state.charDetailTab === 'hints' ? 'active' : ''}" data-char-tab="hints">暗示</button>
      </div>

      ${tabHtml}
    `;
  }

  function renderTimetable(parsed) {
    const curPeriod = getCurrentPeriod(parsed);
    const dayBtns = [1, 2, 3, 4, 5]
      .map(
        d =>
          `<button class="seg-btn ${state.timetableDay === d ? 'active' : ''}" data-tt-day="${d}">周${'日一二三四五六'[d]}</button>`
      )
      .join('');

    const lessons = TIMETABLE_DATA[state.timetableDay] || [];
    const rows = lessons
      .map(item => {
        const isNow = parsed.weekDayNum === state.timetableDay && curPeriod === item.period;
        return `
          <div class="tt-row ${isNow ? 'current' : ''}">
            <div>
              <div style="font-weight:600;">${esc(item.period)} · ${esc(item.name)}</div>
              <div style="font-size:11px;opacity:0.7;margin-top:2px;">${esc(item.time)}</div>
            </div>
            ${isNow ? '<span class="pill-tag">进行中</span>' : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">学园课程表</div>
        </div>
        <span class="pill-tag">${esc(curPeriod)}</span>
      </div>
      <div class="seg-bar" style="grid-template-columns:repeat(5,1fr);">${dayBtns}</div>
      ${rows}
    `;
  }

  // ==================== 微信风格通讯 App ====================
  function renderChat() {
    ensureDynamicContacts();
    const parsed = parseGameTime();

    // 1. 添加好友页面
    if (state.chatModal === 'add_friend') {
      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-modal="">${ICONS.back}</button>
            <div class="wx-header-title">添加朋友</div>
            <div style="width:32px;"></div>
          </div>
          <div class="wx-scroll-gray">
            <div class="wx-form-box">
              <div class="wx-form-card">
                <label class="wx-form-label">对方姓名 / 昵称</label>
                <input id="st-new-friend-name" class="wx-form-input" placeholder="例如：图书管理员 / 保健室老师">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">人设备注（可选，若世界书已有可留空）</label>
                <input id="st-new-friend-bio" class="wx-form-input" placeholder="性格、身份、说话习惯等">
              </div>
              <button class="wx-primary-btn" data-confirm-add-friend="1">添加到通讯录</button>
            </div>
          </div>
        </div>`;
    }

    // 2. 发起群聊页面
    if (state.chatModal === 'create_group') {
      const checks = state.chatData.contacts
        .filter(c => c.type === 'single')
        .map(
          c => `
            <label style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #EFEFEF;font-size:14px;cursor:pointer;">
              <input type="checkbox" class="st-grp-member" value="${esc(c.name)}" style="width:16px;height:16px;accent-color:#07C160;">
              ${renderWxAvatar(c, true)}
              <span>${esc(c.name)}</span>
            </label>`
        )
        .join('');
      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-modal="">${ICONS.back}</button>
            <div class="wx-header-title">发起群聊</div>
            <div style="width:32px;"></div>
          </div>
          <div class="wx-scroll-gray">
            <div class="wx-form-box">
              <div class="wx-form-card">
                <label class="wx-form-label">群聊名称</label>
                <input id="st-new-group-name" class="wx-form-input" placeholder="例如：学生会内部群">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">选择群成员（至少 2 人）</label>
                ${checks}
              </div>
              <button class="wx-primary-btn" data-confirm-create-group="1">完成建群</button>
            </div>
          </div>
        </div>`;
    }

    // 3. 微信聊天室
    if (state.activeChatId) {
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      if (!session) {
        state.activeChatId = null;
        return renderChat();
      }
      const title = session.type === 'group' ? `${session.name}(${session.members.length})` : session.name;
      const msgsHtml = session.messages.length
        ? session.messages
            .map((m, idx) => {
              const showTime = idx === 0 || (m.time && m.time !== session.messages[idx - 1]?.time);
              return `
                ${showTime && m.time ? `<div class="wx-time-chip">${esc(m.time)}</div>` : ''}
                <div class="wx-msg-row ${m.isMe ? 'me' : 'other'}">
                  <div class="wx-avatar-sm" style="background:${m.isMe ? '#3b82f6' : getCharColor(m.sender)};">${esc(m.isMe ? '我' : m.sender[0] || '友')}</div>
                  <div class="wx-msg-col">
                    ${!m.isMe && session.type === 'group' ? `<div class="wx-sender-name">${esc(m.sender)}</div>` : ''}
                    <div class="wx-bubble ${m.isMe ? 'me' : 'other'}">${esc(m.text)}</div>
                  </div>
                </div>`;
            })
            .join('')
        : `<div class="wx-time-chip">${esc(parsed.timeStr)}</div>
           <div style="text-align:center;color:#999;font-size:12px;margin-top:8px;">已添加为好友，发条消息开始聊天吧（自动关联世界书与正文）</div>`;

      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-open="">${ICONS.back}</button>
            <div class="wx-header-title">${esc(title)}</div>
            <button class="wx-icon-btn" data-chat-clear="${esc(session.id)}" title="清空当前聊天记录" style="font-size:12px;color:#666;">清空</button>
          </div>
          <div id="st-wx-msg-area" class="wx-msg-area">
            ${msgsHtml}
            ${state.chatSending ? `<div class="wx-time-chip">对方正在输入...</div>` : ''}
          </div>
          ${state.chatSyncStatus ? `<div class="wx-sync-tip">${esc(state.chatSyncStatus)}</div>` : ''}
          <div class="wx-input-bar">
            <input id="st-chat-input" class="wx-input" placeholder="输入消息..." ${state.chatSending ? 'disabled' : ''}>
            <button class="wx-send-btn" data-send-chat="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>发送</button>
          </div>
        </div>`;
    }

    // 4. 微信主界面（微信列表 Tab / 通讯录 Tab）
    const popoverHtml = state.chatMenuOpen
      ? `
        <div class="wx-popover">
          <button class="wx-popover-item" data-chat-modal="create_group">发起群聊</button>
          <button class="wx-popover-item" data-chat-modal="add_friend">添加朋友</button>
        </div>`
      : '';

    let contentHtml = '';
    if (state.chatTab === 'contacts') {
      const groupsList = state.chatData.contacts.filter(c => c.type === 'group');
      const singles = state.chatData.contacts.filter(c => c.type === 'single');
      const heroNames = new Set(CHAR_GROUPS[0].members.map(m => m.name));
      const sideNames = new Set(CHAR_GROUPS[1].members.map(m => m.name));

      const sections = [
        { title: '群聊', items: groupsList },
        { title: '三大女主', items: singles.filter(c => heroNames.has(c.name)) },
        { title: '三小跟班', items: singles.filter(c => sideNames.has(c.name)) },
        { title: '其他好友', items: singles.filter(c => !heroNames.has(c.name) && !sideNames.has(c.name)) },
      ];

      contentHtml = `
        <div class="wx-scroll">
          <div class="wx-row" data-chat-modal="add_friend">
            <div class="wx-avatar" style="background:#FA9D3B;">+</div>
            <div class="wx-row-main"><div class="wx-row-name">新的朋友</div></div>
          </div>
          <div class="wx-row" data-chat-modal="create_group">
            <div class="wx-avatar" style="background:#07C160;">群</div>
            <div class="wx-row-main"><div class="wx-row-name">发起群聊</div></div>
          </div>
          ${sections
            .filter(sec => sec.items.length > 0)
            .map(
              sec => `
                <div class="wx-sec-title">${esc(sec.title)}</div>
                ${sec.items
                  .map(
                    c => `
                    <div class="wx-row" data-chat-open="${esc(c.id)}">
                      ${renderWxAvatar(c)}
                      <div class="wx-row-main"><div class="wx-row-name">${esc(c.name)}</div></div>
                    </div>`
                  )
                  .join('')}`
            )
            .join('')}
        </div>`;
    } else {
      const rows = state.chatData.contacts
        .map(c => {
          const last = c.messages[c.messages.length - 1];
          const preview = last ? (last.isMe ? last.text : `${last.sender}: ${last.text}`) : '点击发起对话';
          return `
            <div class="wx-row" data-chat-open="${esc(c.id)}">
              ${renderWxAvatar(c)}
              <div class="wx-row-main">
                <div class="wx-row-top">
                  <span class="wx-row-name">${esc(c.name)}</span>
                  <span class="wx-row-time">${esc(last?.time || '')}</span>
                </div>
                <div class="wx-row-sub">${esc(preview)}</div>
              </div>
            </div>`;
        })
        .join('');
      contentHtml = `<div class="wx-scroll">${rows}</div>`;
    }

    return `
      <div class="wx-app">
        <div class="wx-header">
          <button class="wx-icon-btn" data-open-app="home">${ICONS.back}</button>
          <div class="wx-header-title">${state.chatTab === 'contacts' ? '通讯录' : '微信'}</div>
          <button class="wx-icon-btn" data-wx-menu="1" title="更多">${ICONS.plusCircle}</button>
          ${popoverHtml}
        </div>
        ${contentHtml}
        <div class="wx-tabbar">
          <button class="wx-tab ${state.chatTab === 'chats' ? 'active' : ''}" data-wx-tab="chats">
            ${ICONS.wxTabChat}
            <span>微信</span>
          </button>
          <button class="wx-tab ${state.chatTab === 'contacts' ? 'active' : ''}" data-wx-tab="contacts">
            ${ICONS.wxTabContacts}
            <span>通讯录</span>
          </button>
        </div>
      </div>`;
  }

  function renderWeibo() {
    const postsHtml = state.weiboData.posts
      .map(
        p => `
        <div class="wb-post">
          <div class="wb-head">
            <span style="font-weight:600;color:#ffdf85;">@${esc(p.author)} <span class="pill-tag" style="margin-left:4px;">${esc(p.tag)}</span></span>
            <span style="color:rgba(255,255,255,0.5);">${esc(p.time)}</span>
          </div>
          <div class="wb-content">${esc(p.content)}</div>
          <div class="wb-actions">
            <button class="wb-action-btn" data-wb-like="${esc(p.id)}">${p.liked ? '♥' : '♡'} 赞 ${p.likes}</button>
            <button class="wb-action-btn" data-wb-comment-toggle="${esc(p.id)}">评论 (${p.comments.length})</button>
          </div>
          ${
            p.comments.length
              ? `<div class="wb-comments">${p.comments.map(c => `<div><b style="color:#d8b4fe;">${esc(c.author)}：</b>${esc(c.content)}</div>`).join('')}</div>`
              : ''
          }
          ${
            state.weiboCommentTarget === p.id
              ? `<div class="input-row"><input id="st-wb-cmt-input" class="text-input" placeholder="写下你的评论..."><button class="btn-sm" data-wb-cmt-send="${esc(p.id)}">回复</button></div>`
              : ''
          }
        </div>`
      )
      .join('');

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">校园微博</div>
        </div>
        <button class="btn-sm" data-wb-gen="1" ${state.weiboLoading ? 'disabled' : ''}>${state.weiboLoading ? '生成中...' : '刷一刷'}</button>
      </div>
      <div class="card">
        <div class="input-row" style="margin-top:0;">
          <input id="st-wb-draft" class="text-input" placeholder="发一条新动态..." value="${esc(state.weiboDraft)}">
          <button class="btn-sm" data-wb-post="1">发布</button>
        </div>
      </div>
      ${postsHtml}
    `;
  }

  function renderSettings() {
    const cfg = state.config;
    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">副 API 与世界书</div>
        </div>
      </div>
      <div class="card">
        <label class="field-label">副 API 接口地址 (OpenAI 兼容，留空则回退酒馆主API)</label>
        <input id="cfg-url" class="text-input" value="${esc(cfg.apiBaseUrl)}" placeholder="https://api.openai.com/v1">

        <label class="field-label">API Key</label>
        <input id="cfg-key" type="password" class="text-input" value="${esc(cfg.apiKey)}" placeholder="sk-...">

        <label class="field-label">模型名称</label>
        <input id="cfg-model" class="text-input" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / deepseek-chat">

        <label class="field-label">读取最近正文楼层数</label>
        <input id="cfg-floors" type="number" min="1" max="30" class="text-input" value="${Number(cfg.contextFloors) || 8}">

        <label class="field-label">世界书独立归档后缀（自动生成：X年X月X日X点X分的[后缀]（对象））</label>
        <input id="cfg-entry" class="text-input" value="${esc(cfg.lorebookEntryName)}" placeholder="聊天记录">

        <label class="field-label">蓝灯纪要索引条目名（类脑数据库目录）</label>
        <input id="cfg-acu-entry" class="text-input" value="${esc(cfg.acuIndexEntryName || 'TavernDB-ACU-CustomExport-纪要索引')}" placeholder="TavernDB-ACU-CustomExport-纪要索引">

        <label class="field-label">副 API 每次自动索引绿灯纪要条数（0 为关闭，建议 2-5）</label>
        <input id="cfg-acu-count" type="number" min="0" max="10" class="text-input" value="${Number(cfg.acuIndexCount ?? 3)}">

        <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12px;">
          <input id="cfg-acu-subapi" type="checkbox" ${cfg.acuUseSubApiIndex !== false ? 'checked' : ''} style="accent-color:#07C160;">
          <span>使用副 API 读蓝灯概要表自动挑选 AM 编号</span>
        </label>

        <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;">
          <input id="cfg-autosave" type="checkbox" ${cfg.autoSaveLorebook ? 'checked' : ''} style="accent-color:#07C160;">
          <span>通讯消息自动按时间戳保存到角色主世界书</span>
        </label>

        <div style="display:flex;gap:8px;margin-top:14px;">
          <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-save="1">保存配置</button>
          <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-test="1">测试副API</button>
        </div>
        ${state.apiTestStatus ? `<div style="margin-top:8px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
      </div>
    `;
  }

  // ==================== 8. 拖拽定位工具与主渲染 ====================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function applyElementPos(el, xKey, yKey, defaultXFn, defaultYFn) {
    if (!el) return;
    const vw = parentWin.innerWidth || 390;
    const vh = parentWin.innerHeight || 800;
    const rect = el.getBoundingClientRect();
    const w = rect.width || 120;
    const h = rect.height || 40;

    let x = state.pos[xKey];
    let y = state.pos[yKey];
    if (typeof x !== 'number' || Number.isNaN(x)) x = defaultXFn(vw, w);
    if (typeof y !== 'number' || Number.isNaN(y)) y = defaultYFn(vh, h);

    x = clamp(x, 6, Math.max(6, vw - w - 6));
    y = clamp(y, 6, Math.max(6, vh - h - 6));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  function makeDraggable(handleEl, targetEl, xKey, yKey) {
    if (!handleEl || !targetEl) return;
    handleEl.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      if (e.target.closest('button[data-toggle-phone]')) return;
      e.preventDefault();

      const pid = e.pointerId;
      try { handleEl.setPointerCapture(pid); } catch {}

      const startX = e.clientX;
      const startY = e.clientY;
      const rect = targetEl.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;

      const onMove = ev => {
        if (ev.pointerId !== pid) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const vw = parentWin.innerWidth || 390;
        const vh = parentWin.innerHeight || 800;
        const nx = clamp(origLeft + dx, 6, Math.max(6, vw - rect.width - 6));
        const ny = clamp(origTop + dy, 6, Math.max(6, vh - rect.height - 6));
        targetEl.style.left = `${nx}px`;
        targetEl.style.top = `${ny}px`;
        state.pos[xKey] = nx;
        state.pos[yKey] = ny;
      };

      const onUp = ev => {
        if (ev.pointerId !== pid) return;
        try { handleEl.releasePointerCapture(pid); } catch {}
        handleEl.removeEventListener('pointermove', onMove);
        handleEl.removeEventListener('pointerup', onUp);
        handleEl.removeEventListener('pointercancel', onUp);
        saveJSON(STORAGE_KEY_POS, state.pos);
      };

      handleEl.addEventListener('pointermove', onMove);
      handleEl.addEventListener('pointerup', onUp);
      handleEl.addEventListener('pointercancel', onUp);
    });
  }

  // 60fps 掀衣服 / 掀裙摆 物理手感互动（拖拽中绝不触发整页 innerHTML 重绘）
  function bindGarmentMiniGame() {
    const stage = shadow.getElementById('st-garment-stage');
    const curtain = shadow.getElementById('st-garment-curtain');
    const toast = shadow.getElementById('st-garment-toast');
    const pill = shadow.getElementById('st-garment-pill');
    const statusEl = shadow.getElementById('st-garment-status');
    if (!stage || !curtain) return;

    const sealed = stage.dataset.sealed === '1';
    const isSkirt = state.privacyMode !== 'shirt';
    let toastTimer = null;

    const showToast = msg => {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1400);
    };

    curtain.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      const pid = e.pointerId;
      try { curtain.setPointerCapture(pid); } catch {}

      curtain.classList.remove('snapping');
      const startY = e.clientY;
      const stageH = stage.getBoundingClientRect().height || 196;
      const startPct = (!sealed && state.privacyRevealed) ? -92 : 0;
      let currentPct = startPct;

      const onMove = ev => {
        if (ev.pointerId !== pid) return;
        const dy = ev.clientY - startY; // 向上拖动为负数
        const rawDeltaPct = (dy / stageH) * 100;
        let targetPct = startPct + rawDeltaPct;

        if (sealed) {
          // 未暴露时施加橡皮筋阻力：越拉越紧，最多掀开 30% 并伴随微抖抵抗
          const pullUp = Math.max(0, -targetPct);
          const resisted = 30 * (1 - Math.exp(-pullUp / 38));
          const jitter = pullUp > 18 ? Math.sin(pullUp * 0.8) * 1.8 : 0;
          currentPct = -resisted;
          curtain.style.transform = `translate(${jitter}px, ${currentPct}%) scaleY(${1 - resisted * 0.0022})`;
          if (statusEl) statusEl.textContent = `阻力抵抗中… (${Math.round(resisted)}%)`;
        } else {
          currentPct = clamp(targetPct, -94, 0);
          const liftAmt = -currentPct;
          curtain.style.transform = `translateY(${currentPct}%) scaleY(${1 - liftAmt * 0.0012})`;
          if (statusEl) {
            statusEl.textContent = liftAmt >= 55 ? '松手即可完全掀起' : `正在掀起… ${Math.round(liftAmt)}%`;
          }
        }
      };

      const onUp = ev => {
        if (ev.pointerId !== pid) return;
        try { curtain.releasePointerCapture(pid); } catch {}
        curtain.removeEventListener('pointermove', onMove);
        curtain.removeEventListener('pointerup', onUp);
        curtain.removeEventListener('pointercancel', onUp);

        curtain.classList.add('snapping');

        if (sealed) {
          curtain.style.transform = 'translateY(0%) scaleY(1)';
          if (currentPct < -10) {
            showToast(isSkirt ? '裙摆被按住了，防线未破…' : '衣摆拉不动，防线未破…');
          }
          if (statusEl) statusEl.textContent = '状态：未暴露（拉动会有弹性阻力）';
        } else {
          const liftAmt = -currentPct;
          if (liftAmt >= 55) {
            state.privacyRevealed = true;
            curtain.style.transform = 'translateY(-92%) scaleY(1)';
            if (pill) pill.textContent = '▼ 向下拉整理好衣物';
            showToast('已掀起！');
            setTimeout(() => render(), 360);
          } else {
            state.privacyRevealed = false;
            curtain.style.transform = 'translateY(0%) scaleY(1)';
            if (pill) pill.textContent = isSkirt ? '▲ 按住裙摆向上掀起' : '▲ 按住衣摆向上掀起';
            if (statusEl) statusEl.textContent = '状态：已暴露（向上拉过 55% 即可掀起）';
          }
        }
      };

      curtain.addEventListener('pointermove', onMove);
      curtain.addEventListener('pointerup', onUp);
      curtain.addEventListener('pointercancel', onUp);
    });
  }

  function render() {
    const parsed = parseGameTime();
    if (!state.isOpen) {
      rootEl.innerHTML = `
        <div id="st-fab-wrap" class="fab-wrap">
          <div id="st-fab-drag" class="fab-drag-handle" title="按住此处拖动按钮">⋮⋮</div>
          <button id="st-fab-open" class="fab-open-btn" data-toggle-phone="1" title="点击展开手机">
            ${ICONS.phoneFab}
            <span>${esc(parsed.timeStr)}</span>
            <span class="fab-dot"></span>
          </button>
        </div>`;
      const fabWrap = shadow.getElementById('st-fab-wrap');
      const fabDrag = shadow.getElementById('st-fab-drag');
      applyElementPos(fabWrap, 'fabX', 'fabY', (vw, w) => vw - w - 16, (vh, h) => vh - h - 88);
      makeDraggable(fabDrag, fabWrap, 'fabX', 'fabY');
      return;
    }

    let bodyHtml = '';
    switch (state.activeApp) {
      case 'calendar':
        bodyHtml = renderCalendar(parsed);
        break;
      case 'characters':
        bodyHtml = renderCharacters();
        break;
      case 'timetable':
        bodyHtml = renderTimetable(parsed);
        break;
      case 'chat':
        bodyHtml = renderChat();
        break;
      case 'weibo':
        bodyHtml = renderWeibo();
        break;
      case 'settings':
        bodyHtml = renderSettings();
        break;
      default:
        bodyHtml = renderHome(parsed);
    }

    const isWechat = state.activeApp === 'chat';

    rootEl.innerHTML = `
      <div id="st-phone-win" class="phone-window">
        <div class="android-screen ${isWechat ? 'light-mode' : ''}">
          <div id="st-sys-bar" class="sys-bar" title="按住顶栏可拖动窗口">
            <span>${esc(parsed.timeStr)}</span>
            <div class="sys-drag-hint"></div>
            <div class="sys-icons">
              ${ICONS.signal}
              ${ICONS.wifi}
              ${ICONS.battery}
              <button class="close-phone-btn" data-toggle-phone="1" title="收起手机">✕</button>
            </div>
          </div>
          <div class="screen-body ${isWechat ? 'wechat-mode' : ''}">${bodyHtml}</div>
          <div class="gesture-bar" data-open-app="home" title="回到主页">
            <div class="gesture-pill"></div>
          </div>
        </div>
      </div>
    `;

    const winEl = shadow.getElementById('st-phone-win');
    const barEl = shadow.getElementById('st-sys-bar');
    applyElementPos(winEl, 'winX', 'winY', (vw, w) => Math.round((vw - w) / 2), (vh, h) => Math.round((vh - h) / 2));
    makeDraggable(barEl, winEl, 'winX', 'winY');

    // 微信聊天室自动滚到底部 + 回车直接发送
    const wxMsgArea = shadow.getElementById('st-wx-msg-area');
    if (wxMsgArea) {
      wxMsgArea.scrollTop = wxMsgArea.scrollHeight;
    }
    const wxInput = shadow.getElementById('st-chat-input');
    if (wxInput) {
      wxInput.addEventListener('keydown', async e => {
        if (e.key === 'Enter' && !e.shiftKey && !state.chatSending) {
          e.preventDefault();
          const val = wxInput.value;
          if (val.trim() && state.activeChatId) {
            await sendChatMessage(state.activeChatId, val);
          }
        }
      });
    }

    // 绑定掀衣服 / 掀裙摆互动小游戏
    bindGarmentMiniGame();
  }

  shadow.addEventListener('click', async e => {
    const target = e.target.closest(
      '[data-toggle-phone],[data-open-app],[data-cal-nav],[data-cal-day],[data-char-group],[data-select-char],[data-back-charlist],[data-char-tab],[data-privacy-mode],[data-privacy-reset],[data-refresh-mvu],[data-tt-day],[data-chat-open],[data-chat-modal],[data-chat-clear],[data-wx-menu],[data-wx-tab],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-comment-toggle],[data-wb-cmt-send],[data-cfg-save],[data-cfg-test]'
    );

    if (!target) {
      if (state.chatMenuOpen) {
        state.chatMenuOpen = false;
        render();
      }
      return;
    }

    if (target.dataset.togglePhone) {
      state.isOpen = !state.isOpen;
      state.chatMenuOpen = false;
      if (state.isOpen) syncFromMvu();
      else render();
      return;
    }

    if (target.dataset.openApp) {
      state.activeApp = target.dataset.openApp;
      state.selectedChar = null;
      state.chatModal = null;
      state.chatMenuOpen = false;
      render();
      return;
    }

    // 日历事件
    if (target.dataset.calNav !== undefined) {
      const step = Number(target.dataset.calNav);
      if (step === 0) {
        const p = parseGameTime();
        state.calYear = p.year;
        state.calMonth = p.month;
        state.calSelectedDay = p.day;
      } else {
        state.calMonth += step;
        if (state.calMonth < 1) { state.calMonth = 12; state.calYear--; }
        if (state.calMonth > 12) { state.calMonth = 1; state.calYear++; }
        state.calSelectedDay = 1;
      }
      render();
      return;
    }
    if (target.dataset.calDay) {
      state.calSelectedDay = Number(target.dataset.calDay);
      render();
      return;
    }

    // 人物状态事件
    if (target.dataset.charGroup) {
      state.charGroup = target.dataset.charGroup;
      render();
      return;
    }
    if (target.dataset.selectChar) {
      state.selectedChar = target.dataset.selectChar;
      state.charDetailTab = 'face';
      state.privacyRevealed = false;
      render();
      return;
    }
    if (target.dataset.backCharlist) {
      state.selectedChar = null;
      state.privacyRevealed = false;
      render();
      return;
    }
    if (target.dataset.charTab) {
      state.charDetailTab = target.dataset.charTab;
      state.privacyRevealed = false;
      render();
      return;
    }
    if (target.dataset.privacyMode) {
      state.privacyMode = target.dataset.privacyMode;
      state.privacyRevealed = false;
      render();
      return;
    }
    if (target.dataset.privacyReset) {
      state.privacyRevealed = false;
      render();
      return;
    }
    if (target.dataset.refreshMvu) {
      syncFromMvu();
      render();
      return;
    }

    // 课程表事件
    if (target.dataset.ttDay) {
      state.timetableDay = Number(target.dataset.ttDay);
      render();
      return;
    }

    // 微信通讯事件
    if (target.dataset.wxMenu) {
      state.chatMenuOpen = !state.chatMenuOpen;
      render();
      return;
    }
    if (target.dataset.wxTab) {
      state.chatTab = target.dataset.wxTab;
      state.chatMenuOpen = false;
      render();
      return;
    }
    if (target.dataset.chatOpen !== undefined) {
      state.activeChatId = target.dataset.chatOpen || null;
      state.chatSyncStatus = '';
      state.chatMenuOpen = false;
      render();
      return;
    }
    if (target.dataset.chatModal !== undefined) {
      state.chatModal = target.dataset.chatModal || null;
      state.chatMenuOpen = false;
      render();
      return;
    }
    if (target.dataset.chatClear) {
      const session = state.chatData.contacts.find(c => c.id === target.dataset.chatClear);
      if (session) {
        session.messages = [];
        saveJSON(STORAGE_KEY_CHAT, state.chatData);
        state.chatSyncStatus = '已清空当前聊天记录';
        render();
      }
      return;
    }
    if (target.dataset.confirmAddFriend) {
      const name = shadow.getElementById('st-new-friend-name')?.value.trim();
      const bio = shadow.getElementById('st-new-friend-bio')?.value.trim() || '';
      if (!name) return;
      state.chatData.contacts.unshift({
        id: 'friend_' + Date.now(),
        type: 'single',
        name,
        members: [name],
        bio,
        messages: [],
      });
      saveJSON(STORAGE_KEY_CHAT, state.chatData);
      state.chatModal = null;
      state.chatTab = 'chats';
      render();
      return;
    }
    if (target.dataset.confirmCreateGroup) {
      const name = shadow.getElementById('st-new-group-name')?.value.trim();
      const members = Array.from(shadow.querySelectorAll('.st-grp-member:checked')).map(el => el.value);
      if (!name || members.length < 2) {
        alert('请填写群名并至少选择 2 名成员');
        return;
      }
      state.chatData.contacts.unshift({
        id: 'grp_' + Date.now(),
        type: 'group',
        name,
        members,
        bio: '',
        messages: [],
      });
      saveJSON(STORAGE_KEY_CHAT, state.chatData);
      state.chatModal = null;
      state.chatTab = 'chats';
      render();
      return;
    }
    if (target.dataset.sendChat) {
      const input = shadow.getElementById('st-chat-input');
      const val = input?.value || '';
      if (val.trim()) await sendChatMessage(target.dataset.sendChat, val);
      return;
    }

    // 微博事件
    if (target.dataset.wbGen) {
      await generateWeiboFeed();
      return;
    }
    if (target.dataset.wbPost) {
      const draft = shadow.getElementById('st-wb-draft')?.value.trim();
      if (!draft) return;
      const p = parseGameTime();
      state.weiboData.posts.unshift({
        id: 'wb_' + Date.now(),
        author: '我',
        tag: '个人动态',
        time: p.timeStr,
        content: draft,
        likes: 0,
        liked: false,
        comments: [],
      });
      state.weiboDraft = '';
      saveJSON(STORAGE_KEY_WEIBO, state.weiboData);
      render();
      return;
    }
    if (target.dataset.wbLike) {
      const post = state.weiboData.posts.find(p => p.id === target.dataset.wbLike);
      if (post) {
        post.liked = !post.liked;
        post.likes += post.liked ? 1 : -1;
        saveJSON(STORAGE_KEY_WEIBO, state.weiboData);
        render();
      }
      return;
    }
    if (target.dataset.wbCommentToggle) {
      state.weiboCommentTarget =
        state.weiboCommentTarget === target.dataset.wbCommentToggle ? null : target.dataset.wbCommentToggle;
      render();
      return;
    }
    if (target.dataset.wbCmtSend) {
      const txt = shadow.getElementById('st-wb-cmt-input')?.value.trim();
      const post = state.weiboData.posts.find(p => p.id === target.dataset.wbCmtSend);
      if (post && txt) {
        post.comments.push({ author: '我', content: txt });
        state.weiboCommentTarget = null;
        saveJSON(STORAGE_KEY_WEIBO, state.weiboData);
        render();
      }
      return;
    }

    // 设置事件
    if (target.dataset.cfgSave) {
      state.config = {
        apiBaseUrl: shadow.getElementById('cfg-url')?.value.trim() || '',
        apiKey: shadow.getElementById('cfg-key')?.value.trim() || '',
        model: shadow.getElementById('cfg-model')?.value.trim() || '',
        temperature: 0.85,
        contextFloors: Number(shadow.getElementById('cfg-floors')?.value) || 8,
        lorebookEntryName: shadow.getElementById('cfg-entry')?.value.trim() || '聊天记录',
        autoSaveLorebook: Boolean(shadow.getElementById('cfg-autosave')?.checked),
        acuIndexEntryName: shadow.getElementById('cfg-acu-entry')?.value.trim() || 'TavernDB-ACU-CustomExport-纪要索引',
        acuIndexCount: Math.max(0, Math.min(10, Number(shadow.getElementById('cfg-acu-count')?.value ?? 3))),
        acuUseSubApiIndex: Boolean(shadow.getElementById('cfg-acu-subapi')?.checked),
      };
      saveJSON(STORAGE_KEY_CFG, state.config);
      state.apiTestStatus = '✓ 配置已保存到本地';
      render();
      return;
    }
    if (target.dataset.cfgTest) {
      state.apiTestStatus = '正在测试连接...';
      render();
      try {
        const res = await callSubApi('你是连接测试助手。', '请只回复“连接成功”四个字。');
        state.apiTestStatus = `✓ 测试通过：${res.slice(0, 40)}`;
      } catch (err) {
        state.apiTestStatus = `❌ ${err.message}`;
      }
      render();
    }
  });

  // ==================== 9. 同步与事件监听初始化 ====================
  function syncFromMvu() {
    state.statData = getStatData();
    const p = parseGameTime();
    state.calYear = p.year;
    state.calMonth = p.month;
    state.calSelectedDay = p.day;
    if (p.weekDayNum >= 1 && p.weekDayNum <= 5) {
      state.timetableDay = p.weekDayNum;
    }
    render();
  }

  const onResize = () => render();
  parentWin.addEventListener('resize', onResize);

  const unsubscribers = [];

  async function boot() {
    try {
      if (typeof waitGlobalInitialized === 'function') {
        await waitGlobalInitialized('Mvu');
      }
    } catch {
      // 允许无 MVU 时先展示骨架
    }

    if (typeof eventOn === 'function') {
      const bind = (evt, fn) => {
        if (!evt) return;
        const off = eventOn(evt, fn);
        if (typeof off === 'function') unsubscribers.push(off);
      };
      if (typeof Mvu !== 'undefined' && Mvu.events) {
        bind(Mvu.events.VARIABLE_INITIALIZED, syncFromMvu);
        bind(Mvu.events.VARIABLE_UPDATE_ENDED, syncFromMvu);
      }
      if (typeof tavern_events !== 'undefined') {
        bind(tavern_events.MESSAGE_RECEIVED, syncFromMvu);
        bind(tavern_events.CHAT_CHANGED, syncFromMvu);
      }
    }

    syncFromMvu();
  }

  parentWin.__ST_ANDROID_PHONE_CLEANUP__ = () => {
    if (state.snapTimer) clearInterval(state.snapTimer);
    parentWin.removeEventListener('resize', onResize);
    unsubscribers.forEach(fn => {
      try { fn(); } catch {}
    });
    host.remove();
  };

  void boot();
})();