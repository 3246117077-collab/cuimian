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
  render, $id, $q, uiWin,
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
  `这是一场现实里的「狼人杀」线下熟人聚会，大家围坐一圈边聊边玩（参与者包含 {{userSeat}}号「{{user}}」以及多位熟识好友，座位表：{{roster}}）。`,
  `【熟人面杀核心基调】`,
  `1. 轻松熟人局，人设、关系与暗示优先：这是熟人之间图一乐的线下桌游，不是冷冰冰的陌生人电竞审讯！请务必结合你自己的性格、和 {{userSeat}}号「{{user}}」的真实关系/好感度，以及你身上当前生效的暗示来决定说话语气与信任倾向：`,
  `   - 关系亲近、信赖或偏袒 {{userSeat}}号 的角色，不会因为 {{userSeat}}号 话少、划水或一时没思路就莫名死咬狠踩，反而更倾向于替他打圆场、帮他说话或温柔调侃（哪怕拿到实锤怀疑他，语气也会带点纠结、不忍或半开玩笑）；`,
  `   - 性格毒舌、傲娇或本身较真的角色，可以按人设调侃、试探或较真推理；`,
  `   - 若你身上存在生效中的暗示，或与 {{userSeat}}号 在桌下有过💬私聊约定，请在发言、站边和投票倾向里自然体现其影响。`,
  `2. 自然活人口语，拒绝模板播音腔：像现实里熟人围桌聊天那样发言，禁止括号动作、外层引号、角色名前缀，也别满嘴生硬的“我是平民、X号有匪面、过”。发言要紧扣真实盘面（记清谁活着、谁出局、谁发过言、昨天票型），自然接前面人的话茬。`,
  `3. 严守信息视角：好人完全看不到他人底牌与夜晚暗线，严禁开天眼，允许被演技骗到投错人；狼人知晓队友与夜里计划，白天自然伪装并视局势配合。`,
  `4. 顺势玩博弈：在贴合人设与关系的前提下正常找狼、拉票、演戏，不套死板公式，也不为了“秀反套路”做莫名其妙的操作。`,
].join('\n');

const AI_STYLE_SEEDS = [
  '偏激进敢搏，喜欢主动带节奏、给焦点位施压，拿狼敢打大胆战术，拿神敢反逻辑操作',
  '偏稳健细腻，擅长记发言前后矛盾和盘票型细节，不爱无脑冲动，喜欢后发制人',
  '擅长读气氛与演戏，说话很会共情拉票、顺水推舟，装起无辜或煽动情绪特别自然',
  '直觉敏锐且嘴毒，爱抓划水的人盘问、敢直接点名质疑跳身份的人，不轻易盲从带队',
  '心思深沉重局势轮次，凡事会先算值不值、怎么利益最大化，极擅长深水潜伏或钓鱼执法',
  '喜欢制造信息差和反套路，不按常理出牌，经常故意试探别人反应来判断身份',
];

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
  boom() { this.tone(160, 0.14, 'sawtooth', 0.22); this.tone(92, 0.32, 'square', 0.18, 0.05); this.tone(58, 0.45, 'sawtooth', 0.16, 0.12); },
  pk() { this.tone(440, 0.11, 'triangle', 0.11); this.tone(587, 0.15, 'triangle', 0.12, 0.09); },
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
      dmTargetSeat: null,
      game: null,
    };
  }
  return gh.ww;
}

function getHumanPlayer(g) {
  if (!g || !Array.isArray(g.players) || !g.players.length) return null;
  return g.players.find(p => p.isHuman) || g.players[0];
}

function getHumanSeat(g) {
  const me = getHumanPlayer(g);
  return me ? me.seat : 1;
}

function getWwConfig() {
  const cfg = state.config || {};
  const rawPrompt = typeof cfg.ghWwPrompt === 'string' ? cfg.ghWwPrompt : '';
  const isLegacyDefault = rawPrompt.includes('【真人线下熟人面杀铁律】')
    || rawPrompt.includes('【线下熟人面杀基本共识】')
    || rawPrompt.includes('【高阶熟人面杀核心共识】')
    || rawPrompt.includes('【熟人面杀核心原则】');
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
  g.actionDock = !getHumanPlayer(g).alive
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
  } else if (retryTag === 'day_speak' || retryTag === 'day_pk_speak') {
    advanceSpeaker(g);
  } else if (retryTag === 'day_vote' || retryTag === 'day_pk_vote') {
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
      g.actionDock = !getHumanPlayer(g).alive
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
  } else if (g.phase === 'day_speak' || g.phase === 'day_pk_speak') {
    advanceSpeaker(g);
  } else if (g.phase === 'day_vote' || g.phase === 'day_pk_vote') {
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

  const queryText = `${aiNames.join(' ')} ${latestMe} ${recentSnippet}`.trim() || `${aiNames.join(' ')}🐺 狼人杀 关系 暗示`;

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
  const humanSeat = getHumanSeat(g);
  const rosterShort = g.players.map(p => `${p.seat}号${p.isHuman ? playerName : p.name}`).join('、');
  const wwCfg = getWwConfig();
  const tpl = (wwCfg.customPrompt && wwCfg.customPrompt.trim()) ? wwCfg.customPrompt.trim() : DEFAULT_GH_WW_PROMPT;
  return tpl
    .replace(/\{\{userSeat\}\}/g, String(humanSeat))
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

function recordPrivateThought(g, seat, phaseLabel, text) {
  const clean = String(text || '').trim().slice(0, 140);
  if (!clean) return;
  if (!g.privateThoughts || typeof g.privateThoughts !== 'object') g.privateThoughts = {};
  if (!Array.isArray(g.privateThoughts[seat])) g.privateThoughts[seat] = [];
  g.privateThoughts[seat].push({ day: g.day, phase: phaseLabel, text: clean });
  if (g.privateThoughts[seat].length > 6) {
    g.privateThoughts[seat] = g.privateThoughts[seat].slice(-6);
  }
}

function getWitchHistoryList(g) {
  if (Array.isArray(g.witchHistory) && g.witchHistory.length) return g.witchHistory;
  const fallback = [];
  if (g.lastNightSavedSeat) {
    fallback.push({ day: g.day, action: 'save', target: g.lastNightSavedSeat });
  }
  return fallback;
}

function buildPublicContext(g) {
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const boardCfg = BOARD_CONFIGS[g.size] || BOARD_CONFIGS[6];
  const alivePlayers = g.players.filter(p => p.alive);
  const deadPlayers = g.players.filter(p => !p.alive);
  const aliveList = alivePlayers.map(disp).join('、');
  const deadList = deadPlayers.map(p => `${disp(p)}(${p.deathCause})`).join('、') || '暂无';
  const recentLogs = g.publicLog.slice(-42).map(l => `[第${l.day}天] ${l.speaker ? l.speaker + '：' : ''}${l.text}`).join('\n');
  const recentVotes = g.voteHistory.slice(-5).map(v => `${v.label || `第${v.day}天票型`}：${v.summary.join('；') || '全员弃票'}`).join('\n');
  return [
    `【当前战局盘面】${g.title}（配置：${boardCfg.desc}｜屠边规则：神职全出局、平民全出局或狼人数≥好人数即狼胜，狼人全出局即好人胜）｜第 ${g.day} 天`,
    `存活玩家（共${alivePlayers.length}人）：${aliveList}`,
    `出局玩家（共${deadPlayers.length}人）：${deadList}`,
    recentVotes ? `历史票型记录（盘票型与站边的重要依据）：\n${recentVotes}` : '',
    `公开桌面记录：\n${recentLogs || '（刚开局）'}`,
  ].filter(Boolean).join('\n');
}

function buildRoleStrategyBrief(player, g) {
  const aliveCount = g.players.filter(p => p.alive).length;
  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf').length;
  const totalWolves = g.players.filter(p => p.role === 'werewolf').length;
  const isSingleWolf = totalWolves <= 1;
  const isMidLate = g.day >= 2 || aliveCount <= Math.ceil(g.size * 0.72);

  if (player.role === 'werewolf') {
    return [
      `【狼人实战要点】`,
      `- 装好人要有主见：最像狼的恰恰是端水和稀泥。主动找发言漏洞、带抗推节奏或挑拨好人内斗，表现得像个认真找狼的好人。`,
      `- 配合与止损：按狼队共识分工（悍跳对冲 / 深水潜伏 / 倒钩洗白）；若队友已彻底暴露必出局，果断踩一脚并跟票垫飞以保全自己。`,
      `- 自爆与底线：${aliveWolves >= 2 ? `当前存活 ${aliveWolves} 狼，平常务必死咬好人身份；仅当你已被锤死且想吞掉后续发言/投票抢轮次时，才将 selfDestruct 设为 true。未自爆时绝不口头认狼。` : '当前仅剩独狼，绝对禁止自爆，也绝不能口头认狼，必须拼演技撑过去。'}`,
    ].join('\n');
  }
  if (player.role === 'seer') {
    const checks = g.seerChecks[player.seat] || [];
    const aliveFoundWolves = checks.filter(c => c.isWolf && g.players[c.target - 1]?.alive);
    const totalGods = g.players.filter(p => ROLES[p.role].camp === 'god').length;
    return [
      `【预言家实战要点】`,
      `- 本局共 ${totalGods} 神 ${totalWolves} 狼，你已查验 ${checks.length} 次${aliveFoundWolves.length ? '（已查出存活狼人）' : ''}。`,
      `- 起跳时机：若有人假跳预言家、你进抗推位、查到核心带队狼或已握多晚信息，果断亮牌报查验+讲清验人心路+留明晚验人计划；若无人对跳且局势安全，也可先装民暗踩观察帮狼说话的人（切忌暴露夜里视野）。`,
    ].join('\n');
  }
  if (player.role === 'witch') {
    return [
      `【女巫实战要点】`,
      `- ${isMidLate ? '中后期若你的银水/用药信息能定狼坑、拆假预或自保，可果断起跳带队归票；否则继续潜伏。' : '前期低调装民，无必要绝不暴露女巫身份或首夜救人细节，防被狼人点刀。'}`,
      `- 银水未必是铁好人（偶有自刀），结合白天发言与站边独立判断，毒药留给破绽坐实的狼。`,
    ].join('\n');
  }
  if (player.role === 'hunter') {
    return [
      `【猎人实战要点】`,
      `- 平时装平民藏枪，发言可以偏硬气敢踩焦点位；被推上抗推位或决胜轮再拍猎人归票。注意被女巫毒死无法开枪，发言别惹女巫误会。`,
    ].join('\n');
  }
  return [
    `【平民实战要点】`,
    `- 认真听发言抓前后矛盾、盘历史票型与站边关系，明确给出你的怀疑对象和归票倾向，不当背景板。`,
    `- 遇到对跳预言家时，重点比对双方的验人心路、行为逻辑与谁在替他们冲票，不盲从先跳者。`,
  ].join('\n');
}

function formatDmHistoryForPlayer(g, seat) {
  const list = g?.dmLogs?.[seat];
  if (!Array.isArray(list) || !list.length) return '';
  const playerName = host.getPlayerDisplayName();
  const humanSeat = getHumanSeat(g);
  const target = g.players[seat - 1];
  const tName = target ? target.name : `${seat}号`;
  const lines = list.slice(-14).map(m => `[第${m.day}天] ${m.from === 'me' ? `${humanSeat}号${playerName}` : tName}：${m.text}`);
  return `【你与 ${humanSeat}号「${playerName}」的桌下💬私聊记录（仅你们两人知晓，请自然记住并受其影响）】\n${lines.join('\n')}`;
}

function buildCurrentSpeakerFocusBlock(player, g, ctxData) {
  const playerName = host.getPlayerDisplayName();
  const humanSeat = getHumanSeat(g);
  const wwCfg = getWwConfig();
  const rich = typeof formatRichCharStateForSocial === 'function'
    ? formatRichCharStateForSocial(player.name, '狼人杀牌友')
    : `【${player.name}】`;
  const brain = ctxData.perCharBrain?.[player.name] || {};
  const pTxt = String(brain.personaCtx || brain.personaBlock || '').trim().slice(0, 900);
  const mTxt = wwCfg.includeDb
    ? String(brain.memoryCtx || brain.memoryBlock || '').trim().slice(0, 450)
    : '';
  const parts = [
    `【核心自我设定：你现在扮演 ${player.seat}号「${player.name}」（重点遵守你的性格、与 ${humanSeat}号「${playerName}」的关系及身上生效的暗示）】`,
    `状态/好感/关系与当前暗示：${rich.replace(/\n+/g, ' / ')}`,
  ];
  if (pTxt) parts.push(`你的性格与基础人设：${pTxt.replace(/\n+/g, ' ')}`);
  if (mTxt) parts.push(`你与主角及众人的关联记忆：${mTxt.replace(/\n+/g, ' ')}`);
  const dmBlock = formatDmHistoryForPlayer(g, player.seat);
  if (dmBlock) parts.push(dmBlock);
  return parts.join('\n');
}

function buildSingleRoleSystemPrompt(player, g, ctxData) {
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const roleMeta = ROLES[player.role];
  const wolfMates = player.role === 'werewolf'
    ? g.players.filter(p => p.role === 'werewolf' && p.seat !== player.seat).map(p => `${disp(p)}${p.alive ? '' : '(已出局)'}`).join('、') || '无（单狼局）'
    : '';
  const seerHistory = player.role === 'seer' && g.seerChecks[player.seat]?.length
    ? g.seerChecks[player.seat].map(c => {
        const tp = g.players[c.target - 1];
        return `第${c.day}夜查验${disp(tp)}=${c.isWolf ? '狼人(查杀)' : '好人(金水)'}`;
      }).join('；')
    : '';
  const witchHist = player.role === 'witch' ? getWitchHistoryList(g) : [];
  const witchStatus = player.role === 'witch'
    ? `解药(${g.witchSaveLeft ? '剩余' : '已用'})，毒药(${g.witchPoisonLeft ? '剩余' : '已用'})${witchHist.length ? '｜你的用药记录：' + witchHist.map(h => `第${h.day}夜${h.action === 'save' ? '解药救活' : '毒药毒杀'}了${disp(g.players[h.target - 1])}`).join('；') : ''}`
    : '';

  const secretParts = [`你本局真实身份是【${roleMeta.name}】（${roleMeta.campName}）。`];
  if (wolfMates) secretParts.push(`你的狼人队友：${wolfMates}。`);
  if (seerHistory) secretParts.push(`你的查验记录：${seerHistory}。`);
  if (witchStatus) secretParts.push(`你的药剂与视野：${witchStatus}。`);

  const styleSeed = g.aiStyles?.[player.seat] ? `【你本局临场打牌气质】${g.aiStyles[player.seat]}（自然融入你本人设即可，不必生硬复述）。` : '';

  const privateMemParts = [];
  if (player.role === 'werewolf') {
    if (g.wolfPlan) {
      privateMemParts.push(`【狼队当前秘密战术共识（仅狼队知晓）】\n${g.wolfPlan}`);
    }
    const recentWolfChat = (g.wolfLog || []).slice(-10).map(l => `[第${l.day}夜] ${l.speaker}：${l.text}`).join('\n');
    if (recentWolfChat) {
      privateMemParts.push(`【狼队夜晚密聊记录（仅狼队知晓，白天请按商量好的默契打配合或临场应变）】\n${recentWolfChat}`);
    }
  }
  const myThoughts = g.privateThoughts?.[player.seat];
  if (Array.isArray(myThoughts) && myThoughts.length) {
    privateMemParts.push(
      `【你前几轮的私下盘算记录（仅你自己记得，可延续也可根据新情况调整）】\n`
      + myThoughts.map(t => `- [第${t.day}天·${t.phase}] ${t.text}`).join('\n')
    );
  }

  // 结构顺序：前面放规则、知识库/正文与全桌概览；后面高权重聚焦当前角色的性格、关系、身上暗示与本局身份
  return [
    buildCustomSystemHeader(g),
    buildOptionalContextBlocks(ctxData),
    buildAllPlayersRosterBlock(g, ctxData, [player.name]),
    buildCurrentSpeakerFocusBlock(player, g, ctxData),
    secretParts.join(' '),
    styleSeed,
    buildRoleStrategyBrief(player, g),
    privateMemParts.join('\n\n'),
    `严格只返回纯 JSON，不要输出任何额外解释或 Markdown 代码块。`,
  ].filter(Boolean).join('\n\n');
}

// 1次 API：桌下💬私聊（类微信，玩家发完消息后手动点击生成 AI 💬私聊回复）
async function askAiPrivateDmReply(g, targetPlayer) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const humanSeat = getHumanSeat(g);
  const sys = buildSingleRoleSystemPrompt(targetPlayer, g, ctxData);
  const dmHist = formatDmHistoryForPlayer(g, targetPlayer.seat) || '（暂无私聊记录）';
  const usr = [
    buildPublicContext(g),
    dmHist,
    `现在 ${humanSeat}号「${playerName}」在狼人杀桌下偷偷给你发了💬私聊消息（其他人完全看不到）。`,
    `请严格结合你的性格人设、你和 ${humanSeat}号 的关系/好感度、你身上当前生效的暗示，以及你本局的身份立场，用自然真实的面对面悄悄话/手机私信口语回复他（20～95字，不要括号动作、外层引号或角色名前缀）。如果他是给你下达暗示、约定站边或悄悄套话，请按你的真实状态和性格做出自然反应！`,
    `严格只返回纯 JSON：{"reply":"你的💬私聊回复","thought":"一句仅自己知道的私下想法"}`,
  ].join('\n\n');

  const res = await callWwSubApiJson(g, sys, usr, `${targetPlayer.seat}号 ${targetPlayer.name} 正在💬私聊回复中...`);
  if (!res.ok) return res;
  const reply = String(res.data?.reply || res.data?.speech || '').trim().slice(0, 220);
  const thought = String(res.data?.thought || '').trim();
  if (!reply) return { ok: false, error: `${targetPlayer.name} 未返回💬私聊回复` };
  if (thought) recordPrivateThought(g, targetPlayer.seat, '桌下💬私聊', thought);
  return { ok: true, reply, thought };
}

