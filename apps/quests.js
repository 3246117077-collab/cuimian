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

      const systemPrompt = (qd.prompt || SQ_DEFAULT_PROMPT).replace(/\{\{目标角色\}\}/g, picked.name);
      const userPrompt = [
        `【本次随机锁定目标角色】：${picked.name}（当前好感度：${picked.fav}，催眠度：${picked.hyp}${picked.depth ? `，催眠深度：${picked.depth}` : ''}${picked.status ? `，当前状态：${picked.status}` : ''}）`,
        `【主角当前状态】：催眠术 Lv.${pf.level}（经验 ${pf.exp}），当前地点：${curLoc}，世界公众怀疑度：${curSusp}/100`,
        `【目标世界书条目索引】：\n${wbSnippet}`,
        `【最近正文剧情摘录】：\n${String(storyCtx || '').slice(0, 2200)}`,
        `请立刻为 ${picked.name} 生成今日的 easy 与 hard 两个系统任务，严格输出 JSON。`,
      ].join('\n\n');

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
