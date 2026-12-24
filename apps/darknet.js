'use strict';
const {
  STORAGE_KEY_DARKNET_PREFIX, saveJSON, getCurrentSaveKey, getCurrentChatMessageCount,
  state, syncPhoneToChatMetadata, parseGameTime, tryParseJsonSafe, callSubApi,
  ICONS, esc, getGameDateKey, appendToTavernInput, getProfileDataFromMvu,
  mutateMvuPlayer, isMvuTaskCompleted, render, $id
} = ctx;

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
    '【严禁定向世界书角色】严禁出现或影射以下任何角色或樱川高校学生：日高舞夜、鹦川流衣、静内萤火、丰乡沙流、富川紫云、田浦汐见、西园寺爱丽莎、犬冢夏美、小麻吕、小鸟游六花。所有人物必须为虚构的成年都市人物。',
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
    '【严禁定向世界书角色】严禁将目标或雇主设为以下任何角色或樱川高校学生：日高舞夜、鹦川流衣、静内萤火、丰乡沙流、富川紫云、田浦汐见、西园寺爱丽莎、犬冢夏美、小麻吕、小鸟游六花。目标必须是虚构的成年都市人物。',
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
    ensureDarknetData();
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
    const reqSaveKey = state.currentSaveKey;
    render();
    try {
      const dnCfg = ensureDarknetData();
      const systemPrompt = String(dnCfg.forumPrompt || DN_DEFAULT_FORUM_PROMPT);
      const userPrompt = '请为樱川市地下匿名论坛刷新 5 条全新的都市暗网吃瓜帖（adult/gossip/pr/odd/trace 各 1 条），每条附带 2 条匿名网友评论。';

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'forum');
      if (state.currentSaveKey !== reqSaveKey) return;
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
    const reqSaveKey = state.currentSaveKey;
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
      if (state.currentSaveKey !== reqSaveKey) {
        state.dnLoading = false;
        return;
      }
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
    const reqSaveKey = state.currentSaveKey;
    render();
    try {
      const dnCfg = ensureDarknetData();
      const systemPrompt = String(dnCfg.bountyPrompt || DN_DEFAULT_BOUNTY_PROMPT);
      const userPrompt = '请为樱川暗网悬赏板刷新 5 条全新的纯金钱悬赏委托（adult/gossip/pr/odd/trace 各 1 条），其中至少 1-2 条需要把目标带至「旧城区暗巷」交接。';

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'forum');
      if (state.currentSaveKey !== reqSaveKey) return;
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



  function sendDarknetReply(pid) {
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
  }

  function handleClick(e) {
    const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
    const target = elTarget?.closest?.(
      '[data-dn-tab],[data-dn-forum-cat],[data-dn-refresh-forum],[data-dn-open-compose],[data-dn-close-compose],[data-dn-open-prompt],[data-dn-close-prompt],[data-dn-reset-prompt],[data-dn-compose-cat],[data-dn-submit-post],[data-dn-claim-post],[data-dn-like-post],[data-dn-toggle-replies],[data-dn-send-reply],[data-dn-bounty-view],[data-dn-bounty-cat],[data-dn-refresh-bounty],[data-dn-accept-bounty],[data-dn-drop-bounty],[data-dn-write-bounty],[data-dn-settle-bounty]'
    );
    if (!target) return false;
    if (target.dataset.dnTab) { state.dnTab = target.dataset.dnTab; state.dnComposeOpen = false; render(); return true; }
    if (target.dataset.dnForumCat) { state.dnForumCat = target.dataset.dnForumCat; render(); return true; }
    if (target.dataset.dnRefreshForum) { refreshDarknetForum(); return true; }
    if (target.dataset.dnOpenCompose) { state.dnComposeOpen = true; render(); return true; }
    if (target.dataset.dnCloseCompose) { state.dnComposeOpen = false; render(); return true; }
    if (target.dataset.dnOpenPrompt) { state.dnPromptOpen = true; render(); return true; }
    if (target.dataset.dnClosePrompt) {
      const fTa = $id('st-dn-forum-prompt');
      const bTa = $id('st-dn-bounty-prompt');
      const dn = ensureDarknetData();
      if (fTa) dn.forumPrompt = fTa.value;
      if (bTa) dn.bountyPrompt = bTa.value;
      saveDarknetData();
      state.dnPromptOpen = false;
      showDarknetToast('暗网提示词已保存');
      return true;
    }
    if (target.dataset.dnResetPrompt) {
      const dn = ensureDarknetData();
      dn.forumPrompt = DN_DEFAULT_FORUM_PROMPT;
      dn.bountyPrompt = DN_DEFAULT_BOUNTY_PROMPT;
      saveDarknetData();
      showDarknetToast('已恢复暗网默认提示词');
      return true;
    }
    if (target.dataset.dnComposeCat) { state.dnComposeCat = target.dataset.dnComposeCat; render(); return true; }
    if (target.dataset.dnSubmitPost) { submitDarknetUserPost(); return true; }
    if (target.dataset.dnClaimPost) { claimDarknetPostPayout(target.dataset.dnClaimPost); return true; }
    if (target.dataset.dnLikePost) {
      const dn = ensureDarknetData();
      const post = dn.posts.find(p => p.id === target.dataset.dnLikePost);
      if (post) {
        post.liked = !post.liked;
        post.likes = Math.max(0, (Number(post.likes) || 0) + (post.liked ? 1 : -1));
        saveDarknetData();
        render();
      }
      return true;
    }
    if (target.dataset.dnToggleReplies) {
      const pid = target.dataset.dnToggleReplies;
      state.dnExpandedPostId = state.dnExpandedPostId === pid ? null : pid;
      render();
      return true;
    }
    if (target.dataset.dnSendReply) { sendDarknetReply(target.dataset.dnSendReply); return true; }
    if (target.dataset.dnBountyView) { state.dnBountyView = target.dataset.dnBountyView; render(); return true; }
    if (target.dataset.dnBountyCat) { state.dnBountyCat = target.dataset.dnBountyCat; render(); return true; }
    if (target.dataset.dnRefreshBounty) { refreshDarknetBounties(); return true; }
    if (target.dataset.dnAcceptBounty) { acceptDarknetBounty(target.dataset.dnAcceptBounty); return true; }
    if (target.dataset.dnDropBounty) { dropDarknetBounty(target.dataset.dnDropBounty); return true; }
    if (target.dataset.dnWriteBounty) { writeDarknetBountyToStory(target.dataset.dnWriteBounty); return true; }
    if (target.dataset.dnSettleBounty) { settleDarknetBounty(target.dataset.dnSettleBounty); return true; }
    return false;
  }

  function bindEvents(rootEl) {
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
          if (ev.key === 'Enter' && !ev.isComposing) {
            ev.preventDefault();
            sendDarknetReply(pid);
          }
        });
      });
    }
  }

return {
  DN_DEFAULT_FORUM_PROMPT, DN_DEFAULT_BOUNTY_PROMPT,
  ensureDarknetData, saveDarknetData, showDarknetToast,
  refreshDarknetForum, submitDarknetUserPost, claimDarknetPostPayout,
  refreshDarknetBounties, acceptDarknetBounty, dropDarknetBounty,
  writeDarknetBountyToStory, settleDarknetBounty, renderDarknet,
  handleClick, bindEvents
};
