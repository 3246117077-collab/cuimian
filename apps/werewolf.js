'use strict';

// =========================================================================
// 模块：狼人杀 · 微信好友现实局（仅好友 + 副API驱动）
// 由 apps/gamehall.js 按需加载，接收 (ctx, host)
// =========================================================================

const {
  GH_REPO_BASE,
  state, saveJSON, STORAGE_KEY_CFG, ICONS, esc, getCharColor,
  getCharRecord, formatRichCharStateForSocial,
  getRecentStoryContext, loadAllCharLorebookEntries, sanitizePromptText,
  retrieveBrainMemories, retrieveAcuSummaries,
  callSubApi, tryParseJsonSafe,
  appendToTavernInput, getSharedAudioCtx,
  render, $id, uiWin,
} = ctx;

const WW_ASSET_BASE = `${GH_REPO_BASE || './'}assets/werewolf/`;

const ROLES = {
  werewolf: {
    id: 'werewolf',
    name: '狼人',
    camp: 'wolf',
    campName: '狼人阵营',
    badgeCls: 'wolf',
    img: `${WW_ASSET_BASE}role_werewolf.jpg`,
    desc: '每晚睁眼与队友密聊并袭击一名玩家；白天伪装成好人混淆视听。',
  },
  seer: {
    id: 'seer',
    name: '预言家',
    camp: 'god',
    campName: '神职阵营',
    badgeCls: 'god',
    img: `${WW_ASSET_BASE}role_seer.jpg`,
    desc: '每晚可查验一名玩家的真实阵营（好人或狼人），引领好人找狼。',
  },
  witch: {
    id: 'witch',
    name: '女巫',
    camp: 'god',
    campName: '神职阵营',
    badgeCls: 'witch',
    img: `${WW_ASSET_BASE}role_witch.jpg`,
    desc: '拥有一瓶解药（可救活当晚倒牌者，首夜可自救）与一瓶毒药（每晚最多用一瓶）。',
  },
  hunter: {
    id: 'hunter',
    name: '猎人',
    camp: 'god',
    campName: '神职阵营',
    badgeCls: 'hunter',
    img: `${WW_ASSET_BASE}role_hunter.jpg`,
    desc: '被狼人袭击或白天被投票放逐时，可开枪带走一名玩家（被女巫毒杀不可开枪）。',
  },
  villager: {
    id: 'villager',
    name: '平民',
    camp: 'villager',
    campName: '平民阵营',
    badgeCls: 'villager',
    img: `${WW_ASSET_BASE}role_villager.jpg`,
    desc: '没有特殊技能，依靠倾听发言与逻辑推理找出潜伏的狼人并投票放逐。',
  },
};

const BOARD_CONFIGS = {
  5: {
    count: 5,
    short: '5人局',
    title: '5人紧凑局',
    desc: '1狼 · 1预 · 1女 · 2民',
    roles: ['werewolf', 'seer', 'witch', 'villager', 'villager'],
  },
  6: {
    count: 6,
    short: '6人局',
    title: '6人精简标准局',
    desc: '2狼 · 1预 · 1女 · 2民',
    roles: ['werewolf', 'werewolf', 'seer', 'witch', 'villager', 'villager'],
  },
  7: {
    count: 7,
    short: '7人局',
    title: '7人标准屠边局',
    desc: '2狼 · 1预 · 1女 · 1猎 · 2民',
    roles: ['werewolf', 'werewolf', 'seer', 'witch', 'hunter', 'villager', 'villager'],
  },
  8: {
    count: 8,
    short: '8人局',
    title: '8人三狼进阶局',
    desc: '3狼 · 1预 · 1女 · 1猎 · 2民',
    roles: ['werewolf', 'werewolf', 'werewolf', 'seer', 'witch', 'hunter', 'villager', 'villager'],
  },
  9: {
    count: 9,
    short: '9人局',
    title: '9人经典标准局',
    desc: '3狼 · 1预 · 1女 · 1猎 · 3民',
    roles: ['werewolf', 'werewolf', 'werewolf', 'seer', 'witch', 'hunter', 'villager', 'villager', 'villager'],
  },
};

const DEFAULT_GH_WW_PROMPT = [
  `这是一场现实里的「狼人杀」线下熟人面杀聚会，大家围坐一圈面对面玩桌游，参与者包含 1号「{{user}}」以及多位熟识好友（座位表：{{roster}}）。`,
  `【线下熟人面杀基本共识】`,
  `1. 认真玩输赢，拒绝无脑舔主角：这是一局要分胜负的桌游！现实里的好感、熟悉度或催眠关系只体现在说话语气亲疏和轻微情绪波动上（除非角色身上明确挂着直接约束打牌的生效暗示），绝不允许全场放弃推理变成“无条件站边/无脑吹捧1号”的复读机——该怀疑就怀疑，该踩就踩，该演戏就演戏。`,
  `2. 懂藏身份与伪装，拒绝第一天全员明牌：`,
  `   - 狼人白天在公开场合绝不承认或暗示自己是狼！必须自然伪装成普通好人顺势踩人/带节奏，或者视局势大胆假领预言家等身份编造查验搅浑水。`,
  `   - 神职（预言家、女巫、猎人）要懂得隐藏身份防吃刀：没到关键时刻不要随口漏出夜里视野（绝不轻易说“我昨晚确认过他是好人”“昨晚是我救的”之类直接暴露底牌的话），等抓到狼人实锤、遇狼人假跳需要拆穿、自己快被票出或局势具备决定性优势时再果断亮牌带队。`,
  `3. 说活人口语，有来有回：按各自性格、智商和习惯用自然面对面口语聊天推理（不必满口电竞主播黑话，也不要括号动作描写、外层引号或表情标签），直接接住前面刚发过言的人或 1号插嘴的话茬去反驳、怀疑、追问或起哄。`,
  `4. 严守各自视角：好人看不到别人底牌，只能凭公开信息、自身技能和直觉判断，允许猜错或被狼人骗到；狼人知道队友，白天注意彼此打配合，别互相拆台。`,
].join('\n');

// -------------------- Web Audio 合成音效 --------------------
const WwSFX = {
  ctx: null,
  muted: false,
  ensure() {
    if (this.muted) return null;
    try {
      const shared = typeof getSharedAudioCtx === 'function' ? getSharedAudioCtx() : null;
      if (shared) return shared;
      const AC = (uiWin && (uiWin.AudioContext || uiWin.webkitAudioContext))
        || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  },
  tone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
    const c = this.ensure();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  },
  flip() { this.tone(420, 0.09, 'triangle', 0.11); this.tone(660, 0.12, 'triangle', 0.09, 0.06); },
  night() { this.tone(180, 0.45, 'sine', 0.12); this.tone(135, 0.6, 'triangle', 0.1, 0.18); },
  dawn() { this.tone(392, 0.18, 'triangle', 0.1); this.tone(523, 0.28, 'sine', 0.11, 0.14); },
  vote() { this.tone(540, 0.07, 'sine', 0.08); },
  gavel() { this.tone(150, 0.18, 'square', 0.14); this.tone(105, 0.28, 'sawtooth', 0.12, 0.12); },
  slash() { this.tone(240, 0.12, 'sawtooth', 0.14); this.tone(110, 0.3, 'sawtooth', 0.15, 0.08); },
  heal() { this.tone(523, 0.16, 'sine', 0.1); this.tone(659, 0.18, 'sine', 0.1, 0.1); this.tone(784, 0.3, 'sine', 0.11, 0.2); },
  poison() { this.tone(260, 0.2, 'sawtooth', 0.09); this.tone(195, 0.34, 'triangle', 0.11, 0.12); },
  seer() { this.tone(740, 0.18, 'sine', 0.1); this.tone(988, 0.34, 'sine', 0.11, 0.12); },
  shot() { this.tone(130, 0.1, 'sawtooth', 0.2); this.tone(85, 0.35, 'square', 0.16, 0.04); },
};

// -------------------- 状态管理与定时器 --------------------
let wwTimers = [];
function clearWwTimers() {
  for (const t of wwTimers) clearTimeout(t);
  wwTimers = [];
}

function scheduleWwTimer(fn, ms, token) {
  const t = setTimeout(() => {
    wwTimers = wwTimers.filter(x => x !== t);
    const ww = ensureWwState();
    if (token && (!ww.game || ww.game.token !== token)) return;
    fn();
  }, ms);
  wwTimers.push(t);
  return t;
}

function ensureWwState() {
  const gh = host.ensureGhState();
  if (!gh.ww) {
    gh.ww = {
      boardSize: 6,
      myRolePref: 'random',
      selectedFriends: [],
      logTab: 'public',
      logDrawerOpen: false,
      promptModalOpen: false,
      speechDraft: '',
      lastWordsDraft: '',
      chatDraft: '',
      game: null,
    };
  }
  return gh.ww;
}

function getWwConfig() {
  const cfg = state.config || {};
  const rawPrompt = typeof cfg.ghWwPrompt === 'string' ? cfg.ghWwPrompt : '';
  const isLegacyDefault = rawPrompt.includes('【真人线下熟人面杀铁律】');
  return {
    customPrompt: isLegacyDefault ? '' : rawPrompt,
    includeDb: cfg.ghWwIncludeDb !== false,
    includeStory: cfg.ghWwIncludeStory !== false,
  };
}

function saveWwConfigPatch(patch) {
  if (!state.config) return;
  Object.assign(state.config, patch);
  if (typeof saveJSON === 'function' && STORAGE_KEY_CFG) {
    saveJSON(STORAGE_KEY_CFG, state.config);
  }
}

// -------------------- 副 API 前置检查与通用 JSON 请求 --------------------
function checkSubApiReady() {
  const cfg = state.config || {};
  const hasSubApi = Boolean(
    String(cfg.apiBaseUrl || '').trim()
    && String(cfg.apiKey || '').trim()
    && String(cfg.model || '').trim()
  );
  if (!hasSubApi) {
    return {
      ok: false,
      reason: '未连接副 API：请先在「设置 → API与记忆」填写副 API 地址、Key 与模型名后再试。',
    };
  }
  if (cfg.chatRoute === 'tavern') {
    return {
      ok: false,
      reason: '当前聊天通道为酒馆主 API，狼人杀好友局仅支持副 API 生成，请在「设置 → API与记忆」切回副 API。',
    };
  }
  return { ok: true };
}

function sanitizeWwGameForSave(g) {
  if (!g || g.phase === 'ended') return null;
  let copy = null;
  try {
    copy = JSON.parse(JSON.stringify({
      ...g,
      contextCache: null,
      vfx: null,
      pendingHunterNext: null,
      pendingAfterLastWords: null,
      aiBusy: false,
      aiStatus: '',
    }));
  } catch {
    return null;
  }
  // 若发牌动画中退出，恢复时直接处于已翻牌可确认状态
  if (copy.phase === 'deal' && copy.roleModal && copy.roleModal.open) {
    copy.roleModal.stage = 'revealed';
    copy.roleModal.flipped = true;
    copy.roleModal.unlocked = true;
  }
  return copy;
}

function persistWwGame(g, immediate = false) {
  if (!g || g.phase === 'ended') return;
  const clean = sanitizeWwGameForSave(g);
  if (!clean) return;
  const ww = ensureWwState();
  if (typeof host.saveWwSnapshot === 'function') {
    host.saveWwSnapshot({
      boardSize: ww.boardSize,
      myRolePref: ww.myRolePref,
      selectedFriends: Array.isArray(ww.selectedFriends) ? ww.selectedFriends.slice() : [],
      logTab: ww.logTab || 'public',
      game: clean,
    }, immediate);
  }
}

function clearWwPersistedSave(immediate = false) {
  if (typeof host.clearWwSave === 'function') host.clearWwSave(immediate);
}

function runAfterExileSettlement(g, exiledSeat) {
  if (!g) return;
  if (checkWinCondition(g)) return;
  const exiled = exiledSeat ? g.players[exiledSeat - 1] : null;
  const exiledLabel = exiled ? `${exiled.seat}号 ${exiled.displayName}` : '放逐对象';
  g.actionDock = !g.players[0].alive
    ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: `🌙 观战进入第 ${g.day + 1} 夜`, nextAction: 'next_night' }
    : { prompt: `${exiledLabel} 已被放逐，准备入夜。`, mode: 'next_night' };
  persistWwGame(g);
  render();
}

function runAfterLastWords(g, exiledSeat) {
  if (!g) return;
  g.pendingLastWordsSeat = null;
  g.pendingAiLastWordsSeat = null;
  const exiled = exiledSeat ? g.players[exiledSeat - 1] : null;
  if (exiled && exiled.role === 'hunter') {
    triggerHunterShot(g, exiled.seat, 'after_exile', exiled.seat);
    return;
  }
  runAfterExileSettlement(g, exiledSeat);
}

function runPendingHunterNext(g) {
  if (!g) return;
  const tag = g.pendingHunterNextTag;
  const exileSeat = g.pendingExileSeat;
  g.pendingHunterSeat = null;
  g.pendingHunterNextTag = null;
  g.pendingExileSeat = null;
  if (tag === 'after_dawn') {
    if (checkWinCondition(g)) return;
    startDaySpeaking(g);
  } else if (tag === 'after_exile') {
    runAfterExileSettlement(g, exileSeat);
  } else {
    if (!checkWinCondition(g)) startDaySpeaking(g);
  }
}

async function runAiExileLastWords(g, exiledSeat) {
  const token = g.token;
  const exiled = g.players[exiledSeat - 1];
  if (!exiled) {
    runAfterLastWords(g, exiledSeat);
    return;
  }
  g.pendingAiLastWordsSeat = exiledSeat;
  g.actionDock = { prompt: `${exiled.seat}号 ${exiled.displayName} 正在发表遗言...`, mode: 'wait' };
  persistWwGame(g);
  render();

  const lwRes = await askAiSpeech(g, exiled, true);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!lwRes.ok) {
    if (!lwRes.aborted) {
      blockOnApiError(g, lwRes.error, 'ai_last_words', { exiledSeat });
    }
    return;
  }

  g.pendingAiLastWordsSeat = null;
  exiled.bubble = lwRes.speech;
  addPublicLog(g, `${exiled.seat}号${exiled.displayName}（遗言）`, lwRes.speech, 'talk');
  g.spotlight = { speaker: `${exiled.seat}号 ${exiled.displayName}`, tag: '遗言', text: lwRes.speech };
  persistWwGame(g);
  render();
  runAfterLastWords(g, exiledSeat);
}

function blockOnApiError(g, reason, retryTag, retryPayload = null) {
  g.aiBusy = false;
  g.aiStatus = '';
  g.apiBlocked = {
    reason: String(reason || '副 API 调用失败'),
    retryTag: typeof retryTag === 'string' ? retryTag : '',
    retryPayload: retryPayload || null,
  };
  persistWwGame(g, true);
  host.showGhToast(`副 API 异常：${String(reason || '').slice(0, 48)}`);
  render();
}

