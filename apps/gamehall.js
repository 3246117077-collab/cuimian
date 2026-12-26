'use strict';

const {
  GH_REPO_BASE,
  state, saveJSON, STORAGE_KEY_CFG, ICONS, esc, getCharColor, DEFAULT_AVATARS,
  FIXED_CHAR_NAMES, getOtherCharNames, isCharWechatUnlocked,
  getCharRecord, formatRichCharStateForSocial, getTavernUserIdentity,
  getRecentStoryContext, loadAllCharLorebookEntries, sanitizePromptText,
  retrieveBrainMemories, retrieveAcuSummaries,
  callSubApi, tryParseJsonSafe,
  appendToTavernInput, getProfileDataFromMvu, mutateMvuPlayer,
  getSharedAudioCtx, loadAppCss, getCurrentSaveKey, syncPhoneToChatMetadata,
  render, $id, uiWin,
} = ctx;

// -------------------- 跨退出/刷新的小游戏自动存档系统（斗地主 & 狼人杀通用） --------------------
const GH_LOCAL_SAVE_PREFIX = 'st_phone_gamehall_save_v1_';

function getActiveSaveKeySafe() {
  try {
    if (typeof getCurrentSaveKey === 'function') return String(getCurrentSaveKey() || 'default');
  } catch {}
  return String(state.currentSaveKey || 'default');
}

function getGhLocalSaveStorageKey() {
  return GH_LOCAL_SAVE_PREFIX + getActiveSaveKeySafe();
}

function readLocalGhSaveFallback() {
  try {
    const raw = (typeof localStorage !== 'undefined' && localStorage.getItem(getGhLocalSaveStorageKey())) || '';
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : null;
  } catch {
    return null;
  }
}

function ensureGhSaveBag() {
  const curKey = getActiveSaveKeySafe();
  if (!state.gamehallSave || typeof state.gamehallSave !== 'object' || state.gamehallSave._saveKey !== curKey) {
    const fromMeta = (state.gamehallSave && typeof state.gamehallSave === 'object' && (!state.gamehallSave._saveKey || state.gamehallSave._saveKey === curKey))
      ? state.gamehallSave
      : null;
    const fromLocal = readLocalGhSaveFallback();
    const pick = (() => {
      if (fromMeta && fromLocal) {
        return (Number(fromLocal.updatedAt) || 0) > (Number(fromMeta.updatedAt) || 0) ? fromLocal : fromMeta;
      }
      return fromMeta || fromLocal || {};
    })();
    state.gamehallSave = {
      _saveKey: curKey,
      ddz: pick.ddz && typeof pick.ddz === 'object' ? pick.ddz : null,
      ww: pick.ww && typeof pick.ww === 'object' ? pick.ww : null,
      yk: pick.yk && typeof pick.yk === 'object' ? pick.yk : null,
      updatedAt: Number(pick.updatedAt) || 0,
    };
  }
  return state.gamehallSave;
}

function flushGhSaveBag(immediate = false) {
  const bag = ensureGhSaveBag();
  bag._saveKey = getActiveSaveKeySafe();
  bag.updatedAt = Date.now();
  try {
    if (typeof localStorage !== 'undefined') {
      if (!bag.ddz && !bag.ww && !bag.yk) {
        localStorage.removeItem(getGhLocalSaveStorageKey());
      } else {
        localStorage.setItem(getGhLocalSaveStorageKey(), JSON.stringify(bag));
      }
    }
  } catch {}
  try {
    if (typeof syncPhoneToChatMetadata === 'function') syncPhoneToChatMetadata(Boolean(immediate));
  } catch {}
}

function formatSaveTime(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function sanitizeDdzGameForSave(g) {
  if (!g || g.phase === 'ended' || g.settled) return null;
  let copy = null;
  try {
    copy = JSON.parse(JSON.stringify({
      ...g,
      contextCache: null,
      aiBusy: false,
      aiStatus: '',
      redealLock: false,
      apiBlocked: null,
    }));
  } catch {
    return null;
  }
  // 若发牌动画尚未完成就退出，存盘时自动补齐 17 张手牌并进入叫分阶段
  if (copy.phase === 'dealing') {
    if (Array.isArray(copy.fullHands) && copy.fullHands[0]?.length === 17) {
      copy.hands = [
        copy.fullHands[0].slice(),
        copy.fullHands[1].slice(),
        copy.fullHands[2].slice(),
      ];
      copy.dealtCount = 17;
      copy.phase = 'bidding';
    } else {
      return null;
    }
  }
  return copy;
}

function saveDdzSnapshot(g, immediate = false) {
  const clean = sanitizeDdzGameForSave(g);
  if (!clean) return;
  const bag = ensureGhSaveBag();
  bag.ddz = {
    savedAt: Date.now(),
    roomTitle: clean.roomTitle || '斗地主',
    mode: clean.mode || 'bot',
    baseStake: clean.baseStake || 100,
    multiplier: clean.multiplier || 1,
    phase: clean.phase,
    seatsSummary: (clean.seats || []).map((s, idx) => ({
      name: s.name,
      cards: (clean.hands?.[idx] || []).length,
      isLandlord: clean.landlord === idx,
    })),
    game: clean,
  };
  flushGhSaveBag(immediate);
}

function clearDdzSave(immediate = false) {
  const bag = ensureGhSaveBag();
  if (!bag.ddz) return;
  bag.ddz = null;
  flushGhSaveBag(immediate);
}

function getSavedDdz() {
  const bag = ensureGhSaveBag();
  if (bag.ddz && bag.ddz.game && bag.ddz.game.phase !== 'ended' && !bag.ddz.game.settled) {
    return bag.ddz;
  }
  return null;
}

function saveWwSnapshot(payload, immediate = false) {
  if (!payload || !payload.game || payload.game.phase === 'ended') return;
  const bag = ensureGhSaveBag();
  bag.ww = {
    savedAt: Date.now(),
    ...payload,
  };
  flushGhSaveBag(immediate);
}

function clearWwSave(immediate = false) {
  const bag = ensureGhSaveBag();
  if (!bag.ww) return;
  bag.ww = null;
  flushGhSaveBag(immediate);
}

function getSavedWw() {
  const bag = ensureGhSaveBag();
  if (bag.ww && bag.ww.game && bag.ww.game.phase !== 'ended') {
    return bag.ww;
  }
  return null;
}

function saveYkSnapshot(payload, immediate = false) {
  if (!payload || !payload.game || payload.game.phase === 'ended') return;
  const bag = ensureGhSaveBag();
  bag.yk = {
    savedAt: Date.now(),
    ...payload,
  };
  flushGhSaveBag(immediate);
}

function clearYkSave(immediate = false) {
  const bag = ensureGhSaveBag();
  if (!bag.yk) return;
  bag.yk = null;
  flushGhSaveBag(immediate);
}

function getSavedYk() {
  const bag = ensureGhSaveBag();
  if (bag.yk && bag.yk.game && bag.yk.game.phase !== 'ended') {
    return bag.yk;
  }
  return null;
}

// -------------------- 按需加载独立小游戏模块（野球拳） --------------------
let ykModule = null;
let ykLoadingPromise = null;
let ykLoadError = '';
let pendingAutoResumeYk = false;
function ensureYakyukenModule(forceRetry = false) {
  if (ykModule) return Promise.resolve(ykModule);
  if (ykLoadingPromise) return ykLoadingPromise;
  if (ykLoadError && !forceRetry) return Promise.resolve(null);
  ykLoadError = '';
  const cssTask = typeof loadAppCss === 'function' ? loadAppCss('yakyuken') : Promise.resolve('');
  const url = (GH_REPO_BASE || './') + 'apps/yakyuken.js';
  ykLoadingPromise = Promise.all([
    fetch(url).then(async r => {
      if (!r.ok) {
        const body = await r.text().catch(() => '');
        const brief = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
        throw new Error(`HTTP ${r.status}${brief ? '：' + brief : ''} (${url})`);
      }
      return r.text();
    }),
    cssTask,
  ])
    .then(([code]) => {
      const host = {
        ensureGhState,
        showGhToast,
        renderFsBtnHtml,
        getPlayerDisplayName,
        getUnlockedWechatFriends,
        renderAvatarHtml,
        saveYkSnapshot,
        clearYkSave,
        getSavedYk,
        formatSaveTime,
      };
      ykModule = new Function('ctx', 'host', code)(ctx, host);
      ykLoadingPromise = null;
      ykLoadError = '';
      if (pendingAutoResumeYk) {
        pendingAutoResumeYk = false;
        if (typeof ykModule.resumeSavedGame === 'function') {
          ykModule.resumeSavedGame();
          return ykModule;
        }
      }
      if (state.activeApp === 'gamehall') render();
      return ykModule;
    })
    .catch(err => {
      ykLoadingPromise = null;
      ykLoadError = String(err?.message || err || '网络错误');
      console.warn('[st-phone] 野球拳模块加载失败:', url, err);
      render();
      showGhToast(`加载野球拳模块失败：${ykLoadError}`);
      return null;
    });
  return ykLoadingPromise;
}

// -------------------- 按需加载独立小游戏模块（狼人杀） --------------------
let wwModule = null;
let wwLoadingPromise = null;
let wwLoadError = '';
let pendingAutoResumeWw = false;
function ensureWerewolfModule(forceRetry = false) {
  if (wwModule) return Promise.resolve(wwModule);
  if (wwLoadingPromise) return wwLoadingPromise;
  if (wwLoadError && !forceRetry) return Promise.resolve(null);
  wwLoadError = '';
  if (typeof loadAppCss === 'function') void loadAppCss('werewolf');
  const url = (GH_REPO_BASE || './') + 'apps/werewolf.js';
  wwLoadingPromise = fetch(url)
    .then(async r => {
      if (!r.ok) {
        const body = await r.text().catch(() => '');
        const brief = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
        throw new Error(`HTTP ${r.status}${brief ? '：' + brief : ''} (${url})`);
      }
      return r.text();
    })
    .then(code => {
      const host = {
        ensureGhState,
        showGhToast,
        renderFsBtnHtml,
        getPlayerDisplayName,
        getUnlockedWechatFriends,
        renderAvatarHtml,
        saveWwSnapshot,
        clearWwSave,
        getSavedWw,
        formatSaveTime,
      };
      wwModule = new Function('ctx', 'host', code)(ctx, host);
      wwLoadingPromise = null;
      wwLoadError = '';
      if (pendingAutoResumeWw) {
        pendingAutoResumeWw = false;
        if (typeof wwModule.resumeSavedGame === 'function') {
          wwModule.resumeSavedGame();
          return wwModule;
        }
      } else if (ensureGhState().view === 'ww_table' && typeof wwModule.onResume === 'function') {
        wwModule.onResume();
      }
      if (state.activeApp === 'gamehall') render();
      return wwModule;
    })
    .catch(err => {
      wwLoadingPromise = null;
      wwLoadError = String(err?.message || err || '网络错误');
      console.warn('[st-phone] 狼人杀模块加载失败:', url, err);
      render();
      showGhToast(`加载狼人杀模块失败：${wwLoadError}`);
      return null;
    });
  return wwLoadingPromise;
}

// =========================================================================
// 模块：小游戏大厅（含 斗地主：小牌坊人机挣钱场 + 微信好友现实约局）
// =========================================================================

// -------------------- 仅保留轻柔发牌音效（无 BGM / TTS / 其它音效） --------------------
const DealSFX = {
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
  deal(idx = 0) {
    const c = this.ensure();
    if (!c) return;
    try {
      const now = c.currentTime;
      const dur = 0.045;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 2.2);
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600 + (idx % 6) * 110, now);
      filter.Q.setValueAtTime(1.4, now);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(now);
    } catch {}
  },
};

// -------------------- 斗地主扑克与完整 14 牌型规则引擎 --------------------
const SUITS = ['♠', '♥', '♣', '♦'];
const RANKS = [
  { v: 3, t: '3' }, { v: 4, t: '4' }, { v: 5, t: '5' }, { v: 6, t: '6' },
  { v: 7, t: '7' }, { v: 8, t: '8' }, { v: 9, t: '9' }, { v: 10, t: '10' },
  { v: 11, t: 'J' }, { v: 12, t: 'Q' }, { v: 13, t: 'K' }, { v: 14, t: 'A' },
  { v: 15, t: '2' },
];

const COMBO_NAMES = {
  SINGLE: '单张',
  PAIR: '对子',
  TRIPLE: '三张',
  TRIPLE_SINGLE: '三带一',
  TRIPLE_PAIR: '三带二',
  STRAIGHT: '顺子',
  PAIR_STRAIGHT: '连对',
  AIRPLANE: '飞机',
  AIRPLANE_SINGLES: '飞机带单',
  AIRPLANE_PAIRS: '飞机带对',
  FOUR_TWO_SINGLES: '四带二',
  FOUR_TWO_PAIRS: '四带两对',
  BOMB: '炸弹',
  ROCKET: '王炸',
};

function createDeck() {
  const deck = [];
  let id = 1;
  for (const r of RANKS) {
    for (const s of SUITS) {
      const red = s === '♥' || s === '♦';
      deck.push({ id: id++, v: r.v, t: r.t, s, red, isJoker: false });
    }
  }
  deck.push({ id: id++, v: 16, t: '小王', s: '', red: false, isJoker: true });
  deck.push({ id: id++, v: 17, t: '大王', s: '', red: true, isJoker: true });
  return deck;
}

function shuffleDeck(deck) {
  const arr = deck.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sortCards(cards) {
  return cards.slice().sort((a, b) => (b.v - a.v) || (a.id - b.id));
}

function countByValue(cards) {
  const map = new Map();
  for (const c of cards) map.set(c.v, (map.get(c.v) || 0) + 1);
  return map;
}

function isConsecutive(vals) {
  if (!vals.length) return false;
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] >= 15) return false;
    if (i > 0 && vals[i] !== vals[i - 1] + 1) return false;
  }
  return true;
}

function findMaxConsecutiveRun(sortedVals, exactLen) {
  if (sortedVals.length < exactLen) return null;
  let best = null;
  for (let i = 0; i <= sortedVals.length - exactLen; i++) {
    const slice = sortedVals.slice(i, i + exactLen);
    if (isConsecutive(slice)) best = slice;
  }
  return best;
}

