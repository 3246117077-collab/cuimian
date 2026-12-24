'use strict';
const {
  STORAGE_KEY_QUESTS_PREFIX, FIXED_CHARS, isCrossoverChar,
  saveJSON, getCurrentSaveKey, state, syncPhoneToChatMetadata, parseGameTime,
  getCharRecord, getOtherCharNames, sanitizePromptText, getRecentStoryContext,
  loadAllCharLorebookEntries, retrieveBrainMemories, tryParseJsonSafe, callSubApi,
  getVisitorMembers, esc, getGameDateKey, appendToTavernInput, getProfileDataFromMvu,
  mutateMvuPlayer, isMvuTaskCompleted, grantHypnosisExp, ensureJobsData, saveJobsData,
  ensureDarknetData, saveDarknetData, render, $id
} = ctx;
const getCrossoverVisitors = () => ctx.CROSSOVER_VISITORS || [];
const getDailyJobsList = () => ctx.DAILY_JOBS_LIST || [];

  // =========================================================
  // 系统任务中心 App（每日一刷 · 索引正文与世界书 · 随机抽角色 · 简单/困难双难度）
  // =========================================================
  const SQ_PROMPT_VERSION = 2;
  const SQ_DEFAULT_PROMPT = [
    '你是成人向都市校园催眠玩法中「系统任务中心」的任务派发器，为已锁定的目标角色 {{目标角色}} 生成今日的 2 项专属催眠色情玩法任务：1 项「easy（日常暗撩·低风险）」、1 项「hard（高危背德·重度色情支配）」。',
    '【核心设计目标：强性张力、强画面感、强实操性】',
    '1. 拒绝清汤寡水与敷衍水任务：严禁输出“耳边夸奖、脸红道谢、牵手散步、偷拍背影、要个口癖、整理衣服”这类毫无性欲的过家家任务！每项任务都必须直击感官欲望，写清**具体的身体部位、衣物/丝袜/内衣操作、体位或道具玩法、以及必须达成的羞耻生理/服从结果**，让玩家直接复制进正文就能开爽。',
    '2. 吃透人设反差与当前穿着/暗示：充分利用 {{目标角色}} 的身材曲线、当下穿着（丝袜/过膝袜/裙装/内衣状态）、性格反差（如优等生/高冷/端庄/运动系/傲娇被破防支配的强烈落差）、已生效暗示和近期正文进展来定制，绝不套换皮模板。',
    '3. 「easy（简单 · 私密挑逗 / 贴身玩弄）」：风险较低（通常在教室角落、空教室、保健室、楼梯间、社团室等易掩护空间），但依然要够色够撩！玩法可涵盖：',
    '   - 隔着丝袜/裙摆或伸进衣物内的隐秘揉捏、指尖隔布摩挲敏感点、撩裙验看/拨偏胖次检查湿润度并留下指印；',
    '   - 撕开或拉扯丝袜破洞抚摸腿根/嫩肉、要求她自己褪下一只袜子或把刚脱下的温热贴身胖次/丝袜亲手交出并嗅闻；',
    '   - 强制植入带强烈色情触发条件的羞耻暗示（如听到特定词就夹紧腿渗水、被迫用软媚声线低声汇报敏感部位的湿热感觉）、足交/腿交轻蹭或隔着校服的贴身乳揉挑逗等。',
    '   - 数值区间：suspicion 0~3；tokens 150~330；exp 20~48（按大胆程度动态浮动）。',
    '4. 「hard（困难 · 极限背德 / 公开羞耻 / 深度肉体支配）」：拉满心跳、背德刺激与肉欲释放！玩法可涵盖：',
    '   - 半公开/有人走动或隔板一墙之隔的极限暴露与暗中玩弄（如桌下/隔间内口交吞吐、扶墙后入深顶、被迫含着跳蛋/震动棒在人前强装镇定并忍到腿软潮吹）；',
    '   - 彻底击碎人设矜持的羞耻支配（如撕破黑丝/白丝直接插入内射、被迫真空穿短裙或夹着精液/润滑液走回人群、当面摆出M字开腿或跪姿舔舐并拍摄清晰私密羞耻照/视频、在催眠下主动乞求调教并完整复述淫靡台词）；',
    '   - 结合道具、服装反差（校服/黑丝/吊带袜半褪凌乱）或多人近距离险些撞破的窒息紧张感（严禁血腥、猎奇、暴力伤害）。',
    '   - 数值区间：suspicion 5~14；tokens 480~980；exp 58~125（按尺度与风险动态浮动）。',
    '5. 根据 {{目标角色}} 当前的催眠度与催眠深度灵活把握切入方式：催眠度低时强调“趁虚催眠/半清醒认知篡改/时间停滞式暗中得手”，催眠度高时直接放开玩“清醒羞耻配合/主动献身/公开场所暗度陈仓”。',
    '6. 地点优先用樱川市具体可落地的场景，措辞直白热辣、指令明确（包含具体动作与验收标准），方便玩家直接写入正文执行。严格只输出合法 JSON，不要任何解释或代码块：',
    '{"easy":{"title":"12字内勾人标题","desc":"55-110字直白具体的涩气玩法与验收要求","location":"推荐具体地点","tokens":<150到330的动态整数>,"exp":<20到48的动态整数>,"suspicion":<0到3的整数>},"hard":{"title":"12字内高危色情标题","desc":"65-120字大胆背德的肉体支配与验收要求","location":"推荐具体地点","tokens":<480到980的动态整数>,"exp":<58到125的动态整数>,"suspicion":<5到14的整数>}}',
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
        promptVersion: SQ_PROMPT_VERSION,
      };
    }
    const qd = state.questsData;
    if (!Array.isArray(qd.activeQuests)) qd.activeQuests = [];
    if (!Array.isArray(qd.completedQuests)) qd.completedQuests = [];
    const isLegacyDefault = typeof qd.prompt === 'string' && qd.prompt.includes('你是《催眠游戏》小手机「系统任务中心」的任务派发副AI');
    if (typeof qd.prompt !== 'string' || !qd.prompt.trim() || (isLegacyDefault && (Number(qd.promptVersion) || 0) < SQ_PROMPT_VERSION)) {
      qd.prompt = SQ_DEFAULT_PROMPT;
      qd.promptVersion = SQ_PROMPT_VERSION;
    }
    return qd;
  }

  function saveQuestsData() {
    ensureQuestsData();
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
          const avatar = fixed ? fixed.avatar : (target === '陆奥小麻吕' ? '麻' : (target === '小鸟游六花' || target === '六花' ? '六' : (target.slice(0, 1) || '任')));
          const color = fixed ? fixed.color : (target === '陆奥小麻吕' ? '#d97706' : (target === '小鸟游六花' || target === '六花' ? '#6366f1' : '#0ea5e9'));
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
        const job = getDailyJobsList().find(j => j.title === key);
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

    // Check if crossover visitors are unlocked in MVU statData (generic)
    getCrossoverVisitors().forEach(v => {
      getVisitorMembers(v).forEach(m => {
        const rec = m.aliases.map(n => getCharRecord(n)).find(Boolean);
        if (rec) addChar(m.name, m.avatarChar, m.color, rec);
      });
    });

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
    const reqSaveKey = state.currentSaveKey;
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
        const pTxt = mem?.personaCtx || mem?.personaText || '';
        const mTxt = mem?.memoryCtx || mem?.memoryText || '';
        if (pTxt || mTxt) {
          wbSnippet = [pTxt, mTxt].filter(Boolean).join('\n').slice(0, 1800);
        }
      } catch {}
      if (!wbSnippet) {
        try {
          const allEntries = await loadAllCharLorebookEntries();
          const matched = allEntries
            .filter(x => x.entry && (String(x.entry.comment || '').includes(picked.name) || (x.entry.keys || x.entry.key || []).some(k => String(k).includes(picked.name))))
            .slice(0, 3)
            .map(x => `[${x.entry.comment || picked.name}]: ${sanitizePromptText(x.entry.content || '').slice(0, 500)}`);
          wbSnippet = matched.join('\n') || `（世界书固定角色：${picked.name}）`;
        } catch {
          wbSnippet = `（世界书固定角色：${picked.name}）`;
        }
      }

      const targetRec = getCharRecord(picked.name) || getCharRecord(picked.name.replace(/^陆奥/, '')) || {};
      const targetClothes = String(targetRec.当前穿着 || '日常校服/便服').trim();
      const targetUnderwear = String(targetRec.内衣 || '未暴露').trim();
      const targetTrace = String(targetRec.贴身痕迹 || '').trim();
      const shortHintsStr = targetRec.短期暗示 && typeof targetRec.短期暗示 === 'object'
        ? Object.entries(targetRec.短期暗示).filter(([k]) => !k.startsWith('$')).map(([k, v]) => `${k}:${typeof v === 'object' && v ? (v.具体内容 || '') : v}`).filter(Boolean).join('；')
        : (typeof targetRec.短期暗示 === 'string' ? targetRec.短期暗示.trim() : '');
      const permHintsStr = targetRec.永久暗示 && typeof targetRec.永久暗示 === 'object'
        ? Object.entries(targetRec.永久暗示).filter(([k]) => !k.startsWith('$')).map(([k, v]) => `${k}:${v}`).filter(Boolean).join('；')
        : (typeof targetRec.永久暗示 === 'string' ? targetRec.永久暗示.trim() : '');
      const recentTitles = [...(qd.activeQuests || []), ...(qd.completedQuests || [])]
        .slice(0, 6)
        .map(q => q?.title)
        .filter(Boolean);

      const systemPrompt = (qd.prompt || SQ_DEFAULT_PROMPT).replace(/\{\{目标角色\}\}/g, picked.name);
      const userPrompt = [
        `【本次随机锁定目标角色】：${picked.name}（好感度：${picked.fav}/100，催眠度：${picked.hyp}/100，催眠深度：${picked.depth}/150${picked.status ? `，当前状态：${picked.status}` : ''}）`,
        `【目标实时穿着与隐私状态】：当前穿着「${targetClothes}」｜内衣「${targetUnderwear}」${targetTrace ? `｜贴身痕迹「${targetTrace}」` : ''}${shortHintsStr ? `｜短期暗示「${shortHintsStr}」` : ''}${permHintsStr ? `｜永久暗示「${permHintsStr}」` : ''}`,
        `【主角当前状态】：催眠术 Lv.${pf.level}（经验 ${pf.exp}），当前地点：${curLoc}，世界公众怀疑度：${curSusp}/100`,
        recentTitles.length ? `【近期已出过任务（请避开重复套路与同类玩法）】：${recentTitles.join('、')}` : '',
        `【目标世界书条目索引】：\n${wbSnippet}`,
        `【最近正文剧情摘录】：\n${String(storyCtx || '').slice(0, 2200)}`,
        `请结合 ${picked.name} 的人设反差、当前穿着与实时状态，立刻生成今日的 easy 与 hard 两个高张力涩气系统任务，严格输出 JSON。`,
      ].filter(Boolean).join('\n\n');

      const res = await callSubApi(systemPrompt, userPrompt, null, false, 'quest');
      if (state.currentSaveKey !== reqSaveKey) return;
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

    let leveledUp = false;
    await mutateMvuPlayer((p, rootStat) => {
      p.系统代币 = Math.max(0, Number(p.系统代币 || 0) + Number(q.tokens || 0));
      if (typeof grantHypnosisExp === 'function') {
        const lvRes = grantHypnosisExp(p, Number(q.exp || 0));
        if (lvRes && lvRes.leveledUp) leveledUp = true;
      } else {
        p.催眠术经验 = Math.max(0, Number(p.催眠术经验 || 0) + Number(q.exp || 0));
        if ((Number(p.催眠术等级) || 1) === 1 && p.催眠术经验 >= 80) {
          p.催眠术等级 = 2;
          leveledUp = true;
        }
      }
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
    showQuestsToast(`任务结算！+✦${q.tokens} 系统代币、+${q.exp} 经验${leveledUp ? '，催眠术升至 Lv.2！' : ''}${q.suspicion > 0 ? `（怀疑度 +${q.suspicion}）` : ''}`);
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


  function handleClick(e) {
    const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
    const target = elTarget?.closest?.('[data-sq-tab],[data-sq-refresh],[data-sq-accept],[data-sq-write],[data-sq-done],[data-sq-drop],[data-sq-open-prompt],[data-sq-close-prompt],[data-sq-reset-prompt]');
    if (!target) return false;
    if (target.dataset.sqTab) { state.questsTab = target.dataset.sqTab; render(); return true; }
    if (target.dataset.sqRefresh) { refreshDailySystemQuest(parseGameTime()); return true; }
    if (target.dataset.sqAccept) { acceptSystemQuest(target.dataset.sqAccept, parseGameTime()); return true; }
    if (target.dataset.sqWrite) { writeSystemQuestToStory(target.dataset.sqWrite); return true; }
    if (target.dataset.sqDone) { completeSystemQuest(target.dataset.sqDone, parseGameTime()); return true; }
    if (target.dataset.sqDrop) { dropSystemQuest(target.dataset.sqDrop); return true; }
    if (target.dataset.sqOpenPrompt) { state.questsPromptOpen = true; render(); return true; }
    if (target.dataset.sqClosePrompt) {
      if (elTarget.classList.contains('wish-sheet-mask') || target.classList.contains('wish-sheet-close')) {
        state.questsPromptOpen = false;
        render();
      }
      return true;
    }
    if (target.dataset.sqResetPrompt) {
      const qd = ensureQuestsData();
      qd.prompt = SQ_DEFAULT_PROMPT;
      qd.promptVersion = SQ_PROMPT_VERSION;
      saveQuestsData();
      showQuestsToast('已恢复默认副AI任务提示词');
      return true;
    }
    return false;
  }

  function bindEvents() {
    const sqPromptTa = $id('st-sq-prompt');
    if (sqPromptTa) {
      sqPromptTa.addEventListener('input', ev => {
        const qd = ensureQuestsData();
        qd.prompt = ev.target.value;
        saveQuestsData();
      });
    }
  }

return {
  SQ_DEFAULT_PROMPT, ensureQuestsData, saveQuestsData, syncActiveTasksFromMvu,
  showQuestsToast, refreshDailySystemQuest, acceptSystemQuest,
  writeSystemQuestToStory, completeSystemQuest, dropSystemQuest, renderQuests,
  handleClick, bindEvents
};