function retryBlockedAction(g) {
  if (!g || !g.apiBlocked) return;
  const { retryTag, retryPayload } = g.apiBlocked;
  g.apiBlocked = null;
  if (retryTag === 'night_wolf') {
    stepNightWolf(g);
  } else if (retryTag === 'night_seer') {
    stepNightSeer(g);
  } else if (retryTag === 'night_witch') {
    stepNightWitch(g);
  } else if (retryTag === 'hunter_shot') {
    triggerHunterShot(g, retryPayload?.hunterSeat || g.pendingHunterSeat, retryPayload?.nextTag || g.pendingHunterNextTag, retryPayload?.exileSeat || g.pendingExileSeat);
  } else if (retryTag === 'day_speak') {
    advanceSpeaker(g);
  } else if (retryTag === 'day_vote') {
    collectAiVotesAndResolve(g);
  } else if (retryTag === 'ai_last_words') {
    runAiExileLastWords(g, retryPayload?.exiledSeat || g.pendingAiLastWordsSeat);
  } else {
    resumeWwLoop(g);
  }
}

function resumeWwLoop(g) {
  if (!g || g.phase === 'ended') return;
  clearWwTimers();
  g.token = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  g.aiBusy = false;
  g.aiStatus = '';
  g.vfx = null;

  if (g.phase === 'deal' && g.roleModal && g.roleModal.open) {
    g.roleModal.stage = 'revealed';
    g.roleModal.flipped = true;
    g.roleModal.unlocked = true;
    persistWwGame(g);
    render();
    ensureWwContextCache(g).catch(() => {});
    return;
  }

  // 若正等待玩家点重试副API，停在报错条上等待即可
  if (g.apiBlocked) {
    render();
    ensureWwContextCache(g).catch(() => {});
    return;
  }

  // 后台刷新上下文缓存
  ensureWwContextCache(g).catch(() => {});

  // 只要正停在玩家手动交互/按钮等待状态，原样恢复界面即可
  const dockMode = g.actionDock?.mode || 'wait';
  if (dockMode !== 'wait') {
    render();
    return;
  }

  // 离开时刚好卡在 AI 思考 / 过场动画中：按当前 phase 安全续跑
  if (g.phase === 'night_wolf') {
    if (g.nightKillSeat) stepNightSeer(g);
    else stepNightWolf(g);
  } else if (g.phase === 'night_seer') {
    const seerDoneToday = Object.values(g.seerChecks || {}).some(list => Array.isArray(list) && list.some(c => c.day === g.day));
    if (seerDoneToday) stepNightWitch(g);
    else stepNightSeer(g);
  } else if (g.phase === 'night_witch') {
    if (g.nightSaved || g.nightPoisonSeat) resolveNightAndDawn(g);
    else stepNightWitch(g);
  } else if (g.phase === 'day_announce') {
    if (!checkWinCondition(g)) {
      g.actionDock = !g.players[0].alive
        ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: '开始观战发言 →', nextAction: 'start_speak' }
        : { prompt: '准备进入白天轮流发言。', mode: 'begin_speak' };
      persistWwGame(g);
      render();
    }
  } else if (g.phase === 'hunter_shot') {
    if (g.pendingHunterSeat) {
      triggerHunterShot(g, g.pendingHunterSeat, g.pendingHunterNextTag, g.pendingExileSeat);
    } else {
      runPendingHunterNext(g);
    }
  } else if (g.phase === 'day_speak') {
    advanceSpeaker(g);
  } else if (g.phase === 'day_vote') {
    if (g.pendingAiLastWordsSeat) {
      runAiExileLastWords(g, g.pendingAiLastWordsSeat);
    } else {
      collectAiVotesAndResolve(g);
    }
  } else {
    render();
  }
}

function resumeSavedGame() {
  const saved = typeof host.getSavedWw === 'function' ? host.getSavedWw() : null;
  if (!saved || !saved.game) {
    host.showGhToast('没有可继续的狼人杀存档');
    return false;
  }
  clearWwTimers();
  let restored = null;
  try {
    restored = JSON.parse(JSON.stringify(saved.game));
  } catch {
    host.showGhToast('狼人杀存档损坏，请重新开局');
    clearWwPersistedSave(true);
    return false;
  }
  const ww = ensureWwState();
  if (saved.boardSize) ww.boardSize = saved.boardSize;
  if (saved.myRolePref) ww.myRolePref = saved.myRolePref;
  if (Array.isArray(saved.selectedFriends)) ww.selectedFriends = saved.selectedFriends.slice();
  ww.logTab = saved.logTab || 'public';
  ww.logDrawerOpen = false;
  ww.game = restored;
  ww._pausedWw = false;
  host.ensureGhState().view = 'ww_table';
  resumeWwLoop(ww.game);
  host.showGhToast(`已恢复狼人杀对局（第 ${restored.day || 1} 天）`);
  return true;
}

async function callWwSubApiJson(g, sysPrompt, usrPrompt, statusText, maxAttempts = 2) {
  const token = g.token;
  const check = checkSubApiReady();
  if (!check.ok) {
    return { ok: false, error: check.reason };
  }

  g.apiBlocked = null;
  g.aiBusy = true;
  g.aiStatus = statusText || '好友思考中...';
  render();

  let lastErr = '';
  let feedback = '';
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (!ensureWwState().game || ensureWwState().game.token !== token) {
      return { ok: false, aborted: true };
    }
    if (attempt > 1) {
      g.aiStatus = `${statusText || '好友思考中'}（重试 ${attempt}/${maxAttempts}）...`;
      render();
    }
    try {
      const promptWithFeedback = feedback
        ? `${usrPrompt}\n\n【⚠️ 上次输出格式校验失败】${feedback}\n请严格只输出纯 JSON 对象，不要包含 Markdown 代码块或多余解释。`
        : usrPrompt;
      const raw = await callSubApi(sysPrompt, promptWithFeedback, null, true, 'chat');
      if (!ensureWwState().game || ensureWwState().game.token !== token) {
        return { ok: false, aborted: true };
      }
      const parsed = (raw && typeof raw === 'object' && raw.__toolArgs)
        ? raw.__toolArgs
        : tryParseJsonSafe(typeof raw === 'string' ? raw : '');
      if (parsed && typeof parsed === 'object') {
        g.aiBusy = false;
        g.aiStatus = '';
        return { ok: true, data: parsed };
      }
      feedback = '返回内容不是合法 JSON 对象。';
      lastErr = '返回非 JSON 格式';
    } catch (err) {
      lastErr = String(err?.message || err || '请求失败').slice(0, 90);
      break;
    }
  }

  g.aiBusy = false;
  g.aiStatus = '';
  return { ok: false, error: lastErr || '副 API 未返回有效 JSON' };
}

// -------------------- 全场人设 / 数据库记忆 / 正文上下文缓存 --------------------
async function ensureWwContextCache(g) {
  const aiNames = g.players.filter(p => !p.isHuman).map(p => p.name);
  const wwCfg = getWwConfig();
  const floorsToRead = Math.max(1, Math.min(30, Number(state.config?.contextFloors) || 10));

  const playerLines = (g.publicLog || []).filter(m => m.kind === 'me');
  const latestMe = playerLines.length ? playerLines[playerLines.length - 1].text : '';
  const recentSnippet = (g.publicLog || [])
    .filter(m => m.kind !== 'sys')
    .slice(-10)
    .map(m => `${m.speaker}:${m.text}`)
    .join(' ');
  const sig = `${wwCfg.includeDb ? 1 : 0}|${wwCfg.includeStory ? 1 : 0}|${playerLines.length}|${latestMe}`;

  if (g.contextCache && g.contextCache.sig === sig) {
    return g.contextCache;
  }

  let storyCtx = g.contextCache?.storyCtx || '';
  const perCharBrain = g.contextCache?.perCharBrain || {};
  let acu = g.contextCache?.acu || { text: '', codes: [] };
  let hypnosisEjsCtx = g.contextCache?.hypnosisEjsCtx || '';

  if (wwCfg.includeStory && !storyCtx && typeof getRecentStoryContext === 'function') {
    try {
      storyCtx = await getRecentStoryContext(floorsToRead, 3600);
    } catch {}
  }

  if (!g.contextCache && typeof loadAllCharLorebookEntries === 'function') {
    try {
      const rows = await loadAllCharLorebookEntries();
      const hypRow = (rows || []).find(({ entry }) => {
        if (!entry || entry.enabled === false) return false;
        const c = String(entry.comment || '').trim().toLowerCase();
        return c === '催眠度ejs' || c.includes('催眠度ejs');
      });
      if (hypRow?.entry?.content) {
        const rawHyp = String(hypRow.entry.content);
        hypnosisEjsCtx = typeof sanitizePromptText === 'function'
          ? String(sanitizePromptText(rawHyp) || '').trim()
          : rawHyp.trim();
      }
    } catch {}
  }

  const queryText = `${aiNames.join(' ')} ${latestMe} ${recentSnippet}`.trim() || `${aiNames.join(' ')} 狼人杀 关系 暗示`;

  try {
    const tasks = [];
    // 为本局所有参战 AI 好友一次性拉取基础人设（之后复用）
    for (const name of aiNames) {
      if (!perCharBrain[name] && typeof retrieveBrainMemories === 'function') {
        tasks.push(
          retrieveBrainMemories({
            members: [name],
            queryText: `${name} ${queryText}`,
            maxPersona: 5,
            maxMemories: wwCfg.includeDb ? 4 : 0,
            strictMembers: true,
          }).then(res => { if (res) perCharBrain[name] = res; }).catch(() => {})
        );
      }
    }
    if (wwCfg.includeDb && typeof retrieveAcuSummaries === 'function') {
      tasks.push(
        retrieveAcuSummaries({
          members: aiNames,
          queryText,
          storySnippet: wwCfg.includeStory ? String(storyCtx || '').slice(-1400) : '',
        }).then(res => { if (res) acu = res; }).catch(() => {})
      );
    }
    if (tasks.length) await Promise.all(tasks);
  } catch {}

  g.contextCache = {
    storyCtx: wwCfg.includeStory ? String(storyCtx || '') : '',
    perCharBrain,
    acu: wwCfg.includeDb ? acu : { text: '', codes: [] },
    hypnosisEjsCtx,
    sig,
  };
  return g.contextCache;
}

// -------------------- Prompt 构造器（全员人设 + 按设置挂载数据库与正文） --------------------
function buildCustomSystemHeader(g) {
  const playerName = host.getPlayerDisplayName();
  const rosterShort = g.players.map(p => `${p.seat}号${p.isHuman ? playerName : p.name}`).join('、');
  const wwCfg = getWwConfig();
  const tpl = (wwCfg.customPrompt && wwCfg.customPrompt.trim()) ? wwCfg.customPrompt.trim() : DEFAULT_GH_WW_PROMPT;
  return tpl
    .replace(/\{\{user\}\}/g, playerName)
    .replace(/\{\{roster\}\}/g, rosterShort);
}

function buildAllPlayersRosterBlock(g, ctxData, focusNames = null) {
  const playerName = host.getPlayerDisplayName();
  const wwCfg = getWwConfig();
  const aiCount = g.players.length - 1;
  // 按人数自适应单人人设长度，确保 9 人局也不会爆上下文
  const personaCap = aiCount >= 7 ? 380 : aiCount >= 5 ? 520 : 700;
  const memCap = aiCount >= 7 ? 220 : 340;

  const lines = [`【本局全部 ${g.players.length} 名玩家档案与当前状态】`];
  for (const p of g.players) {
    if (p.isHuman) {
      lines.push(`- ${p.seat}号「${playerName}」（主角/人类玩家）｜状态：${p.alive ? '存活' : `出局(${p.deathCause})`}`);
      continue;
    }
    const rich = typeof formatRichCharStateForSocial === 'function'
      ? formatRichCharStateForSocial(p.name, '狼人杀牌友')
      : `- 【${p.name}】`;
    const brain = ctxData.perCharBrain?.[p.name] || {};
    const isFocused = !focusNames || focusNames.includes(p.name);
    const pTxt = String(brain.personaCtx || brain.personaBlock || '').trim().slice(0, isFocused ? personaCap : Math.floor(personaCap * 0.65));
    const mTxt = wwCfg.includeDb
      ? String(brain.memoryCtx || brain.memoryBlock || '').trim().slice(0, isFocused ? memCap : 140)
      : '';
    lines.push(
      `- ${p.seat}号「${p.name}」｜状态：${p.alive ? '存活' : `出局(${p.deathCause})`}`,
      `  状态数值：${rich.replace(/\n+/g, ' / ')}`
    );
    if (pTxt) lines.push(`  基础人设：${pTxt.replace(/\n+/g, ' ')}`);
    if (mTxt) lines.push(`  关联记忆：${mTxt.replace(/\n+/g, ' ')}`);
  }
  return lines.join('\n');
}

function buildOptionalContextBlocks(ctxData) {
  const wwCfg = getWwConfig();
  const parts = [];
  if (ctxData.hypnosisEjsCtx) {
    parts.push(`【催眠度判定参考（催眠度ejs）】\n${ctxData.hypnosisEjsCtx.slice(0, 900)}`);
  }
  if (wwCfg.includeDb) {
    const acuTxt = String(ctxData.acu?.text || ctxData.acu?.summaryBlock || '').trim();
    if (acuTxt) {
      parts.push(`【数据库索引 / 历史纪要（${(ctxData.acu?.codes || []).join('、')}）】\n${acuTxt.slice(0, 1400)}`);
    }
  }
  if (wwCfg.includeStory && ctxData.storyCtx) {
    parts.push(`【近期正文上下文】\n${ctxData.storyCtx.slice(-2000)}`);
  }
  return parts.join('\n\n');
}

function buildPublicContext(g) {
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const aliveList = g.players.filter(p => p.alive).map(disp).join('、');
  const deadList = g.players.filter(p => !p.alive).map(p => `${disp(p)}(${p.deathCause})`).join('、') || '暂无';
  const recentLogs = g.publicLog.slice(-18).map(l => `[第${l.day}天] ${l.speaker ? l.speaker + '：' : ''}${l.text}`).join('\n');
  const recentVotes = g.voteHistory.slice(-3).map(v => `第${v.day}天票型：${v.summary.join('；') || '全员弃票'}`).join('\n');
  return [
    `【当前战局】${g.title}（屠边规则）｜第 ${g.day} 天`,
    `存活玩家：${aliveList}`,
    `出局玩家：${deadList}`,
    recentVotes ? `近期票型：\n${recentVotes}` : '',
    `公开记录：\n${recentLogs || '（刚开局）'}`,
  ].filter(Boolean).join('\n');
}