function analyzeHand(cards, preferType = null) {
  if (!Array.isArray(cards) || !cards.length) return null;
  const n = cards.length;
  const counts = countByValue(cards);
  const entries = [...counts.entries()].sort((a, b) => a[0] - b[0]);
  const vals = entries.map(e => e[0]);

  if (n === 1) return { type: 'SINGLE', main: vals[0], len: 1 };
  if (n === 2) {
    if (vals.length === 2 && vals[0] === 16 && vals[1] === 17) return { type: 'ROCKET', main: 17, len: 2 };
    if (entries.length === 1 && entries[0][1] === 2) return { type: 'PAIR', main: vals[0], len: 2 };
    return null;
  }
  if (n === 3) {
    if (entries.length === 1 && entries[0][1] === 3) return { type: 'TRIPLE', main: vals[0], len: 3 };
    return null;
  }
  if (n === 4) {
    if (entries.length === 1 && entries[0][1] === 4) return { type: 'BOMB', main: vals[0], len: 4 };
    const t3 = entries.find(e => e[1] === 3);
    if (t3) return { type: 'TRIPLE_SINGLE', main: t3[0], len: 4 };
    return null;
  }
  if (n === 5) {
    const t3 = entries.find(e => e[1] === 3);
    const t2 = entries.find(e => e[1] === 2);
    if (t3 && t2) return { type: 'TRIPLE_PAIR', main: t3[0], len: 5 };
  }

  if (n >= 5 && entries.length === n && isConsecutive(vals)) {
    return { type: 'STRAIGHT', main: vals[vals.length - 1], len: n };
  }

  if (n >= 6 && n % 2 === 0 && entries.every(e => e[1] === 2) && isConsecutive(vals)) {
    return { type: 'PAIR_STRAIGHT', main: vals[vals.length - 1], len: n / 2 };
  }

  const quads = entries.filter(e => e[1] === 4).map(e => e[0]);
  if (n === 6 && quads.length === 1) {
    return { type: 'FOUR_TWO_SINGLES', main: quads[0], len: 6 };
  }
  if (n === 8 && quads.length >= 1) {
    for (let qi = quads.length - 1; qi >= 0; qi--) {
      const qv = quads[qi];
      const rem = entries.filter(e => e[0] !== qv);
      const remAllPairs = rem.every(e => e[1] === 2 || e[1] === 4);
      if (remAllPairs) {
        return { type: 'FOUR_TWO_PAIRS', main: qv, len: 8 };
      }
    }
  }

  const triplesGe3 = entries.filter(e => e[1] >= 3 && e[0] < 15).map(e => e[0]);
  const candidates = [];

  if (n >= 6 && n % 3 === 0) {
    const k = n / 3;
    if (entries.length === k && entries.every(e => e[1] === 3) && isConsecutive(vals)) {
      candidates.push({ type: 'AIRPLANE', main: vals[vals.length - 1], len: k });
    }
  }
  if (n >= 8 && n % 4 === 0) {
    const k = n / 4;
    const run = findMaxConsecutiveRun(triplesGe3, k);
    if (run) {
      candidates.push({ type: 'AIRPLANE_SINGLES', main: run[run.length - 1], len: k });
    }
  }
  if (n >= 10 && n % 5 === 0) {
    const k = n / 5;
    const exactTriples = entries.filter(e => e[1] === 3 && e[0] < 15).map(e => e[0]);
    const run = findMaxConsecutiveRun(exactTriples, k);
    if (run) {
      const runSet = new Set(run);
      const wings = entries.filter(e => !runSet.has(e[0]));
      if (wings.every(e => e[1] === 2 || e[1] === 4)) {
        candidates.push({ type: 'AIRPLANE_PAIRS', main: run[run.length - 1], len: k });
      }
    }
  }

  if (candidates.length) {
    if (preferType) {
      const matched = candidates.find(c => c.type === preferType);
      if (matched) return matched;
    }
    return candidates[0];
  }

  return null;
}

function canBeat(cards, lastPlay) {
  if (!lastPlay || !lastPlay.combo) {
    return analyzeHand(cards) !== null;
  }
  const target = lastPlay.combo;
  const combo = analyzeHand(cards, target.type);
  if (!combo) return false;
  if (combo.type === 'ROCKET') return true;
  if (target.type === 'ROCKET') return false;
  if (combo.type === 'BOMB') {
    if (target.type !== 'BOMB') return true;
    return combo.main > target.main;
  }
  if (combo.type !== target.type) return false;
  if (combo.len !== target.len) return false;
  return combo.main > target.main;
}

function generateLegalMoves(hand, lastPlay) {
  const sorted = sortCards(hand);
  const byVal = new Map();
  for (const c of sorted) {
    if (!byVal.has(c.v)) byVal.set(c.v, []);
    byVal.get(c.v).push(c);
  }
  const valsAsc = [...byVal.keys()].sort((a, b) => a - b);
  const moves = [];

  const addIfValid = (cards) => {
    const combo = analyzeHand(cards, lastPlay?.combo?.type || null);
    if (!combo) return;
    if (!lastPlay || canBeat(cards, lastPlay)) {
      moves.push({ cards, combo });
    }
  };

  if (byVal.has(16) && byVal.has(17)) {
    addIfValid([byVal.get(16)[0], byVal.get(17)[0]]);
  }
  for (const v of valsAsc) {
    if (byVal.get(v).length === 4) addIfValid(byVal.get(v).slice(0, 4));
  }

  const targetType = lastPlay?.combo?.type || null;
  const targetLen = lastPlay?.combo?.len || 0;

  if (!targetType || targetType === 'SINGLE') {
    for (const v of valsAsc) addIfValid([byVal.get(v)[0]]);
  }
  if (!targetType || targetType === 'PAIR') {
    for (const v of valsAsc) {
      if (byVal.get(v).length >= 2) addIfValid(byVal.get(v).slice(0, 2));
    }
  }
  if (!targetType || targetType === 'TRIPLE') {
    for (const v of valsAsc) {
      if (byVal.get(v).length >= 3) addIfValid(byVal.get(v).slice(0, 3));
    }
  }
  if (!targetType || targetType === 'TRIPLE_SINGLE') {
    for (const v of valsAsc) {
      if (byVal.get(v).length >= 3) {
        for (const k of valsAsc) {
          if (k === v) continue;
          addIfValid([...byVal.get(v).slice(0, 3), byVal.get(k)[0]]);
          break;
        }
      }
    }
  }
  if (!targetType || targetType === 'TRIPLE_PAIR') {
    for (const v of valsAsc) {
      if (byVal.get(v).length >= 3) {
        for (const k of valsAsc) {
          if (k === v || byVal.get(k).length < 2) continue;
          addIfValid([...byVal.get(v).slice(0, 3), ...byVal.get(k).slice(0, 2)]);
          break;
        }
      }
    }
  }
  if (!targetType || targetType === 'STRAIGHT') {
    const seqVals = valsAsc.filter(v => v < 15);
    const minL = targetType ? targetLen : 5;
    const maxL = targetType ? targetLen : Math.min(12, seqVals.length);
    for (let len = minL; len <= maxL; len++) {
      for (let i = 0; i <= seqVals.length - len; i++) {
        const sub = seqVals.slice(i, i + len);
        if (isConsecutive(sub)) {
          addIfValid(sub.map(v => byVal.get(v)[0]));
        }
      }
    }
  }
  if (!targetType || targetType === 'PAIR_STRAIGHT') {
    const pairVals = valsAsc.filter(v => v < 15 && byVal.get(v).length >= 2);
    const minL = targetType ? targetLen : 3;
    const maxL = targetType ? targetLen : Math.min(10, pairVals.length);
    for (let len = minL; len <= maxL; len++) {
      for (let i = 0; i <= pairVals.length - len; i++) {
        const sub = pairVals.slice(i, i + len);
        if (isConsecutive(sub)) {
          addIfValid(sub.flatMap(v => byVal.get(v).slice(0, 2)));
        }
      }
    }
  }
  if (!targetType || targetType === 'AIRPLANE' || targetType === 'AIRPLANE_SINGLES' || targetType === 'AIRPLANE_PAIRS') {
    const triVals = valsAsc.filter(v => v < 15 && byVal.get(v).length >= 3);
    const minK = targetType ? targetLen : 2;
    const maxK = targetType ? targetLen : Math.min(5, triVals.length);
    for (let k = minK; k <= maxK; k++) {
      for (let i = 0; i <= triVals.length - k; i++) {
        const sub = triVals.slice(i, i + k);
        if (!isConsecutive(sub)) continue;
        const base = sub.flatMap(v => byVal.get(v).slice(0, 3));
        const subSet = new Set(sub);
        if (!targetType || targetType === 'AIRPLANE') addIfValid(base);
        if (!targetType || targetType === 'AIRPLANE_SINGLES') {
          const wings = [];
          for (const v of valsAsc) {
            if (subSet.has(v)) continue;
            for (const c of byVal.get(v)) {
              wings.push(c);
              if (wings.length === k) break;
            }
            if (wings.length === k) break;
          }
          if (wings.length === k) addIfValid([...base, ...wings]);
        }
        if (!targetType || targetType === 'AIRPLANE_PAIRS') {
          const pWings = [];
          for (const v of valsAsc) {
            if (subSet.has(v) || byVal.get(v).length < 2) continue;
            pWings.push(...byVal.get(v).slice(0, 2));
            if (pWings.length === k * 2) break;
          }
          if (pWings.length === k * 2) addIfValid([...base, ...pWings]);
        }
      }
    }
  }
  if (targetType === 'FOUR_TWO_SINGLES') {
    for (const v of valsAsc) {
      if (byVal.get(v).length === 4) {
        const wings = [];
        for (const k of valsAsc) {
          if (k === v) continue;
          for (const c of byVal.get(k)) {
            wings.push(c);
            if (wings.length === 2) break;
          }
          if (wings.length === 2) break;
        }
        if (wings.length === 2) addIfValid([...byVal.get(v), ...wings]);
      }
    }
  }
  if (targetType === 'FOUR_TWO_PAIRS') {
    for (const v of valsAsc) {
      if (byVal.get(v).length === 4) {
        const pWings = [];
        for (const k of valsAsc) {
          if (k === v || byVal.get(k).length < 2) continue;
          pWings.push(...byVal.get(k).slice(0, 2));
          if (pWings.length === 4) break;
        }
        if (pWings.length === 4) addIfValid([...byVal.get(v), ...pWings]);
      }
    }
  }

  return moves;
}

// -------------------- 牌面文本解析（用于严格校验 API 出牌） --------------------
function normalizeCardToken(raw) {
  let s = String(raw || '').trim().toUpperCase();
  if (!s) return null;
  s = s.replace(/[♠♥♣♦♤♡♧♢黑桃红桃红心梅花草花方片方块\s]/g, '');
  if (!s) return null;
  if (s === '大王' || s === 'BJ' || s === 'BIGJOKER' || s === 'REDJOKER' || s === '王大' || s === 'RJ' || s === '17') return 17;
  if (s === '小王' || s === 'SJ' || s === 'SMALLJOKER' || s === 'BLACKJOKER' || s === '王小' || s === '16') return 16;
  if (s === '2') return 15;
  if (s === 'A' || s === '1' || s === '14') return 14;
  if (s === 'K' || s === '13') return 13;
  if (s === 'Q' || s === '12') return 12;
  if (s === 'J' || s === '11') return 11;
  if (s === '10' || s === 'T') return 10;
  const num = Number(s);
  if (Number.isInteger(num) && num >= 3 && num <= 9) return num;
  return null;
}