// -------------------- 核心 API 决策（1个身份行动 = 1次副API调用） --------------------

// 1次 API：所有存活 AI🐺 狼人共同密聊并决定刀口与白日配合计划
async function askWolfPackDecision(g, aiWolves, aliveTargets, isSuggestionOnly) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const wolfNames = aiWolves.map(w => w.name);
  const aliveWolfCount = g.players.filter(p => p.alive && p.role === 'werewolf').length;
  const allWolvesDesc = g.players.filter(p => p.role === 'werewolf').map(w => `${disp(w)}${w.alive ? '(存活)' : '(已出局)'}`).join('、');
  const recentWolfChat = g.wolfLog.slice(-12).map(l => `[第${l.day}夜] ${l.speaker}：${l.text}`).join('\n') || '（暂无密聊）';
  const prevPlan = g.wolfPlan ? `上一夜狼队共识：${g.wolfPlan}` : '';

  const wolfStrategyGuide = [
    `【狼队夜间决策要点】`,
    `- 本局为屠边局（杀光神职或杀光平民即胜）。优先判断白天谁像神职（女巫/预言家/猎人）或走更易打穿的屠民线。`,
    `- 对跳局权衡：若已有队友和真预言家对跳且双方都活着，可评估是直接刀真预抢轮次，还是故意留真预转刀外置位、明天再泼脏水抗推他。`,
    `- 自刀（可选高风险博弈）：${aliveWolfCount >= 2 && g.day === 1 ? '首夜可刀任意存活者（含自己/队友），若性格偏赌可偶尔自刀博女巫银水，但有女巫不救白损一狼的风险，切忌每局都自刀。' : '当前局势不建议轻易自刀送人头，稳健推进屠边为主。'}`,
    `- 白天分工：在 plan 中简明写清明天谁悍跳/谁深水/谁带节奏抗推谁。`,
  ].join('\n');

  const sys = [
    buildCustomSystemHeader(g),
    `现在是第 ${g.day} 夜天黑闭眼后的【狼人悄悄密聊与战术部署】阶段。你需要一次性扮演全部存活的 AI🐺 狼人（${aiWolves.map(disp).join('、')}），演出熟人当狼队友在夜里压低声音咬耳朵商量刀法与白天套路的鲜活画面，并决定今晚袭击目标与明天的狼队共识。`,
    `【狼人阵营全员】${allWolvesDesc}（当前存活狼人：${aliveWolfCount}人）`,
    prevPlan,
    wolfStrategyGuide,
    buildAllPlayersRosterBlock(g, ctxData, wolfNames),
    buildOptionalContextBlocks(ctxData),
    `【密聊输出要求】每位存活 AI🐺 狼人按人设压低声音商量 1 句（18～65 字），有来有回地讨论今晚刀谁（是刀神、刀民、故意留真预言家明天泼脏水、还是赌一把自刀骗药）以及明天白天怎么配合演戏；再在 plan 里用 1～2 句话总结狼队共识（白天所有狼人都会记得这份共识）。`,
    `严格只返回纯 JSON：{"discussions":[{"seat":狼人座位号,"text":"贴合人设的夜晚密聊悄悄话"}],"target":袭击目标座位号数字,"plan":"今晚刀口意图与明天白天狼队配合计划（1～2句）","reason":"简短核心理由"}`,
  ].filter(Boolean).join('\n\n');

  const shuffledTargets = shuffle(aliveTargets);
  const usr = [
    buildPublicContext(g),
    `近期狼人密聊：\n${recentWolfChat}`,
    `今晚可选袭击目标（含全体存活者，支持自刀/刀队友）：${shuffledTargets.map(disp).join('、')}`,
    isSuggestionOnly
      ? `你的狼队友 ${getHumanSeat(g)}号「${playerName}」也在睁眼和你们商量（若他刚才在密聊里发了话，务必直接回应他的想法并围绕他的思路展开讨论），请各 AI 狼队友在 discussions 里用各自人设口吻和他互动出主意，并在 target 给出推荐刀口、在 plan 写出更新后的白天配合思路。`
      : `请各存活狼人在 discussions 里有来有回地商议，并在 target 给出狼队最终统一袭击的座位号，在 plan 写明明天白天的配合默契。`,
  ].join('\n');

  const res = await callWwSubApiJson(g, sys, usr, '狼人阵营密聊谋划中（1次副API）...');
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
    plan: String(res.data?.plan || '').trim().slice(0, 180),
    reason: String(res.data?.reason || '局势判断').slice(0, 90),
  };
}