function buildRoleStrategyBrief(player, g) {
  const aliveCount = g.players.filter(p => p.alive).length;
  const isMidLate = g.day >= 2 || aliveCount <= Math.ceil(g.size * 0.72);
  if (player.role === 'werewolf') {
    return [
      `【狼人私密策略】`,
      `- 白天公开发言绝对禁止承认、自爆或漏出自己是狼！在别人眼里你必须是一个理直气壮的好人。`,
      `- 你可以稳妥伪装成普通平民顺势分析/甩锅，也可以看局势假冒预言家（编一个自洽的查验结果来拉拢或泼脏水）抢节奏；注意和狼队友打配合，不要互相暴露。`,
    ].join('\n');
  }
  if (player.role === 'seer') {
    const checks = g.seerChecks[player.seat] || [];
    const foundWolf = checks.some(c => c.isWolf);
    return [
      `【预言家私密策略（屠边局极怕过早吃刀）】`,
      foundWolf
        ? `- 你已经查出狼人！可以结合场上局势选择现在直接亮明预言家身份报出查验带队，或如果局势尚稳先观察发言再拍身份。`
        : `- 你目前还没查到狼人（只摸到好人）。如果场上还没人假冒预言家、也没人把你推上抗推位，强烈建议先隐藏身份像普通平民一样发言（千万别说“昨晚我确认过他是好人”之类漏出夜里视野的话！），默默护着好人等攒够决定性优势、遇到假预言家对跳或进入中后期再亮牌。`,
      `- 一旦决定藏身份，就演得像毫无夜里信息的平民；一旦决定起跳，就干脆亮明底牌报清查验。`,
    ].join('\n');
  }
  if (player.role === 'witch') {
    return [
      `【女巫私密策略（屠边局核心神职）】`,
      `- ${isMidLate ? '进入中后期若掌握决定性信息、需要报救人/用药来定输赢，或自己快被票出时，可以果断跳女巫带队；否则继续低调隐藏。' : '前期务必藏好身份装作普通平民，绝对不要主动提及“昨晚平安夜是我救的”或暗示自己有药，避免当晚被狼人精准刀掉。'}`,
    ].join('\n');
  }
  if (player.role === 'hunter') {
    return [
      `【猎人私密策略】`,
      `- 白天平时装普通平民完全隐藏身份，绝不无故自报猎人；只有在快被错投出局或进入决胜轮时再亮明身份威慑带队。`,
    ].join('\n');
  }
  return [
    `【平民策略】`,
    `- 你没有任何夜里视野，认真听前面人发言里的破绽、划水、强行保人或逻辑漏洞，大胆提出自己的怀疑，别跟着大家一味和稀泥。`,
  ].join('\n');
}

function buildSingleRoleSystemPrompt(player, g, ctxData) {
  const playerName = host.getPlayerDisplayName();
  const roleMeta = ROLES[player.role];
  const wolfMates = player.role === 'werewolf'
    ? g.players.filter(p => p.role === 'werewolf' && p.seat !== player.seat).map(p => `${p.seat}号${p.isHuman ? playerName : p.name}`).join('、') || '无（单狼局）'
    : '';
  const seerHistory = player.role === 'seer' && g.seerChecks[player.seat]?.length
    ? g.seerChecks[player.seat].map(c => {
        const tp = g.players[c.target - 1];
        return `第${c.day}夜查验${c.target}号${tp.isHuman ? playerName : tp.name}=${c.isWolf ? '狼人' : '好人'}`;
      }).join('；')
    : '';
  const witchStatus = player.role === 'witch'
    ? `解药(${g.witchSaveLeft ? '剩余' : '已用'})，毒药(${g.witchPoisonLeft ? '剩余' : '已用'})`
    : '';

  const secretParts = [`你本局真实身份是【${roleMeta.name}】（${roleMeta.campName}）。`];
  if (wolfMates) secretParts.push(`你的狼人队友：${wolfMates}。`);
  if (seerHistory) secretParts.push(`你的查验记录：${seerHistory}。`);
  if (witchStatus) secretParts.push(`你的药剂状态：${witchStatus}。`);

  return [
    buildCustomSystemHeader(g),
    `你现在扮演的是 ${player.seat}号「${player.name}」。`,
    secretParts.join(' '),
    buildRoleStrategyBrief(player, g),
    buildAllPlayersRosterBlock(g, ctxData, [player.name]),
    buildOptionalContextBlocks(ctxData),
    `严格只返回纯 JSON，不要输出任何额外解释或 Markdown 代码块。`,
  ].filter(Boolean).join('\n\n');
}

// -------------------- 核心 API 决策（1个身份行动 = 1次副API调用） --------------------

// 1次 API：所有存活 AI 狼人共同密聊并决定刀口
async function askWolfPackDecision(g, aiWolves, aliveTargets, isSuggestionOnly) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const wolfNames = aiWolves.map(w => w.name);
  const allWolvesDesc = g.players.filter(p => p.role === 'werewolf').map(w => `${disp(w)}${w.alive ? '' : '(已出局)'}`).join('、');
  const recentWolfChat = g.wolfLog.slice(-8).map(l => `${l.speaker}：${l.text}`).join('\n') || '（暂无密聊）';

  const sys = [
    buildCustomSystemHeader(g),
    `现在是第 ${g.day} 夜天黑闭眼后的【狼人悄悄密聊】阶段。你需要一次性扮演全部存活的 AI 狼人（${aiWolves.map(disp).join('、')}），演出熟人当狼队友在夜里压低声音咬耳朵商量刀谁的鲜活画面，并决定今晚袭击目标。`,
    `【狼人阵营全员】${allWolvesDesc}`,
    buildAllPlayersRosterBlock(g, ctxData, wolfNames),
    buildOptionalContextBlocks(ctxData),
    `【密聊说明】按各自人设压低声音简短商量 1 句（10～42 字）：可以讨论今晚刀谁最威胁狼队（如猜谁像神职或最能带节奏）、白天谁装平民谁考虑假冒预言家悍跳，以狼队赢下这局为重。`,
    `严格只返回纯 JSON：{"discussions":[{"seat":狼人座位号,"text":"贴合人设的夜晚密聊悄悄话"}],"target":袭击目标座位号数字,"reason":"简短理由"}`,
  ].filter(Boolean).join('\n\n');

  const shuffledTargets = shuffle(aliveTargets);
  const usr = [
    buildPublicContext(g),
    `今晚已有狼人密聊：\n${recentWolfChat}`,
    `今晚可选袭击目标：${shuffledTargets.map(disp).join('、')}`,
    isSuggestionOnly
      ? `你的狼队友 1号「${playerName}」也在睁眼听你们商量（若他刚才在密聊里发了话请直接回应他），请各 AI 狼队友在 discussions 里用各自人设口吻给他出主意，并在 target 给出推荐刀口。`
      : `请各存活狼人在 discussions 里有来有回地简短商议 1 句，并在 target 给出狼队最终统一袭击的座位号。`,
  ].join('\n');

  const res = await callWwSubApiJson(g, sys, usr, '狼人阵营密聊决策中（1次副API）...');
  if (!res.ok) return res;

  const targetSeat = Number(res.data?.target);
  if (!aliveTargets.some(p => p.seat === targetSeat)) {
    return { ok: false, error: `狼人返回的目标座位(${res.data?.target})不在存活名单内` };
  }
  const discussions = Array.isArray(res.data?.discussions) ? res.data.discussions : [];
  return {
    ok: true,
    target: targetSeat,
    discussions,
    reason: String(res.data?.reason || '局势判断').slice(0, 60),
  };
}

// 1次 API：预言家查验 / 猎人开枪
async function askSingleAiTarget(g, player, actionName, candidates, extraPrompt = '') {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const sys = buildSingleRoleSystemPrompt(player, g, ctxData);
  const shuffledCandidates = shuffle(candidates);
  const usr = [
    buildPublicContext(g),
    extraPrompt,
    `请执行【${actionName}】，可选目标（顺序已随机打乱）：${shuffledCandidates.map(disp).join('、')}。`,
    `严格返回纯 JSON：{"target":座位号数字,"reason":"简短想法"}`,
  ].filter(Boolean).join('\n');

  const res = await callWwSubApiJson(g, sys, usr, `${actionName}决策中（1次副API）...`);
  if (!res.ok) return res;

  const seat = Number(res.data?.target);
  if (!candidates.some(p => p.seat === seat)) {
    return { ok: false, error: `${actionName}返回的目标座位(${res.data?.target})无效` };
  }
  return { ok: true, target: seat, reason: String(res.data?.reason || '') };
}

// 1次 API：女巫用药决策（save / poison / skip）
async function askAiWitchDecision(g, witch, victim) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const canSave = Boolean(victim && g.witchSaveLeft && (g.day === 1 || victim.seat !== witch.seat));
  const poisonTargets = g.witchPoisonLeft ? g.players.filter(p => p.alive && p.seat !== witch.seat) : [];

  const sys = buildSingleRoleSystemPrompt(witch, g, ctxData);
  const usr = [
    buildPublicContext(g),
    victim ? `今晚倒牌的是：${disp(victim)}。` : `今晚无人倒牌。`,
    `你的解药：${canSave ? '可用' : '不可用'}；你的毒药：${poisonTargets.length ? '可用（可毒目标：' + shuffle(poisonTargets).map(disp).join('、') + '）' : '不可用'}。`,
    `注意：同一晚最多使用一瓶药。${g.day === 1 ? '首夜信息极少，一般可优先考虑解药保人，切忌首夜无凭无据胡乱盲毒。' : '毒药留给白天发言破绽最明显或大概率是狼的玩家，拿不准可以留药跳过。'}请决定 action（"save" / "poison" / "skip"）与 target（毒杀时的座位号，否则为 0）。`,
    `严格返回纯 JSON：{"action":"save或poison或skip","target":数字,"reason":"简短想法"}`,
  ].join('\n');

  const res = await callWwSubApiJson(g, sys, usr, '女巫权衡用药中（1次副API）...');
  if (!res.ok) return res;

  const act = String(res.data?.action || 'skip').trim().toLowerCase();
  const target = Number(res.data?.target) || 0;
  if (act === 'save' && canSave) return { ok: true, action: 'save', target: victim.seat };
  if (act === 'poison' && poisonTargets.some(p => p.seat === target)) return { ok: true, action: 'poison', target };
  return { ok: true, action: 'skip', target: 0 };
}

// 1次 API：单个角色白天发言或遗言
async function askAiSpeech(g, player, isLastWords = false) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const sys = buildSingleRoleSystemPrompt(player, g, ctxData);

  let turnOrderHint = '';
  if (!isLastWords && Array.isArray(g.speakingQueue) && g.speakingQueue.length) {
    const idx = g.speakingQueue.indexOf(player.seat);
    if (idx >= 0) {
      const spokenSeats = g.speakingQueue.slice(0, idx).map(s => disp(g.players[s - 1]));
      const waitingSeats = g.speakingQueue.slice(idx + 1).map(s => disp(g.players[s - 1]));
      turnOrderHint = idx === 0
        ? `【本轮发言顺位】你是今天第一个开麦发言的前置位（后面还没轮到发言的人：${waitingSeats.join('、') || '无'}，千万别错怪还没轮到说话的人“今天不吭声”！）。前置位信息少时，可按人设自然吐槽第一个发言真难、聊昨晚死讯/平安夜直觉，或点名诈一下场上的熟人看反应。`
        : `【本轮发言顺位】今天在你前面已经发过言的人：${spokenSeats.join('、')}；在你后面还没轮到发言的人：${waitingSeats.join('、') || '无（你是末置位总结位）'}。请直接回应或点评前面刚说过话的人（尤其是踩你、聊到你或「1号你（插话）」刚插的嘴），绝不要把还没轮到发言的人说成“今天一直沉默”！`;
    }
  }

  const usr = [
    buildPublicContext(g),
    turnOrderHint,
    isLastWords
      ? `你（${player.seat}号${player.name}）刚刚被公投放逐出局，请留 1～3 句真实口语遗言（20～75字）：神职此时可以亮明底牌交代关键信息；好人可指出最怀疑谁；狼人可继续演好人拉垫背搅浑水或叹气认输。`
      : `现在轮到你（${player.seat}号${player.name}）公开发言！先在 thought 里私下盘算你本轮的真实策略（如先藏身份装平民、还是决定亮牌、或作为狼人该怎么伪装/假领身份），再在 speech 里说出 20～85 字真正说给全桌人听的自然口语。注意：thought 绝不会公开，speech 里千万不要不小心说漏你不想暴露的底牌！`,
    `严格返回纯 JSON：{"thought":"仅自己知道的一句话策略盘算","speech":"公开发出的口语发言（不含括号动作、引号或角色名前缀）"}`,
  ].filter(Boolean).join('\n');

  const res = await callWwSubApiJson(g, sys, usr, `${player.seat}号 ${player.name} ${isLastWords ? '发表遗言' : '组织发言'}中...`);
  if (!res.ok) return res;

  let speech = String(res.data?.speech || '').trim().slice(0, 180);
  // 防轻量模型失误兜底：若狼人在白天公开发言中不慎直接自爆认狼，自动要求重试一次改口伪装
  if (!isLastWords && player.role === 'werewolf' && /(?:其实|坦白说|承认|没错)?我(?:就是|其实是|真的是|确实是|本来就是)狼(?:人)?(?![的队友])/.test(speech)) {
    const retryRes = await callWwSubApiJson(
      g,
      sys,
      `${usr}\n\n【⚠️ 纠偏】你刚才的发言直接承认自己是狼人自爆了！玩狼人杀白天绝不能认狼，请立刻改口，彻底伪装成好人（平民或假预言家）重新输出 JSON。`,
      `${player.seat}号 ${player.name} 调整说辞中...`,
      1
    );
    if (retryRes.ok && String(retryRes.data?.speech || '').trim()) {
      speech = String(retryRes.data.speech).trim().slice(0, 180);
    }
  }
  if (!speech) return { ok: false, error: `${player.name} 未返回发言内容` };
  return { ok: true, speech };
}

// 1次 API：全体存活 AI 批量放逐投票
async function askAllAiVotesBatch(g, aiVoters, aliveCandidates) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const secretRoleMap = g.players.map(p => `${disp(p)}=${ROLES[p.role].name}`).join('，');

  const sys = [
    buildCustomSystemHeader(g),
    `你是本局狼人杀放逐投票裁判，需要严格按照每个存活 AI 角色的真实阵营利益与刚才白天的发言推理，一次性决定所有存活 AI 的放逐投票：`,
    `- 每人的票向应与她白天指出的怀疑对象基本一致，以本阵营赢下牌局为第一目标（狼人协作冲票抗推好人或倒钩保自己；好人投自己认为最像狼的人，不因为好感就全员无脑跟风；拿不准可弃票填 0）。`,
    `【全场底牌（仅用于各狼人按狼队视角配合，好人严禁开天眼）】${secretRoleMap}`,
    buildAllPlayersRosterBlock(g, ctxData, aiVoters.map(v => v.name)),
    buildOptionalContextBlocks(ctxData),
    `严格只返回纯 JSON：{"votes":[{"seat":投票者座位号,"target":目标座位号或0}]}`,
  ].filter(Boolean).join('\n\n');

  const usr = [
    buildPublicContext(g),
    `需要投票的 AI 座位：${aiVoters.map(disp).join('、')}`,
    `可选放逐目标：${aliveCandidates.map(disp).join('、')}（0 表示弃票）`,
    `请一次性输出所有需要投票的 AI 的投票 JSON。`,
  ].join('\n');

  const res = await callWwSubApiJson(g, sys, usr, '全体好友投票结算中（1次副API）...');
  if (!res.ok) return res;

  if (!Array.isArray(res.data?.votes)) {
    return { ok: false, error: '投票返回缺少 votes 数组' };
  }
  const map = {};
  for (const v of res.data.votes) {
    const vs = Number(v.seat);
    const ts = Number(v.target);
    if (aiVoters.some(x => x.seat === vs) && (ts === 0 || aliveCandidates.some(c => c.seat === ts))) {
      map[vs] = ts;
    }
  }
  // 若有极少数 AI 漏填则记为弃票 (0)
  for (const v of aiVoters) {
    if (map[v.seat] === undefined) map[v.seat] = 0;
  }
  return { ok: true, votes: map };
}