function matchTokensToHand(tokens, hand) {
  if (!Array.isArray(tokens) || !tokens.length) {
    return { ok: false, error: '未提供要出的牌面列表' };
  }
  const pool = hand.slice();
  const picked = [];
  for (const tok of tokens) {
    const val = normalizeCardToken(tok);
    if (val === null) {
      return { ok: false, error: `无法识别的牌面「${tok}」，请使用 3-10、J、Q、K、A、2、小王、大王` };
    }
    const idx = pool.findIndex(c => c.v === val);
    if (idx === -1) {
      return { ok: false, error: `你手里没有足够的「${tok}」` };
    }
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return { ok: true, cards: sortCards(picked) };
}

function formatCardsCompact(cards) {
  if (!cards || !cards.length) return '无';
  return sortCards(cards).map(c => c.t).join(' ');
}

// -------------------- 本地人机策略（低级 / 中级 / 高级 + 叫分脚本） --------------------
function evalHandStrength(hand) {
  const counts = countByValue(hand);
  let score = 0;
  if (counts.has(17)) score += 3.5;
  if (counts.has(16)) score += 2.5;
  score += (counts.get(15) || 0) * 1.6;
  score += (counts.get(14) || 0) * 0.7;
  for (const [, cnt] of counts) {
    if (cnt === 4) score += 4.2;
  }
  return score;
}

function chooseBidScript(hand, currentHighest, tier = 'mid') {
  const s = evalHandStrength(hand);
  const jitter = tier === 'low' ? (Math.random() * 2.5 - 1.2) : (Math.random() * 0.8 - 0.4);
  const val = s + jitter;
  let want = 0;
  if (val >= 9.5) want = 3;
  else if (val >= 6.8) want = 2;
  else if (val >= 4.4) want = 1;
  return want > currentHighest ? want : 0;
}

function chooseBotPlay(game, seatIdx, tier = 'mid') {
  const hand = game.hands[seatIdx];
  const isFree = !game.lastPlay || game.lastPlay.seat === seatIdx;
  const moves = generateLegalMoves(hand, isFree ? null : game.lastPlay);
  if (!moves.length) return null;

  const isLandlord = seatIdx === game.landlord;
  const lastSeat = game.lastPlay ? game.lastPlay.seat : -1;
  const isTeammateLast = !isFree && !isLandlord && lastSeat !== game.landlord;
  const nextEnemyCount = isLandlord
    ? Math.min(game.hands[(seatIdx + 1) % 3].length, game.hands[(seatIdx + 2) % 3].length)
    : game.hands[game.landlord].length;

  const winMove = moves.find(m => m.cards.length === hand.length);
  if (winMove) return winMove;

  if (tier === 'low') {
    if (!isFree && isTeammateLast && Math.random() < 0.75) return null;
    const nonBombs = moves.filter(m => m.combo.type !== 'BOMB' && m.combo.type !== 'ROCKET');
    const pool = nonBombs.length ? nonBombs : moves;
    if (!isFree && nonBombs.length === 0 && Math.random() < 0.6) return null;
    pool.sort((a, b) => a.combo.main - b.combo.main);
    const pickIdx = Math.min(pool.length - 1, Math.floor(Math.random() * Math.min(3, pool.length)));
    return pool[pickIdx];
  }

  if (!isFree) {
    if (isTeammateLast && game.lastPlay.combo.main >= (tier === 'high' ? 12 : 14)) {
      return null;
    }
    if (isTeammateLast && game.hands[lastSeat].length <= 3) {
      return null;
    }
    const nonBombs = moves.filter(m => m.combo.type !== 'BOMB' && m.combo.type !== 'ROCKET');
    if (nonBombs.length) {
      nonBombs.sort((a, b) => a.combo.main - b.combo.main);
      if (tier === 'high' && nextEnemyCount <= 2) {
        return nonBombs[nonBombs.length - 1];
      }
      return nonBombs[0];
    }
    const shouldBomb = nextEnemyCount <= (tier === 'high' ? 5 : 3) || hand.length <= 6;
    if (shouldBomb) {
      moves.sort((a, b) => a.combo.main - b.combo.main);
      return moves[0];
    }
    return null;
  }

  const nonBombs = moves.filter(m => m.combo.type !== 'BOMB' && m.combo.type !== 'ROCKET');
  const pool = nonBombs.length ? nonBombs : moves;
  const typeWeight = {
    AIRPLANE_PAIRS: 9, AIRPLANE_SINGLES: 8, AIRPLANE: 8,
    PAIR_STRAIGHT: 7, STRAIGHT: 7, TRIPLE_PAIR: 6, TRIPLE_SINGLE: 6,
    TRIPLE: 5, PAIR: 4, SINGLE: 3, BOMB: 1, ROCKET: 0,
  };
  pool.sort((a, b) => {
    const aAvoidSingle = (tier === 'high' && nextEnemyCount === 1 && a.combo.type === 'SINGLE' && a.combo.main < 13) ? -50 : 0;
    const bAvoidSingle = (tier === 'high' && nextEnemyCount === 1 && b.combo.type === 'SINGLE' && b.combo.main < 13) ? -50 : 0;
    const scoreA = (typeWeight[a.combo.type] || 2) * 10 + a.cards.length * 2 - a.combo.main + aAvoidSingle;
    const scoreB = (typeWeight[b.combo.type] || 2) * 10 + b.cards.length * 2 - b.combo.main + bAvoidSingle;
    return scoreB - scoreA;
  });
  return pool[0];
}

// -------------------- 常量：小牌坊人机档位 --------------------
const BOT_TIERS = [
  {
    id: 'low',
    name: '低级场 · 街角茶摊',
    badge: '新手挣钱',
    baseStake: 100,
    aiDesc: '牌风随和、容易失误，适合稳步赚零花钱',
    bots: ['街坊老王', '打工小陈'],
  },
  {
    id: 'mid',
    name: '中级场 · 樱川牌坊',
    badge: '进阶对弈',
    baseStake: 500,
    aiDesc: '懂配合、会留大牌与控场，收益翻倍',
    bots: ['茶馆老板娘', '常客阿健'],
  },
  {
    id: 'high',
    name: '高级场 · 雀神雅间',
    badge: '高额高难',
    baseStake: 2000,
    aiDesc: '强压制、防报单、精准拆炸，赢一把顶半天工钱',
    bots: ['深藏不露的佐伯', '麻将馆千手'],
  },
];

// -------------------- 状态初始化 --------------------
function ensureGhState() {
  if (!state.gamehall || typeof state.gamehall !== 'object') {
    state.gamehall = {
      view: 'hall',
      lobbyTab: 'bot',
      friendBaseStake: 200,
      selectedFriends: [],
      friendChipsMap: {},
      chatDraft: '',
      chatExpanded: true,
      toast: '',
      game: null,
    };
  }
  return state.gamehall;
}

let ghToastTimer = null;
function patchGhToastDom(msg) {
  const slot = $id('st-gh-toast-slot');
  if (!slot || !state.isOpen || state.activeApp !== 'gamehall') return false;
  slot.innerHTML = msg ? `<div class="gh-toast">${esc(msg)}</div>` : '';
  return true;
}
function showGhToast(msg) {
  const gh = ensureGhState();
  gh.toast = msg;
  if (!patchGhToastDom(msg)) render();
  if (ghToastTimer) clearTimeout(ghToastTimer);
  ghToastTimer = setTimeout(() => {
    gh.toast = '';
    if (state.activeApp === 'gamehall' && !patchGhToastDom('')) render();
  }, 2400);
}

let activeTimers = [];
function clearAllGameTimers() {
  for (const t of activeTimers) clearTimeout(t);
  activeTimers = [];
}
function scheduleGameTimer(fn, ms, matchToken) {
  const t = setTimeout(() => {
    activeTimers = activeTimers.filter(x => x !== t);
    const gh = ensureGhState();
    if (!gh.game || gh.game.token !== matchToken) return;
    fn();
  }, ms);
  activeTimers.push(t);
  return t;
}

// -------------------- 人物与头像索引（与小手机完全一致） --------------------
function getAvatarUrl(name) {
  if (!name) return '';
  return (state.avatars && state.avatars[name]) || DEFAULT_AVATARS[name] || '';
}

function getUnlockedWechatFriends() {
  const seen = new Set();
  const list = [];
  const allNames = [...(FIXED_CHAR_NAMES || []), ...(typeof getOtherCharNames === 'function' ? getOtherCharNames() : [])];
  for (const name of allNames) {
    if (!name || seen.has(name)) continue;
    seen.add(name);
    if (typeof isCharWechatUnlocked === 'function' && isCharWechatUnlocked(name)) {
      list.push(name);
    }
  }
  return list;
}

function renderAvatarHtml(name, sizeClass = '') {
  const url = getAvatarUrl(name);
  const bg = typeof getCharColor === 'function' ? getCharColor(name) : '#334155';
  const ch = (name || '?').slice(0, 1);
  if (url) {
    return `<div class="gh-avatar ${sizeClass}" style="background:${bg};"><img src="${esc(url)}" alt="${esc(name)}" data-img-fb-hide="1"></div>`;
  }
  return `<div class="gh-avatar ${sizeClass}" style="background:${bg};"><span>${esc(ch)}</span></div>`;
}

// -------------------- 创建新牌局 --------------------
function startDdzMatch(config) {
  clearAllGameTimers();
  const gh = ensureGhState();
  const prof = getProfileDataFromMvu();
  const playerYen = Math.max(0, Number(prof.yen) || 0);

  const isFriend = config.mode === 'friend';
  const seats = isFriend
    ? [
        { seat: 0, name: '你', isPlayer: true, isApi: false, chips: playerYen, initChips: playerYen },
        { seat: 1, name: config.friends[0], isPlayer: false, isApi: true, chips: config.chips[0], initChips: config.chips[0] },
        { seat: 2, name: config.friends[1], isPlayer: false, isApi: true, chips: config.chips[1], initChips: config.chips[1] },
      ]
    : [
        { seat: 0, name: '你', isPlayer: true, isApi: false, chips: playerYen, initChips: playerYen },
        { seat: 1, name: config.tierObj.bots[0], isPlayer: false, isApi: false, chips: config.tierObj.baseStake * 25, initChips: config.tierObj.baseStake * 25 },
        { seat: 2, name: config.tierObj.bots[1], isPlayer: false, isApi: false, chips: config.tierObj.baseStake * 25, initChips: config.tierObj.baseStake * 25 },
      ];

  gh.game = {
    token: Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    mode: config.mode,
    tier: config.tier || 'mid',
    roomTitle: isFriend ? '好友私房局' : config.tierObj.name,
    baseStake: config.baseStake,
    seats,
    phase: 'dealing',
    fullHands: [[], [], []],
    hands: [[], [], []],
    bottomCards: [],
    bottomCardIds: [],
    dealtCount: 0,
    firstBidder: 0,
    bidTurn: 0,
    bidCount: 0,
    highestBid: 0,
    highestBidder: -1,
    bids: [null, null, null],
    redealLock: false,
    landlord: -1,
    turn: 0,
    lastPlay: null,
    passCount: 0,
    tablePlays: [null, null, null],
    speeches: ['', '', ''],
    selectedIds: [],
    multiplier: 1,
    bombCount: 0,
    playCounts: [0, 0, 0],
    hintIndex: 0,
    aiBusy: false,
    aiStatus: '',
    chatLog: [],
    playLog: [],
    contextCache: null,
    settled: false,
    result: null,
    exportedToInput: false,
  };

  gh.view = 'ddz_table';
  beginRoundDeal();
}

function beginRoundDeal() {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g) return;
  clearAllGameTimers();

  const deck = shuffleDeck(createDeck());
  g.fullHands = [
    sortCards(deck.slice(0, 17)),
    sortCards(deck.slice(17, 34)),
    sortCards(deck.slice(34, 51)),
  ];
  g.hands = [[], [], []];
  g.bottomCards = sortCards(deck.slice(51, 54));
  g.bottomCardIds = [];
  g.dealtCount = 0;
  g.phase = 'dealing';
  g.firstBidder = Math.floor(Math.random() * 3);
  g.bidTurn = g.firstBidder;
  g.bidCount = 0;
  g.highestBid = 0;
  g.highestBidder = -1;
  g.bids = [null, null, null];
  g.redealLock = false;
  g.landlord = -1;
  g.lastPlay = null;
  g.passCount = 0;
  g.tablePlays = [null, null, null];
  g.speeches = ['', '', ''];
  g.selectedIds = [];
  g.multiplier = 1;
  g.bombCount = 0;
  g.playCounts = [0, 0, 0];
  g.playLog = [];
  g.aiBusy = false;
  g.aiStatus = '';
  g.settled = false;
  g.result = null;
  g.exportedToInput = false;

  const token = g.token;
  render();

  const stepDeal = () => {
    if (!gh.game || gh.game.token !== token) return;
    if (g.dealtCount < 17) {
      const idx = g.dealtCount;
      g.hands[0] = sortCards(g.fullHands[0].slice(0, idx + 1));
      g.hands[1] = sortCards(g.fullHands[1].slice(0, idx + 1));
      g.hands[2] = sortCards(g.fullHands[2].slice(0, idx + 1));
      g.dealtCount++;
      DealSFX.deal(idx);
      render();
      scheduleGameTimer(stepDeal, 55, token);
    } else {
      g.phase = 'bidding';
      g.chatLog.push({
        sender: '牌桌',
        text: `发牌完成，由 ${g.seats[g.firstBidder].name} 先叫分。`,
        isMe: false,
        kind: 'sys',
      });
      saveDdzSnapshot(g);
      render();
      advanceBidTurn();
    }
  };
  scheduleGameTimer(stepDeal, 120, token);
}

// -------------------- 叫分阶段（由脚本决定顺序与非玩家角色叫分） --------------------
function advanceBidTurn() {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'bidding' || g.redealLock) return;

  if (g.bidTurn === 0) {
    render();
    return;
  }
  const token = g.token;
  scheduleGameTimer(() => {
    const seat = g.bidTurn;
    const bid = chooseBidScript(g.hands[seat], g.highestBid, g.tier);
    applyBid(seat, bid);
  }, 550, token);
}

function applyBid(seat, bidVal) {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'bidding' || g.redealLock || g.bidTurn !== seat) return;

  const actualBid = (bidVal > g.highestBid && bidVal <= 3) ? bidVal : 0;
  g.bids[seat] = actualBid;
  g.bidCount++;
  g.speeches[seat] = actualBid > 0 ? `叫 ${actualBid} 分` : '不叫';
  if (actualBid > g.highestBid) {
    g.highestBid = actualBid;
    g.highestBidder = seat;
  }

  if (g.highestBid === 3 || g.bidCount >= 3) {
    if (g.highestBidder === -1) {
      g.redealLock = true;
      g.chatLog.push({ sender: '牌桌', text: '三家都不叫，重新洗牌发牌。', isMe: false, kind: 'sys' });
      render();
      scheduleGameTimer(() => beginRoundDeal(), 900, g.token);
      return;
    }
    finalizeLandlord(g.highestBidder, g.highestBid);
    return;
  }

  g.bidTurn = (seat + 1) % 3;
  saveDdzSnapshot(g);
  render();
  advanceBidTurn();
}

function finalizeLandlord(landlordSeat, bidScore) {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g) return;

  g.landlord = landlordSeat;
  g.multiplier = Math.max(1, bidScore);
  g.bottomCardIds = g.bottomCards.map(c => c.id);
  g.hands[landlordSeat] = sortCards([...g.hands[landlordSeat], ...g.bottomCards]);
  g.phase = 'playing';
  g.turn = landlordSeat;
  g.lastPlay = null;
  g.passCount = 0;
  g.tablePlays = [null, null, null];
  g.chatLog.push({
    sender: '牌桌',
    text: `${g.seats[landlordSeat].name} 以 ${bidScore} 分成为地主，获得底牌 [${formatCardsCompact(g.bottomCards)}]，由地主先出牌。`,
    isMe: false,
    kind: 'sys',
  });
  saveDdzSnapshot(g);
  render();
  scheduleNextPlayTurn();
}

// -------------------- 好友局 API 上下文加载（按角色单独检索人设 / MVU 状态 / 正文 / ACU 数据库） --------------------
function getPlayerDisplayName() {
  try {
    if (typeof getTavernUserIdentity === 'function') {
      const id = getTavernUserIdentity();
      if (id && id.name && String(id.name).trim()) return String(id.name).trim();
    }
    const n = String(state.statData?.主角?.姓名 || '').trim();
    if (n) return n;
  } catch {}
  return '玩家';
}