// 1次 API：预言家查验 /🔫🔫 猎人开枪（猎人可选 allowZero = true 表示压枪不开）
async function askSingleAiTarget(g, player, actionName, candidates, extraPrompt = '', allowZero = false) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const sys = buildSingleRoleSystemPrompt(player, g, ctxData);
  const shuffledCandidates = shuffle(candidates);
  const usr = [
    buildPublicContext(g),
    extraPrompt,
    `请执行【${actionName}】，可选目标（顺序已随机打乱）：${shuffledCandidates.map(disp).join('、')}${allowZero ? '（或填 0 表示压枪不开）' : ''}。`,
    `严格返回纯 JSON：{"target":座位号数字${allowZero ? '或0' : ''},"reason":"一句简短私下想法"}`,
  ].filter(Boolean).join('\n');

  const res = await callWwSubApiJson(g, sys, usr, `${actionName}决策中（1次副API）...`);
  if (!res.ok) return res;

  const seat = Number(res.data?.target);
  if (!(allowZero && seat === 0) && !candidates.some(p => p.seat === seat)) {
    return { ok: false, error: `${actionName}返回的目标座位(${res.data?.target})无效` };
  }
  const reason = String(res.data?.reason || '').trim();
  recordPrivateThought(g, player.seat, actionName, reason);
  return { ok: true, target: seat, reason };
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
    `【女巫用药自主权衡】同一晚最多用一瓶药。${
      g.day === 1
        ? '首夜信息很少，通常救人可以保好人轮次并制造平安夜，但也要心里有数——胆大的狼人首夜偶尔会自刀骗解药！你可以选择先救下观察他明天发言（哪怕真可能是自刀狼也能靠听发言抓出来），也可以按性格选择留药不救。首夜切忌无凭无据盲毒。'
        : '进入中后期，结合白天发言、对跳情况与票型独立判断：如果倒牌者大概率是关键神职或强好人就果断救；如果怀疑他可能是自刀狼或局势不明可以省药；如果场上已有发言破绽极大、铁悍跳或冲锋暴露的狼人（或担心自己今晚吃刀闷毒），果断用毒带走他！拿不准也可跳过留药。'
    }`,
    `请决定 action（"save" / "poison" / "skip"）与 target（毒杀时的座位号，否则为 0）。`,
    `严格返回纯 JSON：{"action":"save或poison或skip","target":数字,"reason":"一句简短私下权衡"}`,
  ].join('\n');

  const res = await callWwSubApiJson(g, sys, usr, '女巫权衡用药中（1次副API）...');
  if (!res.ok) return res;

  const act = String(res.data?.action || 'skip').trim().toLowerCase();
  const target = Number(res.data?.target) || 0;
  const reason = String(res.data?.reason || '').trim();
  recordPrivateThought(g, witch.seat, '女巫用药', `${act}${target ? '->' + target + '号' : ''}：${reason}`);
  if (act === 'save' && canSave) return { ok: true, action: 'save', target: victim.seat, reason };
  if (act === 'poison' && poisonTargets.some(p => p.seat === target)) return { ok: true, action: 'poison', target, reason };
  return { ok: true, action: 'skip', target: 0, reason };
}

// 1次 API：单个角色白天发言 / 平票PK发言 / 遗言
async function askAiSpeech(g, player, modeOrLastWords = 'day') {
  const mode = typeof modeOrLastWords === 'boolean'
    ? (modeOrLastWords ? 'last_words' : 'day')
    : (modeOrLastWords || 'day');
  const isLastWords = mode === 'last_words';
  const isPk = mode === 'pk';

  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const sys = buildSingleRoleSystemPrompt(player, g, ctxData);

  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf').length;
  const canSelfDestruct = !isLastWords && !isPk && player.role === 'werewolf' && aliveWolves >= 2;

  let turnOrderHint = '';
  if (!isLastWords && Array.isArray(g.speakingQueue) && g.speakingQueue.length) {
    const idx = g.speakingQueue.indexOf(player.seat);
    if (idx >= 0) {
      const spokenSeats = g.speakingQueue.slice(0, idx).map(s => disp(g.players[s - 1]));
      const waitingSeats = g.speakingQueue.slice(idx + 1).map(s => disp(g.players[s - 1]));
      if (isPk) {
        const rivals = (g.pkCandidates || []).filter(s => s !== player.seat).map(s => disp(g.players[s - 1]));
        turnOrderHint = `【平票 PK 生死辩论】你与 ${rivals.join('、')} 在刚才的放逐投票中平票进入 PK 台！刚才已发过 PK 言的：${spokenSeats.join('、') || '无（你先发言）'}；待会发言的：${waitingSeats.join('、') || '无（你后置位压轴反击）'}。下面台下投票的好人正在决定把谁投出去，务必全力拆穿对手、反驳脏水、拉拢摇摆票！`;
      } else {
        turnOrderHint = idx === 0
          ? `【本轮发言顺位】你是今天第一个开麦发言的前置位（后面还没轮到发言的人：${waitingSeats.join('、') || '无'}，千万别错怪还没轮到说话的人“今天不吭声”！）。前置位信息少时，可以结合昨晚死讯/平安夜、昨天票型、或者按人设主动点名诈人、挑起话题给后置位施压，别光顾着说废话过麦。`
          : `【本轮发言顺位】今天在你前面已经发过言的人：${spokenSeats.join('、')}；在你后面还没轮到发言的人：${waitingSeats.join('、') || '无（你是末置位总结归票位）'}。请直接回应或反驳前面刚说过话的人（尤其是踩你、聊到你或跳身份的人），绝不要把还没轮到发言的人说成“今天一直沉默”！`;
      }
    }
  }

  let taskPrompt = '';
  let jsonSchema = '';
  if (isLastWords) {
    taskPrompt = `你（${player.seat}号${player.name}）刚刚被公投放逐出局，请留 1～3 句真实自然的口语遗言（35～120字）：神职此时可以亮明底牌交代关键验人/用药信息帮好人指路；平民可点出临死前最怀疑谁、提醒好人盘清票型；狼人可以继续演好人往某个好人身上泼最后一桶脏水拉垫背，或者干脆洒脱摊手认栽。`;
    jsonSchema = `严格返回纯 JSON：{"thought":"临出局前的一句私下盘算","speech":"公开发出的口语遗言（不含括号动作、引号或角色名前缀）"}`;
  } else if (isPk) {
    taskPrompt = `现在是【平票 PK 发言】！你正站在出局边缘，先在 thought 里迅速盘算怎么赢下这次 PK（真神要不要彻底拍牌交底？平民怎么证明自己不是抗推狼？狼人怎么往 PK 对手身上狠狠泼脏水、甚至反咬对手假跳、拉拢台下好人投死对方？），再在 speech 里说出 50～155 字有说服力、有锋芒的自然口语拉票发言！`;
    jsonSchema = `严格返回纯 JSON：{"thought":"仅自己知道的PK策略盘算","speech":"公开发出的PK拉票口语（不含括号动作、引号或角色名前缀）"}`;
  } else {
    taskPrompt = [
      `现在轮到你（${player.seat}号${player.name}）白天公开发言！`,
      `先在 thought 里盘清本轮真实打算，再在 speech 里用 40～130 字说出自然口语发言：紧扣真实盘面（别搞错生死与座位号），优先回应前面发过言的人（尤其是踩你或提到你的人，以及 ${getHumanSeat(g)}号「${playerName}」），结合你对他的关系和身上暗示自然表态，绝不空洞划水，也别说漏不想暴露的底牌。`,
      canSelfDestruct
        ? `【关于 selfDestruct】默认 false。仅当你已被彻底锤死且想吞掉后续发言与投票抢轮次时才设 true 并留一句自爆宣言；能演就保持 false。`
        : '',
    ].filter(Boolean).join('\n');
    jsonSchema = canSelfDestruct
      ? `严格返回纯 JSON：{"thought":"仅自己知道的策略盘算","speech":"公开发出的口语发言（不含括号动作、引号或角色名前缀）","selfDestruct":false}`
      : `严格返回纯 JSON：{"thought":"仅自己知道的策略盘算","speech":"公开发出的口语发言（不含括号动作、引号或角色名前缀）"}`;
  }

  const usr = [
    buildPublicContext(g),
    turnOrderHint,
    taskPrompt,
    jsonSchema,
  ].filter(Boolean).join('\n');

  const statusTag = isLastWords ? '发表遗言' : (isPk ? '组织PK辩论' : '组织推理发言');
  const res = await callWwSubApiJson(g, sys, usr, `${player.seat}号 ${player.name} ${statusTag}中...`);
  if (!res.ok) return res;

  let speech = String(res.data?.speech || '').trim().slice(0, 320);
  const thought = String(res.data?.thought || '').trim();
  let selfDestruct = Boolean(canSelfDestruct && res.data?.selfDestruct === true);

  // 防轻量模型失误兜底：若狼人未主动声明策略自爆，却在白天口语中不慎嘴瓢直接认狼，自动重试改口伪装
  if (!isLastWords && !selfDestruct && player.role === 'werewolf' && /(?:其实|坦白说|承认|没错)?我(?:就是|其实是|真的是|确实是|本来就是)狼(?:人)?(?![的队友])/.test(speech)) {
    const retryRes = await callWwSubApiJson(
      g,
      sys,
      `${usr}\n\n【⚠️ 纠偏】你刚才在 selfDestruct 为 false 的情况下直接口头承认自己是狼人了！既然没有决定发动自爆，白天就必须死咬好人身份绝不认狼！请立刻改口，彻底伪装成好人（平民或假预言家）主动反咬或泼脏水，重新输出 JSON。`,
      `${player.seat}号 ${player.name} 调整说辞中...`,
      1
    );
    if (retryRes.ok && String(retryRes.data?.speech || '').trim()) {
      speech = String(retryRes.data.speech).trim().slice(0, 320);
      if (canSelfDestruct && retryRes.data?.selfDestruct === true) selfDestruct = true;
    }
  }
  if (!speech) return { ok: false, error: `${player.name} 未返回发言内容` };

  recordPrivateThought(g, player.seat, isLastWords ? '遗言' : (isPk ? 'PK发言' : '白天发言'), thought || speech.slice(0, 60));
  return { ok: true, speech, thought, selfDestruct };
}

