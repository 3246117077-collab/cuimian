/**
 * 酒馆助手 (JS-Slash-Runner) 前端小手机脚本 — 重制旗舰版 v3.4 (双轨个人警戒度 + 新等级曲线 + Lv.3暗网锁 + 日元兑系统代币版)
 *
 * 适用环境：SillyTavern + 酒馆助手 (JS-Slash-Runner) + MagVarUpdate (MVU)
 * 适配变量：世界（游戏模式/当前章节/当前时间/当前地点/公众怀疑度）+ 八大固定角色 + 其他角色（好感度/催眠度/催眠深度/警戒度/当前状态/脸部描写/当前穿着/内衣/短期暗示/永久暗示）
 *
 * 核心特性：
 * 1. 标准 srcdoc 独立同源 iframe + 四重 PC 输入焦点护盾：彻底解决 PC 端酒馆必须长按鼠标才能打字、松手即失焦与 IME 候选词被打断的问题
 * 2. 现代旗舰安卓主屏：Material You 时钟与状态胶囊、5 款写实矢量壁纸 + 自定义上传、图标拖拽排序、悬浮底栏
 * 3. 人物状态 App：分组筛选（全部/女主/跟班/其他）、好感/催眠/深度进度条、神态/穿着/掀衣掀裙隐私交互/短期与永久暗示卡片
 * 4. 原生高还原微信 App：单聊/群聊/添加好友、局部无损搜索、表情包托盘与 AI 自动发表情、语音条播放与转文字、连发后再点 AI 回复
 * 5. 原生高还原微博 App：关注/发现/热榜、局部无损搜索、副 API 结合剧情与人设刷动态、发帖与评论触发角色自动互动
 * 6. 类脑双阶段记忆检索（ACU 蓝灯纪要索引 → 绿灯详情）+ 按游戏时间戳独立归档世界书 + 存档级隔离清理
 */

(() => {
  'use strict';

  // ==================== 0. 常量、存储键与热重载清理 ====================
  const HOST_ID = 'st-android-phone-host';
  const STYLE_ID = 'st-android-phone-style';
  const STORAGE_KEY_CFG = 'st_android_phone_cfg_v1';
  const STORAGE_KEY_CHAT_PREFIX = 'st_android_phone_chats_v2::';
  const STORAGE_KEY_WEIBO_PREFIX = 'st_android_phone_weibo_v2::';
  const STORAGE_KEY_POS = 'st_android_phone_pos_v2';
  const STORAGE_KEY_STICKERS = 'st_android_phone_stickers_v1';
  const STORAGE_KEY_STICKER_PREFS = 'st_android_phone_sticker_prefs_v1';
  const STORAGE_KEY_AVATARS = 'st_android_phone_avatars_v1';
  const STORAGE_KEY_PINNED_CHARS = 'st_android_phone_pinned_chars_v1';
  const STORAGE_KEY_CUSTOM_VISITORS = 'st_android_phone_custom_visitors_v1';
  const STORAGE_KEY_PROFILE_PREFIX = 'st_android_phone_profile_v1::';
  const STORAGE_KEY_JOBS_PREFIX = 'st_android_phone_jobs_v1::';
  const STORAGE_KEY_DARKNET_PREFIX = 'st_android_phone_darknet_v1::';
  const STORAGE_KEY_WISH_PREFIX = 'st_android_phone_wish_v1::';
  const STORAGE_KEY_QUESTS_PREFIX = 'st_android_phone_quests_v1::';
  const IDB_MEDIA_DB = 'st_android_phone_media_db_v1';
  const IDB_MEDIA_STORE = 'kv';
  const IDB_KEY_AVATARS = 'avatars_v1';
  const IDB_KEY_CUSTOM_VISITORS = 'custom_visitors_v1';

  let _mediaDbPromise = null;
  const _chatBgMemoryCache = new Map();

  function openMediaDb() {
    if (_mediaDbPromise) return _mediaDbPromise;
    _mediaDbPromise = new Promise((resolve, reject) => {
      try {
        const idb = (window.parent && window.parent.indexedDB) || window.indexedDB;
        if (!idb) {
          _mediaDbPromise = null;
          return reject(new Error('当前浏览器不支持 IndexedDB'));
        }
        const req = idb.open(IDB_MEDIA_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_MEDIA_STORE)) db.createObjectStore(IDB_MEDIA_STORE);
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            try { db.close(); } catch {}
            _mediaDbPromise = null;
          };
          db.onclose = () => { _mediaDbPromise = null; };
          resolve(db);
        };
        req.onerror = () => {
          _mediaDbPromise = null;
          reject(req.error || new Error('打开 IndexedDB 失败'));
        };
      } catch (e) {
        _mediaDbPromise = null;
        reject(e);
      }
    });
    return _mediaDbPromise;
  }

  function closeMediaDb() {
    const p = _mediaDbPromise;
    _mediaDbPromise = null;
    if (p) p.then(db => { try { db.close(); } catch {} }).catch(() => {});
  }

  async function idbGet(key) {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_MEDIA_STORE, 'readonly');
        const req = tx.objectStore(IDB_MEDIA_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return undefined;
    }
  }

  async function idbSet(key, value) {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_MEDIA_STORE, 'readwrite');
      tx.objectStore(IDB_MEDIA_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('写入 IndexedDB 失败'));
      tx.onabort = () => reject(tx.error || new Error('写入 IndexedDB 中止'));
    });
  }

  async function resolveChatBgUrl(rawBg) {
    const s = String(rawBg || '').trim();
    if (!s) return '';
    if (!s.startsWith('idb://')) return s;
    const key = s.slice(6);
    if (_chatBgMemoryCache.has(key)) return _chatBgMemoryCache.get(key) || '';
    const dataUrl = await idbGet(key);
    const val = typeof dataUrl === 'string' ? dataUrl : '';
    if (val) _chatBgMemoryCache.set(key, val);
    return val;
  }

  const parentWin = window.parent || window;
  const parentDoc = parentWin.document || document;
  const topWin = (() => {
    try {
      if (window.top && window.top.document) return window.top;
    } catch {}
    return parentWin;
  })();
  const uiAlert = msg => (typeof parentWin.alert === 'function' ? parentWin.alert(msg) : window.alert(msg));
  const uiConfirm = msg => (typeof parentWin.confirm === 'function' ? parentWin.confirm(msg) : window.confirm(msg));

  if (typeof parentWin.__ST_ANDROID_PHONE_CLEANUP__ === 'function') {
    try {
      parentWin.__ST_ANDROID_PHONE_CLEANUP__();
    } catch (e) {
      console.warn('[AndroidPhone] 清理旧实例失败:', e);
    }
  }
  try {
    parentDoc.querySelectorAll('#' + HOST_ID).forEach(el => el.remove());
    parentDoc.querySelectorAll('#' + STYLE_ID).forEach(el => el.remove());
  } catch {}

  // ==================== 1. 角色、课表与节日配置（单一数据源，严格对齐 MVU Zod Schema） ====================
  // 自动继承当前 phone.js 自身的加载路径（无论用提交号、Release 还是 testingcf 镜像都会自动对齐，永不 404）
  const GH_REPO_BASE = new URL('./', import.meta.url).href;
  const GH_AVATAR_BASE = GH_REPO_BASE + 'chra/';
  const GH_MAP_BASE = GH_REPO_BASE + 'map/';

  function buildRepoAssetFallbacks(url) {
    const raw = String(url || '').trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return [];
    const jsdMatch = raw.match(/^https?:\/\/(testingcf|fastly|cdn|gcore)\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/(.+)$/i);
    if (jsdMatch) {
      const [, curHost, owner, repo, ref, assetPath] = jsdMatch;
      const hostLow = curHost.toLowerCase();
      const mirrors = ['fastly', 'cdn', 'testingcf'].filter(h => h !== hostLow)
        .map(h => `https://${h}.jsdelivr.net/gh/${owner}/${repo}@${ref}/${assetPath}`);
      mirrors.push(`https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${assetPath}`);
      return mirrors;
    }
    const rawGhMatch = raw.match(/^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i);
    if (rawGhMatch) {
      const [, owner, repo, ref, assetPath] = rawGhMatch;
      return [
        `https://testingcf.jsdelivr.net/gh/${owner}/${repo}@${ref}/${assetPath}`,
        `https://fastly.jsdelivr.net/gh/${owner}/${repo}@${ref}/${assetPath}`,
      ];
    }
    return [];
  }

  function isStaleBuiltinRepoAvatarUrl(url) {
    const s = String(url || '').trim();
    if (!s || s.startsWith('data:') || s.startsWith('blob:')) return false;
    return /(?:jsdelivr\.net\/gh|raw\.githubusercontent\.com)\/[^/]+\/cuimian(?:@[^/]+|\/[^/]+)?\/chra\//i.test(s);
  }

  const CHAR_REGISTRY = [
    { name: '日高舞夜', group: 'main', color: '#8e54e9', bubbleColor: '#ec4899', avatar: '舞', handle: '墨页微凉', avatarFile: '日高舞夜q.jpeg', aliases: ['舞夜'] },
    { name: '鹦川流衣', group: 'main', color: '#4776e6', bubbleColor: '#fb923c', avatar: '流', handle: '青笺煮茶', avatarFile: '流衣q.jpeg', aliases: ['流衣'] },
    { name: '静内萤火', group: 'main', color: '#f857a6', bubbleColor: '#818cf8', avatar: '萤', handle: '萤火今天也满电', avatarFile: '萤火q.jpeg', aliases: ['萤火'] },
    { name: '丰乡沙流', group: 'main', color: '#11998e', bubbleColor: '#2dd4bf', avatar: '沙', handle: '夏洛特在吃瓜', avatarFile: '沙流q.jpeg', aliases: ['沙流'] },
    { name: '富川紫云', group: 'main', color: '#9d50bb', bubbleColor: '#a78bfa', avatar: '紫', handle: '今天也很烦', avatarFile: '紫云q.jpeg', aliases: ['紫云'] },
    { name: '田浦汐见', group: 'main', color: '#f2994a', bubbleColor: '#38bdf8', avatar: '汐', handle: '干饭小团子', avatarFile: '汐见q.jpeg', aliases: ['汐见'] },
    { name: '西园寺爱丽莎', group: 'main', color: '#e85d9e', bubbleColor: '#f59e0b', avatar: '爱', handle: 'Alisa_Ribbon', avatarFile: '爱丽莎q.jpeg', aliases: ['爱丽莎'] },
    { name: '犬冢夏美', group: 'main', color: '#f2994a', bubbleColor: '#10b981', avatar: '夏', handle: '操场一阵风', avatarFile: '夏美q.jpeg', aliases: ['夏美'] },
    { name: '小麻吕', group: 'crossover', color: '#d97706', bubbleColor: '#fb7185', avatar: '麻', handle: '红豆面包真好吃', avatarFile: '小麻吕q.jpeg', aliases: ['陆奥小麻吕'] },
    { name: '小鸟游六花', group: 'crossover', color: '#6366f1', bubbleColor: '#6366f1', avatar: '六', handle: '邪王真眼使', avatarFile: '小鸟游六花q.jpeg', aliases: ['六花'] },
    { name: '拉姆', group: 'crossover', color: '#f472b6', bubbleColor: '#f472b6', avatar: '拉', handle: '蒸白薯鉴赏家', avatarFile: '拉姆q.jpeg', aliases: [] },
    { name: '蕾姆', group: 'crossover', color: '#38bdf8', bubbleColor: '#38bdf8', avatar: '蕾', handle: '姐姐大人今天也很棒', avatarFile: '蕾姆q.jpeg', aliases: [] },
    { name: '古见硝子', group: 'crossover', color: '#7c3aed', bubbleColor: '#a855f7', avatar: '古', handle: '笔记本轻翻', avatarFile: '古见q.jpeg', aliases: ['古见'] },
    { name: '宇崎花', group: 'crossover', color: '#0ea5e9', bubbleColor: '#38bdf8', avatar: '宇', handle: '前辈别发呆啦', avatarFile: '宇崎q.jpeg', aliases: ['宇崎', '小花', '宇崎学妹', '宇崎酱'] },
    { name: '东阳里', group: 'crossover', color: '#f59e0b', bubbleColor: '#fb923c', avatar: '阳', handle: '向阳小憩', avatarFile: '东阳里q.jpeg', aliases: ['阳里'] },
    { name: '阿库娅', group: 'crossover', color: '#0284c7', bubbleColor: '#38bdf8', avatar: '娅', handle: '水之女神阿库娅大人', avatarFile: '阿库娅q.jpeg', aliases: ['阿克娅', 'Aqua', '水之女神'] },
    { name: '花畑佳子', group: 'crossover', color: '#eab308', bubbleColor: '#f59e0b', avatar: '佳', handle: '香蕉今天也超好吃', avatarFile: '花畑佳子q.jpeg', aliases: ['花田佳子', '佳子', '笨女孩'] },
    { name: '雪织', group: 'shrine', color: '#60a5fa', bubbleColor: '#60a5fa', avatar: '织', handle: '雪织', avatarFile: '雪织q.jpeg', aliases: ['雪只'] },
    { name: '雪铃', group: 'shrine', color: '#38bdf8', bubbleColor: '#38bdf8', avatar: '铃', handle: '雪铃', avatarFile: '雪铃q.jpeg', aliases: [] },
  ];

  const FIXED_CHARS = CHAR_REGISTRY.filter(c => c.group === 'main').map(({ name, group, color, avatar }) => ({ name, group, color, avatar }));
  const CROSSOVER_CHAR_NAMES = Array.from(new Set(
    CHAR_REGISTRY.filter(c => c.group === 'crossover').flatMap(c => [c.name, ...(c.aliases || [])]).filter(Boolean)
  ));
  const isCrossoverChar = name => CROSSOVER_CHAR_NAMES.includes(String(name || '').trim());
  const isShrineTwinChar = name => {
    const n = String(name || '').trim();
    return n === '雪织' || n === '雪铃' || n === '雪只';
  };
  const FIXED_CHAR_NAMES = FIXED_CHARS.map(c => c.name);

  const CHAR_WEIBO_HANDLES = {};
  const WEIBO_HANDLE_TO_CHAR = {};
  const DEFAULT_AVATARS = {};
  const BUBBLE_CHAR_COLORS = {};
  const CHAR_ALIAS_MAP = new Map();

  CHAR_REGISTRY.forEach(c => {
    const names = [c.name, ...(c.aliases || [])];
    const avaUrl = c.avatarFile ? GH_AVATAR_BASE + encodeURIComponent(c.avatarFile) : '';
    if (c.handle) WEIBO_HANDLE_TO_CHAR[c.handle] = c.name;
    names.forEach(n => {
      if (c.handle) CHAR_WEIBO_HANDLES[n] = c.handle;
      if (avaUrl) DEFAULT_AVATARS[n] = avaUrl;
      if (c.bubbleColor) BUBBLE_CHAR_COLORS[n] = c.bubbleColor;
      CHAR_ALIAS_MAP.set(n, names);
    });
  });

  function getCharAliases(name) {
    const n = String(name || '').trim();
    if (!n) return [];
    const preset = CHAR_ALIAS_MAP.get(n);
    if (preset) return [...preset];
    const res = [n];
    if (n.length >= 3) res.push(n.slice(-2));
    return res;
  }

  function getWeiboHandle(name) {
    const key = String(name || '').trim();
    return CHAR_WEIBO_HANDLES[key] || key;
  }
  function resolveWeiboCharName(author) {
    const raw = String(author || '').trim();
    if (!raw) return '';
    if (WEIBO_HANDLE_TO_CHAR[raw]) return WEIBO_HANDLE_TO_CHAR[raw];
    if (FIXED_CHAR_NAMES.includes(raw) || CROSSOVER_CHAR_NAMES.includes(raw)) return raw;
    if (typeof state !== 'undefined' && state?.statData?.其他角色 && Object.prototype.hasOwnProperty.call(state.statData.其他角色, raw)) {
      return raw;
    }
    return '';
  }
  function normalizeWeiboAuthor(author) {
    const raw = String(author || '').trim();
    if (!raw) return '校园网友';
    return CHAR_WEIBO_HANDLES[raw] || raw;
  }
  function isWeiboFollowed(author) {
    const raw = String(author || '').trim();
    if (!raw) return false;
    const realName = resolveWeiboCharName(raw);
    const handle = realName ? getWeiboHandle(realName) : raw;
    return state.weiboFollowed.includes(raw) || state.weiboFollowed.includes(handle) || (!!realName && state.weiboFollowed.includes(realName));
  }
  function buildWeiboHandleGuide(charNames = []) {
    const seen = new Set();
    const lines = [];
    charNames.forEach(name => {
      const real = String(name || '').trim();
      if (!real || seen.has(real)) return;
      seen.add(real);
      const handle = CHAR_WEIBO_HANDLES[real];
      if (handle) {
        lines.push(`- ${real} → 微博网名「${handle}」`);
      } else {
        lines.push(`- ${real} → 请按其性格拟定一个自然网名（勿直接用本名作微博账号）`);
      }
    });
    return lines.join('\n');
  }

  const DEFAULT_APP_ORDER = ['profile', 'peek', 'quests', 'wish', 'jobs', 'gamehall', 'darknet', 'timetable', 'map', 'calendar', 'visitor', 'snowgate', 'chat', 'weibo', 'characters', 'settings'];
  const DEFAULT_DOCK_ORDER = ['chat', 'weibo', 'characters', 'settings'];

  function isSnowgateAppVisible() {
    return Boolean(typeof state !== 'undefined' && state?.shrineState?.snowgateUnlocked);
  }

  function getNormalizedHomeLayout() {
    const validSet = new Set(DEFAULT_APP_ORDER);
    const showSnowgate = isSnowgateAppVisible();
    const allowApp = id => validSet.has(id) && (id !== 'snowgate' || showSnowgate);
    const rawDock = Array.isArray(state.config.dockOrder) ? state.config.dockOrder.filter(allowApp) : [];
    const dockOrder = [];
    for (const id of [...rawDock, ...DEFAULT_DOCK_ORDER, ...DEFAULT_APP_ORDER]) {
      if (dockOrder.length >= 4) break;
      if (allowApp(id) && !dockOrder.includes(id)) dockOrder.push(id);
    }
    const dockSet = new Set(dockOrder);
    const rawApp = Array.isArray(state.config.appOrder) ? state.config.appOrder.filter(id => allowApp(id) && !dockSet.has(id)) : [];
    const gridOrder = [];
    for (const id of [...rawApp, ...DEFAULT_APP_ORDER]) {
      if (allowApp(id) && !dockSet.has(id) && !gridOrder.includes(id)) gridOrder.push(id);
    }
    return { gridOrder, dockOrder };
  }

  const CITY_MAP_ZONES = [
    {
      id: 'school_villa',
      name: '学园与豪宅区',
      shortName: '学园·豪宅',
      subtitle: '樱川高等学校 · 西欧庄园别墅',
      color: '#f472b6',
      image: GH_MAP_BASE + '1.webp',
      keywords: ['学校', '高校', '学园', '教室', '学生会', '天台', '保健室', '操场', '体育馆', '网球场', '坡道', '豪宅', '别墅', '庄园', '花房', '泳池', '大小姐', '爱丽莎', '西园寺'],
    },
    {
      id: 'cbd_park',
      name: '商业中心与公园',
      shortName: '公司·公园',
      subtitle: '中央写字楼群（CBD）· 樱川河畔公园',
      color: '#38bdf8',
      image: GH_MAP_BASE + '2.webp',
      keywords: ['公司', '写字楼', 'CBD', '商业中心', '总裁', '办公', '大楼', '公园', '凉亭', '池塘', '河畔', '广场', '商务'],
    },
    {
      id: 'residential_station',
      name: '住宅区与商圈',
      shortName: '住宅·商圈',
      subtitle: '角色住处 · 大型商超 · 樱川站 · 旧城区',
      color: '#34d399',
      image: GH_MAP_BASE + '3.webp',
      keywords: ['住宅', '家', '公寓', '商超', '超市', '商场', '购物', '车站', '樱川站', '便利店', '商店街', '小店', '咖啡', '烘焙', '神社', '鸟居', '旧城', '暗巷', '舞夜', '流衣', '萤火', '沙流', '紫云', '汐见', '夏美'],
    },
    {
      id: 'beach_ocean',
      name: '海滨与灯塔沙滩',
      shortName: '沙滩·海洋',
      subtitle: '阳光沙滩 · 帆船码头 · 红白灯塔',
      color: '#22d3ee',
      image: GH_MAP_BASE + '4.webp',
      keywords: ['海滨', '海边', '沙滩', '海洋', '灯塔', '码头', '帆船', '栈道', '海滩', '海风'],
    },
    {
      id: 'entertainment_onsen',
      name: '繁华娱乐街与后山温泉',
      shortName: '娱乐·温泉',
      subtitle: '紫阳花酒店 · 影城KTV · 樱之汤',
      color: '#c084fc',
      image: GH_MAP_BASE + '5.webp',
      keywords: ['娱乐街', '紫阳花', '精品酒店', '情侣酒店', '钟点房', '酒店', '宾馆', '开房', '星光影城', '影城', '电影院', '影厅', 'KTV', '唱K', '包厢', '游乐厅', '游戏厅', '电玩', '大头贴', '网咖', '漫画茶室', '居酒屋', '横丁', '烧鸟', '灯笼巷', '温泉', '樱之汤', '私汤', '露天汤', '泡汤', '汤池', '温泉旅馆', '旅馆', '观景台', '后山', '钟楼'],
    },
  ];

  const CITY_MAP_PLACES = [
    // 区域 1：学园与豪宅区
    { id: 'school_main', zoneId: 'school_villa', name: '樱川高等学校·教学楼', short: '樱川高校', type: 'landmark', x: 27, y: 39, risk: '中', desc: '主线日常大本营，包含各年级教室、学生会室与保健室。', tags: ['主线据点', '日常互动'], keywords: ['樱川', '学校', '高校', '学园', '教学楼', '教室', '学生会', '保健室', '天台', '校门', '图书馆'] },
    { id: 'school_field', zoneId: 'school_villa', name: '樱川高校·操场与网球场', short: '操场', type: 'landmark', x: 38, y: 24, risk: '中', desc: '红土跑道、足球场与绿荫网球场，放学后常能偶遇社团成员。', tags: ['社团活动', '课后偶遇'], keywords: ['操场', '跑道', '网球场', '球场'] },
    { id: 'school_gym', zoneId: 'school_villa', name: '樱川高校·体育馆', short: '体育馆', type: 'landmark', x: 13, y: 50, risk: '低', desc: '蓝顶大体育馆与器材室，非社团时段人迹稀少。', tags: ['偏僻角落', '私下交谈'], keywords: ['体育馆', '器材室'] },
    { id: 'villa_main', zoneId: 'school_villa', name: '爱丽莎的家', short: '爱丽莎的家', type: 'home', x: 78, y: 29, risk: '高', resident: '西园寺爱丽莎', desc: '西园寺家独门独院的西欧古典庄园主宅，外置门房与雕花铁门戒备森严。', tags: ['角色住处', '西园寺爱丽莎', '独立豪宅'], keywords: ['爱丽莎的家', '爱丽莎', '西园寺', '大小姐', '豪宅', '别墅', '庄园', '主宅', '洋馆'] },
    { id: 'villa_pool', zoneId: 'school_villa', name: '庄园泳池与玻璃花房', short: '泳池花房', type: 'landmark', x: 82, y: 57, risk: '低', desc: '主宅右侧平台上的私人露天泳池与玻璃茶室花房，私密性极高。', tags: ['私人泳池', '下午茶花房'], keywords: ['泳池', '花房', '玻璃茶室'] },
    { id: 'villa_garden', zoneId: 'school_villa', name: '庄园法式大花园', short: '庄园花园', type: 'landmark', x: 70, y: 74, risk: '低', desc: '对称规整的法式几何玫瑰花园，沿樱川河岸一侧风景极佳。', tags: ['散步约会', '私密花园'], keywords: ['庄园花园', '玫瑰花园', '法式花园'] },
    // 区域 2：商业中心与公园
    { id: 'cbd_tower', zoneId: 'cbd_park', name: '中央写字楼群（CBD）', short: 'CBD公司区', type: 'landmark', x: 54, y: 36, risk: '高', desc: '玻璃幕墙林立的核心商务区，汇聚金融与科技企业，工作日白领往来密集，监控与安保严密。', tags: ['核心商务区', '写字楼群'], keywords: ['CBD', '写字楼', '公司', '总裁', '办公', '商业中心'] },
    { id: 'cbd_hq', zoneId: 'cbd_park', name: '临海企业总部大厦', short: '企业总部', type: 'landmark', x: 75, y: 36, risk: '高', desc: '顶楼设有停机坪的现代化大型企业总部大楼，面朝樱川海湾，是全市标志性商务地标。', tags: ['商业地标', '企业总部'], keywords: ['总部', '大厦', '停机坪'] },
    { id: 'river_plaza', zoneId: 'cbd_park', name: '河畔商务咖啡广场', short: '商务广场', type: 'work', x: 27, y: 35, risk: '中', desc: '写字楼外围的商务餐饮广场，白领午休聚集处，提供时薪不错的咖啡厅兼职。', tags: ['咖啡厅兼职', '休闲广场'], keywords: ['商务广场', '河畔广场'] },
    { id: 'central_park', zoneId: 'cbd_park', name: '樱川河畔中央公园', short: '河畔公园', type: 'landmark', x: 42, y: 69, risk: '低', desc: '有白色欧式凉亭、大片草坪与锦鲤池塘的城市绿洲，适合周末约会与散步。', tags: ['约会圣地', '白凉亭', '锦鲤池塘'], keywords: ['公园', '河畔公园', '中央公园', '凉亭', '池塘'] },
    { id: 'bay_walk', zoneId: 'cbd_park', name: '临海观景步道', short: '观景步道', type: 'landmark', x: 84, y: 71, risk: '低', desc: '高架电车外侧的临海长堤步道，傍晚海风习习，行人不多。', tags: ['海风散步', '人流较少'], keywords: ['步道', '观景', '海堤'] },
    // 区域 3：住宅区与商圈
    { id: 'super_mall', zoneId: 'residential_station', name: '樱川大商超', short: '大商超', type: 'work', x: 34, y: 24, risk: '中', desc: '三层玻璃幕墙大型综合购物中心，可购买日用品、零食礼物与换装，也招收周末兼职。', tags: ['大型商超', '购物', '兼职打工'], keywords: ['商超', '大商超', '超市', '商场', '购物中心'] },
    { id: 'sakuragawa_station', zoneId: 'residential_station', name: '樱川电车站', short: '樱川站', type: 'landmark', x: 51, y: 48, risk: '高', desc: '连接全城的高架电车枢纽，通勤人流极密。', tags: ['交通枢纽', '站前广场'], keywords: ['车站', '樱川站', '电车站', '站前'] },
    { id: 'conv_store', zoneId: 'residential_station', name: '站前24小时便利店', short: '便利店', type: 'work', x: 52, y: 62, risk: '低', desc: '新手稳妥的零风险打工点，按班次稳定结算收入，也能买到红豆面包和咖啡。', tags: ['零风险打工', '日用品'], keywords: ['便利店', '打工', '兼职'] },
    { id: 'shopping_arcade', zoneId: 'residential_station', name: '拱廊商店街小店', short: '商店街', type: 'work', x: 79, y: 62, risk: '中', desc: '集合了烘焙屋、甜品咖啡馆、书店与杂货铺的烟火气街区，适合放学约会与兼职。', tags: ['小店打工', '甜品咖啡'], keywords: ['商店街', '小店', '烘焙', '咖啡店', '书店', '拱廊'] },
    { id: 'shrine', zoneId: 'residential_station', name: '樱川红鸟居小神社', short: '小神社', type: 'landmark', x: 91, y: 15, risk: '低', desc: '掩映在绿树阶梯上的静谧小神社，平日几乎没人打扰。', tags: ['清静隐蔽', '私密谈话'], keywords: ['神社', '鸟居'] },
    { id: 'old_alley', zoneId: 'residential_station', name: '旧城区暗巷', short: '旧城暗巷', type: 'bounty', hasBounty: true, x: 38, y: 83, risk: '低', desc: '铁道南侧的老式木屋街巷，人迹偏少且几乎没有监控，适合作为任务目的地与线下接头点。', tags: ['任务接头点', '无监控'], keywords: ['旧城', '暗巷', '老街', '接头'] },
    { id: 'home_maiya', zoneId: 'residential_station', name: '日高舞夜家', short: '舞夜家', type: 'home', x: 16, y: 21, risk: '中', resident: '日高舞夜', desc: '住宅区北侧一栋干净整洁的二层独栋民宅，院子打理得一丝不苟。', tags: ['角色住处', '日高舞夜'], keywords: ['舞夜家', '日高舞夜家', '日高家'] },
    { id: 'home_rui', zoneId: 'residential_station', name: '鹦川流衣家', short: '流衣家', type: 'home', x: 59, y: 13, risk: '中', resident: '鹦川流衣', desc: '樱川站北侧交通便利的现代公寓 A 栋，离商店街和大商超都很近。', tags: ['角色住处', '鹦川流衣'], keywords: ['流衣家', '鹦川流衣家', '鹦川家'] },
    { id: 'home_hotaru', zoneId: 'residential_station', name: '静内萤火家', short: '萤火家', type: 'home', x: 68, y: 22, risk: '低', resident: '静内萤火', desc: '安静明亮的现代公寓 B 栋，阳台上常有淡淡茶香。', tags: ['角色住处', '静内萤火'], keywords: ['萤火家', '静内萤火家', '静内家'] },
    { id: 'home_saru', zoneId: 'residential_station', name: '丰乡沙流家', short: '沙流家', type: 'home', x: 23, y: 47, risk: '低', resident: '丰乡沙流', desc: '社区小公园旁的三层小公寓，出门走两步就能到樱川站。', tags: ['角色住处', '丰乡沙流'], keywords: ['沙流家', '丰乡沙流家', '丰乡家'] },
    { id: 'home_shiun', zoneId: 'residential_station', name: '富川紫云家', short: '紫云家', type: 'home', x: 8, y: 41, risk: '低', resident: '富川紫云', desc: '住宅区西侧环境清幽的独栋住宅，周边邻居安静。', tags: ['角色住处', '富川紫云'], keywords: ['紫云家', '富川紫云家', '富川家'] },
    { id: 'home_shiomi', zoneId: 'residential_station', name: '田浦汐见家', short: '汐见家', type: 'home', x: 47, y: 11, risk: '低', resident: '田浦汐见', desc: '大商超北侧街角的蓝顶独栋住宅，通往樱川高校的坡道就在不远处。', tags: ['角色住处', '田浦汐见'], keywords: ['汐见家', '田浦汐见家', '田浦家'] },
    { id: 'home_natsumi', zoneId: 'residential_station', name: '犬冢夏美家', short: '夏美家', type: 'home', x: 6, y: 26, risk: '低', resident: '犬冢夏美', desc: '住宅区西侧红顶独栋民宅，门口常停着运动自行车。', tags: ['角色住处', '犬冢夏美'], keywords: ['夏美家', '犬冢夏美家', '犬冢家', '夏美'] },
    { id: 'home_komaro', zoneId: 'residential_station', name: '陆奥小麻吕家', short: '小麻吕家', type: 'home', hiddenUntilUnlocked: true, unlockKey: 'komaro', x: 17, y: 84, risk: '低', resident: '陆奥小麻吕', desc: '铁道南侧旧城区里一间略显陈旧的小木屋（解锁小麻吕后显示）。', tags: ['隐藏角色住处', '陆奥小麻吕'], keywords: ['小麻吕家', '陆奥小麻吕家', '小麻吕'] },
    { id: 'home_rikka', zoneId: 'residential_station', name: '小鸟游六花家', short: '六花家', type: 'home', hiddenUntilUnlocked: true, unlockKey: 'rikka', x: 25, y: 76, risk: '低', resident: '小鸟游六花', desc: '你家楼上刚搬来的老式公寓套间，天花板偶尔传来咚咚声与姐姐十花训人的动静（解锁六花后显示）。', tags: ['隐藏角色住处', '小鸟游六花'], keywords: ['六花家', '小鸟游六花家', '小鸟游家', '六花'] },
    { id: 'home_ram_rem', zoneId: 'residential_station', name: '拉姆与蕾姆家', short: '拉姆蕾姆家', type: 'home', hiddenUntilUnlocked: true, unlockKey: 'ram_rem', x: 29, y: 72, risk: '低', resident: '蕾姆', desc: '你家隔壁刚搬来的公寓房间，门厅常飘出蒸白薯与家常料理的香气（解锁拉姆与蕾姆后显示）。', tags: ['隐藏角色住处', '拉姆', '蕾姆'], keywords: ['拉姆家', '蕾姆家', '拉姆与蕾姆家', '拉姆', '蕾姆'] },
    // 区域 4：海滨与灯塔沙滩
    { id: 'lighthouse', zoneId: 'beach_ocean', name: '海滨红白灯塔', short: '海滨灯塔', type: 'landmark', x: 73, y: 35, risk: '低', desc: '矗立在礁石岬角上的红白条纹灯塔，俯瞰整片碧蓝海湾，是樱川市最浪漫的约会地标。', tags: ['约会地标', '海景灯塔'], keywords: ['灯塔', '岬角', '礁石'] },
    { id: 'sunny_beach', zoneId: 'beach_ocean', name: '阳光沙滩与木栈道', short: '阳光沙滩', type: 'landmark', x: 30, y: 78, risk: '低', desc: '细软的金色沙滩与沿海木栈道，摆放着遮阳伞与躺椅。', tags: ['海滨休闲', '木栈道'], keywords: ['沙滩', '海滩', '木栈道', '海边', '海洋'] },
    { id: 'sail_pier', zoneId: 'beach_ocean', name: '帆船木码头', short: '帆船码头', type: 'landmark', x: 53, y: 71, risk: '低', desc: '伸入碧蓝海面的木质小码头，停泊着几艘白色帆船与游艇。', tags: ['帆船码头', '私密约会'], keywords: ['码头', '帆船', '游艇'] },
    { id: 'seaside_shops', zoneId: 'beach_ocean', name: '海滨临街小店', short: '海滨小店', type: 'work', x: 33, y: 15, risk: '低', desc: '沿海公路旁的露台咖啡馆与冰饮小店，假日可以来兼职。', tags: ['海滨兼职', '露台冷饮'], keywords: ['海滨小店', '冷饮', '海边咖啡'] },
    { id: 'estuary_park', zoneId: 'beach_ocean', name: '河口棕榈绿地', short: '河口绿地', type: 'landmark', x: 17, y: 54, risk: '低', desc: '樱川河入海口大桥南侧的棕榈林荫小公园，长椅面朝海湾，适合安静独处。', tags: ['安静独处', '海湾长椅'], keywords: ['河口', '棕榈', '绿地'] },
    // 区域 5：繁华娱乐街与后山温泉
    { id: 'hydrangea_hotel', zoneId: 'entertainment_onsen', name: '「紫阳花」主题精品酒店', short: '紫阳花酒店', type: 'landmark', x: 22, y: 44, risk: '低', desc: '临海坡脚带圆弧阳台与紫阳花庭院的主题精品钟点酒店，提供落地镜、半透磨砂浴室与换装主题房；出入前台与电梯口偶有撞见熟人的风险。', tags: ['主题钟点房', '镜面浴室', '私密独处'], keywords: ['紫阳花', '精品酒店', '情侣酒店', '钟点房', '酒店', '宾馆', '开房'] },
    { id: 'starlight_ktv', zoneId: 'entertainment_onsen', name: '星光影城与深夜 KTV', short: '影城·KTV', type: 'landmark', x: 41, y: 63, risk: '中', desc: '玻璃幕墙霓虹综合娱乐大楼，二楼是昏暗私密的情侣/小型放映厅，三楼以上为隔音 KTV 包厢，放学后与周末常有学生结伴来玩。', tags: ['私人影厅', '深夜KTV', '昏暗包厢'], keywords: ['星光影城', '影城', '电影院', '影厅', 'KTV', '唱K', '包厢'] },
    { id: 'arcade_netcafe', zoneId: 'entertainment_onsen', name: '樱川游乐厅·通宵漫画网咖', short: '游乐厅·网咖', type: 'work', x: 13, y: 78, risk: '中', desc: '一楼是抓娃娃机与窄帘大头贴拍立得机，二三楼为隔板半封闭的独立软座漫画茶室与通宵网咖，兼招晚班前台。', tags: ['大头贴机', '独立软座', '晚班兼职'], keywords: ['游乐厅', '游戏厅', '电玩', '大头贴', '网咖', '漫画茶室', '漫画屋'] },
    { id: 'izakaya_alley', zoneId: 'entertainment_onsen', name: '灯笼居酒屋横丁', short: '居酒屋横丁', type: 'work', x: 58, y: 80, risk: '中', desc: '挂满暖橙红灯笼的日式石板窄巷，汇集烧鸟屋、关东煮与深夜拉面摊，二楼设有垂帘小雅间，傍晚起格外有烟火气。', tags: ['红灯笼窄巷', '深夜美食', '微醺约会'], keywords: ['居酒屋', '横丁', '烧鸟', '拉面', '灯笼巷', '酒馆'] },
    { id: 'sakura_onsen_inn', zoneId: 'entertainment_onsen', name: '「樱之汤」温泉旅馆', short: '樱之汤旅馆', type: 'landmark', x: 61, y: 31, risk: '低', desc: '坐落在半山腰松石庭院中的传统木造温泉大旅馆，提供和式榻榻米客房、浴衣租赁与周末过夜住宿。', tags: ['和式旅馆', '榻榻米客房', '浴衣过夜'], keywords: ['樱之汤', '温泉旅馆', '旅馆', '榻榻米', '和室'] },
    { id: 'bamboo_onsen', zoneId: 'entertainment_onsen', name: '竹林半露天私汤温泉', short: '竹林私汤', type: 'landmark', x: 86, y: 55, risk: '低', desc: '隐匿在翠竹、溪流与红枫樱树间的半露天岩石汤池，竹篱笆隔出独立包场私汤，白雾氤氲、极度私密。', tags: ['半露天私汤', '包场温泉', '极度私密'], keywords: ['竹林私汤', '私汤', '露天温泉', '露天汤', '温泉', '汤池', '泡汤', '浴场'] },
    { id: 'hilltop_observatory', zoneId: 'entertainment_onsen', name: '后山观景台与钟楼', short: '后山观景台', type: 'landmark', x: 82, y: 19, risk: '低', desc: '沿温泉后山石阶登顶的木质观景台与复古钟楼，傍晚与夜里人迹罕至，可俯瞰整座樱川霓虹街区与海湾夜景。', tags: ['全城夜景', '偏僻浪漫', '敲钟打卡'], keywords: ['观景台', '后山', '钟楼', '山顶', '展望台'] },
  ];

  const DEFAULT_STICKERS = [];
  function mergeDefaultStickers(list) {
    const cur = Array.isArray(list) ? list : [];
    // 自动清理旧版 Base64 内置表情（已全面迁移至 GitHub 表情商店按需下载）
    return cur.filter(s => s && !(s.builtin && /^data:image\//i.test(String(s.url || ''))));
  }

  // ==================== 1.4 微信表情商店与开关管理（data/sticker_store.json） ====================
  let STICKER_STORE_CATALOG = [];
  let _stickerStoreLoaded = false;
  const _stickerPackCache = {};

  function resolveStickerAssetUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^(data:|https?:\/\/|blob:|\/)/i.test(s)) return s;
    return GH_REPO_BASE + encodeURI(s.replace(/^\.\//, ''));
  }

  function loadStickerPrefs() {
    const raw = loadJSON(STORAGE_KEY_STICKER_PREFS, null);
    return {
      aiEnabled: raw && typeof raw.aiEnabled === 'boolean' ? raw.aiEnabled : true,
      disabledPacks: Array.isArray(raw?.disabledPacks) ? raw.disabledPacks.map(String) : [],
    };
  }

  function saveStickerPrefs() {
    saveJSON(STORAGE_KEY_STICKER_PREFS, {
      aiEnabled: state.stickerPrefs?.aiEnabled !== false,
      disabledPacks: Array.isArray(state.stickerPrefs?.disabledPacks) ? state.stickerPrefs.disabledPacks : [],
    });
  }

  function isStickerPackEnabled(packName) {
    const key = String(packName || '自定义');
    const disabled = state.stickerPrefs?.disabledPacks || [];
    return !disabled.includes(key);
  }

  function getActiveStickers() {
    const list = Array.isArray(state.stickers) ? state.stickers : [];
    return list.filter(s => isStickerPackEnabled(s?.pack || '自定义'));
  }

  function buildFallbackStoreCatalog() {
    const map = new Map();
    (DEFAULT_STICKERS || []).forEach((s, idx) => {
      const name = s?.pack || '默认表情';
      if (!map.has(name)) {
        map.set(name, {
          id: 'builtin_pack_' + idx,
          name,
          author: '官方内置',
          desc: '内置精选表情套系',
          tag: '官方',
          source: 'builtin',
        });
      }
    });
    return Array.from(map.values());
  }

  async function loadStickerStoreCatalog(force = false) {
    if (_stickerStoreLoaded && !force && STICKER_STORE_CATALOG.length) return STICKER_STORE_CATALOG;
    try {
      const resp = await fetch(GH_REPO_BASE + 'data/sticker_store.json');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const arr = await resp.json();
      if (Array.isArray(arr) && arr.length) {
        STICKER_STORE_CATALOG = arr;
        _stickerStoreLoaded = true;
      } else {
        STICKER_STORE_CATALOG = buildFallbackStoreCatalog();
      }
    } catch (e) {
      console.warn('[st-phone] sticker_store.json 加载失败，使用内置兜底清单:', e);
      STICKER_STORE_CATALOG = buildFallbackStoreCatalog();
    }
    if (state.isOpen && state.activeApp === 'chat' && state.chatModal === 'sticker_store') {
      const listEl = $q('#st-wx-store-list-body');
      if (listEl && !state.stickerStoreDetailId && state.stickerStoreTab === 'discover') {
        listEl.innerHTML = buildWxStickerStoreListHtml();
      } else if (typeof render === 'function') {
        render();
      }
    }
    return STICKER_STORE_CATALOG;
  }

  function normalizeStoreItems(pack, rawItems) {
    if (!Array.isArray(rawItems)) return [];
    return rawItems
      .map((it, idx) => {
        const url = resolveStickerAssetUrl(it?.url || it?.file || '');
        if (!url) return null;
        return {
          id: it?.id || `store_${pack.id}_${idx + 1}`,
          pack: pack.name,
          note: String(it?.note || it?.name || `${pack.name}${idx + 1}`).trim(),
          url,
          builtin: pack.source === 'builtin',
          storePackId: pack.id,
        };
      })
      .filter(Boolean);
  }

  function getStorePackItemsSync(pack) {
    if (!pack) return [];
    if (_stickerPackCache[pack.id]) return _stickerPackCache[pack.id];
    if (pack.source === 'builtin' || (!pack.items && !pack.manifest)) {
      return (DEFAULT_STICKERS || []).filter(s => s && s.pack === pack.name);
    }
    if (Array.isArray(pack.items)) {
      const list = normalizeStoreItems(pack, pack.items);
      _stickerPackCache[pack.id] = list;
      return list;
    }
    return [];
  }

  async function fetchStorePackItems(pack) {
    if (!pack) return [];
    const cached = getStorePackItemsSync(pack);
    if (cached.length) return cached;
    if (pack.manifest) {
      const url = resolveStickerAssetUrl(pack.manifest);
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const rawList = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
      const list = normalizeStoreItems(pack, rawList);
      _stickerPackCache[pack.id] = list;
      return list;
    }
    return [];
  }

  function isStickerPackInstalled(packName) {
    return (state.stickers || []).some(s => (s?.pack || '自定义') === packName);
  }

  function showStickerStoreToast(msg) {
    state.stickerStoreToast = msg;
    if (state.stickerStoreToastTimer) clearTimeout(state.stickerStoreToastTimer);
    render();
    state.stickerStoreToastTimer = setTimeout(() => {
      state.stickerStoreToast = '';
      state.stickerStoreToastTimer = null;
      if (state.chatModal === 'sticker_store') render();
    }, 2200);
  }

  async function downloadStickerPack(packId) {
    const pack = (STICKER_STORE_CATALOG || []).find(p => p.id === packId);
    if (!pack) return;
    state.stickerStoreDownloadingId = packId;
    render();
    try {
      const items = await fetchStorePackItems(pack);
      if (!items.length) {
        showStickerStoreToast('该套系暂无可下载的表情图片');
        return;
      }
      const existingIds = new Set((state.stickers || []).map(s => s && s.id));
      let added = 0;
      const toAdd = [];
      for (const it of items) {
        if (!existingIds.has(it.id)) {
          toAdd.push(Object.assign({}, it));
          added++;
        }
      }
      if (toAdd.length) {
        state.stickers = [...state.stickers, ...toAdd];
        await saveStickersToStorage();
      }
      state.stickerPrefs.disabledPacks = (state.stickerPrefs.disabledPacks || []).filter(p => p !== pack.name);
      saveStickerPrefs();
      state.chatStickerPack = pack.name;
      showStickerStoreToast(added > 0 ? `✓ 已下载「${pack.name}」（共 ${items.length} 张）` : `✓ 已启用「${pack.name}」`);
    } catch (e) {
      showStickerStoreToast('下载失败：' + (e?.message || '请稍后重试'));
    } finally {
      state.stickerStoreDownloadingId = '';
      render();
    }
  }

  async function uninstallStickerPack(packName) {
    const key = String(packName || '自定义');
    const before = state.stickers.length;
    state.stickers = state.stickers.filter(s => (s?.pack || '自定义') !== key);
    state.stickerPrefs.disabledPacks = (state.stickerPrefs.disabledPacks || []).filter(p => p !== key);
    saveStickerPrefs();
    if (state.stickers.length !== before) {
      await saveStickersToStorage();
    }
    showStickerStoreToast(`已移除「${key}」，可随时在商店重新下载`);
  }

  function toggleStickerPackEnabled(packName) {
    const key = String(packName || '自定义');
    const set = new Set(state.stickerPrefs?.disabledPacks || []);
    const willEnable = set.has(key);
    if (willEnable) set.delete(key);
    else set.add(key);
    state.stickerPrefs.disabledPacks = Array.from(set);
    saveStickerPrefs();
    showStickerStoreToast(willEnable ? `已开启「${key}」` : `已关闭「${key}」`);
  }

  function toggleStickerAiEnabled() {
    const next = state.stickerPrefs?.aiEnabled === false;
    state.stickerPrefs.aiEnabled = next;
    saveStickerPrefs();
    showStickerStoreToast(next ? '已开启：角色聊天时可自然使用表情包' : '已关闭：角色将不再发送表情包');
  }

  // ==================== 1.5 异界联动角色通用配置表（内置 GitHub data/visitors/ + 本地副API自建角色） ====================
  let BUILTIN_VISITORS = [];
  let CUSTOM_VISITORS = [];
  let CROSSOVER_VISITORS = [];
  let _visitorsLoaded = false;
  let _visitorsFailedFiles = [];
  let _visitorsLoadPromise = null;

  const VISITOR_THEME_PRESETS = [
    { name: '天青水色', accent: '#0284C7', borderColor: '#BAE6FD', shadowColor: 'rgba(2,132,199,0.22)', btnGradient: 'linear-gradient(135deg,#0284C7,#38BDF8)', barGradient: 'linear-gradient(90deg,#0284C7,#22D3EE)' },
    { name: '星紫幻梦', accent: '#6D28D9', borderColor: '#EDE9FE', shadowColor: 'rgba(139,92,246,0.22)', btnGradient: 'linear-gradient(135deg,#6D28D9,#EC4899)', barGradient: 'linear-gradient(90deg,#8B5CF6,#F472B6)' },
    { name: '暖阳金橙', accent: '#D97706', borderColor: '#FEF08A', shadowColor: 'rgba(234,179,8,0.22)', btnGradient: 'linear-gradient(135deg,#F59E0B,#EF4444)', barGradient: 'linear-gradient(90deg,#FACC15,#FB7185)' },
    { name: '樱粉甜心', accent: '#EC4899', borderColor: '#FCE7F3', shadowColor: 'rgba(236,72,153,0.22)', btnGradient: 'linear-gradient(135deg,#EC4899,#F472B6)', barGradient: 'linear-gradient(90deg,#F472B6,#A78BFA)' },
    { name: '翠玉清风', accent: '#059669', borderColor: '#D1FAE5', shadowColor: 'rgba(16,185,129,0.22)', btnGradient: 'linear-gradient(135deg,#059669,#14B8A6)', barGradient: 'linear-gradient(90deg,#10B981,#38BDF8)' },
    { name: '绯红魅影', accent: '#E11D48', borderColor: '#FFE4E6', shadowColor: 'rgba(225,29,72,0.22)', btnGradient: 'linear-gradient(135deg,#BE123C,#FB7185)', barGradient: 'linear-gradient(90deg,#E11D48,#F59E0B)' },
  ];

  let _customVisitorsHydrated = false;
  let _customVisitorsHydratePromise = null;
  const _mutatedCustomVisitorIds = new Set();
  const _deletedCustomVisitorIds = new Set();

  function normalizeCustomVisitorsArray(raw) {
    return Array.isArray(raw) ? raw.filter(v => v && typeof v === 'object' && v.id && v.name) : [];
  }

  function loadCustomVisitorsFromStorage() {
    try {
      return normalizeCustomVisitorsArray(loadJSON(STORAGE_KEY_CUSTOM_VISITORS, []));
    } catch {
      return [];
    }
  }

  function getCustomVisitors() {
    return CUSTOM_VISITORS;
  }

  function setCustomVisitors(nextList, deletedId = '') {
    const clean = normalizeCustomVisitorsArray(nextList);
    if (deletedId) {
      _deletedCustomVisitorIds.add(deletedId);
      _mutatedCustomVisitorIds.delete(deletedId);
    }
    clean.forEach(v => {
      _mutatedCustomVisitorIds.add(v.id);
      _deletedCustomVisitorIds.delete(v.id);
    });
    CUSTOM_VISITORS = clean;
    return CUSTOM_VISITORS;
  }

  async function saveCustomVisitorsToStorage() {
    try {
      await idbSet(IDB_KEY_CUSTOM_VISITORS, CUSTOM_VISITORS);
      try { getBestStorage().removeItem(STORAGE_KEY_CUSTOM_VISITORS); } catch {}
      return { ok: true, backend: 'IndexedDB' };
    } catch (idbErr) {
      try {
        saveJSON(STORAGE_KEY_CUSTOM_VISITORS, CUSTOM_VISITORS);
        return { ok: true, backend: 'localStorage' };
      } catch (lsErr) {
        console.warn('[st-phone] 保存自定义异界人物失败:', lsErr || idbErr);
        return { ok: false, error: lsErr?.message || idbErr?.message || '存储失败' };
      }
    }
  }

  async function hydrateCustomVisitorsFromIdb() {
    if (_customVisitorsHydrated) return CUSTOM_VISITORS;
    if (_customVisitorsHydratePromise) return _customVisitorsHydratePromise;
    _customVisitorsHydratePromise = (async () => {
      let hadLegacy = false;
      try {
        hadLegacy = getBestStorage().getItem(STORAGE_KEY_CUSTOM_VISITORS) !== null;
      } catch {}
      const legacyList = loadCustomVisitorsFromStorage();
      const idbRaw = await idbGet(IDB_KEY_CUSTOM_VISITORS);
      const idbList = normalizeCustomVisitorsArray(idbRaw);

      // 合并顺序：内存中刚修改的 > IndexedDB > 旧 localStorage，且尊重本次已删除 ID
      const mergedMap = new Map();
      legacyList.forEach(v => { if (!_deletedCustomVisitorIds.has(v.id)) mergedMap.set(v.id, v); });
      idbList.forEach(v => { if (!_deletedCustomVisitorIds.has(v.id)) mergedMap.set(v.id, v); });
      CUSTOM_VISITORS.forEach(v => {
        if (v && v.id && (_mutatedCustomVisitorIds.has(v.id) || !mergedMap.has(v.id)) && !_deletedCustomVisitorIds.has(v.id)) {
          mergedMap.set(v.id, v);
        }
      });

      const nextList = Array.from(mergedMap.values());
      const changed = nextList.length !== CUSTOM_VISITORS.length
        || nextList.some((v, idx) => CUSTOM_VISITORS[idx]?.id !== v.id);
      CUSTOM_VISITORS = nextList;
      _customVisitorsHydrated = true;

      if (hadLegacy && (nextList.length > 0 || idbList.length === 0)) {
        await saveCustomVisitorsToStorage();
      }
      if (changed || idbList.length > 0) {
        rebuildVisitorsList();
        if (typeof syncChatBubbleAvatars === 'function') syncChatBubbleAvatars();
        if (typeof state !== 'undefined' && state?.isOpen) {
          if (state.activeApp === 'visitor' && EXT_APPS.visitor?.refreshView) {
            EXT_APPS.visitor.refreshView();
          } else if (state.activeApp === 'visitor' || state.activeApp === 'characters') {
            if (typeof render === 'function') render();
          }
        }
      }
      return CUSTOM_VISITORS;
    })().finally(() => { _customVisitorsHydratePromise = null; });
    return _customVisitorsHydratePromise;
  }

  function syncCrossoverNameRegistry() {
    const seen = new Set(CROSSOVER_CHAR_NAMES);
    CROSSOVER_VISITORS.forEach(v => {
      const list = Array.isArray(v.members) && v.members.length
        ? v.members
        : [{ name: v.name, mvuKey: v.mvuKey || v.name, aliases: v.aliases || [], color: v.accent, handle: v.handle }];
      list.forEach(m => {
        const allNames = Array.from(new Set([m.name, m.mvuKey, ...(m.aliases || [])].map(s => String(s || '').trim()).filter(Boolean)));
        if (!allNames.length) return;
        const handle = String(m.handle || v.handle || '').trim();
        const color = String(m.color || v.accent || '').trim();
        const customAva = String(m.customAvatar || v.customAvatar || '').trim();
        const fileAva = String(m.avatarFile || v.avatarFile || '').trim();
        const resolvedAva = customAva || (fileAva ? GH_AVATAR_BASE + encodeURIComponent(fileAva) : '');
        const primaryKey = String(m.mvuKey || m.name || allNames[0] || '').trim();
        if (handle) WEIBO_HANDLE_TO_CHAR[handle] = primaryKey;
        if (customAva && primaryKey) {
          DEFAULT_AVATARS[primaryKey] = customAva;
          if (typeof state !== 'undefined' && state?.avatars && !state.avatars[primaryKey]) {
            state.avatars[primaryKey] = customAva;
          }
        }
        allNames.forEach(s => {
          if (!seen.has(s)) { seen.add(s); CROSSOVER_CHAR_NAMES.push(s); }
          if (handle && !CHAR_WEIBO_HANDLES[s]) CHAR_WEIBO_HANDLES[s] = handle;
          if (color && !BUBBLE_CHAR_COLORS[s]) BUBBLE_CHAR_COLORS[s] = color;
          if (resolvedAva && !DEFAULT_AVATARS[s]) DEFAULT_AVATARS[s] = resolvedAva;
          if (resolvedAva && typeof state !== 'undefined' && state?.avatars && !state.avatars[s]) {
            state.avatars[s] = resolvedAva;
          }
          const prevAliases = CHAR_ALIAS_MAP.get(s) || [];
          CHAR_ALIAS_MAP.set(s, Array.from(new Set([...prevAliases, ...allNames])));
        });
      });
    });
  }

  function rebuildVisitorsList() {
    const builtIds = new Set(BUILTIN_VISITORS.map(v => v.id));
    const merged = [
      ...BUILTIN_VISITORS,
      ...CUSTOM_VISITORS.filter(v => v && v.id && !builtIds.has(v.id)).map(v => ({ ...v, isCustom: true })),
    ];
    CROSSOVER_VISITORS = merged;
    syncCrossoverNameRegistry();
    return CROSSOVER_VISITORS;
  }

  CUSTOM_VISITORS = loadCustomVisitorsFromStorage();
  rebuildVisitorsList();

  async function fetchJsonWithRetry(relPath) {
    const urls = [GH_REPO_BASE + relPath];
    if (GH_REPO_BASE.includes('testingcf.jsdelivr.net')) {
      urls.push(GH_REPO_BASE.replace('testingcf.jsdelivr.net', 'fastly.jsdelivr.net') + relPath);
    }
    for (let i = 0; i < urls.length; i++) {
      try {
        const resp = await fetch(urls[i], i > 0 ? { cache: 'no-store' } : undefined);
        if (resp.ok) return await resp.json();
      } catch {}
    }
    return null;
  }
  async function loadVisitorsData(forceReload = false) {
    if (_visitorsLoaded && !forceReload) return CROSSOVER_VISITORS;
    if (_visitorsLoadPromise && !forceReload) return _visitorsLoadPromise;
    _visitorsLoadPromise = (async () => {
      try {
        if (!_customVisitorsHydrated) {
          await hydrateCustomVisitorsFromIdb();
        }
        const idx = await fetchJsonWithRetry('data/visitors/index.json');
        if (!Array.isArray(idx)) throw new Error('index.json 格式无效或加载失败');
        const failed = [];
        const loaded = await Promise.all(
          idx.map(async item => {
            const data = await fetchJsonWithRetry('data/visitors/' + item.file);
            if (!data) failed.push(item.name || item.file);
            return data;
          })
        );
        const valid = loaded.filter(Boolean);
        _visitorsFailedFiles = failed;
        if (valid.length) {
          BUILTIN_VISITORS = valid;
          _visitorsLoaded = (failed.length === 0);
        }
        rebuildVisitorsList();
        if (typeof state !== 'undefined' && state && state.isOpen) {
          if (state.activeApp === 'visitor' && EXT_APPS.visitor?.refreshView) {
            EXT_APPS.visitor.refreshView();
          } else if ((state.activeApp === 'visitor' || state.activeApp === 'characters') && typeof render === 'function') {
            render();
          }
        }
      } catch (e) {
        console.warn('[st-phone] visitors 加载失败:', e);
        rebuildVisitorsList();
      }
      return CROSSOVER_VISITORS;
    })().finally(() => { _visitorsLoadPromise = null; });
    return _visitorsLoadPromise;
  }

  // 课表、月历与 52 项校园节日主题（已拆至 GitHub data/campus.json）
  let SUBJ_STYLE = {
    lang: { color: '#c084fc', bg: 'rgba(192,132,252,0.18)', label: '国语' },
    math: { color: '#60a5fa', bg: 'rgba(96,165,250,0.18)', label: '数学' },
    eng:  { color: '#34d399', bg: 'rgba(52,211,153,0.18)', label: '英语' },
    sci:  { color: '#fbbf24', bg: 'rgba(251,191,36,0.18)', label: '理科' },
    soc:  { color: '#fb923c', bg: 'rgba(251,146,60,0.18)', label: '社科' },
    pe:   { color: '#f472b6', bg: 'rgba(244,114,182,0.18)', label: '体艺' },
  };
  let TIMETABLE_DATA = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
  let MONTH_INFO = {};
  let CAMPUS_EVENTS = [];
  let FESTIVAL_WP_THEMES = {};
  let _campusLoaded = false;
  async function loadCampusData() {
    if (_campusLoaded) return;
    try {
      const resp = await fetch(GH_REPO_BASE + 'data/campus.json');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const d = await resp.json();
      if (d && typeof d === 'object') {
        if (d.SUBJ_STYLE) SUBJ_STYLE = d.SUBJ_STYLE;
        if (d.TIMETABLE_DATA) TIMETABLE_DATA = d.TIMETABLE_DATA;
        if (d.MONTH_INFO) MONTH_INFO = d.MONTH_INFO;
        if (Array.isArray(d.CAMPUS_EVENTS)) CAMPUS_EVENTS = d.CAMPUS_EVENTS;
        if (d.FESTIVAL_WP_THEMES) FESTIVAL_WP_THEMES = d.FESTIVAL_WP_THEMES;
        _campusLoaded = true;
        if (typeof state !== 'undefined' && state && state.isOpen && (state.activeApp === 'home' || state.activeApp === 'calendar' || state.activeApp === 'timetable') && typeof render === 'function') {
          render();
        }
      }
    } catch (e) { console.warn('[st-phone] campus.json 加载失败:', e); }
  }

  const SEASON_THEME = {
    spring: { name: '春樱季', bg: 'linear-gradient(135deg, rgba(236,72,153,0.42), rgba(168,85,247,0.34))' },
    summer: { name: '盛夏季', bg: 'linear-gradient(135deg, rgba(14,165,233,0.45), rgba(37,99,235,0.36))' },
    autumn: { name: '红叶秋', bg: 'linear-gradient(135deg, rgba(234,88,12,0.46), rgba(217,119,6,0.34))' },
    winter: { name: '初冬雪', bg: 'linear-gradient(135deg, rgba(79,70,229,0.45), rgba(56,189,248,0.28))' },
  };
  function getSeasonTheme(m) {
    if (m >= 3 && m <= 5) return SEASON_THEME.spring;
    if (m >= 6 && m <= 8) return SEASON_THEME.summer;
    if (m >= 9 && m <= 11) return SEASON_THEME.autumn;
    return SEASON_THEME.winter;
  }

  function toUtcMs(y, m, d) {
    return Date.UTC(y, m - 1, d);
  }

  function getEventsForDate(y, m, d) {
    const ms = toUtcMs(y, m, d);
    return CAMPUS_EVENTS.filter(ev => ms >= toUtcMs(y, ev.sm, ev.sd) && ms <= toUtcMs(y, ev.em, ev.ed));
  }

  function getUpcomingForDate(y, m, d) {
    const ms = toUtcMs(y, m, d);
    const out = [];
    for (const ev of CAMPUS_EVENTS) {
      if (!ev.preview) continue;
      const startMs = toUtcMs(y, ev.sm, ev.sd);
      const diff = Math.round((startMs - ms) / 86400000);
      if (diff >= 1 && diff <= 5) out.push(Object.assign({}, ev, { diff }));
    }
    return out.sort((a, b) => a.diff - b.diff);
  }

  function getEventsForMonth(m) {
    return CAMPUS_EVENTS.filter(ev => ev.sm === m || ev.em === m);
  }

  function getPrimaryEventNameForDate(y, m, d) {
    const evs = getEventsForDate(y, m, d);
    return evs.length ? evs[0].name : '';
  }

  function getFestivalThemeForDate(y, m, d) {
    const evs = getEventsForDate(y, m, d);
    for (const ev of evs) {
      if (ev.festWp && FESTIVAL_WP_THEMES[ev.festWp]) {
        return { event: ev, theme: FESTIVAL_WP_THEMES[ev.festWp] };
      }
    }
    return null;
  }

  function buildFestivalBgHtml(festObj) {
    if (!festObj || !festObj.theme) return '';
    const t = festObj.theme;
    const glowsHtml = (t.glows || []).map(g => `
      <div class="fest-wp-glow" style="width:${g.size}px;height:${g.size}px;background:${g.color};${g.top ? 'top:' + g.top + ';' : ''}${g.bottom ? 'bottom:' + g.bottom + ';' : ''}${g.left ? 'left:' + g.left + ';' : ''}${g.right ? 'right:' + g.right + ';' : ''}"></div>
    `).join('');
    let pHtml = '';
    if (t.particles) {
      const { chars, mode, count, color } = t.particles;
      for (let i = 0; i < count; i++) {
        const ch = chars[i % chars.length];
        const left = (i * 19 + 7) % 94;
        const size = 11 + (i % 4) * 3;
        const dur = mode === 'twinkle' ? (2.2 + (i % 5) * 0.7) : (6.5 + (i % 5) * 1.6);
        const delay = -((i * 1.1) % dur);
        const topStyle = mode === 'twinkle' ? `top:${8 + ((i * 23) % 72)}%;` : '';
        pHtml += `<span class="fest-p-item ${mode === 'rise' ? 'rise' : mode === 'twinkle' ? 'twinkle' : ''}" style="left:${left}%;${topStyle}font-size:${size}px;color:${color};animation-duration:${dur}s;animation-delay:${delay}s;">${ch}</span>`;
      }
    }
    return `<div class="fest-wp-layer">${glowsHtml}</div><div class="fest-wp-particles">${pHtml}</div>`;
  }

  const WEEKDAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // ==================== 2. 持久化工具与全局状态 ====================
  function getBestStorage() {
    try { if (topWin && topWin.localStorage) return topWin.localStorage; } catch {}
    try { if (parentWin && parentWin.localStorage) return parentWin.localStorage; } catch {}
    return window.localStorage;
  }

  function loadJSON(key, fallback) {
    try {
      const st = getBestStorage();
      const raw = st.getItem(key) ?? parentWin.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      getBestStorage().setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('[AndroidPhone] localStorage 写入失败（将由聊天变量与 IndexedDB 接管）:', e);
    }
  }

  function hasLocalKey(key) {
    try {
      const st = getBestStorage();
      return st.getItem(key) !== null || parentWin.localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }

  const DEFAULT_STRIP_TAGS = 'build, thinking, thought, cot, Analysis, UpdateVariable, time, turing_weather, whatneed, status_bar, StatusPlaceHolderImpl';

  const DEFAULT_WX_SINGLE_PROMPT = `你现在就是「{{name}}」本人，正拿着手机在微信上和对方一对一聊天。
请直接以【角色人设】、【最近正文】以及【当前状态与生效暗示】为准，按她此刻真实的心情、知情范围和性格随手回复——想聊就多发几句，懒得说或忙就回几个字，顺着话题自然往下接，不用端着演戏也不用刻意推进剧情。

下面几段只是真人平时发微信的节奏参考（与本故事的人物剧情完全无关，严禁照搬里面的具体内容）：
示例1（熟人闲聊，想到哪发哪、常省句号）：
下课没
食堂二楼今天新出那个盖饭排死人了
你要吃的话早点过来

示例2（手头忙、困或者关系偏淡）：
还没
等会看

示例3（有小心思或稍微放不开的时候）：
刚才那个
算了没事
你回去发个消息吧

输出格式：只发微信气泡里的文字本身，想连发就换行（每行一条）；不写括号里的动作或心理描写，行首不加「{{name}}：」，也不要给整句话套引号。`;

  const DEFAULT_WX_GROUP_PROMPT = `这是微信群「{{name}}」（群成员：{{members}}）。
请结合每个人的【角色人设】、【最近正文】和【当前状态与生效暗示】，按真人熟人小群平时聊天的感觉自然接话——谁此刻刚好看着手机、谁对这个话题有兴致、谁在公开群里愿意说多少，都自由发挥。不必全员挨个发言，可以只两三个人来回插嘴、连发短句、聊歪或有人潜水。

下面这段只是普通熟人微信群的水群节奏参考（与本故事的人物剧情完全无关，严禁照搬里面的具体内容）：
林晓：救命 刚才那节差点睡死过去
林晓：后面老师是不是点名了
周宁：没点 就抽了俩人念课文
陈叙：你口水差点流我桌上
林晓：滚啊哪有
许然：话说中午吃啥 懒得走远
周宁：去便利店买个饭团算了

输出格式：每行一条消息，写为「角色名：消息内容」；不写括号动作描写，不要给消息套外层引号。`;

  const DEFAULT_PYQ_PROMPT = `你在模拟樱川市一群熟人女孩在微信朋友圈随手发的动态。
请直接以【当前微信好友列表】里的【角色人设】、【最近正文剧情】以及【当前状态、穿着痕迹与生效暗示】为准，按她们此刻真实的作息、心情和关系自由发挥——随手拍张照配半句话、吐槽日常、分享吃喝、或者刚经历什么藏不住情绪的碎片都可以，熟人之间在评论区自然互相点赞插嘴；要是某个人因为心动、心虚、催眠或小秘密只想发给主角一个人看，也可以偷偷勾上「仅你可见」。不用每条都硬拗剧情，像真人在朋友圈那样松弛就好。

下面几段只是真人平时发朋友圈和评论区的节奏参考（与本故事的人物剧情完全无关，严禁照搬里面的具体内容）：
示例1（随手发图+熟人拆台）：
文案：终于下课 饿得能吞下一头牛
配图：校门口便利店暖光货架前举着半个饭团的手
点赞：周宁、许然
评论：周宁「你刚才数学课上不是偷吃两块饼干了」 / 本人回复周宁「那能一样吗！」

示例2（深夜一条没头没尾的碎碎念）：
文案：睡不着 怎么又降温了
配图：无
点赞：陈叙

示例3（只勾了仅一人可见的小心思）：
文案：刚才那句话算不算数啊
配图：卧室昏黄台灯下抓着衣角的一角
可见：仅你可见`;

  const defaultConfig = {
    apiBaseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    genModel: '',
    chatRoute: 'sub',
    forumRoute: 'same',
    forumModel: '',
    questRoute: 'same',
    questModel: '',
    temperature: 0.85,
    contextFloors: 10,
    stripTags: DEFAULT_STRIP_TAGS,
    autoSaveLorebook: true,
    lorebookEntryName: '聊天记录',
    acuIndexEntryName: 'TavernDB-ACU-CustomExport-纪要索引',
    acuIndexCount: 3,
    acuUseSubApiIndex: true,
    profileTheme: 'glass',
    wallpaperPreset: 'alpine_dawn',
    customWallpaper: '',
    festivalWallpaper: true,
    useToolCalling: false,
    customSystemPrompt: '',
    useTavernPreset: false,
    tavernPresetName: 'in_use',
    selectedPresetPromptIds: [],
    enableProactiveMsg: false,
    proactiveTriggerMode: 'floor', // floor | hour | either
    proactiveFloorInterval: 2,
    proactiveHourInterval: 3,
    proactiveTarget: 'both', // both | single | group
    wxSinglePrompt: '',
    wxGroupPrompt: '',
    wxMomentsPrompt: '',
    ghDdzPrompt: '',
    appOrder: [...DEFAULT_APP_ORDER],
    dockOrder: [...DEFAULT_DOCK_ORDER],
  };

  const defaultChats = {
    contacts: [],
  };

  const defaultWeibo = {
    posts: [
      {
        id: 'wb_init_v3_1',
        author: '萤火今天也满电',
        tag: '校园日常',
        time: '18:05',
        content: '刚结束活动路过校门口便利店，抢到最后一个焦糖布丁！今天气温突然回升，穿着冬装西服外套差点热晕过去 #放学后日常#',
        likes: 32,
        reposts: 3,
        liked: false,
        comments: [
          { author: '糖分补给站', content: '竟然抢到了限量布丁，羡慕哭了！' },
          { author: '今天也很烦', content: '萤火你走路看着点路，别边走边吃又撞到人。' },
        ],
      },
      {
        id: 'wb_init_v3_2',
        author: '早八必睡星人',
        tag: '学园树洞',
        time: '17:42',
        content: '教学楼公告板前面挤得水泄不通，这次数学卷子最后一道大题到底是给谁写的啊……不过日高舞夜照例稳居前列，高岭之花恐怖如斯 #期中考试前百名榜单出炉#',
        likes: 47,
        reposts: 6,
        liked: false,
        comments: [
          { author: '不想补考的鱼', content: '全靠及格线吊着一口气，已经准备周末去图书馆抱佛脚了。' },
          { author: '夏洛特在吃瓜', content: '舞夜大人那不是常规操作嘛，有什么好惊讶的。' },
        ],
      },
      {
        id: 'wb_init_v3_3',
        author: '天台吹风的猫',
        tag: '校园随拍',
        time: '18:18',
        content: '图书周特别阅读日来图书馆三楼占了个靠窗位，夕阳洒在书架上超级好看。刚刚还看到鹦川老师抱着一摞教案从走廊经过 #图书周#',
        likes: 19,
        reposts: 1,
        liked: false,
        comments: [
          { author: '萤火今天也满电', content: '三楼夕阳超绝！下次带相机去拍一张～' },
          { author: '咖啡续命中', content: '鹦川老师今天也辛苦了，下课后还一直在批改作业。' },
        ],
      },
    ],
  };

  function getCurrentSaveKey() {
    try {
      const ctx =
        (topWin.SillyTavern && typeof topWin.SillyTavern.getContext === 'function' && topWin.SillyTavern.getContext()) ||
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null;
      const cid = (ctx && ctx.chatId) || (typeof getCurrentChatId === 'function' ? getCurrentChatId() : '') || '';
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

  const cloneDefaultChats = () => JSON.parse(JSON.stringify(defaultChats));
  const cloneDefaultWeibo = () => JSON.parse(JSON.stringify(defaultWeibo));
  const initialSaveKey = getCurrentSaveKey();

  const state = {
    currentSaveKey: initialSaveKey,
    isOpen: false,
    islandExpanded: false,
    activeApp: 'home', // home | calendar | characters | timetable | chat | weibo | settings
    statData: null,

    // 人物状态子状态
    charFilter: 'main', // main | crossover
    pinnedChars: loadJSON(STORAGE_KEY_PINNED_CHARS, []),
    selectedChar: null,
    charDetailTab: 'face', // face | clothes | hints

    // 日历 & 课程表子状态
    calYear: 2026,
    calMonth: 11,
    calSelectedDay: 14,
    timetableDay: 1,
    ttView: 'day',
    ttWeekSel: null,

    // 个人档案（小麻吕赛璐璐风 RPG 成长/技能/行囊）子状态
    profileTab: 'growth', // growth | skills | bag
    profileBagFilter: 'all', // all | book | outfit | food | item
    profileSelectedBagKey: null,
    profileToast: '',
    profileToastTimer: null,
    profileSkillUsage: loadJSON(STORAGE_KEY_PROFILE_PREFIX + initialSaveKey, {}),

    // 打工日结（现代轻爽求职 App）子状态
    jobsTab: 'find', // find | active
    jobsCat: 'all', // all | street | campus | night
    jobsQuery: '',
    jobsToast: '',
    jobsToastTimer: null,
    jobsData: loadJSON(STORAGE_KEY_JOBS_PREFIX + initialSaveKey, null),

    // 暗网（加密暗黑双栏 App：暗网论坛 + 暗网悬赏）子状态
    dnTab: 'forum', // forum | bounty
    dnForumCat: 'all',
    dnBountyView: 'pool', // pool | active
    dnBountyCat: 'all',
    dnExpandedPostId: null,
    dnComposeOpen: false,
    dnComposeCat: 'adult',
    dnComposeTitle: '',
    dnComposeBody: '',
    dnReplyDrafts: {},
    dnLoading: false,
    dnToast: '',
    dnToastTimer: null,
    darknetData: loadJSON(STORAGE_KEY_DARKNET_PREFIX + initialSaveKey, null),
    wishData: loadJSON(STORAGE_KEY_WISH_PREFIX + initialSaveKey, null),
    wishSheet: '',
    wishInspectName: '',
    wishOverlay: '',
    wishPendingResults: [],
    wishMaxRarity: 3,
    wishAiLoading: false,
    wishToast: '',
    wishToastTimer: null,
    questsData: loadJSON(STORAGE_KEY_QUESTS_PREFIX + initialSaveKey, null),
    questsTab: 'daily',
    questsLoading: false,
    questsPromptOpen: false,
    questsToast: '',
    questsToastTimer: null,
    shrineState: {
      introPlayed: false,
      pairNames: [],
      pilgrimageDone: false,
      twinsLoreUnlocked: false,
      doorTaskActive: false,
      doorStorySent: false,
      doorStoryFloor: -1,
      paidEarlyUnlock: false,
      snowgateUnlocked: false,
    },
    shrineIntroOverlay: false,
    shrineBusy: false,
    snowgateData: null,
    gamehallSave: null,

    // 微信子状态
    chatData: loadJSON(STORAGE_KEY_CHAT_PREFIX + initialSaveKey, cloneDefaultChats()),
    chatArchiveEntries: [],
    chatTab: 'chats',
    chatMenuOpen: false,
    activeChatId: null,
    chatModal: null,
    newFriendName: '',
    newFriendBio: '',
    newGroupName: '',
    newGroupMembers: [],
    chatSending: false,
    chatSyncStatus: '',
    chatDraft: '',
    chatStickerOpen: false,
    chatStickerPack: '线条小猫贴贴',
    stickerPrefs: loadStickerPrefs(),
    stickerStoreTab: 'discover',
    stickerStoreSearch: '',
    stickerStoreDetailId: null,
    stickerStoreDownloadingId: '',
    stickerStoreToast: '',
    stickerStoreToastTimer: null,
    chatSettingsOpen: false,
    wxPromptOpen: false,
    wxPromptTab: 'prompt',
    chatSearch: '',
    playingVoiceKey: null,
    voicePlayTimer: null,

    // 微博子状态
    weiboData: loadJSON(STORAGE_KEY_WEIBO_PREFIX + initialSaveKey, cloneDefaultWeibo()),
    weiboLoading: false,
    weiboReactingId: null,
    weiboTab: 'recommend',
    weiboBottomTab: 'home',
    weiboSearch: '',
    weiboComposeOpen: false,
    weiboDraft: '',
    weiboCommentTarget: null,
    weiboCommentDraft: '',
    weiboCommentJustOpened: false,
    weiboFollowed: FIXED_CHAR_NAMES.map(getWeiboHandle),

    // 通用个性化与设置
    pos: loadJSON(STORAGE_KEY_POS, { fabX: null, fabY: null, winX: null, winY: null }),
    stickers: mergeDefaultStickers(loadJSON(STORAGE_KEY_STICKERS, [])),
    avatars: Object.assign({}, DEFAULT_AVATARS, extractCustomAvatarDelta(loadJSON(STORAGE_KEY_AVATARS, {}))),
    settingsTab: 'appearance',
    stickerPendingDataUrl: '',
    stickerPendingNote: '',
    presetNames: [],
    presetEntries: [],
    presetLoadStatus: '',
    fetchedModels: [],
    modelFetchStatus: '',
    config: Object.assign({}, defaultConfig, loadJSON(STORAGE_KEY_CFG, {})),
    apiTestStatus: '',
    mvuMigrateStatus: '',
    proactiveInitialized: false,
    lastProactiveWorldKey: '',
    lastProactiveFloorId: -1,
    lastProactiveGameMin: null,
    proactiveTurnGap: 0,
    proactiveBusy: false,
    lastProactiveAt: 0,
    proactiveTypingId: null,
    proactiveTestStatus: '',
    visitorBusy: false,
    visitorStatus: '',
    visitorStoryOpen: '',
    visitorSearch: '',
    visitorPage: 1,
    visitorAvatarTarget: '',
    visitorAvatarUrlDraft: '',
    visitorCreator: {
      open: false,
      editId: '',
      busy: false,
      stepText: '',
      error: '',
      name: '',
      origin: '',
      prompt: '',
      unlockType: 'none',
      themeIdx: 0,
      avatarUrl: '',
      avatarUrlDraft: '',
      lorePickerOpen: false,
      loreSearch: '',
      loreEntriesCache: [],
      selectedLoreIds: [],
      importLoreText: '',
      generated: null,
    },
    // 城市地图状态
    mapZoneId: null,
    mapSelectedPlaceId: null,
    mapZoomed: true,
    mapStatus: '',
    mapScrollLeft: null,
    mapNeedCenter: true,
    // 私密窥视独立 App 状态
    peekCharName: '鹦川流衣',
    peekWardrobeOpen: false,
    peekKeepLifted: false,
    peekSyncNotice: '',
    peekPose: {},
    // 翻看她的手机（私密偷窥子界面，随存档保存）
    snoopData: {},
    // 微信朋友圈（随存档保存）
    momentsData: null,
    snoopCharName: '',
    snoopTab: 'search',
    snoopLoading: false,
    snoopToast: '',
    snoopToastTimer: null,
  };

  // ==================== 2.4 聊天气泡自动同步小手机头像（自适应新角色与NPC） ====================
  const BUBBLE_AUTO_PALETTE = [
    '#ec4899', '#f43f5e', '#fb923c', '#f59e0b', '#10b981', '#14b8a6',
    '#0ea5e9', '#38bdf8', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  ];

  function getBubbleAccentColor(name) {
    const key = String(name || '').trim();
    if (!key) return '#64748b';
    if (BUBBLE_CHAR_COLORS[key]) return BUBBLE_CHAR_COLORS[key];
    const fixed = FIXED_CHARS.find(c => c.name === key || key.includes(c.name) || (c.name.length >= 2 && c.name.includes(key)));
    if (fixed && fixed.color) return fixed.color;
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
    return BUBBLE_AUTO_PALETTE[Math.abs(hash) % BUBBLE_AUTO_PALETTE.length];
  }

  function getValidPhoneAvatars() {
    const src = (state && state.avatars && typeof state.avatars === 'object') ? state.avatars : {};
    const out = {};
    for (const [k, v] of Object.entries(src)) {
      const key = String(k || '').trim();
      const val = typeof v === 'string' ? v.trim() : '';
      if (key && val && /^(https?:|data:image\/|\/|\.)/i.test(val)) {
        out[key] = val;
      }
    }
    return out;
  }

  function resolveBubbleAvatar(rawName, avatarMap) {
    const clean = String(rawName || '').trim();
    if (!clean) return null;
    const base = clean.replace(/[（(【\[][^）)】\]]*[）)】\]]/g, '').trim();

    // 1. 精确匹配（全名或去括号备注名）
    if (avatarMap[clean]) return { key: clean, url: avatarMap[clean] };
    if (base && avatarMap[base]) return { key: base, url: avatarMap[base] };

    // 含“的”（如“舞夜的妈妈”“爱丽莎的管家”）视为关联NPC，不误用角色头像
    if (clean.includes('的')) return null;

    const sortedKeys = Object.keys(avatarMap).sort((a, b) => b.length - a.length);

    // 2. 气泡名包含小手机角色名（如“日高舞夜学姐”匹配“日高舞夜”）
    for (const k of sortedKeys) {
      if (k.length >= 2 && (clean.includes(k) || (base && base.includes(k)))) {
        return { key: k, url: avatarMap[k] };
      }
    }

    // 3. 小手机角色名包含气泡简称或去称呼名（如“舞夜”匹配“日高舞夜”，“鹦川老师”匹配“鹦川流衣”）
    const target = base || clean;
    if (target.length >= 2) {
      for (const k of sortedKeys) {
        if (k.includes(target)) return { key: k, url: avatarMap[k] };
      }
      const stripped = target.replace(/(老师|同学|学姐|学妹|学长|小姐|大人|酱|君|桑|前辈)$/g, '').trim();
      if (stripped.length >= 2) {
        for (const k of sortedKeys) {
          if (k.includes(stripped) || stripped.includes(k)) return { key: k, url: avatarMap[k] };
        }
      }
    }
    return null;
  }

  function collectChatBubbleElements() {
    const out = [];
    const seenDocs = new Set();
    const seenEls = new Set();

    const scanDoc = doc => {
      if (!doc || seenDocs.has(doc)) return;
      seenDocs.add(doc);
      try {
        doc.querySelectorAll('.cg-m3, .custom-cg-m3').forEach(el => {
          if (!seenEls.has(el)) {
            seenEls.add(el);
            out.push(el);
          }
        });
      } catch {}
      // 同时穿透酒馆助手前端渲染生成的同源消息 iframe（如 iframe.TH-render / #chat iframe）
      try {
        const frames = doc.querySelectorAll('iframe');
        frames.forEach(fr => {
          if (!fr || fr.id === HOST_ID) return;
          try {
            const subDoc = fr.contentDocument || fr.contentWindow?.document;
            if (subDoc && !seenDocs.has(subDoc)) scanDoc(subDoc);
          } catch {}
        });
      } catch {}
    };

    scanDoc(parentDoc);
    try {
      if (topWin && topWin.document && topWin.document !== parentDoc) scanDoc(topWin.document);
    } catch {}
    try {
      if (document && document !== parentDoc) scanDoc(document);
    } catch {}
    return out;
  }

  function syncChatBubbleAvatars() {
    try {
      const bubbles = collectChatBubbleElements();
      if (!bubbles.length) return;
      const avatarMap = Object.assign({}, DEFAULT_AVATARS, getValidPhoneAvatars());
      bubbles.forEach(el => {
        // 兼容 SillyTavern DOMPurify 可能过滤 data-char 的情况，兜底读取 .cg-m3-nm 名称文本
        const charName = (
          el.getAttribute('data-char') ||
          el.querySelector('.cg-m3-nm, .custom-cg-m3-nm')?.textContent ||
          ''
        ).trim();
        const hit = resolveBubbleAvatar(charName, avatarMap);
        const url = hit ? hit.url : '';
        const accent = hit ? getBubbleAccentColor(hit.key || charName) : '#64748b';
        const sig = `${charName}||${accent}||${url.length}:${url.slice(0, 48)}:${url.slice(-24)}`;
        if (el.dataset.cgAvaSig === sig) return;
        el.dataset.cgAvaSig = sig;

        const ava = el.querySelector('.cg-m3-ava, .custom-cg-m3-ava');
        if (hit && ava) {
          ava.style.setProperty('background-image', `url(${JSON.stringify(url)})`, 'important');
          ava.style.setProperty('background-color', '#ffffff', 'important');
          ava.style.setProperty('background-size', 'cover', 'important');
          ava.style.setProperty('background-position', 'center', 'important');
          el.style.setProperty('--ac', accent, 'important');
          el.setAttribute('data-has-ava', '1');
        } else if (ava) {
          ava.style.removeProperty('background-image');
          ava.style.removeProperty('background-color');
          el.style.setProperty('--ac', '#64748b');
          el.removeAttribute('data-has-ava');
        }
      });
    } catch (e) {
      console.warn('[AndroidPhone] 同步聊天气泡头像失败:', e);
    }
  }

  function initChatBubbleAvatarSync() {
    if (typeof parentWin.__ST_CG_M3_BUBBLE_CLEANUP__ === 'function') {
      try { parentWin.__ST_CG_M3_BUBBLE_CLEANUP__(); } catch {}
    }

    let rafTimer = null;
    const boundFrames = new Set();
    const scheduleSync = () => {
      if (rafTimer) return;
      rafTimer = parentWin.setTimeout(() => {
        rafTimer = null;
        syncChatBubbleAvatars();
      }, 90);
    };

    const bindFrameLoad = node => {
      if (!node || node.nodeType !== 1) return;
      if (node.tagName === 'IFRAME' && node.id !== HOST_ID) {
        if (!boundFrames.has(node)) {
          boundFrames.add(node);
          node.addEventListener('load', scheduleSync);
        }
        return;
      }
      try {
        node.querySelectorAll?.('iframe').forEach(fr => {
          if (fr.id !== HOST_ID && !boundFrames.has(fr)) {
            boundFrames.add(fr);
            fr.addEventListener('load', scheduleSync);
          }
        });
      } catch {}
    };

    const observers = [];
    const observeDoc = doc => {
      try {
        const targetRoot = doc?.getElementById?.('chat') || doc?.body || doc?.documentElement;
        const MO = parentWin.MutationObserver || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
        if (!MO || !targetRoot) return;
        const obs = new MO(mutations => {
          for (const m of mutations) {
            if (m.type === 'attributes' && m.attributeName === 'data-char') {
              scheduleSync();
              return;
            }
            if (m.addedNodes && m.addedNodes.length) {
              for (const node of m.addedNodes) {
                if (node.nodeType !== 1) continue;
                bindFrameLoad(node);
                if (
                  node.tagName === 'IFRAME' ||
                  node.classList?.contains('cg-m3') ||
                  node.classList?.contains('custom-cg-m3') ||
                  node.classList?.contains('mes') ||
                  node.classList?.contains('mes_text') ||
                  node.querySelector?.('.cg-m3, .custom-cg-m3, iframe')
                ) {
                  scheduleSync();
                  return;
                }
              }
            }
          }
        });
        obs.observe(targetRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-char'] });
        observers.push(obs);
      } catch (e) {
        console.warn('[AndroidPhone] 聊天气泡监听器初始化失败:', e);
      }
    };

    observeDoc(parentDoc);
    try {
      if (topWin && topWin.document && topWin.document !== parentDoc) observeDoc(topWin.document);
    } catch {}

    // 低频兜底扫描延迟加载的同源消息 iframe 以及小手机头像变更（有 sig 缓存，未变化时零 DOM 写入）
    const pollTimer = parentWin.setInterval(() => {
      syncChatBubbleAvatars();
    }, 3500);
    const onStorage = e => {
      if (!e || e.key === STORAGE_KEY_AVATARS) scheduleSync();
    };
    try { parentWin.addEventListener('storage', onStorage); } catch {}

    parentWin.__ST_CG_M3_BUBBLE_CLEANUP__ = () => {
      observers.forEach(obs => { try { obs.disconnect(); } catch {} });
      observers.length = 0;
      boundFrames.forEach(fr => { try { fr.removeEventListener('load', scheduleSync); } catch {} });
      boundFrames.clear();
      try { parentWin.clearInterval(pollTimer); } catch {}
      try { if (rafTimer) parentWin.clearTimeout(rafTimer); } catch {}
      try { parentWin.removeEventListener('storage', onStorage); } catch {}
    };

    syncChatBubbleAvatars();
    parentWin.setTimeout(syncChatBubbleAvatars, 500);
  }
  try { initChatBubbleAvatarSync(); } catch (e) { console.warn('[AndroidPhone] 聊天气泡头像同步初始化异常:', e); }

  // ==================== 2.5 PC 输入焦点护盾（Focus Lock Shield）状态 ====================
  const focusShield = {
    lockedInputId: null,
    selStart: null,
    selEnd: null,
    isComposing: false,
    reclaimCount: 0,
    reclaimTimers: [],
    pendingRenderAfterIme: false,
  };

  function isTextField(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
    if (tag === 'INPUT') {
      const t = String(el.type || 'text').toLowerCase();
      return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset'].includes(t);
    }
    return false;
  }

  function clearReclaimTimers() {
    while (focusShield.reclaimTimers.length) {
      const t = focusShield.reclaimTimers.pop();
      try { clearTimeout(t); } catch {}
    }
  }

  function releaseInputLock() {
    focusShield.lockedInputId = null;
    focusShield.selStart = null;
    focusShield.selEnd = null;
    focusShield.reclaimCount = 0;
    clearReclaimTimers();
  }

  function snapshotSelection(el) {
    if (!el || !isTextField(el)) return;
    if (el.id) focusShield.lockedInputId = el.id;
    try {
      if (typeof el.selectionStart === 'number') {
        focusShield.selStart = el.selectionStart;
        focusShield.selEnd = el.selectionEnd;
      }
    } catch {}
  }

  function getStContextSafe() {
    try {
      return (
        (topWin.SillyTavern && typeof topWin.SillyTavern.getContext === 'function' && topWin.SillyTavern.getContext()) ||
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getContext === 'function' && SillyTavern.getContext()) ||
        null
      );
    } catch {
      return null;
    }
  }

  function countBagChatMessages(bag) {
    if (!bag || !bag.chatData || !Array.isArray(bag.chatData.contacts)) return 0;
    return bag.chatData.contacts.reduce((s, c) => s + (Array.isArray(c?.messages) ? c.messages.length : 0), 0);
  }

  let phonePersistTimer = null;
  function buildPhonePersistPayload() {
    return JSON.parse(JSON.stringify({
      chatData: state.chatData,
      chatArchiveEntries: Array.isArray(state.chatArchiveEntries) ? state.chatArchiveEntries : [],
      weiboData: state.weiboData,
      questsData: state.questsData,
      jobsData: state.jobsData,
      darknetData: state.darknetData,
      wishData: state.wishData,
      snoopData: state.snoopData,
      momentsData: state.momentsData,
      profileSkillUsage: state.profileSkillUsage,
      shrineState: state.shrineState,
      snowgateData: state.snowgateData,
      gamehallSave: state.gamehallSave,
      updatedAt: Date.now(),
    }));
  }

  function flushPhoneToChatMetadata(expectedSaveKey) {
    if (cleanedUp) return;
    const saveKey = state.currentSaveKey || getCurrentSaveKey();
    if (expectedSaveKey && saveKey !== expectedSaveKey) return;
    // 若存档尚未就绪（default 且楼层未知）且当前为空数据，禁止乱覆盖
    if (saveKey === 'default' && getCurrentChatMessageCount() <= 0 && countBagChatMessages({ chatData: state.chatData }) === 0) {
      return;
    }
    const payload = buildPhonePersistPayload();

    // 1) SillyTavern chatMetadata 同步（随当前 .jsonl 存档文件保存）
    try {
      const ctx = getStContextSafe();
      if (ctx && ctx.chatMetadata && typeof ctx.chatMetadata === 'object') {
        ctx.chatMetadata.android_phone_v1 = payload;
        if (typeof ctx.saveMetadataDebounced === 'function') ctx.saveMetadataDebounced();
        else if (typeof ctx.saveMetadata === 'function') void ctx.saveMetadata();
      }
    } catch {}

    // 2) 酒馆助手聊天级变量持久化（_ 前缀不污染主 AI 状态栏）
    void (async () => {
      try {
        if (cleanedUp || (expectedSaveKey && state.currentSaveKey !== expectedSaveKey)) return;
        if (typeof insertOrAssignVariables === 'function') {
          await insertOrAssignVariables({ _phone_save_v3: payload }, { type: 'chat' });
        } else if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars || typeof vars !== 'object') vars = {};
            vars._phone_save_v3 = payload;
            return vars;
          }, { type: 'chat' });
        }
      } catch (err) {
        console.warn('[AndroidPhone] 聊天级变量持久化异常:', err);
      }
    })();
  }

  function syncPhoneToChatMetadata(immediate = false) {
    const reqSaveKey = state.currentSaveKey || getCurrentSaveKey();
    if (phonePersistTimer) {
      clearTimeout(phonePersistTimer);
      phonePersistTimer = null;
    }
    if (immediate) {
      flushPhoneToChatMetadata(reqSaveKey);
      return;
    }
    phonePersistTimer = setTimeout(() => {
      phonePersistTimer = null;
      flushPhoneToChatMetadata(reqSaveKey);
    }, 350);
  }

  function loadAllPhoneChatMetadataBags() {
    const bags = [];
    try {
      if (typeof getVariables === 'function') {
        const chatVars = getVariables({ type: 'chat' });
        const vBag = chatVars && chatVars._phone_save_v3;
        if (vBag && typeof vBag === 'object' && vBag.chatData) {
          bags.push(JSON.parse(JSON.stringify(vBag)));
        }
      }
    } catch {}
    try {
      const ctx = getStContextSafe();
      const bag = ctx?.chatMetadata?.android_phone_v1;
      if (bag && typeof bag === 'object' && bag.chatData) {
        bags.push(JSON.parse(JSON.stringify(bag)));
      }
    } catch {}
    return bags;
  }

  function loadPhoneFromChatMetadata() {
    const bags = loadAllPhoneChatMetadataBags();
    if (!bags.length) return null;
    bags.sort((a, b) => {
      const ma = countBagChatMessages(a);
      const mb = countBagChatMessages(b);
      if (ma !== mb) return mb - ma;
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });
    return bags[0];
  }

  async function loadBestPhoneBackupAsync(saveKey) {
    // 唯一主数据源：直接读取当前酒馆 .jsonl 存档里的 _phone_save_v3 / chatMetadata.android_phone_v1
    const metaBag = loadPhoneFromChatMetadata();
    if (metaBag && metaBag.chatData) {
      return JSON.parse(JSON.stringify(metaBag));
    }

    // 仅当当前 .jsonl 存档里还没有手机数据时，做一次旧版浏览器缓存（IndexedDB / localStorage）兜底迁移
    const legacyCandidates = [];
    if (saveKey && saveKey !== 'default') {
      try {
        const idbBag = await idbGet('phone_save_v3::' + saveKey);
        if (idbBag && typeof idbBag === 'object' && idbBag.chatData) legacyCandidates.push(idbBag);
      } catch {}
    }
    if (hasLocalKey(STORAGE_KEY_CHAT_PREFIX + saveKey)) {
      const lsChat = loadJSON(STORAGE_KEY_CHAT_PREFIX + saveKey, null);
      const lsWeibo = loadJSON(STORAGE_KEY_WEIBO_PREFIX + saveKey, null);
      if (lsChat && Array.isArray(lsChat.contacts)) {
        legacyCandidates.push({
          chatData: lsChat,
          weiboData: lsWeibo || cloneDefaultWeibo(),
          profileSkillUsage: loadJSON(STORAGE_KEY_PROFILE_PREFIX + saveKey, null),
          jobsData: loadJSON(STORAGE_KEY_JOBS_PREFIX + saveKey, null),
          darknetData: loadJSON(STORAGE_KEY_DARKNET_PREFIX + saveKey, null),
          wishData: loadJSON(STORAGE_KEY_WISH_PREFIX + saveKey, null),
          questsData: loadJSON(STORAGE_KEY_QUESTS_PREFIX + saveKey, null),
          updatedAt: 1,
        });
      }
    }
    if (!legacyCandidates.length) return null;
    legacyCandidates.sort((a, b) => {
      const ma = countBagChatMessages(a);
      const mb = countBagChatMessages(b);
      if (ma !== mb) return mb - ma;
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });
    return JSON.parse(JSON.stringify(legacyCandidates[0]));
  }

  function listLocalPhoneSaves() {
    const out = [];
    try {
      const st = getBestStorage();
      const curKey = state.currentSaveKey || getCurrentSaveKey();
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i);
        if (!k || !k.startsWith(STORAGE_KEY_CHAT_PREFIX)) continue;
        const saveId = k.slice(STORAGE_KEY_CHAT_PREFIX.length);
        if (!saveId || saveId === curKey) continue;
        const cData = loadJSON(k, null);
        if (!cData || !Array.isArray(cData.contacts)) continue;
        const msgCount = cData.contacts.reduce((s, c) => s + (Array.isArray(c.messages) ? c.messages.length : 0), 0);
        const wData = loadJSON(STORAGE_KEY_WEIBO_PREFIX + saveId, null);
        const postCount = Array.isArray(wData?.posts) ? wData.posts.length : 0;
        if (msgCount === 0 && postCount <= 3) continue;
        out.push({ saveId, msgCount, postCount });
      }
      out.sort((a, b) => b.msgCount - a.msgCount);
    } catch {}
    return out;
  }

  function saveChatData() {
    syncPhoneToChatMetadata();
  }

  function saveWeiboData() {
    syncPhoneToChatMetadata();
  }

  // ==================== 3. MVU 变量桥接、EJS 求值与时间解析 ====================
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
    if (sd.其他角色 && typeof sd.其他角色 === 'object' && sd.其他角色[name]) return sd.其他角色[name];
    return null;
  }

  function getOtherCharNames() {
    const others = state.statData?.其他角色;
    if (!others || typeof others !== 'object') return [];
    return Object.keys(others).filter(k => k && !k.startsWith('$') && !FIXED_CHAR_NAMES.includes(k));
  }

  const OLD_SAVE_COMP_PREFIX = 'st_cuimian_old_save_comp_v1_';
  const OLD_SAVE_CHAR_DEFAULTS = {
    日高舞夜: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '保持警惕', 脸部描写: '眼神清澈平静，神态沉静，带着冷静观察与审视', 当前穿着: '深紫褐色西服外套，内搭白色挺括翻领衬衫与橙黄白相间菱格纹领带，下身白色百褶短裙，双腿穿着带金色滚边的深紫褐色过膝大腿袜，深色制服皮鞋', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    鹦川流衣: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '端庄防备', 脸部描写: '神情知性端庄，目光沉着，带着成年女性与教师特有的从容', 当前穿着: '深灰蓝双排扣修身西装外套，内搭白色丝质衬衫，黑色及膝包臀裙，黑色薄丝连裤袜，黑色高跟鞋', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '学生', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    静内萤火: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '元气自然', 脸部描写: '紫罗兰色大眼睛生动明亮，神情开朗大方，带着毫不怯场的热情与活力', 当前穿着: '深紫褐色金边修身马甲背心，内搭长袖白衬衫与黄白格子大蝴蝶结领结，白色百褶短裙，深色制服皮鞋', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    丰乡沙流: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '随性看戏', 脸部描写: '翠绿色大眼睛带着一丝狡黠与漫不经心，嘴角挂着促狭轻佻的笑意', 当前穿着: '深紫褐色金边制服外套半脱挂在手肘处，短袖白衬衣领口敞开露出深邃乳沟，腰间系着亮绿色金扣腰带，白色百褶短裙', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    富川紫云: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '冷淡嫌烦', 脸部描写: '暗酒红色眼瞳常年半眯成厌世死鱼眼，眼神冷漠且写满不耐烦', 当前穿着: '端正扣好的深紫褐色金边制服西装外套，内搭白色黑边衬衣与黄白格纹大蝴蝶结领花，白色百褶短裙', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    田浦汐见: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '呆萌悠哉', 脸部描写: '琥珀色圆润大眼睛温和呆萌，脸颊微带红晕，神情慢吞吞的十分放松', 当前穿着: '规整的深紫褐色金边制服外套，内搭白衬衣与黄白格纹领带，白色百褶短裙', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    西园寺爱丽莎: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '优雅从容', 脸部描写: '湖水蓝色眼眸清亮含笑，神态大方得体，带着大小姐特有的从容与礼貌疏离', 当前穿着: '精致修身的樱川高校深紫褐色金边西装制服，内搭白色丝质衬衫与精致丝带领结，白色百褶短裙，黑色过膝袜，锃亮小皮鞋', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    犬冢夏美: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '元气直爽', 脸部描写: '琥珀色双眸亮晶晶的充满干劲，眉眼爽朗，嘴角挂着毫不设防的阳光笑意', 当前穿着: '敞开穿着的樱川高校制服外套，内搭白色短袖衬衫与略显松散的领带，白色百褶短裙配黑色运动打底短裤，白色运动短袜与跑鞋', 内衣: '未暴露', 贴身痕迹: '', 对主角定位: '同学', 已开发偏好: [], 已加微信: false, 短期暗示: {}, 永久暗示: {} },
  };

  function inspectOldSaveMissingFields() {
    const sd = state.statData;
    if (!sd || typeof sd !== 'object') return ['未读取到 MVU 变量'];
    const missing = [];
    if (!sd.世界 || typeof sd.世界 !== 'object') missing.push('世界');
    else {
      if (sd.世界.公众怀疑度 === undefined || sd.世界.公众怀疑度 === null) missing.push('世界.公众怀疑度');
      if (sd.世界.当前天气 === undefined || sd.世界.当前天气 === null) missing.push('世界.当前天气');
      if (!Array.isArray(sd.世界.校园传闻)) missing.push('世界.校园传闻');
    }
    if (!sd.主角 || typeof sd.主角 !== 'object') {
      missing.push('主角');
    } else {
      ['金钱', '系统代币', '催眠术等级', '催眠术经验', '已学技能', '背包', '进行中任务'].forEach(k => {
        if (sd.主角[k] === undefined || sd.主角[k] === null) missing.push(`主角.${k}`);
      });
    }
    FIXED_CHAR_NAMES.forEach(name => {
      if (!sd[name] || typeof sd[name] !== 'object') missing.push(name);
      else {
        if (sd[name].警戒度 === undefined || sd[name].警戒度 === null) missing.push(name + '.警戒度');
        if (sd[name].对主角定位 === undefined || sd[name].对主角定位 === null) missing.push(name + '.对主角定位');
        if (sd[name].贴身痕迹 === undefined || sd[name].贴身痕迹 === null) missing.push(name + '.贴身痕迹');
        if (!Array.isArray(sd[name].已开发偏好)) missing.push(name + '.已开发偏好');
      }
    });
    if (sd.其他角色 && typeof sd.其他角色 === 'object') {
      Object.keys(sd.其他角色).forEach(oName => {
        if (oName.startsWith('$') || !sd.其他角色[oName] || typeof sd.其他角色[oName] !== 'object') return;
        const r = sd.其他角色[oName];
        if (r.警戒度 === undefined || r.警戒度 === null) missing.push(`其他角色.${oName}.警戒度`);
        if (r.对主角定位 === undefined || r.对主角定位 === null) missing.push(`其他角色.${oName}.对主角定位`);
        if (r.贴身痕迹 === undefined || r.贴身痕迹 === null) missing.push(`其他角色.${oName}.贴身痕迹`);
        if (!Array.isArray(r.已开发偏好)) missing.push(`其他角色.${oName}.已开发偏好`);
        if (typeof r.已加微信 !== 'boolean') missing.push(`其他角色.${oName}.已加微信`);
        if (!r.短期暗示 || typeof r.短期暗示 !== 'object' || Array.isArray(r.短期暗示)) missing.push(`其他角色.${oName}.短期暗示`);
        if (!r.永久暗示 || typeof r.永久暗示 !== 'object' || Array.isArray(r.永久暗示)) missing.push(`其他角色.${oName}.永久暗示`);
      });
    }
    return missing;
  }

  function patchOldSaveStatData(sd, { withCompensation = false } = {}) {
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const changes = [];
    const saveId = getCurrentSaveKey();
    const hadProtagonist = isObj(sd.主角);

    if (!isObj(sd.世界)) {
      sd.世界 = { 游戏模式: '自由模式', 当前章节: '第1章', 当前时间: '2026年11月14日 星期六 18:29', 当前地点: '图书馆', 当前天气: '晴朗微风', 公众怀疑度: 0, 校园传闻: [] };
      changes.push('世界');
    } else {
      const worldDefaults = { 游戏模式: '自由模式', 当前章节: '第1章', 当前时间: '2026年11月14日 星期六 18:29', 当前地点: '图书馆', 当前天气: '晴朗微风', 公众怀疑度: 0 };
      Object.keys(worldDefaults).forEach(k => {
        if (sd.世界[k] === undefined || sd.世界[k] === null || sd.世界[k] === '') {
          sd.世界[k] = worldDefaults[k];
          changes.push(`世界.${k}`);
        }
      });
      if (!Array.isArray(sd.世界.校园传闻)) {
        sd.世界.校园传闻 = [];
        changes.push('世界.校园传闻');
      }
    }

    if (!isObj(sd.主角)) {
      sd.主角 = { 金钱: 5000, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
      changes.push('主角');
    } else {
      const pNum = { 金钱: 5000, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0 };
      Object.keys(pNum).forEach(k => {
        if (sd.主角[k] === undefined || sd.主角[k] === null || Number.isNaN(Number(sd.主角[k]))) {
          sd.主角[k] = pNum[k];
          changes.push(`主角.${k}`);
        }
      });
      if (!Array.isArray(sd.主角.已学技能)) { sd.主角.已学技能 = []; changes.push('主角.已学技能'); }
      if (!isObj(sd.主角.背包)) { sd.主角.背包 = {}; changes.push('主角.背包'); }
      if (!isObj(sd.主角.进行中任务)) { sd.主角.进行中任务 = {}; changes.push('主角.进行中任务'); }
    }

    Object.keys(OLD_SAVE_CHAR_DEFAULTS).forEach(name => {
      if (!isObj(sd[name])) {
        sd[name] = JSON.parse(JSON.stringify(OLD_SAVE_CHAR_DEFAULTS[name]));
        changes.push(name);
      } else {
        if (typeof sd[name].已加微信 !== 'boolean') {
          const hadMsg = (state.chatData?.contacts || []).some(c => c.type === 'single' && c.name === name && Array.isArray(c.messages) && c.messages.length > 0);
          sd[name].已加微信 = hadMsg;
          changes.push(`${name}.已加微信`);
        }
        if (sd[name].警戒度 === undefined || sd[name].警戒度 === null || Number.isNaN(Number(sd[name].警戒度))) {
          sd[name].警戒度 = 0;
          changes.push(`${name}.警戒度`);
        }
        if (typeof sd[name].贴身痕迹 !== 'string') { sd[name].贴身痕迹 = ''; changes.push(`${name}.贴身痕迹`); }
        if (typeof sd[name].对主角定位 !== 'string' || !sd[name].对主角定位.trim()) {
          sd[name].对主角定位 = OLD_SAVE_CHAR_DEFAULTS[name].对主角定位 || '同学';
          changes.push(`${name}.对主角定位`);
        }
        if (!Array.isArray(sd[name].已开发偏好)) { sd[name].已开发偏好 = []; changes.push(`${name}.已开发偏好`); }
        if (!isObj(sd[name].短期暗示)) { sd[name].短期暗示 = {}; changes.push(`${name}.短期暗示`); }
        if (!isObj(sd[name].永久暗示)) { sd[name].永久暗示 = {}; changes.push(`${name}.永久暗示`); }
      }
    });

    if (!isObj(sd.其他角色)) {
      sd.其他角色 = {};
      changes.push('其他角色');
    } else {
      Object.keys(sd.其他角色).forEach(oName => {
        if (!oName.startsWith('$') && isObj(sd.其他角色[oName])) {
          if (sd.其他角色[oName].警戒度 === undefined || sd.其他角色[oName].警戒度 === null || Number.isNaN(Number(sd.其他角色[oName].警戒度))) {
            sd.其他角色[oName].警戒度 = 0;
            changes.push(`其他角色.${oName}.警戒度`);
          }
          if (typeof sd.其他角色[oName].贴身痕迹 !== 'string') { sd.其他角色[oName].贴身痕迹 = ''; changes.push(`其他角色.${oName}.贴身痕迹`); }
          if (typeof sd.其他角色[oName].对主角定位 !== 'string' || !sd.其他角色[oName].对主角定位.trim()) { sd.其他角色[oName].对主角定位 = '熟人'; changes.push(`其他角色.${oName}.对主角定位`); }
          if (!Array.isArray(sd.其他角色[oName].已开发偏好)) { sd.其他角色[oName].已开发偏好 = []; changes.push(`其他角色.${oName}.已开发偏好`); }
          if (typeof sd.其他角色[oName].已加微信 !== 'boolean') {
            const hadMsg = (state.chatData?.contacts || []).some(c => c.type === 'single' && c.name === oName && Array.isArray(c.messages) && c.messages.length > 0);
            sd.其他角色[oName].已加微信 = isShrineTwinChar(oName) ? false : hadMsg;
            changes.push(`其他角色.${oName}.已加微信`);
          }
          if (!isObj(sd.其他角色[oName].短期暗示)) { sd.其他角色[oName].短期暗示 = {}; changes.push(`其他角色.${oName}.短期暗示`); }
          if (!isObj(sd.其他角色[oName].永久暗示)) { sd.其他角色[oName].永久暗示 = {}; changes.push(`其他角色.${oName}.永久暗示`); }
        }
      });
    }

    let compensation = null;
    let claimed = false;
    try { claimed = getBestStorage().getItem(OLD_SAVE_COMP_PREFIX + saveId) === '1'; } catch {}
    if (withCompensation && !claimed) {
      let totalHypno = 0;
      let maxHypno = 0;
      let totalAffection = 0;
      FIXED_CHAR_NAMES.forEach(name => {
        const rec = sd[name];
        if (!isObj(rec)) return;
        const h = Math.max(0, Number(rec.催眠度) || 0);
        const a = Math.max(0, Number(rec.好感度) || 0);
        totalHypno += h;
        if (h > maxHypno) maxHypno = h;
        totalAffection += a;
      });
      if (totalHypno >= 15 || totalAffection >= 25 || !hadProtagonist) {
        const bonusExp = Math.min(240, Math.round(totalHypno * 0.8 + maxHypno * 0.6));
        const bonusMoney = Math.min(10000, Math.round(totalAffection * 25));
        const bonusTokens = Math.min(300, Math.round(totalHypno * 1.5));
        const targetLevel = maxHypno >= 50 && Number(sd.主角.催眠术等级) < 2 ? 2 : (Number(sd.主角.催眠术等级) || 1);
        if (bonusExp > 0 || bonusMoney > 0 || bonusTokens > 0 || targetLevel > (Number(sd.主角.催眠术等级) || 1)) {
          sd.主角.催眠术经验 = (Number(sd.主角.催眠术经验) || 0) + bonusExp;
          sd.主角.金钱 = (Number(sd.主角.金钱) || 0) + bonusMoney;
          sd.主角.系统代币 = (Number(sd.主角.系统代币) || 0) + bonusTokens;
          sd.主角.催眠术等级 = targetLevel;
          try { getBestStorage().setItem(OLD_SAVE_COMP_PREFIX + saveId, '1'); } catch {}
          compensation = { bonusExp, bonusMoney, bonusTokens, targetLevel };
          changes.push(`老档补偿(+¥${bonusMoney}, +${bonusTokens}代币, +${bonusExp}经验)`);
        }
      }
    }
    return { changed: changes.length > 0, changes, compensation };
  }

  async function runPhoneOldSaveMigration({ withCompensation = false } = {}) {
    let extRes = null;
    if (typeof window.migrateCuimianOldSave === 'function') {
      try {
        extRes = await window.migrateCuimianOldSave({ withCompensation, forceCompensation: withCompensation, silent: true });
      } catch (e) {
        console.warn('[AndroidPhone] 外部旧档迁移脚本异常，改由内置补足接管:', e);
      }
    }
    let result = null;
    const allowLocalComp = withCompensation && !(extRes && extRes.compensation);
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data && typeof data.stat_data === 'object') {
          result = patchOldSaveStatData(data.stat_data, { withCompensation: allowLocalComp });
          if (result.changed) {
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          }
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] MVU 旧档补足失败:', e);
    }
    try {
      if (typeof updateVariablesWith === 'function') {
        await updateVariablesWith(vars => {
          if (!vars?.stat_data || typeof vars.stat_data !== 'object') return vars;
          const r = patchOldSaveStatData(vars.stat_data, { withCompensation: !result && allowLocalComp });
          if (!result) result = r;
          return vars;
        }, { type: 'chat' });
      }
    } catch (e) {
      console.warn('[AndroidPhone] chat 变量旧档补足失败:', e);
    }
    state.statData = getStatData() || state.statData;
    ensureDynamicContacts();
    // 若当前存档 MVU 已有雪织/雪铃档案，自动回填 shrineState 状态并同步世界书与进度评估
    if (state.statData?.其他角色 && (state.statData.其他角色.雪织 || state.statData.其他角色.雪铃)) {
      const ss = ensureShrineState();
      if (!ss.twinsLoreUnlocked) {
        ss.twinsLoreUnlocked = true;
        ss.introPlayed = true;
      }
    }
    evaluateShrineProgression({ onPhoneOpen: false });
    try { await syncShrineLorebookForCurrentSave(false); } catch {}
    syncPhoneToChatMetadata(true);
    const mergedChanges = Array.from(new Set([
      ...(Array.isArray(extRes?.changes) ? extRes.changes : []),
      ...(Array.isArray(result?.changes) ? result.changes : []),
    ]));
    return {
      changed: Boolean(extRes?.changed || result?.changed || mergedChanges.length > 0),
      changes: mergedChanges,
      compensation: extRes?.compensation || result?.compensation || null,
    };
  }

  function parseGameTime() {
    const raw = String(state.statData?.世界?.当前时间 || '2026年11月14日 星期六 18:29');
    const parsedYear = Number((raw.match(/(\d{4})年/) || [])[1]) || 2026;
    // 旧档或旧世界书若仍残留 2016/2013 等年份，统一按现实 2026 年公历显示与推算
    const year = parsedYear < 2026 ? 2026 : parsedYear;
    const month = Math.min(12, Math.max(1, Number((raw.match(/(\d{1,2})月/) || [])[1]) || 11));
    const maxDay = new Date(year, month, 0).getDate();
    const day = Math.min(maxDay, Math.max(1, Number((raw.match(/(\d{1,2})日/) || [])[1]) || 14));
    // 统一按现实公历计算星期几，防止 AI 算错星期导致顶栏、课表和日历互相打架
    const realDate = new Date(year, month - 1, day);
    const weekDayNum = realDate.getDay();
    const weekday = WEEKDAY_NAMES[weekDayNum] || '星期六';
    const tMatch = raw.match(/(\d{1,2}):(\d{2})/);
    const hour = tMatch ? Number(tMatch[1]) : 18;
    const minute = tMatch ? Number(tMatch[2]) : 29;
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return { raw, year, month, day, weekday, weekDayNum, timeStr, hour, minute };
  }

  function parseWorldDate() { return parseGameTime(); }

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

  function normalizeShortHints(raw) {
    if (!raw) return [];
    if (typeof raw === 'string') {
      const s = raw.trim();
      return (s && s !== '无' && s !== '暂无') ? [{ key: '暗示', content: s, end: '' }] : [];
    }
    if (Array.isArray(raw)) {
      return raw.map((item, idx) =>
        typeof item === 'object' && item !== null
          ? { key: String(item.名称 || item.标题 || `指令${idx + 1}`), content: String(item.具体内容 || item.内容 || '').trim(), end: String(item.结束时间 || '').trim() }
          : { key: `指令${idx + 1}`, content: String(item || '').trim(), end: '' }
      ).filter(h => h.content && h.content !== '无' && h.content !== '暂无');
    }
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) =>
          typeof v === 'object' && v !== null
            ? { key: k, content: String(v.具体内容 || v.内容 || '').trim(), end: String(v.结束时间 || '').trim() }
            : { key: k, content: String(v || '').trim(), end: '' }
        )
        .filter(h => h.content && h.content !== '无' && h.content !== '暂无');
    }
    return [];
  }

  function normalizePermHints(raw) {
    if (!raw) return [];
    if (typeof raw === 'string') {
      const s = raw.trim();
      return (s && s !== '无' && s !== '暂无') ? [{ key: '永久暗示', content: s }] : [];
    }
    if (Array.isArray(raw)) {
      return raw
        .map((v, i) => ({ key: `印记${i + 1}`, content: String(v || '').trim() }))
        .filter(h => h.content && h.content !== '无' && h.content !== '暂无');
    }
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) => ({ key: k, content: String(v || '').trim() }))
        .filter(h => h.content && h.content !== '无' && h.content !== '暂无');
    }
    return [];
  }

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
      if (cur && typeof cur === 'object' && key in cur) cur = cur[key];
      else if (cur && cur.其他角色 && key in cur.其他角色) cur = cur.其他角色[key];
      else return fallback;
    }
    return cur !== undefined && cur !== null ? cur : fallback;
  }

  function evalMvuEjs(raw) {
    const text = String(raw ?? '');
    if (!text.includes('<%')) return text;
    try {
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
          const expr = body.trim().replace(/;\s*$/, '');
          if (expr) code += `__out += (${expr}) ?? "";\n`;
        } else {
          code += `${body}\n`;
        }
        lastIndex = re.lastIndex;
      }
      const tail = text.slice(lastIndex);
      if (tail) code += `__out += ${JSON.stringify(tail)};\n`;
      code += 'return __out;';
      const getvar = (p, def) => resolveMvuVar(p, def);
      const fn = new Function('getvar', 'getVar', 'stat_data', 'Math', 'Number', 'String', 'Boolean', code);
      return String(fn(getvar, getvar, state.statData || {}, Math, Number, String, Boolean) ?? '');
    } catch {
      return text;
    }
  }

  function getConfiguredStripTagList() {
    const rawStr = (state?.config?.stripTags !== undefined && state?.config?.stripTags !== null)
      ? String(state.config.stripTags)
      : DEFAULT_STRIP_TAGS;
    return Array.from(new Set(
      rawStr
        .split(/[,，;；\s]+/)
        .map(s => s.trim().replace(/^<\/?|\/?>$/g, ''))
        .filter(s => /^[A-Za-z0-9_\-\u4e00-\u9fa5]+$/.test(s))
    ));
  }

  function sanitizePromptText(raw) {
    let text = String(evalMvuEjs(raw) ?? '');
    if (!text) return '';

    // 1) 将 <say name="角色" mood="情绪">台词</say> 还原为清晰剧本台词，避免气泡 HTML 干扰小模型
    text = text.replace(/<say\s+name=["']([^"']+)["'](?:\s+mood=["']([^"']*)["'])?\s*>([\s\S]*?)<\/say>/gi, (_, nm, mood, body) => {
      const cleanBody = String(body || '').trim();
      const moodStr = mood && String(mood).trim() ? `（${String(mood).trim()}）` : '';
      return `\n${nm}${moodStr}：「${cleanBody}」\n`;
    });

    // 2) 动态剔除用户在设置中配置的自定义标签（如 build, thinking, thought, Analysis, UpdateVariable, time, whatneed 等）
    const tags = getConfiguredStripTagList();
    for (const tag of tags) {
      const escTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blockRe = new RegExp(`<${escTag}(?:\\s[^>]*)?>[\\s\\S]*?<\\/${escTag}>`, 'gi');
      const selfCloseRe = new RegExp(`<${escTag}(?:\\s[^>]*)?\\s*\\/>`, 'gi');
      text = text.replace(blockRe, '').replace(selfCloseRe, '');
      // 兼容流式中断未闭合的思维链残块
      if (/^(build|thinking|thought|cot|analysis|updatevariable|whatneed)$/i.test(tag)) {
        const unclosedRe = new RegExp(`<${escTag}(?:\\s[^>]*)?>[\\s\\S]*$`, 'gi');
        text = text.replace(unclosedRe, '');
      }
    }

    // 3) 若正文使用 <content>...</content> 包裹，提取其核心小说正文（保留可能存在的外围有效对话）
    if (/<content(?:\s[^>]*)?>[\s\S]*?<\/content>/i.test(text)) {
      const blocks = [];
      text.replace(/<content(?:\s[^>]*)?>([\s\S]*?)<\/content>/gi, (_, inner) => {
        if (inner && inner.trim()) blocks.push(inner.trim());
        return '';
      });
      if (blocks.length) text = blocks.join('\n\n');
    }

    return text
      .replace(/<StatusPlaceHolderImpl\s*\/>/gi, '')
      .replace(/<%[\s\S]*?%>/g, '')
      .replace(/<%|%>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function sliceStoryKeepEnding(cleanText, maxChars = 4200) {
    if (!cleanText || cleanText.length <= maxChars) return cleanText;
    const headLen = Math.min(900, Math.floor(maxChars * 0.22));
    const tailLen = Math.max(1000, maxChars - headLen - 20);
    return cleanText.slice(0, headLen) + '\n…（中段略）…\n' + cleanText.slice(-tailLen);
  }

  // ==================== 4. 世界书、类脑 ACU 检索与存档隔离 ====================
  async function getRecentStoryContext(limit = 10, maxCharsPerMsg = 4200) {
    try {
      if (typeof getChatMessages === 'function') {
        const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : 0;
        const start = Math.max(0, lastId - limit + 1);
        const msgs = await getChatMessages(`${start}-${lastId}`);
        if (Array.isArray(msgs) && msgs.length) {
          return msgs
            .map((m, idx) => {
              const cleaned = sanitizePromptText(m.message || '');
              if (!cleaned) return '';
              // 最近 3 楼给足预算以确保催眠结局、谎言植入、事后余波 100% 完整送达！
              const isVeryRecent = idx >= msgs.length - 3;
              const budget = isVeryRecent ? Math.max(maxCharsPerMsg, 6000) : maxCharsPerMsg;
              return `[第${start + idx}楼 · ${m.name || m.role}]:\n${sliceStoryKeepEnding(cleaned, budget)}`;
            })
            .filter(Boolean)
            .join('\n\n');
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] 读取正文失败:', e);
    }
    return '（未读取到正文，请确保酒馆助手消息读取权限已开启）';
  }

  function extractKeywords(text, extra = []) {
    const stop = new Set([
      '什么', '怎么', '没有', '不是', '这个', '那个', '我们', '你们', '他们', '她们',
      '可以', '已经', '现在', '今天', '明天', '昨天', '一下', '一起', '还是', '因为',
      '所以', '但是', '如果', '知道', '觉得', '真的', '好像', '应该', '就是', '然后',
      '还有', '不过', '这样', '那样', '这里', '那里', '时候', '地方', '东西', '事情',
    ]);
    const tokens = new Set(extra.map(s => String(s || '').trim()).filter(Boolean));
    const clean = sanitizePromptText(text || '');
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

  function buildChatMemoryTitle(sessionTitle) {
    const p = parseGameTime();
    const hh = String(p.hour).padStart(2, '0');
    const mm = String(p.minute).padStart(2, '0');
    const suffix = (state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    const base = `${p.year}年${p.month}月${p.day}日${hh}点${mm}分的${suffix}`;
    return sessionTitle ? `${base}（${sessionTitle}）` : base;
  }

  function normalizeLoreEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const comment = String(raw.comment ?? raw.name ?? raw.title ?? '').trim();
    const content = String(raw.content ?? '').trim();
    const keys = Array.isArray(raw.keys)
      ? raw.keys
      : (Array.isArray(raw.strategy?.keys) ? raw.strategy.keys : (Array.isArray(raw.key) ? raw.key : []));
    const enabled = raw.enabled !== false && raw.disable !== true;
    const isConstant = Boolean(raw.constant === true || raw.strategy?.type === 'constant');
    return { ...raw, comment, content, keys, enabled, isConstant };
  }

  let _lorebookCache = { ts: 0, saveKey: '', rows: null, promise: null };
  function invalidateLorebookCache() {
    _lorebookCache = { ts: 0, saveKey: '', rows: null, promise: null };
  }

  async function loadAllCharLorebookEntries(forceRefresh = false) {
    const curSaveKey = state.currentSaveKey || '';
    const now = Date.now();
    if (!forceRefresh && _lorebookCache.rows && _lorebookCache.saveKey === curSaveKey && now - _lorebookCache.ts < 4500) {
      return _lorebookCache.rows;
    }
    if (!forceRefresh && _lorebookCache.promise && _lorebookCache.saveKey === curSaveKey) {
      return _lorebookCache.promise;
    }
    const task = (async () => {
      const all = [];
      try {
        const bookNames = new Set();
        if (typeof getCurrentCharPrimaryLorebook === 'function') {
          try {
            const primary = await getCurrentCharPrimaryLorebook();
            if (primary) bookNames.add(primary);
          } catch {}
        }
        if (typeof getCharWorldbookNames === 'function') {
          try {
            const wb = await getCharWorldbookNames('current');
            if (wb?.primary) bookNames.add(wb.primary);
            if (Array.isArray(wb?.additional)) wb.additional.forEach(n => n && bookNames.add(n));
          } catch {}
        }
        if (typeof getChatWorldbookName === 'function') {
          try {
            const chatWb = await getChatWorldbookName('current');
            if (chatWb) bookNames.add(chatWb);
          } catch {}
        }
        if (typeof getGlobalWorldbookNames === 'function') {
          try {
            const globals = await getGlobalWorldbookNames();
            if (Array.isArray(globals)) globals.forEach(n => n && bookNames.add(n));
          } catch {}
        } else if (typeof getGlobalLorebooks === 'function') {
          try {
            const globals = await getGlobalLorebooks();
            if (Array.isArray(globals)) globals.forEach(n => n && bookNames.add(n));
          } catch {}
        }

        const fetchBook = async bn => {
          if (typeof getLorebookEntries === 'function') {
            try {
              const entries = await getLorebookEntries(bn);
              if (Array.isArray(entries) && entries.length) return entries;
            } catch {}
          }
          if (typeof getWorldbook === 'function') {
            try {
              const entries = await getWorldbook(bn);
              if (Array.isArray(entries) && entries.length) return entries;
            } catch {}
          }
          return [];
        };

        const seenKey = new Set();
        for (const bn of bookNames) {
          const entries = await fetchBook(bn);
          for (const raw of entries) {
            const entry = normalizeLoreEntry(raw);
            if (!entry) continue;
            const dedupId = `${bn}::${entry.uid ?? entry.comment}::${entry.content.slice(0, 40)}`;
            if (seenKey.has(dedupId)) continue;
            seenKey.add(dedupId);
            all.push({ bookName: bn, entry });
          }
        }
      } catch (e) {
        console.warn('[AndroidPhone] 加载世界书失败:', e);
      }
      _lorebookCache = { ts: Date.now(), saveKey: curSaveKey, rows: all, promise: null };
      return all;
    })();
    _lorebookCache = { ts: now, saveKey: curSaveKey, rows: _lorebookCache.rows, promise: task };
    return task;
  }

  function parseAcuIndexTable(content) {
    const clean = sanitizePromptText(content || '');
    const items = [];
    for (const rawLine of clean.split('\n')) {
      const line = rawLine.trim();
      if (!line || /^\|?[\s:-]+\|/.test(line)) continue;
      const codeMatch = line.match(/\b([A-Z]{1,4}\d{3,6})\b/);
      if (!codeMatch) continue;
      const code = codeMatch[1];
      const summary = line.replace(/^\||\|$/g, '').split('|').map(s => s.trim()).filter(s => s && s !== code).join(' | ');
      if (summary) items.push({ code, summary });
    }
    return items;
  }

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
        ].filter(Boolean).join('\n\n');

        const raw = await callSubApi(sysPrompt, usrPrompt);
        const found = String(raw || '').match(/\b[A-Z]{1,4}\d{3,6}\b/g) || [];
        pickedCodes = Array.from(new Set(found.filter(c => validCodes.has(c)))).slice(0, count);
      } catch (e) {
        console.warn('[AndroidPhone] 副API纪要选号失败，回退本地关键词匹配:', e);
      }
    }

    if (!pickedCodes.length) {
      const kws = extractKeywords(`${queryText} ${storySnippet}`, [...members, state.statData?.世界?.当前地点 || '']);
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

    const detailBlocks = [];
    for (const code of pickedCodes) {
      const matched = rows.find(({ entry }) => {
        if (!entry || entry === indexRow.entry) return false;
        const keys = Array.isArray(entry.keys) ? entry.keys : [];
        return keys.some(k => String(k || '').trim() === code) || String(entry.comment || '').includes(code);
      });
      if (matched) {
        const body = sanitizePromptText(matched.entry.content || '').slice(0, 1200);
        if (body) detailBlocks.push(`【纪要 ${code} · ${matched.entry.comment || '详情'}】\n${body}`);
      } else {
        const fallback = indexItems.find(x => x.code === code);
        if (fallback) detailBlocks.push(`【纪要概要 ${code}】\n${fallback.summary}`);
      }
    }

    return { codes: pickedCodes, text: detailBlocks.join('\n\n') };
  }

  async function retrieveBrainMemories({ members = [], queryText = '', maxPersona = 5, maxMemories = 5, strictMembers = false } = {}) {
    const rows = await loadAllCharLorebookEntries();
    if (!rows.length) return { personaCtx: '', memoryCtx: '', hitCount: 0 };

    const skipTitleRe = /(变量更新|格式规范|系统规则|提示词模板|mvu|updatevariable|taverndb-acu-customexport)/i;
    const chatTitleRe = /聊天记录|通讯记录|微信记录/;
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const queryTokens = extractKeywords(queryText, [
      ...members,
      world.当前地点,
      world.当前章节,
      `${parsed.year}年${parsed.month}月${parsed.day}日`,
      `${parsed.month}月${parsed.day}日`,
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
      const targetHit = members.some(m => getCharAliases(m).some(a => title.includes(a) || keysStr.includes(a)));
      if (strictMembers && !isMemEntry && members.length) {
        const allOtherKnown = [...FIXED_CHAR_NAMES, ...CROSSOVER_CHAR_NAMES, ...getOtherCharNames()].filter(n => !members.includes(n));
        const otherHit = allOtherKnown.some(o => getCharAliases(o).some(a => title.includes(a) || keysStr.includes(a)));
        if (otherHit && !targetHit) continue;
        if (targetHit) score += 40;
      } else if (targetHit) {
        score += 12;
      }
      if (entry.isConstant) score += 6;
      if (isChatMem && targetHit) score += 5;
      if (score <= 0) continue;

      const item = { score, title: title || (entry.keys || [])[0] || '设定', body: isChatMem ? cleanBody.slice(0, 1200) : cleanBody.slice(0, 2400) };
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

  async function getLorebookPersona(keywords = []) {
    const res = await retrieveBrainMemories({ members: keywords, queryText: keywords.join(' '), maxPersona: 5, maxMemories: 3 });
    return [res.personaCtx, res.memoryCtx].filter(Boolean).join('\n\n');
  }

  function getTavernApi(name) {
    try {
      if (typeof globalThis !== 'undefined' && typeof globalThis[name] === 'function') return globalThis[name];
    } catch {}
    try {
      if (typeof window !== 'undefined' && typeof window[name] === 'function') return window[name];
      if (typeof window !== 'undefined' && window.TavernHelper && typeof window.TavernHelper[name] === 'function') return window.TavernHelper[name];
    } catch {}
    try {
      if (typeof topWin !== 'undefined' && topWin && typeof topWin[name] === 'function') return topWin[name];
      if (typeof topWin !== 'undefined' && topWin && topWin.TavernHelper && typeof topWin.TavernHelper[name] === 'function') return topWin.TavernHelper[name];
    } catch {}
    return null;
  }

  function getLoreEntryTitle(entry) {
    return String(entry?.comment ?? entry?.name ?? entry?.title ?? '').trim();
  }

  function getLoreEntryKeys(entry) {
    const raw = Array.isArray(entry?.strategy?.keys)
      ? entry.strategy.keys
      : (Array.isArray(entry?.keys) ? entry.keys : (Array.isArray(entry?.key) ? entry.key : []));
    return Array.from(new Set(raw.map(k => (k instanceof RegExp ? k : String(k || '').trim())).filter(Boolean)));
  }

  async function getPrimaryLorebookName() {
    let fallbackAdditional = '';
    const getCharWb = getTavernApi('getCharWorldbookNames');
    if (getCharWb) {
      try {
        const wb = await getCharWb('current');
        if (wb?.primary) return wb.primary;
        if (Array.isArray(wb?.additional) && wb.additional.length) {
          fallbackAdditional = wb.additional.find(Boolean) || '';
        }
      } catch {}
    }
    const getPrimaryLegacy = getTavernApi('getCurrentCharPrimaryLorebook');
    if (getPrimaryLegacy) {
      try {
        const primary = await getPrimaryLegacy();
        if (primary) return primary;
      } catch {}
    }
    if (fallbackAdditional) return fallbackAdditional;
    const getChatWb = getTavernApi('getChatWorldbookName');
    if (getChatWb) {
      try {
        const chatWb = await getChatWb('current');
        if (chatWb) return chatWb;
      } catch {}
    }
    return '';
  }

  async function readLorebookEntries(bookName) {
    if (!bookName) return [];
    const getWb = getTavernApi('getWorldbook');
    if (getWb) {
      try {
        const list = await getWb(bookName);
        if (Array.isArray(list)) return list;
      } catch {}
    }
    const getLegacy = getTavernApi('getLorebookEntries');
    if (getLegacy) {
      try {
        const list = await getLegacy(bookName);
        if (Array.isArray(list)) return list;
      } catch {}
    }
    return [];
  }

  async function upsertLorebookEntry(bookName, {
    matchFn,
    title,
    keys = [],
    content = '',
    appendContent = '',
    order = 100,
    position = 'before_character_definition',
    maxKeys = 0,
  }) {
    const cleanKeys = Array.from(new Set((Array.isArray(keys) ? keys : []).map(k => String(k || '').trim()).filter(Boolean)));
    const mergeKeys = existing => {
      const merged = Array.from(new Set([...getLoreEntryKeys(existing), ...cleanKeys]));
      return maxKeys > 0 ? merged.slice(0, maxKeys) : merged;
    };

    const getWb = getTavernApi('getWorldbook');
    const updateWbWith = getTavernApi('updateWorldbookWith');
    const createWbEntries = getTavernApi('createWorldbookEntries');
    const replaceWb = getTavernApi('replaceWorldbook');

    // 优先使用新版酒馆助手 Worldbook API（避免 strategy.keys 被覆盖为空）
    if (getWb && (updateWbWith || createWbEntries || replaceWb)) {
      const entries = (await getWb(bookName)) || [];
      const existing = entries.find(matchFn);
      if (existing) {
        const mergedKeys = mergeKeys(existing);
        const nextContent = appendContent ? `${existing.content || ''}\n${appendContent}` : content;
        const applyModernUpdate = target => {
          target.name = title;
          target.enabled = true;
          target.content = nextContent;
          target.strategy = {
            ...(target.strategy && typeof target.strategy === 'object' ? target.strategy : {}),
            type: 'selective',
            keys: mergedKeys,
          };
          if (typeof target.probability !== 'number' || target.probability <= 0) target.probability = 100;
        };
        if (updateWbWith) {
          await updateWbWith(bookName, list => {
            const target = list.find(matchFn);
            if (target) applyModernUpdate(target);
            return list;
          });
          return { ok: true, action: 'updated' };
        }
        if (replaceWb) {
          applyModernUpdate(existing);
          await replaceWb(bookName, entries);
          return { ok: true, action: 'updated' };
        }
      } else {
        const newModernEntry = {
          name: title,
          enabled: true,
          strategy: {
            type: 'selective',
            keys: cleanKeys,
            keys_secondary: { logic: 'and_any', keys: [] },
            scan_depth: 'same_as_global',
          },
          position: {
            type: position,
            role: 'system',
            depth: 4,
            order,
          },
          content,
          probability: 100,
        };
        if (createWbEntries) {
          await createWbEntries(bookName, [newModernEntry]);
          return { ok: true, action: 'created' };
        }
        if (updateWbWith) {
          await updateWbWith(bookName, list => [...list, newModernEntry]);
          return { ok: true, action: 'created' };
        }
      }
    }

    // 兼容旧版酒馆助手 Lorebook API
    const getLegacy = getTavernApi('getLorebookEntries');
    const setLegacy = getTavernApi('setLorebookEntries');
    const replaceLegacy = getTavernApi('replaceLorebookEntries');
    const createLegacy = getTavernApi('createLorebookEntries');
    if (getLegacy && (setLegacy || replaceLegacy || createLegacy)) {
      const entries = (await getLegacy(bookName)) || [];
      const existing = entries.find(matchFn);
      if (existing) {
        const mergedKeys = mergeKeys(existing);
        const nextContent = appendContent ? `${existing.content || ''}\n${appendContent}` : content;
        existing.comment = title;
        existing.keys = mergedKeys;
        existing.content = nextContent;
        existing.enabled = true;
        existing.disable = false;
        existing.type = 'selective';
        existing.constant = false;
        existing.selective = true;
        if (existing.strategy && typeof existing.strategy === 'object') {
          existing.strategy = { ...existing.strategy, type: 'selective', keys: mergedKeys };
        }
        if (typeof existing.probability !== 'number' || existing.probability <= 0) existing.probability = 100;
        if (setLegacy) await setLegacy(bookName, [existing]);
        else if (replaceLegacy) await replaceLegacy(bookName, entries);
        else return { ok: false, msg: '当前酒馆助手版本不支持更新世界书条目' };
        return { ok: true, action: 'updated' };
      }
      if (createLegacy) {
        await createLegacy(bookName, [{
          comment: title,
          keys: cleanKeys,
          content,
          enabled: true,
          disable: false,
          type: 'selective',
          constant: false,
          selective: true,
          position,
          order,
          probability: 100,
        }]);
        return { ok: true, action: 'created' };
      }
    }

    return { ok: false, msg: '当前酒馆助手版本不支持写入世界书条目' };
  }

  async function deleteMatchingLorebookEntries(bookName, predicateFn) {
    const entries = await readLorebookEntries(bookName);
    const toDelete = entries.filter(predicateFn);
    if (!toDelete.length) return { ok: true, count: 0 };

    const deleteWb = getTavernApi('deleteWorldbookEntries');
    const updateWbWith = getTavernApi('updateWorldbookWith');
    const replaceWb = getTavernApi('replaceWorldbook');
    const deleteLegacy = getTavernApi('deleteLorebookEntries');
    const replaceLegacy = getTavernApi('replaceLorebookEntries');
    const setLegacy = getTavernApi('setLorebookEntries');

    if (deleteWb) {
      await deleteWb(bookName, predicateFn);
      return { ok: true, count: toDelete.length };
    }
    if (updateWbWith) {
      await updateWbWith(bookName, list => list.filter(e => !predicateFn(e)));
      return { ok: true, count: toDelete.length };
    }
    if (replaceWb) {
      await replaceWb(bookName, entries.filter(e => !predicateFn(e)));
      return { ok: true, count: toDelete.length };
    }
    const uids = toDelete.map(e => e.uid).filter(u => u !== undefined && u !== null);
    if (deleteLegacy && uids.length) {
      await deleteLegacy(bookName, uids);
      return { ok: true, count: toDelete.length };
    }
    if (replaceLegacy) {
      await replaceLegacy(bookName, entries.filter(e => !predicateFn(e)));
      return { ok: true, count: toDelete.length };
    }
    if (setLegacy) {
      toDelete.forEach(e => { e.enabled = false; e.disable = true; });
      await setLegacy(bookName, toDelete);
      return { ok: true, count: toDelete.length };
    }
    return { ok: false, count: 0, msg: '当前酒馆助手版本不支持删除世界书条目' };
  }

  async function getChatArchiveLorebookTarget() {
    const getChatWb = getTavernApi('getChatWorldbookName');
    if (getChatWb) {
      try {
        const chatWb = await getChatWb('current');
        if (chatWb) return { bookName: chatWb, isChatScoped: true };
      } catch {}
    }
    const primary = await getPrimaryLorebookName();
    return { bookName: primary, isChatScoped: false };
  }

  const CHAT_ARCHIVE_INJECT_ID = 'st_android_phone_chat_archive_v1';
  const MAX_CHAT_ARCHIVE_ENTRIES = 80;
  const MAX_CHAT_ARCHIVE_INJECT_CHARS = 4500;

  function clearChatArchivePromptInjection() {
    try {
      const uninjectFn = getTavernApi('uninjectPrompts');
      if (typeof uninjectFn === 'function') uninjectFn([CHAT_ARCHIVE_INJECT_ID]);
    } catch {}
    try {
      const ctx = getStContextSafe();
      if (ctx && typeof ctx.setExtensionPrompt === 'function') {
        ctx.setExtensionPrompt(CHAT_ARCHIVE_INJECT_ID, '', 1, 2, false, 0);
      }
    } catch {}
  }

  function getRecentChatTextForArchiveMatch(floors = 4) {
    try {
      const ctx = getStContextSafe();
      const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
      if (chat.length) {
        return chat.slice(-floors).map(m => String(m?.mes || '')).join('\n');
      }
    } catch {}
    return '';
  }

  function syncChatArchivePromptInjection() {
    try {
      const list = Array.isArray(state.chatArchiveEntries) ? state.chatArchiveEntries : [];
      if (!state.config?.autoSaveLorebook || !list.length) {
        clearChatArchivePromptInjection();
        return;
      }
      const scanText = getRecentChatTextForArchiveMatch(4).toLowerCase();
      const recentKeepStart = Math.max(0, list.length - 2);
      const picked = [];
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        if (!entry || !entry.content) continue;
        const isRecent = i >= recentKeepStart;
        let hit = false;
        if (scanText) {
          const keys = Array.isArray(entry.keys) ? entry.keys : [];
          const members = Array.isArray(entry.members) ? entry.members : [];
          const terms = [...keys, ...members, entry.sessionTitle || ''];
          for (const rawTerm of terms) {
            const term = String(rawTerm || '').trim().toLowerCase();
            if (term.length >= 2 && scanText.includes(term)) {
              hit = true;
              break;
            }
          }
        }
        if (isRecent || hit) picked.push({ entry, idx: i, hit, isRecent });
      }
      if (!picked.length) {
        clearChatArchivePromptInjection();
        return;
      }
      // 超出字数预算时优先保留最新与命中的归档，最终按时间正序输出
      const selected = [];
      let usedChars = 0;
      for (let i = picked.length - 1; i >= 0; i--) {
        const item = picked[i];
        const body = String(item.entry.content || '').trim();
        if (!body) continue;
        if (selected.length > 0 && usedChars + body.length + 8 > MAX_CHAT_ARCHIVE_INJECT_CHARS) continue;
        selected.push(item);
        usedChars += body.length + 8;
      }
      selected.sort((a, b) => a.idx - b.idx);
      const promptBlock = [
        '<wechat_memory_archive>',
        '以下是当前存档中主角与角色们在手机微信里的历史聊天归档（仅供主剧情记忆参考，请自然衔接，勿复读格式标签）：',
        '',
        selected.map(x => String(x.entry.content || '').trim()).join('\n\n---\n\n'),
        '</wechat_memory_archive>',
      ].join('\n');

      const injectFn = getTavernApi('injectPrompts');
      if (typeof injectFn === 'function') {
        try {
          const uninjectFn = getTavernApi('uninjectPrompts');
          if (typeof uninjectFn === 'function') uninjectFn([CHAT_ARCHIVE_INJECT_ID]);
        } catch {}
        injectFn([{
          id: CHAT_ARCHIVE_INJECT_ID,
          position: 'in_chat',
          depth: 2,
          role: 'system',
          content: promptBlock,
          should_scan: false,
        }]);
        return;
      }
      const ctx = getStContextSafe();
      if (ctx && typeof ctx.setExtensionPrompt === 'function') {
        ctx.setExtensionPrompt(CHAT_ARCHIVE_INJECT_ID, promptBlock, 1, 2, false, 0);
      }
    } catch (e) {
      console.warn('[AndroidPhone] 同步微信归档提示词注入失败:', e);
    }
  }

  async function saveChatToLorebook(session, transcriptLine) {
    try {
      const sessionTitle = typeof session === 'string' ? session : session.name;
      const members = typeof session === 'object' && Array.isArray(session.members) ? session.members : [sessionTitle];
      const entryTitle = buildChatMemoryTitle(sessionTitle);
      const parsed = parseGameTime();
      const world = state.statData?.世界 || {};
      const dateStr = `${parsed.year}年${parsed.month}月${parsed.day}日`;
      const autoKeys = extractKeywords(transcriptLine, [
        sessionTitle, ...members, dateStr, `${parsed.month}月${parsed.day}日`, world.当前地点 || '', '聊天记录', '微信',
      ]).slice(0, 16);

      const cleanTranscript = sanitizePromptText(transcriptLine);
      const header = [
        `# ${entryTitle}`,
        `时间：${world.当前时间 || `${dateStr} ${parsed.timeStr}`}`,
        `地点：${world.当前地点 || '未知'}`,
        `参与人：我、${members.join('、')}`,
        '',
        cleanTranscript,
      ].join('\n');

      if (!Array.isArray(state.chatArchiveEntries)) state.chatArchiveEntries = [];
      const existIdx = state.chatArchiveEntries.findIndex(e => e && e.title === entryTitle);
      let action = 'created';
      if (existIdx >= 0) {
        const prev = state.chatArchiveEntries[existIdx];
        const mergedKeys = Array.from(new Set([...(Array.isArray(prev.keys) ? prev.keys : []), ...autoKeys])).slice(0, 20);
        const mergedContent = prev.content && !prev.content.includes(cleanTranscript)
          ? `${prev.content}\n${cleanTranscript}`
          : (prev.content || header);
        state.chatArchiveEntries[existIdx] = {
          ...prev,
          sessionTitle,
          members,
          keys: mergedKeys,
          content: mergedContent,
          updatedAt: Date.now(),
        };
        action = 'updated';
      } else {
        state.chatArchiveEntries.push({
          title: entryTitle,
          sessionTitle,
          members,
          keys: autoKeys,
          content: header,
          updatedAt: Date.now(),
        });
        if (state.chatArchiveEntries.length > MAX_CHAT_ARCHIVE_ENTRIES) {
          state.chatArchiveEntries = state.chatArchiveEntries.slice(-MAX_CHAT_ARCHIVE_ENTRIES);
        }
      }

      syncPhoneToChatMetadata();
      syncChatArchivePromptInjection();
      return {
        ok: true,
        title: entryTitle,
        msg: action === 'updated' ? `已随存档更新并注入主AI「${entryTitle}」` : `已随存档保存并注入主AI「${entryTitle}」`,
      };
    } catch (e) {
      return { ok: false, msg: '归档微信记忆异常: ' + e.message };
    }
  }

  function isArchivedChatLorebookEntry(entry) {
    const title = getLoreEntryTitle(entry);
    if (!title) return false;
    const suffix = String(state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    if (title === suffix || title === '聊天记录') return true;
    if (/^\d{4}年\d{1,2}月\d{1,2}日\d{1,2}点\d{1,2}分的.+（.+）$/.test(title)) return true;
    return title.includes(`分的${suffix}（`) || title.includes('分的聊天记录（');
  }

  async function clearArchivedChatLorebookEntries({ onlyIfChatScoped = false } = {}) {
    try {
      const clearedArchiveCount = Array.isArray(state.chatArchiveEntries) ? state.chatArchiveEntries.length : 0;
      state.chatArchiveEntries = [];
      clearChatArchivePromptInjection();
      syncPhoneToChatMetadata();

      // 兼容清理：若当前绑定了独立聊天世界书且存有旧版世界书归档条目，也一并清理（不碰共享主世界书）
      let wbCleared = 0;
      try {
        const target = await getChatArchiveLorebookTarget();
        if (target.bookName && (!onlyIfChatScoped || target.isChatScoped)) {
          const res = await deleteMatchingLorebookEntries(target.bookName, isArchivedChatLorebookEntry);
          if (res?.ok && res.count) {
            wbCleared = res.count;
            invalidateLorebookCache();
          }
        }
      } catch {}

      const total = clearedArchiveCount + wbCleared;
      if (!total) return { ok: true, count: 0, msg: '当前存档暂无已归档的微信记忆' };
      return { ok: true, count: total, msg: `已清理 ${total} 条微信记忆归档` };
    } catch (e) {
      return { ok: false, count: 0, msg: '清理微信记忆归档异常: ' + e.message };
    }
  }

  async function recoverChatsFromLorebook({ mergeExisting = false } = {}) {
    try {
      const bookNames = new Set();
      const target = await getChatArchiveLorebookTarget();
      if (target.bookName) bookNames.add(target.bookName);
      const primaryBook = await getPrimaryLorebookName();
      if (primaryBook) bookNames.add(primaryBook);
      if (!bookNames.size) return { ok: false, sessions: 0, messages: 0, msg: '当前角色卡未绑定主世界书' };
      const entries = [];
      for (const bn of bookNames) {
        const list = await readLorebookEntries(bn);
        if (Array.isArray(list)) entries.push(...list);
      }
      const chatEntries = entries
        .filter(isArchivedChatLorebookEntry)
        .map(e => {
          const title = getLoreEntryTitle(e);
          const tm = title.match(/(\d{4})年(\d{1,2})月(\d{1,2})日(\d{1,2})点(\d{1,2})分的.+?[（(](.+?)[）)]/);
          const sortKey = tm
            ? Number(tm[1]) * 1e8 + Number(tm[2]) * 1e6 + Number(tm[3]) * 1e4 + Number(tm[4]) * 100 + Number(tm[5])
            : 0;
          const timeStr = tm ? `${String(tm[4]).padStart(2, '0')}:${String(tm[5]).padStart(2, '0')}` : '12:00';
          const sessionTitle = tm ? tm[6].trim() : '';
          return { entry: e, title, sortKey, timeStr, sessionTitle };
        })
        .sort((a, b) => a.sortKey - b.sortKey);

      if (!chatEntries.length) return { ok: true, sessions: 0, messages: 0, msg: '世界书中暂无历史聊天记录条目' };

      if (!state.chatData || !Array.isArray(state.chatData.contacts)) state.chatData = cloneDefaultChats();
      let restoredSessions = 0;
      let restoredMsgs = 0;

      for (const item of chatEntries) {
        const raw = String(item.entry.content || '').trim();
        if (!raw) continue;
        const lines = raw.split(/\r?\n/);
        let participants = [];
        const msgLines = [];
        for (const line of lines) {
          const t = line.trim();
          if (!t || t.startsWith('# ')) continue;
          if (/^(时间|地点)[:：]/.test(t)) continue;
          const pm = t.match(/^参与人[:：]\s*(.+)$/);
          if (pm) {
            participants = pm[1].split(/[、,，\s]+/).map(s => s.trim()).filter(s => s && s !== '我');
            continue;
          }
          const mm = t.match(/^([^:：]{1,18})[:：]\s*(.+)$/);
          if (mm) {
            msgLines.push({ sender: mm[1].trim(), content: mm[2].trim() });
          }
        }
        if (!msgLines.length) continue;

        const isGroup = participants.length >= 2 || (item.sessionTitle && !FIXED_CHAR_NAMES.includes(item.sessionTitle) && participants.length > 1);
        const sName = item.sessionTitle || participants[0] || '未知联系人';
        let sess = state.chatData.contacts.find(c =>
          isGroup ? (c.type === 'group' && c.name === sName) : (c.type === 'single' && c.name === sName)
        );
        if (!sess) {
          sess = {
            id: isGroup ? ('grp_rec_' + sName) : ('char_' + sName),
            type: isGroup ? 'group' : 'single',
            name: sName,
            members: participants.length ? participants : [sName],
            bio: isGroup ? '群聊' : '学园角色',
            messages: [],
            unread: 0,
            hiddenInChatList: false,
          };
          state.chatData.contacts.push(sess);
          restoredSessions++;
        } else {
          sess.hiddenInChatList = false;
          if (!mergeExisting && sess.messages.length > 0) {
            // 若只在空会话恢复或合并去重
          }
        }

        const existingFingerprints = new Set(sess.messages.map(m => `${m.sender}||${m.text}`));
        for (const ml of msgLines) {
          const isMe = ml.sender === '我';
          const stkMatch = ml.content.match(/^\[表情[:：]\s*([^\]]+)\]$/);
          const voiceMatch = ml.content.match(/^\[语音\s*(\d{1,2})["”'秒]?\]\s*(.+)$/) || ml.content.match(/^\[语音[:：]\s*(\d{1,2})\s*[|｜/]\s*(.+)\]$/);
          let msgObj = null;
          if (stkMatch) {
            const note = stkMatch[1].trim();
            const stk = findStickerByNote(note);
            msgObj = stk
              ? { sender: isMe ? '我' : ml.sender, isMe, type: 'sticker', text: `[表情:${stk.note}]`, stickerId: stk.id, stickerUrl: String(stk.url || '').startsWith('data:') ? '' : stk.url, stickerNote: stk.note, time: item.timeStr }
              : { sender: isMe ? '我' : ml.sender, isMe, type: 'text', text: `[表情:${note}]`, time: item.timeStr };
          } else if (voiceMatch) {
            const dur = Math.max(1, Math.min(60, Number(voiceMatch[1]) || 4));
            const trans = voiceMatch[2].trim();
            msgObj = { sender: isMe ? '我' : ml.sender, isMe, type: 'voice', text: `[语音 ${dur}"] ${trans}`, duration: dur, transcript: trans, played: true, expanded: false, time: item.timeStr };
          } else {
            msgObj = { sender: isMe ? '我' : ml.sender, isMe, type: 'text', text: ml.content, time: item.timeStr };
          }
          const fp = `${msgObj.sender}||${msgObj.text}`;
          if (!existingFingerprints.has(fp)) {
            sess.messages.push(msgObj);
            existingFingerprints.add(fp);
            restoredMsgs++;
          }
        }
      }

      if (restoredMsgs > 0) {
        ensureDynamicContacts();
        saveChatData();
      }
      return { ok: true, sessions: restoredSessions, messages: restoredMsgs, msg: restoredMsgs > 0 ? `已从世界书找回 ${restoredMsgs} 条历史微信消息` : '当前微信记录已是最新，无需重复导入' };
    } catch (e) {
      return { ok: false, sessions: 0, messages: 0, msg: '从世界书恢复微信记录失败：' + e.message };
    }
  }

  async function syncSaveScopedState(forceResetCurrent = false) {
    invalidateLorebookCache();
    if (phonePersistTimer) {
      clearTimeout(phonePersistTimer);
      phonePersistTimer = null;
    }
    try {
      const freshSd = getStatData();
      if (freshSd) state.statData = freshSd;
    } catch {}
    const saveKey = getCurrentSaveKey();
    const msgCount = getCurrentChatMessageCount();

    state.currentSaveKey = saveKey;
    state.dnComposeOpen = false;
    state.dnPromptOpen = false;
    state.dnExpandedPostId = null;
    state.wishOverlay = null;
    state.wishSheet = null;
    state.questsPromptOpen = false;
    state.wxPromptOpen = false;
    state.snoopLoading = false;
    state.snoopToast = '';
    state.profileSelectedBagKey = null;
    EXT_APPS.wish?.stopWishMeteor?.();
    state.proactiveInitialized = false;
    state.proactiveTurnGap = 0;

    if (forceResetCurrent) {
      state.chatData = cloneDefaultChats();
      state.chatArchiveEntries = [];
      clearChatArchivePromptInjection();
      state.weiboData = cloneDefaultWeibo();
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboCommentTarget = null;
      state.weiboComposeOpen = false;
      state.selectedChar = null;
      state.snoopData = {};
      state.snoopCharName = '';
      state.momentsData = null;
      state.shrineState = defaultShrineState();
      state.shrineIntroOverlay = false;
      state.snowgateData = null;
      state.gamehallSave = null;
      state.gamehall = null;
      ensureDynamicContacts();
      syncPhoneToChatMetadata(true);
      const res = await clearArchivedChatLorebookEntries({ onlyIfChatScoped: false });
      await removeAllVisitorsFromMvuVariables();
      await syncAllVisitorsLorebookForCurrentSave(true);
      await syncShrineLorebookForCurrentSave(true);
      return res;
    }

    // 优先直接读取当前酒馆 .jsonl 存档自带的手机数据（无数据时才兜底迁移旧版浏览器缓存）
    const bestBackup = await loadBestPhoneBackupAsync(saveKey);

    state.profileSkillUsage = bestBackup?.profileSkillUsage && typeof bestBackup.profileSkillUsage === 'object' ? bestBackup.profileSkillUsage : {};
    state.jobsData = bestBackup?.jobsData || null;
    state.darknetData = bestBackup?.darknetData || null;
    state.wishData = bestBackup?.wishData || null;
    syncWishAiBooksToCatalog();
    state.questsData = bestBackup?.questsData || null;
    state.snoopData = bestBackup?.snoopData && typeof bestBackup.snoopData === 'object' ? bestBackup.snoopData : {};
    state.momentsData = bestBackup?.momentsData && typeof bestBackup.momentsData === 'object' ? bestBackup.momentsData : null;
    state.shrineState = Object.assign(defaultShrineState(), bestBackup?.shrineState && typeof bestBackup.shrineState === 'object' ? bestBackup.shrineState : {});
    state.snowgateData = bestBackup?.snowgateData && typeof bestBackup.snowgateData === 'object' ? bestBackup.snowgateData : null;
    state.gamehallSave = bestBackup?.gamehallSave && typeof bestBackup.gamehallSave === 'object' ? bestBackup.gamehallSave : null;
    state.gamehall = null;
    state.shrineIntroOverlay = false;

    if (bestBackup && bestBackup.chatData) {
      state.chatData = bestBackup.chatData;
      state.chatArchiveEntries = Array.isArray(bestBackup.chatArchiveEntries) ? bestBackup.chatArchiveEntries : [];
      state.weiboData = bestBackup.weiboData || cloneDefaultWeibo();
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboCommentTarget = null;
      state.weiboComposeOpen = false;
      state.selectedChar = null;
      state.snoopCharName = '';
      ensureDynamicContacts();
      // 若存档已推进过（msgCount > 2）但微信里一条消息都没有，自动尝试从主世界书历史聊天条目无损找回！
      if (countBagChatMessages({ chatData: state.chatData }) === 0 && msgCount > 2) {
        await recoverChatsFromLorebook({ mergeExisting: true });
      }
      syncChatArchivePromptInjection();
      syncPhoneToChatMetadata(true);
      await syncAllVisitorsLorebookForCurrentSave(false);
      await syncShrineLorebookForCurrentSave(false);
      return { ok: true, count: 0, msg: '已加载并同步当前存档的微信与微博记录' };
    }

    // 完全未见过的新存档
    const isBrandNewChat = msgCount >= 0 && msgCount <= 2;
    state.chatData = cloneDefaultChats();
    state.chatArchiveEntries = [];
    clearChatArchivePromptInjection();
    state.weiboData = cloneDefaultWeibo();
    state.activeChatId = null;
    state.chatSettingsOpen = false;
    state.chatMenuOpen = false;
    state.chatStickerOpen = false;
    state.weiboCommentTarget = null;
    state.weiboComposeOpen = false;
    state.selectedChar = null;
    state.momentsData = null;
    state.shrineState = defaultShrineState();
    state.shrineIntroOverlay = false;
    state.snowgateData = null;
    state.gamehallSave = null;
    state.gamehall = null;
    ensureDynamicContacts();

    if (isBrandNewChat) {
      await clearArchivedChatLorebookEntries({ onlyIfChatScoped: true });
      await removeAllVisitorsFromMvuVariables();
      await syncAllVisitorsLorebookForCurrentSave(true);
      await syncShrineLorebookForCurrentSave(true);
      syncChatArchivePromptInjection();
      syncPhoneToChatMetadata(true);
    } else {
      // 老存档首次升级或本地缓存丢失：自动从世界书把历史聊天记录全部逆向复活！
      await recoverChatsFromLorebook({ mergeExisting: true });
      await syncAllVisitorsLorebookForCurrentSave(false);
      await syncShrineLorebookForCurrentSave(false);
      syncChatArchivePromptInjection();
      if (saveKey !== 'default' || msgCount > 0) {
        syncPhoneToChatMetadata(true);
      }
    }
    return { ok: true, count: 0, msg: '已完成当前存档微信与微博初始化' };
  }

  // ==================== 5. 酒馆预设读取与副 API 通信层 ====================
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
      if (!entries.length) {
        const ctx = parentWin.SillyTavern?.getContext?.();
        const oaiPrompts = ctx?.chatCompletionSettings?.prompts;
        if (Array.isArray(oaiPrompts) && oaiPrompts.length) {
          entries = normalizePresetPrompts({ prompts: oaiPrompts });
          sourceLabel = '酒馆当前激活预设 (ChatCompletion)';
        }
      }
    } catch (e) {
      state.presetLoadStatus = `读取预设失败：${e.message}`;
      return;
    }

    state.presetNames = Array.from(new Set(names));
    state.presetEntries = entries;
    if (entries.length) {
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
    if (!state.presetEntries.length) await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
    if (!state.presetEntries.length) return [];
    const selectedSet = new Set(state.config.selectedPresetPromptIds || []);
    const chosen = selectedSet.size
      ? state.presetEntries.filter(e => selectedSet.has(e.id))
      : state.presetEntries.filter(e => e.enabled);
    return chosen.map(e => ({ role: e.role, content: sanitizePromptText(e.content) })).filter(m => m.content);
  }

  function getTavernRequestHeaders() {
    try {
      const ctx = parentWin.SillyTavern?.getContext?.() || window.SillyTavern?.getContext?.();
      if (ctx && typeof ctx.getRequestHeaders === 'function') {
        return Object.assign({ 'Content-Type': 'application/json' }, ctx.getRequestHeaders());
      }
    } catch {}
    try {
      if (typeof parentWin.getRequestHeaders === 'function') {
        return Object.assign({ 'Content-Type': 'application/json' }, parentWin.getRequestHeaders());
      }
    } catch {}
    return { 'Content-Type': 'application/json' };
  }

  function parseModelListPayload(data) {
    let list = [];
    if (Array.isArray(data?.data)) list = data.data.map(m => String(m?.id || m?.name || '').trim());
    else if (Array.isArray(data?.models)) list = data.models.map(m => String(m?.id || m?.name || '').replace(/^models\//, '').trim());
    else if (Array.isArray(data)) list = data.map(m => (typeof m === 'string' ? m.trim() : String(m?.id || m?.name || '').trim()));
    return Array.from(new Set(list.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }

  async function fetchSubApiModels(baseUrlInput, apiKeyInput) {
    const rawUrl = String(baseUrlInput || '').trim();
    const rawKey = String(apiKeyInput || '').trim();
    if (!rawUrl) {
      state.modelFetchStatus = '请先填写副 API 接口地址';
      render();
      return;
    }
    state.modelFetchStatus = '正在经酒馆后端读取模型列表...';
    render();
    const cleanBase = rawUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '').replace(/\/models$/i, '');
    let stErr = '';

    // 1. 优先经过酒馆服务端转发读取模型列表，规避浏览器跨域 (CORS)
    try {
      const stResp = await parentWin.fetch('/api/backends/chat-completions/status', {
        method: 'POST',
        headers: getTavernRequestHeaders(),
        body: JSON.stringify({
          chat_completion_source: 'custom',
          custom_url: cleanBase,
          reverse_proxy: cleanBase,
          api_key_custom: rawKey,
          proxy_password: rawKey,
          custom_model_id: state.config.model || '',
        }),
      });
      if (stResp.ok) {
        const data = await stResp.json().catch(() => null);
        const unique = parseModelListPayload(data);
        if (unique.length) {
          state.fetchedModels = unique;
          if (!state.config.model) state.config.model = unique[0];
          state.modelFetchStatus = `已通过酒馆读取 ${unique.length} 个模型，可在下方下拉框选择`;
          render();
          return;
        }
      } else {
        stErr = `酒馆转发 HTTP ${stResp.status}`;
      }
    } catch (e) {
      stErr = e?.message || '酒馆转发失败';
    }

    // 2. 回退直接请求 /models
    try {
      const modelsUrl = cleanBase + '/models';
      const headers = rawKey ? { Authorization: `Bearer ${rawKey}` } : {};
      const resp = await fetch(modelsUrl, { method: 'GET', headers });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status} ${errText.slice(0, 100)}`);
      }
      const data = await resp.json();
      const unique = parseModelListPayload(data);
      if (!unique.length) throw new Error('接口未返回可用模型列表');
      state.fetchedModels = unique;
      if (!state.config.model) state.config.model = unique[0];
      state.modelFetchStatus = `已读取 ${unique.length} 个模型，可在下方下拉框选择`;
    } catch (e) {
      state.modelFetchStatus = `读取失败：${e.message}${stErr ? `（${stErr}）` : ''}`;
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

  function extractSubApiCompletion(data, allowTool) {
    if (!data || typeof data !== 'object') return null;
    const msg = data?.choices?.[0]?.message;
    if (allowTool && msg) {
      const argsStr = msg?.tool_calls?.[0]?.function?.arguments || msg?.function_call?.arguments;
      if (argsStr) {
        const parsedArgs = typeof argsStr === 'string' ? tryParseJsonSafe(argsStr) : argsStr;
        if (parsedArgs && typeof parsedArgs === 'object') return { __toolArgs: parsedArgs };
      }
    }
    const rawContent = msg?.content ?? data?.choices?.[0]?.text ?? data?.content ?? '';
    const text = stripAiNoise(typeof rawContent === 'string' ? rawContent : '');
    return text || null;
  }

  const SUB_API_TIMEOUT_MS = 60000;
  async function fetchWithTimeout(fetchFn, url, options = {}, timeoutMs = SUB_API_TIMEOUT_MS) {
    if (typeof AbortController === 'undefined') {
      return fetchFn(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetchFn(url, Object.assign({}, options, { signal: ctrl.signal }));
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error(`请求超时（>${Math.round(timeoutMs / 1000)}秒），请检查网络或代理接口`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function isFatalApiHttpStatus(status) {
    return status === 401 || status === 402 || status === 403 || status === 429;
  }

  async function callSubApi(systemPrompt, userPrompt, toolSpec = null, usePreset = false, scene = 'chat') {
    const cfg = state.config || {};
    const { apiBaseUrl, apiKey, model: chatModel, genModel, forumModel, questModel, temperature, useToolCalling, customSystemPrompt } = cfg;
    const chatRoute = cfg.chatRoute === 'tavern' ? 'tavern' : 'sub';
    const forumRoute = cfg.forumRoute || 'same';
    const questRoute = cfg.questRoute || 'same';

    let useTavernMain = false;
    let model = chatModel;
    if (scene === 'forum') {
      if (forumRoute === 'tavern') useTavernMain = true;
      else if (forumRoute === 'sub') model = String(forumModel || genModel || chatModel || '').trim();
      else {
        useTavernMain = chatRoute === 'tavern';
        model = String(forumModel || genModel || chatModel || '').trim();
      }
    } else if (scene === 'quest' || scene === 'gen') {
      if (questRoute === 'tavern') useTavernMain = true;
      else if (questRoute === 'sub') model = String(questModel || genModel || chatModel || '').trim();
      else {
        useTavernMain = chatRoute === 'tavern';
        model = String(questModel || genModel || chatModel || '').trim();
      }
    } else {
      useTavernMain = chatRoute === 'tavern';
      model = String(chatModel || '').trim();
    }

    const finalSystem = customSystemPrompt && customSystemPrompt.trim()
      ? `${systemPrompt}\n\n${customSystemPrompt.trim()}`
      : systemPrompt;
    const presetMsgs = usePreset ? await buildSelectedPresetMessages() : [];
    const messages = [
      ...presetMsgs,
      { role: 'system', content: sanitizePromptText(finalSystem) },
      { role: 'user', content: sanitizePromptText(userPrompt) },
    ];
    const tempVal = Number(temperature) || 0.85;

    if (!useTavernMain && apiBaseUrl && apiKey && model) {
      const cleanBase = apiBaseUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
      const stBasePayload = {
        chat_completion_source: 'custom',
        custom_url: cleanBase,
        reverse_proxy: cleanBase,
        api_key_custom: apiKey,
        proxy_password: apiKey,
        model,
        temperature: tempVal,
        stream: false,
        messages,
      };
      let stProxyErr = '';

      // 方案 1（首选）：通过酒馆后端 /api/backends/chat-completions/generate 转发
      try {
        const stHeaders = getTavernRequestHeaders();
        if (useToolCalling && toolSpec) {
          try {
            const stToolResp = await fetchWithTimeout(parentWin.fetch.bind(parentWin), '/api/backends/chat-completions/generate', {
              method: 'POST',
              headers: stHeaders,
              body: JSON.stringify(Object.assign({}, stBasePayload, {
                tools: [{ type: 'function', function: toolSpec }],
                tool_choice: { type: 'function', function: { name: toolSpec.name } },
              })),
            });
            if (stToolResp.ok) {
              const parsed = extractSubApiCompletion(await stToolResp.json().catch(() => null), true);
              if (parsed) return parsed;
            } else if (isFatalApiHttpStatus(stToolResp.status)) {
              const errTxt = await stToolResp.text().catch(() => '');
              throw Object.assign(new Error(`副API HTTP ${stToolResp.status}（鉴权/额度/限流错误）: ${errTxt.slice(0, 140)}`), { fatal: true });
            }
          } catch (toolErr) {
            if (toolErr?.fatal) throw toolErr;
            console.warn('[AndroidPhone] 酒馆转发工具调用回退普通模式:', toolErr);
          }
        }

        const stResp = await fetchWithTimeout(parentWin.fetch.bind(parentWin), '/api/backends/chat-completions/generate', {
          method: 'POST',
          headers: stHeaders,
          body: JSON.stringify(stBasePayload),
        });
        if (stResp.ok) {
          const parsed = extractSubApiCompletion(await stResp.json().catch(() => null), false);
          if (parsed) return parsed;
          stProxyErr = '酒馆转发返回空内容';
        } else {
          const errTxt = await stResp.text().catch(() => '');
          if (isFatalApiHttpStatus(stResp.status)) {
            throw Object.assign(new Error(`副API HTTP ${stResp.status}（鉴权/额度/限流错误）: ${errTxt.slice(0, 140)}`), { fatal: true });
          }
          stProxyErr = `酒馆转发 HTTP ${stResp.status}: ${errTxt.slice(0, 120)}`;
        }
      } catch (err) {
        if (err?.fatal) throw err;
        stProxyErr = err?.message || '酒馆后端转发异常';
        console.warn('[AndroidPhone] 酒馆后端转发失败，尝试回退:', err);
      }

      // 方案 2（次选）：通过酒馆助手 generateRaw 的 custom_api 通道发送
      if (typeof generateRaw === 'function') {
        try {
          const rawRes = await generateRaw({
            ordered_prompts: messages,
            custom_api: {
              apiurl: cleanBase,
              key: apiKey,
              model,
              source: 'openai',
              temperature: tempVal,
            },
          });
          const cleaned = stripAiNoise(rawRes);
          if (cleaned) return cleaned;
        } catch (err) {
          console.warn('[AndroidPhone] generateRaw custom_api 回退直连:', err);
        }
      }

      // 方案 3（兜底）：浏览器直连副 API
      const endpoint = cleanBase + '/chat/completions';
      const baseBody = { model, temperature: tempVal, messages };
      if (useToolCalling && toolSpec) {
        try {
          const resp = await fetchWithTimeout(fetch, endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify(Object.assign({}, baseBody, {
              tools: [{ type: 'function', function: toolSpec }],
              tool_choice: { type: 'function', function: { name: toolSpec.name } },
            })),
          });
          if (resp.ok) {
            const parsed = extractSubApiCompletion(await resp.json().catch(() => null), true);
            if (parsed) return parsed;
          } else if (isFatalApiHttpStatus(resp.status)) {
            const errText = await resp.text().catch(() => '');
            throw new Error(`副API HTTP ${resp.status}（鉴权/额度/限流错误）: ${errText.slice(0, 140)}`);
          }
        } catch (err) {
          if (err && /鉴权|额度|限流|超时/.test(err.message || '')) throw err;
        }
      }

      const resp = await fetchWithTimeout(fetch, endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(baseBody),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`副API HTTP ${resp.status}: ${errText.slice(0, 140)}${stProxyErr ? `（${stProxyErr}）` : ''}`);
      }
      const parsed = extractSubApiCompletion(await resp.json().catch(() => null), false);
      if (!parsed) throw new Error('副API 返回内容为空');
      return parsed;
    }

    if (typeof generateRaw === 'function') {
      const res = await generateRaw({ ordered_prompts: messages });
      return String(res || '').trim();
    }

    throw new Error('请先在「设置 → API与记忆」中填写副 API 地址、Key 与模型名');
  }

  // ==================== 6. 微信与微博核心业务逻辑 ====================
  function isCharWechatUnlocked(name) {
    const rec = getCharRecord(name);
    return Boolean(rec && rec.已加微信 === true);
  }

  async function setCharWechatFlagInMvu(name, val = true) {
    if (!name) return;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        const sd = data?.stat_data;
        if (sd && typeof sd === 'object') {
          if (sd[name] && typeof sd[name] === 'object') {
            sd[name].已加微信 = Boolean(val);
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          } else if (sd.其他角色 && sd.其他角色[name] && typeof sd.其他角色[name] === 'object') {
            sd.其他角色[name].已加微信 = Boolean(val);
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          }
        }
      }
    } catch {}
    const localRec = getCharRecord(name);
    if (localRec) localRec.已加微信 = Boolean(val);
  }

  function formatRichCharStateForSocial(name, fallbackBio = '普通联系人') {
    const rec = getCharRecord(name);
    if (!rec) return `- 【${name}】：${fallbackBio}`;
    const aff = Number(rec.好感度) || 0;
    const hyp = Number(rec.催眠度) || 0;
    const depth = Number(rec.催眠深度) || 0;
    const vig = Number(rec.警戒度) || 0;
    const shortH = normalizeShortHints(rec.短期暗示).map(h => `「${h.key}」:${h.content}${h.end ? `(至${h.end})` : ''}`).join('；');
    const permH = normalizePermHints(rec.永久暗示).map(h => `「${h.key}」:${h.content}`).join('；');
    const trace = String(rec.贴身痕迹 || '').trim();
    const rolePos = String(rec.对主角定位 || '').trim();
    const prefs = Array.isArray(rec.已开发偏好) ? rec.已开发偏好.map(x => String(x || '').trim()).filter(Boolean) : [];
    const lines = [
      `- 【${name}】${rolePos ? `对主角定位:「${rolePos}」 ｜ ` : ''}好感度:${aff}/100 ｜ 催眠度:${hyp}/100 ｜ 催眠深度:${depth}/150 ｜ 警戒度:${vig}/100`,
      `  当前状态:「${rec.当前状态 || '正常'}」 ｜ 神态:「${rec.脸部描写 || '自然'}」`,
      `  当前穿着:「${rec.当前穿着 || '日常着装'}」 ｜ 内衣状态:「${rec.内衣 || '未暴露'}」`,
      `  短期暗示:${shortH || '无'} ｜ 永久暗示:${permH || '无'}`,
    ];
    if (prefs.length) {
      lines.push(`  已开发偏好:${prefs.join('、')}`);
    }
    if (trace && trace !== '无') {
      lines.push(`  贴身痕迹:「${trace}」`);
    }
    return lines.join('\n');
  }

  function ensureDynamicContacts() {
    const allKnown = [...FIXED_CHAR_NAMES, ...getOtherCharNames()];
    let changed = false;
    for (const name of allKnown) {
      if (!isCharWechatUnlocked(name)) continue;
      const id = 'char_' + name;
      if (!state.chatData.contacts.some(c => c.type === 'single' && (c.id === id || c.name === name))) {
        state.chatData.contacts.push({
          id,
          type: 'single',
          name,
          members: [name],
          bio: FIXED_CHAR_NAMES.includes(name) ? '学园角色' : '剧情中登场的角色',
          messages: [],
          unread: 0,
          hiddenInChatList: false,
        });
        changed = true;
      }
    }
    if (changed) saveChatData();
  }

  async function saveStickersToStorage() {
    try {
      await idbSet('stickers', state.stickers);
      // 迁移成功后清理 localStorage 里的旧大体积表情副本，释放 5MB 配额给酒馆与聊天记录
      try { getBestStorage().removeItem(STORAGE_KEY_STICKERS); } catch {}
      return { ok: true, backend: 'IndexedDB' };
    } catch (idbErr) {
      try {
        getBestStorage().setItem(STORAGE_KEY_STICKERS, JSON.stringify(state.stickers));
        return { ok: true, backend: 'localStorage' };
      } catch (lsErr) {
        return { ok: false, error: lsErr?.message || idbErr?.message || '存储失败' };
      }
    }
  }

  async function hydrateStickersFromIdb() {
    const saved = await idbGet('stickers');
    if (Array.isArray(saved) && saved.length) {
      const merged = mergeDefaultStickers(saved);
      state.stickers = merged;
      if (merged.length !== saved.length) await saveStickersToStorage();
      if (state.isOpen) render();
      return;
    }
    state.stickers = mergeDefaultStickers(state.stickers);
    if (Array.isArray(state.stickers) && state.stickers.length) {
      await saveStickersToStorage();
      if (state.isOpen) render();
    }
  }

  // ==================== 自定义头像 IndexedDB 持久化（delta 增量表 + 自动迁移 localStorage） ====================
  function extractCustomAvatarDelta(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== 'object') return out;
    Object.keys(rawMap).forEach(k => {
      const val = String(rawMap[k] || '').trim();
      if (!val) return;
      if (DEFAULT_AVATARS[k] && (DEFAULT_AVATARS[k] === val || isStaleBuiltinRepoAvatarUrl(val))) return;
      out[k] = val;
    });
    return out;
  }

  let _customAvatarsMap = extractCustomAvatarDelta(loadJSON(STORAGE_KEY_AVATARS, {}));
  const _avatarsDirtyKeys = new Set();

  async function saveAvatarsToStorage() {
    try {
      await idbSet(IDB_KEY_AVATARS, _customAvatarsMap);
      try { getBestStorage().removeItem(STORAGE_KEY_AVATARS); } catch {}
      return { ok: true, backend: 'IndexedDB' };
    } catch (idbErr) {
      try {
        getBestStorage().setItem(STORAGE_KEY_AVATARS, JSON.stringify(_customAvatarsMap));
        return { ok: true, backend: 'localStorage' };
      } catch (lsErr) {
        console.warn('[st-phone] 保存自定义头像失败:', lsErr || idbErr);
        return { ok: false, error: lsErr?.message || idbErr?.message || '存储失败' };
      }
    }
  }

  function setCustomAvatar(name, url) {
    const k = String(name || '').trim();
    const u = String(url || '').trim();
    if (!k || !u) return false;
    _avatarsDirtyKeys.add(k);
    _customAvatarsMap[k] = u;
    state.avatars[k] = u;
    void saveAvatarsToStorage();
    return true;
  }

  function removeCustomAvatar(name, deleteDefault = false) {
    const k = String(name || '').trim();
    if (!k) return false;
    _avatarsDirtyKeys.add(k);
    delete _customAvatarsMap[k];
    if (deleteDefault) {
      delete DEFAULT_AVATARS[k];
      delete state.avatars[k];
    } else if (DEFAULT_AVATARS[k]) {
      state.avatars[k] = DEFAULT_AVATARS[k];
    } else {
      delete state.avatars[k];
    }
    void saveAvatarsToStorage();
    return true;
  }

  async function hydrateAvatarsFromIdb() {
    let hadLegacy = false;
    try {
      hadLegacy = getBestStorage().getItem(STORAGE_KEY_AVATARS) !== null;
    } catch {}
    const legacyDelta = extractCustomAvatarDelta(loadJSON(STORAGE_KEY_AVATARS, {}));
    const idbRaw = await idbGet(IDB_KEY_AVATARS);
    const idbDelta = extractCustomAvatarDelta(idbRaw);
    const prunedStaleIdb = Boolean(idbRaw && typeof idbRaw === 'object' && Object.keys(idbRaw).length !== Object.keys(idbDelta).length);

    const merged = Object.assign({}, legacyDelta, idbDelta);
    _avatarsDirtyKeys.forEach(k => {
      if (Object.prototype.hasOwnProperty.call(_customAvatarsMap, k)) {
        merged[k] = _customAvatarsMap[k];
      } else {
        delete merged[k];
      }
    });

    _customAvatarsMap = merged;
    Object.keys(merged).forEach(k => { state.avatars[k] = merged[k]; });

    if (hadLegacy || prunedStaleIdb) {
      await saveAvatarsToStorage();
    }
    if (Object.keys(merged).length > 0) {
      syncChatBubbleAvatars();
      if (state.isOpen) {
        if (state.activeApp === 'visitor' && EXT_APPS.visitor?.refreshView) {
          EXT_APPS.visitor.refreshView();
        } else {
          render();
        }
      }
    }
  }

  function findStickerByNote(noteQuery) {
    const q = String(noteQuery || '').trim();
    if (!q) return null;
    const active = getActiveStickers();
    const hitActive = active.find(s => s.note.trim() === q) || active.find(s => s.note.includes(q) || q.includes(s.note));
    if (hitActive) return hitActive;
    const allPool = [...(state.stickers || []), ...(DEFAULT_STICKERS || [])];
    return allPool.find(s => s && s.note && s.note.trim() === q) || allPool.find(s => s && s.note && (s.note.includes(q) || q.includes(s.note))) || null;
  }

  function resolveStickerUrl(msg) {
    if (!msg) return '';
    const allPool = [...(state.stickers || []), ...(DEFAULT_STICKERS || [])];
    if (msg.stickerId) {
      const byId = allPool.find(s => s && s.id === msg.stickerId);
      if (byId?.url) return byId.url;
    }
    if (msg.stickerNote) {
      const byNote = findStickerByNote(msg.stickerNote);
      if (byNote?.url) return byNote.url;
    }
    return msg.stickerUrl || '';
  }

  function collectWechatSenderNames(sender, extraNames = []) {
    const set = new Set(['对方', '你']);
    const addOne = n => {
      const s = String(n || '').trim();
      if (!s) return;
      getCharAliases(s).forEach(a => a && set.add(a));
      if (typeof findVisitorAliasesForName === 'function') {
        findVisitorAliasesForName(s).forEach(a => a && set.add(String(a).trim()));
      }
      if (typeof getWeiboHandle === 'function') {
        const h = getWeiboHandle(s);
        if (h && h !== s) set.add(h);
      }
    };
    addOne(sender);
    (extraNames || []).forEach(addOne);
    return Array.from(set).filter(Boolean).sort((a, b) => b.length - a.length);
  }

  function cleanWechatReplyText(rawText, sender, extraNames = []) {
    let text = String(rawText || '').trim();
    if (!text) return '';
    // 去掉项目符号/编号前缀（如 "- "、"1. "）
    text = text.replace(/^(?:[-•·]\s*|\d{1,2}[.、)]\s*)/, '').trim();
    const names = collectWechatSenderNames(sender, extraNames);
    if (names.length) {
      const escReg = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nameAlt = names.map(escReg).join('|');
      const prefixRe = new RegExp(`^[\\s"“「『【\\[]*(?:${nameAlt})(?:\\s*[（(][^）)\\n]{0,14}[）)])?[\\s"”」』】\\]]*\\s*[:：]\\s*`, 'i');
      for (let i = 0; i < 3; i++) {
        const next = text.replace(prefixRe, '').trim();
        if (next === text) break;
        text = next;
      }
    }
    // 仅当整句被一对中文/英文引号完整包裹时剥离外层引号
    const quotePairs = [['「', '」'], ['『', '』'], ['“', '”'], ['"', '"']];
    for (const [l, r] of quotePairs) {
      if (text.length >= 2 && text.startsWith(l) && text.endsWith(r)) {
        const inner = text.slice(1, -1);
        if (!inner.includes(l) && !inner.includes(r)) {
          text = inner.trim();
          break;
        }
      }
    }
    return text.trim();
  }

  function resolveWxSystemPrompt(isGroup, session) {
    const rawTpl = isGroup
      ? ((state.config.wxGroupPrompt && state.config.wxGroupPrompt.trim()) || DEFAULT_WX_GROUP_PROMPT)
      : ((state.config.wxSinglePrompt && state.config.wxSinglePrompt.trim()) || DEFAULT_WX_SINGLE_PROMPT);
    const membersStr = Array.isArray(session.members) ? session.members.join('、') : String(session.name || '');
    return rawTpl
      .replace(/\{\{\s*name\s*\}\}/gi, String(session.name || ''))
      .replace(/\{\{\s*members\s*\}\}/gi, membersStr);
  }

  function pushParsedReplyMessages(session, sender, rawText, timeStr, replyLines) {
    const extraNames = session?.type === 'single' ? [session.name, ...(session.members || [])] : [sender];
    const text = cleanWechatReplyText(rawText, sender, extraNames);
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
          const lightUrl = String(stk.url || '').startsWith('data:') ? '' : stk.url;
          session.messages.push({ sender, isMe: false, type: 'sticker', text: `[表情:${stk.note}]`, stickerId: stk.id, stickerUrl: lightUrl, stickerNote: stk.note, time: timeStr });
          replyLines.push(`${sender}: [表情:${stk.note}]`);
        } else {
          session.messages.push({ sender, isMe: false, type: 'text', text: `[表情:${payload}]`, time: timeStr });
          replyLines.push(`${sender}: [表情:${payload}]`);
        }
        pushedAny = true;
      } else if (kind === '语音') {
        const vm = payload.match(/^(\d{1,2})\s*[秒"”'sS]?\s*[|｜/]\s*(.+)$/);
        const transcript = (vm ? vm[2] : payload).trim();
        const duration = vm
          ? Math.max(1, Math.min(60, Number(vm[1]) || 4))
          : Math.max(2, Math.min(59, Math.round(transcript.length / 3.2)));
        if (transcript) {
          session.messages.push({
            sender, isMe: false, type: 'voice', text: `[语音 ${duration}"] ${transcript}`,
            duration, transcript, played: false, expanded: false, time: timeStr,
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

  function queueChatMessage(chatId, text, stickerObj = null) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    const cleanInput = stickerObj ? `[表情:${stickerObj.note}]` : String(text || '').trim();
    if (!session || !cleanInput) return;
    const parsed = parseGameTime();
    session.messages.push(
      stickerObj
        ? { sender: '我', isMe: true, type: 'sticker', text: cleanInput, stickerId: stickerObj.id, stickerUrl: String(stickerObj.url || '').startsWith('data:') ? '' : stickerObj.url, stickerNote: stickerObj.note, time: parsed.timeStr, unsynced: true }
        : { sender: '我', isMe: true, type: 'text', text: cleanInput, time: parsed.timeStr, unsynced: true }
    );
    state.chatStickerOpen = false;
    state.chatSyncStatus = '消息已发出，可继续输入或点击「AI回复」';
    saveChatData();
    render();
  }

  async function triggerAiReply(chatId) {
    const session = state.chatData.contacts.find(c => c.id === chatId);
    if (!session || state.chatSending) return;
    const reqSaveKey = state.currentSaveKey;
    const parsed = parseGameTime();
    const pendingUserMsgs = session.messages.filter(m => m.isMe && m.unsynced);
    const latestUserText = pendingUserMsgs.length
      ? pendingUserMsgs.map(m => m.text).join('\n')
      : (session.messages[session.messages.length - 1]?.text || '发起日常问候');

    state.chatSending = true;
    state.chatSyncStatus = '正在检索类脑纪要与记忆...';
    render();

    try {
      const floorsToRead = Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10));
      const rawStoryCtx = await getRecentStoryContext(floorsToRead, 3200);
      const storyCtx = sliceStoryKeepEnding(rawStoryCtx, 18000);
      const recentSnippet = session.messages.slice(-8).map(m => m.text).join(' ');
      const targetPersonaLimit = Math.max(session.members.length * 2, 6);
      const [brain, acu] = await Promise.all([
        retrieveBrainMemories({
          members: session.members,
          queryText: `${session.members.join(' ')} ${latestUserText} ${recentSnippet}`,
          maxPersona: targetPersonaLimit,
          maxMemories: 6,
          strictMembers: true,
        }),
        retrieveAcuSummaries({
          members: session.members,
          queryText: `${session.members.join(' ')} ${latestUserText} ${recentSnippet}`,
          storySnippet: storyCtx.slice(-1500),
        }),
      ]);
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;

      state.chatSyncStatus = acu.codes.length ? `已调取纪要 [${acu.codes.join(', ')}]，对方正在输入...` : '对方正在输入...';
      render();

      const memberStates = session.members
        .map(name => formatRichCharStateForSocial(name, session.bio))
        .join('\n');

      const isGroup = session.type === 'group';
      // 单聊历史明确区分 [用户] 与 [角色名]，避免把玩家标成 [我] 导致模型视角错乱
      const recentChat = session.messages
        .slice(-14)
        .map(m => (isGroup ? `${m.sender}: ${m.text}` : `[${m.isMe ? '用户' : session.name}] ${m.text}`))
        .join('\n');
      const aiStickers = (state.stickerPrefs?.aiEnabled === false ? [] : getActiveStickers()).slice(0, 36);
      const stickerGuide = aiStickers.length
        ? `\n\n【可用表情包（可选，合适时用清单里的原名，格式 [表情:名称]，不用硬塞）】\n${aiStickers.map(s => `- [表情:${s.note}]`).join('\n')}`
        : '';
      const voiceGuide = `\n\n【语音条（可选）】懒得打字或更适合开口说时可用 [语音:秒数|口语内容]，平时直接打字即可。`;
      const singleFormatGuard = isGroup
        ? `\n\n【格式】每行一条「角色名：消息内容」，不含括号动作或外层引号。`
        : `\n\n【格式】每行一条纯消息，行首不加「${session.name}：」，不含括号动作或外层引号。`;

      const systemPrompt = resolveWxSystemPrompt(isGroup, session) + stickerGuide + voiceGuide + singleFormatGuard;

      const userPrompt = [
        `【最近正文】\n${storyCtx}`,
        `【角色当前状态与生效暗示】\n${memberStates}`,
        `【当前时间与地点】${state.statData?.世界?.当前时间 || '未知'}（${getCurrentPeriod(parsed)}） ｜ ${state.statData?.世界?.当前地点 || '未知'} ｜ ${state.statData?.世界?.游戏模式 || '自由模式'}`,
        acu.text ? `【历史纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.memoryCtx ? `【往期微信与关联记忆】\n${brain.memoryCtx.slice(0, 4200)}` : '',
        brain.personaCtx ? `【角色人设】\n${brain.personaCtx.slice(0, isGroup ? 7600 : 5200)}` : '',
        isGroup ? `【当前群聊】「${session.name}」｜ 成员：${session.members.join('、')}` : '',
        `【当前微信对话】\n${recentChat}`,
        isGroup
          ? `顺着上面的群聊自然往下聊。`
          : `顺着上面「用户」发来的消息，以「${session.name}」本人自然回微信。`,
      ].filter(Boolean).join('\n\n');

      const chatToolSpec = {
        name: 'submit_chat_reply',
        description: '提交一条或多条微信聊天回复消息（支持连发多条短句、表情与语音标记）',
        parameters: {
          type: 'object',
          properties: {
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: { sender: { type: 'string' }, text: { type: 'string' } },
                required: ['sender', 'text'],
              },
            },
          },
          required: ['messages'],
        },
      };

      const replyRes = await callSubApi(systemPrompt, userPrompt, chatToolSpec, true);
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
      const replyLines = [];
      let structuredMsgs = replyRes && typeof replyRes === 'object' && Array.isArray(replyRes.__toolArgs?.messages) ? replyRes.__toolArgs.messages : null;

      if (!structuredMsgs && typeof replyRes === 'string') {
        const cleanedRaw = stripAiNoise(replyRes);
        if (/^[{\[]/.test(cleanedRaw)) {
          const maybeJson = tryParseJsonSafe(cleanedRaw);
          if (maybeJson && Array.isArray(maybeJson.messages)) structuredMsgs = maybeJson.messages;
          else if (maybeJson && Array.isArray(maybeJson.arguments?.messages)) structuredMsgs = maybeJson.arguments.messages;
          else if (Array.isArray(maybeJson)) structuredMsgs = maybeJson.map(it => (typeof it === 'string' ? { sender: session.name, text: it } : it));
        }
      }

      const resolveGroupSender = rawSender => {
        const rs = String(rawSender || '').trim();
        if (!rs) return session.members[0];
        const exact = session.members.find(m => m === rs);
        if (exact) return exact;
        const fuzzy = session.members.find(m => m.includes(rs) || rs.includes(m));
        return fuzzy || rs;
      };

      if (structuredMsgs && structuredMsgs.length) {
        for (const item of structuredMsgs) {
          const sender = isGroup ? resolveGroupSender(item?.sender) : session.name;
          const content = String(item?.text || item?.content || '').trim();
          if (content) pushParsedReplyMessages(session, sender, content, parsed.timeStr, replyLines);
        }
      } else {
        const replyRaw = stripAiNoise(replyRes);
        const lines = replyRaw.split('\n').map(s => s.trim()).filter(Boolean);
        if (isGroup) {
          for (const line of lines) {
            const match = line.match(/^([^:：]{1,14})[:：]\s*(.+)$/);
            const sender = match ? resolveGroupSender(match[1]) : session.members[0];
            pushParsedReplyMessages(session, sender, match ? match[2].trim() : line, parsed.timeStr, replyLines);
          }
        } else {
          for (const chunk of (lines.length ? lines.slice(0, 7) : [replyRaw])) {
            pushParsedReplyMessages(session, session.name, chunk, parsed.timeStr, replyLines);
          }
        }
      }

      const userLines = pendingUserMsgs.map(m => `我: ${m.text}`);
      pendingUserMsgs.forEach(m => { delete m.unsynced; });
      saveChatData();

      const idxTip = acu.codes.length
        ? `已索引纪要 ${acu.codes.join(',')}`
        : brain.hitCount > 0 ? `已索引 ${brain.hitCount} 条记忆` : '已关联正文';

      if (state.config.autoSaveLorebook) {
        const syncRes = await saveChatToLorebook(session, [...userLines, ...replyLines].join('\n'));
        state.chatSyncStatus = syncRes.ok ? `✓ ${idxTip} · ${syncRes.msg}` : `⚠ ${idxTip} · ${syncRes.msg}`;
      } else {
        state.chatSyncStatus = `✓ ${idxTip}`;
      }
    } catch (e) {
      state.chatSyncStatus = `出错：${e.message}`;
    } finally {
      state.chatSending = false;
      render();
    }
  }

  async function generateWeiboFeed(topicHint = '') {
    if (state.weiboLoading) return;
    const reqSaveKey = state.currentSaveKey;
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = sliceStoryKeepEnding(await getRecentStoryContext(Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10))), 16000);
      const allCharNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const wbQuery = [topicHint, '樱川高校 樱川市 校园 微博 论坛 角色人设 近期事件 记忆', storyCtx.slice(-500)].filter(Boolean).join(' ');
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: allCharNames, queryText: wbQuery, maxPersona: 10, maxMemories: 6 }),
        retrieveAcuSummaries({ members: allCharNames, queryText: wbQuery, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const suspicion = Number(state.statData?.世界?.公众怀疑度) || 0;
      const handleGuide = buildWeiboHandleGuide(allCharNames);
      const charStates = allCharNames
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          const permH = normalizePermHints(rec.永久暗示).map(h => h.key).join(',');
          return `- ${name}（微博网名：${getWeiboHandle(name)}）：好感${Number(rec.好感度) || 0}/100，催眠度${Number(rec.催眠度) || 0}/100，个人警戒${Number(rec.警戒度) || 0}/100，状态「${rec.当前状态 || '正常'}」${permH ? `，永久暗示[${permH}]` : ''}`;
        })
        .filter(Boolean)
        .join('\n');

      const systemPrompt = `你是樱川高校与樱川市本地微博（SNS 社交动态）生成器。请紧扣【最近正文剧情】、【角色实时状态】与【世界书人设】，生成 3 条极具真人网感、让人刷起来欲罢不能的微博动态与评论区。
【真人 SNS 网感与剧情联动铁律】
1. 告别小学生日记腔：写出真实高中生/年轻人在微博发日常的活人味——随手一句碎碎念、配图式短文案（可用“[图片：...]”点缀画面）、半截吐槽、深夜情绪小号感，绝不写公文总结腔。
2. 正文蝴蝶效应与角色 B 面投射（核心亮点！）：
   - 角色发博（占 1~2 条，author 必须用【网名对照表】里的专属网名，严禁写本名！）必须反映她此刻的真实处境：比如爱丽莎端着千金名媛腔晒下午茶却暗戳戳夹带宅物/或心不在焉；紫云发一句冷淡厌世吐槽；而**刚刚在最近正文里与主角发生过秘密关系、被编造了羞耻记忆、或被催眠调教留有余韵的角色**，可能会发一条外人看不出破绽、只有主角秒懂其中深意的隐晦动态（如心神不宁、失眠、纠结、或莫名顺从某种新习惯），评论区不知情的闺蜜还在关心地瞎猜！
3. 鲜活校友/市民生态与公众怀疑度映射（占 1~2 条）：
   - 普通网友起鲜活真实的网名（严禁用“路人甲/学生乙”），聊食堂抢饭、随堂测验、社团八卦、商店街新品；若公众怀疑度较高（≥30）或正文刚发生过公开失态事件，网友会自然热议目击到的怪事与校园传闻（评论区混搭吃瓜起哄、半信半疑与熟人互动，约一半角色网名 + 一半普通网友）。
严格输出合法 JSON 数组（不要 markdown 代码块），每项包含 author, tag, time, content, likes, comments([{author, content}])。`;

      const wbWeather = String(state.statData?.世界?.当前天气 || '').trim();
      const wbRumors = Array.isArray(state.statData?.世界?.校园传闻)
        ? state.statData.世界.校园传闻.map(x => String(x || '').trim()).filter(Boolean)
        : [];
      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）${wbWeather ? ` · 天气：${wbWeather}` : ''}`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}（公众怀疑度：${suspicion}/100）`,
        wbRumors.length ? `【当前樱川校园传闻】\n${wbRumors.map(r => `- ${r}`).join('\n')}` : '',
        handleGuide ? `【世界书角色网名对照表（发帖/评论 author 务必用网名）】\n${handleGuide}` : '',
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引 / 数据库记忆（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书人设与背景】\n${loreCtx.slice(0, 6000)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        topicHint
          ? `请围绕热搜话题「${topicHint}」生成 3 条新的微博动态（1~2 条世界书角色用网名发帖 + 1~2 条普通网友发帖，评论区同样一半一半），正文带 #${topicHint}# 标签。`
          : `请生成 3 条新的微博动态（1~2 条世界书角色用网名发帖 + 1~2 条普通网友发帖，评论区同样一半一半），可自然带有 #话题# 标签。`,
      ].filter(Boolean).join('\n\n');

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
                      properties: { author: { type: 'string' }, content: { type: 'string' } },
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

      const res = await callSubApi(systemPrompt, userPrompt, weiboToolSpec, true, 'forum');
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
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

      if (items.length) {
        const mapped = items.map((p, idx) => ({
          id: `wb_${Date.now()}_${idx}`,
          author: normalizeWeiboAuthor(p.author || '校园网友'),
          tag: String(p.tag || '校园热议'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 30 + 3),
          reposts: Number(p.reposts) || Math.floor(Math.random() * 6),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map(c => ({ author: normalizeWeiboAuthor(c.author || '樱川路人甲'), content: String(c.content || '') }))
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
    const reqSaveKey = state.currentSaveKey;
    state.weiboReactingId = post.id;
    render();
    try {
      const storyCtx = sliceStoryKeepEnding(await getRecentStoryContext(Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10))), 16000);
      const postAuthorReal = resolveWeiboCharName(post.author);
      const relevantMembers = Array.from(new Set([...(postAuthorReal ? [postAuthorReal] : []), ...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const reactQuery = `${postAuthorReal || post.author || ''} ${post.content || ''} ${userComment || ''} 樱川 校园 微博 角色人设 记忆 ${storyCtx.slice(-400)}`;
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: relevantMembers, queryText: reactQuery, maxPersona: 10, maxMemories: 5 }),
        retrieveAcuSummaries({ members: relevantMembers, queryText: `${post.content || ''} ${userComment || ''}`, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const suspicion = Number(state.statData?.世界?.公众怀疑度) || 0;
      const handleGuide = buildWeiboHandleGuide(relevantMembers);
      const charStates = relevantMembers
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}（网名：${getWeiboHandle(name)}）：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」`;
        })
        .filter(Boolean)
        .join('\n');
      const existingCmts = (post.comments || []).slice(-8).map(c => `${c.author}：${c.content}`).join('\n');

      const isTreeholePost = post.board === 'treehole';
      const authorLabel = postAuthorReal ? `${post.author}（对应世界书角色：${postAuthorReal}）` : post.author;
      const systemPrompt = isTreeholePost
        ? (triggerType === 'post'
            ? `你是「校园匿名树洞」吃瓜评论生成器。有人刚在校园匿名墙发了一条新树洞，请结合近期正文剧情、历史纪要索引与世界书背景，生成 2~4 条普通同学的匿名吃瓜回复（作者名用「匿名同学 #xxxx」或匿名马甲）。严格输出合法 JSON 对象：{"addLikes": 6, "comments": [{"author": "...", "content": "..."}]}`
            : `你是「校园匿名树洞」评论区续写生成器。有匿名用户在树洞下留言了，请结合近期正文剧情与世界书背景，生成 1~3 条其他匿名同学（或原匿名楼主）的自然吃瓜接力回复。严格输出合法 JSON 对象：{"addLikes": 2, "comments": [{"author": "...", "content": "..."}]}`)
        : (triggerType === 'post'
            ? `你是樱川微博真实评论区生成器。主角（我）刚发了一条微博，请紧扣【最近正文剧情】与各角色的真实关系/秘密/催眠度/警戒度，生成 2~4 条极具活人感的评论。
【要求】
1. 约一半世界书角色（author 必填专属网名，禁填真名！）+ 一半普通校友网友（自然网名）。
2. 注意公私分寸与暗流：普通同学正常接梗吐槽；与主角有秘密关系、心虚把柄或高催眠度的角色在公开评论区要么克制装熟人、要么留下一句微妙双关或欲言又止的回复！
严格输出合法 JSON 对象：{"addLikes": 5, "comments": [{"author": "...", "content": "..."}]}`
            : `你是樱川微博楼中楼回复生成器。主角（我）刚在「${authorLabel}」的微博下留了言，请紧扣【最近正文剧情】中两人刚发生的事与当前心境，生成 1~3 条真实鲜活的后续回复。
【要求】
1. 若原博是世界书角色，优先让原博（用专属网名）结合最近正文对主角的真实心态作出回应（注意微博评论区是公开的！如果主角评论得很暧昧越界，心虚/端庄的角色会在公开回复里慌张掩饰或暗中警告“私聊说”，绝不会像失忆一样无视正文关系！），可搭配 1 条吃瓜校友或闺蜜（用网名）的起哄/疑惑插嘴。
严格输出合法 JSON 对象：{"addLikes": 2, "comments": [{"author": "...", "content": "..."}]}`);

      const wbWeather = String(state.statData?.世界?.当前天气 || '').trim();
      const wbRumors = Array.isArray(state.statData?.世界?.校园传闻)
        ? state.statData.世界.校园传闻.map(x => String(x || '').trim()).filter(Boolean)
        : [];
      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）${wbWeather ? ` · 天气：${wbWeather}` : ''}`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}（公众怀疑度：${suspicion}/100）`,
        wbRumors.length ? `【当前樱川校园传闻】\n${wbRumors.map(r => `- ${r}`).join('\n')}` : '',
        !isTreeholePost && handleGuide ? `【世界书角色网名对照表（评论 author 务必用网名）】\n${handleGuide}` : '',
        charStates ? `【角色当前数值状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引 / 数据库记忆（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书人设与背景】\n${loreCtx.slice(0, 6000)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【目标微博】\n作者：${authorLabel}\n内容：${post.content}`,
        existingCmts ? `【已有评论】\n${existingCmts}` : '',
        triggerType === 'post' ? '请为这条新微博生成 2~4 条评论（角色用网名，且角色与普通网友约一半一半）。' : `主角（我）刚刚评论了：「${userComment}」。请生成 1~3 条回复（角色用网名，且角色与普通网友自然混搭）。`,
      ].filter(Boolean).join('\n\n');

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
                properties: { author: { type: 'string' }, content: { type: 'string' } },
                required: ['author', 'content'],
              },
            },
          },
          required: ['comments'],
        },
      };

      const res = await callSubApi(systemPrompt, userPrompt, reactToolSpec, true, 'forum');
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
      let parsedObj = null;
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.comments)) parsedObj = res.__toolArgs;
      else {
        const parsedJson = tryParseJsonSafe(res);
        if (parsedJson && Array.isArray(parsedJson.comments)) parsedObj = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.comments)) parsedObj = parsedJson.arguments;
        else if (Array.isArray(parsedJson)) parsedObj = { addLikes: 0, comments: parsedJson };
      }

      if (parsedObj && Array.isArray(parsedObj.comments) && parsedObj.comments.length) {
        post.likes = (Number(post.likes) || 0) + Math.max(0, Number(parsedObj.addLikes) || 0);
        parsedObj.comments.forEach(c => {
          const text = String(c?.content || '').trim();
          if (text) {
            const rawAuthor = String(c?.author || (isTreeholePost ? '匿名同学' : '校园网友')).trim() || (isTreeholePost ? '匿名同学' : '校园网友');
            post.comments.push({ author: isTreeholePost ? rawAuthor : normalizeWeiboAuthor(rawAuthor), content: text, replyToMe: triggerType === 'comment' });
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

  function getTotalUnreadCount() {
    return (state.chatData?.contacts || []).reduce((sum, c) => sum + Math.max(0, Number(c.unread) || 0), 0);
  }

  async function triggerProactiveGroupChat(groupSess, worldTime, worldLoc, unavailableRe, latestScene = '') {
    const activeMembers = (groupSess.members || []).filter(name => {
      const rec = getCharRecord(name);
      if (!rec) return true;
      const statusText = `${rec.当前状态 || ''} ${rec.脸部描写 || ''}`;
      if (unavailableRe.test(statusText)) return false;
      // 避免此刻正在正文当前楼与主角面对面独处纠缠的角色同时在群里分身水群
      const shortName = name.length >= 2 ? name.slice(-2) : name;
      if (latestScene && (latestScene.includes(name) || latestScene.includes(shortName))) return false;
      return true;
    });
    if (activeMembers.length < 2) return;

    const reqSaveKey = state.currentSaveKey;
    const parsed = parseGameTime();
    const floorsToRead = Math.max(1, Math.min(30, Number(state.config.contextFloors) || 8));
    const storyCtx = sliceStoryKeepEnding(await getRecentStoryContext(floorsToRead, 3200), 16000);
    const [brainMem, acu] = await Promise.all([
      retrieveBrainMemories({
        members: activeMembers,
        queryText: `${activeMembers.join(' ')} ${worldLoc || ''} 群聊 校园 日常 ${storyCtx.slice(-500)}`,
        maxPersona: Math.max(activeMembers.length * 2, 6),
        maxMemories: 4,
        strictMembers: true,
      }),
      retrieveAcuSummaries({
        members: activeMembers,
        queryText: `${activeMembers.join(' ')} 群聊 日常`,
        storySnippet: storyCtx.slice(-1500),
      }),
    ]);
    const memberStates = activeMembers.map(name => formatRichCharStateForSocial(name, '群成员')).join('\n');
    const recentChat = (groupSess.messages || []).slice(-10).map(m => `${m.sender}: ${m.text}`).join('\n');
    const aiGroupStickers = state.stickerPrefs?.aiEnabled === false ? [] : getActiveStickers();
    const stickerHint = aiGroupStickers.length
      ? `\n可用表情包（可选，格式 [表情:名称]）：${aiGroupStickers.slice(0, 18).map(s => s.note).join('、')}`
      : '';

    const groupBaseStyle = resolveWxSystemPrompt(true, { name: groupSess.name, members: activeMembers });
    const systemPrompt = `${groupBaseStyle}

当前在线可能看手机的成员：${activeMembers.join('、')}。
由她们根据此刻的时间、最近正文、各自人设和当前生效暗示，自由发起或聊几句群消息（不需要特意找玩家，也不必全员发言；如果此刻像深更半夜大家都在睡觉，输出 {"skip": true}）。
严格输出合法 JSON 对象（不要 markdown 代码块）：
{"skip": false, "messages": [{"sender": "角色全名", "text": "气泡里的纯消息文本，不带角色名前缀"}]}${stickerHint}`;

    const userPrompt = [
      `【最近正文】\n${storyCtx}`,
      `【在线成员当前状态与生效暗示】\n${memberStates}`,
      `【当前时间与地点】${worldTime || parsed.raw}（${getCurrentPeriod(parsed)}） ｜ 主角地点：${worldLoc || state.statData?.世界?.当前地点 || '学园'} ｜ 公众怀疑度：${state.statData?.世界?.公众怀疑度 ?? 0}/100`,
      acu.text ? `【历史纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
      brainMem.personaCtx ? `【成员人设】\n${brainMem.personaCtx.slice(0, 7600)}` : '',
      recentChat ? `【本群最近聊天】\n${recentChat}` : '',
      `按此刻的气氛自然冒出几条群消息即可。`,
    ].filter(Boolean).join('\n\n');

    const res = await callSubApi(systemPrompt, userPrompt, null, true);
    if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
    const obj = typeof res === 'object' && res?.__toolArgs ? res.__toolArgs : tryParseJsonSafe(res);
    if (!obj || typeof obj !== 'object' || obj.skip || !Array.isArray(obj.messages) || !obj.messages.length) return;

    let pushed = 0;
    const nowTime = parsed.timeStr;
    const archiveLines = [];
    obj.messages.slice(0, 8).forEach(item => {
      const sender = String(item?.sender || '').trim();
      const text = String(item?.text || '').trim();
      if (!sender || !text) return;
      const realSender = activeMembers.find(m => m === sender || sender.includes(m)) || activeMembers[0];
      pushParsedReplyMessages(groupSess, realSender, text, nowTime, archiveLines);
      pushed++;
    });
    if (pushed > 0) {
      groupSess.hiddenInChatList = false;
      if (!(state.isOpen && state.activeApp === 'chat' && state.activeChatId === groupSess.id)) {
        groupSess.unread = (Number(groupSess.unread) || 0) + pushed;
      }
      // 活跃群聊自动置顶
      const gIdx = state.chatData.contacts.indexOf(groupSess);
      if (gIdx > 0) {
        state.chatData.contacts.splice(gIdx, 1);
        state.chatData.contacts.unshift(groupSess);
      }
      saveChatData();
      if (state.config.autoSaveLorebook && archiveLines.length) {
        await saveChatToLorebook(groupSess, archiveLines.join('\n')).catch(() => {});
      }
      if (!isTypingInPhone()) render();
    }
  }

  async function triggerProactiveCharacterMessage(worldTime, worldLoc, { force = false } = {}) {
    if ((!force && !state.config.enableProactiveMsg) || state.proactiveBusy) return { ok: false, msg: '主动消息未开启或正在执行中' };
    const reqSaveKey = state.currentSaveKey;
    const recentTwoFloors = await getRecentStoryContext(3, 3500);
    const latestFloorParts = recentTwoFloors.split(/\n\n(?=\[第\d+楼)/);
    const latestScene = (latestFloorParts[latestFloorParts.length - 1] || recentTwoFloors).slice(-2000);
    const unavailableRe = /(沉睡|昏睡|熟睡|睡着|睡眠|昏迷|晕倒|失神|失去意识|意识模糊|深度催眠|催眠中|被催眠|僵直|束缚|无法行动)/;
    const allNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
    const fallbackCandidates = [];
    const primaryCandidates = [];
    allNames.forEach(name => {
      const rec = getCharRecord(name);
      if (!rec) return;
      const alreadyFriend = rec.已加微信 === true || (state.chatData?.contacts || []).some(c => c.type === 'single' && c.name === name);
      if (!alreadyFriend) return;
      const statusText = `${rec.当前状态 || ''} ${rec.脸部描写 || ''}`;
      if (unavailableRe.test(statusText)) return;
      const shortName = name.length >= 2 ? name.slice(-2) : name;
      // 正在当前最新一楼与主角面对面互动的人不发微信（手动测试时放宽，避免完全无候选）
      if (!force && latestScene && (latestScene.includes(name) || latestScene.includes(shortName))) return;
      const aff = Number(rec.好感度) || 0;
      const hyp = Number(rec.催眠度) || 0;
      const depth = Number(rec.催眠深度) || 0;
      const vig = Number(rec.警戒度) || 0;
      const hasHints = normalizeShortHints(rec.短期暗示).length + normalizePermHints(rec.永久暗示).length > 0;
      const wasInRecentPlot = recentTwoFloors.includes(name) || recentTwoFloors.includes(shortName);
      const weight = Math.max(12, (wasInRecentPlot ? 45 : 0) + (hasHints ? 25 : 0) + aff + hyp * 1.3 + vig * 0.8);
      const item = { name, rec, aff, hyp, depth, vig, hasHints, wasInRecentPlot, weight };
      if (wasInRecentPlot || hasHints || aff >= 25 || hyp >= 20 || vig >= 35) primaryCandidates.push(item);
      else fallbackCandidates.push(item);
    });
    const candidates = primaryCandidates.length ? primaryCandidates : fallbackCandidates;

    const groupSessions = (state.chatData?.contacts || []).filter(c => c.type === 'group' && Array.isArray(c.members) && c.members.length >= 2);
    const targetMode = state.config.proactiveTarget || 'both'; // both | single | group
    const allowSingle = targetMode !== 'group';
    const allowGroup = targetMode !== 'single';
    const canSingle = allowSingle && candidates.length > 0;
    const canGroup = allowGroup && groupSessions.length > 0;

    if (!canSingle && !canGroup) {
      const reason = targetMode === 'group'
        ? '当前没有已创建的群聊，请先在微信右上角「发起群聊」'
        : targetMode === 'single'
          ? '暂无可主动发信的微信好友（请先在正文加好友，或确认对方未昏睡/不在当前面对面场景）'
          : '暂无符合条件的好友或群聊';
      return { ok: false, msg: reason };
    }

    state.proactiveBusy = true;
    state.lastProactiveAt = Date.now();
    try {
      const chooseGroup = canGroup && (!canSingle || Math.random() < 0.5);
      if (chooseGroup) {
        const pickedGroup = groupSessions[Math.floor(Math.random() * groupSessions.length)];
        await triggerProactiveGroupChat(pickedGroup, worldTime, worldLoc, unavailableRe, force ? '' : latestScene);
        return { ok: true, msg: `群聊「${pickedGroup.name}」已冒泡` };
      }
      const totalW = candidates.reduce((s, c) => s + c.weight, 0);
      let roll = Math.random() * totalW;
      let picked = candidates[0];
      for (const c of candidates) {
        roll -= c.weight;
        if (roll <= 0) { picked = c; break; }
      }

      ensureDynamicContacts();
      let sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === picked.name);
      if (!sess) {
        sess = { id: 'char_' + picked.name, type: 'single', name: picked.name, members: [picked.name], bio: '', messages: [], unread: 0, hiddenInChatList: false };
        state.chatData.contacts.unshift(sess);
      }

      const parsed = parseGameTime();
      const floorsToRead = Math.max(1, Math.min(30, Number(state.config.contextFloors) || 8));
      const storyCtx = sliceStoryKeepEnding(await getRecentStoryContext(floorsToRead, 3200), 16000);
      const brainMem = await retrieveBrainMemories({
        members: [picked.name],
        queryText: `${picked.name} ${worldLoc || ''} 私聊 微信 ${storyCtx.slice(-800)}`,
        maxPersona: 4,
        maxMemories: 4,
        strictMembers: true,
      });
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const singleBaseStyle = resolveWxSystemPrompt(false, sess);
      const recentSingleChat = (sess.messages || [])
        .slice(-8)
        .map(m => `[${m.isMe ? '用户' : picked.name}] ${m.text}`)
        .join('\n');

      const systemPrompt = `${singleBaseStyle}

现在是「${picked.name}」主动给对方发微信。结合【最近正文】、【当前状态与生效暗示】、【角色人设】和当前时间（${worldTime || parsed.raw}），想想她此刻自己会突然发什么过来——可以是顺手闲聊、问个事、想起刚发生的事，或者受当前暗示/情绪驱使说几句，一切按她本人自然发挥。${force ? '' : '如果此刻不合常理（比如深夜熟睡中）就输出 {"skip": true}。'}
仅当你觉得她刚好冲动发了句不好意思的话又秒撤回时，才把 recallEgg 设为 true 并填 followUp；大多数时候设为 false 即可。
严格输出合法 JSON 对象（不要 markdown 代码块）：
{"skip": false, "messages": ["第一条纯消息", "可选第二条"], "recallEgg": false, "followUp": ""}`;

      const userPrompt = [
        `【最近正文】\n${storyCtx}`,
        `【角色当前状态与生效暗示】\n${formatRichCharStateForSocial(picked.name)}`,
        `【当前时间与地点】${worldTime || parsed.raw}（${getCurrentPeriod(parsed)}） ｜ 主角地点：${worldLoc || state.statData?.世界?.当前地点 || '学园'}`,
        loreCtx ? `【角色人设与往期记忆】\n${loreCtx.slice(0, 4400)}` : '',
        recentSingleChat ? `【最近私聊记录】\n${recentSingleChat}` : '',
        `以「${picked.name}」此刻的真实心情主动发 1～3 条微信消息（messages 里只写气泡正文，不带角色名前缀）。`,
      ].filter(Boolean).join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, true);
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return { ok: false, msg: '存档已切换，放弃写入' };
      const obj = typeof res === 'object' && res?.__toolArgs ? res.__toolArgs : tryParseJsonSafe(res);
      let msgs = [];
      let recallEgg = false;
      let followUp = '';
      if (obj && typeof obj === 'object') {
        if (obj.skip && !force) return { ok: false, msg: `${picked.name} 判断此刻不便发消息（已跳过）` };
        if (Array.isArray(obj.messages)) msgs = obj.messages.map(x => cleanWechatReplyText(x, picked.name)).filter(Boolean).slice(0, 3);
        else if (typeof obj.message === 'string' && obj.message.trim()) msgs = [cleanWechatReplyText(obj.message, picked.name)].filter(Boolean);
        followUp = cleanWechatReplyText(obj.followUp || '', picked.name);
        recallEgg = Boolean(obj.recallEgg) && Boolean(followUp || msgs.length);
      } else if (typeof res === 'string' && res.trim()) {
        const cleaned = cleanWechatReplyText(res.trim().slice(0, 120), picked.name);
        if (cleaned) msgs = [cleaned];
      }
      if (!msgs.length && !followUp) return { ok: false, msg: '未生成有效消息' };

      sess.hiddenInChatList = false;
      const isViewingNow = state.isOpen && state.activeApp === 'chat' && state.activeChatId === sess.id;

      const commitMessages = () => {
        if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
        let added = 0;
        const tmpLines = [];
        if (recallEgg) {
          sess.messages.push({ isMe: false, sender: picked.name, type: 'recall', text: `${picked.name} 撤回了一条消息`, time: parsed.timeStr });
          added += 1;
          const afterText = followUp || msgs[0];
          if (afterText) {
            const beforeLen = sess.messages.length;
            pushParsedReplyMessages(sess, picked.name, afterText, parsed.timeStr, tmpLines);
            added += Math.max(0, sess.messages.length - beforeLen);
          }
        } else {
          msgs.forEach(txt => {
            const beforeLen = sess.messages.length;
            pushParsedReplyMessages(sess, picked.name, txt, parsed.timeStr, tmpLines);
            added += Math.max(0, sess.messages.length - beforeLen);
          });
        }
        if (!(state.isOpen && state.activeApp === 'chat' && state.activeChatId === sess.id)) {
          sess.unread = (Number(sess.unread) || 0) + added;
        }
        // 将刚发来消息的会话置顶
        const idx = state.chatData.contacts.indexOf(sess);
        if (idx > 0) {
          state.chatData.contacts.splice(idx, 1);
          state.chatData.contacts.unshift(sess);
        }
        state.proactiveTypingId = null;
        saveChatData();
        if (state.config.autoSaveLorebook && added > 0) {
          const recentAdded = sess.messages.slice(-added).map(m => `${m.sender}: ${m.text}`).join('\n');
          saveChatToLorebook(sess, recentAdded).catch(() => {});
        }
        if (!isTypingInPhone()) render();
      };

      if (recallEgg && isViewingNow) {
        state.proactiveTypingId = sess.id;
        render();
        setTimeout(commitMessages, 1800);
      } else {
        commitMessages();
      }
      return { ok: true, msg: `「${picked.name}」已发来新消息` };
    } catch (e) {
      console.warn('[AndroidPhone] 主动消息生成失败:', e);
      state.proactiveTypingId = null;
      return { ok: false, msg: '主动消息生成失败：' + e.message };
    } finally {
      state.proactiveBusy = false;
    }
  }

  async function generateWeiboTreehole() {
    if (state.weiboLoading) return;
    const reqSaveKey = state.currentSaveKey;
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = sliceStoryKeepEnding(await getRecentStoryContext(Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10))), 16000);
      const allCharNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
      const curLoc = state.statData?.世界?.当前地点 || '学园';
      const thQuery = `${curLoc} 校园 匿名 树洞 八卦 目击 异常 ${storyCtx.slice(-500)}`;
      const [brainMem, acu] = await Promise.all([
        retrieveBrainMemories({ members: allCharNames, queryText: thQuery, maxPersona: 10, maxMemories: 6 }),
        retrieveAcuSummaries({ members: allCharNames, queryText: thQuery, storySnippet: storyCtx.slice(-600) }),
      ]);
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const parsed = parseGameTime();
      const suspicion = Number(state.statData?.世界?.公众怀疑度) || 0;
      const charStates = allCharNames
        .map(name => {
          const rec = getCharRecord(name);
          if (!rec) return null;
          return `- ${name}：好感${Number(rec.好感度) || 0}/100，催眠${Number(rec.催眠度) || 0}%，深度${Number(rec.催眠深度) || 0}/150，状态「${rec.当前状态 || '正常'}」，穿着「${rec.当前穿着 || '校服'}」`;
        })
        .filter(Boolean)
        .join('\n');

      const systemPrompt = `你是私立樱川高校「匿名树洞墙」真实吃瓜生成器。请结合【最近正文剧情】与当前公众怀疑度（${suspicion}/100），模拟高中生们在匿名墙发的 3 条鲜活树洞贴与盖楼评论。
【真人匿名墙网感要求】
1. 发帖人与评论者一律用接地气的校园匿名马甲（如「高二摸鱼人 #3092」「刚从三楼走廊路过」「小卖部抢不到面包」等），严格站在【不知晓催眠与小手机真相的普通学生旁观视角】！
2. 内容层次丰富：既要有鲜活真实的校园八卦吐槽（考试破防、社团抓马、暗恋表白墙），也要巧妙折射最近正文在公共/半公开场合留下的蛛丝马迹（如某位平时高高在上的校花/严厉女老师最近神色不对劲、从某教室出来时脸红衣乱、或在街头发生离谱传闻）；若公众怀疑度低（<20），则以轻松日常校园吃瓜为主，严禁无中生有强行刷恐怖阴谋论！
3. 每帖配 2~4 条真实盖楼评论（有吃瓜蹲后续的、有质疑“一眼丁真/看错了吧”的、有补充细节的）。
严格输出合法 JSON 数组（不要 markdown 代码块），每项包含 author, tag, time, content, likes, comments([{author, content}])。`;

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${curLoc}（公众怀疑度：${suspicion}/100）`,
        charStates ? `【角色当前状态】\n${charStates}` : '',
        acu.text ? `【历史纪要索引 / 数据库记忆（${acu.codes.join('、')}）】\n${acu.text}` : '',
        loreCtx ? `【世界书人设与背景】\n${loreCtx.slice(0, 6000)}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `请生成 3 条最新的校园匿名树洞吃瓜贴。`,
      ].filter(Boolean).join('\n\n');

      const treeholeToolSpec = {
        name: 'submit_treehole_posts',
        description: '提交生成的 3 条校园匿名树洞八卦贴',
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
                      properties: { author: { type: 'string' }, content: { type: 'string' } },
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

      const res = await callSubApi(systemPrompt, userPrompt, treeholeToolSpec, true, 'forum');
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
      let items = [];
      if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.posts)) {
        items = res.__toolArgs.posts;
      } else {
        const parsedJson = tryParseJsonSafe(res);
        if (Array.isArray(parsedJson)) items = parsedJson;
        else if (parsedJson && Array.isArray(parsedJson.posts)) items = parsedJson.posts;
        else if (parsedJson && Array.isArray(parsedJson.arguments?.posts)) items = parsedJson.arguments.posts;
        else throw new Error('返回内容不是有效的树洞 JSON 数据');
      }

      if (items.length) {
        const mapped = items.map((p, idx) => ({
          id: `th_${Date.now()}_${idx}`,
          board: 'treehole',
          isAnonymous: true,
          author: String(p.author || `匿名同学 #${Math.floor(1000 + Math.random() * 9000)}`),
          tag: String(p.tag || '校园匿名树洞'),
          time: String(p.time || parsed.timeStr),
          content: String(p.content || ''),
          likes: Number(p.likes) || Math.floor(Math.random() * 45 + 8),
          reposts: Number(p.reposts) || Math.floor(Math.random() * 8),
          liked: false,
          comments: Array.isArray(p.comments)
            ? p.comments.map((c, ci) => ({ author: String(c.author || `匿名同学 #${1000 + ci * 137}`), content: String(c.content || '') }))
            : [],
        }));
        state.weiboData.posts = [...mapped, ...state.weiboData.posts].slice(0, 45);
        saveWeiboData();
      }
    } catch (e) {
      uiAlert('生成匿名树洞失败：' + e.message);
    } finally {
      state.weiboLoading = false;
      render();
    }
  }


  // ==================== 6.5 异界来客通用引擎（配置驱动，自动处理世界书/MVU/开场白） ====================
  function getVisitorMembers(v) {
    if (!v) return [];
    if (Array.isArray(v.members) && v.members.length) {
      return v.members.map((m, idx) => {
        const name = String(m.name || m.mvuKey || '').trim();
        const mvuKey = String(m.mvuKey || name).trim();
        const aliases = Array.from(new Set([name, mvuKey, ...(m.aliases || [])].map(s => String(s || '').trim()).filter(Boolean)));
        return {
          name,
          mvuKey,
          aliases,
          avatarChar: m.avatarChar || name.slice(0, 1) || '客',
          avatarFile: String(m.avatarFile || v.avatarFile || '').trim(),
          customAvatar: String(m.customAvatar || v.customAvatar || '').trim(),
          color: m.color || v.accent || '#8b5cf6',
          loreEntryName: String(m.loreEntryName || `${name}_基础信息`).trim(),
          legacyLoreNames: Array.isArray(m.legacyLoreNames) ? m.legacyLoreNames : [],
          loreKeys: Array.from(new Set([...aliases, ...(m.loreKeys || [])].map(s => String(s || '').trim()).filter(Boolean))),
          loreOrder: Number(m.loreOrder) || (120 + idx),
          loreContent: String(m.loreContent || ''),
          mvuInitial: m.mvuInitial || null,
        };
      }).filter(m => m.mvuKey);
    }
    // 简写模式：单人角色可直接在对象顶层填 name / loreContent / openingStory
    const name = String(v.name || '').trim();
    const mvuKey = String(v.mvuKey || name).trim();
    if (!mvuKey) return [];
    const aliases = Array.from(new Set([name, mvuKey, ...(v.aliases || [])].map(s => String(s || '').trim()).filter(Boolean)));
    return [{
      name,
      mvuKey,
      aliases,
      avatarChar: v.avatarChar || name.slice(0, 1) || '客',
      avatarFile: String(v.avatarFile || '').trim(),
      customAvatar: String(v.customAvatar || '').trim(),
      color: v.accent || '#8b5cf6',
      loreEntryName: String(v.loreEntryName || `${name}_基础信息`).trim(),
      legacyLoreNames: Array.isArray(v.legacyLoreNames) ? v.legacyLoreNames : [],
      loreKeys: Array.from(new Set([...aliases, ...(v.loreKeys || [])].map(s => String(s || '').trim()).filter(Boolean))),
      loreOrder: Number(v.loreOrder) || 120,
      loreContent: String(v.loreContent || ''),
      mvuInitial: v.mvuInitial || null,
    }];
  }

  function findVisitorById(id) {
    return CROSSOVER_VISITORS.find(v => v && v.id === id) || null;
  }

  function getVisitorMemberAvatar(m) {
    if (!m) return '';
    const keys = [m.mvuKey, m.name, ...(m.aliases || [])].map(s => String(s || '').trim()).filter(Boolean);
    for (const k of keys) {
      const u = String(state.avatars?.[k] || '').trim();
      if (u && !(DEFAULT_AVATARS[k] && isStaleBuiltinRepoAvatarUrl(u) && u !== DEFAULT_AVATARS[k])) {
        return u;
      }
    }
    for (const k of keys) {
      if (DEFAULT_AVATARS[k]) return DEFAULT_AVATARS[k];
    }
    if (m.customAvatar) return String(m.customAvatar).trim();
    if (m.avatarFile) return GH_AVATAR_BASE + encodeURIComponent(String(m.avatarFile).trim());
    return '';
  }

  function isMemberLorebookEntry(m, e) {
    const c = getLoreEntryTitle(e);
    if (!c || !m) return false;
    return c === m.loreEntryName || c === `${m.name}_角色设定` || (m.legacyLoreNames || []).includes(c);
  }

  function isVisitorUnlockedInCurrentSave(visitorOrId) {
    const v = typeof visitorOrId === 'string' ? findVisitorById(visitorOrId) : visitorOrId;
    if (!v) return false;
    const members = getVisitorMembers(v);
    const allNames = Array.from(new Set(members.flatMap(m => m.aliases)));
    try {
      const sd = getStatData() || state.statData;
      const others = sd && sd['其他角色'];
      if (others && typeof others === 'object') {
        if (allNames.some(n => Boolean(others[n]))) return true;
      }
    } catch {}
    try {
      const contacts = state.chatData && Array.isArray(state.chatData.contacts) ? state.chatData.contacts : [];
      if (contacts.some(c => allNames.includes(String(c?.name || '').trim()))) return true;
    } catch {}
    return false;
  }

  function getVisitorUnlockProgress(v) {
    const unlocked = isVisitorUnlockedInCurrentSave(v);
    const cfg = v?.unlock || { type: 'none' };
    if (cfg.type === 'affOrHyp') {
      let maxAff = 0;
      let maxHyp = 0;
      FIXED_CHAR_NAMES.forEach(name => {
        const r = getCharRecord(name);
        if (!r) return;
        maxAff = Math.max(maxAff, Number(r.好感度) || 0);
        maxHyp = Math.max(maxHyp, Number(r.催眠度) || 0);
      });
      const affGoal = Number(cfg.affGoal) || 25;
      const hypGoal = Number(cfg.hypGoal) || 15;
      return { type: 'affOrHyp', unlocked, maxAff, maxHyp, affGoal, hypGoal, eligible: unlocked || maxAff >= affGoal || maxHyp >= hypGoal };
    }
    if (cfg.type === 'money') {
      const money = Math.max(0, Number(state.statData?.主角?.金钱) || 0);
      const moneyGoal = Number(cfg.moneyGoal) || 100000;
      return { type: 'money', unlocked, money, moneyGoal, eligible: unlocked || money >= moneyGoal };
    }
    if (cfg.type === 'hypnoLevel') {
      const level = Math.max(1, Number(state.statData?.主角?.催眠术等级) || 1);
      const levelGoal = Number(cfg.levelGoal) || 2;
      return { type: 'hypnoLevel', unlocked, level, levelGoal, eligible: unlocked || level >= levelGoal };
    }
    if (cfg.type === 'tokens') {
      const tokens = Math.max(0, Number(state.statData?.主角?.系统代币) || 0);
      const tokenGoal = Number(cfg.tokenGoal) || 50;
      return { type: 'tokens', unlocked, tokens, tokenGoal, eligible: unlocked || tokens > tokenGoal };
    }
    return { type: 'none', unlocked, eligible: true };
  }

  async function ensureVisitorLorebookEntries(v) {
    const members = getVisitorMembers(v).filter(m => String(m.loreContent || '').trim());
    if (!members.length) return { ok: true, msg: '未配置人设条目，已跳过' };
    try {
      const bookName = await getPrimaryLorebookName();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };
      const done = [];
      for (const m of members) {
        const res = await upsertLorebookEntry(bookName, {
          matchFn: e => isMemberLorebookEntry(m, e),
          title: m.loreEntryName,
          keys: m.loreKeys,
          content: m.loreContent,
          order: m.loreOrder,
        });
        if (!res.ok) return { ok: false, msg: res.msg || `写入「${m.loreEntryName}」失败` };
        done.push(m.loreEntryName);
      }
      return { ok: true, msg: `已写入绿灯人设「${done.join('、')}」` };
    } catch (e) {
      return { ok: false, msg: '世界书写入异常：' + e.message };
    }
  }

  async function removeVisitorLorebookEntries(v) {
    const members = getVisitorMembers(v);
    if (!members.length) return { ok: true, msg: '' };
    try {
      const bookName = await getPrimaryLorebookName();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };
      const res = await deleteMatchingLorebookEntries(bookName, e => members.some(m => isMemberLorebookEntry(m, e)));
      if (!res.ok) return { ok: false, msg: res.msg || '移除世界书条目失败' };
      return { ok: true, msg: res.count ? `已移除「${v.name}」人设条目` : '世界书中无对应条目' };
    } catch (e) {
      return { ok: false, msg: '移除世界书异常：' + e.message };
    }
  }

  async function syncAllVisitorsLorebookForCurrentSave(forceRemove = false) {
    if (!_visitorsLoaded) await loadVisitorsData();
    for (const v of CROSSOVER_VISITORS) {
      if (forceRemove || !isVisitorUnlockedInCurrentSave(v)) {
        await removeVisitorLorebookEntries(v);
      } else {
        await ensureVisitorLorebookEntries(v);
      }
    }
  }

  async function removeVisitorFromMvuVariables(v) {
    const allNames = Array.from(new Set(getVisitorMembers(v).flatMap(m => m.aliases)));
    if (!allNames.length) return;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data?.stat_data?.其他角色 && typeof data.stat_data.其他角色 === 'object') {
          let changed = false;
          allNames.forEach(n => {
            if (n in data.stat_data.其他角色) { delete data.stat_data.其他角色[n]; changed = true; }
          });
          if (changed) await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu 清理联动角色变量失败:', e);
    }
    try {
      if (typeof updateVariablesWith === 'function') {
        await updateVariablesWith(vars => {
          const others = vars?.stat_data?.其他角色;
          if (others && typeof others === 'object') allNames.forEach(n => delete others[n]);
          return vars;
        }, { type: 'chat' });
      }
    } catch {}
    if (state.statData?.其他角色 && typeof state.statData.其他角色 === 'object') {
      allNames.forEach(n => delete state.statData.其他角色[n]);
    }
  }

  async function removeAllVisitorsFromMvuVariables() {
    if (!_visitorsLoaded) await loadVisitorsData();
    for (const v of CROSSOVER_VISITORS) {
      await removeVisitorFromMvuVariables(v);
    }
  }

  function isCustomOtherChar(name) {
    const n = String(name || '').trim();
    if (!n || FIXED_CHAR_NAMES.includes(n) || isCrossoverChar(n) || isShrineTwinChar(n)) return false;
    const others = state.statData?.其他角色;
    return Boolean(others && typeof others === 'object' && Object.prototype.hasOwnProperty.call(others, n));
  }

  async function deleteCustomCharacter(charName) {
    const name = String(charName || '').trim();
    if (!isCustomOtherChar(name)) return false;

    // 1. 从 MVU 最新消息与 chat 级变量中彻底移除「其他角色[name]」
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const idsToTry = ['latest'];
        if (typeof getLastMessageId === 'function') {
          const lastId = getLastMessageId();
          if (lastId !== undefined && lastId !== null && !idsToTry.includes(lastId)) idsToTry.unshift(lastId);
        }
        for (const msgId of idsToTry) {
          try {
            const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
            if (data?.stat_data?.其他角色 && typeof data.stat_data.其他角色 === 'object' && Object.prototype.hasOwnProperty.call(data.stat_data.其他角色, name)) {
              delete data.stat_data.其他角色[name];
              await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
            }
          } catch {}
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu 删除自定义人物失败:', e);
    }
    try {
      if (typeof updateVariablesWith === 'function') {
        await updateVariablesWith(vars => {
          const others = vars?.stat_data?.其他角色;
          if (others && typeof others === 'object' && Object.prototype.hasOwnProperty.call(others, name)) {
            delete others[name];
          }
          return vars;
        }, { type: 'chat' });
      }
    } catch {}
    if (state.statData?.其他角色 && typeof state.statData.其他角色 === 'object') {
      delete state.statData.其他角色[name];
    }

    // 2. 清理置顶列表、自定义头像与窥视姿态
    if (Array.isArray(state.pinnedChars)) {
      const pIdx = state.pinnedChars.indexOf(name);
      if (pIdx >= 0) {
        state.pinnedChars.splice(pIdx, 1);
        saveJSON(STORAGE_KEY_PINNED_CHARS, state.pinnedChars);
      }
    }
    if (state.avatars && Object.prototype.hasOwnProperty.call(state.avatars, name)) {
      removeCustomAvatar(name, false);
    }
    if (state.peekPose && Object.prototype.hasOwnProperty.call(state.peekPose, name)) {
      delete state.peekPose[name];
    }
    if (state.snoopData && Object.prototype.hasOwnProperty.call(state.snoopData, name)) {
      delete state.snoopData[name];
    }
    if (EXT_APPS.moments?.onDeleteCharacter) {
      EXT_APPS.moments.onDeleteCharacter(name);
    } else if (state.momentsData && typeof state.momentsData === 'object') {
      if (Array.isArray(state.momentsData.posts)) state.momentsData.posts = state.momentsData.posts.filter(p => p.author !== name);
      if (Array.isArray(state.momentsData.notifications)) state.momentsData.notifications = state.momentsData.notifications.filter(it => it.actor !== name);
    }
    if (state.peekCharName === name) state.peekCharName = '';
    if (state.snoopCharName === name) state.snoopCharName = '';
    if (state.selectedChar === name) state.selectedChar = null;

    // 3. 清理关联微信单聊会话及群成员引用
    if (Array.isArray(state.chatData?.contacts)) {
      let chatChanged = false;
      const beforeLen = state.chatData.contacts.length;
      state.chatData.contacts = state.chatData.contacts.filter(c => {
        if (c && c.type === 'single' && (c.name === name || c.id === 'char_' + name)) {
          if (state.activeChatId === c.id) state.activeChatId = null;
          return false;
        }
        return true;
      });
      if (state.chatData.contacts.length !== beforeLen) chatChanged = true;
      state.chatData.contacts.forEach(c => {
        if (c && c.type === 'group' && Array.isArray(c.members) && c.members.includes(name)) {
          c.members = c.members.filter(m => m !== name);
          chatChanged = true;
        }
      });
      if (chatChanged) saveChatData();
    }

    try { lastMvuSnapshot = getMvuSnapshotSafe(getStatData()); } catch {}
    render();
    return true;
  }

  function buildVisitorMvuRecord(initial) {
    const base = {
      好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0,
      当前状态: '初次相遇',
      脸部描写: '神情自然，带着初见时的打量',
      当前穿着: '日常便服',
      内衣: '未暴露', 贴身痕迹: '', 对主角定位: '初识', 已开发偏好: [],
      已加微信: false, 短期暗示: {}, 永久暗示: {},
    };
    return Object.assign(base, initial && typeof initial === 'object' ? JSON.parse(JSON.stringify(initial)) : {});
  }

  async function addVisitorToMvuVariables(v) {
    const members = getVisitorMembers(v);
    if (!members.length) return { ok: false, syncedToMvu: false, msg: '未识别到联动角色' };
    const patchMap = {};
    members.forEach(m => { patchMap[m.mvuKey] = buildVisitorMvuRecord(m.mvuInitial); });

    const normalizeExisting = rec => {
      let dirty = false;
      if (typeof rec.已加微信 !== 'boolean') { rec.已加微信 = false; dirty = true; }
      if (typeof rec.警戒度 !== 'number') { rec.警戒度 = Number(rec.警戒度) || 0; dirty = true; }
      if (typeof rec.贴身痕迹 !== 'string') { rec.贴身痕迹 = ''; dirty = true; }
      if (typeof rec.对主角定位 !== 'string' || !rec.对主角定位.trim()) { rec.对主角定位 = '熟人'; dirty = true; }
      if (!Array.isArray(rec.已开发偏好)) { rec.已开发偏好 = []; dirty = true; }
      if (!rec.短期暗示 || typeof rec.短期暗示 !== 'object' || Array.isArray(rec.短期暗示)) { rec.短期暗示 = {}; dirty = true; }
      if (!rec.永久暗示 || typeof rec.永久暗示 !== 'object' || Array.isArray(rec.永久暗示)) { rec.永久暗示 = {}; dirty = true; }
      return dirty;
    };

    const moneyCost = (v.unlock?.type === 'money' && v.unlock?.deductMoney && !isVisitorUnlockedInCurrentSave(v.id)) ? Math.max(0, Number(v.unlock.moneyGoal) || 100000) : 0;
    let deducted = false;
    let syncedToMvu = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          if (!data.stat_data.其他角色 || typeof data.stat_data.其他角色 !== 'object') data.stat_data.其他角色 = {};
          let changed = false;
          Object.entries(patchMap).forEach(([k, rec]) => {
            if (!data.stat_data.其他角色[k]) {
              data.stat_data.其他角色[k] = rec;
              changed = true;
            } else if (normalizeExisting(data.stat_data.其他角色[k])) {
              changed = true;
            }
          });
          if (moneyCost > 0) {
            if (!data.stat_data.主角 || typeof data.stat_data.主角 !== 'object') data.stat_data.主角 = {};
            const curMoney = Math.max(0, Number(data.stat_data.主角.金钱) || 0);
            data.stat_data.主角.金钱 = Math.max(0, curMoney - moneyCost);
            deducted = true;
            changed = true;
          }
          if (changed) await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          syncedToMvu = true;
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu.replaceMvuData 写入联动角色失败，尝试回退:', e);
    }

    if (!syncedToMvu) {
      try {
        if (typeof insertOrAssignVariables === 'function' && moneyCost === 0) {
          await insertOrAssignVariables({ stat_data: { 其他角色: patchMap } }, { type: 'chat' });
          syncedToMvu = true;
        } else if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars.stat_data) vars.stat_data = {};
            if (!vars.stat_data.其他角色 || typeof vars.stat_data.其他角色 !== 'object') vars.stat_data.其他角色 = {};
            Object.entries(patchMap).forEach(([k, rec]) => {
              if (!vars.stat_data.其他角色[k]) vars.stat_data.其他角色[k] = rec;
            });
            if (moneyCost > 0) {
              if (!vars.stat_data.主角 || typeof vars.stat_data.主角 !== 'object') vars.stat_data.主角 = {};
              const curMoney = Math.max(0, Number(vars.stat_data.主角.金钱) || 0);
              vars.stat_data.主角.金钱 = Math.max(0, curMoney - moneyCost);
              deducted = true;
            }
            return vars;
          }, { type: 'chat' });
          syncedToMvu = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] 酒馆变量回退写入联动角色失败:', e);
      }
    }

    if (!state.statData || typeof state.statData !== 'object') state.statData = {};
    if (!state.statData.其他角色 || typeof state.statData.其他角色 !== 'object') state.statData.其他角色 = {};
    Object.entries(patchMap).forEach(([k, rec]) => {
      if (!state.statData.其他角色[k]) state.statData.其他角色[k] = rec;
    });
    if (moneyCost > 0) {
      if (!state.statData.主角 || typeof state.statData.主角 !== 'object') state.statData.主角 = {};
      const curMoney = Math.max(0, Number(state.statData.主角.金钱) || 0);
      state.statData.主角.金钱 = Math.max(0, curMoney - moneyCost);
      deducted = true;
    }
    ensureDynamicContacts();
    members.forEach(m => {
      const sess = state.chatData.contacts.find(c => c.type === 'single' && m.aliases.includes(c.name));
      if (sess) sess.hiddenInChatList = false;
    });
    saveChatData();
    const label = members.map(m => m.mvuKey).join('、');
    const costNote = deducted ? `，已扣除 ¥${moneyCost.toLocaleString()}` : '';
    return { ok: true, syncedToMvu, msg: (syncedToMvu ? `MVU 变量已新增「${label}」` : `已在手机端解锁「${label}」`) + costNote };
  }

  async function injectVisitorOpeningStory(v) {
    const raw = String(v?.openingStory || '').trim();
    if (!raw) return { ok: true, msg: '未配置开场白，已跳过' };
    const storyMsg = v.storyTag ? `<${v.storyTag}>
${raw}
</${v.storyTag}>` : raw;
    try {
      if (typeof createChatMessages === 'function') {
        await createChatMessages([{ role: 'assistant', message: storyMsg }]);
        return { ok: true, msg: '初遇剧情已写入酒馆正文' };
      }
    } catch (e) {
      console.warn('[AndroidPhone] createChatMessages 失败，尝试回退:', e);
    }
    try {
      const ctx = parentWin.SillyTavern?.getContext?.() || window.SillyTavern?.getContext?.();
      if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        const escaped = storyMsg.replace(/\|/g, '｜');
        await ctx.executeSlashCommandsWithOptions(`/sendas name="${v.name}" ${escaped}`);
        return { ok: true, msg: '初遇剧情已发送到酒馆聊天' };
      }
    } catch (e) {
      console.warn('[AndroidPhone] slash sendas 失败:', e);
    }
    return { ok: false, msg: '未能自动写入正文，已在手机内为你展开完整剧情' };
  }

  async function triggerVisitorUnlock(visitorId, forceUnlock = false) {
    if (state.visitorBusy) return;
    const v = findVisitorById(visitorId);
    if (!v) return;
    const refreshVisitorUi = () => {
      if (state.activeApp === 'visitor' && EXT_APPS.visitor?.refreshView) {
        EXT_APPS.visitor.refreshView();
      } else {
        render();
      }
    };
    const prog = getVisitorUnlockProgress(v);
    if (!forceUnlock && !prog.eligible) {
      state.visitorStatus = v.unlock?.ctaLocked || '尚未满足前往条件';
      refreshVisitorUi();
      return;
    }
    state.visitorBusy = true;
    state.visitorStatus = v.unlock?.busyStatus || `正在打开异界裂隙：写入「${v.name}」绿灯人设、新增 MVU 角色并载入初遇剧情...`;
    refreshVisitorUi();
    try {
      const [loreRes, mvuRes, storyRes] = await Promise.all([
        ensureVisitorLorebookEntries(v),
        addVisitorToMvuVariables(v),
        injectVisitorOpeningStory(v),
      ]);
      syncFromMvu(false);
      state.visitorStatus = [
        `世界书：${loreRes.msg}`,
        `变量：${mvuRes.msg}`,
        `正文：${storyRes.msg}`,
      ].join(' ｜ ');
      state.visitorStoryOpen = v.id;
    } catch (e) {
      state.visitorStatus = '触发失败：' + e.message;
    } finally {
      state.visitorBusy = false;
      refreshVisitorUi();
    }
  }

  function formatVisitorStoryForReader(raw) {
    return String(raw || '').replace(/<say\s+name=["']([^"']+)["'](?:\s+mood=["']([^"']*)["'])?\s*>([\s\S]*?)<\/say>/gi, (_, nm, _mood, body) => {
      return `${nm}：「${String(body || '').trim()}」`;
    });
  }

  function findVisitorAliasesForName(who) {
    const clean = String(who || '').trim();
    if (!clean) return [];
    for (const v of CROSSOVER_VISITORS) {
      for (const m of getVisitorMembers(v)) {
        if (m.aliases.includes(clean)) return m.aliases;
      }
    }
    return [clean];
  }

  const isKomaroUnlockedInCurrentSave = () => isVisitorUnlockedInCurrentSave('komaro');
  const isRikkaUnlockedInCurrentSave = () => isVisitorUnlockedInCurrentSave('rikka');

  // ==================== 6.6 异界来客 · 自定义头像核心钩子（完整工坊 UI 已拆至 apps/visitor.js） ====================
  function applyVisitorCustomAvatarById(visitorId, dataOrUrl) {
    const v = findVisitorById(visitorId);
    const cleanUrl = String(dataOrUrl || '').trim();
    if (!v || !cleanUrl) return false;
    const members = getVisitorMembers(v);
    // 仅在主名 key 下单点存储头像至 IndexedDB，同时清理别名冗余副本
    members.forEach(m => {
      const primaryKey = String(m.mvuKey || m.name || '').trim();
      if (!primaryKey) return;
      const aliases = Array.from(new Set([m.name, ...(m.aliases || [])].map(s => String(s || '').trim()).filter(Boolean)));
      aliases.forEach(a => {
        if (a !== primaryKey) {
          _avatarsDirtyKeys.add(a);
          delete _customAvatarsMap[a];
          if (state.avatars && state.avatars[a] && String(state.avatars[a]).startsWith('data:')) {
            delete state.avatars[a];
          }
        }
      });
      _avatarsDirtyKeys.add(primaryKey);
      _customAvatarsMap[primaryKey] = cleanUrl;
      state.avatars[primaryKey] = cleanUrl;
    });
    void saveAvatarsToStorage();
    if (v.isCustom) {
      const idx = CUSTOM_VISITORS.findIndex(x => x && x.id === v.id);
      if (idx >= 0) {
        // 外链 URL 可记在 CUSTOM_VISITORS 中，data: Base64 仅单点保存在 IndexedDB 头像表避免双倍膨胀
        const urlToPersist = cleanUrl.startsWith('data:') ? '' : cleanUrl;
        CUSTOM_VISITORS[idx].customAvatar = urlToPersist;
        if (Array.isArray(CUSTOM_VISITORS[idx].members) && CUSTOM_VISITORS[idx].members[0]) {
          CUSTOM_VISITORS[idx].members[0].customAvatar = urlToPersist;
        }
        _mutatedCustomVisitorIds.add(v.id);
        void saveCustomVisitorsToStorage();
        rebuildVisitorsList();
      }
    }
    syncChatBubbleAvatars();
    return true;
  }

  function resetVisitorCustomAvatarById(visitorId) {
    const v = findVisitorById(visitorId);
    if (!v) return false;
    const members = getVisitorMembers(v);
    const targetNames = Array.from(new Set(members.flatMap(m => [m.mvuKey, m.name, ...(m.aliases || [])]).filter(Boolean)));
    targetNames.forEach(n => {
      _avatarsDirtyKeys.add(n);
      delete _customAvatarsMap[n];
      if (v.isCustom) {
        delete DEFAULT_AVATARS[n];
        delete state.avatars[n];
      } else if (DEFAULT_AVATARS[n]) {
        state.avatars[n] = DEFAULT_AVATARS[n];
      } else {
        delete state.avatars[n];
      }
    });
    void saveAvatarsToStorage();
    if (v.isCustom) {
      const idx = CUSTOM_VISITORS.findIndex(x => x && x.id === v.id);
      if (idx >= 0) {
        delete CUSTOM_VISITORS[idx].customAvatar;
        if (Array.isArray(CUSTOM_VISITORS[idx].members) && CUSTOM_VISITORS[idx].members[0]) {
          delete CUSTOM_VISITORS[idx].members[0].customAvatar;
        }
        _mutatedCustomVisitorIds.add(v.id);
        void saveCustomVisitorsToStorage();
        rebuildVisitorsList();
      }
    }
    syncChatBubbleAvatars();
    return true;
  }

  // ==================== 7. 壁纸、SVG 图标与样式定义 ====================
  function svgBgUrl(svgStr) {
    return `url('data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr.trim())}')`;
  }

  const WALLPAPERS = [
    {
      id: 'alpine_dawn',
      name: '晨曦山峦',
      preview: 'linear-gradient(180deg, #16213e 0%, #3d5a80 44%, #d69f7e 74%, #181c2b 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#111a33"/><stop offset="42%" stop-color="#334e75"/>
              <stop offset="70%" stop-color="#ce9276"/><stop offset="100%" stop-color="#151926"/>
            </linearGradient>
            <radialGradient id="sun" cx="68%" cy="44%" r="38%">
              <stop offset="0%" stop-color="#ffebd0" stop-opacity="0.78"/><stop offset="100%" stop-color="#e59d7a" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sky)"/>
          <circle cx="268" cy="370" r="175" fill="url(#sun)"/>
          <path d="M0 515 L80 426 L160 478 L258 390 L342 460 L390 428 L390 844 L0 844 Z" fill="#28334d" opacity="0.9"/>
          <path d="M0 590 L108 508 L198 556 L308 472 L390 538 L390 844 L0 844 Z" fill="#1b2236"/>
          <path d="M0 680 L132 618 L256 662 L390 600 L390 844 L0 844 Z" fill="#101524"/>
        </svg>
      `),
    },
    {
      id: 'violet_twilight',
      name: '暮紫星穹',
      preview: 'linear-gradient(180deg, #120c29 0%, #30195b 48%, #702670 80%, #10091c 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="vt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0f0a24"/><stop offset="48%" stop-color="#2c1657"/>
              <stop offset="78%" stop-color="#68246c"/><stop offset="100%" stop-color="#0d0718"/>
            </linearGradient>
            <radialGradient id="gl" cx="50%" cy="38%" r="48%">
              <stop offset="0%" stop-color="#d8b4fe" stop-opacity="0.34"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="390" height="844" fill="url(#vt)"/>
          <circle cx="195" cy="310" r="210" fill="url(#gl)"/>
          <g fill="#fff" opacity="0.65">
            <circle cx="62" cy="112" r="1.4"/><circle cx="132" cy="78" r="1.1"/><circle cx="290" cy="105" r="1.6"/>
            <circle cx="332" cy="184" r="1.1"/><circle cx="88" cy="212" r="1.2"/><circle cx="235" cy="160" r="1.3"/>
          </g>
          <path d="M0 610 Q 115 545 215 595 T 390 570 L 390 844 L 0 844 Z" fill="#1b0e33" opacity="0.92"/>
          <path d="M0 700 Q 145 645 275 692 T 390 668 L 390 844 L 0 844 Z" fill="#0d0718"/>
        </svg>
      `),
    },
    {
      id: 'sky_clouds',
      name: '晴空微云',
      preview: 'linear-gradient(180deg, #1b5aa3 0%, #589ed3 54%, #bcdcf4 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#174e91"/><stop offset="52%" stop-color="#4c8fc8"/><stop offset="100%" stop-color="#c0dff5"/>
            </linearGradient>
            <radialGradient id="cld" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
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
      id: 'forest_mist',
      name: '静谧森雾',
      preview: 'linear-gradient(180deg, #11282c 0%, #244e4f 52%, #0a191b 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="fm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0f2428"/><stop offset="50%" stop-color="#254f4e"/><stop offset="100%" stop-color="#0a1618"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#fm)"/>
          <path d="M0 540 Q 110 490 210 535 T 390 520 L 390 844 L 0 844 Z" fill="#173536" opacity="0.86"/>
          <path d="M0 640 Q 140 595 260 645 T 390 620 L 390 844 L 0 844 Z" fill="#0d2224"/>
        </svg>
      `),
    },
    {
      id: 'slate_minimal',
      name: '深岩极简',
      preview: 'linear-gradient(180deg, #1d222e 0%, #2c3342 55%, #11141c 100%)',
      bgValue: svgBgUrl(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#202532"/><stop offset="55%" stop-color="#2b3242"/><stop offset="100%" stop-color="#10131b"/>
            </linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#sm)"/>
          <circle cx="310" cy="180" r="185" fill="#ffffff" opacity="0.045"/>
          <circle cx="70" cy="680" r="215" fill="#ffffff" opacity="0.032"/>
        </svg>
      `),
    },
  ];

  function applyHomeWallpaper(screenEl, parsed) {
    if (!screenEl) return;
    const festObj = parsed ? getFestivalThemeForDate(parsed.year, parsed.month, parsed.day) : null;
    if (festObj && state.config.festivalWallpaper !== false) {
      screenEl.style.backgroundImage = festObj.theme.bg;
      screenEl.style.backgroundSize = 'cover';
      screenEl.style.backgroundPosition = 'center';
      return;
    }
    if (state.config.customWallpaper) {
      screenEl.style.backgroundImage = `linear-gradient(180deg, rgba(10,12,24,0.22), rgba(10,12,24,0.42)), url('${state.config.customWallpaper.replace(/'/g, "\\'")}')`;
      screenEl.style.backgroundSize = 'cover';
      screenEl.style.backgroundPosition = 'center';
      return;
    }
    const wp = WALLPAPERS.find(w => w.id === state.config.wallpaperPreset) || WALLPAPERS[0];
    screenEl.style.backgroundImage = wp.bgValue;
    screenEl.style.backgroundSize = 'cover';
    screenEl.style.backgroundPosition = 'center';
  }

  // ==================== 5.6 神社双子（雪织 & 雪铃）与【雪扉秘境】三段式解锁引擎 ====================
  const SNOWGATE_EARLY_UNLOCK_FEE = 100000;
  let _shrineTwinsCache = null;
  function defaultShrineState() {
    return {
      introPlayed: false,
      pairNames: [],
      pilgrimageDone: false,
      twinsLoreUnlocked: false,
      doorTaskActive: false,
      doorStorySent: false,
      doorStoryFloor: -1,
      paidEarlyUnlock: false,
      snowgateUnlocked: false,
    };
  }
  function ensureShrineState() {
    if (!state.shrineState || typeof state.shrineState !== 'object') {
      state.shrineState = defaultShrineState();
    }
    const ss = state.shrineState;
    if (!Array.isArray(ss.pairNames)) ss.pairNames = [];
    return ss;
  }
  async function loadShrineTwinsConfig() {
    if (_shrineTwinsCache) return _shrineTwinsCache;
    try {
      const data = await fetchJsonWithRetry('data/shrine_twins.json');
      if (data && Array.isArray(data.members)) {
        _shrineTwinsCache = data;
        return data;
      }
    } catch (e) {
      console.warn('[st-phone] 加载 data/shrine_twins.json 失败:', e);
    }
    return null;
  }
  function getConqueredHeroinesForShrine() {
    const names = [...FIXED_CHAR_NAMES];
    const others = typeof getOtherCharNames === 'function' ? getOtherCharNames() : [];
    others.forEach(n => {
      if (n && n !== '雪织' && n !== '雪铃' && !names.includes(n)) names.push(n);
    });
    const out = [];
    names.forEach(name => {
      const rec = getCharRecord(name);
      if (!rec) return;
      const aff = Number(rec.好感度) || 0;
      const hyp = Number(rec.催眠度) || 0;
      if (aff >= 80 || hyp >= 80) {
        out.push({ name, aff, hyp, score: Math.max(aff, hyp) * 1000 + aff + hyp });
      }
    });
    out.sort((a, b) => b.score - a.score);
    return out;
  }
  function isShrineSecretDoorThresholdMet() {
    const r1 = getCharRecord('雪织');
    const r2 = getCharRecord('雪铃');
    const check = r => r && ((Number(r.好感度) || 0) >= 60 || (Number(r.催眠度) || 0) >= 80);
    return Boolean(check(r1) || check(r2));
  }
  let _shrineIntroBlobUrl = '';
  let _shrineIntroPreloadPromise = null;
  function preloadShrineIntroVideo() {
    if (_shrineIntroBlobUrl || _shrineIntroPreloadPromise) return;
    const videoUrl = GH_REPO_BASE + 'assets/shrine_intro.mp4';
    // 先挂 preload hint 加速底层连接
    try {
      const targetDoc = uiDoc || parentDoc;
      if (targetDoc && targetDoc.head && !targetDoc.querySelector('link[data-shrine-preload="1"]')) {
        const lk = targetDoc.createElement('link');
        lk.rel = 'preload';
        lk.as = 'video';
        lk.href = videoUrl;
        lk.dataset.shrinePreload = '1';
        targetDoc.head.appendChild(lk);
      }
    } catch {}
    _shrineIntroPreloadPromise = fetch(videoUrl)
      .then(r => (r.ok ? r.blob() : null))
      .then(blob => {
        if (blob && blob.size > 10000) {
          _shrineIntroBlobUrl = URL.createObjectURL(blob);
          // 顺便在内存里预解码首帧，保证开屏 0 毫秒起播
          try {
            const v = document.createElement('video');
            v.muted = true;
            v.preload = 'auto';
            v.src = _shrineIntroBlobUrl;
            v.load();
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => { _shrineIntroPreloadPromise = null; });
  }

  function evaluateShrineProgression({ onPhoneOpen = false } = {}) {
    const ss = ensureShrineState();
    let changed = false;

    // 阶段 1：任意 >= 1 位女角色满足好感>=80 或 催眠>=80 -> 立刻后台静默预加载开屏动画，下次开小手机 0ms 秒播！
    const conquered = getConqueredHeroinesForShrine();
    if (!ss.introPlayed && conquered.length >= 1) {
      ss.pairNames = conquered.slice(0, 1).map(x => x.name);
      preloadShrineIntroVideo();
      if (onPhoneOpen && !state.shrineIntroOverlay) {
        state.shrineIntroOverlay = true;
      }
      changed = true;
    }

    // 阶段 2：雪织或雪铃达到好感>=60 或 催眠>=80 -> 先挂起“两姐妹带你进神社内部看门”高优先级任务（不直接亮软件！）
    if (!ss.snowgateUnlocked && isShrineSecretDoorThresholdMet()) {
      if (!ss.doorTaskActive) {
        ss.doorTaskActive = true;
        changed = true;
      }
      if (!ss.twinsLoreUnlocked) {
        ss.twinsLoreUnlocked = true;
        changed = true;
      }
    }

    // 阶段 3：玩家已发送“进神社内部看门”正文引导，且聊天楼层已经往前推进（正文已生成）-> 正式点亮【雪扉秘境】App！
    const curFloor = getCurrentChatMessageCount();
    if (ss.doorStorySent && !ss.snowgateUnlocked && ss.doorStoryFloor >= 0 && curFloor > ss.doorStoryFloor) {
      ss.snowgateUnlocked = true;
      ss.doorTaskActive = false;
      changed = true;
      try {
        if (typeof toastr !== 'undefined' && toastr.success) {
          toastr.success('神社禁门已与神秘小手机产生共鸣！桌面新软件【雪扉秘境】已正式点亮！', '⛩️ 雪扉秘境解锁');
        }
      } catch {}
    }

    if (changed) syncPhoneToChatMetadata();
  }

  async function unlockShrineTwinsLoreAndMvu() {
    const cfg = await loadShrineTwinsConfig();
    if (!cfg) return { ok: false, msg: '未找到 data/shrine_twins.json' };
    try {
      const bookName = await getPrimaryLorebookName();
      if (bookName) {
        for (const m of cfg.members) {
          await upsertLorebookEntry(bookName, {
            matchFn: e => String(e?.name || e?.comment || '').trim() === m.loreEntryName,
            title: m.loreEntryName,
            keys: m.loreKeys,
            content: m.loreContent,
            order: m.loreOrder || 115,
          });
        }
      }
      // 同步建档到 MVU「其他角色.雪织 / 雪铃」（不覆盖已有好感/催眠进度）
      const initOne = (othersObj, m) => {
        if (!othersObj[m.mvuKey] || typeof othersObj[m.mvuKey] !== 'object') {
          othersObj[m.mvuKey] = JSON.parse(JSON.stringify(m.mvuInitial));
          return true;
        }
        return false;
      };
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data?.stat_data) {
          if (!data.stat_data.其他角色 || typeof data.stat_data.其他角色 !== 'object') data.stat_data.其他角色 = {};
          let chg = false;
          cfg.members.forEach(m => { if (initOne(data.stat_data.其他角色, m)) chg = true; });
          if (chg) await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
        }
      }
      if (typeof updateVariablesWith === 'function') {
        await updateVariablesWith(vars => {
          if (!vars.stat_data) vars.stat_data = {};
          if (!vars.stat_data.其他角色 || typeof vars.stat_data.其他角色 !== 'object') vars.stat_data.其他角色 = {};
          cfg.members.forEach(m => initOne(vars.stat_data.其他角色, m));
          return vars;
        }, { type: 'chat' });
      }
      if (state.statData) {
        if (!state.statData.其他角色 || typeof state.statData.其他角色 !== 'object') state.statData.其他角色 = {};
        cfg.members.forEach(m => initOne(state.statData.其他角色, m));
      }
      const ss = ensureShrineState();
      ss.twinsLoreUnlocked = true;
      syncPhoneToChatMetadata(true);
      return { ok: true, msg: '已解锁「雪织」与「雪铃」世界书并完成 MVU 建档' };
    } catch (e) {
      return { ok: false, msg: '解锁雪织&雪铃失败：' + e.message };
    }
  }

  async function triggerShrinePilgrimage() {
    if (state.shrineBusy) return;
    state.shrineBusy = true;
    render();
    try {
      const ss = ensureShrineState();
      const conquered = getConqueredHeroinesForShrine();
      const companions = ss.pairNames.filter(Boolean).length >= 1
        ? ss.pairNames.filter(Boolean)
        : (conquered.length >= 1 ? conquered.slice(0, 1).map(x => x.name) : ['日高舞夜']);
      ss.pairNames = companions;
      ss.introPlayed = true;
      ss.pilgrimageDone = true;

      await unlockShrineTwinsLoreAndMvu();

      // 精准检测深催眠违和感条件：仅当随行女伴「催眠度 >= 80 且 好感度 < 40」时触发两神女察觉违和感
      const discordant = companions.filter(n => {
        const r = getCharRecord(n);
        if (!r) return false;
        return (Number(r.催眠度) || 0) >= 80 && (Number(r.好感度) || 0) < 40;
      });
      const discordHint = discordant.length
        ? `（特别提示：同行者中「${discordant.join('、')}」处于高催眠低好感状态，天生自带神力的雪织与雪铃在近距离赐予圣水时，会敏锐地察觉到她笑容背后“心底像被厚雪埋住般空荡、看主角眼神宛如信徒仰望神明”的微妙违和感，并不懂世事地天真发问。）`
        : `（随行女伴对主角怀有真挚好感，半山腰护山神力毫无阻拦地温和放行，整场参拜静谧而温馨。）`;

      const companionJoin = companions.map(n => `「${n}」`).join('与');
      const companionTarget = companions.length > 1 ? '二位女伴' : `「${companions[0]}」`;
      const promptText = `我顺着小手机雪夜异频神谕的指引，带着${companionJoin}一同登上樱川后山，穿过红鸟居来到静谧幽深的樱川红鸟居小神社祈祷参拜。踏入神社内廊后，我们第一次见到了镇守此地的白毛长发及腰双胞胎神女——强装端庄实则纯情呆萌的姐姐「雪织」与天然粘人好奇宝宝妹妹「雪铃」。两姐妹将用雪白双脚浸泡山雪水制成的纯洁圣水赐予我们安神抚躁，同时她们对我们身上的现代物件一无所知。${discordHint}请描写我携${companionTarget}上山参拜、初遇雪织与雪铃并接受圣水祈福的完整剧情。`;

      syncPhoneToChatMetadata(true);
      const ok = appendToTavernInput(promptText);
      if (ok) {
        state.isOpen = false;
        state.shrineIntroOverlay = false;
      }
      try { if (typeof toastr !== 'undefined' && toastr.success) toastr.success('雪织 & 雪铃世界书已自动解锁！参拜剧情已填入输入框。', '⛩️ 携姝参拜'); } catch {}
    } finally {
      state.shrineBusy = false;
      render();
    }
  }

  async function triggerShrineSecretDoorStory() {
    if (state.shrineBusy) return;
    state.shrineBusy = true;
    render();
    try {
      const ss = ensureShrineState();
      const cfg = await loadShrineTwinsConfig();
      if (cfg?.secretDoorLore) {
        const bookName = await getPrimaryLorebookName();
        if (bookName) {
          await upsertLorebookEntry(bookName, {
            matchFn: e => String(e?.name || e?.comment || '').trim() === cfg.secretDoorLore.entryName,
            title: cfg.secretDoorLore.entryName,
            keys: cfg.secretDoorLore.keys,
            content: cfg.secretDoorLore.content,
            order: cfg.secretDoorLore.order || 117,
          });
        }
      }
      const r1 = getCharRecord('雪织') || {};
      const r2 = getCharRecord('雪铃') || {};
      const byHypno = Math.max(Number(r1.催眠度) || 0, Number(r2.催眠度) || 0) >= 80 && Math.max(Number(r1.好感度) || 0, Number(r2.好感度) || 0) < 60;
      const toneHint = byHypno
        ? '在 Lv.5 深度认知覆写下，雪织与雪铃早已把主角奉为降临此地的至高真神；姐妹俩虔诚而羞涩地一左一右牵着主角，带他穿过本殿帘幕，走向神社最深处。'
        : '经过无数次温和陪伴与信赖积累，雪织与雪铃终于把主角视作老奶奶去世后唯一能全然托付心事的人；姐姐雪织红着耳根强装镇定，妹妹雪铃紧紧牵住主角袖子，一左一右带他走进本殿最深处。';

      const promptText = `${toneHint}在神社最深处的禁地里，立着一扇贴满褪色朱红注连绳、从姐妹俩出生到现在 25 年来从未打开过的漆黑古老门扉——她们轻声向我坦白了从出生到现在一直没出过神社一步的真正秘密：门后是一个独立于现世之外的异境小世界，而她们天生便是镇守这扇门的神女。就在我走近这扇禁门的瞬间，口袋里的神秘小手机突然发烫震动，屏幕闪烁起雪白与朱红交织的奇异光纹，与禁门产生了强烈共鸣。请描写雪织与雪铃带我进入神社内部揭开未启禁门秘密、以及小手机与门后小世界发生共鸣的完整剧情。（完成本轮正文后，小手机将正式点亮隐藏软件【雪扉秘境】！）`;

      ss.doorTaskActive = true;
      ss.doorStorySent = true;
      ss.doorStoryFloor = getCurrentChatMessageCount();
      syncPhoneToChatMetadata(true);

      const ok = appendToTavernInput(promptText);
      if (ok) state.isOpen = false;
      try { if (typeof toastr !== 'undefined' && toastr.info) toastr.info('已将「神社内部未启之门」剧情写入输入框！看完这段正文后再打开手机，【雪扉秘境】将正式点亮！', '⛩️ 神社深处'); } catch {}
    } finally {
      state.shrineBusy = false;
      render();
    }
  }

  function confirmUnlockSnowgateNow() {
    const ss = ensureShrineState();
    ss.introPlayed = true;
    ss.twinsLoreUnlocked = true;
    ss.pilgrimageDone = true;
    ss.doorTaskActive = false;
    ss.doorStorySent = true;
    ss.snowgateUnlocked = true;
    syncPhoneToChatMetadata(true);
    try { if (typeof toastr !== 'undefined' && toastr.success) toastr.success('桌面新软件【雪扉秘境】已正式点亮！快回主屏体验吧！', '⛩️ 解锁成功'); } catch {}
    state.activeApp = 'home';
    render();
  }

  async function payUnlockSnowgateEarly() {
    if (state.shrineBusy) return;
    const ss = ensureShrineState();
    if (ss.snowgateUnlocked) {
      state.activeApp = 'home';
      render();
      return;
    }
    const prof = getProfileDataFromMvu();
    const curYen = Number(prof?.yen) || 0;
    if (curYen < SNOWGATE_EARLY_UNLOCK_FEE) {
      const diff = SNOWGATE_EARLY_UNLOCK_FEE - curYen;
      const msg = `日元不足！提前解锁【雪扉秘境】需缴纳 ¥${SNOWGATE_EARLY_UNLOCK_FEE.toLocaleString()} 参加费（还差 ¥${diff.toLocaleString()}）`;
      try { if (typeof toastr !== 'undefined' && toastr.warning) toastr.warning(msg, '💴 余额不足'); } catch {}
      state.questsToast = msg;
      render();
      return;
    }
    state.shrineBusy = true;
    render();
    try {
      await mutateMvuPlayer(p => {
        p.金钱 = Math.max(0, (Number(p.金钱) || 0) - SNOWGATE_EARLY_UNLOCK_FEE);
      });
      ss.paidEarlyUnlock = true;
      ss.doorTaskActive = false;
      ss.snowgateUnlocked = true;
      syncPhoneToChatMetadata(true);
      try {
        if (typeof toastr !== 'undefined' && toastr.success) {
          toastr.success(`已缴纳 ¥${SNOWGATE_EARLY_UNLOCK_FEE.toLocaleString()} 参加费！桌面隐藏软件【雪扉秘境】已提前解锁！`, '⛩️ 提前解锁成功');
        }
      } catch {}
      state.activeApp = 'home';
    } finally {
      state.shrineBusy = false;
      render();
    }
  }

  function renderSnowgateEarlyPayCardHtml(curYen) {
    const canAfford = curYen >= SNOWGATE_EARLY_UNLOCK_FEE;
    const diff = Math.max(0, SNOWGATE_EARLY_UNLOCK_FEE - curYen);
    return `
      <div class="shrine-quest-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
          <span class="shrine-quest-pill">💴 隐藏条件 · 秘境提前入场</span>
          <span style="font-size:9.5px;color:${canAfford ? '#6ee7b7' : '#fde68a'};font-weight:700;">当前持有 ¥${curYen.toLocaleString()}</span>
        </div>
        <div style="font-size:13px;font-weight:900;margin-bottom:4px;">雪扉秘境 · 缴纳参加费提前解锁</div>
        <div style="font-size:10.5px;color:#e2e8f0;line-height:1.5;">
          除了将「雪织」或「雪铃」好感度提升至 <strong>60</strong>（或催眠度 ≥ 80）免费开启内殿禁门外，你也可以直接缴纳 <strong style="color:#fde047;">¥100,000 日元</strong> 参加费，立即提前点亮桌面隐藏游戏<strong>【雪扉秘境】</strong>！
        </div>
        <button type="button" class="shrine-quest-btn" style="background:${canAfford ? 'linear-gradient(135deg,#d97706,#f59e0b)' : 'linear-gradient(135deg,#475569,#334155)'};" data-shrine-pay-unlock="1" ${state.shrineBusy || !canAfford ? 'disabled' : ''}>
          ${state.shrineBusy ? '⏳ 正在缴纳参加费并点亮秘境...' : (canAfford ? '💴 缴纳 ¥100,000 参加费 · 立即提前解锁【雪扉秘境】' : `💴 日元不足（还差 ¥${diff.toLocaleString()}）`)}
        </button>
      </div>`;
  }

  function getShrineQuestCardHtml() {
    const ss = ensureShrineState();
    const curYen = Number(getProfileDataFromMvu()?.yen) || 0;
    const cards = [];
    // 优先级 1：已播开屏动画但尚未前往参拜
    if (ss.introPlayed && !ss.pilgrimageDone) {
      const companions = ss.pairNames.filter(Boolean);
      const companionHtml = companions.length >= 2
        ? `<strong style="color:#fda4af;">${esc(companions[0])}</strong> 与 <strong style="color:#fda4af;">${esc(companions[1])}</strong>`
        : `<strong style="color:#fda4af;">${esc(companions[0] || '心仪女伴')}</strong>`;
      const btnLabel = companions.length >= 2
        ? '⛩️ 一键携二位前往神社参拜（解锁双子世界书）'
        : `⛩️ 一键携${esc(companions[0] || '女伴')}前往神社参拜（解锁双子世界书）`;
      cards.push(`
        <div class="shrine-quest-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
            <span class="shrine-quest-pill">⛩️ 高优先级 · 神社神隐主线</span>
            <span style="font-size:9.5px;color:#7dd3fc;font-weight:700;">解锁双子世界书</span>
          </div>
          <div style="font-size:13px;font-weight:900;margin-bottom:4px;">雪夜红鸟居 · 携姝参拜</div>
          <div style="font-size:10.5px;color:#e2e8f0;line-height:1.5;">
            灵契已成，神秘小手机截获了来自樱川后山红鸟居神社的奇异雪笺。挑选合适时机，带着 ${companionHtml} 一同上山祈祷参拜吧！
          </div>
          <button type="button" class="shrine-quest-btn" data-shrine-pilgrimage="1" ${state.shrineBusy ? 'disabled' : ''}>
            ${state.shrineBusy ? '⏳ 正在写入雪织 & 雪铃世界书...' : btnLabel}
          </button>
        </div>`);
    }
    // 优先级 2：雪织/雪铃好感≥60 或 催眠≥80，先走两姐妹带你进神社内部的正文再点亮【雪扉秘境】
    if (!ss.snowgateUnlocked && (ss.doorTaskActive || isShrineSecretDoorThresholdMet())) {
      cards.push(`
        <div class="shrine-quest-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
            <span class="shrine-quest-pill">🚪 高优先级 · 神社内部秘辛</span>
            <span style="font-size:9.5px;color:#fde68a;font-weight:700;">${ss.doorStorySent ? '正文推进后自动点亮' : '需先体验内殿正文'}</span>
          </div>
          <div style="font-size:13px;font-weight:900;margin-bottom:4px;">神社深处 · 未启之门</div>
          <div style="font-size:10.5px;color:#e2e8f0;line-height:1.5;">
            雪织与雪铃已对你彻底敞开心扉，愿意带你走进本殿最深处，亲眼看看那扇她们从出生到现在 25 年从未打开过的门——以及小手机随之觉醒的全新软件<strong>【雪扉秘境】</strong>！
          </div>
          <button type="button" class="shrine-quest-btn" data-shrine-door="1" ${state.shrineBusy ? 'disabled' : ''}>
            ${state.shrineBusy ? '⏳ 正在写入内殿秘境设定...' : (ss.doorStorySent ? '✍ 重新填入「随双子进神社内部」剧情' : '✨ 随雪织与雪铃进入神社内部（生成正文）')}
          </button>
          ${ss.doorStorySent ? `<button type="button" class="shrine-quest-btn" style="margin-top:6px;background:linear-gradient(135deg,#047857,#0ea5e9);" data-shrine-confirm-app="1">✅ 我已看完神社内部正文 · 立即点亮【雪扉秘境】</button>` : ''}
        </div>`);
    } else if (!ss.snowgateUnlocked && (ss.pilgrimageDone || curYen >= SNOWGATE_EARLY_UNLOCK_FEE)) {
      // 隐藏条件 2：尚未达到好感≥60免费门槛时，参拜后常驻展示、或持有≥10万日元时直接浮现提前解锁入口
      cards.push(renderSnowgateEarlyPayCardHtml(curYen));
    }
    return cards.join('');
  }

  async function syncShrineLorebookForCurrentSave(forceRemove = false) {
    const ss = ensureShrineState();
    try {
      const bookName = await getPrimaryLorebookName();
      if (!bookName) return;
      const cfg = await loadShrineTwinsConfig();
      if (!cfg) return;
      const twinNames = cfg.members.map(m => m.loreEntryName);
      const doorName = cfg.secretDoorLore?.entryName || '雪扉秘境_神社禁门设定';
      if (forceRemove || !ss.twinsLoreUnlocked) {
        await deleteMatchingLorebookEntries(bookName, e => {
          const nm = String(e?.name || e?.comment || '').trim();
          return twinNames.includes(nm) || nm === doorName;
        });
      } else {
        for (const m of cfg.members) {
          await upsertLorebookEntry(bookName, {
            matchFn: e => String(e?.name || e?.comment || '').trim() === m.loreEntryName,
            title: m.loreEntryName,
            keys: m.loreKeys,
            content: m.loreContent,
            order: m.loreOrder || 115,
          });
        }
        if (ss.doorStorySent || ss.snowgateUnlocked) {
          if (cfg.secretDoorLore) {
            await upsertLorebookEntry(bookName, {
              matchFn: e => String(e?.name || e?.comment || '').trim() === doorName,
              title: doorName,
              keys: cfg.secretDoorLore.keys,
              content: cfg.secretDoorLore.content,
              order: cfg.secretDoorLore.order || 117,
            });
          }
        } else {
          await deleteMatchingLorebookEntries(bookName, e => String(e?.name || e?.comment || '').trim() === doorName);
        }
      }
    } catch (e) {
      console.warn('[st-phone] syncShrineLorebookForCurrentSave 异常:', e);
    }
  }

  function renderShrineIntroOverlayHtml() {
    if (!state.shrineIntroOverlay) return '';
    const ss = ensureShrineState();
    const companions = ss.pairNames.filter(Boolean);
    const companionHtml = companions.length >= 2
      ? `<span class="shrine-intro-pair">「${esc(companions[0])}」</span> 与 <span class="shrine-intro-pair">「${esc(companions[1])}」</span>`
      : `<span class="shrine-intro-pair">「${esc(companions[0] || '心仪女伴')}」</span>`;
    const videoUrl = _shrineIntroBlobUrl || (GH_REPO_BASE + 'assets/shrine_intro.mp4');
    return `
      <div class="shrine-intro-overlay">
        <video class="shrine-intro-video" src="${esc(videoUrl)}" autoplay muted playsinline preload="auto"></video>
        <div class="shrine-intro-vignette"></div>
        <button type="button" class="shrine-intro-skip" data-shrine-intro-done="1">跳过 ✕</button>
        <div class="shrine-intro-card">
          <div class="shrine-intro-tag">✦ 未知频段 · 樱川后山雪笺 ✦</div>
          <div class="shrine-intro-title">灵契已成，雪门初启</div>
          <div class="shrine-intro-desc">
            请择良时，携 ${companionHtml} 共赴后山红鸟居神社祈祷参拜。<br/>
            <span style="font-size:9.8px;color:#94a3b8;">※ 收下后将在「系统任务」顶端生成高优先级参拜任务，供你随时出发</span>
          </div>
          <button type="button" class="shrine-intro-btn" data-shrine-intro-done="1">⛩️ 收下神谕 · 铭记此约</button>
        </div>
      </div>`;
  }

  const ICONS = {
    signal: `<svg width="14" height="11" viewBox="0 0 16 12" fill="currentColor"><rect x="0" y="8" width="2.5" height="4" rx="0.8"/><rect x="4.2" y="5.5" width="2.5" height="6.5" rx="0.8"/><rect x="8.4" y="3" width="2.5" height="9" rx="0.8"/><rect x="12.6" y="0.5" width="2.5" height="11.5" rx="0.8"/></svg>`,
    wifi: `<svg width="14" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.2 9.2 0 0 1 13 0"/><path d="M4.2 7a5.4 5.4 0 0 1 7.6 0"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    battery: `<svg width="20" height="11" viewBox="0 0 24 12" fill="none"><rect x="0.8" y="1" width="19.4" height="10" rx="2.6" stroke="currentColor" stroke-width="1.3" opacity="0.85"/><rect x="2.6" y="2.8" width="14.2" height="6.4" rx="1.2" fill="currentColor"/><path d="M21.8 4.2v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/></svg>`,
    characters: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="10" cy="8.2" r="3.5" fill="#fff"/><path d="M3.8 19.2c0-3.1 2.8-5.3 6.2-5.3s6.2 2.2 6.2 5.3v.6H3.8v-.6z" fill="#fff"/><path d="M17.8 9.2c1-.9 2.5-.8 3.3.2.8.9.7 2.3-.2 3.2l-3.1 2.9-3.1-2.9c-.9-.9-1-2.3-.2-3.2.8-1 2.3-1.1 3.3-.2z" fill="#fde047"/></svg>`,
    timetable: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="16" rx="3" fill="#fff" fill-opacity="0.95"/><rect x="3" y="4.5" width="18" height="5" rx="2" fill="#4f46e5"/><circle cx="7.5" cy="3.5" r="1.2" fill="#fff"/><circle cx="16.5" cy="3.5" r="1.2" fill="#fff"/><rect x="6" y="12" width="3.5" height="2.6" rx="0.8" fill="#6366f1"/><rect x="10.8" y="12" width="3.5" height="2.6" rx="0.8" fill="#a5b4fc"/><rect x="15.5" y="12" width="2.8" height="2.6" rx="0.8" fill="#6366f1"/><rect x="6" y="16" width="5.5" height="2.4" rx="0.8" fill="#c7d2fe"/><rect x="12.8" y="16" width="5.5" height="2.4" rx="0.8" fill="#818cf8"/></svg>`,
    wechat: `<svg width="31" height="31" viewBox="0 0 24 24" fill="#fff"><path d="M9.2 4.3C5.1 4.3 1.8 7.1 1.8 10.6c0 1.9 1 3.7 2.7 4.8l-.7 2.3 2.5-1.3c.9.2 1.9.4 2.9.4.3 0 .6 0 .9-.1-.2-.6-.3-1.2-.3-1.9 0-3.3 3-6 6.8-6 .3 0 .7 0 1 .1C16.8 6.3 13.3 4.3 9.2 4.3zm-2.4 5.1a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4.8 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/><path d="M16.5 9.9c-3.2 0-5.8 2.2-5.8 4.9s2.6 4.9 5.8 4.9c.7 0 1.4-.1 2.1-.3l2 1-.5-1.9c1.3-.9 2.2-2.2 2.2-3.7 0-2.7-2.6-4.9-5.8-4.9zm-1.9 4.2a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76zm3.8 0a.88.88 0 1 1 0-1.76.88.88 0 0 1 0 1.76z"/></svg>`,
    weibo: `<svg width="34" height="34" viewBox="0 0 36 36" fill="none"><path d="M23.2 8.2c3.5.4 6.2 3.1 6.6 6.6" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M23.5 11.8c1.7.3 3 1.6 3.3 3.3" stroke="#f97316" stroke-width="2.1" stroke-linecap="round"/><path d="M16.2 11.4c-3.6 1.5-8.9 6.1-8.9 10.6 0 4.4 4.8 7.5 11.1 7.5 7 0 12.1-3.6 12.1-7.8 0-2.3-1.9-3.9-4.5-4.1.7-1.7.1-3.4-1.7-3.8-1.4-.3-3.1.2-4.6 1 .5-2.1-.6-4.6-3.5-3.4z" fill="#e6162d"/><ellipse cx="17.1" cy="22.1" rx="6.6" ry="4.5" fill="#fff"/><circle cx="15.9" cy="22.2" r="2.9" fill="#18181b"/><circle cx="14.9" cy="21.2" r="1" fill="#fff"/><circle cx="17.2" cy="23.1" r="0.55" fill="#fff"/></svg>`,
    settings: `<svg width="31" height="31" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.6" stroke="#f8fafc" stroke-width="2.4" stroke-dasharray="2.5 2.05"/><circle cx="12" cy="12" r="6" fill="#f1f5f9" stroke="#475569" stroke-width="1.4"/><circle cx="12" cy="12" r="2.5" fill="#334155"/></svg>`,
    jobs: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><rect x="3" y="7" width="18" height="13" rx="3" fill="#fff" fill-opacity="0.96"/><path d="M8.5 7V5.4A1.9 1.9 0 0 1 10.4 3.5h3.2a1.9 1.9 0 0 1 1.9 1.9V7" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><path d="M3 12.2h18" stroke="#2563eb" stroke-width="1.6"/><rect x="9.6" y="10.8" width="4.8" height="3" rx="1" fill="#f97316"/></svg>`,
    darknet: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="5.2" fill="rgba(16,185,129,0.16)" stroke="#34d399" stroke-width="1.5"/><path d="M12 7.2v9.6M7.2 12h9.6" stroke="#10b981" stroke-width="1.2" stroke-opacity="0.75"/><circle cx="12" cy="12" r="2" fill="#f43f5e"/></svg>`,
    profile: `<svg width="31" height="31" viewBox="0 0 28 28" fill="none"><rect x="3" y="5.5" width="22" height="17" rx="4" fill="rgba(255,255,255,0.12)" stroke="#fde68a" stroke-width="1.6"/><path d="M3 10.2h22" stroke="#fde68a" stroke-width="1.4" stroke-opacity="0.65"/><circle cx="9.5" cy="16" r="2.3" fill="#fde68a"/><path d="M6.3 20.4c0-1.6 1.4-2.7 3.2-2.7s3.2 1.1 3.2 2.7" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M15.5 14.8h6M15.5 18.2h4.2" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.9"/></svg>`,
    peek: `<svg width="30" height="30" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="9.5" fill="rgba(255,255,255,0.16)" stroke="#fff" stroke-width="1.7"/><circle cx="14" cy="14" r="5.4" fill="#fdf2f8" stroke="#fbcfe8" stroke-width="1.2"/><path d="M14 16.7s-2.7-1.75-2.7-3.45c0-.95.75-1.65 1.6-1.65.52 0 .92.26 1.1.64.18-.38.58-.64 1.1-.64.85 0 1.6.7 1.6 1.65 0 1.7-2.7 3.45-2.7 3.45z" fill="#db2777"/><circle cx="16.4" cy="11.2" r="1.05" fill="#fff"/><path d="M21.8 5.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" fill="#fde047"/></svg>`,
    visitor: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M12 2.5l2.3 6.2L20.5 11l-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3L12 2.5z" fill="#fff" stroke="#fde68a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="19" cy="5" r="1.5" fill="#fde68a"/><circle cx="5.2" cy="18.2" r="1.1" fill="#fbcfe8"/></svg>`,
    map: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M3 6.5l5.5-2.2 7 2.4L21 4.5v13l-5.5 2.2-7-2.4L3 19.5v-13z" fill="rgba(255,255,255,0.22)" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 4.3v13M15.5 6.7v13" stroke="#fff" stroke-width="1.5" stroke-opacity="0.8"/><path d="M12 7.2a2.5 2.5 0 0 0-2.5 2.5c0 2 2.5 4.6 2.5 4.6s2.5-2.6 2.5-4.6A2.5 2.5 0 0 0 12 7.2z" fill="#fde047" stroke="#0f172a" stroke-width="1.1"/><circle cx="12" cy="9.7" r="0.9" fill="#0f172a"/></svg>`,
    phoneFab: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`,
    back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    plusCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    smile: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5c1 1.6 2.3 2.3 3.5 2.3s2.5-.7 3.5-2.3"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
    search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>`,
    refresh: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    wxTabChat: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.8 3 2.5 6.6 2.5 11c0 2.3 1.2 4.4 3.1 5.9l-.9 2.9 3.1-1.5c1.3.4 2.7.7 4.2.7 5.2 0 9.5-3.6 9.5-8S17.2 3 12 3z"/></svg>`,
    wxTabContacts: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    wxTabMoments: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.31 8l5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16L3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94"/></svg>`,
    wbHome: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
    wbMsg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbMe: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    wbRepost: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
    wbComment: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    quests: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" stroke="#38bdf8"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#fbbf24"/></svg>`,
    wish: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff9e6" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z" fill="rgba(255,217,120,0.35)"/><circle cx="18.5" cy="5.5" r="1.2" fill="#ffd978" stroke="none"/><circle cx="5.5" cy="18.5" r="1" fill="#9ad4ff" stroke="none"/></svg>`,
    gamehall: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fef3c7" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.5" width="19" height="11" rx="5.5" fill="rgba(251,191,36,0.18)"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="15.5" cy="10.8" r="1" fill="#fef3c7" stroke="none"/><circle cx="17.8" cy="13.2" r="1" fill="#fbbf24" stroke="none"/></svg>`,
    snowgate: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M3.5 6.2h17M5.5 9.8h13M7.5 6.2v13.3M16.5 6.2v13.3" stroke="#fecdd3" stroke-width="2.1" stroke-linecap="round"/><path d="M2.5 5.2c4.5 1.1 14.5 1.1 19 0" stroke="#fda4af" stroke-width="1.6" stroke-linecap="round"/><path d="M12 11.4v6.2M9.3 12.9l5.4 3.2M14.7 12.9l-5.4 3.2" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    wbLike: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
  };

  // 全局样式表已拆至 GitHub phone.css，此处仅保留关键兜底样式
  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #st-phone-root { width: 100%; height: 100%; overflow: hidden; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif; color: #f4f2f8; }
    .ext-app-loading { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:12px; padding:24px; text-align:center; color:#cbd5e1; background:rgba(15,23,42,0.85); }
    .ext-app-spinner { width:32px; height:32px; border:3px solid rgba(255,255,255,0.2); border-top-color:#38bdf8; border-radius:50%; animation:extSpin 0.8s linear infinite; }
    @keyframes extSpin { to { transform:rotate(360deg); } }
    .ext-app-retry { border:none; padding:8px 16px; border-radius:999px; background:#38bdf8; color:#0f172a; font-weight:700; cursor:pointer; }
  `;

  // 标准 srcdoc 同源 iframe（外部加载 GitHub phone.css）
  const host = parentDoc.createElement('iframe');
  host.id = HOST_ID;
  host.tabIndex = -1;
  host.setAttribute('frameborder', '0');
  host.setAttribute('allowtransparency', 'true');
  host.style.cssText = 'position:fixed !important;display:block !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;border:none !important;background:transparent !important;z-index:2147483000 !important;';
  const HOST_SRCDOC_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><style id="${STYLE_ID}">${CSS}</style></head><body><div id="st-phone-root"></div></body></html>`;

  let _extCssText = '';
  let _extCssPromise = null;
  const _extAppCssText = {};
  const _extAppCssPromises = {};

  function injectExternalCssIntoDoc(doc) {
    if (!doc) return;
    try {
      if (_extCssText) {
        let el = doc.getElementById('st-phone-ext-css');
        if (!el) {
          el = doc.createElement('style');
          el.id = 'st-phone-ext-css';
          (doc.head || doc.documentElement || doc.body).appendChild(el);
        }
        if (el.textContent !== _extCssText) el.textContent = _extCssText;
      }
      Object.keys(_extAppCssText).forEach(name => injectAppCssIntoDoc(doc, name));
    } catch {}
  }

  function injectAppCssIntoDoc(doc, name) {
    if (!doc || !name || !_extAppCssText[name]) return;
    try {
      const id = 'st-phone-app-css-' + name;
      let el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('style');
        el.id = id;
        (doc.head || doc.documentElement || doc.body).appendChild(el);
      }
      if (el.textContent !== _extAppCssText[name]) el.textContent = _extAppCssText[name];
    } catch {}
  }

  async function loadAppCss(name) {
    if (!name) return '';
    if (_extAppCssText[name]) { injectAppCssIntoDoc(uiDoc, name); return _extAppCssText[name]; }
    if (_extAppCssPromises[name]) return _extAppCssPromises[name];
    _extAppCssPromises[name] = fetch(GH_REPO_BASE + 'apps/css/' + name + '.css')
      .then(r => { if (!r.ok) return ''; return r.text(); })
      .then(cssText => {
        delete _extAppCssPromises[name];
        if (cssText && cssText.trim()) {
          _extAppCssText[name] = cssText;
          injectAppCssIntoDoc(uiDoc, name);
        }
        return cssText || '';
      })
      .catch(() => {
        delete _extAppCssPromises[name];
        return '';
      });
    return _extAppCssPromises[name];
  }
  async function loadExternalCss() {
    if (_extCssText) { injectExternalCssIntoDoc(uiDoc); return _extCssText; }
    if (_extCssPromise) return _extCssPromise;
    _extCssPromise = fetch(GH_REPO_BASE + 'phone.css')
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(cssText => {
        _extCssText = cssText;
        injectExternalCssIntoDoc(uiDoc);
        if (typeof applyHostFrameLayout === 'function' && uiMounted) {
          applyHostFrameLayout();
          requestAnimationFrame(() => { if (!cleanedUp && uiMounted) applyHostFrameLayout(); });
        }
        return cssText;
      })
      .catch(e => {
        _extCssPromise = null;
        console.warn('[st-phone] phone.css 加载失败:', e);
        return '';
      });
    return _extCssPromise;
  }

  let uiWin = null;
  let uiDoc = null;
  let rootEl = null;
  let uiMounted = false;

  const $id = id => (uiDoc ? uiDoc.getElementById(id) : null);
  const $q = sel => (uiDoc ? uiDoc.querySelector(sel) : null);
  const $qa = sel => (uiDoc ? uiDoc.querySelectorAll(sel) : []);

  // ==================== 8. 通用格式化与图像处理辅助 ====================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function resolvePersonAvatar(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (state.avatars?.[clean]) return state.avatars[clean];
    const aliases = getCharAliases(clean);
    for (const a of aliases) {
      if (state.avatars?.[a]) return state.avatars[a];
    }
    if (DEFAULT_AVATARS[clean]) return DEFAULT_AVATARS[clean];
    for (const a of aliases) {
      if (DEFAULT_AVATARS[a]) return DEFAULT_AVATARS[a];
    }
    return '';
  }

  function renderPersonAvatar(name, cls = 'wx-avatar') {
    const custom = resolvePersonAvatar(name);
    const bg = name === '我' ? '#3b82f6' : getCharColor(name);
    const fallbackChar = String(name || '友')[0];
    if (custom) {
      return `<div class="${cls}" style="background:${bg};overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}" alt="${esc(name)}" data-fb-text="${esc(fallbackChar)}"></div>`;
    }
    return `<div class="${cls}" style="background:${bg};">${esc(fallbackChar)}</div>`;
  }

  function renderWxAvatar(session, small = false) {
    if (session.type === 'group') {
      const cells = (session.members || []).slice(0, 4).map(m => {
        const custom = resolvePersonAvatar(m);
        const bg = getCharColor(m);
        return custom
          ? `<div class="wx-group-cell" style="background:${bg};overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}" data-fb-text="${esc(m[0] || '友')}"></div>`
          : `<div class="wx-group-cell" style="background:${bg};">${esc(m[0] || '友')}</div>`;
      }).join('');
      return `<div class="wx-group-grid">${cells}</div>`;
    }
    return renderPersonAvatar(session.name, small ? 'wx-avatar-sm' : 'wx-avatar');
  }

  function compressImageFile(file, maxSize = 640, quality = 0.82, { preserveGif = true, preserveAlpha = false } = {}) {
    return new Promise((resolve, reject) => {
      const mime = String(file?.type || '').toLowerCase();
      const name = String(file?.name || '').toLowerCase();
      const isGif = mime === 'image/gif' || name.endsWith('.gif');
      const isWebp = mime === 'image/webp' || name.endsWith('.webp');
      const isPng = mime === 'image/png' || name.endsWith('.png');

      if (preserveGif && isGif && file.size > 12 * 1024 * 1024) {
        reject(new Error('单张 GIF 超过 12MB，请适当压缩或粘贴图床链接 (URL)'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        // GIF 动态图（及小体积动态 WebP）直接保留原始 DataURL，绝不经 Canvas 压成静态图
        if (preserveGif && (isGif || (isWebp && file.size <= 6 * 1024 * 1024))) {
          resolve(String(reader.result || ''));
          return;
        }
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
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const outMime = (preserveAlpha && (isPng || isWebp)) ? 'image/png' : 'image/jpeg';
          resolve(outMime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ==================== 9. 局部列表构建器与各页面视图渲染 ====================
  function buildWxListInnerHtml() {
    const kw = (state.chatSearch || '').trim();
    const filteredContacts = kw
      ? state.chatData.contacts.filter(c => c.name.includes(kw) || c.messages.some(m => String(m.text || '').includes(kw)))
      : state.chatData.contacts;

    if (state.chatTab === 'contacts') {
      const sections = [
        { title: '群聊', items: filteredContacts.filter(c => c.type === 'group') },
        { title: '好友', items: filteredContacts.filter(c => c.type === 'single') },
      ];
      return `
        <div class="wx-row" data-chat-modal="add_friend"><div class="wx-avatar" style="background:#FA9D3B;">+</div><div class="wx-row-main"><div class="wx-row-name">新的朋友</div></div></div>
        <div class="wx-row" data-chat-modal="create_group"><div class="wx-avatar" style="background:#07C160;">群</div><div class="wx-row-main"><div class="wx-row-name">发起群聊</div></div></div>
        ${sections
          .filter(s => s.items.length > 0)
          .map(s => `<div class="wx-sec-title">${esc(s.title)}</div>` + s.items.map(c => `<div class="wx-row" data-chat-open="${esc(c.id)}">${renderWxAvatar(c)}<div class="wx-row-main"><div class="wx-row-name">${esc(c.name)}</div></div></div>`).join(''))
          .join('')}`;
    }

    const visibleChats = kw ? filteredContacts : filteredContacts.filter(c => c.type === 'group' || !c.hiddenInChatList);
    if (!visibleChats.length) {
      return `<div style="text-align:center;padding:56px 22px;color:#888;font-size:13px;line-height:1.7;">
        <div style="font-size:14px;font-weight:600;color:#444;margin-bottom:6px;">${kw ? '未找到匹配联系人' : '还没有微信好友'}</div>
        <div>${kw ? '试试换个关键词搜索' : '在正文中成功要到角色微信（已加微信 ✔）后，会自动出现在这里。'}</div>
      </div>`;
    }
    return visibleChats
      .map(c => {
        const last = c.messages[c.messages.length - 1];
        const previewText = last
          ? (last.type === 'voice' ? `[语音 ${last.duration || 4}"]` : last.type === 'recall' ? '[撤回了一条消息]' : last.text)
          : '';
        const preview = last ? (last.isMe || last.type === 'recall' ? previewText : `${last.sender}: ${previewText}`) : '点击发起对话';
        const unreadNum = Number(c.unread) || 0;
        return `
          <div class="wx-row" data-chat-open="${esc(c.id)}">
            <div class="wx-ava-wrap">
              ${renderWxAvatar(c)}
              ${unreadNum > 0 ? `<span class="wx-unread-badge">${unreadNum > 99 ? '99+' : unreadNum}</span>` : ''}
            </div>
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
  }

  function renderWeiboPostCard(p) {
    const isTreehole = p.board === 'treehole';
    const charName = isTreehole ? '' : resolveWeiboCharName(p.author);
    const isFollowed = isWeiboFollowed(p.author);
    const isChar = !isTreehole && !!charName;
    const avatarUrl = isTreehole ? '' : (state.avatars?.[p.author] || (charName ? state.avatars?.[charName] : ''));
    const avaBg = isTreehole ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : (avatarUrl ? 'transparent' : getCharColor(charName || p.author));
    const avaInner = isTreehole
      ? '匿'
      : (avatarUrl ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(avatarUrl)}" alt="${esc(p.author)}">` : esc(p.author[0] || '微'));
    return `
      <div class="wb-card">
        <div class="wb-card-head">
          <div class="wb-ava" style="background:${avaBg};">
            ${avaInner}
            ${isChar ? '<span class="wb-v-badge">V</span>' : ''}
          </div>
          <div class="wb-author-meta">
            <div class="wb-author-name">${esc(p.author)}${isTreehole ? '<span class="wb-th-pill">匿名树洞</span>' : ''}</div>
            <div class="wb-author-sub">${esc(p.time)} · 来自 ${esc(p.tag || (isTreehole ? '校园匿名墙' : '学园客户端'))}</div>
          </div>
          ${!isTreehole && p.author !== '我' ? `<button class="wb-follow-btn ${isFollowed ? 'followed' : ''}" data-wb-follow="${esc(p.author)}">${isFollowed ? '已关注' : '+ 关注'}</button>` : ''}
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
                ${p.comments.map((c, ci) => `<div>${isTreehole ? `<span class="wb-floor-tag">${ci + 1}L</span>` : ''}<span class="wb-cmt-author">${esc(c.author)}：</span>${esc(c.content)}</div>`).join('')}
                ${state.weiboReactingId === p.id ? `<div style="font-size:11.5px;color:#FF8200;margin-top:4px;">${isTreehole ? '匿名校友正在围观吃瓜...' : '副 API 正在检索记忆并生成角色评论...'}</div>` : ''}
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
  }

  function buildWeiboFeedInnerHtml() {
    const searchKw = (state.weiboSearch || '').trim();
    let posts = state.weiboData.posts;
    if (state.weiboTab === 'treehole') state.weiboTab = 'recommend';
    if (false) {
      posts = posts.filter(p => p.board === 'treehole');
    } else if (state.weiboTab === 'follow') {
      posts = posts.filter(p => p.board !== 'treehole' && (isWeiboFollowed(p.author) || p.author === '我'));
    } else {
      posts = posts.filter(p => p.board !== 'treehole');
    }
    if (searchKw) posts = posts.filter(p => p.content.includes(searchKw) || p.author.includes(searchKw) || String(p.tag || '').includes(searchKw));
    const thBanner = state.weiboTab === 'treehole'
      ? `<div class="wb-th-banner">
           <span><strong>校园匿名树洞</strong> · 实时八卦当前地点与剧情怪事</span>
           <button class="wb-follow-btn" style="border-color:#6366f1;color:#4f46e5;background:#fff;flex-shrink:0;" data-wb-gen="1" ${state.weiboLoading ? 'disabled' : ''}>${state.weiboLoading ? '吃瓜中...' : '刷一刷吃瓜'}</button>
         </div>`
      : '';
    return thBanner + (posts.length
      ? posts.map(renderWeiboPostCard).join('')
      : `<div style="text-align:center;color:#999;font-size:13px;padding:64px 16px;">${state.weiboTab === 'treehole' ? '树洞暂时风平浪静' : '信息流还是空的'} <button class="wb-follow-btn" style="margin-left:8px;padding:5px 14px;" data-wb-gen="1">${state.weiboLoading ? '刷新中...' : '刷新'}</button></div>`);
  }

  function renderHome(parsed) {
    const world = state.statData?.世界 || {};
    const period = getCurrentPeriod(parsed);
    const todayEvents = getEventsForDate(parsed.year, parsed.month, parsed.day);
    const eventToday = todayEvents.length ? todayEvents[0].name : '';
    const festObj = getFestivalThemeForDate(parsed.year, parsed.month, parsed.day);
    const upcoming = !todayEvents.length ? getUpcomingForDate(parsed.year, parsed.month, parsed.day) : [];
    const totalUnread = getTotalUnreadCount();
    const wxBadgeHtml = totalUnread > 0 ? `<span class="app-unread-badge">${totalUnread > 99 ? '99+' : totalUnread}</span>` : '';
    const appDefs = {
      calendar: { name: '日历', icon: `<div class="app-icon ic-cal-dyn"><span class="ic-cal-wk">${esc(parsed.weekday)}</span><span class="ic-cal-day">${parsed.day}</span></div>` },
      profile: { name: '个人档案', icon: `<div class="app-icon ic-profile">${ICONS.profile}</div>` },
      quests: { name: '系统任务', icon: `<div class="app-icon ic-quests">${ICONS.quests}</div>` },
      wish: { name: '星穹祈愿', icon: `<div class="app-icon ic-wish">${ICONS.wish}</div>` },
      jobs: { name: '打工日结', icon: `<div class="app-icon ic-jobs">${ICONS.jobs}</div>` },
      gamehall: { name: '小游戏大厅', icon: `<div class="app-icon ic-gamehall">${ICONS.gamehall}</div>` },
      darknet: { name: '暗网', icon: `<div class="app-icon ic-darknet">${ICONS.darknet}</div>` },
      peek: { name: '私密窥视', icon: `<div class="app-icon ic-peek">${ICONS.peek}</div>` },
      characters: { name: '人物状态', icon: `<div class="app-icon ic-char">${ICONS.characters}</div>` },
      timetable: { name: '课程表', icon: `<div class="app-icon ic-table">${ICONS.timetable}</div>` },
      map: { name: '地图', icon: `<div class="app-icon ic-map">${ICONS.map}</div>` },
      chat: { name: '微信', icon: `<div class="app-icon ic-chat">${ICONS.wechat}</div>`, badge: wxBadgeHtml },
      weibo: { name: '微博', icon: `<div class="app-icon ic-weibo">${ICONS.weibo}</div>` },
      visitor: { name: '异界来客', icon: `<div class="app-icon ic-visitor">${ICONS.visitor}</div>` },
      snowgate: { name: '雪扉秘境', icon: `<div class="app-icon ic-snowgate">${ICONS.snowgate}</div>` },
      settings: { name: '设置', icon: `<div class="app-icon ic-set">${ICONS.settings}</div>` },
    };
    const renderTile = (id, isDock) => {
      const def = appDefs[id];
      if (!def) return '';
      const zone = isDock ? 'dock' : 'grid';
      return `<button class="app-tile" data-app-id="${id}" data-open-app="${id}" data-zone="${zone}" title="${esc(def.name)}（按住拖动可排序或替换底部常用栏）">${def.icon}${def.badge || ''}${isDock ? '' : `<span class="app-name">${esc(def.name)}</span>`}</button>`;
    };
    const { gridOrder, dockOrder } = getNormalizedHomeLayout();

    let evTag = '📅 樱川日程';
    let evTitle = world.当前章节 || '校园日常进行中';
    let evSub = '点击查看本月学园活动安排';
    if (festObj) {
      evTag = `${festObj.theme.icon} 今日限定`;
      evTitle = festObj.event.name;
      evSub = festObj.theme.sub;
    } else if (todayEvents.length) {
      evTag = '📌 今日日程';
      evTitle = todayEvents[0].name;
      evSub = todayEvents[0].desc;
    } else if (upcoming.length) {
      evTag = `⏳ 倒计时 ${upcoming[0].diff} 天`;
      evTitle = upcoming[0].name;
      evSub = '点击打开日历查看详情';
    }

    const ssHome = ensureShrineState();
    const homeCurYen = Number(getProfileDataFromMvu()?.yen) || 0;
    const shrineHomeBanner = (ssHome.introPlayed && !ssHome.pilgrimageDone)
      ? `<button type="button" class="shrine-home-banner" data-open-app="quests"><div><div style="font-size:11.5px;font-weight:800;color:#fecdd3;">⛩️ 特殊任务：雪夜红鸟居 · 携姝参拜</div><div style="font-size:9.8px;color:#cbd5e1;">已收到红鸟居雪笺，点此随时携伴上山参拜</div></div><span style="font-size:14px;color:#7dd3fc;">›</span></button>`
      : (!ssHome.snowgateUnlocked && (ssHome.doorTaskActive || isShrineSecretDoorThresholdMet()))
        ? `<button type="button" class="shrine-home-banner" data-open-app="quests"><div><div style="font-size:11.5px;font-weight:800;color:#fde68a;">🚪 特殊任务：神社深处 · 未启之门</div><div style="font-size:9.8px;color:#cbd5e1;">雪织与雪铃欲带你进入神社内部揭晓秘密</div></div><span style="font-size:14px;color:#7dd3fc;">›</span></button>`
        : (!ssHome.snowgateUnlocked && homeCurYen >= SNOWGATE_EARLY_UNLOCK_FEE)
          ? `<button type="button" class="shrine-home-banner" data-open-app="quests"><div><div style="font-size:11.5px;font-weight:800;color:#fde047;">💴 隐藏邀请：雪扉秘境 · 提前入场</div><div style="font-size:9.8px;color:#cbd5e1;">持有资金充足，可缴纳 ¥100,000 参加费提前解锁</div></div><span style="font-size:14px;color:#7dd3fc;">›</span></button>`
          : '';
    return `
      <div class="ios-widget-row">
        <button type="button" class="ios-widget" data-open-app="map" title="点击打开樱川地图查看当前位置">
          <div>
            <div class="ios-w-clock">${esc(parsed.timeStr)}</div>
            <div class="ios-w-date">${parsed.month}月${parsed.day}日 ${esc(parsed.weekday)} · ${esc(period)}</div>
          </div>
          <div class="ios-w-foot">
            <span class="ios-w-pill" style="flex:1;">${ICONS.pin}<span>${esc(world.当前地点 || '图书馆')}</span></span>
          </div>
        </button>
        <button type="button" class="ios-widget" data-open-fest-cal="1" title="点击打开樱川日历查看活动">
          <div>
            <div class="ios-w-ev-top">
              <span class="ios-w-ev-tag">${evTag}</span>
              <span style="font-size:12px;opacity:0.7;">›</span>
            </div>
            <div class="ios-w-ev-title">${esc(evTitle)}</div>
            <div class="ios-w-ev-sub">${esc(evSub)}</div>
          </div>
          <div class="ios-w-foot">
            <span class="ios-w-pill gold">${esc(world.游戏模式 || '自由模式')}</span>
            <span style="font-size:9.5px;opacity:0.78;">${esc(world.当前章节 || '第1章')}</span>
          </div>
        </button>
      </div>
      ${shrineHomeBanner}
      <div id="st-app-grid" class="app-grid">${gridOrder.map(id => renderTile(id, false)).join('')}</div>
      <div id="st-home-dock" class="home-dock">${dockOrder.map(id => renderTile(id, true)).join('')}</div>
    `;
  }


  function getVisibleCityPlaces() {
    return CITY_MAP_PLACES.filter(p => {
      if (!p.hiddenUntilUnlocked) return true;
      return isVisitorUnlockedInCurrentSave(p.unlockKey || 'komaro');
    });
  }

  function resolveCityMapLocation(locText) {
    const text = String(locText || '').trim();
    const visible = getVisibleCityPlaces();
    let matched = visible.find(p => p.name === text || p.short === text);
    if (!matched && text) {
      let bestLen = 0;
      for (const p of visible) {
        for (const kw of (p.keywords || [])) {
          if (text.includes(kw) && kw.length > bestLen) {
            bestLen = kw.length;
            matched = p;
          }
        }
      }
    }
    if (matched) return { zoneId: matched.zoneId, place: matched };
    for (const z of CITY_MAP_ZONES) {
      if ((z.keywords || []).some(kw => text.includes(kw))) {
        return { zoneId: z.id, place: visible.find(p => p.zoneId === z.id) || null };
      }
    }
    return { zoneId: 'school_villa', place: visible.find(p => p.id === 'school_main') || visible[0] };
  }

  function bindMapInteractions() {
    const actTab = $q('.map-zone-tab.active');
    if (actTab && typeof actTab.scrollIntoView === 'function') {
      try { actTab.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' }); } catch {}
    }
    const vp = $id('st-map-viewport');
    if (!vp) return;
    if (state.mapZoomed) {
      if (state.mapNeedCenter || state.mapScrollLeft === null) {
        const targetX = Number(vp.dataset.focusX || 50);
        const targetScroll = Math.max(0, (vp.scrollWidth * targetX) / 100 - vp.clientWidth / 2);
        vp.scrollLeft = targetScroll;
        state.mapScrollLeft = vp.scrollLeft;
        state.mapNeedCenter = false;
      } else {
        vp.scrollLeft = state.mapScrollLeft;
      }
    }
    vp.onscroll = () => {
      if (state.mapZoomed) {
        state.mapScrollLeft = vp.scrollLeft;
        state.mapNeedCenter = false;
      }
    };
    let dragging = false, startX = 0, startLeft = 0;
    vp.onpointerdown = e => {
      if (!state.mapZoomed || e.pointerType === 'touch') return;
      if (e.target.closest('.map-pin')) return;
      e.stopPropagation();
      dragging = true;
      startX = e.clientX;
      startLeft = vp.scrollLeft;
      vp.classList.add('panning');
      try { vp.setPointerCapture(e.pointerId); } catch {}
    };
    vp.onpointermove = e => {
      if (!dragging) return;
      e.stopPropagation();
      const dx = e.clientX - startX;
      vp.scrollLeft = startLeft - dx;
      state.mapScrollLeft = vp.scrollLeft;
      state.mapNeedCenter = false;
    };
    const endDrag = e => {
      if (!dragging) return;
      e.stopPropagation();
      dragging = false;
      state.mapScrollLeft = vp.scrollLeft;
      state.mapNeedCenter = false;
      vp.classList.remove('panning');
      try { vp.releasePointerCapture(e.pointerId); } catch {}
    };
    vp.onpointerup = endDrag;
    vp.onpointercancel = endDrag;
  }

  function renderMap() {
    const world = state.statData?.世界 || {};
    const curLoc = world.当前地点 || '樱川高等学校·教学楼';
    const playerResolved = resolveCityMapLocation(curLoc);
    const activeZoneId = state.mapZoneId || playerResolved.zoneId;
    const zone = CITY_MAP_ZONES.find(z => z.id === activeZoneId) || CITY_MAP_ZONES[0];
    const visibleAll = getVisibleCityPlaces();
    const zonePlaces = visibleAll.filter(p => p.zoneId === zone.id);

    let selPlace = zonePlaces.find(p => p.id === state.mapSelectedPlaceId);
    if (!selPlace) {
      selPlace = (playerResolved.place && playerResolved.place.zoneId === zone.id)
        ? playerResolved.place
        : zonePlaces[0];
      if (selPlace) state.mapSelectedPlaceId = selPlace.id;
    }

    const tabsHtml = CITY_MAP_ZONES.map(z => {
      const isAct = z.id === zone.id;
      const isHere = z.id === playerResolved.zoneId;
      return `<button class="map-zone-tab ${isAct ? 'active' : ''}" data-map-zone="${z.id}">
        <span style="display:flex;align-items:center;gap:3px;"><span class="map-zone-dot" style="background:${z.color};"></span>${esc(z.shortName)}</span>
        ${isHere ? '<span class="map-here-chip">当前</span>' : ''}
      </button>`;
    }).join('');

    const pinsHtml = zonePlaces.map(p => {
      const isPlayer = playerResolved.place && playerResolved.place.id === p.id;
      const isSel = selPlace && selPlace.id === p.id;
      const pillCls = isPlayer ? 't-player' : `t-${p.type}`;
      const avaUrl = p.resident ? (state.avatars?.[p.resident] || DEFAULT_AVATARS[p.resident] || '') : '';
      return `<button class="map-pin ${isPlayer ? 'is-player' : ''} ${isSel ? 'selected' : ''}" data-map-pin="${p.id}" style="left:${p.x}%;top:${p.y}%;">
        ${isPlayer ? '<div class="map-me-ava" title="我（当前位置）">我</div>' : ''}
        <div class="map-pin-pill ${pillCls}">
          ${avaUrl ? `<img class="map-pin-ava" src="${esc(avaUrl)}" alt="" data-img-fb-hide="1" />` : ''}
          <span>${esc(p.short)}</span>
          ${p.hasBounty ? '<span class="map-bounty-dot" title="任务目的地 / 接头点"></span>' : ''}
        </div>
        <div class="map-pin-caret"></div>
      </button>`;
    }).join('');

    const isSelHere = selPlace && playerResolved.place && playerResolved.place.id === selPlace.id;
    const riskCls = selPlace?.risk === '高' ? 'map-risk-high' : selPlace?.risk === '中' ? 'map-risk-mid' : 'map-risk-low';
    const selAvaUrl = selPlace?.resident ? (state.avatars?.[selPlace.resident] || DEFAULT_AVATARS[selPlace.resident] || '') : '';
    const detailHtml = selPlace ? `
      <div class="map-sheet-card">
        <div class="map-sheet-grab"></div>
        <div class="map-detail-head">
          <div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:5px;">
              <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#EEF2FF;color:#4F46E5;">${esc(zone.name)}</span>
              <span class="map-risk-tag ${riskCls}">目击风险：${esc(selPlace.risk)}</span>
              ${selPlace.hasBounty ? '<span class="map-risk-tag map-risk-high">⚡ 任务接头点</span>' : ''}
            </div>
            <div style="font-size:15.5px;font-weight:800;color:#0F172A;">${esc(selPlace.name)}</div>
          </div>
          ${isSelHere ? '<span class="map-here-chip" style="padding:3px 8px;font-size:10px;border-radius:999px;">📍 我在这里</span>' : ''}
        </div>
        ${selPlace.resident ? `
          <div style="display:flex;align-items:center;gap:9px;margin-top:9px;padding:8px 10px;border-radius:12px;background:#FDF2F8;border:1px solid #FBCFE8;">
            ${selAvaUrl ? `<img class="map-res-ava" src="${esc(selAvaUrl)}" alt="${esc(selPlace.resident)}" data-img-fb-hide="1" />` : ''}
            <div>
              <div style="font-size:10px;font-weight:700;color:#9D174D;">关联角色住处</div>
              <div style="font-size:13px;font-weight:800;color:#BE185D;">${esc(selPlace.resident)}</div>
            </div>
          </div>` : ''}
        <div style="margin-top:9px;font-size:12.5px;line-height:1.65;color:#334155;">${esc(selPlace.desc)}</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:9px;">
          ${(selPlace.tags || []).map(t => `<span style="font-size:10.5px;font-weight:600;padding:2.5px 8px;border-radius:999px;background:#F1F5F9;color:#475569;">#${esc(t)}</span>`).join('')}
        </div>
      </div>` : '';

    const focusX = selPlace ? selPlace.x : 50;

    return `
      <div class="real-app-wrap white-bg">
        <div class="real-app-header">
          <div class="real-nav-left">
            <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
            <span class="real-nav-title">樱川地图</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="real-action-pill" data-map-zoom="1" title="切换大图拖动或全景缩放">${state.mapZoomed ? '🗺️ 全景' : '🔍 大图'}</button>
            <button class="real-action-pill blue" data-map-locate="1" title="回到当前所在区域">📍 定位</button>
          </div>
        </div>
        <div class="real-app-scroll">
          <div class="map-search-pill">
            <span style="color:#0284C7;display:inline-flex;">${ICONS.pin}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-size:10px;color:#64748B;font-weight:700;">当前实时定位</div>
              <div style="font-size:12.5px;font-weight:700;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(curLoc)}</div>
            </div>
          </div>

          <div class="map-zone-tabs">${tabsHtml}</div>

          <div id="st-map-viewport" class="map-viewport ${state.mapZoomed ? 'zoomed' : ''}" data-focus-x="${focusX}">
            <div class="map-canvas">
              <img class="map-bg-img" src="${zone.image}" alt="${esc(zone.name)}" />
              ${pinsHtml}
            </div>
          </div>

          <div class="map-toolbar">
            <span>${esc(zone.subtitle)}</span>
            <span>${state.mapZoomed ? '⇄ 左右拖动浏览街区' : '点击地标气泡查看详情'}</span>
          </div>

          ${state.mapStatus ? `<div style="margin-bottom:8px;padding:8px 11px;border-radius:12px;background:#E0F2FE;border:1px solid #BAE6FD;font-size:11.5px;font-weight:600;color:#0369A1;">${esc(state.mapStatus)}</div>` : ''}

          ${detailHtml}
        </div>
      </div>
    `;
  }


  /* ==================== 个人档案 App（小麻吕赛璐璐风 · 成长/技能/行囊） ==================== */
  const PF_SVGS = {
    bandaid: `<svg width="32" height="15" viewBox="0 0 38 18" fill="none"><rect x="1.5" y="2" width="35" height="14" rx="7" fill="#e6c7a0" stroke="#322b29" stroke-width="2"/><rect x="12" y="2.5" width="14" height="13" fill="#f5e7d0" stroke="#322b29" stroke-width="1.4"/><circle cx="7" cy="7" r="1" fill="#9c7e5b"/><circle cx="7" cy="11" r="1" fill="#9c7e5b"/><circle cx="31" cy="7" r="1" fill="#9c7e5b"/><circle cx="31" cy="11" r="1" fill="#9c7e5b"/></svg>`,
    avatarCrest: `<svg width="42" height="40" viewBox="0 0 56 54" fill="none"><path d="M18 14 C10 10 7 6 9 4 C14 7 19 9 23 11" fill="#ef9d82" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><path d="M38 14 C46 10 49 6 47 4 C42 7 37 9 33 11" fill="#ef9d82" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><circle cx="28" cy="30" r="17" fill="#e8c88b" stroke="#322b29" stroke-width="2.2"/><circle cx="28" cy="30" r="13" fill="#faf8f3" stroke="#322b29" stroke-width="1.8"/><path d="M28 19 V21 M28 39 V41 M17 30 H19 M37 30 H39" stroke="#465750" stroke-width="1.8" stroke-linecap="round"/><path d="M28 30 V22.5 M28 30 L33.5 32.5" stroke="#322b29" stroke-width="2.1" stroke-linecap="round"/><circle cx="28" cy="30" r="2.2" fill="#ef9d82" stroke="#322b29" stroke-width="1.4"/><rect x="24.5" y="9" width="7" height="4" rx="1.5" fill="#e8c88b" stroke="#322b29" stroke-width="1.8"/></svg>`,
    yen: `<svg width="24" height="24" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="11.5" fill="#f3d48c" stroke="#322b29" stroke-width="2"/><circle cx="14" cy="14" r="8.5" fill="#f8e3ae" stroke="#322b29" stroke-width="1.2" stroke-dasharray="2 2"/><path d="M10 9 L14 14 L18 9 M14 14 V20 M10.5 15.5 H17.5 M10.5 18 H17.5" stroke="#322b29" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    token: `<svg width="24" height="24" viewBox="0 0 28 28" fill="none"><path d="M14 2.5 L24 14 L14 25.5 L4 14 Z" fill="#c7d5e8" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><path d="M14 7 L19 14 L14 21 L9 14 Z" fill="#faf8f3" stroke="#322b29" stroke-width="1.4" stroke-linejoin="round"/><circle cx="14" cy="14" r="2.2" fill="#ef9d82"/></svg>`,
    navGrowth: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h5"/></svg>`,
    navSkill: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.6 6.8L21.5 9.6l-5.2 4.6 1.6 6.8L12 17.4 6.1 21l1.6-6.8-5.2-4.6 6.9-.8L12 2z"/></svg>`,
    navBag: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 12H4L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/></svg>`,
    book: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 14 L48 10 L52 50 L18 54 Z" fill="#faf8f3" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 11 L45 7 L49 47 L16 51 Z" fill="#465750" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 10.5 L22 50" stroke="#322b29" stroke-width="2"/><path d="M12 11 L18 10.5 L22 50 L16 51 Z" fill="#36443e"/><rect x="25" y="16" width="16" height="22" rx="2" transform="rotate(-7 25 16)" fill="#586d64" stroke="#e8c88b" stroke-width="1.6"/><path d="M34 20 L36 25 L41 26.5 L36 28.5 L35 33.5 L32.5 29 L27.5 28 L32 25.5 Z" fill="#f3d48c" stroke="#322b29" stroke-width="1.3" stroke-linejoin="round"/><path d="M36 51 L38 60 L41 57 L44 60 L42 50" fill="#ef9d82" stroke="#322b29" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    stockings: `<svg viewBox="0 0 64 64" fill="none"><path d="M34 12 C34 22 36 33 38 42 C39 46 43 49 48 51 C51 52 51 56 46 56 C40 56 35 53 33 48 C30 40 28 24 27 13 Z" fill="#3a363c" stroke="#322b29" stroke-width="2.1" stroke-linejoin="round"/><path d="M18 10 C18 22 20 34 22 44 C23 48 28 51 34 53 C37 54 37 58 31 58 C24 58 19 54 17 48 C14 39 12 22 11 11 Z" fill="#4e4852" stroke="#322b29" stroke-width="2.1" stroke-linejoin="round"/><path d="M14.8 18 C15.2 28 17 38 19.2 46" stroke="#8f8694" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/><path d="M30.5 19 C31.2 28 32.8 36 34.5 43" stroke="#7a7280" stroke-width="2" stroke-linecap="round" opacity="0.6"/><path d="M10.5 11.5 Q14.5 8.5 18.5 10.5 Q14.5 14 10.5 11.5 Z" fill="#2c272e" stroke="#322b29" stroke-width="1.6"/><path d="M26.5 13 Q30.5 10.5 34.5 12.5 Q30.5 15.5 26.5 13 Z" fill="#2c272e" stroke="#322b29" stroke-width="1.6"/><path d="M19 14 L15 12 L15.5 16 Z M19 14 L23 12.5 L22 16.5 Z" fill="#ef9d82" stroke="#322b29" stroke-width="1.4" stroke-linejoin="round"/><circle cx="19" cy="14" r="1.6" fill="#faf8f3" stroke="#322b29" stroke-width="1.2"/></svg>`,
    whiteStockings: `<svg viewBox="0 0 64 64" fill="none"><path d="M34 12 C34 22 36 33 38 42 C39 46 43 49 48 51 C51 52 51 56 46 56 C40 56 35 53 33 48 C30 40 28 24 27 13 Z" fill="#e6e9ee" stroke="#322b29" stroke-width="2.1" stroke-linejoin="round"/><path d="M18 10 C18 22 20 34 22 44 C23 48 28 51 34 53 C37 54 37 58 31 58 C24 58 19 54 17 48 C14 39 12 22 11 11 Z" fill="#faf8f3" stroke="#322b29" stroke-width="2.1" stroke-linejoin="round"/><path d="M15.8 18 C16.3 28 18 38 20.4 46" stroke="#d4dbe4" stroke-width="2.5" stroke-linecap="round"/><path d="M13.2 19 C13.6 27 14.8 35 16.5 43" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><path d="M10.2 11.5 Q12.3 8.5 14.5 10.8 Q16.6 8.5 18.8 11 Q16.5 14.2 14.5 13 Q12.2 14.4 10.2 11.5 Z" fill="#ffffff" stroke="#322b29" stroke-width="1.6" stroke-linejoin="round"/><path d="M26.2 13 Q28.3 10.2 30.5 12.2 Q32.6 10.2 34.8 12.6 Q32.5 15.5 30.5 14.4 Q28.2 15.6 26.2 13 Z" fill="#f3f5f8" stroke="#322b29" stroke-width="1.6" stroke-linejoin="round"/><path d="M19.2 14.2 L15 12.2 L15.6 16.5 Z M19.2 14.2 L23.4 12.6 L22.2 16.8 Z" fill="#ef9d82" stroke="#322b29" stroke-width="1.4" stroke-linejoin="round"/><path d="M19.2 15.2 L17.6 19.6 M19.2 15.2 L21 19.4" stroke="#ef9d82" stroke-width="1.6" stroke-linecap="round"/><circle cx="19.2" cy="14.2" r="1.7" fill="#faf8f3" stroke="#322b29" stroke-width="1.2"/></svg>`,
    panties: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 21 C19 24 45 24 54 21 L56 30 C48 33 41 42 37 50 C34 52 30 52 27 50 C23 42 16 33 8 30 Z" fill="#faf8f3" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 27.5 C21 29.8 43 29.8 53 27.5" stroke="#9db5d1" stroke-width="2.2" stroke-linecap="round"/><path d="M17.5 33.8 C25 35.4 39 35.4 46.5 33.8" stroke="#9db5d1" stroke-width="2.2" stroke-linecap="round"/><path d="M23.5 40.2 C28 41.2 36 41.2 40.5 40.2" stroke="#9db5d1" stroke-width="2.2" stroke-linecap="round"/><path d="M27.2 46.2 C30 46.8 34 46.8 36.8 46.2" stroke="#9db5d1" stroke-width="2" stroke-linecap="round"/><path d="M10 21 Q14 18 18 21.5 Q22 18.5 26 22 Q30 19 34 22 Q38 19 42 22 Q46 18.5 50 21.5 Q52.5 19.5 54 21" stroke="#322b29" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M8.5 30 C16 33 23 42 27 50" stroke="#ef9d82" stroke-width="1.8" stroke-linecap="round"/><path d="M55.5 30 C48 33 41 42 37 50" stroke="#ef9d82" stroke-width="1.8" stroke-linecap="round"/><path d="M32 24.5 L26.5 21.5 L27.5 27.2 Z M32 24.5 L37.5 21.5 L36.5 27.2 Z" fill="#ef9d82" stroke="#322b29" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="24.5" r="2" fill="#faf8f3" stroke="#322b29" stroke-width="1.3"/></svg>`,
    outfit: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 14 L8 25 L14 33 L19 27 L18 52 H46 L45 27 L50 33 L56 25 L46 14 L38 12 H26 L18 14 Z" fill="#f7f5ef" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.5 23.5 L15.5 31 L12 34.5 L6 27 Z" fill="#465750" stroke="#322b29" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 25.5 L13.8 31.8" stroke="#faf8f3" stroke-width="1.5"/><path d="M54.5 23.5 L48.5 31 L52 34.5 L58 27 Z" fill="#465750" stroke="#322b29" stroke-width="1.8" stroke-linejoin="round"/><path d="M55.5 25.5 L50.2 31.8" stroke="#faf8f3" stroke-width="1.5"/><path d="M21 13 L32 31 L43 13 L37 12 L32 21 L27 12 Z" fill="#465750" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><path d="M23.5 14.5 L32 27.5 L40.5 14.5" stroke="#faf8f3" stroke-width="1.5" fill="none"/><path d="M32 27 L25 32 L27 36 L32 32 L37 36 L39 32 Z" fill="#ef9d82" stroke="#322b29" stroke-width="1.8" stroke-linejoin="round"/><circle cx="32" cy="29" r="2.6" fill="#e58668" stroke="#322b29" stroke-width="1.6"/><path d="M23 40 Q25 46 24 51 M41 40 Q39 46 40 51" stroke="#c8c2b6" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    food: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="49" rx="24" ry="7.5" fill="#faf8f3" stroke="#322b29" stroke-width="2.2"/><ellipse cx="32" cy="48.5" rx="16" ry="4" fill="#e6e1d6"/><path d="M16 46 L21 24 C22 20 26 18 32 18 C38 18 42 20 43 24 L48 46 C44 49 20 49 16 46 Z" fill="#f6d88b" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M21 24 C22 20 26 18 32 18 C38 18 42 20 43 24 C42 27 40 28 38 26.5 C36 25 35 30 32 29.5 C29 29 28 25 25.5 27 C23.5 28.5 21.5 26.5 21 24 Z" fill="#9c5433" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><path d="M27 18 C27 14 31 13 32 15 C33 13 37 14 37 18 Z" fill="#faf8f3" stroke="#322b29" stroke-width="1.7" stroke-linejoin="round"/><circle cx="32" cy="12" r="4" fill="#e06666" stroke="#322b29" stroke-width="1.8"/><path d="M33 8 C35 5 38 5 39 6" stroke="#465750" stroke-width="1.7" stroke-linecap="round"/><ellipse cx="24" cy="34" rx="2" ry="4.5" transform="rotate(8 24 34)" fill="#fffdf7" opacity="0.85"/></svg>`,
    accessory: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 13 C42 8 52 14 50 26 C49 32 45 36 48 42" stroke="#322b29" stroke-width="2.2" stroke-dasharray="3 3" stroke-linecap="round"/><rect x="27" y="10" width="10" height="5" rx="2" fill="#e8c88b" stroke="#322b29" stroke-width="2"/><circle cx="32" cy="8" r="3.5" stroke="#322b29" stroke-width="2"/><circle cx="30" cy="36" r="19" fill="#e8c88b" stroke="#322b29" stroke-width="2.3"/><circle cx="30" cy="36" r="14.5" fill="#faf8f3" stroke="#322b29" stroke-width="1.8"/><path d="M30 24 V27 M30 45 V48 M18 36 H21 M39 36 H42" stroke="#465750" stroke-width="2" stroke-linecap="round"/><path d="M30 36 V27 M30 36 L36.5 39" stroke="#322b29" stroke-width="2.2" stroke-linecap="round"/><circle cx="30" cy="36" r="2.4" fill="#ef9d82" stroke="#322b29" stroke-width="1.5"/><path d="M21 29 L26 24" stroke="#d8dce0" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    note: `<svg viewBox="0 0 64 64" fill="none"><rect x="15" y="10" width="36" height="44" rx="4" fill="#f6ead8" stroke="#322b29" stroke-width="2.2"/><path d="M12 18 H18 M12 26 H18 M12 34 H18 M12 42 H18" stroke="#322b29" stroke-width="2.4" stroke-linecap="round"/><rect x="22" y="16" width="22" height="6" rx="2" fill="#ef9d82" stroke="#322b29" stroke-width="1.6"/><path d="M22 28 H44 M22 34 H42 M22 40 H36" stroke="#665d58" stroke-width="2" stroke-linecap="round"/><path d="M40 48 L54 34 L58 38 L44 52 L38 54 Z" fill="#465750" stroke="#322b29" stroke-width="1.8" stroke-linejoin="round"/><path d="M40 48 L44 52 L38 54 Z" fill="#f3d48c" stroke="#322b29" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
    potion: `<svg viewBox="0 0 64 64" fill="none"><rect x="27" y="10" width="10" height="7" rx="2" fill="#c99b6b" stroke="#322b29" stroke-width="2"/><path d="M25 17 H39 L40 24 C47 28 49 36 47 45 C45 51 40 54 32 54 C24 54 19 51 17 45 C15 36 17 28 24 24 Z" fill="#faf8f3" stroke="#322b29" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 38 C24 36 31 40 45 37 C46 44 43 51 32 51 C22 51 19 46 19 38 Z" fill="#f5b8c6"/><path d="M24 23 H40" stroke="#465750" stroke-width="2.4"/><path d="M32 23 L26 27 M32 23 L38 27" stroke="#465750" stroke-width="2" stroke-linecap="round"/><rect x="25" y="33" width="14" height="10" rx="2" fill="#faf8f3" stroke="#322b29" stroke-width="1.5"/><circle cx="32" cy="38" r="2.2" fill="#ef9d82"/><path d="M22 31 C21 34 21 37 22 40" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    misc: `<svg viewBox="0 0 64 64" fill="none"><rect x="13" y="27" width="38" height="26" rx="4" fill="#fbe5dc" stroke="#322b29" stroke-width="2.2"/><rect x="10" y="20" width="44" height="9" rx="3" fill="#ef9d82" stroke="#322b29" stroke-width="2.2"/><rect x="28" y="20" width="8" height="33" fill="#465750" stroke="#322b29" stroke-width="1.8"/><path d="M32 20 C24 10 15 12 18 18 C20 21 27 20 32 20 Z" fill="#f3d48c" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><path d="M32 20 C40 10 49 12 46 18 C44 21 37 20 32 20 Z" fill="#f3d48c" stroke="#322b29" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="20" r="3" fill="#faf8f3" stroke="#322b29" stroke-width="1.8"/><path d="M51 11 L52.5 14 L55.5 15.5 L52.5 17 L51 20 L49.5 17 L46.5 15.5 L49.5 14 Z" fill="#f3d48c" stroke="#322b29" stroke-width="1.1"/></svg>`,
  };

  function resolveProfileItemVisual(name, explicitCat) {
    const t = String(name || '');
    if (explicitCat === 'book' || /技能书|秘典|秘籍|教材|课本|书|手册|指南|卷轴|术/.test(t)) {
      return { cat: 'book', svgKey: 'book', catLabel: '技能书' };
    }
    if (/白丝|白色.*袜|白过膝|蕾丝白袜|奶油袜/.test(t)) {
      return { cat: 'outfit', svgKey: 'whiteStockings', catLabel: '服饰白丝' };
    }
    if (/丝袜|黑丝|渔网|裤袜|过膝袜|长筒袜|短袜|袜|腿环|吊带袜/.test(t)) {
      return { cat: 'outfit', svgKey: 'stockings', catLabel: '服饰丝袜' };
    }
    if (/胖次|内裤|底裤|安全裤|内衣|文胸|胸罩|蕾丝裤/.test(t)) {
      return { cat: 'outfit', svgKey: 'panties', catLabel: '贴身胖次' };
    }
    if (explicitCat === 'outfit' || /水手服|制服|校服|裙|衣|外套|衬衫|女仆|泳装|比基尼|睡衣|旗袍|和服|浴衣|鞋|发箍|猫耳/.test(t)) {
      return { cat: 'outfit', svgKey: 'outfit', catLabel: '服饰穿搭' };
    }
    if (explicitCat === 'food' || /布丁|蛋糕|三明治|面包|奶茶|咖啡|拿铁|抹茶|糖|巧克力|Pocky|便当|零食|甜品|点心|汽水|饮料|草莓|大福|拉面|饭|水|茶/.test(t)) {
      return { cat: 'food', svgKey: 'food', catLabel: '食物甜品' };
    }
    if (/怀表|项链|吊坠|戒指|手链|耳环|发卡|眼镜|手表|挂饰|饰品|项圈/.test(t)) {
      return { cat: 'item', svgKey: 'accessory', catLabel: '道具饰品' };
    }
    if (/笔记|手账|日记|信|卡片|券|门票|通行证|照片|钥匙|学生证/.test(t)) {
      return { cat: 'item', svgKey: 'note', catLabel: '道具凭证' };
    }
    if (/香薰|香水|精油|药|喷雾|润唇|护手|护肤|口红|化妆品|试剂/.test(t)) {
      return { cat: 'item', svgKey: 'potion', catLabel: '道具日用' };
    }
    return { cat: 'item', svgKey: 'misc', catLabel: '其他物品' };
  }

  const PF_LEVEL_META = {
    1: {
      cn: '一级', title: '视觉诱导 · 新手破冰',
      maxHyp: 35, maxDepth: 50, mult: '×1.0', shortCap: '2条', permCap: '0条',
      nextExp: 80, needCourse: '',
      rules: [
        '需在一对一安静环境下，借助硬币/怀表等视觉媒介与呼吸引导带入完整浅层出神(≤50)。',
        '可下达放松卸防、醒后愉悦余韵等短期暗示与轻度暧昧接触；不可写入永久暗示。',
        '经验满 80 可自然升至 Lv.2，亦可花 ¥10,000 购买「小手机基础课」直接加速突破。',
      ],
    },
    2: {
      cn: '二级', title: '暗示锚定 · 微醺顺从',
      maxHyp: 60, maxDepth: 85, mult: '×1.15', shortCap: '3条', permCap: '1条',
      nextExp: 200, needCourse: '小手机进阶课',
      rules: [
        '脱离显眼道具，仅凭专注对视与呼吸同步带入微醺迷蒙的中度深段(≤85)。',
        '可埋下 1 条永久触发词扳机，解锁感官放大及撩裙、轻揉、亲吻等轻中度越界容忍。',
        '经验满 200 进入瓶颈，需购买「小手机进阶课（¥50,000）」突破至 Lv.3。',
      ],
    },
    3: {
      cn: '三级', title: '表里干涉 · 黄金发力期',
      maxHyp: 80, maxDepth: 120, mult: '×1.3', shortCap: '4条', permCap: '2条',
      nextExp: 1200, needCourse: '小手机大师课',
      rules: [
        '正式突破 100 深度大关！单人当面解锁深度催眠三态（自然驻留/沉溺融化/表面清醒）与唤醒断片。',
        '同步解锁「暗网悬赏」高危高薪接单权限；注意未清理事后残痕直接唤醒仍会推高角色个人警戒度。',
        '经验满 1,200 进入瓶颈，需筹资购买「小手机大师课（¥800,000）」突破至 Lv.4。',
      ],
    },
    4: {
      cn: '四级', title: '常识改写 · 正式超现实',
      maxHyp: 95, maxDepth: 140, mult: '×1.6', shortCap: '6条', permCap: '4条',
      nextExp: 3500, needCourse: '小手机禁忌课',
      rules: [
        '正式超现实！可改写局部常识与关系规矩、剪辑替换记忆并自动合理化事后残痕以压制个人警戒度。',
        '支持微信语音/关键词跨空间远程唤醒，并可同时维持 2~3 名目标的多人支配。',
        '经验满 3,500 进入终极瓶颈，需购买「小手机禁忌课（¥3,500,000）」登顶 Lv.5。',
      ],
    },
    5: {
      cn: '五级', title: '绝对领域 · 超现实巅峰',
      maxHyp: 100, maxDepth: 150, mult: '×2.0', shortCap: '不限', permCap: '8条',
      nextExp: null, needCourse: '',
      rules: [
        '言出法随、视线瞬发！辐射同一空间群体常识场，彻底豁免公众怀疑度与个人警戒度限制。',
        '可无缝覆写长段记忆与深层灵魂依恋，释放任意 1~5 阶技能书均享永久完整效果。',
      ],
    },
  };

  const PF_COURSES = [
    { id: 'c_basic', name: '小手机基础课', fromLv: 1, toLv: 2, minExp: 0, price: 10000, desc: 'Lv.1 可选加速课程：掌握呼吸同步与眼神锚定，直接晋升至 Lv.2。' },
    { id: 'c_adv', name: '小手机进阶课', fromLv: 2, toLv: 3, minExp: 200, price: 50000, desc: '突破 Lv.2 瓶颈：正式解锁单人深度催眠三态、表面清醒双态与暗网高薪悬赏！' },
    { id: 'c_master', name: '小手机大师课', fromLv: 3, toLv: 4, minExp: 1200, price: 800000, desc: '突破 Lv.3 瓶颈：踏入正式超现实！解锁局部常识改写、记忆剪辑、微信隔空触发与多人同控。' },
    { id: 'c_taboo', name: '小手机禁忌课', fromLv: 4, toLv: 5, minExp: 3500, price: 3500000, desc: '突破 Lv.4 瓶颈：登顶 Lv.5 绝对领域！群体常识场覆写、双轨警戒豁免与全阶技能永久零衰减。' },
  ];

  const TOKEN_EXCHANGE_RATE = 100; // ¥100 = ✦1 系统代币
  const TOKEN_EXCHANGE_PACKS = [
    { id: 'ex_50', tokens: 50, yen: 5000, label: '零钱试水', tag: '✦50 代币' },
    { id: 'ex_160', tokens: 160, yen: 16000, label: '单抽直充', tag: '正好 1 抽' },
    { id: 'ex_800', tokens: 800, yen: 80000, label: '五连补给', tag: '5 连祈愿' },
    { id: 'ex_1600', tokens: 1600, yen: 150000, label: '十连特惠包', tag: '立省 ¥10,000', hot: true },
  ];

  const PF_TIER_STYLE = {
    1: { color: '#665d58', bg: '#eae6dc', label: '1阶 · 常见' },
    2: { color: '#465750', bg: '#dde5e1', label: '2阶 · 精良' },
    3: { color: '#5c6e8c', bg: '#e4e9f1', label: '3阶 · 稀有' },
    4: { color: '#8d5b7c', bg: '#efe5f0', label: '4阶 · 史诗' },
    5: { color: '#b45309', bg: '#f6ead8', label: '5阶 · 传说' },
  };

  const PF_SKILL_CATALOG = {
    '轻度安抚引导': { tier: 1, desc: '通过平稳语调迅速抚平目标焦虑与戒备，适合日常谈话切入。' },
    '呼吸同步诱导': { tier: 1, desc: '借由节奏一致的呼吸与低声数拍，让目标在数分钟内进入放松配合状态。' },
    '声纹触发词': { tier: 2, desc: '埋下专属声音锚点，再次呼唤关键词时令目标瞬间进入放松顺从状态。' },
    '视线锚定': { tier: 2, desc: '无需怀表媒介，仅凭专注对视即可稳定维持目标的半恍惚状态。' },
    '认知盲区·隐身术': { tier: 3, desc: '降低自身在人群中的存在感，使周围路人下意识忽略你的微小异常举动。' },
    '认知盲区': { tier: 3, desc: '降低自身在人群中的存在感，使周围路人下意识忽略你的微小异常举动。' },
    '感官错位暗示': { tier: 3, desc: '短暂改写目标的冷热、味觉或触觉感知，并让其自然合理化。' },
    '宠物化暗示': { tier: 4, desc: '专属玩法技能书：赋予目标乖巧粘人的宠物认知模式，在安全范围内顺从指令。' },
    '常识微调': { tier: 4, desc: '改写局部校园日常常识认知，使目标将异常指令视为再普通不过的规矩。' },
    '时间静止错觉': { tier: 5, desc: '传说级群体认知干涉：令范围内目标的主观时间感短暂凝固并忽略过程记忆。' },
    '绝对支配领域': { tier: 5, desc: '传说级高阶支配：一键覆写深层记忆与情感依恋，无视常规心理防线。' },
  };

  function pfFmt(n) { return Number(n || 0).toLocaleString('zh-CN'); }

  function getProfileSkillDurationInfo(playerLv, skillTier) {
    const diff = skillTier - playerLv;
    if (diff <= 0) return { diff, text: '无等级差 · 可持续至永久', cls: 'pf-dur-ok' };
    if (diff === 1) return { diff, text: '越1阶 · 持续数小时（当日失效）', cls: 'pf-dur-warn' };
    if (diff === 2) return { diff, text: '越2阶 · 数十分钟至1小时', cls: 'pf-dur-warn' };
    if (diff === 3) return { diff, text: '越3阶 · 数分钟至十余分钟', cls: 'pf-dur-short' };
    return { diff, text: '越4阶 · 极短瞬态效果', cls: 'pf-dur-short' };
  }

  function showProfileToast(msg) {
    state.profileToast = String(msg || '');
    if (state.profileToastTimer) clearTimeout(state.profileToastTimer);
    render();
    state.profileToastTimer = setTimeout(() => {
      state.profileToast = '';
      if (state.activeApp === 'profile') render();
    }, 2600);
  }

  function saveProfileSkillUsage() {
    syncPhoneToChatMetadata();
  }

  function getGameDateKey(parsed) {
    const p = parsed || parseGameTime();
    return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  }

  function appendToTavernInput(text) {
    try {
      const ta = parentDoc.getElementById('send_textarea') || document.getElementById('send_textarea');
      if (!ta) return false;
      const cur = ta.value || '';
      ta.value = cur.trim() ? `${cur.trimEnd()}\n${text}` : text;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    } catch {
      return false;
    }
  }

  function parseSkillEntry(entry, idx) {
    if (entry && typeof entry === 'object') {
      const rawName = String(entry.名称 || entry.name || `未命名技能${idx + 1}`).trim();
      const catMeta = PF_SKILL_CATALOG[rawName];
      const tier = Math.max(1, Math.min(5, Number(entry.阶位 || entry.tier || catMeta?.tier || 2)));
      const desc = String(entry.描述 || entry.desc || catMeta?.desc || '已掌握的催眠技能，点击右侧按钮可在当前剧情中释放。');
      return { idx, name: rawName, tier, desc };
    }
    const str = String(entry || '').trim();
    let tier = null;
    let cleanName = str;
    const m = str.match(/^(?:[\[【(（]?\s*([1-5])\s*阶[\]】)）]?\s*[·:：\-\s]*)(.+)$/);
    if (m) {
      tier = Number(m[1]);
      cleanName = m[2].trim();
    }
    const catMeta = PF_SKILL_CATALOG[cleanName] || PF_SKILL_CATALOG[str];
    const finalTier = Math.max(1, Math.min(5, tier || catMeta?.tier || 2));
    const desc = catMeta?.desc || '已习得的专属催眠技能，点击下方按钮可在当前剧情中释放。';
    return { idx, name: cleanName || str, tier: finalTier, desc };
  }

  function getProfileDataFromMvu() {
    const p = (state.statData && state.statData.主角 && typeof state.statData.主角 === 'object') ? state.statData.主角 : {};
    const level = Math.max(1, Math.min(5, Number(p.催眠术等级) || 1));
    const exp = Math.max(0, Number(p.催眠术经验) || 0);
    const yen = Math.max(0, Number(p.金钱) || 0);
    const tokens = Math.max(0, Number(p.系统代币) || 0);
    const rawSkills = Array.isArray(p.已学技能) ? p.已学技能 : [];
    const skills = rawSkills.filter(Boolean).map((s, i) => parseSkillEntry(s, i));

    const bagItems = [];
    const rawBag = p.背包;
    if (Array.isArray(rawBag)) {
      rawBag.forEach((entry, i) => {
        if (!entry) return;
        if (typeof entry === 'string') {
          bagItems.push({ key: entry, name: entry, qty: 1, rarity: 2, desc: '' });
        } else if (typeof entry === 'object') {
          const nm = String(entry.名称 || entry.name || `物品${i + 1}`);
          bagItems.push({
            key: nm,
            name: nm,
            qty: Math.max(1, Number(entry.数量 ?? entry.qty ?? 1)),
            rarity: Math.max(1, Math.min(5, Number(entry.稀有度 ?? entry.rarity ?? 2))),
            desc: String(entry.描述 || entry.desc || ''),
            exp: Number(entry.经验 || entry.exp || 0) || 0,
            skillName: String(entry.技能 || entry.skill || ''),
          });
        }
      });
    } else if (rawBag && typeof rawBag === 'object') {
      Object.entries(rawBag).forEach(([k, v]) => {
        if (k === '$meta' || !k) return;
        if (typeof v === 'number') {
          if (v > 0) bagItems.push({ key: k, name: k, qty: v, rarity: /技能书|秘典/.test(k) ? 3 : 2, desc: '' });
        } else if (v && typeof v === 'object') {
          const qty = Number(v.数量 ?? v.qty ?? 1);
          if (qty <= 0) return;
          bagItems.push({
            key: k,
            name: String(v.名称 || v.name || k),
            qty,
            rarity: Math.max(1, Math.min(5, Number(v.稀有度 ?? v.rarity ?? (/技能书|秘典/.test(k) ? 3 : 2)))),
            desc: String(v.描述 || v.desc || ''),
            exp: Number(v.经验 || v.exp || 0) || 0,
            skillName: String(v.技能 || v.skill || ''),
          });
        } else if (typeof v === 'string') {
          bagItems.push({ key: k, name: k, qty: 1, rarity: 2, desc: v });
        }
      });
    }
    return { level, exp, yen, money: yen, tokens, skills, bagItems };
  }

  function grantHypnosisExp(player, deltaExp) {
    if (!player || typeof player !== 'object') return { leveledUp: false, level: 1, exp: 0 };
    const add = Math.max(0, Number(deltaExp) || 0);
    player.催眠术经验 = Math.max(0, (Number(player.催眠术经验) || 0) + add);
    const curLv = Math.max(1, Number(player.催眠术等级) || 1);
    let leveledUp = false;
    if (curLv === 1 && player.催眠术经验 >= 80) {
      player.催眠术等级 = 2;
      leveledUp = true;
    }
    return { leveledUp, level: Number(player.催眠术等级) || curLv, exp: player.催眠术经验 };
  }

  async function mutateMvuPlayer(mutatorFn) {
    let synced = false;
    let mutatedSameRef = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          if (!data.stat_data.主角 || typeof data.stat_data.主角 !== 'object') {
            data.stat_data.主角 = { 金钱: 0, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
          }
          if (data.stat_data === state.statData) mutatedSameRef = true;
          mutatorFn(data.stat_data.主角, data.stat_data);
          await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          synced = true;
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] mutateMvuPlayer Mvu.replaceMvuData 失败，尝试回退:', e);
    }
    if (!synced) {
      try {
        if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars.stat_data) vars.stat_data = {};
            if (!vars.stat_data.主角 || typeof vars.stat_data.主角 !== 'object') {
              vars.stat_data.主角 = { 金钱: 0, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
            }
            if (vars.stat_data === state.statData) mutatedSameRef = true;
            mutatorFn(vars.stat_data.主角, vars.stat_data);
            return vars;
          }, { type: 'chat' });
          synced = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] mutateMvuPlayer updateVariablesWith 失败:', e);
      }
    }
    if (synced) {
      const fresh = getStatData();
      if (fresh) {
        state.statData = fresh;
        return synced;
      }
    }
    if (!mutatedSameRef) {
      if (!state.statData || typeof state.statData !== 'object') state.statData = {};
      if (!state.statData.主角 || typeof state.statData.主角 !== 'object') {
        state.statData.主角 = { 金钱: 0, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
      }
      mutatorFn(state.statData.主角, state.statData);
    }
    return synced;
  }

  async function buyProfileCourse(courseId) {
    const c = PF_COURSES.find(x => x.id === courseId);
    if (!c) return;
    const prof = getProfileDataFromMvu();
    const userId = getTavernUserIdentity();
    if (prof.level >= c.toLv) return showProfileToast('已修完该课程');
    if (prof.level !== c.fromLv) return showProfileToast(`需先达到 Lv.${c.fromLv}`);
    if (prof.exp < c.minExp) return showProfileToast(`经验不足，需达到 ${c.minExp} EXP`);
    if (prof.yen < c.price) return showProfileToast(`日元不足，还差 ¥${pfFmt(c.price - prof.yen)}`);

    await mutateMvuPlayer(p => {
      p.金钱 = Math.max(0, (Number(p.金钱) || 0) - c.price);
      p.催眠术等级 = c.toLv;
      if (c.id === 'c_basic' && (Number(p.催眠术经验) || 0) < 80) p.催眠术经验 = 80;
    });
    showProfileToast(`已报名「${c.name}」，成功突破至 Lv.${c.toLv}！`);
  }

  async function exchangeYenForTokens(packOrCustomTokens, sourceApp = 'profile') {
    const prof = getProfileDataFromMvu();
    let tokensToAdd = 0;
    let yenCost = 0;
    const preset = TOKEN_EXCHANGE_PACKS.find(x => x.id === packOrCustomTokens);
    if (preset) {
      tokensToAdd = preset.tokens;
      yenCost = preset.yen;
    } else {
      const n = Math.floor(Number(packOrCustomTokens) || 0);
      if (n <= 0) {
        const msg = '请输入大于 0 的兑换代币数量';
        return sourceApp === 'wish' ? showWishToast(msg) : showProfileToast(msg);
      }
      tokensToAdd = Math.min(999999, n);
      yenCost = tokensToAdd * TOKEN_EXCHANGE_RATE;
    }

    if (prof.yen < yenCost) {
      const diff = yenCost - prof.yen;
      const msg = `日元余额不足！需 ¥${pfFmt(yenCost)}（还差 ¥${pfFmt(diff)}）`;
      return sourceApp === 'wish' ? showWishToast(msg) : showProfileToast(msg);
    }

    await mutateMvuPlayer(p => {
      p.金钱 = Math.max(0, (Number(p.金钱) || 0) - yenCost);
      p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) + tokensToAdd);
    });
    state.tokenCustomDraft = '';
    const okMsg = `兑换成功！消耗 ¥${pfFmt(yenCost)} ➔ 获得 +✦${pfFmt(tokensToAdd)} 系统代币`;
    if (sourceApp === 'wish') showWishToast(okMsg);
    else showProfileToast(okMsg);
  }

  function castProfileSkill(skillIdx, parsed) {
    const prof = getProfileDataFromMvu();
    const sk = prof.skills.find(s => s.idx === Number(skillIdx));
    if (!sk) return;
    const isOver = sk.tier > prof.level;
    const dateKey = getGameDateKey(parsed);
    const dayMap = (state.profileSkillUsage && state.profileSkillUsage[dateKey]) || {};

    if (isOver && dayMap[sk.name]) {
      showProfileToast(`「${sk.name}」高于当前等级，每天只能越阶释放 1 次`);
      return;
    }

    if (isOver) {
      if (!state.profileSkillUsage || typeof state.profileSkillUsage !== 'object') state.profileSkillUsage = {};
      if (!state.profileSkillUsage[dateKey]) state.profileSkillUsage[dateKey] = {};
      state.profileSkillUsage[dateKey][sk.name] = true;
      saveProfileSkillUsage();
    }

    const dur = getProfileSkillDurationInfo(prof.level, sk.tier);
    const effectText = (sk.desc || '').replace(/[。；;]+$/, '');
    const promptTag = isOver
      ? `对目标越阶使用技能「${sk.name}」（作用：${effectText}；${sk.tier}阶技能，当前 Lv.${prof.level}，${dur.text}，今日越阶次数 1/1 已消耗）`
      : `对目标使用技能「${sk.name}」（作用：${effectText}；${sk.tier}阶技能，当前 Lv.${prof.level}，无越阶衰减）`;
    const filled = appendToTavernInput(promptTag);
    if (isOver) {
      showProfileToast(filled ? `越阶释放「${sk.name}」（今日 1/1 已用），已填入输入框` : `越阶释放「${sk.name}」（今日 1/1 已用）`);
    } else {
      showProfileToast(filled ? `已释放「${sk.name}」，施法标记已填入输入框` : `已释放技能「${sk.name}」`);
    }
  }

  async function useProfileBagItem(itemKey) {
    const prof = getProfileDataFromMvu();
    const item = prof.bagItems.find(x => x.key === itemKey);
    if (!item) return;
    const vis = resolveProfileItemVisual(item.name);

    // 技能书学习
    if (vis.cat === 'book' && (/技能书|秘典|秘籍/.test(item.name) || item.skillName)) {
      const learnedName = item.skillName || item.name.replace(/^技能书[：:\s·\-]*/, '').trim();
      if (prof.skills.some(s => s.name === learnedName)) {
        return showProfileToast(`已经学过「${learnedName}」了`);
      }
      await mutateMvuPlayer(p => {
        if (!Array.isArray(p.已学技能)) p.已学技能 = [];
        if (!p.已学技能.includes(learnedName)) p.已学技能.push(learnedName);
        if (p.背包 && typeof p.背包 === 'object' && !Array.isArray(p.背包)) {
          const cur = p.背包[itemKey];
          if (typeof cur === 'number') {
            if (cur <= 1) delete p.背包[itemKey];
            else p.背包[itemKey] = cur - 1;
          } else if (cur && typeof cur === 'object') {
            const q = Number(cur.数量 ?? cur.qty ?? 1);
            if (q <= 1) delete p.背包[itemKey];
            else cur.数量 = q - 1;
          }
        }
      });
      showProfileToast(`已习得技能「${learnedName}」，可前往技能页释放`);
      return;
    }

    // 经验笔记类道具
    if (item.exp > 0) {
      let upgraded = false;
      await mutateMvuPlayer(p => {
        const lvRes = grantHypnosisExp(p, item.exp);
        if (lvRes.leveledUp) upgraded = true;
        if (p.背包 && typeof p.背包 === 'object' && !Array.isArray(p.背包)) {
          const cur = p.背包[itemKey];
          if (typeof cur === 'number') {
            if (cur <= 1) delete p.背包[itemKey];
            else p.背包[itemKey] = cur - 1;
          } else if (cur && typeof cur === 'object') {
            const q = Number(cur.数量 ?? cur.qty ?? 1);
            if (q <= 1) delete p.背包[itemKey];
            else cur.数量 = q - 1;
          }
        }
      });
      showProfileToast(upgraded ? `经验 +${item.exp}，已自然晋升 Lv.2！` : `使用「${item.name}」，经验 +${item.exp}`);
      return;
    }

    // 普通服饰/礼物/食物/情趣道具：连带具体机关与玩法描述填入输入框，方便主剧情AI直接接梗演出
    const cleanItemDesc = String(item.desc || '').trim().replace(/[。；;]+$/, '');
    const bagTag = cleanItemDesc
      ? `[拿出/使用背包物品：${item.name}（外观与玩法机制：${cleanItemDesc}）]`
      : `[拿出/使用背包物品：${item.name}]`;
    const filled = appendToTavernInput(bagTag);
    showProfileToast(filled ? `已将「${item.name}」及玩法机制填入输入框` : `「${item.name}」可在剧情中拿出或赠送`);
  }

  const _tavernUserAvatarCache = {
    name: '',
    url: '',
    fallbackUrl: '',
    fetching: false,
    fetchedAt: 0,
  };

  function isBlankPlaceholderSrc(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '#' || /^about:/i.test(s)) return true;
    if (/^data:image\/gif;base64,R0lGODlhAQAB/i.test(s)) return true;
    if (/(^|\/)(transparent|blank|spacer|pixel)\.(png|gif|webp|svg)(\?|$)/i.test(s)) return true;
    return false;
  }

  function isLoadedRealImg(img) {
    if (!img) return false;
    const raw = img.getAttribute('src') || '';
    const resolved = img.currentSrc || img.src || raw;
    if (isBlankPlaceholderSrc(raw) || isBlankPlaceholderSrc(resolved)) return false;
    if (img.complete && (img.naturalWidth <= 2 || img.naturalHeight <= 2)) return false;
    return true;
  }

  function resolveTavernAbsUrl(raw) {
    const s = String(raw || '').trim();
    if (isBlankPlaceholderSrc(s)) return '';
    if (/^(https?:|data:|blob:)/i.test(s)) return s;
    try {
      const baseHref = (parentWin.location && parentWin.location.href && !/^about:/i.test(parentWin.location.href))
        ? parentWin.location.href
        : '';
      if (baseHref) return new URL(s, baseHref).href;
    } catch {}
    const origin = (parentWin.location && parentWin.location.origin && parentWin.location.origin !== 'null')
      ? parentWin.location.origin
      : '';
    if (!origin) return s;
    return s.startsWith('/') ? `${origin}${s}` : `${origin}/${s}`;
  }

  function buildPersonaAvatarUrls(fileOrUrl, ctx) {
    const s = String(fileOrUrl || '').trim();
    if (isBlankPlaceholderSrc(s)) return { url: '', fallbackUrl: '' };
    if (/^(https?:|data:|blob:|\/|thumbnail\?|User(%20| )Avatars\/)/i.test(s)) {
      const url = resolveTavernAbsUrl(s);
      let fallbackUrl = '';
      const thumbMatch = s.match(/[?&]type=persona&file=([^&#]+)/i) || s.match(/[?&]file=([^&#]+)&type=persona/i);
      const rawMatch = s.match(/User(?:%20| )Avatars\/([^?#]+)/i);
      if (thumbMatch && thumbMatch[1]) {
        try { fallbackUrl = resolveTavernAbsUrl(`User Avatars/${encodeURIComponent(decodeURIComponent(thumbMatch[1]))}`); } catch {}
      } else if (rawMatch && rawMatch[1]) {
        try { fallbackUrl = resolveTavernAbsUrl(`thumbnail?type=persona&file=${encodeURIComponent(decodeURIComponent(rawMatch[1]))}`); } catch {}
      }
      if (fallbackUrl === url) fallbackUrl = '';
      return { url, fallbackUrl };
    }
    let primary = '';
    try {
      if (ctx && typeof ctx.getThumbnailUrl === 'function') {
        primary = resolveTavernAbsUrl(ctx.getThumbnailUrl('persona', s));
      }
    } catch {}
    if (!primary) primary = resolveTavernAbsUrl(`thumbnail?type=persona&file=${encodeURIComponent(s)}`);
    let fallbackUrl = resolveTavernAbsUrl(`User Avatars/${encodeURIComponent(s)}`);
    if (fallbackUrl === primary) fallbackUrl = '';
    return { url: primary, fallbackUrl };
  }

  function resolvePersonaFileFromContext(ctx, userName) {
    if (!ctx || typeof ctx !== 'object') return '';
    const pu = ctx.powerUserSettings || {};
    const personas = (pu.personas && typeof pu.personas === 'object') ? pu.personas : null;
    const descs = (pu.persona_descriptions && typeof pu.persona_descriptions === 'object') ? pu.persona_descriptions : null;
    const curCharAvatar = (Array.isArray(ctx.characters) && ctx.characterId !== undefined && ctx.characters[ctx.characterId])
      ? String(ctx.characters[ctx.characterId].avatar || '').trim()
      : '';
    const curGroupId = ctx.groupId ? String(ctx.groupId).trim() : '';

    const isBoundToCurrent = file => {
      const conns = descs && descs[file] && Array.isArray(descs[file].connections) ? descs[file].connections : null;
      if (!conns) return false;
      return conns.some(c =>
        (curCharAvatar && c && c.type === 'character' && String(c.id || '').trim() === curCharAvatar) ||
        (curGroupId && c && c.type === 'group' && String(c.id || '').trim() === curGroupId)
      );
    };

    if (ctx.chatMetadata && typeof ctx.chatMetadata.persona === 'string' && ctx.chatMetadata.persona.trim()) {
      return ctx.chatMetadata.persona.trim();
    }
    if (typeof ctx.user_avatar === 'string' && ctx.user_avatar.trim()) {
      return ctx.user_avatar.trim();
    }
    const targetName = String(userName || '').trim();
    if (personas && targetName) {
      const matches = Object.keys(personas).filter(k => String(personas[k] || '').trim() === targetName);
      if (matches.length === 1) return matches[0];
      if (matches.length > 1) {
        const bound = matches.find(isBoundToCurrent);
        if (bound) return bound;
        const activeDesc = typeof pu.persona_description === 'string' ? pu.persona_description.trim() : '';
        if (activeDesc && descs) {
          const byDesc = matches.find(k => descs[k] && String(descs[k].description || '').trim() === activeDesc);
          if (byDesc) return byDesc;
        }
        if (pu.default_persona && matches.includes(pu.default_persona)) return pu.default_persona;
        return matches[0];
      }
    }
    if (descs) {
      const boundFile = Object.keys(descs).find(isBoundToCurrent);
      if (boundFile) return boundFile;
    }
    if (Array.isArray(ctx.chat)) {
      for (let i = ctx.chat.length - 1; i >= 0; i--) {
        const m = ctx.chat[i];
        if (m && m.is_user && !m.is_system && typeof m.force_avatar === 'string' && m.force_avatar.trim()) {
          return m.force_avatar.trim();
        }
      }
    }
    if (typeof pu.default_persona === 'string' && pu.default_persona.trim()) {
      return pu.default_persona.trim();
    }
    if (typeof pu.persona_selected === 'string' && pu.persona_selected.trim()) {
      return pu.persona_selected.trim();
    }
    return '';
  }

  function ensureTavernUserAvatarAsync(userName, ctx) {
    const now = Date.now();
    if (_tavernUserAvatarCache.fetching || (now - _tavernUserAvatarCache.fetchedAt < 10000)) return;
    _tavernUserAvatarCache.fetching = true;
    _tavernUserAvatarCache.fetchedAt = now;
    (async () => {
      try {
        const fetcher = typeof parentWin.fetch === 'function' ? parentWin.fetch.bind(parentWin) : fetch;
        const resp = await fetcher('/api/settings/get', {
          method: 'POST',
          headers: getTavernRequestHeaders(),
          body: JSON.stringify({}),
        });
        if (!resp || !resp.ok) return;
        const data = await resp.json();
        let settingsObj = data && data.settings;
        if (typeof settingsObj === 'string') { try { settingsObj = JSON.parse(settingsObj); } catch { settingsObj = null; } }
        let file = (settingsObj && typeof settingsObj.user_avatar === 'string' && settingsObj.user_avatar.trim()) || '';
        if (!file && settingsObj && settingsObj.power_user) {
          const pu = settingsObj.power_user;
          const targetName = String(userName || '').trim();
          if (pu.personas && targetName) {
            file = Object.keys(pu.personas).find(k => String(pu.personas[k] || '').trim() === targetName) || '';
          }
          if (!file && typeof pu.default_persona === 'string') file = pu.default_persona.trim();
        }
        if (file) {
          const built = buildPersonaAvatarUrls(file, ctx);
          if (built.url) {
            _tavernUserAvatarCache.name = String(userName || '').trim();
            _tavernUserAvatarCache.url = built.url;
            _tavernUserAvatarCache.fallbackUrl = built.fallbackUrl;
            if (!cleanedUp && uiMounted && state.isOpen && (state.activeApp === 'profile' || state.activeApp === 'settings')) {
              render();
            }
          }
        }
      } catch {} finally {
        _tavernUserAvatarCache.fetching = false;
      }
    })();
  }

  function getTavernUserIdentity() {
    let name = '';
    let avatarUrl = '';
    let fallbackAvatarUrl = '';
    try {
      const ctx =
        (parentWin.SillyTavern && typeof parentWin.SillyTavern.getContext === 'function' && parentWin.SillyTavern.getContext()) ||
        (window.SillyTavern && typeof window.SillyTavern.getContext === 'function' && window.SillyTavern.getContext()) ||
        null;
      name =
        (ctx && (ctx.name1 || ctx.userName)) ||
        parentWin.name1 ||
        window.name1 ||
        '';
      if (!name) {
        const nameInp = parentDoc.getElementById('your_name');
        if (nameInp && nameInp.value) name = String(nameInp.value).trim();
      }
      if (!name) {
        const selName = parentDoc.querySelector('#user_avatar_block .avatar-container.selected .ch_name');
        if (selName && selName.textContent) name = selName.textContent.trim();
      }

      const applyCandidate = raw => {
        if (avatarUrl || !raw) return;
        const built = buildPersonaAvatarUrls(raw, ctx);
        if (built.url) {
          avatarUrl = built.url;
          fallbackAvatarUrl = built.fallbackUrl;
        }
      };

      // 1. 最优先：直接索引聊天记录里玩家最近一条消息的真实头像（跳过空白/1x1占位图）
      const userImgs = parentDoc.querySelectorAll('#chat .mes[is_user="true"] .avatar img, .mes[is_user="true"] .avatar img');
      for (let i = userImgs.length - 1; i >= 0; i--) {
        const img = userImgs[i];
        if (isLoadedRealImg(img)) {
          applyCandidate(img.currentSrc || img.src || img.getAttribute('src'));
          if (avatarUrl) break;
        }
      }
      // 兼容用 CSS background-image 渲染玩家头像的主题
      if (!avatarUrl) {
        const userAvas = parentDoc.querySelectorAll('#chat .mes[is_user="true"] .avatar, .mes[is_user="true"] .avatar');
        for (let i = userAvas.length - 1; i >= 0; i--) {
          try {
            const bg = parentWin.getComputedStyle ? parentWin.getComputedStyle(userAvas[i]).backgroundImage : '';
            const m = bg && bg.match(/url\(["']?([^"')]+)["']?\)/i);
            if (m && m[1]) {
              applyCandidate(m[1]);
              if (avatarUrl) break;
            }
          } catch {}
        }
      }

      // 2. 聊天里还没有玩家消息时，从酒馆上下文反查人设文件名
      if (!avatarUrl) {
        const ctxFile = resolvePersonaFileFromContext(ctx, name) || parentWin.user_avatar || window.user_avatar || '';
        applyCandidate(ctxFile);
      }

      // 3. 兜底：若笑脸面板已实际加载出真实头像，再读取选中项（绝不读取未加载的占位图）
      if (!avatarUrl) {
        const selBlock = parentDoc.querySelector('#user_avatar_block .avatar-container.selected');
        if (selBlock) {
          const selImg = selBlock.querySelector('img');
          if (isLoadedRealImg(selImg)) {
            applyCandidate(selImg.currentSrc || selImg.src || selImg.getAttribute('src'));
          } else if (selBlock.getAttribute('imgfile')) {
            applyCandidate(selBlock.getAttribute('imgfile'));
          }
        }
      }

      // 4. 命中缓存，或静默向 /api/settings/get 拉取一次并自动刷新
      const cleanName = String(name || '').trim();
      if (avatarUrl) {
        _tavernUserAvatarCache.name = cleanName;
        _tavernUserAvatarCache.url = avatarUrl;
        _tavernUserAvatarCache.fallbackUrl = fallbackAvatarUrl;
      } else if (_tavernUserAvatarCache.url && (!_tavernUserAvatarCache.name || _tavernUserAvatarCache.name === cleanName)) {
        avatarUrl = _tavernUserAvatarCache.url;
        fallbackAvatarUrl = _tavernUserAvatarCache.fallbackUrl;
      } else {
        ensureTavernUserAvatarAsync(cleanName, ctx);
      }
    } catch {}
    return {
      name: String(name || '主角').trim() || '主角',
      avatarUrl: String(avatarUrl || '').trim(),
      fallbackAvatarUrl: String(fallbackAvatarUrl || '').trim(),
    };
  }

  function renderProfile(parsed) {
    const prof = getProfileDataFromMvu();
    const userId = getTavernUserIdentity();
    const meta = PF_LEVEL_META[prof.level] || PF_LEVEL_META[1];
    const dateKey = getGameDateKey(parsed);
    const dayUsage = (state.profileSkillUsage && state.profileSkillUsage[dateKey]) || {};

    const expPct = meta.nextExp ? Math.min(100, Math.round((prof.exp / meta.nextExp) * 100)) : 100;
    const isCap = !!(meta.nextExp && prof.exp >= meta.nextExp && meta.needCourse);
    const expHint = !meta.nextExp
      ? 'MAX · 巅峰'
      : isCap
        ? `瓶颈 · 需${meta.needCourse}`
        : `${pfFmt(prof.exp)} / ${pfFmt(meta.nextExp)} EXP`;

    // 1. 成长课程 Tab
    let tabHtml = '';
    if (state.profileTab === 'growth') {
      const coursesHtml = PF_COURSES.map(c => {
        const owned = prof.level >= c.toLv;
        const isNext = prof.level === c.fromLv;
        const expOk = prof.exp >= c.minExp;
        const yenOk = prof.yen >= c.price;
        const canBuy = !owned && isNext && expOk && yenOk;
        let btnText = '未解锁', btnCls = 'disabled';
        if (owned) { btnText = '已修完'; btnCls = 'owned'; }
        else if (canBuy) { btnText = '报名突破'; btnCls = 'buy'; }
        else if (isNext && !expOk) { btnText = `需 ${c.minExp} EXP`; }
        else if (isNext && !yenOk) { btnText = '日元不足'; }

        return `
          <div class="pf-ticket ${canBuy ? 'ready' : ''} ${owned ? 'done' : ''}">
            <div class="pf-t-stub">
              <span class="pf-t-lv">Lv.${c.toLv}</span>
              <span class="pf-t-sub">突破券</span>
            </div>
            <div class="pf-t-body">
              <div class="pf-t-top">
                <span class="pf-t-name">${esc(c.name)}</span>
                <span class="pf-t-price">¥${pfFmt(c.price)}</span>
              </div>
              <div class="pf-t-desc">${esc(c.desc)}</div>
              <div class="pf-t-foot">
                <span class="pf-t-req">${c.minExp > 0 ? `需 Lv.${c.fromLv} 且 ≥${c.minExp} EXP` : 'Lv.1 可选加速'}</span>
                <button class="pf-btn ${btnCls}" data-pf-buy-course="${c.id}" ${owned ? 'disabled' : ''}>${btnText}</button>
              </div>
            </div>
          </div>`;
      }).join('');

      tabHtml = `
        <div class="pf-card">
          <div class="pf-card-head">
            <span class="pf-card-title">Lv.${prof.level} ${esc(meta.cn)} · 能力边界</span>
            <span class="pf-card-sub">短期${esc(meta.shortCap)} / 永久${esc(meta.permCap)}</span>
          </div>
          ${meta.rules.map((r, i) => `
            <div class="pf-rule-row">
              <span class="pf-rule-num">${i + 1}</span>
              <span>${esc(r)}</span>
            </div>`).join('')}
        </div>
        <div class="pf-card">
          <div class="pf-card-head">
            <span class="pf-card-title">小手机突破课程</span>
            <span class="pf-card-sub">仅消耗日元</span>
          </div>
          ${coursesHtml}
        </div>`;
    } else if (state.profileTab === 'skills') {
      // 2. 技能 Tab（含释放按钮与越阶每日限 1 次机制）
      const skCards = prof.skills.length
        ? prof.skills.map(sk => {
            const ts = PF_TIER_STYLE[sk.tier] || PF_TIER_STYLE[2];
            const dur = getProfileSkillDurationInfo(prof.level, sk.tier);
            const isOver = sk.tier > prof.level;
            const usedToday = !!(isOver && dayUsage[sk.name]);
            let quotaHtml = '';
            let btnCls = '';
            let btnText = '释放技能';
            if (!isOver) {
              quotaHtml = `<span class="pf-sk-quota">同阶常驻 · 今日不限次数</span>`;
            } else if (usedToday) {
              quotaHtml = `<span class="pf-sk-quota over-used">越阶冷却 · 今日 0/1 次（明日刷新）</span>`;
              btnCls = 'used';
              btnText = '今日已释放';
            } else {
              quotaHtml = `<span class="pf-sk-quota over-ready">越阶限制 · 今日剩余 1/1 次</span>`;
              btnCls = 'over';
              btnText = '越阶释放 (1/1)';
            }

            return `
              <div class="pf-sk-card" style="--pf-tier-c:${ts.color};">
                <div class="pf-sk-head">
                  <span class="pf-sk-name">${esc(sk.name)}</span>
                  <span class="pf-sk-badge" style="background:${ts.bg};color:${ts.color};">${ts.label}</span>
                </div>
                <div class="pf-sk-desc">${esc(sk.desc)}</div>
                <div class="pf-sk-dur">
                  <span style="color:var(--pf-ink-muted);font-weight:700;">当前 Lv.${prof.level} 生效</span>
                  <span class="${dur.cls}">${dur.text}</span>
                </div>
                <div class="pf-sk-act">
                  ${quotaHtml}
                  <button class="pf-cast-btn ${btnCls}" data-pf-cast-skill="${sk.idx}" ${usedToday ? 'disabled' : ''}>${btnText}</button>
                </div>
              </div>`;
          }).join('')
        : `<div style="text-align:center;padding:24px 10px;color:var(--pf-ink-muted);font-size:11.5px;line-height:1.6;">暂未习得任何催眠技能<br>可通过祈愿抽卡或行囊里的技能书学习</div>`;

      tabHtml = `
        <div class="pf-card">
          <div class="pf-card-head">
            <span class="pf-card-title">已习得技能</span>
            <span class="pf-card-sub">共 ${prof.skills.length} 项 · 越阶每日限1次</span>
          </div>
          ${skCards}
        </div>`;
    } else {
      // 3. 行囊 Tab（8类通用赛璐璐矢量图自动匹配）
      const filters = [
        { k: 'all', lbl: '全部' },
        { k: 'book', lbl: '技能书' },
        { k: 'outfit', lbl: '服饰丝袜' },
        { k: 'food', lbl: '食物甜品' },
        { k: 'item', lbl: '道具杂项' },
      ];
      const enriched = prof.bagItems.map(it => ({ ...it, vis: resolveProfileItemVisual(it.name) }));
      const list = state.profileBagFilter === 'all'
        ? enriched
        : enriched.filter(x => x.vis.cat === state.profileBagFilter);

      let sel = list.find(x => x.key === state.profileSelectedBagKey) || list[0] || null;
      if (sel) state.profileSelectedBagKey = sel.key;

      const slots = Math.max(8, Math.ceil(list.length / 4) * 4);
      let gridHtml = '';
      for (let i = 0; i < slots; i++) {
        const it = list[i];
        if (it) {
          const isSel = sel && sel.key === it.key;
          gridHtml += `
            <div class="pf-inv-cell ${isSel ? 'selected' : ''}" data-pf-bag-sel="${esc(it.key)}">
              <span class="pf-inv-qty">×${it.qty}</span>
              <div class="pf-inv-svg">${PF_SVGS[it.vis.svgKey] || PF_SVGS.misc}</div>
              <div class="pf-inv-lbl">${esc(it.name)}</div>
            </div>`;
        } else {
          gridHtml += `<div class="pf-inv-cell empty"></div>`;
        }
      }

      let detailHtml = '';
      if (sel) {
        const ts = PF_TIER_STYLE[sel.rarity] || PF_TIER_STYLE[2];
        const isBook = sel.vis.cat === 'book' && (/技能书|秘典|秘籍/.test(sel.name) || sel.skillName);
        const btnLabel = isBook ? '翻阅学习技能书' : sel.exp > 0 ? `使用（+${sel.exp} EXP）` : '在剧情中拿出 / 使用';
        const descTxt = sel.desc || `系统已自动归类为【${sel.vis.catLabel}】，点击下方按钮可在正文中拿出、赠送或使用。`;
        detailHtml = `
          <div class="pf-inv-detail">
            <div class="pf-inv-d-row">
              <div class="pf-inv-d-stage">${PF_SVGS[sel.vis.svgKey] || PF_SVGS.misc}</div>
              <div style="flex:1;min-width:0;">
                <div class="pf-inv-d-name">${esc(sel.name)}</div>
                <div class="pf-inv-d-meta">
                  <span class="pf-inv-d-pill" style="background:${ts.bg};color:${ts.color};">${sel.rarity}★ 稀有度</span>
                  <span class="pf-inv-d-pill">${sel.vis.catLabel}</span>
                  <span class="pf-inv-d-pill">持有 ×${sel.qty}</span>
                </div>
              </div>
            </div>
            <div class="pf-inv-d-desc">${esc(descTxt)}</div>
            <button class="pf-inv-d-btn" data-pf-use-item="${esc(sel.key)}">${btnLabel}</button>
          </div>`;
      } else {
        detailHtml = `<div style="text-align:center;padding:12px;font-size:11px;color:var(--pf-ink-muted);">该分类下暂时空空如也</div>`;
      }

      tabHtml = `
        <div class="pf-card">
          <div class="pf-card-head">
            <span class="pf-card-title">个人行囊</span>
            <span class="pf-card-sub">通用矢量图 · ${prof.bagItems.length} 种</span>
          </div>
          <div class="pf-bag-tabs">
            ${filters.map(f => `<button class="pf-bag-tab ${state.profileBagFilter === f.k ? 'active' : ''}" data-pf-bag-filter="${f.k}">${f.lbl}</button>`).join('')}
          </div>
          <div class="pf-inv-grid">${gridHtml}</div>
          ${detailHtml}
        </div>`;
    }

    const totalBagCount = prof.bagItems.reduce((acc, x) => acc + x.qty, 0);

    const pfThemeMode = state.config.profileTheme === 'neon' ? 'neon' : state.config.profileTheme === 'journal' ? 'journal' : 'glass';
    const pfWrapThemeCls = pfThemeMode === 'neon' ? 'pf-theme-neon' : pfThemeMode === 'glass' ? 'pf-theme-glass' : '';
    const pfTopBadgeText = pfThemeMode === 'neon' ? '催眠师档案 · 暗夜紫金' : pfThemeMode === 'glass' ? '个人档案 · 桜川终端卡' : '桜川高校 · 高二B班';
    return `
      <div class="pf-wrap ${pfWrapThemeCls}">
        ${state.profileToast ? `<div class="pf-toast">${esc(state.profileToast)}</div>` : ''}
        <div class="pf-hero">
          <div class="pf-sailor-stripe"></div>
          <div class="pf-top-nav">
            <button class="pf-icon-btn" data-open-app="home" title="返回桌面">‹</button>
            <span class="pf-ep-badge">${pfTopBadgeText}</span>
            <button class="pf-icon-btn" data-refresh-mvu="1" title="同步最新变量" style="font-size:13px;">↻</button>
          </div>
          <div class="pf-id-card">
            <div class="pf-bandaid">${PF_SVGS.bandaid}</div>
            <div class="pf-polaroid">
              ${userId.avatarUrl
                ? `<img class="pf-polaroid-img" src="${esc(userId.avatarUrl)}" data-fb="${esc(userId.fallbackAvatarUrl || '')}" data-fb-next="1" alt="${esc(userId.name)}" /><div class="pf-polaroid-fallback" style="display:none;">${PF_SVGS.avatarCrest}</div>`
                : PF_SVGS.avatarCrest}
              <div class="pf-polaroid-lv">LV.${prof.level}</div>
            </div>
            <div class="pf-id-main">
              <div class="pf-id-row">
                <span class="pf-id-name">${esc(userId.name)}</span>
                <span class="pf-id-tag">${esc(meta.cn)}</span>
              </div>
              <div class="pf-id-title">${esc(meta.title)}</div>
              <div class="pf-exp-meta ${isCap ? 'cap' : ''}">
                <span>EXP 成长进度</span>
                <span>${esc(expHint)}</span>
              </div>
              <div class="pf-exp-bar"><div class="pf-exp-fill" style="width:${expPct}%"></div></div>
            </div>
          </div>
        </div>

        <div class="pf-scroll">
          <div class="pf-wallet-grid">
            <div class="pf-wallet-box">
              ${PF_SVGS.yen}
              <div>
                <div class="pf-w-lbl">持有日元</div>
                <div class="pf-w-val">¥${pfFmt(prof.yen)}</div>
              </div>
            </div>
            <div class="pf-wallet-box">
              ${PF_SVGS.token}
              <div style="min-width:0;">
                <div class="pf-w-lbl">系统代币（抽卡）</div>
                <div class="pf-w-val">${pfFmt(prof.tokens)}</div>
              </div>
              <button type="button" class="pf-ex-mini-btn" data-pf-toggle-ex="1" title="使用日元兑换系统代币">${state.pfExchangeOpen ? '收起' : '兑换'}</button>
            </div>
          </div>

          ${state.pfExchangeOpen ? `
            <div class="pf-ex-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:800;">
                <span>💴 日元兑换系统代币</span>
                <span style="color:var(--pf-ink-muted);">基础汇率 ¥100 = ✦1</span>
              </div>
              <div class="pf-ex-grid">
                ${TOKEN_EXCHANGE_PACKS.map(pk => `
                  <button type="button" class="pf-ex-item ${pk.hot ? 'hot' : ''}" data-token-ex-pack="${pk.id}" data-token-ex-src="profile" ${prof.yen < pk.yen ? 'disabled' : ''}>
                    <div style="display:flex;justify-content:space-between;width:100%;font-size:11px;font-weight:900;">
                      <span>+✦${pfFmt(pk.tokens)}</span>
                      <span style="color:#b45309;">¥${pfFmt(pk.yen)}</span>
                    </div>
                    <div style="font-size:9px;color:var(--pf-ink-muted);font-weight:700;">${esc(pk.label)} · ${esc(pk.tag)}</div>
                  </button>
                `).join('')}
              </div>
              <div class="pf-ex-custom-row">
                <input id="st-pf-token-inp" class="pf-ex-inp" type="number" min="1" step="10" placeholder="自定义代币数 (×¥100)..." value="${esc(state.tokenCustomDraft || '')}" />
                <button type="button" class="pf-ex-mini-btn" style="padding:5px 10px;font-size:10.5px;" data-token-ex-custom="profile">确认兑换</button>
              </div>
            </div>
          ` : ''}

          <div class="pf-cap-strip">
            <div class="pf-cap-cell"><div class="pf-cap-v">${meta.maxHyp}%</div><div class="pf-cap-k">催眠上限</div></div>
            <div class="pf-cap-cell"><div class="pf-cap-v">${meta.maxDepth}</div><div class="pf-cap-k">深度上限</div></div>
            <div class="pf-cap-cell"><div class="pf-cap-v">${meta.mult}</div><div class="pf-cap-k">诱导倍率</div></div>
            <div class="pf-cap-cell"><div class="pf-cap-v">${meta.shortCap}/${meta.permCap}</div><div class="pf-cap-k">短/永槽位</div></div>
          </div>

          ${tabHtml}
        </div>

        <div class="pf-dock">
          <button class="pf-dock-btn ${state.profileTab === 'growth' ? 'active' : ''}" data-pf-tab="growth">
            ${PF_SVGS.navGrowth}<span>成长课程</span>
          </button>
          <button class="pf-dock-btn ${state.profileTab === 'skills' ? 'active' : ''}" data-pf-tab="skills">
            ${PF_SVGS.navSkill}<span>技能 (${prof.skills.length})</span>
          </button>
          <button class="pf-dock-btn ${state.profileTab === 'bag' ? 'active' : ''}" data-pf-tab="bag">
            ${PF_SVGS.navBag}<span>行囊 (${totalBagCount})</span>
          </button>
        </div>
      </div>`;
  }


  // =========================================================================
  // 独立玩法 App 远程按需加载引擎（apps/jobs.js, darknet.js, wish.js, quests.js, peek.js）
  // =========================================================================
  function isMvuTaskCompleted(taskKey) {
    const tasks = state.statData?.主角?.进行中任务;
    if (!tasks || typeof tasks !== 'object' || !taskKey) return false;
    const rec = tasks[taskKey];
    if (!rec || typeof rec !== 'object') return false;
    if (rec.是否完成 === true || rec.是否完成 === 'true' || rec.是否完成 === '是' || rec.是否完成 === 1) return true;
    const prog = String(rec.进度 || '').trim();
    if (/(已完成|待结算|可结算|可领取|已达成|^完成$|^done$|^completed$)/i.test(prog)) return true;
    return false;
  }

  const EXT_APPS = {};
  const EXT_APP_PROMISES = {};
  const EXT_APP_ERRORS = {};

  let sharedAudioCtx = null;
  function getSharedAudioCtx() {
    try {
      const AC = (uiWin && (uiWin.AudioContext || uiWin.webkitAudioContext))
        || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
      if (!AC) return null;
      if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
      return sharedAudioCtx;
    } catch {
      return null;
    }
  }
  function closeSharedAudioCtx() {
    if (sharedAudioCtx) {
      try { sharedAudioCtx.close(); } catch {}
      sharedAudioCtx = null;
    }
  }

  function openCharWechatChat(who) {
    if (!who) return;
    ensureDynamicContacts();
    const aliases = findVisitorAliasesForName(who);
    const sess = state.chatData.contacts.find(c => c.type === 'single' && (c.name === who || aliases.includes(c.name)));
    state.activeApp = 'chat';
    state.chatTab = 'chats';
    if (sess) {
      sess.hiddenInChatList = false;
      sess.unread = 0;
      saveChatData();
      state.activeChatId = sess.id;
    }
    render();
  }

  function createAppBridge() {
    return {
      GH_REPO_BASE, STORAGE_KEY_CFG,
      STORAGE_KEY_JOBS_PREFIX, STORAGE_KEY_DARKNET_PREFIX, STORAGE_KEY_WISH_PREFIX, STORAGE_KEY_QUESTS_PREFIX,
      FIXED_CHARS, FIXED_CHAR_NAMES, DEFAULT_AVATARS, isCrossoverChar,
      TOKEN_EXCHANGE_PACKS, PF_SKILL_CATALOG, ICONS, DEFAULT_PYQ_PROMPT, VISITOR_THEME_PRESETS,
      state, saveJSON, getCurrentSaveKey, getCurrentChatMessageCount,
      syncPhoneToChatMetadata, parseGameTime, tryParseJsonSafe, callSubApi,
      getStatData, getCharRecord, getOtherCharNames, sanitizePromptText,
      getRecentStoryContext, loadAllCharLorebookEntries, retrieveBrainMemories, retrieveAcuSummaries,
      isCharWechatUnlocked, formatRichCharStateForSocial, getTavernUserIdentity,
      getVisitorMembers, findVisitorById, getVisitorMemberAvatar, getVisitorUnlockProgress,
      triggerVisitorUnlock, ensureVisitorLorebookEntries, removeVisitorLorebookEntries,
      removeVisitorFromMvuVariables, buildVisitorMvuRecord, formatVisitorStoryForReader,
      findVisitorAliasesForName, loadVisitorsData, getVisitorsFailedFiles: () => _visitorsFailedFiles,
      getCustomVisitors, setCustomVisitors, saveCustomVisitorsToStorage, rebuildVisitorsList,
      applyVisitorCustomAvatarById, resetVisitorCustomAvatarById,
      ensureDynamicContacts, saveChatData,
      esc, getCharColor, getGameDateKey, appendToTavernInput,
      getProfileDataFromMvu, mutateMvuPlayer, isMvuTaskCompleted, grantHypnosisExp,
      getSharedAudioCtx, loadAppCss, render, patchAppBody, renderOverlayLayer, clearOverlayLayer,
      getMvuSnapshotSafe,
      renderPersonAvatar, getCurrentPeriod, getPrimaryEventNameForDate, sliceStoryKeepEnding,
      compressImageFile, uiAlert, uiConfirm, releaseInputLock, reclaimInputFocus, focusShield,
      openCharWechatChat, getShrineQuestCardHtml,
      $id, $q, $qa,
      ensureJobsData, saveJobsData, ensureDarknetData, saveDarknetData,
      get CROSSOVER_VISITORS() { return CROSSOVER_VISITORS; },
      get DAILY_JOBS_LIST() { return EXT_APPS.jobs?.DAILY_JOBS_LIST || []; },
      get uiWin() { return uiWin; },
      get uiDoc() { return uiDoc; },
      get peekAnimRaf() { return peekAnimRaf; },
      set peekAnimRaf(v) { peekAnimRaf = v; },
      get peekAudioCtx() { return peekAudioCtx; },
      set peekAudioCtx(v) { peekAudioCtx = v; },
      get lastMvuSnapshot() { return lastMvuSnapshot; },
      set lastMvuSnapshot(v) { lastMvuSnapshot = v; },
    };
  }

  async function ensureExternalApp(name, forceReload = false) {
    if (!forceReload && EXT_APPS[name]) return EXT_APPS[name];
    if (!forceReload && EXT_APP_PROMISES[name]) return EXT_APP_PROMISES[name];
    delete EXT_APP_ERRORS[name];
    const url = GH_REPO_BASE + 'apps/' + name + '.js';
    const cssTask = loadAppCss(name);
    EXT_APP_PROMISES[name] = Promise.all([
      fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }),
      cssTask,
    ])
      .then(([code]) => {
        const mod = new Function('ctx', code)(createAppBridge());
        EXT_APPS[name] = mod || {};
        delete EXT_APP_PROMISES[name];
        const needRender = state.isOpen && (state.activeApp === name || (name === 'moments' && state.activeApp === 'chat' && state.chatTab === 'moments'));
        if (needRender) render();
        return EXT_APPS[name];
      })
      .catch(err => {
        delete EXT_APP_PROMISES[name];
        EXT_APP_ERRORS[name] = String(err?.message || err || '网络错误');
        console.warn('[st-phone] 远程模块加载失败:', name, err);
        const needRender = state.isOpen && (state.activeApp === name || (name === 'moments' && state.activeApp === 'chat' && state.chatTab === 'moments'));
        if (needRender) render();
        return null;
      });
    return EXT_APP_PROMISES[name];
  }

  function renderExtAppLoading(appName, label) {
    if (!EXT_APPS[appName] && !EXT_APP_PROMISES[appName] && !EXT_APP_ERRORS[appName]) {
      ensureExternalApp(appName);
    }
    const err = EXT_APP_ERRORS[appName];
    if (err) {
      return `<div class="ext-app-loading">
        <div style="font-size:15px;font-weight:700;color:#fca5a5;">${esc(label)} 模块加载失败</div>
        <div style="font-size:12px;opacity:0.8;">${esc(err)}</div>
        <button type="button" class="ext-app-retry" data-retry-ext-app="${esc(appName)}">重新加载</button>
      </div>`;
    }
    return `<div class="ext-app-loading">
      <div class="ext-app-spinner"></div>
      <div style="font-size:13px;">正在从 GitHub 按需加载「${esc(label)}」...</div>
    </div>`;
  }

  // --- Jobs 委托接口 ---
  function ensureJobsData() {
    if (EXT_APPS.jobs?.ensureJobsData) return EXT_APPS.jobs.ensureJobsData();
    if (!state.jobsData || typeof state.jobsData !== 'object') state.jobsData = { activeIds: [], todayDone: 0, totalEarned: 0, todayDoneIds: [], acceptedFloors: {} };
    if (!Array.isArray(state.jobsData.activeIds)) state.jobsData.activeIds = [];
    return state.jobsData;
  }
  function saveJobsData() {
    if (EXT_APPS.jobs?.saveJobsData) return EXT_APPS.jobs.saveJobsData();
    ensureJobsData();
    syncPhoneToChatMetadata();
  }
  function applyDailyJob(id) { return EXT_APPS.jobs?.applyDailyJob?.(id); }
  function cancelDailyJob(id) { return EXT_APPS.jobs?.cancelDailyJob?.(id); }
  function writeDailyJobToStory(id) { return EXT_APPS.jobs?.writeDailyJobToStory?.(id); }
  function settleDailyJob(id) { return EXT_APPS.jobs?.settleDailyJob?.(id); }
  function renderJobs() { return EXT_APPS.jobs ? EXT_APPS.jobs.renderJobs() : renderExtAppLoading('jobs', '打工日结'); }
  function renderGameHall() { return EXT_APPS.gamehall ? EXT_APPS.gamehall.renderGameHall() : renderExtAppLoading('gamehall', '小游戏大厅'); }
  function renderSnowgate() { return EXT_APPS.snowgate ? EXT_APPS.snowgate.renderSnowgate() : renderExtAppLoading('snowgate', '雪扉秘境'); }
  function renderMomentsApp() { return EXT_APPS.moments ? EXT_APPS.moments.renderMomentsApp() : renderExtAppLoading('moments', '朋友圈'); }
  function renderVisitor() { return EXT_APPS.visitor ? EXT_APPS.visitor.renderVisitor() : renderExtAppLoading('visitor', '异界来客'); }
  function getMomentsUnreadCount() {
    if (EXT_APPS.moments?.getUnreadNotifCount) return EXT_APPS.moments.getUnreadNotifCount();
    const list = state.momentsData?.notifications;
    return Array.isArray(list) ? list.filter(n => n && !n.read).length : 0;
  }

  // --- Darknet 委托接口 ---
  function ensureDarknetData() {
    if (EXT_APPS.darknet?.ensureDarknetData) return EXT_APPS.darknet.ensureDarknetData();
    if (!state.darknetData || typeof state.darknetData !== 'object') state.darknetData = { posts: [], bounties: [], activeBountyIds: [], acceptedFloors: {}, todayBountyDone: 0 };
    if (!Array.isArray(state.darknetData.bounties)) state.darknetData.bounties = [];
    if (!Array.isArray(state.darknetData.activeBountyIds)) state.darknetData.activeBountyIds = [];
    return state.darknetData;
  }
  function saveDarknetData() {
    if (EXT_APPS.darknet?.saveDarknetData) return EXT_APPS.darknet.saveDarknetData();
    ensureDarknetData();
    syncPhoneToChatMetadata();
  }
  function showDarknetToast(msg) { return EXT_APPS.darknet?.showDarknetToast?.(msg); }
  function refreshDarknetForum() { return EXT_APPS.darknet?.refreshDarknetForum?.(); }
  function submitDarknetUserPost() { return EXT_APPS.darknet?.submitDarknetUserPost?.(); }
  function claimDarknetPostPayout(id) { return EXT_APPS.darknet?.claimDarknetPostPayout?.(id); }
  function refreshDarknetBounties() { return EXT_APPS.darknet?.refreshDarknetBounties?.(); }
  function acceptDarknetBounty(id) { return EXT_APPS.darknet?.acceptDarknetBounty?.(id); }
  function dropDarknetBounty(id) { return EXT_APPS.darknet?.dropDarknetBounty?.(id); }
  function writeDarknetBountyToStory(id) { return EXT_APPS.darknet?.writeDarknetBountyToStory?.(id); }
  function settleDarknetBounty(id) { return EXT_APPS.darknet?.settleDarknetBounty?.(id); }
  function renderDarknet() { return EXT_APPS.darknet ? EXT_APPS.darknet.renderDarknet() : renderExtAppLoading('darknet', '暗网'); }

  // --- Wish 委托接口 ---
  function ensureWishData() {
    if (EXT_APPS.wish?.ensureWishData) return EXT_APPS.wish.ensureWishData();
    if (!state.wishData || typeof state.wishData !== 'object') state.wishData = { pity5: 0, pity4: 0, totalPulls: 0, history: [], aiBooks: [], soundOn: true, autoSalvage: 'off' };
    return state.wishData;
  }
  function saveWishData() {
    if (EXT_APPS.wish?.saveWishData) return EXT_APPS.wish.saveWishData();
    ensureWishData();
    syncPhoneToChatMetadata();
  }
  function syncWishAiBooksToCatalog() {
    if (EXT_APPS.wish?.syncWishAiBooksToCatalog) return EXT_APPS.wish.syncWishAiBooksToCatalog();
    const d = state.wishData;
    if (d && Array.isArray(d.aiBooks)) {
      d.aiBooks.forEach(b => {
        if (b && b.skill && (!PF_SKILL_CATALOG[b.skill] || PF_SKILL_CATALOG[b.skill].isAiForged)) {
          PF_SKILL_CATALOG[b.skill] = { tier: Math.max(4, Math.min(5, Number(b.rarity) || 4)), desc: b.desc || '', isAiForged: true };
        }
      });
    }
  }
  function showWishToast(msg) { return EXT_APPS.wish?.showWishToast?.(msg); }
  function triggerWishPull(cnt) { return EXT_APPS.wish?.triggerWishPull?.(cnt); }
  function startWishMeteorCanvas() { return EXT_APPS.wish?.startWishMeteorCanvas?.(); }
  function forgeWishAiSkillBooks() { return EXT_APPS.wish?.forgeWishAiSkillBooks?.(); }
  function renderWish() { return EXT_APPS.wish ? EXT_APPS.wish.renderWish() : renderExtAppLoading('wish', '星穹祈愿'); }

  // --- Quests 委托接口 ---
  function ensureQuestsData() {
    if (EXT_APPS.quests?.ensureQuestsData) return EXT_APPS.quests.ensureQuestsData();
    if (!state.questsData || typeof state.questsData !== 'object') state.questsData = { lastRefreshDate: '', todayTarget: null, todayOffers: null, todayAccepted: false, activeQuests: [], completedQuests: [] };
    if (!Array.isArray(state.questsData.activeQuests)) state.questsData.activeQuests = [];
    if (!Array.isArray(state.questsData.completedQuests)) state.questsData.completedQuests = [];
    return state.questsData;
  }
  function saveQuestsData() {
    if (EXT_APPS.quests?.saveQuestsData) return EXT_APPS.quests.saveQuestsData();
    ensureQuestsData();
    syncPhoneToChatMetadata();
  }
  function syncActiveTasksFromMvu() {
    if (EXT_APPS.quests?.syncActiveTasksFromMvu) return EXT_APPS.quests.syncActiveTasksFromMvu();
    // 兜底轻量回填：即使尚未打开过系统任务 App，也能同步 MVU 进行中任务到系统任务与暗网悬赏
    const mvuTasks = state.statData?.主角?.进行中任务;
    if (!mvuTasks || typeof mvuTasks !== 'object' || Array.isArray(mvuTasks)) return;
    let qChanged = false, dnChanged = false;
    const qd = ensureQuestsData();
    const dn = ensureDarknetData();
    Object.entries(mvuTasks).forEach(([key, val]) => {
      if (!val || typeof val !== 'object' || Array.isArray(val)) return;
      const typeStr = String(val.类型 || '').trim();
      if (typeStr === '系统任务' || key.startsWith('[系统任务]')) {
        const cleanTitle = key.replace(/^\[系统任务\]\s*/, '').trim() || key;
        const exists = qd.activeQuests.some(q => q && (q.mvuKey === key || q.title === cleanTitle || `[系统任务] ${q.title}` === key));
        if (!exists) {
          const target = String(val.目标角色 || '未知角色').trim();
          const fixed = FIXED_CHARS.find(c => c.name === target);
          const diffLabel = String(val.难度 || '简单 · 低风险').trim();
          const isHard = /困难|高风险|高危/.test(diffLabel);
          qd.activeQuests.unshift({
            id: `sq_mvu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            mvuKey: key, date: String(val.接取日期 || '存档同步'), target,
            avatar: fixed ? fixed.avatar : (target.slice(0, 1) || '任'),
            color: fixed ? fixed.color : getCharColor(target),
            diff: isHard ? 'hard' : 'easy', diffLabel, title: cleanTitle,
            desc: String(val.描述 || ''), location: String(val.推荐地点 || '樱川市'),
            tokens: Math.max(0, Number(val.奖励代币) || (isHard ? 600 : 200)),
            exp: Math.max(0, Number(val.奖励经验) || (isHard ? 80 : 30)),
            suspicion: Math.max(0, Number(val.怀疑度) || 0),
          });
          qChanged = true;
        }
      } else if (typeStr === '暗网悬赏') {
        let bounty = dn.bounties.find(b => b.title === key);
        if (!bounty) {
          const rewardNum = parseInt(String(val.报酬 || '').replace(/[^\d]/g, ''), 10) || 50000;
          bounty = {
            id: `dn_mvu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            code: 'MVU-SYNC', title: key, loc: String(val.地点 || '樱川市'), reward: rewardNum, risk: '中',
            desc: String(val.描述 || '从当前存档变量同步恢复的进行中暗网悬赏。'),
            dropoffAlley: String(val.地点 || '').includes('暗巷'),
          };
          dn.bounties.unshift(bounty);
          dnChanged = true;
        }
        if (!dn.activeBountyIds.includes(bounty.id)) {
          dn.activeBountyIds.push(bounty.id);
          dnChanged = true;
        }
      }
    });
    if (qChanged || dnChanged) syncPhoneToChatMetadata();
  }
  function showQuestsToast(msg) { return EXT_APPS.quests?.showQuestsToast?.(msg); }
  function refreshDailySystemQuest(p) { return EXT_APPS.quests?.refreshDailySystemQuest?.(p); }
  function acceptSystemQuest(id, p) { return EXT_APPS.quests?.acceptSystemQuest?.(id, p); }
  function writeSystemQuestToStory(id) { return EXT_APPS.quests?.writeSystemQuestToStory?.(id); }
  function completeSystemQuest(id, p) { return EXT_APPS.quests?.completeSystemQuest?.(id, p); }
  function dropSystemQuest(id) { return EXT_APPS.quests?.dropSystemQuest?.(id); }
  function renderQuests(parsed) { return EXT_APPS.quests ? EXT_APPS.quests.renderQuests(parsed) : renderExtAppLoading('quests', '系统任务'); }
  function renderCalendar(parsed) {
    const y = state.calYear;
    const m = state.calMonth;
    const daysInMonth = new Date(y, m, 0).getDate();
    const selDay = Math.max(1, Math.min(daysInMonth, state.calSelectedDay || 1));
    const theme = getSeasonTheme(m);
    const mInfo = MONTH_INFO[m] || { season: '樱川日常气候平稳。' };
    const selDate = new Date(y, m - 1, selDay);
    const weekStr = WEEKDAY_NAMES[selDate.getDay()];
    const dayEvents = getEventsForDate(y, m, selDay);
    const upcoming = getUpcomingForDate(y, m, selDay);
    const monthEvents = getEventsForMonth(m);
    const isSelToday = y === parsed.year && m === parsed.month && selDay === parsed.day;

    const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat
    const offset = (firstWeekday + 6) % 7; // Mon=0..Sun=6
    let cellsHtml = '';
    for (let i = 0; i < offset; i++) cellsHtml += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const wd = new Date(y, m - 1, d).getDay();
      const isWknd = wd === 0 || wd === 6;
      const isToday = y === parsed.year && m === parsed.month && d === parsed.day;
      const isSel = d === selDay;
      const evs = getEventsForDate(y, m, d);
      const primary = evs[0];
      cellsHtml += `
        <button class="cal-cell ${isWknd ? 'weekend' : ''} ${evs.length ? 'in-range' : ''} ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-day="${d}">
          <span class="cal-num">${d}</span>
          ${primary
            ? `<span class="cal-tag" style="background:${isSel ? 'rgba(255,255,255,0.25)' : primary.color + '22'};color:${isSel ? '#fff' : primary.color};">${esc(primary.short)}</span>`
            : (isToday ? `<span class="cal-tag" style="background:${isSel ? 'rgba(255,255,255,0.24)' : '#FFE4E6'};color:${isSel ? '#fff' : '#E11D48'};">今天</span>` : '<span class="cal-tag" style="opacity:0;">·</span>')}
        </button>`;
    }

    const detailHtml = dayEvents.length
      ? dayEvents.map(ev => `
          <div class="cal-ev-card" style="--ev-color:${ev.color};">
            <div class="cal-ev-head">
              <span class="cal-ev-title">${esc(ev.name)}</span>
              <span class="cal-cat-pill" style="background:${ev.color}33;color:${ev.color};">${esc(ev.cat)}</span>
            </div>
            <div class="cal-ev-desc">${esc(ev.desc)}</div>
          </div>`).join('')
      : `<div style="font-size:12.5px;color:#64748B;line-height:1.6;padding:4px 2px;">${m}月${selDay}日是平稳的樱川校园日常，适合自由安排上课、社团、打工或约心仪的角色出门。</div>`;

    const upcomingHtml = upcoming.length
      ? `<div class="cal-countdown">⏳ <strong>近期预告：</strong>${upcoming.map(u => `距离「${esc(u.name)}」还有 <strong>${u.diff}</strong> 天`).join('；')}，校园里已经开始提前预热。</div>`
      : '';

    const monthListHtml = monthEvents.length
      ? monthEvents.map(ev => {
          const rangeStr = (ev.sm === ev.em && ev.sd === ev.ed) ? `${ev.sm}/${ev.sd}` : `${ev.sm}/${ev.sd}-${ev.ed}`;
          return `
            <button class="cal-month-row" data-cal-jump-date="${ev.sm}-${ev.sd}">
              <span class="cal-month-date" style="border-left:3px solid ${ev.color};">${rangeStr}</span>
              <div class="cal-month-info">
                <div class="cal-month-name">${esc(ev.name)}</div>
                <div class="cal-month-mini">${esc(ev.desc)}</div>
              </div>
              <span class="cal-cat-pill" style="background:${ev.color}28;color:${ev.color};">${esc(ev.cat)}</span>
            </button>`;
        }).join('')
      : `<div style="font-size:12px;color:#94A3B8;text-align:center;padding:10px 0;">本月暂无特别标注活动</div>`;

    return `
      <div class="real-app-wrap white-bg">
        <div class="real-app-header">
          <div class="real-nav-left">
            <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
            <span class="real-nav-title">日历</span>
          </div>
          <button class="real-action-pill coral" data-cal-nav="0">今天</button>
        </div>
        <div class="real-app-scroll">
          <div class="cal-hero" style="background:${theme.bg};box-shadow:0 8px 20px rgba(15,23,42,0.12);border:none;">
            <div class="cal-hero-top">
              <div>
                <div class="cal-hero-date">${m}月${selDay}日 · ${esc(weekStr)}</div>
                <div class="cal-hero-sub">
                  <span>${y}年</span>
                  <span class="cal-season-pill">${esc(theme.name)}</span>
                  ${isSelToday ? '<span class="cal-season-pill" style="color:#fde68a;">当前剧情日</span>' : ''}
                </div>
              </div>
              <span class="cal-season-pill">${esc(state.statData?.世界?.当前章节 || '第1章')}</span>
            </div>
            <div class="cal-hero-weather">${esc(mInfo.season)}</div>
          </div>

          <div class="cal-white-card">
            <div class="cal-nav-bar">
              <span class="cal-nav-title">${y}年 ${m}月</span>
              <div style="display:flex;gap:6px;">
                <button class="btn-sm" data-cal-nav="-1" style="padding:3px 10px;">‹</button>
                <button class="btn-sm" data-cal-nav="1" style="padding:3px 10px;">›</button>
              </div>
            </div>
            <div class="cal-weekdays">
              <span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>
            </div>
            <div class="cal-grid">${cellsHtml}</div>
          </div>

          <div class="cal-white-card">
            <div class="cal-sec-label">
              <span>📌 ${m}月${selDay}日 日程详情</span>
              <span style="font-size:10.5px;font-weight:600;color:#64748B;">${dayEvents.length ? `${dayEvents.length} 项活动` : '常规日常'}</span>
            </div>
            ${detailHtml}
            ${upcomingHtml}
          </div>

          <div class="cal-white-card">
            <div class="cal-sec-label">
              <span>🗓️ ${m}月学园大事记</span>
              <span style="font-size:10.5px;font-weight:600;color:#64748B;">点击日期跳转</span>
            </div>
            ${monthListHtml}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 翻看她的手机（私密偷窥引擎） ====================
  function canSnoopCharPhone(name) {
    const rec = getCharRecord(name) || {};
    const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
    const vig = Math.max(0, Math.min(100, Number(rec.警戒度) || 0));
    const statusStr = `${rec.当前状态 || ''} ${rec.脸部描写 || ''}`;
    const stateOpen = /(昏睡|熟睡|沉睡|睡着|催眠|失神|恍惚|顺从|服从|依赖|发软|瘫软)/.test(statusStr);
    const ok = depth >= 30 || hypno >= 40 || favor >= 60 || stateOpen;
    const reasons = [];
    if (depth >= 30) reasons.push(`催眠深度 ${depth}`);
    if (hypno >= 40) reasons.push(`催眠度 ${hypno}%`);
    if (favor >= 60) reasons.push(`好感度 ${favor}`);
    if (stateOpen) reasons.push('恍惚/熟睡中');
    return { ok, favor, hypno, depth, vig, rec, stateOpen, reasonText: reasons.slice(0, 2).join(' · ') };
  }

  function getAllSnoopUnlockedChars() {
    const names = [...FIXED_CHAR_NAMES];
    const others = typeof getOtherCharNames === 'function' ? getOtherCharNames() : [];
    others.forEach(n => { if (n && !names.includes(n)) names.push(n); });
    return names.filter(n => canSnoopCharPhone(n).ok);
  }

  function showSnoopToast(msg) {
    state.snoopToast = String(msg || '');
    if (state.snoopToastTimer) clearTimeout(state.snoopToastTimer);
    render();
    state.snoopToastTimer = setTimeout(() => {
      state.snoopToast = '';
      if (state.activeApp === 'snoop') render();
    }, 2600);
  }

  async function generateCharPhoneSnoop(charName) {
    const name = String(charName || '').trim();
    if (!name || state.snoopLoading) return;
    const check = canSnoopCharPhone(name);
    if (!check.ok) {
      showSnoopToast('尚未解锁：需催眠深度≥30、催眠度≥40或好感≥60');
      return;
    }
    const reqSaveKey = state.currentSaveKey;
    state.snoopLoading = true;
    state.snoopToast = '';
    render();

    try {
      const parsed = parseGameTime();
      const floorsToRead = Math.max(1, Math.min(20, Number(state.config.contextFloors) || 8));
      const rawStoryCtx = await getRecentStoryContext(floorsToRead, 2800);
      const storyCtx = sliceStoryKeepEnding(rawStoryCtx, 14000);
      const [brain, acu] = await Promise.all([
        retrieveBrainMemories({
          members: [name],
          queryText: `${name} 性格 日常 秘密 闺蜜 习惯 ${storyCtx.slice(-600)}`,
          maxPersona: 4,
          maxMemories: 4,
          strictMembers: true,
        }),
        retrieveAcuSummaries({
          members: [name],
          queryText: `${name} 最近 经历 秘密`,
          storySnippet: storyCtx.slice(-1400),
        }),
      ]);
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;

      const world = state.statData?.世界 || {};
      const userId = getTavernUserIdentity();
      const playerName = userId?.name || '主角';
      const peerNames = FIXED_CHAR_NAMES.filter(n => n !== name).slice(0, 6).join('、');
      const psychHint = (check.depth >= 30 || check.hypno >= 40)
        ? `她目前处于较高催眠影响下（催眠度 ${check.hypno}% / 催眠深度 ${check.depth} / 警戒度 ${check.vig}%）：她本人并不知道自己被催眠，但手机碎片里可以自然流露出潜意识里的违和感、对记忆断片或身体异常反应的自我合理化、或对「${playerName}」莫名增强的依赖与悸动${check.vig >= 40 && check.hypno < 70 ? '（同时夹杂着隐约的不安与提防）' : ''}。`
        : `她目前主要因好感度高（好感 ${check.favor} / 催眠度 ${check.hypno}%）而放松戒备：手机碎片应体现她真实自然的心思、日常烦恼或对「${playerName}」的好感与在意，不要强行加入催眠失神描写。`;

      const systemPrompt = `假设你此刻悄悄拿起了「${name}」已经解锁的手机。
请结合下面的【最近正文】、【角色当前状态与生效暗示】和【角色人设】，站在她本人的视角与主观认知里，真实还原她手机中此刻留下的生活与心理碎片。
${psychHint}

创作原则：
1. 保持真人口语与生活气息，日常琐事与隐秘心思自然混杂（不必每条都强行围绕「${playerName}」，禁止套书面模板腔或心理分析报告口吻）。
2. 搜索记录（searches，4~6 条）：必须像真人手机打字的短关键词/空格分词/口语提问（5~20字，例如「樱川站 草莓大福 营业时间」「最近老是走神断片 怎么回事」「怎么委婉拒绝别人」），严禁写成完整的长难句或自我独白；可在私密条目上标注「隐私」「反复搜索」「深夜」（普通日常搜索留空）。
3. 微信草稿（draft）：模拟打到一半犹豫删改、停在输入框里没敢发出的半截话或短句（可以有停顿、省略号、改口痕迹，不要写成完整长篇告白信）。
4. 备忘录（memos，2~3 篇）：必须像真实手机便签——混搭 1 篇生活清单/待办体（换行条目、购物/课程/随手记事）与 1~2 篇简短私密碎碎念/深夜备忘（口语断句、自言自语、简短克制，拒绝端庄散文腔）。
5. 私聊（chats，2~3 段，每段 3~5 句来回对话，对象可以是 ${peerNames} 里认识的人或普通亲友同学）与相册（albums，2~4 张，folder 可自然区分「最近项目」「日常随拍」「隐藏相册」「最近删除」）。

只输出一个合法 JSON 对象（不要 markdown 代码块或额外解释）：
{
  "battery": 20到95之间的整数,
  "searches": [
    {"time": "相对时间或时刻", "query": "简短真实搜索词(5~20字)", "tag": "可选隐私/反复搜索/深夜，普通留空"}
  ],
  "draft": {
    "target": "${playerName}",
    "time": "编辑时间",
    "text": "输入框里没发出去的短句或半截话（没有留空）"
  },
  "memos": [
    {"title": "简短便签标题", "time": "编辑时间", "body": "清单条目或简短口语碎碎念（可用换行）"}
  ],
  "chats": [
    {
      "peer": "对方备注",
      "time": "时间",
      "msgs": [
        {"from": "peer或self", "text": "气泡内容"}
      ]
    }
  ],
  "albums": [
    {"folder": "相簿名（如最近项目/日常随拍/隐藏相册/最近删除）", "time": "时间", "place": "地点（可为空）", "caption": "照片画面描述"}
  ]
}`;

      const userPrompt = [
        `【最近正文】\n${storyCtx}`,
        `【角色当前状态与生效暗示】\n${formatRichCharStateForSocial(name)}`,
        `【当前时间与地点】${world.当前时间 || parsed.raw}（${getCurrentPeriod(parsed)}） ｜ 地点：${world.当前地点 || '樱川市'}`,
        acu.text ? `【历史纪要（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.personaCtx ? `【角色人设】\n${brain.personaCtx.slice(0, 4200)}` : '',
        brain.memoryCtx ? `【往期记忆】\n${brain.memoryCtx.slice(0, 2600)}` : '',
        `生成「${name}」手机里此刻能翻到的内容 JSON。`,
      ].filter(Boolean).join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'chat');
      if (cleanedUp || state.currentSaveKey !== reqSaveKey) return;
      const obj = typeof res === 'object' && res?.__toolArgs ? res.__toolArgs : tryParseJsonSafe(res);
      if (!obj || typeof obj !== 'object') throw new Error('副AI未返回有效手机内容 JSON');

      const normSearches = Array.isArray(obj.searches)
        ? obj.searches.map(x => ({
            time: String(x?.time || '刚刚').slice(0, 24),
            query: String(x?.query || '').trim().slice(0, 80),
            tag: String(x?.tag || '').trim().slice(0, 14),
          })).filter(x => x.query).slice(0, 6)
        : [];
      const normDraft = obj.draft && String(obj.draft.text || '').trim()
        ? {
            target: String(obj.draft.target || playerName).slice(0, 20),
            time: String(obj.draft.time || '未发送草稿').slice(0, 24),
            text: String(obj.draft.text || '').trim().slice(0, 180),
          }
        : null;
      const normMemos = Array.isArray(obj.memos)
        ? obj.memos.map(x => ({
            title: String(x?.title || '未命名备忘').trim().slice(0, 28),
            time: String(x?.time || parsed.timeStr).slice(0, 24),
            body: String(x?.body || '').trim().slice(0, 260),
          })).filter(x => x.body).slice(0, 4)
        : [];
      const normChats = Array.isArray(obj.chats)
        ? obj.chats.map(c => ({
            peer: String(c?.peer || '好友').trim().slice(0, 22),
            time: String(c?.time || parsed.timeStr).slice(0, 24),
            msgs: Array.isArray(c?.msgs)
              ? c.msgs.map(m => ({
                  from: String(m?.from || '').toLowerCase() === 'self' ? 'self' : 'peer',
                  text: String(m?.text || '').trim().slice(0, 120),
                })).filter(m => m.text).slice(0, 6)
              : [],
          })).filter(c => c.msgs.length > 0).slice(0, 3)
        : [];
      const normAlbums = Array.isArray(obj.albums)
        ? obj.albums.map(a => ({
            folder: String(a?.folder || '相册').trim().slice(0, 14),
            time: String(a?.time || parsed.timeStr).slice(0, 24),
            place: String(a?.place || '').trim().slice(0, 24),
            caption: String(a?.caption || '').trim().slice(0, 180),
          })).filter(a => a.caption).slice(0, 4)
        : [];

      if (!normSearches.length && !normMemos.length && !normChats.length && !normAlbums.length) {
        throw new Error('生成的手机内容为空，请重试');
      }

      if (!state.snoopData || typeof state.snoopData !== 'object') state.snoopData = {};
      state.snoopData[name] = {
        updatedAt: Date.now(),
        timeLabel: `${parsed.month}/${parsed.day} ${parsed.timeStr}`,
        battery: Math.max(18, Math.min(96, Number(obj.battery) || (45 + Math.floor(Math.random() * 40)))),
        searches: normSearches,
        draft: normDraft,
        memos: normMemos,
        chats: normChats,
        albums: normAlbums,
      };
      syncPhoneToChatMetadata();
      showSnoopToast(`已翻看「${name}」的手机记录`);
    } catch (err) {
      showSnoopToast(`翻看失败：${err?.message || '请检查副API配置'}`);
    } finally {
      state.snoopLoading = false;
      render();
    }
  }

  function writeSnoopClueToStory(charName, clueSpec) {
    const snap = state.snoopData?.[charName];
    if (!snap || !clueSpec) return;
    const [kind, idxStr] = String(clueSpec).split(':');
    const idx = Number(idxStr) || 0;
    let promptLine = '';
    if (kind === 'search' && snap.searches?.[idx]) {
      const it = snap.searches[idx];
      promptLine = `（翻看「${charName}」的手机时，看到她浏览器里搜过「${it.query}」）`;
    } else if (kind === 'draft' && snap.draft) {
      promptLine = `（翻看「${charName}」的手机时，看到她对话框里留着一条没发出的草稿：「${snap.draft.text}」）`;
    } else if (kind === 'memo' && snap.memos?.[idx]) {
      const it = snap.memos[idx];
      promptLine = `（翻看「${charName}」的手机备忘录时，看到一篇「${it.title}」：${it.body.replace(/\s+/g, ' ')}）`;
    } else if (kind === 'chat' && snap.chats?.[idx]) {
      const ch = snap.chats[idx];
      const brief = ch.msgs.map(m => `${m.from === 'self' ? charName : ch.peer}：「${m.text}」`).join(' / ');
      promptLine = `（翻看「${charName}」的手机时，看到她和「${ch.peer}」的私聊：${brief}）`;
    } else if (kind === 'album' && snap.albums?.[idx]) {
      const al = snap.albums[idx];
      promptLine = `（翻看「${charName}」的手机相册「${al.folder}」时，看到一张照片${al.place ? `（${al.place}）` : ''}：${al.caption}）`;
    }
    if (!promptLine) return;
    const ok = appendToTavernInput(promptLine);
    showSnoopToast(ok ? '已将该线索写入酒馆输入框，可直接拿去套话/调戏' : '写入输入框失败，请切回聊天页');
  }

  function renderSnoopApp() {
    const name = state.snoopCharName || state.selectedChar || FIXED_CHAR_NAMES[0] || '鹦川流衣';
    const check = canSnoopCharPhone(name);
    const avaUrl = state.avatars?.[name] || DEFAULT_AVATARS[name] || '';
    const snap = state.snoopData?.[name] || null;
    const tab = ['search', 'notes', 'chats', 'album'].includes(state.snoopTab) ? state.snoopTab : 'search';

    if (!check.ok) {
      return `
        <div class="sn-app">
          <div class="sn-header">
            <div class="sn-head-left">
              <button type="button" class="sn-back" data-snoop-back="1">${ICONS.back}</button>
              <div>
                <div class="sn-title">${esc(name)} 的手机</div>
                <div class="sn-sub">🔒 锁屏保护中</div>
              </div>
            </div>
          </div>
          <div class="sn-scroll">
            <div class="sn-lock-card">
              <div class="sn-lock-ava" style="background:${getCharColor(name)};">
                ${avaUrl ? `<img src="${esc(avaUrl)}" alt="${esc(name)}" data-fb-text="${esc(name[0] || '机')}">` : esc(name[0] || '机')}
              </div>
              <div style="font-size:15px;font-weight:800;color:#f8fafc;margin-bottom:5px;">屏幕已锁定</div>
              <div style="font-size:11.5px;color:#cbd5e1;line-height:1.65;">
                「${esc(name)}」此刻对手机仍有戒备，无法直接解锁翻看。<br/>
                满足以下任意条件即可趁机解锁偷看：
              </div>
              <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:12px;">
                <span class="sn-badge">催眠深度 ${check.depth}/30</span>
                <span class="sn-badge purple">催眠度 ${check.hypno}/40</span>
                <span class="sn-badge amber">好感度 ${check.favor}/60</span>
              </div>
              <div style="font-size:10.5px;color:#94a3b8;margin-top:10px;">（或趁她处于催眠失神、熟睡等状态时直接开启）</div>
            </div>
          </div>
          ${state.snoopToast ? `<div class="sn-toast">${esc(state.snoopToast)}</div>` : ''}
        </div>`;
    }

    let bodyHtml = '';
    if (state.snoopLoading) {
      bodyHtml = `
        <div class="sn-empty" style="margin-top:14px;">
          <div style="font-size:22px;margin-bottom:8px;">📱</div>
          <div style="font-weight:800;color:#fbcfe8;margin-bottom:4px;">正在悄悄翻看「${esc(name)}」的手机…</div>
          <div>正在读取最近正文、当前暗示与她的隐私痕迹</div>
        </div>`;
    } else if (!snap) {
      bodyHtml = `
        <div class="sn-empty" style="margin-top:14px;">
          <div style="font-size:22px;margin-bottom:8px;">🔓</div>
          <div style="font-weight:800;color:#f8fafc;margin-bottom:6px;">已拿到「${esc(name)}」的解锁手机</div>
          <div>点击右上角 <strong>「↻ 重新翻看」</strong> 查看她的搜索历史、未发出草稿、私密备忘录、闺蜜私聊与隐藏相册。</div>
        </div>`;
    } else if (tab === 'search') {
      bodyHtml = snap.searches?.length
        ? `
          <div class="sn-browser-shell">
            <div class="sn-browser-bar">
              <div class="sn-browser-url"><span>🔒</span><span>google.co.jp · 搜索历史</span></div>
              <span style="font-size:10px;color:#94a3b8;font-weight:700;flex-shrink:0;">${snap.searches.length} 条记录</span>
            </div>
            ${snap.searches.map((s, i) => {
              const isPriv = /隐私|反复|深夜/.test(s.tag || '');
              return `
                <div class="sn-search-row ${isPriv ? 'is-priv' : ''}">
                  <div class="sn-search-ico">${isPriv ? '🕵️' : '🔍'}</div>
                  <div class="sn-search-main">
                    <div class="sn-query-txt">${esc(s.query)}</div>
                    <div class="sn-search-meta">
                      <span class="sn-time">${esc(s.time)}</span>
                      ${s.tag ? `<span class="sn-badge ${isPriv ? 'warn' : ''}">${esc(s.tag)}</span>` : ''}
                    </div>
                  </div>
                  <button type="button" class="sn-mini-clue" data-snoop-clue="search:${i}" title="将此搜索记录写入正文">✍ 记入</button>
                </div>`;
            }).join('')}
          </div>`
        : '<div class="sn-empty">浏览器历史记录一片空白</div>';
    } else if (tab === 'notes') {
      const draftHtml = snap.draft
        ? `
          <div class="sn-sec-label"><span>💬 聊天输入框残留</span><span>未发送</span></div>
          <div class="sn-wx-draft">
            <div class="sn-row-head" style="margin-bottom:0;">
              <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                <span class="sn-badge warn">[草稿]</span>
                <span style="font-size:12px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">发给 ${esc(snap.draft.target)}</span>
              </div>
              <span class="sn-time">${esc(snap.draft.time)}</span>
            </div>
            <div class="sn-wx-draft-box">${esc(snap.draft.text)}<span class="sn-caret"></span></div>
            <div class="sn-clue-foot" style="border-top:none;padding-top:2px;margin-top:6px;">
              <button type="button" class="sn-clue-btn" data-snoop-clue="draft:0">✍ 记入正文</button>
            </div>
          </div>`
        : '';
      const memosHtml = snap.memos?.length
        ? `
          <div class="sn-sec-label"><span>📒 手机备忘录</span><span>${snap.memos.length} 篇</span></div>
          ${snap.memos.map((m, i) => `
            <div class="sn-memo-paper">
              <div class="sn-memo-top">
                <span class="sn-memo-title">📝 ${esc(m.title)}</span>
                <span class="sn-time">${esc(m.time)}</span>
              </div>
              <div class="sn-memo-body">${esc(m.body)}</div>
              <div class="sn-memo-foot">
                <span style="font-size:10px;color:#a8a29e;">${m.body.length} 字 · 本地便签</span>
                <button type="button" class="sn-clue-btn" data-snoop-clue="memo:${i}">✍ 记入正文</button>
              </div>
            </div>`).join('')}`
        : '';
      bodyHtml = (draftHtml + memosHtml) || '<div class="sn-empty">备忘录里还没有新记录</div>';
    } else if (tab === 'chats') {
      bodyHtml = snap.chats?.length
        ? snap.chats.map((ch, i) => `
          <div class="sn-card">
            <div class="sn-row-head">
              <span style="font-size:12.5px;font-weight:800;color:#f8fafc;">💬 与「${esc(ch.peer)}」的聊天</span>
              <span class="sn-time">${esc(ch.time)}</span>
            </div>
            <div class="sn-chat-box">
              ${ch.msgs.map(m => `
                <div class="sn-bubble-row ${m.from === 'self' ? 'self' : 'peer'}">
                  <div class="sn-bubble-who">${esc(m.from === 'self' ? name : ch.peer)}</div>
                  <div class="sn-bubble">${esc(m.text)}</div>
                </div>`).join('')}
            </div>
            <div class="sn-clue-foot">
              <button type="button" class="sn-clue-btn" data-snoop-clue="chat:${i}">✍ 记入正文</button>
            </div>
          </div>`).join('')
        : '<div class="sn-empty">最近没有翻到特别的新私聊</div>';
    } else {
      bodyHtml = snap.albums?.length
        ? snap.albums.map((al, i) => `
          <div class="sn-card album">
            <div class="sn-row-head">
              <span class="sn-badge ${/隐藏|删除/.test(al.folder) ? 'warn' : 'purple'}">${/隐藏/.test(al.folder) ? '🔒 ' : /删除/.test(al.folder) ? '🗑 ' : '📷 '}${esc(al.folder)}</span>
              <span class="sn-time">${esc(al.time)}${al.place ? ' · ' + esc(al.place) : ''}</span>
            </div>
            <div class="sn-body-txt" style="color:#f3e8ff;">${esc(al.caption)}</div>
            <div class="sn-clue-foot">
              <button type="button" class="sn-clue-btn" data-snoop-clue="album:${i}">✍ 记入正文</button>
            </div>
          </div>`).join('')
        : '<div class="sn-empty">相册里暂时没有翻到新照片</div>';
    }

    const unlockedList = getAllSnoopUnlockedChars();
    const switcherHtml = unlockedList.length > 1
      ? `<div class="sn-char-strip">${unlockedList.map(n => `<button type="button" class="sn-char-chip ${n === name ? 'active' : ''}" data-jump-snoop="${esc(n)}">📱 ${esc(n)}</button>`).join('')}</div>`
      : '';

    return `
      <div class="sn-app">
        <div class="sn-header">
          <div class="sn-head-left">
            <button type="button" class="sn-back" data-snoop-back="1" title="返回档案">${ICONS.back}</button>
            <div style="min-width:0;">
              <div class="sn-title">📱 ${esc(name)} 的手机</div>
              <div class="sn-sub">🔓 已解锁${check.reasonText ? `（${esc(check.reasonText)}）` : ''}${snap ? ` · 电量 ${snap.battery}%` : ''}</div>
            </div>
          </div>
          <button type="button" class="sn-act-btn" data-snoop-refresh="1" ${state.snoopLoading ? 'disabled' : ''}>${state.snoopLoading ? '翻看中…' : '↻ 重新翻看'}</button>
        </div>
        ${switcherHtml}
        <div class="sn-tabs">
          <button type="button" class="sn-tab ${tab === 'search' ? 'active' : ''}" data-snoop-tab="search">🔍 搜索</button>
          <button type="button" class="sn-tab ${tab === 'notes' ? 'active' : ''}" data-snoop-tab="notes">📝 备忘</button>
          <button type="button" class="sn-tab ${tab === 'chats' ? 'active' : ''}" data-snoop-tab="chats">💬 私聊</button>
          <button type="button" class="sn-tab ${tab === 'album' ? 'active' : ''}" data-snoop-tab="album">🖼️ 相册</button>
        </div>
        <div class="sn-scroll">${bodyHtml}</div>
        ${state.snoopToast ? `<div class="sn-toast">${esc(state.snoopToast)}</div>` : ''}
      </div>`;
  }

  function renderCharacters() {
    if (state.selectedChar) return renderCharacterDetail(state.selectedChar);
    const dynamicMembers = getOtherCharNames().map(name => ({
      name,
      group: isCrossoverChar(name) ? 'crossover' : 'main',
      color: getCharColor(name),
      avatar: name[0] || '角',
    }));
    const allMembers = [...FIXED_CHARS, ...dynamicMembers];
    const activeFilter = state.charFilter === 'crossover' ? 'crossover' : 'main';
    const pinnedList = Array.isArray(state.pinnedChars) ? state.pinnedChars : [];
    const filtered = allMembers
      .filter(m => m.group === activeFilter)
      .sort((a, b) => {
        const pa = pinnedList.indexOf(a.name);
        const pb = pinnedList.indexOf(b.name);
        if (pa !== -1 && pb !== -1) return pa - pb;
        if (pa !== -1) return -1;
        if (pb !== -1) return 1;
        return 0;
      });
    const crossoverCount = allMembers.filter(m => m.group === 'crossover').length;

    let deepCount = 0;
    let alertCount = 0;
    filtered.forEach(m => {
      const r = getCharRecord(m.name) || {};
      const hy = Number(r.催眠度) || 0;
      const dp = Number(r.催眠深度) || 0;
      const vg = Number(r.警戒度) || 0;
      if (hy >= 40 || dp > 0) deepCount++;
      if (vg >= 20 && hy < 70) alertCount++;
    });

    const listHtml = filtered.length
      ? filtered
          .map(m => {
            const rec = getCharRecord(m.name) || {};
            const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
            const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
            const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
            const vig = Math.max(0, Math.min(100, Number(rec.警戒度) || 0));
            const depthPct = Math.round((depth / 150) * 100);
            const stage = getDepthStage(depth);
            const hintTotal = normalizeShortHints(rec.短期暗示).length + normalizePermHints(rec.永久暗示).length;
            const customAva = resolvePersonAvatar(m.name);
            const isPinned = pinnedList.includes(m.name);
            const isCustom = isCustomOtherChar(m.name);
            const ringCls = (depth > 0 || hypno >= 45) ? 'hypno' : (vig >= 40 && hypno < 70) ? 'warn' : '';
            const vigFillCls = vig >= 60 ? 'vig-high' : vig >= 20 ? 'vig-mid' : 'vig-low';
            const stagePillBg = depth >= 100 ? '#FDF2F8' : depth > 0 ? '#F3E8FF' : '#F1F5F9';
            const stagePillCol = depth >= 100 ? '#DB2777' : depth > 0 ? '#7E22CE' : '#475569';
            const snoopInfo = canSnoopCharPhone(m.name);

            return `
              <div class="ch-card ${isPinned ? 'is-pinned' : ''}" data-select-char="${esc(m.name)}">
                <div class="ch-card-top">
                  <div class="ch-ava-ring ${ringCls}">
                    <div class="ch-ava-inner" style="background:${m.color};">
                      ${customAva
                        ? `<img class="wx-avatar-img" src="${esc(customAva)}" alt="${esc(m.name)}" data-fb-text="${esc(m.avatar)}">`
                        : esc(m.avatar)}
                    </div>
                    ${rec.已加微信 === true ? '<span class="ch-wx-dot" title="已添加微信好友">✓</span>' : ''}
                  </div>
                  <div class="ch-head-info">
                    <div class="ch-name-line">
                      <div style="display:flex;align-items:center;gap:5px;min-width:0;">
                        <span class="ch-name-txt">${esc(m.name)}</span>
                        ${isPinned ? '<span class="ch-pin-tag">置顶</span>' : ''}
                      </div>
                      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                        <span class="ch-stage-pill" style="background:${stagePillBg};color:${stagePillCol};">${esc(stage.label)}</span>
                        <button type="button" class="ch-pin-btn ${isPinned ? 'on' : ''}" data-pin-char="${esc(m.name)}" title="${isPinned ? '取消置顶' : '关注并置顶'}">${isPinned ? '★' : '☆'}</button>
                        ${isCustom ? `<button type="button" class="ch-del-btn" data-delete-custom-char="${esc(m.name)}" title="删除自定义人物">🗑</button>` : ''}
                      </div>
                    </div>
                    <div class="ch-status-line">
                      <span class="ch-status-txt">状态：${esc(rec.当前状态 || '日常清醒')}</span>
                      ${hintTotal ? `<span class="ch-hint-chip">🔮 暗示 ×${hintTotal}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="ch-mini-grid">
                  <div class="ch-m-item">
                    <div class="ch-m-lbl"><span>💗 好感度</span><span style="color:#E11D48;">${favor}/100</span></div>
                    <div class="ch-m-track"><div class="ch-m-fill favor" style="width:${favor}%;"></div></div>
                  </div>
                  <div class="ch-m-item">
                    <div class="ch-m-lbl"><span>💜 催眠度</span><span style="color:#7C3AED;">${hypno}%</span></div>
                    <div class="ch-m-track"><div class="ch-m-fill hypno" style="width:${hypno}%;"></div></div>
                  </div>
                  <div class="ch-m-item">
                    <div class="ch-m-lbl"><span>🌀 催眠深度</span><span style="color:#DB2777;">${depth}/150</span></div>
                    <div class="ch-m-track"><div class="ch-m-fill depth" style="width:${depthPct}%;"></div></div>
                  </div>
                  <div class="ch-m-item">
                    <div class="ch-m-lbl"><span>🛡️ 个人警戒</span><span style="color:${vig >= 60 ? '#DC2626' : vig >= 20 ? '#D97706' : '#059669'};">${vig}%</span></div>
                    <div class="ch-m-track"><div class="ch-m-fill ${vigFillCls}" style="width:${vig}%;"></div></div>
                  </div>
                </div>
                ${snoopInfo.ok ? `
                  <button type="button" class="ch-snoop-card-btn" data-jump-snoop="${esc(m.name)}">
                    <span>🔓 趁机翻看「${esc(m.name)}」的手机</span>
                    <span style="font-size:10px;opacity:0.92;">${esc(snoopInfo.reasonText || '已解锁')} ›</span>
                  </button>` : ''}
              </div>`;
          })
          .join('')
      : `<div class="ch-detail-card" style="text-align:center;color:#64748B;font-size:12.5px;padding:26px 14px;">${activeFilter === 'crossover' ? '暂未解锁动漫联动角色，可在桌面「异界来客」中开启偶遇' : '暂无人物记录'}</div>`;

    return `
      <div class="ch-app">
        <div class="ch-header">
          <div class="ch-head-left">
            <button class="ch-back-btn" data-open-app="home">${ICONS.back}</button>
            <div>
              <div class="ch-title">羁绊档案</div>
              <div class="ch-sub-lbl">实时身心依赖 · 暗示与警戒监测</div>
            </div>
          </div>
          <button class="ch-top-pill" data-refresh-mvu="1">↻ 同步</button>
        </div>
        <div class="ch-scroll">
          <div class="ch-sum-strip">
            <div class="ch-sum-box">
              <span class="ch-sum-v">${filtered.length}</span>
              <span class="ch-sum-k">当前名册</span>
            </div>
            <div class="ch-sum-box">
              <span class="ch-sum-v" style="color:#7C3AED;">${deepCount}</span>
              <span class="ch-sum-k">沉沦 / 恍惚</span>
            </div>
            <div class="ch-sum-box">
              <span class="ch-sum-v" style="color:${alertCount > 0 ? '#D97706' : '#10B981'};">${alertCount}</span>
              <span class="ch-sum-k">提防留意</span>
            </div>
          </div>
          ${(() => {
            const unlockedChars = getAllSnoopUnlockedChars();
            if (!unlockedChars.length) return '';
            return `
              <div class="ch-snoop-quickbar">
                <div class="ch-snoop-quick-head">
                  <span>📱 可趁机翻看她的手机（${unlockedChars.length} 人已解锁）</span>
                  <span style="font-size:10px;font-weight:600;color:#9333EA;">点此直达</span>
                </div>
                <div class="ch-snoop-quick-list">
                  ${unlockedChars.map(n => `<button type="button" class="ch-snoop-quick-btn" data-jump-snoop="${esc(n)}">🔓 ${esc(n)}</button>`).join('')}
                </div>
              </div>`;
          })()}
          <div class="ch-seg">
            <button class="ch-seg-btn ${activeFilter === 'main' ? 'active' : ''}" data-char-filter="main">樱川人物 (${allMembers.filter(x => x.group === 'main').length})</button>
            <button class="ch-seg-btn ${activeFilter === 'crossover' ? 'active' : ''}" data-char-filter="crossover">动漫联动${crossoverCount ? ` (${crossoverCount})` : ''}</button>
          </div>
          ${listHtml}
        </div>
      </div>
    `;
  }

  function renderCharacterDetail(name) {
    const rec = getCharRecord(name) || {};
    const favor = Math.max(0, Math.min(100, Number(rec.好感度) || 0));
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
    const vig = Math.max(0, Math.min(100, Number(rec.警戒度) || 0));
    const pLv = Number(getProfileDataFromMvu().level) || 1;
    const vigTag = pLv >= 5
      ? 'Lv.5常识场豁免'
      : (hypno >= 70 && vig >= 20)
        ? '已驯服压制·不敢声张'
        : vig >= 80
          ? '🚨濒临告发'
          : vig >= 60
            ? '⚠️高度怀疑'
            : vig >= 40
              ? '🔍明显提防'
              : vig >= 20
                ? '🍃隐约违和'
                : '毫无戒心';
    const stage = getDepthStage(depth);
    const shortHints = normalizeShortHints(rec.短期暗示);
    const permHints = normalizePermHints(rec.永久暗示);
    const totalHints = shortHints.length + permHints.length;
    const avaUrl = state.avatars?.[name] || DEFAULT_AVATARS[name] || '';
    const ringCls = (depth > 0 || hypno >= 45) ? 'hypno' : (vig >= 40 && hypno < 70) ? 'warn' : '';
    const clothesRaw = String(rec.当前穿着 || '').trim();
    const underwearRaw = String(rec.内衣 || '未暴露').trim();
    const legInfo = parseLegwear(clothesRaw, underwearRaw);

    let tabHtml = '';
    if (state.charDetailTab === 'face') {
      tabHtml = `
        <div class="ch-detail-card">
          <div class="ch-sec-badge" style="background:#FFE4E6;color:#E11D48;">✨ 面部神态与微表情</div>
          <div class="ch-desc-body">${esc(rec.脸部描写 || '暂无神态描写')}</div>
        </div>`;
    } else if (state.charDetailTab === 'clothes') {
      tabHtml = `
        <div class="ch-detail-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:9px;">
            <span class="ch-sec-badge" style="background:#EDE9FE;color:#6D28D9;margin-bottom:0;">👗 今日穿搭细节</span>
            <span style="font-size:10.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:#F1F5F9;color:#475569;">腿部：${esc(legInfo.label)}</span>
          </div>
          <div class="ch-desc-body">${esc(clothesRaw || '暂无穿着描写')}</div>
        </div>`;
    } else {
      const shortHtml = shortHints.length
        ? shortHints
            .map(h => `
              <div class="ch-hint-box">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                  <b style="font-size:12.5px;color:#B45309;">⏳ ${esc(h.key)}</b>
                  <span style="font-size:10px;font-weight:700;padding:1.5px 7px;border-radius:999px;background:#FEF3C7;color:#92400E;">截止：${esc(h.end || '未设定')}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.58;color:#451A03;">${esc(h.content)}</div>
              </div>`)
            .join('')
        : '<div style="color:#94A3B8;font-size:12px;padding:8px 2px 12px;">当前暂无生效中的短期暗示</div>';

      const permHtml = permHints.length
        ? permHints
            .map(h => `
              <div class="ch-hint-box perm">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                  <b style="font-size:12.5px;color:#6D28D9;">♾️ ${esc(h.key)}</b>
                  <span style="font-size:10px;font-weight:700;padding:1.5px 7px;border-radius:999px;background:#EDE9FE;color:#5B21B6;">永久烙印</span>
                </div>
                <div style="font-size:12.5px;line-height:1.58;color:#2E1065;">${esc(h.content)}</div>
              </div>`)
            .join('')
        : '<div style="color:#94A3B8;font-size:12px;padding:8px 2px 4px;">当前暂无植入的永久暗示</div>';

      tabHtml = `
        <div class="ch-detail-card">
          <div class="ch-sec-badge" style="background:#FEF3C7;color:#B45309;">⏳ 短期暗示（${shortHints.length}）</div>
          ${shortHtml}
          <div class="ch-sec-badge" style="background:#EDE9FE;color:#6D28D9;margin-top:6px;">♾️ 永久暗示（${permHints.length}）</div>
          ${permHtml}
        </div>`;
    }

    const stagePillBg = depth >= 100 ? '#FDF2F8' : depth > 0 ? '#F3E8FF' : '#EEF2F6';
    const stagePillCol = depth >= 100 ? '#DB2777' : depth > 0 ? '#7E22CE' : '#334155';

    return `
      <div class="ch-app">
        <div class="ch-header">
          <div class="ch-head-left">
            <button class="ch-back-btn" data-back-charlist="1">${ICONS.back}</button>
            <div>
              <div class="ch-title">${esc(name)}</div>
              <div class="ch-sub-lbl">微博 @${esc(getWeiboHandle(name))}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            <button type="button" class="ch-top-pill" style="background:#FDF2F8;color:#DB2777;border:1px solid #FBCFE8;" data-jump-peek="${esc(name)}">👁️ 窥视</button>
            ${(() => {
              const sn = canSnoopCharPhone(name);
              return sn.ok
                ? `<button type="button" class="ch-top-pill" style="background:linear-gradient(135deg,#9333EA,#EC4899);color:#fff;border:none;box-shadow:0 2px 8px rgba(147,51,234,0.3);" data-jump-snoop="${esc(name)}">🔓 翻看手机</button>`
                : `<button type="button" class="ch-top-pill" style="background:#F1F5F9;color:#64748B;border:1px solid #CBD5E1;" data-jump-snoop="${esc(name)}">🔒 手机</button>`;
            })()}
            ${rec.已加微信 === true ? `<button type="button" class="ch-top-pill wx" data-char-jump-wx="${esc(name)}">💬 微信</button>` : ''}
          </div>
        </div>
        <div class="ch-scroll">
          <div class="ch-hero-card">
            <div style="display:flex;align-items:center;gap:12px;padding-bottom:11px;border-bottom:1px solid #F1F5F9;">
              <div class="ch-ava-ring ${ringCls}" style="width:60px;height:60px;border-radius:19px;">
                <div class="ch-ava-inner" style="border-radius:17px;background:${getCharColor(name)};font-size:20px;">
                  ${avaUrl
                    ? `<img class="wx-avatar-img" src="${esc(avaUrl)}" alt="${esc(name)}" data-fb-text="${esc(name[0] || '角')}">`
                    : esc(name[0] || '角')}
                </div>
                ${rec.已加微信 === true ? '<span class="ch-wx-dot">✓</span>' : ''}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-size:16px;font-weight:800;color:#0F172A;">${esc(name)}</span>
                  ${rec.对主角定位 ? `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#EEF2FF;color:#4F46E5;border:1px solid #C7D2FE;">🏷️ ${esc(rec.对主角定位)}</span>` : ''}
                  <span class="ch-stage-pill" style="background:${stagePillBg};color:${stagePillCol};padding:2px 8px;">${esc(stage.label)}</span>
                  <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#F1F5F9;color:#475569;">${esc( vigTag )}</span>
                </div>
                <div style="font-size:12px;color:#64748B;margin-top:4px;line-height:1.4;">当前状态：<strong style="color:#0F172A;">${esc(rec.当前状态 || '正常')}</strong></div>
              </div>
            </div>

            <div class="ch-gauge-row">
              <div class="ch-gauge-head"><span>💗 好感度</span><span style="color:#E11D48;">${favor} / 100</span></div>
              <div class="ch-gauge-bar"><div class="prog-favor" style="width:${favor}%;"></div></div>
            </div>
            <div class="ch-gauge-row">
              <div class="ch-gauge-head"><span>💜 催眠度（适应度 & 身心依赖）</span><span style="color:#7C3AED;">${hypno} / 100</span></div>
              <div class="ch-gauge-bar"><div class="prog-hypno" style="width:${hypno}%;"></div></div>
            </div>
            <div class="ch-gauge-row">
              <div class="ch-gauge-head"><span>🌀 当前催眠深度</span><span style="color:#DB2777;">${depth} / 150</span></div>
              <div class="ch-gauge-bar"><div class="prog-depth" style="width:${Math.round((depth / 150) * 100)}%;"></div></div>
            </div>
            <div class="ch-gauge-row">
              <div class="ch-gauge-head">
                <span>🛡️ 个人警戒度</span>
                <span style="color:${vig >= 60 && hypno < 70 && pLv < 5 ? '#DC2626' : '#D97706'};">${vig} / 100</span>
              </div>
              <div class="ch-gauge-bar"><div class="prog-vigilance" style="width:${vig}%;"></div></div>
            </div>
            ${(() => {
              const traceTxt = String(rec.贴身痕迹 || '').trim();
              const prefArr = Array.isArray(rec.已开发偏好) ? rec.已开发偏好.map(x => String(x || '').trim()).filter(Boolean) : [];
              let extra = '';
              if (traceTxt && traceTxt !== '无') {
                extra += `<div style="margin-top:10px;padding:7px 10px;border-radius:10px;background:#FFF1F2;border:1px solid #FECDD3;font-size:11.5px;color:#9F1239;line-height:1.45;"><strong>💋 贴身痕迹：</strong>${esc(traceTxt)}</div>`;
              }
              if (prefArr.length) {
                extra += `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #F1F5F9;">
                  <div style="font-size:10.5px;font-weight:700;color:#64748B;margin-bottom:5px;">✨ 已开发偏好 (${prefArr.length})</div>
                  <div style="display:flex;flex-wrap:wrap;gap:5px;">${prefArr.map(t => `<span style="font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:999px;background:#FDF2F8;color:#BE185D;border:1px solid #FBCFE8;">${esc(t)}</span>`).join('')}</div>
                </div>`;
              }
              return extra;
            })()}
          </div>
          ${(() => {
            const sn = canSnoopCharPhone(name);
            if (!sn.ok) return '';
            const hasSnap = Boolean(state.snoopData?.[name]);
            return `
              <div class="ch-snoop-banner">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <span style="font-size:12.5px;font-weight:900;color:#FBCFE8;">🔓 已满足翻看「${esc(name)}」手机的条件</span>
                  <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(244,114,182,0.22);color:#F9A8D4;">${esc(sn.reasonText || '已解锁')}</span>
                </div>
                <div style="font-size:11px;color:#E2E8F0;margin-top:4px;line-height:1.45;">
                  可偷看她的浏览器搜索记录、未发出草稿、私密备忘录、熟人私聊与隐藏相册，并一键将线索记入正文。${hasSnap ? '（已有上次翻看记录）' : ''}
                </div>
                <button type="button" class="ch-snoop-banner-btn" data-jump-snoop="${esc(name)}">📱 立即翻看「${esc(name)}」的手机 ›</button>
              </div>`;
          })()}

          <div class="ch-tabs">
            <button class="ch-tab ${state.charDetailTab === 'face' ? 'active' : ''}" data-char-tab="face">✨ 神态</button>
            <button class="ch-tab ${state.charDetailTab === 'clothes' ? 'active' : ''}" data-char-tab="clothes">👗 穿着</button>
            <button class="ch-tab ${state.charDetailTab === 'hints' ? 'active' : ''}" data-char-tab="hints">🔮 暗示${totalHints ? `(${totalHints})` : ''}</button>
          </div>
          ${tabHtml}
          ${isCustomOtherChar(name) ? `<button type="button" class="ch-del-full-btn" data-delete-custom-char="${esc(name)}">🗑️ 删除自定义人物「${esc(name)}」</button>` : ''}
        </div>
      </div>
    `;
  }

  function renderTimetable(parsed) {
    const curPeriod = getCurrentPeriod(parsed);
    const ttView = state.ttView === 'week' ? 'week' : 'day';
    const ttDay = state.timetableDay >= 1 && state.timetableDay <= 7 ? state.timetableDay : 1;
    const todayIso = parsed.weekDayNum === 0 ? 7 : parsed.weekDayNum;
    const DAY_SHORT = ['', '一', '二', '三', '四', '五', '六', '日'];

    const todayLessons = TIMETABLE_DATA[todayIso] || [];
    const activeLesson = todayLessons.find(l => l.period === curPeriod);
    const nowText = activeLesson
      ? `正在上课：${activeLesson.period} ${activeLesson.name}`
      : (todayIso >= 6 ? `周${DAY_SHORT[todayIso]} ${parsed.timeStr} · 周末休息日` : `周${DAY_SHORT[todayIso]} ${parsed.timeStr} · ${curPeriod}`);
    const nowTag = activeLesson ? activeLesson.room : (todayIso >= 6 ? '今日无课' : '自由安排');

    const LIGHT_SUBJ = {
      lang: { bg: '#F3E8FF', fg: '#7E22CE', bd: '#D8B4FE' },
      math: { bg: '#DBEAFE', fg: '#1D4ED8', bd: '#93C5FD' },
      eng:  { bg: '#D1FAE5', fg: '#047857', bd: '#6EE7B7' },
      sci:  { bg: '#FEF3C7', fg: '#B45309', bd: '#FCD34D' },
      soc:  { bg: '#FFEDD5', fg: '#C2410C', bd: '#FDBA74' },
      pe:   { bg: '#FCE7F3', fg: '#BE185D', bd: '#F9A8D4' },
    };

    const bannerHtml = `
      <div class="tt-hero-light">
        <div class="tt-banner-top">
          <div>
            <div class="tt-school">私立樱川高等学校 · 高二B班</div>
            <div class="tt-teacher">班主任：鹦川流衣（现代国语担当）</div>
          </div>
          <div class="tt-view-toggle">
            <button class="tt-view-btn ${ttView === 'day' ? 'active' : ''}" data-tt-view="day">日课表</button>
            <button class="tt-view-btn ${ttView === 'week' ? 'active' : ''}" data-tt-view="week">周视图</button>
          </div>
        </div>
        <div class="tt-now-strip" style="background:rgba(255,255,255,0.16);color:#FFFFFF;">
          <span>🕒 ${esc(nowText)}</span>
          <span style="color:#FEF08A;font-weight:800;flex-shrink:0;">${esc(nowTag)}</span>
        </div>
      </div>`;

    let mainContent = '';
    if (ttView === 'week') {
      let gridHtml = `<div class="tt-wg-head">节</div>`;
      for (let d = 1; d <= 5; d++) {
        gridHtml += `<div class="tt-wg-head ${d === todayIso ? 'is-today-col' : ''}">周${DAY_SHORT[d]}</div>`;
      }
      for (let p = 0; p < 6; p++) {
        gridHtml += `<div class="tt-wg-p">${p + 1}限</div>`;
        for (let d = 1; d <= 5; d++) {
          const item = TIMETABLE_DATA[d][p];
          const ls = LIGHT_SUBJ[item.cat] || LIGHT_SUBJ.math;
          const isSel = state.ttWeekSel && state.ttWeekSel.day === d && state.ttWeekSel.idx === p;
          gridHtml += `
            <button class="tt-wg-cell" data-tt-wcell="${d}-${p}" style="background:${ls.bg};border:1.5px solid ${isSel ? '#4F46E5' : ls.bd};color:${ls.fg};">
              <span style="font-weight:800;">${esc(item.short)}</span>
              <span class="tt-wg-sub" style="color:${ls.fg};opacity:0.8;">${item.teacher === '鹦川流衣' ? '★流衣' : esc(item.room.replace('高二B班', '本班'))}</span>
            </button>`;
        }
      }
      let popHtml = `<div class="tt-wg-pop" style="color:#64748B;text-align:center;">点击任意马卡龙色块查看上课时间、教室与任课老师</div>`;
      if (state.ttWeekSel && TIMETABLE_DATA[state.ttWeekSel.day]?.[state.ttWeekSel.idx]) {
        const item = TIMETABLE_DATA[state.ttWeekSel.day][state.ttWeekSel.idx];
        const ls = LIGHT_SUBJ[item.cat] || LIGHT_SUBJ.math;
        popHtml = `
          <div class="tt-wg-pop" style="border-left:4px solid ${ls.fg};background:#FFFFFF;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="font-size:13px;color:#0F172A;">周${DAY_SHORT[state.ttWeekSel.day]} · ${esc(item.period)} ${esc(item.name)}</strong>
              <span class="tt-room-tag">${esc(item.room)}</span>
            </div>
            <div style="color:#475569;">⏰ ${esc(item.time)} ｜ 授课：<span class="${item.teacher === '鹦川流衣' ? 'tt-teacher-rui' : ''}">${esc(item.teacher)}</span></div>
          </div>`;
      }
      mainContent = `
        <div class="cal-white-card">
          <div class="cal-sec-label">
            <span>📚 本周 30 节课程总览</span>
            <span style="font-size:10.5px;font-weight:600;color:#64748B;">周一至周五</span>
          </div>
          <div class="tt-week-grid">${gridHtml}</div>
          ${popHtml}
        </div>`;
    } else {
      const pillsHtml = [1, 2, 3, 4, 5, 6, 7]
        .map(d => `<button class="tt-day-pill ${d >= 6 ? 'is-wknd' : ''} ${ttDay === d ? 'active' : ''}" data-tt-day="${d}">周${DAY_SHORT[d]}</button>`)
        .join('');
      const lessons = TIMETABLE_DATA[ttDay];
      if (!lessons) {
        mainContent = `
          <div class="tt-day-pills">${pillsHtml}</div>
          <div class="tt-wknd-card">
            <h3>✨ 周${DAY_SHORT[ttDay]} · 樱川休日</h3>
            <p>全天无课！适合睡个懒觉，约上心仪的角色去樱川商业街逛街、去海滨散步，或者自由安排兼职与探索。</p>
          </div>`;
      } else {
        const renderSlot = item => {
          const st = SUBJ_STYLE[item.cat] || SUBJ_STYLE.math;
          const isRui = item.teacher === '鹦川流衣';
          const isNow = todayIso === ttDay && curPeriod === item.period;
          return `
            <div class="tt-slot ${isNow ? 'current' : ''}" style="--subj-color:${st.color};">
              <div class="tt-time-col">
                <span class="tt-period">${esc(item.period)}</span>
                <span class="tt-clock">${esc(item.time)}</span>
              </div>
              <div class="tt-main-col">
                <div class="tt-subj-row">
                  <span class="tt-subj-name">${esc(item.name)}</span>
                  <span class="tt-room-tag">${isNow ? '进行中' : esc(item.room)}</span>
                </div>
                <div class="tt-meta-line">
                  <span class="${isRui ? 'tt-teacher-rui' : ''}">${isRui ? '★ 授课：鹦川流衣' : '授课：' + esc(item.teacher)}</span>
                </div>
              </div>
            </div>`;
        };
        mainContent = `
          <div class="tt-day-pills">${pillsHtml}</div>
          ${lessons.slice(0, 4).map(renderSlot).join('')}
          <div class="tt-break-bar">
            <span>🍱 午休时间（12:35 - 13:20）</span>
            <span>食堂 · 天台 · 图书馆</span>
          </div>
          ${lessons.slice(4).map(renderSlot).join('')}
          <div class="tt-after-bar">
            <span>🌇 放学后（15:10 起）</span>
            <span>社团活动 · 自由探索</span>
          </div>`;
      }
    }

    return `
      <div class="real-app-wrap white-bg">
        <div class="real-app-header">
          <div class="real-nav-left">
            <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
            <span class="real-nav-title">课程表</span>
          </div>
          <span class="real-action-pill">${esc(curPeriod)}</span>
        </div>
        <div class="real-app-scroll">
          ${bannerHtml}
          ${mainContent}
        </div>
      </div>
    `;
  }

  function buildProactiveConfigCardHtml(prefix = 'cfg') {
    const cfg = state.config;
    const mode = cfg.proactiveTriggerMode || 'floor';
    const target = cfg.proactiveTarget || 'both';
    const floorVal = Math.max(1, Number(cfg.proactiveFloorInterval) || 2);
    const hourVal = Math.max(1, Number(cfg.proactiveHourInterval) || 3);
    const pillStyle = active => `flex:1;padding:6px 4px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid ${active ? '#07C160' : '#D1D5DB'};background:${active ? '#ECFDF5' : '#FFFFFF'};color:${active ? '#059669' : '#4B5563'};`;
    return `
      <div style="margin-top:8px;padding:10px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;">
        <div style="font-size:11.5px;font-weight:700;color:#334155;margin-bottom:6px;">触发条件</div>
        <div style="display:flex;gap:6px;margin-bottom:9px;">
          <button type="button" style="${pillStyle(mode === 'floor')}" data-cfg-route="proactiveTriggerMode:floor">按正文楼层</button>
          <button type="button" style="${pillStyle(mode === 'hour')}" data-cfg-route="proactiveTriggerMode:hour">按游戏小时</button>
          <button type="button" style="${pillStyle(mode === 'either')}" data-cfg-route="proactiveTriggerMode:either">楼层或小时</button>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:9px;">
          ${mode !== 'hour' ? `
            <div style="flex:1;">
              <label style="display:block;font-size:10.5px;color:#64748B;margin-bottom:3px;">每隔几楼触发</label>
              <input id="${prefix}-pro-floors" type="number" min="1" max="30" class="text-input" style="margin-top:0;padding:6px 8px;" value="${floorVal}">
            </div>` : ''}
          ${mode !== 'floor' ? `
            <div style="flex:1;">
              <label style="display:block;font-size:10.5px;color:#64748B;margin-bottom:3px;">每隔几小时触发</label>
              <input id="${prefix}-pro-hours" type="number" min="1" max="72" class="text-input" style="margin-top:0;padding:6px 8px;" value="${hourVal}">
            </div>` : ''}
        </div>
        <div style="font-size:11.5px;font-weight:700;color:#334155;margin-bottom:6px;">自动发送对象</div>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <button type="button" style="${pillStyle(target === 'both')}" data-cfg-route="proactiveTarget:both">单聊 & 群组</button>
          <button type="button" style="${pillStyle(target === 'single')}" data-cfg-route="proactiveTarget:single">仅角色单聊</button>
          <button type="button" style="${pillStyle(target === 'group')}" data-cfg-route="proactiveTarget:group">仅群组聊天</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
          <span style="font-size:10.5px;color:#64748B;line-height:1.4;">${mode === 'floor' ? `每推进 ${floorVal} 层正文触发` : mode === 'hour' ? `游戏时间每过 ${hourVal} 小时触发` : `推进 ${floorVal} 层或过 ${hourVal} 小时先到触发`}</span>
          <button type="button" class="btn-sm" style="padding:5px 9px;font-size:11px;background:#07C160;border:none;color:#fff;font-weight:700;flex-shrink:0;" data-wx-test-proactive="1" ${state.proactiveBusy ? 'disabled' : ''}>${state.proactiveBusy ? '生成中...' : '⚡ 立即触发一次'}</button>
        </div>
        ${state.proactiveTestStatus ? `<div style="margin-top:6px;font-size:11px;color:#059669;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:7px;padding:5px 8px;">${esc(state.proactiveTestStatus)}</div>` : ''}
      </div>`;
  }

  function renderWxPromptModal() {
    if (!state.wxPromptOpen) return '';
    const cfg = state.config;
    const tab = state.wxPromptTab === 'proactive' ? 'proactive' : state.wxPromptTab === 'moments' ? 'moments' : 'prompt';
    const curSingle = (cfg.wxSinglePrompt && cfg.wxSinglePrompt.trim()) ? cfg.wxSinglePrompt : DEFAULT_WX_SINGLE_PROMPT;
    const curGroup = (cfg.wxGroupPrompt && cfg.wxGroupPrompt.trim()) ? cfg.wxGroupPrompt : DEFAULT_WX_GROUP_PROMPT;
    const curMoments = (cfg.wxMomentsPrompt && cfg.wxMomentsPrompt.trim()) ? cfg.wxMomentsPrompt : DEFAULT_PYQ_PROMPT;
    return `
      <div class="wish-sheet-mask" data-wx-close-prompt="1">
        <div class="wish-sheet" style="background:#FFFFFF;color:#191919;border-top-color:#07C160;max-height:84%;">
          <div class="wish-sheet-head" style="border-bottom-color:#E5E7EB;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <button type="button" style="border:none;padding:4px 9px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;background:${tab === 'prompt' ? '#07C160' : '#F3F4F6'};color:${tab === 'prompt' ? '#fff' : '#4B5563'};" data-wx-prompt-tab="prompt">💬 聊天</button>
              <button type="button" style="border:none;padding:4px 9px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;background:${tab === 'moments' ? '#07C160' : '#F3F4F6'};color:${tab === 'moments' ? '#fff' : '#4B5563'};" data-wx-prompt-tab="moments">🌸 朋友圈</button>
              <button type="button" style="border:none;padding:4px 9px;border-radius:999px;font-size:11.5px;font-weight:700;cursor:pointer;background:${tab === 'proactive' ? '#07C160' : '#F3F4F6'};color:${tab === 'proactive' ? '#fff' : '#4B5563'};" data-wx-prompt-tab="proactive">⏰ 主动</button>
            </div>
            <button type="button" class="wish-sheet-close" style="background:#F3F4F6;color:#374151;" data-wx-close-prompt="1">×</button>
          </div>
          <div class="wish-sheet-body" style="color:#374151;">
            ${
              tab === 'prompt'
                ? `
                  <div style="font-size:10.5px;color:#64748B;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:6px 9px;margin-bottom:9px;line-height:1.5;">
                    修改后实时自动保存。支持占位符：<strong>{{name}}</strong>（角色名/群名）、<strong>{{members}}</strong>（群成员列表）。系统已内置防人名前缀过滤。
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span style="font-weight:800;font-size:12px;color:#111827;">单聊回复提示词</span>
                    <button type="button" class="btn-sm" style="padding:2px 8px;font-size:10.5px;color:#059669;border-color:#A7F3D0;background:#ECFDF5;" data-wx-reset-prompt="single">恢复默认</button>
                  </div>
                  <textarea id="st-wx-single-prompt" class="wish-prompt-ta" style="min-height:118px;background:#F9FAFB;color:#1F2937;border-color:#D1D5DB;margin-bottom:10px;">${esc(curSingle)}</textarea>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span style="font-weight:800;font-size:12px;color:#111827;">群聊回复提示词</span>
                    <button type="button" class="btn-sm" style="padding:2px 8px;font-size:10.5px;color:#059669;border-color:#A7F3D0;background:#ECFDF5;" data-wx-reset-prompt="group">恢复默认</button>
                  </div>
                  <textarea id="st-wx-group-prompt" class="wish-prompt-ta" style="min-height:112px;background:#F9FAFB;color:#1F2937;border-color:#D1D5DB;">${esc(curGroup)}</textarea>
                `
                : tab === 'moments'
                  ? `
                    <div style="font-size:10.5px;color:#64748B;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:6px 9px;margin-bottom:9px;line-height:1.5;">
                      修改后实时自动保存。朋友圈仅限已加微信的好友登场，自动读取近期正文、角色状态、穿着痕迹与生效暗示，支持好友私密「仅你可见」动态。
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                      <span style="font-weight:800;font-size:12px;color:#111827;">朋友圈刷动态提示词</span>
                      <button type="button" class="btn-sm" style="padding:2px 8px;font-size:10.5px;color:#059669;border-color:#A7F3D0;background:#ECFDF5;" data-wx-reset-prompt="moments">恢复默认</button>
                    </div>
                    <textarea id="st-wx-moments-prompt" class="wish-prompt-ta" style="min-height:210px;background:#F9FAFB;color:#1F2937;border-color:#D1D5DB;">${esc(curMoments)}</textarea>
                  `
                  : `
                    <button type="button" class="cfg-toggle-row ${cfg.enableProactiveMsg ? 'is-on' : ''}" data-cfg-toggle="enableProactiveMsg" style="margin-top:0;">
                      <span style="font-weight:700;color:#111827;">开启角色/群组自动发消息</span>
                      <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
                    </button>
                    ${buildProactiveConfigCardHtml('wx')}
                  `
            }
          </div>
        </div>
      </div>`;
  }

  function buildWxStickerStoreListHtml() {
    const catalog = STICKER_STORE_CATALOG.length ? STICKER_STORE_CATALOG : buildFallbackStoreCatalog();
    const q = String(state.stickerStoreSearch || '').trim().toLowerCase();
    const filtered = q
      ? catalog.filter(p => `${p.name || ''} ${p.author || ''} ${p.desc || ''} ${p.tag || ''}`.toLowerCase().includes(q))
      : catalog;
    if (!filtered.length) {
      return `<div style="text-align:center;color:#999;font-size:12.5px;padding:38px 16px;">没有找到匹配的表情包套系</div>`;
    }
    return filtered.map(pack => {
      const items = getStorePackItemsSync(pack);
      const installed = isStickerPackInstalled(pack.name);
      const isDownloading = state.stickerStoreDownloadingId === pack.id;
      const coverUrl = resolveStickerAssetUrl(pack.cover || '') || items[0]?.url || '';
      const countText = items.length ? `${items.length} 张` : (pack.count ? `${pack.count} 张` : '点击预览');
      return `
        <div class="wx-store-card">
          <div class="wx-store-card-top">
            ${coverUrl
              ? `<img class="wx-store-cover" loading="lazy" decoding="async" src="${esc(coverUrl)}" alt="${esc(pack.name)}" data-stk-store-detail="${esc(pack.id)}">`
              : `<div class="wx-store-cover-ph" data-stk-store-detail="${esc(pack.id)}">☺</div>`}
            <div class="wx-store-meta" data-stk-store-detail="${esc(pack.id)}">
              <div class="wx-store-name-row">
                <span class="wx-store-name">${esc(pack.name)}</span>
                ${pack.tag ? `<span class="wx-store-tag">${esc(pack.tag)}</span>` : ''}
              </div>
              <div class="wx-store-sub">${esc(pack.author || '社区投稿')} · ${esc(countText)} · 点此预览 ›</div>
              ${pack.desc ? `<div class="wx-store-desc">${esc(pack.desc)}</div>` : ''}
            </div>
            ${installed
              ? `<button class="wx-store-dl-btn installed" data-stk-store-detail="${esc(pack.id)}">已添加</button>`
              : `<button class="wx-store-dl-btn" data-stk-store-download="${esc(pack.id)}" ${isDownloading ? 'disabled' : ''}>${isDownloading ? '下载中...' : '下载'}</button>`}
          </div>
        </div>`;
    }).join('');
  }

  function renderWxStickerStore() {
    const toastHtml = state.stickerStoreToast ? `<div class="wx-store-toast">${esc(state.stickerStoreToast)}</div>` : '';
    const catalog = STICKER_STORE_CATALOG.length ? STICKER_STORE_CATALOG : buildFallbackStoreCatalog();

    // 套系详情页
    if (state.stickerStoreDetailId) {
      const pack = catalog.find(p => p.id === state.stickerStoreDetailId);
      if (pack) {
        const items = getStorePackItemsSync(pack);
        const installed = isStickerPackInstalled(pack.name);
        const enabled = isStickerPackEnabled(pack.name);
        const isDownloading = state.stickerStoreDownloadingId === pack.id;
        const coverUrl = resolveStickerAssetUrl(pack.cover || '') || items[0]?.url || '';
        return `
          <div class="wx-app">
            <div class="wx-header">
              <button class="wx-icon-btn" data-stk-store-detail="">${ICONS.back}</button>
              <div class="wx-header-title">表情专辑</div>
              <div style="width:32px;"></div>
            </div>
            <div class="wx-scroll-gray">
              <div class="wx-store-detail-hero">
                ${coverUrl
                  ? `<img class="wx-store-cover" loading="lazy" decoding="async" style="width:62px;height:62px;" src="${esc(coverUrl)}" alt="${esc(pack.name)}">`
                  : `<div class="wx-store-cover-ph" style="width:62px;height:62px;">☺</div>`}
                <div style="flex:1;min-width:0;">
                  <div class="wx-store-name-row">
                    <span class="wx-store-name" style="font-size:16px;">${esc(pack.name)}</span>
                    ${pack.tag ? `<span class="wx-store-tag">${esc(pack.tag)}</span>` : ''}
                  </div>
                  <div class="wx-store-sub">${esc(pack.author || '社区投稿')} · ${items.length ? `${items.length} 张表情` : '加载中...'}</div>
                  ${pack.desc ? `<div class="wx-store-desc" style="-webkit-line-clamp:3;">${esc(pack.desc)}</div>` : ''}
                </div>
              </div>
              <div style="padding:0 12px 10px;display:flex;gap:8px;align-items:center;">
                ${installed
                  ? `<div class="wx-store-mine-row" style="flex:1;padding:9px 12px;">
                       <div style="flex:1;">
                         <div style="font-size:13px;font-weight:600;color:#191919;">${enabled ? '当前已开启使用' : '当前已暂停使用'}</div>
                         <div style="font-size:11px;color:#888;">关闭后将从聊天表情栏与 AI 候选池隐藏</div>
                       </div>
                       <button class="wx-switch ${enabled ? 'on' : ''}" data-stk-store-toggle-pack="${esc(pack.name)}" title="开关该套系"></button>
                       <button class="wx-store-del-btn" data-stk-store-uninstall="${esc(pack.name)}">移除</button>
                     </div>`
                  : `<button class="wx-primary-btn" data-stk-store-download="${esc(pack.id)}" ${isDownloading ? 'disabled' : ''}>${isDownloading ? '正在下载表情包...' : '免费下载并启用'}</button>`}
              </div>
              ${items.length
                ? `<div class="wx-store-detail-grid">${items.map(it => `<div class="wx-store-prev-item" style="padding:6px 4px;"><img loading="lazy" decoding="async" src="${esc(it.url)}" alt="${esc(it.note)}" style="width:52px;height:52px;"><span>${esc(it.note)}</span></div>`).join('')}</div>`
                : `<div style="text-align:center;color:#999;font-size:12.5px;padding:30px 16px;">正在加载套系预览或暂无图片...</div>`}
            </div>
            ${toastHtml}
          </div>`;
      }
      state.stickerStoreDetailId = null;
    }

    // 我的表情（开关管理）
    let bodyHtml = '';
    if (state.stickerStoreTab === 'mine') {
      const packMap = new Map();
      (state.stickers || []).forEach(s => {
        const key = s?.pack || '自定义';
        if (!packMap.has(key)) packMap.set(key, { name: key, count: 0, cover: s?.url || '' });
        packMap.get(key).count++;
      });
      const myPacks = Array.from(packMap.values());
      const aiOn = state.stickerPrefs?.aiEnabled !== false;
      bodyHtml = `
        <div class="wx-scroll-gray">
          <div class="wx-store-list" style="padding-top:10px;">
            <div class="wx-store-mine-row">
              <div style="flex:1;min-width:0;">
                <div style="font-size:13.5px;font-weight:700;color:#191919;">允许角色(AI)发送表情包</div>
                <div style="font-size:11px;color:#888;margin-top:2px;">关闭后角色聊天只发文字与语音，你仍可手动发表情</div>
              </div>
              <button class="wx-switch ${aiOn ? 'on' : ''}" data-stk-store-toggle-ai="1" title="开关 AI 表情包"></button>
            </div>
            <div style="font-size:11.5px;color:#888;padding:4px 2px 0;">已下载 / 已收录的表情套系（共 ${myPacks.length} 套 · ${state.stickers.length} 张）</div>
            ${myPacks.length
              ? myPacks.map(pk => {
                  const on = isStickerPackEnabled(pk.name);
                  return `
                    <div class="wx-store-mine-row">
                      ${pk.cover ? `<img class="wx-store-cover" loading="lazy" decoding="async" style="width:42px;height:42px;" src="${esc(pk.cover)}" alt="${esc(pk.name)}">` : `<div class="wx-store-cover-ph" style="width:42px;height:42px;">☺</div>`}
                      <div style="flex:1;min-width:0;">
                        <div class="wx-store-name" style="font-size:13.5px;">${esc(pk.name)}</div>
                        <div class="wx-store-sub">${pk.count} 张 · ${on ? '已开启' : '已关闭'}</div>
                      </div>
                      <button class="wx-switch ${on ? 'on' : ''}" data-stk-store-toggle-pack="${esc(pk.name)}" title="开关「${esc(pk.name)}」"></button>
                      <button class="wx-store-del-btn" data-stk-store-uninstall="${esc(pk.name)}">移除</button>
                    </div>`;
                }).join('')
              : `<div style="text-align:center;color:#999;font-size:12.5px;padding:32px 12px;">还没有添加任何表情套系，去「精选商店」下载吧</div>`}
            <button class="wx-primary-btn" style="background:#FFFFFF;color:#07C160;border:1px solid #07C160;margin-top:4px;" data-open-stickers-cfg="1">＋ 上传自定义表情（设置 → 表情包库）</button>
          </div>
        </div>`;
    } else {
      // 精选商店
      bodyHtml = `
        <div class="wx-search-wrap">
          <div class="wx-search-box">
            ${ICONS.search}
            <input id="st-wx-store-search" class="wx-search-input" value="${esc(state.stickerStoreSearch)}" placeholder="搜索表情包套系、标签或作者">
          </div>
        </div>
        <div class="wx-scroll-gray">
          <div class="wx-store-banner">
            <div>
              <div class="wx-store-banner-title">微信表情商店</div>
              <div class="wx-store-banner-sub">一键下载喜欢的表情套系，或在「我的表情」自由开关</div>
            </div>
            <div style="font-size:26px;line-height:1;">☺</div>
          </div>
          <div id="st-wx-store-list-body" class="wx-store-list">${buildWxStickerStoreListHtml()}</div>
        </div>`;
    }

    return `
      <div class="wx-app">
        <div class="wx-header">
          <button class="wx-icon-btn" data-chat-modal="">${ICONS.back}</button>
          <div class="wx-store-seg">
            <button class="wx-store-seg-btn ${state.stickerStoreTab === 'discover' ? 'active' : ''}" data-stk-store-tab="discover">精选商店</button>
            <button class="wx-store-seg-btn ${state.stickerStoreTab === 'mine' ? 'active' : ''}" data-stk-store-tab="mine">我的表情</button>
          </div>
          <div style="width:32px;"></div>
        </div>
        ${bodyHtml}
        ${toastHtml}
      </div>`;
  }

  function renderChat() {
    ensureDynamicContacts();
    const parsed = parseGameTime();

    if (state.chatModal === 'sticker_store') {
      return renderWxStickerStore();
    }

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
                <button class="wx-primary-btn" style="background:#ECFDF5;color:#059669;border:1px solid #A7F3D0;" data-wx-open-prompt="prompt">⚙ 自定义微信聊天提示词 / 主动消息</button>
                <button class="wx-primary-btn" style="background:#FFFFFF;color:#333;border:1px solid #DFDFDF;" data-chat-clear="${esc(session.id)}">清空当前聊天记录</button>
                <button class="wx-primary-btn" style="background:#FFFFFF;color:#DC2626;border:1px solid #FECACA;" data-chat-delete-session="${esc(session.id)}">${session.type === 'group' ? '删除并退出群聊' : '删除该聊天会话'}</button>
              </div>
            </div>
            ${renderWxPromptModal()}
          </div>`;
      }

      const msgsHtml = session.messages.length
        ? session.messages
            .map((m, idx) => {
              const showTime = idx === 0 || (m.time && m.time !== session.messages[idx - 1]?.time);
              if (m.type === 'recall') {
                return `${showTime && m.time ? `<div class="wx-time-chip">${esc(m.time)}</div>` : ''}<div class="wx-recall-pill">${esc(m.text || `${m.sender || '对方'} 撤回了一条消息`)}</div>`;
              }
              const isVoice = m.type === 'voice';
              const isPlaying = isVoice && state.playingVoiceKey === `${session.id}:${idx}`;
              const voiceDur = Number(m.duration) || 4;
              const voiceW = Math.min(194, Math.max(78, 66 + voiceDur * 6));
              const voiceWaveSvg = `<svg class="wx-voice-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M9.5 8.8a4.5 4.5 0 0 1 0 6.4"/><path d="M13 6a8.5 8.5 0 0 1 0 12"/></svg>`;
              const resolvedStkUrl = m.type === 'sticker' ? resolveStickerUrl(m) : '';
              const contentHtml =
                m.type === 'sticker' && resolvedStkUrl
                  ? `<img class="wx-sticker-img" src="${esc(resolvedStkUrl)}" alt="${esc(m.stickerNote || '表情')}" title="${esc(m.stickerNote || '')}">`
                  : isVoice
                    ? `<button type="button" class="wx-bubble ${m.isMe ? 'me' : 'other'} wx-voice-btn ${isPlaying ? 'wx-voice-playing' : ''}" style="width:${voiceW}px;" data-play-voice="${idx}" title="点击播放语音并展开转文字">
                         ${voiceWaveSvg}<span class="wx-voice-dur">${voiceDur}"</span>
                       </button>${!m.played && !m.isMe ? '<span class="wx-voice-unread"></span>' : ''}`
                    : `<div class="wx-bubble ${m.isMe ? 'me' : 'other'}">${esc(m.text)}</div>`;
              const voiceSttHtml = isVoice && m.expanded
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

      const drawerHtml = (() => {
        if (!state.chatStickerOpen) return '';
        const activeStickers = getActiveStickers();
        const packNames = [];
        const hasCustom = activeStickers.some(s => !s.pack);
        for (const s of activeStickers) {
          if (s.pack && !packNames.includes(s.pack)) packNames.push(s.pack);
        }
        if (hasCustom) packNames.push('自定义');
        if (activeStickers.length) packNames.push('全部');
        const activePack = packNames.includes(state.chatStickerPack) ? state.chatStickerPack : (packNames[0] || '全部');
        const filteredStickers = activePack === '全部'
          ? activeStickers
          : activePack === '自定义'
            ? activeStickers.filter(s => !s.pack)
            : activeStickers.filter(s => s.pack === activePack);
        return `<div class="wx-sticker-drawer-wrap">
            <div class="wx-stk-tabs">
              <button class="wx-stk-store-btn" data-open-sticker-store="1" title="表情商店与开关管理">+</button>
              ${packNames.map(p => `<button class="wx-stk-tab ${p === activePack ? 'active' : ''}" data-stk-pack="${esc(p)}">${esc(p)}</button>`).join('')}
            </div>
            <div class="wx-sticker-drawer">
              ${
                filteredStickers.length
                  ? filteredStickers
                      .map(s => `<button class="wx-stk-pick" data-send-sticker="${esc(s.id)}" title="${esc(s.note)}"><img loading="lazy" decoding="async" src="${esc(s.url)}" alt="${esc(s.note)}"><span>${esc(s.note)}</span></button>`)
                      .join('')
                  : `<div style="grid-column:1/-1;text-align:center;font-size:12px;color:#888;padding:18px 8px;">当前没有开启的表情包<br><button class="wx-send-btn" style="margin-top:8px;height:28px;font-size:12px;" data-open-sticker-store="1">打开「表情商店」下载或开启</button></div>`
              }
            </div>
          </div>`;
      })();

      return `
        <div class="wx-app">
          <div class="wx-header">
            <button class="wx-icon-btn" data-chat-open="">${ICONS.back}</button>
            <div class="wx-header-title">${esc(title)}</div>
            <button class="wx-icon-btn" data-wx-settings="1" title="聊天详情" style="font-size:18px;font-weight:700;letter-spacing:1px;">···</button>
          </div>
          <div id="st-wx-msg-area" class="wx-msg-area">
            ${msgsHtml}
            ${state.chatSending || state.proactiveTypingId === session.id ? `<div class="wx-time-chip">对方正在输入...</div>` : ''}
          </div>
          ${state.chatSyncStatus ? `<div class="wx-sync-tip">${esc(state.chatSyncStatus)}</div>` : ''}
          ${drawerHtml}
          <div class="wx-input-bar">
            <button class="wx-icon-btn" data-wx-toggle-stk="1" title="表情包" style="color:${state.chatStickerOpen ? '#07C160' : '#444'};">${ICONS.smile}</button>
            <input id="st-chat-input" class="wx-input" value="${esc(state.chatDraft || '')}" placeholder="输入消息（回车仅发送）..." ${state.chatSending ? 'disabled' : ''}>
            <button class="wx-send-btn" data-send-chat="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>发送</button>
            <button class="wx-ai-btn" data-trigger-ai="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>${state.chatSending ? '思考中' : 'AI回复'}</button>
          </div>
          ${renderWxPromptModal()}
        </div>`;
    }

    const popoverHtml = state.chatMenuOpen
      ? `<div class="wx-popover" style="width:154px;">
          <button class="wx-popover-item" data-chat-modal="create_group">发起群聊</button>
          <button class="wx-popover-item" data-chat-modal="add_friend">添加朋友</button>
          <button class="wx-popover-item" data-open-sticker-store="1">☺ 表情商店</button>
          <button class="wx-popover-item" data-wx-open-prompt="prompt">⚙ 聊天提示词</button>
          <button class="wx-popover-item" data-wx-open-prompt="proactive">⏰ 主动发消息</button>
          <button class="wx-popover-item" data-wx-prune-locked="1">清理未解锁空好友</button>
        </div>`
      : '';

    const wxUnreadTotal = getTotalUnreadCount();
    const pyqUnreadTotal = getMomentsUnreadCount();
    const wxTabbarHtml = `
        <div class="wx-tabbar">
          <button class="wx-tab ${state.chatTab === 'chats' ? 'active' : ''}" data-wx-tab="chats">${ICONS.wxTabChat}<span>微信</span>${wxUnreadTotal > 0 ? `<span class="wx-tab-badge">${wxUnreadTotal > 99 ? '99+' : wxUnreadTotal}</span>` : ''}</button>
          <button class="wx-tab ${state.chatTab === 'contacts' ? 'active' : ''}" data-wx-tab="contacts">${ICONS.wxTabContacts}<span>通讯录</span></button>
          <button class="wx-tab ${state.chatTab === 'moments' ? 'active' : ''}" data-wx-tab="moments">${ICONS.wxTabMoments}<span>朋友圈</span>${pyqUnreadTotal > 0 ? `<span class="wx-tab-badge">${pyqUnreadTotal > 99 ? '99+' : pyqUnreadTotal}</span>` : ''}</button>
        </div>`;

    if (state.chatTab === 'moments') {
      const hideTabbar = Boolean(EXT_APPS.moments?.isSubViewOpen?.());
      return `
        <div class="wx-app" style="background:#FFFFFF;">
          ${renderMomentsApp()}
          ${hideTabbar ? '' : wxTabbarHtml}
          ${renderWxPromptModal()}
        </div>`;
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
        <div id="st-wx-list-body" class="wx-scroll">${buildWxListInnerHtml()}</div>
        ${wxTabbarHtml}
        ${renderWxPromptModal()}
      </div>`;
  }

  function renderWeibo() {
    const parsed = parseGameTime();
    const world = state.statData?.世界 || {};
    const eventToday = getPrimaryEventNameForDate(parsed.year, parsed.month, parsed.day) || '校园日常';

    let mainHtml = '';
    if (state.weiboBottomTab === 'msg') {
      const myRelated = [];
      state.weiboData.posts.forEach(p => {
        const isMyPost = p.author === '我' || Boolean(p.isMePost);
        const firstMyCmtIdx = (p.comments || []).findIndex(c => c.isMe || c.author === '我');
        (p.comments || []).forEach((c, idx) => {
          const isSelfCmt = Boolean(c.isMe) || c.author === '我' || (p.isMePost && c.author === '匿名楼主');
          if (isSelfCmt) return;
          if (isMyPost) {
            myRelated.push({ who: c.author, action: `评论了你的${p.board === 'treehole' ? '匿名树洞' : '微博'}：${c.content}`, time: p.time });
          } else if (c.replyToMe || (firstMyCmtIdx >= 0 && idx > firstMyCmtIdx)) {
            myRelated.push({ who: c.author, action: `在「${p.author}」的${p.board === 'treehole' ? '树洞' : '微博'}下回复了你：${c.content}`, time: p.time });
          }
        });
      });
      mainHtml = `<div class="wb-feed">${
        myRelated.length
          ? myRelated.slice(0, 12).map(item => `
              <div class="wb-card" style="display:flex;gap:10px;align-items:center;">
                <div class="wb-ava" style="width:34px;height:34px;font-size:13px;background:${state.avatars?.[item.who] ? 'transparent' : getCharColor(item.who)};">${state.avatars?.[item.who] ? `<img class="wx-avatar-img" style="border-radius:50%;" src="${esc(state.avatars[item.who])}">` : esc(item.who[0])}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13px;font-weight:600;">${esc(item.who)} <span style="font-size:11px;color:#999;font-weight:400;">${esc(item.time)}</span></div>
                  <div style="font-size:12.5px;color:#555;margin-top:2px;">${esc(item.action)}</div>
                </div>
              </div>`).join('')
          : `<div style="text-align:center;color:#999;font-size:13px;padding:48px 0;">暂时没有新的互动消息</div>`
      }</div>`;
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
          ${myPosts.length ? myPosts.map(renderWeiboPostCard).join('') : `<div style="text-align:center;color:#999;font-size:13px;padding:36px 0;">你还没有发过微博，点右上角「+」发一条吧</div>`}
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
            .map((h, i) => `
              <div class="wb-hot-row" data-wb-hot="${esc(h.title)}">
                <div class="wb-hot-rank ${i < 3 ? 'top' : ''}">${i + 1}</div>
                <div class="wb-hot-title">${esc(h.title)}</div>
                <span class="wb-hot-heat">${esc(h.heat)}</span>
                ${h.tag ? `<span class="wb-hot-tag" style="background:${h.bg};">${h.tag}</span>` : ''}
              </div>`)
            .join('')}
        </div>`;
    } else {
      mainHtml = `<div id="st-wb-feed-body" class="wb-feed">${buildWeiboFeedInnerHtml()}</div>`;
    }

    const composeModal = state.weiboComposeOpen
      ? `
        <div class="wb-compose-overlay">
          <div class="wx-header" style="background:#fff;">
            <button class="wx-icon-btn" style="font-size:14px;width:auto;padding:0 6px;" data-wb-compose="0">取消</button>
            <div class="wx-header-title">${state.weiboTab === 'treehole' ? '发匿名树洞' : '发微博'}</div>
            <button class="wx-send-btn" style="height:30px;background:${state.weiboTab === 'treehole' ? '#6366f1' : '#FF8200'};border-radius:999px;font-size:13px;" data-wb-post="1">发送</button>
          </div>
          <textarea id="st-wb-draft" class="wb-compose-area" placeholder="${state.weiboTab === 'treehole' ? '匿名发布校园八卦或吐槽，不会暴露你的真实身份...' : '分享此刻校园新鲜事...（支持输入 #话题#）'}">${esc(state.weiboDraft)}</textarea>
          <div style="padding:10px 14px;border-top:1px solid #F0F0F0;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(eventToday)}">#${esc(eventToday)}#</button>
            <button class="wb-follow-btn" data-wb-insert-topic="${esc(world.当前地点 || '图书馆')}打卡">#${esc(world.当前地点 || '图书馆')}打卡#</button>
          </div>
        </div>`
      : '';

    return `
      <div class="wb-app">
        <div class="wb-topbar">
          <button class="wb-top-btn" data-open-app="home" title="返回主页">${ICONS.back}</button>
          ${
            state.weiboBottomTab === 'home'
              ? `<div style="flex:1;display:flex;justify-content:center;gap:14px;">
                  <button class="wb-subtab ${state.weiboTab === 'follow' ? 'active' : ''}" data-wb-tab="follow">关注</button>
                  <button class="wb-subtab ${state.weiboTab === 'recommend' ? 'active' : ''}" data-wb-tab="recommend">发现</button>
                  <button class="wb-subtab ${state.weiboTab === 'hot' ? 'active' : ''}" data-wb-tab="hot">热榜</button>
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
        <div class="wb-bottombar">
          <button class="wb-nav-item ${state.weiboBottomTab === 'home' ? 'active' : ''}" data-wb-bottom="home">${ICONS.wbHome}<span>首页</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'msg' ? 'active' : ''}" data-wb-bottom="msg">${ICONS.wbMsg}<span>消息</span></button>
          <button class="wb-nav-item ${state.weiboBottomTab === 'me' ? 'active' : ''}" data-wb-bottom="me">${ICONS.wbMe}<span>我的</span></button>
        </div>
        ${composeModal}
      </div>`;
  }

  function renderSettings() {
    const cfg = state.config;
    const tab = state.settingsTab || 'appearance';
    let panelHtml = '';

    if (tab === 'appearance') {
      const festWpOn = cfg.festivalWallpaper !== false;
      const pfTheme = (cfg.profileTheme === 'neon' || cfg.profileTheme === 'journal') ? cfg.profileTheme : 'glass';
      panelHtml = `
        <div class="ios-group-title">个人档案画风（3款可选）</div>
        <div class="ios-group-card">
          <div style="font-size:12px;color:#6C6C70;margin-bottom:6px;">切换「个人档案」App 的界面视觉风格，点击立即生效。</div>
          <div class="pf-theme-picker">
            <button class="pf-theme-opt ${pfTheme === 'glass' ? 'active' : ''}" data-set-pf-theme="glass">
              <div class="pf-theme-preview glass"></div>
              <div style="font-size:11.5px;font-weight:800;color:#111827;">旗舰琉璃白</div>
              <div style="font-size:9.5px;color:#64748B;margin-top:1px;">写实手机黑卡风</div>
            </button>
            <button class="pf-theme-opt ${pfTheme === 'journal' ? 'active' : ''}" data-set-pf-theme="journal">
              <div class="pf-theme-preview journal">桜川手账</div>
              <div style="font-size:11.5px;font-weight:800;color:#111827;">日系手账风</div>
              <div style="font-size:9.5px;color:#64748B;margin-top:1px;">浅米纸面描边</div>
            </button>
            <button class="pf-theme-opt ${pfTheme === 'neon' ? 'active' : ''}" data-set-pf-theme="neon">
              <div class="pf-theme-preview neon">暗夜紫金</div>
              <div style="font-size:11.5px;font-weight:800;color:#111827;">暗夜紫金风</div>
              <div style="font-size:9.5px;color:#64748B;margin-top:1px;">深空霓虹玻璃</div>
            </button>
          </div>
        </div>

        <div class="ios-group-title">主屏幕与动态壁纸</div>
        <div class="ios-group-card">
          <button type="button" class="cfg-toggle-row ${festWpOn ? 'is-on' : ''}" data-cfg-toggle="festivalWallpaper" style="margin-top:0;">
            <div style="padding-right:6px;">
              <div style="font-size:13px;font-weight:700;color:#111827;">节日限定动态壁纸</div>
              <div style="font-size:11px;color:#6C6C70;margin-top:2px;line-height:1.4;">学园祭、烟花大会、圣诞节等自动切换氛围粒子壁纸</div>
            </div>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>

          <div style="font-size:12.5px;font-weight:700;color:#111827;margin:12px 0 6px;">内置写实壁纸</div>
          <div class="wp-grid">
            ${WALLPAPERS.map(w => `<div class="wp-swatch ${!cfg.customWallpaper && cfg.wallpaperPreset === w.id ? 'active' : ''}" style="background:${w.preview};" data-set-wp="${w.id}">${esc(w.name)}</div>`).join('')}
          </div>
          <label class="field-label" style="margin-top:12px;">自定义壁纸图片链接 (URL)</label>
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
        <div class="ios-group-title">新增自定义表情包</div>
        <div class="ios-group-card">
          <div style="font-size:12px;color:#6C6C70;">添加聊天表情后，角色也会根据备注在日常闲聊时自然选用。</div>
          <label class="field-label">表情备注 / 情绪描述</label>
          <input id="stk-note-input" class="text-input" value="${esc(state.stickerPendingNote || '')}" placeholder="必填，例如：害羞捂脸、冷漠推眼镜">
          <label class="field-label">表情图片链接 (URL) 或本地上传（支持 GIF / PNG / WebP）</label>
          <input id="stk-url-input" class="text-input" placeholder="粘贴图片/GIF URL（上传本地图则可留空）">
          <input id="stk-file-input" type="file" accept="image/gif,image/webp,image/png,image/jpeg,image/*" class="text-input" style="margin-top:6px;padding:6px;">
          ${state.stickerPendingDataUrl ? `<div style="margin-top:8px;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:#F0FDF4;border:1px solid #BBF7D0;"><img src="${esc(state.stickerPendingDataUrl)}" style="width:44px;height:44px;object-fit:contain;border-radius:6px;background:#fff;"><span style="font-size:11.5px;color:#15803D;font-weight:700;">预览已就绪（支持动图播放）</span></div>` : ''}
          <button class="btn-sm" style="margin-top:10px;width:100%;padding:9px;background:#34C759;border:none;color:#FFFFFF;font-weight:700;" data-add-sticker="1">＋ 添加到表情包库</button>
          ${state.apiTestStatus ? `<div style="margin-top:7px;font-size:11.5px;color:#4F46E5;font-weight:600;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>
        <div class="ios-group-title">表情图库管理</div>
        <div class="ios-group-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="font-size:12.5px;font-weight:700;color:#111827;">已收录表情（${state.stickers.length} 张）</div>
            <button class="btn-sm" style="padding:4px 9px;font-size:11px;color:#059669;border-color:#A7F3D0;background:#ECFDF5;" data-open-sticker-store="1">去表情商店下载</button>
          </div>
          ${
            state.stickers.length
              ? `<div class="stk-grid">${state.stickers.map(s => `<div class="stk-card"><button class="stk-del" data-del-sticker="${esc(s.id)}">×</button><img loading="lazy" decoding="async" src="${esc(s.url)}" alt="${esc(s.note)}"><div class="stk-note">${esc(s.note)}</div></div>`).join('')}</div>`
              : `<div style="text-align:center;font-size:12px;color:#94A3B8;padding:14px 0;">暂无表情，可去微信「表情商店」一键下载或手动添加</div>`
          }
        </div>`;
    } else {
      const chatRoute = cfg.chatRoute === 'tavern' ? 'tavern' : 'sub';
      const forumRoute = cfg.forumRoute || 'same';
      const questRoute = cfg.questRoute || 'same';
      const mkModelSelect = (selId, curVal, placeholder) => state.fetchedModels.length
        ? `<select id="${selId}" class="text-input" style="margin-top:6px;padding:7px 8px;">
            <option value="">-- ${placeholder} (${state.fetchedModels.length}) --</option>
            ${state.fetchedModels.map(m => `<option value="${esc(m)}" ${curVal === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
          </select>`
        : '';

      panelHtml = `
        <div class="ios-group-title">副 API 连接与模型路由</div>
        <div class="ios-group-card">
          <div style="font-size:13px;font-weight:800;color:#111827;margin-bottom:4px;">🔌 副 API 连接配置</div>
          <label class="field-label" style="margin-top:4px;">接口地址 (OpenAI 兼容，优先经酒馆后端转发；留空自动走酒馆主API)</label>
          <input id="cfg-url" class="text-input" value="${esc(cfg.apiBaseUrl)}" placeholder="https://api.openai.com/v1">
          <label class="field-label">API Key</label>
          <div class="input-row" style="margin-top:0;">
            <input id="cfg-key" type="password" class="text-input" value="${esc(cfg.apiKey)}" placeholder="sk-...">
            <button class="btn-sm" data-fetch-models="1" style="white-space:nowrap;">读取模型</button>
          </div>
          ${state.modelFetchStatus ? `<div style="margin-top:6px;font-size:11px;color:#4F46E5;font-weight:600;line-height:1.45;">${esc(state.modelFetchStatus)}</div>` : ''}
        </div>

        <div class="ios-group-card">
          <div style="font-size:13px;font-weight:800;color:#111827;margin-bottom:2px;">🎯 模型与渠道分配</div>
          <div style="font-size:11px;color:#6C6C70;line-height:1.45;">可分别指定不同功能走「副API」或「酒馆主API」，也可为聊天、论坛、任务分配不同模型。</div>

          <div class="cfg-route-card">
            <div class="cfg-route-head">
              <span class="cfg-route-title">💬 微信聊天 / 群聊 / 访客</span>
              <div class="cfg-route-seg">
                <button type="button" class="cfg-route-btn ${chatRoute === 'sub' ? 'active' : ''}" data-cfg-route="chatRoute:sub">副API</button>
                <button type="button" class="cfg-route-btn tavern ${chatRoute === 'tavern' ? 'active' : ''}" data-cfg-route="chatRoute:tavern">酒馆主API</button>
              </div>
            </div>
            ${chatRoute === 'tavern'
              ? '<div style="font-size:11px;color:#059669;font-weight:600;">✓ 当前直接使用酒馆主界面连接的模型。</div>'
              : `<input id="cfg-model" class="text-input" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / deepseek-chat">${mkModelSelect('cfg-model-select', cfg.model, '选择聊天专用模型')}`}
          </div>

          <div class="cfg-route-card">
            <div class="cfg-route-head">
              <span class="cfg-route-title">🌐 微博 / 暗网论坛 & 悬赏</span>
              <div class="cfg-route-seg">
                <button type="button" class="cfg-route-btn ${forumRoute === 'same' ? 'active' : ''}" data-cfg-route="forumRoute:same">同聊天</button>
                <button type="button" class="cfg-route-btn ${forumRoute === 'sub' ? 'active' : ''}" data-cfg-route="forumRoute:sub">指定模型</button>
                <button type="button" class="cfg-route-btn tavern ${forumRoute === 'tavern' ? 'active' : ''}" data-cfg-route="forumRoute:tavern">主API</button>
              </div>
            </div>
            ${forumRoute === 'tavern'
              ? '<div style="font-size:11px;color:#059669;font-weight:600;">✓ 微博与暗网将直接调用酒馆主API。</div>'
              : forumRoute === 'same'
                ? `<div style="font-size:11px;color:#64748B;">跟随上方聊天渠道（${chatRoute === 'tavern' ? '酒馆主API' : esc(cfg.model || '未填模型')}）。</div>`
                : `<input id="cfg-forum-model" class="text-input" value="${esc(cfg.forumModel || cfg.genModel || '')}" placeholder="输入微博/暗网专用模型名">${mkModelSelect('cfg-forum-model-select', cfg.forumModel || cfg.genModel || '', '选择微博/暗网模型')}`}
          </div>

          <div class="cfg-route-card">
            <div class="cfg-route-head">
              <span class="cfg-route-title">⚡ 系统任务 / 副AI技能书</span>
              <div class="cfg-route-seg">
                <button type="button" class="cfg-route-btn ${questRoute === 'same' ? 'active' : ''}" data-cfg-route="questRoute:same">同聊天</button>
                <button type="button" class="cfg-route-btn ${questRoute === 'sub' ? 'active' : ''}" data-cfg-route="questRoute:sub">指定模型</button>
                <button type="button" class="cfg-route-btn tavern ${questRoute === 'tavern' ? 'active' : ''}" data-cfg-route="questRoute:tavern">主API</button>
              </div>
            </div>
            ${questRoute === 'tavern'
              ? '<div style="font-size:11px;color:#059669;font-weight:600;">✓ 系统任务与技能书生成将直接调用酒馆主API。</div>'
              : questRoute === 'same'
                ? `<div style="font-size:11px;color:#64748B;">跟随上方聊天渠道（${chatRoute === 'tavern' ? '酒馆主API' : esc(cfg.model || '未填模型')}）。</div>`
                : `<input id="cfg-quest-model" class="text-input" value="${esc(cfg.questModel || cfg.genModel || '')}" placeholder="输入任务/技能书专用模型名">${mkModelSelect('cfg-quest-model-select', cfg.questModel || cfg.genModel || '', '选择任务/技能书模型')}`}
          </div>
        </div>

        <div class="ios-group-title">上下文记忆与数据维护</div>
        <div class="ios-group-card">
                    <label class="field-label">读取最近正文楼层数</label>
          <input id="cfg-floors" type="number" min="1" max="30" class="text-input" value="${Number(cfg.contextFloors) || 10}">
          <label class="field-label">去除自定义标签（读取正文时自动剔除思维链/面板，逗号分隔）</label>
          <input id="cfg-strip-tags" class="text-input" value="${esc(cfg.stripTags !== undefined ? cfg.stripTags : DEFAULT_STRIP_TAGS)}" placeholder="build, thinking, thought, Analysis, UpdateVariable, time, whatneed">
          <label class="field-label">微信记忆归档标题后缀</label>
          <input id="cfg-entry" class="text-input" value="${esc(cfg.lorebookEntryName)}" placeholder="聊天记录">
          <label class="field-label">蓝灯纪要索引条目名（类脑数据库目录）</label>
          <input id="cfg-acu-entry" class="text-input" value="${esc(cfg.acuIndexEntryName || 'TavernDB-ACU-CustomExport-纪要索引')}">
          <label class="field-label">每次自动索引绿灯纪要条数（0 为关闭，建议 2-5）</label>
          <input id="cfg-acu-count" type="number" min="0" max="10" class="text-input" value="${Number(cfg.acuIndexCount ?? 3)}">

          <button type="button" class="cfg-toggle-row ${cfg.acuUseSubApiIndex !== false ? 'is-on' : ''}" data-cfg-toggle="acuUseSubApiIndex">
            <span>使用副 API 读蓝灯概要表自动挑选 AM 编号</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.autoSaveLorebook ? 'is-on' : ''}" data-cfg-toggle="autoSaveLorebook">
            <span>通讯消息随存档保存并动态注入主 AI 记忆（不写主世界书）</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.useToolCalling ? 'is-on' : ''}" data-cfg-toggle="useToolCalling">
            <span>副 API 启用工具调用 (Function Calling)</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.enableProactiveMsg ? 'is-on' : ''}" data-cfg-toggle="enableProactiveMsg">
            <span>开启主动发消息（支持自定义楼层/小时/单聊或群组）</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          ${cfg.enableProactiveMsg ? buildProactiveConfigCardHtml('cfg') : ''}

          <div style="margin-top:12px;padding-top:10px;border-top:1px solid #E5E5EA;">
            <button type="button" class="cfg-toggle-row ${cfg.useTavernPreset ? 'is-on' : ''}" data-cfg-toggle="useTavernPreset" style="margin-top:0;font-weight:700;">
              <span>读取酒馆预设栏条目（附加到私聊与微博提示词）</span>
              <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
            </button>
            <div class="input-row" style="margin-top:8px;">
              <select id="cfg-preset-select" class="text-input" style="padding:7px 8px;">
                <option value="in_use" ${(cfg.tavernPresetName || 'in_use') === 'in_use' ? 'selected' : ''}>当前酒馆启用中的预设</option>
                ${state.presetNames.map(n => `<option value="${esc(n)}" ${cfg.tavernPresetName === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}
              </select>
              <button class="btn-sm" data-load-presets="1">读取预设</button>
            </div>
            ${state.presetLoadStatus ? `<div style="margin-top:6px;font-size:11px;color:#64748B;">${esc(state.presetLoadStatus)}</div>` : ''}
            ${
              state.presetEntries.length
                ? `<div style="margin-top:8px;max-height:148px;overflow-y:auto;padding:6px 8px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11px;color:#64748B;">
                      <span>已选 ${(cfg.selectedPresetPromptIds || []).length}/${state.presetEntries.length}</span>
                      <span style="display:flex;gap:6px;">
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-all="1">全选启用</button>
                        <button class="btn-sm" style="padding:2px 6px;font-size:10.5px;" data-preset-none="1">清空</button>
                      </span>
                    </div>
                    ${state.presetEntries
                      .map(p => { const isCk = (cfg.selectedPresetPromptIds || []).includes(p.id); return `<button type="button" class="cfg-preset-row ${isCk ? 'is-checked' : ''}" data-toggle-preset-item="${esc(p.id)}"><span class="cfg-check-dot">${isCk ? '✓' : ''}</span><span style="color:#4F46E5;font-weight:700;font-size:10px;">[${esc(p.role)}]</span><span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</span></button>`; })
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <label class="field-label" style="margin-top:12px;">自定义补充系统提示词（可选）</label>
          <textarea id="cfg-custom-sys" class="text-input" rows="3" style="resize:vertical;font-family:inherit;" placeholder="例如：文风要求、语气偏好或角色口癖补充...">${esc(cfg.customSystemPrompt || '')}</textarea>

          <div style="display:flex;gap:8px;margin-top:14px;">
            <button class="btn-sm" style="flex:1;padding:9px;background:#007AFF;border:none;color:#FFFFFF;font-weight:700;" data-cfg-save="1">保存配置</button>
            <button class="btn-sm" style="flex:1;padding:9px;" data-cfg-test="1">测试副API</button>
          </div>
          <div style="margin-top:12px;padding-top:11px;border-top:1px solid #E5E5EA;">
            ${(() => {
              const missing = inspectOldSaveMissingFields();
              const isComplete = missing.length === 0;
              return `
                <div style="font-size:12.5px;font-weight:800;color:#111827;margin-bottom:4px;">旧档 MVU 变量无损补足</div>
                <div style="font-size:11px;color:${isComplete ? '#059669' : '#D97706'};font-weight:600;line-height:1.45;margin-bottom:8px;">
                  ${isComplete ? '✓ 当前存档的新版变量（主角、公众怀疑度、爱丽莎、夏美、个人警戒度）已完整。' : `检测到缺失字段：${esc(missing.join('、'))}`}
                </div>
                <div style="display:flex;gap:6px;margin-bottom:6px;">
                  <button class="btn-sm" style="flex:1;padding:7px;background:#EEF2FF;border-color:#C7D2FE;color:#4F46E5;" data-migrate-mvu="plain">无损补足缺失变量</button>
                  <button class="btn-sm" style="flex:1;padding:7px;background:#ECFDF5;border-color:#A7F3D0;color:#059669;" data-migrate-mvu="comp">补足并领老档补偿</button>
                </div>
                ${state.mvuMigrateStatus ? `<div style="font-size:11.5px;color:#059669;font-weight:600;line-height:1.45;padding:6px 8px;border-radius:8px;background:#ECFDF5;border:1px solid #A7F3D0;margin-bottom:6px;">${esc(state.mvuMigrateStatus)}</div>` : ''}`;
            })()}
          </div>
          <div style="margin-top:12px;padding-top:11px;border-top:1px solid #E5E5EA;">
            ${(() => {
              const oldSaves = listLocalPhoneSaves();
              if (!oldSaves.length) return '';
              return `
                <label class="field-label" style="margin-top:0;">从旧卡/旧存档恢复微信与微博记录</label>
                <div style="display:flex;gap:6px;margin-bottom:10px;">
                  <select id="cfg-migrate-save-select" class="text-input" style="flex:1;min-width:0;">
                    ${oldSaves.map(s => `<option value="${esc(s.saveId)}">${esc(s.saveId)}（微信${s.msgCount}条 / 微博${s.postCount}条）</option>`).join('')}
                  </select>
                  <button class="btn-sm" style="white-space:nowrap;" data-migrate-save="1">导入到当前档</button>
                </div>`;
            })()}
            <button class="btn-sm" style="width:100%;padding:9px;margin-bottom:8px;color:#059669;border-color:#A7F3D0;background:#ECFDF5;font-weight:700;" data-recover-lore-chats="1">📥 从当前世界书一键找回历史微信聊天记录</button>
            <button class="btn-sm" style="width:100%;padding:9px;color:#DC2626;border-color:#FECACA;background:#FEF2F2;font-weight:700;" data-reset-current-save="1">重置当前存档微信/微博并清理旧世界书私聊条目</button>
            <div style="margin-top:6px;font-size:11px;color:#6C6C70;line-height:1.45;">微信/微博已启用三重存档保护（酒馆聊天变量 + IndexedDB + 顶层缓存），重开卡自动恢复；历史世界书记录可用上方按钮随时找回。</div>
          </div>
          ${state.apiTestStatus ? `<div style="margin-top:8px;font-size:11.5px;color:#4F46E5;font-weight:700;">${esc(state.apiTestStatus)}</div>` : ''}
        </div>`;
    }

    const userIdSet = getTavernUserIdentity();
    const profSet = getProfileDataFromMvu();
    return `
      <div class="real-app-wrap">
        <div class="real-app-header">
          <div class="real-nav-left">
            <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
            <span class="real-nav-title">设置</span>
          </div>
        </div>
        <div class="real-app-scroll">
          <div class="ios-id-card">
            <div class="ios-id-ava">
              ${userIdSet.avatarUrl
                ? `<img src="${esc(userIdSet.avatarUrl)}" data-fb="${esc(userIdSet.fallbackAvatarUrl || '')}" data-fb-text="${esc((userIdSet.name || '我')[0])}" alt="${esc(userIdSet.name)}">`
                : esc((userIdSet.name || '我')[0])}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:16px;font-weight:800;color:#000000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(userIdSet.name || '主角')}</div>
              <div style="font-size:11.5px;color:#6C6C70;margin-top:2px;">桜川终端 ID · 催眠术 Lv.${profSet.level} · 云存档保护中</div>
            </div>
          </div>
          <div class="ios-seg">
            <button class="ios-seg-btn ${tab === 'appearance' ? 'active' : ''}" data-set-tab="appearance">外观与桌面</button>
            <button class="ios-seg-btn ${tab === 'stickers' ? 'active' : ''}" data-set-tab="stickers">表情包库</button>
            <button class="ios-seg-btn ${tab === 'api' ? 'active' : ''}" data-set-tab="api">API与数据</button>
          </div>
          ${panelHtml}
        </div>
      </div>
    `;
  }

  // ==================== 10. 窗口定位、拖拽、焦点夺回与主渲染 ====================
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  function reclaimInputFocus(force = false) {
    if (!uiMounted || !uiWin || !uiDoc || !state.isOpen) return;
    if (!focusShield.lockedInputId) return;
    const el = $id(focusShield.lockedInputId);
    if (!el || el.disabled) {
      releaseInputLock();
      return;
    }
    // 仅当焦点仍在当前浏览器标签页内（被父窗口抢走）或强制恢复时才夺回，绝不干扰用户切到其他桌面应用
    if (!force && typeof parentDoc.hasFocus === 'function' && !parentDoc.hasFocus()) return;
    if (uiDoc.activeElement === el && uiDoc.hasFocus && uiDoc.hasFocus()) return;
    try { uiWin.focus(); } catch {}
    try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
    try {
      if (typeof focusShield.selStart === 'number' && typeof el.setSelectionRange === 'function') {
        const len = String(el.value || '').length;
        el.setSelectionRange(Math.min(focusShield.selStart, len), Math.min(focusShield.selEnd ?? focusShield.selStart, len));
      }
    } catch {}
  }

  function scheduleFocusReclaim() {
    if (!focusShield.lockedInputId) return;
    if (focusShield.reclaimCount >= 6) return;
    focusShield.reclaimCount++;
    clearReclaimTimers();
    Promise.resolve().then(() => reclaimInputFocus(false));
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => reclaimInputFocus(false));
    }
    focusShield.reclaimTimers.push(setTimeout(() => reclaimInputFocus(false), 32));
    focusShield.reclaimTimers.push(setTimeout(() => reclaimInputFocus(false), 90));
  }

  function applyHostPos(w, h, xKey, yKey, defaultXFn, defaultYFn) {
    const vw = Math.max(320, Number(parentWin.innerWidth) || Number(parentDoc.documentElement?.clientWidth) || 390);
    const vh = Math.max(480, Number(parentWin.innerHeight) || Number(parentDoc.documentElement?.clientHeight) || 800);
    let x = state.pos[xKey];
    let y = state.pos[yKey];
    if (typeof x !== 'number' || !Number.isFinite(x)) x = defaultXFn(vw, w);
    if (typeof y !== 'number' || !Number.isFinite(y)) y = defaultYFn(vh, h);
    x = clamp(x, 6, Math.max(6, vw - w - 6));
    y = clamp(y, 6, Math.max(6, vh - h - 6));
    host.style.display = 'block';
    host.style.visibility = 'visible';
    host.style.opacity = '1';
    host.style.pointerEvents = 'auto';
    host.style.width = `${w}px`;
    host.style.height = `${h}px`;
    host.style.left = `${x}px`;
    host.style.top = `${y}px`;
  }

  function applyHostFrameLayout() {
    if (!uiMounted) return;
    const vw = parentWin.innerWidth || 390;
    const vh = parentWin.innerHeight || 800;
    if (!state.isOpen) {
      host.style.width = '220px';
      host.style.height = '60px';
      host.style.borderRadius = '999px';
      host.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.48)';
      const r = $id('st-fab-wrap')?.getBoundingClientRect();
      const w = r && r.width > 40 ? Math.ceil(r.width) : 136;
      const h = r && r.height > 24 ? Math.ceil(r.height) : 42;
      applyHostPos(w, h, 'fabX', 'fabY', (W, fw) => W - fw - 16, (H, fh) => H - fh - 88);
    } else if ((state.activeApp === 'gamehall' || state.activeApp === 'snowgate') && state.gamehallFullscreen) {
      const isDesktop = vw >= 700 && vh >= 520;
      const w = isDesktop ? Math.min(1180, Math.max(760, vw - 24)) : vw;
      const h = isDesktop ? Math.min(720, Math.max(500, vh - 24)) : vh;
      host.style.opacity = '1';
      host.style.pointerEvents = 'auto';
      host.style.borderRadius = isDesktop ? '18px' : '0px';
      host.style.background = 'transparent';
      host.style.boxShadow = isDesktop ? '0 24px 72px rgba(0, 0, 0, 0.78)' : 'none';
      host.style.width = `${w}px`;
      host.style.height = `${h}px`;
      host.style.left = `${isDesktop ? Math.round((vw - w) / 2) : 0}px`;
      host.style.top = `${isDesktop ? Math.round((vh - h) / 2) : 0}px`;
    } else {
      const w = Math.min(380, Math.max(286, vw - 12));
      const h = Math.min(744, Math.max(Math.min(420, Math.max(260, vh - 8)), vh - 18));
      host.style.borderRadius = '0px';
      host.style.background = 'transparent';
      host.style.boxShadow = 'none';
      applyHostPos(w, h, 'winX', 'winY', (W, pw) => Math.round((W - pw) / 2), (H, ph) => Math.round((H - ph) / 2));
    }
  }

  function makeDraggable(handleEl, xKey, yKey) {
    if (!handleEl) return;
    handleEl.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      if (e.target?.closest?.('button[data-toggle-phone], [data-toggle-island], .island-drawer')) return;
      e.preventDefault();
      releaseInputLock();
      const pid = e.pointerId;
      try { handleEl.setPointerCapture(pid); } catch {}
      const startSX = e.screenX;
      const startSY = e.screenY;
      const rect = host.getBoundingClientRect();
      const origLeft = rect.left;
      const origTop = rect.top;

      const onMove = ev => {
        if (ev.pointerId !== pid) return;
        const vw = parentWin.innerWidth || 390;
        const vh = parentWin.innerHeight || 800;
        const nx = clamp(origLeft + (ev.screenX - startSX), 6, Math.max(6, vw - rect.width - 6));
        const ny = clamp(origTop + (ev.screenY - startSY), 6, Math.max(6, vh - rect.height - 6));
        host.style.left = `${nx}px`;
        host.style.top = `${ny}px`;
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

  let peekAnimRaf = 0;
  let peekAudioCtx = null;

  // ==================== 私密窥视独立 App（已拆至 GitHub apps/peek.js 按需加载） ====================
  function parseLegwear(clothesText, underwearText) {
    if (EXT_APPS.peek?.parseLegwear) return EXT_APPS.peek.parseLegwear(clothesText, underwearText);
    const c = String(clothesText || '') + ' ' + String(underwearText || '');
    const dMatch = c.match(/(\d{1,2})\s*[dD]/);
    const denier = dMatch ? Number(dMatch[1]) : 0;
    let label = '光腿 / 常规';
    if (/渔网|网袜/.test(c)) label = '黑色渔网袜';
    else if (/马油|油亮|油光/.test(c)) label = /肉|肤/.test(c) ? '肤色马油袜' : '黑色马油袜';
    else if (/吊带/.test(c)) label = '黑色吊带袜';
    else if (/过膝|大腿袜|长筒袜/.test(c)) label = /白/.test(c) ? '白色过膝袜' : '过膝长筒袜';
    else if (/黑丝/.test(c)) label = denier ? `${denier}D 黑丝` : '黑色丝袜';
    else if (/白丝/.test(c)) label = denier ? `${denier}D 白丝` : '白色丝袜';
    else if (/肉丝|肤色/.test(c)) label = '肉色丝袜';
    return { id: 'fallback', label, name: label, d: denier, denier };
  }
  async function applyPeekWardrobeCustomization(charName, patch) {
    if (!EXT_APPS.peek) await ensureExternalApp('peek');
    return EXT_APPS.peek?.applyPeekWardrobeCustomization?.(charName, patch);
  }
  function renderPeekApp() {
    return EXT_APPS.peek ? EXT_APPS.peek.renderPeekApp() : renderExtAppLoading('peek', '私密窥视');
  }
  function bindGarmentMiniGame() {
    return EXT_APPS.peek?.bindGarmentMiniGame?.();
  }
  let _homeDragCleanup = null;
  let _cfgDebounceTimer = null;

  function saveConfigDebounced() {
    if (_cfgDebounceTimer) clearTimeout(_cfgDebounceTimer);
    _cfgDebounceTimer = setTimeout(() => {
      _cfgDebounceTimer = null;
      if (!cleanedUp) saveJSON(STORAGE_KEY_CFG, state.config);
    }, 350);
  }

  let _activeOverlay = null;

  function renderOverlayLayer(html, opts = {}) {
    const owner = opts.owner || state.activeApp || '';
    const bindFn = typeof opts.bindFn === 'function' ? opts.bindFn : null;
    if (!html) {
      clearOverlayLayer(owner);
      return false;
    }
    _activeOverlay = { owner, html: String(html), bindFn };
    const slot = $id('st-phone-overlay-root');
    if (!slot || !uiMounted || !state.isOpen) return false;
    slot.innerHTML = _activeOverlay.html;
    if (bindFn) {
      try { bindFn(slot); } catch (e) { console.warn('[st-phone] overlay bindFn error:', e); }
    }
    return true;
  }

  function clearOverlayLayer(owner = null) {
    if (owner && _activeOverlay && _activeOverlay.owner && _activeOverlay.owner !== owner) {
      return false;
    }
    _activeOverlay = null;
    const slot = $id('st-phone-overlay-root');
    if (slot) slot.innerHTML = '';
    return true;
  }

  function notifyExtAppUnmount(appName) {
    if (!appName) return;
    clearOverlayLayer(appName);
    try { EXT_APPS[appName]?.onUnmount?.(); } catch {}
    if (appName === 'peek' && peekAnimRaf) {
      try { cancelAnimationFrame(peekAnimRaf); } catch {}
      peekAnimRaf = 0;
    }
  }

  function cleanupAllExtApps() {
    clearOverlayLayer();
    Object.values(EXT_APPS).forEach(mod => {
      if (!mod) return;
      if (typeof mod.cleanup === 'function') {
        try { mod.cleanup(); } catch {}
      } else if (typeof mod.onUnmount === 'function') {
        try { mod.onUnmount(); } catch {}
      }
    });
  }

  function patchAppBody(appName, html) {
    if (!uiMounted || !rootEl || !uiDoc || !state.isOpen || state.activeApp !== appName) {
      render();
      return false;
    }
    const sb = $q('.screen-body');
    if (!sb) { render(); return false; }
    const sTop = {
      sgScroll: sb.querySelector('.sg-scroll')?.scrollTop || 0,
      sgExploreSide: sb.querySelector('.sg-explore-side')?.scrollTop || 0,
      sgModal: sb.querySelector('.sg-modal')?.scrollTop || 0,
      sgLogBox: sb.querySelector('.sg-log-box')?.scrollTop || 0,
      realScroll: sb.querySelector('.real-app-scroll')?.scrollTop || 0,
      vcLoreList: sb.querySelector('.vc-lore-list')?.scrollTop || 0,
      ghScroll: sb.querySelector('.gh-scroll')?.scrollTop || 0,
      wwSeats: sb.querySelector('.ww-seats-scroll')?.scrollTop || 0,
    };
    sb.innerHTML = html;
    const n1 = sb.querySelector('.sg-scroll'); if (n1 && sTop.sgScroll > 0) n1.scrollTop = sTop.sgScroll;
    const n2 = sb.querySelector('.sg-explore-side'); if (n2 && sTop.sgExploreSide > 0) n2.scrollTop = sTop.sgExploreSide;
    const n3 = sb.querySelector('.sg-modal'); if (n3 && sTop.sgModal > 0) n3.scrollTop = sTop.sgModal;
    const n4 = sb.querySelector('.sg-log-box'); if (n4 && sTop.sgLogBox > 0) n4.scrollTop = sTop.sgLogBox;
    const n5 = sb.querySelector('.real-app-scroll'); if (n5 && sTop.realScroll > 0) n5.scrollTop = sTop.realScroll;
    const n6 = sb.querySelector('.vc-lore-list'); if (n6 && sTop.vcLoreList > 0) n6.scrollTop = sTop.vcLoreList;
    const n7 = sb.querySelector('.gh-scroll'); if (n7 && sTop.ghScroll > 0) n7.scrollTop = sTop.ghScroll;
    const n8 = sb.querySelector('.ww-seats-scroll'); if (n8 && sTop.wwSeats > 0) n8.scrollTop = sTop.wwSeats;
    if (EXT_APPS[appName]?.bindEvents) EXT_APPS[appName].bindEvents(rootEl);
    return true;
  }

  function render() {
    if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; }
    if (typeof _homeDragCleanup === 'function') {
      try { _homeDragCleanup(); } catch {}
      _homeDragCleanup = null;
    }
    if (!uiMounted || !rootEl || !uiDoc) return;

    // 若用户正在用中文/日文输入法拼字（IME 组合阶段），延后重绘，绝不打断候选词框
    if (focusShield.isComposing) {
      focusShield.pendingRenderAfterIme = true;
      return;
    }

    // 重绘前记录当前激活或锁定的输入框状态，便于重绘后无损恢复焦点与光标
    const activeEl = uiDoc.activeElement;
    if (isTextField(activeEl)) snapshotSelection(activeEl);
    const restoreId = focusShield.lockedInputId || (isTextField(activeEl) && activeEl.id ? activeEl.id : null);
    const restoreStart = focusShield.selStart;
    const restoreEnd = focusShield.selEnd;

    const parsed = parseGameTime();
    if (!state.isOpen) {
      releaseInputLock();
      const totalUnread = getTotalUnreadCount();
      rootEl.innerHTML = `
        <div id="st-fab-wrap" class="fab-wrap">
          <div id="st-fab-drag" class="fab-drag-handle" title="按住此处拖动按钮">⋮⋮</div>
          <button id="st-fab-open" class="fab-open-btn" data-toggle-phone="1" title="${totalUnread > 0 ? `有 ${totalUnread} 条未读微信消息` : '点击展开手机'}">
            ${ICONS.phoneFab}
            <span>${esc(parsed.timeStr)}</span>
            ${totalUnread > 0 ? `<span class="fab-unread-badge">${totalUnread > 99 ? '99+' : totalUnread}</span>` : '<span class="fab-dot"></span>'}
          </button>
        </div>`;
      applyHostFrameLayout();
      makeDraggable($id('st-fab-drag'), 'fabX', 'fabY');
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => { if (!cleanedUp && !state.isOpen && uiMounted) applyHostFrameLayout(); });
      }
      return;
    }

    let bodyHtml = '';
    switch (state.activeApp) {
      case 'calendar': bodyHtml = renderCalendar(parsed); break;
      case 'profile': bodyHtml = renderProfile(parsed); break;
      case 'quests': bodyHtml = renderQuests(parsed); break;
      case 'wish': bodyHtml = renderWish(); break;
      case 'jobs': bodyHtml = renderJobs(); break;
      case 'gamehall': bodyHtml = renderGameHall(); break;
      case 'snowgate': bodyHtml = renderSnowgate(); break;
      case 'darknet': bodyHtml = renderDarknet(); break;
      case 'peek': bodyHtml = renderPeekApp(); break;
      case 'snoop': bodyHtml = renderSnoopApp(); break;
      case 'characters': bodyHtml = renderCharacters(); break;
      case 'timetable': bodyHtml = renderTimetable(parsed); break;
      case 'map': bodyHtml = renderMap(); break;
      case 'chat': bodyHtml = renderChat(); break;
      case 'weibo': bodyHtml = renderWeibo(); break;
      case 'visitor': bodyHtml = renderVisitor(); break;
      case 'settings': bodyHtml = renderSettings(); break;
      default: bodyHtml = renderHome(parsed);
    }

    const isHome = state.activeApp === 'home';
    const isWechat = state.activeApp === 'chat';
    const isWeibo = state.activeApp === 'weibo';
    const isProfile = state.activeApp === 'profile';
    const isJobs = state.activeApp === 'jobs';
    const isGameHall = state.activeApp === 'gamehall';
    const isSnowgate = state.activeApp === 'snowgate';
    const isDarknet = state.activeApp === 'darknet';
    const isWish = state.activeApp === 'wish';
    const isQuests = state.activeApp === 'quests' || state.activeApp === 'snoop';
    const isChars = state.activeApp === 'characters' || state.activeApp === 'peek';
    const isRealLight = state.activeApp === 'settings' || state.activeApp === 'calendar' || state.activeApp === 'timetable' || state.activeApp === 'map' || state.activeApp === 'visitor';
    const pfThemeNow = (state.config.profileTheme === 'neon' || state.config.profileTheme === 'journal') ? state.config.profileTheme : 'glass';
    const pfScreenCls = pfThemeNow === 'neon' ? 'quests-modern-mode' : pfThemeNow === 'journal' ? 'profile-cel-mode' : 'profile-glass-mode';

    const prevScreen = $id('st-android-screen');
    const prevApp = prevScreen?.dataset?.app || '';
    const prevWbTab = prevScreen?.dataset?.wbTab || '';
    const prevVisView = prevScreen?.dataset?.visView || '';
    const curVisView = state.visitorCreator?.open ? 'creator' : 'list';
    const prevChatId = prevScreen?.dataset?.chatId || '';
    const prevMsgCount = Number(prevScreen?.dataset?.msgCount || -1);
    const curChatSess = state.activeChatId ? state.chatData.contacts.find(c => c.id === state.activeChatId) : null;
    const curMsgCount = curChatSess ? curChatSess.messages.length : -1;
    const prevScroll = {
      screenBody: $q('.screen-body')?.scrollTop || 0,
      wbFeed: $q('.wb-feed')?.scrollTop || 0,
      wxScroll: $q('.wx-scroll')?.scrollTop || 0,
      wxScrollGray: $q('.wx-scroll-gray')?.scrollTop || 0,
      pyqScroll: $q('.pyq-scroll')?.scrollTop || 0,
      wxMsgArea: $id('st-wx-msg-area')?.scrollTop || 0,
      pfScroll: $q('.pf-scroll')?.scrollTop || 0,
      jbScroll: $q('.jb-scroll')?.scrollTop || 0,
      dnScroll: $q('.dn-scroll')?.scrollTop || 0,
      wishScroll: $q('.wish-scroll')?.scrollTop || 0,
      sqScroll: $q('.sq-scroll')?.scrollTop || 0,
      chScroll: $q('.ch-scroll')?.scrollTop || 0,
      snScroll: $q('.sn-scroll')?.scrollTop || 0,
      pkScroll: $q('.pk-scroll')?.scrollTop || 0,
      pkStripScroll: $q('.pk-char-strip')?.scrollLeft || 0,
      realScroll: $q('.real-app-scroll')?.scrollTop || 0,
      vcLoreList: $q('.vc-lore-list')?.scrollTop || 0,
      sgScroll: $q('.sg-scroll')?.scrollTop || 0,
      sgExploreSide: $q('.sg-explore-side')?.scrollTop || 0,
      sgModal: $q('.sg-modal')?.scrollTop || 0,
      sgLogBox: $q('.sg-log-box')?.scrollTop || 0,
    };

    const screenCls = isWechat ? 'light-mode' : isWeibo ? 'weibo-light' : isProfile ? pfScreenCls : isChars ? 'char-light-mode' : isRealLight ? 'real-light-app' : isJobs ? 'jobs-modern-mode' : isGameHall ? 'gamehall-modern-mode' : isSnowgate ? 'snowgate-modern-mode' : isDarknet ? 'darknet-modern-mode' : isWish ? 'wish-modern-mode' : isQuests ? 'quests-modern-mode' : '';
    const bodyCls = isHome ? 'home-mode' : 'full-app-mode';
    const homeFestObj = isHome && state.config.festivalWallpaper !== false
      ? getFestivalThemeForDate(parsed.year, parsed.month, parsed.day)
      : null;
    const homeFestBgHtml = homeFestObj ? buildFestivalBgHtml(homeFestObj) : '';

    const totalUnreadNow = getTotalUnreadCount();
    const pubSuspNow = Math.max(0, Math.min(100, Number(state.statData?.世界?.公众怀疑度) || 0));
    const profQuick = getProfileDataFromMvu();
    const diDotCls = pubSuspNow >= 60 ? 'danger' : pubSuspNow >= 25 ? 'warn' : '';
    const diRightHtml = totalUnreadNow > 0
      ? `<span class="di-dot" style="background:#2ce075;box-shadow:0 0 6px #2ce075;"></span><span class="di-mini-txt">${totalUnreadNow}</span>`
      : pubSuspNow >= 20
        ? `<span class="di-dot ${diDotCls}"></span><span class="di-mini-txt">${pubSuspNow}%</span>`
        : `<span class="di-dot"></span>`;

    const islandWeather = String(state.statData?.世界?.当前天气 || '').trim();
    const islandRumors = Array.isArray(state.statData?.世界?.校园传闻)
      ? state.statData.世界.校园传闻.map(x => String(x || '').trim()).filter(Boolean)
      : [];
    const islandDrawerHtml = state.islandExpanded ? `
      <div class="island-drawer">
        <div class="di-row">
          <div style="min-width:0;">
            <div style="font-size:10px;color:#94a3b8;font-weight:700;">📍 当前位置 · Lv.${profQuick.level}${islandWeather ? ` · 🌤️ ${esc(islandWeather)}` : ''}</div>
            <div style="font-size:12.5px;font-weight:800;color:#fff;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(state.statData?.世界?.当前地点 || '樱川高等学校')}</div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0;">
            ${totalUnreadNow > 0 ? `<button type="button" class="di-chip wx" data-open-app="chat">微信 ${totalUnreadNow} 未读</button>` : ''}
            <button type="button" class="di-chip" data-toggle-island="1">收起</button>
          </div>
        </div>
        <div style="margin-top:9px;display:flex;justify-content:space-between;font-size:10.5px;color:#cbd5e1;">
          <span>👁️ 公众怀疑度：${pubSuspNow}/100</span>
          <span>💴 ¥${pfFmt(profQuick.yen)} ｜ ✦${pfFmt(profQuick.tokens)}</span>
        </div>
        <div class="di-bar-bg"><div class="di-bar-fill" style="width:${pubSuspNow}%;"></div></div>
        ${islandRumors.length ? `<div style="margin-top:7px;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,0.08);font-size:10px;color:#fde68a;line-height:1.4;">💬 校园传闻：${esc(islandRumors[islandRumors.length - 1])}</div>` : ''}
      </div>` : '';

    const isGameHallFs = (isGameHall || isSnowgate) && Boolean(state.gamehallFullscreen);
    const _fsVw = parentWin.innerWidth || 390;
    const _fsVh = parentWin.innerHeight || 800;
    const isMobileRotatedFs = isGameHallFs && _fsVw < 700 && _fsVh > _fsVw;
    const shrineIntroHtml = renderShrineIntroOverlayHtml();
    rootEl.innerHTML = `
      <div class="phone-shell-stage${isGameHallFs ? ' gh-fs-mode' : ''}${isMobileRotatedFs ? ' sg-mobile-rotated' : ''}">
        <div id="st-phone-win" class="phone-window">
          <div class="phone-earpiece"></div>
          <div class="hw-btn mute"></div>
          <div class="hw-btn vol-up"></div>
          <div class="hw-btn vol-dn"></div>
          <div class="hw-btn power"></div>
          <div id="st-android-screen" class="android-screen ${screenCls}" data-app="${esc(state.activeApp)}" data-wb-tab="${esc(state.weiboBottomTab + '_' + state.weiboTab)}" data-vis-view="${esc(curVisView)}" data-chat-id="${esc(state.activeChatId || '')}" data-msg-count="${curMsgCount}">
            ${homeFestBgHtml}
            <div id="st-sys-bar" class="sys-bar" title="按住顶栏可拖动手机，点中间灵动岛查看实时状态">
              <span class="sys-time-lbl">${esc(parsed.timeStr)}</span>
              <div class="sys-camera-pill" data-toggle-island="1" title="点击展开/收起灵动岛状态胶囊">
                <span class="di-lens"></span>
                <span class="di-live-dots">${diRightHtml}</span>
              </div>
              <div class="sys-icons">
                ${ICONS.signal}
                ${ICONS.wifi}
                ${ICONS.battery}
                <button class="close-phone-btn" data-toggle-phone="1" title="收起手机">✕</button>
              </div>
            </div>
            ${islandDrawerHtml}
            <div class="screen-body ${bodyCls}">${bodyHtml}</div>
            <div class="gesture-bar" data-open-app="home" title="点击底部手势条返回主屏幕"><div class="gesture-pill"></div></div>
            <div id="st-phone-overlay-root" class="phone-overlay-root"></div>
            ${shrineIntroHtml}
          </div>
        </div>
      </div>
    `;

    const screenEl = $id('st-android-screen');
    if (isHome) applyHomeWallpaper(screenEl, parsed);
    applyHostFrameLayout();
    if (!isGameHallFs) makeDraggable($id('st-sys-bar'), 'winX', 'winY');

    if (prevApp === state.activeApp) {
      const sb = $q('.screen-body');
      if (sb && prevScroll.screenBody > 0) sb.scrollTop = prevScroll.screenBody;
      const wxf = $q('.wx-scroll');
      if (wxf && prevScroll.wxScroll > 0) wxf.scrollTop = prevScroll.wxScroll;
      const wxg = $q('.wx-scroll-gray');
      if (wxg && prevScroll.wxScrollGray > 0) wxg.scrollTop = prevScroll.wxScrollGray;
      const pyqs = $q('.pyq-scroll');
      if (pyqs && prevScroll.pyqScroll > 0) pyqs.scrollTop = prevScroll.pyqScroll;
      const pfs = $q('.pf-scroll');
      if (pfs && prevScroll.pfScroll > 0) pfs.scrollTop = prevScroll.pfScroll;
      const jbs = $q('.jb-scroll');
      if (jbs && prevScroll.jbScroll > 0) jbs.scrollTop = prevScroll.jbScroll;
      const dns = $q('.dn-scroll');
      if (dns && prevScroll.dnScroll > 0) dns.scrollTop = prevScroll.dnScroll;
      const wsh = $q('.wish-scroll');
      if (wsh && prevScroll.wishScroll > 0) wsh.scrollTop = prevScroll.wishScroll;
      const sqs = $q('.sq-scroll');
      if (sqs && prevScroll.sqScroll > 0) sqs.scrollTop = prevScroll.sqScroll;
      const chs = $q('.ch-scroll');
      if (chs && prevScroll.chScroll > 0) chs.scrollTop = prevScroll.chScroll;
      const sns = $q('.sn-scroll');
      if (sns && prevScroll.snScroll > 0) sns.scrollTop = prevScroll.snScroll;
      const pks = $q('.pk-scroll');
      if (pks && prevScroll.pkScroll > 0) pks.scrollTop = prevScroll.pkScroll;
      const pkStrip = $q('.pk-char-strip');
      if (pkStrip) {
        if (prevScroll.pkStripScroll > 0) {
          pkStrip.scrollLeft = prevScroll.pkStripScroll;
        } else {
          const actPill = pkStrip.querySelector('.pk-char-pill.active');
          if (actPill && typeof actPill.scrollIntoView === 'function') {
            actPill.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
          }
        }
      }
      const ras = $q('.real-app-scroll');
      if (ras && prevScroll.realScroll > 0 && (state.activeApp !== 'visitor' || prevVisView === curVisView)) {
        ras.scrollTop = prevScroll.realScroll;
      }
      const vcl = $q('.vc-lore-list');
      if (vcl && prevScroll.vcLoreList > 0) vcl.scrollTop = prevScroll.vcLoreList;
      const sgs = $q('.sg-scroll');
      if (sgs && prevScroll.sgScroll > 0) sgs.scrollTop = prevScroll.sgScroll;
      const sges = $q('.sg-explore-side');
      if (sges && prevScroll.sgExploreSide > 0) sges.scrollTop = prevScroll.sgExploreSide;
      const sgm = $q('.sg-modal');
      if (sgm && prevScroll.sgModal > 0) sgm.scrollTop = prevScroll.sgModal;
      const sgl = $q('.sg-log-box');
      if (sgl && prevScroll.sgLogBox > 0) sgl.scrollTop = prevScroll.sgLogBox;
      if (prevWbTab === `${state.weiboBottomTab}_${state.weiboTab}`) {
        const wbf = $q('.wb-feed');
        if (wbf && prevScroll.wbFeed > 0) wbf.scrollTop = prevScroll.wbFeed;
      }
    }

    bindDynamicInputs(curChatSess, prevChatId, prevMsgCount, curMsgCount, prevScroll);
    if (EXT_APPS[state.activeApp]?.bindEvents) {
      EXT_APPS[state.activeApp].bindEvents(rootEl);
    } else if (state.activeApp === 'chat' && state.chatTab === 'moments' && !state.activeChatId && !state.chatModal && !state.stickerStoreOpen && EXT_APPS.moments?.bindEvents) {
      EXT_APPS.moments.bindEvents(rootEl);
    } else if (state.activeApp === 'peek') {
      bindGarmentMiniGame();
    }
    bindMapInteractions();
    if (isWish && state.wishOverlay === 'meteor') startWishMeteorCanvas();

    // 若存在归属当前 App 的独立持久浮层，重绘后自动无损复原
    if (_activeOverlay && (!_activeOverlay.owner || _activeOverlay.owner === state.activeApp)) {
      const ovSlot = $id('st-phone-overlay-root');
      if (ovSlot && !ovSlot.innerHTML && _activeOverlay.html) {
        ovSlot.innerHTML = _activeOverlay.html;
        if (typeof _activeOverlay.bindFn === 'function') {
          try { _activeOverlay.bindFn(ovSlot); } catch {}
        }
      }
    } else if (_activeOverlay && _activeOverlay.owner && _activeOverlay.owner !== state.activeApp) {
      _activeOverlay = null;
    }

    // 重绘后若原输入框仍存在于当前页面，自动无损恢复焦点与光标位置
    if (restoreId) {
      const restoredEl = $id(restoreId);
      if (restoredEl && !restoredEl.disabled) {
        focusShield.lockedInputId = restoreId;
        focusShield.selStart = restoreStart;
        focusShield.selEnd = restoreEnd;
        reclaimInputFocus(true);
      } else {
        releaseInputLock();
      }
    }
  }

  function bindDynamicInputs(curChatSess, prevChatId, prevMsgCount, curMsgCount, prevScroll) {
    const wbCmtInput = $id('st-wb-cmt-input');
    if (wbCmtInput) {
      wbCmtInput.addEventListener('input', ev => { state.weiboCommentDraft = ev.target.value; });
      if (state.weiboCommentJustOpened) {
        state.weiboCommentJustOpened = false;
        focusShield.lockedInputId = 'st-wb-cmt-input';
        focusShield.reclaimCount = 0;
        reclaimInputFocus(true);
      }
      wbCmtInput.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' && !focusShield.isComposing) {
          ev.preventDefault();
          $q('[data-wb-cmt-send]')?.click();
        }
      });
    }

    const modelSel = $id('cfg-model-select');
    if (modelSel) {
      modelSel.addEventListener('change', () => {
        if (!modelSel.value) return;
        const modelInp = $id('cfg-model');
        if (modelInp) modelInp.value = modelSel.value;
        state.config.model = modelSel.value;
      });
    }
    const forumModelSel = $id('cfg-forum-model-select');
    if (forumModelSel) {
      forumModelSel.addEventListener('change', () => {
        if (!forumModelSel.value) return;
        const inp = $id('cfg-forum-model');
        if (inp) inp.value = forumModelSel.value;
        state.config.forumModel = forumModelSel.value;
        saveJSON(STORAGE_KEY_CFG, state.config);
      });
    }
    const questModelSel = $id('cfg-quest-model-select');
    if (questModelSel) {
      questModelSel.addEventListener('change', () => {
        if (!questModelSel.value) return;
        const inp = $id('cfg-quest-model');
        if (inp) inp.value = questModelSel.value;
        state.config.questModel = questModelSel.value;
        state.config.genModel = questModelSel.value;
        saveJSON(STORAGE_KEY_CFG, state.config);
      });
    }

    const wxMsgArea = $id('st-wx-msg-area');
    if (wxMsgArea) {
      if (curChatSess?.chatBg) {
        const applyBg = bgUrl => {
          if (!bgUrl || !wxMsgArea.isConnected) return;
          wxMsgArea.style.backgroundImage = `url('${bgUrl.replace(/'/g, "\\'")}')`;
          wxMsgArea.style.backgroundSize = 'cover';
          wxMsgArea.style.backgroundPosition = 'center';
        };
        if (String(curChatSess.chatBg).startsWith('idb://')) {
          resolveChatBgUrl(curChatSess.chatBg).then(applyBg).catch(() => {});
        } else {
          applyBg(curChatSess.chatBg);
        }
      }
      if (prevChatId === (state.activeChatId || '') && curMsgCount <= prevMsgCount && !state.chatSending) {
        wxMsgArea.scrollTop = prevScroll.wxMsgArea;
      } else {
        wxMsgArea.scrollTop = wxMsgArea.scrollHeight;
      }
    }

    ['wx-ava-file', 'wx-my-ava-file'].forEach(fid => {
      const el = $id(fid);
      if (!el) return;
      el.addEventListener('change', async ev => {
        const file = ev.target.files?.[0];
        const person = el.dataset.avaTarget;
        if (!file || !person) return;
        try {
          setCustomAvatar(person, await compressImageFile(file, 160, 0.85));
          syncChatBubbleAvatars();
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
        const sess = state.chatData.contacts.find(c => c.id === wxBgFile.dataset.bgSession);
        if (!file || !sess) return;
        try {
          const dataUrl = await compressImageFile(file, 640, 0.8);
          const bgKey = `chatbg::${state.currentSaveKey || 'default'}::${sess.id}`;
          try {
            await idbSet(bgKey, dataUrl);
            _chatBgMemoryCache.set(bgKey, dataUrl);
            sess.chatBg = 'idb://' + bgKey;
          } catch {
            sess.chatBg = dataUrl;
          }
          saveChatData();
          render();
        } catch (err) {
          uiAlert('聊天背景上传失败：' + err.message);
        }
      });
    }

    // 主页图标与底部常用栏跨区拖拽排序/替换
    const appGrid = $id('st-app-grid');
    const homeDock = $id('st-home-dock');
    if (appGrid || homeDock) {
      const homeTiles = [
        ...(appGrid ? Array.from(appGrid.querySelectorAll('.app-tile[data-app-id]')) : []),
        ...(homeDock ? Array.from(homeDock.querySelectorAll('.app-tile[data-app-id]')) : []),
      ];
      let dragAppId = null;
      let overAppId = null;
      homeTiles.forEach(tile => {
        tile.addEventListener('pointerdown', e => {
          if (e.button && e.button !== 0) return;
          const startX = e.clientX;
          const startY = e.clientY;
          const pid = e.pointerId;
          const srcId = tile.dataset.appId;
          let dragging = false;
          let ghostEl = null;

          const removeGhost = () => {
            if (ghostEl && ghostEl.parentNode) ghostEl.parentNode.removeChild(ghostEl);
            ghostEl = null;
          };

          const onMove = ev => {
            if (ev.pointerId !== pid) return;
            if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
              dragging = true;
              dragAppId = srcId;
              tile.classList.add('dragging');
              if (homeDock) homeDock.classList.add('dock-active-zone');
              const iconNode = tile.querySelector('.app-icon');
              if (iconNode) {
                ghostEl = iconNode.cloneNode(true);
                ghostEl.classList.add('app-drag-ghost');
                ghostEl.style.left = ev.clientX + 'px';
                ghostEl.style.top = ev.clientY + 'px';
                uiDoc.body.appendChild(ghostEl);
              }
            }
            if (!dragging) return;
            if (ghostEl) {
              ghostEl.style.left = ev.clientX + 'px';
              ghostEl.style.top = ev.clientY + 'px';
            }
            homeTiles.forEach(t => t.classList.remove('drop-target'));
            const hit = uiDoc.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.app-tile[data-app-id]');
            if (hit && hit.dataset.appId !== srcId) {
              overAppId = hit.dataset.appId;
              hit.classList.add('drop-target');
            } else {
              overAppId = null;
            }
          };

          const detachDrag = () => {
            uiWin.removeEventListener('pointermove', onMove, true);
            uiWin.removeEventListener('pointerup', onUp, true);
            uiWin.removeEventListener('pointercancel', onUp, true);
            tile.classList.remove('dragging');
            if (homeDock) homeDock.classList.remove('dock-active-zone');
            homeTiles.forEach(t => t.classList.remove('drop-target'));
            removeGhost();
            if (_homeDragCleanup === detachDrag) _homeDragCleanup = null;
          };

          const onUp = ev => {
            if (ev.pointerId !== pid) return;
            detachDrag();

            if (dragging) {
              tile.dataset.justDragged = '1';
              setTimeout(() => { delete tile.dataset.justDragged; }, 140);
              if (dragAppId && overAppId && dragAppId !== overAppId) {
                const { gridOrder, dockOrder } = getNormalizedHomeLayout();
                const g1 = gridOrder.indexOf(dragAppId);
                const g2 = gridOrder.indexOf(overAppId);
                const d1 = dockOrder.indexOf(dragAppId);
                const d2 = dockOrder.indexOf(overAppId);
                let changed = false;
                if (g1 !== -1 && g2 !== -1) {
                  [gridOrder[g1], gridOrder[g2]] = [gridOrder[g2], gridOrder[g1]];
                  changed = true;
                } else if (d1 !== -1 && d2 !== -1) {
                  [dockOrder[d1], dockOrder[d2]] = [dockOrder[d2], dockOrder[d1]];
                  changed = true;
                } else if (g1 !== -1 && d2 !== -1) {
                  gridOrder[g1] = overAppId;
                  dockOrder[d2] = dragAppId;
                  changed = true;
                } else if (d1 !== -1 && g2 !== -1) {
                  dockOrder[d1] = overAppId;
                  gridOrder[g2] = dragAppId;
                  changed = true;
                }
                if (changed) {
                  state.config.dockOrder = dockOrder;
                  state.config.appOrder = [...gridOrder, ...dockOrder];
                  saveJSON(STORAGE_KEY_CFG, state.config);
                  render();
                }
              }
            }
            dragAppId = null;
            overAppId = null;
          };

          _homeDragCleanup = detachDrag;
          uiWin.addEventListener('pointermove', onMove, true);
          uiWin.addEventListener('pointerup', onUp, true);
          uiWin.addEventListener('pointercancel', onUp, true);
        });
      });
    }

    const wxInput = $id('st-chat-input');
    if (wxInput) {
      wxInput.addEventListener('input', e => { state.chatDraft = e.target.value; });
      wxInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey && !focusShield.isComposing && !state.chatSending) {
          e.preventDefault();
          const txt = wxInput.value.trim();
          if (txt && state.activeChatId) {
            state.chatDraft = '';
            queueChatMessage(state.activeChatId, txt);
          }
        }
      });
    }

    const bindVal = (id, cb) => {
      const el = $id(id);
      if (el) el.addEventListener('input', e => cb(e.target.value));
    };
    bindVal('st-new-friend-name', v => { state.newFriendName = v; });
    bindVal('st-new-friend-bio', v => { state.newFriendBio = v; });
    bindVal('st-new-group-name', v => { state.newGroupName = v; });
    bindVal('st-wb-draft', v => { state.weiboDraft = v; });
    bindVal('cfg-url', v => { state.config.apiBaseUrl = v; });
    bindVal('cfg-key', v => { state.config.apiKey = v; });
    bindVal('cfg-model', v => { state.config.model = v; });
    bindVal('cfg-forum-model', v => { state.config.forumModel = v; });
    bindVal('cfg-quest-model', v => { state.config.questModel = v; state.config.genModel = v; });
    bindVal('cfg-floors', v => { state.config.contextFloors = Number(v) || 10; });
    bindVal('cfg-strip-tags', v => { state.config.stripTags = v; });
    bindVal('cfg-entry', v => { state.config.lorebookEntryName = v; });
    bindVal('cfg-acu-entry', v => { state.config.acuIndexEntryName = v; });
    bindVal('cfg-acu-count', v => { state.config.acuIndexCount = Math.max(0, Math.min(10, Number(v) || 0)); });
    bindVal('cfg-custom-sys', v => { state.config.customSystemPrompt = v; });
    bindVal('st-pf-token-inp', v => { state.tokenCustomDraft = v; });
    bindVal('st-wx-single-prompt', v => { state.config.wxSinglePrompt = v; saveConfigDebounced(); });
    bindVal('st-wx-group-prompt', v => { state.config.wxGroupPrompt = v; saveConfigDebounced(); });
    bindVal('st-wx-moments-prompt', v => { state.config.wxMomentsPrompt = v; saveConfigDebounced(); });
    ['cfg-pro-floors', 'wx-pro-floors'].forEach(id => bindVal(id, v => {
      const n = Math.max(1, Math.min(30, Number(v) || 1));
      state.config.proactiveFloorInterval = n;
      saveConfigDebounced();
    }));
    ['cfg-pro-hours', 'wx-pro-hours'].forEach(id => bindVal(id, v => {
      const n = Math.max(1, Math.min(72, Number(v) || 1));
      state.config.proactiveHourInterval = n;
      saveConfigDebounced();
    }));

    [['cfg-acu-subapi', 'acuUseSubApiIndex'], ['cfg-autosave', 'autoSaveLorebook'], ['cfg-toolcall', 'useToolCalling'], ['cfg-use-preset', 'useTavernPreset']].forEach(([id, key]) => {
      const el = $id(id);
      if (el) el.addEventListener('change', e => { state.config[key] = Boolean(e.target.checked); });
    });

    // 微信搜索框：局部更新列表容器，绝不销毁输入框、绝不打断 IME 拼音候选词
    const wxSearch = $id('st-wx-search');
    if (wxSearch) {
      const updateWxList = val => {
        state.chatSearch = val;
        const listEl = $id('st-wx-list-body');
        if (listEl) listEl.innerHTML = buildWxListInnerHtml();
      };
      wxSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        updateWxList(e.target.value);
      });
      wxSearch.addEventListener('compositionend', e => updateWxList(e.target.value));
    }

    // 微信表情商店搜索框：局部更新套系列表，不打断 IME
    const wxStoreSearch = $id('st-wx-store-search');
    if (wxStoreSearch) {
      const updateStoreList = val => {
        state.stickerStoreSearch = val;
        const listEl = $id('st-wx-store-list-body');
        if (listEl) listEl.innerHTML = buildWxStickerStoreListHtml();
      };
      wxStoreSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        updateStoreList(e.target.value);
      });
      wxStoreSearch.addEventListener('compositionend', e => updateStoreList(e.target.value));
    }

    // 微博搜索框：局部更新信息流容器，绝不销毁输入框、绝不打断 IME 拼音候选词
    const wbSearch = $id('st-wb-search');
    if (wbSearch) {
      const updateWbList = val => {
        state.weiboSearch = val;
        const feedEl = $id('st-wb-feed-body');
        if (feedEl) feedEl.innerHTML = buildWeiboFeedInnerHtml();
      };
      wbSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        updateWbList(e.target.value);
      });
      wbSearch.addEventListener('compositionend', e => updateWbList(e.target.value));
    }

    const wpFile = $id('cfg-wp-file');
    if (wpFile) {
      wpFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          state.config.customWallpaper = await compressImageFile(file, 720, 0.82);
          saveJSON(STORAGE_KEY_CFG, state.config);
          render();
        } catch (err) {
          uiAlert('壁纸上传失败：' + err.message);
        }
      });
    }

    bindVal('stk-note-input', v => { state.stickerPendingNote = v; });
    const stkFile = $id('stk-file-input');
    if (stkFile) {
      stkFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const curNote = $id('stk-note-input')?.value;
        if (curNote !== undefined) state.stickerPendingNote = curNote;
        try {
          state.stickerPendingDataUrl = await compressImageFile(file, 240, 0.86, { preserveGif: true, preserveAlpha: true });
          const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
          state.apiTestStatus = isGif
            ? '✓ 已载入 GIF 动态表情，请填写备注后点击「添加到表情包库」'
            : '✓ 已选好本地图片，请填写备注后点击「添加到表情包库」';
          render();
        } catch (err) {
          uiAlert('表情图片读取失败：' + err.message);
        }
      });
    }
  }

  // ==================== 11. iframe 内部事件监听与 PC 焦点护盾绑定 ====================
  function bindUiDocumentEvents() {
    // 1) IME 组合输入保护
    uiDoc.addEventListener('compositionstart', () => {
      focusShield.isComposing = true;
    }, true);

    uiDoc.addEventListener('compositionend', e => {
      focusShield.isComposing = false;
      if (isTextField(e.target)) snapshotSelection(e.target);
      if (focusShield.pendingRenderAfterIme) {
        focusShield.pendingRenderAfterIme = false;
        render();
      }
    }, true);

    // 2) 全阶段焦点锁定：pointerdown / mousedown / mouseup / focusin / input / keyup
    const lockFromEvent = (e, shouldReclaim) => {
      const raw = e.target;
      const el = raw && raw.nodeType === 1 ? raw : raw?.parentElement;
      if (!el) return;
      const field = isTextField(el) ? el : el.closest?.('input, textarea, select');
      if (field && isTextField(field)) {
        if (!field.id) field.id = 'st-auto-field-' + Date.now();
        focusShield.lockedInputId = field.id;
        focusShield.reclaimCount = 0;
        snapshotSelection(field);
        e.stopPropagation();
        if (shouldReclaim) scheduleFocusReclaim();
      } else if (e.type === 'pointerdown' || e.type === 'mousedown') {
        // 用户主动点击了输入框之外的区域 → 释放焦点锁
        releaseInputLock();
      }
    };

    uiDoc.addEventListener('pointerdown', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('mousedown', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('mouseup', e => lockFromEvent(e, true), true);
    uiDoc.addEventListener('focusin', e => lockFromEvent(e, false), true);
    uiDoc.addEventListener('input', e => {
      if (isTextField(e.target)) snapshotSelection(e.target);
    }, true);
    uiDoc.addEventListener('keyup', e => {
      if (isTextField(e.target)) snapshotSelection(e.target);
    }, true);

    // 3) 阻断键盘事件干扰，Escape 主动退出输入框焦点锁
    ['keydown', 'keyup', 'keypress'].forEach(evtName => {
      uiDoc.addEventListener(evtName, e => {
        if (evtName === 'keydown' && e.key === 'Escape' && focusShield.lockedInputId) {
          const cur = $id(focusShield.lockedInputId);
          releaseInputLock();
          if (cur && typeof cur.blur === 'function') cur.blur();
          return;
        }
        if (isTextField(e.target) || focusShield.lockedInputId) {
          e.stopPropagation();
        }
      }, true);
    });

    // 4) iframe 窗口意外失焦时（父窗口偷走焦点但焦点仍在浏览器标签页内），自动夺回
    uiWin.addEventListener('blur', () => {
      if (focusShield.lockedInputId && state.isOpen) {
        scheduleFocusReclaim();
      }
    });

    // 4.5) 全站图片加载失败统一捕获处理（自动切换 CDN/raw 镜像兜底，替代内联 onerror 属性，零 XSS 风险）
    uiDoc.addEventListener('error', e => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      const curSrc = img.currentSrc || img.getAttribute('src') || img.src || '';
      if (curSrc) {
        const prevOrig = img.dataset.cdnOrigSrc || '';
        const prevList = prevOrig ? buildRepoAssetFallbacks(prevOrig) : [];
        if (!prevOrig || (curSrc !== prevOrig && !prevList.includes(curSrc))) {
          const freshList = buildRepoAssetFallbacks(curSrc);
          if (freshList.length) {
            img.dataset.cdnOrigSrc = curSrc;
            img.dataset.cdnFbIdx = '1';
            img.src = freshList[0];
            e.stopImmediatePropagation();
            return;
          }
        } else if (prevList.length) {
          const idx = Number(img.dataset.cdnFbIdx || 0);
          if (idx < prevList.length) {
            img.dataset.cdnFbIdx = String(idx + 1);
            img.src = prevList[idx];
            e.stopImmediatePropagation();
            return;
          }
        }
      }
      if (img.dataset.fb && img.src !== img.dataset.fb) {
        const nextSrc = img.dataset.fb;
        img.dataset.fb = '';
        delete img.dataset.cdnOrigSrc;
        delete img.dataset.cdnFbIdx;
        img.src = nextSrc;
        e.stopImmediatePropagation();
        return;
      }
      if (img.dataset.fbNext === '1') {
        img.style.display = 'none';
        if (img.nextElementSibling) img.nextElementSibling.style.display = 'flex';
        return;
      }
      if (img.dataset.fbText !== undefined) {
        img.style.display = 'none';
        if (img.parentElement) img.parentElement.textContent = img.dataset.fbText;
        return;
      }
      if (img.dataset.imgFbHide === '1') {
        img.style.display = 'none';
      }
    }, true);

    // 5) 全局点击事件委托（明确排除文本输入框，防止松开鼠标误触发整树重绘；远程子 App 点击自洽解耦）
    const CORE_CLICK_SELECTOR =
      '[data-toggle-phone],[data-toggle-island],[data-shrine-intro-done],[data-shrine-pilgrimage],[data-shrine-door],[data-shrine-confirm-app],[data-shrine-pay-unlock],[data-retry-ext-app],[data-char-jump-wx],[data-jump-peek],[data-jump-snoop],[data-snoop-back],[data-snoop-tab],[data-snoop-refresh],[data-snoop-clue],[data-open-app],[data-open-fest-cal],[data-pf-tab],[data-pf-toggle-ex],[data-token-ex-pack],[data-token-ex-custom],[data-pf-bag-filter],[data-pf-bag-sel],[data-pf-buy-course],[data-pf-cast-skill],[data-pf-use-item],[data-cal-nav],[data-cal-day],[data-cal-jump-date],[data-map-zone],[data-map-pin],[data-map-locate],[data-map-zoom],[data-char-filter],[data-pin-char],[data-delete-custom-char],[data-select-char],[data-back-charlist],[data-char-tab],[data-refresh-mvu],[data-tt-day],[data-tt-view],[data-tt-wcell],[data-chat-open],[data-chat-modal],[data-chat-clear],[data-chat-delete-session],[data-del-msg],[data-play-voice],[data-wx-settings],[data-wx-save-ava],[data-wx-reset-ava],[data-wx-save-bg],[data-wx-reset-bg],[data-wx-menu],[data-wx-tab],[data-wx-prune-locked],[data-wx-open-prompt],[data-wx-close-prompt],[data-wx-prompt-tab],[data-wx-reset-prompt],[data-wx-test-proactive],[data-wx-toggle-stk],[data-stk-pack],[data-open-sticker-store],[data-stk-store-tab],[data-stk-store-detail],[data-stk-store-download],[data-stk-store-uninstall],[data-stk-store-toggle-pack],[data-stk-store-toggle-ai],[data-send-sticker],[data-open-stickers-cfg],[data-restore-stickers],[data-toggle-grp-member],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-trigger-ai],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-repost],[data-wb-follow],[data-wb-tab],[data-wb-bottom],[data-wb-compose],[data-wb-insert-topic],[data-wb-hot],[data-wb-comment-toggle],[data-wb-cmt-send],[data-set-tab],[data-set-pf-theme],[data-set-wp],[data-apply-wp-url],[data-clear-wp],[data-add-sticker],[data-del-sticker],[data-fetch-models],[data-cfg-toggle],[data-cfg-route],[data-toggle-preset-item],[data-load-presets],[data-preset-all],[data-preset-none],[data-cfg-save],[data-cfg-test],[data-migrate-mvu],[data-migrate-save],[data-recover-lore-chats],[data-reset-current-save]';

    uiDoc.addEventListener('click', async e => {
      const rawTarget = e.target;
      const elTarget = rawTarget && rawTarget.nodeType === 1 ? rawTarget : rawTarget?.parentElement;
      if (!elTarget || typeof elTarget.closest !== 'function') return;

      // 若点击目标是文本输入框/文本域/下拉框：绝不触发重绘，顺手无损关闭悬浮菜单并锁稳焦点
      if (isTextField(elTarget)) {
        if (state.chatMenuOpen) {
          state.chatMenuOpen = false;
          $q('.wx-popover')?.remove();
        }
        snapshotSelection(elTarget);
        scheduleFocusReclaim();
        return;
      }

      // 优先委托给当前激活的远程独立 App 处理其专属点击（返回 true 表示已消费）
      const activeExtMod = EXT_APPS[state.activeApp]
        || (state.activeApp === 'chat' && state.chatTab === 'moments' && !state.wxPromptOpen && !state.activeChatId && !state.chatModal && !state.stickerStoreOpen ? EXT_APPS.moments : null);
      if (activeExtMod && typeof activeExtMod.handleClick === 'function') {
        const handled = await activeExtMod.handleClick(e);
        if (handled) return;
      }

      const target = elTarget.closest(CORE_CLICK_SELECTOR);

      if (!target) {
        if (state.chatMenuOpen) {
          state.chatMenuOpen = false;
          $q('.wx-popover')?.remove();
        }
        return;
      }

      if (target.dataset.toggleIsland) {
        state.islandExpanded = !state.islandExpanded;
        render();
        return;
      }
      if (target.dataset.togglePhone) {
        releaseInputLock();
        const prevApp = state.activeApp;
        state.isOpen = !state.isOpen;
        state.islandExpanded = false;
        state.chatMenuOpen = false;
        if (!state.isOpen) {
          state.gamehallFullscreen = false;
          clearOverlayLayer();
          notifyExtAppUnmount(prevApp);
        }
        if (state.isOpen) {
          syncFromMvu();
          evaluateShrineProgression({ onPhoneOpen: true });
          if (state.activeApp === 'gamehall') EXT_APPS.gamehall?.onResume?.();
          render();
        } else render();
        return;
      }
      if (target.dataset.shrineIntroDone) {
        const ss = ensureShrineState();
        ss.introPlayed = true;
        state.shrineIntroOverlay = false;
        syncPhoneToChatMetadata(true);
        state.activeApp = 'quests';
        state.questsTab = 'daily';
        render();
        return;
      }
      if (target.dataset.shrinePilgrimage) {
        await triggerShrinePilgrimage();
        return;
      }
      if (target.dataset.shrineDoor) {
        await triggerShrineSecretDoorStory();
        return;
      }
      if (target.dataset.shrineConfirmApp) {
        confirmUnlockSnowgateNow();
        return;
      }
      if (target.dataset.shrinePayUnlock) {
        await payUnlockSnowgateEarly();
        return;
      }
      if (target.dataset.openApp) {
        if (target.dataset.justDragged) return;
        releaseInputLock();
        const prevApp = state.activeApp;
        const nextApp = target.dataset.openApp;
        if (prevApp !== nextApp) {
          clearOverlayLayer();
          notifyExtAppUnmount(prevApp);
        }
        state.islandExpanded = false;
        state.activeApp = nextApp;
        if (state.activeApp !== 'gamehall' && state.activeApp !== 'snowgate') state.gamehallFullscreen = false;
        state.chatSettingsOpen = false;
        state.selectedChar = null;
        state.chatModal = null;
        state.chatMenuOpen = false;
        state.chatStickerOpen = false;
        state.weiboComposeOpen = false;
        if (state.activeApp === 'map') {
          const curLoc = state.statData?.世界?.当前地点 || '樱川高等学校·教学楼';
          const resolved = resolveCityMapLocation(curLoc);
          state.mapZoneId = resolved.zoneId;
          state.mapSelectedPlaceId = resolved.place ? resolved.place.id : null;
          state.mapStatus = '';
          state.mapNeedCenter = true;
          state.mapScrollLeft = null;
        }
        if (state.activeApp === 'gamehall') {
          EXT_APPS.gamehall?.onResume?.();
        }
        render();
        return;
      }
      if (target.dataset.stkPack) {
        state.chatStickerPack = target.dataset.stkPack;
        render();
        return;
      }
      if (target.dataset.openStickerStore) {
        releaseInputLock();
        state.activeApp = 'chat';
        state.chatMenuOpen = false;
        state.chatModal = 'sticker_store';
        state.stickerStoreDetailId = null;
        state.stickerStoreTab = 'discover';
        render();
        void loadStickerStoreCatalog();
        return;
      }
      if (target.dataset.stkStoreTab) {
        state.stickerStoreTab = target.dataset.stkStoreTab;
        state.stickerStoreDetailId = null;
        render();
        return;
      }
      if (target.dataset.stkStoreDetail !== undefined) {
        const detailId = target.dataset.stkStoreDetail || null;
        state.stickerStoreDetailId = detailId;
        render();
        if (detailId) {
          const pack = (STICKER_STORE_CATALOG || []).find(p => p.id === detailId);
          if (pack && pack.manifest && !_stickerPackCache[pack.id]) {
            fetchStorePackItems(pack).then(() => {
              if (state.chatModal === 'sticker_store' && state.stickerStoreDetailId === detailId) render();
            }).catch(() => {});
          }
        }
        return;
      }
      if (target.dataset.stkStoreDownload) {
        void downloadStickerPack(target.dataset.stkStoreDownload);
        return;
      }
      if (target.dataset.stkStoreUninstall) {
        void uninstallStickerPack(target.dataset.stkStoreUninstall);
        return;
      }
      if (target.dataset.stkStoreTogglePack) {
        toggleStickerPackEnabled(target.dataset.stkStoreTogglePack);
        return;
      }
      if (target.dataset.stkStoreToggleAi) {
        toggleStickerAiEnabled();
        return;
      }
      if (target.dataset.restoreStickers) {
        state.stickers = mergeDefaultStickers(state.stickers, true);
        state.apiTestStatus = `✓ 已恢复默认表情包（当前共 ${state.stickers.length} 张）`;
        saveStickersToStorage();
        render();
        return;
      }
      if (target.dataset.openStickersCfg) {
        releaseInputLock();
        state.activeApp = 'settings';
        state.settingsTab = 'stickers';
        state.chatModal = null;
        state.chatStickerOpen = false;
        render();
        return;
      }

      // 樱川地图
      if (target.dataset.mapZone) {
        state.mapZoneId = target.dataset.mapZone;
        const firstP = getVisibleCityPlaces().find(p => p.zoneId === state.mapZoneId);
        state.mapSelectedPlaceId = firstP ? firstP.id : null;
        state.mapStatus = '';
        state.mapNeedCenter = true;
        state.mapScrollLeft = null;
        render();
        return;
      }
      if (target.dataset.mapPin) {
        state.mapSelectedPlaceId = target.dataset.mapPin;
        state.mapStatus = '';
        render();
        return;
      }
      if (target.dataset.mapLocate) {
        const curLoc = state.statData?.世界?.当前地点 || '樱川高等学校·教学楼';
        const resolved = resolveCityMapLocation(curLoc);
        state.mapZoneId = resolved.zoneId;
        state.mapSelectedPlaceId = resolved.place ? resolved.place.id : null;
        state.mapStatus = `已定位至当前所在：${curLoc}`;
        state.mapNeedCenter = true;
        state.mapScrollLeft = null;
        render();
        return;
      }
      if (target.dataset.mapZoom) {
        state.mapZoomed = !state.mapZoomed;
        state.mapNeedCenter = true;
        state.mapScrollLeft = null;
        render();
        return;
      }


      // 桌面节日提醒胶囊 -> 跳转樱川日历并定位到今天
      if (target.dataset.openFestCal) {
        releaseInputLock();
        const p = parseGameTime();
        state.calYear = p.year;
        state.calMonth = p.month;
        state.calSelectedDay = p.day;
        state.activeApp = 'calendar';
        render(); return;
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
          const maxD = new Date(state.calYear, state.calMonth, 0).getDate();
          state.calSelectedDay = Math.min(state.calSelectedDay || 1, maxD);
        }
        render(); return;
      }
      if (target.dataset.calDay) { state.calSelectedDay = Number(target.dataset.calDay); render(); return; }
      if (target.dataset.calJumpDate) {
        const parts = String(target.dataset.calJumpDate).split('-').map(Number);
        if (parts.length === 2 && parts[0] >= 1 && parts[0] <= 12 && parts[1] >= 1) {
          state.calMonth = parts[0];
          state.calSelectedDay = parts[1];
          render();
        }
        return;
      }

      // 人物状态
      if (target.dataset.charFilter) { state.charFilter = target.dataset.charFilter; render(); return; }
      if (target.dataset.pinChar) {
        const pinName = target.dataset.pinChar;
        if (!Array.isArray(state.pinnedChars)) state.pinnedChars = [];
        const idx = state.pinnedChars.indexOf(pinName);
        if (idx >= 0) state.pinnedChars.splice(idx, 1);
        else state.pinnedChars.unshift(pinName);
        saveJSON(STORAGE_KEY_PINNED_CHARS, state.pinnedChars);
        render(); return;
      }
      if (target.dataset.deleteCustomChar) {
        const delName = target.dataset.deleteCustomChar;
        if (!isCustomOtherChar(delName)) return;
        if (!uiConfirm(`确定要删除自定义人物「${delName}」吗？\n将同步移除其在 MVU「其他角色」中的档案、关联微信私聊与窥视记录（无法撤销）。`)) return;
        await deleteCustomCharacter(delName);
        return;
      }
      if (target.dataset.selectChar) { state.selectedChar = target.dataset.selectChar; state.charDetailTab = 'face'; render(); return; }
      if (target.dataset.backCharlist) { state.selectedChar = null; render(); return; }
      if (target.dataset.charTab) { state.charDetailTab = target.dataset.charTab; render(); return; }
      if (target.dataset.refreshMvu) {
        syncFromMvu();
        try { if (typeof toastr !== 'undefined' && toastr.info) toastr.info('已同步最新 MVU 变量与角色状态', '状态同步', { timeOut: 1400 }); } catch {}
        render();
        return;
      }
      if (target.dataset.jumpPeek) {
        if (state.activeApp !== 'peek') notifyExtAppUnmount(state.activeApp);
        state.peekCharName = target.dataset.jumpPeek;
        state.peekWardrobeOpen = false;
        state.peekKeepLifted = false;
        state.peekSyncNotice = '';
        state.activeApp = 'peek';
        render(); return;
      }
      if (target.dataset.jumpSnoop) {
        if (state.activeApp !== 'snoop') notifyExtAppUnmount(state.activeApp);
        const targetName = target.dataset.jumpSnoop;
        state.snoopCharName = targetName;
        state.snoopTab = 'search';
        state.snoopToast = '';
        state.activeApp = 'snoop';
        render();
        if (canSnoopCharPhone(targetName).ok && !state.snoopData?.[targetName] && !state.snoopLoading) {
          void generateCharPhoneSnoop(targetName);
        }
        return;
      }
      if (target.dataset.snoopBack) {
        state.activeApp = 'characters';
        if (state.snoopCharName) state.selectedChar = state.snoopCharName;
        render(); return;
      }
      if (target.dataset.snoopTab) {
        state.snoopTab = target.dataset.snoopTab;
        render(); return;
      }
      if (target.dataset.snoopRefresh) {
        void generateCharPhoneSnoop(state.snoopCharName || state.selectedChar);
        return;
      }
      if (target.dataset.snoopClue) {
        writeSnoopClueToStory(state.snoopCharName || state.selectedChar, target.dataset.snoopClue);
        return;
      }

      if (target.dataset.pfTab) {
        state.profileTab = target.dataset.pfTab;
        render();
        return;
      }
      if (target.dataset.pfToggleEx) {
        state.pfExchangeOpen = !state.pfExchangeOpen;
        render();
        return;
      }
      if (target.dataset.tokenExPack) {
        const src = target.dataset.tokenExSrc || 'profile';
        await exchangeYenForTokens(target.dataset.tokenExPack, src);
        return;
      }
      if (target.dataset.tokenExCustom) {
        const src = target.dataset.tokenExCustom;
        const inp = $id(src === 'wish' ? 'st-wish-token-inp' : 'st-pf-token-inp');
        const val = inp ? inp.value : state.tokenCustomDraft;
        state.tokenCustomDraft = val;
        await exchangeYenForTokens(val, src);
        return;
      }
      if (target.dataset.pfBagFilter) {
        state.profileBagFilter = target.dataset.pfBagFilter;
        state.profileSelectedBagKey = null;
        render();
        return;
      }
      if (target.dataset.pfBagSel) {
        state.profileSelectedBagKey = target.dataset.pfBagSel;
        render();
        return;
      }
      if (target.dataset.pfBuyCourse) {
        await buyProfileCourse(target.dataset.pfBuyCourse);
        return;
      }
      if (target.dataset.pfCastSkill !== undefined) {
        const parsedNow = parseGameTime();
        castProfileSkill(target.dataset.pfCastSkill, parsedNow);
        return;
      }
      if (target.dataset.pfUseItem) {
        await useProfileBagItem(target.dataset.pfUseItem);
        return;
      }

      // 课程表
      if (target.dataset.ttDay) { state.timetableDay = Number(target.dataset.ttDay); render(); return; }
      if (target.dataset.ttView) { state.ttView = target.dataset.ttView === 'week' ? 'week' : 'day'; render(); return; }
      if (target.dataset.ttWcell) {
        const parts = String(target.dataset.ttWcell).split('-').map(Number);
        if (parts.length === 2) {
          state.ttWeekSel = { day: parts[0], idx: parts[1] };
          render();
        }
        return;
      }

      // 微信
      if (target.dataset.wxMenu) { state.chatMenuOpen = !state.chatMenuOpen; render(); return; }
      if (target.dataset.wxTab) { releaseInputLock(); state.chatTab = target.dataset.wxTab; state.chatMenuOpen = false; render(); return; }
      if (target.dataset.wxToggleStk) { state.chatStickerOpen = !state.chatStickerOpen; render(); return; }
      if (target.dataset.sendSticker) {
        const stk = state.stickers.find(s => s.id === target.dataset.sendSticker);
        if (stk && state.activeChatId) queueChatMessage(state.activeChatId, '', stk);
        return;
      }
      if (target.dataset.chatOpen !== undefined) {
        releaseInputLock();
        const openId = target.dataset.chatOpen || null;
        if (openId) {
          const sess = state.chatData.contacts.find(c => c.id === openId);
          if (sess && (sess.hiddenInChatList || Number(sess.unread) > 0)) {
            sess.hiddenInChatList = false;
            sess.unread = 0;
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
        releaseInputLock();
        state.chatModal = target.dataset.chatModal || null;
        state.chatMenuOpen = false;
        state.newFriendName = ''; state.newFriendBio = '';
        state.newGroupName = ''; state.newGroupMembers = [];
        render(); return;
      }
      if (target.dataset.toggleGrpMember) {
        const mName = target.dataset.toggleGrpMember;
        const gnEl = $id('st-new-group-name');
        if (gnEl) state.newGroupName = gnEl.value;
        state.newGroupMembers = state.newGroupMembers.includes(mName)
          ? state.newGroupMembers.filter(x => x !== mName)
          : [...state.newGroupMembers, mName];
        render(); return;
      }
      if (target.dataset.wxSettings !== undefined) { releaseInputLock(); state.chatSettingsOpen = target.dataset.wxSettings === '1'; render(); return; }
      if (target.dataset.playVoice !== undefined) {
        const idx = Number(target.dataset.playVoice);
        const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
        const msg = session?.messages?.[idx];
        if (msg && msg.type === 'voice') {
          const key = `${session.id}:${idx}`;
          if (state.voicePlayTimer) { clearTimeout(state.voicePlayTimer); state.voicePlayTimer = null; }
          if (!msg.expanded) {
            msg.played = true; msg.expanded = true; state.playingVoiceKey = key;
            saveChatData(); render();
            state.voicePlayTimer = setTimeout(() => {
              state.playingVoiceKey = null; state.voicePlayTimer = null;
              $qa('.wx-voice-playing').forEach(el => el.classList.remove('wx-voice-playing'));
            }, 1400);
          } else {
            msg.expanded = false; state.playingVoiceKey = null; saveChatData(); render();
          }
        }
        return;
      }
      if (target.dataset.delMsg !== undefined) {
        const idx = Number(target.dataset.delMsg);
        const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
        if (session && idx >= 0 && idx < session.messages.length && uiConfirm('确定删除这条消息吗？')) {
          session.messages.splice(idx, 1); saveChatData(); render();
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
          if (!uiConfirm(`确定删除与「${sess.name}」的聊天会话并清空记录吗？\n（好友仍保留在「通讯录」中）`)) return;
          sess.messages = []; sess.hiddenInChatList = true;
        }
        if (state.activeChatId === sid) { state.activeChatId = null; state.chatSettingsOpen = false; }
        saveChatData(); render(); return;
      }
      if (target.dataset.wxSaveAva) {
        const u = $id('wx-ava-url')?.value.trim();
        if (u) { setCustomAvatar(target.dataset.wxSaveAva, u); syncChatBubbleAvatars(); render(); }
        return;
      }
      if (target.dataset.wxResetAva) {
        removeCustomAvatar(target.dataset.wxResetAva, false);
        syncChatBubbleAvatars();
        render(); return;
      }
      if (target.dataset.wxSaveBg) {
        const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxSaveBg);
        const u = $id('wx-bg-url')?.value.trim();
        if (sess && u) { sess.chatBg = u; saveChatData(); render(); }
        return;
      }
      if (target.dataset.wxResetBg) {
        const sess = state.chatData.contacts.find(c => c.id === target.dataset.wxResetBg);
        if (sess) { sess.chatBg = ''; saveChatData(); render(); }
        return;
      }
      if (target.dataset.chatClear) {
        const session = state.chatData.contacts.find(c => c.id === target.dataset.chatClear);
        if (session && uiConfirm(`确定清空与「${session.name}」的所有聊天记录吗？`)) {
          session.messages = []; state.chatSettingsOpen = false; saveChatData();
          state.chatSyncStatus = '已清空当前聊天记录'; render();
        }
        return;
      }
      if (target.dataset.confirmAddFriend) {
        const name = ($id('st-new-friend-name')?.value || state.newFriendName || '').trim();
        const bio = ($id('st-new-friend-bio')?.value || state.newFriendBio || '').trim();
        if (!name) { uiAlert('请先输入对方姓名或昵称'); return; }
        const existing = state.chatData.contacts.find(c => c.type === 'single' && c.name === name);
        if (existing) { existing.hiddenInChatList = false; if (bio) existing.bio = bio; }
        else state.chatData.contacts.unshift({ id: 'friend_' + Date.now(), type: 'single', name, members: [name], bio, messages: [], unread: 0, hiddenInChatList: false });
        await setCharWechatFlagInMvu(name, true);
        saveChatData(); releaseInputLock();
        state.newFriendName = ''; state.newFriendBio = ''; state.chatModal = null; state.chatTab = 'chats'; render(); return;
      }
      if (target.dataset.wxOpenPrompt) {
        releaseInputLock();
        state.chatMenuOpen = false;
        const kind = target.dataset.wxOpenPrompt;
        state.wxPromptTab = kind === 'proactive' ? 'proactive' : kind === 'moments' ? 'moments' : 'prompt';
        state.wxPromptOpen = true;
        render(); return;
      }
      if (target.dataset.wxClosePrompt) {
        if (elTarget.classList.contains('wish-sheet-mask') || target.classList.contains('wish-sheet-close')) {
          releaseInputLock();
          state.wxPromptOpen = false;
          render();
        }
        return;
      }
      if (target.dataset.wxPromptTab) {
        releaseInputLock();
        const kind = target.dataset.wxPromptTab;
        state.wxPromptTab = kind === 'proactive' ? 'proactive' : kind === 'moments' ? 'moments' : 'prompt';
        render(); return;
      }
      if (target.dataset.wxResetPrompt) {
        const kind = target.dataset.wxResetPrompt;
        if (kind === 'group') state.config.wxGroupPrompt = '';
        else if (kind === 'moments') state.config.wxMomentsPrompt = '';
        else state.config.wxSinglePrompt = '';
        saveJSON(STORAGE_KEY_CFG, state.config);
        render(); return;
      }
      if (target.dataset.wxTestProactive) {
        const w = state.statData?.世界 || {};
        state.proactiveTestStatus = '正在生成主动消息...';
        render();
        const res = await triggerProactiveCharacterMessage(w.当前时间, w.当前地点, { force: true });
        state.proactiveTestStatus = res?.msg || '执行完成';
        render(); return;
      }
      if (target.dataset.wxPruneLocked) {
        state.chatMenuOpen = false;
        const before = state.chatData.contacts.length;
        state.chatData.contacts = state.chatData.contacts.filter(c => {
          if (c.type === 'group') return true;
          if (Array.isArray(c.messages) && c.messages.length > 0) return true;
          return isCharWechatUnlocked(c.name);
        });
        const removed = before - state.chatData.contacts.length;
        saveChatData();
        uiAlert(removed > 0 ? `已清理 ${removed} 个未解锁且无聊天记录的空好友` : '当前没有需要清理的未解锁空好友');
        render(); return;
      }
      if (target.dataset.confirmCreateGroup) {
        const name = ($id('st-new-group-name')?.value || state.newGroupName || '').trim();
        const members = Array.isArray(state.newGroupMembers) ? state.newGroupMembers.slice() : [];
        if (!name || members.length < 2) { uiAlert('请填写群名并至少选择 2 名成员'); return; }
        state.chatData.contacts.unshift({ id: 'grp_' + Date.now(), type: 'group', name, members, bio: '', messages: [] });
        saveChatData(); releaseInputLock();
        state.newGroupName = ''; state.newGroupMembers = []; state.chatModal = null; state.chatTab = 'chats'; render(); return;
      }
      if (target.dataset.sendChat) {
        const txt = ($id('st-chat-input')?.value || state.chatDraft || '').trim();
        if (txt) { state.chatDraft = ''; queueChatMessage(target.dataset.sendChat, txt); }
        return;
      }
      if (target.dataset.triggerAi) { releaseInputLock(); await triggerAiReply(target.dataset.triggerAi); return; }

      // 微博
      if (target.dataset.wbTab) { releaseInputLock(); state.weiboTab = target.dataset.wbTab; render(); return; }
      if (target.dataset.wbBottom) { releaseInputLock(); state.weiboBottomTab = target.dataset.wbBottom; render(); return; }
      if (target.dataset.wbCompose !== undefined) { releaseInputLock(); state.weiboComposeOpen = target.dataset.wbCompose === '1'; render(); return; }
      if (target.dataset.wbInsertTopic) {
        const cur = $id('st-wb-draft')?.value ?? state.weiboDraft;
        state.weiboDraft = `${cur}#${target.dataset.wbInsertTopic}# `;
        render(); return;
      }
      if (target.dataset.wbHot) { releaseInputLock(); state.weiboTab = 'recommend'; state.weiboBottomTab = 'home'; await generateWeiboFeed(target.dataset.wbHot); return; }
      if (target.dataset.wbGen) {
        if (state.weiboTab === 'treehole') await generateWeiboTreehole();
        else await generateWeiboFeed();
        return;
      }
      if (target.dataset.wbPost) {
        const draft = $id('st-wb-draft')?.value.trim();
        if (!draft) return;
        releaseInputLock();
        const isTh = state.weiboTab === 'treehole';
        const newPost = isTh
          ? {
              id: 'th_' + Date.now(),
              board: 'treehole',
              isAnonymous: true,
              isMePost: true,
              author: `匿名同学 #${Math.floor(1000 + Math.random() * 9000)}`,
              tag: '校园匿名树洞',
              time: parseGameTime().timeStr,
              content: draft,
              likes: 0,
              reposts: 0,
              liked: false,
              comments: [],
            }
          : { id: 'wb_' + Date.now(), author: '我', tag: '学园客户端', time: parseGameTime().timeStr, content: draft, likes: 0, reposts: 0, liked: false, comments: [] };
        state.weiboData.posts.unshift(newPost);
        state.weiboDraft = ''; state.weiboComposeOpen = false; state.weiboBottomTab = 'home';
        if (!isTh) state.weiboTab = 'recommend';
        saveWeiboData(); render();
        await generateWeiboReactions(newPost, 'post');
        return;
      }
      if (target.dataset.wbFollow) {
        const author = target.dataset.wbFollow;
        const realName = resolveWeiboCharName(author);
        const handle = realName ? getWeiboHandle(realName) : author;
        if (isWeiboFollowed(author)) {
          state.weiboFollowed = state.weiboFollowed.filter(x => x !== author && x !== handle && x !== realName);
        } else {
          state.weiboFollowed = [...state.weiboFollowed, handle];
        }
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
          releaseInputLock();
          state.weiboCommentTarget = null; state.weiboCommentJustOpened = false;
        } else {
          if (state.weiboCommentTarget !== nextId) state.weiboCommentDraft = '';
          state.weiboCommentTarget = nextId; state.weiboCommentJustOpened = true;
        }
        render(); return;
      }
      if (target.dataset.wbCmtSend) {
        const txt = ($id('st-wb-cmt-input')?.value || state.weiboCommentDraft || '').trim();
        const post = state.weiboData.posts.find(p => p.id === target.dataset.wbCmtSend);
        if (post && txt) {
          releaseInputLock();
          const cmtAuthor = post.board === 'treehole' ? (post.isMePost ? '匿名楼主' : '匿名同学') : '我';
          post.comments.push({ author: cmtAuthor, content: txt, isMe: true });
          state.weiboCommentTarget = null; state.weiboCommentDraft = ''; state.weiboCommentJustOpened = false;
          saveWeiboData(); render();
          await generateWeiboReactions(post, 'comment', txt);
        }
        return;
      }

      // 角色档案快捷跳转微信（异界来客其余交互已拆至 apps/visitor.js）
      if (target.dataset.charJumpWx) {
        ensureDynamicContacts();
        const who = target.dataset.charJumpWx;
        const aliases = findVisitorAliasesForName(who);
        const sess = state.chatData.contacts.find(c => c.type === 'single' && (c.name === who || aliases.includes(c.name)));
        state.activeApp = 'chat';
        if (sess) {
          sess.hiddenInChatList = false;
          sess.unread = 0;
          saveChatData();
          state.activeChatId = sess.id;
        }
        render();
        return;
      }

      // 设置
      if (target.dataset.setTab) {
        releaseInputLock();
        state.settingsTab = target.dataset.setTab;
        state.apiTestStatus = '';
        if (state.settingsTab === 'api' && !state.presetEntries.length) await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
        render(); return;
      }
      if (target.dataset.fetchModels) {
        const curUrl = $id('cfg-url')?.value.trim() || '';
        const curKey = $id('cfg-key')?.value.trim() || '';
        const curModel = $id('cfg-model')?.value.trim() || '';
        state.config.apiBaseUrl = curUrl; state.config.apiKey = curKey;
        if (curModel) state.config.model = curModel;
        await fetchSubApiModels(curUrl, curKey);
        return;
      }
      if (target.dataset.cfgRoute) {
        const [rKey, rVal] = String(target.dataset.cfgRoute).split(':');
        if (rKey && rVal) {
          state.config[rKey] = rVal;
          saveJSON(STORAGE_KEY_CFG, state.config);
          render();
        }
        return;
      }
      if (target.dataset.cfgToggle) {
        const key = target.dataset.cfgToggle;
        const curVal = (key === 'acuUseSubApiIndex' || key === 'festivalWallpaper') ? (state.config[key] !== false) : Boolean(state.config[key]);
        state.config[key] = !curVal;
        saveJSON(STORAGE_KEY_CFG, state.config);
        if (key === 'autoSaveLorebook') syncChatArchivePromptInjection();
        if (key === 'useTavernPreset' && state.config[key] && !state.presetEntries.length) {
          await refreshTavernPresets(state.config.tavernPresetName || 'in_use');
        }
        render(); return;
      }
      if (target.dataset.togglePresetItem) {
        const pid = target.dataset.togglePresetItem;
        const cur = new Set(state.config.selectedPresetPromptIds || []);
        if (cur.has(pid)) cur.delete(pid);
        else cur.add(pid);
        state.config.selectedPresetPromptIds = Array.from(cur);
        saveJSON(STORAGE_KEY_CFG, state.config);
        render(); return;
      }
      if (target.dataset.loadPresets) {
        const selName = $id('cfg-preset-select')?.value || 'in_use';
        state.config.tavernPresetName = selName; state.config.selectedPresetPromptIds = [];
        await refreshTavernPresets(selName);
        saveJSON(STORAGE_KEY_CFG, state.config); render(); return;
      }
      if (target.dataset.presetAll) { state.config.selectedPresetPromptIds = state.presetEntries.filter(p => p.enabled).map(p => p.id); saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.presetNone) { state.config.selectedPresetPromptIds = []; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.retryExtApp) { ensureExternalApp(target.dataset.retryExtApp, true); render(); return; }
      if (target.dataset.setPfTheme) { const t = target.dataset.setPfTheme; state.config.profileTheme = (t === 'neon' || t === 'journal') ? t : 'glass'; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.setWp) { state.config.wallpaperPreset = target.dataset.setWp; state.config.customWallpaper = ''; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.applyWpUrl) { const u = $id('cfg-wp-url')?.value.trim(); if (u) { state.config.customWallpaper = u; saveJSON(STORAGE_KEY_CFG, state.config); render(); } return; }
      if (target.dataset.clearWp) { state.config.customWallpaper = ''; saveJSON(STORAGE_KEY_CFG, state.config); render(); return; }
      if (target.dataset.addSticker) {
        const note = ($id('stk-note-input')?.value || state.stickerPendingNote || '').trim();
        const finalUrl = state.stickerPendingDataUrl || ($id('stk-url-input')?.value.trim() || '');
        if (!note || !finalUrl) { state.apiTestStatus = '请填写表情备注，并提供图片链接或上传本地图片'; render(); return; }
        const newItem = { id: 'stk_' + Date.now(), url: finalUrl, note };
        state.stickers.unshift(newItem);
        const res = await saveStickersToStorage();
        if (res.ok) {
          state.stickerPendingDataUrl = '';
          state.stickerPendingNote = '';
          state.apiTestStatus = `已添加表情「${note}」（已存入大容量 ${res.backend}）`;
        } else {
          state.stickers.shift();
          state.apiTestStatus = `保存失败：${res.error || '存储空间不足'}`;
        }
        render(); return;
      }
      if (target.dataset.delSticker) {
        state.stickers = state.stickers.filter(s => s.id !== target.dataset.delSticker);
        await saveStickersToStorage();
        render(); return;
      }
      if (target.dataset.migrateMvu) {
        const withComp = target.dataset.migrateMvu === 'comp';
        state.mvuMigrateStatus = '正在检测并无损补足变量...';
        render();
        const res = await runPhoneOldSaveMigration({ withCompensation: withComp });
        const msg = res.changed
          ? `✓ 旧档变量无损补足完成：${res.changes.join('、')}`
          : (withComp
              ? '当前存档变量已完整，且无可领取的老档补偿（或已领取过）'
              : '✓ 当前存档的新版变量已完整，无需补足');
        state.mvuMigrateStatus = msg;
        state.apiTestStatus = msg;
        try { if (typeof toastr !== 'undefined' && toastr.info) toastr.info(msg, '旧档变量补足'); } catch {}
        render(); return;
      }
      if (target.dataset.migrateSave) {
        const srcId = $id('cfg-migrate-save-select')?.value;
        if (!srcId) return;
        let idbBag = null;
        try { idbBag = await idbGet('phone_save_v3::' + srcId); } catch {}
        const srcChat = (idbBag && Array.isArray(idbBag.chatData?.contacts)) ? idbBag.chatData : loadJSON(STORAGE_KEY_CHAT_PREFIX + srcId, null);
        if (!srcChat || !Array.isArray(srcChat.contacts)) {
          state.apiTestStatus = '所选旧存档数据无效';
          render(); return;
        }
        if (!uiConfirm(`确定把存档「${srcId}」的微信、微博与小手机进度（含神社/雪扉秘境/牌局存档）导入覆盖到当前存档吗？`)) return;
        state.chatData = srcChat;
        state.weiboData = (idbBag && idbBag.weiboData) || loadJSON(STORAGE_KEY_WEIBO_PREFIX + srcId, cloneDefaultWeibo());
        if (idbBag?.momentsData) state.momentsData = idbBag.momentsData;
        if (idbBag?.shrineState && typeof idbBag.shrineState === 'object') state.shrineState = Object.assign(defaultShrineState(), idbBag.shrineState);
        if (idbBag?.snowgateData && typeof idbBag.snowgateData === 'object') state.snowgateData = idbBag.snowgateData;
        if (idbBag?.gamehallSave && typeof idbBag.gamehallSave === 'object') state.gamehallSave = idbBag.gamehallSave;
        state.activeChatId = null;
        ensureDynamicContacts();
        try { await syncShrineLorebookForCurrentSave(false); } catch {}
        syncPhoneToChatMetadata(true);
        state.apiTestStatus = '已成功从旧存档无损导入全部手机数据，并已同步写入当前存档元数据';
        render(); return;
      }
      if (target.dataset.recoverLoreChats) {
        state.apiTestStatus = '正在扫描主世界书并还原历史微信记录...';
        render();
        const res = await recoverChatsFromLorebook({ mergeExisting: true });
        state.apiTestStatus = res.ok ? `✓ ${res.msg}` : `⚠ ${res.msg}`;
        try { if (typeof toastr !== 'undefined' && toastr.info) toastr.info(res.msg, '微信记录恢复'); } catch {}
        render();
        return;
      }
      if (target.dataset.resetCurrentSave) {
        if (!uiConfirm('确定重置当前存档的微信聊天记录、自定义好友/群聊和微博动态，并删除角色主世界书中的旧私聊条目吗？\n（不会重置头像、表情包、副 API 和提示词）')) return;
        releaseInputLock();
        state.apiTestStatus = '正在重置本档数据并清理旧世界书私聊条目...'; render();
        const res = await syncSaveScopedState(true);
        state.apiTestStatus = `本档微信/微博已重置（${res?.msg || '已完成'}）`;
        render(); return;
      }
      if (target.dataset.cfgSave) {
        state.config = Object.assign({}, state.config, {
          apiBaseUrl: $id('cfg-url')?.value.trim() || '',
          apiKey: $id('cfg-key')?.value.trim() || '',
          model: ($id('cfg-model') ? $id('cfg-model').value.trim() : (state.config.model || '')),
          forumModel: ($id('cfg-forum-model') ? $id('cfg-forum-model').value.trim() : (state.config.forumModel || '')),
          questModel: ($id('cfg-quest-model') ? $id('cfg-quest-model').value.trim() : (state.config.questModel || '')),
          genModel: ($id('cfg-quest-model') ? $id('cfg-quest-model').value.trim() : (state.config.questModel || state.config.genModel || '')),
          temperature: Number(state.config.temperature) || 0.85,
          contextFloors: Math.max(1, Math.min(30, Number($id('cfg-floors')?.value) || 10)),
          stripTags: $id('cfg-strip-tags') ? $id('cfg-strip-tags').value.trim() : (state.config.stripTags ?? DEFAULT_STRIP_TAGS),
          lorebookEntryName: $id('cfg-entry')?.value.trim() || '聊天记录',
          autoSaveLorebook: Boolean(state.config.autoSaveLorebook),
          acuIndexEntryName: $id('cfg-acu-entry')?.value.trim() || 'TavernDB-ACU-CustomExport-纪要索引',
          acuIndexCount: Math.max(0, Math.min(10, Number($id('cfg-acu-count')?.value ?? 3))),
          acuUseSubApiIndex: state.config.acuUseSubApiIndex !== false,
          useToolCalling: Boolean(state.config.useToolCalling),
          customSystemPrompt: $id('cfg-custom-sys')?.value || '',
          useTavernPreset: Boolean(state.config.useTavernPreset),
          tavernPresetName: $id('cfg-preset-select')?.value || state.config.tavernPresetName || 'in_use',
          selectedPresetPromptIds: Array.isArray(state.config.selectedPresetPromptIds) ? state.config.selectedPresetPromptIds : [],
          proactiveFloorInterval: $id('cfg-pro-floors') ? Math.max(1, Math.min(30, Number($id('cfg-pro-floors').value) || 2)) : (Number(state.config.proactiveFloorInterval) || 2),
          proactiveHourInterval: $id('cfg-pro-hours') ? Math.max(1, Math.min(72, Number($id('cfg-pro-hours').value) || 3)) : (Number(state.config.proactiveHourInterval) || 3),
        });
        saveJSON(STORAGE_KEY_CFG, state.config);
        state.apiTestStatus = '配置已保存到本地';
        render(); return;
      }
      if (target.dataset.cfgTest) {
        const curUrl = $id('cfg-url')?.value.trim();
        const curKey = $id('cfg-key')?.value.trim();
        const curModel = $id('cfg-model')?.value.trim();
        if (curUrl !== undefined) state.config.apiBaseUrl = curUrl;
        if (curKey !== undefined) state.config.apiKey = curKey;
        if (curModel !== undefined) state.config.model = curModel;
        const willUseSub = state.config.chatRoute !== 'tavern' && !!(state.config.apiBaseUrl && state.config.apiKey && state.config.model);
        const channelLabel = willUseSub ? `副API · ${state.config.model}` : '酒馆主API';
        state.apiTestStatus = `正在测试连接（${channelLabel}）...`; render();
        try {
          const res = await callSubApi('你是连接测试助手。', '请只回复“连接成功”四个字。');
          state.apiTestStatus = `[${channelLabel}] 测试通过：${String(res).slice(0, 40)}`;
        } catch (err) {
          state.apiTestStatus = `[${channelLabel}] 连接失败：${err.message}`;
        }
        render();
      }
    });
  }

  // ==================== 12. 父窗口焦点防抢占监听、生命周期启动与清理 ====================
  function isTypingInPhone() {
    if (focusShield.isComposing || focusShield.lockedInputId) return true;
    return isTextField(uiDoc?.activeElement);
  }

  function syncFromMvu(allowProactive = false) {
    state.statData = getStatData();
    lastMvuSnapshot = getMvuSnapshotSafe(state.statData);
    syncActiveTasksFromMvu();
    evaluateShrineProgression({ onPhoneOpen: false });
    const p = parseGameTime();
    state.calYear = p.year;
    state.calMonth = p.month;
    state.calSelectedDay = p.day;
    state.timetableDay = p.weekDayNum === 0 ? 7 : p.weekDayNum;
    const world = state.statData?.世界 || {};
    const curKey = `${world.当前时间 || ''}||${world.当前地点 || ''}`;
    const curGameMin = Math.floor(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 60000);
    const curFloorId = getCurrentChatMessageCount();
    if (!state.proactiveInitialized) {
      state.lastProactiveWorldKey = curKey;
      state.lastProactiveFloorId = curFloorId;
      state.lastProactiveGameMin = curGameMin;
      state.proactiveTurnGap = 0;
      state.proactiveInitialized = true;
    } else {
      // 如果楼层回退或时间倒流（如回档/重新生成），平滑重置基准点
      if (curFloorId >= 0 && state.lastProactiveFloorId >= 0 && curFloorId < state.lastProactiveFloorId) {
        state.lastProactiveFloorId = curFloorId;
      }
      if (Number.isFinite(state.lastProactiveGameMin) && curGameMin < state.lastProactiveGameMin) {
        state.lastProactiveGameMin = curGameMin;
      }
      if (curKey !== state.lastProactiveWorldKey && curKey !== '||') {
        state.lastProactiveWorldKey = curKey;
        state.proactiveTurnGap = (Number(state.proactiveTurnGap) || 0) + 1;
      }

      const floorDelta = (curFloorId >= 0 && state.lastProactiveFloorId >= 0)
        ? Math.max(0, curFloorId - state.lastProactiveFloorId)
        : (Number(state.proactiveTurnGap) || 0);
      const hourDelta = Number.isFinite(state.lastProactiveGameMin)
        ? Math.max(0, (curGameMin - state.lastProactiveGameMin) / 60)
        : 0;

      const mode = state.config.proactiveTriggerMode || 'floor';
      const floorGoal = Math.max(1, Number(state.config.proactiveFloorInterval) || 2);
      const hourGoal = Math.max(1, Number(state.config.proactiveHourInterval) || 3);
      const floorMet = floorDelta >= floorGoal;
      const hourMet = hourDelta >= hourGoal;
      const shouldFire =
        (mode === 'floor' && floorMet) ||
        (mode === 'hour' && hourMet) ||
        (mode === 'either' && (floorMet || hourMet));

      if (
        allowProactive &&
        state.config.enableProactiveMsg &&
        !state.proactiveBusy &&
        shouldFire &&
        (Date.now() - state.lastProactiveAt > 12000)
      ) {
        state.proactiveTurnGap = 0;
        state.lastProactiveFloorId = curFloorId;
        state.lastProactiveGameMin = curGameMin;
        state.lastProactiveWorldKey = curKey;
        void triggerProactiveCharacterMessage(world.当前时间, world.当前地点);
      }
    }
    if (!isTypingInPhone()) render();
  }

  // 当用户主动点击父页面（小手机外部）时，立即释放焦点锁，绝不干扰在酒馆主页面打字
  const onParentPointerDown = e => {
    if (e.target !== host && !host.contains(e.target)) {
      releaseInputLock();
    }
  };

  // 若用户在小手机里锁定了输入框，而酒馆主页面在松手瞬间静默把焦点拉回 #send_textarea 或 body，立刻夺回焦点
  const onParentFocusSteal = e => {
    if (!state.isOpen || !focusShield.lockedInputId) return;
    if (e.target === host) return;
    scheduleFocusReclaim();
  };

  const onResize = () => {
    if (!isTypingInPhone()) {
      applyHostFrameLayout();
      if (state.gamehallFullscreen) render();
    }
  };

  parentDoc.addEventListener('pointerdown', onParentPointerDown, true);
  parentDoc.addEventListener('mousedown', onParentPointerDown, true);
  parentDoc.addEventListener('focusin', onParentFocusSteal, true);
  parentWin.addEventListener('resize', onResize);

  const unsubscribers = [];
  async function boot() {
    try {
      if (typeof waitGlobalInitialized === 'function') await waitGlobalInitialized('Mvu');
    } catch {}

    if (typeof eventOn === 'function') {
      const bind = (evt, fn) => {
        if (!evt) return;
        const off = eventOn(evt, fn);
        if (typeof off === 'function') unsubscribers.push(off);
      };
      if (typeof Mvu !== 'undefined' && Mvu.events) {
        bind(Mvu.events.VARIABLE_INITIALIZED, () => syncFromMvu(false));
        bind(Mvu.events.VARIABLE_UPDATE_ENDED, () => syncFromMvu(true));
      }
      if (typeof tavern_events !== 'undefined') {
        bind(tavern_events.GENERATION_AFTER_COMMANDS, () => syncChatArchivePromptInjection());
        bind(tavern_events.MESSAGE_SENT, () => syncChatArchivePromptInjection());
        bind(tavern_events.MESSAGE_RECEIVED, () => { syncFromMvu(true); syncChatArchivePromptInjection(); });
        bind(tavern_events.MESSAGE_SWIPED, () => syncFromMvu(false));
        bind(tavern_events.MESSAGE_DELETED, () => syncFromMvu(false));
        bind(tavern_events.MESSAGE_EDITED, () => syncFromMvu(false));
        bind(tavern_events.GENERATION_ENDED, () => syncFromMvu(false));
        bind(tavern_events.CHAT_CHANGED, async () => {
          releaseInputLock();
          state.proactiveInitialized = false;
          lastMvuSnapshot = '';
          await syncSaveScopedState(false);
          syncFromMvu(false);
        });
      }
    }

    try { await syncSaveScopedState(false); } catch {}
    syncFromMvu();
    startMvuWatch();
  }

  let cleanedUp = false;
  let booted = false;
  let frameObserver = null;
  let frameWatchTimer = null;
  let mvuWatchTimer = null;
  let mountRetryTimer = null;
  let lastMvuSnapshot = '';

  function ensureIframeRootReady(doc, allowFallback = false) {
    if (!doc) return null;
    let root = doc.getElementById('st-phone-root');
    if (root) return root;
    // 注意：iframe 刚插入 DOM、srcdoc 尚未异步解析完成前，浏览器会先提供一个 readyState === 'complete' 的临时 about:blank 文档。
    // 因此仅在显式超时兜底（allowFallback === true）时才向空白文档注入节点，避免误挂到随后会被 srcdoc 覆盖销毁的 about:blank 上。
    if (allowFallback && doc.readyState === 'complete' && doc.body) {
      try {
        if (!doc.getElementById(STYLE_ID)) {
          const st = doc.createElement('style');
          st.id = STYLE_ID;
          st.textContent = CSS;
          (doc.head || doc.documentElement || doc.body).appendChild(st);
        }
        root = doc.createElement('div');
        root.id = 'st-phone-root';
        doc.body.appendChild(root);
        return root;
      } catch {}
    }
    return null;
  }

  function mountUiInsideIframe(allowFallback = false) {
    if (cleanedUp) return;
    const win = host.contentWindow;
    const doc = host.contentDocument || win?.document;
    // 若已挂载且当前文档仍是同一个有效文档，则跳过；若 srcdoc 后续加载替换了文档，则允许重新绑定与渲染
    if (uiMounted && uiDoc === doc && rootEl && rootEl.isConnected) return;
    const root = ensureIframeRootReady(doc, allowFallback === true);
    if (!win || !doc || !root) return;
    if (mountRetryTimer) {
      try { parentWin.clearInterval(mountRetryTimer); } catch {}
      mountRetryTimer = null;
    }
    uiWin = win;
    uiDoc = doc;
    rootEl = root;
    uiMounted = true;
    injectExternalCssIntoDoc(uiDoc);
    void loadExternalCss();
    bindUiDocumentEvents();
    render();
    if (!booted) {
      booted = true;
      void hydrateStickersFromIdb();
      void hydrateAvatarsFromIdb();
      void hydrateCustomVisitorsFromIdb();
      void boot();
    }
  }

  function onHostLoad() {
    mountUiInsideIframe(false);
  }

  function attachAndMountHost() {
    if (cleanedUp) return;
    if (!parentDoc.body) {
      parentDoc.addEventListener('DOMContentLoaded', attachAndMountHost, { once: true });
      return;
    }
    host.addEventListener('load', onHostLoad);
    loadExternalCss(); loadCampusData(); loadVisitorsData();
    host.srcdoc = HOST_SRCDOC_HTML;
    if (!host.isConnected) parentDoc.body.appendChild(host);
    // 兼容某些环境下 srcdoc 已同步就绪的情况（不启用 about:blank 兜底）
    setTimeout(() => mountUiInsideIframe(false), 0);
    let attempts = 0;
    mountRetryTimer = parentWin.setInterval(() => {
      if (cleanedUp) {
        try { parentWin.clearInterval(mountRetryTimer); } catch {}
        mountRetryTimer = null;
        return;
      }
      const curDoc = host.contentDocument || host.contentWindow?.document;
      if (uiMounted && uiDoc === curDoc && rootEl && rootEl.isConnected) {
        try { parentWin.clearInterval(mountRetryTimer); } catch {}
        mountRetryTimer = null;
        return;
      }
      attempts += 1;
      if (attempts > 60) {
        try { parentWin.clearInterval(mountRetryTimer); } catch {}
        mountRetryTimer = null;
        return;
      }
      // 前 2 秒只等待 srcdoc 真正就绪；超过 2 秒仍无 #st-phone-root 才启用空白文档兜底
      mountUiInsideIframe(attempts >= 20);
    }, 100);
  }
  attachAndMountHost();

  function getMvuSnapshotSafe(sd) {
    try {
      const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : '';
      return `${msgId}||${JSON.stringify(sd || null)}`;
    } catch {
      return '';
    }
  }

  function startMvuWatch() {
    if (mvuWatchTimer) return;
    mvuWatchTimer = parentWin.setInterval(() => {
      if (cleanedUp || !state.isOpen || isTypingInPhone()) return;
      try {
        const fresh = getStatData();
        const snap = getMvuSnapshotSafe(fresh);
        if (snap && snap !== lastMvuSnapshot) {
          lastMvuSnapshot = snap;
          syncFromMvu(false);
        }
      } catch {}
    }, 2500);
  }

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    // 最优先移除悬浮窗与样式节点，确保切卡或关闭脚本时绝不会残留
    try { host.remove(); } catch {}
    try { parentDoc.querySelectorAll('#' + HOST_ID).forEach(el => el.remove()); } catch {}
    try { parentDoc.querySelectorAll('#' + STYLE_ID).forEach(el => el.remove()); } catch {}
    try { releaseInputLock(); } catch {}
    try { if (typeof _homeDragCleanup === 'function') { _homeDragCleanup(); _homeDragCleanup = null; } } catch {}
    try { if (phonePersistTimer) { clearTimeout(phonePersistTimer); phonePersistTimer = null; } } catch {}
    try { if (_cfgDebounceTimer) { clearTimeout(_cfgDebounceTimer); _cfgDebounceTimer = null; } } catch {}
    try {
      [
        'voicePlayTimer',
        'profileToastTimer',
        'jobsToastTimer',
        'dnToastTimer',
        'wishToastTimer',
        'questsToastTimer',
        'stickerStoreToastTimer',
      ].forEach(k => {
        if (state[k]) {
          clearTimeout(state[k]);
          state[k] = null;
        }
      });
    } catch {}
    try { if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; } } catch {}
    try { clearChatArchivePromptInjection(); } catch {}
    try { cleanupAllExtApps(); } catch {}
    try { if (peekAudioCtx) { peekAudioCtx.close(); peekAudioCtx = null; } } catch {}
    try { closeSharedAudioCtx(); } catch {}
    try { closeMediaDb(); } catch {}
    
    try { if (typeof parentWin.__ST_CG_M3_BUBBLE_CLEANUP__ === 'function') parentWin.__ST_CG_M3_BUBBLE_CLEANUP__(); } catch {}
    try { if (frameObserver) { frameObserver.disconnect(); frameObserver = null; } } catch {}
    try { if (frameWatchTimer) { parentWin.clearInterval(frameWatchTimer); frameWatchTimer = null; } } catch {}
    try { if (mvuWatchTimer) { parentWin.clearInterval(mvuWatchTimer); mvuWatchTimer = null; } } catch {}
    try { if (mountRetryTimer) { parentWin.clearInterval(mountRetryTimer); mountRetryTimer = null; } } catch {}
    try { host.removeEventListener('load', onHostLoad); } catch {}
    try { parentDoc.removeEventListener('pointerdown', onParentPointerDown, true); } catch {}
    try { parentDoc.removeEventListener('mousedown', onParentPointerDown, true); } catch {}
    try { parentDoc.removeEventListener('focusin', onParentFocusSteal, true); } catch {}
    try { parentWin.removeEventListener('resize', onResize); } catch {}
    try { window.removeEventListener('pagehide', cleanup); } catch {}
    try { window.removeEventListener('unload', cleanup); } catch {}
    try { window.removeEventListener('beforeunload', cleanup); } catch {}
    try {
      unsubscribers.forEach(fn => { try { fn(); } catch {} });
      unsubscribers.length = 0;
    } catch {}
    if (parentWin.__ST_ANDROID_PHONE_CLEANUP__ === cleanup) {
      try { delete parentWin.__ST_ANDROID_PHONE_CLEANUP__; } catch { parentWin.__ST_ANDROID_PHONE_CLEANUP__ = null; }
    }
  }

  parentWin.__ST_ANDROID_PHONE_CLEANUP__ = cleanup;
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
      frameWatchTimer = parentWin.setInterval(() => {
        if (!frameEl.isConnected) cleanup();
      }, frameObserver ? 2000 : 800);
    }
  } catch {}
})();