async function ensureFriendContextCache(g) {
  const members = [g.seats[1].name, g.seats[2].name];
  const floorsToRead = Math.max(1, Math.min(30, Number(state.config?.contextFloors) || 10));

  // 取最新牌桌聊天片段（与微信一致：用最新发言 + 近期聊天作为检索 queryText）
  const playerMsgs = (g.chatLog || []).filter(m => m.isMe && m.kind !== 'sys');
  const latestUserText = playerMsgs.length ? playerMsgs[playerMsgs.length - 1].text : '';
  const recentSnippet = (g.chatLog || [])
    .filter(m => m.kind !== 'sys')
    .slice(-8)
    .map(m => m.text)
    .join(' ');
  const chatSig = `${playerMsgs.length}:${latestUserText}`;

  if (g.contextCache && g.contextCache.chatSig === chatSig) {
    return g.contextCache;
  }

  let storyCtx = g.contextCache?.storyCtx || '';
  const perCharBrain = g.contextCache?.perCharBrain || {};
  let acu = g.contextCache?.acu || { text: '', codes: [] };
  let hypnosisEjsCtx = g.contextCache?.hypnosisEjsCtx || '';

  if (!storyCtx) {
    try {
      storyCtx = await getRecentStoryContext(floorsToRead, 4000);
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

  const queryText = `${members.join(' ')} ${latestUserText} ${recentSnippet}`.trim() || `${members.join(' ')} 斗地主 关系 暗示`;

  try {
    const tasks = [];
    if (!g.contextCache) {
      tasks.push(
        typeof retrieveBrainMemories === 'function'
          ? retrieveBrainMemories({
              members: [members[0]],
              queryText: `${members[0]} ${queryText}`,
              maxPersona: 6,
              maxMemories: 6,
              strictMembers: true,
            })
          : Promise.resolve({ personaCtx: '', memoryCtx: '' }),
        typeof retrieveBrainMemories === 'function'
          ? retrieveBrainMemories({
              members: [members[1]],
              queryText: `${members[1]} ${queryText}`,
              maxPersona: 6,
              maxMemories: 6,
              strictMembers: true,
            })
          : Promise.resolve({ personaCtx: '', memoryCtx: '' })
      );
    } else {
      tasks.push(Promise.resolve(perCharBrain[members[0]]), Promise.resolve(perCharBrain[members[1]]));
    }

    // 与微信一致：按最新发言 + 近期聊天 + 最近剧情片段索引 ACU 历史纪要/数据库记忆
    tasks.push(
      typeof retrieveAcuSummaries === 'function'
        ? retrieveAcuSummaries({
            members,
            queryText,
            storySnippet: String(storyCtx || '').slice(-1500),
          })
        : Promise.resolve(acu)
    );

    const [b1, b2, aRes] = await Promise.all(tasks);
    if (b1) perCharBrain[members[0]] = b1;
    if (b2) perCharBrain[members[1]] = b2;
    if (aRes) acu = aRes;
  } catch {}

  g.contextCache = { storyCtx: String(storyCtx || ''), perCharBrain, acu, hypnosisEjsCtx, chatSig };
  return g.contextCache;
}

const DEFAULT_GH_DDZ_PROMPT = [
  `你是「{{name}}」，此刻正和「{{user}}」以及「{{other}}」在现实里围坐同一张桌，面对面打斗地主。请彻底忘掉“棋牌AI播报员”，演出真人熟人凑一桌打牌边玩边聊的鲜活感：`,
  `【真人牌桌角色扮演铁律】`,
  `1. 严禁当“复读牌面解说员”：出的牌直接摆在桌面上大家都看得见，严禁说“单张X吗那我用Y顶”“出一对K压住你”“顺子走起”“我就剩三张牌了”这类死板报牌套话！`,
  `2. 三分聊牌局冷暖，七分接活人话茬：真人打牌聊的是——嫌手牌太臭、怪队友乱顶自己、看对手快跑完了急着催队友拦人、炸翻全场嘚瑟或输钱肉疼；若「{{user}}」或「{{other}}」刚在【现实牌桌聊天】或上一手台词里说了话，优先顺着对方的话茬回敬、吐槽、接梗或拉扯日常话题！`,
  `3. 自然呼吸与人设声口：称呼「{{user}}」和「{{other}}」完全按平时现实里的关系和口癖叫（别生硬喊“地主/农民”）。台词长短随情绪自然波动——过牌或冷淡时可以只回两三个字（如“啧，不要”“过”“随你”），兴起、急眼或斗嘴时再说一两句鲜活口语（3～42字），绝不每手牌都硬凑工整长句。`,
  `{{attitude}}`,
  `5. speech 只写直接说出口的现实口语，严禁带括号动作/神态描写、严禁带引号或微信表情标签。`,
].join('\n');

const GH_DDZ_JSON_GUARD = [
  `【出牌与输出格式硬性要求】`,
  `出的牌必须严格来自你当前手牌且符合斗地主规则。只输出一个纯 JSON 对象：`,
  `{"action":"play"或"pass","cards":["牌面1","牌面2"],"speech":"你的角色口语台词"}`,
  `牌面仅使用：3,4,5,6,7,8,9,10,J,Q,K,A,2,小王,大王。若不出则 action 为 "pass" 且 cards 为 []。`,
].join('\n');

function resolveGhDdzSystemPrompt({ name, user, other, attitude }) {
  const custom = state.config?.ghDdzPrompt && String(state.config.ghDdzPrompt).trim();
  const tpl = custom || DEFAULT_GH_DDZ_PROMPT;
  const body = tpl
    .replace(/\{\{name\}\}/g, name)
    .replace(/\{\{user\}\}/g, user)
    .replace(/\{\{other\}\}/g, other || '另一位牌友')
    .replace(/\{\{attitude\}\}/g, attitude);
  return `${body}\n${GH_DDZ_JSON_GUARD}`;
}

function buildFriendTurnPrompts(g, seatIdx, ctxData, retryFeedback = '') {
  const me = g.seats[seatIdx];
  const playerName = getPlayerDisplayName();
  const seatLabel = idx => (idx === 0 ? playerName : g.seats[idx].name);
  const myRole = seatIdx === g.landlord ? '地主' : '农民';
  const otherSeats = [0, 1, 2].filter(i => i !== seatIdx);
  const otherFriendSeat = otherSeats.find(i => i !== 0);
  const otherName = otherFriendSeat !== undefined ? g.seats[otherFriendSeat].name : '';
  const teammateSeat = myRole === '农民' ? otherSeats.find(i => i !== g.landlord) : -1;
  const teammateName = teammateSeat >= 0 ? seatLabel(teammateSeat) : '无（你是地主，1打2）';

  const isFree = !g.lastPlay || g.lastPlay.seat === seatIdx;
  const lastPlayDesc = isFree
    ? '轮到你自由首出（不能 pass/不出，必须出合法牌型）'
    : `桌面上一手由「${seatLabel(g.lastPlay.seat)}」（${g.lastPlay.seat === g.landlord ? '地主' : '农民'}）出了 ${COMBO_NAMES[g.lastPlay.combo.type] || g.lastPlay.combo.type}：[${formatCardsCompact(g.lastPlay.cards)}]`;

  const moneyLine = g.seats.map(s => {
    const r = s.seat === g.landlord ? '地主' : '农民';
    return `${seatLabel(s.seat)}(${r}) ¥${s.chips} / 剩${g.hands[s.seat].length}张`;
  }).join('；');

  const richState = typeof formatRichCharStateForSocial === 'function'
    ? formatRichCharStateForSocial(me.name, '牌友')
    : `- 【${me.name}】`;
  const otherRichState = otherName && typeof formatRichCharStateForSocial === 'function'
    ? formatRichCharStateForSocial(otherName, '同桌牌友')
    : '';

  const myBrain = ctxData.perCharBrain?.[me.name] || {};
  const otherBrain = otherName ? (ctxData.perCharBrain?.[otherName] || {}) : {};
  const myPersonaTxt = String(myBrain.personaCtx || myBrain.personaBlock || '').trim();
  const myMemoryTxt = String(myBrain.memoryCtx || myBrain.memoryBlock || '').trim();
  const otherPersonaBrief = String(otherBrain.personaCtx || otherBrain.personaBlock || '').trim().slice(0, 900);
  const acuTxt = String(ctxData.acu?.text || ctxData.acu?.summaryBlock || '').trim();
  const storyTxt = ctxData.storyCtx ? ctxData.storyCtx.slice(-2400) : '';

  const recentChat = g.chatLog.slice(-14).map(m => `${m.isMe ? playerName : m.sender}: ${m.text}`).join('\n') || '（刚开局，还没人闲聊）';
  const recentPlays = g.playLog.slice(-10).map(p => `${p.seat === 0 ? playerName : p.name}(${p.role}): ${p.action === 'pass' ? '不出' : p.cardsText}${p.speech ? ` 「${p.speech}」` : ''}`).join('\n') || '（刚开局）';

  const loadedTags = ['状态'];
  if (myPersonaTxt) loadedTags.push('人设');
  if (myMemoryTxt) loadedTags.push('记忆');
  if (storyTxt) loadedTags.push('正文');
  if (acuTxt) loadedTags.push('ACU纪要');

  // 读取角色真实 MVU 数值，严格区分「未催眠/低好感」与「催眠/暗示/高好感」的心理逻辑
  const charRec = typeof getCharRecord === 'function' ? (getCharRecord(me.name) || {}) : {};
  const affVal = Number(charRec.好感度) || 0;
  const hypVal = Number(charRec.催眠度) || 0;
  const depthVal = Number(charRec.催眠深度) || 0;
  const shortHintKeys = charRec.短期暗示 && typeof charRec.短期暗示 === 'object' ? Object.keys(charRec.短期暗示).filter(Boolean) : [];
  const permHintKeys = charRec.永久暗示 && typeof charRec.永久暗示 === 'object' ? Object.keys(charRec.永久暗示).filter(Boolean) : [];
  const hasHypnosisOrHint = hypVal > 0 || depthVal > 0 || shortHintKeys.length > 0 || permHintKeys.length > 0;
  const isHighAffection = affVal >= 40;

  const attitudeRule = hasHypnosisOrHint
    ? `4. 【心理与关系底色】：你当前存在生效中的催眠状态或心理暗示（催眠度 ${hypVal} / 深度 ${depthVal}），请紧扣好感度(${affVal})、最近剧情与生效暗示来打牌和接话。若高服从度或暗示驱使你偏心/顺从「${playerName}」，你可以在合法规则内悄悄喂小牌、故意压不住放水、甚至暗中坑另一位牌友「${otherName}」——被「${otherName}」质疑为什么不压时还会心虚脸红地嘴硬找借口（如牌拆不开、没算清等）。`
    : isHighAffection
      ? `4. 【心理与关系底色】：你当前未被催眠（无生效暗示），但和「${playerName}」很熟络、好感度较高（${affVal}）。按人设拿出真朋友坐一桌打牌的松弛感——该斗嘴损人就损人，赢他钱会得意逗他，看他输惨了也会嘴硬心软手下留情。`
      : `4. 【心理与关系底色】：你当前对「${playerName}」好感度仅为 ${affVal}、催眠度为 0、无任何生效暗示。请完全按普通关系或带防备心的真实性格认真算牌争胜负！如果对方在牌桌上突然自来熟、说话越界或莫名其妙命令你“放水/别压”，你必须按「${me.name}」的脾气觉得莫名其妙、冷淡挡回或直接呛回去，绝不无故顺从放水！`;

  const tacticalNotes = [];
  g.seats.forEach(s => {
    const cnt = g.hands[s.seat].length;
    if (cnt <= 3) tacticalNotes.push(`⚠️ ${seatLabel(s.seat)}(${s.seat === g.landlord ? '地主' : '农民'})只剩最后 ${cnt} 张牌报警了！`);
  });
  if (!isFree && g.lastPlay) {
    const lastIsTeammate = myRole === '农民' && g.lastPlay.seat === teammateSeat;
    tacticalNotes.push(lastIsTeammate ? `桌面上一手是你的农民队友「${seatLabel(g.lastPlay.seat)}」出的牌，若她走得顺可顺势放过（pass）或帮她顺牌。` : `桌面上一手是你的对手「${seatLabel(g.lastPlay.seat)}」出的牌。`);
  }
  const lastTalk = [...g.chatLog].reverse().find(m => m.kind !== 'sys');
  if (lastTalk) {
    tacticalNotes.push(`牌桌最新一句话是「${lastTalk.isMe ? playerName : lastTalk.sender}」刚说的：“${lastTalk.text}”（若合适可在 speech 里顺口接住话茬）。`);
  }

  const systemPrompt = resolveGhDdzSystemPrompt({
    name: me.name,
    user: playerName,
    other: otherName || '另一位牌友',
    attitude: attitudeRule,
  });

  const userParts = [
    `【你的当前状态、好感度、催眠度与生效暗示（最高优先级）】`,
    richState,
  ];

  const hypnosisEjsTxt = String(ctxData.hypnosisEjsCtx || '').trim();
  if (hypnosisEjsTxt) {
    if (!loadedTags.includes('催眠度ejs')) loadedTags.push('催眠度ejs');
    userParts.push('', '【催眠度判定参考（世界书：催眠度ejs）】', hypnosisEjsTxt);
  }
  if (myPersonaTxt) userParts.push('', `【${me.name} 的角色基础人设（若与最新剧情或当前暗示冲突，以最新剧情和当前暗示为准）】`, myPersonaTxt);
  if (myMemoryTxt) userParts.push('', `【${me.name} 的往期聊天记录与关联记忆】`, myMemoryTxt);
  if (otherName && (otherPersonaBrief || otherRichState)) {
    userParts.push('', `【同桌另一位牌友「${otherName}」的身份参考】`, [otherRichState, otherPersonaBrief].filter(Boolean).join('\n'));
  }
  if (acuTxt) userParts.push('', `【历史纪要索引 / 数据库记忆（${(ctxData.acu?.codes || []).join('、')}）】`, acuTxt);
  if (storyTxt) userParts.push('', '【近期正文上下文】', storyTxt);

  userParts.push(
    '',
    `【当前牌局】`,
    `- 底分：¥${g.baseStake} ｜ 倍数：${g.multiplier}倍（单份 ¥${g.baseStake * g.multiplier}）`,
    `- 场上：${moneyLine}`,
    `- 你的身份：${myRole} ｜ 你的队友：${teammateName}`,
    `- 你的手牌（${g.hands[seatIdx].length}张）：[${formatCardsCompact(g.hands[seatIdx])}]`,
    `- 出牌权：${lastPlayDesc}`,
    ...(tacticalNotes.length ? ['【桌面实时态势提示】', ...tacticalNotes.map(t => `- ${t}`)] : []),
    '',
    '【现实牌桌聊天（在场三人都能听到，注意优先回应刚说的话）】',
    recentChat,
    '',
    '【近期出牌记录】',
    recentPlays
  );

  if (retryFeedback) {
    userParts.push('', `【⚠️ 上一次出牌校验未通过，请重新合法出牌】`, retryFeedback);
  }

  userParts.push('', '请以角色口吻直接输出 JSON：');
  return { systemPrompt, userPrompt: userParts.join('\n'), loadedTags };
}

async function runFriendApiTurn(g, seatIdx) {
  const token = g.token;
  const me = g.seats[seatIdx];
  const isFree = !g.lastPlay || g.lastPlay.seat === seatIdx;

  // 仅允许通过副 API 生成：未配置副 API 或路由选为酒馆主 API 时直接提醒玩家，不再静默走主 API 或本地 AI
  const cfg = state.config || {};
  const hasSubApi = Boolean(String(cfg.apiBaseUrl || '').trim() && String(cfg.apiKey || '').trim() && String(cfg.model || '').trim());
  if (!hasSubApi) {
    g.aiBusy = false;
    g.aiStatus = '';
    g.apiBlocked = { seatIdx, reason: '未连接副 API：请先在「设置 → API与记忆」填写副 API 地址、Key 与模型名后再试。' };
    showGhToast('未连接副 API，请先在设置中配置副 API');
    render();
    return;
  }
  if (cfg.chatRoute === 'tavern') {
    g.aiBusy = false;
    g.aiStatus = '';
    g.apiBlocked = { seatIdx, reason: '当前聊天通道设为酒馆主 API，好友局仅支持通过副 API 生成，请在「设置 → API与记忆」切回副 API 通道。' };
    showGhToast('好友局仅支持副 API，请在设置中切换为副 API');
    render();
    return;
  }

  g.apiBlocked = null;
  g.aiBusy = true;
  g.aiStatus = `${me.name} 思考中...`;
  render();

  const ctxData = await ensureFriendContextCache(g);
  if (!ensureGhState().game || ensureGhState().game.token !== token) return;

  let retryFeedback = '';
  let lastErrMsg = '';
  let usedTags = ['状态'];
  const maxAttempts = 3;
  const t0 = Date.now();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (!ensureGhState().game || ensureGhState().game.token !== token) return;
    if (attempt > 1) {
      g.aiStatus = `${me.name} 重新看牌中...`;
      render();
    }

    try {
      const { systemPrompt, userPrompt, loadedTags } = buildFriendTurnPrompts(g, seatIdx, ctxData, retryFeedback);
      usedTags = loadedTags;
      const raw = await callSubApi(systemPrompt, userPrompt, null, true, 'chat');
      if (!ensureGhState().game || ensureGhState().game.token !== token) return;

      const parsed = (raw && typeof raw === 'object' && raw.__toolArgs)
        ? raw.__toolArgs
        : tryParseJsonSafe(typeof raw === 'string' ? raw : '');

      if (!parsed || typeof parsed !== 'object') {
        retryFeedback = '返回格式不是合法 JSON，请只输出 {"action":"play"|"pass","cards":[...],"speech":"..."}。';
        lastErrMsg = '返回非JSON格式';
        continue;
      }

      const act = String(parsed.action || '').trim().toLowerCase();
      const speech = String(parsed.speech || '').trim().slice(0, 72);

      if (act === 'pass' || act === '不出' || act === '要不起') {
        if (isFree) {
          retryFeedback = '当前是你自由首出，不允许不出（pass），请从手牌中选出合法牌型打出。';
          lastErrMsg = '首出不允许pass';
          continue;
        }
        g.aiBusy = false;
        g.aiStatus = '';
        g.apiBlocked = null;
        g.lastApiMeta = { seatName: me.name, mode: 'api', ms: Date.now() - t0, tags: usedTags, attempt };
        executePass(seatIdx, speech || '过。');
        return;
      }

      if (act === 'play' || act === '出牌' || Array.isArray(parsed.cards)) {
        const matched = matchTokensToHand(parsed.cards, g.hands[seatIdx]);
        if (!matched.ok) {
          retryFeedback = `${matched.error}。你当前手牌为：[${formatCardsCompact(g.hands[seatIdx])}]。`;
          lastErrMsg = matched.error;
          continue;
        }
        const combo = analyzeHand(matched.cards, isFree ? null : g.lastPlay?.combo?.type);
        if (!combo) {
          retryFeedback = `你选的牌 [${formatCardsCompact(matched.cards)}] 不是合法的斗地主牌型，请重新选择。`;
          lastErrMsg = '非法牌型';
          continue;
        }
        if (!isFree && !canBeat(matched.cards, g.lastPlay)) {
          retryFeedback = `你出的 ${COMBO_NAMES[combo.type] || combo.type} [${formatCardsCompact(matched.cards)}] 压不过上家的 [${formatCardsCompact(g.lastPlay.cards)}]，请出更大的同牌型、炸弹/王炸，或选择 action:"pass"。`;
          lastErrMsg = '牌型压不过上家';
          continue;
        }
        g.aiBusy = false;
        g.aiStatus = '';
        g.apiBlocked = null;
        g.lastApiMeta = { seatName: me.name, mode: 'api', ms: Date.now() - t0, tags: usedTags, attempt };
        executePlay(seatIdx, matched.cards, combo, speech);
        return;
      }

      retryFeedback = 'action 必须是 "play" 或 "pass"。';
      lastErrMsg = '缺少action字段';
    } catch (err) {
      lastErrMsg = String(err?.message || err || '请求失败').slice(0, 80);
      break;
    }
  }

  if (!ensureGhState().game || ensureGhState().game.token !== token) return;
  g.aiBusy = false;
  g.aiStatus = '';
  g.apiBlocked = { seatIdx, reason: `${me.name} 副 API 生成失败：${lastErrMsg || '未返回有效出牌'}` };
  showGhToast(`副 API 调用失败：${lastErrMsg || '请检查副 API 配置'}`);
  render();
}

// -------------------- 统一出牌 / 不出 / 回合推进 --------------------
function scheduleNextPlayTurn() {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing') return;

  const seat = g.turn;
  if (seat === 0) {
    g.hintIndex = 0;
    render();
    return;
  }

  const token = g.token;
  if (g.mode === 'friend' && g.seats[seat].isApi) {
    scheduleGameTimer(() => runFriendApiTurn(g, seat), 350, token);
  } else {
    scheduleGameTimer(() => {
      const move = chooseBotPlay(g, seat, g.tier);
      if (move) {
        const line = move.combo.type === 'ROCKET' ? '王炸！'
          : move.combo.type === 'BOMB' ? '炸弹！'
          : '';
        executePlay(seat, move.cards, move.combo, line);
      } else {
        executePass(seat, '不要');
      }
    }, 650, token);
  }
}

function executePlay(seatIdx, cards, combo, speech = '') {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing' || g.turn !== seatIdx) return;

  const idSet = new Set(cards.map(c => c.id));
  g.hands[seatIdx] = g.hands[seatIdx].filter(c => !idSet.has(c.id));
  if (seatIdx === 0) g.selectedIds = [];

  g.lastPlay = { seat: seatIdx, cards: sortCards(cards), combo };
  g.passCount = 0;
  g.tablePlays[seatIdx] = { type: 'play', cards: sortCards(cards), combo };
  g.playCounts[seatIdx]++;

  if (combo.type === 'BOMB' || combo.type === 'ROCKET') {
    g.bombCount++;
    g.multiplier *= 2;
  }

  const role = seatIdx === g.landlord ? '地主' : '农民';
  const cardsText = `${COMBO_NAMES[combo.type] || combo.type} [${formatCardsCompact(cards)}]`;
  g.speeches[seatIdx] = speech || cardsText;

  g.playLog.push({
    seat: seatIdx,
    name: g.seats[seatIdx].name,
    role,
    action: 'play',
    cardsText,
    speech: speech || '',
  });
  if (speech && g.mode === 'friend') {
    g.chatLog.push({
      sender: g.seats[seatIdx].name,
      text: speech,
      isMe: seatIdx === 0,
      kind: 'talk',
    });
  }

  if (g.hands[seatIdx].length === 0) {
    finishMatch(seatIdx);
    return;
  }

  g.turn = (seatIdx + 1) % 3;
  saveDdzSnapshot(g);
  render();
  scheduleNextPlayTurn();
}

function executePass(seatIdx, speech = '不要') {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing' || g.turn !== seatIdx) return;
  if (!g.lastPlay || g.lastPlay.seat === seatIdx) return;

  g.tablePlays[seatIdx] = { type: 'pass' };
  g.passCount++;
  g.speeches[seatIdx] = speech || '不要';

  const role = seatIdx === g.landlord ? '地主' : '农民';
  g.playLog.push({
    seat: seatIdx,
    name: g.seats[seatIdx].name,
    role,
    action: 'pass',
    cardsText: '不出',
    speech: speech || '',
  });
  if (speech && g.mode === 'friend' && speech !== '不要' && speech !== '过。') {
    g.chatLog.push({
      sender: g.seats[seatIdx].name,
      text: speech,
      isMe: seatIdx === 0,
      kind: 'talk',
    });
  }

  if (g.passCount >= 2) {
    g.lastPlay = null;
    g.passCount = 0;
    g.tablePlays = [null, null, null];
  }

  g.turn = (seatIdx + 1) % 3;
  if (seatIdx === 0) g.selectedIds = [];
  saveDdzSnapshot(g);
  render();
  scheduleNextPlayTurn();
}

// -------------------- 结算 & MVU 金钱同步 & 写入酒馆输入框 --------------------
function finishMatch(winnerSeat) {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.settled) return;
  clearAllGameTimers();

  g.phase = 'ended';
  g.settled = true;

  const landlordWin = winnerSeat === g.landlord;
  const farmerSeats = [0, 1, 2].filter(i => i !== g.landlord);
  let springTag = '';
  if (landlordWin && g.playCounts[farmerSeats[0]] === 0 && g.playCounts[farmerSeats[1]] === 0) {
    g.multiplier *= 2;
    springTag = '春天 ×2';
  } else if (!landlordWin && g.playCounts[g.landlord] <= 1) {
    g.multiplier *= 2;
    springTag = '反春 ×2';
  }

  const unit = g.baseStake * g.multiplier;
  const deltas = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    if (i === g.landlord) {
      deltas[i] = landlordWin ? unit * 2 : -unit * 2;
    } else {
      deltas[i] = landlordWin ? -unit : unit;
    }
    g.seats[i].chips = Math.max(0, g.seats[i].chips + deltas[i]);
  }

  g.result = {
    winnerSeat,
    landlordWin,
    springTag,
    unit,
    deltas,
    winnerText: landlordWin
      ? `地主「${g.seats[g.landlord].name}」获胜`
      : `农民「${g.seats[farmerSeats[0]].name}」与「${g.seats[farmerSeats[1]].name}」获胜`,
  };

  const playerDelta = deltas[0];
  if (playerDelta !== 0 && typeof mutateMvuPlayer === 'function') {
    mutateMvuPlayer(player => {
      const cur = Number(player.金钱) || 0;
      player.金钱 = Math.max(0, cur + playerDelta);
    }).catch(() => {});
  }

  g.chatLog.push({
    sender: '牌桌',
    text: `对局结束！${g.result.winnerText}（底分 ¥${g.baseStake} × ${g.multiplier}倍${springTag ? ' · ' + springTag : ''}）。`,
    isMe: false,
    kind: 'sys',
  });

  clearDdzSave(true);
  render();
}

