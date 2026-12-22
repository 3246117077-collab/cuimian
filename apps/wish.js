'use strict';
const {
  STORAGE_KEY_WISH_PREFIX, saveJSON, getCurrentSaveKey, state, syncPhoneToChatMetadata,
  tryParseJsonSafe, callSubApi, esc, TOKEN_EXCHANGE_PACKS, PF_SKILL_CATALOG,
  getProfileDataFromMvu, mutateMvuPlayer, render, $id, $q, $qa
} = ctx;

  // =========================================================
  // 星穹祈愿 App（原神风单一卡池 · 50抽保底 · 1%基础5★ · 自动分解 · 副AI原创技能书）
  // =========================================================
  const WISH_BANNER_IMG = ctx.GH_REPO_BASE + 'assets/wish_banner.jpg';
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



function cleanupWish() {
  try { if (wishMeteorRaf) { cancelAnimationFrame(wishMeteorRaf); wishMeteorRaf = null; } } catch {}
  try { if (wishAudioCtx) { wishAudioCtx.close(); wishAudioCtx = null; } } catch {}
}

function stopWishMeteor() {
  if (wishMeteorRaf) { try { cancelAnimationFrame(wishMeteorRaf); } catch {} wishMeteorRaf = null; }
}

return {
  WISH_DEFAULT_AI_PROMPT, ensureWishData, saveWishData, syncWishAiBooksToCatalog,
  showWishToast, triggerWishPull, startWishMeteorCanvas, forgeWishAiSkillBooks,
  renderWish, cleanupWish, stopWishMeteor
};
