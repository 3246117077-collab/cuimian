/**
 * 酒馆助手 (JS-Slash-Runner) 前端状态栏脚本骨架 — 时尚安卓手机主页版
 *
 * 适用环境：SillyTavern + 酒馆助手 (JS-Slash-Runner) + MagVarUpdate (MVU)
 * 使用方式：在酒馆助手的「脚本库」中新建脚本并粘贴本文件全部内容，启用即可。
 *
 * 功能模块：
 * 1. 悬浮手机入口 + 现代安卓主屏幕（实时同步 MVU 世界时间、时段、章节、地点、模式）
 * 2. 日历 App（继承月历网格、节日事件、近期日程）
 * 3. 人物状态 App（统一角色列表 + 微信头像同步，含神态、穿着、滑动剥开隐私防线、Record 暗示展示）
 * 4. 课程表 App（周一至周五完整课表，自动高亮今日与当前节次）
 * 5. 通讯 App（添加好友、创建群聊、读取世界书人设+正文+MVU状态、调用副API聊天、同步保存到世界书）
 * 6. 微博 App（调用副API结合剧情生成校园微博/论坛动态与角色评论、支持发帖/点赞/评论）
 * 7. API设置 App（统一配置副API接口、密钥、模型、正文读取楼层数、世界书同步条目名）
 */