function resumeDdzLoop(g) {
  if (!g || g.phase === 'ended' || g.settled) return;
  clearAllGameTimers();
  g.token = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  g.aiBusy = false;
  g.aiStatus = '';
  g.redealLock = false;
  g.apiBlocked = null;
  if (g.phase === 'dealing') {
    if (Array.isArray(g.fullHands) && g.fullHands[0]?.length === 17) {
      g.hands = [g.fullHands[0].slice(), g.fullHands[1].slice(), g.fullHands[2].slice()];
      g.dealtCount = 17;
      g.phase = 'bidding';
    } else {
      beginRoundDeal();
      return;
    }
  }
  saveDdzSnapshot(g);
  render();
  if (g.phase === 'bidding') {
    advanceBidTurn();
  } else if (g.phase === 'playing') {
    scheduleNextPlayTurn();
  }
}

function resumeSavedDdz() {
  const gh = ensureGhState();
  const saved = getSavedDdz();
  if (!saved || !saved.game) {
    showGhToast('没有可继续的斗地主存档');
    return false;
  }
  clearAllGameTimers();
  let restored = null;
  try {
    restored = JSON.parse(JSON.stringify(saved.game));
  } catch {
    showGhToast('存档读取失败，请重新开局');
    clearDdzSave(true);
    return false;
  }
  gh.game = restored;
  gh.view = 'ddz_table';
  gh._pausedDdz = false;
  resumeDdzLoop(gh.game);
  showGhToast('已恢复未完的斗地主牌局');
  return true;
}

function buildMatchReportText(g) {
  if (!g || !g.result) return '';
  const r = g.result;
  const lines = [
    `【斗地主对局记录 · ${g.roomTitle}】`,
    `牌桌成员：${g.seats.map(s => `${s.name}（${s.seat === g.landlord ? '地主' : '农民'}）`).join('、')}`,
    `底分：¥${g.baseStake} ｜ 总倍数：${g.multiplier}倍${r.springTag ? `（${r.springTag}）` : ''} ｜ 炸弹数：${g.bombCount}`,
    `胜负结果：${r.winnerText}`,
    ``,
    `【本局盈亏结算】`,
    ...g.seats.map(s => {
      const d = r.deltas[s.seat];
      const sign = d >= 0 ? `赚了 ¥${d}` : `亏了 ¥${Math.abs(d)}`;
      return `- ${s.name}（${s.seat === g.landlord ? '地主' : '农民'}）：${sign}（剩余 ¥${s.chips}）`;
    }),
    ``,
    `【牌桌现实聊天记录】`,
    ...(g.chatLog.filter(m => m.kind !== 'sys').length
      ? g.chatLog.filter(m => m.kind !== 'sys').map(m => `- ${m.sender}：${m.text}`)
      : ['- （本局未产生额外闲聊）']),
    ``,
    `【本局出牌全过程】`,
    ...g.playLog.map((p, idx) => `${idx + 1}. ${p.name}(${p.role})：${p.action === 'pass' ? '不出' : p.cardsText}${p.speech ? ` ——「${p.speech}」` : ''}`),
  ];
  return lines.join('\n');
}

// -------------------- 玩家交互操作 --------------------
function toggleSelectCard(cardId) {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing') return;
  const idx = g.selectedIds.indexOf(cardId);
  if (idx >= 0) g.selectedIds.splice(idx, 1);
  else g.selectedIds.push(cardId);
  render();
}

function playerPlaySelected() {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing' || g.turn !== 0) return;
  const idSet = new Set(g.selectedIds);
  const cards = g.hands[0].filter(c => idSet.has(c.id));
  if (!cards.length) {
    showGhToast('请先点选要出的牌');
    return;
  }
  const isFree = !g.lastPlay || g.lastPlay.seat === 0;
  const combo = analyzeHand(cards, isFree ? null : g.lastPlay?.combo?.type);
  if (!combo) {
    showGhToast('所选牌型不合法');
    return;
  }
  if (!isFree && !canBeat(cards, g.lastPlay)) {
    showGhToast('压不过上家的牌');
    return;
  }
  executePlay(0, cards, combo, '');
}