// 1次 API：全体存活 AI 批量放逐投票（普通轮 & PK决胜轮通用）
async function askAllAiVotesBatch(g, aiVoters, aliveCandidates, isPk = false) {
  const ctxData = await ensureWwContextCache(g);
  const playerName = host.getPlayerDisplayName();
  const disp = p => `${p.seat}号${p.isHuman ? playerName : p.name}`;
  const secretRoleMap = g.players.map(p => `${disp(p)}=${ROLES[p.role].name}${p.alive ? '' : '(出局)'}`).join('，');

  // 汇总各身份合法拥有的私密视野，供裁判按“每个角色各自视角”精准模拟，严禁串台泄密
  const privateVisionLines = [];
  const wolfMates = g.players.filter(p => p.role === 'werewolf').map(p => `${disp(p)}${p.alive ? '' : '(出局)'}`).join('、');
  privateVisionLines.push(`-🐺 狼人阵营全员：${wolfMates}${g.wolfPlan ? `｜狼队当前战术共识：${g.wolfPlan}` : ''}`);
  const recentWolfLog = (g.wolfLog || []).slice(-6).map(l => `[第${l.day}夜]${l.speaker}:${l.text}`).join(' / ');
  if (recentWolfLog) privateVisionLines.push(`- 狼队夜里密聊摘要（仅狼人知道）：${recentWolfLog}`);

  const seerP = g.players.find(p => p.role === 'seer');
  if (seerP && g.seerChecks?.[seerP.seat]?.length) {
    const chkTxt = g.seerChecks[seerP.seat].map(c => `第${c.day}夜验${disp(g.players[c.target - 1])}=${c.isWolf ? '狼' : '好人'}`).join('；');
    privateVisionLines.push(`-🔮 预言家（${disp(seerP)}）私密查验（仅预言家自己知道）：${chkTxt}`);
  }
  const witchP = g.players.find(p => p.role === 'witch');
  const wHist = getWitchHistoryList(g);
  if (witchP && wHist.length) {
    const wTxt = wHist.map(h => `第${h.day}夜${h.action === 'save' ? '救' : '毒'}${disp(g.players[h.target - 1])}`).join('；');
    privateVisionLines.push(`-🧪 女巫（${disp(witchP)}）私密用药（仅女巫自己知道）：${wTxt}`);
  }
  const voterThoughtLines = aiVoters
    .map(v => {
      const list = g.privateThoughts?.[v.seat];
      const latest = Array.isArray(list) && list.length ? list[list.length - 1].text : '';
      return latest ? `- ${disp(v)}（${ROLES[v.role].name}）刚才私下盘算：${latest}` : '';
    })
    .filter(Boolean);

  const voterDmLines = aiVoters
    .map(v => {
      const dmList = g.dmLogs?.[v.seat];
      if (!Array.isArray(dmList) || !dmList.length) return '';
      const snippet = dmList.slice(-4).map(m => `${m.from === 'me' ? `${getHumanSeat(g)}号${playerName}` : v.name}:${m.text}`).join(' / ');
      return `- ${disp(v)} 与 ${getHumanSeat(g)}号 桌下💬私聊：${snippet}`;
    })
    .filter(Boolean);

  const sys = [
    buildCustomSystemHeader(g),
    buildOptionalContextBlocks(ctxData),
    `你是本局狼人杀${isPk ? '【平票 PK 决胜投票】' : '【白天放逐投票】'}裁判。请严格按每位存活 AI 的真实阵营、合法视野、与 ${getHumanSeat(g)}号「${playerName}」的亲疏/暗示/桌下💬私聊以及白天表态，一次性模拟所有 AI 的投票。`,
    `【投票模拟核心规则】`,
    `1. 先判大势（tableAnalysis）：依据今天全部公开发言与 PK 辩论，判断好人票型是一面倒、两派焦灼还是分散。`,
    `2.🐺 狼人投票：`,
    `   - 若队友已一面倒必死（狼队全冲也救不回或凑不出平票），其他潜伏狼人果断跟大部队投队友垫飞洗白，别单独投外置位自曝；`,
    `   - 若局势焦灼可抗推好人或打平票，狼队协同冲票给同一目标（多狼票足时可留一狼倒钩）；被投狼人本人投主要对立面挣扎，不投自己。`,
    `3. 好人严格防开天眼 + 尊重熟人关系与暗示：`,
    `   - 好人绝不能引用任何隐藏底牌！每位好人的投票与 reason 必须仅基于公开发言、历史票型、自身技能视野、以及各自的性格/对 ${getHumanSeat(g)}号 的信任偏袒或桌下💬私聊/生效暗示；`,
    `   - 与 ${getHumanSeat(g)}号 关系亲近、或被下过暗示/桌下💬私聊约定好的角色，不会因为 ${getHumanSeat(g)}号 话少就轻易把票挂给他；若狼人演得好或带节奏成功，好人应顺理成章投错好人。避免无故大面积弃票。`,
    `【全场真实底牌（严禁泄漏给好人视角）】${secretRoleMap}`,
    `【各阵营/角色私密信息隔离区】\n${privateVisionLines.join('\n')}`,
    voterDmLines.length ? `【各 AI 与玩家桌下💬私聊（仅对应双方知晓）】\n${voterDmLines.join('\n')}` : '',
    voterThoughtLines.length ? `【各投票 AI 刚才的私下想法】\n${voterThoughtLines.join('\n')}` : '',
    buildAllPlayersRosterBlock(g, ctxData, aiVoters.map(v => v.name)),
    `严格只返回纯 JSON：{"tableAnalysis":"一句话分析当前全场发言暴露出的显性票型大势","votes":[{"seat":投票者座位号,"target":目标座位号或0,"reason":"一句话简短投票心理"}]}`,
  ].filter(Boolean).join('\n\n');

  const usr = [
    buildPublicContext(g),
    isPk ? `【PK 决胜说明】本轮是平票 PK 二次投票，只能从 PK 台候选人里二选一（或弃票填 0）。` : '',
    `本轮需要投票的 AI 座位：${aiVoters.map(disp).join('、')}`,
    `可选放逐目标：${aliveCandidates.map(disp).join('、')}（0 表示弃票）`,
    `请先在 tableAnalysis 算清台面局势，再一次性输出所有需要投票的 AI 的投票 JSON。`,
  ].filter(Boolean).join('\n');

  const res = await callWwSubApiJson(g, sys, usr, isPk ? 'PK 决胜投票结算中（1次副API）...' : '全体好友权衡投票中（1次副API）...');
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
      if (v.reason) {
        recordPrivateThought(g, vs, isPk ? 'PK投票' : '放逐投票', `投${ts === 0 ? '弃票' : ts + '号'}：${String(v.reason).trim()}`);
      }
    }
  }
  // 若有极少数 AI 漏填则记为弃票 (0)
  for (const v of aiVoters) {
    if (map[v.seat] === undefined) map[v.seat] = 0;
  }
  return { ok: true, votes: map, tableAnalysis: String(res.data?.tableAnalysis || '').trim() };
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
    wolf_boom: () => WwSFX.boom(),
    pk_battle: () => WwSFX.pk(),
  };
  if (sfxMap[type]) sfxMap[type]();

  g.vfx = { type, title, sub };
  patchWwOverlays(ensureWwState(), g);

  return new Promise(resolve => {
    scheduleWwTimer(() => {
      if (g.vfx && g.vfx.type === type && g.vfx.title === title) {
        g.vfx = null;
        patchWwOverlays(ensureWwState(), g);
      }
      resolve();
    }, durationMs, token);
  });
}

// -------------------- 日志与权限辅助 --------------------
function canSeeWolfTab(g) {
  if (!g) return false;
  return getHumanPlayer(g).role === 'werewolf' || g.phase === 'ended' || (!getHumanPlayer(g).alive && g.spectateGodView);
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
  const rawPlayers = shuffle([
    {
      isHuman: true,
      name: playerName,
      displayName: '你',
      role: myRole,
      alive: true,
      deathCause: '',
      bubble: '',
    },
    ...picked.map((name, idx) => ({
      isHuman: false,
      name,
      displayName: name,
      role: rolePool[idx],
      alive: true,
      deathCause: '',
      bubble: '',
    })),
  ]);
  const players = rawPlayers.map((p, idx) => ({ ...p, seat: idx + 1 }));
  const humanSeat = players.find(p => p.isHuman)?.seat || 1;

  const stylePool = shuffle(AI_STYLE_SEEDS);
  const aiStyles = {};
  players.forEach((p, idx) => {
    if (!p.isHuman) {
      aiStyles[p.seat] = stylePool[idx % stylePool.length];
    }
  });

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
    witchHistory: [],
    seerChecks: {},
    nightKillSeat: null,
    nightSaved: false,
    nightPoisonSeat: null,
    lastNightSavedSeat: null,
    wolfPlan: '',
    privateThoughts: {},
    dmLogs: {},
    aiStyles,
    pkCandidates: [],
    pkRound: 0,
    humanBoomConfirm: false,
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
  ww.dmTargetSeat = players.find(p => !p.isHuman)?.seat || null;

  const gh = host.ensureGhState();
  gh.view = 'ww_table';

  addPublicLog(g, '系统', `开局！本局为【${cfg.title}】（${cfg.desc}，屠边规则），共 ${cfg.count} 位玩家随机入座，你在 ${humanSeat} 号位。`, 'sys');
  if (myRole === 'werewolf') {
    const mates = players.filter(p => p.role === 'werewolf' && !p.isHuman).map(p => `${p.seat}号${p.displayName}`);
    addWolfLog(g, '系统', `你的狼人队友是：${mates.join('、') || '无（单狼局）'}。`);
  }

  WwSFX.flip();
  persistWwGame(g, true);
  render();

  // 开局身份牌自动翻牌动画 + 解锁确认按钮（原位类切换保留 0.78s 3D 翻牌过渡动画）
  scheduleWwTimer(() => {
    if (!g.roleModal.open) return;
    g.roleModal.stage = 'revealed';
    g.roleModal.flipped = true;
    WwSFX.dawn();
    syncRoleCardDom(g);
  }, 850, token);

  scheduleWwTimer(() => {
    if (!g.roleModal.open) return;
    g.roleModal.unlocked = true;
    syncRoleCardDom(g);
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
  g.pkCandidates = [];
  g.humanBoomConfirm = false;
  g.aiBusy = false;
  g.aiStatus = '';
  g.apiBlocked = null;
  g.endModalOpen = true;
  g.phaseHeader = {
    icon: winner === 'good' ? '✨' : '🐺',
    title: winner === 'good' ? '黎明降临 · 好人获胜' : '血月笼罩 ·🐺 狼人获胜',
    sub: reason,
  };
  g.actionDock = { prompt: '本局已结束，可查看复盘或写入酒馆输入框。', mode: 'ended' };
  addPublicLog(g, '系统', `🏁 对局结束！${winner === 'good' ? '好人阵营获胜' : '狼人阵营获胜'} —— ${reason}`, 'sys');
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
  g.pkCandidates = [];
  g.pkRound = 0;
  g.humanBoomConfirm = false;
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
  const me = getHumanPlayer(g);
  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf');
  const targets = g.players.filter(p => p.alive);

  if (!aliveWolves.length) {
    stepNightSeer(g);
    return;
  }

  // 情况 A：玩家是存活狼人（先让玩家在狼人密聊里发话或随时点“队友讨论”多轮互动，再点选座位确认刀口）
  if (me.alive && me.role === 'werewolf') {
    g.selectableSeats = targets.map(p => p.seat);
    g.selectedTarget = null;
    const aiMates = aliveWolves.filter(p => !p.isHuman);
    g.phaseHeader = {
      icon: '🐺',
      title: `第 ${g.day} 夜 ·🐺 狼人请睁眼`,
      sub: aiMates.length
        ? '可先在「狼人密聊」发话再点「狼队友讨论」互动，最后点选座位确认刀口'
        : '你是独狼，直接点选存活座位确认今晚袭击目标',
    };
    ensureWwState().logTab = 'wolf';
    g.actionDock = {
      prompt: aiMates.length
        ? '可先在「狼人密聊」发话并点「🐺 队友讨论」商量刀口与战术，再点选存活座位确认袭击：'
        : '点选上方存活玩家座位，确认今晚袭击目标（可选自己打自刀战术）：',
      mode: 'wolf_human',
    };
    persistWwGame(g);
    render();
    return;
  }

  // 情况 B：玩家不是狼人（或已出局）——全部存活狼人合并仅调用 1 次副 API
  g.phaseHeader = { icon: '🌙', title: `第 ${g.day} 夜 · 狼人行动中`, sub: '闭眼静候，黑暗中传来低语……' };
  g.actionDock = { prompt: '天黑请闭眼，狼人正在密谋今晚刀口与套路...', mode: 'wait' };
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
  if (res.plan) {
    g.wolfPlan = res.plan;
    addWolfLog(g, '战术共识', res.plan);
  }
  const victim = g.players[res.target - 1];
  const isSelfKill = victim.role === 'werewolf';
  addWolfLog(g, '系统', `狼人阵营最终锁定袭击 ${victim.seat}号${victim.displayName}${isSelfKill ? '（自刀/刀队友战术！）' : ''}。`);
  addSecretTimeline(g, `狼人袭击了 ${victim.seat}号${victim.displayName}${isSelfKill ? '[自刀战术]' : ''}（${res.reason}${res.plan ? '｜白日计划：' + res.plan : ''}）`);
  persistWwGame(g);

  if (!me.alive && g.spectateGodView) {
    await playVfx(g, 'wolf_kill', isSelfKill ? '狼人自刀战术' : '狼人袭杀', `狼人锁定袭击了 ${victim.seat}号 ${victim.displayName}`, 1450);
    if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  }

  scheduleWwTimer(() => stepNightSeer(g), 550, token);
}

// 玩家是狼人时，随时可点击“狼队友讨论”触发 AI 狼队友回应当前密聊并推荐刀口（支持多轮讨论）
async function runWolfTeamDiscuss(g) {
  if (!g || g.phase !== 'night_wolf' || g.aiBusy) return;
  const me = getHumanPlayer(g);
  if (!me || !me.alive || me.role !== 'werewolf') return;
  const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf');
  const aiMates = aliveWolves.filter(p => !p.isHuman);
  if (!aiMates.length) {
    host.showGhToast('当前没有存活的 AI 狼队友');
    return;
  }
  const targets = g.players.filter(p => p.alive);
  const token = g.token;
  ensureWwState().logTab = 'wolf';
  g.actionDock = { prompt: '狼队友正在回应你的想法并商量今晚刀口...', mode: 'wait' };
  persistWwGame(g);
  render();

  const sug = await askWolfPackDecision(g, aiMates, targets, true);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!sug.ok) {
    if (!sug.aborted) {
      host.showGhToast(`狼队友讨论失败：${sug.error || '请重试'}`);
      g.actionDock = {
        prompt: '可继续在「狼人密聊」发话并点「🐺 队友讨论」，或直接点选存活座位确认袭击：',
        mode: 'wolf_human',
      };
      render();
    }
    return;
  }
  sug.discussions.forEach(d => {
    const wp = g.players[Number(d.seat) - 1];
    if (wp) addWolfLog(g, `${wp.seat}号${wp.displayName}`, String(d.text || '').trim());
  });
  if (sug.plan) {
    g.wolfPlan = sug.plan;
    addWolfLog(g, '战术共识', sug.plan);
  }
  if (sug.target) g.selectedTarget = sug.target;
  g.actionDock = {
    prompt: '已收到狼队友回应！可继续密聊再点「🐺 队友讨论」，或直接点选座位确认今晚袭击：',
    mode: 'wolf_human',
  };
  persistWwGame(g);
  render();
}

// 桌下💬私聊：玩家发完一条或多条消息后，手动点击触发该角色生成 AI 💬私聊回复
async function runPrivateDmReply(g, targetSeat) {
  if (!g || g.aiBusy) return;
  const tp = g.players[Number(targetSeat) - 1];
  if (!tp || tp.isHuman) {
    host.showGhToast('请先选择一位要💬私聊的角色');
    return;
  }
  const token = g.token;
  if (!g.dmLogs || typeof g.dmLogs !== 'object') g.dmLogs = {};
  if (!Array.isArray(g.dmLogs[tp.seat])) g.dmLogs[tp.seat] = [];
  const res = await askAiPrivateDmReply(g, tp);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) host.showGhToast(`💬私聊生成失败：${res.error || '请重试'}`);
    render();
    return;
  }
  g.dmLogs[tp.seat].push({
    day: g.day,
    from: 'ai',
    speaker: `${tp.seat}号${tp.displayName}`,
    text: res.reply,
  });
  if (g.dmLogs[tp.seat].length > 36) g.dmLogs[tp.seat] = g.dmLogs[tp.seat].slice(-36);
  persistWwGame(g);
  render();
}

