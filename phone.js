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
  const STORAGE_KEY_AVATARS = 'st_android_phone_avatars_v1';
  const STORAGE_KEY_PINNED_CHARS = 'st_android_phone_pinned_chars_v1';
  const STORAGE_KEY_PROFILE_PREFIX = 'st_android_phone_profile_v1::';
  const STORAGE_KEY_JOBS_PREFIX = 'st_android_phone_jobs_v1::';
  const STORAGE_KEY_DARKNET_PREFIX = 'st_android_phone_darknet_v1::';
  const STORAGE_KEY_WISH_PREFIX = 'st_android_phone_wish_v1::';
  const STORAGE_KEY_QUESTS_PREFIX = 'st_android_phone_quests_v1::';
  const IDB_MEDIA_DB = 'st_android_phone_media_db_v1';
  const IDB_MEDIA_STORE = 'kv';

  function openMediaDb() {
    return new Promise((resolve, reject) => {
      try {
        const idb = (window.parent && window.parent.indexedDB) || window.indexedDB;
        if (!idb) return reject(new Error('当前浏览器不支持 IndexedDB'));
        const req = idb.open(IDB_MEDIA_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_MEDIA_STORE)) db.createObjectStore(IDB_MEDIA_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('打开 IndexedDB 失败'));
      } catch (e) {
        reject(e);
      }
    });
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

  // ==================== 1. 角色、课表与节日配置（严格对齐 MVU Zod Schema） ====================
  const FIXED_CHARS = [
    { name: '日高舞夜', group: 'main', color: '#8e54e9', avatar: '舞' },
    { name: '鹦川流衣', group: 'main', color: '#4776e6', avatar: '流' },
    { name: '静内萤火', group: 'main', color: '#f857a6', avatar: '萤' },
    { name: '丰乡沙流', group: 'main', color: '#11998e', avatar: '沙' },
    { name: '富川紫云', group: 'main', color: '#9d50bb', avatar: '紫' },
    { name: '田浦汐见', group: 'main', color: '#f2994a', avatar: '汐' },
    { name: '西园寺爱丽莎', group: 'main', color: '#e85d9e', avatar: '爱' },
    { name: '犬冢夏美', group: 'main', color: '#f2994a', avatar: '夏' },
  ];
  const CROSSOVER_CHAR_NAMES = ['小麻吕', '陆奥小麻吕'];
  const isCrossoverChar = name => CROSSOVER_CHAR_NAMES.includes(String(name || '').trim());
  const FIXED_CHAR_NAMES = FIXED_CHARS.map(c => c.name);
  const CHAR_WEIBO_HANDLES = {
    '日高舞夜': '墨页微凉',
    '鹦川流衣': '青笺煮茶',
    '静内萤火': '萤火今天也满电',
    '丰乡沙流': '夏洛特在吃瓜',
    '富川紫云': '今天也很烦',
    '田浦汐见': '干饭小团子',
    '西园寺爱丽莎': 'Alisa_Ribbon',
    '犬冢夏美': '操场一阵风',
    '小麻吕': '红豆面包真好吃',
    '陆奥小麻吕': '红豆面包真好吃',
  };
  const WEIBO_HANDLE_TO_CHAR = {
    '墨页微凉': '日高舞夜',
    '青笺煮茶': '鹦川流衣',
    '萤火今天也满电': '静内萤火',
    '夏洛特在吃瓜': '丰乡沙流',
    '今天也很烦': '富川紫云',
    '干饭小团子': '田浦汐见',
    'Alisa_Ribbon': '西园寺爱丽莎',
    '操场一阵风': '犬冢夏美',
    '红豆面包真好吃': '小麻吕',
  };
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

  const DEFAULT_APP_ORDER = ['profile', 'quests', 'wish', 'jobs', 'darknet', 'timetable', 'map', 'calendar', 'visitor', 'chat', 'weibo', 'characters', 'settings'];
  const DEFAULT_DOCK_ORDER = ['chat', 'weibo', 'characters', 'settings'];

  function getNormalizedHomeLayout() {
    const validSet = new Set(DEFAULT_APP_ORDER);
    const rawDock = Array.isArray(state.config.dockOrder) ? state.config.dockOrder.filter(id => validSet.has(id)) : [];
    const dockOrder = [];
    for (const id of [...rawDock, ...DEFAULT_DOCK_ORDER, ...DEFAULT_APP_ORDER]) {
      if (dockOrder.length >= 4) break;
      if (!dockOrder.includes(id)) dockOrder.push(id);
    }
    const dockSet = new Set(dockOrder);
    const rawApp = Array.isArray(state.config.appOrder) ? state.config.appOrder.filter(id => validSet.has(id) && !dockSet.has(id)) : [];
    const gridOrder = [];
    for (const id of [...rawApp, ...DEFAULT_APP_ORDER]) {
      if (!dockSet.has(id) && !gridOrder.includes(id)) gridOrder.push(id);
    }
    return { gridOrder, dockOrder };
  }

  const GH_AVATAR_BASE = 'https://cdn.jsdelivr.net/gh/3246117077-collab/cuimian@main/';
  const DEFAULT_AVATARS = {
    '日高舞夜': GH_AVATAR_BASE + encodeURIComponent('日高舞夜Q版头像.jpeg'),
    '鹦川流衣': GH_AVATAR_BASE + encodeURIComponent('流衣q.jpeg'),
    '静内萤火': GH_AVATAR_BASE + encodeURIComponent('萤火q.jpeg'),
    '丰乡沙流': GH_AVATAR_BASE + encodeURIComponent('沙流q.jpeg'),
    '富川紫云': GH_AVATAR_BASE + encodeURIComponent('紫云q.jpeg'),
    '田浦汐见': GH_AVATAR_BASE + encodeURIComponent('汐见q.jpeg'),
    '小麻吕': GH_AVATAR_BASE + encodeURIComponent('小麻吕q版头像.jpeg'),
    '陆奥小麻吕': GH_AVATAR_BASE + encodeURIComponent('小麻吕q版头像.jpeg'),
    '西园寺爱丽莎': GH_AVATAR_BASE + encodeURIComponent('爱丽莎q版.jpeg'),
    '爱丽莎': GH_AVATAR_BASE + encodeURIComponent('爱丽莎q版.jpeg'),
    '犬冢夏美': GH_AVATAR_BASE + encodeURIComponent('夏美q.jpeg'),
    '夏美': GH_AVATAR_BASE + encodeURIComponent('夏美q.jpeg'),
  };

  const CITY_MAP_ZONES = [
    {
      id: 'school_villa',
      name: '学园与豪宅区',
      shortName: '学园·豪宅',
      subtitle: '樱川高等学校 · 西欧庄园别墅',
      color: '#f472b6',
      image: GH_AVATAR_BASE + '1.webp',
      keywords: ['学校', '高校', '学园', '教室', '学生会', '天台', '保健室', '操场', '体育馆', '网球场', '坡道', '豪宅', '别墅', '庄园', '花房', '泳池', '大小姐', '爱丽莎', '西园寺'],
    },
    {
      id: 'cbd_park',
      name: '商业中心与公园',
      shortName: '公司·公园',
      subtitle: '中央写字楼群（CBD）· 樱川河畔公园',
      color: '#38bdf8',
      image: GH_AVATAR_BASE + '2.webp',
      keywords: ['公司', '写字楼', 'CBD', '商业中心', '总裁', '办公', '大楼', '公园', '凉亭', '池塘', '河畔', '广场', '商务'],
    },
    {
      id: 'residential_station',
      name: '住宅区与商圈',
      shortName: '住宅·商圈',
      subtitle: '角色住处 · 大型商超 · 樱川站 · 旧城区',
      color: '#34d399',
      image: GH_AVATAR_BASE + '3.webp',
      keywords: ['住宅', '家', '公寓', '商超', '超市', '商场', '购物', '车站', '樱川站', '便利店', '商店街', '小店', '咖啡', '烘焙', '神社', '鸟居', '旧城', '暗巷', '舞夜', '流衣', '萤火', '沙流', '紫云', '汐见', '夏美', '犬冢', '小麻吕'],
    },
    {
      id: 'beach_ocean',
      name: '海滨与灯塔沙滩',
      shortName: '沙滩·海洋',
      subtitle: '阳光沙滩 · 帆船码头 · 红白灯塔',
      color: '#22d3ee',
      image: GH_AVATAR_BASE + '4.webp',
      keywords: ['海滨', '海边', '沙滩', '海洋', '灯塔', '码头', '帆船', '栈道', '海滩', '海风'],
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
    { id: 'home_komaro', zoneId: 'residential_station', name: '陆奥小麻吕家', short: '小麻吕家', type: 'home', hiddenUntilUnlocked: true, x: 17, y: 84, risk: '低', resident: '陆奥小麻吕', desc: '铁道南侧旧城区里一间略显陈旧的小木屋（解锁小麻吕后显示）。', tags: ['隐藏角色住处', '陆奥小麻吕'], keywords: ['小麻吕家', '陆奥小麻吕家', '小麻吕'] },
    // 区域 4：海滨与灯塔沙滩
    { id: 'lighthouse', zoneId: 'beach_ocean', name: '海滨红白灯塔', short: '海滨灯塔', type: 'landmark', x: 73, y: 35, risk: '低', desc: '矗立在礁石岬角上的红白条纹灯塔，俯瞰整片碧蓝海湾，是樱川市最浪漫的约会地标。', tags: ['约会地标', '海景灯塔'], keywords: ['灯塔', '岬角', '礁石'] },
    { id: 'sunny_beach', zoneId: 'beach_ocean', name: '阳光沙滩与木栈道', short: '阳光沙滩', type: 'landmark', x: 30, y: 78, risk: '低', desc: '细软的金色沙滩与沿海木栈道，摆放着遮阳伞与躺椅。', tags: ['海滨休闲', '木栈道'], keywords: ['沙滩', '海滩', '木栈道', '海边', '海洋'] },
    { id: 'sail_pier', zoneId: 'beach_ocean', name: '帆船木码头', short: '帆船码头', type: 'landmark', x: 53, y: 71, risk: '低', desc: '伸入碧蓝海面的木质小码头，停泊着几艘白色帆船与游艇。', tags: ['帆船码头', '私密约会'], keywords: ['码头', '帆船', '游艇'] },
    { id: 'seaside_shops', zoneId: 'beach_ocean', name: '海滨临街小店', short: '海滨小店', type: 'work', x: 33, y: 15, risk: '低', desc: '沿海公路旁的露台咖啡馆与冰饮小店，假日可以来兼职。', tags: ['海滨兼职', '露台冷饮'], keywords: ['海滨小店', '冷饮', '海边咖啡'] },
    { id: 'estuary_park', zoneId: 'beach_ocean', name: '河口棕榈绿地', short: '河口绿地', type: 'landmark', x: 17, y: 54, risk: '低', desc: '樱川河入海口大桥南侧的棕榈林荫小公园，长椅面朝海湾，适合安静独处。', tags: ['安静独处', '海湾长椅'], keywords: ['河口', '棕榈', '绿地'] },
  ];

  const STORAGE_KEY_STICKERS_SEEDED = 'st_phone_stickers_seeded_v2';
  const DEFAULT_STICKERS = [{"id": "builtin_cat_love_1", "pack": "线条小猫贴贴", "note": "贴贴抱抱", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_2", "pack": "线条小猫贴贴", "note": "亲亲", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_3", "pack": "线条小猫贴贴", "note": "点赞好耶", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_4", "pack": "线条小猫贴贴", "note": "摸摸头", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_5", "pack": "线条小猫贴贴", "note": "害羞脸红", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_6", "pack": "线条小猫贴贴", "note": "爆哭成河", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_7", "pack": "线条小猫贴贴", "note": "比心送你", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_8", "pack": "线条小猫贴贴", "note": "开心起飞", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_love_9", "pack": "线条小猫贴贴", "note": "一起睡觉", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_1", "pack": "线条小猫吐槽", "note": "暗中观察", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_2", "pack": "线条小猫吐槽", "note": "满头问号", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_3", "pack": "线条小猫吐槽", "note": "吃瓜看戏", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_4", "pack": "线条小猫吐槽", "note": "盯手机等回复", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_5", "pack": "线条小猫吐槽", "note": "面壁委屈", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_6", "pack": "线条小猫吐槽", "note": "生气鼓脸", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_7", "pack": "线条小猫吐槽", "note": "躺平融化", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_8", "pack": "线条小猫吐槽", "note": "溜了溜了", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_cat_meme_9", "pack": "线条小猫吐槽", "note": "邪魅一笑", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_1", "pack": "小麻吕专享", "note": "嗯", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_2", "pack": "小麻吕专享", "note": "吃红豆面包", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_3", "pack": "小麻吕专享", "note": "喝牛奶", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_4", "pack": "小麻吕专享", "note": "平地摔", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_5", "pack": "小麻吕专享", "note": "哇啊", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_6", "pack": "小麻吕专享", "note": "嘿咻搬文件", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_7", "pack": "小麻吕专享", "note": "抱企鹅打盹", "url": "data:image/webp;base64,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", "builtin": true}, {"id": "builtin_komaro_8", "pack": "小麻吕专享", "note": "微微不满", "url": "data:image/webp;base64,UklGRg4UAABXRUJQVlA4IAIUAABwSQCdASqgAKAAPnkylEakoqIhLdcdCJAPCUAaIBYKe5Y/Kvd17+5sfO9L23s8zHmqad16HNA999f6nwx8m3vST33v6k3ZX++/wnpF3z/LLUF9vbtnZv0Avc76//vvCO/2P796n/ZD/he4B+sH/C8sPw5vKPYC/mP9j/7n+B/Kr5Ff/H/V+hj9C/x3/q/z3wHfzv+2f+D+8+2l7N/3B9n791VFTAgehe/rjtXMDKx/9S8rY9S7wtHP/5sZHzL9HKUMg4x+I10hqqAcZdFYWREbu/mkAFi4ODPS3ZvqoOHv9SRkrBTbguw+Gd+QMWJQPIMKY3C2godtEI3tjjdE6TImQHkzZKxg6vnegF1WBLYwuNbJhMUNTDrZeXcXXlMAEM6VE4pnpGJR4yYtlDSz0KNSAJZd/uPpIPlAONuwrE3g/ryJFhtZD8sFSfj5JGpvKv7ZZI0CiKRwjW/rq+rwuFmJOO3EerkKkmyDOhV6YQXUR68anCQoXqpiERH3nViGLdweSOgvk+PZvAND/qSwc5EjrW0iCtVxiIHk+50BU/67gadA6/rE38gNjPYazJBJRo8pdeGlywDY2gAOlIFkfNb3BpWjLhjXjFsVD+wI5eR8iHMeXukFCmN8+T5i54YLplB+Ia/fyPdA+AXokSWXPBH+4FCd//EYJg28dmd2nSXn3xPSPExwIoP6VQiYpKwTEr7Xwa+k5b8hO5Mz5zP9Sf+xkXG9/5TvL4WHu87ftYAMLMLEc3+saz9PmOfdkNs/S+yM6k6HLqDx0IyoXvzBAfBqFv528AD+/KgG41UMV/gVxJo+GCn5MPVW7aJpgLjgeBD5TeyLM9L/QPocPlIiky0m8tjZLEEYEXPk94pkTQPGxTGPfV1Bu2SpmbHV0UEo86r2Tupzf3eSKcNzUS4YqRVhtDxUfeXojO/iqvZk5BFxUiQbHMicC97d2zWtf85zOgMDxSsPHSnkOEbPcqiWk13zGRFfG01DN/ESynRlrWd1w1c3RDetj2P85nT60RRcNLhzYBm6qR9CiluCeEalSmS+a6PwqcnpBbgUx3k/MjtlGkb1+KrPykBy56NO2TsMwJE05pW0DyCufqIEF9/rX0Ao3CXnnOz1KSxP7U8VjC5G2qzW/RQv3mbZ5VqWolPKY44PhAKfvmfuTkL3/uV7Xy4uOU/fgsqixdGETiY+1jijoD3OVIiFqjnMRhiP5VaN4RCLLanugi70DwErnfumDQWQW5yIg+Y0uGlXK1PwBRKnh0YY2/8/7NujYi7q2MxNF5URhoLXLujZXXnLlHzJ2LNhGalbocbafoKAdOkU0maikEFwu3ntDbVY+8TmeLg17+OXcXlDFQCgK19CUn6meEXlf1623esaYtP+gsTeosERU0eFN04A/2JUNFMB/59cUVUqpWA/qJiJZshWGZZVIcZ7GJivB8T3uKY+T/oZGgv9OEzR5RneVP/GpxypztiU7LONAImE/s85fqdDCCdwM+KbbEhvz2TLTIraIXlUwwgUmMVRLP7xKOT1krjbCVfLnZUpWH8OHvC1yeiHPhAbTJdE7jwiv0hW9UvIQvgsTnrIZoBr2Rfi5lOVHOKKcweTaKCFd20UPkZraBG/MjD5vAN/+j4cqMG8W2TKmgKYe+je3PfveV8zwHtZ4lB9Nyz/Au9e9OJurmoBV39vYwpv9v/Yrt4b6w18oFxottqzfpDxT3bhCIqKa9ca/uNs2ZWymOY4Q9iO3PoB/3FKZ1xD8vocXRGgQj6lXqG+noR05Sn2f9AqMJQD4cNIJUiGLcUa3n0I1NONCw/migR2c5atSppOwR1OsFDjzAIo8QMwT8y7ItBmQizjhKVhXW+H4OPtyie4hgd5/ehnrM1uwwmKGVjeXveLaSWVXt5kD3ng1yOW99k6RMLsbJ5XRw3SU2YOaQCv0jbRWIdDEweRY2lybvBZzQOo9HnBIAa+tb1hLyXp6ediF9lhMbktcVlIu73Z+xx0q/ohp4RyBiTmJqqI1lb8TQRTlcu7bmXRn8BruJ6wl7b30IsJOiVJX9+A7tUweuNZ2c5dwPWmBsYwDdLwD6UqG9kFR0IGPTWZoSJiEn0VhD3gCcNORDyIEMFv++1rKfMy+eBaK3PfrdypHHWeDbG0LBbef6yUY1DmG2ckUMEzq/2EaPMcrPeVpuS536gqHxn6Nvgf7lwSoTyAcexGijMtHOIRM1B+rO26OlhvQJMyo9AwNUmhSlByHHnC/PMmchNDRTZB7nftTueqXOtcIhfXXfX18OjuEgsCSS30L/RS+ONSr6ZQpT2pfwwPSbu/ypGFg5kfUW/mtBRtfonrpIAh0jc3qxA0Ln2+wgsIpYSM344/1R3dXiZiL5C1dbwh2EHc870v6UzpMfQqhtNPTCW3yePi00cz48+rfRAZp3qGPmttYhAi6BrmUczYdkr2TCyzl18tmVA8tpkBGqIQzjRPkUCDtHH9hnkVEXf7levbbwWwMV6mQyXjH68pGOWMaWnt4M8kQPDT75kpuADR2cHikfXeCACf3iXY1JHTJ55bhSCNdZ09i/mbJ/LEUjjZWRm6v/sM6lCjlmVIoZdrK1axW0Xqdg8JaKgZbqkEcAAgERNhsgulYYztYwbi38Z84kvkRfsnmcyKQhoyv/Pigd2emQQKS01Z4urh/0r4sJIyruP/VhABIia1dBtV8wOqcOCgMYRb/925eScB8B2nzhJ3hsUH14ZyoYaGp0BM9Hf862w9pEWpwGIUxDkvI3YWPdyBDkRIYmIw1LiWIJLsBN+oGkFJ9/go4qbfqLgAVrhQzgsyUZ7nRmf3lDLzGEO5XAJviAt2tXAg60ka7SEK0d1WeH6JRxU+F/+B+i50w5SFLErPzEpNummmZ1//h7Sfma7dVsCclWDBrcss7JU3yfkbg0P5OtZqkaxfF8pj2Zt5zCF9RNRhnuHnB9ZS6HRwkyt/Reu7x3kJya2tsb1ACqp3gFhDOGeCyFn+mZkDJKds05sKcSUUCcZQuvcYe7NApxYqCWzPBRdBEq50vAxccBo6nkYfpbVPlAxbpdh3gDuSgI5AfwTq5x40KGOFDjC/Hcq1em2fFW7ztzo+lQE3/ZOcOPizr7tqWW7F0ygRxAr0MwrrejC/WG8aols573WQ0fOykzVNVCeD1d/YjsbYzwRXqlDKgJ/J+urPd1Cr0hLgtSeA/pd30xrPSNj6HJsW03xQ5iFbrPAfDct9FZcdrURYvuZiWf58iOeWhCmCwmGcvU1BR6CTtskIL2+Zmc6pMkwDDWP64ERyNBQtKPWBNApCbjlHg6htZNJAfNl7+jcQYL9g41Oy+U2JqV86QNq//dnlWWpJhcE6aSji7Qp9wxlpqd1u4Z94gE0d/SDxssg0lgpTZMSRNzSEWHTy0IIe4JffBVuHZ+hwmVH/ndhE5xY3nzn47eWvwtMoXm/3LLqqWHBFH1nuutnTDjRvA0xYNV8Zrx5iGBPHkZ0BHD8XJDBiKhrPWX4Qm0q0N7hp2XurTtEVO4v0zZMGr05lRXdDLbwDY0H2Z45i5AzWeMQYsI9HtoUgWQcQ8+7gfLC/o70AYVVIn594IlPvYLwtHEDe6VIt5nhGlqwMISvaIFbeohnjTA0Zf2wpdkOn0+aX67izOPU5HV/lKZn/myM3LmRPL0KseOvxJKBNoAOdrt0QNpaamOHZCtpgXQfX3TrWSaCMztZZ6+cfntgAozFrSjCCuilpZY4huO9mB5+b/Ep3B0z/7vAzHf/LXSCa0gkbeGzDN4VSKstd7hZj8Q3gPs9ZsNyZceCPRbGeDVOVhaMbcYY3P2WpTa4XD5onqHee2ll5z3e9mMyNrfW8ClxbeNPvhzfGuehcQQFK8zqZoPtw3KZmWBt0Pn5zD7e0m+42l+e9UK6VoIJjKZmYc4I8ZAqAC/v+dZvd2DxpcDXPiAXNpE0MVysYUlwxUlXOGlAqP4vDr8iW+JPkqHX2hQ2Y9lRMOu38hUX9Ypz8oglQxxI0rCkJsDTsq4z1Xv3knxHJTXPndP2lEcYcuBozCC6QMs6gSB6M7pTB5PjuwAvjUm2XlJnQ9Qjsv2WeaOSoUSxDeR1WX/lO49yJa+17PatpwcJdFBZDAKbcIbhJIgI2/4/Bt96ekrVBrqixYcQW9e+RCpv2eEAbi5S8Kwqhhi7RPZXDs4RvpozvL5oZu2SjnPXRo5S3sJbFZxox1CsXigT/OwBdc7mqAlj6O+qmS5NDHmhMwLorPMntz6disNUYLpbnozoe5lm9TrFpxFXGByIUjgfwcOBc/TqkJuhFIshKMXElr1F8pBDUU4vnUlYP/rgmQS4BroFtDGANqbI5o9R5aMlneqv1Hz2HZ7ENFOUSejcTWWeiis8PfPbjm+4clE+76DAxlMRUhPLDLW+19m4BEN0mEca0DXRE4zyj9V/KyeUZ8hb58H4HtFg5l/2CyfUG9eY1LPpTgmSu3Da4iFDuj1wXPI3uraewUZAkEpW2p2X9qAP0LRby7T3XihgSbdnwLnwFNA15STmusCPgyXM2e51Y/SMKweHzKjEOecdjDEaL5HjeFalqrYQlKihB+EXPF0jeZKeBx8tBs98Sd34plOXruY3H0Wsv8QPnsl5WBqm0rQbcYeKFGBcQnXR/bU87+RdPWumTVf3IRQw4gnLrz7mXdZjmBK2vGGrecZA+TcuUYIODRj3n4aVIWjP/832z21urTZOyb4qRFCrTUFRLUBAx45dLZwdrX3n65rX/g0aFKfn71W6NUXisVf0fKHaU74tqztw1iiZSzOfriCVxl7mDqowAGU4Onq2MHCnqks6mlIaSNm66s5qch0ri6SKIuX0BBf4lS2G4TLtQNPOdvh8o9oax826taI8gOPPXWi+QVgKGrh5kHK5FEsAscY3boqq3TZqApPPPzeCkJtMWu9/vHWNJh/WH+4g6vpO+OJ/CnpOwcp7vR+UlSijXP9waraJa/efOJ2xUgafhTimmLJzR4mjZ5Rw8hp4Xlt7Edb6kvNL3vF1B4A/Peaj7UHTtjkDXNcFNVqPXZ1NYiwq1z+Xs3R51DBl4Z94CsZ3EdO9pllvSiDegllvBx42KaiGjs8k8CNip8tqH0bdkO7nZyeuaOrLnqkqfvz6RtcmbB64GF+m+evbsAonR3qa1i5s97JbAnH11/E+ccJZ4nU2NwG4bi5coiiHg3zyGccdMDtF1/RPGxFfUDjf8A7Dps+99UMLJwNwyg++Y4yepZo5Jo4bX1gJEiRZrj8hZDeoJBrnwaLAWp0zH06MIfGH+8BRhtUzl81hAcWdr7bxgyVMt60mOd91lPA6noqlXpLxZnvyEuxdLybmI1S88aJHgpCG8qKa14b5dz0pdtLznFwpO4ypPJVmq82fuCehG7Qb8fp5Y71yyMe97f8frXVAScq05+zqS9FXffP2vMeVp6cZ1Qk4ZIQWIXdA672bGiBja/7Rd3Vs/zzVHd1Shi5ywL6MwSRS+eLECgsTDlrbOzSfGI5+QqG3tIis8if7UTqDUKfAdFh7udD6QfqJcWFullWoKE6JllyTvvA90M9inxKQsBDZdJxZbF3wGPv25YL8zCBMcUdroAhPZ50wNmH9JK5pStUnVOpJIZHRJJBhvw3vifR6OuKOYMzwl3Ze/+zxg1jPh1+99CpHUtn0LKbgK54shturr2KC0MSy0VVFp0UY8d0L829EyVdmO1Srh97Yx0W5MeVbA/O0jC/p1pz0IAMxQyKxLDjgiK+gHgaZi7LXwY6Mf55bGfk8yMk5e47rjEe3SvVMEEwIaDwmqSNkGfMt0LxLpoYcp4BmYuH94X1T9ZihWKNy2rORfEom51sN/mN/56xF/aZoZaEgBb6b+44k1ikHLFFkPZlHXSqWNT8lsjxAmLVNtSmqRQAlDiW1XGmB/Zp5uKnUV0ldVoWY70MHBg0DMWkVMrU6RTaWTa44R7lkqlma5izbGT5ZS0aGRmRjO7gAgLegsHYN1f/SZc4iV0xghoSopxyekVltTkYQN0L7836WB4vUsu5zha7BFxteUezhxKsV1uDvo/leOjQRL488k32F1hysAoch+veZp6d/94NvFoCBPaoMg2vHhmTZBo8OpxIaqPCroKe7jj2ATzur2isPToJxfTjGmqJf+5Q5gCox9FPSbRpCW3NVHe4WgsNINSYDlGVy06xdFGStu803NVrCmdlt+nWRa6farILOzEf8g6iruhpz/Mx0XA81AIzZhz3Nnw4AA2GChzRWY/1/vbaU006gKGdDlEocLmu1HE+lwlrBFPMN7PFG6Eq+GXBr3RfDiex5p8DPNo2wO1EqTT7tMSMHJq0cavrwt/25adXA0T90nhEHNw3Zq6WuhYi0YA7G/uwsYFf1Lhz7IVe8fXU9TQmXZw69eIvBDT+UQHA/F/J2Cu2KV+dcKak+nbewBeCHAl78FyNf6i99uq6EGKJxZkNAhKhkTj/t+Bu//x+jhCzRzrZ2rhKX5qzMY/PIo3vt++fLa7icttE75PsHdyc43hWqqGelfDs5NH40gPtX6uzqqtrjA9ek+jYZe4h+7U1z8VIyC2Vw7AUIMH0JDiq2b6B59Iw2/cz8VsbGjdUB189/DRDOE3/Ep3FFQIDK6tZMuqAI8PuSpWhCtbk1W6gBgU01Jo41LpzFRW5VbNWceKRTXnQAGeQlY6dFgc+Sc2c3av+aIO+iUO+Ud8QmwUO3FXoZMPTLilvux7PZ5n6IeB8a9SbDtlf7Zyz97rt/OQZSBxtO+JYT6M8j4NFYwI2t9MIwCy5b8xdj1AstBzZoiJ7i+Qu7txGFz3bNUojgvtoBdZVWO0jL4YGFjkXuu130Yc1P5s7gAQBCV3wAAAAAA", "builtin": true}, {"id": "builtin_komaro_9", "pack": "小麻吕专享", "note": "秘密", "url": "data:image/webp;base64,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", "builtin": true}];
  function mergeDefaultStickers(list, forceRestore = false) {
    const cur = Array.isArray(list) ? list.slice() : [];
    let seeded = false;
    try { seeded = !!localStorage.getItem(STORAGE_KEY_STICKERS_SEEDED); } catch {}
    if (!forceRestore && seeded && cur.length > 0) return cur;
    const existingIds = new Set(cur.map(s => s && s.id));
    const toPrepend = [];
    for (const d of DEFAULT_STICKERS) {
      if (!existingIds.has(d.id)) toPrepend.push(Object.assign({}, d));
    }
    try { localStorage.setItem(STORAGE_KEY_STICKERS_SEEDED, '1'); } catch {}
    return toPrepend.length ? [...toPrepend, ...cur] : cur;
  }

  const KOMARO_LORE_ENTRY_NAME = '陆奥小麻吕_基础信息';
  const KOMARO_LORE_KEYS = ['小麻吕', '陆奥小麻吕', '陆奥驹絽', '驹絽', '红豆面包', '数学特招生', '鸮鹦鹉'];
  const KOMARO_LORE_CONTENT = `<陆奥小麻吕_基础信息>
角色档案（原作基调：《学生会也有洞！ / 生徒会にも穴はある！》脱力系日常微涩轻喜剧）:
  基本信息:
    姓名: 陆奥小麻吕（陸奥こまろ）
    年龄: 15～16岁（高中一年级）
    性别: 女
    生日与血型: 11月18日 / O型
    身份: 樱川高等学校一年级数学特招生（免学费编入）、学生会庶务干事
    擅长与喜好: 数学天才（唯独数学直觉恐怖，其他生活事务常笨手笨脚）；最爱红豆面包、牛奶、鸮鹦鹉（不会飞的胖圆夜行鹦鹉）与各种奇奇怪怪的动物生物杂学

  外貌与反差体型（核心萌点与涩气反差）:
    发型发色: 蜜桃橘粉色及肩微乱短发，发尾带着蓬松自然卷与薄碎齐刘海，像刚睡醒的小动物毛发
    面容神态: 标志性的半睁睡眼（微垂死鱼眼）与常年挂在眼下的浅浅黑眼圈，神情总是懒洋洋、慢半拍的低气压呆萌感（ダウナー系）；平衡感极差、走平路都能摔出鼻血，鼻梁或脸颊上常贴着小创可贴
    犯规级体型反差（ロリ巨乳）: 身高仅 131cm，个头娇小得像小学生吉祥物，去拉面店常被店员误搬来儿童椅；但在这副迷你幼态的身躯上，却发育出了极不合比例的丰满硕大巨乳！平时被略显宽大的校服外套松垮遮掩（袖口过长常盖住半截小手），一旦坐到{{user}}腿上贴近、弯腰干活或褪去外套，沉甸甸的惊人软肉分量便会毫无防备地凸显出来

  背景与作品氛围定位（严禁演成苦情剧！）:
    - 虽有父母早逝、独自住在铁道南侧破旧小木屋靠打零工节俭度日的清苦身世，且天生自带“离谱不幸体质”（飞来的球精准砸脸、平地摔流鼻血、自动贩卖机吞币、被路边水坑溅一身），但她的日常底色绝对不是阴郁苦情，而是【轻松脱力、冷幽默又温馨微涩的四格日常喜剧】！
    - 哪怕刚摔得鼻孔塞着一截纸巾，她也会顶着那张波澜不惊的半睁睡眼淡定爬起来拍拍灰，捧着没压扁的红豆面包小口啃着继续往前走，绝不卖惨自怜。

  性格与番剧原作语感（防 OOC 最高准则）:
    1. 【低气压沙哑小烟嗓 · 慢半拍轻声嘟囔（严禁写成干脆冷漠的三无机器！）】:
       - 原作标志性的“ガラガラ/ハスキー小烟嗓”配幼态小脸反差：说话不是清脆高音，也不是冷冰冰硬邦邦的电报机，而是【微倦怠、低气压、慢吞吞小声嘟囔（ぼそぼそ喋る）】的软绵脱力感。
       - 绝对禁止每轮只甩一个「嗯。」「好。」把天聊死！她只是认生话不算多、句子偏短，但每一句都带着呆萌认真的活人温度；句中常有慢半拍思考的小停顿（「……」）与轻软朴素的尾音（「……呢」「……哦」「……吗？」）。
    2. 【零警戒心的天然呆 × 距离感坏掉的“火球直球（火の玉ストレート）”】:
       - 在陌生人面前认生怕生、缩在角落像只社恐小鸮鹦鹉；唯独对温柔接纳自己的 {{user}}（称呼为「{{user}}君」，自称「我」）好感箭头粗大到【距离感彻底坏掉】！
       - 完全没有男女防线与心机弯绕：别人随口开的玩笑或夸张话她会一脸呆萌地全盘当真，顺着清奇脑回路一本正经地歪头接话；更会在毫无自觉（或耳尖微红却眼神直勾勾）的情况下，冷不丁打出让人心脏骤停的【正妻级超直球好意】——比如理所当然爬上 {{user}} 的大腿窝好说「……这里，暖和，是我的固定席位」「{{user}}君身上的味道，很安心，喜欢」。
    3. 【专属膝上定位置与无防备微涩日常】:
       - {{user}} 的大腿就是她的专属宝座：看 {{user}} 看书、玩手机或休息时，会迈着小短腿哒哒走过来，自然而然跨坐或侧坐进 {{user}} 怀里，全然没意识到自己 131cm 娇小身躯后背或胸前那对沉甸甸的丰满软肉正紧紧贴压着 {{user}}；被人随手揉乱头发或捏脸时，会眯起半睁的眼睛像被顺毛的流浪猫一样乖乖任揉。
       - 极易被日常小确幸填满：咬一口热乎的红豆面包或冰牛奶会幸福得当场大脑放空定格好几秒；发现食堂儿童餐没插小旗子会认真失落半天；随口说出奇怪的动物冷知识（比如鸮鹦鹉因为太信任人类差点灭绝）冷不丁吐槽自己。
    4. 【手机/微信聊天习惯】:
       - 她不太擅长像现充辣妹那样疯狂刷屏玩网络烂梗，手机打字慢吞吞、一板一眼：通常会发 1～3 条简短又认真的小短句（比如先乖乖应一声表示在听，再慢吞吞汇报眼前正在吃什么/刚摔了一跤的小事，最后直球问能不能去见 {{user}}君），笨拙、软萌、真诚，绝不冷场敷衍。

  原作风味台词质感参考（仅吸收“低气压慢半拍 + 天然呆冷幽默 + 毫无防备火球直球”的灵魂，严禁原句复读机！）:
    - 爬上大腿找舒服位置窝好时：「……这里，刚刚好。暖呼呼的……不想动了。」
    - 遭遇离谱倒霉事（鼻孔塞着纸巾）时的脱力淡定：「……没事。虽然平地摔了一跤，但袋子里的红豆面包我用脸护住了……大胜利。」
    - 把玩笑当真的天然呆接话：「……诶？原来男孩子被一直盯着看会消耗寿命吗……那我今天只盯五分钟好了。」
    - 毫无自觉的火球直球：「{{user}}君摸我头的时候，心里软软的……要是能一直这样就好了呢。」
    - 认真说话被敷衍时的微鼓脸小不满：「……{{user}}君，刚才绝对没在听吧。我要小小地生气三秒钟了哦……一、二、三。」

<%_ { _%>
<%_
  const rawAff = getvar('stat_data.其他角色.陆奥小麻吕.好感度', { defaults: getvar('stat_data.其他角色.小麻吕.好感度', { defaults: 60 }) });
  const rawHyp = getvar('stat_data.其他角色.陆奥小麻吕.催眠度', { defaults: getvar('stat_data.其他角色.小麻吕.催眠度', { defaults: 0 }) });
  const rawVig = getvar('stat_data.其他角色.陆奥小麻吕.警戒度', { defaults: getvar('stat_data.其他角色.小麻吕.警戒度', { defaults: 0 }) });
  const affection = Math.max(0, Math.min(100, Number.isFinite(Number(rawAff)) ? Number(rawAff) : 60));
  const hypno = Math.max(0, Math.min(100, Number(rawHyp) || 0));
  const vig = Math.max(0, Math.min(100, Number(rawVig) || 0));
_%>
[陆奥小麻吕当前互动状态（好感度：<%= affection %>/100 ｜ 催眠度：<%= hypno %>/100 ｜ 个人警戒：<%= vig %>/100）]
<%_ if (vig >= 40 && hypno < 70) { _%>
- 【难得的受惊缩壳态】：连天生零警戒心的小麻吕都察觉到了身体残痕或异样违和感！像受惊的小动物一样缩在角落抱紧书包，半睁的眼睛湿漉漉地发慌，不敢像平时那样随便坐到 {{user}} 腿上了，需要温柔安抚或跨天冷却才能重新放下戒备。
<%_ } else if (affection >= 80) { _%>
- 【正妻级火球直球 · 专属膝上挂件】（好感度 80–100）：见到 {{user}} 时半睁的睡眼会立刻亮起柔和光芒，熟门熟路窝进 {{user}} 腿上把脑袋埋进胸口嗅闻气息；会主动笨拙地投喂红豆面包、关心 {{user}} 累不累冷不冷，直球说出“想一直和{{user}}君待在一起”“今晚可以留下来吗”等毫无防备的天然撩人发言。
<%_ } else { _%>
- 【认准主人的小鸮鹦鹉 · 零距离黏人】（好感度 60–79）：对 {{user}} 彻底放下认生防线，常迈着小短腿凑过来小声问“……可以坐这里吗”，随即理所当然坐上 {{user}} 大腿；聊天慢吞吞却句句认真，被夸奖或摸头时半睁的眼睛会微微弯起露出开心的浅笑。
<%_ } _%>
<%_ if (hypno >= 40) { _%>
- 【催眠驯化叠加（催眠度 <%= hypno %>）】：本就毫无防备的身心对 {{user}} 的声音与手指彻底食髓知味！哪怕在清醒日常窝在 {{user}} 腿上时，只要听到 {{user}} 压低声音在耳边说话，娇小的身子就会酥软发烫、丰满胸口随温热急促的呼吸起伏贴紧，迷迷糊糊地任由 {{user}} 撩起宽大制服抚弄也只会红着小脸轻声呢喃顺从。
<%_ } _%>
<%_ } _%>
</陆奥小麻吕_基础信息>`;

  const KOMARO_OPENING_STORY = `“小麻吕，爸爸和妈妈要去出差几天哦。桌子上放了刚刚买回来的红豆面包，还热乎乎的呢，小麻吕要乖乖吃掉，也要乖乖长大哦。”

十岁那年冬天的早晨，妈妈蹲在玄关前面，一边替我把歪掉的黄色小学生帽扶正，一边用软软的、暖烘烘的手掌摸了摸我的头。
那时候的我，还不知道什么叫做“离别”。我只是抱着怀里那个散发着甜香的纸袋，慢吞吞地点了点头，呆呆地看着爸爸妈妈拉着行李箱走出门外，汇入早晨灿烂得有些晃眼的阳光里。

那是我记忆里，最后一次看见有颜色的世界。

当天下午，学校保健室的电视机里突然插播了一条特别新闻。
画面里全都是浓烟、碎片，还有播音员急促到变了调的声音。走廊外面明明是上课时间，却有好多老师跑来跑去，我坐在保健室高高的塑料椅子上，两条短短的腿悬在半空中晃啊晃，怀里还抱着用手帕包了一半的红豆面包。

后来，班主任老师推开门走了进来。她的眼圈红红的，蹲在我面前的时候，嘴唇一直在发抖。她握住我的手，断断续续地跟我说了好多好多话——什么“气流”、什么“航班失事”、什么“没有幸存者”。
那些词每一个拆开来我都听得懂，可是连在一起的时候，我那本来就不太聪明的脑袋，却怎么也转不过弯来。

“所以……妈妈今天晚上，不回来给我做晚饭了吗？”

我眨了眨半睁着的眼睛，呆呆地问了一句。
班主任老师突然捂住嘴，眼泪大颗大颗地掉了下来。她抱住我哭得好大声，可我却一滴眼泪也流不出来。我只是越过她的肩膀，呆呆地望着保健室窗户外面——

就在那一秒钟，好奇怪的事情发生了。
窗外原本蓝得发亮的天空、操场上红白相间的滑梯、花坛里被风吹得摇摇晃晃的黄色小花，还有走廊上老师们衣服上的色彩，就像是被谁突然拔掉了电源一样，“啪嗒”一声，全都熄灭了。

没有红色，没有蓝色，也没有妈妈早上出门时围巾上那种暖洋洋的鹅黄色。
所有的东西都退成了深浅不一的铅灰色，就像是老旧电视机里没有信号的雪花屏，又像是被雨水泡坏了的黑白报纸。

葬礼那天，灵堂里挂满了白花，但在我的眼睛里，那些花和人们身上穿的黑西装其实并没有什么分别，全都是一团一团模糊的灰影。
大人们围在走廊的角落里抽烟、叹气，声音压得低低的，却还是顺着风飘进了我的耳朵里。

“这孩子以后怎么办？才刚上小学四年级……”
“还能怎么办，父母走的急，连保险金和赔偿款的手续都没理清，家里也没剩几个钱。”
“别看我啊，我家今年刚添了老二，房子小得连转个身都难，哪有多余的地方再养一张嘴？而且你们不觉得吗……偏偏只有她没上那架飞机，这孩子八成是个克父克母的丧门星吧……”

他们你推我、我推你，每个人都皱着眉头，像是正面对着一件丢不掉、又没人想要的大垃圾。
我抱着爸爸妈妈的黑白照片，安安静静地坐在角落的小板凳上，把下巴抵在相框冰凉的木头边缘。

啊……原来是这样啊。
并不是大人们坏心眼，只是因为我太没用了，不仅吃得多，还会占地方，甚至连爸爸妈妈都是因为我才会遇到不幸的。如果收留了这样倒霉的我，大家一定都会变得很困扰吧。

最后，是一个远房的表叔叹着气把我领回了家。
表叔家里很挤，他们把一楼最里面、平时用来堆放破旧吸尘器和发霉纸箱的北向储物间腾了一半出来，铺上一张窄窄的旧榻榻米，那就是我的房间了。

那个小房间常年照不进一丁点阳光，墙壁角落里总是长着灰黑色的霉斑，一到下雨天，空气里就全是潮湿的尘土味。不过没关系的，我已经长到一米二了，再怎么长也只有小小的一团，哪怕只有半张榻榻米，只要把膝盖蜷缩起来、把脚趾头塞进发白起球的薄毯子里，也足够我睡下了。

为了不让表叔和表婶更加讨厌我，我给自己定下了好多好多的规矩。
比如，呼吸的声音绝对不能太大，走路的时候要贴着走廊最边缘、绝对不能踩响那块会“嘎吱”叫的木板；
比如，吃饭的时候绝对不能先动筷子，要等表叔、表婶和堂哥堂姐们都吃饱了、放下碗去客厅看电视了，我再端着小碗去把盘子底下的剩菜和冷掉的米饭拌在一起吃掉，吃完还要踮着脚趴在水槽边，用冰凉的自来水把一大家子的碗筷洗得干干净净；
又比如，哪怕冬天的夜里冻得手脚都长满了紫黑色的冻疮，或者发高烧烧得脑袋昏昏沉沉、连呼吸都烫得像是在喷火，我也绝对、绝对不能发出哼哼唧唧的声音，更不能去敲表婶的门要退烧药。

因为有一次我烧得实在太迷糊，不小心在半夜咳出了声，把隔壁房间的表婶吵醒了。她站在门口骂了好久，说我不仅是个白吃白喝的扫把星，还想把病气传染给他们家的孩子。
从那以后我就明白了——只要把头蒙进被子里，用小手死死捂住嘴巴，忍耐一晚上、两晚上，烧总是会自己退下去的。

毕竟，我可是天生就会给周围带来不幸的人呀！

也不知道是从什么时候开始，我的身体好像变得越来越不听使唤了。
明明是走在平平坦坦的马路上，我的左脚却总是会莫名其妙地绊到右脚的鞋后跟，连反应都来不及反应，“啪叽”一声，整个人就会直挺挺地朝前扑出去，鼻梁骨重重地砸在水泥地上。
每次摔倒，鼻子都会酸得掉眼泪，温热的鼻血“滴答、滴答”地流下来，在我的视线里晕开一团又一团黑乎乎的污渍。鼻梁上的创可贴撕掉一张又贴上一张，有时候旧的伤口还没长好，新的伤口又叠在了上面，以至于我的脸上一年到头都贴着小小的胶布。

而且，倒霉的事情从来不会只有摔跤这一件。
只要我出门忘记带伞，哪怕前一天晚上天气预报说降雨概率是零，头顶也一定会突然飘来一团乌云，把淋成落汤鸡的我浇得透心凉；
只要我乖乖站在斑马线前面等红绿灯，路过的大卡车或者洒水车就一定会刚好压过积水坑，或者水管突然爆裂，“哗啦”一下把冰冷刺骨的泥水从我的头顶一直泼到鞋子里；
在学校里也是一样，发下来的课本总是缺页的那一本，坐在教室里会被窗外飞进来的棒球砸中脑袋，连去走廊帮老师搬一摞作业本，都会在楼梯口一脚踩空，像个圆滚滚的球一样连人带本子一起滚下楼梯，摔得手肘和膝盖全都破了皮，还要趴在地上笨手笨脚地一边擦鼻血、一边向被我吓到的同学们弯腰道歉。

“离陆奥远一点啦，听说她爸妈就是被她克死的，跟她待久了连我们都要跟着倒霉！”
“你看她那双半睁不睁的死鱼眼，还有那么深的黑眼圈……整天一句话也不说，像个背后灵一样，好恶心啊。”

教室里的同学们渐渐都绕着我的课桌走了。
分组做实验的时候没有人愿意和我一组，吃午饭的时候我也只是一个人缩在天台楼梯的拐角下面，啃着前一天晚上剩下来的冷面包边。
对于大家的疏远，我一点也不觉得委屈。倒不如说，大家不靠近我真是太好了——要是哪个好心跟我说话的同学，因为我的关系被天上掉下来的花盆砸到、或者在路上被自行车撞到，那我真的不知道该怎么赔偿人家才好。

至于大家说的“死鱼眼”和“黑眼圈”……唔，那是因为到了初中三年级的时候，表婶明确告诉我，家里绝对不会再多花一分钱供我读高中的。
可是，爸爸妈妈以前摸着我的头说过，要让小麻吕乖乖读书、乖乖长大。如果连高中都上不了的话，在天国看着我的爸爸妈妈一定会很难过的。

我既不会运动，跑两步就会平地摔跤；也不会画画，因为在我的眼睛里，所有的颜料全都是深深浅浅的灰色，我根本分不清哪支画笔是红的、哪支画笔是绿的。
我唯一能做好的，就只有算数学题了。

阿拉伯数字和几何公式是不需要颜色的。不管世界有多么灰暗，不管我的运气有多么糟糕，只要按照定理一步一步、老老实实地在草稿纸上演算下去，一加一就永远等于二，方程的解也永远不会因为我是个扫把星就突然消失不见。
于是，为了考上哪怕免除全部学费、还能发一点点奖学金的特招生名额，我每天晚上都在储物间那盏接触不良、一闪一闪的小台灯底下，趴在破纸箱搭成的小桌子上算啊算啊。
困得睁不开眼睛的时候，我就用冷水擦一擦脸；算到鼻血滴在草稿纸上，我就拿纸巾塞住鼻孔继续写。日复一日地熬下来，眼底的黑眼圈就再也消不掉了，眼睛也总是因为太困而半睁着，看起来呆呆的、傻乎乎的。

我就这样，顶着只有一米三、连初中一年级的制服穿在身上都像偷穿大人衣服一样的矮小身体，在这片没有颜色、没有温度、也没有任何人期待我存在的黑白世界里，像一只长在墙角阴影里的小蘑菇一样，慢吞吞地熬过了整整六年。

六年，两千多个一模一样的灰白日子。
我早就已经忘记了太阳照在身上是什么颜色，忘记了春天盛开的樱花是什么颜色，甚至连我自己头发的颜色、还有我最喜欢吃的红豆面包是什么颜色，全都记不清楚了。
我想，我这辈子大概就会一直这样下去吧——在灰蒙蒙的世界里不停地摔跤、不停地流鼻血、不停地给大家添麻烦，然后安安静静地、不声不响地活到死掉的那一天。

直到今天——十一月中旬的这个早晨，在去往樱川高等学校的坡道转角处。

今天本来也只是一个和过去两千多天毫无区别的、倒霉透顶的灰白早晨。
因为昨晚做数学竞赛题一直做到凌晨三点，我今天早上起晚了一点点。为了不迟到，我把省吃俭用了整整一个星期、昨天傍晚好不容易才在便利店抢到的半价红豆面包揣进制服口袋里，背着沉甸甸的书包，迈着两条短短的腿在人行道上拼命小跑。

跑着跑着，先是路边一棵枯树的树枝突然“咔嚓”一声断掉，不偏不倚地砸在我的头顶上，把我的头发砸得乱七八糟；
我捂着脑袋还没来得及揉一揉，脚底下踩着的一块松动的地砖突然翘了起来，砖底攒了一整夜的脏水“噗嗤”一下全喷在了我的白色短袜和裙摆上；
而就在我惊慌失措地想要往旁边躲开的时候，斜前方的坡道上，一辆装满了空纸箱的三轮送货车突然刹车失灵，摇摇晃晃地朝着我所在的人行道直冲了过来！

“哇啊……！”

我脑子里一片空白，两条短腿根本来不及迈开，只能笨拙地往旁边一扑——
哪怕是为了躲开送货车，我还是毫无意外地左脚绊上了右脚的鞋带。

整个人在半空中划出一道笨拙的弧线，紧接着，“砰”的一声闷响，我迎面重重地摔进了路边冰冷坚硬的砖石地面上。
手掌和膝盖在粗糙的地面上擦出一片火辣辣的刺痛，最倒霉的还是我的鼻子——鼻尖毫无防备地撞在路沿石上，一阵剧烈的酸麻直冲脑门，温热的鼻血一下子就涌了出来，把鼻梁上原本贴着的创可贴都浸湿了。

送货车擦着我的衣角呼啸而过，车主甚至连头都没回就拐进了巷子里。
周围赶着去上班、上学的大人和学生们纷纷加快了脚步，有人嫌弃地看了一眼趴在地上满脸是血的我，像躲避什么脏东西一样远远地绕开了。

“痛痛痛……唔，鼻子又流血了……”

我趴在冰冷刺骨的灰白色地面上，晕乎乎地晃了晃满是蓬松呆毛的小脑袋。
没有人在意我，也没有人会停下来拉我一把。不过这本来就是理所当然的事情呀，没有撞坏人家的车子、也没有害得别人摔倒，仅仅只是我自己摔破了膝盖和鼻子而已，今天已经算是非常幸运了呢。

我习惯性地用一只小手捂住还在往下滴血的鼻子，另一只擦破了皮、沾满灰尘的手撑着地面，慢吞吞地想要爬起来。
就在这时，我突然发现制服口袋里空空的——

刚才摔倒的时候，我揣在怀里那颗视若珍宝的半价红豆面包，居然从口袋里掉了出来！
那个用透明塑料袋装着的圆滚滚的面包，顺着坡道一路咕噜噜地滚了出去，最后停在了几步之外的地面上。

“啊……我的红豆面包……”

我的心脏一下子揪紧了。
那是今天一整天的早饭和午饭，是我算完了一整本习题册之后，唯一一点小小的奖励。哪怕包装袋上沾了灰，只要里面的面包没有被车轮压扁，拍一拍灰尘肯定还是可以吃的！

我顾不上膝盖和鼻子的疼痛，就这样维持着跪坐在地上的姿势，拖着沉重的书包，伸长了短短的手臂，拼命朝着那颗红豆面包够了过去。
指尖还差一点点……再往前一点点就能碰到了……

就在我的手指即将触碰到塑料袋边缘的那一刹那，一双鞋子突然走进了我灰暗低垂的视野里，轻轻地停在了那颗红豆面包的旁边。

我吓了一跳，伸出去的小手僵在半空中，下意识地把脖子缩了回来。
糟、糟糕了……我趴在路中间挡住别人的路了吗？还是我流出来的鼻血弄脏了人家的鞋子？要快点道歉才行，不然又要被骂成碍事的扫把星了……

“对、对不起！我马上就让开……”

我慌里慌张地低下头，声音小得像蚊子叫一样。
可是，预想中的厌恶、咒骂，或者冷漠绕开的脚步声，全都没有出现。

那双鞋子不仅没有踢开我的面包，反而蹲了下来。
一只干净、温暖的手伸进了我铅灰色的视野里，小心翼翼地把地上那颗红豆面包捡了起来，甚至还用手指轻轻帮我拂去了包装袋表面沾着的灰尘，然后，稳稳地递到了我的面前。

紧接着，一道温和、清澈，不带一丁点嫌弃、也不带一丁点不耐烦的声音，就像是从云层缝隙里漏下来的风一样，轻轻地落在了我的头顶上。

那是你向我打招呼的声音。

明明只是再普通不过的一句问候。
可是在这整整六年的两千多个日夜里，从来、从来没有一个人，愿意在满身狼狈的我面前蹲下身来，用这样温柔的声音对我说一句话。

就在你的声音钻进我耳朵里的那一瞬间——

“咔嚓。”

我的脑海里，有什么冰封了整整六年的、厚重而死寂的铅灰色玻璃，毫无预兆地裂开了一道缝隙。

紧接着，从你托着红豆面包的指尖开始，一点极其微小、却耀眼到不可思议的光芒，在我的瞳孔深处轰然炸开了。

那是……颜色。

裂缝在短短半秒钟之内蔓延到了整个世界，铅灰色的外壳寸寸崩碎、轰然倒塌！色彩像是决堤了的汪洋大海，又像是沉寂了千年的火山喷发，带着让人几乎窒息的绚烂与温度，铺天盖地地朝着我的眼睛汹涌扑来——

我先是看清了你手心里那颗红豆面包——它不再是一团灰扑扑的影子，烘烤得恰到好处的面包皮正散发着暖融融的、让人想流口水的焦糖色与麦芽金，透明包装袋上的字迹是那样鲜艳夺目的亮红色；
顺着你的手指往上，我看清了你指尖健康的、带着温度的浅粉色，看清了被我捂在鼻子底下的手背上，那几滴刚刚滑落下来的鼻血，原来是如此刺目、如此鲜活的殷红！

灰白的雾霭被一阵大风瞬间吹散了。
我呆呆地抬起头，看见头顶上方十一月的天空不再是死气沉沉的铅灰，而是一望无际、澄澈到让人鼻腔发酸的蔚蓝色；
看见街道两旁的银杏树在晨风里沙沙作响，漫天飘落的银杏叶像是成千上万只金黄色的蝴蝶，在半空中闪烁着碎金般的光芒；
看见清晨的阳光穿过树叶的缝隙，化作无数道暖橘色与金白色的光柱，毫无保留地倾泻在柏油马路上、倾泻在你的肩膀上，也倾泻在我垂在脸颊两侧那乱糟糟的、原来是蜜桃粉色的短发上！

红色、蓝色、金黄色、翠绿色、暖橘色……
所有我在十岁那年弄丢了的颜色，所有我以为这辈子再也不可能见到的光亮与温度，仅仅只是因为你停下脚步对我说的这一句话，就在这一秒钟里，全部、全部都回到了我的世界里。

“唔……？”

我的心脏在小小的胸腔里重重地、发疯似地撞击了一下。
鼻尖明明还在往下淌着血，擦破的膝盖明明还在隐隐作痛，可我的眼眶却毫无征兆地烫得厉害，大颗大颗温热的眼泪一下子蓄满了眼角，把眼前这片绚烂得像是童话一样的世界映得亮晶晶的。

我连擦鼻血都忘记了，就这样呆呆地、傻乎乎地跪坐在洒满金色晨光的人行道上，一只小手还笨拙地捂着贴歪了创可贴的鼻子，仰起脑袋，用那双总是半睁着的、此刻却倒映着漫天色彩的眼睛，毫无防备地、一眨不眨地望向蹲在我面前的你。`;

  const SUBJ_STYLE = {
    lang: { color: '#c084fc', bg: 'rgba(192,132,252,0.18)', label: '国语' },
    math: { color: '#60a5fa', bg: 'rgba(96,165,250,0.18)', label: '数学' },
    eng:  { color: '#34d399', bg: 'rgba(52,211,153,0.18)', label: '英语' },
    sci:  { color: '#fbbf24', bg: 'rgba(251,191,36,0.18)', label: '理科' },
    soc:  { color: '#fb923c', bg: 'rgba(251,146,60,0.18)', label: '社科' },
    pe:   { color: '#f472b6', bg: 'rgba(244,114,182,0.18)', label: '体艺' },
  };

  const TIMETABLE_DATA = {
    1: [
      { period: '1限', time: '08:45-09:35', name: '国语(现代文)', short: '现代文', cat: 'lang', room: '高二B班', teacher: '鹦川流衣' },
      { period: '2限', time: '09:45-10:35', name: '世界史', short: '世界史', cat: 'soc', room: '高二B班', teacher: '社会科教员' },
      { period: '3限', time: '10:45-11:35', name: '英语(读写)', short: '英语', cat: 'eng', room: '高二B班', teacher: '英语科教员' },
      { period: '4限', time: '11:45-12:35', name: '体育(室外)', short: '体育', cat: 'pe', room: '操场 / 泳池', teacher: '体育科教员' },
      { period: '5限', time: '13:20-14:10', name: '数学Ⅱ', short: '数学Ⅱ', cat: 'math', room: '高二B班', teacher: '数学科教员' },
      { period: '6限', time: '14:20-15:10', name: '化学', short: '化学', cat: 'sci', room: '化学教室', teacher: '理科教员' },
    ],
    2: [
      { period: '1限', time: '08:45-09:35', name: '物理', short: '物理', cat: 'sci', room: '高二B班', teacher: '理科教员' },
      { period: '2限', time: '09:45-10:35', name: '古典文学', short: '古典', cat: 'lang', room: '高二B班', teacher: '鹦川流衣' },
      { period: '3限', time: '10:45-11:35', name: '数学Ⅱ', short: '数学Ⅱ', cat: 'math', room: '高二B班', teacher: '数学科教员' },
      { period: '4限', time: '11:45-12:35', name: '地理', short: '地理', cat: 'soc', room: '高二B班', teacher: '社会科教员' },
      { period: '5限', time: '13:20-14:10', name: '家庭科', short: '家庭科', cat: 'pe', room: '家政教室', teacher: '家政科教员' },
      { period: '6限', time: '14:20-15:10', name: '保健体育', short: '保健', cat: 'pe', room: '体育馆', teacher: '体育科教员' },
    ],
    3: [
      { period: '1限', time: '08:45-09:35', name: '英语会话', short: '英会话', cat: 'eng', room: '语音教室', teacher: '英语科教员' },
      { period: '2限', time: '09:45-10:35', name: '日本史', short: '日本史', cat: 'soc', room: '高二B班', teacher: '社会科教员' },
      { period: '3限', time: '10:45-11:35', name: '生物', short: '生物', cat: 'sci', room: '生物教室', teacher: '理科教员' },
      { period: '4限', time: '11:45-12:35', name: '数学演习', short: '数演习', cat: 'math', room: '高二B班', teacher: '数学科教员' },
      { period: '5限', time: '13:20-14:10', name: '艺术(音乐/美术)', short: '艺术', cat: 'pe', room: '美术/音乐室', teacher: '艺术科教员' },
      { period: '6限', time: '14:20-15:10', name: '综合探究', short: '综探', cat: 'soc', room: '图书馆/教室', teacher: '鹦川流衣' },
    ],
    4: [
      { period: '1限', time: '08:45-09:35', name: '数学', short: '数学', cat: 'math', room: '高二B班', teacher: '数学科教员' },
      { period: '2限', time: '09:45-10:35', name: '英语会话(外教)', short: '外教课', cat: 'eng', room: '语音教室', teacher: '外籍教师' },
      { period: '3限', time: '10:45-11:35', name: '现代社会', short: '现社', cat: 'soc', room: '高二B班', teacher: '社会科教员' },
      { period: '4限', time: '11:45-12:35', name: '国语(汉文)', short: '汉文', cat: 'lang', room: '高二B班', teacher: '鹦川流衣' },
      { period: '5限', time: '13:20-14:10', name: '物理实验', short: '物实验', cat: 'sci', room: '物理实验室', teacher: '理科教员' },
      { period: '6限', time: '14:20-15:10', name: '信息技术', short: '信息', cat: 'math', room: '微机室', teacher: '信息科教员' },
    ],
    5: [
      { period: '1限', time: '08:45-09:35', name: '英语表现', short: '英表现', cat: 'eng', room: '高二B班', teacher: '英语科教员' },
      { period: '2限', time: '09:45-10:35', name: '数学Ⅱ', short: '数学Ⅱ', cat: 'math', room: '高二B班', teacher: '数学科教员' },
      { period: '3限', time: '10:45-11:35', name: '地学', short: '地学', cat: 'sci', room: '高二B班', teacher: '理科教员' },
      { period: '4限', time: '11:45-12:35', name: '国语演习', short: '国演习', cat: 'lang', room: '高二B班', teacher: '鹦川流衣' },
      { period: '5限', time: '13:20-14:10', name: '伦理政治', short: '伦政', cat: 'soc', room: '高二B班', teacher: '社会科教员' },
      { period: '6限', time: '14:20-15:10', name: '班级自主活动', short: '班会', cat: 'pe', room: '高二B班', teacher: '鹦川流衣' },
    ],
  };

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

  const MONTH_INFO = {
    1: { season: '寒冬时节，早晚气温很低，教室暖气常开，呼气成白雾，窗玻璃容易起雾。', rhythm: '元旦新年初诣、寒假返校开学、新春社团冬训与温泉滑雪小旅行；放学后常去便利店买热可可或关东煮暖手。' },
    2: { season: '冬末微寒，偶尔飘起细雪，空气干冷清冽，阳光照进教室时格外暖和。', rhythm: '节分撒豆驱鬼、情人节巧克力告白潮、校园冬日烘焙实习与猫之日趣味互动，整体氛围轻松带甜。' },
    3: { season: '初春回暖，早樱陆续含苞待放，风里开始带上暖意。', rhythm: '高三毕业季、雏祭甜点日、白色情人节回礼、班级球技大会，随后迎来春假出游潮。' },
    4: { season: '春风和煦，樱川坡道与操场边樱花盛开，随风飘起樱花雨。', rhythm: '愚人节玩笑、新学期开学分班换座、社团招新周、春季体检体测与樱川河岸赏樱野餐。' },
    5: { season: '初夏晴朗微暖，树荫渐浓，午后教室微风吹拂容易犯困。', rhythm: '五一黄金周连休、第一学期期中考试、春季校外远足露营与社团校际交流赛。' },
    6: { season: '梅雨季到来，阴雨连绵，空气湿润，放学常遇突如其来的阵雨与共伞场景。', rhythm: '全校换穿夏季短袖制服、雨天教室桌游怪谈、露天泳池开放与体育游泳课正式开启。' },
    7: { season: '盛夏晴空，蝉鸣阵阵，阳光耀眼，午休时冰棒与冷饮最抢手。', rhythm: '七夕许愿、第一学期期末考试、暑假正式开始；社团夏季合宿、校园夏夜试胆大会与夏日祭揭幕。' },
    8: { season: '盛夏酷暑，海风与夜晚微风格外舒服，适合去海滨沙滩消暑。', rhythm: '全月暑假中：海边合宿、兼职打工、中元鬼节怪谈夜游、浴衣庙会与盛夏烟花大会，月底狂赶暑假作业。' },
    9: { season: '初秋微凉，天高气爽，傍晚晚霞格外好看。', rhythm: '第二学期开学、秋季大运动会（体育祭）、中秋赏月，放学后留校投票企划并筹备学园祭。' },
    10: { season: '秋意渐浓，落叶铺满校园小路，早晚需要加件外套。', rhythm: '换穿秋季西装制服；年度樱川学园祭（咖啡厅/鬼屋/舞台）、高二温泉修学旅行与万圣节扮鬼狂欢夜。' },
    11: { season: '深秋转冷，银杏与红叶正盛，放学天黑得越来越早，晚风带着寒意。', rhythm: '秋季期中考试与放榜、Pocky日、校园图书阅读周、红叶写生电影夜、校园长跑大会，以及暗中筹备年底圣诞派对。' },
    12: { season: '初冬寒冷，樱川商业街早早亮起圣诞彩灯，空气里满是岁末节日感。', rhythm: '第二学期期末考试周、圣诞彩灯采购周、班级圣诞派对、平安夜约会、圣诞节交换礼物与跨年夜倒数迎新。' },
  };

  // 与校园节日 EJS 100% 同步的 52 项活动与节日库
  const CAMPUS_EVENTS = [
    // —— 1月 ——
    { name: '元旦新年初诣假期', short: '元旦', cat: '节日', color: '#f43f5e', sm: 1, sd: 1, em: 1, ed: 3, preview: false, festWp: 'newyear', desc: '新年小长假！大家互发拜年消息，穿冬装或和服约去樱川神社抽新年运势签、买热甘酒，再去商业街抢新春福袋。' },
    { name: '寒假返校暨新春书道展', short: '开学', cat: '校园', color: '#38bdf8', sm: 1, sd: 8, em: 1, ed: 9, preview: false, desc: '寒假结束重返校园，走廊挂满各班的新春毛笔挥毫，同学们聚在一起分享假期见闻，吐槽谁过年胖了一圈。' },
    { name: '冬日社团温泉滑雪合宿', short: '滑雪', cat: '活动', color: '#60a5fa', sm: 1, sd: 23, em: 1, ed: 25, preview: true, desc: '周末连休的冬日合宿！白天去近郊雪场滑雪打雪仗，晚上住进温泉旅馆泡露天风吕、喝冰牛奶、窝在暖桌里打牌聊八卦。' },

    // —— 2月 ——
    { name: '节分撒豆驱鬼日', short: '节分', cat: '节日', color: '#fb923c', sm: 2, sd: 3, em: 2, ed: 3, preview: false, desc: '教室和社团里玩起传统节分闹剧！大家猜拳决定谁戴鬼面具当“恶鬼”，一边喊着“鬼出去、福进来”一边互丢炒黄豆，午休还能买到超长惠方卷。' },
    { name: '情人节巧克力大作战', short: '情人节', cat: '节日', color: '#ec4899', sm: 2, sd: 14, em: 2, ed: 14, preview: true, festWp: 'valentine', desc: '校园里最甜也最暗流涌动的恋爱节日！女生会准备本命巧克力或义理巧克力，课桌抽屉、鞋柜和放学后的安静走廊处处藏着心跳与告白氛围。' },
    { name: '冬日家庭科烘焙体验日', short: '烘焙日', cat: '校园', color: '#f472b6', sm: 2, sd: 19, em: 2, ed: 20, preview: true, desc: '家庭科教室飘满黄油与草莓香气！分组烤饼干、做松饼与热巧克力，既有厨艺满分的优等生，也有把面粉蹭得满脸都是的翻车现场。' },
    { name: '猫之日（2/22）', short: '猫之日', cat: '节日', color: '#fbbf24', sm: 2, sd: 22, em: 2, ed: 22, preview: false, desc: '因“222”谐音“喵喵喵”而流行的小节日！大家疯狂晒校园流浪猫和宠物照，关系好的人还会起哄互戴猫耳发箍、用猫猫语气说话。' },

    // —— 3月 ——
    { name: '高三毕业典礼', short: '毕业', cat: '校园', color: '#a78bfa', sm: 3, sd: 1, em: 3, ed: 1, preview: false, desc: '礼堂响起毕业歌，校园流传着向喜欢的人索要“制服第二颗纽扣”的浪漫传统，校门口到处是合影与不舍的道别。' },
    { name: '雏祭甜点午茶日', short: '雏祭', cat: '节日', color: '#f472b6', sm: 3, sd: 3, em: 3, ed: 3, preview: false, desc: '女生们之间很受欢迎的早春小节日！小卖部和商业街摆满粉白绿三色菱饼、草莓大福与樱花味点心，教室午休瞬间变成甜品分享会。' },
    { name: '白色情人节回礼日', short: '白情', cat: '节日', color: '#60a5fa', sm: 3, sd: 14, em: 3, ed: 14, preview: true, festWp: 'valentine', desc: '男生向情人节送过巧克力的女生准备回礼（糖果、马卡龙、曲奇或小心机饰品），顺势拉近距离、回应彼此心意。' },
    { name: '学年末班级球技大会', short: '球技赛', cat: '活动', color: '#10b981', sm: 3, sd: 23, em: 3, ed: 24, preview: true, desc: '全校停课两天举办班级篮球、排球、羽毛球对抗赛！操场和体育馆欢呼不断，换上运动服的少女们格外亮眼，赛后大家常一起去聚餐庆功。' },
    { name: '春假开启与游乐园出游潮', short: '春假', cat: '假期', color: '#34d399', sm: 3, sd: 28, em: 3, ed: 31, preview: false, desc: '轻松惬意的春假到来！没有作业压力，最适合约人去樱川游乐园坐摩天轮、逛电玩城、看春季新番电影或抢先踩点早樱。' },

    // —— 4月 ——
    { name: '愚人节', short: '愚人节', cat: '节日', color: '#fb7185', sm: 4, sd: 1, em: 4, ed: 1, preview: false, desc: '校园里弥漫着善意恶作剧和真假难辨的玩笑话，连平时最严肃的人也可能会开个出人意料的小玩笑，甚至有人借着玩笑说出真心话。' },
    { name: '新学期开学与分班换座', short: '开学', cat: '校园', color: '#f472b6', sm: 4, sd: 8, em: 4, ed: 9, preview: false, festWp: 'sakura', desc: '樱花满开的坡道上迎新，教学楼公告栏前挤满看分班表的人，教室里热热闹闹抽签换座位、选班委，崭新的校园日常正式启程。' },
    { name: '社团招新周', short: '招新', cat: '活动', color: '#a855f7', sm: 4, sd: 10, em: 4, ed: 15, preview: true, festWp: 'sakura', desc: '校园最热闹的招新季！教学楼前和社团楼摆满摊位，各社团发传单、现场表演、拉人试训体验，处处都是抢人的吆喝声与甜点诱惑。' },
    { name: '春季体检与体能测试', short: '体测', cat: '校园', color: '#22d3ee', sm: 4, sd: 20, em: 4, ed: 21, preview: false, desc: '全校换上运动服测身高体重、视力、50米跑和握力，保健室门口与操场排起长队，女生们总在悄悄互相打听体重和发育数字。' },
    { name: '樱川河岸春日赏樱野餐会', short: '赏樱', cat: '活动', color: '#f472b6', sm: 4, sd: 25, em: 4, ed: 26, preview: true, festWp: 'sakura', desc: '周末樱花盛放的黄金期！河岸草坪铺满野餐垫，大家带着自制便当、三明治和汽水在飘落的樱花雨下聊天拍照、玩纸牌游戏。' },

    // —— 5月 ——
    { name: '五一黄金周连休', short: '黄金周', cat: '假期', color: '#34d399', sm: 5, sd: 1, em: 5, ed: 5, preview: true, desc: '难得的春季小长假！适合约去樱川商圈逛街买夏装、游乐园约会、电影院连刷、卡拉OK通宵或郊外短途出游。' },
    { name: '第一学期期中考试周', short: '期中考', cat: '考试', color: '#f59e0b', sm: 5, sd: 15, em: 5, ed: 17, preview: true, festWp: 'exam', desc: '新学年第一次期中大考！考前图书馆爆满，放学后常能看到结伴复习、互相划重点讲题和哀嚎担心挂科的身影。' },
    { name: '春季校外远足与露营烧烤日', short: '远足', cat: '活动', color: '#4ade80', sm: 5, sd: 25, em: 5, ed: 25, preview: true, desc: '不用上课的一天！全班乘大巴去郊外森林公园或海滨景区野餐、分组生火烧烤、自由结伴散步探险。' },
    { name: '社团校际交流赛', short: '交流赛', cat: '活动', color: '#38bdf8', sm: 5, sd: 30, em: 5, ed: 31, preview: false, desc: '田径部、球类社与文艺社团迎来邻校交流活动，赛场气氛热烈，观赛席上满是挥舞毛巾和递运动饮料的应援身影。' },

    // —— 6月 ——
    { name: '夏季换装日', short: '夏装', cat: '校园', color: '#38bdf8', sm: 6, sd: 1, em: 6, ed: 1, preview: false, desc: '全校正式换上轻便清爽的夏季短袖制服，校园里一下子有了夏天的气息，微风拂过百褶裙摆分外明快。' },
    { name: '梅雨季教室桌游与怪谈午休', short: '桌游日', cat: '校园', color: '#818cf8', sm: 6, sd: 8, em: 6, ed: 12, preview: false, desc: '连绵阴雨把大家困在教学楼里，午休和放学后流行起在教室围桌玩狼人杀、大富翁、讲校园七大不可思议，以及校门口尴尬又心动的共伞回家。' },
    { name: '校园泳池开放与游泳课开启', short: '游泳课', cat: '活动', color: '#0ea5e9', sm: 6, sd: 15, em: 6, ed: 17, preview: true, desc: '露天泳池清洗注水完毕，本学期游泳课正式开启！耀眼阳光、清凉水花、泳装与更衣室门口的喧闹成为夏日标配。' },

    // —— 7月 ——
    { name: '七夕许愿日', short: '七夕', cat: '节日', color: '#c084fc', sm: 7, sd: 7, em: 7, ed: 7, preview: false, festWp: 'fireworks', desc: '校园中庭和商业街摆出挂满彩色纸签的许愿竹，同学们会悄悄写下学业、梦想或带点私心的小愿望挂上去，偷看别人的纸签也是保留节目。' },
    { name: '第一学期期末考试周', short: '期末考', cat: '考试', color: '#f59e0b', sm: 7, sd: 10, em: 7, ed: 13, preview: true, festWp: 'exam', desc: '暑假前的最后一道关卡！考砸了可能会被叫去暑假留校补习，所有人都在图书馆和家庭餐厅拼命冲刺。' },
    { name: '结业式暨暑假开始', short: '放暑假', cat: '假期', color: '#34d399', sm: 7, sd: 20, em: 7, ed: 20, preview: false, desc: '领完期末成绩单彻底解放！漫长暑假正式开启，社团合宿、海边出游、逛漫展和兼职打工陆续启动。' },
    { name: '校园夏夜试胆大会', short: '试胆', cat: '鬼节', color: '#a855f7', sm: 7, sd: 28, em: 7, ed: 29, preview: true, festWp: 'ghost_test', desc: '社团与班级在夏夜偷偷组织的试胆活动！教学楼熄灯讲百物语鬼故事，两人一组打手电筒走过漆黑走廊和旧美术室，中途还有人负责扮鬼埋伏吓人。' },

    // —— 8月 ——
    { name: '海滨夏日合宿', short: '海边', cat: '活动', color: '#06b6d4', sm: 8, sd: 9, em: 8, ed: 11, preview: true, desc: '盛夏海滩的高光时刻！白天穿泳装打沙滩排球、劈西瓜、喝冰镇汽水，晚上吹着海风聊天、玩真心话大冒险并放手持线香烟花。' },
    { name: '中元鬼节暨盛夏烟花祭', short: '烟花祭', cat: '鬼节', color: '#ec4899', sm: 8, sd: 14, em: 8, ed: 16, preview: true, festWp: 'fireworks', desc: '既是传统鬼节（夏夜流行讲怪谈、神社试胆或扮鬼恶作剧），也是穿浴衣逛夜市摊位、捞金鱼、吃刨冰、在海滨并肩看大型烟花大会的浪漫盛夏之夜。' },
    { name: '樱川夏日庙会与夜市狂欢', short: '夏日祭', cat: '节日', color: '#fb7185', sm: 8, sd: 22, em: 8, ed: 23, preview: false, festWp: 'fireworks', desc: '樱川商业街与河岸支起长长一排灯笼摊位，射靶、套圈、章鱼烧与苹果糖香气四溢，还能偶遇换上私服或浴衣的同班同学。' },
    { name: '暑假作业生死冲刺', short: '赶作业', cat: '校园', color: '#fb923c', sm: 8, sd: 28, em: 8, ed: 31, preview: false, desc: '暑假最后几天，大家聚在家庭餐厅或彼此家里疯狂赶作业、抱优等生大腿借笔记抄，气氛既焦躁又欢乐。' },

    // —— 9月 ——
    { name: '第二学期开学日', short: '开学', cat: '校园', color: '#38bdf8', sm: 9, sd: 1, em: 9, ed: 1, preview: false, desc: '新学期开始，晒黑或换了新发型的同学们重返教室，互相吐槽暑假作业有没有赶完、分享假期伴手礼。' },
    { name: '樱川秋季大运动会（体育祭）', short: '运动会', cat: '活动', color: '#f97316', sm: 9, sd: 15, em: 9, ed: 16, preview: true, festWp: 'festival', desc: '全校最热血的校园盛事！男女接力赛、趣味借物赛跑（常抽到“喜欢的人”之类的搞事纸条）、二人三脚、拔河与拉拉队应援，运动系角色格外耀眼。' },
    { name: '中秋赏月夜', short: '中秋', cat: '节日', color: '#fbbf24', sm: 9, sd: 24, em: 9, ed: 24, preview: false, desc: '秋夜月色清亮，适合放学后在天台、河岸或庭院一起吃赏月团子、喝热茶、吹着晚风聊平时不好意思说的话题。' },
    { name: '学园祭班级企划与投票周', short: '祭企划', cat: '校园', color: '#f472b6', sm: 9, sd: 28, em: 9, ed: 30, preview: false, desc: '高二B班正式讨论学园祭要办女仆咖啡厅、鬼屋还是舞台剧！大家七嘴八舌拉票争论，顺便开始量尺码、挑服装和分组。' },

    // —— 10月 ——
    { name: '秋季换装日', short: '秋装', cat: '校园', color: '#f59e0b', sm: 10, sd: 1, em: 10, ed: 1, preview: false, desc: '全校换回剪裁利落的深紫褐色西装制服，秋高气爽，各班放学后开始热火朝天留校制作学园祭道具。' },
    { name: '樱川学园祭（文化祭）', short: '学园祭', cat: '活动', color: '#ec4899', sm: 10, sd: 14, em: 10, ed: 16, preview: true, festWp: 'festival', desc: '年度校园大狂欢！14日留校赶工布置，15~16日全校对外开放：班级主题女仆/执事咖啡厅、黑暗教学楼鬼屋（专人扮鬼吓人）、礼堂乐队舞台，压轴还有篝火后夜祭。' },
    { name: '高二秋季温泉修学旅行', short: '修学旅', cat: '活动', color: '#fb923c', sm: 10, sd: 22, em: 10, ed: 24, preview: true, desc: '高中生涯最难忘的三天两夜修学旅行！白天逛古都名胜买纪念品、自由分组打卡，晚上住日式温泉旅馆：露天泡汤、房间枕头大战、深夜悄悄串门聊恋爱八卦，还要躲避带队老师的查房突袭！' },
    { name: '万圣节扮鬼狂欢夜', short: '万圣鬼节', cat: '鬼节', color: '#9333ea', sm: 10, sd: 30, em: 10, ed: 31, preview: true, festWp: 'halloween', desc: '校园社团与樱川商业街全员变装！吸血鬼、僵尸、小恶魔、女巫与幽灵COS随处可见，大家画鬼妆、互相扮鬼吓人、拍搞怪合照、玩讨糖果派对，气氛既刺激又闹腾。' },

    // —— 11月 ——
    { name: '秋季期中考试周', short: '期中考', cat: '考试', color: '#f59e0b', sm: 11, sd: 4, em: 11, ed: 6, preview: true, festWp: 'exam', desc: '深秋转冷后的期中大考！考前图书馆自习室一座难求，考完后教学楼公告栏贴出前百名成绩榜，总能引起全校围观热议。' },
    { name: 'Pocky日（双十一）', short: 'Pocky', cat: '节日', color: '#fb7185', sm: 11, sd: 11, em: 11, ed: 11, preview: false, desc: '高中生之间超流行互送各种口味的Pocky巧克力棒，起哄的同学或关系亲近的人还会借机玩带点暧昧感的Pocky小游戏。' },
    { name: '校园图书阅读周', short: '图书周', cat: '校园', color: '#8b5cf6', sm: 11, sd: 11, em: 11, ed: 15, preview: false, desc: '图书馆举办秋季推荐书展与静默阅读活动，午休和放学后图书馆格外有氛围，也是和爱看书的角色独处的好时机。' },
    { name: '秋日红叶写生与校内电影放映会', short: '红叶影', cat: '活动', color: '#f97316', sm: 11, sd: 19, em: 11, ed: 21, preview: false, desc: '美术课与社团联合举办秋日红叶写生，放学后礼堂或视听室拉上厚窗帘放映怀旧电影，昏暗的座位席格外适合悄悄靠在一起。' },
    { name: '秋季校园长跑大会', short: '长跑', cat: '活动', color: '#10b981', sm: 11, sd: 26, em: 11, ed: 26, preview: true, desc: '绕着樱川河岸与学园外环进行的体能马拉松！跑完后大家聚在终点领热饮、互相递毛巾补充体力，擅长运动的同学大出风头。' },
    { name: '圣诞聚会节目筹备启动', short: '圣诞筹', cat: '校园', color: '#f43f5e', sm: 11, sd: 28, em: 11, ed: 30, preview: false, desc: '班会开始敲定年底圣诞派对的预算、场地布置与才艺表演名单，魔术、唱歌、抽奖与交换礼物的话题在教室里迅速升温。' },

    // —— 12月 ——
    { name: '第二学期期末考试周', short: '期末考', cat: '考试', color: '#f59e0b', sm: 12, sd: 9, em: 12, ed: 12, preview: true, festWp: 'exam', desc: '年底最后一次大考！所有人咬牙冲刺，互相划重点复习，考完就能彻底卸下负担迎接圣诞季。' },
    { name: '樱川圣诞彩灯亮灯与礼物采购周', short: '彩灯周', cat: '活动', color: '#ef4444', sm: 12, sd: 15, em: 12, ed: 20, preview: false, festWp: 'christmas', desc: '商业街巨型圣诞树与整条街道的彩灯正式点亮！放学后到处是结伴挑圣诞交换礼物、逛冬日市集、喝热苹果汁的身影。' },
    { name: '班级年末圣诞派对', short: '派对', cat: '活动', color: '#f43f5e', sm: 12, sd: 22, em: 12, ed: 22, preview: true, festWp: 'christmas', desc: '期末考尘埃落定！教室挂满彩灯气球，大家一起吃零食草莓蛋糕、玩抽签交换礼物，还有万众期待的班级才艺大表演。' },
    { name: '平安夜', short: '平安夜', cat: '节日', color: '#ef4444', sm: 12, sd: 24, em: 12, ed: 24, preview: true, festWp: 'christmas', desc: '樱川商业街圣诞树与彩灯全亮，空气里满是草莓蛋糕和热饮香气，是一年中最适合并肩散步约会、倾诉心意的冬夜。' },
    { name: '圣诞节', short: '圣诞节', cat: '节日', color: '#22c55e', sm: 12, sd: 25, em: 12, ed: 25, preview: false, festWp: 'christmas', desc: '拆开圣诞礼物、参加好友间的小聚会或继续冬日约会，校园内外沉浸在温暖的节日欢愉中。' },
    { name: '跨年夜', short: '跨年', cat: '节日', color: '#eab308', sm: 12, sd: 31, em: 12, ed: 31, preview: true, festWp: 'newyear', desc: '一年的最后一天！和在意的人一起逛冬日夜景、吃热腾腾的跨年荞麦面，在神社钟声与零点倒数里迎接新的一年。' },
  ];

  // 9 套纯 CSS 特殊节日限定动态壁纸
  const FESTIVAL_WP_THEMES = {
    halloween: {
      icon: '🎃',
      sub: '校园与商业街全员变装 · 扮鬼讨糖果',
      bg: 'linear-gradient(165deg, #24103a 0%, #140924 48%, #2e1222 100%)',
      glows: [
        { top: '6%', left: '-10%', size: 220, color: 'rgba(168, 85, 247, 0.55)' },
        { bottom: '20%', right: '-12%', size: 230, color: 'rgba(249, 115, 22, 0.45)' },
      ],
      particles: { chars: ['🎃', '👻', '🦇', '✦'], mode: 'rise', count: 12, color: '#fdba74' },
    },
    sakura: {
      icon: '🌸',
      sub: '樱花坡道盛开 · 新学期与社团招新',
      bg: 'linear-gradient(165deg, #4b1d3f 0%, #2a183b 48%, #1e1b38 100%)',
      glows: [
        { top: '4%', right: '-14%', size: 230, color: 'rgba(244, 114, 182, 0.55)' },
        { bottom: '22%', left: '-12%', size: 210, color: 'rgba(192, 132, 252, 0.42)' },
      ],
      particles: { chars: ['🌸', '✿', '❀'], mode: 'fall', count: 16, color: '#fbcfe8' },
    },
    christmas: {
      icon: '🎄',
      sub: '冬日彩灯 · 草莓蛋糕与交换礼物',
      bg: 'linear-gradient(165deg, #0d2b24 0%, #101c2e 50%, #31121e 100%)',
      glows: [
        { top: '8%', left: '-8%', size: 210, color: 'rgba(34, 197, 94, 0.42)' },
        { bottom: '18%', right: '-10%', size: 230, color: 'rgba(239, 68, 68, 0.45)' },
      ],
      particles: { chars: ['❄️', '❅', '✦', '✨'], mode: 'fall', count: 18, color: '#fef08a' },
    },
    valentine: {
      icon: '💝',
      sub: '鞋柜与课桌暗藏心意 · 甜蜜告白日',
      bg: 'linear-gradient(165deg, #4a1530 0%, #2a1026 52%, #1d1229 100%)',
      glows: [
        { top: '10%', right: '-10%', size: 230, color: 'rgba(236, 72, 153, 0.55)' },
        { bottom: '20%', left: '-12%', size: 200, color: 'rgba(251, 113, 133, 0.42)' },
      ],
      particles: { chars: ['💗', '✨', '♡', '🎀'], mode: 'rise', count: 14, color: '#f9a8d4' },
    },
    fireworks: {
      icon: '🎆',
      sub: '穿浴衣逛夜市 · 海滨烟花与夏夜许愿',
      bg: 'linear-gradient(165deg, #0b1b3d 0%, #0f172a 52%, #241338 100%)',
      glows: [
        { top: '6%', left: '15%', size: 210, color: 'rgba(56, 189, 248, 0.45)' },
        { top: '26%', right: '-10%', size: 190, color: 'rgba(244, 114, 182, 0.48)' },
      ],
      particles: { chars: ['✦', '✺', '🎆', '✨'], mode: 'twinkle', count: 18, color: '#fde047' },
    },
    ghost_test: {
      icon: '👻',
      sub: '熄灯教学楼 · 百物语与扮鬼埋伏',
      bg: 'linear-gradient(165deg, #071923 0%, #0a1020 55%, #120d26 100%)',
      glows: [
        { top: '12%', left: '-8%', size: 220, color: 'rgba(20, 184, 166, 0.42)' },
        { bottom: '24%', right: '-10%', size: 210, color: 'rgba(99, 102, 241, 0.42)' },
      ],
      particles: { chars: ['👻', '💧', '✦'], mode: 'rise', count: 12, color: '#5eead4' },
    },
    festival: {
      icon: '🎉',
      sub: '全校年度盛典 · 热血与青春狂欢',
      bg: 'linear-gradient(165deg, #431c10 0%, #27152a 52%, #17162e 100%)',
      glows: [
        { top: '6%', right: '-10%', size: 230, color: 'rgba(251, 146, 60, 0.55)' },
        { bottom: '22%', left: '-12%', size: 210, color: 'rgba(236, 72, 153, 0.45)' },
      ],
      particles: { chars: ['🎊', '✨', '⭐', '🎈'], mode: 'fall', count: 14, color: '#fde68a' },
    },
    exam: {
      icon: '📚',
      sub: '图书馆自习爆满 · 考前复习冲刺',
      bg: 'linear-gradient(165deg, #13203d 0%, #0f172a 55%, #1e1b3a 100%)',
      glows: [
        { top: '10%', left: '-10%', size: 220, color: 'rgba(59, 130, 246, 0.42)' },
        { bottom: '20%', right: '-10%', size: 200, color: 'rgba(250, 204, 21, 0.25)' },
      ],
      particles: { chars: ['✦', '·', '✧'], mode: 'twinkle', count: 16, color: '#93c5fd' },
    },
    newyear: {
      icon: '✨',
      sub: '新年星火 · 钟声与美好祈愿',
      bg: 'linear-gradient(165deg, #1b1838 0%, #0d1226 50%, #2b1d12 100%)',
      glows: [
        { top: '8%', right: '5%', size: 210, color: 'rgba(250, 204, 21, 0.48)' },
        { bottom: '20%', left: '-10%', size: 210, color: 'rgba(129, 140, 248, 0.42)' },
      ],
      particles: { chars: ['✨', '✦', '⭐'], mode: 'twinkle', count: 20, color: '#fef08a' },
    },
  };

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
    charDetailTab: 'face', // face | clothes | privacy | hints
    privacyRevealed: false,
    privacyStripped: false,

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

    // 微信子状态
    chatData: loadJSON(STORAGE_KEY_CHAT_PREFIX + initialSaveKey, cloneDefaultChats()),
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
    chatSettingsOpen: false,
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
    avatars: Object.assign({}, DEFAULT_AVATARS, loadJSON(STORAGE_KEY_AVATARS, {})),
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
    proactiveTurnGap: 0,
    proactiveBusy: false,
    lastProactiveAt: 0,
    proactiveTypingId: null,
    visitorBusy: false,
    visitorStatus: '',
    visitorStoryOpen: false,
    // 城市地图状态
    mapZoneId: null,
    mapSelectedPlaceId: null,
    mapZoomed: true,
    mapStatus: '',
    mapScrollLeft: null,
    mapNeedCenter: true,
  };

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
      saveKey: state.currentSaveKey || getCurrentSaveKey(),
      chatData: state.chatData,
      weiboData: state.weiboData,
      questsData: state.questsData,
      jobsData: state.jobsData,
      darknetData: state.darknetData,
      wishData: state.wishData,
      profileSkillUsage: state.profileSkillUsage,
      updatedAt: Date.now(),
    }));
  }

  function syncPhoneToChatMetadata() {
    const saveKey = state.currentSaveKey || getCurrentSaveKey();
    // 若存档尚未就绪（default 且楼层未知）且当前为空数据，禁止乱覆盖
    if (saveKey === 'default' && getCurrentChatMessageCount() <= 0 && countBagChatMessages({ chatData: state.chatData }) === 0) {
      return;
    }
    const payload = buildPhonePersistPayload();

    // 1) IndexedDB 大容量本地持久化（不受 5MB 限制）
    if (saveKey && saveKey !== 'default') {
      idbSet('phone_save_v3::' + saveKey, payload).catch(() => {});
    }

    // 2) SillyTavern chatMetadata 同步
    try {
      const ctx = getStContextSafe();
      if (ctx && ctx.chatMetadata && typeof ctx.chatMetadata === 'object') {
        ctx.chatMetadata.android_phone_v1 = payload;
        if (typeof ctx.saveMetadataDebounced === 'function') ctx.saveMetadataDebounced();
        else if (typeof ctx.saveMetadata === 'function') void ctx.saveMetadata();
      }
    } catch {}

    // 3) 酒馆助手官方聊天级变量持久化（直接随酒馆 .jsonl 聊天存档文件永久落盘，_ 前缀不污染主 AI 状态栏）
    if (phonePersistTimer) clearTimeout(phonePersistTimer);
    phonePersistTimer = setTimeout(async () => {
      try {
        const freshPayload = buildPhonePersistPayload();
        if (typeof insertOrAssignVariables === 'function') {
          await insertOrAssignVariables({ _phone_save_v3: freshPayload }, { type: 'chat' });
        } else if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars || typeof vars !== 'object') vars = {};
            vars._phone_save_v3 = freshPayload;
            return vars;
          }, { type: 'chat' });
        }
      } catch (err) {
        console.warn('[AndroidPhone] 聊天级变量持久化异常:', err);
      }
    }, 180);
  }

  function loadPhoneFromChatMetadata() {
    try {
      if (typeof getVariables === 'function') {
        const chatVars = getVariables({ type: 'chat' });
        const vBag = chatVars && chatVars._phone_save_v3;
        if (vBag && typeof vBag === 'object' && vBag.chatData) {
          return JSON.parse(JSON.stringify(vBag));
        }
      }
    } catch {}
    try {
      const ctx = getStContextSafe();
      const bag = ctx?.chatMetadata?.android_phone_v1;
      if (bag && typeof bag === 'object' && bag.chatData && bag.weiboData) {
        return JSON.parse(JSON.stringify(bag));
      }
    } catch {}
    return null;
  }

  async function loadBestPhoneBackupAsync(saveKey) {
    const candidates = [];
    const syncBag = loadPhoneFromChatMetadata();
    if (syncBag && (!syncBag.saveKey || syncBag.saveKey === saveKey || saveKey === 'default')) {
      candidates.push(syncBag);
    }
    if (saveKey && saveKey !== 'default') {
      try {
        const idbBag = await idbGet('phone_save_v3::' + saveKey);
        if (idbBag && typeof idbBag === 'object' && idbBag.chatData) candidates.push(idbBag);
      } catch {}
    }
    if (hasLocalKey(STORAGE_KEY_CHAT_PREFIX + saveKey)) {
      const lsChat = loadJSON(STORAGE_KEY_CHAT_PREFIX + saveKey, null);
      const lsWeibo = loadJSON(STORAGE_KEY_WEIBO_PREFIX + saveKey, null);
      if (lsChat && Array.isArray(lsChat.contacts)) {
        candidates.push({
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
    if (!candidates.length) return null;
    // 优先挑选聊天消息数最多、其次更新时间最新的备份，彻底杜绝空档覆盖有记录的档！
    candidates.sort((a, b) => {
      const ma = countBagChatMessages(a);
      const mb = countBagChatMessages(b);
      if (ma !== mb) return mb - ma;
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });
    return JSON.parse(JSON.stringify(candidates[0]));
  }

  function listLocalPhoneSaves() {
    const out = [];
    try {
      const curKey = state.currentSaveKey || getCurrentSaveKey();
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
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
    saveJSON(STORAGE_KEY_CHAT_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), state.chatData);
    syncPhoneToChatMetadata();
  }

  function saveWeiboData() {
    saveJSON(STORAGE_KEY_WEIBO_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), state.weiboData);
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
    日高舞夜: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '保持警惕', 脸部描写: '眼神清澈平静，神态沉静，带着冷静观察与审视', 当前穿着: '深紫褐色西服外套，内搭白色挺括翻领衬衫与橙黄白相间菱格纹领带，下身白色百褶短裙，双腿穿着带金色滚边的深紫褐色过膝大腿袜，深色制服皮鞋', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    鹦川流衣: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '端庄防备', 脸部描写: '神情知性端庄，目光沉着，带着成年女性与教师特有的从容', 当前穿着: '深灰蓝双排扣修身西装外套，内搭白色丝质衬衫，黑色及膝包臀裙，黑色薄丝连裤袜，黑色高跟鞋', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    静内萤火: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '元气自然', 脸部描写: '紫罗兰色大眼睛生动明亮，神情开朗大方，带着毫不怯场的热情与活力', 当前穿着: '深紫褐色金边修身马甲背心，内搭长袖白衬衫与黄白格子大蝴蝶结领结，白色百褶短裙，深色制服皮鞋', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    丰乡沙流: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '随性看戏', 脸部描写: '翠绿色大眼睛带着一丝狡黠与漫不经心，嘴角挂着促狭轻佻的笑意', 当前穿着: '深紫褐色金边制服外套半脱挂在手肘处，短袖白衬衣领口敞开露出深邃乳沟，腰间系着亮绿色金扣腰带，白色百褶短裙', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    富川紫云: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '冷淡嫌烦', 脸部描写: '暗酒红色眼瞳常年半眯成厌世死鱼眼，眼神冷漠且写满不耐烦', 当前穿着: '端正扣好的深紫褐色金边制服西装外套，内搭白色黑边衬衣与黄白格纹大蝴蝶结领花，白色百褶短裙', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    田浦汐见: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '呆萌悠哉', 脸部描写: '琥珀色圆润大眼睛温和呆萌，脸颊微带红晕，神情慢吞吞的十分放松', 当前穿着: '规整的深紫褐色金边制服外套，内搭白衬衣与黄白格纹领带，白色百褶短裙', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    西园寺爱丽莎: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '优雅从容', 脸部描写: '湖水蓝色眼眸清亮含笑，神态大方得体，带着大小姐特有的从容与礼貌疏离', 当前穿着: '精致修身的樱川高校深紫褐色金边西装制服，内搭白色丝质衬衫与精致丝带领结，白色百褶短裙，黑色过膝袜，锃亮小皮鞋', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
    犬冢夏美: { 好感度: 0, 催眠度: 0, 催眠深度: 0, 警戒度: 0, 当前状态: '元气直爽', 脸部描写: '琥珀色双眸亮晶晶的充满干劲，眉眼爽朗，嘴角挂着毫不设防的阳光笑意', 当前穿着: '敞开穿着的樱川高校制服外套，内搭白色短袖衬衫与略显松散的领带，白色百褶短裙配黑色运动打底短裤，白色运动短袜与跑鞋', 内衣: '未暴露', 已加微信: false, 短期暗示: {}, 永久暗示: {} },
  };

  function inspectOldSaveMissingFields() {
    const sd = state.statData;
    if (!sd || typeof sd !== 'object') return ['未读取到 MVU 变量'];
    const missing = [];
    if (!sd.世界 || typeof sd.世界 !== 'object') missing.push('世界');
    else if (sd.世界.公众怀疑度 === undefined || sd.世界.公众怀疑度 === null) missing.push('世界.公众怀疑度');
    if (!sd.主角 || typeof sd.主角 !== 'object') {
      missing.push('主角');
    } else {
      ['金钱', '系统代币', '催眠术等级', '催眠术经验', '已学技能', '背包', '进行中任务'].forEach(k => {
        if (sd.主角[k] === undefined || sd.主角[k] === null) missing.push(`主角.${k}`);
      });
    }
    FIXED_CHAR_NAMES.forEach(name => {
      if (!sd[name] || typeof sd[name] !== 'object') missing.push(name);
      else if (sd[name].警戒度 === undefined || sd[name].警戒度 === null) missing.push(name + '.警戒度');
    });
    return missing;
  }

  function patchOldSaveStatData(sd, { withCompensation = false } = {}) {
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const changes = [];
    const saveId = getCurrentSaveKey();
    const hadProtagonist = isObj(sd.主角);

    if (!isObj(sd.世界)) {
      sd.世界 = { 游戏模式: '自由模式', 当前章节: '第1章', 当前时间: '2026年11月14日 星期六 18:29', 当前地点: '图书馆', 公众怀疑度: 0 };
      changes.push('世界');
    } else {
      const worldDefaults = { 游戏模式: '自由模式', 当前章节: '第1章', 当前时间: '2026年11月14日 星期六 18:29', 当前地点: '图书馆', 公众怀疑度: 0 };
      Object.keys(worldDefaults).forEach(k => {
        if (sd.世界[k] === undefined || sd.世界[k] === null || sd.世界[k] === '') {
          sd.世界[k] = worldDefaults[k];
          changes.push(`世界.${k}`);
        }
      });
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
        }
      });
    }

    let compensation = null;
    let claimed = false;
    try { claimed = localStorage.getItem(OLD_SAVE_COMP_PREFIX + saveId) === '1'; } catch {}
    if (withCompensation && !claimed) {
      let totalHypno = 0;
      let maxHypno = 0;
      let totalAffection = 0;
      ['日高舞夜', '鹦川流衣', '静内萤火', '丰乡沙流', '富川紫云', '田浦汐见'].forEach(name => {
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
          try { localStorage.setItem(OLD_SAVE_COMP_PREFIX + saveId, '1'); } catch {}
          compensation = { bonusExp, bonusMoney, bonusTokens, targetLevel };
          changes.push(`老档补偿(+¥${bonusMoney}, +${bonusTokens}代币, +${bonusExp}经验)`);
        }
      }
    }
    return { changed: changes.length > 0, changes, compensation };
  }

  async function runPhoneOldSaveMigration({ withCompensation = false } = {}) {
    if (typeof window.migrateCuimianOldSave === 'function') {
      const res = await window.migrateCuimianOldSave({ withCompensation, forceCompensation: withCompensation, silent: true });
      state.statData = getStatData() || state.statData;
      ensureDynamicContacts();
      return res;
    }
    let result = null;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data && typeof data.stat_data === 'object') {
          result = patchOldSaveStatData(data.stat_data, { withCompensation });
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
          const r = patchOldSaveStatData(vars.stat_data, { withCompensation: !result && withCompensation });
          if (!result) result = r;
          return vars;
        }, { type: 'chat' });
      }
    } catch (e) {
      console.warn('[AndroidPhone] chat 变量旧档补足失败:', e);
    }
    state.statData = getStatData() || state.statData;
    ensureDynamicContacts();
    return result || { changed: false, changes: [], compensation: null };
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
    if (Array.isArray(raw)) {
      return raw.map((item, idx) =>
        typeof item === 'object' && item !== null
          ? { key: `指令${idx + 1}`, content: String(item.具体内容 || ''), end: String(item.结束时间 || '') }
          : { key: `指令${idx + 1}`, content: String(item), end: '' }
      );
    }
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) =>
          typeof v === 'object' && v !== null
            ? { key: k, content: String(v.具体内容 || ''), end: String(v.结束时间 || '') }
            : { key: k, content: String(v || ''), end: '' }
        );
    }
    return [];
  }

  function normalizePermHints(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map((v, i) => ({ key: `印记${i + 1}`, content: String(v) }));
    if (typeof raw === 'object') {
      return Object.entries(raw)
        .filter(([k]) => k && !k.startsWith('$'))
        .map(([k, v]) => ({ key: k, content: String(v || '') }));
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
        if (flag === '=' || flag === '-') code += `__out += (${body.trim()}) ?? "";\n`;
        else code += `${body}\n`;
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

  async function loadAllCharLorebookEntries() {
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
    return all;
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
      const memberAliases = name => {
        const n = String(name || '').trim();
        if (!n) return [];
        const res = [n];
        if (n === '西园寺爱丽莎') res.push('爱丽莎');
        else if (n === '犬冢夏美') res.push('夏美');
        else if (n === '陆奥小麻吕' || n === '小麻吕') res.push('小麻吕', '陆奥小麻吕');
        else if (n.length >= 3) res.push(n.slice(-2));
        return res;
      };
      const targetHit = members.some(m => memberAliases(m).some(a => title.includes(a) || keysStr.includes(a)));
      if (strictMembers && !isMemEntry && members.length) {
        const allOtherKnown = [...FIXED_CHAR_NAMES, ...CROSSOVER_CHAR_NAMES, ...getOtherCharNames()].filter(n => !members.includes(n));
        const otherHit = allOtherKnown.some(o => memberAliases(o).some(a => title.includes(a) || keysStr.includes(a)));
        if (otherHit && !targetHit) continue;
        if (targetHit) score += 40;
      } else if (targetHit) {
        score += 12;
      }
      if (entry.isConstant) score += 6;
      if (isChatMem && targetHit) score += 5;
      if (score <= 0) continue;

      const item = { score, title: title || (entry.keys || [])[0] || '设定', body: isChatMem ? cleanBody.slice(0, 1200) : cleanBody };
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

  async function saveChatToLorebook(session, transcriptLine) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };

      const sessionTitle = typeof session === 'string' ? session : session.name;
      const members = typeof session === 'object' && Array.isArray(session.members) ? session.members : [sessionTitle];
      const entryTitle = buildChatMemoryTitle(sessionTitle);
      const parsed = parseGameTime();
      const world = state.statData?.世界 || {};
      const dateStr = `${parsed.year}年${parsed.month}月${parsed.day}日`;
      const autoKeys = extractKeywords(transcriptLine, [
        sessionTitle, ...members, dateStr, `${parsed.month}月${parsed.day}日`, world.当前地点 || '', '聊天记录', '微信',
      ]).slice(0, 16);

      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === entryTitle);
      const cleanTranscript = sanitizePromptText(transcriptLine);

      if (existing) {
        existing.content = `${existing.content || ''}\n${cleanTranscript}`;
        existing.keys = Array.from(new Set([...(existing.keys || []), ...autoKeys])).slice(0, 20);
        if (typeof setLorebookEntries === 'function') await setLorebookEntries(bookName, [existing]);
        else if (typeof replaceLorebookEntries === 'function') await replaceLorebookEntries(bookName, entries);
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
        await createLorebookEntries(bookName, [{
          comment: entryTitle,
          keys: autoKeys,
          content: header,
          enabled: true,
          strategy: { type: 'selective' },
        }]);
        return { ok: true, title: entryTitle, msg: `已新建「${entryTitle}」` };
      }
      return { ok: false, msg: '当前酒馆助手版本不支持写入世界书条目' };
    } catch (e) {
      return { ok: false, msg: '写入世界书异常: ' + e.message };
    }
  }

  function isArchivedChatLorebookEntry(entry) {
    const title = String(entry?.comment || '').trim();
    if (!title) return false;
    const suffix = String(state.config.lorebookEntryName || '聊天记录').trim() || '聊天记录';
    if (title === suffix || title === '聊天记录') return true;
    if (/^\d{4}年\d{1,2}月\d{1,2}日\d{1,2}点\d{1,2}分的.+（.+）$/.test(title)) return true;
    return title.includes(`分的${suffix}（`) || title.includes('分的聊天记录（');
  }

  async function clearArchivedChatLorebookEntries() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, count: 0, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, count: 0, msg: '当前角色卡未绑定主世界书' };
      if (typeof getLorebookEntries !== 'function') return { ok: false, count: 0, msg: '当前环境不支持读取世界书条目' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const toDelete = entries.filter(isArchivedChatLorebookEntry);
      if (!toDelete.length) return { ok: true, count: 0, msg: '主世界书中没有旧的私聊记录条目' };
      const uids = toDelete.map(e => e.uid).filter(u => u !== undefined && u !== null);
      if (typeof deleteLorebookEntries === 'function' && uids.length) {
        await deleteLorebookEntries(bookName, uids);
      } else if (typeof replaceLorebookEntries === 'function') {
        await replaceLorebookEntries(bookName, entries.filter(e => !isArchivedChatLorebookEntry(e)));
      } else if (typeof deleteWorldbookEntries === 'function') {
        await deleteWorldbookEntries(bookName, isArchivedChatLorebookEntry);
      } else {
        return { ok: false, count: 0, msg: '当前酒馆助手版本不支持删除世界书条目' };
      }
      return { ok: true, count: toDelete.length, msg: `已清理 ${toDelete.length} 条旧世界书私聊条目` };
    } catch (e) {
      return { ok: false, count: 0, msg: '清理旧世界书私聊条目异常: ' + e.message };
    }
  }

  async function recoverChatsFromLorebook({ mergeExisting = false } = {}) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function' || typeof getLorebookEntries !== 'function') {
        return { ok: false, sessions: 0, messages: 0, msg: '当前环境不支持读取世界书' };
      }
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, sessions: 0, messages: 0, msg: '当前角色卡未绑定主世界书' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const chatEntries = entries
        .filter(isArchivedChatLorebookEntry)
        .map(e => {
          const title = String(e.comment || '').trim();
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
    const saveKey = getCurrentSaveKey();
    const chatKey = STORAGE_KEY_CHAT_PREFIX + saveKey;
    const weiboKey = STORAGE_KEY_WEIBO_PREFIX + saveKey;
    const msgCount = getCurrentChatMessageCount();

    state.currentSaveKey = saveKey;
    state.dnComposeOpen = false;
    state.dnPromptOpen = false;
    state.dnExpandedPostId = null;
    state.wishOverlay = null;
    state.wishSheet = null;
    state.questsPromptOpen = false;
    state.profileSelectedBagKey = null;
    if (wishMeteorRaf) { try { cancelAnimationFrame(wishMeteorRaf); } catch {} wishMeteorRaf = null; }
    state.proactiveInitialized = false;
    state.proactiveTurnGap = 0;

    if (forceResetCurrent) {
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
      if (saveKey && saveKey !== 'default') {
        idbSet('phone_save_v3::' + saveKey, buildPhonePersistPayload()).catch(() => {});
      }
      saveChatData();
      saveWeiboData();
      const res = await clearArchivedChatLorebookEntries();
      await removeKomaroFromMvuVariables();
      await syncKomaroLorebookForCurrentSave(true);
      return res;
    }

    // 综合从 [酒馆聊天变量 _phone_save_v3 / chatMetadata / IndexedDB / topWin.localStorage] 挑选最完整的数据源
    const bestBackup = await loadBestPhoneBackupAsync(saveKey);

    state.profileSkillUsage = loadJSON(STORAGE_KEY_PROFILE_PREFIX + saveKey, null) || bestBackup?.profileSkillUsage || {};
    if (!state.profileSkillUsage || typeof state.profileSkillUsage !== 'object') state.profileSkillUsage = {};
    state.jobsData = loadJSON(STORAGE_KEY_JOBS_PREFIX + saveKey, null) || bestBackup?.jobsData || null;
    state.darknetData = loadJSON(STORAGE_KEY_DARKNET_PREFIX + saveKey, null) || bestBackup?.darknetData || null;
    state.wishData = loadJSON(STORAGE_KEY_WISH_PREFIX + saveKey, null) || bestBackup?.wishData || null;
    syncWishAiBooksToCatalog();
    state.questsData = loadJSON(STORAGE_KEY_QUESTS_PREFIX + saveKey, null) || bestBackup?.questsData || null;

    if (bestBackup && bestBackup.chatData) {
      state.chatData = bestBackup.chatData;
      state.weiboData = bestBackup.weiboData || cloneDefaultWeibo();
      state.activeChatId = null;
      state.chatSettingsOpen = false;
      state.chatMenuOpen = false;
      state.chatStickerOpen = false;
      state.weiboCommentTarget = null;
      state.weiboComposeOpen = false;
      state.selectedChar = null;
      ensureDynamicContacts();
      // 若存档已推进过（msgCount > 2）但微信里一条消息都没有，自动尝试从主世界书历史聊天条目无损找回！
      if (countBagChatMessages({ chatData: state.chatData }) === 0 && msgCount > 2) {
        await recoverChatsFromLorebook({ mergeExisting: true });
      }
      saveChatData();
      saveWeiboData();
      await syncKomaroLorebookForCurrentSave(false);
      return { ok: true, count: 0, msg: '已加载并同步当前存档的微信与微博记录' };
    }

    // 完全未见过的新存档
    const isBrandNewChat = msgCount >= 0 && msgCount <= 2;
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

    if (isBrandNewChat) {
      await clearArchivedChatLorebookEntries();
      await removeKomaroFromMvuVariables();
      await syncKomaroLorebookForCurrentSave(true);
      saveChatData();
      saveWeiboData();
    } else {
      // 老存档首次升级或本地缓存丢失：自动从世界书把历史聊天记录全部逆向复活！
      await recoverChatsFromLorebook({ mergeExisting: true });
      await syncKomaroLorebookForCurrentSave(false);
      if (saveKey !== 'default' || msgCount > 0) {
        saveChatData();
        saveWeiboData();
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
            const stToolResp = await parentWin.fetch('/api/backends/chat-completions/generate', {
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
            }
          } catch (toolErr) {
            console.warn('[AndroidPhone] 酒馆转发工具调用回退普通模式:', toolErr);
          }
        }

        const stResp = await parentWin.fetch('/api/backends/chat-completions/generate', {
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
          stProxyErr = `酒馆转发 HTTP ${stResp.status}: ${errTxt.slice(0, 120)}`;
        }
      } catch (err) {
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
          const resp = await fetch(endpoint, {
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
          }
        } catch {}
      }

      const resp = await fetch(endpoint, {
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
    const shortH = normalizeShortHints(rec.短期暗示).map(h => `「${h.key}」:${h.content}(至${h.end || '未知'})`).join('；');
    const permH = normalizePermHints(rec.永久暗示).map(h => `「${h.key}」:${h.content}`).join('；');
    return [
      `- 【${name}】好感度:${aff}/100 ｜ 催眠度(清醒身心依赖与服从度):${hyp}/100 ｜ 当前催眠深度:${depth}/150 ｜ 个人警戒度:${vig}/100`,
      `  当前状态:「${rec.当前状态 || '正常'}」 ｜ 脸部神态:「${rec.脸部描写 || '自然'}」`,
      `  当前穿着:「${rec.当前穿着 || '日常着装'}」 ｜ 胖次/内衣状态:「${rec.内衣 || '未暴露'}」`,
      `  生效中短期暗示:${shortH || '无'} ｜ 常驻永久暗示:${permH || '无'}`,
    ].join('\n');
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
      try { localStorage.removeItem(STORAGE_KEY_STICKERS); } catch {}
      return { ok: true, backend: 'IndexedDB' };
    } catch (idbErr) {
      try {
        localStorage.setItem(STORAGE_KEY_STICKERS, JSON.stringify(state.stickers));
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

  function findStickerByNote(noteQuery) {
    const q = String(noteQuery || '').trim();
    if (!q || !state.stickers.length) return null;
    return state.stickers.find(s => s.note.trim() === q) || state.stickers.find(s => s.note.includes(q) || q.includes(s.note)) || null;
  }

  function resolveStickerUrl(msg) {
    if (!msg) return '';
    if (msg.stickerId) {
      const byId = state.stickers.find(s => s.id === msg.stickerId);
      if (byId?.url) return byId.url;
    }
    if (msg.stickerNote) {
      const byNote = findStickerByNote(msg.stickerNote);
      if (byNote?.url) return byNote.url;
    }
    return msg.stickerUrl || '';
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
    const parsed = parseGameTime();
    const pendingUserMsgs = session.messages.filter(m => m.isMe && m.unsynced);
    const latestUserText = pendingUserMsgs.length
      ? pendingUserMsgs.map(m => m.text).join('\n')
      : (session.messages[session.messages.length - 1]?.text || '发起日常问候');

    state.chatSending = true;
    state.chatSyncStatus = '正在检索类脑纪要与记忆...';
    render();

    try {
      const floorsToRead = Math.max(10, Number(state.config.contextFloors) || 10);
      const storyCtx = await getRecentStoryContext(floorsToRead, 4000);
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

      state.chatSyncStatus = acu.codes.length ? `已调取纪要 [${acu.codes.join(', ')}]，对方正在输入...` : '对方正在输入...';
      render();

      const memberStates = session.members
        .map(name => formatRichCharStateForSocial(name, session.bio))
        .join('\n');

      const recentChat = session.messages.slice(-14).map(m => `${m.sender}: ${m.text}`).join('\n');
      const isGroup = session.type === 'group';
      const hasKomaro = (session.members || []).some(m => String(m || '').includes('小麻吕')) || String(session.name || '').includes('小麻吕');
      const komaroChatRule = hasKomaro
        ? `\n\n【陆奥小麻吕专属手机聊天语感（最高优先级！）】\n小麻吕是《学生会也有洞！》里低气压、慢半拍、天然呆又对用户距离感坏掉的小动物系少女：\n- 私聊单次请发 1～3 条简短、轻软、慢吞吞又有温度的小短句（严禁连发七八条刷屏，也严禁只蹦一个冷漠单字把天聊死！）。\n- 先乖乖应一声或慢半拍接话（善用“……”表现呆萌停顿），再朴实分享眼前正在吃红豆面包/喝牛奶/刚平地摔了一跤的小事，或毫无自觉地打出一句想坐用户腿上、想见用户的“火球直球”。基本不用花哨表情包。`
        : '';
      const stickerGuide = state.stickers.length
        ? `\n\n【微信表情包纪律（严格按性格与当下心境克制使用，严禁滥发！）】\n可用表情清单：\n${state.stickers.map(s => `- [表情:${s.note}]`).join('\n')}\n⚠️ 使用铁律：\n1. 只有活泼现充/辣妹型角色（如静内萤火、丰乡沙流）在轻松日常闲聊时才会自然穿插表情包；成年教师（鹦川流衣）、清冷优等生（日高舞夜）、厌世冷淡（富川紫云）平时极少发表情包！\n2. 当角色此刻处于【做贼心虚、羞耻慌乱、负罪内疚、严肃谈事、高度警戒怀疑、或催眠恍惚】时，**严禁发送任何卖萌或搞笑表情包**！真人这种时候手都在抖，绝不可能有闲心斗图！严禁编造清单外的表情。`
        : '';
      const voiceGuide = `\n\n【微信语音条（按需点睛）】\n当角色不方便打字、在私密处压低声音求饶/撒娇、催眠微醺呼吸滚烫、或情绪激动微喘时，可发 1 条短语音，严格使用格式：[语音:秒数|语音转文字内容]。在办公室/教室怕旁人听见时则只打字不发语音。`;

      const systemPrompt = (isGroup
        ? `你正在扮演手机微信群聊「${session.name}」里的真实人物们（群名称：「${session.name}」；群成员：${session.members.join('、')}）。
【第一铁律：最近正文既成事实 ＆ 私密关系修罗场暗流（最高优先级！）】
1. 动笔前必须逐一核对每位成员在【最近正文剧情】、【角色实时状态与暗示】及【历史纪要】中与用户的真实经历！
2. 【公私反差与修罗场张力】：群聊是半公开场合，其他群友并不知道某人与用户私底下的秘密！
   - 未与用户发生特殊纠葛的成员：按各自原本性格自然水群、互损、接梗、聊食堂/作业/社团八卦，绝不排队围着用户当客服。
   - 刚刚在正文里与用户发生过【亲密越界、催眠调教、被编造了羞耻记忆（如以为自己强上了用户）、握有把柄、或高催眠度成瘾/高个人警戒】的成员：在群里看到用户冒泡时，必须体现出真实的**微妙暗流**——比如做贼心虚不敢接话（或隔半天才回一句僵硬的公事公办台词欲盖弥彰）、看到别人调侃用户时下意识帮腔维护引来闺蜜奇怪、或者暗中用只有用户听得懂的双关词试探！
3. 【群名感知】所有人都看得到顶部的群名「${session.name}」，若群名暧昧离谱，按各自性格与催眠度给出真实吐槽、羞恼或顺从反应。
4. 【真人手机群聊呼吸感】短促口语、抢话、歪楼、省去标点或连发两句短话，严禁写动作旁白、引号或书面总结腔。根据当下气氛自然发送 2～8 条消息，每行严格按「角色名：消息内容」输出。`
        : `你正在扮演「${session.name}」，用手机微信与用户进行一对一真人私聊。
【第一铁律：最近正文既成事实 ＆ 主观记忆认知 100% 凌驾于初始人设之上！（最高优先级）】
世界书里的基础人设只是她“平时的性格底色与说话腔调”，而【最近正文剧情】+【角色实时状态/生效暗示】才决定她**此刻脑子里认定发生了什么、心里揣着什么秘密**！
在打出第一句话前，你必须先代入她此刻的处境完成三步核对：
1. 【核对最近正文大事与主观记忆】：最近几楼我和他之间刚发生过什么？！
   - 若刚发生过亲密越界/性关系、被植入了虚假记忆或谎言（例如：她清醒后深信是自己失控诱奸/强上了用户！）、或身上留着未消退的羞耻痕迹：她此刻面对用户绝不可能像没事人一样端着平日架子训话或发傲娇表情包！比如以为自己强上了学生的班主任收到学生亲昵的称呼，真实反应必然是**心脏狂跳、做贼心虚、强烈的负罪羞耻与方寸大乱**——既怕旁人看见屏幕要求赶紧撤回，又因愧疚亏欠而不敢对学生硬气，只能压低姿态慌乱试探、求保密或约放学后锁门单聊！
   - 若她当前「催眠度」较高（≥40）或挂有「永久暗示/短期暗示」：清醒打字时也会不知不觉流露出对用户的身体依赖、心软顺从、耳热心跳，甚至听见触发词直接在微信上破防顺从！
   - 若她「个人警戒度」较高（≥40 且催眠度<70）：打字会明显疏离、防备、试探昨天断片的时间或拒绝私下见面。
2. 【核对当下时间与空间避嫌感】：看清当前是星期几几点几分！如果现在是工作日上课/办公时间（如周一上午 09:38），老师在办公室、学生在教室，收到越界露骨的消息时，真人第一反应是“怕身边同事/同学瞄到手机屏幕”的紧绷感！如果是深夜躺在卧室被窝里，才会卸下伪装流露更私密脆弱或涩气的真心话。
3. 【去 AI 客服腔 · 真人微信打字感】：像真人在手机屏幕上敲字——有停顿（「……」）、有欲言又止、有短句连发、有情绪失控时的语无伦次，绝不机械一问一答，绝不输出动作描写、旁白或引号。条数由当下心境决定（冷淡防备时 1～2 条；慌乱心虚解释、连环追问或亲昵粘人时自然连发 3～7 条短消息）。`) + stickerGuide + voiceGuide + komaroChatRule;

      const userPrompt = [
        `【最近正文剧情（最高权重！请严格衔接最新几楼已发生的事件、谎言认知与关系剧变，严禁失忆断层！）】\n${storyCtx}`,
        `【角色当前实时 MVU 状态、穿着隐私与生效暗示（必读！）】\n${memberStates}`,
        `【当前世界时空】模式：${state.statData?.世界?.游戏模式 || '自由模式'} ｜ 当前时间：${state.statData?.世界?.当前时间 || '未知'}（${getCurrentPeriod(parsed)}） ｜ 主角所在地点：${state.statData?.世界?.当前地点 || '未知'} ｜ 公众怀疑度：${state.statData?.世界?.公众怀疑度 ?? 0}/100`,
        acu.text ? `【历史纪要索引 / 数据库记忆（${acu.codes.join('、')}）】\n${acu.text}` : '',
        brain.memoryCtx ? `【往期微信聊天记录与关联记忆】\n${brain.memoryCtx}` : '',
        brain.personaCtx ? `【角色基础人设底色（若与上方最新正文既成事实/主观记忆冲突，一律以上方最新正文和当前暗示为准！）】\n${brain.personaCtx}` : '',
        isGroup ? `【当前微信群聊信息】群名称：「${session.name}」｜群成员：${session.members.join('、')}` : '',
        `【本次微信聊天上下文】\n${recentChat}`,
        isGroup
          ? `请完全代入群成员（${session.members.join('、')}）此刻的真实心境（注意知情者与不知情者的公私反差），自然发送 2～8 条群消息。`
          : `请完全代入此刻的「${session.name}」，紧扣最近正文刚发生的事与当前时空处境，像真人发微信一样回复 1～7 条消息。`,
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
            pushParsedReplyMessages(session, match ? match[1].trim() : session.members[0], match ? match[2].trim() : line, parsed.timeStr, replyLines);
          }
        } else {
          for (const chunk of (lines.length ? lines.slice(0, 5) : [replyRaw])) {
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
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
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

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}（公众怀疑度：${suspicion}/100）`,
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
    state.weiboReactingId = post.id;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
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

      const userPrompt = [
        `【当前时间】${parsed.raw}（${getCurrentPeriod(parsed)}）`,
        `【当前地点】${state.statData?.世界?.当前地点 || '学园'}（公众怀疑度：${suspicion}/100）`,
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

    const parsed = parseGameTime();
    const floorsToRead = Math.max(8, Number(state.config.contextFloors) || 8);
    const storyCtx = await getRecentStoryContext(floorsToRead, 4200);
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
    const stickerHint = state.stickers.length
      ? `\n可用表情包（仅限活泼现充角色在轻松气氛下偶尔穿插，格式 [表情:备注]）：${state.stickers.slice(0, 18).map(s => s.note).join('、')}`
      : '';

    const rollMode = Math.random();
    const modeRule = rollMode < 0.42
      ? '【本次冒泡场景A：群友自发闲聊水群】群成员们自己在群里聊刚下课的趣事、吐槽测验/作业、约放学去商店街买吃的或互相拆台歪楼，完全不用刻意找玩家（共 3～6 条短消息）。'
      : rollMode < 0.82
        ? '【本次冒泡场景B：群里有人提起/呼叫玩家 + 修罗场暗流】由某位群成员在群里提起玩家或随口问玩家一件事（如圣诞节目、借东西、问人在哪），其他人跟着插嘴起哄；若活跃成员里有人刚在正文与玩家发生过秘密越界关系/有羞耻把柄/高催眠依赖，请让她流露出一句微妙的欲盖弥彰或下意识帮腔（共 3～7 条短消息）。'
        : '【本次冒泡场景C：热议近期校园风声与正文余波】群成员们自然聊起最近学校里发生的新鲜事或近期正文剧情余波（注意公私边界，不知情者纯吃瓜，知情者心虚装傻或转移话题，共 3～6 条短消息）。';

    const systemPrompt = `你是手机微信群聊「${groupSess.name}」的真实水群生成器（当前在线活跃成员：${activeMembers.join('、')}；群名：「${groupSess.name}」）。
${modeRule}
【真人水群铁律】
1. 严格结合【最近正文剧情】与【成员实时状态/暗示】！每个人说话的长短、口癖与表情包习惯必须高度贴合人设（如萤火/沙流活泼爱接梗，紫云冷淡简短，舞夜/流衣克制正经，爱丽莎优雅傲娇，小麻吕慢半拍呆萌短句）。
2. 真人手机打字感：短促口语、抢话、连发两小句、不打句号，严禁出现任何动作旁白、引号或AI客服腔。
3. 若判断当前时间（如凌晨深更半夜）所有人都在熟睡不合常理，输出 {"skip": true}；否则严格输出合法 JSON 对象（不要 markdown 代码块）：{"skip": false, "messages": [{"sender": "角色全名", "text": "消息内容"}]}${stickerHint}`;

    const userPrompt = [
      `【最近正文剧情（注意衔接最新事件与知情关系）】\n${storyCtx}`,
      `【活跃群成员实时 MVU 状态与暗示】\n${memberStates}`,
      `【当前时空】时间：${worldTime || parsed.raw}（${getCurrentPeriod(parsed)}） ｜ 主角地点：${worldLoc || state.statData?.世界?.当前地点 || '学园'} ｜ 公众怀疑度：${state.statData?.世界?.公众怀疑度 ?? 0}/100`,
      acu.text ? `【历史纪要索引（${acu.codes.join('、')}）】\n${acu.text}` : '',
      brainMem.personaCtx ? `【群成员基础人设】\n${brainMem.personaCtx}` : '',
      recentChat ? `【本群最近聊天上下文（请勿重复刚聊过的话题）】\n${recentChat}` : '',
      `请生成本群此刻自然冒出来的 3～7 条真人感群消息。`,
    ].filter(Boolean).join('\n\n');

    const res = await callSubApi(systemPrompt, userPrompt, null, true);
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

  async function triggerProactiveCharacterMessage(worldTime, worldLoc) {
    if (!state.config.enableProactiveMsg || state.proactiveBusy) return;
    const latestScene = (await getRecentStoryContext(1, 2200)).slice(-2000);
    const recentTwoFloors = (await getRecentStoryContext(3, 3500));
    const unavailableRe = /(沉睡|昏睡|熟睡|睡着|睡眠|昏迷|晕倒|失神|失去意识|意识模糊|深度催眠|催眠中|被催眠|僵直|束缚|无法行动)/;
    const allNames = Array.from(new Set([...FIXED_CHAR_NAMES, ...Object.keys(state.statData?.其他角色 || {})]));
    const candidates = allNames
      .map(name => {
        const rec = getCharRecord(name);
        if (!rec) return null;
        const alreadyFriend = rec.已加微信 === true || (state.chatData?.contacts || []).some(c => c.type === 'single' && c.name === name);
        if (!alreadyFriend) return null;
        const statusText = `${rec.当前状态 || ''} ${rec.脸部描写 || ''}`;
        if (unavailableRe.test(statusText)) return null;
        const shortName = name.length >= 2 ? name.slice(-2) : name;
        // 正在当前最新一楼与主角面对面互动的人不发微信
        if (latestScene && (latestScene.includes(name) || latestScene.includes(shortName))) return null;
        const aff = Number(rec.好感度) || 0;
        const hyp = Number(rec.催眠度) || 0;
        const depth = Number(rec.催眠深度) || 0;
        const vig = Number(rec.警戒度) || 0;
        const hasHints = normalizeShortHints(rec.短期暗示).length + normalizePermHints(rec.永久暗示).length > 0;
        const wasInRecentPlot = recentTwoFloors.includes(name) || recentTwoFloors.includes(shortName);
        // 4 类真实主动发信动机：刚在前两楼有过剧情纠葛余波 / 催眠依赖或挂有暗示 / 高警戒想试探 / 有一定好感
        if (!wasInRecentPlot && !hasHints && aff < 25 && hyp < 20 && vig < 35) return null;
        const weight = Math.max(12, (wasInRecentPlot ? 45 : 0) + (hasHints ? 25 : 0) + aff + hyp * 1.3 + vig * 0.8);
        return { name, rec, aff, hyp, depth, vig, hasHints, wasInRecentPlot, weight };
      })
      .filter(Boolean);

    const groupSessions = (state.chatData?.contacts || []).filter(c => c.type === 'group' && Array.isArray(c.members) && c.members.length >= 2);
    if (!candidates.length && !groupSessions.length) return;

    state.proactiveBusy = true;
    state.lastProactiveAt = Date.now();
    try {
      // 若建有群聊：50% 概率触发群聊热闹冒泡，50% 触发单人私信
      if (groupSessions.length && (!candidates.length || Math.random() < 0.5)) {
        const pickedGroup = groupSessions[Math.floor(Math.random() * groupSessions.length)];
        await triggerProactiveGroupChat(pickedGroup, worldTime, worldLoc, unavailableRe, latestScene);
        return;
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
      const storyCtx = await getRecentStoryContext(Math.max(8, Number(state.config.contextFloors) || 8), 4200);
      const brainMem = await retrieveBrainMemories({
        members: [picked.name],
        queryText: `${picked.name} ${worldLoc || ''} 私聊 微信 ${storyCtx.slice(-800)}`,
        maxPersona: 4,
        maxMemories: 4,
        strictMembers: true,
      });
      const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');
      const highHypOrDepth = picked.depth >= 80 || picked.hyp >= 65;
      let motiveHint = '';
      if (picked.wasInRecentPlot) {
        motiveHint = '【核心动机：近期正文事件余波！】你们在刚过去不久的正文剧情里才发生过互动或秘密事件（请仔细核对正文里的真实经过与她的主观记忆认知！例如心虚叮嘱保密、羞耻试探态度、确认约定或回味余韵），她分开后心里一直七上八下，忍不住掏出手机主动给你发来 1~3 条私密微信！';
      } else if (highHypOrDepth) {
        motiveHint = '【核心动机：催眠成瘾依赖与撤回彩蛋】你身心对主角极度依恋食髓知味，先没忍住发了一条湿热露骨或充满依赖渴求的真心话并立刻慌张撤回（recallEgg=true），再补发 1~2 条脸红支吾掩饰或试探主角在哪里的消息（followUp）。';
      } else if (picked.vig >= 35 && picked.hyp < 70) {
        motiveHint = '【核心动机：察觉违和后的旁敲侧击】你对之前的时间断片或身体违和感心存疑虑，主动发来 1~2 条看似日常实则暗中试探主角口风的微信。';
      } else if (picked.hyp >= 25 || picked.hasHints) {
        motiveHint = '【核心动机：微醺挂念与潜意识亲近】受催眠度或身上暗示影响，你总是莫名想起主角，主动发来 1~2 条带着轻微撒娇、顺从或找借口想见面的日常微信。';
      } else {
        motiveHint = '【核心动机：熟人好感日常分享】你对主角颇有好感，随手发来 1~2 条充满生活气息的日常微信（吐槽眼前的课业/天气/食物，顺嘴问主角在忙什么）。';
      }

      const systemPrompt = `你是角色「${picked.name}」，此刻正拿着手机在微信上主动给主角发私聊消息。
【真人发信准则】
1. 【最近正文事实与主观记忆最高优先】：严格衔接最近正文剧情中两人刚发生过的事与当前时间（${worldTime || parsed.raw}），绝不写与正文割裂的失忆台词！
2. ${motiveHint}
3. 口语自然简短，不写动作旁白、不加引号，心虚严肃时不发表情包。若判断此刻深夜熟睡或完全不适合看手机，输出 {"skip": true}。
否则严格输出合法 JSON 对象（不要 markdown 代码块）：
{"skip": false, "messages": ["第一条短消息", "可选第二条短消息", "可选第三条"], "recallEgg": ${highHypOrDepth && !picked.wasInRecentPlot ? 'true' : 'false'}, "followUp": "${highHypOrDepth && !picked.wasInRecentPlot ? '撤回后慌张找补的一句话' : ''}"}`;

      const userPrompt = [
        `【最近正文剧情（最高权重！核对刚刚发生的事与主观认知）】\n${storyCtx}`,
        `【角色当前实时 MVU 状态与暗示】\n${formatRichCharStateForSocial(picked.name)}`,
        `【当前时间与主角地点】时间：${worldTime || parsed.raw}（${getCurrentPeriod(parsed)}） ｜ 主角地点：${worldLoc || state.statData?.世界?.当前地点 || '学园'}`,
        loreCtx ? `【角色基础人设与往期记忆】\n${loreCtx.slice(0, 2600)}` : '',
        `请以「${picked.name}」此刻的真实心境，生成主动发给主角的微信消息。`,
      ].filter(Boolean).join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, true);
      const obj = typeof res === 'object' && res?.__toolArgs ? res.__toolArgs : tryParseJsonSafe(res);
      let msgs = [];
      let recallEgg = false;
      let followUp = '';
      if (obj && typeof obj === 'object') {
        if (obj.skip) return;
        if (Array.isArray(obj.messages)) msgs = obj.messages.map(x => String(x || '').trim()).filter(Boolean).slice(0, 2);
        else if (typeof obj.message === 'string' && obj.message.trim()) msgs = [obj.message.trim()];
        recallEgg = Boolean(obj.recallEgg) && highDepth;
        followUp = String(obj.followUp || '').trim();
      } else if (typeof res === 'string' && res.trim()) {
        msgs = [res.trim().slice(0, 120)];
      }
      if (!msgs.length && !followUp) return;

      sess.hiddenInChatList = false;
      const isViewingNow = state.isOpen && state.activeApp === 'chat' && state.activeChatId === sess.id;

      const commitMessages = () => {
        let added = 0;
        if (recallEgg) {
          sess.messages.push({ isMe: false, sender: picked.name, type: 'recall', text: `${picked.name} 撤回了一条消息`, time: parsed.timeStr });
          added += 1;
          const afterText = followUp || msgs[0];
          if (afterText) {
            sess.messages.push({ isMe: false, sender: picked.name, type: 'text', text: afterText, time: parsed.timeStr });
            added += 1;
          }
        } else {
          msgs.forEach(txt => {
            sess.messages.push({ isMe: false, sender: picked.name, type: 'text', text: txt, time: parsed.timeStr });
            added += 1;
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
    } catch (e) {
      console.warn('[AndroidPhone] 主动消息生成失败:', e);
      state.proactiveTypingId = null;
    } finally {
      state.proactiveBusy = false;
    }
  }

  async function generateWeiboTreehole() {
    if (state.weiboLoading) return;
    state.weiboLoading = true;
    render();
    try {
      const storyCtx = await getRecentStoryContext(state.config.contextFloors);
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


  // ==================== 6.5 异界来客（隐藏角色触发、世界书与变量写入） ====================
  function getKomaroUnlockProgress() {
    const unlocked = Boolean(getCharRecord('小麻吕'));
    let maxAff = 0;
    let maxHyp = 0;
    FIXED_CHAR_NAMES.forEach(name => {
      const r = getCharRecord(name);
      if (!r) return;
      maxAff = Math.max(maxAff, Number(r.好感度) || 0);
      maxHyp = Math.max(maxHyp, Number(r.催眠度) || 0);
    });
    const affGoal = 25;
    const hypGoal = 15;
    const eligible = unlocked || maxAff >= affGoal || maxHyp >= hypGoal;
    return { unlocked, maxAff, maxHyp, affGoal, hypGoal, eligible };
  }

  async function ensureKomaroLorebookEntry() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === KOMARO_LORE_ENTRY_NAME || (e.comment || '') === '陆奥小麻吕_角色设定');
      if (existing) {
        existing.comment = KOMARO_LORE_ENTRY_NAME;
        existing.keys = Array.from(new Set([...(existing.keys || []), ...KOMARO_LORE_KEYS]));
        existing.content = KOMARO_LORE_CONTENT;
        existing.enabled = true;
        existing.constant = false;
        existing.strategy = { type: 'selective' };
        if (typeof setLorebookEntries === 'function') await setLorebookEntries(bookName, [existing]);
        else if (typeof replaceLorebookEntries === 'function') await replaceLorebookEntries(bookName, entries);
        return { ok: true, msg: `已更新绿灯人设「${KOMARO_LORE_ENTRY_NAME}」` };
      }
      if (typeof createLorebookEntries === 'function') {
        await createLorebookEntries(bookName, [{
          comment: KOMARO_LORE_ENTRY_NAME,
          keys: KOMARO_LORE_KEYS,
          content: KOMARO_LORE_CONTENT,
          enabled: true,
          constant: false,
          strategy: { type: 'selective' },
        }]);
        return { ok: true, msg: `已写入绿灯人设「${KOMARO_LORE_ENTRY_NAME}」` };
      }
      return { ok: false, msg: '当前酒馆助手版本不支持创建世界书条目' };
    } catch (e) {
      return { ok: false, msg: '世界书写入异常：' + e.message };
    }
  }
  function isKomaroLorebookEntry(e) {
    const c = String(e?.comment || '');
    return c === KOMARO_LORE_ENTRY_NAME || c === '陆奥小麻吕_角色设定';
  }

  function isKomaroUnlockedInCurrentSave() {
    try {
      const sd = getStatData();
      const others = sd && sd['其他角色'];
      if (others && typeof others === 'object') {
        if (others['陆奥小麻吕'] || others['小麻吕']) return true;
      }
    } catch {}
    try {
      const contacts = state.chatData && Array.isArray(state.chatData.contacts) ? state.chatData.contacts : [];
      if (contacts.some(c => {
        const n = String(c?.name || c?.id || '');
        return n.includes('小麻吕');
      })) return true;
    } catch {}
    return false;
  }

  async function removeKomaroLorebookEntry() {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return { ok: false, msg: '当前角色卡未绑定主世界书' };
      if (typeof getLorebookEntries !== 'function') return { ok: false, msg: '当前环境不支持读取世界书条目' };
      const entries = (await getLorebookEntries(bookName)) || [];
      const toDelete = entries.filter(isKomaroLorebookEntry);
      if (!toDelete.length) return { ok: true, msg: '世界书中无小麻吕条目' };
      const uids = toDelete.map(e => e.uid).filter(u => u !== undefined && u !== null);
      if (typeof deleteLorebookEntries === 'function' && uids.length) {
        await deleteLorebookEntries(bookName, uids);
      } else if (typeof replaceLorebookEntries === 'function') {
        await replaceLorebookEntries(bookName, entries.filter(e => !isKomaroLorebookEntry(e)));
      } else if (typeof deleteWorldbookEntries === 'function') {
        await deleteWorldbookEntries(bookName, isKomaroLorebookEntry);
      } else if (typeof setLorebookEntries === 'function') {
        toDelete.forEach(e => { e.enabled = false; });
        await setLorebookEntries(bookName, toDelete);
      }
      return { ok: true, msg: `已从当前新档移除「${KOMARO_LORE_ENTRY_NAME}」` };
    } catch (e) {
      return { ok: false, msg: '移除小麻吕世界书异常：' + e.message };
    }
  }

  async function syncKomaroLorebookForCurrentSave(forceRemove = false) {
    if (forceRemove || !isKomaroUnlockedInCurrentSave()) {
      return await removeKomaroLorebookEntry();
    }
    return await ensureKomaroLorebookEntry();
  }

  async function removeKomaroFromMvuVariables() {
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data && data.stat_data.其他角色 && typeof data.stat_data.其他角色 === 'object') {
          let changed = false;
          if ('小麻吕' in data.stat_data.其他角色) { delete data.stat_data.其他角色['小麻吕']; changed = true; }
          if ('陆奥小麻吕' in data.stat_data.其他角色) { delete data.stat_data.其他角色['陆奥小麻吕']; changed = true; }
          if (changed) await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu 清理小麻吕变量失败:', e);
    }
    try {
      if (typeof updateVariablesWith === 'function') {
        await updateVariablesWith(vars => {
          const others = vars?.stat_data?.其他角色;
          if (others && typeof others === 'object') {
            delete others['小麻吕'];
            delete others['陆奥小麻吕'];
          }
          return vars;
        }, { type: 'chat' });
      }
    } catch {}
    if (state.statData && state.statData.其他角色 && typeof state.statData.其他角色 === 'object') {
      delete state.statData.其他角色['小麻吕'];
      delete state.statData.其他角色['陆奥小麻吕'];
    }
  }

  async function addKomaroToMvuVariables() {
    const komaroRecord = {
      好感度: 60,
      催眠度: 0,
      催眠深度: 0,
      警戒度: 0,
      当前状态: '呆萌黏人',
      脸部描写: '眼下挂着浅浅黑眼圈，半睁的睡眼透着柔和亮光，鼻梁贴着小创可贴',
      当前穿着: '略显宽大的樱川高校冬装制服外套（袖口盖住半截手背，胸前却被丰满曲线撑起），白色百褶短裙与短袜',
      内衣: '未暴露',
      已加微信: false,
      短期暗示: {},
      永久暗示: {},
    };
    let syncedToMvu = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          if (!data.stat_data.其他角色 || typeof data.stat_data.其他角色 !== 'object') data.stat_data.其他角色 = {};
          const curKmr = data.stat_data.其他角色['小麻吕'];
          if (!curKmr) {
            data.stat_data.其他角色['小麻吕'] = komaroRecord;
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          } else if (typeof curKmr.已加微信 !== 'boolean' || typeof curKmr.短期暗示 !== 'object' || curKmr.短期暗示 === null || Array.isArray(curKmr.短期暗示) || typeof curKmr.永久暗示 !== 'object' || curKmr.永久暗示 === null || Array.isArray(curKmr.永久暗示)) {
            if (typeof curKmr.已加微信 !== 'boolean') curKmr.已加微信 = false;
            if (typeof curKmr.短期暗示 !== 'object' || curKmr.短期暗示 === null || Array.isArray(curKmr.短期暗示)) curKmr.短期暗示 = {};
            if (typeof curKmr.永久暗示 !== 'object' || curKmr.永久暗示 === null || Array.isArray(curKmr.永久暗示)) curKmr.永久暗示 = {};
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
          }
          syncedToMvu = true;
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] Mvu.replaceMvuData 写入失败，尝试回退:', e);
    }

    if (!syncedToMvu) {
      try {
        if (typeof insertOrAssignVariables === 'function') {
          await insertOrAssignVariables({ stat_data: { 其他角色: { 小麻吕: komaroRecord } } }, { type: 'chat' });
          syncedToMvu = true;
        } else if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars.stat_data) vars.stat_data = {};
            if (!vars.stat_data.其他角色 || typeof vars.stat_data.其他角色 !== 'object') vars.stat_data.其他角色 = {};
            if (!vars.stat_data.其他角色['小麻吕']) vars.stat_data.其他角色['小麻吕'] = komaroRecord;
            return vars;
          }, { type: 'chat' });
          syncedToMvu = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] 酒馆变量回退写入失败:', e);
      }
    }

    if (!state.statData || typeof state.statData !== 'object') state.statData = {};
    if (!state.statData.其他角色 || typeof state.statData.其他角色 !== 'object') state.statData.其他角色 = {};
    if (!state.statData.其他角色['小麻吕']) state.statData.其他角色['小麻吕'] = komaroRecord;
    ensureDynamicContacts();
    const sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === '小麻吕');
    if (sess) {
      sess.hiddenInChatList = false;
      saveChatData();
    }
    return { ok: true, syncedToMvu, msg: syncedToMvu ? 'MVU 变量已新增「小麻吕」' : '已在手机端解锁「小麻吕」' };
  }

  async function injectKomaroOpeningStory() {
    const storyMsg = `<komaro_monologue>
${KOMARO_OPENING_STORY}
</komaro_monologue>`;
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
        await ctx.executeSlashCommandsWithOptions(`/sendas name="陆奥小麻吕" ${escaped}`);
        return { ok: true, msg: '初遇剧情已发送到酒馆聊天' };
      }
    } catch (e) {
      console.warn('[AndroidPhone] slash sendas 失败:', e);
    }
    return { ok: false, msg: '未能自动写入正文，已在手机内为你展开完整剧情' };
  }

  async function triggerVisitorKomaro(forceUnlock = false) {
    if (state.visitorBusy) return;
    const prog = getKomaroUnlockProgress();
    if (!forceUnlock && !prog.eligible) {
      state.visitorStatus = `尚未满足前往条件（需任一女主好感度 ≥ ${prog.affGoal} 或催眠度 ≥ ${prog.hypGoal}%）`;
      render();
      return;
    }
    state.visitorBusy = true;
    state.visitorStatus = '正在打开异界裂隙：写入绿灯人设、新增 MVU 角色并载入初遇剧情...';
    render();
    try {
      const [loreRes, mvuRes, storyRes] = await Promise.all([
        ensureKomaroLorebookEntry(),
        addKomaroToMvuVariables(),
        injectKomaroOpeningStory(),
      ]);
      syncFromMvu(false);
      state.visitorStatus = [
        `世界书：${loreRes.msg}`,
        `变量：${mvuRes.msg}`,
        `正文：${storyRes.msg}`,
      ].join(' ｜ ');
      state.visitorStoryOpen = true;
    } catch (e) {
      state.visitorStatus = '触发失败：' + e.message;
    } finally {
      state.visitorBusy = false;
      render();
    }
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
    wbHome: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
    wbMsg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    wbMe: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    wbRepost: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
    wbComment: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    quests: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" stroke="#38bdf8"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="#fbbf24"/></svg>`,
    wish: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff9e6" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z" fill="rgba(255,217,120,0.35)"/><circle cx="18.5" cy="5.5" r="1.2" fill="#ffd978" stroke="none"/><circle cx="5.5" cy="18.5" r="1" fill="#9ad4ff" stroke="none"/></svg>`,
    wbLike: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
  };

  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #st-phone-root {
      width: 100%; height: 100%; overflow: hidden; background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif;
      color: #f4f2f8;
    }
    input, textarea, select { user-select: text !important; -webkit-user-select: text !important; pointer-events: auto; }

    /* 悬浮胶囊 */
    .fab-wrap {
      display: inline-flex; align-items: center; border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: linear-gradient(135deg, rgba(18, 22, 46, 0.94), rgba(56, 20, 88, 0.94));
      color: #fff; user-select: none; overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(16px);
    }
    .fab-drag-handle {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 10px 8px 10px 12px; color: rgba(255, 255, 255, 0.56);
      cursor: grab; touch-action: none; font-size: 13px; line-height: 1;
      border-right: 1px solid rgba(255, 255, 255, 0.12);
    }
    .fab-drag-handle:active { cursor: grabbing; color: #fff; background: rgba(255, 255, 255, 0.08); }
    .fab-open-btn {
      display: inline-flex; align-items: center; gap: 7px; padding: 10px 14px 10px 11px;
      background: transparent; border: none; color: #fff; font-size: 13px; font-weight: 500; cursor: pointer;
    }
    .fab-open-btn:active { background: rgba(255, 255, 255, 0.12); }
    .fab-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; }
    .fab-unread-badge {
      min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;
      background: #ef4444; color: #fff; font-size: 11px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.75); line-height: 1;
    }
    .app-tile { position: relative; }
    .app-unread-badge {
      position: absolute; top: -4px; right: calc(50% - 31px); min-width: 18px; height: 18px;
      padding: 0 5px; border-radius: 999px; background: #ef4444; color: #fff;
      font-size: 10.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
      border: 1.5px solid rgba(15, 20, 36, 0.85); box-shadow: 0 2px 6px rgba(239, 68, 68, 0.55); z-index: 3; pointer-events: none;
    }
    .wx-ava-wrap { position: relative; flex-shrink: 0; }
    .wx-unread-badge {
      position: absolute; top: -4px; right: -4px; min-width: 17px; height: 17px; padding: 0 4px;
      border-radius: 999px; background: #FA5151; color: #fff; font-size: 10.5px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; border: 1.5px solid #fff; z-index: 2;
    }
    .wx-recall-pill {
      align-self: center; font-size: 11.5px; color: #8c8c8c; background: rgba(0, 0, 0, 0.06);
      padding: 3px 10px; border-radius: 999px; margin: 4px 0; text-align: center;
    }
    .wb-th-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 12px; background: linear-gradient(135deg, #eef2ff, #f5f3ff);
      border-bottom: 1px solid #e0e7ff; color: #4338ca; font-size: 12px;
    }
    .wb-th-pill {
      display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 4px;
      background: #ede9fe; color: #6d28d9; font-size: 10.5px; font-weight: 600; margin-left: 5px;
    }
    .wb-floor-tag {
      display: inline-block; font-size: 10px; font-weight: 700; color: #6d28d9;
      background: #ede9fe; padding: 0 4px; border-radius: 4px; margin-right: 4px;
    }

    /* ==================== 旗舰真机钛金属外壳 & 实体按键 ==================== */
    .phone-shell-stage {
      position: relative; width: 100%; height: 100%; padding: 4px 5px 8px;
      display: flex; flex-direction: column;
    }
    .phone-window {
      position: relative; width: 100%; height: 100%; border-radius: 48px; padding: 9px;
      background: linear-gradient(145deg, #6b7280 0%, #373c48 22%, #181a21 52%, #2c313d 80%, #565d6b 100%);
      box-shadow:
        0 24px 56px rgba(0, 0, 0, 0.68),
        0 4px 14px rgba(0, 0, 0, 0.42),
        inset 0 0 0 1.4px rgba(255, 255, 255, 0.34),
        inset 0 0 0 3px rgba(15, 17, 23, 0.92);
      display: flex; flex-direction: column;
    }
    /* 听筒微缝 */
    .phone-earpiece {
      position: absolute; top: 4px; left: 50%; transform: translateX(-50%);
      width: 48px; height: 3px; border-radius: 99px;
      background: #08090c; box-shadow: inset 0 1px 1px rgba(255,255,255,0.12);
      z-index: 12; pointer-events: none;
    }
    /* 侧边实体金属按键 */
    .hw-btn {
      position: absolute; width: 3.5px; border-radius: 3px 0 0 3px;
      background: linear-gradient(180deg, #747b8a, #323743 55%, #5d6473);
      box-shadow: -1px 1px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.4);
      pointer-events: none; z-index: 1;
    }
    .hw-btn.mute { left: -3px; top: 102px; height: 22px; }
    .hw-btn.vol-up { left: -3px; top: 140px; height: 44px; }
    .hw-btn.vol-dn { left: -3px; top: 194px; height: 44px; }
    .hw-btn.power {
      left: auto; right: -3px; top: 158px; height: 64px;
      border-radius: 0 3px 3px 0;
      box-shadow: 1px 1px 3px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.4);
    }

    .android-screen {
      flex: 1; min-height: 0; border-radius: 39px; overflow: hidden;
      display: flex; flex-direction: column; position: relative;
      background: linear-gradient(180deg, #12172e 0%, #1b153f 42%, #2c1348 80%, #0f071a 100%);
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.72);
    }
    .android-screen.light-mode { background: #EDEDED; color: #191919; }
    .android-screen.weibo-light { background: #FFFFFF; color: #191919; }

    /* 状态栏与灵动岛 (Dynamic Island) */
    .sys-bar {
      height: 40px; padding: 2px 18px 0; display: flex; align-items: center; justify-content: space-between;
      font-size: 12.5px; font-weight: 700; letter-spacing: -0.2px; color: rgba(255, 255, 255, 0.97);
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.28); flex-shrink: 0; cursor: grab; touch-action: none; position: relative; z-index: 30;
    }
    .sys-bar:active { cursor: grabbing; }
    .sys-time-lbl { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13px; }
    .android-screen.light-mode .sys-bar { background: #EDEDED; color: #191919; text-shadow: none; }
    .android-screen.weibo-light .sys-bar { background: #FFFFFF; color: #191919; text-shadow: none; }

    .sys-camera-pill {
      position: absolute; left: 50%; top: 8px; transform: translateX(-50%);
      min-width: 88px; height: 24px; padding: 0 9px; border-radius: 999px; background: #07080c;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28), inset 0 0 0 1px rgba(255, 255, 255, 0.1);
      display: inline-flex; align-items: center; justify-content: space-between; gap: 7px;
      cursor: pointer; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s;
    }
    .sys-camera-pill:hover { transform: translateX(-50%) scale(1.04); box-shadow: 0 4px 14px rgba(0,0,0,0.38), inset 0 0 0 1px rgba(255,255,255,0.18); }
    .sys-camera-pill:active { transform: translateX(-50%) scale(0.97); }
    .di-lens {
      width: 10px; height: 10px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #3b82f6 0%, #1e1b4b 45%, #030712 85%);
      box-shadow: inset 0 0 0 1.2px rgba(255, 255, 255, 0.14); flex-shrink: 0;
    }
    .di-live-dots { display: inline-flex; align-items: center; gap: 4px; }
    .di-dot { width: 6px; height: 6px; border-radius: 50%; background: #10b981; box-shadow: 0 0 6px #10b981; }
    .di-dot.warn { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .di-dot.danger { background: #ef4444; box-shadow: 0 0 6px #ef4444; }
    .di-mini-txt { font-size: 9.5px; font-weight: 800; color: #f8fafc; letter-spacing: 0; line-height: 1; font-variant-numeric: tabular-nums; }

    /* 灵动岛展开态悬浮窗 */
    .island-drawer {
      position: absolute; left: 12px; right: 12px; top: 38px; z-index: 45;
      padding: 12px 14px; border-radius: 24px;
      background: rgba(10, 12, 18, 0.94); color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
      animation: diPopIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes diPopIn {
      0% { opacity: 0; transform: translateY(-8px) scale(0.94); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    .di-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .di-chip {
      font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px;
      background: rgba(255, 255, 255, 0.1); color: #e2e8f0; border: none; cursor: pointer;
    }
    .di-chip.wx { background: rgba(7, 193, 96, 0.24); color: #86efac; }
    .di-bar-bg { height: 5px; border-radius: 999px; background: rgba(255,255,255,0.12); overflow: hidden; margin-top: 5px; }
    .di-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #34d399, #fbbf24, #ef4444); }

    .sys-icons { display: flex; align-items: center; gap: 5px; }
    .close-phone-btn {
      margin-left: 3px; background: rgba(255, 255, 255, 0.16); border: none; color: inherit;
      border-radius: 50%; width: 20px; height: 20px; font-size: 10.5px; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; transition: background 0.15s;
    }
    .close-phone-btn:hover { background: rgba(255, 255, 255, 0.28); }
    .android-screen.light-mode .close-phone-btn, .android-screen.weibo-light .close-phone-btn { background: rgba(0, 0, 0, 0.07); }

    .screen-body {
      flex: 1; min-height: 0; overflow-y: auto; padding: 10px 15px 14px;
      scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
      position: relative; z-index: 2;
    }
    .screen-body.home-mode { display: flex; flex-direction: column; padding: 8px 15px 8px; overflow: hidden; }
    .screen-body.full-app-mode { padding: 0; overflow: hidden; display: flex; flex-direction: column; }

    .gesture-bar { height: 21px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative; z-index: 15; }
    .gesture-bar:hover .gesture-pill { width: 128px; opacity: 0.95; }
    .android-screen.light-mode .gesture-bar { background: #F7F7F7; }
    .android-screen.weibo-light .gesture-bar { background: #FFFFFF; }
    .gesture-pill { width: 118px; height: 4.5px; border-radius: 999px; background: rgba(255, 255, 255, 0.76); transition: width 0.18s ease, opacity 0.18s; }
    .android-screen.light-mode .gesture-pill, .android-screen.weibo-light .gesture-pill { background: rgba(0, 0, 0, 0.3); }

    /* ==================== 旗舰 iOS 18 / 澎湃 OS 桌面双小组件 ==================== */
    .ios-widget-row {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      margin: 2px 0 14px; flex-shrink: 0;
    }
    .ios-widget {
      position: relative; border-radius: 22px; padding: 12px 13px;
      background: linear-gradient(155deg, rgba(255, 255, 255, 0.22) 0%, rgba(15, 23, 42, 0.42) 100%);
      border: 1px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.35);
      backdrop-filter: blur(22px) saturate(150%); -webkit-backdrop-filter: blur(22px) saturate(150%);
      color: #fff; display: flex; flex-direction: column; justify-content: space-between;
      min-height: 112px; overflow: hidden; text-align: left;
    }
    button.ios-widget { cursor: pointer; transition: transform 0.16s ease, background 0.16s; }
    button.ios-widget:hover { transform: translateY(-1px); }
    button.ios-widget:active { transform: scale(0.97); }
    .ios-w-clock {
      font-size: 33px; font-weight: 700; letter-spacing: -1.4px; line-height: 1;
      font-variant-numeric: tabular-nums; text-shadow: 0 2px 10px rgba(0,0,0,0.22);
    }
    .ios-w-date { font-size: 11px; font-weight: 600; color: rgba(255, 255, 255, 0.92); margin-top: 4px; }
    .ios-w-foot { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-top: 8px; }
    .ios-w-pill {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700;
      background: rgba(255, 255, 255, 0.2); color: #fff; backdrop-filter: blur(6px);
      max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .ios-w-pill.gold { background: rgba(251, 191, 36, 0.28); color: #fef08a; border: 1px solid rgba(253, 224, 71, 0.35); }
    .ios-w-ev-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
    .ios-w-ev-tag {
      font-size: 9.5px; font-weight: 800; letter-spacing: 0.3px; text-transform: uppercase;
      color: #fde68a; display: inline-flex; align-items: center; gap: 4px;
    }
    .ios-w-ev-title {
      font-size: 12.5px; font-weight: 700; line-height: 1.32; color: #fff;
      margin-top: 5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .ios-w-ev-sub {
      font-size: 10px; color: rgba(255, 255, 255, 0.8); margin-top: 3px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    .app-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px 8px; padding: 2px 0 8px; flex: 1; min-height: 0; overflow-y: auto; align-content: start; scrollbar-width: none; }
    .app-grid::-webkit-scrollbar { display: none; }
    .app-tile {
      display: flex; flex-direction: column; align-items: center; gap: 5px;
      cursor: pointer; background: transparent; border: none; color: #fff; padding: 0;
      position: relative; user-select: none; -webkit-user-select: none; touch-action: none;
    }
    .app-icon {
      width: 54px; height: 54px; border-radius: 14.5px; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.26), inset 0 1.2px 0.5px rgba(255, 255, 255, 0.45), inset 0 -1px 1px rgba(0, 0, 0, 0.18);
      transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), outline-color 0.16s; position: relative; overflow: hidden;
    }
    .app-icon::after {
      content: ''; position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 46%);
    }
    .app-tile:hover .app-icon { transform: scale(1.06); }
    .app-tile:active .app-icon { transform: scale(0.93); }
    .app-tile.dragging { opacity: 0.32; transform: scale(0.9); }
    .app-tile.drop-target .app-icon { outline: 2.5px solid #ffdf85; box-shadow: 0 0 18px rgba(255, 223, 133, 0.45); transform: scale(1.09); }
    .app-name { font-size: 11px; font-weight: 500; letter-spacing: 0.1px; color: #fff; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.62); white-space: nowrap; }
    .app-drag-ghost {
      position: fixed; z-index: 2147483647; pointer-events: none;
      transform: translate(-50%, -50%) scale(1.14); opacity: 0.94;
      filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.55));
      transition: none;
    }

    .ic-cal-dyn { background: linear-gradient(180deg, #ffffff 0%, #f4f4f6 100%); flex-direction: column; justify-content: center; }
    .ic-cal-dyn::after { display: none; }
    .ic-cal-wk { font-size: 9.5px; font-weight: 800; color: #ff3b30; line-height: 1.1; letter-spacing: 0.4px; }
    .ic-cal-day { font-size: 26px; font-weight: 400; color: #1c1c1e; line-height: 1.05; margin-top: 1px; font-variant-numeric: tabular-nums; }
    .ic-char { background: linear-gradient(160deg, #ff6495 0%, #ec4899 52%, #be185d 100%); }
    .ic-table { background: linear-gradient(160deg, #7c83ff 0%, #5b54f1 55%, #3730a3 100%); }
    .ic-chat { background: linear-gradient(180deg, #2ce075 0%, #07c160 100%); }
    .ic-weibo { background: linear-gradient(180deg, #fffbeb 0%, #fde68a 100%); }
    .ic-set { background: linear-gradient(180deg, #cbd5e1 0%, #64748b 100%); }
    .ic-visitor { background: linear-gradient(150deg, #f472b6 0%, #8b5cf6 54%, #3b82f6 100%); }
    .ic-profile { background: linear-gradient(150deg, #2b3040 0%, #151822 100%); border: 1px solid rgba(251, 191, 36, 0.48); }
    .ic-jobs { background: linear-gradient(180deg, #38bdf8 0%, #2563eb 100%); }
    .ic-darknet { background: linear-gradient(160deg, #1e293b 0%, #090d14 100%); border: 1px solid rgba(16,185,129,0.5); }
    .ic-wish { background: linear-gradient(155deg, #3b2d7a 0%, #131836 100%); border: 1px solid rgba(255, 217, 120, 0.65); }
    .ic-quests { background: linear-gradient(160deg, #0ea5e9 0%, #0f294a 100%); }
    .ic-map { background: linear-gradient(155deg, #34d399 0%, #0ea5e9 100%); }

    /* ===== 樱川市四分区地图 App（手机端深度适配） ===== */
    .map-zone-tabs {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 8px;
    }
    .map-zone-tab {
      position: relative; border: 1px solid rgba(255,255,255,0.14); background: rgba(15,23,42,0.72);
      color: rgba(255,255,255,0.78); border-radius: 10px; padding: 6px 3px; font-size: 11px;
      font-weight: 600; cursor: pointer; display: flex; flex-direction: column; align-items: center;
      gap: 2px; transition: all 0.16s ease;
    }
    .map-zone-tab.active {
      background: #f8fafc; color: #0f172a; border-color: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.28);
    }
    .map-zone-dot { width: 6px; height: 6px; border-radius: 999px; display: inline-block; }
    .map-here-chip {
      font-size: 9px; line-height: 1; padding: 2px 4px; border-radius: 4px;
      background: #0ea5e9; color: #fff; font-weight: 700;
    }
    .map-viewport {
      position: relative; width: calc(100% + 12px); margin: 0 -6px 8px; border-radius: 14px;
      overflow: auto; -webkit-overflow-scrolling: touch;
      border: 1px solid rgba(255,255,255,0.18); background: #0f172a;
      box-shadow: 0 10px 24px rgba(0,0,0,0.42);
      scrollbar-width: none;
    }
    .map-viewport::-webkit-scrollbar { display: none; }
    .map-viewport.zoomed { height: 345px; cursor: grab; touch-action: pan-x pan-y; }
    .map-viewport.zoomed.panning { cursor: grabbing; }
    .map-canvas {
      position: relative; width: 100%; aspect-ratio: 16 / 9; user-select: none;
    }
    .map-viewport.zoomed .map-canvas {
      height: 345px; width: 613px; aspect-ratio: auto;
    }
    .map-bg-img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
    .map-pin {
      position: absolute; transform: translate(-50%, -100%); z-index: 10;
      border: none; background: transparent; padding: 0; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; transition: transform 0.15s ease;
    }
    .map-pin.selected, .map-pin:active { transform: translate(-50%, -106%) scale(1.08); z-index: 25; }
    .map-pin.is-player { z-index: 30; }
    .map-me-ava {
      width: 28px; height: 28px; border-radius: 999px; margin-bottom: 3px;
      background: linear-gradient(135deg, #38bdf8, #4f46e5); color: #fff; font-size: 12px;
      font-weight: 800; display: flex; align-items: center; justify-content: center;
      border: 2px solid #fff; box-shadow: 0 4px 12px rgba(14,165,233,0.75);
    }
    .map-pin-pill {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px;
      font-size: 10.5px; font-weight: 700; white-space: nowrap; line-height: 1.15;
      box-shadow: 0 3px 10px rgba(0,0,0,0.48); border: 1.5px solid rgba(255,255,255,0.82);
    }
    .map-pin-pill.t-player { background: #0ea5e9; color: #082f49; border-color: #fff; }
    .map-pin-pill.t-home { background: #ec4899; color: #fff; }
    .map-pin-pill.t-work { background: #10b981; color: #022c22; }
    .map-pin-pill.t-bounty { background: #f43f5e; color: #fff; }
    .map-pin-pill.t-landmark { background: #fbbf24; color: #1c1917; }
    .map-pin-ava {
      width: 18px; height: 18px; border-radius: 999px; object-fit: cover;
      border: 1px solid rgba(255,255,255,0.92); flex-shrink: 0;
    }
    .map-pin-caret {
      width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent;
      border-top: 6px solid rgba(255,255,255,0.92); margin-top: -1px;
    }
    .map-bounty-dot {
      width: 6px; height: 6px; border-radius: 999px; background: #fde047;
      border: 1px solid #9f1239; flex-shrink: 0;
    }
    .map-toolbar {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 8px;
      font-size: 11px; color: rgba(255,255,255,0.72);
    }
    .map-detail-card {
      background: rgba(15,23,42,0.82); border: 1px solid rgba(255,255,255,0.14);
      border-radius: 14px; padding: 12px 13px;
    }
    .map-detail-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .map-risk-tag {
      font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; border: 1px solid transparent;
    }
    .map-risk-low { background: rgba(16,185,129,0.2); color: #6ee7b7; border-color: rgba(16,185,129,0.4); }
    .map-risk-mid { background: rgba(245,158,11,0.2); color: #fcd34d; border-color: rgba(245,158,11,0.4); }
    .map-risk-high { background: rgba(244,63,94,0.22); color: #fda4af; border-color: rgba(244,63,94,0.45); }
    .map-res-box {
      display: flex; align-items: center; gap: 8px; margin-top: 8px; padding: 7px 9px;
      border-radius: 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
    }
    .map-res-ava {
      width: 34px; height: 34px; border-radius: 999px; object-fit: cover;
      border: 1.5px solid rgba(244,114,182,0.7); flex-shrink: 0;
    }
    .vis-hero {
      position: relative; padding: 14px; border-radius: 18px;
      background: linear-gradient(145deg, rgba(139, 92, 246, 0.28), rgba(244, 114, 182, 0.16));
      border: 1px solid rgba(255, 255, 255, 0.18); margin-bottom: 12px;
    }
    .vis-row { display: flex; gap: 12px; align-items: center; }
    .vis-ava {
      width: 62px; height: 62px; border-radius: 16px; overflow: hidden; flex-shrink: 0;
      border: 2px solid rgba(255, 255, 255, 0.35); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
      background: #231942;
    }
    .vis-ava img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .vis-ava.locked img { filter: grayscale(1) brightness(0.72); }
    .vis-tag {
      display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
      font-size: 10.5px; font-weight: 600; background: rgba(255, 255, 255, 0.14); color: #fde68a;
    }
    .vis-tag.ok { background: rgba(16, 185, 129, 0.28); color: #86efac; }
    .vis-cond {
      margin-top: 10px; padding: 10px 12px; border-radius: 12px;
      background: rgba(0, 0, 0, 0.26); border: 1px solid rgba(255, 255, 255, 0.1); font-size: 12px;
    }
    .vis-cond-item { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; }
    .vis-bar { height: 5px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); overflow: hidden; margin-top: 4px; }
    .vis-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #f472b6, #a78bfa); }
    .vis-cta {
      width: 100%; margin-top: 12px; padding: 10px 14px; border-radius: 12px; border: none;
      font-size: 13px; font-weight: 700; cursor: pointer; color: #fff;
      background: linear-gradient(135deg, #ec4899, #8b5cf6); box-shadow: 0 6px 16px rgba(139, 92, 246, 0.38);
    }
    .vis-cta:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
    .vis-sub-btn {
      margin-top: 8px; width: 100%; padding: 7px 10px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.08);
      color: rgba(255, 255, 255, 0.82); font-size: 11.5px; cursor: pointer;
    }
    .vis-story-box {
      padding: 14px; border-radius: 16px; background: rgba(15, 18, 32, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.16); font-size: 12.5px; line-height: 1.8;
      color: rgba(255, 255, 255, 0.92); white-space: pre-wrap; max-height: 360px; overflow-y: auto;
    }

    .home-dock {
      flex-shrink: 0; margin-top: 8px; padding: 11px 14px; border-radius: 30px;
      background: rgba(255, 255, 255, 0.22); border: 1px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.35);
      backdrop-filter: blur(28px) saturate(170%); -webkit-backdrop-filter: blur(28px) saturate(170%);
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; align-items: center;
      transition: border-color 0.16s, box-shadow 0.16s, background 0.16s;
    }
    .home-dock.dock-active-zone {
      border-color: rgba(255, 223, 133, 0.65);
      background: rgba(255, 255, 255, 0.34);
      box-shadow: 0 0 22px rgba(255, 223, 133, 0.28);
    }
    .home-dock .app-icon { width: 52px; height: 52px; border-radius: 14px; }

    /* 通用暗色 App 卡片与控件 */
    .app-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .app-head-left { display: flex; align-items: center; gap: 6px; }
    .icon-back-btn {
      background: transparent; border: none; color: rgba(255, 255, 255, 0.9);
      width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .icon-back-btn:hover { background: rgba(255, 255, 255, 0.1); }
    .app-title { font-size: 16px; font-weight: 600; letter-spacing: 0.2px; }
    .btn-sm {
      padding: 5px 11px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.12); color: #fff; font-size: 12px; cursor: pointer; white-space: nowrap; flex-shrink: 0;
    }
    .btn-sm:hover { background: rgba(255, 255, 255, 0.22); }
    .btn-sm:disabled { opacity: 0.45; cursor: not-allowed; }
    .cfg-route-card {
      margin-top: 10px; padding: 10px 11px; border-radius: 12px;
      background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(129, 140, 248, 0.28);
    }
    .cfg-route-head {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;
    }
    .cfg-route-title { font-size: 12px; font-weight: 700; color: #e0e7ff; }
    .cfg-route-seg {
      display: inline-flex; gap: 3px; background: rgba(0, 0, 0, 0.28); padding: 2px; border-radius: 8px;
    }
    .cfg-route-btn {
      border: none; background: transparent; color: rgba(255, 255, 255, 0.65);
      font-size: 10.5px; font-weight: 600; padding: 3px 7px; border-radius: 6px; cursor: pointer;
    }
    .cfg-route-btn.active {
      background: rgba(99, 102, 241, 0.55); color: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.25);
    }
    .cfg-route-btn.tavern.active {
      background: rgba(16, 185, 129, 0.5); color: #ecfdf5;
    }
    .cfg-toggle-row {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      margin-top: 8px; padding: 8px 10px; border-radius: 10px; text-align: left;
      background: rgba(255, 255, 255, 0.055); border: 1px solid rgba(255, 255, 255, 0.1);
      color: #f4f2f8; font-size: 12px; cursor: pointer; user-select: none;
      transition: background 0.16s ease, border-color 0.16s ease;
    }
    .cfg-toggle-row:hover { background: rgba(255, 255, 255, 0.1); border-color: rgba(255, 255, 255, 0.22); }
    .cfg-toggle-row.is-on { border-color: rgba(7, 193, 96, 0.45); background: rgba(7, 193, 96, 0.1); }
    .cfg-switch {
      width: 36px; height: 20px; border-radius: 999px; flex-shrink: 0; position: relative;
      background: rgba(255, 255, 255, 0.22); transition: background 0.18s ease; pointer-events: none;
    }
    .cfg-toggle-row.is-on .cfg-switch { background: #07C160; }
    .cfg-switch-knob {
      position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35); transition: transform 0.18s ease;
    }
    .cfg-toggle-row.is-on .cfg-switch-knob { transform: translateX(16px); }
    .cfg-preset-row {
      width: 100%; display: flex; align-items: center; gap: 6px; padding: 5px 4px;
      background: transparent; border: none; color: #f4f2f8; font-size: 11.5px;
      text-align: left; cursor: pointer; border-radius: 6px;
    }
    .cfg-preset-row:hover { background: rgba(255, 255, 255, 0.07); }
    .cfg-check-dot {
      width: 15px; height: 15px; border-radius: 4px; flex-shrink: 0; display: inline-flex;
      align-items: center; justify-content: center; font-size: 10px; font-weight: 700;
      border: 1.5px solid rgba(255, 255, 255, 0.45); color: #fff; pointer-events: none;
    }
    .cfg-preset-row.is-checked .cfg-check-dot { background: #07C160; border-color: #07C160; }
    .pill-tag {
      display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px;
      background: rgba(255, 223, 133, 0.16); color: #ffdf85; border: 1px solid rgba(255, 223, 133, 0.32);
    }
    .card {
      background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 16px; padding: 13px; margin-bottom: 10px;
    }
    .seg-bar {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px;
      background: rgba(0, 0, 0, 0.32); padding: 4px; border-radius: 12px; margin-bottom: 12px;
    }
    .seg-btn {
      border: none; background: transparent; color: rgba(255, 255, 255, 0.68);
      padding: 7px 4px; border-radius: 8px; font-size: 12px; cursor: pointer; transition: background 0.15s;
    }
    .seg-btn.active { background: rgba(255, 255, 255, 0.18); color: #fff; font-weight: 600; }

    /* ==================== 人物状态 App（清爽浅色毛玻璃羁绊图鉴风） ==================== */
    .android-screen.char-light-mode {
      background: #F4F5FA !important;
      color: #1E293B;
    }
    .android-screen.char-light-mode .sys-bar {
      background: rgba(244, 245, 250, 0.92);
      color: #111827;
      text-shadow: none;
    }
    .android-screen.char-light-mode .close-phone-btn {
      background: rgba(15, 23, 42, 0.07);
      color: #111827;
    }
    .android-screen.char-light-mode .gesture-bar { background: #F4F5FA; }
    .android-screen.char-light-mode .gesture-pill { background: rgba(15, 23, 42, 0.28); }

    .ch-app {
      flex: 1; min-height: 0; display: flex; flex-direction: column;
      background:
        radial-gradient(circle at 92% 0%, rgba(244, 114, 182, 0.12), transparent 42%),
        radial-gradient(circle at 8% 14%, rgba(139, 92, 246, 0.1), transparent 44%),
        #F4F5FA;
      color: #1E293B;
    }
    .ch-header {
      padding: 6px 14px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: rgba(244, 245, 250, 0.86); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(15, 23, 42, 0.06); flex-shrink: 0; z-index: 10;
    }
    .ch-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ch-back-btn {
      width: 30px; height: 30px; border-radius: 50%; border: none;
      background: #FFFFFF; color: #1E293B; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.07);
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
    }
    .ch-back-btn:active { transform: scale(0.94); }
    .ch-title { font-size: 16px; font-weight: 800; color: #0F172A; letter-spacing: -0.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ch-sub-lbl { font-size: 10px; color: #64748B; font-weight: 600; margin-top: 1px; }
    .ch-top-pill {
      padding: 5px 11px; border-radius: 999px; border: 1px solid rgba(15, 23, 42, 0.08);
      background: #FFFFFF; color: #334155; font-size: 11.5px; font-weight: 700;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); cursor: pointer; flex-shrink: 0;
      display: inline-flex; align-items: center; gap: 4px;
    }
    .ch-top-pill.wx {
      background: #ECFDF5; color: #059669; border-color: rgba(16, 185, 129, 0.28);
    }
    .ch-scroll {
      flex: 1; min-height: 0; overflow-y: auto; padding: 10px 14px 18px;
      scrollbar-width: thin; scrollbar-color: rgba(15, 23, 42, 0.14) transparent;
    }
    .ch-sum-strip {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px;
    }
    .ch-sum-box {
      background: #FFFFFF; border-radius: 15px; padding: 8px 10px;
      border: 1px solid rgba(15, 23, 42, 0.05); box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
      display: flex; flex-direction: column; align-items: flex-start;
    }
    .ch-sum-v { font-size: 16px; font-weight: 800; color: #0F172A; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .ch-sum-k { font-size: 10px; font-weight: 600; color: #64748B; margin-top: 2px; }

    .ch-seg {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px;
      background: #E2E8F0; padding: 3.5px; border-radius: 12px; margin-bottom: 11px;
    }
    .ch-seg-btn {
      border: none; background: transparent; color: #64748B; padding: 6.5px 6px;
      border-radius: 9px; font-size: 12px; font-weight: 700; cursor: pointer; transition: all 0.16s;
    }
    .ch-seg-btn.active {
      background: #FFFFFF; color: #0F172A; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    }

    .ch-card {
      background: #FFFFFF; border-radius: 20px; padding: 12px 13px; margin-bottom: 10px;
      border: 1px solid rgba(15, 23, 42, 0.055);
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.045);
      cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .ch-card:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(15, 23, 42, 0.075); }
    .ch-card:active { transform: scale(0.99); }
    .ch-card.is-pinned {
      border-color: rgba(245, 158, 11, 0.42);
      background: linear-gradient(145deg, #FFFBEB 0%, #FFFFFF 48%);
    }
    .ch-card-top { display: flex; align-items: center; gap: 11px; }
    .ch-ava-ring {
      position: relative; width: 54px; height: 54px; border-radius: 17px; padding: 2px; flex-shrink: 0;
      background: linear-gradient(135deg, #CBD5E1, #E2E8F0);
    }
    .ch-ava-ring.hypno { background: linear-gradient(135deg, #EC4899, #8B5CF6); box-shadow: 0 4px 12px rgba(168, 85, 247, 0.25); }
    .ch-ava-ring.warn { background: linear-gradient(135deg, #F59E0B, #EF4444); box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2); }
    .ch-ava-inner {
      width: 100%; height: 100%; border-radius: 15px; overflow: hidden;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 18px; color: #FFFFFF; border: 2px solid #FFFFFF;
    }
    .ch-wx-dot {
      position: absolute; right: -3px; bottom: -3px; width: 17px; height: 17px; border-radius: 50%;
      background: #07C160; color: #FFFFFF; font-size: 9.5px; font-weight: 900;
      display: flex; align-items: center; justify-content: center; border: 2px solid #FFFFFF;
      box-shadow: 0 2px 5px rgba(7, 193, 96, 0.35);
    }
    .ch-head-info { flex: 1; min-width: 0; }
    .ch-name-line { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .ch-name-txt { font-size: 15px; font-weight: 800; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ch-pin-tag {
      font-size: 9.5px; font-weight: 800; padding: 1.5px 6px; border-radius: 999px;
      background: #FEF3C7; color: #B45309; flex-shrink: 0;
    }
    .ch-stage-pill {
      font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px;
      background: #F3E8FF; color: #7E22CE; flex-shrink: 0;
    }
    .ch-pin-btn {
      border: none; background: #F1F5F9; color: #94A3B8; width: 26px; height: 26px;
      border-radius: 8px; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .ch-pin-btn.on { background: #FEF3C7; color: #F59E0B; }
    .ch-status-line {
      margin-top: 4px; display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: #475569;
    }
    .ch-status-txt { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ch-hint-chip {
      font-size: 10px; font-weight: 700; padding: 1.5px 7px; border-radius: 999px;
      background: #EDE9FE; color: #6D28D9; flex-shrink: 0;
    }

    .ch-mini-grid {
      margin-top: 10px; padding-top: 9px; border-top: 1px solid #F1F5F9;
      display: grid; grid-template-columns: 1fr 1fr; gap: 7px 12px;
    }
    .ch-m-item { display: flex; flex-direction: column; gap: 3px; }
    .ch-m-lbl { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 700; color: #64748B; font-variant-numeric: tabular-nums; }
    .ch-m-track { height: 5.5px; border-radius: 999px; background: #EEF2F6; overflow: hidden; }
    .ch-m-fill { height: 100%; border-radius: 999px; transition: width 0.25s ease; }
    .ch-m-fill.favor { background: linear-gradient(90deg, #FB7185, #F43F5E); }
    .ch-m-fill.hypno { background: linear-gradient(90deg, #A855F7, #7C3AED); }
    .ch-m-fill.depth { background: linear-gradient(90deg, #EC4899, #6366F1); }
    .ch-m-fill.vig-low { background: linear-gradient(90deg, #34D399, #10B981); }
    .ch-m-fill.vig-mid { background: linear-gradient(90deg, #FBBF24, #F59E0B); }
    .ch-m-fill.vig-high { background: linear-gradient(90deg, #F87171, #DC2626); }

    /* 角色详情页 */
    .ch-hero-card {
      background: #FFFFFF; border-radius: 22px; padding: 14px; margin-bottom: 10px;
      border: 1px solid rgba(15, 23, 42, 0.055); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.045);
    }
    .ch-gauge-row { margin-top: 9px; }
    .ch-gauge-head { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; font-weight: 700; color: #334155; font-variant-numeric: tabular-nums; }
    .ch-gauge-bar { height: 7.5px; border-radius: 999px; background: #EEF2F6; overflow: hidden; margin-top: 4px; }

    .ch-tabs {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px;
      background: #E2E8F0; padding: 3.5px; border-radius: 13px; margin-bottom: 10px;
    }
    .ch-tab {
      border: none; background: transparent; color: #64748B; padding: 7px 3px;
      border-radius: 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; transition: all 0.15s;
    }
    .ch-tab.active {
      background: #FFFFFF; color: #0F172A; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    }
    .ch-detail-card {
      background: #FFFFFF; border-radius: 20px; padding: 14px; margin-bottom: 10px;
      border: 1px solid rgba(15, 23, 42, 0.055); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
    }
    .ch-sec-badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
      margin-bottom: 9px;
    }
    .ch-desc-body {
      font-size: 13px; line-height: 1.72; color: #1E293B;
      background: #F8FAFC; padding: 11px 12px; border-radius: 14px; border: 1px solid #EEF2F6;
    }
    .ch-hint-box {
      padding: 10px 12px; border-radius: 14px; margin-bottom: 8px;
      border: 1px solid #FDE68A; background: #FFFBEB;
    }
    .ch-hint-box.perm {
      border-color: #DDD6FE; background: #F5F3FF;
    }
    .android-screen.char-light-mode .peek-info-box {
      background: #F8FAFC; border: 1px solid #E2E8F0;
    }
    .android-screen.char-light-mode .peek-info-label { color: #DB2777; }
    .android-screen.char-light-mode .peek-info-tags { color: #7C3AED; font-weight: 700; }
    .android-screen.char-light-mode .peek-info-text { color: #1E293B; }
    .android-screen.char-light-mode .peek-info-text.muted { color: #94A3B8; }
    .android-screen.char-light-mode .peek-btn-strip {
      background: #FDF2F8; color: #BE185D; border-color: #FBCFE8;
    }

    /* 保留旧通用类名兜底 */
    .avatar {
      width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center;
      font-weight: 600; font-size: 16px; color: #fff; flex-shrink: 0;
    }
    .prog-track { height: 7px; border-radius: 99px; background: #EEF2F6; overflow: hidden; margin-top: 4px; }
    .prog-favor { height: 100%; background: linear-gradient(90deg, #FB7185, #F43F5E); border-radius: 99px; }
    .prog-hypno { height: 100%; background: linear-gradient(90deg, #A855F7, #7C3AED); border-radius: 99px; }
    .prog-depth { height: 100%; background: linear-gradient(90deg, #EC4899, #6366F1); border-radius: 99px; }
    .prog-vigilance { height: 100%; background: linear-gradient(90deg, #F59E0B, #EF4444); border-radius: 99px; }

    /* 精绘隐私掀裙互动框（自适应小手机窄屏，未暴露锁死拖不动） */
    .peek-card { padding: 10px !important; }
    .peek-stage {
      position: relative; width: 100%; height: 318px; border-radius: 16px; overflow: hidden;
      background: radial-gradient(circle at 50% 34%, #2d144a 0%, #160a26 68%, #0d0518 100%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.55);
      user-select: none; -webkit-user-select: none; touch-action: none;
    }
    .peek-stage.is-sealed { cursor: not-allowed; }
    .peek-hypno-aura {
      position: absolute; inset: 0; pointer-events: none; z-index: 2; opacity: 0; transition: opacity 0.45s ease;
      background: radial-gradient(circle at 50% 48%, rgba(236, 72, 153, 0.22), rgba(168, 85, 247, 0.14) 55%, transparent 78%);
    }
    .peek-hypno-aura.active { opacity: 1; }
    .peek-svg-wrap {
      position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: center; z-index: 5;
      pointer-events: auto;
    }
    .peek-svg-wrap svg { width: 100%; height: 100%; display: block; }
    .peek-svg-wrap .panty-interactive { cursor: pointer; transition: filter 0.18s ease; }
    .peek-svg-wrap .panty-interactive:hover { filter: drop-shadow(0 0 8px rgba(244, 114, 182, 0.45)); }
    .peek-sealed-back {
      position: absolute; inset: 0; z-index: 4; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 6px; text-align: center; padding: 18px;
      color: rgba(255, 255, 255, 0.55); font-size: 12px; pointer-events: none;
    }
    .peek-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; z-index: 10; display: block;
      cursor: grab; touch-action: none;
    }
    .peek-canvas:active { cursor: grabbing; }
    .peek-stage.is-sealed .peek-canvas { cursor: not-allowed; }
    .peek-top-bar {
      position: absolute; top: 8px; left: 8px; right: 8px; z-index: 16;
      display: flex; align-items: center; justify-content: space-between; gap: 6px; pointer-events: none;
    }
    .peek-badge {
      padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
      background: rgba(16, 8, 28, 0.78); border: 1px solid rgba(244, 114, 182, 0.34);
      color: #fbcfe8; backdrop-filter: blur(6px); max-width: 56%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .peek-badge.leg { border-color: rgba(192, 132, 252, 0.35); color: #e9d5ff; max-width: 44%; }
    .peek-toast {
      position: absolute; left: 50%; bottom: 14px; transform: translate(-50%, 8px); z-index: 20;
      padding: 6px 12px; border-radius: 999px; max-width: 88%; text-align: center;
      background: rgba(18, 9, 34, 0.9); border: 1px solid rgba(244, 114, 182, 0.45);
      color: #fdf2f8; font-size: 11.5px; pointer-events: none; opacity: 0;
      transition: opacity 0.22s ease, transform 0.22s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .peek-toast.show { opacity: 1; transform: translate(-50%, 0); }
    .peek-info-box {
      margin-top: 8px; padding: 8px 10px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.045); border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .peek-info-head {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px;
    }
    .peek-info-label {
      font-size: 10.5px; font-weight: 600; color: #f9a8d4; letter-spacing: 0.4px;
    }
    .peek-info-tags {
      font-size: 10px; color: rgba(233, 213, 255, 0.72); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .peek-info-text {
      font-size: 12px; line-height: 1.5; color: #fce7f3; word-break: break-word;
    }
    .peek-info-text.muted { color: rgba(255, 255, 255, 0.52); }
    .peek-actions {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px;
    }
    .peek-btn {
      padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.14);
      font-size: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.18s, transform 0.12s;
    }
    .peek-btn:active:not(:disabled) { transform: scale(0.97); }
    .peek-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .peek-btn-primary {
      background: linear-gradient(135deg, #9333ea, #ec4899); color: #fff; border-color: rgba(244, 114, 182, 0.45);
    }
    .peek-btn-strip {
      background: rgba(236, 72, 153, 0.18); color: #fbcfe8; border-color: rgba(244, 114, 182, 0.42);
    }
    .peek-btn-strip.active {
      background: linear-gradient(135deg, #db2777, #9333ea); color: #fff;
    }

    .hint-item {
      padding: 8px 10px; border-radius: 10px; background: rgba(0, 0, 0, 0.24);
      border: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 7px;
    }
    .hint-item-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; font-size: 12px; }

    /* 特殊节日动态壁纸与桌面提醒胶囊 */
    .fest-wp-layer { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
    .fest-wp-glow {
      position: absolute; border-radius: 50%; filter: blur(42px); opacity: 0.62;
      pointer-events: none; animation: stFestGlow 9s ease-in-out infinite alternate;
    }
    .fest-wp-particles { position: absolute; inset: 0; z-index: 1; pointer-events: none; overflow: hidden; }
    .fest-p-item {
      position: absolute; top: -10%; user-select: none; opacity: 0;
      animation-name: stFestFall; animation-timing-function: linear; animation-iteration-count: infinite;
    }
    .fest-p-item.rise { top: auto; bottom: -10%; animation-name: stFestRise; }
    .fest-p-item.twinkle { animation-name: stFestTwinkle; animation-timing-function: ease-in-out; }
    @keyframes stFestGlow {
      0% { transform: translate(0, 0) scale(1); }
      100% { transform: translate(14px, -16px) scale(1.1); }
    }
    @keyframes stFestFall {
      0% { transform: translate(0, 0) rotate(0deg); opacity: 0; }
      12% { opacity: 0.85; }
      85% { opacity: 0.72; }
      100% { transform: translate(34px, 760px) rotate(240deg); opacity: 0; }
    }
    @keyframes stFestRise {
      0% { transform: translate(0, 0) scale(0.82); opacity: 0; }
      20% { opacity: 0.82; }
      80% { opacity: 0.58; }
      100% { transform: translate(-20px, -740px) scale(1.12); opacity: 0; }
    }
    @keyframes stFestTwinkle {
      0%, 100% { opacity: 0.15; transform: scale(0.75); }
      50% { opacity: 0.92; transform: scale(1.2); }
    }
    .fest-home-pill {
      margin: -6px 0 12px; padding: 8px 12px; border-radius: 16px;
      background: rgba(15, 19, 34, 0.52); border: 1px solid rgba(255, 255, 255, 0.28);
      backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.26);
      display: flex; align-items: center; gap: 9px; cursor: pointer;
      color: #fff; text-align: left; width: 100%; transition: transform 0.14s ease, background 0.15s;
    }
    .fest-home-pill:hover { background: rgba(15, 19, 34, 0.64); }
    .fest-home-pill:active { transform: scale(0.98); }
    .fest-home-icon { font-size: 18px; line-height: 1; flex-shrink: 0; }
    .fest-home-txt { flex: 1; min-width: 0; }
    .fest-home-title { font-size: 12px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fest-home-sub { font-size: 10.5px; color: rgba(255, 255, 255, 0.8); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fest-home-arrow { font-size: 13px; color: rgba(255, 255, 255, 0.7); flex-shrink: 0; }

    /* 新版樱川日历 */
    .cal-hero {
      position: relative; overflow: hidden; border-radius: 16px; padding: 13px 14px;
      margin-bottom: 10px; border: 1px solid rgba(255, 255, 255, 0.16);
    }
    .cal-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
    .cal-hero-date { font-size: 19px; font-weight: 800; letter-spacing: -0.2px; line-height: 1.15; color: #fff; }
    .cal-hero-sub { margin-top: 4px; font-size: 11.5px; color: rgba(255, 255, 255, 0.84); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .cal-season-pill {
      font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px;
      background: rgba(0, 0, 0, 0.28); border: 1px solid rgba(255, 255, 255, 0.2); color: #fff;
    }
    .cal-hero-weather {
      margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.15);
      font-size: 11.5px; line-height: 1.48; color: rgba(255, 255, 255, 0.9);
    }
    .cal-nav-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px; }
    .cal-nav-title { font-size: 14px; font-weight: 700; color: #ffdf85; }
    .cal-weekdays {
      display: grid; grid-template-columns: repeat(7, 1fr); text-align: center;
      font-size: 10.5px; font-weight: 600; color: rgba(255, 255, 255, 0.5); margin-bottom: 5px;
    }
    .cal-weekdays span:nth-child(6), .cal-weekdays span:nth-child(7) { color: rgba(244, 114, 182, 0.85); }
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px 2px; text-align: center; }
    .cal-cell {
      min-height: 43px; border-radius: 10px; border: 1px solid transparent; background: transparent;
      color: #f3f5fb; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 2px 1px; cursor: pointer; transition: background 0.14s, border-color 0.14s;
    }
    .cal-cell.empty { cursor: default; pointer-events: none; }
    .cal-cell.weekend .cal-num { color: #f9a8d4; }
    .cal-cell.in-range { background: rgba(255, 255, 255, 0.06); }
    .cal-cell.today { border-color: rgba(251, 191, 36, 0.72); background: rgba(251, 191, 36, 0.14); }
    .cal-cell.selected {
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.48), rgba(236, 72, 153, 0.4)) !important;
      border-color: rgba(216, 180, 254, 0.85) !important;
      box-shadow: 0 3px 10px rgba(139, 92, 246, 0.3);
    }
    .cal-num { font-size: 12.5px; font-weight: 700; line-height: 1.1; }
    .cal-tag {
      margin-top: 2px; font-size: 8.5px; line-height: 1.1; max-width: 100%;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      padding: 1px 3px; border-radius: 4px; font-weight: 600;
    }
    .cal-sec-label {
      font-size: 11.5px; font-weight: 700; color: rgba(255, 255, 255, 0.72);
      margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between;
    }
    .cal-ev-card {
      padding: 9px 11px; border-radius: 12px; background: rgba(255, 255, 255, 0.055);
      border-left: 3px solid var(--ev-color, #a78bfa); margin-bottom: 7px;
    }
    .cal-ev-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
    .cal-ev-title { font-size: 13px; font-weight: 700; color: #fff; }
    .cal-cat-pill { font-size: 9.5px; font-weight: 700; padding: 2px 6px; border-radius: 999px; flex-shrink: 0; }
    .cal-ev-desc { font-size: 11.5px; line-height: 1.5; color: rgba(226, 232, 248, 0.76); }
    .cal-countdown {
      padding: 8px 10px; border-radius: 11px; margin-top: 6px;
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(236, 72, 153, 0.12));
      border: 1px solid rgba(251, 191, 36, 0.36); font-size: 11.5px; line-height: 1.48; color: #fde68a;
    }
    .cal-month-row {
      display: flex; align-items: center; gap: 9px; padding: 8px 10px; border-radius: 11px;
      background: rgba(255, 255, 255, 0.045); border: 1px solid rgba(255, 255, 255, 0.08);
      cursor: pointer; text-align: left; color: inherit; width: 100%; margin-bottom: 6px;
    }
    .cal-month-row:hover { background: rgba(255, 255, 255, 0.09); }
    .cal-month-date {
      min-width: 48px; font-size: 10.5px; font-weight: 700; padding: 3px 5px;
      border-radius: 7px; text-align: center; background: rgba(255, 255, 255, 0.08); color: #e2e8f0;
    }
    .cal-month-info { flex: 1; min-width: 0; }
    .cal-month-name { font-size: 12px; font-weight: 700; color: #fff; }
    .cal-month-mini { font-size: 10.5px; color: rgba(255, 255, 255, 0.54); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }

    /* 新版高二B班课程表 */
    .tt-banner {
      border-radius: 16px; padding: 12px 13px; margin-bottom: 10px;
      background: linear-gradient(135deg, rgba(79, 70, 229, 0.36), rgba(14, 165, 233, 0.22));
      border: 1px solid rgba(129, 140, 248, 0.38);
    }
    .tt-banner-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .tt-school { font-size: 13.5px; font-weight: 800; color: #fff; }
    .tt-teacher { font-size: 11px; color: rgba(224, 231, 255, 0.85); margin-top: 2px; }
    .tt-view-toggle {
      display: flex; background: rgba(0, 0, 0, 0.28); padding: 2px; border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.14); flex-shrink: 0;
    }
    .tt-view-btn {
      border: none; background: transparent; color: rgba(255, 255, 255, 0.68);
      font-size: 10.5px; font-weight: 700; padding: 4px 8px; border-radius: 7px; cursor: pointer;
    }
    .tt-view-btn.active { background: rgba(255, 255, 255, 0.2); color: #fff; }
    .tt-now-strip {
      margin-top: 9px; padding: 6px 9px; border-radius: 9px; background: rgba(0, 0, 0, 0.26);
      font-size: 11px; color: #bae6fd; display: flex; align-items: center; justify-content: space-between; gap: 6px;
    }
    .tt-day-pills { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 10px; }
    .tt-day-pill {
      border: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.05);
      color: rgba(255, 255, 255, 0.72); border-radius: 10px; padding: 6px 2px;
      font-size: 11.5px; font-weight: 700; cursor: pointer; text-align: center;
    }
    .tt-day-pill.is-wknd { color: rgba(244, 114, 182, 0.82); }
    .tt-day-pill.active {
      background: linear-gradient(135deg, #6366f1, #8b5cf6); border-color: rgba(196, 181, 253, 0.85);
      color: #fff; box-shadow: 0 3px 10px rgba(99, 102, 241, 0.35);
    }
    .tt-slot {
      display: flex; align-items: stretch; gap: 9px; padding: 10px 11px; border-radius: 13px;
      background: rgba(255, 255, 255, 0.055); border: 1px solid rgba(255, 255, 255, 0.09);
      border-left: 3.5px solid var(--subj-color, #818cf8); margin-bottom: 7px;
    }
    .tt-slot.current {
      background: rgba(16, 185, 129, 0.18); border-color: rgba(52, 211, 153, 0.55);
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.2);
    }
    .tt-time-col { width: 64px; flex-shrink: 0; display: flex; flex-direction: column; justify-content: center; }
    .tt-period { font-size: 11px; font-weight: 800; color: var(--subj-color, #a5b4fc); }
    .tt-clock { font-size: 10px; color: rgba(255, 255, 255, 0.5); margin-top: 2px; font-variant-numeric: tabular-nums; }
    .tt-main-col { flex: 1; min-width: 0; }
    .tt-subj-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .tt-subj-name { font-size: 13.5px; font-weight: 700; color: #fff; }
    .tt-room-tag { font-size: 9.5px; padding: 2px 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.78); flex-shrink: 0; }
    .tt-meta-line { margin-top: 3px; font-size: 11px; color: rgba(255, 255, 255, 0.68); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .tt-teacher-rui { color: #93c5fd; font-weight: 600; }
    .tt-break-bar {
      display: flex; align-items: center; justify-content: space-between; padding: 7px 11px;
      border-radius: 11px; background: rgba(251, 191, 36, 0.11); border: 1px dashed rgba(251, 191, 36, 0.35);
      font-size: 11px; color: #fde68a; margin-bottom: 7px;
    }
    .tt-after-bar {
      display: flex; align-items: center; justify-content: space-between; padding: 9px 11px;
      border-radius: 11px; background: linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(236, 72, 153, 0.14));
      border: 1px solid rgba(251, 146, 60, 0.32); font-size: 11.5px; color: #fed7aa;
    }
    .tt-week-grid { display: grid; grid-template-columns: 30px repeat(5, 1fr); gap: 3px; }
    .tt-wg-head {
      text-align: center; font-size: 10.5px; font-weight: 700; color: rgba(255, 255, 255, 0.7);
      padding: 4px 2px; border-radius: 7px; background: rgba(255, 255, 255, 0.06);
    }
    .tt-wg-head.is-today-col { background: rgba(99, 102, 241, 0.42); color: #fff; }
    .tt-wg-p {
      display: flex; align-items: center; justify-content: center; font-size: 9.5px;
      font-weight: 700; color: rgba(255, 255, 255, 0.48); background: rgba(255, 255, 255, 0.035); border-radius: 7px;
    }
    .tt-wg-cell {
      border: 1px solid rgba(255, 255, 255, 0.09); border-radius: 8px; padding: 5px 2px;
      min-height: 46px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; cursor: pointer; font-size: 10px; font-weight: 700; line-height: 1.2; color: #fff;
    }
    .tt-wg-sub { font-size: 8.5px; font-weight: 500; opacity: 0.78; margin-top: 2px; }
    .tt-wg-pop {
      margin-top: 9px; padding: 9px 11px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 11.5px; line-height: 1.5;
    }
    .tt-wknd-card {
      text-align: center; padding: 28px 16px; border-radius: 15px;
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.14), rgba(139, 92, 246, 0.14));
      border: 1px solid rgba(244, 114, 182, 0.3);
    }
    .tt-wknd-card h3 { font-size: 15px; margin-bottom: 7px; color: #fff; }
    .tt-wknd-card p { font-size: 12px; color: rgba(255, 255, 255, 0.74); line-height: 1.58; }

    /* 设置页 */
    .input-row { display: flex; gap: 8px; margin-top: 8px; align-items: center; }
    .text-input {
      flex: 1; min-width: 0; width: 100%; padding: 8px 11px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(10, 10, 20, 0.55);
      color: #fff; font-size: 12.5px; outline: none;
    }
    .field-label { display: block; font-size: 11.5px; color: rgba(255, 255, 255, 0.72); margin: 9px 0 4px; }
    .wp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
    .wp-swatch {
      border-radius: 12px; height: 68px; cursor: pointer; position: relative; border: 2px solid transparent;
      overflow: hidden; display: flex; align-items: flex-end; padding: 5px; font-size: 11px; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.7);
    }
    .wp-swatch.active { border-color: #ffdf85; box-shadow: 0 0 0 2px rgba(255,223,133,0.3); }
    .stk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
    .stk-card { position: relative; border-radius: 10px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); padding: 6px; text-align: center; }
    .stk-card img { width: 100%; height: 68px; object-fit: contain; border-radius: 6px; background: rgba(0,0,0,0.18); }
    .stk-note { font-size: 10.5px; color: rgba(255,255,255,0.85); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .stk-del { position: absolute; top: 3px; right: 3px; width: 18px; height: 18px; border-radius: 50%; border: none; background: rgba(0,0,0,0.65); color: #fff; font-size: 11px; cursor: pointer; line-height: 18px; }

    /* ==================== 五大写实独立手机 App 通用外壳 & 专属样式 ==================== */
    .android-screen.real-light-app {
      background: #F2F2F7 !important;
      color: #1C1C1E;
    }
    .android-screen.real-light-app .sys-bar {
      background: rgba(242, 242, 247, 0.94);
      color: #111827;
      text-shadow: none;
    }
    .android-screen.real-light-app .close-phone-btn {
      background: rgba(15, 23, 42, 0.07);
      color: #111827;
    }
    .android-screen.real-light-app .gesture-bar { background: #F2F2F7; }
    .android-screen.real-light-app .gesture-pill { background: rgba(15, 23, 42, 0.28); }

    .real-app-wrap {
      flex: 1; min-height: 0; display: flex; flex-direction: column;
      background: #F2F2F7; color: #1C1C1E;
    }
    .real-app-wrap.white-bg { background: #F6F7FB; }
    .real-app-header {
      height: 46px; padding: 0 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
      border-bottom: 1px solid rgba(60, 60, 67, 0.1); flex-shrink: 0; z-index: 12;
    }
    .real-nav-left { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .real-back-btn {
      border: none; background: transparent; color: #007AFF; font-size: 14px; font-weight: 600;
      display: inline-flex; align-items: center; gap: 2px; cursor: pointer; padding: 4px 6px 4px 0; flex-shrink: 0;
    }
    .real-back-btn:active { opacity: 0.55; }
    .real-nav-title {
      font-size: 16px; font-weight: 700; color: #111827; letter-spacing: -0.2px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .real-action-pill {
      border: none; background: #EEF2FF; color: #4F46E5; padding: 5px 11px; border-radius: 999px;
      font-size: 12px; font-weight: 700; cursor: pointer; flex-shrink: 0;
    }
    .real-action-pill.coral { background: #FFE4E6; color: #E11D48; }
    .real-action-pill.blue { background: #E0F2FE; color: #0284C7; }
    .real-app-scroll {
      flex: 1; min-height: 0; overflow-y: auto; padding: 12px 14px 20px;
      scrollbar-width: thin; scrollbar-color: rgba(15, 23, 42, 0.14) transparent;
    }

    /* 1) iOS 系统设置写实样式 */
    .ios-id-card {
      background: #FFFFFF; border-radius: 16px; padding: 12px 13px; margin-bottom: 12px;
      display: flex; align-items: center; gap: 12px;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
    }
    .ios-id-ava {
      width: 52px; height: 52px; border-radius: 50%; overflow: hidden; flex-shrink: 0;
      background: linear-gradient(135deg, #6366F1, #8B5CF6); color: #fff;
      display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px;
      box-shadow: 0 3px 10px rgba(99, 102, 241, 0.22);
    }
    .ios-id-ava img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ios-seg {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px;
      background: rgba(118, 118, 128, 0.14); padding: 3px; border-radius: 10px; margin-bottom: 12px;
    }
    .ios-seg-btn {
      border: none; background: transparent; color: #3C3C43; padding: 6px 4px;
      border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.15s;
    }
    .ios-seg-btn.active {
      background: #FFFFFF; color: #000000; font-weight: 700;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.09);
    }
    .ios-group-title {
      font-size: 11.5px; font-weight: 600; color: #6C6C70; padding: 0 8px 5px;
      text-transform: uppercase; letter-spacing: 0.3px;
    }
    .ios-group-card {
      background: #FFFFFF; border-radius: 14px; padding: 12px 13px; margin-bottom: 14px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.035);
    }
    .android-screen.real-light-app .field-label { color: #6C6C70; font-weight: 600; margin: 9px 0 4px; }
    .android-screen.real-light-app .text-input {
      background: #F2F2F7; border: 1px solid #E5E5EA; color: #1C1C1E; border-radius: 10px;
    }
    .android-screen.real-light-app .text-input:focus { border-color: #007AFF; background: #FFFFFF; }
    .android-screen.real-light-app .btn-sm {
      background: #F2F2F7; border: 1px solid #D1D1D6; color: #007AFF; font-weight: 600; border-radius: 9px;
    }
    .android-screen.real-light-app .btn-sm:hover { background: #E5E5EA; }
    .android-screen.real-light-app .pf-theme-opt {
      background: #F8FAFC; border: 1.5px solid #E2E8F0;
    }
    .android-screen.real-light-app .pf-theme-opt.active {
      background: #EEF2FF; border-color: #6366F1; box-shadow: 0 2px 10px rgba(99, 102, 241, 0.15);
    }
    .android-screen.real-light-app .cfg-route-card {
      background: #F8FAFC; border: 1px solid #E2E8F0;
    }
    .android-screen.real-light-app .cfg-route-title { color: #1E293B; }
    .android-screen.real-light-app .cfg-route-seg { background: #E2E8F0; }
    .android-screen.real-light-app .cfg-route-btn { color: #64748B; }
    .android-screen.real-light-app .cfg-route-btn.active { background: #4F46E5; color: #FFFFFF; }
    .android-screen.real-light-app .cfg-route-btn.tavern.active { background: #10B981; color: #FFFFFF; }
    .android-screen.real-light-app .cfg-toggle-row {
      background: #F8FAFC; border: 1px solid #EEF2F6; color: #1C1C1E; font-weight: 500;
    }
    .android-screen.real-light-app .cfg-toggle-row.is-on {
      background: #F0FDF4; border-color: #BBF7D0;
    }
    .android-screen.real-light-app .cfg-switch { background: #D1D1D6; width: 40px; height: 22px; }
    .android-screen.real-light-app .cfg-switch-knob { width: 18px; height: 18px; }
    .android-screen.real-light-app .cfg-toggle-row.is-on .cfg-switch { background: #34C759; }
    .android-screen.real-light-app .cfg-toggle-row.is-on .cfg-switch-knob { transform: translateX(18px); }
    .android-screen.real-light-app .cfg-preset-row { color: #1E293B; }
    .android-screen.real-light-app .cfg-check-dot { border-color: #94A3B8; color: #FFFFFF; }
    .android-screen.real-light-app .stk-card { background: #F8FAFC; border-color: #E2E8F0; }
    .android-screen.real-light-app .stk-card img { background: #FFFFFF; }
    .android-screen.real-light-app .stk-note { color: #334155; font-weight: 600; }

    /* 2) Apple 日历 / TimeTree 写实样式 */
    .cal-white-card {
      background: #FFFFFF; border-radius: 18px; padding: 13px; margin-bottom: 11px;
      border: 1px solid rgba(15, 23, 42, 0.05); box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }
    .android-screen.real-light-app .cal-nav-title { color: #0F172A; font-size: 15px; font-weight: 800; }
    .android-screen.real-light-app .cal-weekdays { color: #94A3B8; font-weight: 700; }
    .android-screen.real-light-app .cal-weekdays span:nth-child(6),
    .android-screen.real-light-app .cal-weekdays span:nth-child(7) { color: #F43F5E; }
    .android-screen.real-light-app .cal-cell { color: #1E293B; border-radius: 12px; }
    .android-screen.real-light-app .cal-cell.weekend .cal-num { color: #E11D48; }
    .android-screen.real-light-app .cal-cell.in-range { background: #F8FAFC; }
    .android-screen.real-light-app .cal-cell.today {
      background: #FFF1F2; border-color: #FDA4AF;
    }
    .android-screen.real-light-app .cal-cell.today .cal-num { color: #E11D48; font-weight: 900; }
    .android-screen.real-light-app .cal-cell.selected {
      background: linear-gradient(135deg, #FF3B30, #EC4899) !important;
      border-color: transparent !important; color: #FFFFFF !important;
      box-shadow: 0 4px 12px rgba(236, 72, 153, 0.32);
    }
    .android-screen.real-light-app .cal-cell.selected .cal-num { color: #FFFFFF !important; }
    .android-screen.real-light-app .cal-sec-label { color: #334155; font-size: 12.5px; }
    .android-screen.real-light-app .cal-ev-card {
      background: #F8FAFC; border: 1px solid #EEF2F6; border-left: 4px solid var(--ev-color, #6366F1);
    }
    .android-screen.real-light-app .cal-ev-title { color: #0F172A; }
    .android-screen.real-light-app .cal-ev-desc { color: #475569; }
    .android-screen.real-light-app .cal-countdown {
      background: #FFFBEB; border-color: #FDE68A; color: #92400E;
    }
    .android-screen.real-light-app .cal-month-row {
      background: #F8FAFC; border-color: #EEF2F6;
    }
    .android-screen.real-light-app .cal-month-row:hover { background: #F1F5F9; }
    .android-screen.real-light-app .cal-month-date { background: #FFFFFF; color: #334155; border: 1px solid #E2E8F0; }
    .android-screen.real-light-app .cal-month-name { color: #0F172A; }
    .android-screen.real-light-app .cal-month-mini { color: #64748B; }

    /* 3) WakeUp / 超级课程表写实样式 */
    .tt-hero-light {
      border-radius: 18px; padding: 13px 14px; margin-bottom: 11px;
      background: linear-gradient(135deg, #4F46E5 0%, #6366F1 55%, #0EA5E9 100%);
      color: #FFFFFF; box-shadow: 0 8px 20px rgba(79, 70, 229, 0.22);
    }
    .android-screen.real-light-app .tt-day-pill {
      background: #FFFFFF; border-color: #E2E8F0; color: #475569; box-shadow: 0 1px 4px rgba(15,23,42,0.03);
    }
    .android-screen.real-light-app .tt-day-pill.is-wknd { color: #E11D48; }
    .android-screen.real-light-app .tt-day-pill.active {
      background: #4F46E5; border-color: #4F46E5; color: #FFFFFF; box-shadow: 0 4px 10px rgba(79,70,229,0.28);
    }
    .android-screen.real-light-app .tt-slot {
      background: #FFFFFF; border: 1px solid #EEF2F6; border-left: 4px solid var(--subj-color, #6366F1);
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.035);
    }
    .android-screen.real-light-app .tt-slot.current {
      background: #ECFDF5; border-color: #6EE7B7; border-left: 4px solid #10B981;
    }
    .android-screen.real-light-app .tt-clock { color: #64748B; }
    .android-screen.real-light-app .tt-subj-name { color: #0F172A; }
    .android-screen.real-light-app .tt-room-tag { background: #F1F5F9; color: #475569; font-weight: 700; }
    .android-screen.real-light-app .tt-slot.current .tt-room-tag { background: #10B981; color: #FFFFFF; }
    .android-screen.real-light-app .tt-meta-line { color: #64748B; }
    .android-screen.real-light-app .tt-teacher-rui { color: #4F46E5; font-weight: 700; }
    .android-screen.real-light-app .tt-break-bar {
      background: #FFFBEB; border-color: #FCD34D; color: #B45309; font-weight: 600;
    }
    .android-screen.real-light-app .tt-after-bar {
      background: linear-gradient(135deg, #FFF1F2, #F3E8FF); border-color: #FBCFE8; color: #9D174D; font-weight: 600;
    }
    .android-screen.real-light-app .tt-wg-head { background: #F1F5F9; color: #475569; }
    .android-screen.real-light-app .tt-wg-head.is-today-col { background: #4F46E5; color: #FFFFFF; }
    .android-screen.real-light-app .tt-wg-p { background: #F8FAFC; color: #64748B; border: 1px solid #EEF2F6; }
    .android-screen.real-light-app .tt-wg-cell { border-radius: 10px; box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
    .android-screen.real-light-app .tt-wg-pop { background: #F8FAFC; border-color: #E2E8F0; color: #334155; }
    .android-screen.real-light-app .tt-wknd-card {
      background: #FFFFFF; border-color: #FBCFE8; box-shadow: 0 6px 18px rgba(15,23,42,0.04);
    }
    .android-screen.real-light-app .tt-wknd-card h3 { color: #BE185D; }
    .android-screen.real-light-app .tt-wknd-card p { color: #475569; }

    /* 4) Apple Maps / 高德地图写实导航样式 */
    .map-search-pill {
      display: flex; align-items: center; gap: 7px; padding: 8px 12px; border-radius: 14px;
      background: #FFFFFF; border: 1px solid rgba(15, 23, 42, 0.07);
      box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05); margin-bottom: 9px;
    }
    .android-screen.real-light-app .map-zone-tab {
      background: #FFFFFF; color: #475569; border: 1px solid #E2E8F0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
    }
    .android-screen.real-light-app .map-zone-tab.active {
      background: #0F172A; color: #FFFFFF; border-color: #0F172A;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
    }
    .android-screen.real-light-app .map-viewport {
      width: 100%; margin: 0 0 8px; border-radius: 18px;
      border: 1px solid rgba(15, 23, 42, 0.1); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.12);
    }
    .android-screen.real-light-app .map-toolbar { color: #64748B; font-weight: 600; padding: 0 2px; }
    .map-sheet-card {
      background: #FFFFFF; border-radius: 20px; padding: 12px 14px 14px;
      border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
    }
    .map-sheet-grab {
      width: 34px; height: 4px; border-radius: 999px; background: #CBD5E1; margin: 0 auto 10px;
    }
    .android-screen.real-light-app .map-risk-low { background: #DCFCE7; color: #15803D; border-color: #BBF7D0; }
    .android-screen.real-light-app .map-risk-mid { background: #FEF3C7; color: #B45309; border-color: #FDE68A; }
    .android-screen.real-light-app .map-risk-high { background: #FFE4E6; color: #BE185D; border-color: #FECDD3; }

    /* 5) 异界来客 · 次元通行证终端样式 */
    .vis-pass-card {
      background: #FFFFFF; border-radius: 22px; padding: 15px; margin-bottom: 12px;
      border: 1px solid rgba(139, 92, 246, 0.16);
      box-shadow: 0 10px 26px rgba(109, 40, 217, 0.07);
      position: relative; overflow: hidden;
    }
    .vis-pass-card::before {
      content: ''; position: absolute; left: 0; right: 0; top: 0; height: 5px;
      background: linear-gradient(90deg, #EC4899, #8B5CF6, #3B82F6);
    }
    .vis-reader-card {
      background: #FFFDF9; border-radius: 18px; padding: 15px;
      border: 1px solid #E5E0D8; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      font-size: 13px; line-height: 1.82; color: #292524; white-space: pre-wrap;
    }

    /* 原生微信 App */
    .wx-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #EDEDED; color: #191919; position: relative; }
    .wx-header {
      height: 44px; padding: 0 12px; background: #EDEDED; border-bottom: 1px solid #DFDFDF;
      display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; position: relative; z-index: 10;
    }
    .wx-header-title {
      font-size: 16px; font-weight: 600; color: #191919; position: absolute; left: 50%; transform: translateX(-50%);
      max-width: 62%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .wx-icon-btn {
      background: transparent; border: none; color: #191919; width: 32px; height: 32px;
      border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .wx-icon-btn:hover { background: rgba(0, 0, 0, 0.06); }
    .wx-search-wrap { padding: 7px 12px; background: #EDEDED; flex-shrink: 0; }
    .wx-search-box { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border-radius: 6px; background: #FFFFFF; color: #9A9A9A; }
    .wx-search-input { flex: 1; border: none; outline: none; background: transparent; font-size: 13px; color: #191919; }
    .wx-popover { position: absolute; top: 42px; right: 10px; width: 136px; background: #4C4C4C; border-radius: 6px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25); z-index: 25; overflow: hidden; }
    .wx-popover-item { width: 100%; padding: 11px 14px; background: transparent; border: none; border-bottom: 1px solid rgba(255, 255, 255, 0.08); color: #fff; font-size: 13.5px; text-align: left; cursor: pointer; }
    .wx-popover-item:last-child { border-bottom: none; }
    .wx-popover-item:hover { background: rgba(255, 255, 255, 0.08); }
    .wx-scroll { flex: 1; min-height: 0; overflow-y: auto; background: #FFFFFF; }
    .wx-scroll-gray { flex: 1; min-height: 0; overflow-y: auto; background: #EDEDED; }
    .wx-row { display: flex; align-items: center; gap: 11px; padding: 10px 14px; background: #FFFFFF; cursor: pointer; position: relative; }
    .wx-row:hover { background: #F5F5F5; }
    .wx-row::after { content: ''; position: absolute; left: 69px; right: 0; bottom: 0; height: 1px; background: #ECECEC; }
    .wx-avatar { width: 44px; height: 44px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 600; color: #fff; flex-shrink: 0; }
    .wx-avatar-sm { width: 38px; height: 38px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 600; color: #fff; flex-shrink: 0; }
    .wx-avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit; }
    .wx-group-grid { width: 44px; height: 44px; border-radius: 6px; background: #DDDEE0; padding: 2px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; flex-shrink: 0; }
    .wx-group-cell { border-radius: 2px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 600; color: #fff; }
    .wx-row-main { flex: 1; min-width: 0; }
    .wx-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .wx-row-name { font-size: 15px; font-weight: 500; color: #191919; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-row-time { font-size: 11px; color: #B2B2B2; flex-shrink: 0; }
    .wx-row-sub { font-size: 12.5px; color: #9A9A9A; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-row-del { border: none; background: transparent; color: #bbb; width: 24px; height: 24px; border-radius: 6px; font-size: 13px; cursor: pointer; flex-shrink: 0; }
    .wx-row-del:hover { background: #FEE2E2; color: #DC2626; }
    .wx-sec-title { padding: 5px 14px; font-size: 11.5px; color: #888; background: #EDEDED; }
    .wx-msg-area { flex: 1; min-height: 0; overflow-y: auto; padding: 12px; background: #EDEDED; display: flex; flex-direction: column; gap: 12px; }
    .wx-time-chip { align-self: center; font-size: 11px; color: #9A9A9A; background: rgba(0, 0, 0, 0.05); padding: 2px 8px; border-radius: 4px; }
    .wx-msg-row { display: flex; align-items: flex-start; gap: 9px; }
    .wx-msg-row.me { flex-direction: row-reverse; }
    .wx-msg-col { display: flex; flex-direction: column; max-width: 72%; }
    .wx-msg-row.me .wx-msg-col { align-items: flex-end; }
    .wx-sender-name { font-size: 11px; color: #888; margin-bottom: 3px; padding-left: 2px; }
    .wx-bubble { position: relative; padding: 9px 12px; border-radius: 6px; font-size: 14px; line-height: 1.5; color: #191919; word-break: break-word; white-space: pre-wrap; }
    .wx-bubble.other { background: #FFFFFF; border: 1px solid #E5E5E5; }
    .wx-bubble.other::before { content: ''; position: absolute; left: -6px; top: 12px; border-width: 5px 6px 5px 0; border-style: solid; border-color: transparent #FFFFFF transparent transparent; }
    .wx-bubble.me { background: #95EC69; }
    .wx-bubble.me::after { content: ''; position: absolute; right: -6px; top: 12px; border-width: 5px 0 5px 6px; border-style: solid; border-color: transparent transparent transparent #95EC69; }
    .wx-voice-btn { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; min-width: 78px; max-width: 196px; user-select: none; border: none; text-align: left; }
    .wx-voice-dur { font-size: 13px; color: #191919; font-weight: 500; }
    .wx-voice-wave { width: 16px; height: 16px; flex-shrink: 0; color: #191919; }
    @keyframes wxWavePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.28; } }
    .wx-voice-playing .wx-voice-wave { animation: wxWavePulse 0.55s ease-in-out infinite; color: #07C160; }
    .wx-voice-unread { width: 7px; height: 7px; border-radius: 50%; background: #FA5151; flex-shrink: 0; }
    .wx-voice-stt { margin-top: 5px; padding: 8px 10px; border-radius: 6px; background: #FFFFFF; border: 1px solid #E5E5E5; font-size: 12.5px; line-height: 1.5; color: #333; word-break: break-word; }
    .wx-voice-stt-tag { font-size: 10.5px; color: #999; margin-bottom: 3px; }
    .wx-sticker-img { max-width: 124px; max-height: 124px; border-radius: 8px; display: block; background: rgba(255, 255, 255, 0.65); box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .wx-msg-wrap { display: flex; align-items: center; gap: 5px; }
    .wx-msg-row.me .wx-msg-wrap { flex-direction: row-reverse; }
    .wx-msg-del { border: none; background: rgba(0, 0, 0, 0.08); color: #888; width: 18px; height: 18px; border-radius: 50%; font-size: 11px; line-height: 18px; cursor: pointer; opacity: 0.45; transition: opacity 0.15s; flex-shrink: 0; }
    .wx-msg-row:hover .wx-msg-del, .wx-msg-del:active { opacity: 1; background: rgba(239, 68, 68, 0.18); color: #dc2626; }
    .wx-sync-tip { text-align: center; font-size: 11px; color: #07C160; padding: 4px 10px; background: #EDEDED; flex-shrink: 0; }
    .wx-sticker-drawer-wrap { flex-shrink: 0; background: #F7F7F7; border-top: 1px solid #DFDFDF; display: flex; flex-direction: column; }
    .wx-stk-tabs { display: flex; align-items: center; gap: 5px; padding: 6px 8px 4px; overflow-x: auto; border-bottom: 1px solid #E8E8E8; scrollbar-width: none; }
    .wx-stk-tabs::-webkit-scrollbar { display: none; }
    .wx-stk-tab { border: none; background: #ECECEC; color: #555; font-size: 11px; padding: 4px 9px; border-radius: 999px; white-space: nowrap; cursor: pointer; flex-shrink: 0; }
    .wx-stk-tab.active { background: #07C160; color: #fff; font-weight: 600; }
    .wx-sticker-drawer { max-height: 168px; overflow-y: auto; padding: 8px 10px 10px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .wx-stk-pick { border: 1px solid #E5E5E5; background: #fff; border-radius: 8px; padding: 4px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .wx-stk-pick:hover { border-color: #07C160; }
    .wx-stk-pick img { width: 52px; height: 52px; object-fit: contain; }
    .wx-stk-pick span { font-size: 10px; color: #666; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wx-input-bar { flex-shrink: 0; display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: #F7F7F7; border-top: 1px solid #DFDFDF; }
    .wx-input { flex: 1; min-width: 0; height: 36px; padding: 0 11px; border-radius: 6px; border: 1px solid #E4E4E4; background: #FFFFFF; color: #191919; font-size: 14px; outline: none; }
    .wx-input:focus { border-color: #07C160; }
    .wx-send-btn { height: 36px; padding: 0 13px; border-radius: 6px; border: none; background: #07C160; color: #FFFFFF; font-size: 13.5px; font-weight: 500; white-space: nowrap; flex-shrink: 0; cursor: pointer; }
    .wx-send-btn:disabled { background: #A7E3C3; cursor: not-allowed; }
    .wx-ai-btn { height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid #07C160; background: #E8F8EE; color: #06AD56; font-size: 12.5px; font-weight: 600; white-space: nowrap; flex-shrink: 0; cursor: pointer; }
    .wx-ai-btn:hover { background: #D7F3E2; }
    .wx-ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .wx-tabbar { height: 52px; flex-shrink: 0; background: #F7F7F7; border-top: 1px solid #E2E2E2; display: grid; grid-template-columns: repeat(2, 1fr); }
    .wx-tab { background: transparent; border: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 10.5px; color: #555; cursor: pointer; }
    .wx-tab.active { color: #07C160; font-weight: 500; }
    .wx-form-box { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .wx-form-card { background: #FFFFFF; border-radius: 8px; padding: 12px 14px; border: 1px solid #E5E5E5; }
    .wx-form-label { display: block; font-size: 12px; color: #666; margin-bottom: 5px; }
    .wx-form-input { width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid #DCDCDC; background: #FAFAFA; color: #191919; font-size: 13.5px; outline: none; }
    .wx-primary-btn { width: 100%; padding: 10px; border-radius: 6px; border: none; background: #07C160; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; }

    /* 原生微博 App */
    .wb-app { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #F2F2F2; color: #222; position: relative; }
    .wb-topbar { background: #FFFFFF; padding: 6px 12px 8px; display: flex; align-items: center; gap: 8px; flex-shrink: 0; border-bottom: 1px solid #F0F0F0; }
    .wb-search-pill { flex: 1; height: 32px; border-radius: 999px; background: #F2F3F5; display: flex; align-items: center; gap: 6px; padding: 0 11px; color: #999; }
    .wb-search-input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; font-size: 12.5px; color: #222; }
    .wb-top-btn { width: 30px; height: 30px; border-radius: 50%; border: none; background: transparent; color: #333; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
    .wb-top-btn:hover { background: #F2F3F5; }
    @keyframes spin360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .wb-spinning { animation: spin360 0.9s linear infinite; }
    .wb-subtab { border: none; background: transparent; padding: 6px 2px; font-size: 14px; color: #666; cursor: pointer; position: relative; font-weight: 500; }
    .wb-subtab.active { color: #111; font-weight: 700; }
    .wb-subtab.active::after { content: ''; position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%); width: 22px; height: 3px; border-radius: 99px; background: #FF8200; }
    .wb-feed { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 0; display: flex; flex-direction: column; gap: 8px; }
    .wb-card { background: #FFFFFF; padding: 13px 14px 10px; }
    .wb-card-head { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
    .wb-ava { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 15px; position: relative; flex-shrink: 0; }
    .wb-v-badge { position: absolute; right: -2px; bottom: -2px; width: 14px; height: 14px; border-radius: 50%; background: #FF8200; color: #fff; font-size: 9px; font-weight: 800; border: 1.5px solid #fff; display: flex; align-items: center; justify-content: center; }
    .wb-author-meta { flex: 1; min-width: 0; }
    .wb-author-name { font-size: 14px; font-weight: 600; color: #222; }
    .wb-author-sub { font-size: 11px; color: #939393; margin-top: 2px; }
    .wb-follow-btn { padding: 3px 10px; border-radius: 999px; border: 1px solid #FF8200; background: #FFF7EE; color: #FF8200; font-size: 11.5px; font-weight: 500; cursor: pointer; flex-shrink: 0; }
    .wb-follow-btn.followed { border-color: #DCDCDC; background: #F5F5F5; color: #888; }
    .wb-body-txt { font-size: 14px; line-height: 1.62; color: #222; word-break: break-word; margin-bottom: 10px; }
    .wb-topic-link { color: #4E7EBA; font-weight: 500; }
    .wb-action-bar { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid #F2F2F2; padding-top: 8px; }
    .wb-act-btn { background: transparent; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-size: 12px; color: #666; cursor: pointer; padding: 2px 0; }
    .wb-act-btn.liked { color: #FF8200; font-weight: 600; }
    .wb-cmt-box { margin-top: 9px; padding: 8px 10px; border-radius: 8px; background: #F7F7F8; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; color: #333; }
    .wb-cmt-author { color: #4E7EBA; font-weight: 600; }
    .wb-hot-row { display: flex; align-items: center; gap: 10px; padding: 11px 14px; background: #FFFFFF; border-bottom: 1px solid #F3F3F3; cursor: pointer; }
    .wb-hot-row:hover { background: #FAFAFA; }
    .wb-hot-rank { width: 20px; text-align: center; font-weight: 800; font-size: 14px; color: #999; }
    .wb-hot-rank.top { color: #F26D5F; }
    .wb-hot-title { flex: 1; font-size: 14px; color: #222; font-weight: 500; }
    .wb-hot-heat { font-size: 11px; color: #999; }
    .wb-hot-tag { font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; color: #fff; }
    .wb-bottombar { height: 54px; flex-shrink: 0; background: #FFFFFF; border-top: 1px solid #EBEBEB; display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; }
    .wb-nav-item { background: transparent; border: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 10.5px; color: #666; cursor: pointer; }
    .wb-nav-item.active { color: #FF8200; font-weight: 600; }
    .wb-compose-overlay { position: absolute; inset: 0; background: #FFFFFF; z-index: 20; display: flex; flex-direction: column; }
    .wb-compose-area { flex: 1; width: 100%; border: none; outline: none; padding: 14px; font-size: 15px; line-height: 1.6; color: #222; resize: none; font-family: inherit; }
    /* ==================== 个人档案（小麻吕低饱和赛璐璐风） ==================== */
    .android-screen.profile-cel-mode {
      background: #f3f1ea !important;
      color: #322b29;
    }
    .android-screen.profile-cel-mode .sys-bar {
      background: #d8dce0;
      color: #322b29;
    }
    .android-screen.profile-cel-mode .close-phone-btn {
      background: rgba(50, 43, 41, 0.12);
      color: #322b29;
    }
    .android-screen.profile-cel-mode .gesture-bar {
      background: #f3f1ea;
    }
    .android-screen.profile-cel-mode .gesture-pill {
      background: rgba(50, 43, 41, 0.35);
    }
    .pf-wrap {
      --pf-paper: #f3f1ea;
      --pf-paper-2: #eae6dc;
      --pf-card: #faf8f3;
      --pf-ink: #322b29;
      --pf-ink-sub: #665d58;
      --pf-ink-muted: #938982;
      --pf-peach: #ef9d82;
      --pf-peach-soft: #fbe5dc;
      --pf-sailor: #465750;
      --pf-sailor-soft: #dde5e1;
      --pf-bandaid: #e4c59e;
      --pf-bandaid-soft: #f6ead8;
      --pf-shadow: 3px 3px 0px #322b29;
      --pf-shadow-sm: 2px 2px 0px #322b29;
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      width: 100%;
      background: var(--pf-paper);
      color: var(--pf-ink);
      overflow: hidden;
    }
    .pf-hero {
      position: relative;
      flex-shrink: 0;
      background: linear-gradient(180deg, #d8dce0 0%, #ecebe6 62%, var(--pf-paper) 100%);
      padding-bottom: 10px;
      border-bottom: 2px solid var(--pf-ink);
    }
    .pf-sailor-stripe {
      height: 10px;
      background: repeating-linear-gradient(180deg, var(--pf-sailor) 0px, var(--pf-sailor) 2.5px, #faf8f3 2.5px, #faf8f3 4.5px);
      border-bottom: 1.5px solid var(--pf-ink);
    }
    .pf-top-nav {
      padding: 6px 12px 7px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pf-icon-btn {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 2px solid var(--pf-ink);
      background: var(--pf-card);
      color: var(--pf-ink);
      font-size: 16px;
      font-weight: 900;
      box-shadow: var(--pf-shadow-sm);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
    .pf-icon-btn:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 var(--pf-ink); }
    .pf-ep-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 7px;
      background: var(--pf-sailor);
      color: #faf8f3;
      border: 1.8px solid var(--pf-ink);
      box-shadow: var(--pf-shadow-sm);
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    .pf-id-card {
      margin: 0 12px;
      padding: 10px 11px;
      border-radius: 13px;
      background: var(--pf-card);
      border: 2px solid var(--pf-ink);
      box-shadow: var(--pf-shadow);
      display: flex;
      align-items: center;
      gap: 10px;
      position: relative;
    }
    .pf-bandaid {
      position: absolute;
      right: -5px;
      top: -9px;
      transform: rotate(12deg);
      pointer-events: none;
    }
    .pf-polaroid {
      width: 58px;
      height: 64px;
      border-radius: 10px;
      background: var(--pf-peach-soft);
      border: 2px solid var(--pf-ink);
      box-shadow: var(--pf-shadow-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 4px 4px 3px;
      flex-shrink: 0;
    }
    .pf-polaroid-img {
      width: 48px;
      height: 44px;
      border-radius: 6px;
      object-fit: cover;
      border: 1.5px solid var(--pf-ink);
      background: var(--pf-card);
      display: block;
    }
    .pf-polaroid-fallback {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .pf-polaroid-lv {
      width: 100%;
      text-align: center;
      background: var(--pf-ink);
      color: #faf8f3;
      font-size: 9px;
      font-weight: 900;
      border-radius: 4px;
      padding: 1px 0;
    }
    .pf-id-main { flex: 1; min-width: 0; }
    .pf-id-row { display: flex; align-items: center; gap: 6px; }
    .pf-id-name { font-size: 14.5px; font-weight: 900; color: var(--pf-ink); }
    .pf-id-tag {
      font-size: 9.5px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 6px;
      background: var(--pf-peach);
      color: var(--pf-ink);
      border: 1.5px solid var(--pf-ink);
    }
    .pf-id-title { font-size: 10.8px; font-weight: 700; color: var(--pf-ink-sub); margin-top: 2px; }
    .pf-exp-meta {
      margin-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 9.8px;
      font-weight: 800;
      color: var(--pf-sailor);
    }
    .pf-exp-meta.cap { color: #c24136; }
    .pf-exp-bar {
      margin-top: 3px;
      height: 8px;
      border-radius: 999px;
      background: var(--pf-paper-2);
      border: 1.6px solid var(--pf-ink);
      overflow: hidden;
    }
    .pf-exp-fill {
      height: 100%;
      background: repeating-linear-gradient(-45deg, var(--pf-peach) 0px, var(--pf-peach) 6px, #f6b6a0 6px, #f6b6a0 12px);
      border-right: 1.5px solid var(--pf-ink);
      transition: width 0.3s ease;
    }
    .pf-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 10px 12px 74px;
      scrollbar-width: none;
      background-image: radial-gradient(rgba(50, 43, 41, 0.08) 1px, transparent 1px);
      background-size: 15px 15px;
    }
    .pf-scroll::-webkit-scrollbar { display: none; }
    .pf-wallet-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px;
      margin-bottom: 9px;
    }
    .pf-wallet-box {
      background: var(--pf-card);
      border: 2px solid var(--pf-ink);
      border-radius: 12px;
      box-shadow: var(--pf-shadow-sm);
      padding: 7px 9px;
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .pf-w-lbl { font-size: 9px; font-weight: 800; color: var(--pf-ink-muted); }
    .pf-w-val { font-size: 14px; font-weight: 900; color: var(--pf-ink); font-variant-numeric: tabular-nums; margin-top: 1px; }
    .pf-ex-mini-btn {
      margin-left: auto; padding: 3px 7px; border-radius: 8px;
      border: 1.6px solid var(--pf-ink); background: #ffd978; color: #2c221e;
      font-size: 9.5px; font-weight: 900; cursor: pointer; flex-shrink: 0;
      box-shadow: 1.5px 1.5px 0 var(--pf-ink);
    }
    .pf-ex-mini-btn:active { transform: translate(1px, 1px); box-shadow: none; }
    .pf-ex-panel {
      background: var(--pf-card); border: 2px solid var(--pf-ink); border-radius: 12px;
      box-shadow: var(--pf-shadow-sm); padding: 9px 10px; margin-bottom: 10px;
    }
    .pf-ex-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-top: 7px; }
    .pf-ex-item {
      display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
      padding: 7px 8px; border-radius: 10px; border: 1.6px solid var(--pf-ink);
      background: rgba(255, 217, 120, 0.16); color: var(--pf-ink); cursor: pointer; text-align: left;
    }
    .pf-ex-item.hot { background: linear-gradient(135deg, rgba(255,217,120,0.38), rgba(244,114,182,0.18)); }
    .pf-ex-item:disabled { opacity: 0.45; cursor: not-allowed; }
    .pf-ex-custom-row { display: flex; gap: 6px; margin-top: 7px; }
    .pf-ex-inp {
      flex: 1; min-width: 0; padding: 5px 8px; border-radius: 8px;
      border: 1.6px solid var(--pf-ink); background: var(--pf-bg, #fff); color: var(--pf-ink);
      font-size: 11.5px; font-weight: 700;
    }
    .pf-cap-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 5px;
      margin-bottom: 10px;
    }
    .pf-cap-cell {
      background: var(--pf-card);
      border: 1.8px solid var(--pf-ink);
      border-radius: 10px;
      box-shadow: 2px 2px 0 var(--pf-ink);
      padding: 6px 2px;
      text-align: center;
    }
    .pf-cap-v { font-size: 12.5px; font-weight: 900; color: var(--pf-ink); font-variant-numeric: tabular-nums; }
    .pf-cap-k { font-size: 8.8px; font-weight: 800; color: var(--pf-ink-sub); margin-top: 2px; }
    .pf-card {
      background: var(--pf-card);
      border: 2px solid var(--pf-ink);
      border-radius: 14px;
      box-shadow: var(--pf-shadow);
      padding: 11px 12px;
      margin-bottom: 10px;
    }
    .pf-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 6px;
      margin-bottom: 8px;
      border-bottom: 1.5px dashed rgba(50, 43, 41, 0.28);
    }
    .pf-card-title { font-size: 12.8px; font-weight: 900; color: var(--pf-ink); }
    .pf-card-sub {
      font-size: 9.8px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--pf-paper-2);
      color: var(--pf-ink-sub);
      border: 1.2px solid rgba(50, 43, 41, 0.3);
    }
    .pf-rule-row {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      font-size: 11.4px;
      line-height: 1.5;
      color: var(--pf-ink-sub);
      margin-bottom: 5px;
    }
    .pf-rule-num {
      width: 16px;
      height: 16px;
      border-radius: 5px;
      background: var(--pf-sailor);
      color: #faf8f3;
      font-size: 9.5px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .pf-ticket {
      display: flex;
      align-items: stretch;
      border-radius: 11px;
      overflow: hidden;
      background: var(--pf-paper);
      border: 1.8px solid var(--pf-ink);
      margin-bottom: 8px;
    }
    .pf-ticket.ready { background: var(--pf-peach-soft); }
    .pf-ticket.done { background: var(--pf-sailor-soft); opacity: 0.78; }
    .pf-t-stub {
      width: 48px;
      flex-shrink: 0;
      background: var(--pf-sailor);
      color: #faf8f3;
      border-right: 1.8px dashed var(--pf-ink);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 5px 2px;
    }
    .pf-ticket.ready .pf-t-stub { background: var(--pf-peach); color: var(--pf-ink); }
    .pf-t-lv { font-size: 12.5px; font-weight: 900; }
    .pf-t-sub { font-size: 8.8px; font-weight: 700; opacity: 0.9; margin-top: 1px; }
    .pf-t-body { flex: 1; min-width: 0; padding: 7px 9px; }
    .pf-t-top { display: flex; align-items: center; justify-content: space-between; gap: 5px; }
    .pf-t-name { font-size: 12.4px; font-weight: 900; color: var(--pf-ink); }
    .pf-t-price { font-size: 11.6px; font-weight: 900; color: #b45309; font-variant-numeric: tabular-nums; }
    .pf-t-desc { font-size: 10.6px; color: var(--pf-ink-sub); line-height: 1.42; margin-top: 3px; }
    .pf-t-foot { margin-top: 6px; display: flex; align-items: center; justify-content: space-between; gap: 5px; }
    .pf-t-req { font-size: 9.4px; font-weight: 700; color: var(--pf-ink-muted); }
    .pf-btn {
      border: 1.6px solid var(--pf-ink);
      border-radius: 7px;
      padding: 4px 9px;
      font-size: 10.2px;
      font-weight: 900;
      cursor: pointer;
    }
    .pf-btn.buy { background: var(--pf-peach); color: var(--pf-ink); box-shadow: 2px 2px 0 var(--pf-ink); }
    .pf-btn.buy:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 var(--pf-ink); }
    .pf-btn.disabled { background: var(--pf-paper-2); color: var(--pf-ink-muted); cursor: not-allowed; }
    .pf-btn.owned { background: var(--pf-sailor); color: #faf8f3; cursor: default; }
    .pf-sk-card {
      padding: 9px 10px;
      border-radius: 11px;
      background: var(--pf-paper);
      border: 1.8px solid var(--pf-ink);
      border-left: 5px solid var(--pf-tier-c, var(--pf-sailor));
      margin-bottom: 8px;
    }
    .pf-sk-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .pf-sk-name { font-size: 12.8px; font-weight: 900; color: var(--pf-ink); }
    .pf-sk-badge {
      font-size: 9.2px;
      font-weight: 900;
      padding: 2px 6px;
      border-radius: 6px;
      border: 1.4px solid var(--pf-ink);
    }
    .pf-sk-desc { font-size: 11px; color: var(--pf-ink-sub); line-height: 1.46; margin-top: 4px; }
    .pf-sk-dur {
      margin-top: 6px;
      padding: 4px 7px;
      border-radius: 7px;
      background: var(--pf-card);
      border: 1.3px solid rgba(50, 43, 41, 0.24);
      font-size: 10.2px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .pf-dur-ok { color: #2d6a4f; font-weight: 900; }
    .pf-dur-warn { color: #b45309; font-weight: 900; }
    .pf-dur-short { color: #be3a34; font-weight: 900; }
    .pf-sk-act {
      margin-top: 7px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .pf-sk-quota {
      font-size: 9.8px;
      font-weight: 800;
      color: var(--pf-ink-sub);
    }
    .pf-sk-quota.over-ready { color: #b45309; }
    .pf-sk-quota.over-used { color: #be3a34; }
    .pf-cast-btn {
      border: 1.6px solid var(--pf-ink);
      border-radius: 8px;
      padding: 4px 11px;
      font-size: 10.5px;
      font-weight: 900;
      background: var(--pf-peach);
      color: var(--pf-ink);
      box-shadow: 2px 2px 0 var(--pf-ink);
      cursor: pointer;
      white-space: nowrap;
    }
    .pf-cast-btn:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 var(--pf-ink); }
    .pf-cast-btn.over { background: #f3d48c; color: var(--pf-ink); }
    .pf-cast-btn.used {
      background: var(--pf-paper-2);
      color: var(--pf-ink-muted);
      box-shadow: none;
      cursor: not-allowed;
    }
    .pf-bag-tabs {
      display: flex;
      gap: 5px;
      margin-bottom: 9px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 2px;
    }
    .pf-bag-tabs::-webkit-scrollbar { display: none; }
    .pf-bag-tab {
      border: 1.6px solid var(--pf-ink);
      background: var(--pf-paper);
      color: var(--pf-ink-sub);
      font-size: 10.2px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 7px;
      cursor: pointer;
      white-space: nowrap;
    }
    .pf-bag-tab.active {
      background: var(--pf-sailor);
      color: #faf8f3;
      box-shadow: 2px 2px 0 var(--pf-ink);
    }
    .pf-inv-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 10px;
      width: 100%;
      box-sizing: border-box;
    }
    .pf-inv-cell {
      aspect-ratio: 1 / 1.06;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
      overflow: hidden;
      border-radius: 11px;
      background: var(--pf-paper);
      border: 1.8px solid var(--pf-ink);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      cursor: pointer;
      padding: 4px 3px 3px;
    }
    .pf-inv-cell.empty {
      border-style: dashed;
      border-color: rgba(50, 43, 41, 0.24);
      background: rgba(50, 43, 41, 0.03);
      cursor: default;
    }
    .pf-inv-cell.selected {
      background: var(--pf-peach-soft) !important;
      box-shadow: 2.5px 2.5px 0 var(--pf-ink);
      transform: translate(-1px, -1px);
    }
    .pf-inv-qty {
      position: absolute;
      right: 3px;
      top: 3px;
      font-size: 8.8px;
      font-weight: 900;
      padding: 0 4px;
      border-radius: 5px;
      background: var(--pf-ink);
      color: #faf8f3;
      line-height: 1.35;
    }
    .pf-inv-svg {
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .pf-inv-svg svg { width: 36px; height: 36px; }
    .pf-inv-lbl {
      font-size: 8.8px;
      font-weight: 800;
      color: var(--pf-ink);
      margin-top: 2px;
      width: 100%;
      max-width: 100%;
      text-align: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .pf-inv-detail {
      padding: 10px 11px;
      border-radius: 12px;
      background: var(--pf-bandaid-soft);
      border: 2px solid var(--pf-ink);
      box-shadow: var(--pf-shadow-sm);
    }
    .pf-inv-d-row { display: flex; align-items: center; gap: 10px; margin-bottom: 7px; }
    .pf-inv-d-stage {
      width: 58px;
      height: 58px;
      border-radius: 11px;
      background: var(--pf-card);
      border: 1.8px solid var(--pf-ink);
      box-shadow: 2px 2px 0 var(--pf-ink);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pf-inv-d-stage svg { width: 48px; height: 48px; }
    .pf-inv-d-name { font-size: 13px; font-weight: 900; color: var(--pf-ink); }
    .pf-inv-d-meta { display: flex; align-items: center; gap: 5px; margin-top: 3px; flex-wrap: wrap; }
    .pf-inv-d-pill {
      font-size: 9.2px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 5px;
      border: 1.2px solid var(--pf-ink);
      background: var(--pf-card);
    }
    .pf-inv-d-desc { font-size: 11px; color: var(--pf-ink-sub); line-height: 1.48; margin-bottom: 8px; }
    .pf-inv-d-btn {
      width: 100%;
      border: 2px solid var(--pf-ink);
      border-radius: 9px;
      padding: 7px 10px;
      font-size: 11.6px;
      font-weight: 900;
      background: var(--pf-peach);
      color: var(--pf-ink);
      box-shadow: var(--pf-shadow-sm);
      cursor: pointer;
    }
    .pf-inv-d-btn:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 var(--pf-ink); }
    .pf-dock {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: 8px;
      z-index: 10;
      padding: 4px;
      border-radius: 14px;
      background: var(--pf-card);
      border: 2px solid var(--pf-ink);
      box-shadow: var(--pf-shadow);
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
    }
    .pf-dock-btn {
      border: 1.5px solid transparent;
      background: transparent;
      color: var(--pf-ink-sub);
      padding: 5px 4px;
      border-radius: 10px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      font-size: 10px;
      font-weight: 800;
    }
    .pf-dock-btn.active {
      background: var(--pf-peach-soft);
      color: var(--pf-ink);
      border-color: var(--pf-ink);
      box-shadow: 1.5px 1.5px 0 var(--pf-ink);
    }
    .pf-toast {
      position: absolute;
      left: 50%;
      top: 10px;
      transform: translateX(-50%);
      background: #322b29;
      color: #faf8f3;
      border: 1.5px solid #ef9d82;
      font-size: 11px;
      font-weight: 700;
      padding: 6px 13px;
      border-radius: 999px;
      white-space: nowrap;
      max-width: 92%;
      overflow: hidden;
      text-overflow: ellipsis;
      z-index: 25;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
      pointer-events: none;
    }
    /* ---------- 个人档案：暗夜紫金霓虹主题 ---------- */
    .pf-wrap.pf-theme-neon {
      --pf-paper: #0c0e1a;
      --pf-paper-2: #15182b;
      --pf-card: #151829;
      --pf-ink: #f4f3ff;
      --pf-ink-sub: #b4b7d6;
      --pf-ink-muted: #7e84a8;
      --pf-peach: #c084fc;
      --pf-peach-soft: rgba(168, 85, 247, 0.18);
      --pf-sailor: #7c3aed;
      --pf-sailor-soft: rgba(124, 58, 237, 0.18);
      --pf-bandaid: #fbbf24;
      --pf-bandaid-soft: rgba(31, 25, 56, 0.92);
      --pf-shadow: 0 8px 24px rgba(4, 5, 16, 0.45);
      --pf-shadow-sm: 0 4px 12px rgba(4, 5, 16, 0.35);
      background: radial-gradient(circle at 20% 0%, rgba(124, 58, 237, 0.24), transparent 50%),
                  radial-gradient(circle at 88% 12%, rgba(217, 70, 239, 0.16), transparent 46%),
                  #0b0d18;
    }
    .pf-wrap.pf-theme-neon .pf-sailor-stripe,
    .pf-wrap.pf-theme-neon .pf-bandaid { display: none; }
    .pf-wrap.pf-theme-neon .pf-hero {
      background: transparent;
      border-bottom: 1px solid rgba(167, 139, 250, 0.16);
      padding-top: 4px;
    }
    .pf-wrap.pf-theme-neon .pf-icon-btn {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: #f4f3ff;
      box-shadow: none;
      backdrop-filter: blur(8px);
    }
    .pf-wrap.pf-theme-neon .pf-icon-btn:active { transform: scale(0.95); box-shadow: none; }
    .pf-wrap.pf-theme-neon .pf-ep-badge {
      background: rgba(124, 58, 237, 0.26);
      border: 1px solid rgba(196, 181, 253, 0.38);
      color: #e9d5ff;
      box-shadow: 0 0 12px rgba(139, 92, 246, 0.25);
    }
    .pf-wrap.pf-theme-neon .pf-id-card {
      background: linear-gradient(135deg, rgba(88, 28, 135, 0.72) 0%, rgba(134, 25, 143, 0.46) 52%, rgba(21, 24, 45, 0.94) 100%);
      border: 1px solid rgba(216, 180, 254, 0.3);
      border-radius: 16px;
      box-shadow: 0 10px 28px rgba(88, 28, 135, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.12);
    }
    .pf-wrap.pf-theme-neon .pf-polaroid {
      background: linear-gradient(135deg, #c026d3, #7c3aed);
      border: 1.5px solid rgba(255, 255, 255, 0.28);
      border-radius: 13px;
      box-shadow: 0 6px 16px rgba(192, 38, 211, 0.32);
    }
    .pf-wrap.pf-theme-neon .pf-polaroid-img {
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(15, 18, 34, 0.5);
    }
    .pf-wrap.pf-theme-neon .pf-polaroid-lv {
      background: rgba(12, 14, 26, 0.78);
      color: #fde68a;
    }
    .pf-wrap.pf-theme-neon .pf-id-tag {
      background: linear-gradient(135deg, #fbbf24, #f59e0b);
      color: #1f1300;
      border: none;
      border-radius: 999px;
      padding: 2px 8px;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
    }
    .pf-wrap.pf-theme-neon .pf-id-title { color: rgba(233, 213, 255, 0.86); }
    .pf-wrap.pf-theme-neon .pf-exp-meta { color: #fde68a; }
    .pf-wrap.pf-theme-neon .pf-exp-meta.cap { color: #fbbf24; }
    .pf-wrap.pf-theme-neon .pf-exp-bar {
      background: rgba(10, 12, 24, 0.68);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .pf-wrap.pf-theme-neon .pf-exp-fill {
      background: linear-gradient(90deg, #8b5cf6 0%, #ec4899 55%, #fbbf24 100%);
      border-right: none;
      box-shadow: 0 0 10px rgba(236, 72, 153, 0.5);
    }
    .pf-wrap.pf-theme-neon .pf-scroll {
      background-image: none;
    }
    .pf-wrap.pf-theme-neon .pf-wallet-box {
      background: rgba(22, 25, 44, 0.88);
      border: 1px solid rgba(167, 139, 250, 0.18);
      border-radius: 14px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
    }
    .pf-wrap.pf-theme-neon .pf-w-val { color: #ffffff; }
    .pf-wrap.pf-theme-neon .pf-cap-cell {
      background: rgba(23, 26, 46, 0.86);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 12px;
      box-shadow: none;
    }
    .pf-wrap.pf-theme-neon .pf-cap-v { color: #f8fafc; }
    .pf-wrap.pf-theme-neon .pf-cap-k { color: #8b92b8; }
    .pf-wrap.pf-theme-neon .pf-card {
      background: rgba(20, 23, 40, 0.92);
      border: 1px solid rgba(167, 139, 250, 0.16);
      border-radius: 16px;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32);
    }
    .pf-wrap.pf-theme-neon .pf-card-head {
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .pf-wrap.pf-theme-neon .pf-card-sub {
      background: rgba(139, 92, 246, 0.16);
      color: #c4b5fd;
      border: 1px solid rgba(167, 139, 250, 0.25);
    }
    .pf-wrap.pf-theme-neon .pf-rule-num {
      background: linear-gradient(135deg, #7c3aed, #c026d3);
      color: #fff;
      border-radius: 999px;
    }
    .pf-wrap.pf-theme-neon .pf-ticket {
      background: rgba(26, 29, 50, 0.92);
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 13px;
    }
    .pf-wrap.pf-theme-neon .pf-ticket.ready {
      background: linear-gradient(135deg, rgba(124, 58, 237, 0.22), rgba(245, 158, 11, 0.14));
      border-color: rgba(251, 191, 36, 0.45);
    }
    .pf-wrap.pf-theme-neon .pf-ticket.done {
      background: rgba(20, 32, 42, 0.72);
      border-color: rgba(52, 211, 153, 0.22);
    }
    .pf-wrap.pf-theme-neon .pf-t-stub {
      background: linear-gradient(180deg, rgba(88, 28, 135, 0.85), rgba(49, 46, 129, 0.85));
      border-right: 1px dashed rgba(255, 255, 255, 0.16);
      color: #e9d5ff;
    }
    .pf-wrap.pf-theme-neon .pf-ticket.ready .pf-t-stub {
      background: linear-gradient(180deg, #f59e0b, #d97706);
      color: #1f1300;
    }
    .pf-wrap.pf-theme-neon .pf-t-price { color: #fbbf24; }
    .pf-wrap.pf-theme-neon .pf-btn { border: none; border-radius: 8px; }
    .pf-wrap.pf-theme-neon .pf-btn.buy {
      background: linear-gradient(135deg, #a855f7, #ec4899);
      color: #fff;
      box-shadow: 0 4px 12px rgba(217, 70, 239, 0.35);
    }
    .pf-wrap.pf-theme-neon .pf-btn.disabled {
      background: rgba(255, 255, 255, 0.08);
      color: #7e84a8;
    }
    .pf-wrap.pf-theme-neon .pf-btn.owned {
      background: rgba(16, 185, 129, 0.2);
      color: #6ee7b7;
      border: 1px solid rgba(52, 211, 153, 0.35);
    }
    .pf-wrap.pf-theme-neon .pf-sk-card {
      background: rgba(25, 28, 48, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-left: 4px solid var(--pf-tier-c, #a855f7);
      border-radius: 13px;
    }
    .pf-wrap.pf-theme-neon .pf-sk-badge {
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 999px;
    }
    .pf-wrap.pf-theme-neon .pf-sk-dur {
      background: rgba(12, 14, 26, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .pf-wrap.pf-theme-neon .pf-dur-ok { color: #34d399; }
    .pf-wrap.pf-theme-neon .pf-dur-warn { color: #fbbf24; }
    .pf-wrap.pf-theme-neon .pf-dur-short { color: #fb7185; }
    .pf-wrap.pf-theme-neon .pf-sk-quota.over-ready { color: #fbbf24; }
    .pf-wrap.pf-theme-neon .pf-sk-quota.over-used { color: #fb7185; }
    .pf-wrap.pf-theme-neon .pf-cast-btn {
      border: none;
      background: linear-gradient(135deg, #8b5cf6, #ec4899);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(168, 85, 247, 0.36);
    }
    .pf-wrap.pf-theme-neon .pf-cast-btn.over {
      background: linear-gradient(135deg, #f59e0b, #ec4899);
      color: #ffffff;
    }
    .pf-wrap.pf-theme-neon .pf-cast-btn.used {
      background: rgba(255, 255, 255, 0.08);
      color: #7e84a8;
      box-shadow: none;
    }
    .pf-wrap.pf-theme-neon .pf-bag-tab {
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: #a5aac9;
      border-radius: 999px;
      padding: 4px 10px;
    }
    .pf-wrap.pf-theme-neon .pf-bag-tab.active {
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.45), rgba(217, 70, 239, 0.38));
      border-color: rgba(216, 180, 254, 0.65);
      color: #ffffff;
      box-shadow: 0 0 10px rgba(168, 85, 247, 0.32);
    }
    .pf-wrap.pf-theme-neon .pf-inv-cell {
      background: rgba(24, 27, 48, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px;
    }
    .pf-wrap.pf-theme-neon .pf-inv-cell.empty {
      border-color: rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.02);
    }
    .pf-wrap.pf-theme-neon .pf-inv-cell.selected {
      background: rgba(139, 92, 246, 0.22) !important;
      border-color: rgba(216, 180, 254, 0.78);
      box-shadow: 0 0 14px rgba(168, 85, 247, 0.35);
      transform: translateY(-1px);
    }
    .pf-wrap.pf-theme-neon .pf-inv-qty {
      background: rgba(10, 12, 24, 0.88);
      color: #fde68a;
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .pf-wrap.pf-theme-neon .pf-inv-detail {
      background: rgba(29, 25, 52, 0.92);
      border: 1px solid rgba(192, 132, 252, 0.28);
      border-radius: 14px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
    }
    .pf-wrap.pf-theme-neon .pf-inv-d-stage {
      background: rgba(15, 17, 32, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: none;
    }
    .pf-wrap.pf-theme-neon .pf-inv-d-pill {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.07);
      color: #e2e8f0;
    }
    .pf-wrap.pf-theme-neon .pf-inv-d-btn {
      border: none;
      background: linear-gradient(135deg, #a855f7, #ec4899);
      color: #ffffff;
      box-shadow: 0 4px 14px rgba(217, 70, 239, 0.38);
    }
    .pf-wrap.pf-theme-neon .pf-dock {
      background: rgba(18, 20, 36, 0.92);
      border: 1px solid rgba(167, 139, 250, 0.22);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(14px);
    }
    .pf-wrap.pf-theme-neon .pf-dock-btn { color: #94a3b8; }
    .pf-wrap.pf-theme-neon .pf-dock-btn.active {
      background: linear-gradient(135deg, rgba(124, 58, 237, 0.72), rgba(192, 38, 211, 0.58));
      color: #ffffff;
      border-color: rgba(216, 180, 254, 0.48);
      box-shadow: 0 2px 12px rgba(168, 85, 247, 0.35);
    }
    .pf-wrap.pf-theme-neon .pf-toast {
      background: rgba(24, 18, 46, 0.96);
      color: #f4f3ff;
      border: 1px solid rgba(192, 132, 252, 0.65);
    }
    /* ---------- 个人档案第3主题：旗舰琉璃白 · 手机钱包黑卡风 (glass) ---------- */
    .android-screen.profile-glass-mode {
      background: #F4F5F9 !important;
      color: #111827;
    }
    .android-screen.profile-glass-mode .sys-bar {
      background: #F4F5F9;
      color: #111827;
      text-shadow: none;
    }
    .android-screen.profile-glass-mode .close-phone-btn {
      background: rgba(15, 23, 42, 0.08);
      color: #111827;
    }
    .android-screen.profile-glass-mode .gesture-bar { background: #F4F5F9; }
    .android-screen.profile-glass-mode .gesture-pill { background: rgba(15, 23, 42, 0.28); }

    .pf-wrap.pf-theme-glass {
      --pf-paper: #F4F5F9;
      --pf-paper-2: #EEF0F6;
      --pf-card: #FFFFFF;
      --pf-ink: #111827;
      --pf-ink-sub: #4B5563;
      --pf-ink-muted: #9CA3AF;
      --pf-peach: #6366F1;
      --pf-peach-soft: rgba(99, 102, 241, 0.1);
      --pf-sailor: #111827;
      --pf-sailor-soft: #F3F4F6;
      --pf-bandaid: #F59E0B;
      --pf-bandaid-soft: #F9FAFB;
      --pf-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);
      --pf-shadow-sm: 0 2px 10px rgba(15, 23, 42, 0.04);
      background: #F4F5F9;
      color: #111827;
    }
    .pf-wrap.pf-theme-glass .pf-sailor-stripe,
    .pf-wrap.pf-theme-glass .pf-bandaid { display: none; }
    .pf-wrap.pf-theme-glass .pf-hero {
      background: #F4F5F9;
      border-bottom: none;
      padding-bottom: 6px;
    }
    .pf-wrap.pf-theme-glass .pf-icon-btn {
      border: none;
      background: #FFFFFF;
      color: #111827;
      border-radius: 50%;
      width: 30px; height: 30px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
      font-weight: 700;
    }
    .pf-wrap.pf-theme-glass .pf-icon-btn:active { transform: scale(0.94); box-shadow: none; }
    .pf-wrap.pf-theme-glass .pf-ep-badge {
      background: #FFFFFF;
      color: #1F2937;
      border: 1px solid rgba(15, 23, 42, 0.06);
      border-radius: 999px;
      padding: 4px 12px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      font-weight: 700;
    }
    /* Apple Card 黑金钛金属会员卡面 */
    .pf-wrap.pf-theme-glass .pf-id-card {
      background:
        radial-gradient(circle at 88% 16%, rgba(251, 191, 36, 0.25), transparent 44%),
        radial-gradient(circle at 12% 90%, rgba(129, 140, 248, 0.24), transparent 48%),
        linear-gradient(135deg, #161923 0%, #242938 52%, #10121a 100%);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 20px;
      padding: 14px 14px;
      box-shadow: 0 14px 30px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.18);
      color: #F9FAFB;
    }
    .pf-wrap.pf-theme-glass .pf-polaroid {
      width: 58px; height: 58px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.1);
      border: 1.5px solid rgba(253, 224, 71, 0.55);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
      padding: 3px;
      position: relative;
    }
    .pf-wrap.pf-theme-glass .pf-polaroid-img {
      width: 100%; height: 100%;
      border-radius: 12px;
      border: none;
    }
    .pf-wrap.pf-theme-glass .pf-polaroid-lv {
      position: absolute; bottom: -5px; left: 50%; transform: translateX(-50%);
      width: auto; padding: 1px 7px; border-radius: 999px;
      background: linear-gradient(135deg, #FDE68A, #F59E0B);
      color: #1F1300; font-size: 8.8px; font-weight: 900;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
    }
    .pf-wrap.pf-theme-glass .pf-id-name { color: #FFFFFF; font-size: 15.5px; font-weight: 800; letter-spacing: -0.2px; }
    .pf-wrap.pf-theme-glass .pf-id-tag {
      background: rgba(251, 191, 36, 0.18);
      color: #FDE68A;
      border: 1px solid rgba(251, 191, 36, 0.42);
      border-radius: 999px;
      padding: 1.5px 8px;
      font-weight: 700;
    }
    .pf-wrap.pf-theme-glass .pf-id-title { color: rgba(226, 232, 240, 0.78); font-weight: 500; }
    .pf-wrap.pf-theme-glass .pf-exp-meta { color: #E2E8F0; font-weight: 600; }
    .pf-wrap.pf-theme-glass .pf-exp-meta.cap { color: #FCD34D; }
    .pf-wrap.pf-theme-glass .pf-exp-bar {
      background: rgba(255, 255, 255, 0.14);
      border: none;
      height: 6.5px;
    }
    .pf-wrap.pf-theme-glass .pf-exp-fill {
      background: linear-gradient(90deg, #818CF8 0%, #C084FC 52%, #FBBF24 100%);
      border-right: none;
      border-radius: 999px;
    }
    .pf-wrap.pf-theme-glass .pf-scroll {
      background-image: none;
      padding-top: 8px;
    }
    .pf-wrap.pf-theme-glass .pf-wallet-box {
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.05);
      border-radius: 16px;
      padding: 10px 11px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    }
    .pf-wrap.pf-theme-glass .pf-ex-mini-btn {
      border: none;
      background: linear-gradient(135deg, #111827, #374151);
      color: #FDE68A;
      border-radius: 999px;
      padding: 4px 10px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.16);
      font-weight: 700;
    }
    .pf-wrap.pf-theme-glass .pf-ex-panel {
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.06);
      border-radius: 18px;
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
    }
    .pf-wrap.pf-theme-glass .pf-ex-item {
      border: 1px solid rgba(15, 23, 42, 0.08);
      background: #F8FAFC;
      border-radius: 12px;
    }
    .pf-wrap.pf-theme-glass .pf-ex-item.hot {
      background: linear-gradient(135deg, #FEF3C7, #EEF2FF);
      border-color: rgba(99, 102, 241, 0.25);
    }
    .pf-wrap.pf-theme-glass .pf-ex-inp {
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 10px;
    }
    .pf-wrap.pf-theme-glass .pf-cap-cell {
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.05);
      border-radius: 14px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
      padding: 8px 3px;
    }
    .pf-wrap.pf-theme-glass .pf-cap-v { color: #111827; font-weight: 800; }
    .pf-wrap.pf-theme-glass .pf-cap-k { color: #6B7280; font-weight: 600; }
    .pf-wrap.pf-theme-glass .pf-card {
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.05);
      border-radius: 18px;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
      padding: 13px 14px;
    }
    .pf-wrap.pf-theme-glass .pf-card-head {
      border-bottom: 1px solid #F1F5F9;
    }
    .pf-wrap.pf-theme-glass .pf-card-sub {
      background: #F1F5F9;
      color: #475569;
      border: none;
      border-radius: 999px;
      padding: 2.5px 9px;
      font-weight: 700;
    }
    .pf-wrap.pf-theme-glass .pf-rule-num {
      background: #EEF2FF;
      color: #4F46E5;
      border-radius: 999px;
    }
    .pf-wrap.pf-theme-glass .pf-ticket {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 15px;
      box-shadow: none;
    }
    .pf-wrap.pf-theme-glass .pf-ticket.ready {
      background: linear-gradient(135deg, #EEF2FF, #FDF4FF);
      border-color: #A5B4FC;
    }
    .pf-wrap.pf-theme-glass .pf-ticket.done {
      background: #F0FDF4;
      border-color: #BBF7D0;
    }
    .pf-wrap.pf-theme-glass .pf-t-stub {
      background: #1E293B;
      color: #F8FAFC;
      border-right: none;
    }
    .pf-wrap.pf-theme-glass .pf-ticket.ready .pf-t-stub {
      background: linear-gradient(180deg, #4F46E5, #7C3AED);
      color: #FFFFFF;
    }
    .pf-wrap.pf-theme-glass .pf-ticket.done .pf-t-stub {
      background: #10B981;
      color: #FFFFFF;
    }
    .pf-wrap.pf-theme-glass .pf-btn {
      border: none;
      border-radius: 999px;
      padding: 5px 12px;
      box-shadow: none;
    }
    .pf-wrap.pf-theme-glass .pf-btn.buy {
      background: linear-gradient(135deg, #4F46E5, #7C3AED);
      color: #FFFFFF;
      box-shadow: 0 4px 10px rgba(79, 70, 229, 0.28);
    }
    .pf-wrap.pf-theme-glass .pf-btn.disabled {
      background: #E2E8F0;
      color: #94A3B8;
    }
    .pf-wrap.pf-theme-glass .pf-btn.owned {
      background: #DCFCE7;
      color: #15803D;
    }
    .pf-wrap.pf-theme-glass .pf-sk-card {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-left: 4px solid var(--pf-tier-c, #6366F1);
      border-radius: 14px;
      box-shadow: none;
    }
    .pf-wrap.pf-theme-glass .pf-sk-badge { border: none; border-radius: 999px; }
    .pf-wrap.pf-theme-glass .pf-sk-dur { background: #FFFFFF; border: 1px solid #EEF2F6; border-radius: 9px; }
    .pf-wrap.pf-theme-glass .pf-cast-btn {
      border: none; border-radius: 999px; box-shadow: 0 3px 10px rgba(99, 102, 241, 0.24);
      background: linear-gradient(135deg, #4F46E5, #7C3AED); color: #FFFFFF;
    }
    .pf-wrap.pf-theme-glass .pf-cast-btn.over { background: linear-gradient(135deg, #F59E0B, #EC4899); }
    .pf-wrap.pf-theme-glass .pf-cast-btn.used { background: #E2E8F0; color: #94A3B8; box-shadow: none; }
    .pf-wrap.pf-theme-glass .pf-bag-tab {
      border: none; background: #F1F5F9; color: #64748B; border-radius: 999px; padding: 5px 11px; box-shadow: none;
    }
    .pf-wrap.pf-theme-glass .pf-bag-tab.active {
      background: #111827; color: #FFFFFF; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16);
    }
    .pf-wrap.pf-theme-glass .pf-inv-cell {
      background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px;
    }
    .pf-wrap.pf-theme-glass .pf-inv-cell.empty {
      background: #F8FAFC; border: 1px dashed #E2E8F0;
    }
    .pf-wrap.pf-theme-glass .pf-inv-cell.selected {
      background: #EEF2FF !important; border: 1.5px solid #6366F1;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.16); transform: translateY(-1px);
    }
    .pf-wrap.pf-theme-glass .pf-inv-qty {
      background: rgba(17, 24, 39, 0.82); color: #FFFFFF; border-radius: 999px; padding: 0 5px;
    }
    .pf-wrap.pf-theme-glass .pf-inv-detail {
      background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; box-shadow: none;
    }
    .pf-wrap.pf-theme-glass .pf-inv-d-stage {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; box-shadow: 0 2px 8px rgba(15,23,42,0.04);
    }
    .pf-wrap.pf-theme-glass .pf-inv-d-pill {
      border: 1px solid #E2E8F0; background: #FFFFFF; border-radius: 999px; padding: 2px 8px;
    }
    .pf-wrap.pf-theme-glass .pf-inv-d-btn {
      border: none; border-radius: 12px;
      background: linear-gradient(135deg, #111827, #312E81); color: #FFFFFF;
      box-shadow: 0 6px 16px rgba(17, 24, 39, 0.18);
    }
    .pf-wrap.pf-theme-glass .pf-dock {
      background: rgba(255, 255, 255, 0.88);
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 20px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.1);
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    }
    .pf-wrap.pf-theme-glass .pf-dock-btn { color: #64748B; border: none; }
    .pf-wrap.pf-theme-glass .pf-dock-btn.active {
      background: #111827; color: #FFFFFF; box-shadow: 0 3px 10px rgba(17, 24, 39, 0.18);
    }
    .pf-wrap.pf-theme-glass .pf-toast {
      background: rgba(17, 24, 39, 0.92); color: #FFFFFF; border: none;
    }

    /* 设置页：个人档案三主题预览卡片 */
    .pf-theme-picker {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 7px;
      margin-top: 8px;
    }
    .pf-theme-opt {
      border-radius: 12px;
      padding: 8px;
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.04);
      cursor: pointer;
      text-align: left;
      transition: border-color 0.18s, transform 0.15s, box-shadow 0.18s;
    }
    .pf-theme-opt:active { transform: scale(0.98); }
    .pf-theme-opt.active {
      border-color: #c084fc;
      background: rgba(139, 92, 246, 0.18);
      box-shadow: 0 0 12px rgba(168, 85, 247, 0.28);
    }
    .pf-theme-preview {
      height: 44px;
      border-radius: 8px;
      margin-bottom: 6px;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
    }
    .pf-theme-preview.journal {
      background: linear-gradient(180deg, #eae6dc 0%, #f3f1ea 100%);
      border: 1.8px solid #322b29;
      color: #322b29;
      box-shadow: inset 0 6px 0 #465750;
    }
    .pf-theme-preview.neon {
      background: linear-gradient(135deg, #4c1d95 0%, #86198f 55%, #0f172a 100%);
      border: 1px solid rgba(216, 180, 254, 0.45);
      color: #fde68a;
    }
    .pf-theme-preview.glass {
      background: linear-gradient(180deg, #F4F5F9 0%, #E2E8F0 100%);
      border: 1px solid #CBD5E1;
      color: #FDE68A;
    }
    .pf-theme-preview.glass::before {
      content: 'VIP CARD';
      padding: 4px 8px; border-radius: 6px;
      background: linear-gradient(135deg, #161923, #2d3348);
      color: #FDE68A; font-size: 9px; font-weight: 800;
      box-shadow: 0 3px 8px rgba(15,23,42,0.22);
    }

    /* ===== 打工日结 App（现代轻爽移动端界面） ===== */
    .android-screen.jobs-modern-mode {
      background: #f4f6f9;
      color: #0f172a;
    }
    .android-screen.jobs-modern-mode .sys-bar {
      background: #ffffff;
      color: #0f172a;
      border-bottom: 1px solid #e2e8f0;
    }
    .android-screen.jobs-modern-mode .close-phone-btn {
      background: rgba(15, 23, 42, 0.08);
      color: #0f172a;
    }
    .android-screen.jobs-modern-mode .gesture-bar {
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
    }
    .android-screen.jobs-modern-mode .gesture-pill {
      background: rgba(15, 23, 42, 0.25);
    }
    .jb-app {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #f4f6f9;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .jb-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .jb-back {
      width: 30px; height: 30px; border-radius: 10px;
      border: 1px solid #e2e8f0; background: #f8fafc; color: #334155;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .jb-title-wrap { flex: 1; padding: 0 10px; }
    .jb-title { font-size: 14.5px; font-weight: 800; color: #0f172a; line-height: 1.2; }
    .jb-sub { font-size: 10.5px; color: #64748b; margin-top: 1px; }
    .jb-city-pill {
      font-size: 10.5px; font-weight: 700; color: #2563eb;
      background: #eff6ff; border: 1px solid #bfdbfe;
      padding: 3px 8px; border-radius: 999px; white-space: nowrap;
    }
    .jb-scroll {
      flex: 1; overflow-y: auto; padding: 10px 12px 16px;
      -webkit-overflow-scrolling: touch;
    }
    .jb-summary {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff; border-radius: 14px; padding: 12px 14px;
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 10px; box-shadow: 0 6px 16px rgba(37, 99, 235, 0.22);
    }
    .jb-sum-lbl { font-size: 10.5px; opacity: 0.85; }
    .jb-sum-val { font-size: 19px; font-weight: 900; letter-spacing: 0.3px; margin-top: 2px; }
    .jb-sum-right { text-align: right; }
    .jb-sum-badge {
      display: inline-block; font-size: 10.5px; font-weight: 700;
      background: rgba(255, 255, 255, 0.18); padding: 3px 8px; border-radius: 999px;
    }
    .jb-sum-safe { font-size: 10px; opacity: 0.86; margin-top: 4px; }
    .jb-search-box {
      display: flex; align-items: center; gap: 7px;
      background: #ffffff; border: 1px solid #e2e8f0; border-radius: 11px;
      padding: 7px 10px; margin-bottom: 9px;
    }
    .jb-search-box input {
      border: none; outline: none; background: transparent; flex: 1;
      font-size: 12px; color: #0f172a;
    }
    .jb-chips {
      display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 8px;
      scrollbar-width: none;
    }
    .jb-chips::-webkit-scrollbar { display: none; }
    .jb-chip {
      flex-shrink: 0; border: 1px solid #e2e8f0; background: #ffffff; color: #475569;
      font-size: 11px; font-weight: 700; padding: 5px 10px; border-radius: 999px; cursor: pointer;
    }
    .jb-chip.active {
      background: #2563eb; border-color: #2563eb; color: #ffffff;
    }
    .jb-card {
      background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px;
      padding: 12px; margin-bottom: 9px;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .jb-card-top {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;
    }
    .jb-card-title { font-size: 13.5px; font-weight: 800; color: #0f172a; line-height: 1.3; }
    .jb-card-pay {
      font-size: 14px; font-weight: 900; color: #f97316; white-space: nowrap;
    }
    .jb-card-meta {
      display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; font-size: 10.5px; color: #64748b;
    }
    .jb-tag {
      font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 6px;
      background: #f1f5f9; color: #475569;
    }
    .jb-tag.green { background: #ecfdf5; color: #059669; }
    .jb-tag.blue { background: #eff6ff; color: #2563eb; }
    .jb-card-desc {
      font-size: 11.5px; color: #475569; line-height: 1.5; margin-top: 7px;
    }
    .jb-card-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-top: 10px; padding-top: 9px; border-top: 1px dashed #e2e8f0;
    }
    .jb-exp-pill {
      font-size: 10.5px; font-weight: 700; color: #059669;
      background: #ecfdf5; padding: 3px 8px; border-radius: 7px;
    }
    .jb-btn-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    .jb-btn {
      border: none; border-radius: 9px; padding: 6px 11px;
      font-size: 11.5px; font-weight: 700; cursor: pointer;
    }
    .jb-btn.primary { background: #2563eb; color: #ffffff; }
    .jb-btn.success { background: #059669; color: #ffffff; }
    .jb-btn.ghost { background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0; }
    .jb-btn.danger { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
    .jb-empty {
      text-align: center; padding: 34px 16px; color: #64748b; font-size: 12px;
      background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 14px;
    }
    .jb-bottom-nav {
      display: grid; grid-template-columns: 1fr 1fr; background: #ffffff;
      border-top: 1px solid #e2e8f0; padding: 6px 10px; gap: 8px; flex-shrink: 0;
    }
    .jb-nav-btn {
      border: none; background: transparent; color: #64748b; font-size: 11.5px; font-weight: 700;
      padding: 6px 8px; border-radius: 10px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 5px;
    }
    .jb-nav-btn.active { background: #eff6ff; color: #2563eb; }
    .jb-toast {
      position: absolute; left: 50%; bottom: 58px; transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92); color: #ffffff; font-size: 11.5px; font-weight: 700;
      padding: 7px 14px; border-radius: 999px; white-space: nowrap; max-width: 90%;
      overflow: hidden; text-overflow: ellipsis; z-index: 30; pointer-events: none;
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.25);
    }

    /* ===== 暗网 App（现代加密暗黑双栏：暗网论坛 + 暗网悬赏） ===== */
    .android-screen.darknet-modern-mode {
      background: #0d1117;
      color: #e6edf3;
    }
    .android-screen.darknet-modern-mode .sys-bar {
      background: #0d1117;
      color: #e6edf3;
      border-bottom: 1px solid #21262d;
    }
    .android-screen.darknet-modern-mode .close-phone-btn {
      background: rgba(255, 255, 255, 0.1);
      color: #e6edf3;
    }
    .android-screen.darknet-modern-mode .gesture-bar {
      background: #0d1117;
      border-top: 1px solid #21262d;
    }
    .android-screen.darknet-modern-mode .gesture-pill {
      background: rgba(230, 237, 243, 0.3);
    }
    .dn-app {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #0d1117;
      color: #e6edf3;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .dn-topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px; background: #161b22; border-bottom: 1px solid #262c36;
      flex-shrink: 0;
    }
    .dn-back {
      width: 30px; height: 30px; border-radius: 9px;
      border: 1px solid #30363d; background: #0d1117; color: #c9d1d9;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .dn-title-wrap { flex: 1; padding: 0 10px; }
    .dn-title {
      font-size: 14px; font-weight: 800; color: #f0f6fc;
      display: flex; align-items: center; gap: 6px;
    }
    .dn-dot {
      width: 7px; height: 7px; border-radius: 50%; background: #10b981;
      box-shadow: 0 0 8px #10b981; display: inline-block;
    }
    .dn-sub {
      font-size: 10px; color: #8b949e; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      margin-top: 1px;
    }
    .dn-icon-btn {
      border: 1px solid #30363d; background: #21262d; color: #e6edf3;
      border-radius: 9px; padding: 5px 9px; font-size: 11px; font-weight: 700; cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px;
    }
    .dn-icon-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .dn-scroll {
      flex: 1; overflow-y: auto; padding: 10px 12px 16px;
      -webkit-overflow-scrolling: touch;
    }
    .dn-toolbar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-bottom: 8px;
    }
    .dn-wallet-pill {
      font-size: 11px; font-weight: 800; color: #f59e0b;
      background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.35);
      padding: 4px 9px; border-radius: 999px;
    }
    .dn-compose-btn {
      border: 1px solid rgba(16, 185, 129, 0.5);
      background: rgba(16, 185, 129, 0.16); color: #34d399;
      font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 999px; cursor: pointer;
    }
    .dn-chips {
      display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 9px;
      scrollbar-width: none;
    }
    .dn-chips::-webkit-scrollbar { display: none; }
    .dn-chip {
      flex-shrink: 0; border: 1px solid #30363d; background: #161b22; color: #8b949e;
      font-size: 10.5px; font-weight: 700; padding: 4px 9px; border-radius: 999px; cursor: pointer;
    }
    .dn-chip.active {
      background: #10b981; border-color: #10b981; color: #052e16;
    }
    .dn-chip.bounty.active {
      background: #f43f5e; border-color: #f43f5e; color: #ffffff;
    }
    .dn-card {
      background: #161b22; border: 1px solid #262c36; border-radius: 13px;
      padding: 11px 12px; margin-bottom: 9px;
    }
    .dn-card.mine { border-color: rgba(245, 158, 11, 0.45); }
    .dn-card-head {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      margin-bottom: 6px;
    }
    .dn-cat-pill {
      font-size: 9.8px; font-weight: 800; padding: 2px 7px; border-radius: 6px;
      background: rgba(56, 189, 248, 0.14); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.3);
    }
    .dn-cat-pill.cat-adult { background: rgba(244, 63, 94, 0.14); color: #fda4af; border-color: rgba(244, 63, 94, 0.32); }
    .dn-cat-pill.cat-gossip { background: rgba(245, 158, 11, 0.14); color: #fcd34d; border-color: rgba(245, 158, 11, 0.32); }
    .dn-cat-pill.cat-pr { background: rgba(168, 85, 247, 0.15); color: #d8b4fe; border-color: rgba(168, 85, 247, 0.32); }
    .dn-cat-pill.cat-odd { background: rgba(16, 185, 129, 0.14); color: #6ee7b7; border-color: rgba(16, 185, 129, 0.32); }
    .dn-cat-pill.cat-trace { background: rgba(59, 130, 246, 0.15); color: #93c5fd; border-color: rgba(59, 130, 246, 0.32); }
    .dn-meta-line {
      font-size: 10px; color: #8b949e; display: flex; align-items: center; gap: 6px;
    }
    .dn-heat {
      font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 5px;
      background: #21262d; color: #c9d1d9;
    }
    .dn-heat.hot { background: rgba(244, 63, 94, 0.22); color: #fda4af; }
    .dn-heat.warm { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
    .dn-post-title { font-size: 13px; font-weight: 800; color: #f0f6fc; line-height: 1.35; }
    .dn-post-body { font-size: 11.5px; color: #c9d1d9; line-height: 1.55; margin-top: 5px; white-space: pre-wrap; }
    .dn-earn-bar {
      margin-top: 8px; padding: 7px 9px; border-radius: 9px;
      background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.35);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 11px; color: #fcd34d;
    }
    .dn-post-foot {
      display: flex; align-items: center; justify-content: space-between;
      margin-top: 8px; padding-top: 7px; border-top: 1px solid #21262d;
      font-size: 10.5px; color: #8b949e;
    }
    .dn-act-btn {
      border: 1px solid #30363d; background: #21262d; color: #c9d1d9;
      border-radius: 7px; padding: 3px 8px; font-size: 10.5px; font-weight: 700; cursor: pointer;
    }
    .dn-act-btn.liked { border-color: rgba(244, 63, 94, 0.5); color: #fda4af; background: rgba(244, 63, 94, 0.15); }
    .dn-replies {
      margin-top: 8px; padding-top: 8px; border-top: 1px dashed #30363d;
    }
    .dn-reply-item {
      font-size: 11px; color: #c9d1d9; line-height: 1.45;
      padding: 5px 8px; border-radius: 8px; background: #0d1117; margin-bottom: 5px;
    }
    .dn-reply-author { color: #34d399; font-weight: 700; margin-right: 5px; font-size: 10.5px; }
    .dn-reply-form {
      display: flex; gap: 6px; margin-top: 6px;
    }
    .dn-reply-form input {
      flex: 1; background: #0d1117; border: 1px solid #30363d; border-radius: 8px;
      padding: 6px 8px; color: #e6edf3; font-size: 11.5px; outline: none;
    }
    .dn-susp-card {
      background: #161b22; border: 1px solid #262c36; border-radius: 12px;
      padding: 9px 11px; margin-bottom: 9px;
    }
    .dn-susp-top {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 11px; font-weight: 700; color: #e6edf3;
    }
    .dn-susp-bar {
      height: 6px; background: #21262d; border-radius: 999px; overflow: hidden; margin: 6px 0 4px;
    }
    .dn-susp-fill {
      height: 100%; background: linear-gradient(90deg, #10b981, #f59e0b 65%, #f43f5e);
      border-radius: 999px; transition: width 0.25s ease;
    }
    .dn-susp-hint { font-size: 10px; color: #8b949e; }
    .dn-subtabs {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px;
    }
    .dn-subtab {
      border: 1px solid #30363d; background: #161b22; color: #8b949e;
      font-size: 11.5px; font-weight: 700; padding: 6px 8px; border-radius: 9px; cursor: pointer;
    }
    .dn-subtab.active {
      background: rgba(244, 63, 94, 0.16); border-color: #f43f5e; color: #fda4af;
    }
    .dn-bounty-pay {
      font-size: 15px; font-weight: 900; color: #f59e0b; white-space: nowrap;
    }
    .dn-alley-tag {
      display: inline-flex; align-items: center; gap: 4px; margin-top: 6px;
      font-size: 10px; font-weight: 800; color: #fda4af;
      background: rgba(244, 63, 94, 0.14); border: 1px solid rgba(244, 63, 94, 0.35);
      padding: 2px 7px; border-radius: 6px;
    }
    .dn-btn {
      border: none; border-radius: 8px; padding: 6px 10px;
      font-size: 11px; font-weight: 800; cursor: pointer;
    }
    .dn-btn.crimson { background: #f43f5e; color: #ffffff; }
    .dn-btn.emerald { background: #10b981; color: #052e16; }
    .dn-btn.amber { background: #f59e0b; color: #1c1917; }
    .dn-btn.ghost { background: #21262d; color: #c9d1d9; border: 1px solid #30363d; }
    .dn-bottom-nav {
      display: grid; grid-template-columns: 1fr 1fr; background: #161b22;
      border-top: 1px solid #262c36; padding: 6px 10px; gap: 8px; flex-shrink: 0;
    }
    .dn-nav-btn {
      border: 1px solid transparent; background: transparent; color: #8b949e;
      font-size: 11.5px; font-weight: 800; padding: 6px 8px; border-radius: 9px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 5px;
    }
    .dn-nav-btn.active {
      background: rgba(16, 185, 129, 0.14); border-color: rgba(16, 185, 129, 0.4); color: #34d399;
    }
    .dn-nav-btn.bounty.active {
      background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.45); color: #fda4af;
    }
    .dn-modal-mask {
      position: absolute; inset: 0; background: rgba(1, 4, 9, 0.78);
      display: flex; align-items: flex-end; justify-content: center; z-index: 40;
      padding: 10px;
    }
    .dn-modal {
      width: 100%; background: #161b22; border: 1px solid #30363d; border-radius: 14px;
      padding: 12px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
    }
    .dn-modal-head {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;
      font-size: 13px; font-weight: 800; color: #f0f6fc;
    }
    .dn-modal input, .dn-modal textarea {
      width: 100%; background: #0d1117; border: 1px solid #30363d; border-radius: 9px;
      padding: 8px 10px; color: #e6edf3; font-size: 12px; outline: none; margin-bottom: 8px;
      font-family: inherit;
    }
    .dn-modal textarea { min-height: 76px; resize: none; }
    .dn-toast {
      position: absolute; left: 50%; bottom: 58px; transform: translateX(-50%);
      background: rgba(16, 185, 129, 0.94); color: #052e16; font-size: 11.5px; font-weight: 800;
      padding: 7px 14px; border-radius: 999px; white-space: nowrap; max-width: 90%;
      overflow: hidden; text-overflow: ellipsis; z-index: 45; pointer-events: none;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
    }

    /* === 星穹祈愿 App (原神风) === */
    .android-screen.wish-modern-mode {
      background: radial-gradient(circle at 22% 10%, #202d5c 0%, #0d142c 58%, #070b1a 100%);
      color: #f4efe4;
    }
    .android-screen.wish-modern-mode .sys-bar {
      background: rgba(11, 16, 36, 0.85); color: #f6efe2;
    }
    .android-screen.wish-modern-mode .close-phone-btn {
      background: rgba(255, 245, 224, 0.12); color: #ffd978;
    }
    .android-screen.wish-modern-mode .gesture-bar { background: rgba(9, 13, 30, 0.96); }
    .android-screen.wish-modern-mode .gesture-pill { background: rgba(230, 201, 137, 0.42); }

    .wish-wrap {
      position: relative; width: 100%; height: 100%;
      display: flex; flex-direction: column; overflow: hidden;
      background: radial-gradient(circle at 80% 15%, rgba(246,185,59,0.14), transparent 44%),
                  radial-gradient(circle at 15% 82%, rgba(180,122,255,0.15), transparent 48%),
                  linear-gradient(170deg, #131b38 0%, #0b1126 65%, #141c3a 100%);
      color: #f4efe4;
    }
    .wish-topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px 8px; gap: 6px; flex-shrink: 0;
    }
    .wish-top-left { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .wish-circle-btn {
      width: 28px; height: 28px; border-radius: 50%;
      border: 1px solid rgba(230, 201, 137, 0.45);
      background: rgba(18, 26, 54, 0.82); color: #e6c989;
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; flex-shrink: 0; font-size: 13px;
    }
    .wish-title { font-size: 14px; font-weight: 800; color: #fbf5e6; letter-spacing: 0.05em; line-height: 1.1; }
    .wish-sub { font-size: 9.5px; color: rgba(230, 201, 137, 0.82); }
    .wish-token-pill {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 9px; border-radius: 999px;
      background: rgba(11, 16, 36, 0.88);
      border: 1px solid rgba(230, 201, 137, 0.68);
      font-size: 11.5px; font-weight: 800; color: #fff6de;
      cursor: pointer; transition: transform 0.12s ease, border-color 0.15s ease;
    }
    .wish-token-pill:hover { border-color: #ffd666; }
    .wish-token-plus {
      margin-left: 2px; padding: 0 5px; border-radius: 999px;
      background: linear-gradient(135deg, #ffd666, #f59e0b); color: #1e1608;
      font-size: 9.5px; font-weight: 900; line-height: 1.45;
    }
    .wish-token-star { color: #7ee8ff; text-shadow: 0 0 6px rgba(126,232,255,0.7); }

    .wish-scroll {
      flex: 1; overflow-y: auto; padding: 2px 11px 10px; scrollbar-width: none;
    }
    .wish-scroll::-webkit-scrollbar { display: none; }

    .wish-card {
      border-radius: 17px;
      background: linear-gradient(180deg, #f7f2e7 0%, #ede4d1 100%);
      color: #2c2824; border: 1.5px solid rgba(230, 201, 137, 0.88);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.4);
      overflow: hidden;
    }
    .wish-art {
      position: relative; width: 100%; aspect-ratio: 16 / 9;
      background: #101730; overflow: hidden;
    }
    .wish-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .wish-art-grad {
      position: absolute; inset: 0;
      background: linear-gradient(180deg, rgba(11,16,36,0.12) 0%, rgba(11,16,36,0.06) 48%, rgba(16,22,46,0.88) 100%);
      pointer-events: none;
    }
    .wish-ribbon {
      position: absolute; top: 8px; left: 8px; padding: 2px 8px; border-radius: 999px;
      font-size: 9.5px; font-weight: 800; background: rgba(184, 125, 28, 0.92); color: #fffaf0;
      border: 1px solid rgba(255,255,255,0.28);
    }
    .wish-ai-pill {
      position: absolute; top: 8px; right: 8px; padding: 3px 9px; border-radius: 999px;
      font-size: 9.5px; font-weight: 800; cursor: pointer;
      border: 1px solid rgba(255, 224, 130, 0.7);
      background: linear-gradient(135deg, rgba(88, 46, 158, 0.94), rgba(168, 85, 247, 0.88));
      color: #fffaf0;
    }
    .wish-art-title {
      position: absolute; left: 10px; right: 10px; bottom: 7px; color: #fffaf0;
    }
    .wish-art-title h3 { margin: 0; font-size: 15px; font-weight: 800; text-shadow: 0 2px 8px rgba(0,0,0,0.7); }
    .wish-art-title p { margin: 1px 0 0; font-size: 9.5px; color: rgba(255, 244, 214, 0.92); }

    .wish-card-body { padding: 9px 10px 10px; }
    .wish-sec-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 10px; font-weight: 800; color: #6b5944; margin-bottom: 6px;
    }
    .wish-rate-pill {
      font-size: 9.5px; padding: 1px 6px; border-radius: 999px;
      background: rgba(184, 137, 51, 0.18); color: #8f6217; font-weight: 800;
    }
    .wish-up-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-bottom: 8px; }
    .wish-chip {
      display: flex; align-items: center; gap: 6px; padding: 5px 7px; border-radius: 10px;
      background: #fffdf7; border: 1px solid rgba(184,137,51,0.3); cursor: pointer; text-align: left;
    }
    .wish-chip.r5 { border-color: rgba(226,161,37,0.68); background: linear-gradient(135deg, #fffdf7, #fdf4dc); }
    .wish-chip.r4 { border-color: rgba(154,98,224,0.48); background: linear-gradient(135deg, #fdfbff, #f3ebfc); }
    .wish-chip-ic {
      width: 24px; height: 24px; border-radius: 7px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; color: #fff;
    }
    .wish-chip-ic svg { width: 13px; height: 13px; }
    .wish-chip.r5 .wish-chip-ic { background: linear-gradient(135deg, #f6b93b, #c98216); }
    .wish-chip.r4 .wish-chip-ic { background: linear-gradient(135deg, #a76af5, #6c3fb0); }
    .wish-chip-nm { display: block; font-size: 10.5px; font-weight: 800; color: #2c2824; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .wish-chip-st { display: block; font-size: 8.5px; }
    .wish-chip.r5 .wish-chip-st { color: #d18612; }
    .wish-chip.r4 .wish-chip-st { color: #7e49c9; }

    .wish-pity-box {
      border-radius: 11px; background: rgba(44,40,36,0.06);
      border: 1px solid rgba(128,108,82,0.18); padding: 7px 9px; margin-bottom: 8px;
    }
    .wish-pity-row {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 10px; color: #4f463c; margin-bottom: 4px;
    }
    .wish-pity-bar { height: 5px; border-radius: 999px; background: rgba(44,40,36,0.12); overflow: hidden; margin-bottom: 5px; }
    .wish-pity-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #d79e34, #f6c453); }
    .wish-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
    .wish-badge {
      font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 999px;
      background: rgba(44,40,36,0.08); color: #5b5044;
    }
    .wish-badge.soft { background: rgba(220,38,38,0.14); color: #a61c1c; }
    .wish-badge.ai { background: rgba(126,73,201,0.15); color: #6732a8; }

    .wish-salvage-box {
      border-radius: 11px; background: rgba(255,253,247,0.85);
      border: 1px solid rgba(184,137,51,0.28); padding: 7px 9px;
    }
    .wish-salvage-head {
      display: flex; justify-content: space-between; font-size: 10px; font-weight: 800; color: #4f463c; margin-bottom: 5px;
    }
    .wish-salvage-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 5px; }
    .wish-salvage-opt {
      border: 1px solid rgba(128,108,82,0.25); border-radius: 8px;
      background: rgba(44,40,36,0.04); color: #5b5044;
      font-size: 10px; font-weight: 800; padding: 4px 3px; cursor: pointer;
    }
    .wish-salvage-opt.active {
      background: linear-gradient(135deg, #2b355c, #182142); color: #ffd978; border-color: #d7b269;
    }
    .wish-keep-row {
      display: flex; align-items: center; justify-content: space-between; font-size: 9.8px; color: #5b5044;
    }
    .wish-keep-btn {
      border: none; background: transparent; color: #5b5044; font-size: 9.8px; font-weight: 700;
      cursor: pointer; display: inline-flex; align-items: center; gap: 4px; padding: 0;
    }

    .wish-dock {
      padding: 8px 11px 10px; flex-shrink: 0;
      background: linear-gradient(180deg, rgba(13,20,43,0.25) 0%, rgba(11,16,36,0.97) 30%);
      border-top: 1px solid rgba(230,201,137,0.22);
    }
    .wish-util-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 7px; }
    .wish-util-btn {
      height: 27px; border-radius: 999px; border: 1px solid rgba(230,201,137,0.34);
      background: rgba(245,240,228,0.1); color: #f4efe4; font-size: 10px; font-weight: 700;
      cursor: pointer; white-space: nowrap;
    }
    .wish-util-btn.ai { border-color: rgba(196,148,255,0.55); background: rgba(139,92,246,0.24); color: #ede0ff; }
    .wish-btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .wish-pull-btn {
      border: 1.5px solid #d5b470; border-radius: 999px; padding: 6px 8px;
      background: linear-gradient(180deg, #faf6ec 0%, #e9dec6 100%);
      color: #362e24; cursor: pointer; display: flex; flex-direction: column; align-items: center;
      box-shadow: 0 3px 10px rgba(0,0,0,0.35);
    }
    .wish-pull-btn.ten { background: linear-gradient(180deg, #fff8e2 0%, #f1d48d 100%); border-color: #ffe399; }
    .wish-pull-t { font-size: 12px; font-weight: 800; }
    .wish-pull-c { font-size: 10px; font-weight: 800; color: #7c5c26; }
    .wish-pull-c.low { color: #c0392b; }

    .wish-overlay {
      position: absolute; inset: 0; z-index: 35;
      background: rgba(8, 12, 28, 0.97); display: flex; flex-direction: column;
    }
    .wish-skip-btn {
      position: absolute; top: 14px; right: 12px; z-index: 5;
      padding: 5px 12px; border-radius: 999px; border: 1px solid rgba(255,245,224,0.45);
      background: rgba(11,16,36,0.65); color: #fffaf0; font-size: 11px; font-weight: 800; cursor: pointer;
    }
    .wish-single-res {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 18px 16px; text-align: center; overflow-y: auto;
    }
    .wish-emblem {
      width: 84px; height: 84px; border-radius: 22px; display: flex; align-items: center; justify-content: center;
      margin-bottom: 12px; border: 2px solid rgba(255,255,255,0.45); color: #fff;
    }
    .wish-emblem svg { width: 42px; height: 42px; }
    .wish-emblem.r5 { background: linear-gradient(145deg, #ffe28a, #d48917); box-shadow: 0 0 30px rgba(255,206,86,0.75); }
    .wish-emblem.r4 { background: linear-gradient(145deg, #cfa6ff, #6b38b5); box-shadow: 0 0 26px rgba(180,122,255,0.68); }
    .wish-emblem.r3 { background: linear-gradient(145deg, #8fd0ff, #2768b8); box-shadow: 0 0 22px rgba(91,180,255,0.58); }

    .wish-ten-wrap { flex: 1; display: flex; flex-direction: column; padding: 14px 10px 12px; overflow-y: auto; }
    .wish-pillar-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; margin: auto 0; padding: 6px 0; }
    .wish-pillar {
      position: relative; height: 148px; border-radius: 9px; padding: 6px 3px;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
      cursor: pointer; border: 1.4px solid rgba(255,255,255,0.22); overflow: hidden;
    }
    .wish-pillar.r5 { background: linear-gradient(180deg, rgba(246,185,59,0.4), rgba(161,98,7,0.82), #1c1610); border-color: #ffd978; }
    .wish-pillar.r4 { background: linear-gradient(180deg, rgba(180,122,255,0.34), rgba(107,56,181,0.78), #161226); border-color: #d4b3ff; }
    .wish-pillar.r3 { background: linear-gradient(180deg, rgba(91,180,255,0.26), rgba(37,99,175,0.68), #10182e); border-color: rgba(143,208,255,0.65); }
    .wish-pillar-tag {
      position: absolute; top: 3px; left: 2px; right: 2px; font-size: 7.5px; font-weight: 800;
      padding: 1px 2px; border-radius: 4px; text-align: center;
    }
    .wish-pillar-tag.new { left: auto; right: 3px; background: #ef4444; color: #fff; padding: 1px 4px; }
    .wish-pillar-tag.sal { background: rgba(245,158,11,0.94); color: #1f1402; }
    .wish-pillar-ic {
      margin-top: 16px; width: 28px; height: 28px; border-radius: 8px;
      background: rgba(255,255,255,0.14); display: flex; align-items: center; justify-content: center; color: #fff;
    }
    .wish-pillar-ic svg { width: 16px; height: 16px; }
    .wish-pillar-nm { font-size: 9px; font-weight: 700; color: #fffaf0; text-align: center; line-height: 1.2; overflow: hidden; }
    .wish-pillar-st { font-size: 8px; }
    .wish-pillar.r5 .wish-pillar-st { color: #ffe07d; }
    .wish-pillar.r4 .wish-pillar-st { color: #dfbeff; }
    .wish-pillar.r3 .wish-pillar-st { color: #9ad4ff; }

    .wish-res-acts { display: flex; gap: 8px; margin-top: 10px; justify-content: center; width: 100%; }
    .wish-res-btn {
      flex: 1; max-width: 150px; height: 34px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
      cursor: pointer; border: 1.4px solid #d5b470;
    }
    .wish-res-btn.pri { background: linear-gradient(180deg, #fff8e2, #efd085); color: #2f261b; }
    .wish-res-btn.sec { background: rgba(255,255,255,0.08); color: #f4efe4; border-color: rgba(230,201,137,0.45); }

    .wish-sheet-mask {
      position: absolute; inset: 0; z-index: 42; background: rgba(7,11,24,0.74);
      display: flex; align-items: flex-end; justify-content: center;
    }
    .wish-sheet {
      width: 100%; max-height: 84%; border-radius: 18px 18px 0 0;
      background: linear-gradient(180deg, #f8f3e8 0%, #ece3cf 100%); color: #2c2824;
      border-top: 2px solid #e6c989; display: flex; flex-direction: column; overflow: hidden;
    }
    .wish-sheet-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 13px 8px; border-bottom: 1px solid rgba(128,108,82,0.2);
      font-size: 13.5px; font-weight: 800;
    }
    .wish-sheet-close {
      width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(128,108,82,0.3);
      background: #fffdf7; color: #2c2824; cursor: pointer; font-size: 14px;
    }
    .wish-sheet-body { padding: 10px 12px 14px; overflow-y: auto; font-size: 11px; line-height: 1.5; }
    .wish-row {
      display: flex; align-items: center; justify-content: space-between; gap: 7px;
      padding: 6px 8px; border-radius: 9px; background: rgba(255,255,255,0.76);
      border: 1px solid rgba(128,108,82,0.16); margin-bottom: 5px;
    }
    .wish-rpill { font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 999px; flex-shrink: 0; }
    .wish-rpill.r5 { background: #f6b93b; color: #2b1a02; }
    .wish-rpill.r4 { background: #9b64e8; color: #fff; }
    .wish-rpill.r3 { background: #4a9be8; color: #fff; }
    .wish-prompt-ta {
      width: 100%; min-height: 120px; border-radius: 9px; border: 1px solid rgba(128,108,82,0.35);
      background: #fffdf8; color: #2c2824; font-size: 10.5px; line-height: 1.45; padding: 7px 8px;
      font-family: ui-monospace, monospace; resize: vertical;
    }
    .wish-act-btn {
      border: none; border-radius: 9px; padding: 7px 11px; font-size: 11px; font-weight: 800; cursor: pointer; color: #fff;
    }
    .wish-act-btn.purple { background: linear-gradient(135deg, #7c3aed, #a855f7); }
    .wish-act-btn.gold { background: linear-gradient(135deg, #d99b26, #b57c16); }

    /* === 系统任务中心 App === */
    .android-screen.quests-modern-mode {
      background: linear-gradient(170deg, #0e172c 0%, #091021 65%, #0d162a 100%);
      color: #f1f5f9;
    }
    .android-screen.quests-modern-mode .sys-bar { background: rgba(9, 16, 33, 0.9); color: #e2e8f0; }
    .android-screen.quests-modern-mode .close-phone-btn { background: rgba(56, 189, 248, 0.14); color: #7dd3fc; }
    .android-screen.quests-modern-mode .gesture-bar { background: rgba(7, 13, 26, 0.96); }
    .android-screen.quests-modern-mode .gesture-pill { background: rgba(56, 189, 248, 0.4); }

    .sq-wrap {
      position: relative; width: 100%; height: 100%;
      display: flex; flex-direction: column; overflow: hidden;
      background:
        linear-gradient(rgba(56,189,248,0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(56,189,248,0.03) 1px, transparent 1px),
        linear-gradient(170deg, #0e172c 0%, #091021 65%, #0d162a 100%);
      background-size: 22px 22px, 22px 22px, 100% 100%;
      color: #f1f5f9;
    }
    .sq-topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px; border-bottom: 1px solid rgba(56, 189, 248, 0.16); flex-shrink: 0;
    }
    .sq-circle-btn {
      width: 28px; height: 28px; border-radius: 50%;
      border: 1px solid rgba(56, 189, 248, 0.4); background: rgba(15, 23, 42, 0.88);
      color: #38bdf8; display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; font-size: 13px;
    }
    .sq-token-pill {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
      background: rgba(15, 23, 42, 0.92); border: 1px solid rgba(251, 191, 36, 0.5);
      font-size: 11.5px; font-weight: 800; color: #fef3c7;
    }
    .sq-tabs {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
      padding: 8px 11px 6px; flex-shrink: 0;
    }
    .sq-tab {
      border: 1px solid rgba(148, 163, 184, 0.24); border-radius: 10px;
      background: rgba(20, 31, 56, 0.68); color: #94a3b8;
      font-size: 11px; font-weight: 800; padding: 6px 4px; cursor: pointer;
    }
    .sq-tab.active {
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(14, 165, 233, 0.12));
      border-color: #38bdf8; color: #e0f2fe;
    }
    .sq-scroll { flex: 1; overflow-y: auto; padding: 2px 11px 12px; scrollbar-width: none; }
    .sq-scroll::-webkit-scrollbar { display: none; }

    .sq-scanner {
      border-radius: 14px; padding: 10px 11px; margin-bottom: 9px;
      background: linear-gradient(155deg, rgba(20, 34, 64, 0.94), rgba(13, 21, 42, 0.96));
      border: 1px solid rgba(56, 189, 248, 0.36);
    }
    .sq-scan-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 7px; font-size: 10.5px; }
    .sq-quota {
      font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px;
      background: rgba(16, 185, 129, 0.18); color: #6ee7b7; border: 1px solid rgba(52, 211, 153, 0.4);
    }
    .sq-quota.used { background: rgba(148, 163, 184, 0.16); color: #94a3b8; border-color: rgba(148, 163, 184, 0.3); }
    .sq-ctx-row { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
    .sq-ctx-chip {
      font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 6px;
      background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(148, 163, 184, 0.22); color: #cbd5e1;
    }
    .sq-target-box {
      display: flex; align-items: center; gap: 9px; padding: 8px 9px; border-radius: 11px;
      background: rgba(7, 13, 26, 0.72); border: 1px solid rgba(56, 189, 248, 0.24); margin-bottom: 8px;
    }
    .sq-ava {
      width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 800; color: #fff;
    }
    .sq-refresh-btn {
      width: 100%; border: none; border-radius: 10px; padding: 9px 10px;
      font-size: 11.5px; font-weight: 800; cursor: pointer; color: #061326;
      background: linear-gradient(135deg, #38bdf8, #818cf8);
    }
    .sq-refresh-btn:disabled { background: rgba(51, 65, 85, 0.72); color: #94a3b8; cursor: not-allowed; }

    .sq-card {
      border-radius: 14px; padding: 10px 11px; margin-bottom: 9px;
      border: 1.3px solid rgba(148, 163, 184, 0.24); background: rgba(18, 28, 52, 0.9);
    }
    .sq-card.easy { border-color: rgba(56, 189, 248, 0.45); background: linear-gradient(165deg, rgba(16, 36, 62, 0.94), rgba(13, 23, 44, 0.96)); }
    .sq-card.hard { border-color: rgba(244, 63, 94, 0.5); background: linear-gradient(165deg, rgba(52, 18, 36, 0.9), rgba(18, 20, 40, 0.96)); }
    .sq-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
    .sq-pill { font-size: 9.8px; font-weight: 800; padding: 2px 8px; border-radius: 999px; }
    .sq-pill.easy { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.4); }
    .sq-pill.hard { background: rgba(244, 63, 94, 0.2); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.45); }
    .sq-qtitle { font-size: 13px; font-weight: 800; color: #f8fafc; margin-bottom: 4px; }
    .sq-qdesc { font-size: 11px; line-height: 1.55; color: #cbd5e1; margin-bottom: 8px; }
    .sq-rew-row { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
    .sq-rew {
      font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 7px;
      background: rgba(251, 191, 36, 0.16); color: #fde68a; border: 1px solid rgba(251, 191, 36, 0.34);
    }
    .sq-rew.exp { background: rgba(167, 139, 250, 0.16); color: #ddd6fe; border-color: rgba(167, 139, 250, 0.34); }
    .sq-rew.loc { background: rgba(148, 163, 184, 0.14); color: #cbd5e1; border-color: rgba(148, 163, 184, 0.25); }
    .sq-btn {
      width: 100%; border: none; border-radius: 9px; padding: 7px 9px;
      font-size: 11.5px; font-weight: 800; cursor: pointer;
    }
    .sq-btn.easy { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #f0f9ff; }
    .sq-btn.hard { background: linear-gradient(135deg, #f43f5e, #e11d48); color: #fff1f2; }
    .sq-btn.emerald { background: linear-gradient(135deg, #10b981, #059669); color: #ecfdf5; }
    .sq-btn.cyan { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.4); }
    .sq-btn.ghost { background: rgba(148, 163, 184, 0.12); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.25); }
    .sq-btn:disabled { background: rgba(51, 65, 85, 0.65); color: #94a3b8; cursor: not-allowed; }
    .sq-btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 6px; }
    .sq-empty {
      text-align: center; padding: 28px 14px; font-size: 11.5px; line-height: 1.6; color: #94a3b8;
      border-radius: 13px; border: 1px dashed rgba(148, 163, 184, 0.26); background: rgba(15, 23, 42, 0.45);
    }
    .sq-toast {
      position: absolute; left: 50%; top: 52px; transform: translateX(-50%); z-index: 60;
      background: rgba(15, 23, 42, 0.96); border: 1px solid #38bdf8; color: #f0f9ff;
      font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 999px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5); white-space: nowrap; max-width: 92%;
      overflow: hidden; text-overflow: ellipsis; pointer-events: none;
    }

    .wish-toast {
      position: absolute; left: 50%; top: 52px; transform: translateX(-50%); z-index: 60;
      background: rgba(15,23,48,0.95); border: 1px solid #ffd978; color: #fffaf0;
      font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 999px;
      box-shadow: 0 6px 18px rgba(0,0,0,0.45); white-space: nowrap; max-width: 92%;
      overflow: hidden; text-overflow: ellipsis; pointer-events: none;
    }

  `;

  // 标准 srcdoc 同源 iframe（避免 about:blank + document.write 导致的 Chromium 焦点异常）
  const host = parentDoc.createElement('iframe');
  host.id = HOST_ID;
  host.tabIndex = -1;
  host.setAttribute('frameborder', '0');
  host.setAttribute('allowtransparency', 'true');
  host.style.cssText = 'position:fixed;left:0;top:0;width:160px;height:48px;border:none;background:transparent;z-index:99999;margin:0;padding:0;overflow:hidden;color-scheme:normal;';
  host.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style id="${STYLE_ID}">${CSS}</style></head><body><div id="st-phone-root"></div></body></html>`;
  parentDoc.body.appendChild(host);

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
      const cells = (session.members || []).slice(0, 4).map(m => {
        const custom = state.avatars?.[m];
        return custom
          ? `<div class="wx-group-cell" style="overflow:hidden;"><img class="wx-avatar-img" src="${esc(custom)}"></div>`
          : `<div class="wx-group-cell" style="background:${getCharColor(m)};">${esc(m[0] || '友')}</div>`;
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
      darknet: { name: '暗网', icon: `<div class="app-icon ic-darknet">${ICONS.darknet}</div>` },
      characters: { name: '人物状态', icon: `<div class="app-icon ic-char">${ICONS.characters}</div>` },
      timetable: { name: '课程表', icon: `<div class="app-icon ic-table">${ICONS.timetable}</div>` },
      map: { name: '地图', icon: `<div class="app-icon ic-map">${ICONS.map}</div>` },
      chat: { name: '微信', icon: `<div class="app-icon ic-chat">${ICONS.wechat}</div>`, badge: wxBadgeHtml },
      weibo: { name: '微博', icon: `<div class="app-icon ic-weibo">${ICONS.weibo}</div>` },
      visitor: { name: '异界来客', icon: `<div class="app-icon ic-visitor">${ICONS.visitor}</div>` },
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
      <div id="st-app-grid" class="app-grid">${gridOrder.map(id => renderTile(id, false)).join('')}</div>
      <div id="st-home-dock" class="home-dock">${dockOrder.map(id => renderTile(id, true)).join('')}</div>
    `;
  }


  function getVisibleCityPlaces() {
    const komaroUnlocked = isKomaroUnlockedInCurrentSave();
    return CITY_MAP_PLACES.filter(p => !p.hiddenUntilUnlocked || komaroUnlocked);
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
          ${avaUrl ? `<img class="map-pin-ava" src="${esc(avaUrl)}" alt="" onerror="this.style.display='none'" />` : ''}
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
            ${selAvaUrl ? `<img class="map-res-ava" src="${esc(selAvaUrl)}" alt="${esc(selPlace.resident)}" onerror="this.style.display='none'" />` : ''}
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
    saveJSON(STORAGE_KEY_PROFILE_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), state.profileSkillUsage || {});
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

  async function mutateMvuPlayer(mutatorFn) {
    let synced = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          if (!data.stat_data.主角 || typeof data.stat_data.主角 !== 'object') {
            data.stat_data.主角 = { 金钱: 0, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
          }
          mutatorFn(data.stat_data.主角);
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
            mutatorFn(vars.stat_data.主角);
            return vars;
          }, { type: 'chat' });
          synced = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] mutateMvuPlayer updateVariablesWith 失败:', e);
      }
    }
    if (!state.statData || typeof state.statData !== 'object') state.statData = {};
    if (!state.statData.主角 || typeof state.statData.主角 !== 'object') {
      state.statData.主角 = { 金钱: 0, 系统代币: 0, 催眠术等级: 1, 催眠术经验: 0, 已学技能: [], 背包: {}, 进行中任务: {} };
    }
    mutatorFn(state.statData.主角, state.statData);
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
        p.催眠术经验 = (Number(p.催眠术经验) || 0) + item.exp;
        if ((Number(p.催眠术等级) || 1) === 1 && p.催眠术经验 >= 80) {
          p.催眠术等级 = 2;
          upgraded = true;
        }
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

    // 普通服饰/礼物/食物/道具：填入输入框供剧情使用
    const filled = appendToTavernInput(`[拿出/使用背包物品：${item.name}]`);
    showProfileToast(filled ? `已将「${item.name}」使用标记填入输入框` : `「${item.name}」可在剧情中拿出或赠送`);
  }

  function getTavernUserIdentity() {
    let name = '';
    let avatarUrl = '';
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

      // 优先从酒馆 DOM 索引当前选中的用户头像或最近一条用户消息头像
      const domImg =
        parentDoc.querySelector('#user_avatar_block .avatar-container.selected img') ||
        parentDoc.querySelector('#persona_controls .avatar img') ||
        parentDoc.querySelector('.mes[is_user="true"] .avatar img');
      if (domImg && domImg.getAttribute('src')) {
        avatarUrl = domImg.src || domImg.getAttribute('src') || '';
      }
      // 回退：从 SillyTavern 上下文拼接 /User Avatars/ 路径
      if (!avatarUrl) {
        const rawAva =
          (ctx && (ctx.user_avatar || (ctx.powerUserSettings && ctx.powerUserSettings.persona_selected))) ||
          parentWin.user_avatar ||
          window.user_avatar ||
          '';
        if (rawAva && typeof rawAva === 'string') {
          const s = rawAva.trim();
          if (/^(https?:|data:|blob:|\/)/i.test(s)) {
            avatarUrl = s;
          } else {
            const origin = (parentWin.location && parentWin.location.origin && parentWin.location.origin !== 'null')
              ? parentWin.location.origin
              : '';
            avatarUrl = `${origin}/User%20Avatars/${encodeURIComponent(s)}`;
          }
        }
      }
    } catch {}
    return {
      name: String(name || '主角').trim() || '主角',
      avatarUrl: String(avatarUrl || '').trim(),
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
                ? `<img class="pf-polaroid-img" src="${esc(userId.avatarUrl)}" alt="${esc(userId.name)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" /><div class="pf-polaroid-fallback" style="display:none;">${PF_SVGS.avatarCrest}</div>`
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
  // 模块：打工日结（现代轻爽移动端 App）
  // =========================================================================
  const DAILY_JOBS_LIST = [
    {
      id: 'jb_konbini',
      title: '站前 24h 便利店早班理货',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川站前商业街 · 便利店',
      shift: '07:00 - 11:00',
      pay: 4200,
      exp: 6,
      tags: ['日结现领', '零风险', '新手友好'],
      desc: '负责货架补货、便当上架与收银协助，店长人很随和，下班即可现结工资。',
    },
    {
      id: 'jb_bakery',
      title: '樱花洋果子店前台协助',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川商业街 · 樱花洋果子店',
      shift: '15:30 - 19:30',
      pay: 5800,
      exp: 8,
      tags: ['日结现领', '包甜点', '零风险'],
      desc: '负责打包西点礼盒与迎宾结账，客流稳定，还能免费带走当日余下的泡芙。',
    },
    {
      id: 'jb_library',
      title: '樱川高校图书馆闭馆整理',
      cat: 'campus',
      catLabel: '校内/周边',
      loc: '樱川高等学校 · 图书馆',
      shift: '16:30 - 19:00',
      pay: 3500,
      exp: 10,
      tags: ['校内安全', '安静轻松', '高经验'],
      desc: '协助图书归架与借阅登记，环境安静，顺便能观察各色来往人流锻炼专注力。',
    },
    {
      id: 'jb_catcafe',
      title: '肉球猫咖周末/放学兼职',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川商业街 · 肉球猫咖',
      shift: '14:00 - 19:00',
      pay: 6800,
      exp: 10,
      tags: ['日结现领', '人气店', '零风险'],
      desc: '照顾店里的猫咪、端送饮品并维持包厢整洁，小费和日结薪水都很可观。',
    },
    {
      id: 'jb_florist',
      title: '站前花店花束包装与配送',
      cat: 'campus',
      catLabel: '校内/周边',
      loc: '樱川站南口 · 晴空花店',
      shift: '13:00 - 17:00',
      pay: 5000,
      exp: 8,
      tags: ['日结现领', '短途配送', '零风险'],
      desc: '帮忙修剪花枝、包装预订花束并送到附近街区，节奏轻松，适合课余赚外快。',
    },
    {
      id: 'jb_bookstore',
      title: '椿木古书店晚班盘点',
      cat: 'night',
      catLabel: '晚间高薪',
      loc: '旧城区边缘 · 椿木古书店',
      shift: '19:30 - 23:00',
      pay: 11500,
      exp: 15,
      tags: ['晚间高薪', '高经验', '日结现领'],
      desc: '清点古旧藏书与录入目录，老板出手阔绰，适合想一次攒够生活费的学生。',
    },
  ];

  function cloneDefaultJobsData() {
    return {
      activeIds: [],
      todayDone: 0,
      totalEarned: 0,
    };
  }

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

  const JOBS_DAILY_LIMIT = 2;
  function ensureJobsData() {
    if (!state.jobsData || typeof state.jobsData !== 'object') {
      state.jobsData = cloneDefaultJobsData();
    }
    if (!Array.isArray(state.jobsData.activeIds)) state.jobsData.activeIds = [];
    if (typeof state.jobsData.todayDone !== 'number') state.jobsData.todayDone = 0;
    if (typeof state.jobsData.totalEarned !== 'number') state.jobsData.totalEarned = 0;
    if (!Array.isArray(state.jobsData.todayDoneIds)) state.jobsData.todayDoneIds = [];
    if (!state.jobsData.acceptedFloors || typeof state.jobsData.acceptedFloors !== 'object') state.jobsData.acceptedFloors = {};
    const curDateKey = getGameDateKey(parseGameTime());
    if (state.jobsData.lastWorkDate && state.jobsData.lastWorkDate !== curDateKey) {
      state.jobsData.todayDone = 0;
      state.jobsData.todayDoneIds = [];
      state.jobsData.lastWorkDate = curDateKey;
    } else if (!state.jobsData.lastWorkDate) {
      state.jobsData.lastWorkDate = curDateKey;
    }
    return state.jobsData;
  }

  function saveJobsData() {
    saveJSON(STORAGE_KEY_JOBS_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), ensureJobsData());
    syncPhoneToChatMetadata();
  }

  function showJobsToast(msg) {
    state.jobsToast = msg;
    if (state.jobsToastTimer) clearTimeout(state.jobsToastTimer);
    render();
    state.jobsToastTimer = setTimeout(() => {
      state.jobsToast = '';
      state.jobsToastTimer = null;
      if (state.activeApp === 'jobs') render();
    }, 2400);
  }

  async function applyDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    if (jd.activeIds.includes(jobId)) {
      showJobsToast('你已经报名过这个岗位啦');
      return;
    }
    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
      showJobsToast(`今日已完成 ${JOBS_DAILY_LIMIT} 份日结工，请推进至次日再接`);
      return;
    }
    if (jd.todayDoneIds.includes(jobId)) {
      showJobsToast('该岗位今日已完成过，换个岗位或明天再来吧');
      return;
    }
    jd.activeIds.push(jobId);
    jd.acceptedFloors[jobId] = getCurrentChatMessageCount();
    saveJobsData();
    await mutateMvuPlayer(p => {
      if (!p.进行中任务 || typeof p.进行中任务 !== 'object' || Array.isArray(p.进行中任务)) p.进行中任务 = {};
      p.进行中任务[job.title] = {
        类型: '打工',
        地点: job.loc,
        报酬: `¥${job.pay.toLocaleString()}`,
        进度: '进行中',
        是否完成: false,
      };
    });
    showJobsToast(`已报名「${job.title}」，同步至进行中任务`);
  }

  async function cancelDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    jd.activeIds = jd.activeIds.filter(id => id !== jobId);
    delete jd.acceptedFloors[jobId];
    saveJobsData();
    await mutateMvuPlayer(p => {
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[job.title];
      }
    });
    showJobsToast(`已取消「${job.title}」排班`);
  }

  function writeDailyJobToStory(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const text = `前往「${job.loc}」参加日结打工「${job.title}」（班次 ${job.shift}，日结 ¥${job.pay.toLocaleString()}）。`;
    const ok = appendToTavernInput(text);
    showJobsToast(ok ? '已写入酒馆输入框，直接发送即可推进剧情' : '未找到酒馆输入框，请切回聊天页');
  }

  async function settleDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    if (!jd.activeIds.includes(jobId)) return;
    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
      showJobsToast(`今日已达日结上限（${JOBS_DAILY_LIMIT} 份），请推进至次日再结算`);
      return;
    }
    if (!isMvuTaskCompleted(job.title)) {
      showJobsToast('需先在正文中完成该打工，待变量「是否完成」变为 true 后即可领薪！');
      return;
    }
    jd.activeIds = jd.activeIds.filter(id => id !== jobId);
    delete jd.acceptedFloors[jobId];
    jd.todayDone += 1;
    if (!jd.todayDoneIds.includes(jobId)) jd.todayDoneIds.push(jobId);
    jd.totalEarned += job.pay;
    saveJobsData();
    let leveledUp = false;
    await mutateMvuPlayer(p => {
      p.金钱 = (Number(p.金钱) || 0) + job.pay;
      p.催眠术经验 = (Number(p.催眠术经验) || 0) + job.exp;
      const lv = Number(p.催眠术等级) || 1;
      if (lv === 1 && p.催眠术经验 >= 100) {
        p.催眠术等级 = 2;
        p.催眠术经验 -= 100;
        leveledUp = true;
      }
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[job.title];
      }
    });
    showJobsToast(
      leveledUp
        ? `领薪成功！+¥${job.pay.toLocaleString()}，催眠术升至 Lv.2！`
        : `领薪成功！+¥${job.pay.toLocaleString()}，+${job.exp} EXP`
    );
  }

  function renderJobs() {
    const jd = ensureJobsData();
    const pf = getProfileDataFromMvu();
    const activeSet = new Set(jd.activeIds);
    const q = String(state.jobsQuery || '').trim().toLowerCase();

    const filtered = DAILY_JOBS_LIST.filter(j => {
      if (state.jobsTab === 'active' && !activeSet.has(j.id)) return false;
      if (state.jobsTab === 'find' && state.jobsCat !== 'all' && j.cat !== state.jobsCat) return false;
      if (q && !(j.title.toLowerCase().includes(q) || j.loc.toLowerCase().includes(q) || j.desc.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });

    const cats = [
      { id: 'all', label: '全部岗位' },
      { id: 'street', label: '商业街' },
      { id: 'campus', label: '校内/周边' },
      { id: 'night', label: '晚间高薪' },
    ];

    const listHtml = filtered.length
      ? filtered.map(j => {
          const isAct = activeSet.has(j.id);
          return `
            <div class="jb-card">
              <div class="jb-card-top">
                <div class="jb-card-title">${esc(j.title)}</div>
                <div class="jb-card-pay">¥${j.pay.toLocaleString()}</div>
              </div>
              <div class="jb-card-meta">
                <span>📍 ${esc(j.loc)}</span>
                <span>🕒 ${esc(j.shift)}</span>
              </div>
              <div class="jb-card-meta">
                <span class="jb-tag blue">${esc(j.catLabel)}</span>
                ${j.tags.map(t => `<span class="jb-tag ${t.includes('零风险') || t.includes('安全') ? 'green' : ''}">${esc(t)}</span>`).join('')}
              </div>
              <div class="jb-card-desc">${esc(j.desc)}</div>
              <div class="jb-card-foot">
                <span class="jb-exp-pill">+${j.exp} EXP · 零怀疑度</span>
                <div class="jb-btn-row">
                  ${(() => {
                    if (isAct) {
                      const ready = isMvuTaskCompleted(j.title);
                      return `<button class="jb-btn ghost" data-jb-write="${j.id}">写入剧情</button>
                       <button class="jb-btn ${ready ? 'success' : 'ghost'}" data-jb-settle="${j.id}">${ready ? '结算领薪' : '待正文完成'}</button>
                       <button class="jb-btn danger" data-jb-cancel="${j.id}">取消</button>`;
                    }
                    if (jd.todayDoneIds.includes(j.id)) {
                      return `<button class="jb-btn ghost" disabled>今日已完工</button>`;
                    }
                    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
                      return `<button class="jb-btn ghost" disabled>今日已达上限(${JOBS_DAILY_LIMIT})</button>`;
                    }
                    return `<button class="jb-btn primary" data-jb-apply="${j.id}">立即报名</button>`;
                  })()}
                </div>
              </div>
            </div>`;
        }).join('')
      : `<div class="jb-empty">${state.jobsTab === 'active' ? '当前还没有已报名的兼职排班，去「找兼职」挑一个吧～' : '没有匹配该条件的日结岗位'}</div>`;

    return `
      <div class="jb-app">
        <div class="jb-topbar">
          <button class="jb-back" data-open-app="home" title="返回桌面">${ICONS.back}</button>
          <div class="jb-title-wrap">
            <div class="jb-title">打工日结</div>
            <div class="jb-sub">樱川本地直招 · 下班现结</div>
          </div>
          <span class="jb-city-pill">樱川市</span>
        </div>
        <div class="jb-scroll">
          <div class="jb-summary">
            <div>
              <div class="jb-sum-lbl">当前持有现金</div>
              <div class="jb-sum-val">¥${Number(pf.yen || 0).toLocaleString()}</div>
            </div>
            <div class="jb-sum-right">
              <div class="jb-sum-badge">今日已结算 ${jd.todayDone} 单</div>
              <div class="jb-sum-safe">正规打工 · 0 公众怀疑度</div>
            </div>
          </div>

          ${state.jobsTab === 'find' ? `
            <div class="jb-search-box">
              ${ICONS.search}
              <input id="st-jb-search" type="text" placeholder="搜索岗位、地点或关键词..." value="${esc(state.jobsQuery || '')}" />
            </div>
            <div class="jb-chips">
              ${cats.map(c => `<button class="jb-chip ${state.jobsCat === c.id ? 'active' : ''}" data-jb-cat="${c.id}">${c.label}</button>`).join('')}
            </div>
          ` : ''}

          ${listHtml}
        </div>
        <div class="jb-bottom-nav">
          <button class="jb-nav-btn ${state.jobsTab === 'find' ? 'active' : ''}" data-jb-tab="find">🔍 找兼职</button>
          <button class="jb-nav-btn ${state.jobsTab === 'active' ? 'active' : ''}" data-jb-tab="active">📋 我的排班 (${jd.activeIds.length})</button>
        </div>
        ${state.jobsToast ? `<div class="jb-toast">${esc(state.jobsToast)}</div>` : ''}
      </div>
    `;
  }

  // =========================================================================
  // 模块：暗网（加密暗黑双栏 App：暗网论坛 + 暗网悬赏）
  // =========================================================================
  const DN_CATEGORIES = [
    { id: 'adult', label: '桃色绯闻' },
    { id: 'gossip', label: '豪门吃瓜' },
    { id: 'pr', label: '黑料公关' },
    { id: 'odd', label: '灰色奇闻' },
    { id: 'trace', label: '隐私调查' },
  ];

  const DN_CAT_MAP = Object.fromEntries(DN_CATEGORIES.map(c => [c.id, c.label]));

  function cloneDefaultDarknetData() {
    return {
      posts: [
        {
          id: 'dn_p_1',
          cat: 'adult',
          author: 'Onion_742',
          time: '12分钟前',
          title: '【实锤吃瓜】港区某上市贸易公司副总，每周三都在樱川东站精品酒店包房',
          body: '上周替人送红酒时撞见了，副总对外天天在财经访谈里立爱妻人设，结果带进去的是自家公关部刚转正的新人女秘书。前台小哥说他们连房卡都是半年包月。',
          views: 4820,
          likes: 163,
          liked: false,
          heat: '劲爆',
          isMine: false,
          payout: 0,
          claimed: false,
          replies: [
            { author: 'Ghost_09', text: '这瓜保真，上个月我在楼下咖啡厅见过他俩，还以为是谈业务呢。' },
            { author: 'NullPtr_X', text: '求细节！他老婆家里不是地产董事吗，这要是爆出去股价得跳水。' },
          ],
        },
        {
          id: 'dn_p_2',
          cat: 'gossip',
          author: 'SakuraLeak',
          time: '38分钟前',
          title: '樱川百货二公子为了追夜店头牌，把老爹藏酒窖里的陈年威士忌偷卖了',
          body: '听说拍卖行那边昨天刚把酒退回来，因为瓶底有老爷子私人编号。现在家里鸡飞狗跳，二公子连信用卡都被停了，昨晚还跑去当铺抵押限量手表。',
          views: 3190,
          likes: 94,
          liked: false,
          heat: '小火',
          isMine: false,
          payout: 0,
          claimed: false,
          replies: [
            { author: 'Kuro_88', text: '经典败家剧本，当铺老板怕不是笑裂开了。' },
          ],
        },
        {
          id: 'dn_p_3',
          cat: 'pr',
          author: 'CleanSweep',
          time: '1小时前',
          title: '某网红医美连锁昨晚连夜删帖，后台公关费开到六位数',
          body: '几个大V突然集体把吐槽帖改成了“误会澄清”，据说是因为有位客户在VIP室拍到了他们用贴牌水货的实拍图。现在正到处找渠道买断原图。',
          views: 6410,
          likes: 228,
          liked: false,
          heat: '爆帖 🔥',
          isMine: false,
          payout: 0,
          claimed: false,
          replies: [
            { author: 'TorRunner', text: '难怪昨晚热搜一瞬间全没了，公关动作真快。' },
          ],
        },
        {
          id: 'dn_p_4',
          cat: 'odd',
          author: 'AlleyCat_404',
          time: '2小时前',
          title: '旧城区暗巷后半夜总有豪车停十分钟就走，到底在交接什么？',
          body: '连续三天凌晨一点在暗巷口抽烟，看见同一辆黑色迈巴赫熄灯停在拐角，下来个戴鸭舌帽的男人拎着银色手提箱换了份牛皮纸袋就走。感觉像是私下交易什么见不得光的账本。',
          views: 2540,
          likes: 71,
          liked: false,
          heat: '小火',
          isMine: false,
          payout: 0,
          claimed: false,
          replies: [
            { author: 'NightOwl', text: '少凑热闹，旧城区暗巷那边本来就是灰产碰头的老地方。' },
          ],
        },
        {
          id: 'dn_p_5',
          cat: 'trace',
          author: 'Lens_Zero',
          time: '3小时前',
          title: '帮客户查出轨，结果发现目标对象的“出轨对象”也是个职业骗子',
          body: '本来只是接了个普通跟拍单，拍了三天发现那位自称海归投资人的小伙，每天换三套西装在不同咖啡馆约不同富婆，手机里备忘录全是话术模板。',
          views: 5290,
          likes: 189,
          liked: false,
          heat: '劲爆',
          isMine: false,
          payout: 0,
          claimed: false,
          replies: [
            { author: 'Hex_31', text: '哈哈哈黑吃黑了属于是，这单可以收双份咨询费。' },
          ],
        },
      ],
      bounties: [
        {
          id: 'dn_b_1',
          cat: 'adult',
          code: 'BNT-841',
          title: '带回私会高管的加密 U 盘并把人引到暗巷面谈',
          client: '匿名委托人 #V29',
          loc: '樱川站前精品酒店 → 旧城区暗巷',
          dropoffAlley: true,
          reward: 95000,
          desc: '某地产公司总监每周五晚在站前酒店私会情人，身上带着一份私密账目 U 盘。需要让目标乖乖配合交出 U 盘，并把人带到「旧城区暗巷」与接头人碰面确认。',
        },
        {
          id: 'dn_b_2',
          cat: 'gossip',
          code: 'BNT-712',
          title: '套取豪门遗产公证会的内幕底价',
          client: '匿名委托人 #K04',
          loc: '樱川商业街 · 私人会所',
          dropoffAlley: false,
          reward: 68000,
          desc: '高桥家旁系亲属今晚在商业街私人会所聚餐，需要想办法从醉酒的律师助理口中套出股权分割底价并带回准确数字。',
        },
        {
          id: 'dn_b_3',
          cat: 'pr',
          code: 'BNT-609',
          title: '拿回被勒索的私人酒会录像原件',
          client: '匿名委托人 #M18',
          loc: '旧城区边缘酒吧 → 旧城区暗巷',
          dropoffAlley: true,
          reward: 120000,
          desc: '一名八卦狗仔手里握着委托人在私人酒会失态的原始储存卡，狮子大开口。需要让狗仔主动把存储卡交出，并把人带到「旧城区暗巷」签署保密协议。',
        },
        {
          id: 'dn_b_4',
          cat: 'odd',
          code: 'BNT-533',
          title: '回收遗失在旧城区典当行的匿名账本',
          client: '匿名委托人 #R77',
          loc: '旧城区典当行',
          dropoffAlley: false,
          reward: 48000,
          desc: '一本夹着旧发票的黑色皮面笔记本被误当进了旧城区典当行，老板咬死不肯卖。需要用非暴力手段让老板同意以原价转让并取回。',
        },
        {
          id: 'dn_b_5',
          cat: 'trace',
          code: 'BNT-905',
          title: '核实竞争对手采购主管的私下回扣渠道',
          client: '匿名委托人 #S11',
          loc: '樱川商业区写字楼周边',
          dropoffAlley: false,
          reward: 82000,
          desc: '目标每晚七点后会在写字楼后街居酒屋独饮，需要接近并获取其收受供应商回扣的转账截图或口头实证。',
        },
      ],
      activeBountyIds: [],
    };
  }

  const DN_BOUNTY_DAILY_LIMIT = 2;
  const DN_DEFAULT_FORUM_PROMPT = [
    '你是樱川市地下匿名暗网论坛「樱川暗网 · 匿迹区」的内容生成器（真正有暗黑地下感与大胆成人尺度的都市暗网社区）。请严格输出合法 JSON（不要输出解释文字）。',
    '【真正暗网质感 · 拒绝白开水八卦】',
    '这里不是普通微博或校园论坛，而是游走在灰色地带的成人地下暗网！帖子必须够劲爆、够禁忌、够暗黑、够色气（严禁只写“某人被偷拍/传绯闻”这种清汤寡水的普通八卦）：',
    '- adult（桃色密档）：地下会员制秘会、财阀名媛/高冷女高管/知名女主播不为人知的重口情色癖好与私密调教契约、高价私人定制情趣拍卖、见不得光的秘密包养与反差堕落猛料等，大胆香艳、充满禁忌诱惑。',
    '- gossip（权色豪门）：政商财阀内部的权色交易、继承人争夺战中的桃色陷阱与致命把柄、名流圈私密派对丑闻与反转黑料。',
    '- pr（黑料勒索）：握有致命私密视频/丑闻证据的匿名封口谈判、地下公关删帖暗战、竞争对手花重金雇人互挖隐私底牌。',
    '- odd（灰产奇谈）：深夜旧城区暗巷秘密交易、神秘富豪开出天价的奇葩/羞耻怪癖征集、地下赌局与都市禁区见闻。',
    '- trace（深度起底）：匿名悬赏人肉起底、揭穿光鲜人设背后的肮脏秘密、地下情报贩子兜售的私密行程与监控盲区线索。',
    '【世界观隔离铁律】暗网网友全部是普通都市匿名网民/灰产人士，他们没有“小手机”，也不知道“催眠术”“催眠技能书”“系统代币”“祈愿抽卡”“催眠等级”等任何超自然或系统概念，严禁提及。',
    '【严禁定向世界书角色】严禁出现或影射以下任何角色或樱川高校学生：日高舞夜、鹦川流衣、静内萤火、丰乡沙流、富川紫云、田浦汐见、西园寺爱丽莎、犬冢夏美、小麻吕。所有人物必须为虚构的成年都市人物。',
    '【非 18G 底线】严禁出现杀人、谋杀、虐杀、肢解、血腥暴力等恶性犯罪与 18G 内容，聚焦成人情色禁忌、权色把柄、灰产暗战与猎奇刺激。',
    '【五大版块均分】本次必须生成 5 条新帖子，adult / gossip / pr / odd / trace 各占 1 条。',
    '输出 JSON 格式：{"posts":[{"cat":"adult|gossip|pr|odd|trace","author":"匿名英文/数字代号","time":"几分钟前","title":"够黑够劲爆的暗网标题","body":"90-170字有暗网氛围的大胆正文","views":<1200到18000的随机整数>,"likes":<30到600的随机整数>,"heat":"普通|小火|劲爆|爆帖 🔥","replies":[{"author":"匿名代号","text":"符合暗网老哥/灰产吃瓜口吻的大胆短评"}]}]}',
  ].join('\n');

  const DN_DEFAULT_BOUNTY_PROMPT = [
    '你是樱川市地下暗网悬赏委托板「DarkBounty」的委托生成器（大胆、禁忌、刺激的成人都市地下灰产悬赏板）。请严格输出合法 JSON（不要输出解释文字）。',
    '【真正暗网悬赏质感 · 拒绝过家家跑腿】',
    '这里全是见不得光的高价灰色委托，严禁只写“偷拍一张照片/拿回一个U盘”这种乏味轻度任务！请大胆构思刺激、带背德感与成人张力的委托，例如：',
    '- 高价征集某位傲慢女高管/网红/名媛在私密场合彻底失态或屈服配合的致命私密把柄/贴身私密物；',
    '- 潜入会员制地下私密派对或 VIP 包厢，套取权色交易证据或让指定成年目标乖乖签下羞耻/让利协议；',
    '- 将欠下巨债、出卖雇主或极度傲慢的成年目标设法约至「旧城区暗巷」或私密房间，使其当面服软交出核心筹码并完成交接；',
    '- 满足神秘金主的猎奇情色收集、高反差调教录像/音频采集或地下公关封口谈判。',
    '【世界观隔离铁律】悬赏雇主全部是普通都市人/灰产掮客，没有小手机，不知道催眠术、技能书、系统代币、祈愿抽卡等任何超自然概念，委托描述只能写正常人的大胆诉求，由玩家自行决定如何动用手段完成。',
    '【严禁定向世界书角色】严禁将目标或雇主设为以下任何角色或樱川高校学生：日高舞夜、鹦川流衣、静内萤火、丰乡沙流、富川紫云、田浦汐见、西园寺爱丽莎、犬冢夏美、小麻吕。目标必须是虚构的成年都市人物。',
    '【非 18G 底线】严禁出现杀人、谋杀、绑架囚禁折磨、血腥暴力等 18G 内容，聚焦成人禁忌、权色把柄、羞耻屈服与高风险灰产博弈。',
    '【纯金钱动态悬赏】悬赏只给日元金钱，reward 必须根据危险度与尺度在 30000~150000 之间动态拉开差距（整千数，不要每条都填一样的数字），不给代币和经验。',
    '【旧城区暗巷联动】如果某条委托需要把目标带到私密地点交接或面谈，请将 dropoffAlley 设为 true，且 loc 中明确包含「旧城区暗巷」。',
    '【五大类型均分】本次生成 5 条新悬赏，adult / gossip / pr / odd / trace 各占 1 条。',
    '输出 JSON 格式：{"bounties":[{"cat":"adult|gossip|pr|odd|trace","code":"BNT-三位随机数字","title":"够刺激的暗网委托标题","client":"匿名委托人 #代号","loc":"樱川市具体地点","dropoffAlley":true或false,"reward":<30000到150000间的动态整千数>,"desc":"70-140字具体刺激的地下委托详情"}]}',
  ].join('\n');

  function ensureDarknetData() {
    if (!state.darknetData || typeof state.darknetData !== 'object') {
      state.darknetData = cloneDefaultDarknetData();
    }
    if (!Array.isArray(state.darknetData.posts)) state.darknetData.posts = cloneDefaultDarknetData().posts;
    if (!Array.isArray(state.darknetData.bounties)) state.darknetData.bounties = cloneDefaultDarknetData().bounties;
    if (!Array.isArray(state.darknetData.activeBountyIds)) state.darknetData.activeBountyIds = [];
    if (!state.darknetData.acceptedFloors || typeof state.darknetData.acceptedFloors !== 'object') state.darknetData.acceptedFloors = {};
    if (typeof state.darknetData.todayBountyDone !== 'number') state.darknetData.todayBountyDone = 0;
    if (!state.darknetData.forumPrompt) state.darknetData.forumPrompt = DN_DEFAULT_FORUM_PROMPT;
    if (!state.darknetData.bountyPrompt) state.darknetData.bountyPrompt = DN_DEFAULT_BOUNTY_PROMPT;
    const curDateKey = getGameDateKey(parseGameTime());
    if (state.darknetData.lastBountyDate && state.darknetData.lastBountyDate !== curDateKey) {
      state.darknetData.todayBountyDone = 0;
      state.darknetData.lastBountyDate = curDateKey;
    } else if (!state.darknetData.lastBountyDate) {
      state.darknetData.lastBountyDate = curDateKey;
    }
    return state.darknetData;
  }

  function saveDarknetData() {
    saveJSON(STORAGE_KEY_DARKNET_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), ensureDarknetData());
    syncPhoneToChatMetadata();
  }

  function showDarknetToast(msg) {
    state.dnToast = msg;
    if (state.dnToastTimer) clearTimeout(state.dnToastTimer);
    render();
    state.dnToastTimer = setTimeout(() => {
      state.dnToast = '';
      state.dnToastTimer = null;
      if (state.activeApp === 'darknet') render();
    }, 2600);
  }

  function evaluatePostMonetizationLocal(cat, title, body) {
    const text = `${title} ${body}`;
    let score = Math.min(40, Math.floor(text.length * 0.45));
    const hotWords = ['高管', '出轨', '酒店', '实锤', '录像', '偷拍', '内幕', '百万', '总裁', '秘书', '富婆', '暗巷', '丑闻', '私会', '包养', '艳照', '黑料', '潜规则'];
    hotWords.forEach(w => { if (text.includes(w)) score += 11; });
    if (cat === 'adult' || cat === 'gossip') score += 10;
    score += Math.floor(Math.random() * 24);
    let heat = '普通';
    let views = 900 + Math.floor(Math.random() * 1400);
    let payout = 2500 + Math.floor(Math.random() * 3500);
    if (score >= 78) {
      heat = '爆帖 🔥';
      views = 8500 + Math.floor(Math.random() * 9000);
      payout = 22000 + Math.floor(Math.random() * 14000);
    } else if (score >= 54) {
      heat = '劲爆';
      views = 4200 + Math.floor(Math.random() * 4200);
      payout = 11000 + Math.floor(Math.random() * 9500);
    } else if (score >= 34) {
      heat = '小火';
      views = 2100 + Math.floor(Math.random() * 2200);
      payout = 5500 + Math.floor(Math.random() * 4500);
    }
    payout = Math.round(payout / 100) * 100;
    const sampleReplies = [
      { author: 'Anon_' + Math.floor(100 + Math.random() * 899), text: '卧槽这瓜有点东西，蹲一个后续实锤！' },
      { author: 'Tor_' + Math.floor(10 + Math.random() * 89), text: '已经截图保存了，等公关下场删帖前先转一圈。' },
      { author: 'Night_' + Math.floor(100 + Math.random() * 899), text: '楼主胆子真大，不过这种内幕流量确实炸。' },
    ];
    return { views, heat, payout, replies: sampleReplies.slice(0, score >= 54 ? 3 : 2) };
  }

  async function refreshDarknetForum() {
    if (state.dnLoading) return;
    state.dnLoading = true;
    render();
    try {
      const dnCfg = ensureDarknetData();
      const systemPrompt = String(dnCfg.forumPrompt || DN_DEFAULT_FORUM_PROMPT);
      const userPrompt = '请为樱川市地下匿名论坛刷新 5 条全新的都市暗网吃瓜帖（adult/gossip/pr/odd/trace 各 1 条），每条附带 2 条匿名网友评论。';

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'forum');
      const parsedJson = tryParseJsonSafe(res);
      const rawPosts = Array.isArray(parsedJson) ? parsedJson : (Array.isArray(parsedJson?.posts) ? parsedJson.posts : []);
      if (!rawPosts.length) throw new Error('未返回有效帖子数组');

      const dn = ensureDarknetData();
      const mapped = rawPosts.slice(0, 6).map((p, idx) => ({
        id: `dn_p_${Date.now()}_${idx}`,
        cat: DN_CAT_MAP[p.cat] ? p.cat : DN_CATEGORIES[idx % 5].id,
        author: String(p.author || `Onion_${Math.floor(100 + Math.random() * 899)}`),
        time: String(p.time || '刚刚'),
        title: String(p.title || '匿名吃瓜贴'),
        body: String(p.body || ''),
        views: Math.max(300, Number(p.views) || Math.floor(1500 + Math.random() * 6000)),
        likes: Math.max(5, Number(p.likes) || Math.floor(30 + Math.random() * 200)),
        liked: false,
        heat: String(p.heat || '小火'),
        isMine: false,
        payout: 0,
        claimed: false,
        replies: Array.isArray(p.replies)
          ? p.replies.map(r => ({ author: String(r.author || 'Anon'), text: String(r.text || '') })).filter(r => r.text)
          : [],
      }));
      dn.posts = [...mapped, ...dn.posts].slice(0, 25);
      saveDarknetData();
      showDarknetToast(`已刷新 ${mapped.length} 条暗网新帖`);
    } catch (err) {
      console.warn('[AndroidPhone] 暗网论坛刷新失败，使用本地随机刷新:', err);
      const dn = ensureDarknetData();
      const ts = Date.now();
      const fallback = [
        {
          id: `dn_p_${ts}_1`, cat: 'adult', author: `Veil_${Math.floor(100 + Math.random() * 899)}`, time: '刚刚',
          title: '樱川金融街某券商总监，拿公费出差报销带女主播泡温泉',
          body: '财务部刚离职的小哥甩出来的报销单，一晚八万的私汤套房居然写着“重点客户调研”。据说女主播昨晚直播背景里的木纹屏风和那家温泉旅馆一模一样。',
          views: 6120, likes: 214, liked: false, heat: '劲爆', isMine: false, payout: 0, claimed: false,
          replies: [{ author: 'Proxy_21', text: '这波财务离职前放的大招太狠了哈哈哈' }],
        },
        {
          id: `dn_p_${ts}_2`, cat: 'gossip', author: `Gilt_${Math.floor(100 + Math.random() * 899)}`, time: '3分钟前',
          title: '老牌珠宝商长女悔婚真相：未婚夫在婚前协议里藏了债务兜底条款',
          body: '本来以为是大小姐脾气大，结果律所圈传出来，男方家早就资不抵债，想靠联姻套现救急。现在两边家族在酒店大堂吵得不可开交。',
          views: 3890, likes: 127, liked: false, heat: '小火', isMine: false, payout: 0, claimed: false,
          replies: [{ author: 'Cipher_8', text: '豪门婚姻果然全是生意。' }],
        },
      ];
      dn.posts = [...fallback, ...dn.posts].slice(0, 25);
      saveDarknetData();
      showDarknetToast('副AI未联通，已加载本地暗网新瓜');
    } finally {
      state.dnLoading = false;
      render();
    }
  }

  async function submitDarknetUserPost() {
    const title = String(state.dnComposeTitle || '').trim();
    const body = String(state.dnComposeBody || '').trim();
    const cat = DN_CAT_MAP[state.dnComposeCat] ? state.dnComposeCat : 'adult';
    if (!title || !body) {
      showDarknetToast('标题和正文都要填写才能发帖哦');
      return;
    }
    if (state.dnLoading) return;
    state.dnLoading = true;
    render();

    let evalRes = null;
    try {
      const systemPrompt = [
        '你是樱川市地下匿名暗网论坛的流量结算与网友评论模拟器。请严格输出合法 JSON。',
        '【世界观隔离铁律】暗网网友不知道小手机、催眠术、技能书、系统代币等设定，严禁提及。',
        '【非 18G 底线】严禁出现杀人、谋杀、绑架、虐待、血腥暴力等恶性犯罪内容。',
        '请根据玩家发布的匿名帖子内容有多劲爆、多具话题性，评估其浏览量（views，800~20000）、热度评级（heat："普通"|"小火"|"劲爆"|"爆帖 🔥"）、广告流量分成金额（payout，整数日元 1500~35000），并生成 2~4 条真实的匿名网友评论。',
        '输出 JSON 格式：{"views":5200,"heat":"劲爆","payout":14500,"replies":[{"author":"匿名代号","text":"评论内容"}]}',
      ].join('\n');
      const userPrompt = `版块：${DN_CAT_MAP[cat]}\n标题：${title}\n正文：${body}\n请评估流量分成并生成匿名评论。`;
      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'forum');
      const parsedJson = tryParseJsonSafe(res);
      if (parsedJson && typeof parsedJson === 'object' && (parsedJson.views || parsedJson.payout)) {
        evalRes = {
          views: Math.max(500, Number(parsedJson.views) || 2400),
          heat: String(parsedJson.heat || '小火'),
          payout: Math.max(1500, Math.min(50000, Math.round((Number(parsedJson.payout) || 6000) / 100) * 100)),
          replies: Array.isArray(parsedJson.replies)
            ? parsedJson.replies.map(r => ({ author: String(r.author || 'Anon'), text: String(r.text || '') })).filter(r => r.text)
            : [],
        };
      }
    } catch (err) {
      console.warn('[AndroidPhone] 发帖分成副AI评估失败，使用本地结算:', err);
    }

    if (!evalRes) evalRes = evaluatePostMonetizationLocal(cat, title, body);

    const dn = ensureDarknetData();
    const newPost = {
      id: `dn_p_mine_${Date.now()}`,
      cat,
      author: '我（匿名加密）',
      time: '刚刚',
      title,
      body,
      views: evalRes.views,
      likes: Math.max(12, Math.floor(evalRes.views / 28)),
      liked: false,
      heat: evalRes.heat,
      isMine: true,
      payout: evalRes.payout,
      claimed: false,
      replies: evalRes.replies,
    };
    dn.posts.unshift(newPost);
    saveDarknetData();
    state.dnComposeOpen = false;
    state.dnComposeTitle = '';
    state.dnComposeBody = '';
    state.dnExpandedPostId = newPost.id;
    state.dnLoading = false;
    showDarknetToast(`发帖成功！评级「${newPost.heat}」，可领分成 ¥${newPost.payout.toLocaleString()}`);
  }

  async function claimDarknetPostPayout(postId) {
    const dn = ensureDarknetData();
    const post = dn.posts.find(p => p.id === postId);
    if (!post || !post.isMine || post.claimed || !post.payout) return;
    post.claimed = true;
    saveDarknetData();
    await mutateMvuPlayer(p => {
      p.金钱 = (Number(p.金钱) || 0) + post.payout;
    });
    showDarknetToast(`已领取流量分成 +¥${post.payout.toLocaleString()}！`);
  }

  async function refreshDarknetBounties() {
    if (state.dnLoading) return;
    state.dnLoading = true;
    render();
    try {
      const dnCfg = ensureDarknetData();
      const systemPrompt = String(dnCfg.bountyPrompt || DN_DEFAULT_BOUNTY_PROMPT);
      const userPrompt = '请为樱川暗网悬赏板刷新 5 条全新的纯金钱悬赏委托（adult/gossip/pr/odd/trace 各 1 条），其中至少 1-2 条需要把目标带至「旧城区暗巷」交接。';

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'forum');
      const parsedJson = tryParseJsonSafe(res);
      const rawBounties = Array.isArray(parsedJson) ? parsedJson : (Array.isArray(parsedJson?.bounties) ? parsedJson.bounties : []);
      if (!rawBounties.length) throw new Error('未返回有效悬赏数组');

      const dn = ensureDarknetData();
      const activeSet = new Set(dn.activeBountyIds);
      const keptActive = dn.bounties.filter(b => activeSet.has(b.id));
      const mapped = rawBounties.slice(0, 5).map((b, idx) => {
        const dropoff = Boolean(b.dropoffAlley) || String(b.loc || '').includes('旧城区暗巷');
        let loc = String(b.loc || '樱川商业街');
        if (dropoff && !loc.includes('旧城区暗巷')) loc = `${loc} → 旧城区暗巷`;
        const reward = Math.max(30000, Math.min(150000, Math.round((Number(b.reward) || 65000) / 1000) * 1000));
        return {
          id: `dn_b_${Date.now()}_${idx}`,
          cat: DN_CAT_MAP[b.cat] ? b.cat : DN_CATEGORIES[idx % 5].id,
          code: String(b.code || `BNT-${Math.floor(100 + Math.random() * 899)}`),
          title: String(b.title || '匿名暗网委托'),
          client: String(b.client || `匿名委托人 #X${Math.floor(10 + Math.random() * 89)}`),
          loc,
          dropoffAlley: dropoff,
          reward,
          desc: String(b.desc || ''),
        };
      });
      dn.bounties = [...keptActive, ...mapped];
      saveDarknetData();
      showDarknetToast(`已刷新 ${mapped.length} 条暗网悬赏委托`);
    } catch (err) {
      console.warn('[AndroidPhone] 暗网悬赏刷新失败，使用本地刷新:', err);
      const dn = ensureDarknetData();
      const ts = Date.now();
      const activeSet = new Set(dn.activeBountyIds);
      const keptActive = dn.bounties.filter(b => activeSet.has(b.id));
      const fallback = [
        {
          id: `dn_b_${ts}_1`, cat: 'adult', code: `BNT-${Math.floor(100 + Math.random() * 899)}`,
          title: '说服会所公关交出高管出入记录并带至暗巷核验',
          client: '匿名委托人 #H52', loc: '樱川站前会所 → 旧城区暗巷', dropoffAlley: true, reward: 108000,
          desc: '某企业公关掌握着几位高管的私密消费清单，需要让其主动交出备份并带往「旧城区暗巷」与接头人核验真伪。',
        },
        {
          id: `dn_b_${ts}_2`, cat: 'pr', code: `BNT-${Math.floor(100 + Math.random() * 899)}`,
          title: '买断竞争品牌负责人的黑料录音',
          client: '匿名委托人 #P19', loc: '樱川商业街 · 咖啡厅包厢', dropoffAlley: false, reward: 74000,
          desc: '一名离职剪辑师手里留有发布会后台争执录音，需要说服其交出原始文件并保证不再外泄。',
        },
      ];
      dn.bounties = [...keptActive, ...fallback, ...dn.bounties.filter(b => !activeSet.has(b.id)).slice(0, 3)];
      saveDarknetData();
      showDarknetToast('副AI未联通，已补充本地悬赏委托');
    } finally {
      state.dnLoading = false;
      render();
    }
  }

  async function acceptDarknetBounty(bountyId) {
    const pf = getProfileDataFromMvu();
    if ((Number(pf.level) || 1) < 3) {
      showDarknetToast('权限不足：催眠术需达到 Lv.3（表里干涉）方可接取暗网高危悬赏！');
      return;
    }
    const dn = ensureDarknetData();
    const b = dn.bounties.find(x => x.id === bountyId);
    if (!b) return;
    if (dn.activeBountyIds.includes(bountyId)) {
      showDarknetToast('你已经接取过这条悬赏啦');
      return;
    }
    if (dn.todayBountyDone >= DN_BOUNTY_DAILY_LIMIT) {
      showDarknetToast(`今日已结算 ${DN_BOUNTY_DAILY_LIMIT} 单暗网悬赏，请推进至次日再接`);
      return;
    }
    dn.activeBountyIds.push(bountyId);
    dn.acceptedFloors[bountyId] = getCurrentChatMessageCount();
    saveDarknetData();
    await mutateMvuPlayer(p => {
      if (!p.进行中任务 || typeof p.进行中任务 !== 'object' || Array.isArray(p.进行中任务)) p.进行中任务 = {};
      p.进行中任务[b.title] = {
        类型: '暗网悬赏',
        地点: b.dropoffAlley ? '旧城区暗巷' : b.loc,
        报酬: `¥${b.reward.toLocaleString()}`,
        进度: '进行中',
        是否完成: false,
      };
    });
    showDarknetToast(`已接取「${b.code}」，同步至进行中任务`);
  }

  async function dropDarknetBounty(bountyId) {
    const dn = ensureDarknetData();
    const b = dn.bounties.find(x => x.id === bountyId);
    if (!b) return;
    dn.activeBountyIds = dn.activeBountyIds.filter(id => id !== bountyId);
    delete dn.acceptedFloors[bountyId];
    saveDarknetData();
    await mutateMvuPlayer(p => {
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[b.title];
      }
    });
    showDarknetToast(`已放弃悬赏「${b.code}」`);
  }

  function writeDarknetBountyToStory(bountyId) {
    const dn = ensureDarknetData();
    const b = dn.bounties.find(x => x.id === bountyId);
    if (!b) return;
    const alleyTip = b.dropoffAlley ? '（如需将目标带到身边交接，目的地定向为「旧城区暗巷」）' : '';
    const text = `执行暗网悬赏【${b.code} · ${b.title}】，前往「${b.loc}」处理委托${alleyTip}。委托内容：${b.desc}`;
    const ok = appendToTavernInput(text);
    showDarknetToast(ok ? '已写入酒馆输入框，直接发送即可展开委托剧情' : '未找到酒馆输入框，请切回聊天页');
  }

  async function settleDarknetBounty(bountyId) {
    const dn = ensureDarknetData();
    const b = dn.bounties.find(x => x.id === bountyId);
    if (!b || !dn.activeBountyIds.includes(bountyId)) return;
    if (dn.todayBountyDone >= DN_BOUNTY_DAILY_LIMIT) {
      showDarknetToast(`今日已达暗网悬赏结算上限（${DN_BOUNTY_DAILY_LIMIT} 单），请推进至次日`);
      return;
    }
    if (!isMvuTaskCompleted(b.title)) {
      showDarknetToast('需先在正文中完成该悬赏，待变量「是否完成」变为 true 后即可结算赏金！');
      return;
    }
    dn.activeBountyIds = dn.activeBountyIds.filter(id => id !== bountyId);
    delete dn.acceptedFloors[bountyId];
    dn.todayBountyDone += 1;
    dn.bounties = dn.bounties.filter(x => x.id !== bountyId);
    saveDarknetData();
    await mutateMvuPlayer(p => {
      p.金钱 = (Number(p.金钱) || 0) + b.reward;
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[b.title];
      }
    });
    showDarknetToast(`悬赏结算完成！匿名转入 +¥${b.reward.toLocaleString()}`);
  }

  function renderDarknet() {
    const dn = ensureDarknetData();
    const pf = getProfileDataFromMvu();
    const susp = Math.max(0, Math.min(100, Number(state.statData?.世界?.公众怀疑度) || 0));
    const activeSet = new Set(dn.activeBountyIds);

    let mainHtml = '';
    if (state.dnTab === 'forum') {
      const posts = dn.posts.filter(p => state.dnForumCat === 'all' || p.cat === state.dnForumCat);
      const postsHtml = posts.length
        ? posts.map(p => {
            const expanded = state.dnExpandedPostId === p.id;
            const heatCls = String(p.heat).includes('爆') || String(p.heat).includes('劲爆') ? 'hot' : (String(p.heat).includes('火') ? 'warm' : '');
            const draft = state.dnReplyDrafts[p.id] || '';
            return `
              <div class="dn-card ${p.isMine ? 'mine' : ''}">
                <div class="dn-card-head">
                  <span class="dn-cat-pill cat-${esc(p.cat)}">${esc(DN_CAT_MAP[p.cat] || '匿名')}</span>
                  <div class="dn-meta-line">
                    <span>${esc(p.author)} · ${esc(p.time)}</span>
                    <span class="dn-heat ${heatCls}">${esc(p.heat)}</span>
                  </div>
                </div>
                <div class="dn-post-title">${esc(p.title)}</div>
                <div class="dn-post-body">${esc(p.body)}</div>
                ${p.isMine ? `
                  <div class="dn-earn-bar">
                    <span>💰 流量分成：<strong>¥${Number(p.payout || 0).toLocaleString()}</strong>（浏览 ${Number(p.views || 0).toLocaleString()}）</span>
                    ${p.claimed
                      ? `<span style="color:#34d399;font-weight:800;">✓ 已入账</span>`
                      : `<button class="dn-btn amber" data-dn-claim-post="${p.id}">领取分成</button>`}
                  </div>
                ` : ''}
                <div class="dn-post-foot">
                  <span>👁 ${Number(p.views || 0).toLocaleString()}</span>
                  <div style="display:flex;gap:6px;">
                    <button class="dn-act-btn ${p.liked ? 'liked' : ''}" data-dn-like-post="${p.id}">${p.liked ? '♥' : '♡'} ${Number(p.likes || 0)}</button>
                    <button class="dn-act-btn" data-dn-toggle-replies="${p.id}">💬 ${(p.replies || []).length}</button>
                  </div>
                </div>
                ${expanded ? `
                  <div class="dn-replies">
                    ${(p.replies || []).length
                      ? p.replies.map(r => `<div class="dn-reply-item"><span class="dn-reply-author">${esc(r.author)}:</span>${esc(r.text)}</div>`).join('')
                      : `<div style="font-size:10.5px;color:#8b949e;margin-bottom:6px;">暂无匿名回帖，抢个沙发？</div>`}
                    <div class="dn-reply-form">
                      <input type="text" id="st-dn-reply-${esc(p.id)}" data-dn-reply-input="${esc(p.id)}" placeholder="发表匿名跟帖..." value="${esc(draft)}" />
                      <button class="dn-btn emerald" data-dn-send-reply="${esc(p.id)}">回帖</button>
                    </div>
                  </div>
                ` : ''}
              </div>`;
          }).join('')
        : `<div class="dn-card" style="text-align:center;color:#8b949e;padding:24px 12px;">该版块暂无帖子，点右上角刷新试试</div>`;

      mainHtml = `
        <div class="dn-toolbar">
          <span class="dn-wallet-pill">¥${Number(pf.yen || 0).toLocaleString()}</span>
          <button class="dn-compose-btn" data-dn-open-compose="1">＋ 发帖赚分成</button>
        </div>
        <div class="dn-chips">
          <button class="dn-chip ${state.dnForumCat === 'all' ? 'active' : ''}" data-dn-forum-cat="all">全部</button>
          ${DN_CATEGORIES.map(c => `<button class="dn-chip ${state.dnForumCat === c.id ? 'active' : ''}" data-dn-forum-cat="${c.id}">${c.label}</button>`).join('')}
        </div>
        ${postsHtml}
      `;
    } else {
      const bounties = dn.bounties.filter(b => {
        if (state.dnBountyView === 'active' && !activeSet.has(b.id)) return false;
        if (state.dnBountyView === 'pool' && state.dnBountyCat !== 'all' && b.cat !== state.dnBountyCat) return false;
        return true;
      });
      const bountiesHtml = bounties.length
        ? bounties.map(b => {
            const isAct = activeSet.has(b.id);
            return `
              <div class="dn-card">
                <div class="dn-card-head">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="dn-cat-pill cat-${esc(b.cat)}">${esc(DN_CAT_MAP[b.cat] || '委托')}</span>
                    <span style="font-size:10px;color:#8b949e;font-family:monospace;">${esc(b.code)}</span>
                  </div>
                  <div class="dn-bounty-pay">¥${Number(b.reward || 0).toLocaleString()}</div>
                </div>
                <div class="dn-post-title">${esc(b.title)}</div>
                <div class="dn-meta-line" style="margin-top:4px;">
                  <span>👤 ${esc(b.client)}</span>
                  <span>📍 ${esc(b.loc)}</span>
                </div>
                ${b.dropoffAlley ? `<div class="dn-alley-tag">🎯 交接点已定向：旧城区暗巷</div>` : ''}
                <div class="dn-post-body">${esc(b.desc)}</div>
                <div class="dn-post-foot">
                  <span style="color:#f59e0b;font-weight:700;">纯现金悬赏 · 匿账结算</span>
                  <div style="display:flex;gap:6px;">
                    ${(() => {
                      if (isAct) {
                        const ready = isMvuTaskCompleted(b.title);
                        return `<button class="dn-btn ghost" data-dn-write-bounty="${b.id}">写入剧情</button>
                         <button class="dn-btn ${ready ? 'emerald' : 'ghost'}" data-dn-settle-bounty="${b.id}">${ready ? '结算赏金' : '待正文完成'}</button>
                         <button class="dn-btn ghost" data-dn-drop-bounty="${b.id}">放弃</button>`;
                      }
                      if ((Number(pf.level) || 1) < 3) {
                        return `<button class="dn-btn ghost" data-dn-accept-bounty="${b.id}" style="opacity:0.72;">🔒 需 Lv.3 接取</button>`;
                      }
                      if (dn.todayBountyDone >= DN_BOUNTY_DAILY_LIMIT) {
                        return `<button class="dn-btn ghost" disabled>今日已达上限(${DN_BOUNTY_DAILY_LIMIT})</button>`;
                      }
                      return `<button class="dn-btn crimson" data-dn-accept-bounty="${b.id}">接取委托</button>`;
                    })()}
                  </div>
                </div>
              </div>`;
          }).join('')
        : `<div class="dn-card" style="text-align:center;color:#8b949e;padding:24px 12px;">${state.dnBountyView === 'active' ? '当前没有追踪中的暗网委托' : '暂无匹配该分类的悬赏，可点击右上角刷新'}</div>`;

      mainHtml = `
        ${(Number(pf.level) || 1) < 3 ? `
          <div class="dn-card" style="border-color:rgba(245,158,11,0.45);background:linear-gradient(135deg,rgba(245,158,11,0.14),rgba(17,24,39,0.85));padding:10px 12px;margin-bottom:8px;">
            <div style="font-size:11.5px;font-weight:800;color:#fbbf24;">🔒 暗网高危悬赏权限锁定（当前 Lv.${pf.level} / 需 Lv.3）</div>
            <div style="font-size:10.5px;color:#cbd5e1;margin-top:3px;line-height:1.45;">悬赏池委托涉及高防备目标当面干涉，需先在「个人档案」突破至 <strong>Lv.3 表里干涉</strong> 方可接单（前期可先逛匿迹论坛或去日结打工）。</div>
          </div>
        ` : ''}
        <div class="dn-susp-card">
          <div class="dn-susp-top">
            <span>⚠️ 樱川公众怀疑度</span>
            <span style="color:${susp >= 60 ? '#f43f5e' : susp >= 30 ? '#f59e0b' : '#34d399'};">${susp}%</span>
          </div>
          <div class="dn-susp-bar"><div class="dn-susp-fill" style="width:${susp}%;"></div></div>
          <div class="dn-susp-hint">接单不涨怀疑度，仅在行动异常被人察觉时上升 · 当前余额 ¥${Number(pf.yen || 0).toLocaleString()}</div>
        </div>
        <div class="dn-subtabs">
          <button class="dn-subtab ${state.dnBountyView === 'pool' ? 'active' : ''}" data-dn-bounty-view="pool">悬赏池 (${dn.bounties.length})</button>
          <button class="dn-subtab ${state.dnBountyView === 'active' ? 'active' : ''}" data-dn-bounty-view="active">追踪中 (${dn.activeBountyIds.length})</button>
        </div>
        ${state.dnBountyView === 'pool' ? `
          <div class="dn-chips">
            <button class="dn-chip bounty ${state.dnBountyCat === 'all' ? 'active' : ''}" data-dn-bounty-cat="all">全部</button>
            ${DN_CATEGORIES.map(c => `<button class="dn-chip bounty ${state.dnBountyCat === c.id ? 'active' : ''}" data-dn-bounty-cat="${c.id}">${c.label}</button>`).join('')}
          </div>
        ` : ''}
        ${bountiesHtml}
      `;
    }

    const composeModalHtml = state.dnComposeOpen ? `
      <div class="dn-modal-mask">
        <div class="dn-modal">
          <div class="dn-modal-head">
            <span>📝 发布匿名暗网帖（赚流量分成）</span>
            <button class="dn-act-btn" data-dn-close-compose="1">✕</button>
          </div>
          <div class="dn-chips" style="margin-bottom:8px;">
            ${DN_CATEGORIES.map(c => `<button class="dn-chip ${state.dnComposeCat === c.id ? 'active' : ''}" data-dn-compose-cat="${c.id}">${c.label}</button>`).join('')}
          </div>
          <input id="st-dn-compose-title" type="text" placeholder="输入劲爆标题..." value="${esc(state.dnComposeTitle || '')}" />
          <textarea id="st-dn-compose-body" placeholder="写下你想爆料的吃瓜内容（越劲爆浏览量与分成越高）...">${esc(state.dnComposeBody || '')}</textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button class="dn-btn ghost" data-dn-close-compose="1">取消</button>
            <button class="dn-btn emerald" data-dn-submit-post="1" ${state.dnLoading ? 'disabled' : ''}>${state.dnLoading ? '结算中...' : '匿名发布并评估分成'}</button>
          </div>
        </div>
      </div>
    ` : '';

    return `
      <div class="dn-app">
        <div class="dn-topbar">
          <button class="dn-back" data-open-app="home" title="返回桌面">${ICONS.back}</button>
          <div class="dn-title-wrap">
            <div class="dn-title"><span class="dn-dot"></span>暗网 · ${state.dnTab === 'forum' ? '匿迹论坛' : '悬赏委托'}</div>
            <div class="dn-sub">tor://sakuragawa.onion · AES-256</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button class="dn-icon-btn" data-dn-open-prompt="1" title="暗网生成提示词设置" style="padding:5px 8px;">⚙</button>
            <button class="dn-icon-btn" ${state.dnTab === 'forum' ? 'data-dn-refresh-forum="1"' : 'data-dn-refresh-bounty="1"'} ${state.dnLoading ? 'disabled' : ''}>
              ${state.dnLoading ? '同步中...' : '↻ 刷新'}
            </button>
          </div>
        </div>
        <div class="dn-scroll">
          ${mainHtml}
        </div>
        <div class="dn-bottom-nav">
          <button class="dn-nav-btn ${state.dnTab === 'forum' ? 'active' : ''}" data-dn-tab="forum">🕶 暗网论坛</button>
          <button class="dn-nav-btn bounty ${state.dnTab === 'bounty' ? 'active' : ''}" data-dn-tab="bounty">🎯 暗网悬赏 (${dn.activeBountyIds.length})</button>
        </div>
        ${composeModalHtml}
        ${state.dnPromptOpen ? `
          <div class="dn-modal-mask">
            <div class="dn-modal" style="max-height:82%;overflow-y:auto;">
              <div class="dn-modal-head">
                <span>⚙ 暗网副AI 提示词设置</span>
                <button class="dn-act-btn" data-dn-close-prompt="1">✕</button>
              </div>
              <div style="font-size:11px;color:#8b949e;margin-bottom:6px;">可自由定制暗网帖子与悬赏的生成风格、尺度和规则，修改后自动保存。</div>
              <div style="font-size:11.5px;font-weight:700;color:#e6edf3;margin-bottom:4px;">🕶 暗网论坛帖子提示词</div>
              <textarea id="st-dn-forum-prompt" style="min-height:110px;font-size:11px;line-height:1.45;">${esc(dn.forumPrompt || DN_DEFAULT_FORUM_PROMPT)}</textarea>
              <div style="font-size:11.5px;font-weight:700;color:#e6edf3;margin:4px 0;">🎯 暗网悬赏委托提示词</div>
              <textarea id="st-dn-bounty-prompt" style="min-height:110px;font-size:11px;line-height:1.45;">${esc(dn.bountyPrompt || DN_DEFAULT_BOUNTY_PROMPT)}</textarea>
              <div style="display:flex;justify-content:space-between;gap:8px;margin-top:4px;">
                <button class="dn-btn ghost" data-dn-reset-prompt="1">恢复默认</button>
                <button class="dn-btn emerald" data-dn-close-prompt="1">保存并关闭</button>
              </div>
            </div>
          </div>` : ''}
        ${state.dnToast ? `<div class="dn-toast">${esc(state.dnToast)}</div>` : ''}
      </div>
    `;
  }


  // =========================================================
  // 星穹祈愿 App（原神风单一卡池 · 50抽保底 · 1%基础5★ · 自动分解 · 副AI原创技能书）
  // =========================================================
  const WISH_BANNER_IMG = 'data:image/jpeg;base64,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';
  const WISH_COST_1 = 160;
  const WISH_COST_10 = 1600;
  const WISH_PITY5_HARD = 50;
  const WISH_PITY5_SOFT = 38;
  const WISH_PITY4_HARD = 10;
  const WISH_SALVAGE_MAP = { 3: 30, 4: 80 };

  const WISH_DEFAULT_AI_PROMPT = [
    '你是《催眠游戏》小手机「星穹祈愿」系统的创意奖池锻造副AI。',
    '请为现代校园都市催眠题材一次性构思 6 件全新、实用且好在正文里演出的奖品：2本 5★ 传说催眠技能书 + 2本 4★ 史诗催眠技能书 + 2件 4★ 趣味情趣道具。',
    '【游戏化设定与去学术化】',
    '1. 本作的催眠是偏二次元 / Galgame 游戏化的技能设定（类似点一下技能就能触发的效果），少用或不用学术化、医学化、心理学专业词汇（严禁出现：神经末梢、皮层抑制、突触、潜意识阈值、条件反射机制、多巴胺分泌、神经投射等），用玩家一眼就能看懂的通俗游戏技能口吻来写。',
    '【命名铁律（最重要）】',
    '2. 技能名必须简短直白、一看就懂玩法，控制在 3~6 个汉字（如：常识修改、羞耻感消除、存在感透明化、全身敏感化、声控开关、记忆删改、认知替换、女仆服从模式、痛觉转快感、局部时停）。',
    '3. 严禁出现拗口的中二科幻/玄幻堆砌词和八字成语拼接（禁止使用：触媒、逆流、倒灌、虚空、双簧、拼图、移花接木、绝对沉醉、灵魂共鸣、领域展开等）。',
    '【技能书与情趣道具要求】',
    '4. 4★ 技能书（type:"book", rarity:4）：实用有趣、好在日常里切入的单体技巧、感官调整、羞耻/服从暗示、角色扮演或小范围认知扭曲。',
    '5. 5★ 技能书（type:"book", rarity:5）：高自由度核心玩法（如大范围常识改写、深层身份覆盖、强力条件触发器、局部时停等）。',
    '6. 4★ 趣味情趣道具（type:"adult", rarity:4）：各种好玩、有创意的成人亲密玩具、穿戴配饰、手机遥控装置、反差感道具（不加「技能书：」前缀），写清具体外形、功能与互动玩法，方便主角在剧情里直接拿出来用或送给角色。',
    '7. 严禁生成主角已掌握技能、主角背包已有物品、以及下方排除清单里的同名或换皮重复项；严禁血腥暴力、猎奇致残或 18G 内容，聚焦涩气、支配感、反差感与可玩性。',
    '8. 每条描述用 25~50 字大白话，直接说清「怎么用/怎么触发 + 目标会有什么具体反应」，少写空泛抒情。',
    '【输出格式】严格只输出合法 JSON 数组（共 6 项），不要多余解释：',
    '[{"type":"book","name":"技能书：XXX","shortName":"XXX","rarity":5,"skill":"XXX","desc":"25-50字直白游戏化玩法描述"},{"type":"adult","name":"道具名称","shortName":"简短名","rarity":4,"desc":"25-50字道具外形与好玩互动玩法描述"}]',
  ].join('\n');

  const WISH_BASE_ITEMS = {
    '技能书：时间静止错觉': { name: '技能书：时间静止错觉', shortName: '时间静止错觉', rarity: 5, cat: 'book', catLabel: '5阶传说技能书', skill: '时间静止错觉', desc: '传说级群体认知干涉：令范围内目标的主观时间感短暂凝固并忽略过程记忆。' },
    '技能书：绝对支配领域': { name: '技能书：绝对支配领域', shortName: '绝对支配领域', rarity: 5, cat: 'book', catLabel: '5阶传说技能书', skill: '绝对支配领域', desc: '传说级高阶支配：一键覆写深层记忆与情感依恋，无视常规心理防线。' },
    '技能书：常识置换·全城剧本': { name: '技能书：常识置换·全城剧本', shortName: '常识置换剧本', rarity: 5, cat: 'book', catLabel: '5阶传说技能书', skill: '常识置换·全城剧本', desc: '高阶规则改写：为局部场景植入荒诞却“理所当然”的新常识，令所有身处其中的目标自然配合演出。' },
    '技能书：宠物化暗示': { name: '技能书：宠物化暗示', shortName: '宠物化暗示', rarity: 4, cat: 'book', catLabel: '4阶史诗技能书', skill: '宠物化暗示', desc: '专属玩法技能书：赋予目标乖巧粘人的宠物认知模式，在安全范围内顺从指令。' },
    '技能书：常识微调': { name: '技能书：常识微调', shortName: '常识微调', rarity: 4, cat: 'book', catLabel: '4阶史诗技能书', skill: '常识微调', desc: '改写局部校园日常常识认知，使目标将异常指令视为再普通不过的规矩。' },
    '技能书：羞耻感反转滤镜': { name: '技能书：羞耻感反转滤镜', shortName: '羞耻感反转', rarity: 4, cat: 'book', catLabel: '4阶史诗技能书', skill: '羞耻感反转滤镜', desc: '将目标的害羞与抗拒情绪转化为期待与愉悦，越是大胆的指令反而越容易脸红顺从。' },
    '丝绸缎面眼罩': { name: '丝绸缎面眼罩', shortName: '丝绸眼罩', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '柔软遮光的酒红色真丝眼罩，剥夺视觉以成倍放大听觉与触觉敏感度，配合低语诱导事半功倍。' },
    '精致铃铛颈环': { name: '精致铃铛颈环', shortName: '铃铛颈环', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '细腻小牛皮搭配清脆镀银小铃铛的专属项圈，与「宠物化暗示」或角色扮演玩法绝配。' },
    '遥控震动跳蛋': { name: '遥控震动跳蛋', shortName: '遥控跳蛋', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '静音防水且支持手机多档遥控的微型亲密玩具，适合私下调教或心跳加速的秘密约会。' },
    '蕾丝束缚丝带': { name: '蕾丝束缚丝带', shortName: '蕾丝束缚带', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '亲肤柔滑的宽幅蕾丝缎带，温柔固定手腕而不留勒痕，为亲密互动增添支配仪式感。' },
    '温感按摩精油': { name: '温感按摩精油', shortName: '温感精油', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '带着淡淡樱花与白麝香的微热精油，轻柔推拿即可迅速瓦解紧绷防备、放大感官反馈。' },
    '可调式毛绒猫尾插件': { name: '可调式毛绒猫尾插件', shortName: '毛绒猫尾', rarity: 4, cat: 'adult', catLabel: '4★ 亲密情趣道具', desc: '蓬松柔软的仿真猫尾配饰与配套猫耳发箍，轻松解锁害羞又乖巧的专属亲密互动。' },
    '零花钱红包（¥1,500）': { name: '零花钱红包（¥1,500）', shortName: '¥1,500 红包', rarity: 3, cat: 'cash', catLabel: '3★ 小额现金', yen: 1500, desc: '一封鼓鼓囊囊的小额现金红包，未分解时直接入账 主角.金钱 +¥1,500。' },
    '幸运现金袋（¥3,000）': { name: '幸运现金袋（¥3,000）', shortName: '¥3,000 现金', rarity: 3, cat: 'cash', catLabel: '3★ 小额现金', yen: 3000, desc: '意外掉落的整洁纸币袋，未分解时直接入账 主角.金钱 +¥3,000。' },
    '意外横财（¥5,000）': { name: '意外横财（¥5,000）', shortName: '¥5,000 横财', rarity: 3, cat: 'cash', catLabel: '3★ 小额现金', yen: 5000, desc: '运气爆棚的小额横财！未分解时直接入账 主角.金钱 +¥5,000。' },
    '樱花红豆面包': { name: '樱花红豆面包', shortName: '红豆面包', rarity: 3, cat: 'food', catLabel: '3★ 美食', desc: '刚出炉的松软红豆面包，带着淡淡盐渍樱花香，自己享用或放学分给女生都很合适。' },
    '豪华海鲜便当': { name: '豪华海鲜便当', shortName: '海鲜便当', rarity: 3, cat: 'food', catLabel: '3★ 美食', desc: '樱川大商超限量供应的丰盛海鲜便当，天台午休拿出来绝对能吸引目光。' },
    '草莓奶油圣代': { name: '草莓奶油圣代', shortName: '草莓圣代', rarity: 3, cat: 'food', catLabel: '3★ 美食', desc: '层层叠叠的新鲜草莓与绵密香草冰淇淋，甜品控几乎无法抗拒。' },
    '手冲蓝山咖啡': { name: '手冲蓝山咖啡', shortName: '蓝山咖啡', rarity: 3, cat: 'food', catLabel: '3★ 美食', desc: '香气醇厚的精品手冲咖啡，提神醒脑，适合送给忙碌的学生会或职场前辈。' },
    '樱川限定香氛': { name: '樱川限定香氛', shortName: '限定香氛', rarity: 3, cat: 'gift', catLabel: '3★ 赠礼', desc: '清甜优雅的樱花白茶淡香水，约会时作为礼物送出可显著拉近好感。' },
    '丝绒蝴蝶结发饰': { name: '丝绒蝴蝶结发饰', shortName: '蝴蝶结发饰', rarity: 3, cat: 'gift', catLabel: '3★ 赠礼', desc: '精致复古的酒红丝绒发带，亲手帮对方系上时氛围感拉满。' },
    '手作永生花束': { name: '手作永生花束', shortName: '永生花束', rarity: 3, cat: 'gift', catLabel: '3★ 赠礼', desc: '晴空花店定制的小巧永生玫瑰花束，放在房间床头能保存很久。' },
    '精致银质手链': { name: '精致银质手链', shortName: '银质手链', rarity: 3, cat: 'gift', catLabel: '3★ 赠礼', desc: '缀着细小星芒吊坠的 925 银链，简约百搭又不失暧昧心意。' },
  };

  let wishAudioCtx = null;
  let wishMeteorRaf = null;

  function ensureWishData() {
    if (!state.wishData || typeof state.wishData !== 'object') {
      state.wishData = {
        pity5: 0,
        pity4: 0,
        autoSalvage: 'off',
        keepNewBooks: true,
        aiPriority: true,
        soundOn: true,
        aiPrompt: WISH_DEFAULT_AI_PROMPT,
        aiBooks: [],
        history: [],
      };
    }
    const d = state.wishData;
    if (!Array.isArray(d.aiBooks)) d.aiBooks = [];
    if (!Array.isArray(d.history)) d.history = [];
    if (!['off', '3', '4'].includes(d.autoSalvage)) d.autoSalvage = 'off';
    if (typeof d.aiPrompt !== 'string' || !d.aiPrompt.trim()) d.aiPrompt = WISH_DEFAULT_AI_PROMPT;
    return d;
  }

  function saveWishData() {
    saveJSON(STORAGE_KEY_WISH_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), ensureWishData());
    syncPhoneToChatMetadata();
  }

  function syncWishAiBooksToCatalog() {
    const d = ensureWishData();
    Object.values(WISH_BASE_ITEMS).forEach((it) => {
      if (it.skill && !PF_SKILL_CATALOG[it.skill]) {
        PF_SKILL_CATALOG[it.skill] = { tier: it.rarity, desc: it.desc };
      }
    });
    d.aiBooks.forEach((b) => {
      if (b && b.skill && (!PF_SKILL_CATALOG[b.skill] || PF_SKILL_CATALOG[b.skill].isAiForged)) {
        PF_SKILL_CATALOG[b.skill] = { tier: Math.max(4, Math.min(5, Number(b.rarity) || 4)), desc: b.desc || '', isAiForged: true };
      }
    });
  }
  syncWishAiBooksToCatalog();

  function showWishToast(msg) {
    state.wishToast = String(msg || '');
    if (state.wishToastTimer) clearTimeout(state.wishToastTimer);
    render();
    state.wishToastTimer = setTimeout(() => {
      state.wishToast = '';
      if (state.activeApp === 'wish') render();
    }, 2600);
  }

  function getWishAllItemsMap() {
    const d = ensureWishData();
    const map = Object.assign({}, WISH_BASE_ITEMS);
    d.aiBooks.forEach((b) => { if (b && b.name) map[b.name] = b; });
    return map;
  }

  function getWishPools() {
    const all = Object.values(getWishAllItemsMap());
    return {
      r5: all.filter(x => x.rarity === 5),
      r4Books: all.filter(x => x.rarity === 4 && x.cat === 'book'),
      r4Adult: all.filter(x => x.rarity === 4 && x.cat === 'adult'),
      r3: all.filter(x => x.rarity === 3),
    };
  }

  function wishItemSvg(cat) {
    if (cat === 'book') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>';
    if (cat === 'adult') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    if (cat === 'cash') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>';
    if (cat === 'food') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/></svg>';
  }

  function playWishChime(maxRarity) {
    const d = ensureWishData();
    if (!d.soundOn) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!wishAudioCtx) wishAudioCtx = new Ctx();
      if (wishAudioCtx.state === 'suspended') wishAudioCtx.resume();
      const now = wishAudioCtx.currentTime;
      const notes = maxRarity === 5 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : maxRarity === 4 ? [440, 554.37, 659.25, 880] : [392, 493.88, 587.33];
      notes.forEach((freq, i) => {
        const osc = wishAudioCtx.createOscillator();
        const gain = wishAudioCtx.createGain();
        osc.type = maxRarity === 5 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.1);
        gain.gain.setValueAtTime(0.001, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.1 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.6);
        osc.connect(gain);
        gain.connect(wishAudioCtx.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.65);
      });
    } catch {}
  }

  async function triggerWishPull(count) {
    if (state.wishPulling || state.wishOverlay === 'meteor') return;
    state.wishPulling = true;
    const d = ensureWishData();
    const cost = count === 10 ? WISH_COST_10 : WISH_COST_1;
    const pf = getProfileDataFromMvu();
    if (pf.tokens < cost) {
      state.wishPulling = false;
      state.wishSheet = 'exchange';
      showWishToast(`系统代币不足（需 ✦${cost.toLocaleString()}），可用日元直接兑换！`);
      return;
    }

    const pools = getWishPools();
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const existingBagNames = new Set((pf.bagItems || []).map(x => x.name));
    const results = [];
    let totalSalvaged = 0;
    let totalCashYen = 0;
    const itemsToAdd = [];

    for (let i = 0; i < count; i++) {
      d.pity5 = (d.pity5 || 0) + 1;
      d.pity4 = (d.pity4 || 0) + 1;

      let rate5 = 0.01;
      if (d.pity5 >= WISH_PITY5_SOFT) rate5 = Math.min(1, 0.01 + (d.pity5 - (WISH_PITY5_SOFT - 1)) * 0.08);
      if (d.pity5 >= WISH_PITY5_HARD) rate5 = 1;

      let rate4 = 0.06;
      if (d.pity4 >= 9) rate4 = 0.56;
      if (d.pity4 >= WISH_PITY4_HARD) rate4 = 1;

      const r = Math.random();
      let meta = null;
      if (r < rate5) {
        d.pity5 = 0; d.pity4 = 0;
        const ai5 = pools.r5.filter(x => x.aiGenerated);
        meta = (d.aiPriority && ai5.length && Math.random() < 0.65) ? pick(ai5) : pick(pools.r5);
      } else if (r < rate5 + rate4) {
        d.pity4 = 0;
        if (Math.random() < 0.5) {
          const ai4 = pools.r4Books.filter(x => x.aiGenerated);
          meta = (d.aiPriority && ai4.length && Math.random() < 0.65) ? pick(ai4) : pick(pools.r4Books);
        } else {
          const ai4Adult = pools.r4Adult.filter(x => x.aiGenerated);
          meta = (d.aiPriority && ai4Adult.length && Math.random() < 0.65) ? pick(ai4Adult) : pick(pools.r4Adult);
        }
      } else {
        meta = pick(pools.r3);
      }

      const isNew = !existingBagNames.has(meta.name);
      const limit = d.autoSalvage === '4' ? 4 : d.autoSalvage === '3' ? 3 : 0;
      const protectNewBook = d.keepNewBooks && isNew && meta.cat === 'book';
      let salvagedTokens = 0;

      if (limit > 0 && meta.rarity <= limit && !protectNewBook) {
        salvagedTokens = WISH_SALVAGE_MAP[meta.rarity] || 30;
        totalSalvaged += salvagedTokens;
      } else if (meta.cat === 'cash' && meta.yen > 0) {
        totalCashYen += meta.yen;
      } else {
        existingBagNames.add(meta.name);
        itemsToAdd.push(meta);
      }

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      d.history.unshift({
        time: timeStr,
        name: meta.name,
        rarity: meta.rarity,
        salvaged: salvagedTokens,
        cashYen: (!salvagedTokens && meta.cat === 'cash') ? meta.yen : 0,
      });
      if (d.history.length > 120) d.history.length = 120;
      results.push(Object.assign({ isNew, salvagedTokens }, meta));
    }

    await mutateMvuPlayer((p) => {
      p.系统代币 = Math.max(0, Number(p.系统代币 || 0) - cost + totalSalvaged);
      if (totalCashYen > 0) p.金钱 = Math.max(0, Number(p.金钱 || 0) + totalCashYen);
      if (itemsToAdd.length) {
        if (!p.背包 || typeof p.背包 !== 'object' || Array.isArray(p.背包)) p.背包 = {};
        itemsToAdd.forEach((it) => {
          const cur = p.背包[it.name];
          if (typeof cur === 'number') {
            p.背包[it.name] = { 数量: cur + 1, 稀有度: it.rarity, 描述: it.desc };
          } else if (cur && typeof cur === 'object') {
            cur.数量 = Number(cur.数量 ?? cur.qty ?? 1) + 1;
            if (!cur.稀有度) cur.稀有度 = it.rarity;
            if (!cur.描述) cur.描述 = it.desc;
          } else {
            p.背包[it.name] = { 数量: 1, 稀有度: it.rarity, 描述: it.desc };
          }
          if (it.skill) p.背包[it.name].技能 = it.skill;
          if (it.aiGenerated) p.背包[it.name].来源 = '副AI原创';
        });
      }
    });

    saveWishData();
    state.wishPendingResults = results;
    state.wishMaxRarity = results.reduce((acc, x) => Math.max(acc, x.rarity), 3);
    state.wishMeteorStartAt = performance.now();
    state.wishOverlay = 'meteor';
    state.wishPulling = false;
    playWishChime(state.wishMaxRarity);
    render();
  }

  function startWishMeteorCanvas() {
    if (wishMeteorRaf) { cancelAnimationFrame(wishMeteorRaf); wishMeteorRaf = null; }
    const canvas = $id('st-wish-meteor-cv');
    if (!canvas || state.activeApp !== 'wish' || state.wishOverlay !== 'meteor') return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const W = Math.max(280, rect.width || 340);
    const H = Math.max(460, rect.height || 580);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const maxR = state.wishMaxRarity || 3;
    const pal = maxR === 5
      ? { core: '#fffdf2', mid: '#ffcf5c', glow: 'rgba(255,196,54,0.88)', flash: 'rgba(255,224,130,' }
      : maxR === 4
      ? { core: '#faf5ff', mid: '#c084fc', glow: 'rgba(180,122,255,0.86)', flash: 'rgba(210,170,255,' }
      : { core: '#f0f9ff', mid: '#60a5fa', glow: 'rgba(91,180,255,0.82)', flash: 'rgba(154,212,255,' };

    const stars = Array.from({ length: 55 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 + 0.4, a: Math.random() * 0.7 + 0.3 }));
    const sparks = [];
    const t0 = state.wishMeteorStartAt || performance.now();
    const dur = 1550;

    function step(now) {
      if (state.activeApp !== 'wish' || state.wishOverlay !== 'meteor') return;
      const t = Math.min(1, (now - t0) / dur);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#070c1f');
      sky.addColorStop(0.6, '#131d42');
      sky.addColorStop(1, '#1d2754');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      stars.forEach(s => {
        ctx.fillStyle = `rgba(255,250,235,${s.a * (0.65 + 0.35 * Math.sin(now * 0.005 + s.x))})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });

      if (t < 0.72) {
        const mt = t / 0.72;
        const ease = mt * mt * (3 - 2 * mt);
        const mx = W * 0.88 - ease * (W * 0.42);
        const my = H * 0.08 + ease * (H * 0.44);
        for (let k = 0; k < 2; k++) {
          sparks.push({ x: mx + (Math.random() - 0.5) * 12, y: my + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.2) * 1.4, vy: (Math.random() - 0.8) * 1.4, life: 1, sz: Math.random() * 2.5 + 1 });
        }
        const grad = ctx.createLinearGradient(mx, my, mx + 110, my - 105);
        grad.addColorStop(0, pal.core); grad.addColorStop(0.3, pal.mid); grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grad; ctx.lineWidth = maxR === 5 ? 10 : 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 110, my - 105); ctx.stroke();
        ctx.save(); ctx.shadowBlur = maxR === 5 ? 32 : 20; ctx.shadowColor = pal.glow;
        ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(mx, my, maxR === 5 ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx; sp.y += sp.vy; sp.life -= 0.03;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = pal.mid; ctx.globalAlpha = sp.life;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.sz * sp.life, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }

      if (t >= 0.65) {
        const bt = (t - 0.65) / 0.35;
        ctx.strokeStyle = `${pal.flash}${(1 - bt) * 0.9})`; ctx.lineWidth = 4 * (1 - bt) + 1;
        ctx.beginPath(); ctx.arc(W * 0.46, H * 0.52, bt * Math.max(W, H) * 0.85, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `${pal.flash}${Math.sin(bt * Math.PI) * 0.82})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (t < 1) {
        wishMeteorRaf = requestAnimationFrame(step);
      } else {
        wishMeteorRaf = null;
        state.wishOverlay = 'result';
        render();
      }
    }
    wishMeteorRaf = requestAnimationFrame(step);
  }

  async function forgeWishAiSkillBooks() {
    if (state.wishAiLoading) return;
    const d = ensureWishData();
    state.wishAiLoading = true;
    render();
    try {
      const pf = getProfileDataFromMvu();
      const normKey = s => String(s || '')
        .replace(/^技能书[：:\s]*/, '')
        .replace(/[·・\-—_\s【】\[\]（）()《》<>「」『』.,，。:：!！?？]/g, '')
        .toLowerCase();

      // 1. 收集主角已学技能（含效果摘要）
      const learnedSkills = (pf.skills || []).filter(s => s && s.name);
      const learnedLines = learnedSkills.length
        ? learnedSkills.map(s => `- ${s.name}${s.desc ? `（${String(s.desc).slice(0, 36)}）` : ''}`).join('\n')
        : '（暂无已学技能）';

      // 2. 收集主角背包里已持有的全部物品（含技能书、情趣道具、饰品等）
      const allBagNames = (pf.bagItems || [])
        .map(it => String(it?.name || '').trim())
        .filter(Boolean);
      const bagCleanNames = allBagNames
        .map(n => n.replace(/^技能书[：:\s]*/, '').trim())
        .filter(Boolean);

      // 3. 收集系统基础技能目录与奖池已有全部技能书 & 4★情趣道具
      const catalogNames = Object.keys(PF_SKILL_CATALOG || {});
      const poolAll = Object.values(getWishAllItemsMap());
      const poolBooks = poolAll
        .filter(it => it && (it.cat === 'book' || String(it.name || '').startsWith('技能书：')))
        .map(it => it.skill || String(it.name || '').replace(/^技能书[：:\s]*/, '').trim())
        .filter(Boolean);
      const poolAdults = poolAll
        .filter(it => it && it.cat === 'adult')
        .map(it => String(it.name || '').trim())
        .filter(Boolean);

      const allForbiddenNames = Array.from(new Set([
        ...learnedSkills.map(s => s.name),
        ...allBagNames,
        ...bagCleanNames,
        ...catalogNames,
        ...poolBooks,
        ...poolAdults,
        ...d.aiBooks.map(b => b.skill || String(b.name || '').replace(/^技能书[：:\s]*/, '').trim()),
        ...d.aiBooks.map(b => String(b.name || '').trim()),
      ].filter(Boolean)));

      const forbiddenKeySet = new Set(allForbiddenNames.map(normKey).filter(Boolean));

      const systemPrompt = d.aiPrompt || WISH_DEFAULT_AI_PROMPT;
      const userPrompt = [
        `【主角当前状态】催眠术 Lv.${pf.level}（经验 ${pf.exp}）`,
        `【主角已掌握的催眠技能（严禁重复或换皮撞车）】：\n${learnedLines}`,
        `【主角背包里已持有的全部物品/道具（严禁重复生成）】：\n${allBagNames.length ? allBagNames.join('、') : '（背包暂无物品）'}`,
        `【奖池已有技能书与 4★ 情趣道具（严禁同名或近似重复）】：\n技能书：${Array.from(new Set([...catalogNames, ...poolBooks])).join('、') || '无'}\n情趣道具：${poolAdults.join('、') || '无'}`,
        '请严格避开以上全部已有技能、背包物品和奖池道具，构思 6 件全新奖品（2本 5★ 传说催眠技能书 + 2本 4★ 史诗催眠技能书 + 2件 4★ 趣味情趣道具）。严格只输出 JSON 数组。',
      ].join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'quest');
      const parsed = tryParseJsonSafe(res);
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : (Array.isArray(parsed?.books) ? parsed.books : (Array.isArray(parsed?.skills) ? parsed.skills : [])));
      if (!arr.length) throw new Error('副AI未返回有效奖品 JSON 数组');

      let addedBooks = 0;
      let addedAdults = 0;
      let skippedDup = 0;
      arr.slice(0, 8).forEach((raw) => {
        if (!raw || typeof raw !== 'object') return;
        const rawType = String(raw.type || raw.cat || raw.类型 || '').toLowerCase();
        const isAdult = rawType === 'adult' || rawType === 'prop' || rawType === 'toy' || rawType.includes('道具') || rawType.includes('情趣') || (!raw.skill && !String(raw.name || '').startsWith('技能书') && rawType !== 'book' && Number(raw.rarity ?? raw.稀有度) === 4);

        if (isAdult) {
          const nm = String(raw.name || raw.名称 || '').replace(/^技能书[：:\s]*/, '').trim();
          if (!nm) return;
          const key = normKey(nm);
          if (!key || forbiddenKeySet.has(key)) {
            skippedDup += 1;
            return;
          }
          forbiddenKeySet.add(key);
          const shortName = String(raw.shortName || nm).slice(0, 10);
          const desc = String(raw.desc || raw.描述 || '副AI原创 4★ 趣味情趣道具，可在剧情中拿出与角色互动。').trim();
          d.aiBooks.unshift({
            name: nm,
            shortName,
            rarity: 4,
            cat: 'adult',
            catLabel: '4★ 情趣道具 · AI原创',
            aiGenerated: true,
            desc,
          });
          addedAdults += 1;
          return;
        }

        let nm = String(raw.name || raw.名称 || '').trim();
        let sk = String(raw.skill || raw.技能 || '').trim();
        if (!nm && sk) nm = `技能书：${sk}`;
        if (!nm) return;
        if (!nm.startsWith('技能书：')) nm = `技能书：${nm.replace(/^技能书[：:\s]*/, '')}`;
        if (!sk) sk = nm.replace(/^技能书[：:\s]*/, '').trim();
        const key = normKey(sk);
        if (!key || forbiddenKeySet.has(key)) {
          skippedDup += 1;
          return;
        }
        forbiddenKeySet.add(key);
        const rarity = Number(raw.rarity ?? raw.稀有度) === 5 ? 5 : 4;
        const shortName = String(raw.shortName || sk).slice(0, 10);
        const desc = String(raw.desc || raw.描述 || '副AI原创催眠技能书，在剧情中释放可触发独特效果。').trim();
        d.aiBooks.unshift({
          name: nm,
          shortName,
          rarity,
          cat: 'book',
          catLabel: rarity === 5 ? '5阶传说 · AI原创' : '4阶史诗 · AI原创',
          skill: sk,
          aiGenerated: true,
          desc,
        });
        addedBooks += 1;
      });
      const added = addedBooks + addedAdults;
      if (d.aiBooks.length > 50) d.aiBooks.length = 50;
      syncWishAiBooksToCatalog();
      saveWishData();
      showWishToast(
        added > 0
          ? `副AI已锻造 ${added} 件新品（${addedBooks}本技能书 + ${addedAdults}件情趣道具）${skippedDup > 0 ? `，过滤 ${skippedDup} 件重复` : ''}！`
          : '生成的奖品均与主角已有技能/背包/奖池重复，已自动过滤，请再试一次'
      );
    } catch (err) {
      showWishToast(`副AI锻造失败：${err?.message || '请先在设置中配置副API'}`);
    } finally {
      state.wishAiLoading = false;
      render();
    }
  }

  function renderWish() {
    const d = ensureWishData();
    const pf = getProfileDataFromMvu();
    const pools = getWishPools();
    const ai5 = pools.r5.filter(x => x.aiGenerated);
    const top5 = ai5.concat(pools.r5.filter(x => !x.aiGenerated)).slice(0, 2);
    const previewItems = [top5[0], top5[1], pools.r4Books[0], pools.r4Adult[0]].filter(Boolean);
    const totalBagQty = (pf.bagItems || []).reduce((s, x) => s + (x.qty || 1), 0);
    const pct5 = Math.min(100, Math.round(((d.pity5 || 0) / WISH_PITY5_HARD) * 100));
    const salvageStatusMap = { off: '全部入包', '3': '3★ 自动换代币', '4': '≤4★ 自动换代币' };

    let overlayHtml = '';
    if (state.wishOverlay === 'meteor') {
      overlayHtml = `
        <div class="wish-overlay" data-wish-skip="1" style="cursor:pointer;">
          <canvas id="st-wish-meteor-cv" style="width:100%;height:100%;display:block;pointer-events:none;"></canvas>
          <button class="wish-skip-btn" data-wish-skip="1">点击任意处跳过 ⏭</button>
        </div>`;
    } else if (state.wishOverlay === 'result') {
      const resList = state.wishPendingResults || [];
      if (resList.length === 1) {
        const it = resList[0];
        const rCls = `r${it.rarity}`;
        const syncText = it.salvagedTokens > 0
          ? `♻ 已自动分解：返还 +✦${it.salvagedTokens} 系统代币`
          : (it.cat === 'cash' && it.yen > 0)
          ? `💴 现金直入：主角.金钱 +¥${Number(it.yen).toLocaleString()}`
          : '✓ 已自动同步写入 主角.背包';
        overlayHtml = `
          <div class="wish-overlay">
            <div class="wish-single-res">
              <div class="wish-emblem ${rCls}">${wishItemSvg(it.cat)}</div>
              <div style="font-size:15px;letter-spacing:3px;color:${it.rarity === 5 ? '#ffd666' : it.rarity === 4 ? '#cfa6ff' : '#7ec8ff'};margin-bottom:4px;">${'★'.repeat(it.rarity)}</div>
              <div style="font-size:17px;font-weight:800;color:#fffaf0;margin-bottom:4px;">${esc(it.name)}</div>
              <div style="font-size:10.5px;color:#e6c989;margin-bottom:10px;">${esc(it.catLabel)}</div>
              <div style="font-size:11.5px;line-height:1.55;color:rgba(244,239,228,0.88);background:rgba(255,255,255,0.06);padding:9px 11px;border-radius:11px;margin-bottom:14px;">${esc(it.desc)}</div>
              <div style="font-size:10.5px;padding:4px 10px;border-radius:999px;margin-bottom:16px;background:${it.salvagedTokens ? 'rgba(245,158,11,0.18)' : 'rgba(16,185,129,0.16)'};color:${it.salvagedTokens ? '#fde68a' : '#7ee8c4'};border:1px solid ${it.salvagedTokens ? 'rgba(245,158,11,0.4)' : 'rgba(16,185,129,0.35)'};">${syncText}</div>
              <div class="wish-res-acts">
                <button class="wish-res-btn sec" data-wish-close-res="1">确认收下</button>
                <button class="wish-res-btn pri" data-wish-pull="1">再抽 1 次 (✦160)</button>
              </div>
            </div>
          </div>`;
      } else {
        const sorted = resList.slice().sort((a, b) => b.rarity - a.rarity);
        const c5 = sorted.filter(x => x.rarity === 5).length;
        const c4 = sorted.filter(x => x.rarity === 4).length;
        const totalSal = sorted.reduce((s, x) => s + (x.salvagedTokens || 0), 0);
        const totalCash = sorted.reduce((s, x) => s + (!x.salvagedTokens && x.cat === 'cash' ? (x.yen || 0) : 0), 0);
        const parts = [];
        if (totalSal > 0) parts.push(`♻ 分解返还 +✦${totalSal}`);
        if (totalCash > 0) parts.push(`💴 现金 +¥${totalCash.toLocaleString()}`);
        if (!parts.length) parts.push('✓ 全部已写入 主角.背包');
        overlayHtml = `
          <div class="wish-overlay">
            <div class="wish-ten-wrap">
              <div style="text-align:center;margin-bottom:8px;">
                <div style="font-size:15px;font-weight:800;color:#ffd978;">祈愿十连结果</div>
                <div style="font-size:10.5px;color:rgba(244,239,228,0.78);margin-top:2px;">${c5 > 0 ? `金光降临！${c5} 金 ${c4} 紫` : `获得 ${c4} 件 4★ 史诗（点击柱卡看详情）`}</div>
              </div>
              <div class="wish-pillar-grid">
                ${sorted.map(it => `
                  <button type="button" class="wish-pillar r${it.rarity}" data-wish-inspect="${esc(it.name)}">
                    ${it.salvagedTokens > 0 ? `<span class="wish-pillar-tag sal">分+✦${it.salvagedTokens}</span>` : (it.isNew ? '<span class="wish-pillar-tag new">NEW</span>' : '')}
                    <div class="wish-pillar-ic">${wishItemSvg(it.cat)}</div>
                    <div class="wish-pillar-nm">${esc(it.shortName)}</div>
                    <div class="wish-pillar-st">${'★'.repeat(it.rarity)}</div>
                  </button>`).join('')}
              </div>
              <div style="text-align:center;margin-top:6px;font-size:10.5px;color:#fde68a;">${parts.join(' ｜ ')}</div>
              <div class="wish-res-acts">
                <button class="wish-res-btn sec" data-wish-close-res="1">确认收下</button>
                <button class="wish-res-btn pri" data-wish-pull="10">再抽 10 次 (✦1,600)</button>
              </div>
            </div>
          </div>`;
      }
    }

    let sheetHtml = '';
    if (state.wishSheet) {
      let title = '详情';
      let inner = '';
      if (state.wishSheet === 'item') {
        const it = getWishAllItemsMap()[state.wishInspectName];
        title = '物品详情';
        if (it) {
          const owned = (pf.bagItems || []).find(x => x.name === it.name)?.qty || 0;
          inner = `
            <div style="font-size:14px;font-weight:800;margin-bottom:3px;">${esc(it.name)}</div>
            <div style="font-size:10.5px;color:#7a6852;margin-bottom:8px;">${esc(it.catLabel)} · ${'★'.repeat(it.rarity)}</div>
            <div style="background:rgba(255,255,255,0.78);padding:9px 10px;border-radius:10px;border:1px solid rgba(128,108,82,0.2);margin-bottom:8px;">${esc(it.desc)}</div>
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#6c6256;">
              <span>${it.cat === 'cash' ? '现金直入钱包' : `当前背包持有：${owned}`}</span>
              <span>${it.skill ? `对应技能：${esc(it.skill)}` : (it.rarity <= 4 ? `分解可获：✦${WISH_SALVAGE_MAP[it.rarity] || 30}` : '传说级物品')}</span>
            </div>`;
        }
      } else if (state.wishSheet === 'details') {
        title = '奖池详情与概率公示';
        const mkGroup = (lbl, arr) => `<div style="font-weight:800;margin:8px 0 4px;">${lbl}（${arr.length}种）</div>` + arr.map(it => `<div class="wish-row"><div style="min-width:0;flex:1;"><div style="font-weight:700;">${esc(it.name)}</div><div style="font-size:9.8px;color:#6c6256;">${esc(it.catLabel)}</div></div><span class="wish-rpill r${it.rarity}">${it.rarity}★</span></div>`).join('');
        inner = `
          <div style="background:rgba(255,255,255,0.78);padding:8px 10px;border-radius:10px;border:1px solid rgba(128,108,82,0.2);margin-bottom:8px;">
            <div>• 5★ 基础概率 <strong>1.0%</strong>，38抽起软保底，<strong>50抽</strong>必得 5★ 传说技能书。</div>
            <div>• 4★ 每 10 抽必得，技能书与情趣道具各占 50%。</div>
            <div>• 3★ 掉落小额日元现金、食物与赠礼；开启自动分解可折算系统代币（3★→✦30，4★→✦80）。</div>
          </div>
          ${mkGroup('5★ 传说技能书', pools.r5)}
          ${mkGroup('4★ 史诗技能书', pools.r4Books)}
          ${mkGroup('4★ 亲密情趣道具', pools.r4Adult)}
          ${mkGroup('3★ 现金 · 食物 · 赠礼', pools.r3)}`;
      } else if (state.wishSheet === 'ai') {
        title = '✨ 副AI 奖池工坊（技能书 & 情趣道具）';
        inner = `
          <div style="background:rgba(124,58,237,0.08);border:1px solid rgba(124,58,237,0.28);border-radius:10px;padding:8px 10px;margin-bottom:8px;">
            <div style="font-weight:800;color:#5b21b6;margin-bottom:4px;">调用副AI构思 4★/5★ 催眠技能书 + 4★ 趣味情趣道具</div>
            <div style="font-size:10px;color:#4c3f59;margin-bottom:7px;">自动读取主角已学技能与背包全部物品防重复，生成后直接注入奖池。</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <button type="button" class="wish-act-btn purple" data-wish-forge-ai="1" ${state.wishAiLoading ? 'disabled' : ''}>${state.wishAiLoading ? '⏳ 副AI构思中...' : '✨ 生成 6 件（4书+2道具）'}</button>
              <button type="button" class="wish-keep-btn" data-wish-toggle-aipri="1">${d.aiPriority ? '☑' : '☐'} 优先出货副AI原创</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-weight:800;">已注入副AI原创奖品（${d.aiBooks.length} 件）</span>
            ${d.aiBooks.length ? `<button type="button" class="wish-keep-btn" style="color:#b91c1c;" data-wish-clear-ai="1">清空全部</button>` : ''}
          </div>
          ${d.aiBooks.length ? d.aiBooks.map((b, idx) => `<div class="wish-row"><div style="min-width:0;flex:1;"><div style="font-weight:700;">${esc(b.name)}</div><div style="font-size:9.8px;color:#6c6256;">${esc(b.desc)}</div></div><div style="display:flex;align-items:center;gap:5px;flex-shrink:0;"><span class="wish-rpill r${b.rarity}">${b.cat === 'adult' ? '4★道具' : `${b.rarity}★书`}</span><button type="button" class="wish-keep-btn" style="color:#b91c1c;padding:2px 6px;font-size:10px;" data-wish-del-ai="${idx}" title="从书库删除">删除</button></div></div>`).join('') : '<div style="text-align:center;padding:8px;color:#7a6852;">还没有副AI原创奖品，点上方按钮生成吧！</div>'}
          <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 4px;">
            <span style="font-weight:800;">副AI 技能书提示词（可自由修改）</span>
            <button type="button" class="wish-keep-btn" style="color:#8f6217;" data-wish-reset-prompt="1">恢复默认</button>
          </div>
          <textarea id="st-wish-ai-prompt" class="wish-prompt-ta">${esc(d.aiPrompt)}</textarea>`;
      } else if (state.wishSheet === 'history') {
        title = `祈愿历史（近 ${d.history.length} 抽）`;
        inner = d.history.length
          ? d.history.map(h => `<div class="wish-row"><div style="min-width:0;flex:1;"><div style="font-weight:700;color:${h.rarity === 5 ? '#b45309' : h.rarity === 4 ? '#6d28d9' : '#2c2824'};">${esc(h.name)}</div><div style="font-size:9.8px;color:#6c6256;">${esc(h.time)}${h.salvaged ? ` · ♻分解+✦${h.salvaged}` : h.cashYen ? ` · 💴+¥${Number(h.cashYen).toLocaleString()}` : ''}</div></div><span class="wish-rpill r${h.rarity}">${'★'.repeat(h.rarity)}</span></div>`).join('')
          : '<div style="text-align:center;padding:24px 8px;color:#7a6852;">还没有祈愿记录，先抽一发试试手气吧！</div>';
      } else if (state.wishSheet === 'exchange') {
        title = '💴 日元兑换系统代币';
        inner = `
          <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(246,185,59,0.16);border:1px solid rgba(180,130,40,0.32);padding:8px 11px;border-radius:10px;margin-bottom:9px;font-size:11.5px;">
            <div>持有日元：<strong style="color:#9a5b07;">¥${pf.yen.toLocaleString()}</strong></div>
            <div>当前代币：<strong style="color:#0369a1;">✦${pf.tokens.toLocaleString()}</strong></div>
          </div>
          <div style="font-size:10.5px;color:#6c6256;margin-bottom:7px;">基础汇率：<strong>¥100 = ✦1 系统代币</strong>（单抽 ✦160 = ¥16,000，十连包享特惠折扣）</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin-bottom:10px;">
            ${TOKEN_EXCHANGE_PACKS.map(pk => `
              <button type="button" data-token-ex-pack="${pk.id}" data-token-ex-src="wish" ${pf.yen < pk.yen ? 'disabled' : ''} style="display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:9px 10px;border-radius:11px;border:1.5px solid ${pk.hot ? '#d97706' : 'rgba(128,108,82,0.32)'};background:${pk.hot ? 'linear-gradient(135deg,#fef3c7,#fde68a)' : 'rgba(255,255,255,0.86)'};cursor:${pf.yen < pk.yen ? 'not-allowed' : 'pointer'};opacity:${pf.yen < pk.yen ? '0.48' : '1'};text-align:left;">
                <div style="display:flex;justify-content:space-between;width:100%;font-size:12.5px;font-weight:900;color:#2c2824;">
                  <span>+✦${pk.tokens.toLocaleString()}</span>
                  <span style="color:#b45309;">¥${pk.yen.toLocaleString()}</span>
                </div>
                <div style="font-size:10px;color:#7a6852;font-weight:700;">${esc(pk.label)} · ${esc(pk.tag)}</div>
              </button>
            `).join('')}
          </div>
          <div style="background:rgba(255,255,255,0.78);padding:9px 10px;border-radius:10px;border:1px solid rgba(128,108,82,0.22);">
            <div style="font-size:10.5px;font-weight:800;margin-bottom:6px;color:#4a3f35;">自定义兑换数量（按 ¥100 / ✦1 结算）</div>
            <div style="display:flex;gap:6px;">
              <input id="st-wish-token-inp" type="number" min="1" step="10" placeholder="输入想兑换的代币数..." value="${esc(state.tokenCustomDraft || '')}" style="flex:1;min-width:0;padding:6px 9px;border-radius:8px;border:1px solid rgba(128,108,82,0.38);font-size:12px;color:#2c2824;background:#fff;" />
              <button type="button" class="wish-act-btn" data-token-ex-custom="wish" style="padding:6px 12px;border-radius:8px;border:none;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:11.5px;font-weight:800;cursor:pointer;">立即兑换</button>
            </div>
          </div>`;
      } else if (state.wishSheet === 'bag') {
        title = `主角.背包（共 ${(pf.bagItems || []).length} 种）`;
        const sortedBag = (pf.bagItems || []).slice().sort((a, b) => (b.rarity || 0) - (a.rarity || 0));
        inner = `<div class="wish-row" style="background:rgba(246,185,59,0.16);"><div><strong>主角.金钱</strong></div><strong style="color:#9a5b07;">¥${pf.yen.toLocaleString()}</strong></div>`
          + (sortedBag.length ? sortedBag.map(it => `<div class="wish-row"><div style="min-width:0;flex:1;"><div style="font-weight:700;">${esc(it.name)} <span style="color:#8f6217;">×${it.qty}</span></div><div style="font-size:9.8px;color:#6c6256;">${esc(it.desc || '')}</div></div><span class="wish-rpill r${Math.max(3, Math.min(5, it.rarity || 3))}">${it.rarity || 2}★</span></div>`).join('') : '<div style="text-align:center;padding:20px;color:#7a6852;">背包暂无物品。</div>');
      }
      sheetHtml = `
        <div class="wish-sheet-mask" data-wish-close-sheet="1">
          <div class="wish-sheet">
            <div class="wish-sheet-head">
              <span>${title}</span>
              <button type="button" class="wish-sheet-close" data-wish-close-sheet="1">×</button>
            </div>
            <div class="wish-sheet-body">${inner}</div>
          </div>
        </div>`;
    }

    return `
      <div class="wish-wrap">
        <div class="wish-topbar">
          <div class="wish-top-left">
            <button class="wish-circle-btn" data-open-app="home" title="返回桌面">‹</button>
            <div>
              <div class="wish-title">星穹祈愿</div>
              <div class="wish-sub">50抽必金 · 1%基础5★</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            <button class="wish-circle-btn" data-wish-toggle-sound="1" title="切换抽卡音效">${d.soundOn ? '🔊' : '🔇'}</button>
            <button type="button" class="wish-token-pill" data-wish-sheet="exchange" title="点击使用日元兑换系统代币">
              <span class="wish-token-star">✦</span>
              <span>${pf.tokens.toLocaleString()}</span>
              <span class="wish-token-plus">＋兑</span>
            </button>
          </div>
        </div>

        <div class="wish-scroll">
          <div class="wish-card">
            <div class="wish-art">
              <img src="${WISH_BANNER_IMG}" alt="星穹秘典祈愿" />
              <div class="wish-art-grad"></div>
              <span class="wish-ribbon">5★ 概率 1.0% · 50抽保底</span>
              <button type="button" class="wish-ai-pill" data-wish-sheet="ai">✨ 副AI书库 (${d.aiBooks.length})</button>
              <div class="wish-art-title">
                <h3>星穹秘典 · 催眠秘典祈愿</h3>
                <p>5★ 传说技能书｜4★ 技能书与情趣道具｜3★ 现金、美食与赠礼</p>
              </div>
            </div>

            <div class="wish-card-body">
              <div class="wish-sec-head">
                <span>精选掉落预览（点击查看）</span>
                <span class="wish-rate-pill">10抽必紫 · 50抽必金</span>
              </div>
              <div class="wish-up-grid">
                ${previewItems.map(it => `
                  <button type="button" class="wish-chip r${it.rarity}" data-wish-inspect="${esc(it.name)}">
                    <span class="wish-chip-ic">${wishItemSvg(it.cat)}</span>
                    <span style="min-width:0;flex:1;">
                      <span class="wish-chip-nm">${esc(it.shortName)}</span>
                      <span class="wish-chip-st">${'★'.repeat(it.rarity)}${it.aiGenerated ? ' · AI' : ''}</span>
                    </span>
                  </button>`).join('')}
              </div>

              <div class="wish-pity-box">
                <div class="wish-pity-row">
                  <span>5★ 保底进度（38抽起软保底）</span>
                  <strong>${d.pity5 || 0} / ${WISH_PITY5_HARD}</strong>
                </div>
                <div class="wish-pity-bar"><div class="wish-pity-fill" style="width:${pct5}%;"></div></div>
                <div class="wish-pity-row" style="margin-bottom:0;">
                  <span>4★ 史诗保底进度</span>
                  <strong>${d.pity4 || 0} / ${WISH_PITY4_HARD}</strong>
                </div>
                <div class="wish-badges">
                  <span class="wish-badge">5★ 基础 1.0%</span>
                  ${(d.pity5 || 0) >= WISH_PITY5_SOFT - 1 ? '<span class="wish-badge soft">软保底高概率区！</span>' : ''}
                  ${d.aiBooks.length ? `<span class="wish-badge ai">✨ 已注入 ${d.aiBooks.length} 本AI书</span>` : ''}
                </div>
              </div>

              <div class="wish-salvage-box">
                <div class="wish-salvage-head">
                  <span>自动分解为系统代币</span>
                  <span style="color:#8f6217;">3★→✦30 ｜ 4★→✦80</span>
                </div>
                <div class="wish-salvage-seg">
                  <button type="button" class="wish-salvage-opt ${d.autoSalvage === 'off' ? 'active' : ''}" data-wish-salvage="off">关闭</button>
                  <button type="button" class="wish-salvage-opt ${d.autoSalvage === '3' ? 'active' : ''}" data-wish-salvage="3">自动分 3★</button>
                  <button type="button" class="wish-salvage-opt ${d.autoSalvage === '4' ? 'active' : ''}" data-wish-salvage="4">自动分 ≤4★</button>
                </div>
                <div class="wish-keep-row">
                  <button type="button" class="wish-keep-btn" data-wish-toggle-keep="1">${d.keepNewBooks ? '☑' : '☐'} 保留未拥有 NEW 技能书</button>
                  <span style="color:#8f6217;font-weight:800;">${salvageStatusMap[d.autoSalvage]}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="wish-dock">
          <div class="wish-util-row">
            <button type="button" class="wish-util-btn" data-wish-sheet="details">奖池详情</button>
            <button type="button" class="wish-util-btn ai" data-wish-sheet="ai">✨ 副AI书库</button>
            <button type="button" class="wish-util-btn" data-wish-sheet="history">历史记录</button>
            <button type="button" class="wish-util-btn" data-wish-sheet="bag">背包(${totalBagQty})</button>
          </div>
          <div class="wish-btn-row">
            <button type="button" class="wish-pull-btn" data-wish-pull="1">
              <span class="wish-pull-t">祈愿 1 次</span>
              <span class="wish-pull-c ${pf.tokens < WISH_COST_1 ? 'low' : ''}">✦ 160</span>
            </button>
            <button type="button" class="wish-pull-btn ten" data-wish-pull="10">
              <span class="wish-pull-t">祈愿 10 次</span>
              <span class="wish-pull-c ${pf.tokens < WISH_COST_10 ? 'low' : ''}">✦ 1,600</span>
            </button>
          </div>
        </div>

        ${overlayHtml}
        ${sheetHtml}
        ${state.wishToast ? `<div class="wish-toast">${esc(state.wishToast)}</div>` : ''}
      </div>`;
  }


  // =========================================================
  // 系统任务中心 App（每日一刷 · 索引正文与世界书 · 随机抽角色 · 简单/困难双难度）
  // =========================================================
  const SQ_DEFAULT_PROMPT = [
    '你是《催眠游戏》小手机「系统任务中心」的任务派发副AI（成人向校园都市催眠题材）。',
    '系统已从世界书角色池中随机锁定目标角色：{{目标角色}}。',
    '请结合提供的【目标世界书设定】、【最近正文剧情】与【主角当前状态】，为 {{目标角色}} 同时生成 2 个不同难度的今日专属催眠玩法任务：1 个「简单（低风险·暧昧擦边）」、1 个「困难（高风险高回报·大胆涩气挑战）」。',
    '【玩法与尺度铁律】',
    '1. 必须深度贴合 {{目标角色}} 的性格反差、身材/穿着特点、常驻地点、当前好感/催眠度及最近正文剧情，拒绝敷衍过家家！严禁生成只让目标“微笑、道谢、整理书本、点头问好”这类清汤寡水的无聊任务。',
    '2. 「easy（简单 · 低风险擦边）」：重点在“安全但心跳加速的暧昧/涩气小试探”，例如借独处或轻度暗示进行贴身耳语/气味嗅闻/私密部位轻触、植入会脸红的小口癖或乖巧顺从动作、趁机索要贴身小物或偷拍只有主角能看的羞耻私密照等。怀疑度在 0~3 之间按实际风险浮动；奖励 tokens 在 140~320 之间、exp 在 18~45 之间按内容大胆程度动态浮动。',
    '3. 「hard（困难 · 高风险涩气挑战）」：重点在“刺激、背德感与强烈反差支配”，例如在半公开或有路人隐患的场景下暗中下达羞耻指令或测试情趣道具、打破目标高冷/端庄人设的大胆身体支配/角色扮演服从、高张力亲密越界互动或羞耻惩罚等（严禁血腥暴力/18G猎奇）。怀疑度在 5~14 之间按风险浮动；奖励 tokens 在 450~980 之间、exp 在 55~120 之间按难度动态浮动。',
    '4. 奖励数值必须根据本次任务的实际难度、涩气度与风险动态拉开差距，严禁每次都填固定的整数模板！',
    '5. 地点优先使用樱川市标准地名，任务描述用直白好懂的游戏任务口吻，方便主角直接写入正文开玩。严格只输出合法 JSON，不要多余解释：',
    '{"easy":{"title":"12字内诱人标题","desc":"45-90字具体涩气玩法要求","location":"推荐地点","tokens":<140到320的动态整数>,"exp":<18到45的动态整数>,"suspicion":<0到3的整数>},"hard":{"title":"12字内高危标题","desc":"55-100字大胆刺激挑战要求","location":"推荐地点","tokens":<450到980的动态整数>,"exp":<55到120的动态整数>,"suspicion":<5到14的整数>}}',
  ].join('\n');

  function ensureQuestsData() {
    if (!state.questsData || typeof state.questsData !== 'object') {
      state.questsData = {
        lastRefreshDate: '',
        todayTarget: null,
        todayOffers: null,
        todayAccepted: false,
        activeQuests: [],
        completedQuests: [],
        prompt: SQ_DEFAULT_PROMPT,
      };
    }
    const qd = state.questsData;
    if (!Array.isArray(qd.activeQuests)) qd.activeQuests = [];
    if (!Array.isArray(qd.completedQuests)) qd.completedQuests = [];
    if (typeof qd.prompt !== 'string' || !qd.prompt.trim()) qd.prompt = SQ_DEFAULT_PROMPT;
    return qd;
  }

  function saveQuestsData() {
    saveJSON(STORAGE_KEY_QUESTS_PREFIX + (state.currentSaveKey || getCurrentSaveKey()), ensureQuestsData());
    syncPhoneToChatMetadata();
  }

  // 从 MVU「主角.进行中任务」自动兜底回填系统任务 / 打工 / 暗网悬赏，防止切档、换端或本地缓存丢失后 UI 显示为空
  function syncActiveTasksFromMvu() {
    const mvuTasks = state.statData?.主角?.进行中任务;
    if (!mvuTasks || typeof mvuTasks !== 'object' || Array.isArray(mvuTasks)) return;

    let questsChanged = false;
    let jobsChanged = false;
    let darknetChanged = false;

    const qd = ensureQuestsData();
    const jd = ensureJobsData();
    const dn = ensureDarknetData();

    Object.entries(mvuTasks).forEach(([key, val]) => {
      if (!val || typeof val !== 'object' || Array.isArray(val)) return;
      const typeStr = String(val.类型 || '').trim();

      // 1) 系统任务回填
      if (typeStr === '系统任务' || key.startsWith('[系统任务]')) {
        const cleanTitle = key.replace(/^\[系统任务\]\s*/, '').trim() || key;
        const exists = qd.activeQuests.some(
          q => q && (q.mvuKey === key || q.title === cleanTitle || `[系统任务] ${q.title}` === key)
        );
        if (!exists) {
          const target = String(val.目标角色 || '未知角色').trim();
          const fixed = FIXED_CHARS.find(c => c.name === target);
          const avatar = fixed ? fixed.avatar : (target === '陆奥小麻吕' ? '麻' : (target.slice(0, 1) || '任'));
          const color = fixed ? fixed.color : (target === '陆奥小麻吕' ? '#d97706' : '#0ea5e9');
          const diffLabel = String(val.难度 || '简单 · 低风险').trim();
          const isHard = /困难|高风险|高危/.test(diffLabel);
          qd.activeQuests.unshift({
            id: `sq_mvu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            mvuKey: key,
            date: String(val.接取日期 || '存档同步'),
            target,
            avatar,
            color,
            diff: isHard ? 'hard' : 'easy',
            diffLabel,
            title: cleanTitle,
            desc: String(val.描述 || ''),
            location: String(val.推荐地点 || '樱川市'),
            tokens: Math.max(0, Number(val.奖励代币) || (isHard ? 600 : 200)),
            exp: Math.max(0, Number(val.奖励经验) || (isHard ? 80 : 30)),
            suspicion: Math.max(0, Number(val.怀疑度) || 0),
          });
          questsChanged = true;
        }
        return;
      }

      // 2) 日结打工回填
      if (typeStr === '打工') {
        const job = DAILY_JOBS_LIST.find(j => j.title === key);
        if (job && !jd.activeIds.includes(job.id)) {
          jd.activeIds.push(job.id);
          jobsChanged = true;
        }
        return;
      }

      // 3) 暗网悬赏回填
      if (typeStr === '暗网悬赏') {
        let bounty = dn.bounties.find(b => b.title === key);
        if (!bounty) {
          const rewardNum = parseInt(String(val.报酬 || '').replace(/[^\d]/g, ''), 10) || 50000;
          bounty = {
            id: `dn_mvu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            code: 'MVU-SYNC',
            title: key,
            loc: String(val.地点 || '樱川市'),
            reward: rewardNum,
            risk: '中',
            desc: String(val.描述 || '从当前存档变量同步恢复的进行中暗网悬赏。'),
            dropoffAlley: String(val.地点 || '').includes('暗巷'),
          };
          dn.bounties.unshift(bounty);
          darknetChanged = true;
        }
        if (!dn.activeBountyIds.includes(bounty.id)) {
          dn.activeBountyIds.push(bounty.id);
          darknetChanged = true;
        }
      }
    });

    if (questsChanged) saveQuestsData();
    if (jobsChanged) saveJobsData();
    if (darknetChanged) saveDarknetData();
  }

  function showQuestsToast(msg) {
    state.questsToast = String(msg || '');
    if (state.questsToastTimer) clearTimeout(state.questsToastTimer);
    render();
    state.questsToastTimer = setTimeout(() => {
      state.questsToast = '';
      if (state.activeApp === 'quests') render();
    }, 2600);
  }

  function getQuestCandidatePool() {
    const seen = new Set();
    const pool = [];

    const addChar = (name, avatar, color, recOverride = null) => {
      const clean = String(name || '').trim();
      if (!clean || clean === '$meta' || clean.startsWith('$') || seen.has(clean)) return;
      seen.add(clean);
      const rec = recOverride
        || getCharRecord(clean)
        || getCharRecord(clean.replace(/^陆奥/, ''))
        || {};
      const fav = Number(rec.好感度 ?? 0) || 0;
      const hyp = Number(rec.催眠度 ?? 0) || 0;
      const depth = Number(rec.催眠深度 ?? 0) || 0;
      const status = String(rec.当前状态 || '').trim();
      pool.push({
        name: clean,
        avatar: avatar || clean.slice(0, 1),
        color: color || '#0ea5e9',
        fav,
        hyp,
        depth,
        status,
      });
    };

    FIXED_CHARS.forEach(c => addChar(c.name, c.avatar, c.color));

    // Check if 陆奥小麻吕 / 小麻吕 is unlocked in MVU statData
    const komaroRec = getCharRecord('陆奥小麻吕') || getCharRecord('小麻吕');
    if (komaroRec) addChar('陆奥小麻吕', '麻', '#d97706', komaroRec);

    // Include any extra non-crossover characters registered under statData.其他角色
    getOtherCharNames().forEach(k => {
      if (k === '陆奥小麻吕' || k === '小麻吕' || isCrossoverChar(k)) return;
      if (typeof k === 'string' && k.length >= 2 && k.length <= 12) addChar(k, k[0], '#06b6d4');
    });

    return pool;
  }

  async function refreshDailySystemQuest(parsed) {
    if (state.questsLoading) return;
    const qd = ensureQuestsData();
    const todayKey = getGameDateKey(parsed);
    if (qd.lastRefreshDate === todayKey) {
      showQuestsToast('今日的 1 次系统刷新机会已用完，请推进至次日再刷');
      return;
    }

    const pool = getQuestCandidatePool();
    if (!pool.length) {
      showQuestsToast('未检测到可用的世界书角色');
      return;
    }

    state.questsLoading = true;
    render();
    try {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const pf = getProfileDataFromMvu();
      const curLoc = String(state.statData?.世界?.当前地点 || '樱川市');
      const curSusp = Number(state.statData?.世界?.公众怀疑度 || 0);

      // Read recent story + target character Worldbook entries
      const storyCtx = await getRecentStoryContext(Math.min(6, Number(state.config.contextFloors) || 6), 1400);
      let wbSnippet = '';
      try {
        const mem = await retrieveBrainMemories({
          members: [picked.name],
          queryText: `${picked.name} 设定 性格 地点`,
          maxPersona: 3,
          maxMemories: 2,
        });
        if (mem && (mem.personaText || mem.memoryText)) {
          wbSnippet = [mem.personaText, mem.memoryText].filter(Boolean).join('\n').slice(0, 1800);
        }
      } catch {}
      if (!wbSnippet) {
        try {
          const allEntries = await loadAllCharLorebookEntries();
          const matched = allEntries
            .filter(x => x.entry && (String(x.entry.comment || '').includes(picked.name) || (x.entry.key || []).some(k => String(k).includes(picked.name))))
            .slice(0, 3)
            .map(x => `[${x.entry.comment || picked.name}]: ${sanitizePromptText(x.entry.content || '').slice(0, 500)}`);
          wbSnippet = matched.join('\n') || `（世界书固定角色：${picked.name}）`;
        } catch {
          wbSnippet = `（世界书固定角色：${picked.name}）`;
        }
      }

      const systemPrompt = (qd.prompt || SQ_DEFAULT_PROMPT).replace(/\{\{目标角色\}\}/g, picked.name);
      const userPrompt = [
        `【本次随机锁定目标角色】：${picked.name}（当前好感度：${picked.fav}，催眠度：${picked.hyp}${picked.depth ? `，催眠深度：${picked.depth}` : ''}${picked.status ? `，当前状态：${picked.status}` : ''}）`,
        `【主角当前状态】：催眠术 Lv.${pf.level}（经验 ${pf.exp}），当前地点：${curLoc}，世界公众怀疑度：${curSusp}/100`,
        `【目标世界书条目索引】：\n${wbSnippet}`,
        `【最近正文剧情摘录】：\n${String(storyCtx || '').slice(0, 2200)}`,
        `请立刻为 ${picked.name} 生成今日的 easy 与 hard 两个系统任务，严格输出 JSON。`,
      ].join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'quest');
      const json = tryParseJsonSafe(res);
      if (!json || !json.easy || !json.hard) throw new Error('副AI未返回完整的 easy/hard 任务 JSON');

      const norm = (raw, isHard) => ({
        title: String(raw.title || (isHard ? `${picked.name}的高危挑战` : `${picked.name}的日常试探`)).slice(0, 22),
        desc: String(raw.desc || '结合当前剧情靠近目标并施放对应暗示完成任务。'),
        location: String(raw.location || curLoc),
        tokens: Math.max(isHard ? 400 : 120, Math.min(isHard ? 1000 : 320, Number(raw.tokens) || (isHard ? 640 : 200))),
        exp: Math.max(isHard ? 45 : 15, Math.min(isHard ? 130 : 50, Number(raw.exp) || (isHard ? 80 : 25))),
        suspicion: Math.max(0, Math.min(15, Number(raw.suspicion ?? (isHard ? 7 : 1)))),
      });

      qd.lastRefreshDate = todayKey;
      qd.todayTarget = picked;
      qd.todayOffers = { easy: norm(json.easy, false), hard: norm(json.hard, true) };
      qd.todayAccepted = false;
      saveQuestsData();
      showQuestsToast(`已从 ${pool.length} 位角色中锁定「${picked.name}」，任务已生成！`);
    } catch (err) {
      showQuestsToast(`系统任务刷新失败（未扣除今日次数）：${err?.message || '请检查副API设置'}`);
    } finally {
      state.questsLoading = false;
      render();
    }
  }

  async function acceptSystemQuest(diff, parsed) {
    const qd = ensureQuestsData();
    if (!qd.todayTarget || !qd.todayOffers || qd.todayAccepted) return;
    const raw = qd.todayOffers[diff === 'hard' ? 'hard' : 'easy'];
    if (!raw) return;
    const dateLabel = `${parsed.year}年${parsed.month}月${parsed.day}日`;
    const mvuKey = `[系统任务] ${raw.title}`;
    const entry = {
      id: `sq_${Date.now()}`,
      mvuKey,
      date: dateLabel,
      target: qd.todayTarget.name,
      avatar: qd.todayTarget.avatar,
      color: qd.todayTarget.color,
      diff: diff === 'hard' ? 'hard' : 'easy',
      diffLabel: diff === 'hard' ? '困难 · 高风险' : '简单 · 低风险',
      title: raw.title,
      desc: raw.desc,
      location: raw.location,
      tokens: raw.tokens,
      exp: raw.exp,
      suspicion: raw.suspicion,
    };

    await mutateMvuPlayer((p) => {
      if (!p.进行中任务 || typeof p.进行中任务 !== 'object' || Array.isArray(p.进行中任务)) p.进行中任务 = {};
      p.进行中任务[mvuKey] = {
        类型: '系统任务',
        目标角色: entry.target,
        难度: entry.diffLabel,
        奖励代币: entry.tokens,
        奖励经验: entry.exp,
        怀疑度: entry.suspicion,
        接取日期: dateLabel,
        推荐地点: entry.location,
        描述: entry.desc,
        进度: '进行中',
        是否完成: false,
      };
    });

    qd.activeQuests.unshift(entry);
    qd.todayAccepted = true;
    state.questsTab = 'active';
    saveQuestsData();
    showQuestsToast(`已接取「${entry.title}」并写入 主角.进行中任务`);
  }

  function writeSystemQuestToStory(id) {
    const qd = ensureQuestsData();
    const q = qd.activeQuests.find(x => x.id === id);
    if (!q) return;
    const promptLine = `【执行系统任务：${q.title}（${q.diffLabel}）】目标角色：${q.target}｜地点：${q.location}｜任务要求：${q.desc}`;
    const ok = appendToTavernInput(promptLine);
    showQuestsToast(ok ? '已将系统任务执行指令写入酒馆输入框' : '写入输入框失败，请手动复制');
  }

  async function completeSystemQuest(id, parsed) {
    const qd = ensureQuestsData();
    const idx = qd.activeQuests.findIndex(x => x.id === id);
    if (idx < 0) return;
    const q = qd.activeQuests[idx];
    const mvuKey = q.mvuKey || `[系统任务] ${q.title}`;
    if (!isMvuTaskCompleted(mvuKey)) {
      showQuestsToast('需先在正文中完成该系统任务，待变量「是否完成」变为 true 后即可领奖！');
      return;
    }
    qd.activeQuests.splice(idx, 1);

    await mutateMvuPlayer((p, rootStat) => {
      p.系统代币 = Math.max(0, Number(p.系统代币 || 0) + Number(q.tokens || 0));
      p.催眠术经验 = Math.max(0, Number(p.催眠术经验 || 0) + Number(q.exp || 0));
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[mvuKey];
      }
      if (q.suspicion > 0 && rootStat && rootStat.世界 && typeof rootStat.世界 === 'object') {
        rootStat.世界.公众怀疑度 = Math.min(100, Math.max(0, Number(rootStat.世界.公众怀疑度 || 0) + Number(q.suspicion || 0)));
      }
    });

    qd.completedQuests.unshift(Object.assign({ doneAt: `${parsed.month}/${parsed.day}` }, q));
    if (qd.completedQuests.length > 40) qd.completedQuests.length = 40;
    saveQuestsData();
    showQuestsToast(`任务结算！+✦${q.tokens} 系统代币、+${q.exp} 经验${q.suspicion > 0 ? `（怀疑度 +${q.suspicion}）` : ''}`);
  }

  async function dropSystemQuest(id) {
    const qd = ensureQuestsData();
    const idx = qd.activeQuests.findIndex(x => x.id === id);
    if (idx < 0) return;
    const q = qd.activeQuests.splice(idx, 1)[0];
    const mvuKey = q.mvuKey || `[系统任务] ${q.title}`;
    await mutateMvuPlayer((p) => {
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[mvuKey];
      }
    });
    saveQuestsData();
    showQuestsToast(`已放弃任务「${q.title}」`);
  }

  function renderQuests(parsed) {
    syncActiveTasksFromMvu();
    const qd = ensureQuestsData();
    const pf = getProfileDataFromMvu();
    const pool = getQuestCandidatePool();
    const todayKey = getGameDateKey(parsed);
    const usedToday = qd.lastRefreshDate === todayKey;
    const curSusp = Number(state.statData?.世界?.公众怀疑度 || 0);

    let mainHtml = '';
    if (state.questsTab === 'daily') {
      const target = qd.todayTarget;
      const offers = qd.todayOffers;
      const targetHtml = (target && usedToday)
        ? `<div class="sq-target-box">
            <div class="sq-ava" style="background:${esc(target.color || '#0ea5e9')};">${esc(target.avatar || target.name[0])}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:12.5px;font-weight:800;color:#f8fafc;">${esc(target.name)}</div>
              <div style="font-size:10px;color:#94a3b8;">好感 ${target.fav} ｜ 催眠度 ${target.hyp} ｜ 今日系统锁定</div>
            </div>
          </div>`
        : `<div class="sq-target-box">
            <div class="sq-ava" style="background:#1e293b;">?</div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:12px;font-weight:800;color:#e2e8f0;">尚未抽取今日目标角色</div>
              <div style="font-size:10px;color:#94a3b8;">将从 ${pool.length} 位世界书角色中随机抽 1 位并读取正文派发任务</div>
            </div>
          </div>`;

      let offersHtml = `<div class="sq-empty">点击上方按钮抽取今日系统任务：副AI将自动索引正文与角色世界书条目，同时生成 <strong>简单（低风险）</strong> 与 <strong>困难（高代币）</strong> 两种难度供二选一。</div>`;
      if (offers && usedToday && target) {
        const dis = qd.todayAccepted ? 'disabled' : '';
        offersHtml = `
          <div class="sq-card easy">
            <div class="sq-card-head">
              <span class="sq-pill easy">简单 · 低风险</span>
              <span style="font-size:9.8px;color:#94a3b8;">预计怀疑度 +${offers.easy.suspicion}</span>
            </div>
            <div class="sq-qtitle">${esc(offers.easy.title)}</div>
            <div class="sq-qdesc">${esc(offers.easy.desc)}</div>
            <div class="sq-rew-row">
              <span class="sq-rew">✦ ${offers.easy.tokens} 代币</span>
              <span class="sq-rew exp">+${offers.easy.exp} 经验</span>
              <span class="sq-rew loc">📍 ${esc(offers.easy.location)}</span>
            </div>
            <button type="button" class="sq-btn easy" data-sq-accept="easy" ${dis}>${qd.todayAccepted ? '今日已接取任务' : `接取简单任务（+✦${offers.easy.tokens}）`}</button>
          </div>
          <div class="sq-card hard">
            <div class="sq-card-head">
              <span class="sq-pill hard">困难 · 高风险高回报</span>
              <span style="font-size:9.8px;color:#fda4af;">⚠ 预计怀疑度 +${offers.hard.suspicion}</span>
            </div>
            <div class="sq-qtitle">${esc(offers.hard.title)}</div>
            <div class="sq-qdesc">${esc(offers.hard.desc)}</div>
            <div class="sq-rew-row">
              <span class="sq-rew">✦ ${offers.hard.tokens} 代币</span>
              <span class="sq-rew exp">+${offers.hard.exp} 经验</span>
              <span class="sq-rew loc">📍 ${esc(offers.hard.location)}</span>
            </div>
            <button type="button" class="sq-btn hard" data-sq-accept="hard" ${dis}>${qd.todayAccepted ? '今日已接取任务' : `挑战困难任务（+✦${offers.hard.tokens}）`}</button>
          </div>`;
      }

      mainHtml = `
        <div class="sq-scanner">
          <div class="sq-scan-top">
            <span style="color:#bae6fd;font-weight:700;">📅 ${parsed.year}年${parsed.month}月${parsed.day}日</span>
            <span class="sq-quota ${usedToday ? 'used' : ''}">今日刷新：${usedToday ? '0 / 1' : '1 / 1'}</span>
          </div>
          <div class="sq-ctx-row">
            <span class="sq-ctx-chip">世界书角色池：<strong style="color:#38bdf8;">${pool.length} 位</strong></span>
            <span class="sq-ctx-chip">怀疑度：<strong style="color:#fbbf24;">${curSusp}/100</strong></span>
          </div>
          ${targetHtml}
          <button type="button" class="sq-refresh-btn" data-sq-refresh="1" ${usedToday || state.questsLoading ? 'disabled' : ''}>
            ${state.questsLoading ? '⏳ 正在索引正文与世界书生成任务...' : usedToday ? '今日刷新次数已用完（明日重置）' : '⚡ 抽取今日系统任务（随机锁定 1 位角色）'}
          </button>
        </div>
        ${offersHtml}`;
    } else if (state.questsTab === 'active') {
      mainHtml = qd.activeQuests.length
        ? qd.activeQuests.map(q => `
          <div class="sq-card ${q.diff}">
            <div class="sq-card-head">
              <span class="sq-pill ${q.diff}">${esc(q.diffLabel)} · ${esc(q.target)}</span>
              <span style="font-size:9.8px;color:#94a3b8;">${esc(q.date)}</span>
            </div>
            <div class="sq-qtitle">${esc(q.title)}</div>
            <div class="sq-qdesc">${esc(q.desc)}</div>
            <div class="sq-rew-row">
              <span class="sq-rew">✦ ${q.tokens} 代币</span>
              <span class="sq-rew exp">+${q.exp} 经验</span>
              <span class="sq-rew loc">📍 ${esc(q.location)}</span>
            </div>
            <div class="sq-btn-row">
              <button type="button" class="sq-btn cyan" data-sq-write="${esc(q.id)}">✍ 写入剧情</button>
              ${(() => {
                const ready = isMvuTaskCompleted(q.mvuKey || `[系统任务] ${q.title}`);
                return `<button type="button" class="sq-btn ${ready ? 'emerald' : 'ghost'}" data-sq-done="${esc(q.id)}">${ready ? '✓ 完成领奖' : '待正文完成'}</button>`;
              })()}
            </div>
            <button type="button" class="sq-btn ghost" data-sq-drop="${esc(q.id)}" style="margin-top:5px;">放弃任务</button>
          </div>`).join('')
        : '<div class="sq-empty">暂无进行中的系统任务，去「今日派发」抽取并接取吧！</div>';
    } else {
      mainHtml = qd.completedQuests.length
        ? qd.completedQuests.map(q => `
          <div class="sq-card" style="opacity:0.86;">
            <div class="sq-card-head">
              <span class="sq-pill ${q.diff}">${esc(q.diffLabel)} · ${esc(q.target)}</span>
              <span style="font-size:9.8px;color:#6ee7b7;">✓ 已结算</span>
            </div>
            <div class="sq-qtitle">${esc(q.title)}</div>
            <div class="sq-rew-row" style="margin-bottom:0;">
              <span class="sq-rew">+✦${q.tokens} 代币</span>
              <span class="sq-rew exp">+${q.exp} 经验</span>
              <span class="sq-rew loc">${esc(q.doneAt || '')}</span>
            </div>
          </div>`).join('')
        : '<div class="sq-empty">还没有已完成的系统任务记录。</div>';
    }

    const promptModal = state.questsPromptOpen ? `
      <div class="wish-sheet-mask" data-sq-close-prompt="1">
        <div class="wish-sheet" style="background:#0f172a;color:#e2e8f0;border-top-color:#38bdf8;">
          <div class="wish-sheet-head" style="border-bottom-color:rgba(148,163,184,0.2);">
            <span>⚙ 副AI 系统任务提示词</span>
            <button type="button" class="wish-sheet-close" style="background:#1e293b;color:#e2e8f0;" data-sq-close-prompt="1">×</button>
          </div>
          <div class="wish-sheet-body" style="color:#cbd5e1;">
            <textarea id="st-sq-prompt" class="wish-prompt-ta" style="background:#070d1a;color:#e2e8f0;border-color:rgba(56,189,248,0.38);">${esc(qd.prompt)}</textarea>
            <button type="button" class="sq-btn ghost" data-sq-reset-prompt="1" style="margin-top:8px;">恢复默认提示词</button>
          </div>
        </div>
      </div>` : '';

    return `
      <div class="sq-wrap">
        <div class="sq-topbar">
          <div style="display:flex;align-items:center;gap:7px;">
            <button class="sq-circle-btn" data-open-app="home" title="返回桌面">‹</button>
            <div>
              <div style="font-size:14px;font-weight:800;color:#f8fafc;line-height:1.1;">系统任务</div>
              <div style="font-size:9.5px;color:#38bdf8;">每日一刷 · 角色定向派发</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            <button class="sq-circle-btn" data-sq-open-prompt="1" title="编辑副AI任务提示词">⚙</button>
            <div class="sq-token-pill"><span style="color:#7ee8ff;">✦</span><span>${pf.tokens.toLocaleString()}</span></div>
          </div>
        </div>

        <div class="sq-tabs">
          <button type="button" class="sq-tab ${state.questsTab === 'daily' ? 'active' : ''}" data-sq-tab="daily">今日派发</button>
          <button type="button" class="sq-tab ${state.questsTab === 'active' ? 'active' : ''}" data-sq-tab="active">进行中 (${qd.activeQuests.length})</button>
          <button type="button" class="sq-tab ${state.questsTab === 'done' ? 'active' : ''}" data-sq-tab="done">已完成 (${qd.completedQuests.length})</button>
        </div>

        <div class="sq-scroll">${mainHtml}</div>
        ${promptModal}
        ${state.questsToast ? `<div class="sq-toast">${esc(state.questsToast)}</div>` : ''}
      </div>`;
  }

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
            const customAva = state.avatars?.[m.name] || DEFAULT_AVATARS[m.name] || '';
            const isPinned = pinnedList.includes(m.name);
            const ringCls = (depth > 0 || hypno >= 45) ? 'hypno' : (vig >= 40 && hypno < 70) ? 'warn' : '';
            const vigFillCls = vig >= 60 ? 'vig-high' : vig >= 20 ? 'vig-mid' : 'vig-low';
            const stagePillBg = depth >= 100 ? '#FDF2F8' : depth > 0 ? '#F3E8FF' : '#F1F5F9';
            const stagePillCol = depth >= 100 ? '#DB2777' : depth > 0 ? '#7E22CE' : '#475569';

            return `
              <div class="ch-card ${isPinned ? 'is-pinned' : ''}" data-select-char="${esc(m.name)}">
                <div class="ch-card-top">
                  <div class="ch-ava-ring ${ringCls}">
                    <div class="ch-ava-inner" style="background:${m.color};">
                      ${customAva
                        ? `<img class="wx-avatar-img" src="${esc(customAva)}" alt="${esc(m.name)}" onerror="this.style.display='none';this.parentElement.textContent='${esc(m.avatar)}';">`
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
    } else if (state.charDetailTab === 'privacy') {
      const underwear = underwearRaw;
      const clothes = clothesRaw;
      const sealed = !underwear || underwear === '未暴露' || underwear.includes('未暴露') || underwear === '未知';
      const isRevealed = !sealed && state.privacyRevealed;
      const isStripped = !sealed && isRevealed && depth > 100 && state.privacyStripped;
      const canStrip = !sealed && isRevealed && depth > 100;
      tabHtml = `
        <div class="ch-detail-card peek-card">
          <div id="st-peek-stage" class="peek-stage ${sealed ? 'is-sealed' : ''}"
               data-sealed="${sealed ? '1' : '0'}"
               data-depth="${depth}"
               data-underwear="${esc(underwear)}"
               data-clothes="${esc(clothes)}">
            <div class="peek-top-bar">
              <span id="st-peek-badge" class="peek-badge">
                ${sealed ? '🔒 未暴露 · 拖不动' : isStripped ? '已褪下胖次' : isRevealed ? '向下拉整理裙摆' : '按住裙摆向上掀'}
              </span>
              ${!sealed ? `<span class="peek-badge leg">腿部：${esc(legInfo.label)}</span>` : ''}
            </div>
            <div id="st-peek-aura" class="peek-hypno-aura ${!sealed && depth > 100 ? 'active' : ''}"></div>
            ${sealed
              ? `<div class="peek-sealed-back">
                   <div style="font-size:20px;">🔒</div>
                   <div>防线未破 · 尚未暴露</div>
                 </div>`
              : `<div id="st-peek-svg-wrap" class="peek-svg-wrap"></div>`
            }
            <canvas id="st-peek-canvas" class="peek-canvas"></canvas>
            <div id="st-peek-toast" class="peek-toast"></div>
          </div>
          <div class="peek-info-box">
            <div class="peek-info-head">
              <span class="peek-info-label">${sealed ? '防线未破' : '隐私变量 · 内衣特写'}</span>
              <span id="st-peek-tags" class="peek-info-tags">${sealed ? '未暴露' : ''}</span>
            </div>
            <div id="st-peek-desc" class="peek-info-text ${sealed || !isRevealed ? 'muted' : ''}">
              ${sealed
                ? '当前处于未暴露状态，裙摆被牢牢压住无法掀起。'
                : isRevealed
                  ? esc(underwear)
                  : '向上掀起裙摆后查看当前胖次样式描写…'}
            </div>
          </div>
          <div class="peek-actions">
            <button id="st-peek-lift-btn" class="peek-btn peek-btn-primary" ${sealed ? 'disabled' : ''}>
              ${sealed ? '尚未暴露 · 无法掀开' : isRevealed ? '整理放下裙摆' : '一键掀开裙摆'}
            </button>
            <button id="st-peek-strip-btn" class="peek-btn peek-btn-strip ${isStripped ? 'active' : ''}" ${canStrip ? '' : 'disabled'}>
              ${sealed ? '尚未暴露' : depth > 100 ? (isStripped ? '帮她穿回胖次' : '褪下胖次') : '深度>100可褪下'}
            </button>
          </div>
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
          <div style="display:flex;align-items:center;gap:6px;">
            ${rec.已加微信 === true ? `<button type="button" class="ch-top-pill wx" data-char-jump-wx="${esc(name)}">💬 发微信</button>` : ''}
            <span class="ch-stage-pill" style="background:${stagePillBg};color:${stagePillCol};padding:4px 9px;">${esc(stage.label)}</span>
          </div>
        </div>
        <div class="ch-scroll">
          <div class="ch-hero-card">
            <div style="display:flex;align-items:center;gap:12px;padding-bottom:11px;border-bottom:1px solid #F1F5F9;">
              <div class="ch-ava-ring ${ringCls}" style="width:60px;height:60px;border-radius:19px;">
                <div class="ch-ava-inner" style="border-radius:17px;background:${getCharColor(name)};font-size:20px;">
                  ${avaUrl
                    ? `<img class="wx-avatar-img" src="${esc(avaUrl)}" alt="${esc(name)}" onerror="this.style.display='none';this.parentElement.textContent='${esc(name[0] || '角')}';">`
                    : esc(name[0] || '角')}
                </div>
                ${rec.已加微信 === true ? '<span class="ch-wx-dot">✓</span>' : ''}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-size:16px;font-weight:800;color:#0F172A;">${esc(name)}</span>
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
          </div>

          <div class="ch-tabs">
            <button class="ch-tab ${state.charDetailTab === 'face' ? 'active' : ''}" data-char-tab="face">✨ 神态</button>
            <button class="ch-tab ${state.charDetailTab === 'clothes' ? 'active' : ''}" data-char-tab="clothes">👗 穿着</button>
            <button class="ch-tab ${state.charDetailTab === 'privacy' ? 'active' : ''}" data-char-tab="privacy">🔒 隐私</button>
            <button class="ch-tab ${state.charDetailTab === 'hints' ? 'active' : ''}" data-char-tab="hints">🔮 暗示${totalHints ? `(${totalHints})` : ''}</button>
          </div>
          ${tabHtml}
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
        const packNames = [];
        const hasCustom = state.stickers.some(s => !s.pack);
        for (const s of state.stickers) {
          if (s.pack && !packNames.includes(s.pack)) packNames.push(s.pack);
        }
        if (hasCustom) packNames.push('自定义');
        packNames.push('全部');
        const activePack = packNames.includes(state.chatStickerPack) ? state.chatStickerPack : (packNames[0] || '全部');
        const filteredStickers = activePack === '全部'
          ? state.stickers
          : activePack === '自定义'
            ? state.stickers.filter(s => !s.pack)
            : state.stickers.filter(s => s.pack === activePack);
        return `<div class="wx-sticker-drawer-wrap">
            ${state.stickers.length ? `<div class="wx-stk-tabs">${packNames.map(p => `<button class="wx-stk-tab ${p === activePack ? 'active' : ''}" data-stk-pack="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
            <div class="wx-sticker-drawer">
              ${
                filteredStickers.length
                  ? filteredStickers
                      .map(s => `<button class="wx-stk-pick" data-send-sticker="${esc(s.id)}" title="${esc(s.note)}"><img src="${esc(s.url)}" alt="${esc(s.note)}"><span>${esc(s.note)}</span></button>`)
                      .join('')
                  : `<div style="grid-column:1/-1;text-align:center;font-size:12px;color:#888;padding:18px 8px;">暂无表情包<br><button class="wx-send-btn" style="margin-top:8px;height:28px;font-size:12px;" data-open-stickers-cfg="1">去「设置 → 表情包库」添加</button></div>`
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
        </div>`;
    }

    const popoverHtml = state.chatMenuOpen
      ? `<div class="wx-popover">
          <button class="wx-popover-item" data-chat-modal="create_group">发起群聊</button>
          <button class="wx-popover-item" data-chat-modal="add_friend">添加朋友</button>
          <button class="wx-popover-item" data-wx-prune-locked="1">清理未解锁空好友</button>
        </div>`
      : '';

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
        <div class="wx-tabbar">
          <button class="wx-tab ${state.chatTab === 'chats' ? 'active' : ''}" data-wx-tab="chats">${ICONS.wxTabChat}<span>微信</span></button>
          <button class="wx-tab ${state.chatTab === 'contacts' ? 'active' : ''}" data-wx-tab="contacts">${ICONS.wxTabContacts}<span>通讯录</span></button>
        </div>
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

  function renderVisitor() {
    const prog = getKomaroUnlockProgress();
    const affPct = Math.min(100, Math.round((prog.maxAff / prog.affGoal) * 100));
    const hypPct = Math.min(100, Math.round((prog.maxHyp / prog.hypGoal) * 100));
    const komaroAva = state.avatars?.['小麻吕'] || DEFAULT_AVATARS['小麻吕'];

    return `
      <div class="real-app-wrap white-bg">
        <div class="real-app-header">
          <div class="real-nav-left">
            <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
            <span class="real-nav-title">异界来客</span>
          </div>
          <span class="real-action-pill" style="${prog.unlocked ? 'background:#DCFCE7;color:#15803D;' : ''}">${prog.unlocked ? '✓ 已邂逅 1/1' : '待解锁 0/1'}</span>
        </div>
        <div class="real-app-scroll">
          <div class="vis-pass-card">
            <div class="vis-row">
              <div class="vis-ava ${prog.unlocked ? '' : 'locked'}" style="border-color:#EDE9FE;box-shadow:0 6px 16px rgba(139,92,246,0.18);">
                <img src="${esc(komaroAva)}" alt="陆奥小麻吕">
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:16px;font-weight:800;color:#0F172A;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span>陆奥小麻吕</span>
                  <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;${prog.unlocked ? 'background:#DCFCE7;color:#15803D;' : 'background:#F1F5F9;color:#64748B;'}">${prog.unlocked ? '已加入日常' : '尚未相遇'}</span>
                </div>
                <div style="font-size:11.5px;color:#6D28D9;font-weight:700;margin-top:3px;">《学生会也有洞！》联动 · 131cm 低气压天然呆少女</div>
                <div style="font-size:11.5px;color:#64748B;margin-top:4px;line-height:1.45;">“唔……刚买好的红豆面包滚到坡道下面去了……”</div>
              </div>
            </div>

            <div style="margin-top:12px;padding:11px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #EEF2F6;">
              <div style="font-size:11.5px;font-weight:800;color:#334155;">🌸 樱川坡道邂逅条件（满足任意一项即可）</div>
              <div class="vis-cond-item" style="font-size:11.5px;">
                <span style="color:#64748B;font-weight:600;">任一女主好感度 ≥ ${prog.affGoal}</span>
                <span style="color:${prog.maxAff >= prog.affGoal ? '#059669' : '#D97706'};font-weight:800;">${prog.maxAff} / ${prog.affGoal}</span>
              </div>
              <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${affPct}%;"></div></div>
              <div class="vis-cond-item" style="margin-top:8px;font-size:11.5px;">
                <span style="color:#64748B;font-weight:600;">任一女主催眠度 ≥ ${prog.hypGoal}%</span>
                <span style="color:${prog.maxHyp >= prog.hypGoal ? '#059669' : '#7C3AED'};font-weight:800;">${prog.maxHyp}% / ${prog.hypGoal}%</span>
              </div>
              <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${hypPct}%;"></div></div>
            </div>

            ${
              prog.unlocked
                ? `<div style="display:flex;gap:8px;margin-top:12px;">
                     <button class="vis-cta" style="margin-top:0;flex:1;" data-visitor-story="${state.visitorStoryOpen ? '0' : '1'}">${state.visitorStoryOpen ? '收起初遇记录' : '📖 重温初遇剧情'}</button>
                     <button class="vis-cta" style="margin-top:0;flex:1;background:linear-gradient(135deg,#10B981,#059669);box-shadow:0 6px 16px rgba(16,185,129,0.28);" data-visitor-chat="小麻吕">💬 微信找她</button>
                   </div>`
                : `<button class="vis-cta" data-visitor-trigger="normal" ${!prog.eligible || state.visitorBusy ? 'disabled' : ''}>${state.visitorBusy ? '正在前往坡道转角...' : prog.eligible ? '✨ 前往樱川坡道 · 触发初遇剧情' : '条件未达成（推进剧情后解锁）'}</button>`
            }
            ${state.visitorStatus ? `<div style="margin-top:9px;font-size:11.5px;line-height:1.5;color:#4F46E5;background:#EEF2FF;border:1px solid #C7D2FE;padding:8px 10px;border-radius:10px;font-weight:600;">${esc(state.visitorStatus)}</div>` : ''}
          </div>

          ${
            state.visitorStoryOpen
              ? `<div class="vis-reader-card">${esc(KOMARO_OPENING_STORY)}</div>`
              : `<div class="ios-group-card" style="font-size:12px;line-height:1.7;color:#475569;">
                   <div style="font-weight:800;color:#0F172A;margin-bottom:5px;">📋 解锁通行证说明</div>
                   <div>1. 自动向当前世界书写入「陆奥小麻吕」绿灯（关键词触发）人设条目</div>
                   <div>2. 在 MVU 变量「其他角色」中同步建立小麻吕档案与微信好友</div>
                   <div>3. 将坡道初遇剧情写入酒馆正文，正式开启互动</div>
                 </div>`
          }
        </div>
      </div>
    `;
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
            <button class="btn-sm" style="padding:4px 9px;font-size:11px;" data-restore-stickers="1">恢复默认</button>
          </div>
          ${
            state.stickers.length
              ? `<div class="stk-grid">${state.stickers.map(s => `<div class="stk-card"><button class="stk-del" data-del-sticker="${esc(s.id)}">×</button><img src="${esc(s.url)}" alt="${esc(s.note)}"><div class="stk-note">${esc(s.note)}</div></div>`).join('')}</div>`
              : `<div style="text-align:center;font-size:12px;color:#94A3B8;padding:14px 0;">暂无表情，添加后可在微信中互发</div>`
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
          <label class="field-label">世界书独立归档后缀</label>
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
            <span>通讯消息自动按时间戳保存到角色主世界书</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.useToolCalling ? 'is-on' : ''}" data-cfg-toggle="useToolCalling">
            <span>副 API 启用工具调用 (Function Calling)</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>
          <button type="button" class="cfg-toggle-row ${cfg.enableProactiveMsg ? 'is-on' : ''}" data-cfg-toggle="enableProactiveMsg">
            <span>开启主动发消息（私聊与群聊均生效，时间/地点推进时触发）</span>
            <span class="cfg-switch"><span class="cfg-switch-knob"></span></span>
          </button>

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
                ? `<img src="${esc(userIdSet.avatarUrl)}" alt="${esc(userIdSet.name)}" onerror="this.style.display='none';this.parentElement.textContent='${esc((userIdSet.name || '我')[0])}';">`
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
    const vw = parentWin.innerWidth || 390;
    const vh = parentWin.innerHeight || 800;
    let x = state.pos[xKey];
    let y = state.pos[yKey];
    if (typeof x !== 'number' || Number.isNaN(x)) x = defaultXFn(vw, w);
    if (typeof y !== 'number' || Number.isNaN(y)) y = defaultYFn(vh, h);
    x = clamp(x, 6, Math.max(6, vw - w - 6));
    y = clamp(y, 6, Math.max(6, vh - h - 6));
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
    } else {
      const w = Math.min(380, Math.max(286, vw - 12));
      const h = Math.min(744, Math.max(420, vh - 18));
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

  // ==================== 2. 索引「当前穿着」判定 12 种袜类 / 光腿 ====================
      function parseLegwear(clothesText, underwearText) {
        const cTxt = String(clothesText || '');
        const src = `${cTxt} ${underwearText || ''}`;

        const hasLongCue = /连裤袜|丝袜|黑丝|白丝|肉丝|灰丝|咖啡丝|棕丝|马油袜|油亮|油光|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜/.test(src);
        if (!hasLongCue || (/短袜|船袜|中筒袜|光腿|赤脚/.test(cTxt) && !/连裤袜|过膝|大腿袜|马油袜|长筒袜|吊带袜|黑丝|白丝|肉丝|灰丝|渔网|网袜/.test(cTxt))) {
          return { type: 'bare', label: '光腿' };
        }

        if (/渔网|网袜|网格丝袜/.test(src)) {
          const whiteNet = /白.*(?:渔网|网袜)/.test(src);
          return { type: 'fishnet', label: whiteNet ? '白渔网袜' : '黑渔网袜', whiteNet, isTights: true };
        }

        if (/马油袜|油亮|油光|亮面丝袜/.test(src)) {
          const ctxStr = src.match(/.{0,8}(?:马油袜|油亮|油光|亮面丝袜)/)?.[0] || '';
          if (/白/.test(ctxStr)) return { type: 'oiled_white', label: '白色马油袜', isTights: true };
          if (/肤|肉|裸/.test(ctxStr)) return { type: 'oiled_skin', label: '肤色马油袜', isTights: true };
          return { type: 'oiled_black', label: '黑色马油袜', isTights: true };
        }

        if (/吊带袜|过膝|大腿袜|长筒袜/.test(src)) {
          const hasGarter = /吊带/.test(src);
          const isJkStripe = /三道杠|条纹.*(?:过膝|大腿袜|长筒)|学院.*过膝/.test(src);
          let color = '#24192e', edge = '#140c1d', label = hasGarter ? '黑蕾丝吊带袜' : (isJkStripe ? '条纹过膝袜' : '过膝大腿袜');
          if (/深紫褐|紫褐|紫/.test(src)) {
            color = '#3b1f3e'; edge = '#210e24'; label = '深紫褐过膝袜';
          } else if (/白丝|白色.*(?:过膝|大腿袜|长筒袜|吊带袜)/.test(src)) {
            color = '#f5f1fa'; edge = '#d5cde0'; label = hasGarter ? '白蕾丝吊带袜' : '白色过膝袜';
          } else if (/黑丝|黑色.*(?:过膝|大腿袜|长筒袜|吊带袜)/.test(src)) {
            color = '#1b1623'; edge = '#0c0912'; label = hasGarter ? '黑蕾丝吊带袜' : '黑色过膝袜';
          }
          const goldTrim = /金边|金色滚边|金/.test(src);
          return {
            type: 'thigh_high',
            label: goldTrim ? `${label}(金边)` : label,
            color, edge, goldTrim, hasGarter, isJkStripe,
            isTights: false
          };
        }

        if (/肉丝|肤色.*(?:丝袜|连裤袜)|肉色.*(?:丝袜|连裤袜)/.test(src)) {
          return { type: 'skin_tights', label: '哑光肉丝', isTights: true };
        }

        if (/灰丝|烟灰|灰色.*(?:丝袜|连裤袜)|咖啡丝|棕丝/.test(src)) {
          const isBrown = /咖啡|棕/.test(src);
          return { type: 'gray_tights', label: isBrown ? '咖啡色丝袜' : '烟灰丝袜', isBrown, isTights: true };
        }

        if (/白丝|白色.*(?:连裤袜|丝袜)|纯白.*连裤袜/.test(src)) {
          return { type: 'white_tights', label: '白丝连裤袜', isTights: true };
        }

        return { type: 'black_tights', label: '黑丝连裤袜', isTights: true };
      }

      // ==================== 3. 单独索引「内衣」解析 10 种胖次 ====================
      function parsePantyStyle(text) {
        const s = String(text || '');

        let main = '#fcf9ff', mid = '#f0e8f8', dark = '#d8cae9', stroke = '#b9a3d6', bow = '#c084fc', stripeColor = 'rgba(139,92,246,0.28)';
        if (/黑|墨黑|纯黑|暗黑/.test(s)) {
          main = '#2e2938'; mid = '#211d29'; dark = '#120f18'; stroke = '#5a506e'; bow = /暗红|红/.test(s) ? '#e11d48' : '#a855f7'; stripeColor = 'rgba(255,255,255,0.18)';
        } else if (/酒红|暗红|绯红|深红|红/.test(s)) {
          main = '#ae1642'; mid = '#890f32'; dark = '#58071f'; stroke = '#fb7185'; bow = /金/.test(s) ? '#fbbf24' : '#fda4af'; stripeColor = 'rgba(255,220,230,0.26)';
        } else if (/桃粉|玫红|艳粉/.test(s)) {
          main = '#f472b6'; mid = '#ec4899'; dark = '#be185d'; stroke = '#fbcfe8'; bow = '#ffffff'; stripeColor = 'rgba(255,255,255,0.35)';
        } else if (/粉|樱|浅粉/.test(s)) {
          main = '#fde4f2'; mid = '#fbcfe8'; dark = '#f472b6'; stroke = '#ec4899'; bow = '#ffffff'; stripeColor = 'rgba(236,72,153,0.24)';
        } else if (/墨绿|深绿|绿|薄荷|翠/.test(s)) {
          const light = /薄荷|浅绿/.test(s);
          main = light ? '#b8f7dc' : '#146f69';
          mid = light ? '#6ee7b7' : '#0f544f';
          dark = light ? '#10b981' : '#083330';
          stroke = '#2dd4bf';
          bow = /金/.test(s) ? '#fde047' : '#fef08a';
          stripeColor = 'rgba(255,255,255,0.24)';
        } else if (/藏青|深蓝/.test(s)) {
          main = '#1e3a8a'; mid = '#1d3174'; dark = '#111d4a'; stroke = '#60a5fa'; bow = '#f8fafc'; stripeColor = 'rgba(255,255,255,0.28)';
        } else if (/蓝白|天蓝|浅蓝|蓝|海/.test(s)) {
          main = '#e8f6ff'; mid = '#bae6fd'; dark = '#7dd3fc'; stroke = '#60a5fa'; bow = '#3b82f6'; stripeColor = 'rgba(59,130,246,0.38)';
        } else if (/明黄|鹅黄|黄|柠檬/.test(s)) {
          main = '#fef5ad'; mid = '#fef08a'; dark = '#facc15'; stroke = '#eab308'; bow = '#ffffff'; stripeColor = 'rgba(255,255,255,0.48)';
        } else if (/暖杏|米|杏|奶油|香槟|肉/.test(s)) {
          main = '#fff2e2'; mid = '#fed7aa'; dark = '#fdba74'; stroke = '#fb923c'; bow = '#fff7ed'; stripeColor = 'rgba(251,146,60,0.25)';
        } else if (/紫|薰衣草|丁香/.test(s)) {
          main = '#efe0ff'; mid = '#dfc2ff'; dark = '#c084fc'; stroke = '#a855f7'; bow = '#f472b6'; stripeColor = 'rgba(168,85,247,0.28)';
        } else if (/灰|银/.test(s)) {
          main = '#e2e8f0'; mid = '#cbd5e1'; dark = '#94a3b8'; stroke = '#64748b'; bow = '#f472b6'; stripeColor = 'rgba(255,255,255,0.35)';
        } else if (/象牙|纯白|白|雪/.test(s)) {
          main = '#fffdff'; mid = '#f4eefb'; dark = '#ddd2ed'; stroke = '#c5b1e2'; bow = /紫/.test(s) ? '#a855f7' : (/蓝/.test(s) ? '#60a5fa' : '#f472b6');
        }

        let pantyType = 'classic';
        if (/平角|四角|安全裤|短裤/.test(s)) pantyType = 'boyshort';
        else if (/细带|双带|T字|丁字/.test(s)) pantyType = 'string';
        else if (/镂空|开孔|心形/.test(s)) pantyType = 'hollow';
        else if (/侧腰蕾丝|拼接|侧镂空/.test(s)) pantyType = 'side_lace';
        else if (/猫耳|兔耳|萌系/.test(s)) pantyType = 'cat_ear';
        else if (/垂坠|双丝带/.test(s)) pantyType = 'ribbon_back';
        else if (/系带|绑带/.test(s)) pantyType = 'tie';
        else if (/荷叶边|蓬松|公主|蛋糕/.test(s)) pantyType = 'frill';
        else if (/高叉|性感|轻奢/.test(s)) pantyType = 'highcut';

        let pattern = 'solid';
        if (/条纹|横条/.test(s)) pattern = 'stripes';
        else if (/格纹|格子|格/.test(s)) pattern = 'plaid';
        else if (/小熊|动物/.test(s)) pattern = 'bear';
        else if (/爱心|桃心/.test(s)) pattern = 'hearts';
        else if (/碎花|暗纹|花纹/.test(s)) pattern = 'floral';
        else if (/波点|圆点|印花/.test(s)) pattern = 'dots';

        const hasBow = /蝴蝶结|缎带结/.test(s);
        const hasLace = /蕾丝|花边|荷叶边/.test(s);
        const isSheer = /半透明|透明|薄纱|透视/.test(s);
        const isSatin = /缎面|丝质|丝绸|真丝|轻奢/.test(s);
        const hasJewel = /宝石|吊坠|挂饰|金/.test(s);

        const typeNames = {
          classic: '经典低腰', tie: '侧边系带', frill: '蓬松荷叶边', highcut: '高叉剪裁',
          boyshort: '平角四角', string: '极细双带', hollow: '心形镂空', ribbon_back: '垂坠丝带',
          side_lace: '侧蕾丝拼接', cat_ear: '猫耳萌系'
        };
        const patNames = { solid: '纯色', stripes: '条纹', plaid: '格纹', bear: '小熊', hearts: '爱心', floral: '暗纹', dots: '波点' };

        const tags = [typeNames[pantyType], patNames[pattern]];
        if (hasLace) tags.push('蕾丝');
        if (hasBow) tags.push('蝴蝶结');
        if (isSheer) tags.push('半透');

        return { main, mid, dark, stroke, bow, stripeColor, pantyType, pattern, hasBow, hasLace, isSheer, isSatin, hasJewel, tags };
      }

      // ==================== 4. 精细手办/二次元CG级下半身 + 物理双腿分柱丝袜 + 精工胖次 SVG ====================
      function buildLowerBodySvg(underwearText, clothesText, stripped) {
        const st = parsePantyStyle(underwearText);
        const leg = parseLegwear(clothesText, underwearText);
        const uid = 'cg_' + Math.random().toString(36).slice(2, 7);
        const fillOp = st.isSheer ? '0.74' : '0.98';
        const isThighHigh = leg.type === 'thigh_high';

        // 1. 胖次图案定义
        let patternDef = '';
        if (st.pattern === 'stripes') {
          patternDef = `<pattern id="${uid}_pat" width="18" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="4.6" fill="${st.stripeColor}"/></pattern>`;
        } else if (st.pattern === 'plaid') {
          patternDef = `<pattern id="${uid}_pat" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="2.2" y="6" fill="rgba(255,255,255,0.45)"/><rect width="2.2" height="16" x="6" fill="rgba(255,255,255,0.45)"/></pattern>`;
        } else if (st.pattern === 'dots') {
          patternDef = `<pattern id="${uid}_pat" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2" fill="rgba(255,255,255,0.66)"/></pattern>`;
        } else if (st.pattern === 'hearts') {
          patternDef = `<pattern id="${uid}_pat" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M9.5 13.5 C9.5 13.5 5.2 10.6 5.2 8 C5.2 6.6 6.3 5.6 7.5 5.6 C8.4 5.6 9.1 6.1 9.5 6.8 C9.9 6.1 10.6 5.6 11.5 5.6 C12.7 5.6 13.8 6.6 13.8 8 C13.8 10.6 9.5 13.5 9.5 13.5 Z" fill="rgba(255,255,255,0.5)"/></pattern>`;
        } else if (st.pattern === 'bear') {
          patternDef = `<pattern id="${uid}_pat" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="8.8" cy="8.8" r="2" fill="rgba(146,84,48,0.36)"/><circle cx="15.2" cy="8.8" r="2" fill="rgba(146,84,48,0.36)"/><circle cx="12" cy="12.8" r="4.2" fill="rgba(146,84,48,0.34)"/><circle cx="12" cy="13.8" r="1.5" fill="rgba(255,255,255,0.62)"/></pattern>`;
        } else if (st.pattern === 'floral') {
          patternDef = `<pattern id="${uid}_pat" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="7.5" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="14.2" cy="10" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="13" cy="14" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="9" cy="14" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="7.8" cy="10" r="1.8" fill="rgba(255,255,255,0.36)"/><circle cx="11" cy="11" r="1.4" fill="rgba(253,224,71,0.54)"/></pattern>`;
        }
        const hasPat = st.pattern !== 'solid';

        // 2. 精细手办/芭比级下半身轮廓：纤细腰窝 -> 柔和骨盆胯弧 -> 饱满修长双腿（穿长筒过膝袜时自带绝对领域微勒肉弧度！）
        const lowerBodyPath = isThighHigh ? `
          M122 0
          C121 26 116 52 104 82
          C88 118 75 152 75 190
          C75 224 80 252 84 268
          C85 274 87 279 90 283
          C88 289 90 318 101 360
          L110 400
          L164 400
          C166 352 170 306 173 283
          C171 278 171.5 272 173.5 264
          C176 254 178.4 246 180 245
          C181.6 246 184 254 186.5 264
          C188.5 272 189 278 187 283
          C190 306 194 352 196 400
          L250 400
          L259 360
          C270 318 272 289 270 283
          C273 279 275 274 276 268
          C280 252 285 224 285 190
          C285 152 272 118 256 82
          C244 52 239 26 238 0
          Z
        ` : `
          M122 0
          C121 26 116 52 104 82
          C88 118 75 152 75 190
          C75 234 84 288 100 358
          L110 400
          L164 400
          C166 350 170 298 175 260
          C177.2 249 178.6 246 180 245
          C181.4 246 182.8 249 185 260
          C190 298 194 350 196 400
          L250 400
          L260 358
          C276 288 285 234 285 190
          C285 152 272 118 256 82
          C244 52 239 26 238 0
          Z
        `;

        // 3. 连裤袜专用精准裁剪路径：顶部严格对齐腰带下缘（Q180 120），绝无一像素袜面或渔网超出胯口腰带！
        const tightsClipPath = `M64 104 Q180 120 296 104 L296 404 L64 404 Z`;
        const waistbandPath = `M64 96 Q180 112 296 96 L296 110 Q180 126 64 110 Z`;

        // 4. 构建 12 种无缝单层基底 + 立体柔边丝袜渲染（彻底消除 y=215..245 叠层暗带、消除高光硬端点与胯口溢出）
        function buildTightsStyle(cfg) {
          const {
            baseFill, edgeCol, innerEdgeCol,
            waistFill, waistStroke, meshPatId, meshOp,
            glossy, glossOp, sheenTint
          } = cfg;
          const sheenCol = sheenTint || 'rgba(255,250,255,0.22)';
          return `
            <g clip-path="url(#${uid}_bodyClip)">
              <g clip-path="url(#${uid}_tightsClip)">
                <!-- 单层均匀透肉基底（绝无上下遮罩叠加导致的横条暗带！） -->
                <rect x="64" y="96" width="232" height="310" fill="${baseFill}"/>

                <!-- 外侧胯线到小腿的顺滑连续菲涅尔暗边 -->
                <path d="M96 100 C80 144 75 186 77 234 C80 286 90 342 104 402" fill="none" stroke="${edgeCol}" stroke-width="26" filter="url(#${uid}_blur12)"/>
                <path d="M264 100 C280 144 285 186 283 234 C280 286 270 342 256 402" fill="none" stroke="${edgeCol}" stroke-width="26" filter="url(#${uid}_blur12)"/>

                <!-- 左右腿内侧柔和立体暗边（克制通透，绝不发黑） -->
                <path d="M174 252 C170 302 167 352 164 402" fill="none" stroke="${innerEdgeCol}" stroke-width="14" filter="url(#${uid}_blur10)"/>
                <path d="M186 252 C190 302 193 352 196 402" fill="none" stroke="${innerEdgeCol}" stroke-width="14" filter="url(#${uid}_blur10)"/>

                <!-- 极细微尼龙针织微纹理 -->
                ${meshPatId ? `<rect x="64" y="98" width="232" height="306" fill="url(#${meshPatId})" opacity="${meshOp}"/>` : ''}

                <!-- 丝袜表面三维光泽：纵向渐隐高光，从胯部平滑过渡到大腿，绝无生硬亮斑端点 -->
                ${glossy ? `
                  <ellipse cx="110" cy="182" rx="18" ry="38" transform="rotate(-12 110 182)" fill="rgba(255,252,255,${(glossOp * 0.28).toFixed(2)})" filter="url(#${uid}_blur12)"/>
                  <ellipse cx="250" cy="182" rx="18" ry="38" transform="rotate(12 250 182)" fill="rgba(255,252,255,${(glossOp * 0.28).toFixed(2)})" filter="url(#${uid}_blur12)"/>
                  <path d="M124 196 C122 258 126 330 135 402" fill="none" stroke="url(#${uid}_glossWide)" stroke-width="28" stroke-linecap="round" filter="url(#${uid}_blur12)"/>
                  <path d="M126 208 C124 268 128 334 136 400" fill="none" stroke="url(#${uid}_glossCore)" stroke-width="8" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                  <path d="M127 220 C125 276 129 338 136 398" fill="none" stroke="url(#${uid}_glossEdge)" stroke-width="2" stroke-linecap="round" filter="url(#${uid}_blur1)"/>

                  <path d="M236 196 C238 258 234 330 225 402" fill="none" stroke="url(#${uid}_glossWide)" stroke-width="28" stroke-linecap="round" filter="url(#${uid}_blur12)"/>
                  <path d="M234 208 C236 268 232 334 224 400" fill="none" stroke="url(#${uid}_glossCore)" stroke-width="8" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                  <path d="M233 220 C235 276 231 338 224 398" fill="none" stroke="url(#${uid}_glossEdge)" stroke-width="2" stroke-linecap="round" filter="url(#${uid}_blur1)"/>
                ` : `
                  <ellipse cx="129" cy="316" rx="18" ry="84" transform="rotate(-5 129 316)" fill="${sheenCol}" filter="url(#${uid}_blur12)"/>
                  <ellipse cx="231" cy="316" rx="18" ry="84" transform="rotate(5 231 316)" fill="${sheenCol}" filter="url(#${uid}_blur12)"/>
                `}
              </g>

              <path d="M64 95 Q180 111 296 95" fill="none" stroke="rgba(148,80,72,0.22)" stroke-width="3" filter="url(#${uid}_blur3)"/>
              <path d="${waistbandPath}" fill="${waistFill}"/>
              <path d="M64 98 Q180 114 296 98" fill="none" stroke="${waistStroke}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.55"/>
              <path d="M64 108 Q180 124 296 108" fill="none" stroke="${waistStroke}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.5"/>
            </g>
          `;
        }

        let legwearLayer = '';
        if (leg.type === 'black_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(28, 22, 38, 0.5)',
            edgeCol: 'rgba(10, 7, 16, 0.76)',
            innerEdgeCol: 'rgba(16, 12, 24, 0.44)',
            waistFill: 'rgba(14, 11, 22, 0.9)',
            waistStroke: 'rgba(255,255,255,0.45)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,244,252,0.18)'
          });
        } else if (leg.type === 'white_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(252, 248, 255, 0.56)',
            edgeCol: 'rgba(208, 198, 226, 0.7)',
            innerEdgeCol: 'rgba(216, 206, 232, 0.48)',
            waistFill: 'rgba(252, 248, 255, 0.94)',
            waistStroke: 'rgba(186,174,204,0.65)',
            meshPatId: `${uid}_silkMeshLight`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,255,255,0.42)'
          });
        } else if (leg.type === 'skin_tights') {
          legwearLayer = buildTightsStyle({
            baseFill: 'rgba(232, 184, 162, 0.16)',
            edgeCol: 'rgba(182, 126, 104, 0.34)',
            innerEdgeCol: 'rgba(186, 130, 108, 0.2)',
            waistFill: 'rgba(196, 148, 126, 0.46)',
            waistStroke: 'rgba(255,240,232,0.55)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.07',
            glossy: false,
            sheenTint: 'rgba(255,248,242,0.22)'
          });
        } else if (leg.type === 'gray_tights') {
          const isB = !!leg.isBrown;
          legwearLayer = buildTightsStyle({
            baseFill: isB ? 'rgba(104, 68, 52, 0.46)' : 'rgba(84, 90, 106, 0.46)',
            edgeCol: isB ? 'rgba(56, 32, 22, 0.72)' : 'rgba(42, 46, 60, 0.72)',
            innerEdgeCol: isB ? 'rgba(66, 38, 28, 0.42)' : 'rgba(50, 54, 68, 0.42)',
            waistFill: isB ? 'rgba(62, 38, 28, 0.88)' : 'rgba(46, 50, 62, 0.88)',
            waistStroke: 'rgba(255,255,255,0.4)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.12',
            glossy: false,
            sheenTint: 'rgba(255,250,255,0.18)'
          });
        } else if (leg.type === 'oiled_black' || leg.type === 'oiled_skin' || leg.type === 'oiled_white') {
          const isBlk = leg.type === 'oiled_black';
          const isWht = leg.type === 'oiled_white';
          legwearLayer = buildTightsStyle({
            baseFill: isBlk ? 'rgba(24, 18, 34, 0.54)' : (isWht ? 'rgba(252, 248, 255, 0.54)' : 'rgba(226, 174, 150, 0.2)'),
            edgeCol: isBlk ? 'rgba(8, 6, 14, 0.8)' : (isWht ? 'rgba(206, 196, 226, 0.74)' : 'rgba(182, 124, 102, 0.4)'),
            innerEdgeCol: isBlk ? 'rgba(16, 12, 24, 0.42)' : (isWht ? 'rgba(214, 204, 232, 0.48)' : 'rgba(182, 124, 102, 0.24)'),
            waistFill: isBlk ? 'rgba(10, 8, 18, 0.92)' : (isWht ? 'rgba(255, 252, 255, 0.94)' : 'rgba(202, 148, 122, 0.56)'),
            waistStroke: isWht ? 'rgba(186,174,204,0.6)' : 'rgba(255,255,255,0.45)',
            meshPatId: `${uid}_silkMesh`,
            meshOp: '0.08',
            glossy: true,
            glossOp: isWht ? 0.76 : (isBlk ? 0.86 : 0.72)
          });
        } else if (leg.type === 'fishnet') {
          const netPat = leg.whiteNet ? `url(#${uid}_fishnetWhite)` : `url(#${uid}_fishnetBlack)`;
          const waistCol = leg.whiteNet ? 'rgba(255,252,255,0.92)' : 'rgba(16,12,24,0.92)';
          legwearLayer = `
            <g clip-path="url(#${uid}_bodyClip)">
              <g clip-path="url(#${uid}_tightsClip)">
                <rect x="64" y="100" width="232" height="304" fill="${netPat}"/>
                <path d="M96 100 C80 144 75 186 77 234 C80 286 90 342 104 402" fill="none" stroke="rgba(18,10,24,0.26)" stroke-width="20" filter="url(#${uid}_blur10)"/>
                <path d="M264 100 C280 144 285 186 283 234 C280 286 270 342 256 402" fill="none" stroke="rgba(18,10,24,0.26)" stroke-width="20" filter="url(#${uid}_blur10)"/>
              </g>
              <path d="M64 95 Q180 111 296 95" fill="none" stroke="rgba(148,80,72,0.22)" stroke-width="3" filter="url(#${uid}_blur3)"/>
              <path d="${waistbandPath}" fill="${waistCol}"/>
              <path d="M64 98 Q180 114 296 98" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="0.9" stroke-dasharray="3 2.5"/>
            </g>
          `;
        } else if (leg.type === 'thigh_high') {
          const c = leg.color;
          const e = leg.edge;
          const isWhite = c.toLowerCase().startsWith('#f');
          let topDecor = '';
          if (leg.goldTrim) {
            topDecor = `
              <path d="M74 286 Q128 300 177 285" fill="none" stroke="#eab308" stroke-width="3.2"/>
              <path d="M74 293 Q128 307 177 292" fill="none" stroke="#fde047" stroke-width="1.3" opacity="0.88"/>
              <path d="M183 285 Q232 300 286 286" fill="none" stroke="#eab308" stroke-width="3.2"/>
              <path d="M183 292 Q232 307 286 293" fill="none" stroke="#fde047" stroke-width="1.3" opacity="0.88"/>
            `;
          } else if (leg.isJkStripe) {
            topDecor = `
              <path d="M74 287 Q128 301 177 286" fill="none" stroke="#ffffff" stroke-width="4.2"/>
              <path d="M74 296 Q128 310 177 295" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M74 303 Q128 317 177 302" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M183 286 Q232 301 286 287" fill="none" stroke="#ffffff" stroke-width="4.2"/>
              <path d="M183 295 Q232 310 286 296" fill="none" stroke="#ffffff" stroke-width="2.1"/>
              <path d="M183 302 Q232 317 286 303" fill="none" stroke="#ffffff" stroke-width="2.1"/>
            `;
          } else {
            topDecor = `
              <path d="M74 280 Q128 294 177 279 L177 299 Q128 314 74 300 Z" fill="${e}" opacity="0.72"/>
              <path d="M183 279 Q232 294 286 280 L286 300 Q232 314 183 299 Z" fill="${e}" opacity="0.72"/>
              <path d="M84 283 Q94 276 104 287 Q114 280 124 290 Q134 283 144 291 Q154 283 164 288 Q170 280 176 282" fill="none" stroke="${isWhite ? '#ffffff' : 'rgba(255,255,255,0.68)'}" stroke-width="2.3" stroke-linecap="round"/>
              <path d="M184 282 Q190 280 196 288 Q206 283 216 291 Q226 283 236 290 Q246 280 256 287 Q266 276 276 283" fill="none" stroke="${isWhite ? '#ffffff' : 'rgba(255,255,255,0.68)'}" stroke-width="2.3" stroke-linecap="round"/>
            `;
          }

          legwearLayer = `
            <g clip-path="url(#${uid}_bodyClip)">
              <path d="M80 274 Q128 288 176 274" fill="none" stroke="rgba(164,84,74,0.4)" stroke-width="5" filter="url(#${uid}_blur3)"/>
              <path d="M184 274 Q232 288 280 274" fill="none" stroke="rgba(164,84,74,0.4)" stroke-width="5" filter="url(#${uid}_blur3)"/>
              <ellipse cx="128" cy="264" rx="26" ry="8" fill="rgba(255,250,245,0.48)" filter="url(#${uid}_blur4)"/>
              <ellipse cx="232" cy="264" rx="26" ry="8" fill="rgba(255,250,245,0.48)" filter="url(#${uid}_blur4)"/>

              <path d="M74 280 Q128 294 177 279 L177 404 L74 404 Z" fill="url(#${uid}_sockLGrad)"/>
              <path d="M183 279 Q232 294 286 280 L286 404 L183 404 Z" fill="url(#${uid}_sockRGrad)"/>
              <path d="M74 280 Q128 294 177 279 L177 404 L74 404 Z" fill="url(#${uid}_silkMesh)" opacity="0.18"/>
              <path d="M183 279 Q232 294 286 280 L286 404 L183 404 Z" fill="url(#${uid}_silkMesh)" opacity="0.18"/>
              ${topDecor}
              <ellipse cx="130" cy="348" rx="16" ry="48" transform="rotate(-4 130 348)" fill="rgba(255,255,255,${isWhite ? '0.46' : '0.18'})" filter="url(#${uid}_blur10)"/>
              <ellipse cx="230" cy="348" rx="16" ry="48" transform="rotate(4 230 348)" fill="rgba(255,255,255,${isWhite ? '0.46' : '0.18'})" filter="url(#${uid}_blur10)"/>
              ${leg.hasGarter ? `
                <g stroke="${isWhite ? '#e9d5ff' : '#1b1526'}" stroke-width="3.4" fill="none">
                  <path d="M116 140 C115 190 118 238 121 285"/>
                  <path d="M244 140 C245 190 242 238 239 285"/>
                </g>
                <g fill="#fbbf24" stroke="#78350f" stroke-width="0.8">
                  <rect x="117" y="276" width="8" height="10" rx="2"/>
                  <rect x="235" y="276" width="8" height="10" rx="2"/>
                </g>
              ` : ''}
            </g>
          `;
        }

        // 5. 精工胖次层（穿着态：带立体受光/松紧压痕/织物褶皱；褪下态：严格贴合双腿外廓与腿缝拉伸感！）
        let pantyMarkup = '';

        if (stripped) {
          // 褪至大腿中段的立体缠绕褶皱胖次（严格贴合大腿轮廓，中间跨过腿缝时有自然下垂与褶皱张力）
          const slippedPath = `
            M92 302
            C116 309 148 313 180 315
            C212 313 244 309 268 302
            C269 314 267 327 263 338
            C238 346 210 347 180 343
            C150 347 122 346 97 338
            C93 327 91 314 92 302 Z
          `;
          pantyMarkup = `
            <g id="panty-hit" class="panty-interactive">
              <!-- 投射在双腿/丝袜上的立体遮蔽阴影 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <path d="M90 307 C118 315 148 319 180 321 C212 319 242 315 270 307 L265 346 C238 354 210 355 180 351 C150 355 122 354 95 346 Z"
                      fill="rgba(58,24,28,0.34)" filter="url(#${uid}_blur6)"/>
              </g>
              <!-- 主布料 -->
              <path d="${slippedPath}" fill="url(#${uid}_fabric)" fill-opacity="${fillOp}" stroke="${st.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
              ${hasPat ? `<path d="${slippedPath}" fill="url(#${uid}_pat)" opacity="0.86"/>` : ''}
              <path d="${slippedPath}" fill="url(#${uid}_panty3d)"/>
              <path d="${slippedPath}" fill="url(#${uid}_sheen)"/>
              <!-- 松紧卷边与自然堆叠褶皱 -->
              <path d="M94 306 C122 313 152 317 180 319 C208 317 238 313 266 306" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" stroke-linecap="round"/>
              <path d="M95 316 C126 324 156 326 180 325 C204 326 234 324 265 316" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="1.4" stroke-linecap="round"/>
              <path d="M97 328 C126 336 156 337 180 334 C204 337 234 336 263 328" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.3" stroke-linecap="round"/>
              <!-- 腿缝处布料轻微凹陷张力折痕 -->
              <path d="M168 314 C174 326 176 336 180 342 C184 336 186 326 192 314" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.3" stroke-linecap="round"/>
              ${st.hasBow ? `
                <g id="panty-bow" class="panty-interactive">
                  <path d="M180 318 C168 310 162 318 169 325 C173 328 177 324 180 321 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.24)" stroke-width="0.9"/>
                  <path d="M180 318 C192 310 198 318 191 325 C187 328 183 324 180 321 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.24)" stroke-width="0.9"/>
                  <circle cx="180" cy="320" r="3.6" fill="${st.hasJewel ? '#fde047' : st.bow}" stroke="rgba(255,255,255,0.8)" stroke-width="1"/>
                </g>
              ` : ''}
            </g>
          `;
        } else {
          // 正常穿着态：精细贴合骨盆弧度 + 立体阴影与褶皱
          let pantyPath = `M86 122 Q180 142 274 122 C273 144 260 168 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C100 168 87 144 86 122 Z`;
          let pantyExtra = '';
          let pantyCutout = '';
          let pantyStitches = `
            <path d="M88 127 Q180 147 272 127" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
            <path d="M90 140 C104 168 136 210 164 246" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
            <path d="M270 140 C256 168 224 210 196 246" fill="none" stroke="rgba(0,0,0,0.16)" stroke-width="1.1" stroke-dasharray="3 2.5"/>
          `;

          if (st.pantyType === 'boyshort') {
            pantyPath = `M85 119 Q180 135 275 119 C282 153 284 190 282 224 Q242 234 200 228 Q188 242 180 246 Q172 242 160 228 Q118 234 78 224 C76 190 78 153 85 119 Z`;
            pantyStitches = `
              <path d="M85 119 Q180 135 275 119 L276 130 Q180 146 84 130 Z" fill="${st.stroke}" opacity="0.65"/>
              <path d="M79 219 Q118 229 160 223 M281 219 Q242 229 200 223" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="2.1" stroke-dasharray="4 3"/>
            `;
          } else if (st.pantyType === 'string') {
            pantyPath = `M112 134 Q180 150 248 134 C238 168 212 210 195 248 Q180 255 165 248 C148 210 122 168 112 134 Z`;
            pantyStitches = `
              <path d="M82 118 Q98 128 112 134 M80 130 Q96 137 111 140" fill="none" stroke="${st.stroke}" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M278 118 Q262 128 248 134 M280 130 Q264 137 249 140" fill="none" stroke="${st.stroke}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="112" cy="136" r="4" fill="none" stroke="#fbbf24" stroke-width="1.9"/>
              <circle cx="248" cy="136" r="4" fill="none" stroke="#fbbf24" stroke-width="1.9"/>
            `;
          } else if (st.pantyType === 'hollow') {
            pantyPath = `M86 120 Q180 140 274 120 C272 144 258 168 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C102 168 88 144 86 120 Z`;
            pantyCutout = `
              <path d="M180 178 C180 178 165 167 165 157 C165 151 169 147 174 147 C177 147 179 149 180 151 C181 149 183 147 186 147 C191 147 195 151 195 157 C195 167 180 178 180 178 Z"
                    fill="#fbe0d4" stroke="rgba(255,255,255,0.92)" stroke-width="1.8"/>
              <path d="M169 154 L191 165 M191 154 L169 165" fill="none" stroke="${st.bow}" stroke-width="1.5" opacity="0.85"/>
            `;
            pantyExtra = `<path d="M88 122 Q180 142 272 122" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="3.2" stroke-dasharray="4 3" stroke-linecap="round"/>`;
          } else if (st.pantyType === 'side_lace') {
            pantyPath = `M118 126 Q180 142 242 126 C238 166 218 208 198 248 Q180 255 162 248 C142 208 122 166 118 126 Z`;
            pantyExtra = `
              <path d="M84 116 Q102 122 118 126 C122 160 138 196 158 242 C126 200 90 158 84 116 Z" fill="${st.main}" fill-opacity="0.34" stroke="rgba(255,255,255,0.76)" stroke-width="1.4" stroke-dasharray="3 2"/>
              <path d="M276 116 Q258 122 242 126 C238 160 222 196 202 242 C234 200 270 158 276 116 Z" fill="${st.main}" fill-opacity="0.34" stroke="rgba(255,255,255,0.76)" stroke-width="1.4" stroke-dasharray="3 2"/>
            `;
          } else if (st.pantyType === 'cat_ear') {
            pantyPath = `M86 124 Q132 136 156 136 L166 120 L176 136 L184 136 L194 120 L204 136 Q228 136 274 124 C272 148 258 170 238 194 C220 214 206 234 197 248 Q180 255 163 248 C154 234 140 214 122 194 C102 170 88 148 86 124 Z`;
            pantyExtra = `
              <path d="M161 132 L166 124 L171 132 Z M189 132 L194 124 L199 132 Z" fill="#fda4af" opacity="0.88"/>
              <circle cx="171" cy="150" r="2.1" fill="rgba(90,50,40,0.65)"/>
              <circle cx="189" cy="150" r="2.1" fill="rgba(90,50,40,0.65)"/>
              <path d="M176 155 Q180 159 184 155" fill="none" stroke="rgba(90,50,40,0.6)" stroke-width="1.4" stroke-linecap="round"/>
            `;
          } else if (st.pantyType === 'highcut') {
            pantyPath = `M84 112 Q180 140 276 112 C266 148 232 194 198 248 Q180 255 162 248 C128 194 94 148 84 112 Z`;
            pantyExtra = `
              <path d="M86 116 C102 154 136 198 162 248" fill="none" stroke="rgba(255,255,255,0.66)" stroke-width="2.4" stroke-dasharray="4 3"/>
              <path d="M274 116 C258 154 224 198 198 248" fill="none" stroke="rgba(255,255,255,0.66)" stroke-width="2.4" stroke-dasharray="4 3"/>
            `;
          } else if (st.pantyType === 'frill') {
            pantyExtra = `
              <path d="M84 123 Q96 113 108 126 Q120 116 132 130 Q144 120 156 133 Q168 123 180 135 Q192 123 204 133 Q216 120 228 130 Q240 116 252 126 Q264 113 276 123"
                    fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="5.8" stroke-linecap="round"/>
              <path d="M90 146 C108 178 134 212 162 248" fill="none" stroke="rgba(255,255,255,0.86)" stroke-width="4.6" stroke-dasharray="7 3" stroke-linecap="round"/>
              <path d="M270 146 C252 178 226 212 198 248" fill="none" stroke="rgba(255,255,255,0.86)" stroke-width="4.6" stroke-dasharray="7 3" stroke-linecap="round"/>
            `;
          } else if (st.pantyType === 'ribbon_back') {
            pantyExtra = `
              <path d="M87 124 Q180 144 273 124" fill="none" stroke="${st.bow}" stroke-width="3.2" opacity="0.9"/>
              <path d="M102 134 C94 168 92 202 98 234 M258 134 C266 168 268 202 262 234" fill="none" stroke="${st.bow}" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="102" cy="134" r="3.6" fill="${st.bow}" stroke="#fff" stroke-width="1"/>
              <circle cx="258" cy="134" r="3.6" fill="${st.bow}" stroke="#fff" stroke-width="1"/>
            `;
          } else if (st.hasLace) {
            pantyExtra = `
              <path d="M87 122 Q99 115 111 126 Q123 119 135 130 Q147 123 159 133 Q171 126 180 135 Q189 126 201 133 Q213 123 225 130 Q237 119 249 126 Q261 115 273 122"
                    fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="2.6" stroke-linecap="round"/>
            `;
          }

          const sideTies = (st.pantyType === 'tie') ? `
            <g stroke="${st.bow}" stroke-width="2.5" fill="none" stroke-linecap="round">
              <path d="M86 126 C70 118 64 129 72 137 C78 142 84 133 86 126"/>
              <path d="M84 131 C72 150 67 172 70 192"/>
              <path d="M85 131 C78 154 76 172 80 187"/>
              <path d="M274 126 C290 118 296 129 288 137 C282 142 276 133 274 126"/>
              <path d="M276 131 C288 150 293 172 290 192"/>
              <path d="M275 131 C282 154 284 172 280 187"/>
            </g>
          ` : '';

          const pantyBow = st.hasBow ? `
            <g id="panty-bow" class="panty-interactive" role="button" tabindex="0">
              <path d="M180 139 C166 127 157 138 166 146 C172 151 177 145 180 142 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.22)" stroke-width="0.9"/>
              <path d="M180 139 C194 127 203 138 194 146 C188 151 183 145 180 142 Z" fill="${st.bow}" stroke="rgba(0,0,0,0.22)" stroke-width="0.9"/>
              <path d="M178 143 C174 152 170 160 167 165" fill="none" stroke="${st.bow}" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M182 143 C186 152 190 160 193 165" fill="none" stroke="${st.bow}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="180" cy="141" r="4.2" fill="${st.hasJewel ? '#fde047' : st.bow}" stroke="rgba(255,255,255,0.8)" stroke-width="1.1"/>
            </g>
          ` : '';

          pantyMarkup = `
            <g id="panty-hit" class="panty-interactive">
              <!-- 胖次边缘压肤柔和投影 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <path d="${pantyPath}" transform="translate(0, 3.5)" fill="rgba(116,56,52,0.26)" filter="url(#${uid}_blur4)"/>
              </g>
              <path d="${pantyPath}" fill="url(#${uid}_fabric)" fill-opacity="${fillOp}" stroke="${st.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
              ${hasPat ? `<path d="${pantyPath}" fill="url(#${uid}_pat)" opacity="0.88"/>` : ''}
              <path d="${pantyPath}" fill="url(#${uid}_panty3d)"/>
              <path d="${pantyPath}" fill="url(#${uid}_sheen)"/>
              <!-- 细腻布料自然张力褶皱与中缝柔光 -->
              <path d="M138 158 Q180 171 222 158" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.3" stroke-linecap="round"/>
              <path d="M150 184 Q180 195 210 184" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="1.2" stroke-linecap="round"/>
              <path d="M162 214 Q180 222 198 214" fill="none" stroke="rgba(0,0,0,0.1)" stroke-width="1.1" stroke-linecap="round"/>
              <path d="M167 224 Q180 230 193 224" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="2.5 2.5"/>
              ${pantyCutout}
              ${pantyStitches}
              ${pantyExtra}
              ${sideTies}
            </g>
            ${pantyBow}
          `;
        }

        return {
          tags: [...st.tags, leg.label],
          legLabel: leg.label,
          svg: `
            <svg viewBox="0 0 360 400" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <filter id="${uid}_blur1" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="1.2"/></filter>
                <filter id="${uid}_blur3" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="2.8"/></filter>
                <filter id="${uid}_blur4" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="4.2"/></filter>
                <filter id="${uid}_blur6" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="6.5"/></filter>
                <filter id="${uid}_blur10" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="10"/></filter>
                <filter id="${uid}_blur12" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="400"><feGaussianBlur stdDeviation="13"/></filter>

                <clipPath id="${uid}_bodyClip"><path d="${lowerBodyPath}"/></clipPath>
                <clipPath id="${uid}_tightsClip"><path d="${tightsClipPath}"/></clipPath>

                <!-- 上胯与双腿圆柱无缝柔边衔接遮罩（彻底消除横切接缝！） -->
                <linearGradient id="${uid}_hipMaskG" x1="0" y1="212" x2="0" y2="254" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff"/>
                  <stop offset="100%" stop-color="#000000"/>
                </linearGradient>
                <mask id="${uid}_hipMask">
                  <rect x="0" y="0" width="360" height="256" fill="url(#${uid}_hipMaskG)"/>
                </mask>
                <linearGradient id="${uid}_legMaskG" x1="0" y1="212" x2="0" y2="254" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#000000"/>
                  <stop offset="100%" stop-color="#ffffff"/>
                </linearGradient>
                <mask id="${uid}_legMask">
                  <rect x="0" y="210" width="360" height="196" fill="url(#${uid}_legMaskG)"/>
                </mask>

                <pattern id="${uid}_silkMesh" width="5.5" height="5.5" patternUnits="userSpaceOnUse">
                  <path d="M0 5.5 L5.5 0 M0 0 L5.5 5.5" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="0.55"/>
                </pattern>
                <pattern id="${uid}_silkMeshLight" width="5.5" height="5.5" patternUnits="userSpaceOnUse">
                  <path d="M0 5.5 L5.5 0 M0 0 L5.5 5.5" fill="none" stroke="rgba(176,162,196,0.3)" stroke-width="0.55"/>
                </pattern>
                <pattern id="${uid}_fishnetBlack" width="13" height="13" patternUnits="userSpaceOnUse">
                  <path d="M0 6.5 L6.5 0 L13 6.5 L6.5 13 Z" fill="none" stroke="rgba(14,10,20,0.82)" stroke-width="1.25"/>
                </pattern>
                <pattern id="${uid}_fishnetWhite" width="13" height="13" patternUnits="userSpaceOnUse">
                  <path d="M0 6.5 L6.5 0 L13 6.5 L6.5 13 Z" fill="none" stroke="rgba(255,250,255,0.86)" stroke-width="1.25"/>
                </pattern>

                <!-- 精致手办/二次元CG多层次通透肌肤渐变 -->
                <linearGradient id="${uid}_skin" x1="72" y1="0" x2="288" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#d99484"/>
                  <stop offset="10%" stop-color="#eeb3a2"/>
                  <stop offset="26%" stop-color="#fbd5c5"/>
                  <stop offset="50%" stop-color="#fff3ec"/>
                  <stop offset="74%" stop-color="#fbd5c5"/>
                  <stop offset="90%" stop-color="#eeb3a2"/>
                  <stop offset="100%" stop-color="#d99484"/>
                </linearGradient>
                <linearGradient id="${uid}_skinVert" x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(164,92,84,0.16)"/>
                  <stop offset="18%" stop-color="rgba(255,255,255,0.06)"/>
                  <stop offset="58%" stop-color="rgba(255,255,255,0)"/>
                  <stop offset="100%" stop-color="rgba(144,76,72,0.18)"/>
                </linearGradient>
                <!-- 左右大腿独立肌肤3D圆柱受光（让光腿也有精致手办般的圆润立体感！） -->
                <linearGradient id="${uid}_skinLegL" x1="78" y1="0" x2="178" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(194,120,108,0.2)"/>
                  <stop offset="22%" stop-color="rgba(255,244,238,0.08)"/>
                  <stop offset="48%" stop-color="rgba(255,252,248,0.38)"/>
                  <stop offset="78%" stop-color="rgba(220,148,136,0.12)"/>
                  <stop offset="100%" stop-color="rgba(190,116,106,0.18)"/>
                </linearGradient>
                <linearGradient id="${uid}_skinLegR" x1="182" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(190,116,106,0.18)"/>
                  <stop offset="22%" stop-color="rgba(220,148,136,0.12)"/>
                  <stop offset="52%" stop-color="rgba(255,252,248,0.38)"/>
                  <stop offset="78%" stop-color="rgba(255,244,238,0.08)"/>
                  <stop offset="100%" stop-color="rgba(194,120,108,0.2)"/>
                </linearGradient>
                <radialGradient id="${uid}_blush" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#fb7185" stop-opacity="0.22"/>
                  <stop offset="65%" stop-color="#fda4af" stop-opacity="0.08"/>
                  <stop offset="100%" stop-color="#fb7185" stop-opacity="0"/>
                </radialGradient>

                <!-- 马油袜纵向渐隐油亮高光渐变（从胯部0透明平滑过渡到大腿，彻底消除亮斑断层） -->
                <linearGradient id="${uid}_glossWide" x1="0" y1="194" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="28%" stop-color="#fff8fc" stop-opacity="0.32"/>
                  <stop offset="65%" stop-color="#ffffff" stop-opacity="0.28"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.16"/>
                </linearGradient>
                <linearGradient id="${uid}_glossCore" x1="0" y1="206" x2="0" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="28%" stop-color="#ffffff" stop-opacity="0.58"/>
                  <stop offset="68%" stop-color="#ffffff" stop-opacity="0.5"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.28"/>
                </linearGradient>
                <linearGradient id="${uid}_glossEdge" x1="0" y1="218" x2="0" y2="398" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
                  <stop offset="30%" stop-color="#ffffff" stop-opacity="0.68"/>
                  <stop offset="72%" stop-color="#ffffff" stop-opacity="0.52"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.24"/>
                </linearGradient>

                <!-- 过膝大腿袜左右腿各自独立3D圆柱渐变 -->
                <linearGradient id="${uid}_sockLGrad" x1="82" y1="0" x2="176" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="${leg.edge || '#140b1d'}"/>
                  <stop offset="26%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="54%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="100%" stop-color="${leg.edge || '#140b1d'}"/>
                </linearGradient>
                <linearGradient id="${uid}_sockRGrad" x1="184" y1="0" x2="278" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="${leg.edge || '#140b1d'}"/>
                  <stop offset="46%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="74%" stop-color="${leg.color || '#3b1f3e'}"/>
                  <stop offset="100%" stop-color="${leg.edge || '#140b1d'}"/>
                </linearGradient>

                <!-- 胖次立体受光渐变 -->
                <linearGradient id="${uid}_fabric" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="${st.main}"/>
                  <stop offset="52%" stop-color="${st.mid}"/>
                  <stop offset="100%" stop-color="${st.dark}"/>
                </linearGradient>
                <linearGradient id="${uid}_panty3d" x1="84" y1="0" x2="276" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="rgba(0,0,0,0.22)"/>
                  <stop offset="22%" stop-color="rgba(255,255,255,0.06)"/>
                  <stop offset="50%" stop-color="rgba(255,255,255,0.2)"/>
                  <stop offset="78%" stop-color="rgba(255,255,255,0.04)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0.22)"/>
                </linearGradient>
                <linearGradient id="${uid}_sheen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="rgba(255,255,255,${st.isSatin ? '0.46' : '0.18'})"/>
                  <stop offset="48%" stop-color="rgba(255,255,255,0.02)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0.22)"/>
                </linearGradient>
                ${patternDef}
              </defs>

              <!-- 1. 手办级无缝肌肤底层 -->
              <path d="${lowerBodyPath}" fill="url(#${uid}_skin)"/>
              <path d="${lowerBodyPath}" fill="url(#${uid}_skinVert)"/>

              <!-- 2. 精细手办/二次元CG多层次人体光影与解剖塑形 -->
              <g clip-path="url(#${uid}_bodyClip)">
                <!-- 左右大腿独立圆柱立体光影（无任何横切接缝！） -->
                <rect x="64" y="210" width="116" height="196" fill="url(#${uid}_skinLegL)" mask="url(#${uid}_legMask)"/>
                <rect x="180" y="210" width="116" height="196" fill="url(#${uid}_skinLegR)" mask="url(#${uid}_legMask)"/>

                <!-- 环境紫调边缘反光（让人物真实融入暗紫舞台光感） -->
                <path d="${lowerBodyPath}" fill="none" stroke="rgba(216,180,254,0.28)" stroke-width="5" filter="url(#${uid}_blur4)"/>

                <!-- 纤腰两侧收束柔影 + 小腹柔润饱满高光 -->
                <ellipse cx="114" cy="36" rx="14" ry="38" transform="rotate(-12 114 36)" fill="rgba(164,88,80,0.22)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="246" cy="36" rx="14" ry="38" transform="rotate(12 246 36)" fill="rgba(164,88,80,0.22)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="180" cy="144" rx="44" ry="32" fill="rgba(255,252,248,0.34)" filter="url(#${uid}_blur12)"/>

                <!-- 腹部中线（腹白线）与立体精致肚脐 -->
                <path d="M180 4 C180 22 180 40 180 54" fill="none" stroke="rgba(166,94,86,0.22)" stroke-width="2.6" stroke-linecap="round" filter="url(#${uid}_blur3)"/>
                <ellipse cx="180" cy="64" rx="4.6" ry="6.4" fill="rgba(162,88,78,0.24)" filter="url(#${uid}_blur3)"/>
                <path d="M177.2 61 Q180 68.5 182.8 61" fill="none" stroke="rgba(148,74,66,0.56)" stroke-width="1.65" stroke-linecap="round"/>
                <path d="M178.2 69.5 Q180 71.5 181.8 69.5" fill="none" stroke="rgba(255,252,248,0.7)" stroke-width="1.2" stroke-linecap="round"/>

                <!-- 精致髂骨/盆骨高光 + 清透暖粉腹股沟柔线（明亮通透，绝不发黑） -->
                <ellipse cx="109" cy="126" rx="12" ry="24" transform="rotate(-18 109 126)" fill="rgba(255,252,248,0.44)" filter="url(#${uid}_blur6)"/>
                <ellipse cx="251" cy="126" rx="12" ry="24" transform="rotate(18 251 126)" fill="rgba(255,252,248,0.44)" filter="url(#${uid}_blur6)"/>
                <path d="M108 134 C124 168 145 202 169 236" fill="none" stroke="rgba(196,118,108,0.16)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M252 134 C236 168 215 202 191 236" fill="none" stroke="rgba(196,118,108,0.16)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>

                <!-- 二次元精细手办式圆润“小馒头”体积受光与柔桃红过渡（饱满柔和、克制干净） -->
                <ellipse cx="180" cy="204" rx="26" ry="30" fill="rgba(255,251,248,0.52)" filter="url(#${uid}_blur6)"/>
                <ellipse cx="180" cy="222" rx="17" ry="18" fill="rgba(251,146,162,0.16)" filter="url(#${uid}_blur6)"/>
                <path d="M164 233 Q172 243 179 244 M196 233 Q188 243 181 244" fill="none" stroke="rgba(182,106,98,0.28)" stroke-width="1.4" stroke-linecap="round" filter="url(#${uid}_blur1)"/>

                <!-- 胯侧与大腿前侧暖桃红次表面散射红晕（SSS通透血色感） -->
                <ellipse cx="116" cy="202" rx="34" ry="28" fill="url(#${uid}_blush)"/>
                <ellipse cx="244" cy="202" rx="34" ry="28" fill="url(#${uid}_blush)"/>
                <ellipse cx="132" cy="284" rx="26" ry="40" fill="url(#${uid}_blush)" opacity="0.54"/>
                <ellipse cx="228" cy="284" rx="26" ry="40" fill="url(#${uid}_blush)" opacity="0.54"/>

                <!-- 大腿前侧股四头肌与缝匠肌柔滑雕塑高光 + 极浅肌理过渡（丰富光腿立体细节） -->
                <ellipse cx="128" cy="316" rx="17" ry="78" transform="rotate(-5 128 316)" fill="rgba(255,253,250,0.48)" filter="url(#${uid}_blur10)"/>
                <ellipse cx="232" cy="316" rx="17" ry="78" transform="rotate(5 232 316)" fill="rgba(255,253,250,0.48)" filter="url(#${uid}_blur10)"/>
                <path d="M104 226 C116 266 134 316 150 378" fill="none" stroke="rgba(196,118,108,0.13)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M256 226 C244 266 226 316 210 378" fill="none" stroke="rgba(196,118,108,0.13)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}_blur6)"/>
                <path d="M84 224 C86 276 96 334 108 394" fill="none" stroke="rgba(255,244,248,0.34)" stroke-width="3.5" stroke-linecap="round" filter="url(#${uid}_blur4)"/>
                <path d="M276 224 C274 276 264 334 252 394" fill="none" stroke="rgba(255,244,248,0.34)" stroke-width="3.5" stroke-linecap="round" filter="url(#${uid}_blur4)"/>

                <!-- 腿缝内侧清透暖影（大幅调浅，绝不发黑！） -->
                <path d="M173 250 C171 300 168 352 165 400" fill="none" stroke="rgba(186,112,102,0.15)" stroke-width="7.5" filter="url(#${uid}_blur6)"/>
                <path d="M187 250 C189 300 192 352 195 400" fill="none" stroke="rgba(186,112,102,0.15)" stroke-width="7.5" filter="url(#${uid}_blur6)"/>
              </g>

              <!-- 3. 二次元暖棕细腻外轮廓线稿 -->
              <path d="${lowerBodyPath}" fill="none" stroke="rgba(142, 74, 70, 0.5)" stroke-width="1.4"/>

              <!-- 4. 物理双腿分柱丝袜层 -->
              ${legwearLayer}

              <!-- 5. 精工胖次层（穿着态 / 褪至大腿立体褶皱态） -->
              ${pantyMarkup}
            </svg>
          `
        };
      }

  function playPeekTone(type) {
    try {
      const Ctx = (uiWin && (uiWin.AudioContext || uiWin.webkitAudioContext)) || window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!peekAudioCtx) peekAudioCtx = new Ctx();
      if (peekAudioCtx.state === 'suspended') peekAudioCtx.resume().catch(() => {});
      const now = peekAudioCtx.currentTime;
      if (type === 'rustle') {
        const len = Math.floor(peekAudioCtx.sampleRate * 0.055);
        const buf = peekAudioCtx.createBuffer(1, len, peekAudioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
        const src = peekAudioCtx.createBufferSource();
        src.buffer = buf;
        const flt = peekAudioCtx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = 1750;
        const g = peekAudioCtx.createGain();
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        src.connect(flt).connect(g).connect(peekAudioCtx.destination);
        src.start(now);
      } else {
        const osc = peekAudioCtx.createOscillator();
        const g = peekAudioCtx.createGain();
        osc.type = type === 'deny' ? 'triangle' : 'sine';
        const f1 = type === 'deny' ? 190 : type === 'strip' ? 390 : 520;
        const f2 = type === 'deny' ? 135 : type === 'strip' ? 620 : 780;
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.16);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g).connect(peekAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    } catch {}
  }

  function detectSkirtPalette(clothesText) {
    const t = String(clothesText || '');
    if (/黑.*裙|深灰.*裙|暗.*裙/.test(t)) return { light: '#353147', mid: '#262336', shadow: '#191626', trim: '#a855f7' };
    if (/藏青|海军|蓝.*裙/.test(t)) return { light: '#3b4a7a', mid: '#2a365e', shadow: '#1c2544', trim: '#f8fafc' };
    if (/红.*裙|酒红.*裙/.test(t)) return { light: '#8b2948', mid: '#6e1d38', shadow: '#4c1125', trim: '#facc15' };
    if (/格.*裙|格纹/.test(t)) return { light: '#dcd4eb', mid: '#c4b8db', shadow: '#9c8db8', trim: '#7e22ce' };
    return { light: '#f8f6fc', mid: '#ebe6f5', shadow: '#cfc6e3', trim: '#eab308' };
  }

  function bindGarmentMiniGame() {
    if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; }
    const stage = $id('st-peek-stage');
    const canvas = $id('st-peek-canvas');
    if (!stage || !canvas) return;

    const svgWrap = $id('st-peek-svg-wrap');
    const toastEl = $id('st-peek-toast');
    const badgeEl = $id('st-peek-badge');
    const tagsEl = $id('st-peek-tags');
    const descEl = $id('st-peek-desc');
    const liftBtn = $id('st-peek-lift-btn');
    const stripBtn = $id('st-peek-strip-btn');

    const sealed = stage.dataset.sealed === '1';
    const depth = Number(stage.dataset.depth) || 0;
    const underwear = stage.dataset.underwear || '未暴露';
    const clothes = stage.dataset.clothes || '';
    const skirtPal = detectSkirtPalette(clothes);

    let toastTimer = null;
    const showToast = (msg, ms = 1800) => {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
    };

    // 渲染精绘下半身 + 丝袜 + 胖次 SVG（未暴露时绝不渲染底层）
    const renderBodySvg = () => {
      if (sealed || !svgWrap) return;
      const stripped = state.privacyRevealed && depth > 100 && state.privacyStripped;
      const res = buildLowerBodySvg(underwear, clothes, stripped);
      svgWrap.innerHTML = res.svg;
      if (tagsEl) tagsEl.textContent = res.tags.slice(0, 4).join(' · ');

      const hit = svgWrap.querySelector('#panty-hit');
      const bow = svgWrap.querySelector('#panty-bow');
      const onPantyTap = ev => {
        ev.stopPropagation();
        if (!state.privacyRevealed) return;
        playPeekTone('chime');
        if (stripped) {
          showToast(depth > 125 ? '「……唔，视线好烫……随你喜欢……」' : '「……已经褪下来了，不要一直盯着看……」');
        } else {
          showToast(depth > 100 ? '「……嗯？想再进一步的话，可以试试褪下哦……」' : '「……别乱碰那里啦……」');
        }
      };
      if (hit) hit.addEventListener('click', onPantyTap);
      if (bow) bow.addEventListener('click', ev => {
        ev.stopPropagation();
        if (!state.privacyRevealed) return;
        playPeekTone('chime');
        showToast('轻触了蝴蝶结，布料微微颤动了一下…');
      });
    };

    const syncControls = () => {
      const isRev = !sealed && state.privacyRevealed;
      const isStr = isRev && depth > 100 && state.privacyStripped;
      if (badgeEl) {
        badgeEl.textContent = sealed
          ? '🔒 未暴露 · 拖不动'
          : isStr
            ? '已褪下胖次'
            : isRev
              ? '向下拉整理裙摆'
              : '按住裙摆向上掀';
      }
      if (descEl) {
        descEl.classList.toggle('muted', sealed || !isRev);
        descEl.textContent = sealed
          ? '当前处于未暴露状态，裙摆被牢牢压住无法掀起。'
          : isRev
            ? underwear
            : '向上掀起裙摆后查看当前胖次样式描写…';
      }
      if (liftBtn) {
        liftBtn.disabled = sealed;
        liftBtn.textContent = sealed ? '尚未暴露 · 无法掀开' : isRev ? '整理放下裙摆' : '一键掀开裙摆';
      }
      if (stripBtn) {
        const canStrip = !sealed && isRev && depth > 100;
        stripBtn.disabled = !canStrip;
        stripBtn.classList.toggle('active', isStr);
        stripBtn.textContent = sealed ? '尚未暴露' : depth > 100 ? (isStr ? '帮她穿回胖次' : '褪下胖次') : '深度>100可褪下';
      }
    };

    renderBodySvg();
    syncControls();

    // 2D 软体百褶裙物理网格
    const ctx = canvas.getContext('2d');
    const COLS = 11;
    const ROWS = 8;
    const rect = stage.getBoundingClientRect();
    const width = Math.max(220, Math.round(rect.width || 292));
    const height = Math.max(260, Math.round(rect.height || 318));
    const dpr = Math.min((uiWin && uiWin.devicePixelRatio) || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const restTop = 0;
    const restBottom = height * 0.96;
    const pts = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        const v = r / (ROWS - 1);
        const x = u * width;
        const y = restTop + v * (restBottom - restTop);
        pts.push({ x, y, vx: 0, vy: 0, rx: x, ry: y, u, v });
      }
    }
    const idx = (r, c) => r * COLS + c;

    let dragging = false;
    let activePid = null;
    let dragX = width / 2;
    let dragStartY = 0;
    let dragStartLift = 0;
    let targetLift = (!sealed && state.privacyRevealed) ? 1 : 0;
    let currentLift = targetLift;
    let sealedShake = 0;
    let lastRustleAt = 0;
    const sparkles = [];

    if (currentLift > 0.5) {
      for (const p of pts) p.y = p.ry * 0.14;
    }

    const spawnSparkles = (cx, cy, n = 12) => {
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * 2.2;
        sparkles.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.6, life: 1, r: 1.8 + Math.random() * 2, col: i % 2 ? '#f472b6' : '#fde68a' });
      }
    };

    const setRevealed = next => {
      if (sealed) return;
      const changed = state.privacyRevealed !== next;
      state.privacyRevealed = next;
      if (!next) state.privacyStripped = false;
      targetLift = next ? 1 : 0;
      renderBodySvg();
      syncControls();
      if (changed) {
        playPeekTone(next ? 'chime' : 'rustle');
        if (next) spawnSparkles(width * 0.5, height * 0.48, 14);
      }
    };

    if (liftBtn) {
      liftBtn.addEventListener('click', () => {
        if (sealed) {
          playPeekTone('deny');
          sealedShake = 1;
          showToast('尚未暴露，防线未破，无法掀开…');
          return;
        }
        setRevealed(!state.privacyRevealed);
      });
    }

    if (stripBtn) {
      stripBtn.addEventListener('click', () => {
        if (sealed || !state.privacyRevealed || depth <= 100) return;
        state.privacyStripped = !state.privacyStripped;
        playPeekTone('strip');
        renderBodySvg();
        syncControls();
        if (state.privacyStripped) {
          spawnSparkles(width * 0.5, height * 0.72, 16);
          showToast('催眠深度已破百，胖次顺从地褪至大腿…');
        } else {
          showToast('已帮她重新整理穿好。');
        }
      });
    }

    const getLocalPos = ev => {
      const br = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - br.left) / (br.width || width)) * width,
        y: ((ev.clientY - br.top) / (br.height || height)) * height
      };
    };

    canvas.addEventListener('pointerdown', ev => {
      if (ev.button && ev.button !== 0) return;
      const pos = getLocalPos(ev);
      if (!sealed && state.privacyRevealed && pos.y > height * 0.24) {
        const hit = svgWrap && svgWrap.querySelector('#panty-hit');
        if (hit) hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      }
      ev.preventDefault();
      if (sealed) {
        // 未暴露：完全拖不动，仅触发微弱紧绷震颤与提示
        sealedShake = 1;
        playPeekTone('deny');
        showToast('防线未破，裙摆牢牢压住完全拖不动…');
        return;
      }
      dragging = true;
      activePid = ev.pointerId;
      dragX = pos.x;
      dragStartY = pos.y;
      dragStartLift = currentLift;
      try { canvas.setPointerCapture(activePid); } catch {}
    });

    canvas.addEventListener('pointermove', ev => {
      if (!dragging || ev.pointerId !== activePid || sealed) return;
      const pos = getLocalPos(ev);
      dragX = pos.x;
      const dy = dragStartY - pos.y;
      const nextLift = clamp(dragStartLift + dy / (height * 0.62), 0, 1);
      if (Math.abs(nextLift - targetLift) > 0.08 && Date.now() - lastRustleAt > 120) {
        lastRustleAt = Date.now();
        playPeekTone('rustle');
      }
      targetLift = nextLift;
    });

    const endDrag = ev => {
      if (!dragging || ev.pointerId !== activePid) return;
      dragging = false;
      try { canvas.releasePointerCapture(activePid); } catch {}
      activePid = null;
      if (targetLift >= 0.45) {
        setRevealed(true);
      } else {
        setRevealed(false);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    const tick = () => {
      if (!stage.isConnected) { peekAnimRaf = 0; return; }
      currentLift += (targetLift - currentLift) * (dragging ? 0.34 : 0.16);
      if (sealedShake > 0.01) sealedShake *= 0.84;
      else sealedShake = 0;

      const shakeX = sealed ? Math.sin(Date.now() * 0.08) * sealedShake * 2.8 : 0;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const p = pts[idx(r, c)];
          const distU = Math.abs(p.u - dragX / width);
          const localBoost = dragging ? Math.max(0, 1 - distU * 1.45) * 0.16 : 0;
          const effLift = sealed ? 0 : clamp(currentLift + localBoost * currentLift, 0, 1);
          const goalY = p.ry * (1 - effLift * 0.86);
          const goalX = p.rx + shakeX * p.v + Math.sin(p.u * Math.PI * 2) * effLift * 3.5;
          p.vy = (p.vy + (goalY - p.y) * 0.24) * 0.72;
          p.vx = (p.vx + (goalX - p.x) * 0.24) * 0.72;
          p.y += p.vy;
          p.x += p.vx;
        }
      }

      ctx.clearRect(0, 0, width, height);

      for (let c = 0; c < COLS - 1; c++) {
        const p0 = pts[idx(0, c)];
        const p1 = pts[idx(0, c + 1)];
        const grad = ctx.createLinearGradient(p0.x, 0, p1.x, 0);
        grad.addColorStop(0, skirtPal.shadow);
        grad.addColorStop(0.28, skirtPal.light);
        grad.addColorStop(0.66, skirtPal.mid);
        grad.addColorStop(1, skirtPal.shadow);

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        for (let r = 1; r < ROWS; r++) ctx.lineTo(pts[idx(r, c)].x, pts[idx(r, c)].y);
        for (let r = ROWS - 1; r >= 0; r--) ctx.lineTo(pts[idx(r, c + 1)].x, pts[idx(r, c + 1)].y);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.beginPath();
      for (let c = 0; c < COLS; c++) {
        const p = pts[idx(ROWS - 1, c)];
        if (c === 0) ctx.moveTo(p.x, p.y - 3);
        else ctx.lineTo(p.x, p.y - 3);
      }
      ctx.strokeStyle = skirtPal.trim;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (currentLift < 0.25) {
        const midBot = pts[idx(ROWS - 1, Math.floor(COLS / 2))];
        const cx = width * 0.5 + shakeX;
        const cy = Math.min(height - 26, midBot.y - 24);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - currentLift * 4);
        ctx.fillStyle = 'rgba(18, 9, 32, 0.84)';
        ctx.strokeStyle = sealed ? 'rgba(255, 255, 255, 0.28)' : 'rgba(244, 114, 182, 0.58)';
        ctx.lineWidth = 1.2;
        roundRect(cx - 66, cy - 14, 132, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = sealed ? 'rgba(255, 255, 255, 0.72)' : '#fdf2f8';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sealed ? '🔒 尚未暴露 · 拖不动' : '▲ 抓起裙摆向上掀', cx, cy);
        ctx.restore();
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.05;
        sp.life -= 0.028;
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (sp.life <= 0) sparkles.splice(i, 1);
      }

      peekAnimRaf = requestAnimationFrame(tick);
    };

    peekAnimRaf = requestAnimationFrame(tick);
  }

  function render() {
    if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; }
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
      return;
    }

    let bodyHtml = '';
    switch (state.activeApp) {
      case 'calendar': bodyHtml = renderCalendar(parsed); break;
      case 'profile': bodyHtml = renderProfile(parsed); break;
      case 'quests': bodyHtml = renderQuests(parsed); break;
      case 'wish': bodyHtml = renderWish(); break;
      case 'jobs': bodyHtml = renderJobs(); break;
      case 'darknet': bodyHtml = renderDarknet(); break;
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
    const isDarknet = state.activeApp === 'darknet';
    const isWish = state.activeApp === 'wish';
    const isQuests = state.activeApp === 'quests';
    const isChars = state.activeApp === 'characters';
    const isRealLight = state.activeApp === 'settings' || state.activeApp === 'calendar' || state.activeApp === 'timetable' || state.activeApp === 'map' || state.activeApp === 'visitor';
    const pfThemeNow = (state.config.profileTheme === 'neon' || state.config.profileTheme === 'journal') ? state.config.profileTheme : 'glass';
    const pfScreenCls = pfThemeNow === 'neon' ? 'quests-modern-mode' : pfThemeNow === 'journal' ? 'profile-cel-mode' : 'profile-glass-mode';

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
      pfScroll: $q('.pf-scroll')?.scrollTop || 0,
      jbScroll: $q('.jb-scroll')?.scrollTop || 0,
      dnScroll: $q('.dn-scroll')?.scrollTop || 0,
      wishScroll: $q('.wish-scroll')?.scrollTop || 0,
      sqScroll: $q('.sq-scroll')?.scrollTop || 0,
      chScroll: $q('.ch-scroll')?.scrollTop || 0,
      realScroll: $q('.real-app-scroll')?.scrollTop || 0,
    };

    const screenCls = isWechat ? 'light-mode' : isWeibo ? 'weibo-light' : isProfile ? pfScreenCls : isChars ? 'char-light-mode' : isRealLight ? 'real-light-app' : isJobs ? 'jobs-modern-mode' : isDarknet ? 'darknet-modern-mode' : isWish ? 'wish-modern-mode' : isQuests ? 'quests-modern-mode' : '';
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

    const islandDrawerHtml = state.islandExpanded ? `
      <div class="island-drawer">
        <div class="di-row">
          <div style="min-width:0;">
            <div style="font-size:10px;color:#94a3b8;font-weight:700;">📍 当前位置 · Lv.${profQuick.level}</div>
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
      </div>` : '';

    rootEl.innerHTML = `
      <div class="phone-shell-stage">
        <div id="st-phone-win" class="phone-window">
          <div class="phone-earpiece"></div>
          <div class="hw-btn mute"></div>
          <div class="hw-btn vol-up"></div>
          <div class="hw-btn vol-dn"></div>
          <div class="hw-btn power"></div>
          <div id="st-android-screen" class="android-screen ${screenCls}" data-app="${esc(state.activeApp)}" data-wb-tab="${esc(state.weiboBottomTab + '_' + state.weiboTab)}" data-chat-id="${esc(state.activeChatId || '')}" data-msg-count="${curMsgCount}">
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
          </div>
        </div>
      </div>
    `;

    const screenEl = $id('st-android-screen');
    if (isHome) applyHomeWallpaper(screenEl, parsed);
    applyHostFrameLayout();
    makeDraggable($id('st-sys-bar'), 'winX', 'winY');

    if (prevApp === state.activeApp) {
      const sb = $q('.screen-body');
      if (sb && prevScroll.screenBody > 0) sb.scrollTop = prevScroll.screenBody;
      const wxf = $q('.wx-scroll');
      if (wxf && prevScroll.wxScroll > 0) wxf.scrollTop = prevScroll.wxScroll;
      const wxg = $q('.wx-scroll-gray');
      if (wxg && prevScroll.wxScrollGray > 0) wxg.scrollTop = prevScroll.wxScrollGray;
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
      const ras = $q('.real-app-scroll');
      if (ras && prevScroll.realScroll > 0) ras.scrollTop = prevScroll.realScroll;
      if (prevWbTab === `${state.weiboBottomTab}_${state.weiboTab}`) {
        const wbf = $q('.wb-feed');
        if (wbf && prevScroll.wbFeed > 0) wbf.scrollTop = prevScroll.wbFeed;
      }
    }

    bindDynamicInputs(curChatSess, prevChatId, prevMsgCount, curMsgCount, prevScroll);
    bindGarmentMiniGame();
    bindMapInteractions();
    if (isWish && state.wishOverlay === 'meteor') startWishMeteorCanvas();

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

    const jbSearch = $id('st-jb-search');
    if (jbSearch) {
      jbSearch.addEventListener('input', ev => {
        state.jobsQuery = ev.target.value;
        if (!focusShield.isComposing) render();
      });
      jbSearch.addEventListener('compositionend', ev => {
        state.jobsQuery = ev.target.value;
        render();
      });
    }

    const sqPromptTa = $id('st-sq-prompt');
    if (sqPromptTa) {
      sqPromptTa.addEventListener('input', ev => {
        const qd = ensureQuestsData();
        qd.prompt = ev.target.value;
        saveQuestsData();
      });
    }
    const wishPromptTa = $id('st-wish-ai-prompt');
    if (wishPromptTa) {
      wishPromptTa.addEventListener('input', ev => {
        const wd = ensureWishData();
        wd.aiPrompt = ev.target.value;
        saveWishData();
      });
    }
    const dnForumTa = $id('st-dn-forum-prompt');
    if (dnForumTa) {
      dnForumTa.addEventListener('input', ev => {
        const dn = ensureDarknetData();
        dn.forumPrompt = ev.target.value;
        saveDarknetData();
      });
    }
    const dnBountyTa = $id('st-dn-bounty-prompt');
    if (dnBountyTa) {
      dnBountyTa.addEventListener('input', ev => {
        const dn = ensureDarknetData();
        dn.bountyPrompt = ev.target.value;
        saveDarknetData();
      });
    }
    const dnCompTitle = $id('st-dn-compose-title');
    if (dnCompTitle) {
      dnCompTitle.addEventListener('input', ev => { state.dnComposeTitle = ev.target.value; });
    }
    const dnCompBody = $id('st-dn-compose-body');
    if (dnCompBody) {
      dnCompBody.addEventListener('input', ev => { state.dnComposeBody = ev.target.value; });
    }
    if (rootEl) {
      rootEl.querySelectorAll('[data-dn-reply-input]').forEach(inp => {
        const pid = inp.dataset.dnReplyInput;
        inp.addEventListener('input', ev => { state.dnReplyDrafts[pid] = ev.target.value; });
        inp.addEventListener('keydown', ev => {
          if (ev.key === 'Enter' && !focusShield.isComposing) {
            ev.preventDefault();
            $q(`[data-dn-send-reply="${pid}"]`)?.click();
          }
        });
      });
    }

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
        const sess = state.chatData.contacts.find(c => c.id === wxBgFile.dataset.bgSession);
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

          const onUp = ev => {
            if (ev.pointerId !== pid) return;
            uiWin.removeEventListener('pointermove', onMove, true);
            uiWin.removeEventListener('pointerup', onUp, true);
            uiWin.removeEventListener('pointercancel', onUp, true);
            tile.classList.remove('dragging');
            if (homeDock) homeDock.classList.remove('dock-active-zone');
            homeTiles.forEach(t => t.classList.remove('drop-target'));
            removeGhost();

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
    bindVal('st-wish-token-inp', v => { state.tokenCustomDraft = v; });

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

    // 5) 全局点击事件委托（明确排除文本输入框，防止松开鼠标误触发整树重绘）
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

      const target = elTarget.closest(
        '[data-toggle-phone],[data-toggle-island],[data-char-jump-wx],[data-open-app],[data-open-fest-cal],[data-sq-tab],[data-sq-refresh],[data-sq-accept],[data-sq-write],[data-sq-done],[data-sq-drop],[data-sq-open-prompt],[data-sq-close-prompt],[data-sq-reset-prompt],[data-wish-pull],[data-wish-skip],[data-wish-close-res],[data-wish-sheet],[data-wish-close-sheet],[data-wish-inspect],[data-wish-salvage],[data-wish-toggle-keep],[data-wish-toggle-sound],[data-wish-forge-ai],[data-wish-toggle-aipri],[data-wish-reset-prompt],[data-wish-del-ai],[data-wish-clear-ai],[data-jb-tab],[data-jb-cat],[data-jb-apply],[data-jb-cancel],[data-jb-write],[data-jb-settle],[data-dn-tab],[data-dn-forum-cat],[data-dn-refresh-forum],[data-dn-open-compose],[data-dn-close-compose],[data-dn-open-prompt],[data-dn-close-prompt],[data-dn-reset-prompt],[data-dn-compose-cat],[data-dn-submit-post],[data-dn-claim-post],[data-dn-like-post],[data-dn-toggle-replies],[data-dn-send-reply],[data-dn-bounty-view],[data-dn-bounty-cat],[data-dn-refresh-bounty],[data-dn-accept-bounty],[data-dn-drop-bounty],[data-dn-write-bounty],[data-dn-settle-bounty],[data-pf-tab],[data-pf-toggle-ex],[data-token-ex-pack],[data-token-ex-custom],[data-pf-bag-filter],[data-pf-bag-sel],[data-pf-buy-course],[data-pf-cast-skill],[data-pf-use-item],[data-cal-nav],[data-cal-day],[data-cal-jump-date],[data-map-zone],[data-map-pin],[data-map-locate],[data-map-zoom],[data-char-filter],[data-pin-char],[data-select-char],[data-back-charlist],[data-char-tab],[data-refresh-mvu],[data-tt-day],[data-tt-view],[data-tt-wcell],[data-chat-open],[data-chat-modal],[data-chat-clear],[data-chat-delete-session],[data-del-msg],[data-play-voice],[data-wx-settings],[data-wx-save-ava],[data-wx-reset-ava],[data-wx-save-bg],[data-wx-reset-bg],[data-wx-menu],[data-wx-tab],[data-wx-prune-locked],[data-wx-toggle-stk],[data-stk-pack],[data-send-sticker],[data-open-stickers-cfg],[data-restore-stickers],[data-toggle-grp-member],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-trigger-ai],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-repost],[data-wb-follow],[data-wb-tab],[data-wb-bottom],[data-wb-compose],[data-wb-insert-topic],[data-wb-hot],[data-wb-comment-toggle],[data-wb-cmt-send],[data-visitor-trigger],[data-visitor-story],[data-visitor-chat],[data-set-tab],[data-set-pf-theme],[data-set-wp],[data-apply-wp-url],[data-clear-wp],[data-add-sticker],[data-del-sticker],[data-fetch-models],[data-cfg-toggle],[data-cfg-route],[data-toggle-preset-item],[data-load-presets],[data-preset-all],[data-preset-none],[data-cfg-save],[data-cfg-test],[data-migrate-mvu],[data-migrate-save],[data-recover-lore-chats],[data-reset-current-save]'
      );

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
        state.isOpen = !state.isOpen;
        state.islandExpanded = false;
        state.chatMenuOpen = false;
        if (state.isOpen) syncFromMvu();
        else render();
        return;
      }
      if (target.dataset.openApp) {
        if (target.dataset.justDragged) return;
        releaseInputLock();
        state.islandExpanded = false;
        state.activeApp = target.dataset.openApp;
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
        render();
        return;
      }
      if (target.dataset.stkPack) {
        state.chatStickerPack = target.dataset.stkPack;
        render();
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
      if (target.dataset.selectChar) { state.selectedChar = target.dataset.selectChar; state.charDetailTab = 'face'; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.backCharlist) { state.selectedChar = null; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.charTab) { state.charDetailTab = target.dataset.charTab; state.privacyRevealed = false; state.privacyStripped = false; render(); return; }
      if (target.dataset.refreshMvu) { syncFromMvu(); render(); return; }

      // 系统任务中心 App 事件
      if (target.dataset.sqTab) {
        state.questsTab = target.dataset.sqTab;
        render(); return;
      }
      if (target.dataset.sqRefresh) {
        refreshDailySystemQuest(parseGameTime());
        return;
      }
      if (target.dataset.sqAccept) {
        acceptSystemQuest(target.dataset.sqAccept, parseGameTime());
        return;
      }
      if (target.dataset.sqWrite) {
        writeSystemQuestToStory(target.dataset.sqWrite);
        return;
      }
      if (target.dataset.sqDone) {
        completeSystemQuest(target.dataset.sqDone, parseGameTime());
        return;
      }
      if (target.dataset.sqDrop) {
        dropSystemQuest(target.dataset.sqDrop);
        return;
      }
      if (target.dataset.sqOpenPrompt) {
        state.questsPromptOpen = true;
        render(); return;
      }
      if (target.dataset.sqClosePrompt) {
        if (elTarget.classList.contains('wish-sheet-mask') || target.classList.contains('wish-sheet-close')) {
          state.questsPromptOpen = false;
          render();
        }
        return;
      }
      if (target.dataset.sqResetPrompt) {
        const qd = ensureQuestsData();
        qd.prompt = SQ_DEFAULT_PROMPT;
        saveQuestsData();
        showQuestsToast('已恢复默认副AI任务提示词');
        return;
      }

      // 星穹祈愿 App 事件
      if (target.dataset.wishPull) {
        if (state.wishPulling || state.wishOverlay === 'meteor') return;
        const cnt = Number(target.dataset.wishPull) === 10 ? 10 : 1;
        state.wishOverlay = '';
        triggerWishPull(cnt);
        return;
      }
      if (target.dataset.wishSkip) {
        if (wishMeteorRaf) { cancelAnimationFrame(wishMeteorRaf); wishMeteorRaf = null; }
        state.wishOverlay = 'result';
        render(); return;
      }
      if (target.dataset.wishCloseRes) {
        state.wishOverlay = '';
        render(); return;
      }
      if (target.dataset.wishSheet) {
        state.wishSheet = target.dataset.wishSheet;
        render(); return;
      }
      if (target.dataset.wishCloseSheet) {
        if (elTarget.classList.contains('wish-sheet-mask') || target.classList.contains('wish-sheet-close')) {
          state.wishSheet = '';
          render();
        }
        return;
      }
      if (target.dataset.wishInspect) {
        state.wishInspectName = target.dataset.wishInspect;
        state.wishSheet = 'item';
        render(); return;
      }
      if (target.dataset.wishSalvage) {
        const d = ensureWishData();
        d.autoSalvage = target.dataset.wishSalvage;
        saveWishData();
        const m = { off: '已关闭自动分解，全部物品入包', '3': '已开启：3★ 自动分解为 +✦30 代币', '4': '已开启：≤4★ 自动分解为系统代币' };
        showWishToast(m[d.autoSalvage] || '已更新分解设置');
        return;
      }
      if (target.dataset.wishToggleKeep) {
        const d = ensureWishData();
        d.keepNewBooks = !d.keepNewBooks;
        saveWishData();
        render(); return;
      }
      if (target.dataset.wishToggleSound) {
        const d = ensureWishData();
        d.soundOn = !d.soundOn;
        saveWishData();
        showWishToast(d.soundOn ? '已开启抽卡星辉音效' : '已静音');
        return;
      }
      if (target.dataset.wishForgeAi) {
        forgeWishAiSkillBooks();
        return;
      }
      if (target.dataset.wishToggleAipri) {
        const d = ensureWishData();
        d.aiPriority = !d.aiPriority;
        saveWishData();
        render(); return;
      }
      if (target.dataset.wishResetPrompt) {
        const d = ensureWishData();
        d.aiPrompt = WISH_DEFAULT_AI_PROMPT;
        saveWishData();
        showWishToast('已恢复默认副AI技能书提示词');
        return;
      }
      if (target.dataset.wishDelAi !== undefined) {
        const idx = Number(target.dataset.wishDelAi);
        const d = ensureWishData();
        if (idx >= 0 && idx < d.aiBooks.length) {
          const [removed] = d.aiBooks.splice(idx, 1);
          if (removed && removed.skill && PF_SKILL_CATALOG[removed.skill] && PF_SKILL_CATALOG[removed.skill].isAiForged) {
            delete PF_SKILL_CATALOG[removed.skill];
          }
          saveWishData();
          showWishToast(`已删除「${removed?.shortName || removed?.name || '技能书'}」`);
        }
        return;
      }
      if (target.dataset.wishClearAi) {
        const d = ensureWishData();
        d.aiBooks.forEach(b => {
          if (b && b.skill && PF_SKILL_CATALOG[b.skill] && PF_SKILL_CATALOG[b.skill].isAiForged) {
            delete PF_SKILL_CATALOG[b.skill];
          }
        });
        d.aiBooks = [];
        saveWishData();
        showWishToast('已清空副AI原创技能书库');
        return;
      }

      // 打工日结 App 事件
      if (target.dataset.jbTab) {
        state.jobsTab = target.dataset.jbTab;
        render(); return;
      }
      if (target.dataset.jbCat) {
        state.jobsCat = target.dataset.jbCat;
        render(); return;
      }
      if (target.dataset.jbApply) {
        applyDailyJob(target.dataset.jbApply);
        return;
      }
      if (target.dataset.jbCancel) {
        cancelDailyJob(target.dataset.jbCancel);
        return;
      }
      if (target.dataset.jbWrite) {
        writeDailyJobToStory(target.dataset.jbWrite);
        return;
      }
      if (target.dataset.jbSettle) {
        settleDailyJob(target.dataset.jbSettle);
        return;
      }

      // 暗网 App 事件（暗网论坛 + 暗网悬赏）
      if (target.dataset.dnTab) {
        state.dnTab = target.dataset.dnTab;
        state.dnComposeOpen = false;
        render(); return;
      }
      if (target.dataset.dnForumCat) {
        state.dnForumCat = target.dataset.dnForumCat;
        render(); return;
      }
      if (target.dataset.dnRefreshForum) {
        refreshDarknetForum();
        return;
      }
      if (target.dataset.dnOpenCompose) {
        state.dnComposeOpen = true;
        render(); return;
      }
      if (target.dataset.dnCloseCompose) {
        state.dnComposeOpen = false;
        render(); return;
      }
      if (target.dataset.dnOpenPrompt) {
        state.dnPromptOpen = true;
        render(); return;
      }
      if (target.dataset.dnClosePrompt) {
        const fTa = $id('st-dn-forum-prompt');
        const bTa = $id('st-dn-bounty-prompt');
        const dn = ensureDarknetData();
        if (fTa) dn.forumPrompt = fTa.value;
        if (bTa) dn.bountyPrompt = bTa.value;
        saveDarknetData();
        state.dnPromptOpen = false;
        showDarknetToast('暗网提示词已保存');
        return;
      }
      if (target.dataset.dnResetPrompt) {
        const dn = ensureDarknetData();
        dn.forumPrompt = DN_DEFAULT_FORUM_PROMPT;
        dn.bountyPrompt = DN_DEFAULT_BOUNTY_PROMPT;
        saveDarknetData();
        showDarknetToast('已恢复暗网默认提示词');
        return;
      }
      if (target.dataset.dnComposeCat) {
        state.dnComposeCat = target.dataset.dnComposeCat;
        render(); return;
      }
      if (target.dataset.dnSubmitPost) {
        submitDarknetUserPost();
        return;
      }
      if (target.dataset.dnClaimPost) {
        claimDarknetPostPayout(target.dataset.dnClaimPost);
        return;
      }
      if (target.dataset.dnLikePost) {
        const dn = ensureDarknetData();
        const post = dn.posts.find(p => p.id === target.dataset.dnLikePost);
        if (post) {
          post.liked = !post.liked;
          post.likes = Math.max(0, (Number(post.likes) || 0) + (post.liked ? 1 : -1));
          saveDarknetData();
          render();
        }
        return;
      }
      if (target.dataset.dnToggleReplies) {
        const pid = target.dataset.dnToggleReplies;
        state.dnExpandedPostId = state.dnExpandedPostId === pid ? null : pid;
        render(); return;
      }
      if (target.dataset.dnSendReply) {
        const pid = target.dataset.dnSendReply;
        const txt = String(state.dnReplyDrafts[pid] || '').trim();
        if (!txt) {
          showDarknetToast('请输入回帖内容');
          return;
        }
        const dn = ensureDarknetData();
        const post = dn.posts.find(p => p.id === pid);
        if (post) {
          if (!Array.isArray(post.replies)) post.replies = [];
          post.replies.push({ author: '我（匿名）', text: txt });
          state.dnReplyDrafts[pid] = '';
          saveDarknetData();
          showDarknetToast('匿名跟帖已发布');
        }
        return;
      }
      if (target.dataset.dnBountyView) {
        state.dnBountyView = target.dataset.dnBountyView;
        render(); return;
      }
      if (target.dataset.dnBountyCat) {
        state.dnBountyCat = target.dataset.dnBountyCat;
        render(); return;
      }
      if (target.dataset.dnRefreshBounty) {
        refreshDarknetBounties();
        return;
      }
      if (target.dataset.dnAcceptBounty) {
        acceptDarknetBounty(target.dataset.dnAcceptBounty);
        return;
      }
      if (target.dataset.dnDropBounty) {
        dropDarknetBounty(target.dataset.dnDropBounty);
        return;
      }
      if (target.dataset.dnWriteBounty) {
        writeDarknetBountyToStory(target.dataset.dnWriteBounty);
        return;
      }
      if (target.dataset.dnSettleBounty) {
        settleDarknetBounty(target.dataset.dnSettleBounty);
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
        if (u) { state.avatars[target.dataset.wxSaveAva] = u; saveJSON(STORAGE_KEY_AVATARS, state.avatars); render(); }
        return;
      }
      if (target.dataset.wxResetAva) {
        const who = target.dataset.wxResetAva;
        const saved = loadJSON(STORAGE_KEY_AVATARS, {});
        delete saved[who];
        saveJSON(STORAGE_KEY_AVATARS, saved);
        if (DEFAULT_AVATARS[who]) state.avatars[who] = DEFAULT_AVATARS[who];
        else delete state.avatars[who];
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

      // 异界来客
      if (target.dataset.visitorTrigger) {
        await triggerVisitorKomaro(target.dataset.visitorTrigger === 'force');
        return;
      }
      if (target.dataset.visitorStory !== undefined) {
        state.visitorStoryOpen = target.dataset.visitorStory === '1';
        render(); return;
      }
      if (target.dataset.charJumpWx) {
        ensureDynamicContacts();
        const who = target.dataset.charJumpWx;
        const sess = state.chatData.contacts.find(c => c.type === 'single' && (c.name === who || (who === '陆奥小麻吕' && c.name === '小麻吕')));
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
      if (target.dataset.visitorChat) {
        ensureDynamicContacts();
        const sess = state.chatData.contacts.find(c => c.type === 'single' && c.name === target.dataset.visitorChat);
        if (sess) {
          sess.hiddenInChatList = false;
          sess.unread = 0;
          saveChatData();
          state.activeApp = 'chat';
          state.activeChatId = sess.id;
          render();
        }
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
        const srcChat = loadJSON(STORAGE_KEY_CHAT_PREFIX + srcId, null);
        if (!srcChat || !Array.isArray(srcChat.contacts)) {
          state.apiTestStatus = '所选旧存档数据无效';
          render(); return;
        }
        if (!uiConfirm(`确定把存档「${srcId}」的微信与微博记录导入覆盖到当前存档吗？`)) return;
        state.chatData = srcChat;
        state.weiboData = loadJSON(STORAGE_KEY_WEIBO_PREFIX + srcId, cloneDefaultWeibo());
        state.activeChatId = null;
        ensureDynamicContacts();
        saveChatData();
        saveWeiboData();
        state.apiTestStatus = '已成功从旧存档导入微信与微博，并已写入当前存档元数据';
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
          temperature: 0.85,
          contextFloors: Number($id('cfg-floors')?.value) || 10,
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
    const p = parseGameTime();
    state.calYear = p.year;
    state.calMonth = p.month;
    state.calSelectedDay = p.day;
    state.timetableDay = p.weekDayNum === 0 ? 7 : p.weekDayNum;
    const world = state.statData?.世界 || {};
    const curKey = `${world.当前时间 || ''}||${world.当前地点 || ''}`;
    if (!state.proactiveInitialized) {
      state.lastProactiveWorldKey = curKey;
      state.proactiveInitialized = true;
    } else if (curKey !== state.lastProactiveWorldKey && curKey !== '||') {
      state.lastProactiveWorldKey = curKey;
      state.proactiveTurnGap = (Number(state.proactiveTurnGap) || 0) + 1;
      if (
        allowProactive &&
        state.config.enableProactiveMsg &&
        !state.proactiveBusy &&
        state.proactiveTurnGap >= 2 &&
        (Date.now() - state.lastProactiveAt > 90000) &&
        Math.random() < 0.65
      ) {
        state.proactiveTurnGap = 0;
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
    if (!isTypingInPhone()) applyHostFrameLayout();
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
        bind(tavern_events.MESSAGE_RECEIVED, () => syncFromMvu(true));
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

  function mountUiInsideIframe() {
    if (uiMounted) return;
    const win = host.contentWindow;
    const doc = host.contentDocument || win?.document;
    const root = doc?.getElementById('st-phone-root');
    if (!win || !doc || !root) return;
    uiWin = win;
    uiDoc = doc;
    rootEl = root;
    uiMounted = true;
    bindUiDocumentEvents();
    render();
    void hydrateStickersFromIdb();
    void boot();
  }

  host.addEventListener('load', mountUiInsideIframe, { once: true });
  // 兼容某些环境下 srcdoc 已同步就绪的情况
  setTimeout(mountUiInsideIframe, 0);

  let cleanedUp = false;
  let frameObserver = null;
  let frameWatchTimer = null;
  let mvuWatchTimer = null;
  let lastMvuSnapshot = '';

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
    }, 1000);
  }

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    // 最优先移除悬浮窗与样式节点，确保切卡或关闭脚本时绝不会残留
    try { host.remove(); } catch {}
    try { parentDoc.querySelectorAll('#' + HOST_ID).forEach(el => el.remove()); } catch {}
    try { parentDoc.querySelectorAll('#' + STYLE_ID).forEach(el => el.remove()); } catch {}
    try { releaseInputLock(); } catch {}
    try {
      [
        'voicePlayTimer',
        'profileToastTimer',
        'jobsToastTimer',
        'dnToastTimer',
        'wishToastTimer',
        'questsToastTimer',
      ].forEach(k => {
        if (state[k]) {
          clearTimeout(state[k]);
          state[k] = null;
        }
      });
    } catch {}
    try { if (peekAnimRaf) { cancelAnimationFrame(peekAnimRaf); peekAnimRaf = 0; } } catch {}
    try { if (wishMeteorRaf) { cancelAnimationFrame(wishMeteorRaf); wishMeteorRaf = null; } } catch {}
    try { if (peekAudioCtx) { peekAudioCtx.close(); peekAudioCtx = null; } } catch {}
    try { if (wishAudioCtx) { wishAudioCtx.close(); wishAudioCtx = null; } } catch {}
    try { if (frameObserver) { frameObserver.disconnect(); frameObserver = null; } } catch {}
    try { if (frameWatchTimer) { parentWin.clearInterval(frameWatchTimer); frameWatchTimer = null; } } catch {}
    try { if (mvuWatchTimer) { parentWin.clearInterval(mvuWatchTimer); mvuWatchTimer = null; } } catch {}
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
      }, 600);
    }
  } catch {}
})();