function playerHint() {
  const gh = ensureGhState();
  const g = gh.game;
  if (!g || g.phase !== 'playing' || g.turn !== 0) return;
  const isFree = !g.lastPlay || g.lastPlay.seat === 0;
  const moves = generateLegalMoves(g.hands[0], isFree ? null : g.lastPlay);
  if (!moves.length) {
    showGhToast('没有能压过上家的牌，请点「不出」');
    return;
  }
  const pick = moves[g.hintIndex % moves.length];
  g.hintIndex++;
  g.selectedIds = pick.cards.map(c => c.id);
  render();
}

function sendTableChat() {
  const gh = ensureGhState();
  const g = gh.game;
  const text = String(gh.chatDraft || '').trim();
  if (!g || !text) return;
  g.chatLog.push({ sender: '你', text, isMe: true, kind: 'talk' });
  g.speeches[0] = text;
  gh.chatDraft = '';
  saveDdzSnapshot(g);
  render();
  const listEl = $id('st-gh-chat-list');
  if (listEl) listEl.scrollTop = listEl.scrollHeight;
}

// -------------------- 视图渲染 --------------------
function renderPromptModal(gh) {
  if (!gh.promptModalOpen) return '';
  const cfg = state.config || {};
  const curPrompt = (cfg.ghDdzPrompt && String(cfg.ghDdzPrompt).trim()) ? String(cfg.ghDdzPrompt) : DEFAULT_GH_DDZ_PROMPT;
  return `
    <div class="gh-modal-wrap">
      <div class="gh-modal-backdrop" data-gh-close-prompt="1"></div>
      <div class="gh-modal-sheet">
        <div class="gh-modal-head">
          <div class="gh-modal-title">⚙ 好友局出牌提示词</div>
          <button type="button" class="gh-modal-close" data-gh-close-prompt="1">×</button>
        </div>
        <div class="gh-modal-body">
          <div class="gh-prompt-hint">
            修改后实时自动保存。支持占位符：<strong>{{name}}</strong>（当前出牌角色）、<strong>{{user}}</strong>（你的名字）、<strong>{{other}}</strong>（另一位同桌角色）、<strong>{{attitude}}</strong>（根据好感/催眠/暗示自动生成的态度规则）。<br>系统会在末尾自动追加 JSON 出牌格式约束，自定义内容不会破坏出牌解析。
          </div>
          <div class="gh-prompt-bar">
            <span class="gh-prompt-lbl">好友私房局系统提示词</span>
            <button type="button" class="gh-prompt-reset" data-gh-reset-prompt="1">恢复默认</button>
          </div>
          <textarea id="st-gh-ddz-prompt" class="gh-prompt-ta">${esc(curPrompt)}</textarea>
          <div class="gh-modal-foot">
            <button type="button" class="gh-btn primary sm" data-gh-close-prompt="1">完成</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderGameHall() {
  const gh = ensureGhState();
  const prof = getProfileDataFromMvu();
  const yen = Math.max(0, Number(prof.yen) || 0);
  const toastHtml = `<div id="st-gh-toast-slot" style="display:contents;">${gh.toast ? `<div class="gh-toast">${esc(gh.toast)}</div>` : ''}</div>`;
  const modalHtml = renderPromptModal(gh);

  if (gh.view === 'yk_lobby' || gh.view === 'yk_table') {
    if (!ykModule) {
      if (!ykLoadError) ensureYakyukenModule();
      const bodyHtml = ykLoadError
        ? `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;padding:20px;text-align:center;"><div style="color:#fca5a5;font-size:14px;font-weight:700;">加载野球拳模块失败（${esc(ykLoadError)}）</div><div style="color:#94a3b8;font-size:12px;">请确认 apps/yakyuken.js 已同步并刷新重试</div><button type="button" class="gh-btn primary sm" data-gh-open-yk="1">重新加载</button></div>`
        : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:13px;">正在加载野球拳舞台...</div>`;
      return `
        <div class="gh-app">
          <div class="gh-topbar">
            <button type="button" class="gh-back-btn" data-gh-nav="hall" title="返回游艺厅">${ICONS.back || '‹'}</button>
            <div class="gh-top-title">野球拳 · 猜拳脱衣</div>
            ${renderFsBtnHtml()}
          </div>
          <div class="gh-scroll">${bodyHtml}</div>
        </div>${toastHtml}
      `;
    }
    const ykHtml = gh.view === 'yk_table' ? ykModule.renderYkTable() : ykModule.renderYkLobby();
    return `${ykHtml}${toastHtml}`;
  }

  if (gh.view === 'ww_lobby' || gh.view === 'ww_table') {
    if (!wwModule) {
      if (!wwLoadError) ensureWerewolfModule();
      const bodyHtml = wwLoadError
        ? `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;padding:20px;text-align:center;"><div style="color:#fca5a5;font-size:14px;font-weight:700;">加载狼人杀模块失败（${esc(wwLoadError)}）</div><div style="color:#94a3b8;font-size:12px;">请确认 apps/werewolf.js 已同步并刷新重试</div><button type="button" class="gh-btn primary sm" data-gh-open-ww="1">重新加载</button></div>`
        : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:13px;">正在加载狼人杀牌桌...</div>`;
      return `
        <div class="gh-app">
          <div class="gh-topbar">
            <button type="button" class="gh-back-btn" data-gh-nav="home" title="返回游艺厅">${ICONS.back || '‹'}</button>
            <div class="gh-top-title">狼人杀 · 好友现实局</div>
            ${renderFsBtnHtml()}
          </div>
          <div class="gh-scroll">${bodyHtml}</div>
        </div>${toastHtml}
      `;
    }
    const wwHtml = gh.view === 'ww_table' ? wwModule.renderWwTable() : wwModule.renderWwLobby();
    return `${wwHtml}${toastHtml}`;
  }

  if (gh.view === 'ddz_table' && gh.game) {
    return `${renderDdzTable(gh, yen)}${modalHtml}${toastHtml}`;
  }
  if (gh.view === 'ddz_lobby') {
    return `${renderDdzLobby(gh, yen)}${modalHtml}${toastHtml}`;
  }
  return `${renderHallHome(gh, yen)}${modalHtml}${toastHtml}`;
}

function renderFsBtnHtml() {
  const isFs = Boolean(state.gamehallFullscreen);
  return `<button type="button" class="gh-fs-btn" data-gh-toggle-fs="1" title="${isFs ? '退出全屏' : '全屏放大'}">${isFs ? '⤡ 退出' : '⤢ 全屏'}</button>`;
}

function renderDdzSaveBanner(saved, compact = false) {
  if (!saved || !saved.game) return '';
  const phaseLabel = saved.phase === 'bidding' ? '叫分阶段' : '出牌进行中';
  const summary = (saved.seatsSummary || [])
    .map(s => `${s.name}${s.isLandlord ? '(地主)' : ''}·${s.cards}张`)
    .join(' / ');
  const timeStr = formatSaveTime(saved.savedAt);
  return `
    <div class="gh-save-card ddz ${compact ? 'compact' : ''}">
      <div class="gh-save-head">
        <span class="gh-save-badge">💾 斗地主未完存档</span>
        <span class="gh-save-time">${esc(timeStr)}</span>
      </div>
      <div class="gh-save-title">${esc(saved.roomTitle || '斗地主')} · 底 ¥${saved.baseStake} × ${saved.multiplier}倍（${phaseLabel}）</div>
      ${summary ? `<div class="gh-save-sub">${esc(summary)}</div>` : ''}
      <div class="gh-save-actions">
        <button type="button" class="gh-btn primary sm" data-gh-resume-ddz="1">▶ 继续牌局</button>
        <button type="button" class="gh-btn ghost sm" data-gh-drop-ddz="1">🗑 放弃存档</button>
      </div>
    </div>
  `;
}

function renderWwSaveBannerHome(saved) {
  if (!saved || !saved.game) return '';
  const g = saved.game;
  const aliveCnt = Array.isArray(g.players) ? g.players.filter(p => p.alive).length : 0;
  const timeStr = formatSaveTime(saved.savedAt);
  return `
    <div class="gh-save-card ww compact">
      <div class="gh-save-head">
        <span class="gh-save-badge ww">💾 狼人杀未完存档</span>
        <span class="gh-save-time">${esc(timeStr)}</span>
      </div>
      <div class="gh-save-title">${esc(g.title || '狼人杀')} · 第 ${g.day || 1} 天（${esc(g.phaseHeader?.title || '进行中')}）</div>
      <div class="gh-save-sub">存活 ${aliveCnt}/${g.size || 0} 人 · 随时无缝续盘</div>
      <div class="gh-save-actions">
        <button type="button" class="gh-btn primary sm" data-gh-resume-ww="1">▶ 继续对局</button>
        <button type="button" class="gh-btn ghost sm" data-gh-drop-ww="1">🗑 放弃存档</button>
      </div>
    </div>
  `;
}

function renderYkSaveBannerHome(saved) {
  if (!saved || !saved.game) return '';
  const timeStr = formatSaveTime(saved.savedAt);
  return `
    <div class="gh-save-card yk compact">
      <div class="gh-save-head">
        <span class="gh-save-badge yk">💾 野球拳未完存档</span>
        <span class="gh-save-time">${esc(timeStr)}</span>
      </div>
      <div class="gh-save-title">${esc(saved.charName || '野球拳')} · 第 ${(Number(saved.stage) || 0) + 1}/5 档（第 ${saved.round || 0} 回）</div>
      <div class="gh-save-sub">${saved.mode === 'api' ? '副API催眠联动' : '脚本随机模式'} · 随时继续猜拳</div>
      <div class="gh-save-actions">
        <button type="button" class="gh-btn primary sm" data-gh-resume-yk="1">▶ 继续对局</button>
        <button type="button" class="gh-btn ghost sm" data-gh-drop-yk="1">🗑 放弃存档</button>
      </div>
    </div>
  `;
}

function renderHallHome(gh, yen) {
  const savedDdz = getSavedDdz();
  const savedWw = getSavedWw();
  const savedYk = getSavedYk();
  const hasAnySave = Boolean(savedDdz || savedWw || savedYk);
  return `
    <div class="gh-app">
      <div class="gh-topbar">
        <button type="button" class="gh-back-btn" data-open-app="home" title="返回桌面">${ICONS.back || '‹'}</button>
        <div class="gh-top-title">小游戏大厅</div>
        <div class="gh-money-pill">¥${yen.toLocaleString()}</div>
        ${renderFsBtnHtml()}
      </div>
      <div class="gh-scroll">
        <div class="gh-hero">
          <div class="gh-hero-badge">ARCADE &amp; CARD HALL</div>
          <div class="gh-hero-title">樱川游艺厅</div>
          <div class="gh-hero-sub">既能去小牌坊打人机挣钱，也能喊上微信好友现实组局（牌局进度自动云端存档）</div>
        </div>

        ${hasAnySave ? `
          <div class="gh-section-label">未完成的牌局存档</div>
          ${renderDdzSaveBanner(savedDdz, true)}
          ${renderWwSaveBannerHome(savedWw)}
          ${renderYkSaveBannerHome(savedYk)}
        ` : ''}

        <div class="gh-section-label">棋牌与桌游入口</div>
        <div class="gh-game-card featured" data-gh-open-ddz="1">
          <div class="gh-game-icon ddz">♠</div>
          <div class="gh-game-info">
            <div class="gh-game-name">斗地主 <span class="gh-tag live">${savedDdz ? '有存档' : '已上线'}</span></div>
            <div class="gh-game-desc">小牌坊人机挣钱（低/中/高级场） · 微信好友现实私房局（副API接入人设与暗示）</div>
          </div>
          <div class="gh-game-go">进入 ›</div>
        </div>
        <div class="gh-game-card featured ww-entry" data-gh-open-ww="1" style="margin-top:10px;">
          <div class="gh-game-icon ww">🐺</div>
          <div class="gh-game-info">
            <div class="gh-game-name">狼人杀 <span class="gh-tag live">${savedWw ? '有存档' : '仅好友'}</span></div>
            <div class="gh-game-desc">5/6/7/8/9人屠边局 · 微信好友现实面杀（副API驱动、3D翻牌、技能特效、战报写入）</div>
          </div>
          <div class="gh-game-go">进入 ›</div>
        </div>
        <div class="gh-game-card featured yk-entry" data-gh-open-yk="1" style="margin-top:10px;">
          <div class="gh-game-icon yk">✊</div>
          <div class="gh-game-info">
            <div class="gh-game-name">野球拳 <span class="gh-tag live">${savedYk ? '有存档' : '双模式'}</span></div>
            <div class="gh-game-desc">7位人气女主（含雪织雪铃）五档脱衣猜拳 · 脚本随机/副API催眠暗示联动 · 部位特写、25张全图鉴与战后福利CG</div>
          </div>
          <div class="gh-game-go">进入 ›</div>
        </div>
      </div>
    </div>
  `;
}