async function stepNightSeer(g) {
  const token = g.token;
  g.phase = 'night_seer';
  const me = getHumanPlayer(g);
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
    : `请结合昨天白天的公开发言、对跳站边、谁在泼脏水和票型细节，优先查验最影响局势、最能帮你理清狼坑（比如摇摆的关键人、疑似深水倒钩狼、或帮你坐实身份的焦点位）的目标。`;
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
  const me = getHumanPlayer(g);
  const witch = g.players.find(p => p.alive && p.role === 'witch');
  if (!witch || (!g.witchSaveLeft && !g.witchPoisonLeft)) {
    scheduleWwTimer(() => resolveNightAndDawn(g), 400, token);
    return;
  }

  const victim = g.nightKillSeat ? g.players[g.nightKillSeat - 1] : null;
  if (witch.isHuman) {
    g.selectableSeats = g.witchPoisonLeft ? g.players.filter(p => p.alive && !p.isHuman).map(p => p.seat) : [];
    g.selectedTarget = null;
    g.phaseHeader = {
      icon: '🧪',
      title: `第 ${g.day} 夜 ·🧪 女巫请睁眼`,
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

  if (!Array.isArray(g.witchHistory)) g.witchHistory = [];
  if (dec.action === 'save' && victim) {
    g.nightSaved = true;
    g.witchSaveLeft = false;
    g.lastNightSavedSeat = victim.seat;
    g.witchHistory.push({ day: g.day, action: 'save', target: victim.seat });
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 使用解药救起了 ${victim.seat}号${victim.displayName}${dec.reason ? `（${dec.reason}）` : ''}`);
    if (!me.alive && g.spectateGodView) {
      await playVfx(g, 'witch_save', '女巫施救', `女巫使用解药救活了 ${victim.seat}号 ${victim.displayName}`, 1500);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
    }
  } else if (dec.action === 'poison' && dec.target) {
    g.nightPoisonSeat = dec.target;
    g.witchPoisonLeft = false;
    const pt = g.players[dec.target - 1];
    g.witchHistory.push({ day: g.day, action: 'poison', target: pt.seat });
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 使用毒药毒杀了 ${pt.seat}号${pt.displayName}${dec.reason ? `（${dec.reason}）` : ''}`);
    if (!me.alive && g.spectateGodView) {
      await playVfx(g, 'witch_poison', '女巫下毒', `女巫对 ${pt.seat}号 ${pt.displayName} 使用了毒药`, 1500);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
    }
  } else {
    addSecretTimeline(g, `女巫 ${witch.seat}号${witch.displayName} 今晚选择不用药${dec.reason ? `（${dec.reason}）` : ''}`);
  }

  scheduleWwTimer(() => resolveNightAndDawn(g), 500, token);
}

// -------------------- 天亮公告 &🔫🔫 猎人开枪 --------------------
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

  g.actionDock = !getHumanPlayer(g).alive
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

  const res = await askSingleAiTarget(
    g,
    hunter,
    '猎人开枪',
    targets,
    '你是猎人，即将出局。请结合全场发言、对跳情况与票型，开枪带走你认为最像狼人的玩家；如果完全看不清局势且担心误杀好人直接导致屠边，也可以填 0 选择压枪不开。',
    true
  );
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, 'hunter_shot', { hunterSeat, nextTag, exileSeat });
    return;
  }
  if (res.target === 0) {
    addPublicLog(g, '法官', `🔫 猎人 ${hunter.seat}号${hunter.displayName} 权衡之后选择了压枪不开。`, 'sys');
    persistWwGame(g);
    render();
    runPendingHunterNext(g);
    return;
  }
  await executeHunterShot(g, hunter, res.target);
}

async function executeHunterShot(g, hunter, targetSeat) {
  const token = g.token;
  const target = g.players[targetSeat - 1];
  target.alive = false;
  target.deathCause = `被猎人${hunter.seat}号开枪带走`;
  addPublicLog(g, '法官', `🔫 枪声响起！猎人 ${hunter.seat}号${hunter.displayName} 开枪带走了 ${target.seat}号${target.displayName}！`, 'sys');
  persistWwGame(g);
  render();
  await playVfx(g, 'hunter_shot', '猎人反打 · 一枪带走', `${hunter.seat}号 ${hunter.displayName} 开枪击倒了 ${target.seat}号 ${target.displayName}！`, 1750);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (checkWinCondition(g)) return;
  runPendingHunterNext(g);
}

// --------------------🐺 狼人白天自爆 --------------------
async function executeWolfSelfDestruct(g, wolf, speechText) {
  const token = g.token;
  const txt = String(speechText || '').trim() || '不演了，我自爆，天黑请闭眼！';
  wolf.alive = false;
  wolf.deathCause = `第${g.day}天自爆`;
  wolf.bubble = txt;
  g.currentSpeaker = null;
  g.selectableSeats = [];
  g.selectedTarget = null;
  g.humanBoomConfirm = false;

  addPublicLog(g, `${wolf.seat}号${wolf.displayName}（自爆）`, txt, wolf.isHuman ? 'me' : 'talk');
  addPublicLog(g, '法官', `💥 ${wolf.seat}号${wolf.displayName} 拍桌亮出【狼人】底牌自爆出局！剩余白天发言与投票全部跳过，直接进入黑夜！`, 'sys');
  g.spotlight = { speaker: `${wolf.seat}号 ${wolf.displayName}`, tag: '💥 狼人自爆', text: txt };
  g.phaseHeader = { icon: '💥', title: `第 ${g.day} 天 · 狼人自爆`, sub: `${wolf.seat}号 ${wolf.displayName} 亮狼自爆，强行终结白天！` };
  persistWwGame(g);
  render();

  await playVfx(g, 'wolf_boom', '💥 狼人自爆 · 强行入夜', `${wolf.seat}号 ${wolf.displayName} 翻牌自爆，吞掉剩余发言直接天黑！`, 1850);
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (checkWinCondition(g)) return;

  g.actionDock = !getHumanPlayer(g).alive
    ? { prompt: '狼人已自爆终结白天，可继续观战或重开：', mode: 'spectate', nextLabel: `🌙 观战进入第 ${g.day + 1} 夜`, nextAction: 'next_night' }
    : { prompt: `${wolf.seat}号 ${wolf.displayName} 自爆出局，跳过投票，准备直接入夜。`, mode: 'next_night' };
  persistWwGame(g);
  render();
}

// -------------------- 白天轮流发言 & 平票 PK 辩论阶段 --------------------
function startDaySpeaking(g) {
  g.phase = 'day_speak';
  g.pkCandidates = [];
  g.pkRound = 0;
  g.humanBoomConfirm = false;
  const aliveSeats = g.players.filter(p => p.alive).map(p => p.seat);
  const shift = aliveSeats.length ? (g.day - 1) % aliveSeats.length : 0;
  g.speakingQueue = aliveSeats.slice(shift).concat(aliveSeats.slice(0, shift));
  g.speakingIdx = 0;
  advanceSpeaker(g);
}

function startPkSpeaking(g) {
  g.phase = 'day_pk_speak';
  g.humanBoomConfirm = false;
  g.speakingQueue = (g.pkCandidates || []).filter(s => g.players[s - 1]?.alive);
  g.speakingIdx = 0;
  if (!g.speakingQueue.length) {
    startPkVoting(g);
    return;
  }
  advanceSpeaker(g);
}

async function advanceSpeaker(g) {
  const token = g.token;
  if (!g || (g.phase !== 'day_speak' && g.phase !== 'day_pk_speak')) return;
  const isPk = g.phase === 'day_pk_speak';

  if (g.speakingIdx >= g.speakingQueue.length) {
    g.currentSpeaker = null;
    if (isPk) startPkVoting(g);
    else startDayVoting(g);
    return;
  }

  const seat = g.speakingQueue[g.speakingIdx];
  const p = g.players[seat - 1];
  if (!p || !p.alive) {
    g.speakingIdx++;
    advanceSpeaker(g);
    return;
  }
  g.currentSpeaker = seat;
  g.humanBoomConfirm = false;
  g.phaseHeader = isPk
    ? {
        icon: '⚖️',
        title: `第 ${g.day} 天 · 平票 PK 辩论 (${g.speakingIdx + 1}/${g.speakingQueue.length})`,
        sub: `当前 PK 发言：${p.seat}号 ${p.displayName}`,
      }
    : {
        icon: '🗣️',
        title: `第 ${g.day} 天 · 轮流发言 (${g.speakingIdx + 1}/${g.speakingQueue.length})`,
        sub: `当前发言：${p.seat}号 ${p.displayName}`,
      };

  if (p.isHuman) {
    ensureWwState().speechDraft = '';
    g.spotlight = {
      speaker: `${p.seat}号 ${p.displayName}`,
      tag: isPk ? '⚖️ 轮到你 PK 拉票' : '轮到你发言',
      text: isPk ? '你在平票 PK 台上！请全力反驳对手、向台下玩家拉票。' : '请输入你的推理、踩人、泼脏水或伪装发言。',
    };
    g.actionDock = {
      prompt: isPk ? '平票 PK 生死拉票发言：' : '轮到你发言：',
      mode: 'human_speech',
    };
    persistWwGame(g);
    render();
    return;
  }

  g.spotlight = {
    speaker: `${p.seat}号 ${p.displayName}`,
    tag: isPk ? 'PK 辩论思考中...' : '思考中...',
    text: isPk ? '（正在斟酌如何拆穿对手、赢下 PK 决胜票...）' : '（正在结合人设、票型与全场发言组织推理...）',
  };
  g.actionDock = { prompt: `${p.seat}号 ${p.displayName} 正在${isPk ? '组织 PK 辩论' : '发言'}中...`, mode: 'wait' };
  persistWwGame(g);
  render();

  const res = await askAiSpeech(g, p, isPk ? 'pk' : 'day');
  if (!ensureWwState().game || ensureWwState().game.token !== token) return;
  if (!res.ok) {
    if (!res.aborted) blockOnApiError(g, res.error, isPk ? 'day_pk_speak' : 'day_speak');
    return;
  }

  // 检查是否触发了 AI🐺 狼人策略性自爆
  const aliveWolvesNow = g.players.filter(x => x.alive && x.role === 'werewolf').length;
  if (!isPk && p.role === 'werewolf' && res.selfDestruct && aliveWolvesNow >= 2) {
    await executeWolfSelfDestruct(g, p, res.speech);
    return;
  }

  p.bubble = res.speech;
  addPublicLog(g, `${p.seat}号${p.displayName}${isPk ? '（PK）' : ''}`, res.speech, 'talk');
  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: isPk ? '⚖️ PK 发言' : '发言完成', text: res.speech };

  const hasMoreSpeakers = g.speakingIdx + 1 < g.speakingQueue.length;
  g.actionDock = {
    prompt: `${p.seat}号 ${p.displayName} ${isPk ? 'PK 发言' : '发言'}完毕，${hasMoreSpeakers ? '即将自动轮到下一位...' : (isPk ? '即将进入 PK 决胜投票...' : '即将进入放逐投票...')}`,
    mode: 'wait',
  };
  persistWwGame(g);
  render();
  scheduleWwTimer(() => {
    g.speakingIdx++;
    advanceSpeaker(g);
  }, 1100, token);
}