// -------------------- 全屏技能特效控制 --------------------
function playVfx(g, type, title, sub, durationMs = 1650) {
  const token = g.token;
  const sfxMap = {
    wolf_kill: () => WwSFX.slash(),
    seer_good: () => WwSFX.seer(),
    seer_wolf: () => WwSFX.seer(),
    witch_save: () => WwSFX.heal(),
    witch_poison: () => WwSFX.poison(),
    hunter_shot: () => WwSFX.shot(),
    vote_exile: () => WwSFX.gavel(),
  };
  if (sfxMap[type]) sfxMap[type]();

  g.vfx = { type, title, sub };
  render();

  return new Promise(resolve => {
    scheduleWwTimer(() => {
      if (g.vfx && g.vfx.type === type && g.vfx.title === title) {
        g.vfx = null;
        render();
      }
      resolve();
    }, durationMs, token);
  });
}

// -------------------- 日志与权限辅助 --------------------
function canSeeWolfTab(g) {
  if (!g) return false;
  return g.players[0].role === 'werewolf' || g.phase === 'ended' || (!g.players[0].alive && g.spectateGodView);
}

function addPublicLog(g, speaker, text, kind = 'talk') {
  g.publicLog.push({ day: g.day, speaker, text, kind });
  g.actionTimeline.push(`[第${g.day}天] ${speaker ? speaker + '：' : ''}${text}`);
}

function addWolfLog(g, speaker, text) {
  g.wolfLog.push({ day: g.day, speaker, text });
  g.actionTimeline.push(`[第${g.day}夜·狼人密聊] ${speaker}：${text}`);
}

function addSecretTimeline(g, text) {
  g.actionTimeline.push(`[第${g.day}夜·暗线行动] ${text}`);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// -------------------- 开局 & 3D 翻牌动画 --------------------
function startNewGame() {
  clearWwTimers();
  const ww = ensureWwState();
  const cfg = BOARD_CONFIGS[ww.boardSize] || BOARD_CONFIGS[6];
  const unlocked = host.getUnlockedWechatFriends();
  const picked = (ww.selectedFriends || []).filter(n => unlocked.includes(n));

  if (picked.length !== cfg.count - 1) {
    host.showGhToast(`请选择 ${cfg.count - 1} 位微信好友入座`);
    return;
  }

  const apiCheck = checkSubApiReady();
  if (!apiCheck.ok) {
    host.showGhToast(apiCheck.reason);
    return;
  }

  let rolePool = cfg.roles.slice();
  let myRole = null;
  if (ww.myRolePref !== 'random' && rolePool.includes(ww.myRolePref)) {
    myRole = ww.myRolePref;
    rolePool.splice(rolePool.indexOf(myRole), 1);
    rolePool = shuffle(rolePool);
  } else {
    rolePool = shuffle(rolePool);
    myRole = rolePool.shift();
  }

  const playerName = host.getPlayerDisplayName();
  const players = [
    {
      seat: 1,
      isHuman: true,
      name: playerName,
      displayName: '你',
      role: myRole,
      alive: true,
      deathCause: '',
      bubble: '',
    },
    ...picked.map((name, idx) => ({
      seat: idx + 2,
      isHuman: false,
      name,
      displayName: name,
      role: rolePool[idx],
      alive: true,
      deathCause: '',
      bubble: '',
    })),
  ];

  const token = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const g = {
    token,
    size: cfg.count,
    title: cfg.title,
    day: 1,
    phase: 'deal',
    players,
    witchSaveLeft: true,
    witchPoisonLeft: true,
    seerChecks: {},
    nightKillSeat: null,
    nightSaved: false,
    nightPoisonSeat: null,
    lastNightSavedSeat: null,
    speakingQueue: [],
    speakingIdx: 0,
    currentSpeaker: null,
    votes: {},
    voteHistory: [],
    publicLog: [],
    wolfLog: [],
    actionTimeline: [],
    selectableSeats: [],
    selectedTarget: null,
    pendingHunterSeat: null,
    pendingHunterNextTag: null,
    pendingExileSeat: null,
    pendingLastWordsSeat: null,
    pendingAiLastWordsSeat: null,
    winner: null,
    winReason: '',
    spectateGodView: false,
    aiBusy: false,
    aiStatus: '',
    apiBlocked: null,
    contextCache: null,
    vfx: null,
    spotlight: null,
    phaseHeader: { icon: '🃏', title: '命运发牌中', sub: '请先确认你的身份底牌' },
    actionDock: { prompt: '等待确认身份底牌...', mode: 'wait' },
    roleModal: { open: true, firstTime: true, stage: 'dealing', flipped: false, unlocked: false },
    endModalOpen: false,
    exportedToInput: false,
  };

  ww.game = g;
  ww.logTab = 'public';
  ww.logDrawerOpen = false;
  ww.speechDraft = '';
  ww.lastWordsDraft = '';
  ww.chatDraft = '';

  const gh = host.ensureGhState();
  gh.view = 'ww_table';

  addPublicLog(g, '系统', `开局！本局为【${cfg.title}】（屠边规则），共 ${cfg.count} 位玩家入座。`, 'sys');
  if (myRole === 'werewolf') {
    const mates = players.filter(p => p.role === 'werewolf' && p.seat !== 1).map(p => `${p.seat}号${p.displayName}`);
    addWolfLog(g, '系统', `你的狼人队友是：${mates.join('、') || '无（单狼局）'}。`);
  }

  WwSFX.flip();
  persistWwGame(g, true);
  render();

  // 开局身份牌自动翻牌动画 + 解锁确认按钮
  scheduleWwTimer(() => {
    if (!g.roleModal.open) return;
    g.roleModal.stage = 'revealed';
    g.roleModal.flipped = true;
    WwSFX.dawn();
    render();
  }, 850, token);

  scheduleWwTimer(() => {
    if (!g.roleModal.open) return;
    g.roleModal.unlocked = true;
    render();
  }, 1500, token);

  // 后台预热本局全员人设与上下文缓存
  ensureWwContextCache(g).catch(() => {});
}

// -------------------- 胜负判定与结算 --------------------
function checkWinCondition(g) {
  if (!g || g.phase === 'ended') return true;
  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf').length;
  const aliveGods = g.players.filter(p => p.alive && ROLES[p.role].camp === 'god').length;
  const aliveVillagers = g.players.filter(p => p.alive && p.role === 'villager').length;

  if (aliveWolves === 0) {
    finishGame(g, 'good', '所有狼人已被放逐出局，村庄恢复了平静！');
    return true;
  }
  if (aliveVillagers === 0) {
    finishGame(g, 'wolf', '所有平民已全部出局（屠民达成），狼人阵营获胜！');
    return true;
  }
  if (aliveGods === 0) {
    finishGame(g, 'wolf', '所有神职已全部出局（屠神达成），狼人阵营获胜！');
    return true;
  }
  if (aliveWolves >= aliveGods + aliveVillagers) {
    finishGame(g, 'wolf', '狼人数量已追平或超过好人阵营，狼人直接掌控局面！');
    return true;
  }
  return false;
}

function finishGame(g, winner, reason) {
  if (!g || g.phase === 'ended') return;
  clearWwTimers();
  g.phase = 'ended';
  g.winner = winner;
  g.winReason = reason;
  g.selectableSeats = [];
  g.selectedTarget = null;
  g.currentSpeaker = null;
  g.aiBusy = false;
  g.aiStatus = '';
  g.apiBlocked = null;
  g.endModalOpen = true;
  g.phaseHeader = {
    icon: winner === 'good' ? '✨' : '🩸',
    title: winner === 'good' ? '黎明降临 · 好人获胜' : '血月笼罩 · 狼人获胜',
    sub: reason,
  };
  g.actionDock = { prompt: '本局已结束，可查看复盘或写入酒馆输入框。', mode: 'ended' };
  addPublicLog(g, '系统', `🏆 对局结束！${winner === 'good' ? '好人阵营获胜' : '狼人阵营获胜'} —— ${reason}`, 'sys');
  clearWwPersistedSave(true);
  render();
}

// -------------------- 夜晚阶段流程 --------------------
function startNight(g) {
  if (!g || g.phase === 'ended') return;
  g.nightKillSeat = null;
  g.nightSaved = false;
  g.nightPoisonSeat = null;
  g.lastNightSavedSeat = null;
  g.selectableSeats = [];
  g.selectedTarget = null;
  g.currentSpeaker = null;
  g.spotlight = null;
  g.players.forEach(p => { p.bubble = ''; });
  WwSFX.night();
  addPublicLog(g, '系统', `🌙 第 ${g.day} 夜降临，天黑请闭眼……`, 'sys');
  stepNightWolf(g);
}

async function stepNightWolf(g) {
  const token = g.token;
  g.phase = 'night_wolf';
  const me = g.players[0];
  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf');
  const targets = g.players.filter(p => p.alive);

  if (!aliveWolves.length) {
    stepNightSeer(g);
    return;
  }

  // 情况 A：玩家是存活狼人
  if (me.alive && me.role === 'werewolf') {
    g.selectableSeats = targets.map(p => p.seat);
    g.selectedTarget = null;
    g.phaseHeader = {
      icon: '🐺',
      title: `第 ${g.day} 夜 · 狼人请睁眼`,
      sub: '夜晚期间可在「狼人密聊」沟通，点选座位确认今晚袭击目标',
    };
    const aiMates = aliveWolves.filter(p => !p.isHuman);
    if (aiMates.length) {
      g.actionDock = { prompt: '狼队友正在商议今晚刀口...', mode: 'wait' };
      render();
      const sug = await askWolfPackDecision(g, aiMates, targets, true);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      if (!sug.ok) {
        if (!sug.aborted) blockOnApiError(g, sug.error, 'night_wolf');
        return;
      }
      sug.discussions.forEach(d => {
        const wp = g.players[Number(d.seat) - 1];
        if (wp) addWolfLog(g, `${wp.seat}号${wp.displayName}`, String(d.text || '').trim());
      });
      g.selectedTarget = sug.target;
      ensureWwState().logTab = 'wolf';
    }
    g.actionDock = { prompt: '点选上方存活玩家座位，确认今晚袭击目标：', mode: 'wolf_human' };
    persistWwGame(g);
    render();
    return;
  }

  // 情况 B：玩家不是狼人（或已出局）——全部存活狼人合并仅调用 1 次副 API
  g.phaseHeader = { icon: '🌙', title: `第 ${g.day} 夜 · 狼人行动中`, sub: '闭眼静候，黑暗中传来低语……' };
  g.actionDock = { prompt: '天黑请闭眼，狼人正在商议袭击目标...', mode: 'wait' };
  persistWwGame(g);
  render();

  const res = await askWolfPackDecision(g, aliveWolves, targets, false);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'night_wolf');
    return;
  }

  g.nightKillSeat = res.target;
  res.discussions.forEach(d => {
    const wp = g.players[Number(d.seat) - 1];
    if (wp) addWolfLog(g, `${wp.seat}号${wp.displayName}`, String(d.text || '').trim());
  });
  const victim = g.players[res.target - 1];
  addWolfLog(g, '系统', `狼人阵营最终锁定袭击 ${victim.seat}号${victim.displayName}。`);
  addSecretTimeline(g, `狼人袭击了 ${victim.seat}号${victim.displayName}（${res.reason}）`);
  persistWwGame(g);

  if (!me.alive && g.spectateGodView) {
    await playVfx(g, 'wolf_kill', '狼人袭杀', `狼人锁定袭击了 ${victim.seat}号 ${victim.displayName}`, 1450);
    if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  }

  scheduleWwTimer(() => stepNightSeer(g), 550, token);
}

async function stepNightSeer(g) {
  const token = g.token;
  g.phase = 'night_seer';
  const me = g.players[0];
  const seer = g.players.find(p => p.alive && p.role === 'seer');
  if (!seer) {
    scheduleWwTimer(() => stepNightWitch(g), 400, token);
    return;
  }

  const targets = g.players.filter(p => p.alive && p.seat !== seer.seat);
  if (seer.isHuman) {
    g.selectableSeats = targets.map(p => p.seat);
    g.selectedTarget = null;
    g.phaseHeader = { icon: '🔮', title: `第 ${g.day} 夜 · 预言家请睁眼`, sub: '点击一名存活玩家查验他的真实阵营' };
    g.actionDock = { prompt: '点选一名存活玩家进行查验：', mode: 'seer_human' };
    persistWwGame(g);
    render();
    return;
  }

  g.phaseHeader = { icon: '🔮', title: `第 ${g.day} 夜 · 预言家行动中`, sub: '水晶球在暗夜中泛起微光……' };
  g.actionDock = { prompt: '预言家正在查验一名玩家的身份...', mode: 'wait' };
  persistWwGame(g);
  render();

  const checkedSet = new Set((g.seerChecks[seer.seat] || []).map(c => c.target));
  const freshTargets = targets.filter(p => !checkedSet.has(p.seat));
  const seerExtra = g.day === 1
    ? `现在是第 1 夜盲验，场上还没有任何人发言。请从全场任意座位中自然挑选一位你想摸底的对象（不要因为好感或熟悉度每局都条件反射只查 1 号，优先从全场不同人里随机选你觉得最难看透或最有意思的目标）。`
    : `请结合昨天白天的公开发言、投票倾向与互相保人/踩人的破绽，优先查验你最拿不准、最可能藏狼或最影响局势的焦点玩家。`;
  const res = await askSingleAiTarget(g, seer, '预言家查验', freshTargets.length ? freshTargets : targets, seerExtra);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'night_seer');
    return;
  }

  const targetP = g.players[res.target - 1];
  const isWolf = targetP.role === 'werewolf';
  if (!g.seerChecks[seer.seat]) g.seerChecks[seer.seat] = [];
  g.seerChecks[seer.seat].push({ day: g.day, target: targetP.seat, isWolf });
  addSecretTimeline(g, `预言家 ${seer.seat}号${seer.displayName} 查验了 ${targetP.seat}号${targetP.displayName}（结果：${isWolf ? '狼人' : '好人'}）`);
  persistWwGame(g);

  if (!me.alive && g.spectateGodView) {
    await playVfx(g, isWolf ? 'seer_wolf' : 'seer_good', '预言家查验', `${seer.seat}号查验 ${targetP.seat}号${targetP.displayName} → ${isWolf ? '查杀（狼人）' : '金水（好人）'}`, 1450);
    if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  }

  scheduleWwTimer(() => stepNightWitch(g), 500, token);
}