(() => {
  'use strict';

  // ==================== 0. 热重载清理 ====================
  const HOST_ID = 'st-android-phone-host';
  const STYLE_ID = 'st-android-phone-style';
  const STORAGE_KEY_CFG = 'st_android_phone_cfg_v1';
  const STORAGE_KEY_CHAT_PREFIX = 'st_android_phone_chats_v2::';
  const STORAGE_KEY_WEIBO_PREFIX = 'st_android_phone_weibo_v2::';
  const STORAGE_KEY_POS = 'st_android_phone_pos_v2';
  const STORAGE_KEY_STICKERS = 'st_android_phone_stickers_v1';
  const STORAGE_KEY_AVATARS = 'st_android_phone_avatars_v1';

  const parentWin = window.parent || window;
  const parentDoc = parentWin.document || document;
  const uiAlert = msg => (typeof parentWin.alert === 'function' ? parentWin.alert(msg) : window.alert(msg));
  const uiConfirm = msg => (typeof parentWin.confirm === 'function' ? parentWin.confirm(msg) : window.confirm(msg));

  if (typeof parentWin.__ST_ANDROID_PHONE_CLEANUP__ === 'function') {
    try {
      parentWin.__ST_ANDROID_PHONE_CLEANUP__();
    } catch (e) {
      console.warn('[AndroidPhone] 清理旧实例失败:', e);
    }
  }
  // 兜底彻底清理可能残留的旧宿主节点与样式表，避免幽灵遮罩拦截点击
  try {
    parentDoc.querySelectorAll('#' + HOST_ID).forEach(el => el.remove());
    parentDoc.querySelectorAll('#' + STYLE_ID).forEach(el => el.remove());
  } catch {}

  // ==================== 1. 常量与角色配置 ====================
  const FIXED_CHARS = [
    { name: '日高舞夜', color: '#8e54e9', avatar: '舞' },
    { name: '鹦川流衣', color: '#4776e6', avatar: '流' },
    { name: '静内萤火', color: '#f857a6', avatar: '萤' },
    { name: '丰乡沙流', color: '#11998e', avatar: '沙' },
    { name: '富川紫云', color: '#9d50bb', avatar: '紫' },
    { name: '田浦汐见', color: '#f2994a', avatar: '汐' },
  ];

  const FIXED_CHAR_NAMES = FIXED_CHARS.map(m => m.name);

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
    wallpaperPreset: 'alpine_dawn',
    customWallpaper: '',
    useToolCalling: false,
    customSystemPrompt: '',
    useTavernPreset: false,
    tavernPresetName: 'in_use',
    selectedPresetPromptIds: [], // 空数组表示默认带上该预设中所有已启用的有效条目
    appOrder: ['calendar', 'characters', 'timetable', 'chat', 'weibo', 'settings'],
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
        id: 'wb_init_v2_1',
        author: '静内萤火',
        tag: '校园日常',
        time: '18:05',
        content: '刚结束活动路过校门口便利店，抢到最后一个焦糖布丁！今天气温突然回升，穿着冬装西服外套差点热晕过去 #放学后日常#',
        likes: 32,
        reposts: 3,
        liked: false,
        comments: [
          { author: '糖分补给站', content: '竟然抢到了限量布丁，羡慕哭了！' },
          { author: '富川紫云', content: '萤火你走路看着点路，别边走边吃又撞到人。' },
        ],
      },
      {
        id: 'wb_init_v2_2',
        author: '早八必睡星人',
        tag: '学园树洞',
        time: '17:42',
        content: '教学楼公告板前面挤得水泄不通，这次数学卷子最后一道大题到底是给谁写的啊……不过日高舞夜照例稳居前列，高岭之花恐怖如斯 #期中考试前百名榜单出炉#',
        likes: 47,
        reposts: 6,
        liked: false,
        comments: [
          { author: '不想补考的鱼', content: '全靠及格线吊着一口气，已经准备周末去图书馆抱佛脚了。' },
          { author: '丰乡沙流', content: '舞夜大人那不是常规操作嘛，有什么好惊讶的。' },
        ],
      },
      {
        id: 'wb_init_v2_3',
        author: '天台吹风的猫',
        tag: '校园随拍',
        time: '18:18',
        content: '图书周特别阅读日来图书馆三楼占了个靠窗位，夕阳洒在书架上超级好看。刚刚还看到鹦川老师抱着一摞教案从走廊经过 #图书周#',
        likes: 19,
        reposts: 1,
        liked: false,
        comments: [
          { author: '静内萤火', content: '三楼夕阳超绝！下次带相机去拍一张～' },
          { author: '咖啡续命中', content: '鹦川老师今天也辛苦了，下课后还一直在批改作业。' },
        ],
      },
    ],
  };

  function getCurrentSaveKey() {
    try {
      const ctx =
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null;
      const cid =
        (ctx && ctx.chatId) ||
        (typeof getCurrentChatId === 'function' ? getCurrentChatId() : '') ||
        '';
      if (cid && String(cid).trim()) return String(cid).trim();
    } catch {}
    return 'default';
  }

  function getCurrentChatMessageCount() {
    try {
      if (typeof getLastMessageId === 'function') {
        const lastId = Number(getLastMessageId());
        if (Number.isFinite(lastId) && lastId >= 0) return lastId + 1;
      }
      const ctx =
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null;
      if (ctx && Array.isArray(ctx.chat)) return ctx.chat.length;
    } catch {}
    return -1;
  }

  function cloneDefaultChats() {
    return JSON.parse(JSON.stringify(defaultChats));
  }

  function cloneDefaultWeibo() {
    return JSON.parse(JSON.stringify(defaultWeibo));
  }

  function hasLocalKey(key) {
    try {
      return parentWin.localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }

  function saveChatData() {
    const key = STORAGE_KEY_CHAT_PREFIX + (state.currentSaveKey || getCurrentSaveKey());
    saveJSON(key, state.chatData);
  }

  function saveWeiboData() {
    const key = STORAGE_KEY_WEIBO_PREFIX + (state.currentSaveKey || getCurrentSaveKey());
    saveJSON(key, state.weiboData);
  }

  const initialSaveKey = getCurrentSaveKey();

  const state = {
    currentSaveKey: initialSaveKey,
    isOpen: false,
    activeApp: 'home', // home | calendar | characters | timetable | chat | weibo | settings
    statData: null,

    // 人物状态子状态
    selectedChar: null, // null 表示角色列表页，字符串表示进入角色详情页
    charDetailTab: 'face', // face | clothes | privacy | hints
    privacyMode: 'skirt', // skirt | shirt
    privacyRevealed: false,

    // 日历子状态
    calYear: 2013,
    calMonth: 11,
    calSelectedDay: 14,

    // 课程表子状态
    timetableDay: 4, // 1-5

    // 通讯子状态（微信风）
    chatData: loadJSON(STORAGE_KEY_CHAT_PREFIX + initialSaveKey, cloneDefaultChats()),
    chatTab: 'chats', // chats | contacts
    chatMenuOpen: false,
    activeChatId: null,
    chatModal: null, // null | 'add_friend' | 'create_group'
    newFriendName: '',
    newFriendBio: '',
    newGroupName: '',
    newGroupMembers: [],
    chatSending: false,
    chatSyncStatus: '',
    chatDraft: '',
    playingVoiceKey: null,
    voicePlayTimer: null,

    // 拖拽坐标持久化
    pos: loadJSON(STORAGE_KEY_POS, { fabX: null, fabY: null, winX: null, winY: null }),

    // 微博子状态（高还原原生微博）
    weiboData: loadJSON(STORAGE_KEY_WEIBO_PREFIX + initialSaveKey, cloneDefaultWeibo()),
    weiboLoading: false,
    weiboReactingId: null,
    weiboTab: 'recommend', // follow | recommend | hot
    weiboBottomTab: 'home', // home | msg | me
    weiboSearch: '',
    weiboComposeOpen: false,
    weiboDraft: '',
    weiboCommentTarget: null,
    weiboCommentDraft: '',
    weiboCommentJustOpened: false,
    weiboFollowed: ['日高舞夜', '鹦川流衣', '静内萤火', '丰乡沙流', '富川紫云', '田浦汐见'],

    // 聊天表情包、自定义头像与聊天设置面板
    stickers: loadJSON(STORAGE_KEY_STICKERS, []),
    avatars: loadJSON(STORAGE_KEY_AVATARS, {}), // { '日高舞夜': 'data:...', '我': 'https://...' }
    chatStickerOpen: false,
    chatSettingsOpen: false,
    chatSearch: '',
    settingsTab: 'appearance', // appearance | stickers | api
    stickerPendingDataUrl: '',
    presetNames: [],
    presetEntries: [],
    presetLoadStatus: '',
    fetchedModels: [],
    modelFetchStatus: '',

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

  // 轻量级 MVU-EJS 求值器：在截断世界书前，先根据当前 MVU 变量（好感度/催眠深度等）真实解析 <% ... %> 条件分支！
  function resolveMvuVar(pathStr, defaultOrOpts = undefined) {
    const fallback =
      defaultOrOpts && typeof defaultOrOpts === 'object' && 'defaults' in defaultOrOpts
        ? defaultOrOpts.defaults
        : defaultOrOpts;
    const cleanPath = String(pathStr || '').trim().replace(/^stat_data\./, '');
    if (!cleanPath || !state.statData) return fallback;
    const parts = cleanPath.split('.');
    let cur = state.statData;
    for (const key of parts) {
      if (cur && typeof cur === 'object' && key in cur) {
        cur = cur[key];
      } else if (cur && cur.其他角色 && key in cur.其他角色) {
        cur = cur.其他角色[key];
      } else {
        return fallback;
      }
    }
    return cur !== undefined && cur !== null ? cur : fallback;
  }

  function evalMvuEjs(raw) {
    const text = String(raw ?? '');
    if (!text.includes('<%')) return text;
    try {
      // 将标准 EJS 模板编译为轻量执行函数（支持 <%_ ... _%>, <% ... %>, <%= ... %>, <%- ... %>）
      let code = 'let __out = "";\n';
      const re = /<%([_=-]?)([\s\S]*?)([_-]?)%>/g;
      let lastIndex = 0;
      let match;
      while ((match = re.exec(text)) !== null) {
        const chunk = text.slice(lastIndex, match.index);
        if (chunk) code += `__out += ${JSON.stringify(chunk)};\n`;
        const flag = match[1];
        const body = match[2];
        if (flag === '=' || flag === '-') {
          code += `__out += (${body.trim()}) ?? "";\n`;
        } else {
          code += `${body}\n`;
        }
        lastIndex = re.lastIndex;
      }
      const tail = text.slice(lastIndex);
      if (tail) code += `__out += ${JSON.stringify(tail)};\n`;
      code += 'return __out;';

      const getvar = (p, def) => resolveMvuVar(p, def);
      const getVar = getvar;
      const fn = new Function('getvar', 'getVar', 'stat_data', 'Math', 'Number', 'String', 'Boolean', code);
      const evaluated = fn(getvar, getVar, state.statData || {}, Math, Number, String, Boolean);
      return String(evaluated ?? '');
    } catch (err) {
      console.warn('[AndroidPhone] EJS 条目本地求值回退清洗:', err.message);
      return text;
    }
  }

  // 先求值 EJS 条件分支，再清理残留标签（确保读到当前好感度对应人设，且绝不会让主 API 报 EJS 错）
  function sanitizePromptText(raw) {
    const evaluated = evalMvuEjs(raw);
    return String(evaluated ?? '')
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

    const skipTitleRe = /(变量更新|格式规范|系统规则|提示词模板|mvu|updatevariable|taverndb-acu-customexport)/i;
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

  // 判断某条世界书条目是否属于本手机脚本写入的私聊归档记录（绝不误删主线/人设/类脑纪要条目）
  function isArchivedChatLorebookEntry(entry) {
    const title = String(entry?.comment || '').trim();
    if (!title) return false;
    const suffix = String(state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    if (title === suffix || title === '聊天记录') return true;
    // 匹配「YYYY年M月D日H点M分的聊天记录（对象）」或自定义后缀时间戳条目
    if (/^\d{4}年\d{1,2}月\d{1,2}日\d{1,2}点\d{1,2}分的.+（.+）$/.test(title)) return true;
    if (title.includes(`分的${suffix}（`) || title.includes('分的聊天记录（')) return true;
    return false;
  }

  // 删除角色主世界书中旧存档留下的私聊归档条目
  async function clearArchivedChatLorebookEntries() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') {
        return { ok: false, count: 0, msg: '未检测到酒馆助手世界书 API' };
      }
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, count: 0, msg: '当前角色卡未绑定主世界书' };
      if (typeof getLorebookEntries !== 'function') {
        return { ok: false, count: 0, msg: '当前环境不支持读取世界书条目' };
      }
      const entries = (await getLorebookEntries(bookName)) || [];
      const toDelete = entries.filter(isArchivedChatLorebookEntry);
      if (!toDelete.length) {
        return { ok: true, count: 0, msg: '主世界书中没有旧的私聊记录条目' };
      }
      const uids = toDelete.map(e => e.uid).filter(u => u !== undefined && u !== null);
      if (typeof deleteLorebookEntries === 'function' && uids.length) {
        await deleteLorebookEntries(bookName, uids);
      } else if (typeof replaceLorebookEntries === 'function') {
        const remaining = entries.filter(e => !isArchivedChatLorebookEntry(e));
        await replaceLorebookEntries(bookName, remaining);
      } else if (typeof deleteWorldbookEntries === 'function') {
        await deleteWorldbookEntries(bookName, isArchivedChatLorebookEntry);
      } else {
        return { ok: false, count: 0, msg: '当前酒馆助手版本不支持删除世界书条目' };
      }
      return { ok: true, count: toDelete.length, msg: `已清理 ${toDelete.length} 条旧世界书私聊条目` };
    } catch (e) {
      console.error('[AndroidPhone] 清理旧世界书私聊条目失败:', e);
      return { ok: false, count: 0, msg: '清理旧世界书私聊条目异常: ' + e.message };
    }
  }

  // 切换存档或开新档时，按档加载/初始化微信与微博，并仅在全新存档时自动清理老的世界书私聊条目
  // 绝不重置：角色头像、表情包、副 API、提示词、预设、壁纸、App 顺序
  async function syncSaveScopedState(forceResetCurrent = false) {
    const saveKey = getCurrentSaveKey();
    const chatKey = STORAGE_KEY_CHAT_PREFIX + saveKey;
    const weiboKey = STORAGE_KEY_WEIBO_PREFIX + saveKey;
    const isUnseenSave = !hasLocalKey(chatKey) && !hasLocalKey(weiboKey);
    const msgCount = getCurrentChatMessageCount();
    const isBrandNewChat = isUnseenSave && (msgCount >= 0 && msgCount <= 2);

    state.currentSaveKey = saveKey;

    if (forceResetCurrent || isUnseenSave) {
      state.chatData = cloneDefaultChats();
      state.weiboData = cloneDefaultWeibo();
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboCommentTarget = null;
      state.weiboComposeOpen = false;
      state.selectedChar = null;
      ensureDynamicContacts();
      saveChatData();
      saveWeiboData();
      if (forceResetCurrent || isBrandNewChat) {
        const res = await clearArchivedChatLorebookEntries();
        if (forceResetCurrent) return res;
      }
      return { ok: true, count: 0, msg: '已为当前新档初始化独立微信与微博' };
    } else {
      state.chatData = loadJSON(chatKey, cloneDefaultChats());
      state.weiboData = loadJSON(weiboKey, cloneDefaultWeibo());
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.weiboCommentTarget = null;
      state.selectedChar = null;
      ensureDynamicContacts();
      return { ok: true, count: 0, msg: '已切换至该存档的独立微信与微博' };
    }
  }

  // ==================== 3.5 酒馆预设栏读取桥接层 ====================
  function normalizePresetPrompts(rawPreset) {
    const list = Array.isArray(rawPreset?.prompts)
      ? rawPreset.prompts
      : Array.isArray(rawPreset?.prompt_order)
        ? rawPreset.prompt_order
        : [];
    return list
      .filter(p => p && !p.marker && typeof p.content === 'string' && p.content.trim().length > 0)
      .map((p, idx) => ({
        id: String(p.id || p.identifier || `p_${idx}`),
        name: String(p.name || p.identifier || `条目 ${idx + 1}`),
        role: ['system', 'user', 'assistant'].includes(p.role) ? p.role : 'system',
        enabled: p.enabled !== false,
        content: p.content.trim(),
      }));
  }

  async function refreshTavernPresets(targetPresetName = state.config.tavernPresetName || 'in_use') {
    const names = [];
    let entries = [];
    let sourceLabel = '';

    try {
      // 方式 1：酒馆助手 (JS-Slash-Runner) 原生 Preset API
      const fnGetNames =
        typeof getPresetNames === 'function'
          ? getPresetNames
          : typeof TavernHelper !== 'undefined' && typeof TavernHelper.getPresetNames === 'function'
            ? TavernHelper.getPresetNames
            : null;

      const fnGetPreset =
        typeof getPreset === 'function'
          ? getPreset
          : typeof TavernHelper !== 'undefined' && typeof TavernHelper.getPreset === 'function'
            ? TavernHelper.getPreset
            : null;

      if (fnGetNames) {
        const resNames = await fnGetNames();
        if (Array.isArray(resNames)) resNames.forEach(n => n && names.push(String(n)));
      }

      if (fnGetPreset) {
        const presetObj = await fnGetPreset(targetPresetName || 'in_use');
        if (presetObj) {
          entries = normalizePresetPrompts(presetObj);
          sourceLabel = `酒馆预设栏（${targetPresetName === 'in_use' ? '当前启用预设' : targetPresetName}）`;
        }
      }

      // 方式 2：回退读取 SillyTavern 核心上下文中的当前 Chat Completion 预设
      if (!entries.length) {
        const ctx = parentWin.SillyTavern?.getContext?.();
        const oaiPrompts = ctx?.chatCompletionSettings?.prompts;
        if (Array.isArray(oaiPrompts) && oaiPrompts.length) {
          entries = normalizePresetPrompts({ prompts: oaiPrompts });
          sourceLabel = '酒馆当前激活预设 (ChatCompletion)';
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取酒馆预设失败:', e);
      state.presetLoadStatus = `读取预设失败：${e.message}`;
      return;
    }

    state.presetNames = Array.from(new Set(names));
    state.presetEntries = entries;

    if (entries.length) {
      // 如果尚未手动勾选过，默认选中所有在酒馆中已启用的非空条目
      const validIds = new Set(entries.map(e => e.id));
      const kept = (state.config.selectedPresetPromptIds || []).filter(id => validIds.has(id));
      if (!kept.length && (!state.config.selectedPresetPromptIds || !state.config.selectedPresetPromptIds.length)) {
        state.config.selectedPresetPromptIds = entries.filter(e => e.enabled).map(e => e.id);
      }
      state.presetLoadStatus = `已读取 ${sourceLabel}：共 ${entries.length} 条有效预设条目`;
    } else {
      state.presetLoadStatus = '未读取到预设条目（请确认酒馆已加载 Chat Completion 预设且开启酒馆助手预设权限）';
    }
  }

  async function buildSelectedPresetMessages() {
    if (!state.config.useTavernPreset) return [];
    if (!state.presetEntries.length) {
      await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
    }
    if (!state.presetEntries.length) return [];

    const selectedSet = new Set(state.config.selectedPresetPromptIds || []);
    const chosen = selectedSet.size
      ? state.presetEntries.filter(e => selectedSet.has(e.id))
      : state.presetEntries.filter(e => e.enabled);

    return chosen.map(e => ({
      role: e.role,
      content: sanitizePromptText(e.content),
    })).filter(m => m.content);
  }

  // ==================== 4. 副 API 请求层（支持模型拉取 + Function Calling 工具调用 + 主 API 回退） ====================
  async function fetchSubApiModels(baseUrlInput, apiKeyInput) {
    const rawUrl = String(baseUrlInput || '').trim();
    const rawKey = String(apiKeyInput || '').trim();
    if (!rawUrl) {
      state.modelFetchStatus = '⚠ 请先填写副 API 接口地址';
      render();
      return;
    }
    state.modelFetchStatus = '正在读取模型列表...';
    render();
    try {
      const cleanBase = rawUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
      const modelsUrl = cleanBase.endsWith('/models') ? cleanBase : cleanBase + '/models';
      const headers = {};
      if (rawKey) headers.Authorization = `Bearer ${rawKey}`;
      const resp = await fetch(modelsUrl, { method: 'GET', headers });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status} ${errText.slice(0, 100)}`);
      }
      const data = await resp.json();
      let list = [];
      if (Array.isArray(data?.data)) {
        list = data.data.map(m => String(m?.id || m?.name || '').trim());
      } else if (Array.isArray(data?.models)) {
        list = data.models.map(m => String(m?.id || m?.name || '').replace(/^models\//, '').trim());
      } else if (Array.isArray(data)) {
        list = data.map(m => (typeof m === 'string' ? m.trim() : String(m?.id || m?.name || '').trim()));
      }
      const unique = Array.from(new Set(list.filter(Boolean))).sort((a, b) => a.localeCompare(b));
      if (!unique.length) throw new Error('接口未返回可用模型列表');
      state.fetchedModels = unique;
      if (!state.config.model) state.config.model = unique[0];
      state.modelFetchStatus = `✓ 已读取 ${unique.length} 个模型，可在下方直接选择`;
    } catch (e) {
      state.modelFetchStatus = '读取失败：' + e.message;
    }
    render();
  }

  function stripAiNoise(raw) {
    return String(raw || '')
      .replace(/<(?:think|thought|reasoning)>[\s\S]*?<\/(?:think|thought|reasoning)>/gi, '')
      .replace(/<\/?tool_call>/gi, '')
      .replace(/^\s*```(?:json|text|markdown)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();
  }

  function tryParseJsonSafe(raw) {
    const cleaned = stripAiNoise(raw);
    if (!cleaned) return null;
    try { return JSON.parse(cleaned); } catch {}
    const objM = cleaned.match(/\{[\s\S]*\}/);
    if (objM) { try { return JSON.parse(objM[0]); } catch {} }
    const arrM = cleaned.match(/\[[\s\S]*\]/);
    if (arrM) { try { return JSON.parse(arrM[0]); } catch {} }
    return null;
  }

  async function callSubApi(systemPrompt, userPrompt, toolSpec = null, usePreset = false) {
    const { apiBaseUrl, apiKey, model, temperature, useToolCalling, customSystemPrompt } = state.config;
    const finalSystem = customSystemPrompt && customSystemPrompt.trim()
      ? `${systemPrompt}\n\n${customSystemPrompt.trim()}`
      : systemPrompt;

    // 优先使用用户配置的 OpenAI 兼容副 API
    if (apiBaseUrl && apiKey && model) {
      const cleanBase = apiBaseUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
      const endpoint = cleanBase + '/chat/completions';
      const presetMsgs = usePreset ? await buildSelectedPresetMessages() : [];
      const allMessages = [
        ...presetMsgs,
        { role: 'system', content: finalSystem },
        { role: 'user', content: userPrompt },
      ];
      const baseBody = {
        model,
        temperature: Number(temperature) || 0.85,
        messages: allMessages,
      };

      // 若在设置中开启了「工具调用」且本次请求提供了 toolSpec，优先以 Function Calling 结构化返回
      if (useToolCalling && toolSpec) {
        try {
          const toolBody = Object.assign({}, baseBody, {
            tools: [{ type: 'function', function: toolSpec }],
            tool_choice: { type: 'function', function: { name: toolSpec.name } },
          });
          const resp = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(toolBody),
          });
          if (resp.ok) {
            const data = await resp.json();
            const msg = data?.choices?.[0]?.message;
            const argsStr = msg?.tool_calls?.[0]?.function?.arguments || msg?.function_call?.arguments;
            if (argsStr) {
              const parsedArgs = typeof argsStr === 'string' ? tryParseJsonSafe(argsStr) : argsStr;
              if (parsedArgs && typeof parsedArgs === 'object') {
                return { __toolArgs: parsedArgs };
              }
            }
            if (msg?.content) return stripAiNoise(msg.content);
          }
        } catch (err) {
          console.warn('[AndroidPhone] 工具调用模式回退普通对话模式:', err);
        }
      }

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(baseBody),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`副API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data = await resp.json();
      const text = stripAiNoise(data?.choices?.[0]?.message?.content);
      if (!text) throw new Error('副API 返回内容为空');
      return text;
    }

    // 若未填副 API Key，尝试回退到酒馆助手内置 generateRaw（发送前再次清洗 EJS 标签，彻底杜绝编译报错）
    if (typeof generateRaw === 'function') {
      const presetMsgs = usePreset ? await buildSelectedPresetMessages() : [];
      const res = await generateRaw({
        ordered_prompts: [
          ...presetMsgs,
          { role: 'system', content: sanitizePromptText(finalSystem) },
          { role: 'user', content: sanitizePromptText(userPrompt) },
        ],
      });
      return String(res || '').trim();
    }

    throw new Error('请先在「设置 → API与记忆」中填写副 API 地址、Key 与模型名');
  }

  // ==================== 5. 业务逻辑（通讯 & 微博） ====================
  function ensureDynamicContacts() {
    const allKnown = [...FIXED_CHAR_NAMES, ...getOtherCharNames()];
    let changed = false;
    for (const name of allKnown) {
      const id = 'char_' + name;
      if (!state.chatData.contacts.some(c => c.type === 'single' && (c.id === id || c.name === name))) {
        state.chatData.contacts.push({
          id,
          type: 'single',
          name,
          members: [name],
          bio: FIXED_CHAR_NAMES.includes(name) ? '学园角色' : '剧情中登场的角色',
          messages: [],
          hiddenInChatList: false,
        });
        changed = true;
      }
    }
    if (changed) saveChatData();
  }

  function findStickerByNote(noteQuery) {
    const q = String(noteQuery || '').trim();
    if (!q || !state.stickers.length) return null;
    const exact = state.stickers.find(s => s.note.trim() === q);
    if (exact) return exact;
    return state.stickers.find(s => s.note.includes(q) || q.includes(s.note)) || null;
  }

  function pushParsedReplyMessages(session, sender, rawText, timeStr, replyLines) {
    const text = String(rawText || '').trim();
    if (!text) return;
    const tokenRe = /\[(表情|语音)[:：]\s*([^\]]+)\]/g;
    let lastIdx = 0;
    let match;
    let pushedAny = false;

    while ((match = tokenRe.exec(text)) !== null) {
      const before = text.slice(lastIdx, match.index).trim();
      if (before) {
        session.messages.push({ sender, isMe: false, type: 'text', text: before, time: timeStr });
        replyLines.push(`${sender}: ${before}`);
        pushedAny = true;
      }
      const kind = match[1];
      const payload = match[2].trim();
      if (kind === '表情') {
        const stk = findStickerByNote(payload);
        if (stk) {
          session.messages.push({
            sender,
            isMe: false,
            type: 'sticker',
            text: `[表情:${stk.note}]`,
            stickerUrl: stk.url,
            stickerNote: stk.note,
            time: timeStr,
          });
          replyLines.push(`${sender}: [表情:${stk.note}]`);
          pushedAny = true;
        } else {
          session.messages.push({ sender, isMe: false, type: 'text', text: `[表情:${payload}]`, time: timeStr });
          replyLines.push(`${sender}: [表情:${payload}]`);
          pushedAny = true;
        }
      } else if (kind === '语音') {
        const vm = payload.match(/^(\d{1,2})\s*[秒"”'sS]?\s*[|｜/]\s*(.+)$/);
        const transcript = (vm ? vm[2] : payload).trim();
        const duration = vm
          ? Math.max(1, Math.min(60, Number(vm[1]) || 4))
          : Math.max(2, Math.min(59, Math.round(transcript.length / 3.2)));
        if (transcript) {
          session.messages.push({
            sender,
            isMe: false,
            type: 'voice',
            text: `[语音 ${duration}"] ${transcript}`,
            duration,
            transcript,
            played: false,
            expanded: false,
            time: timeStr,
          });
          replyLines.push(`${sender}: [语音 ${duration}"] ${transcript}`);
          pushedAny = true;
        }
      }
      lastIdx = tokenRe.lastIndex;
    }

    const tail = text.slice(lastIdx).trim();
    if (tail || !pushedAny) {
      const finalTxt = tail || text;
      session.messages.push({ sender, isMe: false, type: 'text', text: finalTxt, time: timeStr });
      replyLines.push(`${sender}: ${finalTxt}`);
    }
  }

  // 仅发送本地消息或表情包（不触发副 API，支持连发多条消息和表情后再点「AI回复」）
  function queueChatMessage(chatId, text, stickerObj = null) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    const cleanInput = stickerObj ? `[表情:${stickerObj.note}]` : String(text || '').trim();
    if (!session || !cleanInput) return;

    const parsed = parseGameTime();
    if (stickerObj) {
      session.messages.push({
        sender: '我',
        isMe: true,
        type: 'sticker',
        text: cleanInput,
        stickerUrl: stickerObj.url,
        stickerNote: stickerObj.note,
        time: parsed.timeStr,
        unsynced: true,
      });
    } else {
      session.messages.push({
        sender: '我',
        isMe: true,
        type: 'text',
        text: cleanInput,
        time: parsed.timeStr,
        unsynced: true,
      });
    }
    state.chatStickerOpen = false;
    state.chatSyncStatus = '消息已发出，可继续输入或点击「AI回复」';
    saveChatData();
    render();
  }

  // 点击「AI回复」后，才执行类脑纪要索引、调用副 API 生成回复并写入时间戳世界书
  async function triggerAiReply(chatId) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    if (!session || state.chatSending) return;

    const parsed = parseGameTime();
    const pendingUserMsgs = session.messages.filter(m => m.isMe && m.unsynced);
    const latestUserText = pendingUserMsgs.length
      ? pendingUserMsgs.map(m => m.text).join('\n')
      : (session.messages[session.messages.length - 1]?.text || '发起日常问候');

    state.chatSending = true;
    state.chatSyncStatus = '正在检索类脑纪要与记忆...';
    render();

    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const recentSnippet = session.messages
        .slice(-5)
        .map(m => m.text)
        .join(' ');

      const [brain, acu] = await Promise.all([
        retrieveBrainMemories({
          members: session.members,
          queryText: `${latestUserText} ${recentSnippet}`,
          maxPersona: 5,
          maxMemories: 4,
        }),
        retrieveAcuSummaries({
          members: session.members,
          queryText: `${latestUserText} ${recentSnippet}`,
          storySnippet: storyCtx.slice(-500),
        }),
      ]);

      state.chatSyncStatus = acu.codes.length
        ? `已调取纪要 [${acu.codes.join(', ')}]，对方正在输入...`
        : '对方正在输入...';
      render();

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
        .slice(-12)
        .map(m => `${m.sender}: ${m.text}`)
        .join('\n');

      const isGroup = session.type === 'group';
      const stickerGuide = state.stickers.length
        ? `\n\n【可用微信表情包清单】\n${state.stickers
            .map(s => `- [表情:${s.note}]`)
            .join('\n')}\n如果当前情绪或语境合适，你可以在回复中自然插入上述精确格式的 [表情:备注]（可配文字也可单独发，不要编造清单外的表情）。`
        : '';

      const voiceGuide = `\n\n【微信语音条（偶尔使用）】\n当角色处于害羞、压低声音、迟疑、微喘、撒娇、催眠恍惚或情绪波动较大时，可偶尔发一条语音条，严格使用精确格式：[语音:秒数|语音转文字内容]（例如：[语音:6|那个……今天放学后，你能来图书馆一趟吗？]）。日常普通回复仍以文字为主，不要每轮都发语音。`;

      const systemPrompt = (isGroup
        ? `你正在扮演手机群聊「${session.name}」里的角色们（成员：${session.members.join('、')}）。请结合人设、当前数值状态与最近正文剧情，以自然真实的手机聊天口吻回复。严格按每行「角色名：消息内容」的格式输出 1 到 4 条简短回复，不要输出旁白或多余解释。`
        : `你正在扮演「${session.name}」在手机微信中与用户私聊。请严格贴合人设、当前好感度/催眠深度/暗示与最近正文剧情，用自然真实的手机聊天短句回复，不要输出动作描写或多余前后缀。\n模拟真人连发微信的习惯：你可以将一次回复拆分为 1 到 4 条简短消息，每条消息单独占一行（不要加序号或引号）。`) + stickerGuide + voiceGuide;

      const userPrompt = [
        `【当前世界】时间：${state.statData?.世界?.当前时间 || '未知'}；地点：${state.statData?.世界?.当前地点 || '未知'}；章节：${state.statData?.世界?.当前章节 || '第1章'}`,
        `【角色状态】\n${memberStates}`,
        brain.personaCtx ? `【世界书人设与背景】\n${brain.personaCtx}` : '',
        acu.text ? `【蓝灯→绿灯精确索引纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.memoryCtx ? `【往期微信聊天记录与关联记忆】\n${brain.memoryCtx}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【本次微信聊天上下文】\n${recentChat}`,
        `请结合人设、索引到的历史记忆与最近剧情，回复用户最新发来的消息。`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const chatToolSpec = {
        name: 'submit_chat_reply',
        description: '提交一条或多条微信聊天回复消息（支持连发多条短句及表情标记）',
        parameters: {
          type: 'object',
          properties: {
            messages: {
              type: 'array',
              description: '按发送顺序排列的 1 到 4 条简短消息',
              items: {
                type: 'object',
                properties: {
                  sender: { type: 'string', description: '发送者角色名' },
                  text: { type: 'string', description: '消息正文，可包含 [表情:备注] 或 [语音:秒数|转文字内容]' },
                },
                required: ['sender', 'text'],
              },
            },
          },
          required: ['messages'],
        },
      };

      const replyRes = await callSubApi(systemPrompt, userPrompt, chatToolSpec, true);
      const replyLines = [];

      let structuredMsgs =
        replyRes && typeof replyRes === 'object' && Array.isArray(replyRes.__toolArgs?.messages)
          ? replyRes.__toolArgs.messages
          : null;

      // 兜底防代码串：若某些中转把工具调用 JSON 直接塞进了 content，自动解析提取正文而非原样输出 JSON
      if (!structuredMsgs && typeof replyRes === 'string') {
        const cleanedRaw = stripAiNoise(replyRes);
        if (/^[{\[]/.test(cleanedRaw)) {
          const maybeJson = tryParseJsonSafe(cleanedRaw);
          if (maybeJson && Array.isArray(maybeJson.messages)) {
            structuredMsgs = maybeJson.messages;
          } else if (maybeJson && Array.isArray(maybeJson.arguments?.messages)) {
            structuredMsgs = maybeJson.arguments.messages;
          } else if (Array.isArray(maybeJson)) {
            structuredMsgs = maybeJson.map(it =>
              typeof it === 'string' ? { sender: session.name, text: it } : it
            );
          }
        }
      }

      if (structuredMsgs && structuredMsgs.length) {
        for (const item of structuredMsgs) {
          const sender = isGroup ? String(item?.sender || session.members[0]).trim() : session.name;
          const content = String(item?.text || item?.content || '').trim();
          if (content) pushParsedReplyMessages(session, sender, content, parsed.timeStr, replyLines);
        }
      } else {
        const replyRaw = stripAiNoise(replyRes);
        const lines = replyRaw.split('\n').map(s => s.trim()).filter(Boolean);
        if (isGroup) {
          for (const line of lines) {
            const match = line.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
            const sender = match ? match[1].trim() : session.members[0];
            const content = match ? match[2].trim() : line;
            pushParsedReplyMessages(session, sender, content, parsed.timeStr, replyLines);
          }
        } else {
          // 私聊支持按换行拆分为多条连续气泡（最多 5 条防刷屏）
          const chunks = lines.length ? lines.slice(0, 5) : [replyRaw];
          for (const chunk of chunks) {
            pushParsedReplyMessages(session, session.name, chunk, parsed.timeStr, replyLines);
          }
        }
      }

      // 标记本轮用户消息已同步
      const userLines = pendingUserMsgs.map(m => `我: ${m.text}`);
      pendingUserMsgs.forEach(m => { delete m.unsynced; });
      saveChatData();

      const idxTip = acu.codes.length
        ? `已索引纪要 ${acu.codes.join(',')}`
        : brain.hitCount > 0
          ? `已索引 ${brain.hitCount} 条记忆`
          : '已关联正文';

      if (state.config.autoSaveLorebook) {
        const transcript = [...userLines, ...replyLines].join('\n');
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

  async function generateWeiboFeed(topicHint = '') {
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

      const charStates = FIXED_CHAR_NAMES
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」`;
        })
        .filter(Boolean)
        .join('\n');

      const systemPrompt = `你是校园微博/论坛内容生成器。请根据当前世界时间、角色人设、MVU数值状态与最新正文剧情，生成 3 条贴合校园日常与剧情氛围的微博动态。
【重要要求】
1. 不要全是无关路人！每次生成的 3 条帖子中，至少 1~2 条应由世界书里登场的角色本人发帖（例如静内萤火、日高舞夜、鹦川流衣、丰乡沙流、富川紫云、田浦汐见，或世界书/剧情中的其他具名角色），评论区也应有世界书角色亲自下场互动，口吻必须严格符合各自人设及当前好感度/催眠状态。
2. 普通校友或校园网友发帖/评论时，必须使用自然真实的网名（例如「早八必睡星人」「天台吹风的猫」「食堂抢不到炸鸡」「糖分补给站」等），严禁使用「路人甲」「学生乙」「匿名同学」「校园路人」这类生硬代称。
必须严格输出合法 JSON 数组（不要加 markdown 代码块或多余说明），格式如下：
[
  {
    "author": "世界书角色本名 或 自然的校园网友网名",
    "tag": "校园日常/学生会动态/学园树洞等",
    "time": "HH:MM",
    "content": "帖子正文",
    "likes": 18,
    "comments": [
      { "author": "世界书角色本名 或 自然的网友网名", "content": "评论内容" }
    ]
  }
]`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}`,
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书参考】\n${loreCtx.slice(0, 1800)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        topicHint ? `请围绕热搜话题「${topicHint}」生成 3 条新的校园微博动态（包含世界书角色亲自发帖/评论以及真实网名的校友互动），正文带 #${topicHint}# 标签。` : `请生成 3 条新的校园微博动态（包含世界书角色亲自发帖/评论以及真实网名的校友互动），可自然带有 #话题# 标签。`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const weiboToolSpec = {
        name: 'submit_weibo_posts',
        description: '提交生成的 3 条校园微博动态',
        parameters: {
          type: 'object',
          properties: {
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  author: { type: 'string' },
                  tag: { type: 'string' },
                  time: { type: 'string' },
                  content: { type: 'string' },
                  likes: { type: 'number' },
                  comments: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        author: { type: 'string' },
                        content: { type: 'string' },
                      },
                      required: ['author', 'content'],
                    },
                  },
                },
                required: ['author', 'content'],
              },
            },
          },
          required: ['posts'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, weiboToolSpec, true);
      let items = [];
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.posts)) {
        items = res.__toolArgs.posts;
      } else {
        const parsedJson = tryParseJsonSafe(res);
        if (Array.isArray(parsedJson)) items = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.posts)) items = parsedJson.posts;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.posts)) items = parsedJson.arguments.posts;
        else throw new Error('返回内容不是有效的微博 JSON 数据');
      }

      if (Array.isArray(items) && items.length) {
        const mapped = items.map((p, idx) => ({
          id: `wb_${Date.now()}_${idx}`,
          author: String(p.author || '匿名同学'),
          tag: String(p.tag || '校园热议'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 30 + 3),
          reposts: Number(p.reposts) || Math.floor(Math.random() * 6),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map(c => ({ author: String(c.author || '路人'), content: String(c.content || '') }))
            : [],
        }));
        state.weiboData.posts = [...mapped, ...state.weiboData.posts].slice(0, 30);
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('生成微博失败：' + e.message);
    } finally {
      state.weiboLoading = false;
      render();
    }
  }

  async function generateWeiboReactions(post, triggerType = 'post', userComment = '') {
    if (!post || state.weiboReactingId) return;
    state.weiboReactingId = post.id;
    render();

    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
      const relevantMembers = Array.from(
        new Set([
          ...(post.author && post.author !== '我' ? [post.author] : []),
          ...FIXED_CHAR_NAMES,
        ])
      );
      const [loreCtx, acu] = await Promise.all([
        getLorebookPersona(relevantMembers),
        retrieveAcuSummaries({
          members: relevantMembers,
          queryText: (post.content || '') + ' ' + (userComment || ''),
          storySnippet: storyCtx.slice(-600),
        }),
      ]);
      const parsed = parseGameTime();

      const charStates = relevantMembers
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」`;
        })
        .filter(Boolean)
        .join('\n');

      const existingCmts = (post.comments || [])
        .slice(-8)
        .map(c => `${c.author}：${c.content}`)
        .join('\n');

      const systemPrompt =
        triggerType === 'post'
          ? `你是校园微博互动生成器。主角（我）刚刚发了一条校园微博，请结合当前剧情、角色好感度/催眠状态与世界书人设，生成 2~4 条自然真实的评论。
【重要要求】
1. 优先让世界书里登场的角色（如静内萤火、日高舞夜、鹦川流衣、丰乡沙流、富川紫云、田浦汐见或剧情中的其他具名角色）亲自来评论互动，口吻严格贴合其性格及当前对主角的好感度/催眠状态。
2. 如需普通校友评论，必须使用自然真实的网名（如「糖分补给站」「早八必睡星人」等），严禁使用「路人甲」「校园路人」「学生乙」等生硬称呼。
必须严格输出合法 JSON 对象（不要加 markdown 代码块或多余说明），格式如下：
{
  "addLikes": 5,
  "comments": [
    { "author": "世界书角色本名 或 自然的网友网名", "content": "评论内容" }
  ]
}`
          : `你是校园微博评论回复生成器。主角（我）刚刚在「${post.author}」的微博下发表了评论，请结合当前剧情、角色好感度/催眠状态与世界书人设，生成 1~3 条自然真实的后续回复。
【重要要求】
1. 优先由原博作者「${post.author}」以及相关的世界书角色（如静内萤火、日高舞夜、鹦川流衣等）亲自回复互动，口吻严格贴合各自人设与当前对主角的关系。
2. 普通校友回复时必须使用自然真实的网名，严禁使用「路人甲」「校园路人」「学生乙」等生硬称呼。
必须严格输出合法 JSON 对象（不要加 markdown 代码块或多余说明），格式如下：
{
  "addLikes": 1,
  "comments": [
    { "author": "世界书角色本名 或 自然的网友网名", "content": "回复内容" }
  ]
}`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}`,
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书参考】\n${loreCtx.slice(0, 1800)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【目标微博】\n作者：${post.author}\n内容：${post.content}`,
        existingCmts ? `【已有评论】\n${existingCmts}` : '',
        triggerType === 'post'
          ? '请为这条新微博生成 2~4 条贴合人物性格与当前关系的评论。'
          : `主角（我）刚刚评论了：「${userComment}」。请生成 1~3 条自然回应这条评论的互动回复。`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const reactToolSpec = {
        name: 'submit_weibo_reactions',
        description: '提交校园微博的新增评论与点赞数',
        parameters: {
          type: 'object',
          properties: {
            addLikes: { type: 'number' },
            comments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  author: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['author', 'content'],
              },
            },
          },
          required: ['comments'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, reactToolSpec, true);
      let parsedObj = null;
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.comments)) {
        parsedObj = res.__toolArgs;
      } else {
        const parsedJson = tryParseJsonSafe(res);
        if (parsedJson && Array.isArray(parsedJson.comments)) {
          parsedObj = parsedJson;
        } else if (parsedJson && Array.isArray(parsedJson.arguments?.comments)) {
          parsedObj = parsedJson.arguments;
        } else if (Array.isArray(parsedJson)) {
          parsedObj = { addLikes: 0, comments: parsedJson };
        }
      }

      if (parsedObj && Array.isArray(parsedObj.comments) && parsedObj.comments.length) {
        const addLikes = Math.max(0, Number(parsedObj.addLikes) || 0);
        post.likes = (Number(post.likes) || 0) + addLikes;
        parsedObj.comments.forEach(c => {
          const text = String(c?.content || '').trim();
          if (text) {
            post.comments.push({
              author: String(c?.author || '校园路人').trim() || '校园路人',
              content: text,
            });
          }
        });
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('微博副 API 互动生成失败：' + e.message);
    } finally {
      state.weiboReactingId = null;
      render();
    }
  }

  // ==================== 6. 作用域 Light DOM 挂载、写实矢量壁纸与高还原样式 ====================
  // 放弃 Shadow DOM，改用带严格 #st-android-phone-host 作用域前缀的 Light DOM：
  // 这样点击输入框时 parentDoc.activeElement 就是真实的 <input>/<textarea>，
  // SillyTavern 主页面的快捷键/自动聚焦逻辑会原生识别正在打字，彻底消除 PC 需长按左键才能输入的问题。
  const host = parentDoc.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999;';
  parentDoc.body.appendChild(host);

  const $id = id => host.querySelector('#' + id);
  const $q = sel => host.querySelector(sel);
  const $qa = sel => host.querySelectorAll(sel);

  // 内置 5 款原创安卓写实风景/质感矢量壁纸（采用单引号 + JS DOM 直赋，彻底修复切换失效）
  function svgBgUrl(svgStr) {
    return `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr.trim())}')`;
  }

  const WALLPAPERS = [
    {
      id: 'alpine_dawn',
      name: '晨曦山峦',
      preview: 'linear-gradient(180deg, #1b2845 0%, #4b6584 42%, #d19c7b 74%, #1f2433 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#141e38"/>
              <stop offset="40%" stop-color="#354f73"/>
              <stop offset="70%" stop-color="#c98e74"/>
              <stop offset="100%" stop-color="#191d2b"/>
            </linearGradient>
            <radialGradient id="sun" cx="68%" cy="46%" r="36%">
              <stop offset="0%" stop-color="#ffe7c2" stop-opacity="0.72"/>
              <stop offset="100%" stop-color="#e59d7a" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sky)"/>
          <circle cx="265" cy="390" r="165" fill="url(#sun)"/>
          <path d="M0 510 L75 430 L155 478 L255 395 L340 462 L390 432 L390 844 L0 844 Z" fill="#2a344d" opacity="0.88"/>
          <path d="M0 585 L105 510 L195 555 L305 475 L390 540 L390 844 L0 844 Z" fill="#1d2438"/>
          <path d="M0 675 L130 618 L255 660 L390 600 L390 844 L0 844 Z" fill="#111624"/>
        </svg>
      `),
    },
    {
      id: 'sky_clouds',
      name: '晴空微云',
      preview: 'linear-gradient(180deg, #1d5fa7 0%, #5ca0d3 55%, #b8d8f0 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#185296"/>
              <stop offset="52%" stop-color="#4e91c9"/>
              <stop offset="100%" stop-color="#bddcf2"/>
            </linearGradient>
            <radialGradient id="cld" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.58"/>
              <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#csky)"/>
          <ellipse cx="90" cy="540" rx="190" ry="75" fill="url(#cld)"/>
          <ellipse cx="290" cy="610" rx="210" ry="85" fill="url(#cld)"/>
          <ellipse cx="190" cy="740" rx="260" ry="110" fill="url(#cld)"/>
        </svg>
      `),
    },
    {
      id: 'neon_rain',
      name: '霓虹夜雨',
      preview: 'linear-gradient(180deg, #0d1126 0%, #1d1a46 48%, #3c1854 82%, #0a0b14 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="nr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0b1024"/>
              <stop offset="55%" stop-color="#1b1842"/>
              <stop offset="100%" stop-color="#0b0c16"/>
            </linearGradient>
            <radialGradient id="p1" cx="24%" cy="34%" r="48%">
              <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="p2" cx="80%" cy="66%" r="50%">
              <stop offset="0%" stop-color="#ec4899" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="#ec4899" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#nr)"/>
          <circle cx="95" cy="290" r="200" fill="url(#p1)"/>
          <circle cx="310" cy="560" r="210" fill="url(#p2)"/>
          <g stroke="#ffffff" stroke-opacity="0.08" stroke-width="1.2">
            <line x1="50" y1="80" x2="36" y2="170"/><line x1="145" y1="140" x2="132" y2="230"/>
            <line x1="255" y1="90" x2="242" y2="185"/><line x1="335" y1="210" x2="322" y2="305"/>
            <line x1="90" y1="440" x2="76" y2="540"/><line x1="280" y1="470" x2="266" y2="565"/>
          </g>
        </svg>
      `),
    },
    {
      id: 'forest_mist',
      name: '静谧森雾',
      preview: 'linear-gradient(180deg, #132a2e 0%, #244b4c 52%, #0c1c1e 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="fm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#102529"/>
              <stop offset="50%" stop-color="#264e4d"/>
              <stop offset="100%" stop-color="#0b181a"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#fm)"/>
          <path d="M0 540 Q 110 490 210 535 T 390 520 L 390 844 L 0 844 Z" fill="#183637" opacity="0.85"/>
          <path d="M0 640 Q 140 595 260 645 T 390 620 L 390 844 L 0 844 Z" fill="#0e2426"/>
        </svg>
      `),
    },
    {
      id: 'slate_minimal',
      name: '深岩极简',
      preview: 'linear-gradient(180deg, #1f2430 0%, #2e3442 55%, #12151c 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#222733"/>
              <stop offset="55%" stop-color="#2c3342"/>
              <stop offset="100%" stop-color="#11141c"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sm)"/>
          <circle cx="310" cy="180" r="180" fill="#ffffff" opacity="0.04"/>
          <circle cx="70" cy="680" r="210" fill="#ffffff" opacity="0.03"/>
        </svg>
      `),
    },
  ];

  function applyHomeWallpaper(screenEl) {
    if (!screenEl) return;
    if (state.config.customWallpaper) {
      screenEl.style.backgroundImage = `linear-gradient(180deg, rgba(10,12,24,0.24), rgba(10,12,24,0.38)), url('${state.config.customWallpaper.replace(/'/g, "\\'")}')`;
      screenEl.style.backgroundSize = 'cover';
      screenEl.style.backgroundPosition = 'center';
      return;
    }
    const wp = WALLPAPERS.find(w => w.id === state.config.wallpaperPreset) || WALLPAPERS[0];
    screenEl.style.backgroundImage = wp.bgValue;
    screenEl.style.backgroundSize = 'cover';
    screenEl.style.backgroundPosition = 'center';
  }

  // 高精细度矢量 SVG 图标集（含正版风格微博大眼标、微信双气泡、机械齿轮等）
  const ICONS = {
    signal: `<svg width="14" height="11" viewBox="0 0 16 12" fill="currentColor"><rect x="0" y="8" width="2.5" height="4" rx="0.8"/><rect x="4.2" y="5.5" width="2.5" height="6.5" rx="0.8"/><rect x="8.4" y="3" width="2.5" height="9" rx="0.8"/><rect x="12.6" y="0.5" width="2.5" height="11.5" rx="0.8"/></svg>`,
    wifi: `<svg width="14" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.2 9.2 0 0 1 13 0"/><path d="M4.2 7a5.4 5.4 0 0 1 7.6 0"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    battery: `<svg width="20" height="11" viewBox="0 0 24 12" fill="none"><rect x="0.8" y="1" width="19.4" height="10" rx="2.6" stroke="currentColor" stroke-width="1.3" opacity="0.85"/><rect x="2.6" y="2.8" width="14.2" height="6.4" rx="1.2" fill="currentColor"/><path d="M21.8 4.2v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/></svg>`,
    characters: `<svg width="28" height="28" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8.2" r="3.8"/><path d="M5 19.5c0-3.4 3.1-5.8 7-5.8s7 2.4 7 5.8v.5H5v-.5z"/></svg>`,
    timetable: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="16" rx="3" fill="#fff" fill-opacity="0.92"/><rect x="3" y="4.5" width="18" height="5" rx="2" fill="#4f46e5"/><circle cx="7.5" cy="3.5" r="1.2" fill="#fff"/><circle cx="16.5" cy="3.5" r="1.2" fill="#fff"/><rect x="6" y="12" width="3.5" height="2.6" rx="0.8" fill="#6366f1"/><rect x="10.8" y="12" width="3.5" height="2.6" rx="0.8" fill="#a5b4fc"/><rect x="15.5" y="12" width="2.8" height="2.6" rx="0.8" fill="#6366f1"/><rect x="6" y="16" width="5.5" height="2.4" rx="0.8" fill="#c7d2fe"/><rect x="12.8" y="16" width="5.5" height="2.4" rx="0.8" fill="#818cf8"/></svg>`,
    wechat: `<svg width="31" height="31" viewBox="0 0 24 24" fill="#fff"><path d="M9.2 4.3C5.1 4.3 1.8 7.1 1.8 10.6c0 1.9 1 3.7 2.7 4.8l-.7 2.3 2.5-1.3c.9.2 1.9.4 2.9.4.3 0 .6 0 .9-.1-.2-.6-.3-1.2-.3-1.9 0-3.3 3-6 6.8-6 .3 0 .7 0 1 .1C16.8 6.3 13.3 4.3 9.2 4.3zm-2.4 5.1a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4.8 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/><path d="M16.5 9.9c-3.2 0-5.8 2.2-5.8 4.9s2.6 4.9 5.8 4.9c.7 0 1.4-.1 2.1-.3l2 1-.5-1.9c1.3-.9 2.2-2.2 2.2-3.7 0-2.7-2.6-4.9-5.8-4.9zm-1.9 4.2a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76zm3.8 0a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76z"/></svg>`,
    // 高还原微博矢量大眼标 + 橘色波纹
    weibo: `<svg width="34" height="34" viewBox="0 0 36 36" fill="none"><path d="M23.2 8.2c3.5.4 6.2 3.1 6.6 6.6" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M23.5 11.8c1.7.3 3 1.6 3.3 3.3" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M16.2 11.4c-3.6 1.5-8.9 6.1-8.9 10.6 0 4.4 4.8 7.5 11.1 7.5 7 0 12.1-3.6 12.1-7.8 0-2.3-1.9-3.9-4.5-4.1.7-1.7.1-3.4-1.7-3.8-1.4-.3-3.1.2-4.6 1 .5-2.1-.6-4.6-3.5-3.4z" fill="#e6162d"/><ellipse cx="17.1" cy="22.1" rx="6.6" ry="4.5" fill="#fff"/><circle cx="15.9" cy="22.2" r="2.9" fill="#18181b"/><circle cx="14.9" cy="21.2" r="1" fill="#fff"/><circle cx="17.2" cy="23.1" r="0.55" fill="#fff"/></svg>`,
    settings: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.2" stroke="#475569" stroke-width="2.2" stroke-dasharray="2.4 2.1"/><circle cx="12" cy="12" r="5.5" fill="#e2e8f0" stroke="#334155" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="#475569"/></svg>`,
    phoneFab: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`,
    back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    plusCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    smile: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5c1 1.6 2.3 2.3 3.5 2.3s2.5-.7 3.5-2.3"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
    search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>`,
    refresh: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    wxTabChat: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.8 3 2.5 6.6 2.5 11c0 2.3 1.2 4.4 3.1 5.9l-.9 2.9 3.1-1.5c1.3.4 2.7.7 4.2.7 5.2 0 9.5-3.6 9.5-8S17.2 3 12 3z"/></svg>`,
    wxTabContacts: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    wbHome: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
    wbMsg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbMe: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    wbRepost: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
    wbComment: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbLike: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
  };

  const CSS = `
    #st-android-phone-host {
      position: fixed !important;
      inset: 0 !important;
      pointer-events: none !important;
      z-index: 99999 !important;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif !important;
      font-size: 14px;
      line-height: 1.4;
      color: #f4f2f8;
      text-align: left;
      text-shadow: none;
    }
    #st-android-phone-host *,
    #st-android-phone-host *::before,
    #st-android-phone-host *::after {
      box-sizing: border-box;
    }
    #st-android-phone-host button,
    #st-android-phone-host input,
    #st-android-phone-host textarea,
    #st-android-phone-host select {
      font-family: inherit;
      box-shadow: none;
      margin: 0;
      min-width: 0;
      max-width: none;
      text-shadow: none;
      outline: none;
    }
    #st-android-phone-host input:not([type="checkbox"]):not([type="radio"]),
    #st-android-phone-host textarea,
    #st-android-phone-host select {
      -webkit-appearance: none;
      appearance: none;
    }
    #st-android-phone-host select {
      -webkit-appearance: auto;
      appearance: auto;
    }

    #st-android-phone-host * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    #st-android-phone-host { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif; color: #f4f2f8; }

    /* 可拖动悬浮胶囊 */
    #st-android-phone-host .fab-wrap {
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
    #st-android-phone-host .fab-drag-handle {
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
    #st-android-phone-host .fab-drag-handle:active { cursor: grabbing; color: #fff; background: rgba(255, 255, 255, 0.08); }
    #st-android-phone-host .fab-open-btn {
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
    #st-android-phone-host .fab-open-btn:active { background: rgba(255, 255, 255, 0.12); }
    #st-android-phone-host .fab-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; }

    /* 旗舰机悬浮机身 */
    #st-android-phone-host .phone-window {
      pointer-events: auto;
      position: fixed;
      width: 372px;
      max-width: calc(100vw - 14px);
      height: 736px;
      max-height: calc(100vh - 20px);
      border-radius: 42px;
      padding: 8px;
      background: linear-gradient(155deg, #2d3142, #0f111a 60%, #232635);
      box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72), 0 0 0 1.2px rgba(255, 255, 255, 0.18);
      display: flex;
      flex-direction: column;
    }
    #st-android-phone-host input, #st-android-phone-host textarea, #st-android-phone-host select {
      user-select: text !important;
      -webkit-user-select: text !important;
      pointer-events: auto;
    }
    #st-android-phone-host .android-screen {
      flex: 1;
      min-height: 0;
      border-radius: 34px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
      background: linear-gradient(180deg, #131830 0%, #1c1542 40%, #2f124c 78%, #10061a 100%);
    }
    #st-android-phone-host .android-screen.light-mode { background: #EDEDED; color: #191919; }
    #st-android-phone-host .android-screen.weibo-light { background: #FFFFFF; color: #191919; }

    /* 状态栏（顶栏拖动区） */
    #st-android-phone-host .sys-bar {
      height: 36px;
      padding: 0 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12.5px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.96);
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      flex-shrink: 0;
      cursor: grab;
      touch-action: none;
      position: relative;
      z-index: 6;
    }
    #st-android-phone-host .sys-bar:active { cursor: grabbing; }
    #st-android-phone-host .android-screen.light-mode .sys-bar { background: #EDEDED; color: #191919; text-shadow: none; }
    #st-android-phone-host .android-screen.weibo-light .sys-bar { background: #FFFFFF; color: #191919; text-shadow: none; }
    #st-android-phone-host .sys-drag-pill {
      position: absolute;
      left: 50%;
      top: 9px;
      transform: translateX(-50%);
      width: 68px;
      height: 18px;
      border-radius: 99px;
      background: #0c0d12;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
      pointer-events: none;
    }
    #st-android-phone-host .sys-icons { display: flex; align-items: center; gap: 6px; }
    #st-android-phone-host .close-phone-btn {
      margin-left: 4px;
      background: rgba(255, 255, 255, 0.2);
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
    }
    #st-android-phone-host .android-screen.light-mode .close-phone-btn, #st-android-phone-host .android-screen.weibo-light .close-phone-btn { background: rgba(0, 0, 0, 0.08); }

    /* 内容视口 */
    #st-android-phone-host .screen-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 10px 16px 14px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
      user-select: text;
    }
    #st-android-phone-host .screen-body.home-mode {
      display: flex;
      flex-direction: column;
      padding: 10px 16px 10px;
      overflow: hidden;
    }
    #st-android-phone-host .screen-body.full-app-mode {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    /* 底部手势横条 */
    #st-android-phone-host .gesture-bar {
      height: 20px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    #st-android-phone-host .android-screen.light-mode .gesture-bar { background: #F7F7F7; }
    #st-android-phone-host .android-screen.weibo-light .gesture-bar { background: #FFFFFF; }
    #st-android-phone-host .gesture-pill {
      width: 116px;
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.65);
      transition: width 0.15s;
    }
    #st-android-phone-host .android-screen.light-mode .gesture-pill, #st-android-phone-host .android-screen.weibo-light .gesture-pill { background: rgba(0, 0, 0, 0.28); }

    /* ── 标准现代安卓主页（原创 Material You 风格） ── */
    #st-android-phone-host .android-hero {
      padding: 20px 6px 18px;
      color: #fff;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    }
    #st-android-phone-host .android-clock {
      font-size: 56px;
      font-weight: 300;
      letter-spacing: -1.5px;
      line-height: 1;
    }
    #st-android-phone-host .android-date {
      margin-top: 8px;
      font-size: 14.5px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.92);
    }
    #st-android-phone-host .android-meta-bar {
      margin: 0 0 22px;
      padding: 10px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      border: 1px solid rgba(255, 255, 255, 0.22);
      backdrop-filter: blur(18px);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: #fff;
      font-size: 12px;
      cursor: pointer;
    }
    #st-android-phone-host .android-meta-left {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #st-android-phone-host .android-meta-pill {
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.26);
      font-size: 11px;
      flex-shrink: 0;
    }

    #st-android-phone-host .app-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px 8px;
      padding: 4px 0;
    }
    #st-android-phone-host .app-tile {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      background: transparent;
      border: none;
      color: #fff;
      padding: 0;
    }
    #st-android-phone-host .app-icon {
      width: 54px;
      height: 54px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.32);
      transition: transform 0.16s ease;
      position: relative;
      overflow: hidden;
    }
    #st-android-phone-host .app-tile:hover .app-icon { transform: scale(1.06); }
    #st-android-phone-host .app-tile:active .app-icon { transform: scale(0.94); }
    #st-android-phone-host .app-name {
      font-size: 11.5px;
      font-weight: 500;
      color: #fff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
      white-space: nowrap;
    }
    #st-android-phone-host .ic-cal-dyn { background: #ffffff; flex-direction: column; justify-content: center; }
    #st-android-phone-host .ic-cal-wk { font-size: 9.5px; font-weight: 700; color: #e11d48; line-height: 1.1; }
    #st-android-phone-host .ic-cal-day { font-size: 25px; font-weight: 600; color: #18181b; line-height: 1.05; margin-top: 1px; }
    #st-android-phone-host .ic-char { background: linear-gradient(145deg, #f43f8e, #db2777); }
    #st-android-phone-host .ic-table { background: linear-gradient(145deg, #6366f1, #4338ca); }
    #st-android-phone-host .ic-chat { background: linear-gradient(145deg, #1ad46f, #06ad56); }
    #st-android-phone-host .ic-weibo { background: linear-gradient(145deg, #fde047, #facc15); }
    #st-android-phone-host .ic-set { background: linear-gradient(145deg, #e2e8f0, #94a3b8); }

    #st-android-phone-host .home-spacer { flex: 1; }
    #st-android-phone-host .home-dock {
      margin-top: 10px;
      padding: 10px 14px;
      border-radius: 26px;
      background: rgba(15, 20, 32, 0.36);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(20px);
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      align-items: center;
    }
    #st-android-phone-host .home-dock .app-icon { width: 48px; height: 48px; border-radius: 14px; }

    /* ── 通用暗色 App（日历/人物/课程/设置） ── */
    #st-android-phone-host .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    #st-android-phone-host .app-head-left { display: flex; align-items: center; gap: 6px; }
    #st-android-phone-host .icon-back-btn {
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.9);
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    #st-android-phone-host .icon-back-btn:hover { background: rgba(255, 255, 255, 0.1); }
    #st-android-phone-host .app-title { font-size: 16px; font-weight: 600; }
    #st-android-phone-host .btn-sm {
      padding: 5px 11px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    #st-android-phone-host .btn-sm:hover { background: rgba(255, 255, 255, 0.22); }
    #st-android-phone-host .btn-sm:disabled { opacity: 0.45; cursor: not-allowed; }
    #st-android-phone-host .pill-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: rgba(255, 223, 133, 0.18);
      color: #ffdf85;
      border: 1px solid rgba(255, 223, 133, 0.3);
    }
    #st-android-phone-host .card {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 14px;
      padding: 13px;
      margin-bottom: 10px;
    }

    /* ── 人物状态 & 掀衣掀裙小游戏 ── */
    #st-android-phone-host .seg-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: rgba(0, 0, 0, 0.3);
      padding: 4px;
      border-radius: 11px;
      margin-bottom: 12px;
    }
    #st-android-phone-host .seg-btn {
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.68);
      padding: 7px 4px;
      border-radius: 8px;
      font-size: 12px;
      cursor: pointer;
    }
    #st-android-phone-host .seg-btn.active { background: rgba(255, 255, 255, 0.18); color: #fff; font-weight: 600; }
    #st-android-phone-host .char-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 12px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      margin-bottom: 8px;
      cursor: pointer;
    }
    #st-android-phone-host .char-card:hover { background: rgba(255, 255, 255, 0.12); }
    #st-android-phone-host .avatar {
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
    #st-android-phone-host .char-meta { flex: 1; min-width: 0; }
    #st-android-phone-host .char-name-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 600; }
    #st-android-phone-host .char-sub { font-size: 11.5px; color: rgba(255, 255, 255, 0.65); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #st-android-phone-host .mini-bars { display: flex; gap: 8px; margin-top: 5px; font-size: 10.5px; color: #ffdf85; }
    #st-android-phone-host .prog-track { height: 7px; border-radius: 99px; background: rgba(0, 0, 0, 0.45); overflow: hidden; margin-top: 4px; }
    #st-android-phone-host .prog-favor { height: 100%; background: linear-gradient(90deg, #d99b1e, #ffdf85); }
    #st-android-phone-host .prog-hypno { height: 100%; background: linear-gradient(90deg, #8b3dff, #e0aaff); }
    #st-android-phone-host .sub-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 10px 0; }
    #st-android-phone-host .sub-tab {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid transparent;
      color: rgba(255, 255, 255, 0.68);
      padding: 6px 2px;
      border-radius: 8px;
      font-size: 11.5px;
      cursor: pointer;
    }
    #st-android-phone-host .sub-tab.active { color: #ffdf85; border-color: rgba(255, 223, 133, 0.4); background: rgba(255, 255, 255, 0.14); }
    #st-android-phone-host .garment-mode-bar { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-bottom: 10px; }
    #st-android-phone-host .garment-mode-btn {
      padding: 7px 8px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: rgba(255, 255, 255, 0.72);
      font-size: 12px;
      cursor: pointer;
    }
    #st-android-phone-host .garment-mode-btn.active { background: rgba(236, 72, 153, 0.24); border-color: rgba(244, 114, 182, 0.6); color: #fbcfe8; font-weight: 600; }
    #st-android-phone-host .garment-stage {
      position: relative;
      height: 196px;
      border-radius: 16px;
      overflow: hidden;
      background: radial-gradient(circle at 50% 65%, #3a1236 0%, #19091f 68%, #100614 100%);
      border: 1px solid rgba(244, 114, 182, 0.28);
      user-select: none;
      touch-action: none;
    }
    #st-android-phone-host .garment-secret {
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
    #st-android-phone-host .garment-secret-label {
      font-size: 11px;
      letter-spacing: 1px;
      color: rgba(244, 114, 182, 0.85);
      padding: 2px 10px;
      border-radius: 99px;
      background: rgba(244, 114, 182, 0.14);
      border: 1px solid rgba(244, 114, 182, 0.3);
    }
    #st-android-phone-host .garment-secret-val { font-size: 14px; line-height: 1.6; color: #fce7f3; font-weight: 500; max-height: 108px; overflow-y: auto; }
    #st-android-phone-host .garment-secret-val.sealed { color: rgba(255, 255, 255, 0.55); font-size: 13px; }
    #st-android-phone-host .garment-curtain {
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
    #st-android-phone-host .garment-curtain:active { cursor: grabbing; }
    #st-android-phone-host .garment-curtain.snapping { transition: transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1); }
    #st-android-phone-host .garment-curtain.skirt-fabric {
      background: repeating-linear-gradient(90deg, rgba(255,255,255,0.94) 0px, rgba(241,238,248,0.96) 14px, rgba(205,198,222,0.95) 18px, rgba(248,246,252,0.96) 22px);
      border-bottom: 4px solid #6b3fa0;
    }
    #st-android-phone-host .garment-curtain.shirt-fabric {
      background: linear-gradient(180deg, #3c2647 0%, #2d1b36 45%, #f5f3f7 45%, #e8e4ee 100%);
      border-bottom: 4px solid #d49fff;
    }
    #st-android-phone-host .garment-collar-detail {
      position: absolute; top: 16px; width: 44px; height: 54px;
      background: linear-gradient(180deg, #f59e0b, #d97706);
      clip-path: polygon(25% 0%, 75% 0%, 100% 78%, 50% 100%, 0% 78%);
      pointer-events: none;
    }
    #st-android-phone-host .garment-waist-band { position: absolute; top: 0; left: 0; right: 0; height: 20px; background: linear-gradient(90deg, #4b2569, #6b3fa0, #4b2569); pointer-events: none; }
    #st-android-phone-host .garment-pull-pill { padding: 6px 14px; border-radius: 999px; background: rgba(24, 14, 38, 0.84); color: #fff; font-size: 12px; pointer-events: none; }
    #st-android-phone-host .garment-toast {
      position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
      padding: 4px 12px; border-radius: 999px; background: rgba(20, 8, 30, 0.88);
      border: 1px solid rgba(244, 114, 182, 0.45); color: #fbcfe8; font-size: 11.5px;
      white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.18s; z-index: 6;
    }
    #st-android-phone-host .garment-toast.show { opacity: 1; }
    #st-android-phone-host .garment-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; font-size: 11.5px; color: rgba(255, 255, 255, 0.68); }

    /* ── 日历 & 课程表 ── */
    #st-android-phone-host .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center; }
    #st-android-phone-host .cal-cell {
      padding: 6px 2px; border-radius: 9px; background: rgba(255, 255, 255, 0.05);
      font-size: 12px; cursor: pointer; min-height: 38px;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    #st-android-phone-host .cal-cell.today { background: #2563eb; color: #fff; font-weight: 700; }
    #st-android-phone-host .cal-cell.selected { outline: 1.5px solid #ffdf85; }
    #st-android-phone-host .cal-dot { width: 4px; height: 4px; border-radius: 50%; background: #ffdf85; margin-top: 2px; }
    #st-android-phone-host .tt-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 12px; border-radius: 11px; background: rgba(255, 255, 255, 0.06);
      margin-bottom: 7px; font-size: 12.5px;
    }
    #st-android-phone-host .tt-row.current { background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.55); color: #a7f3d0; }

    /* ── 设置：壁纸与表情包管理 ── */
    #st-android-phone-host .input-row { display: flex; gap: 8px; margin-top: 8px; align-items: center; }
    #st-android-phone-host .text-input {
      flex: 1; min-width: 0; width: 100%; padding: 8px 11px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(10, 10, 20, 0.55);
      color: #fff; font-size: 12.5px; outline: none;
    }
    #st-android-phone-host .field-label { display: block; font-size: 11.5px; color: rgba(255, 255, 255, 0.72); margin: 9px 0 4px; }
    #st-android-phone-host .wp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
    #st-android-phone-host .wp-swatch {
      border-radius: 12px; height: 68px; cursor: pointer; position: relative;
      border: 2px solid transparent; overflow: hidden; display: flex; align-items: flex-end;
      padding: 5px; font-size: 11px; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.7);
    }
    #st-android-phone-host .wp-swatch.active { border-color: #ffdf85; box-shadow: 0 0 0 2px rgba(255,223,133,0.3); }
    #st-android-phone-host .stk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
    #st-android-phone-host .stk-card {
      position: relative; border-radius: 10px; background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.12); padding: 6px; text-align: center;
    }
    #st-android-phone-host .stk-card img { width: 100%; height: 68px; object-fit: contain; border-radius: 6px; background: rgba(0,0,0,0.18); }
    #st-android-phone-host .stk-note { font-size: 10.5px; color: rgba(255,255,255,0.85); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #st-android-phone-host .stk-del {
      position: absolute; top: 3px; right: 3px; width: 18px; height: 18px;
      border-radius: 50%; border: none; background: rgba(0,0,0,0.65); color: #fff;
      font-size: 11px; cursor: pointer; line-height: 18px;
    }

    /* ==================== 微信高还原样式（含搜索栏与表情包托盘） ==================== */
    #st-android-phone-host .wx-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #EDEDED; color: #191919; position: relative; }
    #st-android-phone-host .wx-header {
      height: 44px; padding: 0 12px; background: #EDEDED; border-bottom: 1px solid #DFDFDF;
      display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; position: relative; z-index: 10;
    }
    #st-android-phone-host .wx-header-title {
      font-size: 16px; font-weight: 600; color: #191919; position: absolute; left: 50%; transform: translateX(-50%);
      max-width: 62%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    #st-android-phone-host .wx-icon-btn {
      background: transparent; border: none; color: #191919; width: 32px; height: 32px;
      border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    #st-android-phone-host .wx-icon-btn:hover { background: rgba(0, 0, 0, 0.06); }
    #st-android-phone-host .wx-search-wrap { padding: 7px 12px; background: #EDEDED; flex-shrink: 0; }
    #st-android-phone-host .wx-search-box {
      display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px;
      border-radius: 6px; background: #FFFFFF; color: #9A9A9A;
    }
    #st-android-phone-host .wx-search-input {
      flex: 1; border: none; outline: none; background: transparent; font-size: 13px; color: #191919;
    }
    #st-android-phone-host .wx-popover {
      position: absolute; top: 42px; right: 10px; width: 136px; background: #4C4C4C;
      border-radius: 6px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25); z-index: 25; overflow: hidden;
    }
    #st-android-phone-host .wx-popover-item {
      width: 100%; padding: 11px 14px; background: transparent; border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08); color: #fff; font-size: 13.5px; text-align: left; cursor: pointer;
    }
    #st-android-phone-host .wx-popover-item:last-child { border-bottom: none; }
    #st-android-phone-host .wx-popover-item:hover { background: rgba(255, 255, 255, 0.08); }
    #st-android-phone-host .wx-scroll { flex: 1; min-height: 0; overflow-y: auto; background: #FFFFFF; }
    #st-android-phone-host .wx-scroll-gray { flex: 1; min-height: 0; overflow-y: auto; background: #EDEDED; }
    #st-android-phone-host .wx-row {
      display: flex; align-items: center; gap: 11px; padding: 10px 14px; background: #FFFFFF; cursor: pointer; position: relative;
    }
    #st-android-phone-host .wx-row:hover { background: #F5F5F5; }
    #st-android-phone-host .wx-row::after { content: ''; position: absolute; left: 69px; right: 0; bottom: 0; height: 1px; background: #ECECEC; }
    #st-android-phone-host .wx-avatar {
      width: 44px; height: 44px; border-radius: 6px; display: flex; align-items: center; justify-content: center;
      font-size: 17px; font-weight: 600; color: #fff; flex-shrink: 0;
    }
    #st-android-phone-host .wx-avatar-sm {
      width: 38px; height: 38px; border-radius: 5px; display: flex; align-items: center; justify-content: center;
      font-size: 15px; font-weight: 600; color: #fff; flex-shrink: 0;
    }
    #st-android-phone-host .wx-group-grid {
      width: 44px; height: 44px; border-radius: 6px; background: #DDDEE0; padding: 2px;
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; flex-shrink: 0;
    }
    #st-android-phone-host .wx-group-cell { border-radius: 2px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 600; color: #fff; }
    #st-android-phone-host .wx-row-main { flex: 1; min-width: 0; }
    #st-android-phone-host .wx-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    #st-android-phone-host .wx-row-name { font-size: 15px; font-weight: 500; color: #191919; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #st-android-phone-host .wx-row-time { font-size: 11px; color: #B2B2B2; flex-shrink: 0; }
    #st-android-phone-host .wx-row-sub { font-size: 12.5px; color: #9A9A9A; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #st-android-phone-host .wx-sec-title { padding: 5px 14px; font-size: 11.5px; color: #888; background: #EDEDED; }
    #st-android-phone-host .wx-msg-area { flex: 1; min-height: 0; overflow-y: auto; padding: 12px; background: #EDEDED; display: flex; flex-direction: column; gap: 12px; }
    #st-android-phone-host .wx-time-chip { align-self: center; font-size: 11px; color: #9A9A9A; background: rgba(0, 0, 0, 0.05); padding: 2px 8px; border-radius: 4px; }
    #st-android-phone-host .wx-msg-row { display: flex; align-items: flex-start; gap: 9px; }
    #st-android-phone-host .wx-msg-row.me { flex-direction: row-reverse; }
    #st-android-phone-host .wx-msg-col { display: flex; flex-direction: column; max-width: 72%; }
    #st-android-phone-host .wx-msg-row.me .wx-msg-col { align-items: flex-end; }
    #st-android-phone-host .wx-sender-name { font-size: 11px; color: #888; margin-bottom: 3px; padding-left: 2px; }
    #st-android-phone-host .wx-bubble {
      position: relative; padding: 9px 12px; border-radius: 6px; font-size: 14px; line-height: 1.5;
      color: #191919; word-break: break-word; white-space: pre-wrap;
    }
    #st-android-phone-host .wx-bubble.other { background: #FFFFFF; border: 1px solid #E5E5E5; }
    #st-android-phone-host .wx-bubble.other::before {
      content: ''; position: absolute; left: -6px; top: 12px;
      border-width: 5px 6px 5px 0; border-style: solid; border-color: transparent #FFFFFF transparent transparent;
    }
    #st-android-phone-host .wx-bubble.me { background: #95EC69; }
    #st-android-phone-host .wx-bubble.me::after {
      content: ''; position: absolute; right: -6px; top: 12px;
      border-width: 5px 0 5px 6px; border-style: solid; border-color: transparent transparent transparent #95EC69;
    }
    #st-android-phone-host .wx-voice-btn {
      display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
      min-width: 78px; max-width: 196px; user-select: none; border: none; text-align: left;
    }
    #st-android-phone-host .wx-voice-dur { font-size: 13px; color: #191919; font-weight: 500; }
    #st-android-phone-host .wx-voice-wave { width: 16px; height: 16px; flex-shrink: 0; color: #191919; }
    @keyframes wxWavePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.28; } }
    #st-android-phone-host .wx-voice-playing .wx-voice-wave { animation: wxWavePulse 0.55s ease-in-out infinite; color: #07C160; }
    #st-android-phone-host .wx-voice-unread { width: 7px; height: 7px; border-radius: 50%; background: #FA5151; flex-shrink: 0; }
    #st-android-phone-host .wx-voice-stt {
      margin-top: 5px; padding: 8px 10px; border-radius: 6px; background: #FFFFFF;
      border: 1px solid #E5E5E5; font-size: 12.5px; line-height: 1.5; color: #333;
      word-break: break-word;
    }
    #st-android-phone-host .wx-voice-stt-tag { font-size: 10.5px; color: #999; margin-bottom: 3px; }
    #st-android-phone-host .wx-sticker-img {
      max-width: 124px; max-height: 124px; border-radius: 8px; display: block;
      background: rgba(255, 255, 255, 0.65); box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    }
    #st-android-phone-host .wx-msg-wrap { display: flex; align-items: center; gap: 5px; }
    #st-android-phone-host .wx-msg-row.me .wx-msg-wrap { flex-direction: row-reverse; }
    #st-android-phone-host .wx-msg-del {
      border: none; background: rgba(0, 0, 0, 0.08); color: #888;
      width: 18px; height: 18px; border-radius: 50%; font-size: 11px; line-height: 18px;
      cursor: pointer; opacity: 0.45; transition: opacity 0.15s, background 0.15s; flex-shrink: 0;
    }
    #st-android-phone-host .wx-msg-row:hover .wx-msg-del, #st-android-phone-host .wx-msg-del:active { opacity: 1; background: rgba(239, 68, 68, 0.18); color: #dc2626; }
    #st-android-phone-host .wx-avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit; }
    #st-android-phone-host .wx-row-del {
      border: none; background: transparent; color: #bbb; width: 24px; height: 24px;
      border-radius: 6px; font-size: 13px; cursor: pointer; flex-shrink: 0;
    }
    #st-android-phone-host .wx-row-del:hover { background: #FEE2E2; color: #DC2626; }
    #st-android-phone-host .app-tile.dragging { opacity: 0.45; transform: scale(0.92); }
    #st-android-phone-host .app-tile.drop-target .app-icon { outline: 2.5px solid #ffdf85; transform: scale(1.08); }
    #st-android-phone-host .wx-sync-tip { text-align: center; font-size: 11px; color: #07C160; padding: 4px 10px; background: #EDEDED; flex-shrink: 0; }
    #st-android-phone-host .wx-sticker-drawer {
      flex-shrink: 0; max-height: 168px; overflow-y: auto; background: #F7F7F7;
      border-top: 1px solid #DFDFDF; padding: 10px;
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
    }
    #st-android-phone-host .wx-stk-pick {
      border: 1px solid #E5E5E5; background: #fff; border-radius: 8px; padding: 4px;
      cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px;
    }
    #st-android-phone-host .wx-stk-pick:hover { border-color: #07C160; }
    #st-android-phone-host .wx-stk-pick img { width: 52px; height: 52px; object-fit: contain; }
    #st-android-phone-host .wx-stk-pick span { font-size: 10px; color: #666; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #st-android-phone-host .wx-input-bar {
      flex-shrink: 0; display: flex; align-items: center; gap: 6px; padding: 8px 10px;
      background: #F7F7F7; border-top: 1px solid #DFDFDF;
    }
    #st-android-phone-host .wx-input {
      flex: 1; min-width: 0; height: 36px; padding: 0 11px; border-radius: 6px;
      border: 1px solid #E4E4E4; background: #FFFFFF; color: #191919; font-size: 14px; outline: none;
    }
    #st-android-phone-host .wx-input:focus { border-color: #07C160; }
    #st-android-phone-host .wx-send-btn {
      height: 36px; padding: 0 13px; border-radius: 6px; border: none; background: #07C160;
      color: #FFFFFF; font-size: 13.5px; font-weight: 500; white-space: nowrap; flex-shrink: 0; cursor: pointer;
    }
    #st-android-phone-host .wx-send-btn:disabled { background: #A7E3C3; cursor: not-allowed; }
    #st-android-phone-host .wx-ai-btn {
      height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid #07C160;
      background: #E8F8EE; color: #06AD56; font-size: 12.5px; font-weight: 600;
      white-space: nowrap; flex-shrink: 0; cursor: pointer;
    }
    #st-android-phone-host .wx-ai-btn:hover { background: #D7F3E2; }
    #st-android-phone-host .wx-ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    #st-android-phone-host .wx-tabbar {
      height: 52px; flex-shrink: 0; background: #F7F7F7; border-top: 1px solid #E2E2E2;
      display: grid; grid-template-columns: repeat(2, 1fr);
    }
    #st-android-phone-host .wx-tab {
      background: transparent; border: none; display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 2px; font-size: 10.5px; color: #555; cursor: pointer;
    }
    #st-android-phone-host .wx-tab.active { color: #07C160; font-weight: 500; }
    #st-android-phone-host .wx-form-box { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    #st-android-phone-host .wx-form-card { background: #FFFFFF; border-radius: 8px; padding: 12px 14px; border: 1px solid #E5E5E5; }
    #st-android-phone-host .wx-form-label { display: block; font-size: 12px; color: #666; margin-bottom: 5px; }
    #st-android-phone-host .wx-form-input {
      width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid #DCDCDC;
      background: #FAFAFA; color: #191919; font-size: 13.5px; outline: none;
    }
    #st-android-phone-host .wx-primary-btn {
      width: 100%; padding: 10px; border-radius: 6px; border: none; background: #07C160;
      color: #fff; font-size: 14px; font-weight: 600; cursor: pointer;
    }

    /* ==================== 原生微博高还原样式（参考图2 + 真实微博细节） ==================== */
    #st-android-phone-host .wb-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #F2F2F2; color: #222; position: relative; }
    #st-android-phone-host .wb-topbar {
      background: #FFFFFF; padding: 6px 12px 8px; display: flex; align-items: center; gap: 8px; flex-shrink: 0;
    }
    #st-android-phone-host .wb-search-pill {
      flex: 1; height: 32px; border-radius: 999px; background: #F2F3F5;
      display: flex; align-items: center; gap: 6px; padding: 0 11px; color: #999;
    }
    #st-android-phone-host .wb-search-input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; font-size: 12.5px; color: #222; }
    #st-android-phone-host .wb-top-btn {
      width: 30px; height: 30px; border-radius: 50%; border: none; background: transparent;
      color: #333; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
    }
    #st-android-phone-host .wb-top-btn:hover { background: #F2F3F5; }
    @keyframes spin360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    #st-android-phone-host .wb-spinning { animation: spin360 0.9s linear infinite; }

    #st-android-phone-host .wb-subtab {
      border: none; background: transparent; padding: 9px 0 10px; font-size: 14px; color: #666;
      cursor: pointer; position: relative; font-weight: 500;
    }
    #st-android-phone-host .wb-subtab.active { color: #111; font-weight: 700; }
    #st-android-phone-host .wb-subtab.active::after {
      content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
      width: 24px; height: 3px; border-radius: 99px; background: #FF8200;
    }

    #st-android-phone-host .wb-feed { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 0; display: flex; flex-direction: column; gap: 8px; }
    #st-android-phone-host .wb-card { background: #FFFFFF; padding: 13px 14px 10px; }
    #st-android-phone-host .wb-card-head { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
    #st-android-phone-host .wb-ava {
      width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 700; font-size: 15px; position: relative; flex-shrink: 0;
    }
    #st-android-phone-host .wb-v-badge {
      position: absolute; right: -2px; bottom: -2px; width: 14px; height: 14px; border-radius: 50%;
      background: #FF8200; color: #fff; font-size: 9px; font-weight: 800; border: 1.5px solid #fff;
      display: flex; align-items: center; justify-content: center;
    }
    #st-android-phone-host .wb-author-meta { flex: 1; min-width: 0; }
    #st-android-phone-host .wb-author-name { font-size: 14px; font-weight: 600; color: #222; display: flex; align-items: center; gap: 5px; }
    #st-android-phone-host .wb-author-sub { font-size: 11px; color: #939393; margin-top: 2px; }
    #st-android-phone-host .wb-follow-btn {
      padding: 3px 10px; border-radius: 999px; border: 1px solid #FF8200; background: #FFF7EE;
      color: #FF8200; font-size: 11.5px; font-weight: 500; cursor: pointer; flex-shrink: 0;
    }
    #st-android-phone-host .wb-follow-btn.followed { border-color: #DCDCDC; background: #F5F5F5; color: #888; }
    #st-android-phone-host .wb-body-txt { font-size: 14px; line-height: 1.62; color: #222; word-break: break-word; margin-bottom: 10px; }
    #st-android-phone-host .wb-topic-link { color: #4E7EBA; font-weight: 500; }
    #st-android-phone-host .wb-action-bar {
      display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid #F2F2F2; padding-top: 8px;
    }
    #st-android-phone-host .wb-act-btn {
      background: transparent; border: none; display: inline-flex; align-items: center; justify-content: center;
      gap: 5px; font-size: 12px; color: #666; cursor: pointer; padding: 2px 0;
    }
    #st-android-phone-host .wb-act-btn.liked { color: #FF8200; font-weight: 600; }
    #st-android-phone-host .wb-cmt-box {
      margin-top: 9px; padding: 8px 10px; border-radius: 8px; background: #F7F7F8;
      display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; color: #333;
    }
    #st-android-phone-host .wb-cmt-author { color: #4E7EBA; font-weight: 600; }

    /* 微博热搜榜 */
    #st-android-phone-host .wb-hot-row {
      display: flex; align-items: center; gap: 10px; padding: 11px 14px; background: #FFFFFF;
      border-bottom: 1px solid #F3F3F3; cursor: pointer;
    }
    #st-android-phone-host .wb-hot-row:hover { background: #FAFAFA; }
    #st-android-phone-host .wb-hot-rank { width: 20px; text-align: center; font-weight: 800; font-size: 14px; color: #999; }
    #st-android-phone-host .wb-hot-rank.top { color: #F26D5F; }
    #st-android-phone-host .wb-hot-title { flex: 1; font-size: 14px; color: #222; font-weight: 500; }
    #st-android-phone-host .wb-hot-heat { font-size: 11px; color: #999; }
    #st-android-phone-host .wb-hot-tag { font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; color: #fff; }

    /* 微博底部 4 栏导航（含居中橙色大 + 按钮） */
    #st-android-phone-host .wb-bottombar {
      height: 54px; flex-shrink: 0; background: #FFFFFF; border-top: 1px solid #EBEBEB;
      display: grid; grid-template-columns: 1fr 1fr 1.1fr 1fr; align-items: center;
    }
    #st-android-phone-host .wb-nav-item {
      background: transparent; border: none; display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 2px; font-size: 10.5px; color: #666; cursor: pointer;
    }
    #st-android-phone-host .wb-nav-item.active { color: #FF8200; font-weight: 600; }
    #st-android-phone-host .wb-compose-overlay {
      position: absolute; inset: 0; background: #FFFFFF; z-index: 20; display: flex; flex-direction: column;
    }
    #st-android-phone-host .wb-compose-area {
      flex: 1; width: 100%; border: none; outline: none; padding: 14px; font-size: 15px;
      line-height: 1.6; color: #222; resize: none; font-family: inherit;
    }
  `;

  const styleEl = parentDoc.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  (parentDoc.head || parentDoc.documentElement || host).appendChild(styleEl);

  const rootEl = parentDoc.createElement('div');
  host.appendChild(rootEl);

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatWeiboText(str) {
    return esc(str)
      .replace(/#([^#\n]{1,24})#/g, '<span class="wb-topic-link">#$1#</span>')
      .replace(/@([^\s@:：，。！？]{1,12})/g, '<span class="wb-topic-link">@$1</span>');
  }

  function getDepthStage(depth) {
    const d = Number(depth) || 0;
    if (d <= 20) return { label: '清醒', color: '#94a3b8' };
    if (d <= 50) return { label: '浅层', color: '#38bdf8' };
    if (d <= 100) return { label: '中度', color: '#c084fc' };
    return { label: '深度', color: '#f472b6' };
  }

  function getCharColor(name) {
    const m = FIXED_CHARS.find(item => item.name === name);
    if (m) return m.color;
    const palette = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
    let h = 0;
    for (const ch of String(name || 'A')) h = (h * 31 + ch.charCodeAt(0)) % palette.length;
    return palette[h];
  }

  function renderPersonAvatar(name, cls = 'wx-avatar') {
    const custom = state.avatars?.[name];
    if (custom) {
      return `<div class="${cls}" style="background:transparent;overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}" alt="${esc(name)}"></div>`;
    }
    const bg = name === '我' ? '#3b82f6' : getCharColor(name);
    return `<div class="${cls}" style="background:${bg};">${esc(String(name || '友')[0])}</div>`;
  }

  function renderWxAvatar(session, small = false) {
    if (session.type === 'group') {
      const members = (session.members || []).slice(0, 4);
      const cells = members
        .map(m => {
          const custom = state.avatars?.[m];
          return custom
            ? `<div class="wx-group-cell" style="overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}"></div>`
            : `<div class="wx-group-cell" style="background:${getCharColor(m)};">${esc(m[0] || '友')}</div>`;
        })
        .join('');
      return `<div class="wx-group-grid">${cells}</div>`;
    }
    return renderPersonAvatar(session.name, small ? 'wx-avatar-sm' : 'wx-avatar');
  }

  // 压缩本地上传图片为轻量 DataURL（避免撑爆 localStorage）
  function compressImageFile(file, maxSize = 640, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('解析图片失败'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width >= height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          const canvas = parentDoc.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==================== 7. 各应用页面渲染 ====================
  function renderHome(parsed) {
    const world = state.statData?.世界 || {};
    const period = getCurrentPeriod(parsed);
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`];

    return `
      <div class="android-hero">
        <div class="android-clock">${esc(parsed.timeStr)}</div>
        <div class="android-date">${parsed.year}年${parsed.month}月${parsed.day}日 ${esc(parsed.weekday)} · ${esc(period)}</div>
      </div>

      <div class="android-meta-bar" data-open-app="calendar" title="点击查看学园日历">
        <div class="android-meta-left">
          <span>${esc(world.当前地点 || '图书馆')}</span>
          <span style="opacity:0.5;">|</span>
          <span>${esc(eventToday || world.当前章节 || '第1章')}</span>
        </div>
        <span class="android-meta-pill">${esc(world.游戏模式 || '自由模式')}</span>
      </div>

      <div id="st-app-grid" class="app-grid">
        ${(() => {
          const catalog = {
            calendar: `<button class="app-tile" data-app-id="calendar" data-open-app="calendar"><div class="app-icon ic-cal-dyn"><span class="ic-cal-wk">${esc(parsed.weekday)}</span><span class="ic-cal-day">${parsed.day}</span></div><span class="app-name">日历</span></button>`,
            characters: `<button class="app-tile" data-app-id="characters" data-open-app="characters"><div class="app-icon ic-char">${ICONS.characters}</div><span class="app-name">人物状态</span></button>`,
            timetable: `<button class="app-tile" data-app-id="timetable" data-open-app="timetable"><div class="app-icon ic-table">${ICONS.timetable}</div><span class="app-name">课程表</span></button>`,
            chat: `<button class="app-tile" data-app-id="chat" data-open-app="chat"><div class="app-icon ic-chat">${ICONS.wechat}</div><span class="app-name">微信</span></button>`,
            weibo: `<button class="app-tile" data-app-id="weibo" data-open-app="weibo"><div class="app-icon ic-weibo">${ICONS.weibo}</div><span class="app-name">微博</span></button>`,
            settings: `<button class="app-tile" data-app-id="settings" data-open-app="settings"><div class="app-icon ic-set">${ICONS.settings}</div><span class="app-name">设置</span></button>`,
          };
          const defaultOrder = ['calendar', 'characters', 'timetable', 'chat', 'weibo', 'settings'];
          const order = Array.isArray(state.config.appOrder) && state.config.appOrder.length === defaultOrder.length
            ? state.config.appOrder
            : defaultOrder;
          return order.map(id => catalog[id] || '').join('');
        })()}
      </div>

      <div class="home-spacer"></div>

      <div class="home-dock">
        <button class="app-tile" data-open-app="chat" title="微信">
          <div class="app-icon ic-chat">${ICONS.wechat}</div>
        </button>
        <button class="app-tile" data-open-app="weibo" title="微博">
          <div class="app-icon ic-weibo">${ICONS.weibo}</div>
        </button>
        <button class="app-tile" data-open-app="characters" title="人物状态">
          <div class="app-icon ic-char">${ICONS.characters}</div>
        </button>
        <button class="app-tile" data-open-app="settings" title="设置">
          <div class="app-icon ic-set">${ICONS.settings}</div>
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
    if (state.selectedChar) return renderCharacterDetail(state.selectedChar);

    const fixedMembers = FIXED_CHARS;
    const othersObj = state.statData?.其他角色 || {};
    const dynamicMembers = Object.keys(othersObj)
      .filter(name => !fixedMembers.some(m => m.name === name))
      .map(name => ({
        name, color: getCharColor(name), avatar: name[0] || '角',
      }));
    const members = [...fixedMembers, ...dynamicMembers];

    const listHtml = members.length
      ? members
          .map(m => {
            const rec = getCharRecord(m.name) || {};
            const depth = Number(rec.催眠深度) || 0;
            const stage = getDepthStage(depth);
            const customAva = state.avatars?.[m.name];
            return `
              <div class="char-card" data-select-char="${esc(m.name)}">
                ${customAva ? `<div class="avatar" style="overflow:hidden;background:transparent;"><img class="wx-avatar-img" src="${esc(customAva)}" alt="${esc(m.name)}"></div>` : `<div class="avatar" style="background:${m.color};">${esc(m.avatar)}</div>`}
                <div class="char-meta">
                  <div class="char-name-row">
                    <span>${esc(m.name)}</span>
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
      : `<div class="card" style="text-align:center;color:rgba(255,255,255,0.6);font-size:12.5px;">暂无人物状态记录</div>`;

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">人物状态</div>
        </div>
        <button class="btn-sm" data-refresh-mvu="1">刷新</button>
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
            <div id="st-garment-curtain" class="garment-curtain ${isSkirt ? 'skirt-fabric' : 'shirt-fabric'}" style="transform: translateY(${initLift}%);">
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
        ? shortHints.map(([k, v]) => `<div style="margin-bottom:6px;"><b style="color:#ffdf85;">${esc(k)}</b>：${esc(v?.具体内容 || '')} <span style="font-size:11px;color:rgba(255,255,255,0.55);">(截止: ${esc(v?.结束时间 || '未知')})</span></div>`).join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;">暂无短期暗示</div>';
      const permHtml = permHints.length
        ? permHints.map(([k, v]) => `<div style="margin-bottom:6px;"><b style="color:#d8b4fe;">${esc(k)}</b>：${esc(v)}</div>`).join('')
        : '<div style="color:rgba(255,255,255,0.5);font-size:12px;">暂无永久暗示</div>';
      tabHtml = `
        <div class="card" style="font-size:12.5px;line-height:1.55;">
          <div style="font-weight:600;color:#ffdf85;margin-bottom:6px;">短期暗示</div>${shortHtml}
          <div style="font-weight:600;color:#d8b4fe;margin:10px 0 6px;">永久暗示</div>${permHtml}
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
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
          ${state.avatars?.[name] ? `<div class="avatar" style="width:46px;height:46px;overflow:hidden;background:transparent;"><img class="wx-avatar-img" src="${esc(state.avatars[name])}" alt="${esc(name)}"></div>` : `<div class="avatar" style="width:46px;height:46px;background:${getCharColor(name)};">${esc(name[0] || '角')}</div>`}
          <div style="flex:1;min-width:0;">
            <div style="font-size:14px;font-weight:600;color:#fff;">${esc(name)}</div>
            <div style="font-size:12px;color:#ffdf85;margin-top:3px;">当前状态：${esc(rec.当前状态 || '正常')}</div>
          </div>
        </div>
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
      .map(d => `<button class="seg-btn ${state.timetableDay === d ? 'active' : ''}" data-tt-day="${d}">周${'日一二三四五六'[d]}</button>`)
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

  // ==================== 高还原微信 App（含自定义表情托盘与 AI 表情渲染） ====================
  function renderChat() {
    ensureDynamicContacts();
    const parsed = parseGameTime();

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
                <input id="st-new-friend-name" class="wx-form-input" value="${esc(state.newFriendName)}" placeholder="例如：图书管理员 / 保健室老师">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">人设备注（可选，若世界书已有可留空）</label>
                <input id="st-new-friend-bio" class="wx-form-input" value="${esc(state.newFriendBio)}" placeholder="性格、身份、说话习惯等">
              </div>
              <button class="wx-primary-btn" data-confirm-add-friend="1">添加到通讯录</button>
            </div>
          </div>
        </div>`;
    }

    if (state.chatModal === 'create_group') {
      const singles = state.chatData.contacts.filter(c => c.type === 'single');
      const selectedSet = new Set(state.newGroupMembers || []);
      const checks = singles.length
        ? singles
            .map(c => {
              const checked = selectedSet.has(c.name);
              return `
                <div data-toggle-grp-member="${esc(c.name)}" style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #EFEFEF;font-size:14px;cursor:pointer;user-select:none;">
                  <span style="width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:1.5px solid ${checked ? '#07C160' : '#CCCCCC'};background:${checked ? '#07C160' : '#FFFFFF'};color:#FFFFFF;font-size:12px;font-weight:700;">${checked ? '✓' : ''}</span>
                  ${renderWxAvatar(c, true)}
                  <span style="flex:1;color:#191919;">${esc(c.name)}</span>
                </div>`;
            })
            .join('')
        : '<div style="padding:12px 0;font-size:12.5px;color:#888;text-align:center;">暂无可选好友</div>';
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
                <input id="st-new-group-name" class="wx-form-input" value="${esc(state.newGroupName)}" placeholder="例如：学生会内部群">
              </div>
              <div class="wx-form-card">
                <label class="wx-form-label">选择群成员（已选 ${selectedSet.size} 人，至少 2 人）</label>
                ${checks}
              </div>
              <button class="wx-primary-btn" data-confirm-create-group="1">完成建群</button>
            </div>
          </div>
        </div>`;
    }

    if (state.activeChatId) {
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      if (!session) {
        state.activeChatId = null;
        return renderChat();
      }
      const title = session.type === 'group' ? `${session.name}(${session.members.length})` : session.name;

      // 微信聊天信息 / 个性化设置子页（改对方头像、改我方头像、改聊天背景、清空/删除会话）
      if (state.chatSettingsOpen) {
        const targetPerson = session.type === 'single' ? session.name : '';
        return `
          <div class="wx-app">
            <div class="wx-header">
              <button class="wx-icon-btn" data-wx-settings="0">${ICONS.back}</button>
              <div class="wx-header-title">聊天详情</div>
              <div style="width:32px;"></div>
            </div>
            <div class="wx-scroll-gray">
              <div class="wx-form-box">
                ${
                  targetPerson
                    ? `<div class="wx-form-card">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                          ${renderPersonAvatar(targetPerson, 'wx-avatar')}
                          <div>
                            <div style="font-size:14px;font-weight:600;">${esc(targetPerson)} 的头像</div>
                            <div style="font-size:11px;color:#888;">全局同步到微信列表、群聊与人物页</div>
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;margin-bottom:6px;">
                          <input id="wx-ava-url" class="wx-form-input" placeholder="粘贴头像图片 URL" value="${esc(state.avatars?.[targetPerson] && !state.avatars[targetPerson].startsWith('data:') ? state.avatars[targetPerson] : '')}">
                          <button class="wx-send-btn" style="height:34px;font-size:12px;" data-wx-save-ava="${esc(targetPerson)}">应用</button>
                        </div>
                        <div style="display:flex;gap:6px;align-items:center;">
                          <input id="wx-ava-file" data-ava-target="${esc(targetPerson)}" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                          ${state.avatars?.[targetPerson] ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-ava="${esc(targetPerson)}">重置</button>` : ''}
                        </div>
                      </div>`
                    : ''
                }

                <div class="wx-form-card">
                  <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                    ${renderPersonAvatar('我', 'wx-avatar')}
                    <div style="font-size:14px;font-weight:600;">我的头像</div>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input id="wx-my-ava-file" data-ava-target="我" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                    ${state.avatars?.['我'] ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-ava="我">重置</button>` : ''}
                  </div>
                </div>

                <div class="wx-form-card">
                  <label class="wx-form-label" style="font-weight:600;color:#222;">当前聊天背景</label>
                  <div style="display:flex;gap:6px;margin-bottom:6px;">
                    <input id="wx-bg-url" class="wx-form-input" placeholder="粘贴聊天背景图片 URL" value="${esc(session.chatBg && !session.chatBg.startsWith('data:') ? session.chatBg : '')}">
                    <button class="wx-send-btn" style="height:34px;font-size:12px;" data-wx-save-bg="${esc(session.id)}">应用</button>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input id="wx-bg-file" data-bg-session="${esc(session.id)}" type="file" accept="image/*" class="wx-form-input" style="padding:5px;font-size:12px;">
                    ${session.chatBg ? `<button class="wx-ai-btn" style="height:32px;font-size:11.5px;border-color:#ccc;color:#666;background:#f5f5f5;" data-wx-reset-bg="${esc(session.id)}">默认底色</button>` : ''}
                  </div>
                </div>

                <button class="wx-primary-btn" style="background:#FFFFFF;color:#333;border:1px solid #DFDFDF;" data-chat-clear="${esc(session.id)}">清空当前聊天记录</button>
                <button class="wx-primary-btn" style="background:#FFFFFF;color:#DC2626;border:1px solid #FECACA;" data-chat-delete-session="${esc(session.id)}">${session.type === 'group' ? '删除并退出群聊' : '删除该聊天会话'}</button>
              </div>
            </div>
          </div>`;
      }

      const msgsHtml = session.messages.length
        ? session.messages
            .map((m, idx) => {
              const showTime = idx === 0 || (m.time && m.time !== session.messages[idx - 1]?.time);
              const isVoice = m.type === 'voice';
              const isPlaying = isVoice && state.playingVoiceKey === `${session.id}:${idx}`;
              const voiceDur = Number(m.duration) || 4;
              const voiceW = Math.min(194, Math.max(78, 66 + voiceDur * 6));
              const voiceWaveSvg = `<svg class="wx-voice-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M9.5 8.8a4.5 4.5 0 0 1 0 6.4"/><path d="M13 6a8.5 8.5 0 0 1 0 12"/></svg>`;
              const contentHtml =
                m.type === 'sticker' && m.stickerUrl
                  ? `<img class="wx-sticker-img" src="${esc(m.stickerUrl)}" alt="${esc(m.stickerNote || '表情')}" title="${esc(m.stickerNote || '')}">`
                  : isVoice
                    ? `<button type="button" class="wx-bubble ${m.isMe ? 'me' : 'other'} wx-voice-btn ${isPlaying ? 'wx-voice-playing' : ''}" style="width:${voiceW}px;" data-play-voice="${idx}" title="点击播放语音并展开转文字">
                         ${voiceWaveSvg}
                         <span class="wx-voice-dur">${voiceDur}"</span>
                       </button>${!m.played && !m.isMe ? '<span class="wx-voice-unread" title="未听语音"></span>' : ''}`
                    : `<div class="wx-bubble ${m.isMe ? 'me' : 'other'}">${esc(m.text)}</div>`;
              const voiceSttHtml =
                isVoice && m.expanded
                  ? `<div class="wx-voice-stt"><div class="wx-voice-stt-tag">语音转文字</div><div>${esc(m.transcript || m.text)}</div></div>`
                  : '';
              return `
                ${showTime && m.time ? `<div class="wx-time-chip">${esc(m.time)}</div>` : ''}
                <div class="wx-msg-row ${m.isMe ? 'me' : 'other'}">
                  ${renderPersonAvatar(m.isMe ? '我' : m.sender, 'wx-avatar-sm')}
                  <div class="wx-msg-col">
                    ${!m.isMe && session.type === 'group' ? `<div class="wx-sender-name">${esc(m.sender)}</div>` : ''}
                    <div class="wx-msg-wrap">
                      ${contentHtml}
                      <button class="wx-msg-del" data-del-msg="${idx}" title="删除此条消息">×</button>
                    </div>
                    ${voiceSttHtml}
                  </div>
                </div>`;
            })
            .join('')
        : `<div class="wx-time-chip">${esc(parsed.timeStr)}</div>
           <div style="text-align:center;color:#888;font-size:12px;margin-top:8px;background:rgba(255,255,255,0.65);padding:6px 10px;border-radius:8px;align-self:center;">发条消息或表情，再点「AI回复」开始聊天</div>`;

      const drawerHtml = state.chatStickerOpen
        ? `<div class="wx-sticker-drawer">
            ${
              state.stickers.length
                ? state.stickers
                    .map(
                      s => `
                      <button class="wx-stk-pick" data-send-sticker="${esc(s.id)}" title="${esc(s.note)}">
                        <img src="${esc(s.url)}" alt="${esc(s.note)}">
                        <span>${esc(s.note)}</span>
                      </button>`
                    )
                    .join('')
                : `<div style="grid-column:1/-1;text-align:center;font-size:12px;color:#888;padding:18px 8px;">
                     暂无自定义表情包<br>
                     <button class="wx-send-btn" style="margin-top:8px;height:28px;font-size:12px;" data-open-stickers-cfg="1">去「设置 → 表情包库」添加</button>
                   </div>`
            }
          </div>`
        : '';

      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-open="">${ICONS.back}</button>
            <div class="wx-header-title">${esc(title)}</div>
            <button class="wx-icon-btn" data-wx-settings="1" title="聊天详情（改头像/背景/清空）" style="font-size:18px;font-weight:700;letter-spacing:1px;">···</button>
          </div>
          <div id="st-wx-msg-area" class="wx-msg-area">
            ${msgsHtml}
            ${state.chatSending ? `<div class="wx-time-chip">对方正在输入...</div>` : ''}
          </div>
          ${state.chatSyncStatus ? `<div class="wx-sync-tip">${esc(state.chatSyncStatus)}</div>` : ''}
          ${drawerHtml}
          <div class="wx-input-bar">
            <button class="wx-icon-btn" data-wx-toggle-stk="1" title="表情包（直接发送不耗API）" style="color:${state.chatStickerOpen ? '#07C160' : '#444'};">${ICONS.smile}</button>
            <input id="st-chat-input" class="wx-input" value="${esc(state.chatDraft || '')}" placeholder="输入消息（回车仅发送）..." ${state.chatSending ? 'disabled' : ''}>
            <button class="wx-send-btn" data-send-chat="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>发送</button>
            <button class="wx-ai-btn" data-trigger-ai="${esc(session.id)}" title="让角色思考并回复" ${state.chatSending ? 'disabled' : ''}>${state.chatSending ? '思考中' : 'AI回复'}</button>
          </div>
        </div>`;
    }

    const popoverHtml = state.chatMenuOpen
      ? `<div class="wx-popover">
          <button class="wx-popover-item" data-chat-modal="create_group">发起群聊</button>
          <button class="wx-popover-item" data-chat-modal="add_friend">添加朋友</button>
        </div>`
      : '';

    const kw = (state.chatSearch || '').trim();
    const filteredContacts = kw
      ? state.chatData.contacts.filter(
          c => c.name.includes(kw) || c.messages.some(m => String(m.text || '').includes(kw))
        )
      : state.chatData.contacts;

    let contentHtml = '';
    if (state.chatTab === 'contacts') {
      const groupsList = filteredContacts.filter(c => c.type === 'group');
      const singles = filteredContacts.filter(c => c.type === 'single');
      const sections = [
        { title: '群聊', items: groupsList },
        { title: '好友', items: singles },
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
            .filter(s => s.items.length > 0)
            .map(
              s => `<div class="wx-sec-title">${esc(s.title)}</div>` +
                s.items.map(c => `<div class="wx-row" data-chat-open="${esc(c.id)}">${renderWxAvatar(c)}<div class="wx-row-main"><div class="wx-row-name">${esc(c.name)}</div></div></div>`).join('')
            )
            .join('')}
        </div>`;
    } else {
      const visibleChats = kw
        ? filteredContacts
        : filteredContacts.filter(c => c.type === 'group' || !c.hiddenInChatList);
      const rows = visibleChats
        .map(c => {
          const last = c.messages[c.messages.length - 1];
          const previewText = last ? (last.type === 'voice' ? `[语音 ${last.duration || 4}"]` : last.text) : '';
          const preview = last ? (last.isMe ? previewText : `${last.sender}: ${previewText}`) : '点击发起对话';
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
              <button class="wx-row-del" data-chat-delete-session="${esc(c.id)}" title="删除此会话">×</button>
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
        <div class="wx-search-wrap">
          <div class="wx-search-box">
            ${ICONS.search}
            <input id="st-wx-search" class="wx-search-input" value="${esc(state.chatSearch)}" placeholder="搜索联系人或聊天记录">
          </div>
        </div>
        ${contentHtml}
        <div class="wx-tabbar">
          <button class="wx-tab ${state.chatTab === 'chats' ? 'active' : ''}" data-wx-tab="chats">${ICONS.wxTabChat}<span>微信</span></button>
          <button class="wx-tab ${state.chatTab === 'contacts' ? 'active' : ''}" data-wx-tab="contacts">${ICONS.wxTabContacts}<span>通讯录</span></button>
        </div>
      </div>`;
  }

  // ==================== 高还原原生微博 App ====================
  function renderWeibo() {
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`] || '校园日常';
    const searchKw = (state.weiboSearch || '').trim();

    const renderPostCard = p => {
      const isFollowed = state.weiboFollowed.includes(p.author);
      const isChar = FIXED_CHAR_NAMES.includes(p.author);
      return `
        <div class="wb-card">
          <div class="wb-card-head">
            <div class="wb-ava" style="background:${state.avatars?.[p.author] ? 'transparent' : getCharColor(p.author)};">
              ${state.avatars?.[p.author] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars[p.author])}" alt="${esc(p.author)}">` : esc(p.author[0] || '微')}
              ${isChar ? '<span class="wb-v-badge">V</span>' : ''}
            </div>
            <div class="wb-author-meta">
              <div class="wb-author-name">${esc(p.author)}</div>
              <div class="wb-author-sub">${esc(p.time)} · 来自 ${esc(p.tag || '学园客户端')}</div>
            </div>
            ${
              p.author !== '我'
                ? `<button class="wb-follow-btn ${isFollowed ? 'followed' : ''}" data-wb-follow="${esc(p.author)}">${isFollowed ? '已关注' : '+ 关注'}</button>`
                : ''
            }
          </div>
          <div class="wb-body-txt">${formatWeiboText(p.content)}</div>
          <div class="wb-action-bar">
            <button class="wb-act-btn" data-wb-repost="${esc(p.id)}">${ICONS.wbRepost} <span>${Number(p.reposts) || 0}</span></button>
            <button class="wb-act-btn" data-wb-comment-toggle="${esc(p.id)}">${ICONS.wbComment} <span>${p.comments.length}</span></button>
            <button class="wb-act-btn ${p.liked ? 'liked' : ''}" data-wb-like="${esc(p.id)}">${ICONS.wbLike} <span>${p.likes}</span></button>
          </div>
          ${
            p.comments.length || state.weiboCommentTarget === p.id || state.weiboReactingId === p.id
              ? `<div class="wb-cmt-box">
                  ${p.comments.map(c => `<div><span class="wb-cmt-author">${esc(c.author)}：</span>${esc(c.content)}</div>`).join('')}
                  ${state.weiboReactingId === p.id ? `<div style="font-size:11.5px;color:#FF8200;margin-top:4px;">⏳ 副 API 正在检索记忆并生成角色评论...</div>` : ''}
                  ${
                    state.weiboCommentTarget === p.id
                      ? `<div style="display:flex;gap:6px;margin-top:4px;">
                           <input id="st-wb-cmt-input" class="wx-input" style="height:30px;font-size:12.5px;" value="${esc(state.weiboCommentDraft || '')}" placeholder="友善评论...">
                           <button class="wx-send-btn" style="height:30px;background:#FF8200;font-size:12px;" data-wb-cmt-send="${esc(p.id)}" ${state.weiboReactingId ? 'disabled' : ''}>发送</button>
                         </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>`;
    };

    let mainHtml = '';
    if (state.weiboBottomTab === 'msg') {
      const myRelated = [];
      state.weiboData.posts.forEach(p => {
        p.comments.forEach(c => {
          if (c.author !== '我') myRelated.push({ who: c.author, action: `评论了「${p.author}」的微博：${c.content}`, time: p.time });
        });
      });
      mainHtml = `
        <div class="wb-feed">
          ${
            myRelated.length
              ? myRelated
                  .slice(0, 12)
                  .map(
                    item => `
                    <div class="wb-card" style="display:flex;gap:10px;align-items:center;">
                      <div class="wb-ava" style="width:34px;height:34px;font-size:13px;background:${state.avatars?.[item.who] ? 'transparent' : getCharColor(item.who)};">${state.avatars?.[item.who] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars[item.who])}">` : esc(item.who[0])}</div>
                      <div style="flex:1;min-width:0;">
                        <div style="font-size:13px;font-weight:600;">${esc(item.who)} <span style="font-size:11px;color:#999;font-weight:400;">${esc(item.time)}</span></div>
                        <div style="font-size:12.5px;color:#555;margin-top:2px;">${esc(item.action)}</div>
                      </div>
                    </div>`
                  )
                  .join('')
              : `<div style="text-align:center;color:#999;font-size:13px;padding:48px 0;">暂时没有新的互动消息</div>`
          }
        </div>`;
    } else if (state.weiboBottomTab === 'me') {
      const myPosts = state.weiboData.posts.filter(p => p.author === '我');
      const totalLikes = myPosts.reduce((s, p) => s + (Number(p.likes) || 0), 0);
      mainHtml = `
        <div class="wb-feed">
          <div class="wb-card" style="display:flex;align-items:center;gap:12px;">
            <div class="wb-ava" style="width:48px;height:48px;background:${state.avatars?.['我'] ? 'transparent' : '#3b82f6'};font-size:18px;">${state.avatars?.['我'] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars['我'])}">` : '我'}</div>
            <div>
              <div style="font-size:16px;font-weight:700;">我（学园学生）</div>
              <div style="font-size:12px;color:#888;margin-top:3px;">微博 ${myPosts.length} · 关注 ${state.weiboFollowed.length} · 获赞 ${totalLikes}</div>
            </div>
          </div>
          ${myPosts.length ? myPosts.map(renderPostCard).join('') : `<div style="text-align:center;color:#999;font-size:13px;padding:36px 0;">你还没有发过微博，点下方「+」发一条吧</div>`}
        </div>`;
    } else if (state.weiboTab === 'hot') {
      const hotTopics = [
        { title: eventToday, tag: '爆', bg: '#e6162d', heat: '128.4万' },
        { title: `${world.当前地点 || '图书馆'}偶遇学生会`, tag: '热', bg: '#ff8200', heat: '86.2万' },
        { title: '期中考试前百名榜单出炉', tag: '新', bg: '#ff5277', heat: '64.9万' },
        { title: '日高舞夜今日穿搭讨论', tag: '热', bg: '#ff8200', heat: '52.1万' },
        { title: '放学后社团活动吐槽墙', tag: '', bg: '', heat: '31.7万' },
        { title: '校园匿名表白墙今日精选', tag: '新', bg: '#ff5277', heat: '24.5万' },
      ];
      mainHtml = `
        <div class="wb-feed" style="gap:0;">
          <div style="padding:8px 14px;font-size:12px;color:#888;background:#F7F7F7;">点击任意热搜词，用副 API 实时生成该话题下的校园热议</div>
          ${hotTopics
            .map(
              (h, i) => `
              <div class="wb-hot-row" data-wb-hot="${esc(h.title)}">
                <div class="wb-hot-rank ${i < 3 ? 'top' : ''}">${i + 1}</div>
                <div class="wb-hot-title">${esc(h.title)}</div>
                <span class="wb-hot-heat">${esc(h.heat)}</span>
                ${h.tag ? `<span class="wb-hot-tag" style="background:${h.bg};">${h.tag}</span>` : ''}
              </div>`
            )
            .join('')}
        </div>`;
    } else {
      let posts = state.weiboData.posts;
      if (state.weiboTab === 'follow') {
        posts = posts.filter(p => state.weiboFollowed.includes(p.author) || p.author === '我');
      }
      if (searchKw) {
        posts = posts.filter(p => p.content.includes(searchKw) || p.author.includes(searchKw) || String(p.tag || '').includes(searchKw));
      }
      mainHtml = `
        <div class="wb-feed">
          ${
            posts.length
              ? posts.map(renderPostCard).join('')
              : `<div style="text-align:center;color:#999;font-size:13px;padding:64px 16px;">
                   信息流还是空的
                   <button class="wb-follow-btn" style="margin-left:8px;padding:5px 14px;" data-wb-gen="1">${state.weiboLoading ? '刷新中...' : '刷新'}</button>
                 </div>`
          }
        </div>`;
    }

    const composeModal = state.weiboComposeOpen
      ? `
        <div class="wb-compose-overlay">
          <div class="wx-header" style="background:#fff;">
            <button class="wx-icon-btn" style="font-size:14px;width:auto;padding:0 6px;" data-wb-compose="0">取消</button>
            <div class="wx-header-title">发微博</div>
            <button class="wx-send-btn" style="height:30px;background:#FF8200;border-radius:999px;font-size:13px;" data-wb-post="1">发送</button>
          </div>
          <textarea id="st-wb-draft" class="wb-compose-area" placeholder="分享此刻校园新鲜事...（支持输入 #话题#）">${esc(state.weiboDraft)}</textarea>
          <div style="padding:10px 14px;border-top:1px solid #F0F0F0;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(eventToday)}">#${esc(eventToday)}#</button>
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(world.当前地点 || '图书馆')}打卡">#${esc(world.当前地点 || '图书馆')}打卡#</button>
          </div>
        </div>`
      : '';

    return `
      <div class="wb-app">
        <div class="wb-topbar" style="border-bottom:1px solid #F0F0F0;">
          <button class="wb-top-btn" data-open-app="home" title="返回主页">${ICONS.back}</button>
          ${
            state.weiboBottomTab === 'home'
              ? `<div style="flex:1;display:flex;justify-content:center;gap:20px;">
                  <button class="wb-subtab ${state.weiboTab === 'follow' ? 'active' : ''}" style="padding:6px 2px;" data-wb-tab="follow">关注</button>
                  <button class="wb-subtab ${state.weiboTab === 'recommend' ? 'active' : ''}" style="padding:6px 2px;" data-wb-tab="recommend">发现</button>
                  <button class="wb-subtab ${state.weiboTab === 'hot' ? 'active' : ''}" style="padding:6px 2px;" data-wb-tab="hot">热榜</button>
                </div>`
              : `<div style="flex:1;text-align:center;font-size:15px;font-weight:700;color:#222;">${state.weiboBottomTab === 'msg' ? '互动消息' : '我的主页'}</div>`
          }
          <button class="wb-top-btn ${state.weiboLoading ? 'wb-spinning' : ''}" data-wb-gen="1" title="刷一刷生成动态" ${state.weiboLoading ? 'disabled' : ''}>${ICONS.refresh}</button>
          <button class="wb-top-btn" style="background:#FF8200;color:#fff;width:26px;height:26px;font-size:17px;line-height:26px;" data-wb-compose="1" title="写微博">+</button>
        </div>

        ${
          state.weiboBottomTab === 'home' && state.weiboTab !== 'hot'
            ? `<div style="background:#FFFFFF;padding:6px 12px 8px;border-bottom:1px solid #EFEFEF;flex-shrink:0;">
                <div class="wb-search-pill">
                  ${ICONS.search}
                  <input id="st-wb-search" class="wb-search-input" value="${esc(state.weiboSearch)}" placeholder="搜索校园微博 / #${esc(eventToday)}#">
                </div>
              </div>`
            : ''
        }

        ${mainHtml}

        <div class="wb-bottombar" style="grid-template-columns:repeat(3,1fr);">
          <button class="wb-nav-item ${state.weiboBottomTab === 'home' ? 'active' : ''}" data-wb-bottom="home">${ICONS.wbHome}<span>首页</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'msg' ? 'active' : ''}" data-wb-bottom="msg">${ICONS.wbMsg}<span>消息</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'me' ? 'active' : ''}" data-wb-bottom="me">${ICONS.wbMe}<span>我的</span></button>
        </div>
        ${composeModal}
      </div>`;
  }

  // ==================== 设置 App（外观壁纸 / 表情包库 / API与记忆） ====================
  function renderSettings() {
    const cfg = state.config;
    const tab = state.settingsTab || 'appearance';
    let panelHtml = '';

    if (tab === 'appearance') {
      panelHtml = `
        <div class="card">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px;">内置写实壁纸</div>
          <div class="wp-grid">
            ${WALLPAPERS.map(
              w => `<div class="wp-swatch ${!cfg.customWallpaper && cfg.wallpaperPreset === w.id ? 'active' : ''}" style="background:${w.preview};" data-set-wp="${w.id}">${esc(w.name)}</div>`
            ).join('')}
          </div>

          <label class="field-label" style="margin-top:14px;">自定义壁纸图片链接 (URL)</label>
          <div class="input-row" style="margin-top:0;">
            <input id="cfg-wp-url" class="text-input" value="${esc(cfg.customWallpaper && !cfg.customWallpaper.startsWith('data:') ? cfg.customWallpaper : '')}" placeholder="https://...jpg / png">
            <button class="btn-sm" data-apply-wp-url="1">应用</button>
          </div>

          <label class="field-label">或从相册上传本地图片作为壁纸</label>
          <div class="input-row" style="margin-top:0;">
            <input id="cfg-wp-file" type="file" accept="image/*" class="text-input" style="padding:6px;">
            ${cfg.customWallpaper ? '<button class="btn-sm" data-clear-wp="1">恢复默认</button>' : ''}
          </div>
        </div>`;
    } else if (tab === 'stickers') {
      panelHtml = `
        <div class="card">
          <div style="font-size:13px;font-weight:600;">添加聊天表情图片（角色会根据备注自动发送）</div>
          <label class="field-label">表情备注 / 情绪描述（例如：害羞捂脸、冷漠推眼镜、无语盯）</label>
          <input id="stk-note-input" class="text-input" placeholder="必填，角色会看这个备注决定何时发这张图">

          <label class="field-label">表情图片链接 (URL) 或本地上传</label>
          <input id="stk-url-input" class="text-input" placeholder="粘贴图片 URL（下方上传本地图则可留空）">
          <input id="stk-file-input" type="file" accept="image/*" class="text-input" style="margin-top:6px;padding:6px;">

          <button class="btn-sm" style="margin-top:10px;width:100%;padding:8px;background:rgba(7,193,96,0.35);border-color:rgba(7,193,96,0.6);" data-add-sticker="1">添加到表情包库</button>
          ${state.apiTestStatus ? `<div style="margin-top:7px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>

        <div class="card">
          <div style="font-size:12.5px;color:rgba(255,255,255,0.75);">已添加表情（${state.stickers.length} 张）</div>
          ${
            state.stickers.length
              ? `<div class="stk-grid">
                  ${state.stickers
                    .map(
                      s => `
                      <div class="stk-card">
                        <button class="stk-del" data-del-sticker="${esc(s.id)}" title="删除">×</button>
                        <img src="${esc(s.url)}" alt="${esc(s.note)}">
                        <div class="stk-note" title="${esc(s.note)}">${esc(s.note)}</div>
                      </div>`
                    )
                    .join('')}
                </div>`
              : `<div style="text-align:center;font-size:12px;color:rgba(255,255,255,0.5);padding:14px 0;">暂无表情，添加后可在微信发表情，角色也会自动调用</div>`
          }
        </div>`;
    } else {
      panelHtml = `
        <div class="card">
          <label class="field-label">副 API 接口地址 (OpenAI 兼容，留空回退酒馆主API)</label>
          <input id="cfg-url" class="text-input" value="${esc(cfg.apiBaseUrl)}" placeholder="https://api.openai.com/v1">

          <label class="field-label">API Key</label>
          <input id="cfg-key" type="password" class="text-input" value="${esc(cfg.apiKey)}" placeholder="sk-...">

          <label class="field-label">模型名称</label>
          <div class="input-row">
            <input id="cfg-model" class="text-input" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / deepseek-chat">
            <button class="btn-sm" data-fetch-models="1">读取模型</button>
          </div>
          ${state.modelFetchStatus ? `<div style="margin-top:5px;font-size:11px;color:#ffdf85;">${esc(state.modelFetchStatus)}</div>` : ''}
          ${
            state.fetchedModels.length
              ? `<select id="cfg-model-select" class="text-input" style="margin-top:6px;padding:7px 8px;">
                  <option value="">-- 从已读取的 ${state.fetchedModels.length} 个模型中选择 --</option>
                  ${state.fetchedModels.map(m => `<option value="${esc(m)}" ${cfg.model === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                </select>`
              : ''
          }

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

          <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;">
            <input id="cfg-toolcall" type="checkbox" ${cfg.useToolCalling ? 'checked' : ''} style="accent-color:#07C160;">
            <span>副 API 启用工具调用 (Function Calling 结构化输出)</span>
          </label>

          <div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.12);">
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:#ffdf85;">
              <input id="cfg-use-preset" type="checkbox" ${cfg.useTavernPreset ? 'checked' : ''} style="accent-color:#07C160;">
              <span>读取酒馆预设栏条目（自动附加到私聊与微博提示词）</span>
            </label>

            <div class="input-row" style="margin-top:8px;">
              <select id="cfg-preset-select" class="text-input" style="padding:7px 8px;">
                <option value="in_use" ${(cfg.tavernPresetName || 'in_use') === 'in_use' ? 'selected' : ''}>当前酒馆启用中的预设</option>
                ${state.presetNames
                  .map(n => `<option value="${esc(n)}" ${cfg.tavernPresetName === n ? 'selected' : ''}>${esc(n)}</option>`)
                  .join('')}
              </select>
              <button class="btn-sm" data-load-presets="1">读取预设</button>
            </div>

            ${state.presetLoadStatus ? `<div style="margin-top:6px;font-size:11px;color:rgba(255,255,255,0.7);">${esc(state.presetLoadStatus)}</div>` : ''}

            ${
              state.presetEntries.length
                ? `<div style="margin-top:8px;max-height:148px;overflow-y:auto;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,0.28);border:1px solid rgba(255,255,255,0.1);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11px;color:rgba(255,255,255,0.65);">
                      <span>勾选要注入的预设条目（已选 ${(cfg.selectedPresetPromptIds || []).length}/${state.presetEntries.length}）</span>
                      <span style="display:flex;gap:6px;">
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-all="1">全选启用</button>
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-none="1">清空</button>
                      </span>
                    </div>
                    ${state.presetEntries
                      .map(p => {
                        const checked = (cfg.selectedPresetPromptIds || []).includes(p.id);
                        return `
                          <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;padding:3px 0;cursor:pointer;">
                            <input type="checkbox" class="cfg-preset-item" value="${esc(p.id)}" ${checked ? 'checked' : ''} style="accent-color:#07C160;">
                            <span style="color:#ffdf85;font-size:10px;">[${esc(p.role)}]</span>
                            <span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</span>
                          </label>`;
                      })
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <label class="field-label" style="margin-top:12px;">自定义补充系统提示词（可选，追加到聊天与微博 System Prompt 末尾）</label>
          <textarea id="cfg-custom-sys" class="text-input" rows="3" style="resize:vertical;font-family:inherit;" placeholder="例如：文风要求、语气偏好或角色口癖补充...">${esc(cfg.customSystemPrompt || '')}</textarea>

          <div style="display:flex;gap:8px;margin-top:14px;">
            <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-save="1">保存配置</button>
            <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-test="1">测试副API</button>
          </div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.12);">
            <button class="btn-sm" style="width:100%;padding:9px;color:#fca5a5;border-color:rgba(248,113,113,0.45);" data-reset-current-save="1">重置当前存档微信/微博并清理旧世界书私聊条目</button>
            <div style="margin-top:5px;font-size:11px;color:rgba(255,255,255,0.55);line-height:1.45;">仅重置本档微信/微博并删除主世界书中的私聊归档条目；角色头像、表情包、副 API 与提示词均会保留。</div>
          </div>
          ${state.apiTestStatus ? `<div style="margin-top:8px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>`;
    }

    return `
      <div class="app-header">
        <div class="app-head-left">
          <button class="icon-back-btn" data-open-app="home">${ICONS.back}</button>
          <div class="app-title">系统设置</div>
        </div>
      </div>
      <div class="seg-bar">
        <button class="seg-btn ${tab === 'appearance' ? 'active' : ''}" data-set-tab="appearance">外观壁纸</button>
        <button class="seg-btn ${tab === 'stickers' ? 'active' : ''}" data-set-tab="stickers">表情包库</button>
        <button class="seg-btn ${tab === 'api' ? 'active' : ''}" data-set-tab="api">API与记忆</button>
      </div>
      ${panelHtml}
    `;
  }

  // ==================== 8. 拖拽定位、掀衣小游戏与主渲染 ====================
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
      if (e.target?.closest?.('button[data-toggle-phone]')) return;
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
        const vw = parentWin.innerWidth || 390;
        const vh = parentWin.innerHeight || 800;
        const nx = clamp(origLeft + (ev.clientX - startX), 6, Math.max(6, vw - rect.width - 6));
        const ny = clamp(origTop + (ev.clientY - startY), 6, Math.max(6, vh - rect.height - 6));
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

  function bindGarmentMiniGame() {
    const stage = $id('st-garment-stage');
    const curtain = $id('st-garment-curtain');
    const toast = $id('st-garment-toast');
    const pill = $id('st-garment-pill');
    const statusEl = $id('st-garment-status');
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
        const rawDeltaPct = ((ev.clientY - startY) / stageH) * 100;
        const targetPct = startPct + rawDeltaPct;

        if (sealed) {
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
          if (statusEl) statusEl.textContent = liftAmt >= 55 ? '松手即可完全掀起' : `正在掀起… ${Math.round(liftAmt)}%`;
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
          if (currentPct < -10) showToast(isSkirt ? '裙摆被按住了，防线未破…' : '衣摆拉不动，防线未破…');
          if (statusEl) statusEl.textContent = '状态：未暴露（拉动会有弹性阻力）';
        } else {
          if (-currentPct >= 55) {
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
      const fabWrap = $id('st-fab-wrap');
      const fabDrag = $id('st-fab-drag');
      applyElementPos(fabWrap, 'fabX', 'fabY', (vw, w) => vw - w - 16, (vh, h) => vh - h - 88);
      makeDraggable(fabDrag, fabWrap, 'fabX', 'fabY');
      return;
    }

    let bodyHtml = '';
    switch (state.activeApp) {
      case 'calendar': bodyHtml = renderCalendar(parsed); break;
      case 'characters': bodyHtml = renderCharacters(); break;
      case 'timetable': bodyHtml = renderTimetable(parsed); break;
      case 'chat': bodyHtml = renderChat(); break;
      case 'weibo': bodyHtml = renderWeibo(); break;
      case 'settings': bodyHtml = renderSettings(); break;
      default: bodyHtml = renderHome(parsed);
    }

    const isHome = state.activeApp === 'home';
    const isWechat = state.activeApp === 'chat';
    const isWeibo = state.activeApp === 'weibo';
    const prevScreen = $id('st-android-screen');
    const prevApp = prevScreen?.dataset?.app || '';
    const prevWbTab = prevScreen?.dataset?.wbTab || '';
    const prevChatId = prevScreen?.dataset?.chatId || '';
    const prevMsgCount = Number(prevScreen?.dataset?.msgCount || -1);
    const curChatSess = state.activeChatId ? state.chatData.contacts.find(c => c.id === state.activeChatId) : null;
    const curMsgCount = curChatSess ? curChatSess.messages.length : -1;
    const prevScroll = {
      screenBody: $q('.screen-body')?.scrollTop || 0,
      wbFeed: $q('.wb-feed')?.scrollTop || 0,
      wxScroll: $q('.wx-scroll')?.scrollTop || 0,
      wxScrollGray: $q('.wx-scroll-gray')?.scrollTop || 0,
      wxMsgArea: $id('st-wx-msg-area')?.scrollTop || 0,
    };

    const screenCls = isWechat ? 'light-mode' : isWeibo ? 'weibo-light' : '';
    const bodyCls = isHome ? 'home-mode' : isWechat || isWeibo ? 'full-app-mode' : '';
    rootEl.innerHTML = `
      <div id="st-phone-win" class="phone-window">
        <div id="st-android-screen" class="android-screen ${screenCls}" data-app="${esc(state.activeApp)}" data-wb-tab="${esc(state.weiboBottomTab + '_' + state.weiboTab)}" data-chat-id="${esc(state.activeChatId || '')}" data-msg-count="${curMsgCount}">
          <div id="st-sys-bar" class="sys-bar" title="按住顶栏可拖动窗口">
            <span>${esc(parsed.timeStr)}</span>
            <div class="sys-drag-pill"></div>
            <div class="sys-icons">
              ${ICONS.signal}
              ${ICONS.wifi}
              ${ICONS.battery}
              <button class="close-phone-btn" data-toggle-phone="1" title="收起手机">✕</button>
            </div>
          </div>
          <div class="screen-body ${bodyCls}">${bodyHtml}</div>
          <div class="gesture-bar" data-open-app="home" title="回到主页">
            <div class="gesture-pill"></div>
          </div>
        </div>
      </div>
    `;

    const winEl = $id('st-phone-win');
    const barEl = $id('st-sys-bar');
    const screenEl = $id('st-android-screen');
    if (isHome) applyHomeWallpaper(screenEl);
    applyElementPos(winEl, 'winX', 'winY', (vw, w) => Math.round((vw - w) / 2), (vh, h) => Math.round((vh - h) / 2));
    makeDraggable(barEl, winEl, 'winX', 'winY');

    // 保留同页面滚动位置，防止点击微博评论/点赞或开关设置时跳回顶部
    if (prevApp === state.activeApp) {
      const sb = $q('.screen-body');
      if (sb && prevScroll.screenBody > 0) sb.scrollTop = prevScroll.screenBody;
      const wxf = $q('.wx-scroll');
      if (wxf && prevScroll.wxScroll > 0) wxf.scrollTop = prevScroll.wxScroll;
      const wxg = $q('.wx-scroll-gray');
      if (wxg && prevScroll.wxScrollGray > 0) wxg.scrollTop = prevScroll.wxScrollGray;
      if (prevWbTab === (state.weiboBottomTab + '_' + state.weiboTab)) {
        const wbf = $q('.wb-feed');
        if (wbf && prevScroll.wbFeed > 0) wbf.scrollTop = prevScroll.wbFeed;
      }
    }

    // 微博评论输入框草稿同步 + 仅在刚展开时聚焦 + 回车发送
    const wbCmtInput = $id('st-wb-cmt-input');
    if (wbCmtInput) {
      wbCmtInput.addEventListener('input', ev => { state.weiboCommentDraft = ev.target.value; });
      if (state.weiboCommentJustOpened) {
        state.weiboCommentJustOpened = false;
        try { wbCmtInput.focus({ preventScroll: true }); } catch {}
      }
      wbCmtInput.addEventListener('keydown', ev => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          $q('[data-wb-cmt-send]')?.click();
        }
      });
    }

    // 绑定副 API 模型下拉框同步到输入框
    const modelSel = $id('cfg-model-select');
    if (modelSel) {
      modelSel.addEventListener('change', () => {
        if (!modelSel.value) return;
        const modelInp = $id('cfg-model');
        if (modelInp) modelInp.value = modelSel.value;
        state.config.model = modelSel.value;
      });
    }

    // 微信聊天室背景与滚动（仅首次进入或有新消息时滚到底部，删旧消息时保留原位）
    const wxMsgArea = $id('st-wx-msg-area');
    if (wxMsgArea) {
      if (curChatSess?.chatBg) {
        wxMsgArea.style.backgroundImage = `url('${curChatSess.chatBg.replace(/'/g, "\\'")}')`;
        wxMsgArea.style.backgroundSize = 'cover';
        wxMsgArea.style.backgroundPosition = 'center';
      }
      if (prevChatId === (state.activeChatId || '') && curMsgCount <= prevMsgCount && !state.chatSending) {
        wxMsgArea.scrollTop = prevScroll.wxMsgArea;
      } else {
        wxMsgArea.scrollTop = wxMsgArea.scrollHeight;
      }
    }

    // 绑定微信头像与聊天背景本地上传
    ['wx-ava-file', 'wx-my-ava-file'].forEach(fid => {
      const el = $id(fid);
      if (!el) return;
      el.addEventListener('change', async ev => {
        const file = ev.target.files?.[0];
        const person = el.dataset.avaTarget;
        if (!file || !person) return;
        try {
          state.avatars[person] = await compressImageFile(file, 160, 0.85);
          saveJSON(STORAGE_KEY_AVATARS, state.avatars);
          render();
        } catch (err) {
          uiAlert('头像上传失败：' + err.message);
        }
      });
    });

    const wxBgFile = $id('wx-bg-file');
    if (wxBgFile) {
      wxBgFile.addEventListener('change', async ev => {
        const file = ev.target.files?.[0];
        const sid = wxBgFile.dataset.bgSession;
        const sess = state.chatData.contacts.find(c => c.id === sid);
        if (!file || !sess) return;
        try {
          sess.chatBg = await compressImageFile(file, 640, 0.8);
          saveChatData();
          render();
        } catch (err) {
          uiAlert('聊天背景上传失败：' + err.message);
        }
      });
    }

    // 绑定主页 App 图标拖动交换位置（桌面鼠标 + 手机触屏均支持，短按正常打开）
    const appGrid = $id('st-app-grid');
    if (appGrid) {
      let dragAppId = null;
      let overAppId = null;
      appGrid.querySelectorAll('.app-tile[data-app-id]').forEach(tile => {
        tile.addEventListener('pointerdown', e => {
          if (e.button && e.button !== 0) return;
          const startX = e.clientX;
          const startY = e.clientY;
          const pid = e.pointerId;
          const srcId = tile.dataset.appId;
          let dragging = false;

          const onMove = ev => {
            if (ev.pointerId !== pid) return;
            if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 12) {
              dragging = true;
              dragAppId = srcId;
              tile.classList.add('dragging');
            }
            if (!dragging) return;
            appGrid.querySelectorAll('.app-tile').forEach(t => t.classList.remove('drop-target'));
            const hit = parentDoc.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.app-tile[data-app-id]');
            if (hit && hit.dataset.appId !== srcId) {
              overAppId = hit.dataset.appId;
              hit.classList.add('drop-target');
            } else {
              overAppId = null;
            }
          };

          const onUp = ev => {
            if (ev.pointerId !== pid) return;
            parentWin.removeEventListener('pointermove', onMove, true);
            parentWin.removeEventListener('pointerup', onUp, true);
            parentWin.removeEventListener('pointercancel', onUp, true);
            tile.classList.remove('dragging');
            appGrid.querySelectorAll('.app-tile').forEach(t => t.classList.remove('drop-target'));

            if (dragging) {
              tile.dataset.justDragged = '1';
              setTimeout(() => { delete tile.dataset.justDragged; }, 120);
              if (dragAppId && overAppId && dragAppId !== overAppId) {
                const defaultOrder = ['calendar', 'characters', 'timetable', 'chat', 'weibo', 'settings'];
                const order = Array.isArray(state.config.appOrder) && state.config.appOrder.length === defaultOrder.length
                  ? [...state.config.appOrder]
                  : [...defaultOrder];
                const i1 = order.indexOf(dragAppId);
                const i2 = order.indexOf(overAppId);
                if (i1 !== -1 && i2 !== -1) {
                  [order[i1], order[i2]] = [order[i2], order[i1]];
                  state.config.appOrder = order;
                  saveJSON(STORAGE_KEY_CFG, state.config);
                  render();
                }
              }
            }
            dragAppId = null;
            overAppId = null;
          };

          parentWin.addEventListener('pointermove', onMove, true);
          parentWin.addEventListener('pointerup', onUp, true);
          parentWin.addEventListener('pointercancel', onUp, true);
        });
      });
    }
    const wxInput = $id('st-chat-input');
    if (wxInput) {
      wxInput.addEventListener('input', e => { state.chatDraft = e.target.value; });
      wxInput.addEventListener('keydown', async e => {
        if (e.key === 'Enter' && !e.shiftKey && !state.chatSending) {
          e.preventDefault();
          const txt = wxInput.value.trim();
          if (txt && state.activeChatId) {
            state.chatDraft = '';
            queueChatMessage(state.activeChatId, txt);
          }
        }
      });
    }

    // 微信 / 微博搜索框绑定
    const newFriendNameEl = $id('st-new-friend-name');
    if (newFriendNameEl) newFriendNameEl.addEventListener('input', e => { state.newFriendName = e.target.value; });
    const newFriendBioEl = $id('st-new-friend-bio');
    if (newFriendBioEl) newFriendBioEl.addEventListener('input', e => { state.newFriendBio = e.target.value; });
    const newGroupNameEl = $id('st-new-group-name');
    if (newGroupNameEl) newGroupNameEl.addEventListener('input', e => { state.newGroupName = e.target.value; });

    const wbDraftEl = $id('st-wb-draft');
    if (wbDraftEl) {
      wbDraftEl.addEventListener('input', e => { state.weiboDraft = e.target.value; });
    }

    const wxSearch = $id('st-wx-search');
    if (wxSearch) {
      const syncWxSearch = val => {
        state.chatSearch = val;
        render();
        const el = $id('st-wx-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
      wxSearch.addEventListener('input', e => {
        if (e.isComposing) return;
        syncWxSearch(e.target.value);
      });
      wxSearch.addEventListener('compositionend', e => syncWxSearch(e.target.value));
    }
    const wbSearch = $id('st-wb-search');
    if (wbSearch) {
      const syncWbSearch = val => {
        state.weiboSearch = val;
        render();
        const el = $id('st-wb-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
      wbSearch.addEventListener('input', e => {
        if (e.isComposing) return;
        syncWbSearch(e.target.value);
      });
      wbSearch.addEventListener('compositionend', e => syncWbSearch(e.target.value));
    }

    // 本地壁纸上传绑定
    const wpFile = $id('cfg-wp-file');
    if (wpFile) {
      wpFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageFile(file, 720, 0.82);
          state.config.customWallpaper = dataUrl;
          saveJSON(STORAGE_KEY_CFG, state.config);
          render();
        } catch (err) {
          uiAlert('壁纸上传失败：' + err.message);
        }
      });
    }

    // 本地表表情包图片上传暂存
    const stkFile = $id('stk-file-input');
    if (stkFile) {
      stkFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          state.stickerPendingDataUrl = await compressImageFile(file, 220, 0.84);
          state.apiTestStatus = '✓ 已选好本地图片，请填写备注后点击「添加到表情包库」';
          render();
        } catch (err) {
          uiAlert('表情图片读取失败：' + err.message);
        }
      });
    }

    bindGarmentMiniGame();
  }

  // 阻止手机容器内的键盘、输入法与鼠标/触控事件冒泡到酒馆主页面，
  // 既防止酒馆全局快捷键拦截打字，也防止主页面点击监听误触发失焦或关闭抽屉
  [
    'keydown', 'keypress', 'keyup', 'input', 'beforeinput',
    'compositionstart', 'compositionupdate', 'compositionend',
    'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend',
  ].forEach(evtName => {
    host.addEventListener(evtName, e => {
      e.stopPropagation();
    });
  });

  host.addEventListener('click', async e => {
    e.stopPropagation();
    const rawTarget = e.target;
    const elTarget = rawTarget && rawTarget.nodeType === 1 ? rawTarget : rawTarget?.parentElement;
    if (!elTarget || typeof elTarget.closest !== 'function') return;
    const target = elTarget.closest(
      '[data-toggle-phone],[data-open-app],[data-cal-nav],[data-cal-day],[data-select-char],[data-back-charlist],[data-char-tab],[data-privacy-mode],[data-privacy-reset],[data-refresh-mvu],[data-tt-day],[data-chat-open],[data-chat-modal],[data-chat-clear],[data-chat-delete-session],[data-del-msg],[data-play-voice],[data-wx-settings],[data-wx-save-ava],[data-wx-reset-ava],[data-wx-save-bg],[data-wx-reset-bg],[data-wx-menu],[data-wx-tab],[data-wx-toggle-stk],[data-send-sticker],[data-open-stickers-cfg],[data-toggle-grp-member],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-trigger-ai],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-repost],[data-wb-follow],[data-wb-tab],[data-wb-bottom],[data-wb-compose],[data-wb-insert-topic],[data-wb-hot],[data-wb-comment-toggle],[data-wb-cmt-send],[data-set-tab],[data-set-wp],[data-apply-wp-url],[data-clear-wp],[data-add-sticker],[data-del-sticker],[data-fetch-models],[data-load-presets],[data-preset-all],[data-preset-none],[data-cfg-save],[data-cfg-test],[data-reset-current-save]'
    );

    if (!target) {
      if (state.chatMenuOpen) { state.chatMenuOpen = false; render(); }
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
      if (target.dataset.justDragged) return;
      state.activeApp = target.dataset.openApp;
      state.chatSettingsOpen = false;
      state.selectedChar = null;
      state.chatModal = null;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboComposeOpen = false;
      render();
      return;
    }
    if (target.dataset.openStickersCfg) {
      state.activeApp = 'settings';
      state.settingsTab = 'stickers';
      state.chatStickerOpen = false;
      render();
      return;
    }

    // 日历
    if (target.dataset.calNav !== undefined) {
      const step = Number(target.dataset.calNav);
      if (step === 0) {
        const p = parseGameTime();
        state.calYear = p.year; state.calMonth = p.month; state.calSelectedDay = p.day;
      } else {
        state.calMonth += step;
        if (state.calMonth < 1) { state.calMonth = 12; state.calYear--; }
        if (state.calMonth > 12) { state.calMonth = 1; state.calYear++; }
        state.calSelectedDay = 1;
      }
      render(); return;
    }
    if (target.dataset.calDay) { state.calSelectedDay = Number(target.dataset.calDay); render(); return; }

    // 人物状态
    if (target.dataset.selectChar) { state.selectedChar = target.dataset.selectChar; state.charDetailTab = 'face'; state.privacyRevealed = false; render(); return; }
    if (target.dataset.backCharlist) { state.selectedChar = null; state.privacyRevealed = false; render(); return; }
    if (target.dataset.charTab) { state.charDetailTab = target.dataset.charTab; state.privacyRevealed = false; render(); return; }
    if (target.dataset.privacyMode) { state.privacyMode = target.dataset.privacyMode; state.privacyRevealed = false; render(); return; }
    if (target.dataset.privacyReset) { state.privacyRevealed = false; render(); return; }
    if (target.dataset.refreshMvu) { syncFromMvu(); render(); return; }

    // 课程表
    if (target.dataset.ttDay) { state.timetableDay = Number(target.dataset.ttDay); render(); return; }

    // 微信
    if (target.dataset.wxMenu) { state.chatMenuOpen = !state.chatMenuOpen; render(); return; }
    if (target.dataset.wxTab) { state.chatTab = target.dataset.wxTab; state.chatMenuOpen = false; render(); return; }
    if (target.dataset.wxToggleStk) { state.chatStickerOpen = !state.chatStickerOpen; render(); return; }
    if (target.dataset.sendSticker) {
      const stk = state.stickers.find(s => s.id === target.dataset.sendSticker);
      if (stk && state.activeChatId) queueChatMessage(state.activeChatId, '', stk);
      return;
    }
    if (target.dataset.chatOpen !== undefined) {
      const openId = target.dataset.chatOpen || null;
      if (openId) {
        const sess = state.chatData.contacts.find(c => c.id === openId);
        if (sess && sess.hiddenInChatList) {
          sess.hiddenInChatList = false;
          saveChatData();
        }
      }
      state.activeChatId = openId;
      state.chatSyncStatus = '';
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      render(); return;
    }
    if (target.dataset.chatModal !== undefined) {
      state.chatModal = target.dataset.chatModal || null;
      state.chatMenuOpen = false;
      state.newFriendName = '';
      state.newFriendBio = '';
      state.newGroupName = '';
      state.newGroupMembers = [];
      render(); return;
    }
    if (target.dataset.toggleGrpMember) {
      const mName = target.dataset.toggleGrpMember;
      const gnEl = $id('st-new-group-name');
      if (gnEl) state.newGroupName = gnEl.value;
      if (state.newGroupMembers.includes(mName)) {
        state.newGroupMembers = state.newGroupMembers.filter(x => x !== mName);
      } else {
        state.newGroupMembers = [...state.newGroupMembers, mName];
      }
      render(); return;
    }
    if (target.dataset.wxSettings !== undefined) {
      state.chatSettingsOpen = target.dataset.wxSettings === '1';
      render(); return;
    }
    if (target.dataset.playVoice !== undefined) {
      const idx = Number(target.dataset.playVoice);
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      const msg = session?.messages?.[idx];
      if (msg && msg.type === 'voice') {
        const key = `${session.id}:${idx}`;
        if (state.voicePlayTimer) { clearTimeout(state.voicePlayTimer); state.voicePlayTimer = null; }
        if (!msg.expanded) {
          msg.played = true;
          msg.expanded = true;
          state.playingVoiceKey = key;
          saveChatData();
          render();
          state.voicePlayTimer = setTimeout(() => {
            state.playingVoiceKey = null;
            state.voicePlayTimer = null;
            $qa('.wx-voice-playing').forEach(el => el.classList.remove('wx-voice-playing'));
          }, 1400);
        } else {
          msg.expanded = false;
          state.playingVoiceKey = null;
          saveChatData();
          render();
        }
      }
      return;
    }
    if (target.dataset.delMsg !== undefined) {
      const idx = Number(target.dataset.delMsg);
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      if (session && idx >= 0 && idx < session.messages.length) {
        if (!uiConfirm('确定删除这条消息吗？')) return;
        session.messages.splice(idx, 1);
        saveChatData();
        render();
      }
      return;
    }
    if (target.dataset.chatDeleteSession) {
      const sid = target.dataset.chatDeleteSession;
      const sess = state.chatData.contacts.find(c => c.id === sid);
      if (!sess) return;
      if (sess.type === 'group') {
        if (!uiConfirm(`确定删除并退出群聊「${sess.name}」吗？聊天记录也将一并清除。`)) return;
        state.chatData.contacts = state.chatData.contacts.filter(c => c.id !== sid);
      } else {
        if (!uiConfirm(`确定删除与「${sess.name}」的聊天会话并清空记录吗？\n（好友仍会保留在「通讯录」中，随时可重新发起聊天）`)) return;
        sess.messages = [];
        sess.hiddenInChatList = true;
      }
      if (state.activeChatId === sid) {
        state.activeChatId = null;
        state.chatSettingsOpen = false;
      }
      saveChatData();
      render(); return;
    }
    if (target.dataset.wxSaveAva) {
      const person = target.dataset.wxSaveAva;
      const u = $id('wx-ava-url')?.value.trim();
      if (u) {
        state.avatars[person] = u;
        saveJSON(STORAGE_KEY_AVATARS, state.avatars);
        render();
      }
      return;
    }
    if (target.dataset.wxResetAva) {
      delete state.avatars[target.dataset.wxResetAva];
      saveJSON(STORAGE_KEY_AVATARS, state.avatars);
      render(); return;
    }
    if (target.dataset.wxSaveBg) {
      const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxSaveBg);
      const u = $id('wx-bg-url')?.value.trim();
      if (sess && u) {
        sess.chatBg = u;
        saveChatData();
        render();
      }
      return;
    }
    if (target.dataset.wxResetBg) {
      const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxResetBg);
      if (sess) {
        sess.chatBg = '';
        saveChatData();
        render();
      }
      return;
    }
    if (target.dataset.chatClear) {
      const session = state.chatData.contacts.find(c => c.id === target.dataset.chatClear);
      if (session) {
        if (!uiConfirm(`确定清空与「${session.name}」的所有聊天记录吗？`)) return;
        session.messages = [];
        state.chatSettingsOpen = false;
        saveChatData();
        state.chatSyncStatus = '已清空当前聊天记录';
        render();
      }
      return;
    }
    if (target.dataset.confirmAddFriend) {
      const name = ($id('st-new-friend-name')?.value || state.newFriendName || '').trim();
      const bio = ($id('st-new-friend-bio')?.value || state.newFriendBio || '').trim();
      if (!name) { uiAlert('请先输入对方姓名或昵称'); return; }
      const existing = state.chatData.contacts.find(c => c.type === 'single' && c.name === name);
      if (existing) {
        existing.hiddenInChatList = false;
        if (bio) existing.bio = bio;
      } else {
        state.chatData.contacts.unshift({ id: 'friend_' + Date.now(), type: 'single', name, members: [name], bio, messages: [], hiddenInChatList: false });
      }
      saveChatData();
      state.newFriendName = ''; state.newFriendBio = '';
      state.chatModal = null; state.chatTab = 'chats'; render(); return;
    }
    if (target.dataset.confirmCreateGroup) {
      const name = ($id('st-new-group-name')?.value || state.newGroupName || '').trim();
      const members = Array.isArray(state.newGroupMembers) ? state.newGroupMembers.slice() : [];
      if (!name || members.length < 2) { uiAlert('请填写群名并至少选择 2 名成员'); return; }
      state.chatData.contacts.unshift({ id: 'grp_' + Date.now(), type: 'group', name, members, bio: '', messages: [] });
      saveChatData();
      state.newGroupName = ''; state.newGroupMembers = [];
      state.chatModal = null; state.chatTab = 'chats'; render(); return;
    }
    if (target.dataset.sendChat) {
      const input = $id('st-chat-input');
      const txt = (input?.value || state.chatDraft || '').trim();
      if (txt) {
        state.chatDraft = '';
        queueChatMessage(target.dataset.sendChat, txt);
      }
      return;
    }
    if (target.dataset.triggerAi) {
      await triggerAiReply(target.dataset.triggerAi);
      return;
    }

    // 微博
    if (target.dataset.wbTab) { state.weiboTab = target.dataset.wbTab; render(); return; }
    if (target.dataset.wbBottom) { state.weiboBottomTab = target.dataset.wbBottom; render(); return; }
    if (target.dataset.wbCompose !== undefined) { state.weiboComposeOpen = target.dataset.wbCompose === '1'; render(); return; }
    if (target.dataset.wbInsertTopic) {
      const ta = $id('st-wb-draft');
      const cur = ta ? ta.value : state.weiboDraft;
      state.weiboDraft = `${cur}#${target.dataset.wbInsertTopic}# `;
      render(); return;
    }
    if (target.dataset.wbHot) {
      state.weiboTab = 'recommend';
      state.weiboBottomTab = 'home';
      await generateWeiboFeed(target.dataset.wbHot);
      return;
    }
    if (target.dataset.wbGen) { await generateWeiboFeed(); return; }
    if (target.dataset.wbPost) {
      const draft = $id('st-wb-draft')?.value.trim();
      if (!draft) return;
      const p = parseGameTime();
      const newPost = {
        id: 'wb_' + Date.now(), author: '我', tag: '学园客户端', time: p.timeStr,
        content: draft, likes: 0, reposts: 0, liked: false, comments: [],
      };
      state.weiboData.posts.unshift(newPost);
      state.weiboDraft = ''; state.weiboComposeOpen = false; state.weiboBottomTab = 'home'; state.weiboTab = 'recommend';
      saveWeiboData();
      render();
      await generateWeiboReactions(newPost, 'post');
      return;
    }
    if (target.dataset.wbFollow) {
      const author = target.dataset.wbFollow;
      if (state.weiboFollowed.includes(author)) state.weiboFollowed = state.weiboFollowed.filter(x => x !== author);
      else state.weiboFollowed.push(author);
      render(); return;
    }
    if (target.dataset.wbRepost) {
      const post = state.weiboData.posts.find(p => p.id === target.dataset.wbRepost);
      if (post) { post.reposts = (Number(post.reposts) || 0) + 1; saveWeiboData(); render(); }
      return;
    }
    if (target.dataset.wbLike) {
      const post = state.weiboData.posts.find(p => p.id === target.dataset.wbLike);
      if (post) { post.liked = !post.liked; post.likes += post.liked ? 1 : -1; saveWeiboData(); render(); }
      return;
    }
    if (target.dataset.wbCommentToggle) {
      const nextId = target.dataset.wbCommentToggle;
      if (state.weiboCommentTarget === nextId) {
        state.weiboCommentTarget = null;
        state.weiboCommentJustOpened = false;
      } else {
        if (state.weiboCommentTarget !== nextId) state.weiboCommentDraft = '';
        state.weiboCommentTarget = nextId;
        state.weiboCommentJustOpened = true;
      }
      render(); return;
    }
    if (target.dataset.wbCmtSend) {
      const txt = ($id('st-wb-cmt-input')?.value || state.weiboCommentDraft || '').trim();
      const post = state.weiboData.posts.find(p => p.id === target.dataset.wbCmtSend);
      if (post && txt) {
        post.comments.push({ author: '我', content: txt });
        state.weiboCommentTarget = null;
        state.weiboCommentDraft = '';
        state.weiboCommentJustOpened = false;
        saveWeiboData();
        render();
        await generateWeiboReactions(post, 'comment', txt);
      }
      return;
    }

    // 设置：外观 / 表情包 / API
    if (target.dataset.setTab) {
      state.settingsTab = target.dataset.setTab;
      state.apiTestStatus = '';
      if (state.settingsTab === 'api' && !state.presetEntries.length) {
        await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
      }
      render();
      return;
    }
    if (target.dataset.fetchModels) {
      const curUrl = $id('cfg-url')?.value.trim() || '';
      const curKey = $id('cfg-key')?.value.trim() || '';
      const curModel = $id('cfg-model')?.value.trim() || '';
      state.config.apiBaseUrl = curUrl;
      state.config.apiKey = curKey;
      if (curModel) state.config.model = curModel;
      await fetchSubApiModels(curUrl, curKey);
      return;
    }
    if (target.dataset.loadPresets) {
      const selName = $id('cfg-preset-select')?.value || 'in_use';
      state.config.tavernPresetName = selName;
      state.config.selectedPresetPromptIds = [];
      await refreshTavernPresets(selName);
      saveJSON(STORAGE_KEY_CFG, state.config);
      render();
      return;
    }
    if (target.dataset.presetAll) {
      state.config.selectedPresetPromptIds = state.presetEntries.filter(p => p.enabled).map(p => p.id);
      saveJSON(STORAGE_KEY_CFG, state.config);
      render();
      return;
    }
    if (target.dataset.presetNone) {
      state.config.selectedPresetPromptIds = [];
      saveJSON(STORAGE_KEY_CFG, state.config);
      render();
      return;
    }
    if (target.dataset.setWp) {
      state.config.wallpaperPreset = target.dataset.setWp;
      state.config.customWallpaper = '';
      saveJSON(STORAGE_KEY_CFG, state.config);
      render(); return;
    }
    if (target.dataset.applyWpUrl) {
      const u = $id('cfg-wp-url')?.value.trim();
      if (u) { state.config.customWallpaper = u; saveJSON(STORAGE_KEY_CFG, state.config); render(); }
      return;
    }
    if (target.dataset.clearWp) {
      state.config.customWallpaper = '';
      saveJSON(STORAGE_KEY_CFG, state.config);
      render(); return;
    }
    if (target.dataset.addSticker) {
      const note = $id('stk-note-input')?.value.trim();
      const urlVal = $id('stk-url-input')?.value.trim();
      const finalUrl = state.stickerPendingDataUrl || urlVal;
      if (!note || !finalUrl) {
        state.apiTestStatus = '⚠ 请填写表情备注，并提供图片链接或上传本地图片';
        render(); return;
      }
      state.stickers.unshift({ id: 'stk_' + Date.now(), url: finalUrl, note });
      state.stickerPendingDataUrl = '';
      saveJSON(STORAGE_KEY_STICKERS, state.stickers);
      state.apiTestStatus = `✓ 已添加表情「${note}」，微信对话中可互发`;
      render(); return;
    }
    if (target.dataset.delSticker) {
      state.stickers = state.stickers.filter(s => s.id !== target.dataset.delSticker);
      saveJSON(STORAGE_KEY_STICKERS, state.stickers);
      render(); return;
    }
    if (target.dataset.resetCurrentSave) {
      if (!uiConfirm('确定重置当前存档的微信聊天记录、自定义好友/群聊和微博动态，并删除角色主世界书中的旧私聊条目吗？\n（不会重置头像、表情包、副 API 和提示词）')) return;
      state.apiTestStatus = '正在重置本档数据并清理旧世界书私聊条目...';
      render();
      const res = await syncSaveScopedState(true);
      state.apiTestStatus = `✓ 本档微信/微博已重置（${res?.msg || '已完成'}）`;
      render();
      return;
    }
    if (target.dataset.cfgSave) {
      state.config = Object.assign({}, state.config, {
        apiBaseUrl: $id('cfg-url')?.value.trim() || '',
        apiKey: $id('cfg-key')?.value.trim() || '',
        model: $id('cfg-model')?.value.trim() || '',
        temperature: 0.85,
        contextFloors: Number($id('cfg-floors')?.value) || 8,
        lorebookEntryName: $id('cfg-entry')?.value.trim() || '聊天记录',
        autoSaveLorebook: Boolean($id('cfg-autosave')?.checked),
        acuIndexEntryName: $id('cfg-acu-entry')?.value.trim() || 'TavernDB-ACU-CustomExport-纪要索引',
        acuIndexCount: Math.max(0, Math.min(10, Number($id('cfg-acu-count')?.value ?? 3))),
        acuUseSubApiIndex: Boolean($id('cfg-acu-subapi')?.checked),
        useToolCalling: Boolean($id('cfg-toolcall')?.checked),
        customSystemPrompt: $id('cfg-custom-sys')?.value || '',
        useTavernPreset: Boolean($id('cfg-use-preset')?.checked),
        tavernPresetName: $id('cfg-preset-select')?.value || state.config.tavernPresetName || 'in_use',
        selectedPresetPromptIds: state.presetEntries.length
          ? Array.from($qa('.cfg-preset-item:checked')).map(el => el.value)
          : (state.config.selectedPresetPromptIds || []),
      });
      saveJSON(STORAGE_KEY_CFG, state.config);
      state.apiTestStatus = '✓ 配置已保存到本地';
      render(); return;
    }
    if (target.dataset.cfgTest) {
      const curUrl = $id('cfg-url')?.value.trim();
      const curKey = $id('cfg-key')?.value.trim();
      const curModel = $id('cfg-model')?.value.trim();
      if (curUrl !== undefined) state.config.apiBaseUrl = curUrl;
      if (curKey !== undefined) state.config.apiKey = curKey;
      if (curModel !== undefined) state.config.model = curModel;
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
  function isTypingInPhone() {
    const active = parentDoc.activeElement;
    if (!active || !host.contains(active)) return false;
    const tag = active.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(active.isContentEditable);
  }

  function syncFromMvu() {
    state.statData = getStatData();
    const p = parseGameTime();
    state.calYear = p.year;
    state.calMonth = p.month;
    state.calSelectedDay = p.day;
    if (p.weekDayNum >= 1 && p.weekDayNum <= 5) {
      state.timetableDay = p.weekDayNum;
    }
    // 正在手机里打字时绝不抢焦点重绘
    if (!isTypingInPhone()) render();
  }

  const onResize = () => {
    // 手机弹出虚拟键盘时会触发 resize，打字期间不移动窗口，防止打断焦点或把输入框顶出屏幕
    if (isTypingInPhone()) return;
    const fabWrap = $id('st-fab-wrap');
    if (fabWrap) applyElementPos(fabWrap, 'fabX', 'fabY', (vw, w) => vw - w - 16, (vh, h) => vh - h - 88);
    const winEl = $id('st-phone-win');
    if (winEl) applyElementPos(winEl, 'winX', 'winY', (vw, w) => Math.round((vw - w) / 2), (vh, h) => Math.round((vh - h) / 2));
  };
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
        bind(tavern_events.CHAT_CHANGED, async () => {
          await syncSaveScopedState(false);
          syncFromMvu();
        });
      }
    }

    try {
      await syncSaveScopedState(false);
    } catch (e) {
      console.warn('[AndroidPhone] 存档隔离初始化异常，已回退默认状态:', e);
    }
    syncFromMvu();
  }

  let cleanedUp = false;
  let frameObserver = null;
  let frameWatchTimer = null;

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    if (state.voicePlayTimer) {
      clearTimeout(state.voicePlayTimer);
      state.voicePlayTimer = null;
    }
    if (frameObserver) {
      try { frameObserver.disconnect(); } catch {}
      frameObserver = null;
    }
    if (frameWatchTimer) {
      try { parentWin.clearInterval(frameWatchTimer); } catch {}
      frameWatchTimer = null;
    }
    try { parentWin.removeEventListener('resize', onResize); } catch {}
    try { window.removeEventListener('pagehide', cleanup); } catch {}
    try { window.removeEventListener('unload', cleanup); } catch {}
    try { window.removeEventListener('beforeunload', cleanup); } catch {}
    unsubscribers.forEach(fn => {
      try { fn(); } catch {}
    });
    unsubscribers.length = 0;
    try { host.remove(); } catch {}
    try { styleEl.remove(); } catch {}
    if (parentWin.__ST_ANDROID_PHONE_CLEANUP__ === cleanup) {
      try { delete parentWin.__ST_ANDROID_PHONE_CLEANUP__; } catch { parentWin.__ST_ANDROID_PHONE_CLEANUP__ = null; }
    }
  }

  parentWin.__ST_ANDROID_PHONE_CLEANUP__ = cleanup;

  // 关闭/停用酒馆助手脚本时自动清理挂载在主页面的小手机按钮与样式，无需手动刷新
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);
  window.addEventListener('beforeunload', cleanup);

  try {
    const frameEl = window !== parentWin ? window.frameElement : null;
    if (frameEl) {
      if (frameEl.parentNode && typeof parentWin.MutationObserver === 'function') {
        frameObserver = new parentWin.MutationObserver(() => {
          if (!frameEl.isConnected) cleanup();
        });
        frameObserver.observe(frameEl.parentNode, { childList: true });
      }
      // 兜底监听外层容器被整体移除的场景
      frameWatchTimer = parentWin.setInterval(() => {
        if (!frameEl.isConnected) cleanup();
      }, 600);
    }
  } catch {}

  // 先立即渲染悬浮入口，避免等待 MVU 初始化期间按钮无响应
  render();
  void boot();
})();