function renderDdzLobby(gh, yen) {
  const isBot = gh.lobbyTab !== 'friend';
  const unlockedFriends = getUnlockedWechatFriends();

  gh.selectedFriends = (gh.selectedFriends || []).filter(n => unlockedFriends.includes(n)).slice(0, 2);

  let bodyHtml = '';
  if (isBot) {
    bodyHtml = `
      <div class="gh-tip-bar">人机对局胜负将直接同步至你的个人钱包（MVU 金钱），档位越高人机越聪明。</div>
      <div class="gh-tier-list">
        ${BOT_TIERS.map(t => `
          <div class="gh-tier-card ${t.id}">
            <div class="gh-tier-head">
              <div class="gh-tier-name">${esc(t.name)}</div>
              <span class="gh-tier-badge">${esc(t.badge)}</span>
            </div>
            <div class="gh-tier-desc">${esc(t.aiDesc)}</div>
            <div class="gh-tier-foot">
              <span class="gh-tier-stake">底分 ¥${t.baseStake}</span>
              <button type="button" class="gh-btn primary" data-gh-start-bot="${t.id}">开始打牌</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    const canStart = gh.selectedFriends.length === 2;
    bodyHtml = `
      <div class="gh-tip-bar">仅可邀请<strong>微信已添加</strong>的好友现实约局。对局中角色会根据人设、好感度、催眠度、生效暗示与正文独立决策出牌并实时聊天。</div>

      <div class="gh-card-box">
        <div class="gh-field-row">
          <label class="gh-field-lbl">牌桌底分（¥）</label>
          <input type="number" id="st-gh-base-stake" class="gh-num-input" min="10" step="50" value="${Number(gh.friendBaseStake) || 200}">
        </div>
        <div class="gh-field-divider"></div>
        <div class="gh-field-row">
          <span class="gh-field-lbl">好友出牌与台词提示词</span>
          <button type="button" class="gh-prompt-trigger" data-gh-open-prompt="1">⚙ 自定义提示词</button>
        </div>
      </div>

      <div class="gh-section-label">选择 2 位微信好友入座（已选 ${gh.selectedFriends.length}/2）</div>
      ${unlockedFriends.length === 0 ? `
        <div class="gh-empty">当前还没有已加微信的角色，请先在剧情或微信中添加好友后再约局。</div>
      ` : `
        <div class="gh-friend-grid">
          ${unlockedFriends.map(name => {
            const picked = gh.selectedFriends.includes(name);
            const chips = Number(gh.friendChipsMap[name]) || 5000;
            return `
              <div class="gh-friend-item ${picked ? 'selected' : ''}">
                <button type="button" class="gh-friend-pick" data-gh-toggle-friend="${esc(name)}">
                  ${renderAvatarHtml(name, 'sm')}
                  <div class="gh-friend-meta">
                    <div class="gh-friend-name">${esc(name)}</div>
                    <div class="gh-friend-sub">${picked ? '已入座' : '点击邀请'}</div>
                  </div>
                  <span class="gh-check">${picked ? '✓' : '+'}</span>
                </button>
                ${picked ? `
                  <div class="gh-chip-row">
                    <span>Ta 的本金 ¥</span>
                    <input type="number" class="gh-num-input sm" data-gh-friend-chips="${esc(name)}" min="100" step="500" value="${chips}">
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}

      <button type="button" class="gh-btn primary full" data-gh-start-friend="1" ${canStart ? '' : 'disabled'}>
        ${canStart ? `邀请 ${esc(gh.selectedFriends[0])} & ${esc(gh.selectedFriends[1])} 开局` : '请先选择 2 位微信好友'}
      </button>
    `;
  }

  const savedDdz = getSavedDdz();

  return `
    <div class="gh-app">
      <div class="gh-topbar">
        <button type="button" class="gh-back-btn" data-gh-nav="hall">${ICONS.back || '‹'}</button>
        <div class="gh-top-title">斗地主</div>
        <div class="gh-money-pill">¥${yen.toLocaleString()}</div>
        ${renderFsBtnHtml()}
      </div>
      <div class="gh-tabs">
        <button type="button" class="gh-tab ${isBot ? 'active' : ''}" data-gh-lobby-tab="bot">小牌坊 · 人机挣钱</button>
        <button type="button" class="gh-tab ${!isBot ? 'active' : ''}" data-gh-lobby-tab="friend">微信好友 · 现实约局</button>
      </div>
      <div class="gh-scroll">
        ${renderDdzSaveBanner(savedDdz)}
        ${bodyHtml}
      </div>
    </div>
  `;
}

function renderMiniCard(c, extraCls = '') {
  const redCls = c.red ? 'red' : '';
  const jokerCls = c.isJoker ? 'joker' : '';
  return `<span class="gh-mcard ${redCls} ${jokerCls} ${extraCls}">${c.isJoker ? esc(c.t) : `${esc(c.s)}${esc(c.t)}`}</span>`;
}

function renderOppBox(g, seatIdx) {
  const s = g.seats[seatIdx];
  const isTurn = (g.phase === 'playing' && g.turn === seatIdx) || (g.phase === 'bidding' && g.bidTurn === seatIdx);
  const role = g.landlord === -1 ? '' : (g.landlord === seatIdx ? '地主' : '农民');
  const played = g.tablePlays[seatIdx];
  const speech = g.speeches[seatIdx];

  let playedHtml = '';
  if (played && played.type === 'pass') {
    playedHtml = `<div class="gh-played-pass">不出</div>`;
  } else if (played && played.type === 'play') {
    playedHtml = `<div class="gh-played-cards">${played.cards.map(c => renderMiniCard(c)).join('')}</div>`;
  } else if (g.phase === 'bidding' && g.bids[seatIdx] !== null) {
    playedHtml = `<div class="gh-played-pass">${g.bids[seatIdx] > 0 ? `叫 ${g.bids[seatIdx]} 分` : '不叫'}</div>`;
  }

  return `
    <div class="gh-opp ${isTurn ? 'active-turn' : ''}">
      <div class="gh-opp-head">
        ${renderAvatarHtml(s.name, 'xs')}
        <div class="gh-opp-info">
          <div class="gh-opp-name">${esc(s.name)}${role ? `<span class="gh-role-tag ${role === '地主' ? 'll' : 'fm'}">${role}</span>` : ''}</div>
          <div class="gh-opp-sub">¥${s.chips} · 剩 <b>${g.hands[seatIdx].length}</b> 张</div>
        </div>
      </div>
      ${speech ? `<div class="gh-bubble">${esc(speech)}</div>` : ''}
      <div class="gh-opp-desk">${playedHtml}</div>
    </div>
  `;
}

function renderDdzTable(gh) {
  const g = gh.game;
  const bottomShown = g.landlord !== -1;
  const myRole = g.landlord === -1 ? '' : (g.landlord === 0 ? '地主' : '农民');
  const isMyBid = g.phase === 'bidding' && g.bidTurn === 0 && !g.redealLock;
  const isMyPlay = g.phase === 'playing' && g.turn === 0;
  const isFree = !g.lastPlay || g.lastPlay.seat === 0;

  let statusText = '';
  if (g.phase === 'dealing') statusText = `发牌中 (${g.dealtCount}/17)...`;
  else if (g.phase === 'bidding') statusText = g.redealLock ? '无人叫分，重新发牌...' : `叫分阶段：轮到 ${g.seats[g.bidTurn].name}`;
  else if (g.phase === 'playing') statusText = g.aiBusy && g.aiStatus ? g.aiStatus : `轮到 ${g.seats[g.turn].name} 出牌`;
  else if (g.phase === 'ended' && g.result) statusText = g.result.winnerText;

  let myDeskHtml = '';
  if (g.tablePlays[0]?.type === 'pass') {
    myDeskHtml = `<div class="gh-played-pass">你选择了不出</div>`;
  } else if (g.tablePlays[0]?.type === 'play') {
    myDeskHtml = `<div class="gh-played-cards center">${g.tablePlays[0].cards.map(c => renderMiniCard(c)).join('')}</div>`;
  }

  let endPanelHtml = '';
  if (g.phase === 'ended' && g.result) {
    const r = g.result;
    endPanelHtml = `
      <div class="gh-end-card">
        <div class="gh-end-title">${esc(r.winnerText)}</div>
        <div class="gh-end-meta">底分 ¥${g.baseStake} × ${g.multiplier}倍${r.springTag ? ` · ${r.springTag}` : ''}</div>
        <div class="gh-end-rows">
          ${g.seats.map(s => {
            const d = r.deltas[s.seat];
            return `
              <div class="gh-end-row">
                <span>${esc(s.name)}（${s.seat === g.landlord ? '地主' : '农民'}）</span>
                <span class="${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? `+¥${d}` : `-¥${Math.abs(d)}`}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="gh-end-actions">
          <button type="button" class="gh-btn accent" data-gh-export-input="1">
            ${g.exportedToInput ? '已写入输入框（可再次追加）' : '将本局聊天/出牌/盈亏写入输入框'}
          </button>
          <div class="gh-end-btn-row">
            <button type="button" class="gh-btn primary" data-gh-rematch="1">再来一局</button>
            <button type="button" class="gh-btn ghost" data-gh-exit-table="1">返回大厅</button>
          </div>
        </div>
      </div>
    `;
  }

  const isFriendMode = g.mode === 'friend';

  let chatColHtml = '';
  if (isFriendMode) {
    const chatVisibleLogs = g.chatLog.slice(-24);
    const showChatBody = gh.chatExpanded || Boolean(state.gamehallFullscreen);
    chatColHtml = `
      <div class="gh-chat-col">
        <div class="gh-chat-box ${showChatBody ? '' : 'collapsed'}">
          <div class="gh-chat-head" data-gh-toggle-chat="1">
            <span>牌桌聊天（现实面对面 · 全员可见）</span>
            <span class="gh-chat-toggle">${gh.chatExpanded ? '收起 ▾' : '展开 ▴'}</span>
          </div>
          ${showChatBody ? `
            <div class="gh-chat-list" id="st-gh-chat-list">
              ${chatVisibleLogs.map(m => `
                <div class="gh-chat-line ${m.kind === 'sys' ? 'sys' : m.isMe ? 'me' : ''}">
                  ${m.kind === 'sys' ? esc(m.text) : `<b>${esc(m.sender)}：</b>${esc(m.text)}`}
                </div>
              `).join('')}
            </div>
            <div class="gh-chat-input-row">
              <input type="text" id="st-gh-chat-input" class="gh-chat-input" placeholder="在牌桌上说句话..." value="${esc(gh.chatDraft || '')}">
              <button type="button" class="gh-chat-send" data-gh-send-chat="1">说</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  let actionBarHtml = '';
  if (isMyBid) {
    actionBarHtml = `
      <div class="gh-act-bar">
        <button type="button" class="gh-btn ghost sm" data-gh-bid="0">不叫</button>
        <button type="button" class="gh-btn primary sm" data-gh-bid="1" ${g.highestBid >= 1 ? 'disabled' : ''}>1分</button>
        <button type="button" class="gh-btn primary sm" data-gh-bid="2" ${g.highestBid >= 2 ? 'disabled' : ''}>2分</button>
        <button type="button" class="gh-btn accent sm" data-gh-bid="3" ${g.highestBid >= 3 ? 'disabled' : ''}>3分</button>
      </div>
    `;
  } else if (isMyPlay) {
    actionBarHtml = `
      <div class="gh-act-bar">
        <button type="button" class="gh-btn ghost sm" data-gh-hint="1">提示</button>
        <button type="button" class="gh-btn ghost sm" data-gh-pass="1" ${isFree ? 'disabled' : ''}>不出</button>
        <button type="button" class="gh-btn primary sm" data-gh-play="1">出牌</button>
      </div>
    `;
  }

  const cardCount = g.hands[0].length;
  const overlapNarrow = cardCount >= 19 ? -20 : cardCount >= 16 ? -18 : cardCount >= 12 ? -15 : -11;
  const overlapWide = cardCount >= 19 ? -22 : cardCount >= 15 ? -18 : -14;
  const myCardsHtml = g.hands[0].map((c, idx) => {
    const sel = g.selectedIds.includes(c.id) ? 'selected' : '';
    const isBotCard = g.bottomCardIds.includes(c.id) ? 'from-bottom' : '';
    const redCls = c.red ? 'red' : '';
    const jokerCls = c.isJoker ? 'joker' : '';
    return `
      <button type="button" class="gh-card ${redCls} ${jokerCls} ${sel} ${isBotCard}" data-gh-card="${c.id}" style="z-index:${idx + 1};">
        <span class="gh-card-rank">${esc(c.t)}</span>
        <span class="gh-card-suit">${c.isJoker ? '★' : esc(c.s)}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="gh-app table-mode">
      <div class="gh-topbar table">
        <button type="button" class="gh-back-btn" data-gh-exit-table="1" title="${g.phase === 'ended' ? '返回大厅' : '自动保存进度并暂离'}">${ICONS.back || '‹'}</button>
        <div class="gh-table-meta">
          <div class="gh-table-title">${esc(g.roomTitle)}</div>
          <div class="gh-table-sub">底 ¥${g.baseStake} × ${g.multiplier}倍</div>
        </div>
        <div class="gh-bottom-strip" title="三张底牌">
          ${bottomShown
            ? g.bottomCards.map(c => renderMiniCard(c, 'tiny')).join('')
            : `<span class="gh-mcard back tiny">?</span><span class="gh-mcard back tiny">?</span><span class="gh-mcard back tiny">?</span>`
          }
        </div>
        ${isFriendMode ? `<button type="button" class="gh-sfx-btn" data-gh-open-prompt="1" title="自定义出牌提示词">⚙</button>` : ''}
        <button type="button" class="gh-sfx-btn" data-gh-toggle-sfx="1" title="发牌音效开关">${DealSFX.muted ? '🔇' : '🔊'}</button>
        ${renderFsBtnHtml()}
      </div>

      <div class="gh-table-workspace">
        <div class="gh-arena-col">
          <div class="gh-opp-row">
            ${renderOppBox(g, 2)}
            ${renderOppBox(g, 1)}
          </div>

          <div class="gh-arena-center">
            <div class="gh-status-pill ${g.aiBusy ? 'busy' : ''}">${esc(statusText)}</div>
            ${g.apiBlocked ? `
              <div class="gh-end-card">
                <div class="gh-end-title">副 API 调用失败</div>
                <div class="gh-end-meta">${esc(g.apiBlocked.reason)}</div>
                <div class="gh-end-btn-row">
                  <button type="button" class="gh-btn primary" data-gh-retry-api="1">重试副API</button>
                  <button type="button" class="gh-btn ghost" data-open-app="settings">前往设置</button>
                </div>
              </div>
            ` : (endPanelHtml || myDeskHtml)}
          </div>
        </div>

        ${chatColHtml}
      </div>

      <div class="gh-my-area">
        <div class="gh-my-bar">
          <span class="gh-my-name">你${myRole ? `<span class="gh-role-tag ${myRole === '地主' ? 'll' : 'fm'}">${myRole}</span>` : ''}</span>
          <span class="gh-my-chips">¥${g.seats[0].chips.toLocaleString()} · 剩 ${cardCount} 张</span>
        </div>
        ${actionBarHtml}
        <div class="gh-hand-wrap" style="--gh-overlap:${overlapNarrow}px;--gh-overlap-wide:${overlapWide}px;">
          ${myCardsHtml}
        </div>
      </div>
    </div>
  `;
}

// -------------------- 点击与输入事件处理 --------------------
const GH_CLICK_SELECTOR = '[data-gh-open-ddz],[data-gh-open-ww],[data-gh-open-yk],[data-gh-nav],[data-gh-resume-ddz],[data-gh-drop-ddz],[data-gh-resume-ww],[data-gh-drop-ww],[data-gh-resume-yk],[data-gh-drop-yk],[data-gh-lobby-tab],[data-gh-toggle-friend],[data-gh-start-bot],[data-gh-start-friend],[data-gh-exit-table],[data-gh-toggle-sfx],[data-gh-toggle-fs],[data-gh-retry-api],[data-gh-open-prompt],[data-gh-close-prompt],[data-gh-reset-prompt],[data-gh-toggle-chat],[data-gh-send-chat],[data-gh-bid],[data-gh-card],[data-gh-play],[data-gh-pass],[data-gh-hint],[data-gh-rematch],[data-gh-export-input],[data-ww-board-size],[data-ww-toggle-friend],[data-ww-start],[data-ww-resume],[data-ww-drop],[data-ww-back-lobby],[data-ww-open-prompt],[data-ww-close-prompt],[data-ww-reset-prompt],[data-ww-toggle-sfx],[data-ww-toggle-log],[data-ww-log-tab],[data-ww-god-view],[data-ww-my-card],[data-ww-flip-card],[data-ww-close-role],[data-ww-confirm-role],[data-ww-seat],[data-ww-confirm-wolf],[data-ww-confirm-seer],[data-ww-witch-save],[data-ww-witch-poison],[data-ww-witch-skip],[data-ww-hunter-fire],[data-ww-hunter-hold],[data-ww-begin-speak],[data-ww-submit-speech],[data-ww-boom-ask],[data-ww-boom-confirm],[data-ww-boom-cancel],[data-ww-next-speaker],[data-ww-cast-vote],[data-ww-abstain-vote],[data-ww-submit-lw],[data-ww-next-night],[data-ww-spec-next],[data-ww-retry-api],[data-ww-send-chat],[data-ww-rematch],[data-ww-open-end],[data-ww-close-end],[data-ww-export-input],[data-yk-mode],[data-yk-toggle-mode],[data-yk-toggle-sfx],[data-yk-pick],[data-yk-toggle-inf],[data-yk-toggle-free],[data-yk-start],[data-yk-resume],[data-yk-drop],[data-yk-exit],[data-yk-rps],[data-yk-retry-api],[data-yk-switch-script],[data-yk-preview-stage],[data-yk-inspect],[data-yk-cg-tab],[data-yk-reward],[data-yk-gallery],[data-yk-gal-cat],[data-yk-gal-item],[data-yk-gal-step],[data-yk-close-cg],[data-yk-toggle-log],[data-yk-cg-react],[data-yk-rematch],[data-yk-export],[data-yk-toggle-bg],[data-yk-toggle-pings],[data-yk-open-prompt],[data-yk-close-prompt],[data-yk-reset-prompt]';

function handleClick(targetOrEvent) {
  let target = targetOrEvent;
  if (targetOrEvent && !targetOrEvent.dataset && targetOrEvent.target) {
    const raw = targetOrEvent.target;
    const el = raw && raw.nodeType === 1 ? raw : raw?.parentElement;
    target = el?.closest?.(GH_CLICK_SELECTOR) || null;
  }
  if (!target || !target.dataset) return false;
  const gh = ensureGhState();

  if (target.dataset.ghOpenDdz) {
    gh.view = 'ddz_lobby';
    render();
    return true;
  }
  if (target.dataset.ghOpenWw) {
    gh.view = 'ww_lobby';
    ensureWerewolfModule(true);
    render();
    return true;
  }
  if (target.dataset.ghOpenYk) {
    gh.view = 'yk_lobby';
    ensureYakyukenModule(true);
    render();
    return true;
  }
  if (target.dataset.ghResumeDdz) {
    resumeSavedDdz();
    return true;
  }
  if (target.dataset.ghDropDdz) {
    clearAllGameTimers();
    gh.game = null;
    clearDdzSave(true);
    showGhToast('已放弃斗地主存档');
    render();
    return true;
  }
  if (target.dataset.ghResumeWw) {
    if (wwModule && typeof wwModule.resumeSavedGame === 'function') {
      wwModule.resumeSavedGame();
    } else {
      pendingAutoResumeWw = true;
      gh.view = 'ww_lobby';
      ensureWerewolfModule(true);
      render();
    }
    return true;
  }
  if (target.dataset.ghDropWw) {
    if (wwModule && typeof wwModule.clearTimers === 'function') wwModule.clearTimers();
    if (gh.ww) gh.ww.game = null;
    clearWwSave(true);
    showGhToast('已放弃狼人杀存档');
    render();
    return true;
  }
  if (target.dataset.ghResumeYk) {
    if (ykModule && typeof ykModule.resumeSavedGame === 'function') {
      ykModule.resumeSavedGame();
    } else {
      pendingAutoResumeYk = true;
      gh.view = 'yk_lobby';
      ensureYakyukenModule(true);
      render();
    }
    return true;
  }
  if (target.dataset.ghDropYk) {
    if (gh.yk) gh.yk.game = null;
    clearYkSave(true);
    showGhToast('已放弃野球拳存档');
    render();
    return true;
  }
  if (target.dataset.ghNav) {
    clearAllGameTimers();
    if (gh.game && gh.game.phase !== 'ended' && !gh.game.settled) {
      saveDdzSnapshot(gh.game, true);
    }
    if (wwModule && typeof wwModule.onPause === 'function') wwModule.onPause();
    else if (wwModule && typeof wwModule.clearTimers === 'function') wwModule.clearTimers();
    if (ykModule && typeof ykModule.onPause === 'function') ykModule.onPause();
    gh.view = target.dataset.ghNav;
    render();
    return true;
  }
  if ((gh.view === 'ww_lobby' || gh.view === 'ww_table') && wwModule && wwModule.handleClick(target)) {
    return true;
  }
  if ((gh.view === 'yk_lobby' || gh.view === 'yk_table') && ykModule && ykModule.handleClick(target)) {
    return true;
  }
  if (target.dataset.ghLobbyTab) {
    gh.lobbyTab = target.dataset.ghLobbyTab;
    render();
    return true;
  }
  if (target.dataset.ghToggleFriend) {
    const name = target.dataset.ghToggleFriend;
    const idx = gh.selectedFriends.indexOf(name);
    if (idx >= 0) {
      gh.selectedFriends.splice(idx, 1);
    } else {
      if (gh.selectedFriends.length >= 2) {
        showGhToast('斗地主最多邀请 2 位好友');
        return true;
      }
      gh.selectedFriends.push(name);
      if (!gh.friendChipsMap[name]) gh.friendChipsMap[name] = 5000;
    }
    render();
    return true;
  }
  if (target.dataset.ghStartBot) {
    const tierObj = BOT_TIERS.find(t => t.id === target.dataset.ghStartBot) || BOT_TIERS[0];
    startDdzMatch({ mode: 'bot', tier: tierObj.id, tierObj, baseStake: tierObj.baseStake });
    return true;
  }
  if (target.dataset.ghStartFriend) {
    if (gh.selectedFriends.length !== 2) {
      showGhToast('请选择 2 位微信好友');
      return true;
    }
    const baseStake = Math.max(10, Number(gh.friendBaseStake) || 200);
    const chips = gh.selectedFriends.map(n => Math.max(100, Number(gh.friendChipsMap[n]) || 5000));
    startDdzMatch({ mode: 'friend', tier: 'mid', friends: gh.selectedFriends.slice(), chips, baseStake });
    return true;
  }
  if (target.dataset.ghExitTable) {
    clearAllGameTimers();
    const unfinished = Boolean(gh.game && gh.game.phase !== 'ended' && !gh.game.settled);
    if (unfinished) {
      saveDdzSnapshot(gh.game, true);
      gh.game = null;
      gh.view = 'ddz_lobby';
      render();
      showGhToast('牌局进度已自动保存，随时可继续');
    } else {
      gh.game = null;
      clearDdzSave(true);
      gh.view = 'ddz_lobby';
      render();
    }
    return true;
  }
  if (target.dataset.ghToggleSfx) {
    DealSFX.muted = !DealSFX.muted;
    render();
    return true;
  }
  if (target.dataset.ghToggleFs) {
    state.gamehallFullscreen = !state.gamehallFullscreen;
    render();
    return true;
  }
  if (target.dataset.ghRetryApi) {
    if (gh.game && gh.game.apiBlocked && gh.game.phase === 'playing' && !gh.game.aiBusy) {
      const seatIdx = gh.game.apiBlocked.seatIdx;
      gh.game.apiBlocked = null;
      runFriendApiTurn(gh.game, seatIdx);
    }
    return true;
  }
  if (target.dataset.ghOpenPrompt) {
    gh.promptModalOpen = true;
    render();
    return true;
  }
  if (target.dataset.ghClosePrompt) {
    gh.promptModalOpen = false;
    render();
    return true;
  }
  if (target.dataset.ghResetPrompt) {
    if (state.config) {
      state.config.ghDdzPrompt = '';
      if (typeof saveJSON === 'function' && STORAGE_KEY_CFG) saveJSON(STORAGE_KEY_CFG, state.config);
    }
    showGhToast('已恢复默认提示词');
    render();
    return true;
  }
  if (target.dataset.ghToggleChat) {
    gh.chatExpanded = !gh.chatExpanded;
    render();
    return true;
  }
  if (target.dataset.ghSendChat) {
    sendTableChat();
    return true;
  }
  if (target.dataset.ghBid !== undefined) {
    applyBid(0, Number(target.dataset.ghBid));
    return true;
  }
  if (target.dataset.ghCard) {
    toggleSelectCard(Number(target.dataset.ghCard));
    return true;
  }
  if (target.dataset.ghPlay) {
    playerPlaySelected();
    return true;
  }
  if (target.dataset.ghPass) {
    executePass(0, '不要');
    return true;
  }
  if (target.dataset.ghHint) {
    playerHint();
    return true;
  }
  if (target.dataset.ghRematch) {
    if (gh.game) {
      beginRoundDeal();
    }
    return true;
  }
  if (target.dataset.ghExportInput) {
    if (gh.game && gh.game.result) {
      const report = buildMatchReportText(gh.game);
      if (typeof appendToTavernInput === 'function') {
        appendToTavernInput(report);
        gh.game.exportedToInput = true;
        render();
        showGhToast('已填入酒馆输入框（未发送，可继续补充文字）');
      } else {
        showGhToast('未检测到酒馆输入框');
      }
    }
    return true;
  }

  return false;
}

function bindEvents(rootEl) {
  if (!rootEl || state.activeApp !== 'gamehall') return;
  const gh = ensureGhState();

  if ((gh.view === 'ww_lobby' || gh.view === 'ww_table') && wwModule && typeof wwModule.bindEvents === 'function') {
    wwModule.bindEvents(rootEl);
    return;
  }
  if ((gh.view === 'yk_lobby' || gh.view === 'yk_table') && ykModule && typeof ykModule.bindEvents === 'function') {
    ykModule.bindEvents(rootEl);
    return;
  }

  const stakeInp = $id('st-gh-base-stake');
  if (stakeInp) {
    stakeInp.addEventListener('input', ev => {
      gh.friendBaseStake = Math.max(10, Number(ev.target.value) || 200);
    });
  }

  rootEl.querySelectorAll('[data-gh-friend-chips]').forEach(inp => {
    const name = inp.dataset.ghFriendChips;
    inp.addEventListener('input', ev => {
      gh.friendChipsMap[name] = Math.max(100, Number(ev.target.value) || 5000);
    });
  });

  const chatInp = $id('st-gh-chat-input');
  if (chatInp) {
    chatInp.addEventListener('input', ev => {
      gh.chatDraft = ev.target.value;
    });
    chatInp.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.isComposing) {
        ev.preventDefault();
        sendTableChat();
      }
    });
  }

  let ddzPromptSaveTimer = null;
  const promptTa = $id('st-gh-ddz-prompt');
  if (promptTa) {
    promptTa.addEventListener('input', ev => {
      if (!state.config) return;
      state.config.ghDdzPrompt = ev.target.value;
      if (ddzPromptSaveTimer) clearTimeout(ddzPromptSaveTimer);
      ddzPromptSaveTimer = setTimeout(() => {
        ddzPromptSaveTimer = null;
        if (typeof saveJSON === 'function' && STORAGE_KEY_CFG) saveJSON(STORAGE_KEY_CFG, state.config);
      }, 350);
    });
  }

  const chatList = $id('st-gh-chat-list');
  if (chatList) {
    chatList.scrollTop = chatList.scrollHeight;
  }
}

function onResumeGameHall() {
  const gh = ensureGhState();
  if (gh.view === 'ddz_table') {
    if (gh.game && gh.game.phase !== 'ended' && !gh.game.settled && gh._pausedDdz) {
      gh._pausedDdz = false;
      resumeDdzLoop(gh.game);
    } else if (!gh.game && getSavedDdz()) {
      resumeSavedDdz();
    }
  } else if (gh.view === 'ww_table') {
    if (wwModule && typeof wwModule.onResume === 'function') {
      wwModule.onResume();
    } else if (getSavedWw()) {
      pendingAutoResumeWw = true;
      ensureWerewolfModule(true);
    }
  } else if (gh.view === 'yk_table') {
    if (!ykModule && getSavedYk()) {
      pendingAutoResumeYk = true;
      ensureYakyukenModule(true);
    }
  }
}

function cleanupGameHall() {
  const gh = state.gamehall;
  clearAllGameTimers();
  if (gh && gh.game && gh.game.phase !== 'ended' && !gh.game.settled) {
    saveDdzSnapshot(gh.game, true);
    gh._pausedDdz = true;
  }
  if (ghToastTimer) { clearTimeout(ghToastTimer); ghToastTimer = null; }
  if (wwModule && typeof wwModule.onPause === 'function') {
    try { wwModule.onPause(); } catch {}
  } else if (wwModule && typeof wwModule.clearTimers === 'function') {
    try { wwModule.clearTimers(); } catch {}
  }
  if (wwModule && typeof wwModule.cleanup === 'function') {
    try { wwModule.cleanup(); } catch {}
  }
  if (ykModule && typeof ykModule.cleanup === 'function') {
    try { ykModule.cleanup(); } catch {}
  }
  if (DealSFX.ctx) {
    try { DealSFX.ctx.close(); } catch {}
    DealSFX.ctx = null;
  }
}

return {
  renderGameHall,
  handleClick,
  bindEvents,
  onResume: onResumeGameHall,
  onUnmount: cleanupGameHall,
  cleanup: cleanupGameHall,
};