// -------------------- 放逐投票 & PK 决胜投票阶段 --------------------
function startDayVoting(g) {
  g.phase = 'day_vote';
  g.votes = {};
  const alive = g.players.filter(p => p.alive);
  const me = getHumanPlayer(g);

  g.phaseHeader = { icon: '🗣️', title: `第 ${g.day} 天 · 放逐投票`, sub: '所有存活玩家投票选出一名放逐对象' };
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

function startPkVoting(g) {
  g.phase = 'day_pk_vote';
  g.votes = {};
  const alive = g.players.filter(p => p.alive);
  const pkSet = new Set(g.pkCandidates || []);
  const pkPlayers = alive.filter(p => pkSet.has(p.seat));
  const nonPkAlive = alive.filter(p => !pkSet.has(p.seat));
  const me = getHumanPlayer(g);
  // 正常情况下仅台下未平票玩家投 PK 票；若全员平票则全体重投
  const canHumanVote = me.alive && (nonPkAlive.length === 0 || !pkSet.has(me.seat));
  const pkNames = pkPlayers.map(p => `${p.seat}号${p.displayName}`).join(' vs ');

  g.phaseHeader = { icon: '⚖️', title: `第 ${g.day} 天 · PK 决胜投票`, sub: `仅可在平票候选人中投票：${pkNames}` };
  if (canHumanVote) {
    g.selectableSeats = pkPlayers.map(p => p.seat);
    g.selectedTarget = null;
    g.actionDock = { prompt: `PK 决胜投票！请点选 ${pkNames} 中的一位放逐，或弃票：`, mode: 'vote_human' };
    persistWwGame(g);
    render();
  } else {
    g.selectableSeats = [];
    if (me.alive && pkSet.has(me.seat)) {
      g.actionDock = { prompt: '你正在 PK 台上，等待台下玩家决胜投票...', mode: 'wait' };
      render();
    }
    collectAiVotesAndResolve(g);
  }
}

async function collectAiVotesAndResolve(g) {
  const token = g.token;
  const isPk = g.phase === 'day_pk_vote';
  const alive = g.players.filter(p => p.alive);
  const pkSet = new Set(g.pkCandidates || []);
  const candidates = isPk ? alive.filter(p => pkSet.has(p.seat)) : alive;
  const nonPkAlive = alive.filter(p => !pkSet.has(p.seat));
  const aiVoters = isPk
    ? (nonPkAlive.length ? nonPkAlive.filter(p => !p.isHuman) : alive.filter(p => !p.isHuman))
    : alive.filter(p => !p.isHuman);

  g.actionDock = { prompt: isPk ? '正在统计 PK 决胜投票（1次副API）...' : '正在统计全体好友投票（1次副API）...', mode: 'wait' };
  persistWwGame(g);
  render();

  if (aiVoters.length) {
    const res = await askAllAiVotesBatch(g, aiVoters, candidates, isPk);
    if (!ensureWwState().game || ensureWwState().game.token !== token) return;
    if (!res.ok) {
      if (!res.aborted) blockOnApiError(g, res.error, isPk ? 'day_pk_vote' : 'day_vote');
      return;
    }
    Object.assign(g.votes, res.votes);
    if (res.tableAnalysis) {
      addSecretTimeline(g, `${isPk ? 'PK投票' : '放逐投票'}局势判断：${res.tableAnalysis}`);
    }
  }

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

  const voteLabel = isPk ? `第${g.day}天PK决胜票型` : `第${g.day}天放逐票型`;
  g.voteHistory.push({ day: g.day, label: voteLabel, isPk, votes: { ...g.votes }, summary: summaryLines });
  addPublicLog(g, '法官', `🗳️ ${voteLabel}：${summaryLines.length ? summaryLines.join('；') : '全员弃票'}。`, 'sys');

  const sorted = Object.entries(tally).sort((a, b) => b[1].length - a[1].length);

  if (!sorted.length) {
    addPublicLog(g, '法官', `⚖️ 全员弃票，今天是【平安日】，无人被放逐！`, 'sys');
    g.pkCandidates = [];
    g.actionDock = !getHumanPlayer(g).alive
      ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: `🌙 观战进入第 ${g.day + 1} 夜`, nextAction: 'next_night' }
      : { prompt: '今天全员弃票平安日，无人出局，准备入夜。', mode: 'next_night' };
    persistWwGame(g);
    render();
    return;
  }

  const maxVotes = sorted[0][1].length;
  const topSeats = sorted.filter(([, voters]) => voters.length === maxVotes).map(([s]) => Number(s));

  if (topSeats.length >= 2) {
    // 首次平票：进入平票 PK 辩论与二次决胜投票！
    if (!isPk) {
      g.pkCandidates = topSeats;
      g.pkRound = 1;
      const pkNames = topSeats.map(s => `${s}号${g.players[s - 1].displayName}`).join('、');
      addPublicLog(g, '法官', `⚖️ ${pkNames} 同获最高 ${maxVotes} 票！进入【平票 PK 辩论】与决胜投票！`, 'sys');
      persistWwGame(g);
      render();
      await playVfx(g, 'pk_battle', '⚖️ 平票对决 · 进入 PK', `${pkNames} 同获 ${maxVotes} 票，即将展开生死 PK 辩论！`, 1650);
      if (!ensureWwState().game || ensureWwState().game.token !== token) return;
      startPkSpeaking(g);
      return;
    }

    // PK 后仍平票：正式平安日
    g.pkCandidates = [];
    addPublicLog(g, '法官', `⚖️ PK 决胜投票再次平票，今天是【平安日】，无人被放逐！`, 'sys');
    g.actionDock = !getHumanPlayer(g).alive
      ? { prompt: '你已出局，可继续观战后续行动或直接重开：', mode: 'spectate', nextLabel: `🌙 观战进入第 ${g.day + 1} 夜`, nextAction: 'next_night' }
      : { prompt: 'PK 再次平票，今天平安日无人出局，准备入夜。', mode: 'next_night' };
    persistWwGame(g);
    render();
    return;
  }

  g.pkCandidates = [];
  const exiledSeat = topSeats[0];
  const exiled = g.players[exiledSeat - 1];
  exiled.alive = false;
  exiled.deathCause = `第${g.day}天被放逐`;
  addPublicLog(g, '法官', `🔨 ${exiled.seat}号${exiled.displayName} 得票最高（${maxVotes}票），被放逐出局！`, 'sys');
  persistWwGame(g);
  render();

  await playVfx(g, 'vote_exile', '放逐出局', `${exiled.seat}号 ${exiled.displayName} 获得 ${maxVotes} 票，被公投放逐！`, 1700);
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
          <div class="gh-modal-title">⚙🐺 狼人杀提示词与上下文设置</div>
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

function buildRoleCardMetaHtml(g) {
  const me = getHumanPlayer(g);
  const rm = ROLES[me.role];
  const mates = me.role === 'werewolf'
    ? g.players.filter(p => p.role === 'werewolf' && !p.isHuman).map(p => `${p.seat}号${p.displayName}`)
    : [];
  return `
    <div class="ww-role-meta">
      <span class="ww-role-badge ${rm.badgeCls}">${esc(rm.campName)}</span>
      <div class="ww-role-name">你的身份：${esc(rm.name)}</div>
      <div class="ww-role-desc">${esc(rm.desc)}</div>
      ${me.role === 'werewolf' ? `<div class="ww-role-mates">🐺 ${mates.length ? `你的狼队友：${esc(mates.join('、'))}` : '本局你是唯一的孤狼！'}</div>` : ''}
    </div>
  `;
}

function renderRoleCardModal(g) {
  if (!g || !g.roleModal?.open) return '';
  const me = getHumanPlayer(g);
  const rm = ROLES[me.role];
  const isFirst = g.roleModal.firstTime;
  const flipped = g.roleModal.flipped;
  const unlocked = !isFirst || g.roleModal.unlocked;

  return `
    <div class="ww-overlay-wrap">
      <div class="ww-overlay-backdrop" ${!isFirst ? 'data-ww-close-role="1"' : ''}></div>
      <div id="st-ww-role-modal" class="ww-role-modal">
        <div class="ww-role-status ${!flipped ? 'pulse' : ''}">
          ${isFirst
            ? (flipped ? `✨ 身份已揭晓 · 你是【${rm.name}】` : '正在洗牌并发放你的身份底牌……')
            : `你的底牌：${rm.name}（点击卡牌可翻转隐藏）`}
        </div>
        <div class="ww-flip-stage">
          <div class="ww-burst-slot">${flipped && isFirst ? `<div class="ww-burst-ring ${me.role === 'werewolf' ? 'wolf' : 'good'}"></div>` : ''}</div>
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
        <div class="ww-role-meta-slot" style="width:100%;">${flipped ? buildRoleCardMetaHtml(g) : ''}</div>
        <button type="button" class="gh-btn primary ww-confirm-role-btn" data-ww-confirm-role="1" ${unlocked ? '' : 'disabled'}>
          ${isFirst ? (unlocked ? '确认身份，进入第 1 夜' : '命运底牌揭晓中...') : '收起身份牌'}
        </button>
      </div>
    </div>
  `;
}

function renderWwOverlayContents(ww, g) {
  if (!g) return renderPromptModal(ww);
  return `${renderRoleCardModal(g)}${renderEndModal(g)}${renderVfxOverlay(g)}${renderPromptModal(ww)}`;
}

function patchWwOverlays(ww, g) {
  const layer = $id('st-ww-overlay-layer');
  if (!layer || !state.isOpen || state.activeApp !== 'gamehall') {
    render();
    return false;
  }
  layer.innerHTML = renderWwOverlayContents(ww, g || null);
  bindPromptModalEvents();
  return true;
}

function syncRoleCardDom(g) {
  const modal = $id('st-ww-role-modal');
  if (!modal || !g || !g.roleModal?.open) {
    return patchWwOverlays(ensureWwState(), g);
  }
  const me = getHumanPlayer(g);
  const rm = ROLES[me.role];
  const isFirst = g.roleModal.firstTime;
  const flipped = g.roleModal.flipped;
  const unlocked = !isFirst || g.roleModal.unlocked;

  const statusEl = modal.querySelector('.ww-role-status');
  if (statusEl) {
    statusEl.classList.toggle('pulse', !flipped);
    statusEl.textContent = isFirst
      ? (flipped ? `✨ 身份已揭晓 · 你是【${rm.name}】` : '正在洗牌并发放你的身份底牌……')
      : `你的底牌：${rm.name}（点击卡牌可翻转隐藏）`;
  }
  const burstSlot = modal.querySelector('.ww-burst-slot');
  if (burstSlot) {
    burstSlot.innerHTML = flipped && isFirst
      ? `<div class="ww-burst-ring ${me.role === 'werewolf' ? 'wolf' : 'good'}"></div>`
      : '';
  }
  const cardEl = modal.querySelector('.ww-flip-card');
  if (cardEl) {
    cardEl.classList.toggle('flipped', Boolean(flipped));
  }
  const metaSlot = modal.querySelector('.ww-role-meta-slot');
  if (metaSlot) {
    metaSlot.innerHTML = flipped ? buildRoleCardMetaHtml(g) : '';
  }
  const confirmBtn = modal.querySelector('.ww-confirm-role-btn');
  if (confirmBtn) {
    confirmBtn.disabled = !unlocked;
    confirmBtn.textContent = isFirst ? (unlocked ? '确认身份，进入第 1 夜' : '命运底牌揭晓中...') : '收起身份牌';
  }
  return true;
}

function patchLogColLocal(g, ww) {
  const wrap = $id('st-ww-log-col-wrap');
  if (!wrap || !state.isOpen || state.activeApp !== 'gamehall') {
    render();
    return false;
  }
  wrap.innerHTML = renderLogColHtml(g, ww);
  bindLogChatEvents();
  return true;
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
    wolf_boom: '💥',
    pk_battle: '⚖️',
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
          <span class="ww-end-badge ${isGood ? 'good' : 'wolf'}">${isGood ? '✨ 好人阵营胜利' : '🐺 狼人阵营胜利'}</span>
          <div class="ww-end-title">${isGood ? '黎明降临 · 好人获胜' : '血月笼罩 ·🐺 狼人获胜'}</div>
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
            ${g.exportedToInput ? '✓ 已填入酒馆输入框' : '📥 写入酒馆输入框'}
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
    const myRoleName = sg.players?.[0]?.role && ROLES[sgetHumanPlayer(g).role] ? ROLES[sgetHumanPlayer(g).role].name : '未知';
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
          <button type="button" class="gh-btn ghost sm" data-ww-drop="1">🗑️ 放弃存档</button>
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
              ${cfg.roles.includes('hunter') ? `<option value="hunter" ${ww.myRolePref === 'hunter' ? 'selected' : ''}>🔫🔫 猎人</option>` : ''}
              <option value="villager" ${ww.myRolePref === 'villager' ? 'selected' : ''}>🧑 平民</option>
            </select>
          </div>

          <div class="gh-field-divider"></div>
          <div class="gh-field-row">
            <span id="st-ww-ctx-summary" class="gh-field-lbl">上下文与提示词（索引:${wwCfg.includeDb ? '开' : '关'} · 正文:${wwCfg.includeStory ? '开' : '关'}）</span>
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
      <div id="st-ww-overlay-layer" class="ww-overlay-layer">${renderWwOverlayContents(ww, null)}</div>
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
    const isSelfKill = Boolean(chosen && chosen.role === 'werewolf');
    const hasAliveAiWolf = g.players.some(p => !p.isHuman && p.alive && p.role === 'werewolf');
    ctrlHtml = `
      ${hasAliveAiWolf ? `<button type="button" class="gh-btn primary sm" data-ww-wolf-discuss="1" ${g.aiBusy ? 'disabled' : ''}>🐺 队友讨论</button>` : ''}
      <button type="button" class="gh-btn danger sm" data-ww-confirm-wolf="1" ${chosen ? '' : 'disabled'}>
        🩸 ${isSelfKill ? '确认自刀' : '确认袭击'}${chosen ? ` ${chosen.seat}号 ${esc(chosen.displayName)}` : ''}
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
    const mySeat = getHumanSeat(g);
    const canSave = Boolean(victim && g.witchSaveLeft && (g.day === 1 || victim.seat !== mySeat));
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
    const isPk = g.phase === 'day_pk_speak';
    const me = getHumanPlayer(g);
    const aliveWolves = g.players.filter(p => p.alive && p.role === 'werewolf').length;
    const showWolfBoom = !isPk && me.alive && me.role === 'werewolf';
    ctrlHtml = `
      <div class="ww-speech-row">
        <input id="st-ww-speech-inp" type="text" class="ww-text-inp" placeholder="${isPk ? '输入你的 PK 拉票辩论...' : '输入你的发言推理（狼人自爆前也可填宣言）...'}" value="${esc(ww.speechDraft || '')}" />
        <button type="button" class="gh-btn primary sm" data-ww-submit-speech="1">${isPk ? 'PK 发言' : '发言完毕'}</button>
      </div>
      ${showWolfBoom ? (
        g.humanBoomConfirm
          ? `
            <div class="ww-boom-confirm-row">
              <span class="ww-boom-warn">${aliveWolves <= 1 ? '⚠️ 你是最后一只狼，自爆将直接判好人胜！' : '确认亮狼自爆？将直接吞掉剩余发言与投票立刻入夜！'}</span>
              <button type="button" class="gh-btn danger sm" data-ww-boom-confirm="1">💥 确认自爆</button>
              <button type="button" class="gh-btn ghost sm" data-ww-boom-cancel="1">取消</button>
            </div>
          `
          : `<button type="button" class="gh-btn danger sm ww-boom-btn" data-ww-boom-ask="1">💥 狼人自爆（跳过投票直接入夜）</button>`
      ) : ''}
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

  const me = getHumanPlayer(g);
  const aiPlayers = g.players.filter(p => !p.isHuman);
  if (!ww.dmTargetSeat || !aiPlayers.some(p => p.seat === Number(ww.dmTargetSeat))) {
    ww.dmTargetSeat = aiPlayers[0]?.seat || null;
  }
  const dmSeat = Number(ww.dmTargetSeat) || 0;
  const dmTarget = dmSeat ? g.players[dmSeat - 1] : null;
  const dmList = (g.dmLogs && Array.isArray(g.dmLogs[dmSeat])) ? g.dmLogs[dmSeat] : [];

  let listHtml = '';
  let dmSelectorHtml = '';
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
  } else if (ww.logTab === 'dm') {
    dmSelectorHtml = `
      <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid rgba(148,163,184,0.16);background:rgba(15,23,42,0.45);">
        <span style="font-size:11px;color:#94a3b8;white-space:nowrap;">私聊对象</span>
        <select id="st-ww-dm-target" class="ww-text-inp sm" style="flex:1;min-width:0;padding:3px 6px;font-size:11.5px;">
          ${aiPlayers.map(p => `<option value="${p.seat}" ${p.seat === dmSeat ? 'selected' : ''}>${p.seat}号 ${esc(p.displayName)}${p.alive ? '' : '（已出局）'}</option>`).join('')}
        </select>
      </div>
    `;
    listHtml = dmList.length
      ? dmList.map(item => `
          <div class="ww-log-item ${item.from === 'me' ? 'me' : 'talk'}">
            <strong>${item.from === 'me' ? '💬 我' : `💬 ${esc(item.speaker)}`}：</strong><span>${esc(item.text)}</span>
          </div>
        `).join('')
      : `<div class="ww-log-empty">与 ${dmTarget ? `${dmTarget.seat}号${esc(dmTarget.displayName)}` : '角色'} 暂无私聊，可先发送消息或暗示，再点「✨ AI回复」</div>`;
  } else if (ww.logTab === 'wolf') {
    listHtml = g.wolfLog.length
      ? g.wolfLog.map(item => `
          <div class="ww-log-item wolf">
            <strong>🐺 ${esc(item.speaker)}：</strong><span>${esc(item.text)}</span>
          </div>
        `).join('')
      : `<div class="ww-log-empty">暂无狼人密聊记录，可先发话再点「🐺 队友讨论」</div>`;
  } else {
    listHtml = g.voteHistory.length
      ? g.voteHistory.map(vh => `
          <div class="ww-log-item vote">
            <div class="ww-vote-day">${esc(vh.label || `第 ${vh.day} 天放逐投票`)}</div>
            ${vh.summary.length ? vh.summary.map(s => `<div>• ${esc(s)}</div>`).join('') : '<div>全员弃票</div>'}
          </div>
        `).join('')
      : `<div class="ww-log-empty">尚未进行过放逐投票</div>`;
  }

  const canSendWolf = Boolean(me && me.alive && me.role === 'werewolf' && g.phase === 'night_wolf');
  const hasAliveAiWolf = g.players.some(p => !p.isHuman && p.alive && p.role === 'werewolf');
  let inputRowHtml = '';
  if (ww.logTab === 'dm') {
    inputRowHtml = `
      <div class="ww-log-input-row">
        <input id="st-ww-chat-inp" type="text" class="ww-text-inp sm" placeholder="给 ${dmTarget ? `${dmTarget.seat}号${esc(dmTarget.displayName)}` : '对方'} 发桌下私聊 / 暗示..." value="${esc(ww.chatDraft || '')}" />
        <button type="button" class="gh-btn primary sm" data-ww-send-chat="1">发送</button>
        <button type="button" class="gh-btn success sm" data-ww-dm-reply="1" ${g.aiBusy || !dmTarget ? 'disabled' : ''}>✨ AI回复</button>
      </div>
    `;
  } else if (ww.logTab === 'wolf') {
    inputRowHtml = `
      <div class="ww-log-input-row">
        <input id="st-ww-chat-inp" type="text" class="ww-text-inp sm" placeholder="${canSendWolf ? '先发话和狼队友商量刀口/套路...' : '仅夜晚狼人阶段可密聊'}" value="${esc(ww.chatDraft || '')}" />
        <button type="button" class="gh-btn primary sm" data-ww-send-chat="1" ${canSendWolf ? '' : 'disabled'}>发送</button>
        ${canSendWolf && hasAliveAiWolf ? `<button type="button" class="gh-btn danger sm" data-ww-wolf-discuss="1" ${g.aiBusy ? 'disabled' : ''}>🐺 队友讨论</button>` : ''}
      </div>
    `;
  } else {
    inputRowHtml = `
      <div class="ww-log-input-row" style="justify-content:space-between;">
        <span style="font-size:11px;color:#94a3b8;">想桌下悄悄交流或下暗示？</span>
        <button type="button" class="gh-btn primary sm" data-ww-log-tab="dm">💬 打开私聊</button>
      </div>
    `;
  }

  return `
    <div class="ww-log-col ${ww.logDrawerOpen ? 'drawer-open' : ''}">
      <div class="ww-log-tabs">
        <button type="button" class="ww-log-tab ${ww.logTab === 'public' ? 'active' : ''}" data-ww-log-tab="public">公开</button>
        <button type="button" class="ww-log-tab ${ww.logTab === 'dm' ? 'active' : ''}" data-ww-log-tab="dm">💬私聊</button>
        ${wolfAllowed ? `<button type="button" class="ww-log-tab wolf ${ww.logTab === 'wolf' ? 'active' : ''}" data-ww-log-tab="wolf">狼密聊</button>` : ''}
        <button type="button" class="ww-log-tab ${ww.logTab === 'votes' ? 'active' : ''}" data-ww-log-tab="votes">票型</button>
        <button type="button" class="ww-log-close" data-ww-toggle-log="1">×</button>
      </div>
      ${dmSelectorHtml}
      <div id="st-ww-log-list" class="ww-log-list">${listHtml}</div>
      ${inputRowHtml}
    </div>
  `;
}