async function stepNightWitch(g) {
  const token = g.token;
  g.phase = 'night_witch';
  const me = g.players[0];
  const witch = g.players.find(p => p.alive && p.role === 'witch');
  if (!witch || (!g.witchSaveLeft && !g.witchPoisonLeft)) {
    scheduleWwTimer(() => resolveNightAndDawn(g), 400, token);
    return;
  }

  const victim = g.nightKillSeat ? g.players[g.nightKillSeat - 1] : null;
  if (witch.isHuman) {
    g.selectableSeats = g.witchPoisonLeft ? g.players.filter(p => p.alive && p.seat !== 1).map(p => p.seat) : [];
    g.selectedTarget = null;
    g.phaseHeader = {
      icon: '🧪',
      title: `第 ${g.day} 夜 · 女巫请睁眼`,
      sub: victim ? `今晚 ${victim.seat}号 ${victim.displayName} 倒牌了，是否用药？` : '今晚无人倒牌',
    };
    g.actionDock = { prompt: '选择是否使用解药或毒药（点选座位可指定毒杀目标）：', mode: 'witch_human' };
    persistWwGame(g);
    render();
    return;
  }

  g.phaseHeader = { icon: '🧪', title: `第 ${g.day} 夜 · 女巫行动中`, sub: '药剂瓶在暗处轻轻晃动……' };
  g.actionDock = { prompt: '女巫正在权衡是否使用解药或毒药...', mode: 'wait' };
  persistWwGame(g);
  render();

  const dec = await askAiWitchDecision(g, witch, victim);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!dec.ok) {
    if (!dec.aborted) blockOnApiError(g, dec.error, 'night_witch');
    return;
  }

  if (dec.action === 'save' && victim) {
    g.nightSaved = true;
    g.witchSaveLeft = false;
    g.lastNightSavedSeat = victim.seat;
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 使用解药救起了 ${victim.seat}号${victim.displayName}`);
    if (!me.alive && g.spectateGodView) {
      await playVfx(g, 'witch_save', '女巫施救', `女巫使用解药救活了 ${victim.seat}号 ${victim.displayName}`, 1500);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
    }
  } else if (dec.action === 'poison' && dec.target) {
    g.nightPoisonSeat = dec.target;
    g.witchPoisonLeft = false;
    const pt = g.players[dec.target - 1];
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 使用毒药毒杀了 ${pt.seat}号${pt.displayName}`);
    if (!me.alive && g.spectateGodView) {
      await playVfx(g, 'witch_poison', '女巫下毒', `女巫对 ${pt.seat}号 ${pt.displayName} 使用了毒药`, 1500);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
    }
  } else {
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 今晚选择不用药`);
  }

  scheduleWwTimer(() => resolveNightAndDawn(g), 500, token);
}

// -------------------- 天亮公告 & 猎人开枪 --------------------
async function resolveNightAndDawn(g) {
  const token = g.token;
  g.phase = 'day_announce';
  g.selectableSeats = [];
  g.selectedTarget = null;
  WwSFX.dawn();

  const deadSeats = [];
  let hunterCanShootSeat = null;

  if (g.nightKillSeat && !g.nightSaved) {
    const p = g.players[g.nightKillSeat - 1];
    if (p.alive) {
      p.alive = false;
      p.deathCause = '昨夜倒牌';
      deadSeats.push(p.seat);
      if (p.role === 'hunter') hunterCanShootSeat = p.seat;
    }
  }
  if (g.nightPoisonSeat) {
    const p = g.players[g.nightPoisonSeat - 1];
    if (p.alive) {
      p.alive = false;
      p.deathCause = '昨夜倒牌';
      if (!deadSeats.includes(p.seat)) deadSeats.push(p.seat);
      if (hunterCanShootSeat === p.seat) hunterCanShootSeat = null;
    }
  }

  if (!deadSeats.length) {
    addPublicLog(g, '法官', `☀️ 天亮了！昨晚是个【平安夜】，无人出局。`, 'sys');
    g.phaseHeader = { icon: '☀️', title: `第 ${g.day} 天 · 平安夜`, sub: '昨晚无人出局，即将开始轮流发言' };
  } else {
    const names = deadSeats.map(s => `${s}号${g.players[s - 1].displayName}`).join('、');
    addPublicLog(g, '法官', `☀️ 天亮了！昨晚倒牌出局的是：${names}。`, 'sys');
    g.phaseHeader = { icon: '☀️', title: `第 ${g.day} 天 · 昨夜死讯`, sub: `昨晚倒牌：${names}` };
    await playVfx(g, 'wolf_kill', '昨夜倒牌', `${names} 倒在了血月之下`, 1550);
    if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  }

  if (hunterCanShootSeat) {
    triggerHunterShot(g, hunterCanShootSeat, 'after_dawn');
    return;
  }

  if (checkWinCondition(g)) return;

  g.actionDock = !g.players[0].alive
    ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: '开始观战发言 →', nextAction: 'start_speak' }
    : { prompt: deadSeats.length ? `昨晚 ${deadSeats.map(s => s + '号').join('、')} 倒牌，准备进入白天轮流发言。` : '昨晚平安夜，准备进入白天轮流发言。', mode: 'begin_speak' };
  persistWwGame(g);
  render();
}

async function triggerHunterShot(g, hunterSeat, nextTag = 'after_dawn', exileSeat = null) {
  const token = g.token;
  const hunter = g.players[hunterSeat - 1];
  g.phase = 'hunter_shot';
  g.pendingHunterSeat = hunterSeat;
  g.pendingHunterNextTag = nextTag;
  g.pendingExileSeat = exileSeat || null;

  const targets = g.players.filter(p => p.alive);
  if (!targets.length) { runPendingHunterNext(g); return; }

  addPublicLog(g, '法官', `🔫 ${hunter.seat}号${hunter.displayName} 亮出【猎人】底牌，发动反打技能！`, 'sys');

  if (hunter.isHuman) {
    g.selectableSeats = targets.map(p => p.seat);
    g.selectedTarget = null;
    g.phaseHeader = { icon: '🔫', title: '猎人反打时刻', sub: '你已出局，点击一名存活玩家开枪带走他（或压枪不开）' };
    g.actionDock = { prompt: '点选一名存活玩家座位开枪带走他：', mode: 'hunter_human' };
    persistWwGame(g);
    render();
    return;
  }

  g.phaseHeader = { icon: '🔫', title: `猎人 ${hunter.seat}号${hunter.displayName} 瞄准中`, sub: '等待猎人决定开枪目标' };
  g.actionDock = { prompt: '猎人正在举枪瞄准...', mode: 'wait' };
  persistWwGame(g);
  render();

  const res = await askSingleAiTarget(g, hunter, '猎人开枪', targets, '你是猎人，即将出局，请开枪带走你认为最像狼人的玩家。');
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'hunter_shot', { hunterSeat, nextTag, exileSeat });
    return;
  }
  await executeHunterShot(g, hunter, res.target);
}

async function executeHunterShot(g, hunter, targetSeat) {
  const token = g.token;
  const target = g.players[targetSeat - 1];
  target.alive = false;
  target.deathCause = `被猎人${hunter.seat}号开枪带走`;
  addPublicLog(g, '法官', `💥 枪声响起！猎人 ${hunter.seat}号${hunter.displayName} 开枪带走了 ${target.seat}号${target.displayName}！`, 'sys');
  persistWwGame(g);
  render();
  await playVfx(g, 'hunter_shot', '猎人反打 · 一枪带走', `${hunter.seat}号 ${hunter.displayName} 开枪击倒了 ${target.seat}号 ${target.displayName}！`, 1750);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (checkWinCondition(g)) return;
  runPendingHunterNext(g);
}

// -------------------- 白天轮流发言阶段 --------------------
function startDaySpeaking(g) {
  g.phase = 'day_speak';
  const aliveSeats = g.players.filter(p => p.alive).map(p => p.seat);
  const shift = aliveSeats.length ? (g.day - 1) % aliveSeats.length : 0;
  g.speakingQueue = aliveSeats.slice(shift).concat(aliveSeats.slice(0, shift));
  g.speakingIdx = 0;
  advanceSpeaker(g);
}

async function advanceSpeaker(g) {
  const token = g.token;
  if (!g || g.phase !== 'day_speak') return;

  if (g.speakingIdx >= g.speakingQueue.length) {
    g.currentSpeaker = null;
    startDayVoting(g);
    return;
  }

  const seat = g.speakingQueue[g.speakingIdx];
  const p = g.players[seat - 1];
  g.currentSpeaker = seat;
  g.phaseHeader = {
    icon: '🗣️',
    title: `第 ${g.day} 天 · 轮流发言 (${g.speakingIdx + 1}/${g.speakingQueue.length})`,
    sub: `当前发言：${p.seat}号 ${p.displayName}`,
  };

  if (p.isHuman) {
    ensureWwState().speechDraft = '';
    g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: '轮到你发言', text: '请输入你的推理或发言内容。' };
    g.actionDock = { prompt: '轮到你发言：', mode: 'human_speech' };
    persistWwGame(g);
    render();
    return;
  }

  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: '思考中...', text: '（正在结合人设与全场发言组织逻辑...）' };
  g.actionDock = { prompt: `${p.seat}号 ${p.displayName} 正在发言中...`, mode: 'wait' };
  persistWwGame(g);
  render();

  const res = await askAiSpeech(g, p, false);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'day_speak');
    return;
  }

  p.bubble = res.speech;
  addPublicLog(g, `${p.seat}号${p.displayName}`, res.speech, 'talk');
  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: '发言完成', text: res.speech };

  const nextLabel = g.speakingIdx + 1 < g.speakingQueue.length ? '下一位发言 →' : '进入放逐投票 →';
  g.actionDock = !g.players[0].alive
    ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel, nextAction: 'next_speaker' }
    : { prompt: `${p.seat}号 ${p.displayName} 发言完毕。`, mode: 'next_speaker', nextLabel };
  persistWwGame(g);
  render();
}

// -------------------- 放逐投票阶段 --------------------
function startDayVoting(g) {
  g.phase = 'day_vote';
  g.votes = {};
  const alive = g.players.filter(p => p.alive);
  const me = g.players[0];

  g.phaseHeader = { icon: '🗳️', title: `第 ${g.day} 天 · 放逐投票`, sub: '所有存活玩家投票选出一名放逐对象' };
  if (me.alive) {
    g.selectableSeats = alive.map(p => p.seat);
    g.selectedTarget = null;
    g.actionDock = { prompt: '请点击上方存活玩家座位投票，或选择弃票：', mode: 'vote_human' };
    persistWwGame(g);
    render();
  } else {
    g.selectableSeats = [];
    collectAiVotesAndResolve(g);
  }
}

async function collectAiVotesAndResolve(g) {
  const token = g.token;
  const alive = g.players.filter(p => p.alive);
  const aiVoters = alive.filter(p => !p.isHuman);

  g.actionDock = { prompt: '正在统计全体好友投票（1次副API）...', mode: 'wait' };
  persistWwGame(g);
  render();

  const res = await askAllAiVotesBatch(g, aiVoters, alive);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'day_vote');
    return;
  }
  Object.assign(g.votes, res.votes);

  const tally = {};
  Object.entries(g.votes).forEach(([vSeat, tSeat]) => {
    const t = Number(tSeat);
    if (t > 0) {
      if (!tally[t]) tally[t] = [];
      tally[t].push(Number(vSeat));
    }
  });

  const summaryLines = Object.entries(tally)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([tSeat, voters]) => `${tSeat}号${g.players[tSeat - 1].displayName}（${voters.length}票：${voters.map(v => v + '号').join('、')}）`);

  g.voteHistory.push({ day: g.day, votes: { ...g.votes }, summary: summaryLines });
  addPublicLog(g, '法官', `🗳️ 第 ${g.day} 天票型统计：${summaryLines.length ? summaryLines.join('；') : '全员弃票'}。`, 'sys');

  const sorted = Object.entries(tally).sort((a, b) => b[1].length - a[1].length);

  if (!sorted.length || (sorted.length >= 2 && sorted[0][1].length === sorted[1][1].length)) {
    addPublicLog(g, '法官', `⚖️ 出现平票或全员弃票，今天是【平安日】，无人被放逐！`, 'sys');
    g.actionDock = !g.players[0].alive
      ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: `🌙 观战进入第 ${g.day + 1} 夜`, nextAction: 'next_night' }
      : { prompt: '今天平票/平安日，无人出局，准备入夜。', mode: 'next_night' };
    persistWwGame(g);
    render();
    return;
  }

  const exiledSeat = Number(sorted[0][0]);
  const exiled = g.players[exiledSeat - 1];
  exiled.alive = false;
  exiled.deathCause = `第${g.day}天被放逐`;
  addPublicLog(g, '法官', `🔨 ${exiled.seat}号${exiled.displayName} 得票最高（${sorted[0][1].length}票），被放逐出局！`, 'sys');
  persistWwGame(g);
  render();

  await playVfx(g, 'vote_exile', '放逐出局', `${exiled.seat}号 ${exiled.displayName} 获得 ${sorted[0][1].length} 票，被公投放逐！`, 1700);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;

  if (exiled.isHuman) {
    ensureWwState().lastWordsDraft = '';
    g.pendingLastWordsSeat = exiled.seat;
    g.actionDock = { prompt: '你被投票放逐了，请发表遗言：', mode: 'human_last_words' };
    persistWwGame(g);
    render();
    return;
  }

  await runAiExileLastWords(g, exiled.seat);
}

// -------------------- 战报导出至酒馆输入框 --------------------
function buildWwReportText(g) {
  if (!g) return '';
  const playerName = host.getPlayerDisplayName();
  const lines = [
    `【狼人杀现实约局完整记录 · ${g.title}】`,
    `胜负结果：${g.winner === 'good' ? '好人阵营获胜' : '狼人阵营获胜'}（${g.winReason}）`,
    ``,
    `【全员身份复盘】`,
    ...g.players.map(p => `- ${p.seat}号 ${p.isHuman ? playerName : p.name}：${ROLES[p.role].name}（${p.alive ? '存活' : p.deathCause}）`),
    ``,
    `【全员行动与发言全过程】`,
    ...g.actionTimeline,
  ];
  return lines.join('\n');
}

// -------------------- 视图渲染 --------------------
function renderPromptModal(ww) {
  if (!ww.promptModalOpen) return '';
  const wwCfg = getWwConfig();
  const curPrompt = wwCfg.customPrompt.trim() ? wwCfg.customPrompt : DEFAULT_GH_WW_PROMPT;
  return `
    <div class="gh-modal-wrap">
      <div class="gh-modal-backdrop" data-ww-close-prompt="1"></div>
      <div class="gh-modal-sheet">
        <div class="gh-modal-head">
          <div class="gh-modal-title">⚙ 狼人杀提示词与上下文设置</div>
          <button type="button" class="gh-modal-close" data-ww-close-prompt="1">×</button>
        </div>
        <div class="gh-modal-body">
          <div class="ww-toggle-box">
            <label class="ww-toggle-row">
              <input type="checkbox" id="st-ww-inc-db" ${wwCfg.includeDb ? 'checked' : ''}>
              <span><strong>索引数据库记忆（ACU / 脑内记忆）</strong><em>开启后会按局内发言检索历史纪要与关联记忆</em></span>
            </label>
            <label class="ww-toggle-row">
              <input type="checkbox" id="st-ww-inc-story" ${wwCfg.includeStory ? 'checked' : ''}>
              <span><strong>附加近期正文上下文</strong><em>开启后会把最近酒馆剧情一并发送给副 API</em></span>
            </label>
          </div>
          <div class="gh-prompt-hint">
            本局所有参战好友的人设与 MVU 好感/催眠/暗示会自动发送。自定义提示词支持占位符：<strong>{{user}}</strong>（你的名字）、<strong>{{roster}}</strong>（本局全员名单），修改后自动保存。
          </div>
          <div class="gh-prompt-bar">
            <span class="gh-prompt-lbl">狼人杀好友局系统提示词</span>
            <button type="button" class="gh-prompt-reset" data-ww-reset-prompt="1">恢复默认</button>
          </div>
          <textarea id="st-ww-prompt-ta" class="gh-prompt-ta">${esc(curPrompt)}</textarea>
          <div class="gh-modal-foot">
            <button type="button" class="gh-btn primary sm" data-ww-close-prompt="1">完成</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderRoleCardModal(g) {
  if (!g || !g.roleModal?.open) return '';
  const me = g.players[0];
  const rm = ROLES[me.role];
  const isFirst = g.roleModal.firstTime;
  const flipped = g.roleModal.flipped;
  const unlocked = !isFirst || g.roleModal.unlocked;
  const mates = me.role === 'werewolf'
    ? g.players.filter(p => p.role === 'werewolf' && p.seat !== 1).map(p => `${p.seat}号${p.displayName}`)
    : [];

  return `
    <div class="ww-overlay-wrap">
      <div class="ww-overlay-backdrop" ${!isFirst ? 'data-ww-close-role="1"' : ''}></div>
      <div class="ww-role-modal">
        <div class="ww-role-status ${!flipped ? 'pulse' : ''}">
          ${isFirst
            ? (flipped ? `✨ 身份已揭晓 · 你是【${rm.name}】` : '正在洗牌并发放你的身份底牌……')
            : `你的底牌：${rm.name}（点击卡牌可翻转隐藏）`}
        </div>
        <div class="ww-flip-stage">
          ${flipped && isFirst ? `<div class="ww-burst-ring ${me.role === 'werewolf' ? 'wolf' : 'good'}"></div>` : ''}
          <div class="ww-flip-card ${isFirst ? 'dealing' : ''} ${flipped ? 'flipped' : ''}" data-ww-flip-card="1">
            <div class="ww-flip-face ww-flip-back">
              <div class="ww-back-emblem">🐺</div>
              <div class="ww-back-title">命运底牌</div>
              <div class="ww-back-sub">WEREWOLF</div>
            </div>
            <div class="ww-flip-face ww-flip-front">
              <img src="${esc(rm.img)}" alt="${esc(rm.name)}" />
            </div>
          </div>
        </div>
        ${flipped ? `
          <div class="ww-role-meta">
            <span class="ww-role-badge ${rm.badgeCls}">${esc(rm.campName)}</span>
            <div class="ww-role-name">你的身份：${esc(rm.name)}</div>
            <div class="ww-role-desc">${esc(rm.desc)}</div>
            ${me.role === 'werewolf' ? `<div class="ww-role-mates">🐺 ${mates.length ? `你的狼队友：${esc(mates.join('、'))}` : '本局你是唯一的孤狼！'}</div>` : ''}
          </div>
        ` : ''}
        <button type="button" class="gh-btn primary ww-confirm-role-btn" data-ww-confirm-role="1" ${unlocked ? '' : 'disabled'}>
          ${isFirst ? (unlocked ? '确认身份，进入第 1 夜' : '命运底牌揭晓中...') : '收起身份牌'}
        </button>
      </div>
    </div>
  `;
}

function renderVfxOverlay(g) {
  if (!g || !g.vfx) return '';
  const { type, title, sub } = g.vfx;
  const iconMap = {
    wolf_kill: '🩸',
    seer_good: '✨',
    seer_wolf: '👁️',
    witch_save: '💚',
    witch_poison: '☠️',
    hunter_shot: '🔫',
    vote_exile: '🔨',
  };
  return `
    <div class="ww-vfx-overlay ww-vfx-${esc(type)}">
      <div class="ww-vfx-card">
        <div class="ww-vfx-icon">${iconMap[type] || '⚡'}</div>
        <div class="ww-vfx-title">${esc(title)}</div>
        <div class="ww-vfx-sub">${esc(sub)}</div>
      </div>
    </div>
  `;
}

function renderEndModal(g) {
  if (!g || g.phase !== 'ended' || !g.endModalOpen) return '';
  const isGood = g.winner === 'good';
  return `
    <div class="ww-overlay-wrap">
      <div class="ww-overlay-backdrop" data-ww-close-end="1"></div>
      <div class="ww-end-sheet">
        <div class="ww-end-head">
          <span class="ww-end-badge ${isGood ? 'good' : 'wolf'}">${isGood ? '✨ 好人阵营胜利' : '🩸 狼人阵营胜利'}</span>
          <div class="ww-end-title">${isGood ? '黎明降临 · 好人获胜' : '血月笼罩 · 狼人获胜'}</div>
          <div class="ww-end-reason">${esc(g.winReason)}</div>
        </div>
        <div class="ww-end-grid">
          ${g.players.map(p => {
            const rm = ROLES[p.role];
            return `
              <div class="ww-end-card ${p.alive ? 'alive' : 'dead'}">
                <div class="ww-end-img-wrap">
                  <img src="${esc(rm.img)}" alt="${esc(rm.name)}" />
                  <span class="ww-end-seat">${p.seat}号</span>
                  <span class="ww-end-stat ${p.alive ? 'alive' : 'dead'}">${p.alive ? '存活' : '出局'}</span>
                </div>
                <div class="ww-end-cap">
                  <div class="ww-end-pname">${esc(p.displayName)}</div>
                  <div class="ww-end-rname ${rm.badgeCls}">${esc(rm.name)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="ww-end-actions">
          <button type="button" class="gh-btn primary" data-ww-export-input="1">
            ${g.exportedToInput ? '✓ 已填入酒馆输入框' : '📝 写入酒馆输入框'}
          </button>
          <button type="button" class="gh-btn ghost" data-ww-rematch="1">🔄 再来一局</button>
          <button type="button" class="gh-btn ghost" data-ww-back-lobby="1">返回大厅</button>
        </div>
      </div>
    </div>
  `;
}

function renderWwLobby() {
  const ww = ensureWwState();
  const unlockedFriends = host.getUnlockedWechatFriends();
  const cfg = BOARD_CONFIGS[ww.boardSize] || BOARD_CONFIGS[6];
  const need = cfg.count - 1;

  // 自动清理已不可用的好友并默认补齐
  ww.selectedFriends = (ww.selectedFriends || []).filter(n => unlockedFriends.includes(n)).slice(0, need);
  if (ww.selectedFriends.length < need && unlockedFriends.length >= need && !ww._userTouchedSelection) {
    for (const n of unlockedFriends) {
      if (!ww.selectedFriends.includes(n)) ww.selectedFriends.push(n);
      if (ww.selectedFriends.length === need) break;
    }
  }

  const apiCheck = checkSubApiReady();
  const wwCfg = getWwConfig();
  const canStart = ww.selectedFriends.length === need && apiCheck.ok;
  const savedWw = typeof host.getSavedWw === 'function' ? host.getSavedWw() : null;
  const savedBannerHtml = savedWw && savedWw.game ? (() => {
    const sg = savedWw.game;
    const aliveCnt = Array.isArray(sg.players) ? sg.players.filter(p => p.alive).length : 0;
    const myRoleName = sg.players?.[0]?.role && ROLES[sg.players[0].role] ? ROLES[sg.players[0].role].name : '未知';
    const tStr = typeof host.formatSaveTime === 'function' ? host.formatSaveTime(savedWw.savedAt) : '';
    return `
      <div class="gh-save-card ww">
        <div class="gh-save-head">
          <span class="gh-save-badge ww">💾 狼人杀未完存档</span>
          <span class="gh-save-time">${esc(tStr)}</span>
        </div>
        <div class="gh-save-title">${esc(sg.title || '狼人杀')} · 第 ${sg.day || 1} 天（${esc(sg.phaseHeader?.title || '进行中')}）</div>
        <div class="gh-save-sub">你的身份：${esc(myRoleName)} · 存活 ${aliveCnt}/${sg.size || 0} 人</div>
        <div class="gh-save-actions">
          <button type="button" class="gh-btn primary sm" data-ww-resume="1">▶ 继续对局</button>
          <button type="button" class="gh-btn ghost sm" data-ww-drop="1">🗑 放弃存档</button>
        </div>
      </div>
    `;
  })() : '';

  return `
    <div class="gh-app ww-app" style="--ww-bg-url:url('${esc(WW_ASSET_BASE + 'bg_hall.jpg')}');">
      <div class="ww-bg-layer lobby"></div>
      <div class="gh-topbar ww-topbar">
        <button type="button" class="gh-back-btn" data-gh-nav="home" title="返回游艺厅">${ICONS.back || '‹'}</button>
        <div class="gh-top-title">狼人杀 · 好友现实局</div>
        <button type="button" class="gh-sfx-btn" data-ww-open-prompt="1" title="提示词与上下文设置">⚙</button>
        ${host.renderFsBtnHtml()}
      </div>

      <div class="gh-scroll ww-lobby-scroll">
        <div class="ww-hero-banner">
          <div class="ww-hero-tag">仅微信好友 · 副API驱动 · 自动存档</div>
          <div class="ww-hero-h1">血月庄园 · 面杀局</div>
          <div class="ww-hero-sub">支持 5/6/7/8/9 人屠边局，每行动独立调用 1 次副 API，退出或关闭手机都会自动保存进度</div>
        </div>

        ${savedBannerHtml}

        ${!apiCheck.ok ? `
          <div class="ww-api-warn">
            <span>⚠️ ${esc(apiCheck.reason)}</span>
            <button type="button" class="gh-btn primary sm" data-open-app="settings">前往设置</button>
          </div>
        ` : ''}

        <div class="gh-card-box ww-glass-box">
          <div class="ww-box-head">
            <span class="ww-box-title">选择局数配置</span>
            <span class="ww-box-sub">${esc(cfg.desc)}</span>
          </div>
          <div class="ww-board-grid">
            ${[5, 6, 7, 8, 9].map(sz => {
              const b = BOARD_CONFIGS[sz];
              const active = ww.boardSize === sz;
              return `
                <button type="button" class="ww-board-btn ${active ? 'active' : ''}" data-ww-board-size="${sz}">
                  <strong>${b.short}</strong>
                  <span>${b.desc.replace(/\s·\s/g, '/')}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="gh-field-divider"></div>
          <div class="gh-field-row">
            <label class="gh-field-lbl" for="st-ww-role-pref">我的身份偏好</label>
            <select id="st-ww-role-pref" class="ww-select">
              <option value="random" ${ww.myRolePref === 'random' ? 'selected' : ''}>🎲 随机抽取</option>
              <option value="werewolf" ${ww.myRolePref === 'werewolf' ? 'selected' : ''}>🐺 狼人</option>
              <option value="seer" ${ww.myRolePref === 'seer' ? 'selected' : ''}>🔮 预言家</option>
              <option value="witch" ${ww.myRolePref === 'witch' ? 'selected' : ''}>🧪 女巫</option>
              ${cfg.roles.includes('hunter') ? `<option value="hunter" ${ww.myRolePref === 'hunter' ? 'selected' : ''}>🔫 猎人</option>` : ''}
              <option value="villager" ${ww.myRolePref === 'villager' ? 'selected' : ''}>🌾 平民</option>
            </select>
          </div>

          <div class="gh-field-divider"></div>
          <div class="gh-field-row">
            <span class="gh-field-lbl">上下文与提示词（索引:${wwCfg.includeDb ? '开' : '关'} · 正文:${wwCfg.includeStory ? '开' : '关'}）</span>
            <button type="button" class="gh-prompt-trigger" data-ww-open-prompt="1">⚙ 设置</button>
          </div>
        </div>

        <div class="gh-card-box ww-glass-box">
          <div class="ww-box-head">
            <span class="ww-box-title">邀请微信好友入座</span>
            <span class="ww-box-sub">已选 ${ww.selectedFriends.length} / ${need} 位（已解锁 ${unlockedFriends.length} 位）</span>
          </div>
          ${unlockedFriends.length < need ? `
            <div class="ww-empty-hint">
              当前微信已解锁好友共 ${unlockedFriends.length} 位，开 ${cfg.count} 人局需要至少 ${need} 位好友。可先切到更小人数局，或在剧情中解锁更多微信好友。
            </div>
          ` : ''}
          <div class="ww-friend-grid">
            ${unlockedFriends.map(name => {
              const sel = ww.selectedFriends.includes(name);
              const rec = typeof getCharRecord === 'function' ? (getCharRecord(name) || {}) : {};
              const aff = Number(rec.好感度) || 0;
              const hyp = Number(rec.催眠度) || 0;
              return `
                <div class="ww-friend-chip ${sel ? 'selected' : ''}" data-ww-toggle-friend="${esc(name)}">
                  ${host.renderAvatarHtml(name, 'sm')}
                  <div class="ww-fc-info">
                    <div class="ww-fc-name">${esc(name)}</div>
                    <div class="ww-fc-meta">好感 ${aff}${hyp > 0 ? ` · 催眠 ${hyp}` : ''}</div>
                  </div>
                  <div class="ww-fc-check">${sel ? '✓' : '+'}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <button type="button" class="gh-btn primary ww-start-btn" data-ww-start="1" ${canStart ? '' : 'disabled'}>
          🐺 开启 ${cfg.title}（${ww.selectedFriends.length}/${need} 位好友）
        </button>
      </div>
      ${renderPromptModal(ww)}
    </div>
  `;
}

function renderActionDockHtml(g, ww) {
  if (g.apiBlocked) {
    return `
      <div class="ww-dock-err">
        <div class="ww-dock-err-title">⚠️ 副 API 调用失败</div>
        <div class="ww-dock-err-msg">${esc(g.apiBlocked.reason)}</div>
        <div class="ww-dock-btns">
          <button type="button" class="gh-btn primary sm" data-ww-retry-api="1">重试副API</button>
          <button type="button" class="gh-btn ghost sm" data-open-app="settings">前往设置</button>
        </div>
      </div>
    `;
  }

  const dock = g.actionDock || { prompt: '', mode: 'wait' };
  const chosen = g.selectedTarget ? g.players[g.selectedTarget - 1] : null;
  let ctrlHtml = '';

  if (dock.mode === 'wait') {
    ctrlHtml = `<span class="ww-wait-pill">${esc(g.aiStatus || '请稍候...')}</span>`;
  } else if (dock.mode === 'wolf_human') {
    ctrlHtml = `
      <button type="button" class="gh-btn danger sm" data-ww-confirm-wolf="1" ${chosen ? '' : 'disabled'}>
        🩸 确认袭击${chosen ? ` ${chosen.seat}号 ${esc(chosen.displayName)}` : ''}
      </button>
    `;
  } else if (dock.mode === 'seer_human') {
    ctrlHtml = `
      <button type="button" class="gh-btn primary sm" data-ww-confirm-seer="1" ${chosen ? '' : 'disabled'}>
        🔮 查验${chosen ? ` ${chosen.seat}号 ${esc(chosen.displayName)}` : ''}
      </button>
    `;
  } else if (dock.mode === 'witch_human') {
    const victim = g.nightKillSeat ? g.players[g.nightKillSeat - 1] : null;
    const canSave = Boolean(victim && g.witchSaveLeft && (g.day === 1 || victim.seat !== 1));
    ctrlHtml = `
      <button type="button" class="gh-btn success sm" data-ww-witch-save="1" ${canSave ? '' : 'disabled'}>
        💚 解药救 ${victim ? `${victim.seat}号` : ''}
      </button>
      <button type="button" class="gh-btn purple sm" data-ww-witch-poison="1" ${g.witchPoisonLeft && chosen ? '' : 'disabled'}>
        ☠️ 毒杀${chosen ? ` ${chosen.seat}号` : '（先选座位）'}
      </button>
      <button type="button" class="gh-btn ghost sm" data-ww-witch-skip="1">不用药</button>
    `;
  } else if (dock.mode === 'hunter_human') {
    ctrlHtml = `
      <button type="button" class="gh-btn danger sm" data-ww-hunter-fire="1" ${chosen ? '' : 'disabled'}>
        🔫 开枪带走${chosen ? ` ${chosen.seat}号` : ''}
      </button>
      <button type="button" class="gh-btn ghost sm" data-ww-hunter-hold="1">压枪不开</button>
    `;
  } else if (dock.mode === 'begin_speak') {
    ctrlHtml = `<button type="button" class="gh-btn primary sm" data-ww-begin-speak="1">开始轮流发言 →</button>`;
  } else if (dock.mode === 'human_speech') {
    ctrlHtml = `
      <div class="ww-speech-row">
        <input id="st-ww-speech-inp" type="text" class="ww-text-inp" placeholder="输入你的发言推理..." value="${esc(ww.speechDraft || '')}" />
        <button type="button" class="gh-btn primary sm" data-ww-submit-speech="1">发言完毕</button>
      </div>
    `;
  } else if (dock.mode === 'next_speaker') {
    ctrlHtml = `<button type="button" class="gh-btn primary sm" data-ww-next-speaker="1">${esc(dock.nextLabel || '下一位发言 →')}</button>`;
  } else if (dock.mode === 'vote_human') {
    ctrlHtml = `
      <button type="button" class="gh-btn danger sm" data-ww-cast-vote="1" ${chosen ? '' : 'disabled'}>
        🗳️ 投给${chosen ? ` ${chosen.seat}号 ${esc(chosen.displayName)}` : ''}
      </button>
      <button type="button" class="gh-btn ghost sm" data-ww-abstain-vote="1">弃票</button>
    `;
  } else if (dock.mode === 'human_last_words') {
    ctrlHtml = `
      <div class="ww-speech-row">
        <input id="st-ww-lw-inp" type="text" class="ww-text-inp" placeholder="输入你的遗言..." value="${esc(ww.lastWordsDraft || '')}" />
        <button type="button" class="gh-btn danger sm" data-ww-submit-lw="1">留下遗言</button>
      </div>
    `;
  } else if (dock.mode === 'next_night') {
    ctrlHtml = `<button type="button" class="gh-btn primary sm" data-ww-next-night="1">🌙 进入第 ${g.day + 1} 夜</button>`;
  } else if (dock.mode === 'spectate') {
    ctrlHtml = `
      <button type="button" class="gh-btn primary sm" data-ww-spec-next="${esc(dock.nextAction || '')}">${esc(dock.nextLabel || '继续观战 →')}</button>
      <button type="button" class="gh-btn danger sm" data-ww-rematch="1">🔄 直接重开</button>
    `;
  } else if (dock.mode === 'ended') {
    ctrlHtml = `
      <button type="button" class="gh-btn primary sm" data-ww-open-end="1">🏆 查看复盘与战报</button>
      <button type="button" class="gh-btn ghost sm" data-ww-rematch="1">🔄 再来一局</button>
    `;
  }

  return `
    <div class="ww-dock-prompt">${esc(dock.prompt)}</div>
    <div class="ww-dock-btns">${ctrlHtml}</div>
  `;
}

function renderLogColHtml(g, ww) {
  const wolfAllowed = canSeeWolfTab(g);
  if (!wolfAllowed && ww.logTab === 'wolf') ww.logTab = 'public';

  let listHtml = '';
  if (ww.logTab === 'public') {
    listHtml = g.publicLog.map(item => {
      if (item.kind === 'sys') {
        return `<div class="ww-log-item sys">${esc(item.text)}</div>`;
      }
      return `
        <div class="ww-log-item ${item.kind === 'me' ? 'me' : 'talk'}">
          <strong>${esc(item.speaker)}：</strong><span>${esc(item.text)}</span>
        </div>
      `;
    }).join('');
  } else if (ww.logTab === 'wolf') {
    listHtml = g.wolfLog.length
      ? g.wolfLog.map(item => `
          <div class="ww-log-item wolf">
            <strong>🐺 ${esc(item.speaker)}：</strong><span>${esc(item.text)}</span>
          </div>
        `).join('')
      : `<div class="ww-log-empty">暂无狼人密聊记录</div>`;
  } else {
    listHtml = g.voteHistory.length
      ? g.voteHistory.map(vh => `
          <div class="ww-log-item vote">
            <div class="ww-vote-day">第 ${vh.day} 天放逐投票</div>
            ${vh.summary.length ? vh.summary.map(s => `<div>• ${esc(s)}</div>`).join('') : '<div>全员弃票</div>'}
          </div>
        `).join('')
      : `<div class="ww-log-empty">尚未进行过放逐投票</div>`;
  }

  const canSendWolf = g.players[0].alive && g.players[0].role === 'werewolf' && g.phase === 'night_wolf';
  const placeholder = ww.logTab === 'wolf'
    ? (canSendWolf ? '夜晚狼人密聊（仅狼队友可见）...' : '仅夜晚狼人阶段可密聊')
    : (g.players[0].alive ? '桌面自由插话 / 轻声暗示...' : '你已出局，观战中...');

  return `
    <div class="ww-log-col ${ww.logDrawerOpen ? 'drawer-open' : ''}">
      <div class="ww-log-tabs">
        <button type="button" class="ww-log-tab ${ww.logTab === 'public' ? 'active' : ''}" data-ww-log-tab="public">公开记录</button>
        ${wolfAllowed ? `<button type="button" class="ww-log-tab wolf ${ww.logTab === 'wolf' ? 'active' : ''}" data-ww-log-tab="wolf">狼人密聊</button>` : ''}
        <button type="button" class="ww-log-tab ${ww.logTab === 'votes' ? 'active' : ''}" data-ww-log-tab="votes">票型</button>
        <button type="button" class="ww-log-close" data-ww-toggle-log="1">×</button>
      </div>
      <div id="st-ww-log-list" class="ww-log-list">${listHtml}</div>
      <div class="ww-log-input-row">
        <input id="st-ww-chat-inp" type="text" class="ww-text-inp sm" placeholder="${esc(placeholder)}" value="${esc(ww.chatDraft || '')}" />
        <button type="button" class="gh-btn primary sm" data-ww-send-chat="1">发送</button>
      </div>
    </div>
  `;
}

function renderWwTable() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g) return renderWwLobby();

  const me = g.players[0];
  const aliveCnt = g.players.filter(p => p.alive).length;
  const isNight = g.phase.startsWith('night_') || g.phase === 'deal';
  const showAllRoles = g.phase === 'ended' || (!me.alive && g.spectateGodView);
  const iAmWolf = me.role === 'werewolf';

  const seatsHtml = g.players.map(p => {
    const rm = ROLES[p.role];
    const isSpeaking = g.currentSpeaker === p.seat;
    const isSelectable = g.selectableSeats.includes(p.seat);
    const isSelected = g.selectedTarget === p.seat;
    const revealRole = showAllRoles || p.isHuman || (iAmWolf && p.role === 'werewolf');

    let seerBadge = '';
    if (me.role === 'seer' && g.seerChecks[1]) {
      const chk = g.seerChecks[1].find(c => c.target === p.seat);
      if (chk) {
        seerBadge = chk.isWolf
          ? `<span class="ww-tag-mini wolf">查杀</span>`
          : `<span class="ww-tag-mini good">金水</span>`;
      }
    }

    const avatarHtml = p.isHuman
      ? `<div class="gh-avatar sm" style="background:#d97706;"><span>你</span></div>`
      : host.renderAvatarHtml(p.name, 'sm');

    return `
      <div class="ww-seat-card ${p.alive ? '' : 'dead'} ${isSpeaking ? 'speaking' : ''} ${isSelectable ? 'selectable' : ''} ${isSelected ? 'selected' : ''}" data-ww-seat="${p.seat}">
        <div class="ww-seat-top">
          <div class="ww-seat-av-wrap">
            ${avatarHtml}
            <span class="ww-seat-num">${p.seat}</span>
          </div>
          <div class="ww-seat-info">
            <div class="ww-seat-name-row">
              <span class="ww-seat-name">${esc(p.displayName)}</span>
              ${p.isHuman ? `<span class="ww-tag-mini me">我</span>` : ''}
              ${revealRole ? `<span class="ww-tag-mini ${rm.badgeCls}">${esc(rm.name)}</span>` : ''}
              ${seerBadge}
            </div>
            <div class="ww-seat-sub">${p.alive ? (isSpeaking ? '🎙️ 发言中...' : '存活') : `💀 ${esc(p.deathCause || '出局')}`}</div>
          </div>
        </div>
        ${p.bubble ? `<div class="ww-seat-bubble">${esc(p.bubble)}</div>` : ''}
        ${isSelected ? `<div class="ww-seat-picked">已选中</div>` : ''}
      </div>
    `;
  }).join('');

  return `
    <div class="gh-app ww-app" style="--ww-bg-url:url('${esc(WW_ASSET_BASE + 'bg_hall.jpg')}');">
      <div class="ww-bg-layer ${isNight ? 'night' : 'day'}"></div>

      <div class="gh-topbar ww-topbar">
        <button type="button" class="gh-back-btn" data-ww-back-lobby="1" title="${g.phase === 'ended' ? '返回狼人杀大厅' : '自动保存进度并暂离'}">${ICONS.back || '‹'}</button>
        <div class="gh-top-title">狼人杀 · 第${g.day}${isNight ? '夜' : '天'}</div>
        ${!me.alive && g.phase !== 'ended' ? `
          <button type="button" class="gh-sfx-btn ww-god-btn ${g.spectateGodView ? 'on' : ''}" data-ww-god-view="1" title="上帝视角">👁</button>
        ` : ''}
        <button type="button" class="gh-sfx-btn" data-ww-my-card="1" title="查看我的身份牌">🃏</button>
        <button type="button" class="gh-sfx-btn" data-ww-open-prompt="1" title="提示词与上下文设置">⚙</button>
        <button type="button" class="gh-sfx-btn" data-ww-toggle-sfx="1" title="音效开关">${WwSFX.muted ? '🔇' : '🔊'}</button>
        <button type="button" class="gh-sfx-btn ww-log-trigger" data-ww-toggle-log="1" title="记录与密聊">📜</button>
        ${host.renderFsBtnHtml()}
      </div>

      <div class="ww-workspace">
        <div class="ww-arena-col">
          <div class="ww-phase-bar">
            <div class="ww-phase-icon">${g.phaseHeader.icon}</div>
            <div class="ww-phase-text">
              <div class="ww-phase-title">${esc(g.phaseHeader.title)}</div>
              <div class="ww-phase-sub">${esc(g.phaseHeader.sub)}</div>
            </div>
            <div class="ww-alive-pill">存活 ${aliveCnt}/${g.size}</div>
          </div>

          ${g.spotlight ? `
            <div class="ww-spotlight">
              <div class="ww-spot-head">
                <strong>${esc(g.spotlight.speaker)}</strong>
                <span>${esc(g.spotlight.tag)}</span>
              </div>
              <div class="ww-spot-body">${esc(g.spotlight.text)}</div>
            </div>
          ` : ''}

          <div class="ww-seats-scroll">
            <div class="ww-seats-grid ${g.size >= 8 ? 'dense' : ''}">
              ${seatsHtml}
            </div>
          </div>

          <div class="ww-action-dock">
            ${renderActionDockHtml(g, ww)}
          </div>
        </div>

        ${renderLogColHtml(g, ww)}
      </div>

      ${renderRoleCardModal(g)}
      ${renderEndModal(g)}
      ${renderVfxOverlay(g)}
      ${renderPromptModal(ww)}
    </div>
  `;
}

// -------------------- 交互事件处理 --------------------
function submitHumanSpeech() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g || g.phase !== 'day_speak') return;
  const p = g.players[0];
  const txt = String(ww.speechDraft || '').trim() || '过麦。';
  ww.speechDraft = '';
  p.bubble = txt;
  addPublicLog(g, `${p.seat}号${p.displayName}`, txt, 'me');
  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: '已发言', text: txt };
  g.speakingIdx++;
  WwSFX.vote();
  advanceSpeaker(g);
}

function submitHumanLastWords() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g || !g.pendingLastWordsSeat) return;
  const p = g.players[0];
  const txt = String(ww.lastWordsDraft || '').trim() || '我没什么好说的了，祝好人好运。';
  ww.lastWordsDraft = '';
  p.bubble = txt;
  addPublicLog(g, `${p.seat}号${p.displayName}（遗言）`, txt, 'me');
  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: '遗言', text: txt };
  const exiledSeat = g.pendingLastWordsSeat;
  g.pendingLastWordsSeat = null;
  persistWwGame(g);
  render();
  runAfterLastWords(g, exiledSeat);
}

function sendQuickChat() {
  const ww = ensureWwState();
  const g = ww.game;
  const txt = String(ww.chatDraft || '').trim();
  if (!g || !txt) return;

  if (ww.logTab === 'wolf') {
    if (!(g.players[0].alive && g.players[0].role === 'werewolf' && g.phase === 'night_wolf')) {
      host.showGhToast('狼人密聊仅限存活狼人在夜晚行动阶段使用');
      return;
    }
    ww.chatDraft = '';
    addWolfLog(g, '你', txt);
    persistWwGame(g);
    render();
    return;
  }

  if (!g.players[0].alive) {
    host.showGhToast('你已出局，当前处于观战状态');
    return;
  }
  ww.chatDraft = '';
  g.players[0].bubble = txt;
  addPublicLog(g, '1号你（插话）', txt, 'me');
  persistWwGame(g);
  render();
}

function handleClick(target) {
  if (!target || !target.dataset) return false;
  const ww = ensureWwState();
  const g = ww.game;

  if (target.dataset.wwBoardSize) {
    const sz = Number(target.dataset.wwBoardSize);
    if (BOARD_CONFIGS[sz]) {
      ww.boardSize = sz;
      const need = sz - 1;
      const unlocked = host.getUnlockedWechatFriends();
      ww.selectedFriends = (ww.selectedFriends || []).filter(n => unlocked.includes(n));
      if (ww.selectedFriends.length < need) {
        for (const n of unlocked) {
          if (!ww.selectedFriends.includes(n)) ww.selectedFriends.push(n);
          if (ww.selectedFriends.length === need) break;
        }
      } else if (ww.selectedFriends.length > need) {
        ww.selectedFriends = ww.selectedFriends.slice(0, need);
      }
      render();
    }
    return true;
  }

  if (target.dataset.wwToggleFriend) {
    const name = target.dataset.wwToggleFriend;
    ww._userTouchedSelection = true;
    const need = (BOARD_CONFIGS[ww.boardSize]?.count || 6) - 1;
    const idx = ww.selectedFriends.indexOf(name);
    if (idx >= 0) {
      ww.selectedFriends.splice(idx, 1);
    } else {
      if (ww.selectedFriends.length >= need) {
        host.showGhToast(`${ww.boardSize}人局最多邀请 ${need} 位好友`);
        return true;
      }
      ww.selectedFriends.push(name);
    }
    render();
    return true;
  }

  if (target.dataset.wwStart) {
    startNewGame();
    return true;
  }

  if (target.dataset.wwResume) {
    resumeSavedGame();
    return true;
  }

  if (target.dataset.wwDrop) {
    clearWwTimers();
    ww.game = null;
    clearWwPersistedSave(true);
    host.showGhToast('已放弃狼人杀存档');
    render();
    return true;
  }

  if (target.dataset.wwBackLobby) {
    clearWwTimers();
    const unfinished = Boolean(ww.game && ww.game.phase !== 'ended');
    if (unfinished) {
      persistWwGame(ww.game, true);
      ww.game = null;
      host.ensureGhState().view = 'ww_lobby';
      host.showGhToast('狼人杀进度已自动保存，随时可继续');
    } else {
      ww.game = null;
      clearWwPersistedSave(true);
      host.ensureGhState().view = 'ww_lobby';
      render();
    }
    return true;
  }

  if (target.dataset.wwOpenPrompt) {
    ww.promptModalOpen = true;
    render();
    return true;
  }
  if (target.dataset.wwClosePrompt) {
    ww.promptModalOpen = false;
    render();
    return true;
  }
  if (target.dataset.wwResetPrompt) {
    saveWwConfigPatch({ ghWwPrompt: '' });
    host.showGhToast('已恢复狼人杀默认提示词');
    render();
    return true;
  }

  if (target.dataset.wwToggleSfx) {
    WwSFX.muted = !WwSFX.muted;
    render();
    return true;
  }

  if (target.dataset.wwToggleLog) {
    ww.logDrawerOpen = !ww.logDrawerOpen;
    render();
    return true;
  }

  if (target.dataset.wwLogTab) {
    const tab = target.dataset.wwLogTab;
    if (tab === 'wolf' && !canSeeWolfTab(g)) return true;
    ww.logTab = tab;
    render();
    return true;
  }

  if (!g) return false;

  if (target.dataset.wwGodView) {
    if (!g.players[0].alive) {
      g.spectateGodView = !g.spectateGodView;
      host.showGhToast(g.spectateGodView ? '已开启上帝视角（可看全员身份与密聊）' : '已关闭上帝视角');
      render();
    }
    return true;
  }

  if (target.dataset.wwMyCard) {
    g.roleModal = { open: true, firstTime: false, stage: 'revealed', flipped: true, unlocked: true };
    render();
    return true;
  }

  if (target.dataset.wwFlipCard) {
    if (g.roleModal?.open) {
      if (g.roleModal.firstTime && !g.roleModal.unlocked) return true;
      g.roleModal.flipped = !g.roleModal.flipped;
      WwSFX.flip();
      render();
    }
    return true;
  }

  if (target.dataset.wwCloseRole) {
    if (g.roleModal?.open && !g.roleModal.firstTime) {
      g.roleModal.open = false;
      render();
    }
    return true;
  }

  if (target.dataset.wwConfirmRole) {
    if (!g.roleModal?.open) return true;
    if (g.roleModal.firstTime && !g.roleModal.unlocked) return true;
    const wasFirst = g.roleModal.firstTime;
    g.roleModal.open = false;
    g.roleModal.firstTime = false;
    if (wasFirst && g.phase === 'deal') {
      startNight(g);
    } else {
      render();
    }
    return true;
  }

  if (target.dataset.wwSeat) {
    const seat = Number(target.dataset.wwSeat);
    if (g.selectableSeats.includes(seat)) {
      g.selectedTarget = seat;
      WwSFX.vote();
      render();
    }
    return true;
  }

  if (target.dataset.wwConfirmWolf) {
    if (!g.selectedTarget || g.phase !== 'night_wolf') return true;
    const targetP = g.players[g.selectedTarget - 1];
    const token = g.token;
    g.nightKillSeat = targetP.seat;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addWolfLog(g, '你', `锁定袭击 ${targetP.seat}号${targetP.displayName}。`);
    addSecretTimeline(g, `狼人袭击了 ${targetP.seat}号${targetP.displayName}`);
    g.actionDock = { prompt: '袭击目标已锁定，夜幕流转中...', mode: 'wait' };
    persistWwGame(g);
    playVfx(g, 'wolf_kill', '血月猎杀', `狼人锁定袭击 ${targetP.seat}号 ${targetP.displayName}`, 1450).then(() => {
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      stepNightSeer(g);
    });
    return true;
  }

  if (target.dataset.wwConfirmSeer) {
    if (!g.selectedTarget || g.phase !== 'night_seer') return true;
    const targetP = g.players[g.selectedTarget - 1];
    const token = g.token;
    const isWolf = targetP.role === 'werewolf';
    if (!g.seerChecks[1]) g.seerChecks[1] = [];
    g.seerChecks[1].push({ day: g.day, target: targetP.seat, isWolf });
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `预言家 1号你 查验了 ${targetP.seat}号${targetP.displayName}（结果：${isWolf ? '狼人' : '好人'}）`);
    g.actionDock = { prompt: '查验已完成，夜幕流转中...', mode: 'wait' };
    persistWwGame(g);
    playVfx(
      g,
      isWolf ? 'seer_wolf' : 'seer_good',
      isWolf ? '查验结果 · 狼人（查杀）' : '查验结果 · 好人（金水）',
      `${targetP.seat}号 ${targetP.displayName} 是【${isWolf ? '狼人阵营' : '好人阵营'}】`,
      1750
    ).then(() => {
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      stepNightWitch(g);
    });
    return true;
  }

  if (target.dataset.wwWitchSave) {
    const victim = g.nightKillSeat ? g.players[g.nightKillSeat - 1] : null;
    const canSave = Boolean(victim && g.witchSaveLeft && (g.day === 1 || victim.seat !== 1));
    if (!canSave || g.phase !== 'night_witch') return true;
    const token = g.token;
    g.nightSaved = true;
    g.witchSaveLeft = false;
    g.lastNightSavedSeat = victim.seat;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `女巫 1号你 使用解药救起了 ${victim.seat}号${victim.displayName}`);
    g.actionDock = { prompt: '药剂已生效，天色渐明...', mode: 'wait' };
    persistWwGame(g);
    playVfx(g, 'witch_save', '解药生效', `你成功救活了今晚倒牌的 ${victim.seat}号 ${victim.displayName}`, 1550).then(() => {
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      resolveNightAndDawn(g);
    });
    return true;
  }

  if (target.dataset.wwWitchPoison) {
    if (!g.witchPoisonLeft || !g.selectedTarget || g.phase !== 'night_witch') return true;
    const pt = g.players[g.selectedTarget - 1];
    const token = g.token;
    g.nightPoisonSeat = pt.seat;
    g.witchPoisonLeft = false;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `女巫 1号你 使用毒药毒杀了 ${pt.seat}号${pt.displayName}`);
    g.actionDock = { prompt: '毒药已生效，天色渐明...', mode: 'wait' };
    persistWwGame(g);
    playVfx(g, 'witch_poison', '毒药降临', `你对 ${pt.seat}号 ${pt.displayName} 灌下了致命毒药`, 1550).then(() => {
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      resolveNightAndDawn(g);
    });
    return true;
  }

  if (target.dataset.wwWitchSkip) {
    if (g.phase !== 'night_witch') return true;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, '女巫 1号你 今晚选择不用药');
    resolveNightAndDawn(g);
    return true;
  }

  if (target.dataset.wwHunterFire) {
    if (!g.selectedTarget || g.phase !== 'hunter_shot') return true;
    const seat = g.selectedTarget;
    g.selectableSeats = [];
    g.selectedTarget = null;
    executeHunterShot(g, g.players[g.pendingHunterSeat - 1], seat);
    return true;
  }

  if (target.dataset.wwHunterHold) {
    if (g.phase !== 'hunter_shot') return true;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addPublicLog(g, '法官', '猎人选择了压枪不开。', 'sys');
    runPendingHunterNext(g);
    return true;
  }

  if (target.dataset.wwBeginSpeak) {
    if (!checkWinCondition(g)) startDaySpeaking(g);
    return true;
  }

  if (target.dataset.wwSubmitSpeech) {
    submitHumanSpeech();
    return true;
  }

  if (target.dataset.wwNextSpeaker) {
    g.speakingIdx++;
    advanceSpeaker(g);
    return true;
  }

  if (target.dataset.wwCastVote) {
    if (!g.selectedTarget || g.phase !== 'day_vote') return true;
    g.votes[1] = g.selectedTarget;
    g.selectableSeats = [];
    g.selectedTarget = null;
    WwSFX.vote();
    collectAiVotesAndResolve(g);
    return true;
  }

  if (target.dataset.wwAbstainVote) {
    if (g.phase !== 'day_vote') return true;
    g.votes[1] = 0;
    g.selectableSeats = [];
    g.selectedTarget = null;
    WwSFX.vote();
    collectAiVotesAndResolve(g);
    return true;
  }

  if (target.dataset.wwSubmitLw) {
    submitHumanLastWords();
    return true;
  }

  if (target.dataset.wwNextNight) {
    g.day++;
    startNight(g);
    return true;
  }

  if (target.dataset.wwSpecNext) {
    const act = target.dataset.wwSpecNext;
    if (act === 'start_speak') {
      if (!checkWinCondition(g)) startDaySpeaking(g);
    } else if (act === 'next_speaker') {
      g.speakingIdx++;
      advanceSpeaker(g);
    } else if (act === 'next_night') {
      g.day++;
      startNight(g);
    }
    return true;
  }

  if (target.dataset.wwRetryApi) {
    if (g.apiBlocked) {
      retryBlockedAction(g);
    }
    return true;
  }

  if (target.dataset.wwSendChat) {
    sendQuickChat();
    return true;
  }

  if (target.dataset.wwRematch) {
    startNewGame();
    return true;
  }

  if (target.dataset.wwOpenEnd) {
    g.endModalOpen = true;
    render();
    return true;
  }
  if (target.dataset.wwCloseEnd) {
    g.endModalOpen = false;
    render();
    return true;
  }

  if (target.dataset.wwExportInput) {
    const report = buildWwReportText(g);
    if (typeof appendToTavernInput === 'function') {
      appendToTavernInput(report);
      g.exportedToInput = true;
      host.showGhToast('已将全员行动与发言写入酒馆输入框！');
      render();
    } else {
      host.showGhToast('未检测到酒馆输入框');
    }
    return true;
  }

  return false;
}

function bindEvents(rootEl) {
  if (!rootEl || state.activeApp !== 'gamehall') return;
  const ww = ensureWwState();

  const roleSel = $id('st-ww-role-pref');
  if (roleSel) {
    roleSel.addEventListener('change', ev => {
      ww.myRolePref = ev.target.value;
    });
  }

  let wwPromptSaveTimer = null;
  const promptTa = $id('st-ww-prompt-ta');
  if (promptTa) {
    promptTa.addEventListener('input', ev => {
      if (state.config) state.config.ghWwPrompt = ev.target.value;
      if (wwPromptSaveTimer) clearTimeout(wwPromptSaveTimer);
      wwPromptSaveTimer = setTimeout(() => {
        wwPromptSaveTimer = null;
        saveWwConfigPatch({ ghWwPrompt: ev.target.value });
      }, 350);
    });
  }

  const incDb = $id('st-ww-inc-db');
  if (incDb) {
    incDb.addEventListener('change', ev => {
      saveWwConfigPatch({ ghWwIncludeDb: Boolean(ev.target.checked) });
    });
  }

  const incStory = $id('st-ww-inc-story');
  if (incStory) {
    incStory.addEventListener('change', ev => {
      saveWwConfigPatch({ ghWwIncludeStory: Boolean(ev.target.checked) });
    });
  }

  const speechInp = $id('st-ww-speech-inp');
  if (speechInp) {
    speechInp.addEventListener('input', ev => { ww.speechDraft = ev.target.value; });
    speechInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        submitHumanSpeech();
      }
    });
  }

  const lwInp = $id('st-ww-lw-inp');
  if (lwInp) {
    lwInp.addEventListener('input', ev => { ww.lastWordsDraft = ev.target.value; });
    lwInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        submitHumanLastWords();
      }
    });
  }

  const chatInp = $id('st-ww-chat-inp');
  if (chatInp) {
    chatInp.addEventListener('input', ev => { ww.chatDraft = ev.target.value; });
    chatInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        sendQuickChat();
      }
    });
  }

  const logList = $id('st-ww-log-list');
  if (logList) {
    logList.scrollTop = logList.scrollHeight;
  }
}

function onPauseWw() {
  clearWwTimers();
  const ww = state.gamehall?.ww;
  if (ww && ww.game && ww.game.phase !== 'ended') {
    persistWwGame(ww.game, true);
    ww._pausedWw = true;
  }
}

function onResumeWw() {
  const ww = ensureWwState();
  if (ww.game && ww.game.phase !== 'ended' && ww._pausedWw) {
    ww._pausedWw = false;
    resumeWwLoop(ww.game);
  } else if (!ww.game && typeof host.getSavedWw === 'function' && host.getSavedWw()) {
    resumeSavedGame();
  }
}

function cleanupWw() {
  onPauseWw();
  if (WwSFX.ctx) {
    try { WwSFX.ctx.close(); } catch {}
    WwSFX.ctx = null;
  }
}

return {
  renderWwLobby,
  renderWwTable,
  handleClick,
  bindEvents,
  resumeSavedGame,
  onPause: onPauseWw,
  onResume: onResumeWw,
  clearTimers: clearWwTimers,
  cleanup: cleanupWw,
};
