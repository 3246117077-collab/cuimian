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
    lorebookEntryName: '手机通讯记录',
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
    peekProgress: 0,
    snapTimer: null,

    // 日历子状态
    calYear: 2013,
    calMonth: 11,
    calSelectedDay: 14,

    // 课程表子状态
    timetableDay: 4, // 1-5
    timetableMode: 'day', // day | week

    // 通讯子状态
    chatData: loadJSON(STORAGE_KEY_CHAT, defaultChats),
    activeChatId: null,
    chatModal: null, // null | 'add_friend' | 'create_group'
    chatSending: false,
    chatSyncStatus: '',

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
              const clean = String(m.message || '')
                .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, '')
                .replace(/<status_bar>[\s\S]*?<\/status_bar>/gi, '')
                .trim();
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

  // 读取角色卡主世界书人设（按关键字筛选或汇总）
  async function getLorebookPersona(keywords = []) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function' || typeof getLorebookEntries !== 'function') {
        return '';
      }
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) return '';
      const entries = await getLorebookEntries(bookName);
      if (!Array.isArray(entries)) return '';

      const matched = entries.filter(entry => {
        if (entry.enabled === false) return false;
        if (!keywords.length) return true;
        const hay = `${entry.comment || ''} ${(entry.keys || []).join(' ')} ${entry.content || ''}`;
        return keywords.some(kw => kw && hay.includes(kw));
      });

      return matched
        .slice(0, 8)
        .map(e => `【${e.comment || (e.keys || [])[0] || '设定'}】\n${String(e.content || '').slice(0, 800)}`)
        .join('\n\n');
    } catch (e) {
      console.warn('[AndroidPhone] 读取世界书失败:', e);
      return '';
    }
  }

  // 保存通讯内容到角色主世界书
  async function saveChatToLorebook(sessionTitle, transcriptLine) {
    try {
      if (typeof getCurrentCharPrimaryLorebook !== 'function') {
        return { ok: false, msg: '未检测到酒馆助手世界书 API' };
      }
      const bookName = await getCurrentCharPrimaryLorebook();
      if (!bookName) {
        return { ok: false, msg: '当前角色卡未绑定主世界书' };
      }

      const entryTitle = state.config.lorebookEntryName || '手机通讯记录';
      const entries = (await getLorebookEntries(bookName)) || [];
      const existing = entries.find(e => (e.comment || '') === entryTitle);
      const timeTag = state.statData?.世界?.当前时间 || '';
      const block = `\n[${timeTag} | ${sessionTitle}]\n${transcriptLine}`;

      if (existing) {
        existing.content = (existing.content || '') + block;
        if (typeof setLorebookEntries === 'function') {
          await setLorebookEntries(bookName, [existing]);
        } else if (typeof replaceLorebookEntries === 'function') {
          await replaceLorebookEntries(bookName, entries);
        }
        return { ok: true, msg: `已追加到世界书《${bookName}》· ${entryTitle}` };
      } else if (typeof createLorebookEntries === 'function') {
        await createLorebookEntries(bookName, [
          {
            comment: entryTitle,
            keys: ['手机', '通讯', '聊天记录', ...FIXED_CHAR_NAMES],
            content: `# 手机通讯记录\n${block}`,
            enabled: true,
            strategy: { type: 'constant' },
          },
        ]);
        return { ok: true, msg: `已在世界书《${bookName}》新建条目「${entryTitle}」` };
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

    // 若未填副 API Key，尝试回退到酒馆助手内置 generateRaw
    if (typeof generateRaw === 'function') {
      const res = await generateRaw({
        ordered_prompts: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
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
      const loreCtx = await getLorebookPersona(session.members);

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
        loreCtx ? `【世界书人设参考】\n${loreCtx}` : '',
        `【最近正文剧情】\n${storyCtx}`,
        `【手机聊天记录】\n${recentChat}`,
        `请回复用户的最后一条消息。`,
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

      if (state.config.autoSaveLorebook) {
        const transcript = `我: ${text.trim()}\n${replyLines.join('\n')}`;
        const syncRes = await saveChatToLorebook(session.name, transcript);
        state.chatSyncStatus = syncRes.ok ? '✓ 已同步至世界书' : `⚠ ${syncRes.msg}`;
      } else {
        state.chatSyncStatus = '';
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
      const loreCtx = await getLorebookPersona(FIXED_CHAR_NAMES);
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

  // ==================== 6. Shadow DOM 挂载与时尚安卓样式 ====================
  const host = parentDoc.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999;';
  parentDoc.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  const CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :host { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif; color: #f4eef8; }

    /* 悬浮开启按钮 */
    .fab-btn {
      pointer-events: auto;
      position: fixed;
      right: 18px;
      bottom: 84px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 15px;
      border-radius: 999px;
      border: 1px solid rgba(212, 159, 255, 0.4);
      background: linear-gradient(135deg, rgba(28, 12, 42, 0.92), rgba(58, 24, 84, 0.92));
      color: #ffdf85;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(12px);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .fab-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(108, 35, 157, 0.55); }

    /* 遮罩与手机机身 */
    .phone-backdrop {
      pointer-events: auto;
      position: fixed;
      inset: 0;
      background: rgba(8, 4, 14, 0.55);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .android-shell {
      width: 380px;
      max-width: 100%;
      height: 760px;
      max-height: 92vh;
      border-radius: 40px;
      padding: 10px;
      background: linear-gradient(145deg, #2d2638, #14101a);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.72), 0 0 0 1.5px rgba(255, 255, 255, 0.14);
      display: flex;
      flex-direction: column;
    }
    .android-screen {
      flex: 1;
      border-radius: 32px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
      background: radial-gradient(circle at 20% 15%, #3f1d63 0%, #190c26 48%, #0e0814 100%);
    }

    /* 顶部安卓状态栏 */
    .sys-bar {
      height: 34px;
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.92);
      position: relative;
      flex-shrink: 0;
      background: rgba(10, 5, 16, 0.25);
    }
    .punch-hole {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #07050a;
      box-shadow: inset 0 0 2px rgba(255,255,255,0.2);
    }
    .sys-icons { display: flex; align-items: center; gap: 6px; font-size: 11px; }
    .close-phone-btn {
      background: rgba(255,255,255,0.12);
      border: none;
      color: #fff;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      font-size: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    /* 内容视口 */
    .screen-body {
      flex: 1;
      overflow-y: auto;
      padding: 14px 16px;
      scrollbar-width: thin;
      scrollbar-color: rgba(212, 159, 255, 0.3) transparent;
    }

    /* 底部手势导航栏 */
    .nav-bar {
      height: 36px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-around;
      background: rgba(10, 5, 16, 0.45);
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }
    .nav-key {
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.7);
      font-size: 14px;
      cursor: pointer;
      padding: 4px 18px;
      border-radius: 8px;
    }
    .nav-key:hover { color: #ffdf85; background: rgba(255, 255, 255, 0.08); }
    .home-pill {
      width: 84px;
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.65);
    }

    /* ── 主页样式 ── */
    .clock-widget {
      margin: 8px 0 14px;
      padding: 18px 16px;
      border-radius: 24px;
      background: linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04));
      border: 1px solid rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(14px);
    }
    .clock-time {
      font-size: 46px;
      font-weight: 300;
      letter-spacing: 2px;
      line-height: 1;
      color: #fff;
    }
    .clock-date { margin-top: 6px; font-size: 13px; color: #e2d4f0; display: flex; align-items: center; gap: 8px; }
    .pill-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: rgba(255, 223, 133, 0.2);
      color: #ffdf85;
      border: 1px solid rgba(255, 223, 133, 0.35);
    }
    .world-chips {
      margin-top: 12px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 11.5px;
      color: #d0c0de;
    }
    .world-chip {
      padding: 3px 9px;
      border-radius: 10px;
      background: rgba(14, 6, 22, 0.45);
      border: 1px solid rgba(212, 159, 255, 0.18);
    }

    .app-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px 12px;
      margin-top: 18px;
    }
    .app-tile {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      background: transparent;
      border: none;
      color: #f3ecf8;
    }
    .app-icon {
      width: 58px;
      height: 58px;
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 26px;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.3);
      transition: transform 0.18s ease;
    }
    .app-tile:hover .app-icon { transform: scale(1.06); }
    .app-name { font-size: 12px; font-weight: 500; text-shadow: 0 1px 4px rgba(0,0,0,0.6); }

    .ic-cal { background: linear-gradient(135deg, #f7971e, #ffd200); }
    .ic-char { background: linear-gradient(135deg, #8e2de2, #4a00e0); }
    .ic-table { background: linear-gradient(135deg, #11998e, #38ef7d); }
    .ic-chat { background: linear-gradient(135deg, #00b4db, #0083b0); }
    .ic-weibo { background: linear-gradient(135deg, #ff512f, #dd2476); }
    .ic-set { background: linear-gradient(135deg, #485563, #29323c); }

    /* ── 通用 App 顶栏与卡片 ── */
    .app-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .app-title { font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
    .btn-sm {
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid rgba(212, 159, 255, 0.35);
      background: rgba(94, 38, 128, 0.45);
      color: #ffdf85;
      font-size: 11.5px;
      cursor: pointer;
    }
    .btn-sm:hover { background: rgba(120, 50, 165, 0.7); }
    .btn-sm:disabled { opacity: 0.5; cursor: not-allowed; }
    .card {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(212, 159, 255, 0.16);
      border-radius: 14px;
      padding: 12px;
      margin-bottom: 10px;
    }

    /* ── 人物状态 App ── */
    .seg-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: rgba(0, 0, 0, 0.35);
      padding: 4px;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .seg-btn {
      border: none;
      background: transparent;
      color: #b5a3c4;
      padding: 7px 4px;
      border-radius: 9px;
      font-size: 12px;
      cursor: pointer;
    }
    .seg-btn.active {
      background: linear-gradient(135deg, #6e2ca8, #3d1661);
      color: #ffdf85;
      font-weight: 600;
    }
    .char-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(212, 159, 255, 0.14);
      margin-bottom: 8px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .char-card:hover { background: rgba(212, 159, 255, 0.14); }
    .avatar {
      width: 42px;
      height: 42px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 16px;
      color: #fff;
      flex-shrink: 0;
    }
    .char-meta { flex: 1; min-width: 0; }
    .char-name-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 600; }
    .char-sub { font-size: 11.5px; color: #bdaac9; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mini-bars { display: flex; gap: 8px; margin-top: 5px; font-size: 10.5px; color: #ffdf85; }

    .prog-track { height: 7px; border-radius: 99px; background: rgba(0,0,0,0.5); overflow: hidden; margin-top: 4px; }
    .prog-favor { height: 100%; background: linear-gradient(90deg, #c78f12, #ffdf85); }
    .prog-hypno { height: 100%; background: linear-gradient(90deg, #7428b5, #d49fff); }
    .sub-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 10px 0; }
    .sub-tab {
      background: rgba(255,255,255,0.05);
      border: 1px solid transparent;
      color: #b7a6c4;
      padding: 6px 2px;
      border-radius: 8px;
      font-size: 11.5px;
      cursor: pointer;
    }
    .sub-tab.active { color: #ffdf85; border-color: rgba(255, 223, 133, 0.45); background: rgba(110, 44, 168, 0.35); }
    .privacy-box { position: relative; padding: 12px; border-radius: 10px; background: rgba(12, 4, 18, 0.75); text-align: center; min-height: 44px; overflow: hidden; }
    .privacy-mask { position: absolute; inset: 0; background: rgba(12, 4, 18, 0.96); pointer-events: none; }
    .peek-slider { width: 100%; margin: 8px 0; accent-color: #ff9bd8; }

    /* ── 日历 & 课程表（暖色卡片） ── */
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center; }
    .cal-cell {
      padding: 6px 2px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      font-size: 12px;
      cursor: pointer;
      min-height: 38px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .cal-cell.today { background: #c4681f; color: #fff; font-weight: 700; }
    .cal-cell.selected { outline: 1.5px solid #ffdf85; }
    .cal-dot { width: 5px; height: 5px; border-radius: 50%; background: #ffdf85; margin-top: 2px; }
    .tt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 10px;
      border-radius: 10px;
      background: rgba(255,255,255,0.05);
      margin-bottom: 6px;
      font-size: 12.5px;
    }
    .tt-row.current { background: rgba(255, 223, 133, 0.18); border: 1px solid rgba(255, 223, 133, 0.5); color: #ffdf85; }

    /* ── 通讯 App ── */
    .msg-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
    .msg-bubble {
      max-width: 82%;
      padding: 8px 11px;
      border-radius: 14px;
      font-size: 12.5px;
      line-height: 1.5;
      word-break: break-word;
    }
    .msg-other { align-self: flex-start; background: rgba(255,255,255,0.1); border-bottom-left-radius: 4px; }
    .msg-me { align-self: flex-end; background: linear-gradient(135deg, #6e2ca8, #9b47e5); border-bottom-right-radius: 4px; }
    .msg-sender { font-size: 10.5px; color: #ffdf85; margin-bottom: 2px; }
    .input-row { display: flex; gap: 6px; margin-top: 8px; }
    .text-input, .select-input {
      width: 100%;
      padding: 8px 10px;
      border-radius: 10px;
      border: 1px solid rgba(212, 159, 255, 0.25);
      background: rgba(10, 5, 16, 0.7);
      color: #fff;
      font-size: 12.5px;
      outline: none;
    }
    .field-label { display: block; font-size: 11.5px; color: #c7b6d6; margin: 8px 0 4px; }

    /* ── 微博 App ── */
    .wb-post { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 11px; margin-bottom: 10px; }
    .wb-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
    .wb-content { font-size: 12.5px; line-height: 1.55; color: #efe7f5; margin-bottom: 8px; }
    .wb-actions { display: flex; gap: 14px; font-size: 11.5px; color: #bfa9d1; }
    .wb-action-btn { background: transparent; border: none; color: inherit; cursor: pointer; font-size: 11.5px; }
    .wb-comments { margin-top: 8px; padding-top: 6px; border-top: 1px dashed rgba(255,255,255,0.1); font-size: 11.5px; color: #d5c7e0; display: flex; flex-direction: column; gap: 4px; }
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

  // ==================== 7. 各应用页面渲染 ====================
  function renderHome(parsed) {
    const world = state.statData?.世界 || {};
    const period = getCurrentPeriod(parsed);
    const eventToday = SPECIFIC_EVENTS[`${parsed.month}-${parsed.day}`] || '普通授课日';

    return `
      <div class="clock-widget">
        <div class="clock-time">${esc(parsed.timeStr)}</div>
        <div class="clock-date">
          <span>${parsed.year}年${parsed.month}月${parsed.day}日 ${esc(parsed.weekday)}</span>
          <span class="pill-tag">${esc(period)}</span>
        </div>
        <div class="world-chips">
          <span class="world-chip">📖 ${esc(world.当前章节 || '第1章')}</span>
          <span class="world-chip">📍 ${esc(world.当前地点 || '图书馆')}</span>
          <span class="world-chip">🎮 ${esc(world.游戏模式 || '自由模式')}</span>
          <span class="world-chip">📌 ${esc(eventToday)}</span>
        </div>
      </div>

      <div class="app-grid">
        <button class="app-tile" data-open-app="calendar">
          <div class="app-icon ic-cal">📅</div>
          <span class="app-name">日历</span>
        </button>
        <button class="app-tile" data-open-app="characters">
          <div class="app-icon ic-char">🎭</div>
          <span class="app-name">人物状态</span>
        </button>
        <button class="app-tile" data-open-app="timetable">
          <div class="app-icon ic-table">📚</div>
          <span class="app-name">课程表</span>
        </button>
        <button class="app-tile" data-open-app="chat">
          <div class="app-icon ic-chat">💬</div>
          <span class="app-name">通讯</span>
        </button>
        <button class="app-tile" data-open-app="weibo">
          <div class="app-icon ic-weibo">🌐</div>
          <span class="app-name">微博</span>
        </button>
        <button class="app-tile" data-open-app="settings">
          <div class="app-icon ic-set">⚙️</div>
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
        <div class="app-title">📅 学园日历</div>
        <div style="display:flex;gap:4px;">
          <button class="btn-sm" data-cal-nav="-1">◀</button>
          <button class="btn-sm" data-cal-nav="0">今天</button>
          <button class="btn-sm" data-cal-nav="1">▶</button>
        </div>
      </div>

      <div class="card">
        <div style="text-align:center;font-weight:700;margin-bottom:8px;color:#ffdf85;">${y}年 ${m}月</div>
        <div class="cal-grid" style="margin-bottom:6px;font-size:11px;color:#b8a6c7;">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">${cellsHtml}</div>
      </div>

      <div class="card">
        <div style="font-size:13px;font-weight:700;color:#ffdf85;">
          ${m}月${state.calSelectedDay}日 · ${WEEKDAY_NAMES[selDate.getDay()]}
        </div>
        <div style="font-size:12px;margin-top:6px;color:#e5d9ee;">✦ ${esc(selEv)}</div>
      </div>
    `;
  }

  function renderCharacters() {
    if (state.selectedChar) {
      return renderCharacterDetail(state.selectedChar);
    }

    const groupTabs = CHAR_GROUPS.map(
      g => `<button class="seg-btn ${state.charGroup === g.id ? 'active' : ''}" data-char-group="${g.id}">${esc(g.label)}</button>`
    ).join('');

    let listItems = [];
    if (state.charGroup === 'others') {
      listItems = getOtherCharNames().map(name => ({ name, tag: '其他', color: '#4b6cb7', avatar: name[0] || '角' }));
    } else {
      const grp = CHAR_GROUPS.find(g => g.id === state.charGroup);
      listItems = grp ? grp.members : [];
    }

    const cardsHtml = listItems.length
      ? listItems
          .map(item => {
            const rec = getCharRecord(item.name) || {};
            return `
              <div class="char-card" data-select-char="${esc(item.name)}">
                <div class="avatar" style="background:${item.color};">${esc(item.avatar)}</div>
                <div class="char-meta">
                  <div class="char-name-row">
                    <span>${esc(item.name)}</span>
                    <span class="pill-tag">${esc(rec.当前状态 || '未初始化')}</span>
                  </div>
                  <div class="mini-bars">
                    <span>♡ 好感 ${rec.好感度 ?? 0}</span>
                    <span>⟡ 催眠 ${rec.催眠度 ?? 0}</span>
                    <span>深度 ${rec.催眠深度 ?? 0}</span>
                  </div>
                </div>
              </div>`;
          })
          .join('')
      : `<div class="card" style="text-align:center;color:#a595b4;font-size:12.5px;">暂无该分组角色数据</div>`;

    return `
      <div class="app-header">
        <div class="app-title">🎭 人物状态</div>
        <button class="btn-sm" data-refresh-mvu="1">刷新</button>
      </div>
      <div class="seg-bar">${groupTabs}</div>
      ${cardsHtml}
    `;
  }

  function renderCharacterDetail(name) {
    const rec = getCharRecord(name) || {};
    const favor = Number(rec.好感度) || 0;
    const hypno = Number(rec.催眠度) || 0;
    const depth = Number(rec.催眠深度) || 0;
    const stage = depth <= 20 ? '清醒' : depth <= 50 ? '浅层' : depth <= 100 ? '中度' : '深度';
    const underwear = String(rec.内衣 || '未暴露');
    const sealed = underwear === '未暴露';

    let tabPane = '';
    if (state.charDetailTab === 'face') {
      tabPane = `<div class="card"><div style="font-size:11px;color:#b8a5c7;margin-bottom:4px;">当前神态</div><div style="font-size:12.5px;line-height:1.6;">${esc(rec.脸部描写 || '暂无描写')}</div></div>`;
    } else if (state.charDetailTab === 'clothes') {
      tabPane = `<div class="card"><div style="font-size:11px;color:#b8a5c7;margin-bottom:4px;">当前穿着</div><div style="font-size:12.5px;line-height:1.6;">${esc(rec.当前穿着 || '日常着装')}</div></div>`;
    } else if (state.charDetailTab === 'privacy') {
      const p = state.peekProgress;
      const tip = sealed
        ? p >= 75 ? '果然打不开……' : '防线完好'
        : p >= 100 ? '一览无余' : '滑动剥开防线';
      tabPane = `
        <div class="card">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#ff9bd8;">
            <span>${sealed ? '🔒' : '🔓'} 隐私防线</span>
            <span>${tip} (${p}%)</span>
          </div>
          <input type="range" class="peek-slider" id="st-peek-slider" min="0" max="100" value="${p}">
          <div class="privacy-box">
            <span style="font-size:12.5px;color:${sealed ? '#8a7699' : '#fce8f3'};">
              ${sealed ? (p >= 100 ? '未暴露' : '▓▓▓▓▓▓') : esc(underwear)}
            </span>
            ${sealed ? '' : `<div class="privacy-mask" style="opacity:${1 - p / 100};"></div>`}
          </div>
        </div>`;
    } else {
      const shorts = normalizeShortHints(rec.短期暗示);
      const perms = normalizePermHints(rec.永久暗示);
      tabPane = `
        <div class="card">
          <div style="font-size:12px;color:#8ec5ff;font-weight:600;margin-bottom:6px;">⚡ 短期暗示</div>
          ${
            shorts.length
              ? shorts.map(h => `<div style="font-size:12px;margin-bottom:5px;">• <b>${esc(h.key)}</b>：${esc(h.content)} <span style="color:#a493ae;">(${esc(h.end || '未定')})</span></div>`).join('')
              : `<div style="font-size:11.5px;color:#8c7b99;">暂无短期暗示</div>`
          }
        </div>
        <div class="card">
          <div style="font-size:12px;color:#e1adff;font-weight:600;margin-bottom:6px;">⛓ 永久暗示</div>
          ${
            perms.length
              ? perms.map(h => `<div style="font-size:12px;margin-bottom:5px;">• <b>${esc(h.key)}</b>：${esc(h.content)}</div>`).join('')
              : `<div style="font-size:11.5px;color:#8c7b99;">暂无永久暗示</div>`
          }
        </div>`;
    }

    return `
      <div class="app-header">
        <div class="app-title">
          <button class="btn-sm" data-back-charlist="1">← 返回</button>
          <span>${esc(name)}</span>
        </div>
        <span class="pill-tag">${esc(rec.当前状态 || '正常')}</span>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:8px;">
          <span>催眠深度：<b style="color:#ffdf85;">${depth}</b> / 150</span>
          <span class="pill-tag">${stage}</span>
        </div>
        <div style="font-size:11.5px;display:flex;justify-content:space-between;"><span>♡ 好感度</span><span>${favor} / 100</span></div>
        <div class="prog-track"><div class="prog-favor" style="width:${Math.min(100, Math.max(0, favor))}%"></div></div>
        <div style="font-size:11.5px;display:flex;justify-content:space-between;margin-top:8px;"><span>⟡ 催眠度</span><span>${hypno} / 100</span></div>
        <div class="prog-track"><div class="prog-hypno" style="width:${Math.min(100, Math.max(0, hypno))}%"></div></div>
      </div>

      <div class="sub-tabs">
        <button class="sub-tab ${state.charDetailTab === 'face' ? 'active' : ''}" data-char-tab="face">👁 神态</button>
        <button class="sub-tab ${state.charDetailTab === 'clothes' ? 'active' : ''}" data-char-tab="clothes">👗 穿着</button>
        <button class="sub-tab ${state.charDetailTab === 'privacy' ? 'active' : ''}" data-char-tab="privacy">🔒 隐私</button>
        <button class="sub-tab ${state.charDetailTab === 'hints' ? 'active' : ''}" data-char-tab="hints">⛓ 暗示</button>
      </div>
      ${tabPane}
    `;
  }

  function renderTimetable(parsed) {
    const curPeriod = getCurrentPeriod(parsed);
    const dayBtns = [1, 2, 3, 4, 5]
      .map(
        d =>
          `<button class="seg-btn ${state.timetableDay === d ? 'active' : ''}" data-tt-day="${d}">周${'一二三四五'[d - 1]}</button>`
      )
      .join('');

    const rows = (TIMETABLE_DATA[state.timetableDay] || [])
      .map(c => {
        const isNow = parsed.weekDayNum === state.timetableDay && curPeriod === c.period;
        return `
          <div class="tt-row ${isNow ? 'current' : ''}">
            <div><b>${esc(c.period)}</b> <span style="font-size:11px;opacity:0.75;margin-left:4px;">${esc(c.time)}</span></div>
            <div style="font-weight:600;">${esc(c.name)}</div>
          </div>`;
      })
      .join('');

    return `
      <div class="app-header">
        <div class="app-title">📚 每周课程表</div>
        <span class="pill-tag">当前：${esc(curPeriod)}</span>
      </div>
      <div class="seg-bar" style="grid-template-columns:repeat(5,1fr);">${dayBtns}</div>
      ${rows}
    `;
  }

  function renderChat() {
    ensureDynamicContacts();

    // 添加好友 / 建群弹窗
    if (state.chatModal === 'add_friend') {
      return `
        <div class="app-header">
          <div class="app-title">➕ 添加好友</div>
          <button class="btn-sm" data-chat-modal="">取消</button>
        </div>
        <div class="card">
          <label class="field-label">好友姓名</label>
          <input id="st-new-friend-name" class="text-input" placeholder="例如：图书管理员 / 学姐">
          <label class="field-label">人设简述（可选，若世界书已有可留空）</label>
          <input id="st-new-friend-bio" class="text-input" placeholder="性格、身份、说话风格等">
          <button class="btn-sm" style="margin-top:12px;width:100%;padding:8px;" data-confirm-add-friend="1">确认添加</button>
        </div>`;
    }

    if (state.chatModal === 'create_group') {
      const checks = state.chatData.contacts
        .filter(c => c.type === 'single')
        .map(
          c =>
            `<label style="display:flex;align-items:center;gap:6px;font-size:12.5px;margin:6px 0;"><input type="checkbox" class="st-grp-member" value="${esc(c.name)}"> ${esc(c.name)}</label>`
        )
        .join('');
      return `
        <div class="app-header">
          <div class="app-title">👥 创建群组</div>
          <button class="btn-sm" data-chat-modal="">取消</button>
        </div>
        <div class="card">
          <label class="field-label">群聊名称</label>
          <input id="st-new-group-name" class="text-input" placeholder="例如：学生会小群">
          <label class="field-label">选择成员</label>
          ${checks}
          <button class="btn-sm" style="margin-top:12px;width:100%;padding:8px;" data-confirm-create-group="1">创建群聊</button>
        </div>`;
    }

    // 聊天详情页
    if (state.activeChatId) {
      const session = state.chatData.contacts.find(c => c.id === state.activeChatId);
      if (!session) {
        state.activeChatId = null;
        return renderChat();
      }
      const msgsHtml = session.messages.length
        ? session.messages
            .map(
              m => `
              <div class="msg-bubble ${m.isMe ? 'msg-me' : 'msg-other'}">
                ${!m.isMe ? `<div class="msg-sender">${esc(m.sender)} · ${esc(m.time || '')}</div>` : ''}
                <div>${esc(m.text)}</div>
              </div>`
            )
            .join('')
        : `<div style="text-align:center;color:#9d8cb0;font-size:12px;padding:24px 0;">发送一条消息开始聊天（会自动读取世界书人设与最新正文）</div>`;

      return `
        <div class="app-header">
          <div class="app-title">
            <button class="btn-sm" data-chat-open="">←</button>
            <span>${esc(session.name)}</span>
          </div>
          <span style="font-size:11px;color:#b8a5c7;">${session.type === 'group' ? `${session.members.length}人` : '私聊'}</span>
        </div>
        <div class="msg-list">${msgsHtml}</div>
        ${state.chatSyncStatus ? `<div style="font-size:11px;color:#ffdf85;margin-bottom:6px;">${esc(state.chatSyncStatus)}</div>` : ''}
        <div class="input-row">
          <input id="st-chat-input" class="text-input" placeholder="输入消息..." ${state.chatSending ? 'disabled' : ''}>
          <button class="btn-sm" data-send-chat="${esc(session.id)}" ${state.chatSending ? 'disabled' : ''}>发送</button>
        </div>
      `;
    }

    // 联系人/群组列表
    const listHtml = state.chatData.contacts
      .map(c => {
        const last = c.messages[c.messages.length - 1];
        return `
          <div class="char-card" data-chat-open="${esc(c.id)}">
            <div class="avatar" style="background:${c.type === 'group' ? '#0083b0' : '#6e2ca8'};">${c.type === 'group' ? '群' : esc(c.name[0] || '聊')}</div>
            <div class="char-meta">
              <div class="char-name-row">
                <span>${esc(c.name)}</span>
                <span style="font-size:10.5px;color:#a595b4;">${esc(last?.time || '')}</span>
              </div>
              <div class="char-sub">${esc(last ? `${last.sender}: ${last.text}` : '点击发起对话')}</div>
            </div>
          </div>`;
      })
      .join('');

    return `
      <div class="app-header">
        <div class="app-title">💬 通讯录</div>
        <div style="display:flex;gap:5px;">
          <button class="btn-sm" data-chat-modal="add_friend">+好友</button>
          <button class="btn-sm" data-chat-modal="create_group">+群组</button>
        </div>
      </div>
      ${listHtml}
    `;
  }

  function renderWeibo() {
    const postsHtml = state.weiboData.posts
      .map(
        p => `
        <div class="wb-post">
          <div class="wb-head">
            <span style="font-weight:700;color:#ffdf85;">@${esc(p.author)} <span class="pill-tag" style="margin-left:4px;">${esc(p.tag)}</span></span>
            <span style="color:#a493ae;">${esc(p.time)}</span>
          </div>
          <div class="wb-content">${esc(p.content)}</div>
          <div class="wb-actions">
            <button class="wb-action-btn" data-wb-like="${esc(p.id)}">${p.liked ? '❤️' : '🤍'} ${p.likes}</button>
            <button class="wb-action-btn" data-wb-comment-toggle="${esc(p.id)}">💬 评论 (${p.comments.length})</button>
          </div>
          ${
            p.comments.length
              ? `<div class="wb-comments">${p.comments.map(c => `<div><b style="color:#d49fff;">${esc(c.author)}：</b>${esc(c.content)}</div>`).join('')}</div>`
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
        <div class="app-title">🌐 校园微博</div>
        <button class="btn-sm" data-wb-gen="1" ${state.weiboLoading ? 'disabled' : ''}>${state.weiboLoading ? '生成中...' : '✨ 刷一刷'}</button>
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
        <div class="app-title">⚙️ 副 API 与世界书设置</div>
      </div>
      <div class="card">
        <label class="field-label">副 API 接口地址 (OpenAI 兼容，留空则尝试用酒馆主API)</label>
        <input id="cfg-url" class="text-input" value="${esc(cfg.apiBaseUrl)}" placeholder="https://api.openai.com/v1">

        <label class="field-label">API Key</label>
        <input id="cfg-key" type="password" class="text-input" value="${esc(cfg.apiKey)}" placeholder="sk-...">

        <label class="field-label">模型名称</label>
        <input id="cfg-model" class="text-input" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / deepseek-chat">

        <label class="field-label">读取最近正文楼层数</label>
        <input id="cfg-floors" type="number" min="1" max="30" class="text-input" value="${Number(cfg.contextFloors) || 8}">

        <label class="field-label">通讯记录写入的世界书条目名</label>
        <input id="cfg-entry" class="text-input" value="${esc(cfg.lorebookEntryName)}" placeholder="手机通讯记录">

        <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12px;">
          <input id="cfg-autosave" type="checkbox" ${cfg.autoSaveLorebook ? 'checked' : ''}>
          <span>通讯消息自动保存到角色主世界书</span>
        </label>

        <div style="display:flex;gap:8px;margin-top:14px;">
          <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-save="1">保存配置</button>
          <button class="btn-sm" style="flex:1;padding:8px;" data-cfg-test="1">测试副API</button>
        </div>
        ${state.apiTestStatus ? `<div style="margin-top:8px;font-size:11.5px;color:#ffdf85;">${esc(state.apiTestStatus)}</div>` : ''}
      </div>
    `;
  }

  // ==================== 8. 主渲染与事件委托 ====================
  function render() {
    const parsed = parseGameTime();
    if (!state.isOpen) {
      rootEl.innerHTML = `<button class="fab-btn" data-toggle-phone="1">📱 <span>${esc(parsed.timeStr)}</span></button>`;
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

    rootEl.innerHTML = `
      <div class="phone-backdrop" data-backdrop="1">
        <div class="android-shell">
          <div class="android-screen">
            <div class="sys-bar">
              <span>${esc(parsed.timeStr)}</span>
              <div class="punch-hole"></div>
              <div class="sys-icons">
                <span>5G</span>
                <span>🔋92%</span>
                <button class="close-phone-btn" data-toggle-phone="1" title="收起手机">✕</button>
              </div>
            </div>
            <div class="screen-body">${bodyHtml}</div>
            <div class="nav-bar">
              <button class="nav-key" data-nav-back="1" title="返回">◁</button>
              <button class="nav-key" data-open-app="home" title="主页"><div class="home-pill"></div></button>
              <button class="nav-key" data-toggle-phone="1" title="收起">▢</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // 绑定隐私滑块实时拖拽
    const slider = shadow.getElementById('st-peek-slider');
    if (slider) {
      slider.addEventListener('input', e => {
        if (state.snapTimer) clearInterval(state.snapTimer);
        state.peekProgress = Number(e.target.value) || 0;
        render();
        const nextSlider = shadow.getElementById('st-peek-slider');
        if (nextSlider) nextSlider.focus();
      });
      slider.addEventListener('change', () => {
        const rec = getCharRecord(state.selectedChar) || {};
        const sealed = String(rec.内衣 || '未暴露') === '未暴露';
        if (sealed || state.peekProgress < 100) {
          if (state.snapTimer) clearInterval(state.snapTimer);
          state.snapTimer = setInterval(() => {
            state.peekProgress = Math.max(0, state.peekProgress - 12);
            render();
            if (state.peekProgress <= 0) {
              clearInterval(state.snapTimer);
              state.snapTimer = null;
            }
          }, 20);
        }
      });
    }
  }

  shadow.addEventListener('click', async e => {
    const target = e.target.closest('[data-toggle-phone],[data-backdrop],[data-open-app],[data-nav-back],[data-cal-nav],[data-cal-day],[data-char-group],[data-select-char],[data-back-charlist],[data-char-tab],[data-refresh-mvu],[data-tt-day],[data-chat-open],[data-chat-modal],[data-confirm-add-friend],[data-confirm-create-group],[data-send-chat],[data-wb-gen],[data-wb-post],[data-wb-like],[data-wb-comment-toggle],[data-wb-cmt-send],[data-cfg-save],[data-cfg-test]');
    if (!target) return;

    if (target.dataset.backdrop && e.target !== target) return;
    if (target.dataset.togglePhone || target.dataset.backdrop) {
      state.isOpen = !state.isOpen;
      if (state.isOpen) syncFromMvu();
      render();
      return;
    }

    if (target.dataset.openApp) {
      state.activeApp = target.dataset.openApp;
      state.selectedChar = null;
      state.chatModal = null;
      render();
      return;
    }

    if (target.dataset.navBack) {
      if (state.activeApp === 'characters' && state.selectedChar) {
        state.selectedChar = null;
      } else if (state.activeApp === 'chat' && (state.activeChatId || state.chatModal)) {
        state.activeChatId = null;
        state.chatModal = null;
      } else {
        state.activeApp = 'home';
      }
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
      state.peekProgress = 0;
      render();
      return;
    }
    if (target.dataset.backCharlist) {
      state.selectedChar = null;
      render();
      return;
    }
    if (target.dataset.charTab) {
      state.charDetailTab = target.dataset.charTab;
      state.peekProgress = 0;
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

    // 通讯事件
    if (target.dataset.chatOpen !== undefined) {
      state.activeChatId = target.dataset.chatOpen || null;
      state.chatSyncStatus = '';
      render();
      return;
    }
    if (target.dataset.chatModal !== undefined) {
      state.chatModal = target.dataset.chatModal || null;
      render();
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
        lorebookEntryName: shadow.getElementById('cfg-entry')?.value.trim() || '手机通讯记录',
        autoSaveLorebook: Boolean(shadow.getElementById('cfg-autosave')?.checked),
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
    unsubscribers.forEach(fn => {
      try { fn(); } catch {}
    });
    host.remove();
  };

  void boot();
})();