function renderWwTable() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g) return renderWwLobby();

  const me = getHumanPlayer(g);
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
    if (me.role === 'seer' && g.seerChecks[getHumanSeat(g)]) {
      const chk = g.seerChecks[getHumanSeat(g)].find(c => c.target === p.seat);
      if (chk) {
        seerBadge = chk.isWolf
          ? `<span class="ww-tag-mini wolf">查杀</span>`
          : `<span class="ww-tag-mini good">金水</span>`;
      }
    }

    const isPkSeat = (g.phase === 'day_pk_speak' || g.phase === 'day_pk_vote')
      && Array.isArray(g.pkCandidates)
      && g.pkCandidates.includes(p.seat);

    const avatarHtml = p.isHuman
      ? `<div class="gh-avatar sm" style="background:#d97706;"><span>你</span></div>`
      : host.renderAvatarHtml(p.name, 'sm');

    return `
      <div class="ww-seat-card ${p.alive ? '' : 'dead'} ${isSpeaking ? 'speaking' : ''} ${isPkSeat ? 'pk-seat' : ''} ${isSelectable ? 'selectable' : ''} ${isSelected ? 'selected' : ''}" data-ww-seat="${p.seat}">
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
              ${isPkSeat ? `<span class="ww-tag-mini pk">PK</span>` : ''}
            </div>
            <div class="ww-seat-sub">${p.alive ? (isSpeaking ? (g.phase === 'day_pk_speak' ? '⚖️ PK 发言中...' : '🗣️ 发言中...') : (isPkSeat ? '⚖️ 平票 PK 候选' : '存活')) : `💀 ${esc(p.deathCause || '出局')}`}</div>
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
          <button type="button" class="gh-sfx-btn ww-god-btn ${g.spectateGodView ? 'on' : ''}" data-ww-god-view="1" title="上帝视角">👁️</button>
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

        <div id="st-ww-log-col-wrap" style="display:contents;">${renderLogColHtml(g, ww)}</div>
      </div>

      <div id="st-ww-overlay-layer" class="ww-overlay-layer">${renderWwOverlayContents(ww, g)}</div>
    </div>
  `;
}

// -------------------- 交互事件处理 --------------------
function submitHumanSpeech() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g || (g.phase !== 'day_speak' && g.phase !== 'day_pk_speak')) return;
  const isPk = g.phase === 'day_pk_speak';
  const p = getHumanPlayer(g);
  const txt = String(ww.speechDraft || '').trim() || '过麦。';
  ww.speechDraft = '';
  g.humanBoomConfirm = false;
  p.bubble = txt;
  addPublicLog(g, `${p.seat}号${p.displayName}${isPk ? '（PK）' : ''}`, txt, 'me');
  g.spotlight = { speaker: `${p.seat}号 ${p.displayName}`, tag: isPk ? '⚖️ PK 已发言' : '已发言', text: txt };
  g.speakingIdx++;
  WwSFX.vote();
  advanceSpeaker(g);
}

function submitHumanLastWords() {
  const ww = ensureWwState();
  const g = ww.game;
  if (!g || !g.pendingLastWordsSeat) return;
  const p = getHumanPlayer(g);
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
  const me = getHumanPlayer(g);
  const mySeat = getHumanSeat(g);

  if (ww.logTab === 'wolf') {
    if (!(me && me.alive && me.role === 'werewolf' && g.phase === 'night_wolf')) {
      host.showGhToast('狼人密聊仅限存活狼人在夜晚行动阶段使用');
      return;
    }
    ww.chatDraft = '';
    addWolfLog(g, `${mySeat}号你`, txt);
    g.wolfPlan = g.wolfPlan ? `${g.wolfPlan}；${mySeat}号队友补充：${txt}`.slice(-220) : `${mySeat}号队友指示：${txt}`;
    persistWwGame(g);
    render();
    return;
  }

  if (ww.logTab === 'dm') {
    const dmSeat = Number(ww.dmTargetSeat);
    const tp = g.players[dmSeat - 1];
    if (!tp || tp.isHuman) {
      host.showGhToast('请先选择一位要💬私聊的角色');
      return;
    }
    ww.chatDraft = '';
    if (!g.dmLogs || typeof g.dmLogs !== 'object') g.dmLogs = {};
    if (!Array.isArray(g.dmLogs[tp.seat])) g.dmLogs[tp.seat] = [];
    g.dmLogs[tp.seat].push({
      day: g.day,
      from: 'me',
      speaker: `${mySeat}号你`,
      text: txt,
    });
    if (g.dmLogs[tp.seat].length > 36) g.dmLogs[tp.seat] = g.dmLogs[tp.seat].slice(-36);
    persistWwGame(g);
    render();
    return;
  }

  host.showGhToast('请切换到「💬私聊」发送桌下私信');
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
      render();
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
    patchWwOverlays(ww, g);
    return true;
  }
  if (target.dataset.wwClosePrompt) {
    ww.promptModalOpen = false;
    patchWwOverlays(ww, g);
    return true;
  }
  if (target.dataset.wwResetPrompt) {
    saveWwConfigPatch({ ghWwPrompt: '' });
    host.showGhToast('已恢复狼人杀默认提示词');
    const ta = $id('st-ww-prompt-ta');
    if (ta) ta.value = DEFAULT_GH_WW_PROMPT;
    else patchWwOverlays(ww, g);
    return true;
  }

  if (target.dataset.wwToggleSfx) {
    WwSFX.muted = !WwSFX.muted;
    target.textContent = WwSFX.muted ? '🔇' : '🔊';
    return true;
  }

  if (target.dataset.wwToggleLog) {
    ww.logDrawerOpen = !ww.logDrawerOpen;
    const logCol = $q('.ww-log-col');
    if (logCol) {
      logCol.classList.toggle('drawer-open', ww.logDrawerOpen);
      const logList = $id('st-ww-log-list');
      if (ww.logDrawerOpen && logList) logList.scrollTop = logList.scrollHeight;
    } else {
      render();
    }
    return true;
  }

  if (target.dataset.wwLogTab) {
    const tab = target.dataset.wwLogTab;
    if (tab === 'wolf' && !canSeeWolfTab(g)) return true;
    ww.logTab = tab;
    if (g) patchLogColLocal(g, ww);
    else render();
    return true;
  }

  if (!g) return false;

  if (target.dataset.wwGodView) {
    if (!getHumanPlayer(g).alive) {
      g.spectateGodView = !g.spectateGodView;
      host.showGhToast(g.spectateGodView ? '已开启上帝视角（可看全员身份与密聊）' : '已关闭上帝视角');
      render();
    }
    return true;
  }

  if (target.dataset.wwMyCard) {
    g.roleModal = { open: true, firstTime: false, stage: 'revealed', flipped: true, unlocked: true };
    patchWwOverlays(ww, g);
    return true;
  }

  if (target.dataset.wwFlipCard) {
    if (g.roleModal?.open) {
      if (g.roleModal.firstTime && !g.roleModal.unlocked) return true;
      g.roleModal.flipped = !g.roleModal.flipped;
      WwSFX.flip();
      syncRoleCardDom(g);
    }
    return true;
  }

  if (target.dataset.wwCloseRole) {
    if (g.roleModal?.open && !g.roleModal.firstTime) {
      g.roleModal.open = false;
      patchWwOverlays(ww, g);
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
      patchWwOverlays(ww, g);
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
    const isSelfKill = targetP.role === 'werewolf';
    g.nightKillSeat = targetP.seat;
    g.selectableSeats = [];
    g.selectedTarget = null;
    addWolfLog(g, '你', `锁定袭击 ${targetP.seat}号${targetP.displayName}${isSelfKill ? '（自刀战术）' : ''}。`);
    addSecretTimeline(g, `狼人袭击了 ${targetP.seat}号${targetP.displayName}${isSelfKill ? '[自刀战术]' : ''}`);
    g.actionDock = { prompt: '袭击目标已锁定，夜幕流转中...', mode: 'wait' };
    persistWwGame(g);
    playVfx(g, 'wolf_kill', isSelfKill ? '血月自刀战术' : '血月猎杀', `狼人锁定袭击 ${targetP.seat}号 ${targetP.displayName}`, 1450).then(() => {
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
    if (!g.seerChecks[getHumanSeat(g)]) g.seerChecks[getHumanSeat(g)] = [];
    g.seerChecks[getHumanSeat(g)].push({ day: g.day, target: targetP.seat, isWolf });
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `预言家 ${getHumanSeat(g)}号你 查验了 ${targetP.seat}号${targetP.displayName}（结果：${isWolf ? '狼人' : '好人'}）`);
    g.actionDock = { prompt: '查验已完成，夜幕流转中...', mode: 'wait' };
    persistWwGame(g);
    playVfx(
      g,
      isWolf ? 'seer_wolf' : 'seer_good',
      isWolf ? '查验结果 ·🐺 狼人（查杀）' : '查验结果 · 好人（金水）',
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
    const canSave = Boolean(victim && g.witchSaveLeft && (g.day === 1 || victim.seat !== getHumanSeat(g)));
    if (!canSave || g.phase !== 'night_witch') return true;
    const token = g.token;
    g.nightSaved = true;
    g.witchSaveLeft = false;
    g.lastNightSavedSeat = victim.seat;
    if (!Array.isArray(g.witchHistory)) g.witchHistory = [];
    g.witchHistory.push({ day: g.day, action: 'save', target: victim.seat });
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `女巫 ${getHumanSeat(g)}号你 使用解药救起了 ${victim.seat}号${victim.displayName}`);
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
    if (!Array.isArray(g.witchHistory)) g.witchHistory = [];
    g.witchHistory.push({ day: g.day, action: 'poison', target: pt.seat });
    g.selectableSeats = [];
    g.selectedTarget = null;
    addSecretTimeline(g, `女巫 ${getHumanSeat(g)}号你 使用毒药毒杀了 ${pt.seat}号${pt.displayName}`);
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
    addSecretTimeline(g, `女巫 ${getHumanSeat(g)}号你 今晚选择不用药`);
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

  if (target.dataset.wwBoomAsk) {
    if (g.phase === 'day_speak' && getHumanPlayer(g).alive && getHumanPlayer(g).role === 'werewolf') {
      g.humanBoomConfirm = true;
      render();
    }
    return true;
  }

  if (target.dataset.wwBoomCancel) {
    g.humanBoomConfirm = false;
    render();
    return true;
  }

  if (target.dataset.wwBoomConfirm) {
    if (g.phase !== 'day_speak' || !getHumanPlayer(g).alive || getHumanPlayer(g).role !== 'werewolf') return true;
    const boomTxt = String(ww.speechDraft || '').trim() || '不装了，我自爆，直接天黑！';
    ww.speechDraft = '';
    executeWolfSelfDestruct(g, getHumanPlayer(g), boomTxt);
    return true;
  }

  if (target.dataset.wwNextSpeaker) {
    g.speakingIdx++;
    advanceSpeaker(g);
    return true;
  }

  if (target.dataset.wwCastVote) {
    if (!g.selectedTarget || (g.phase !== 'day_vote' && g.phase !== 'day_pk_vote')) return true;
    g.votes[getHumanSeat(g)] = g.selectedTarget;
    g.selectableSeats = [];
    g.selectedTarget = null;
    WwSFX.vote();
    collectAiVotesAndResolve(g);
    return true;
  }

  if (target.dataset.wwAbstainVote) {
    if (g.phase !== 'day_vote' && g.phase !== 'day_pk_vote') return true;
    g.votes[getHumanSeat(g)] = 0;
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

  if (target.dataset.wwDmReply) {
    runPrivateDmReply(g, ww.dmTargetSeat);
    return true;
  }

  if (target.dataset.wwWolfDiscuss) {
    runWolfTeamDiscuss(g);
    return true;
  }

  if (target.dataset.wwRematch) {
    startNewGame();
    return true;
  }

  if (target.dataset.wwOpenEnd) {
    g.endModalOpen = true;
    patchWwOverlays(ww, g);
    return true;
  }
  if (target.dataset.wwCloseEnd) {
    g.endModalOpen = false;
    patchWwOverlays(ww, g);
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

function updateLobbyCtxSummaryDom() {
  const el = $id('st-ww-ctx-summary');
  if (!el) return;
  const wwCfg = getWwConfig();
  el.textContent = `上下文与提示词（索引:${wwCfg.includeDb ? '开' : '关'} · 正文:${wwCfg.includeStory ? '开' : '关'}）`;
}

function bindPromptModalEvents() {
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
      updateLobbyCtxSummaryDom();
    });
  }

  const incStory = $id('st-ww-inc-story');
  if (incStory) {
    incStory.addEventListener('change', ev => {
      saveWwConfigPatch({ ghWwIncludeStory: Boolean(ev.target.checked) });
      updateLobbyCtxSummaryDom();
    });
  }
}

function bindLogChatEvents() {
  const ww = ensureWwState();
  const dmSel = $id('st-ww-dm-target');
  if (dmSel) {
    dmSel.addEventListener('change', ev => {
      ww.dmTargetSeat = Number(ev.target.value) || null;
      render();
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

function bindEvents(rootEl) {
  if (!rootEl || state.activeApp !== 'gamehall') return;
  const ww = ensureWwState();

  const roleSel = $id('st-ww-role-pref');
  if (roleSel) {
    roleSel.addEventListener('change', ev => {
      ww.myRolePref = ev.target.value;
    });
  }

  bindPromptModalEvents();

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

  bindLogChatEvents();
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
