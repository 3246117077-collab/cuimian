'use strict';

// =========================================================================
// 【雪扉秘境 · 4.0 终极全服排行版】
// 无限雪夜探索 × 三角洲空间摸金 × 19技深度回合性斗 × 第4层拉闸Boss × 云端全服排行 & 失落行囊
// =========================================================================

// ★ 已直连云端 Cloudflare Workers 全服雪渊榜与第 4 层失落行囊后端
const DEFAULT_RANK_API_URL = 'https://snowgate-rank.3246117077.workers.dev';

const {
  GH_REPO_BASE,
  state, FIXED_CHAR_NAMES, DEFAULT_AVATARS,
  esc, getCharColor, getCharRecord, getOtherCharNames,
  getProfileDataFromMvu, mutateMvuPlayer,
  syncPhoneToChatMetadata, appendToTavernInput,
  callSubApi, tryParseJsonSafe, getSharedAudioCtx,
  render, patchAppBody, uiWin, uiDoc,
} = ctx;

// =========================================================================
// 1. 统一锐利和风矢量 SVG 图标库（彻底告别廉价 Emoji 堆砌）
// =========================================================================
const SG_SVG = {
  torii:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M3 6.5c5.5-1.4 12.5-1.4 18 0M4.5 10.5h15M7.5 7v13M16.5 7v13M12 6.5v4"/></svg>`,
  swords:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5L18 3h3v3l-8.5 8.5M5 13l6 6M8 16l-4 4M3 19l2 2"/></svg>`,
  heart:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.7-9.2-9C1.4 8 3.6 4.5 7.2 4.5c2 0 3.7 1.1 4.8 2.7 1.1-1.6 2.8-2.7 4.8-2.7 3.6 0 5.8 3.5 4.4 7-1.7 4.3-9.2 9-9.2 9z"/></svg>`,
  shield:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 3l7.5 3v6c0 4.6-3.2 8.2-7.5 9.5C7.7 20.2 4.5 16.6 4.5 12V6L12 3z"/></svg>`,
  safebox:  `<svg class="sg-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 8.8v-1.8M12 17v-1.8M8.8 12H7M17 12h-1.8"/></svg>`,
  backpack: `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M5 10a7 7 0 0 1 14 0v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9z"/><path d="M9 5V4a3 3 0 0 1 6 0v1M8 14h8v4H8z"/></svg>`,
  key:      `<svg class="sg-svg" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16.5 6.5L19 9M14 9l2 2"/></svg>`,
  compass:  `<svg class="sg-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/></svg>`,
  rotate:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`,
  fs:       `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
  exitfs:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`,
  token:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 2.5l2.8 6.7 6.7 2.8-6.7 2.8L12 21.5l-2.8-6.7L2.5 12l6.7-2.8L12 2.5z"/></svg>`,
  shop:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M9 20v-6h6v6"/></svg>`,
  vault:    `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="12,2 21,8 17.5,21 6.5,21 3,8"/><path d="M3 8h18M8.5 8l3.5 13 3.5-13"/></svg>`,
  scroll:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8 9h8M8 13h6M8 17h4"/></svg>`,
  snow:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 2v20M4.9 6l14.2 12M19.1 6L4.9 18M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/></svg>`,
  abyss:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  soundOn:  `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="4,9 9,9 14,4 14,20 9,15 4,15"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 5.8a9 9 0 0 1 0 12.4"/></svg>`,
  soundOff: `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="4,9 9,9 14,4 14,20 9,15 4,15"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`,
  portal:   `<svg class="sg-svg" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="7" ry="9.5"/><ellipse cx="12" cy="12" rx="3.5" ry="5.5"/><path d="M12 2.5v2M12 19.5v2"/></svg>`,
  refresh:  `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/></svg>`,
  back:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>`,
  swap:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>`,
  command:  `<svg class="sg-svg" viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18h4M9.5 8.5l2.5 2.5 3-3.5"/></svg>`,
  flee:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M13 4l5 5-5 5M18 9H8a4 4 0 0 0-4 4v6"/></svg>`,
  sort:     `<svg class="sg-svg" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  trash:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>`,
  book:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5z"/><path d="M8 7h8M8 11h6"/></svg>`,
  chest:    `<svg class="sg-svg" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 11h18M10 11v3h4v-3"/></svg>`,
  altar:    `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="12,3 20,10 12,21 4,10"/><circle cx="12" cy="11" r="2.2"/></svg>`,
  spring:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11z"/></svg>`,
  skull:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-6 13.3V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2.7A8 8 0 0 0 12 3z"/><circle cx="9" cy="11.5" r="1.2" fill="currentColor"/><circle cx="15" cy="11.5" r="1.2" fill="currentColor"/></svg>`,
  flame:    `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 3c2.5 3 6 6.2 6 10.5a6 6 0 0 1-12 0c0-2.4 1.2-4.6 2.5-6.2.4 1.5 1.3 2.5 2.3 2.7C10.5 7.4 11.2 5 12 3z"/></svg>`,
  sparkle:  `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"/><path d="M19 3l.8 2.2L22 6l-2.2.8L19 9l-.8-2.2L16 6l2.2-.8L19 3z"/></svg>`,
  gem:      `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="6,3 18,3 22,9 12,21 2,9"/><path d="M2 9h20M12 21L8.5 9 12 3l3.5 6L12 21z"/></svg>`,
  trophy:   `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>`,
  bell:     `<svg class="sg-svg" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>`,
  fastFwd:  `<svg class="sg-svg" viewBox="0 0 24 24"><polygon points="4,6 12,12 4,18"/><polygon points="13,6 21,12 13,18"/></svg>`,
  slashArc: `<svg viewBox="0 0 200 200" fill="none"><defs><linearGradient id="sgSlashGrad" x1="18" y1="172" x2="184" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.08"/><stop offset="45%" stop-color="#7dd3fc" stop-opacity="0.96"/><stop offset="100%" stop-color="#ffffff" stop-opacity="1"/></linearGradient></defs><path d="M18 164 C66 130, 124 76, 182 18 C136 86, 86 142, 32 178 C24 174, 20 169, 18 164 Z" fill="url(#sgSlashGrad)"/><path d="M34 170 C84 128, 134 78, 180 22" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/><path d="M62 162 C98 128, 136 90, 168 50" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/><path d="M126 68 L134 52 L139 66 L154 70 L140 77 L144 92 L132 80 L118 85 L127 74 L117 63 Z" fill="#ffffff" opacity="0.95"/><circle cx="94" cy="112" r="2.6" fill="#e0f2fe"/><circle cx="152" cy="48" r="2.2" fill="#ffffff"/><circle cx="68" cy="144" r="2" fill="#7dd3fc"/></svg>`,
  enemySlash: `<svg viewBox="0 0 200 200" fill="none"><path d="M174 30 C134 78, 86 126, 26 164 C78 118, 126 70, 162 22 Z" fill="#fb7185" opacity="0.92"/><path d="M184 56 C144 102, 98 144, 42 180 C94 138, 140 96, 174 48 Z" fill="#f43f5e" opacity="0.82"/><path d="M168 28 C126 78, 82 122, 30 160" stroke="#ffe4e6" stroke-width="2.6" stroke-linecap="round"/><path d="M148 22 C110 64, 68 106, 20 140" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round" opacity="0.78"/></svg>`,
  pleasureBurst: `<svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="68" stroke="#f472b6" stroke-width="3.2" stroke-dasharray="14 8" opacity="0.92"/><circle cx="100" cy="100" r="46" stroke="#fbcfe8" stroke-width="2.2" opacity="0.88"/><path d="M100 26 C108 46, 108 58, 100 68 C92 58, 92 46, 100 26 Z" fill="#f472b6" opacity="0.85"/><path d="M100 174 C108 154, 108 142, 100 132 C92 142, 92 154, 100 174 Z" fill="#f472b6" opacity="0.85"/><path d="M26 100 C46 92, 58 92, 68 100 C58 108, 46 108, 26 100 Z" fill="#fb7185" opacity="0.85"/><path d="M174 100 C154 92, 142 92, 132 100 C142 108, 154 108, 174 100 Z" fill="#fb7185" opacity="0.85"/><circle cx="60" cy="60" r="3" fill="#ffe4e6"/><circle cx="142" cy="58" r="2.5" fill="#fbcfe8"/><circle cx="144" cy="142" r="3" fill="#ffe4e6"/><circle cx="58" cy="142" r="2.5" fill="#fbcfe8"/></svg>`,
  healAura: `<svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="68" stroke="#34d399" stroke-width="2.5" stroke-dasharray="10 6" opacity="0.9"/><circle cx="100" cy="100" r="48" stroke="#a7f3d0" stroke-width="1.8" opacity="0.85"/><polygon points="100,32 158,132 42,132" stroke="#6ee7b7" stroke-width="1.8" opacity="0.72"/><polygon points="100,168 158,68 42,68" stroke="#6ee7b7" stroke-width="1.8" opacity="0.72"/><path d="M100 76 V124 M76 100 H124" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/></svg>`,
};
function svgIcon(name, cls = '') {
  const s = SG_SVG[name] || SG_SVG.snow;
  return cls ? s.replace('class="sg-svg"', `class="sg-svg ${cls}"`) : s;
}

// =========================================================================
// 2. 高级多层声学合成引擎（滤波粉噪/白噪 + 多谐波 + 立体声混响感，拒绝廉价单音）
// =========================================================================
const SnowgateSFX = {
  ctx: null,
  muted: false,
  noiseBuf: null,
  pinkBuf: null,
  ensure() {
    if (this.muted) return null;
    try {
      const shared = typeof getSharedAudioCtx === 'function' ? getSharedAudioCtx() : null;
      if (shared) {
        if (shared.state === 'suspended') shared.resume().catch(() => {});
        this._ensureBuffers(shared);
        return shared;
      }
      const AC = (uiWin && (uiWin.AudioContext || uiWin.webkitAudioContext))
        || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this._ensureBuffers(this.ctx);
      return this.ctx;
    } catch { return null; }
  },
  _ensureBuffers(ac) {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ac.sampleRate) return;
    const len = Math.floor(ac.sampleRate * 0.6);
    const nb = ac.createBuffer(1, len, ac.sampleRate);
    const pb = ac.createBuffer(1, len, ac.sampleRate);
    const nd = nb.getChannelData(0);
    const pd = pb.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      nd[i] = w;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    this.noiseBuf = nb;
    this.pinkBuf = pb;
  },
  _noiseBurst(ac, { start = 0, dur = 0.08, freq = 1200, q = 1.6, filterType = 'bandpass', gain = 0.12, pink = true, freqEnd = null }) {
    const src = ac.createBufferSource();
    src.buffer = pink ? this.pinkBuf : this.noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = filterType;
    const t0 = ac.currentTime + start;
    flt.frequency.setValueAtTime(freq, t0);
    if (freqEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    flt.Q.setValueAtTime(q, t0);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    src.start(t0, Math.random() * 0.18, dur + 0.02);
  },
  _bellNote(ac, freq, { start = 0, dur = 0.45, gain = 0.08, type = 'triangle', detune = 0, harmonic = 2.0 }) {
    const t0 = ac.currentTime + start;
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    o1.type = type;
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, t0);
    o2.frequency.setValueAtTime(freq * harmonic, t0);
    if (detune) o2.detune.setValueAtTime(detune, t0);
    const g1 = ac.createGain();
    const g2 = ac.createGain();
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.linearRampToValueAtTime(gain * 0.35, t0 + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);
    o1.connect(g1); g1.connect(ac.destination);
    o2.connect(g2); g2.connect(ac.destination);
    o1.start(t0); o1.stop(t0 + dur + 0.03);
    o2.start(t0); o2.stop(t0 + dur * 0.6 + 0.03);
  },
  _subImpact(ac, { start = 0, fStart = 115, fEnd = 38, dur = 0.28, gain = 0.22 }) {
    const t0 = ac.currentTime + start;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(fStart, t0);
    o.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  },
  // 踩雪脚步声（双脉冲真实雪地咯吱）
  step() {
    const ac = this.ensure(); if (!ac) return;
    const base = 980 + Math.random() * 280;
    this._noiseBurst(ac, { start: 0, dur: 0.065, freq: base, q: 1.5, gain: 0.11, pink: true });
    this._noiseBurst(ac, { start: 0.045, dur: 0.075, freq: base * 1.25, q: 1.9, gain: 0.08, pink: false });
  },
  // 三角洲逐格搜索翻找声（品质越高音调越沉重、更有心跳紧张感）
  searchTick(tier = 0) {
    const ac = this.ensure(); if (!ac) return;
    const pitch = tier >= 3 ? 310 : tier === 2 ? 420 : tier === 1 ? 560 : 720;
    this._noiseBurst(ac, { start: 0, dur: 0.055, freq: 2200 - tier * 320, q: 2.2, gain: 0.048, pink: true });
    this._bellNote(ac, pitch + Math.random() * 18, { start: 0.008, dur: 0.065, gain: 0.04, type: 'triangle', harmonic: 2.4 });
    if (tier >= 2) this._subImpact(ac, { start: 0, fStart: 78, fEnd: 48, dur: 0.09, gain: 0.075 });
  },
  // 出货揭晓分层音效（白/绿/蓝/紫/小金/大金/小红/绝世大红）
  reveal(rarity) {
    const ac = this.ensure(); if (!ac) return;
    if (rarity === 'red_big' || rarity === 'mythic' || rarity === 'red_small') {
      // 标志性出红震撼神乐钟鸣！
      const isBig = rarity === 'red_big' || rarity === 'mythic';
      this._subImpact(ac, { start: 0, fStart: 120, fEnd: 34, dur: 0.45, gain: isBig ? 0.28 : 0.2 });
      this._noiseBurst(ac, { start: 0.02, dur: 0.22, freq: 3800, freqEnd: 1400, q: 1.2, gain: 0.07, pink: false });
      const notes = isBig ? [587.3, 880, 1174.7, 1318.5, 1760] : [523.3, 784, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        this._bellNote(ac, f, { start: 0.04 + i * 0.068, dur: 0.95, gain: 0.095, type: 'triangle', harmonic: 2.98, detune: 5 });
      });
    } else if (rarity === 'gold_big' || rarity === 'gold_small' || rarity === 'legendary') {
      // 金色竖琴铜铃琶音
      this._subImpact(ac, { start: 0, fStart: 95, fEnd: 46, dur: 0.24, gain: 0.14 });
      [587.3, 740, 880, 1174.7].forEach((f, i) => {
        this._bellNote(ac, f, { start: i * 0.06, dur: 0.62, gain: 0.075, type: 'triangle', harmonic: 2.02 });
      });
    } else if (rarity === 'epic' || rarity === 'rare') {
      // 蓝/紫水晶双音共鸣
      const pair = rarity === 'epic' ? [659.3, 987.8] : [523.3, 784];
      pair.forEach((f, i) => this._bellNote(ac, f, { start: i * 0.055, dur: 0.36, gain: 0.065, harmonic: 2.5 }));
    } else {
      // 白/绿清脆木玉轻磕
      this._bellNote(ac, rarity === 'uncommon' ? 620 : 490, { start: 0, dur: 0.14, gain: 0.055, harmonic: 1.9 });
      this._noiseBurst(ac, { start: 0, dur: 0.035, freq: 1800, q: 2.0, gain: 0.04, pink: true });
    }
  },
  place() {
    const ac = this.ensure(); if (!ac) return;
    this._subImpact(ac, { start: 0, fStart: 165, fEnd: 68, dur: 0.075, gain: 0.11 });
    this._noiseBurst(ac, { start: 0, dur: 0.035, freq: 1500, q: 1.8, gain: 0.05, pink: true });
  },
  rotate() {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.05, freq: 1200, freqEnd: 2600, q: 2.4, gain: 0.05, pink: true });
    this._bellNote(ac, 780, { start: 0.01, dur: 0.07, gain: 0.035 });
  },
  drop() {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.09, freq: 900, freqEnd: 320, q: 1.4, gain: 0.07, pink: true });
  },
  // 战斗斩击 / 正攻打击
  slash(isCrit = false) {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.14, freq: 3400, freqEnd: 620, q: 1.3, gain: isCrit ? 0.18 : 0.13, pink: false });
    this._subImpact(ac, { start: 0.03, fStart: isCrit ? 175 : 135, fEnd: 40, dur: 0.22, gain: isCrit ? 0.26 : 0.18 });
    this._bellNote(ac, isCrit ? 1480 : 1040, { start: 0.025, dur: 0.16, gain: 0.06, type: 'sawtooth', harmonic: 1.5 });
  },
  // 欲念反榨打击（丝滑玫瑰扫频 + 双拍心跳）
  pleasureHit(isCrit = false) {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.22, freq: 650, freqEnd: 2400, q: 2.8, gain: 0.09, pink: true });
    this._subImpact(ac, { start: 0.02, fStart: 95, fEnd: 46, dur: 0.16, gain: 0.16 });
    this._subImpact(ac, { start: 0.13, fStart: 108, fEnd: 44, dur: 0.2, gain: isCrit ? 0.22 : 0.14 });
    this._bellNote(ac, isCrit ? 988 : 784, { start: 0.06, dur: 0.34, gain: 0.07, type: 'sine', harmonic: 2.0 });
  },
  // 弱点击破脆裂冲击！
  weakBreak() {
    const ac = this.ensure(); if (!ac) return;
    this._subImpact(ac, { start: 0, fStart: 180, fEnd: 30, dur: 0.38, gain: 0.3 });
    this._noiseBurst(ac, { start: 0.01, dur: 0.18, freq: 5200, freqEnd: 1600, q: 0.9, gain: 0.14, pink: false });
    [1318, 1760, 2093].forEach((f, i) => this._bellNote(ac, f, { start: 0.02 + i * 0.028, dur: 0.3, gain: 0.06 }));
  },
  // 敌方攻击 & 破衣撕裂声
  enemyHit(clothBreak = false) {
    const ac = this.ensure(); if (!ac) return;
    this._subImpact(ac, { start: 0, fStart: 120, fEnd: 35, dur: 0.26, gain: 0.24 });
    this._noiseBurst(ac, { start: 0, dur: 0.12, freq: 900, freqEnd: 260, q: 1.2, gain: 0.14, pink: true });
    if (clothBreak) {
      // 高频布料“刺啦”撕裂声
      this._noiseBurst(ac, { start: 0.05, dur: 0.22, freq: 3800, freqEnd: 1900, q: 2.6, gain: 0.16, pink: false });
    }
  },
  heal() {
    const ac = this.ensure(); if (!ac) return;
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => {
      this._bellNote(ac, f, { start: i * 0.055, dur: 0.42, gain: 0.065, type: 'sine', harmonic: 2.0 });
    });
  },
  ultimate() {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.34, freq: 350, freqEnd: 4600, q: 1.8, gain: 0.13, pink: true });
    this._subImpact(ac, { start: 0.22, fStart: 190, fEnd: 32, dur: 0.55, gain: 0.32 });
    [440, 659.3, 880, 1174.7, 1318.5].forEach((f, i) => {
      this._bellNote(ac, f, { start: 0.22 + i * 0.04, dur: 0.85, gain: 0.08, harmonic: 2.0 });
    });
  },
  victory(isSexWin = false) {
    const ac = this.ensure(); if (!ac) return;
    const seq = isSexWin ? [587.3, 698.5, 880, 1046.5, 1174.7] : [523.3, 659.3, 784, 987.8, 1046.5];
    seq.forEach((f, i) => this._bellNote(ac, f, { start: i * 0.085, dur: 0.65, gain: 0.08, harmonic: 2.0 }));
  },
  portal() {
    const ac = this.ensure(); if (!ac) return;
    this._noiseBurst(ac, { start: 0, dur: 0.36, freq: 520, freqEnd: 2800, q: 2.4, gain: 0.08, pink: true });
    [440, 587.3, 880, 1318.5].forEach((f, i) => this._bellNote(ac, f, { start: i * 0.07, dur: 0.52, gain: 0.065 }));
  },
};

// =========================================================================
// 3. 角色、装备 6 栏位、4 套装、8 档战利品与空间尺寸定义
// =========================================================================
const BATTLE_SPRITE_KEY = {
  '日高舞夜': 'maiya',
  '鹦川流衣': 'rui',
  '静内萤火': 'hotaru',
  '丰乡沙流': 'saryu',
  '富川紫云': 'shion',
  '田浦汐见': 'shiomi',
  '西园寺爱丽莎': 'alisa',
  '犬冢夏美': 'natsumi',
  '雪织': 'xuezhi',
  '雪铃': 'xueling',
};

const CHAR_BATTLE_META = {
  '日高舞夜': {
    title: '寒樱剑姬', outfit: '深紫蓝白蕾丝战斗装 · 冰光长剑', baseHp: 120, baseAtk: 17, basePleasureAtk: 14, baseCrit: 14, baseDodge: 10,
    skills: [
      { id: 'maya_1', name: '雪樱破甲斩', kind: 'hp', effect: 'break_hp', power: 38, cd: 0, desc: '挥动冰光长剑斩出破绽，造成 38 伤害并挂 2 回合【破甲×1.35】。' },
      { id: 'maya_2', name: '冷艳贴身反榨', kind: 'pleasure', effect: 'dmg_pleasure', power: 54, cd: 2, selfPleasure: 10, desc: '强忍羞耻贴近敌方逆向挑逗，造成 54 点高暴击欲念伤害。' },
      { id: 'maya_3', name: '见切凛心势', kind: 'guard', effect: 'counter_stance', power: 26, calm: 26, repair: 20, cd: 3, desc: '展开剑姬见切！护盾+26、降快感-26、闪避+25%且 2 回合【闪避/受击必反击】！' },
    ],
  },
  '鹦川流衣': {
    title: '苍蓝灵师', outfit: '深灰蓝高叉修身战裙 · 灵光教鞭', baseHp: 126, baseAtk: 15, basePleasureAtk: 18, baseCrit: 10, baseDodge: 8,
    skills: [
      { id: 'rui_1', name: '苍雷二连鞭', kind: 'hp', effect: 'multi_hp', hits: 2, power: 21, cd: 0, desc: '甩出蓝白灵光教鞭连抽 2 段（每段独立判暴击），共 42 点伤害。' },
      { id: 'rui_2', name: '熟女摄魄反榨', kind: 'pleasure', effect: 'weaken_enemy', power: 56, cd: 2, selfPleasure: 9, desc: '成熟端庄贴身压榨！造成 56 欲念伤害并令敌方【虚弱 -35% 攻】2 回合！' },
      { id: 'rui_3', name: '师道威压', kind: 'util', effect: 'stun_enemy', power: 32, cd: 3, desc: '造成 32 点伤害并震慑打断敌方蓄力跳过下回合！' },
    ],
  },
  '静内萤火': {
    title: '星焰枪姬', outfit: '橙黄黑短款机能战斗装 · 炽光长枪', baseHp: 112, baseAtk: 19, basePleasureAtk: 13, baseCrit: 16, baseDodge: 11,
    skills: [
      { id: 'hotaru_1', name: '烈阳三连刺', kind: 'hp', effect: 'multi_hp', hits: 3, power: 15, cd: 0, desc: '元气爆发高速 3 连突刺！每段独立判定暴击，专克高防强敌。' },
      { id: 'hotaru_2', name: '炽热挣脱连踢', kind: 'util', effect: 'unbind', power: 38, cd: 1, desc: '立刻挣脱【拘束】并反击 38 点高额伤害。' },
      { id: 'hotaru_3', name: '星焰催情熏', kind: 'pleasure', effect: 'incense_burn', power: 44, cd: 2, selfPleasure: 10, desc: '红着脸释放炽热甜香！造成 44 欲念并挂 3 回合【绯焰催情】（持续掉血+涨欲）！' },
    ],
  },
  '丰乡沙流': {
    title: '魅影双枪姬', outfit: '露肩短夹克紧身胸衣 · 吊带黑丝双枪', baseHp: 114, baseAtk: 15, basePleasureAtk: 19, baseCrit: 15, baseDodge: 12,
    skills: [
      { id: 'saryu_1', name: '银弹双连射', kind: 'hp', effect: 'multi_hp', hits: 2, power: 20, cd: 0, desc: '双银魔导枪交替 2 连速射，高暴击加成！' },
      { id: 'saryu_2', name: '辣妹胸压连榨', kind: 'pleasure', effect: 'multi_pleasure', hits: 2, power: 31, cd: 2, selfPleasure: 10, desc: '主动挺胸贴身 2 段连环撩拨反榨，每段独立暴击！' },
      { id: 'saryu_3', name: '促狭飞吻', kind: 'pleasure', effect: 'arouse_enemy', power: 42, cd: 3, selfPleasure: 6, desc: '令敌方陷入【发情易伤 ×1.4】2 回合，并造成 42 点欲念伤害。' },
    ],
  },
  '富川紫云': {
    title: '冥花镰使', outfit: '黑紫哥特蕾丝战裙 · 幽紫巨镰', baseHp: 104, baseAtk: 20, basePleasureAtk: 12, baseCrit: 18, baseDodge: 10,
    skills: [
      { id: 'shion_1', name: '冥火裂镰', kind: 'hp', effect: 'bleed_hp', power: 38, bleed: 2, cd: 0, desc: '挥下幽紫巨镰造成 38 伤害，并叠 2 层【霜裂流血】（每回合持续溶血）！' },
      { id: 'shion_2', name: '死樱绝命斩', kind: 'hp', effect: 'execute_hp', power: 48, cd: 2, desc: '斩杀神技！造成 48 伤害；若敌方体力低于 45% 则威力暴涨至 ×1.85！' },
      { id: 'shion_3', name: '幽晶震慑', kind: 'util', effect: 'stun_enemy', power: 34, cd: 3, desc: '造成 34 点伤害并震慑打断敌方蓄力！' },
    ],
  },
  '田浦汐见': {
    title: '暖雪圣愈师', outfit: '暖白毛边和风斗篷 · 晶雪灵杖', baseHp: 126, baseAtk: 13, basePleasureAtk: 14, baseCrit: 8, baseDodge: 8,
    skills: [
      { id: 'shiomi_1', name: '软雪汲灵击', kind: 'hp', effect: 'vamp_hp', power: 34, cd: 0, desc: '挥舞灵杖造成 34 点伤害，并将 45% 伤害转化为自身体力回复！' },
      { id: 'shiomi_2', name: '暖团圣愈阵', kind: 'guard', effect: 'heal_hp', power: 50, calm: 26, regen: 2, cd: 2, desc: '恢复 50 体力、降 26 快感，并挂 2 回合【雪露再生】（每回合持续回血补衣）！' },
      { id: 'shiomi_3', name: '迷糊软蹭', kind: 'pleasure', effect: 'weaken_enemy', power: 46, cd: 2, selfPleasure: 8, desc: '软乎乎蹭近令敌方分心【虚弱 -35%】，同时造成 46 点欲念伤害。' },
    ],
  },
  '西园寺爱丽莎': {
    title: '白银蔷薇骑士', outfit: '白银蓝金贵族胸甲礼服 · 吊带白丝骑士剑', baseHp: 128, baseAtk: 17, basePleasureAtk: 18, baseCrit: 13, baseDodge: 9,
    skills: [
      { id: 'alisa_1', name: '蔷薇破甲剑', kind: 'hp', effect: 'break_hp', power: 41, cd: 0, desc: '优雅凌厉的贵族刺剑，造成 41 伤害并挂 2 回合【破甲 ×1.35】！' },
      { id: 'alisa_2', name: '千金傲慢榨取', kind: 'pleasure', effect: 'dmg_pleasure', power: 60, cd: 2, selfPleasure: 10, desc: '以傲人曲线与蔑视目光强势反榨，造成 60 点高暴击欲念伤害。' },
      { id: 'alisa_3', name: '银铠见切礼装', kind: 'guard', effect: 'counter_stance', power: 34, repair: 34, cd: 3, desc: '重整白银战裙！补衣+34%、护盾+34，且 2 回合【受击/闪避立刻反击】！' },
    ],
  },
  '犬冢夏美': {
    title: '疾风拳斗士', outfit: '深绿白条纹高叉运动轻战衣 · 战术拳套', baseHp: 118, baseAtk: 19, basePleasureAtk: 12, baseCrit: 14, baseDodge: 18,
    skills: [
      { id: 'natsumi_1', name: '疾风三连拳', kind: 'hp', effect: 'multi_hp', hits: 3, power: 15, cd: 0, desc: '田径王牌的爆发 3 连直拳！每段独立暴击，高频触发流血与吸血！' },
      { id: 'natsumi_2', name: '雪影幻步心眼', kind: 'util', effect: 'evasion_focus', power: 24, cd: 3, desc: '进入极致闪避与暴击专注！2 回合【闪避+40% · 暴击+35% · 爆伤+40%】！' },
      { id: 'natsumi_3', name: '野性爆挣', kind: 'util', effect: 'unbind', power: 38, cd: 1, desc: '瞬间挣脱【拘束】，反击 38 点高额伤害。' },
    ],
  },
  '雪织': {
    title: '霜华灵巫·姊', outfit: '红白雪纹改良战斗巫女服 · 冰晶御币杖', baseHp: 124, baseAtk: 16, basePleasureAtk: 16, baseCrit: 12, baseDodge: 10,
    skills: [
      { id: 'xuezhi_1', name: '霜华破冰斩', kind: 'hp', effect: 'break_hp', power: 39, cd: 0, desc: '挥动冰晶御币杖降下霜雪，造成 39 伤害并挂 2 回合【破甲 ×1.35】。' },
      { id: 'xuezhi_2', name: '雪泉净心咒', kind: 'guard', effect: 'calm', power: 44, repair: 32, regen: 2, cd: 3, desc: '引动天生神力涤荡燥热，快感 -44、衣着 +32% 并附带 2 回合再生。' },
      { id: 'xuezhi_3', name: '素足雪露点化', kind: 'pleasure', effect: 'weaken_enemy', power: 54, cd: 2, selfPleasure: 8, desc: '以纯洁雪白赤足点化欲魔，造成 54 欲念并令敌方【虚弱】2 回合！' },
    ],
  },
  '雪铃': {
    title: '雪铃灵巫·妹', outfit: '红白飘逸灵装巫女服 · 脚踝银铃与雪灵符', baseHp: 116, baseAtk: 15, basePleasureAtk: 17, baseCrit: 13, baseDodge: 16,
    skills: [
      { id: 'xueling_1', name: '雪符连刃', kind: 'hp', effect: 'bleed_hp', power: 35, bleed: 2, cd: 0, desc: '抛洒发光灵符切裂敌躯，造成 35 伤害并叠 2 层【霜裂流血】！' },
      { id: 'xueling_2', name: '叮铃惑梦曲', kind: 'pleasure', effect: 'incense_burn', power: 50, cd: 2, selfPleasure: 8, desc: '摇响银铃挂 3 回合【绯焰催情】并造成 50 欲念，每回合持续燃欲！' },
      { id: 'xueling_3', name: '灵铃幻步愈', kind: 'guard', effect: 'evasion_focus', power: 42, heal: 38, cd: 3, desc: '清脆铃音回血 +38、降快感 -24，并获 2 回合【闪避+40% · 暴击+35%】！' },
    ],
  },
};

const EQUIP_SLOTS = [
  { key: 'weapon',    label: '武器',     svg: 'swords',  w: 1, h: 2, hint: '正攻 / 反榨主输出' },
  { key: 'armor',     label: '外装战衣', svg: 'shield',  w: 2, h: 2, hint: '体力 / 护衣防爆' },
  { key: 'lingerie',  label: '贴身内衣', svg: 'heart',   w: 1, h: 2, hint: '防敏抗快感 / 破衣保底' },
  { key: 'legwear',   label: '足部袜饰', svg: 'snow',    w: 1, h: 2, hint: '反榨增伤 / 挣脱敏捷' },
  { key: 'accessory', label: '饰品',     svg: 'token',   w: 1, h: 1, hint: '抗快感 / 奥义充能' },
  { key: 'toy',       label: '情趣特殊', svg: 'abyss',   w: 1, h: 1, hint: '高危高回报反榨 / 特殊共鸣' },
];
const EQUIP_SLOT_MAP = Object.fromEntries(EQUIP_SLOTS.map(s => [s.key, s]));
const EQUIP_SLOT_KEYS = EQUIP_SLOTS.map(s => s.key);

const EQUIP_SETS = {
  frost:   { id: 'frost',   name: '霜雪清心', b2: '护衣+15% · 回合末快感-5', b4: '回合末补衣+6% · 每战首回高潮免失神(落回55)' },
  crimson: { id: 'crimson', name: '绯夜媚舞', b2: '反榨欲念威力 +20% · 暴击率 +8%', b4: '战损(衣<50%)或高敏(快≥60%)时反榨再 +35%' },
  slayer:  { id: 'slayer',  name: '斩魔退治', b2: '正攻威力 +20% · 弱点再 +15%', b4: '每次攻击额外给雪契奥义槽 +10%' },
  agile:   { id: 'agile',   name: '灵动挣脱', b2: '体力上限 +18% · 闪避率 +10%', b4: '战术换人登场自动解拘束并获 25 护盾' },
  phantom: { id: 'phantom', name: '雪影幻步', b2: '闪避率 +16% · 闪避时奥义 +12%', b4: '每次成功闪避立刻自动反击敌方并回血 +14！' },
  sakura:  { id: 'sakura',  name: '绯樱暴斩', b2: '暴击率 +18% · 暴击伤害 +25%', b4: '触发暴击时附带 1 层流血与 20% 吸血回复！' },
};
const EQUIP_SET_KEYS = Object.keys(EQUIP_SETS);

// 8 档稀有度（含三角洲逐格搜索耗时 searchMs 与转速 spinDur）
const RARITY_META = {
  common:     { label: '白·小物件', cls: 'sg-r-common',     mult: 1.0, searchMs: 420,  spinDur: '0.45s', tier: 0 },
  uncommon:   { label: '绿·精良',   cls: 'sg-r-uncommon',   mult: 1.35, searchMs: 620, spinDur: '0.58s', tier: 0 },
  rare:       { label: '蓝·稀有',   cls: 'sg-r-rare',       mult: 1.8, searchMs: 920,  spinDur: '0.72s', tier: 1 },
  epic:       { label: '紫·史诗',   cls: 'sg-r-epic',       mult: 2.5, searchMs: 1320, spinDur: '0.92s', tier: 1 },
  gold_small: { label: '小金·传说', cls: 'sg-r-gold-small', mult: 3.4, searchMs: 1920, spinDur: '1.25s', tier: 2 },
  gold_big:   { label: '大金·传世', cls: 'sg-r-gold-big',   mult: 4.5, searchMs: 2480, spinDur: '1.55s', tier: 2 },
  red_small:  { label: '小红·秘宝', cls: 'sg-r-red-small',  mult: 5.6, searchMs: 2980, spinDur: '1.85s', tier: 3 },
  red_big:    { label: '绝世大红',  cls: 'sg-r-red-big',    mult: 7.2, searchMs: 3600, spinDur: '2.25s', tier: 3 },
  // 向下兼容旧存档
  legendary:  { label: '小金·传说', cls: 'sg-r-gold-small', mult: 3.4, searchMs: 1920, spinDur: '1.25s', tier: 2 },
  mythic:     { label: '绝世大红',  cls: 'sg-r-red-big',    mult: 7.2, searchMs: 3600, spinDur: '2.25s', tier: 3 },
};

function isBigRedRarity(r) { return r === 'red_big' || r === 'mythic'; }
function isRedRarity(r)    { return r === 'red_big' || r === 'red_small' || r === 'mythic'; }
function isGoldRarity(r)   { return r === 'gold_big' || r === 'gold_small' || r === 'legendary'; }

// 安全箱与行囊 2D 空间升级阶梯
const SAFEBOX_TIERS = [
  { lv: 1, cols: 2, rows: 2, label: '2×2 (4格)',  nextCost: 220,  tip: '可保底小金/装备' },
  { lv: 2, cols: 3, rows: 2, label: '3×2 (6格)',  nextCost: 580,  tip: '可稳锁 2×3 大金/小红！' },
  { lv: 3, cols: 3, rows: 3, label: '3×3 (9格)',  nextCost: 1380, tip: '终于能装下 3×3 绝世大红！' },
  { lv: 4, cols: 4, rows: 3, label: '4×3 (12格)', nextCost: 2800, tip: '大红 + 多件小金同锁' },
  { lv: 5, cols: 4, rows: 4, label: '4×4 (16格)', nextCost: 0,    tip: '满级虚空金库安全箱' },
];
const BAG_TIERS = [
  { lv: 1, cols: 5, rows: 4, label: '5×4 (20格)', nextCost: 180 },
  { lv: 2, cols: 6, rows: 4, label: '6×4 (24格)', nextCost: 480 },
  { lv: 3, cols: 6, rows: 5, label: '6×5 (30格)', nextCost: 1100 },
  { lv: 4, cols: 7, rows: 5, label: '7×5 (35格)', nextCost: 2300 },
  { lv: 5, cols: 8, rows: 5, label: '8×5 (40格)', nextCost: 0 },
];
const SHOP_UPGRADE_COSTS = { 1: 280, 2: 750, 3: 1800, 4: 4200 };

const FLOOR_THEMES = [
  { floor: 1, name: '初雪外廊', recLv: 'Lv.1~3', lootMult: 1.0,  tag: '表层雪廊', lootHint: '白/绿/蓝 · 偶出小金' },
  { floor: 2, name: '欲雾花街', recLv: 'Lv.3~6', lootMult: 1.55, tag: '中层花街', lootHint: '紫品/小金 · 概率大金' },
  { floor: 3, name: '绯红神殿', recLv: 'Lv.6~10', lootMult: 2.35, tag: '深层神殿', lootHint: '大金/小红 · 偶爆3×3大红' },
  { floor: 4, name: '漆黑雪渊', recLv: 'Lv.10+', lootMult: 3.45, tag: '极渊禁地', lootHint: '大金/小红/绝世3×3大红高爆' },
];

const CONSUMABLE_CATALOG = [
  { id: 'holy_water',   iconKey: 'item_holy_water',   w: 1, h: 1, name: '双子冰雪圣水', price: 45, desc: '恢复主战 55 体力并降低 35 快感（不耗回合）。' },
  { id: 'repair_silk',  iconKey: 'item_repair_silk',  w: 1, h: 1, name: '灵织补衣雪纱', price: 50, desc: '立刻修补主战 55% 战斗装衣着完整度（不耗回合）。' },
  { id: 'calm_incense', iconKey: 'item_calm_incense', w: 1, h: 1, name: '清心凝霜香囊', price: 60, desc: '解除【拘束】并降低全队 25 快感（不耗回合）。' },
];

// 神社商店专属【升级卡】目录（每次撤离/战败后女伴重置回 Lv.1，购卡可秒速开局起飞！）
const LEVEL_CARD_CATALOG = [
  { id: 'lv_card_1',    iconKey: 'loot_sakura_magatama', name: '雪灵经验卡（+1级）',     levels: 1, teamWide: false, price: 85,  desc: '立刻令任意 1 位女伴直升 +1 级，快速拉升出征战力！' },
  { id: 'lv_card_3',    iconKey: 'loot_gs_tearbox',      name: '绯月跃阶卡（+3级）',     levels: 3, teamWide: false, price: 230, desc: '立刻令任意 1 位女伴连升 +3 级，直接速成核心王牌！' },
  { id: 'lv_card_team', iconKey: 'loot_gs_goldbell',     name: '双子神恩升级卡（全队+1）', levels: 1, teamWide: true,  price: 210, desc: '立刻令当前出战三人小队全体直升 +1 级！性价比爆表！' },
];

// 三角洲经典【多耐久贵宾房卡】目录（存于专属安全卡包，战败绝不掉落！）
const KEYCARD_CATALOG = [
  { id: 'blue_card', iconKey: 'loot_sakura_magatama', name: '绯殿贵宾蓝卡', charges: 3, price: 185, desc: '可刷 3 次！在秘境金库刷卡直开高爆贵宾箱（战败不掉）。' },
  { id: 'red_card',  iconKey: 'loot_rs_rosary',       name: '雪渊金库红卡', charges: 2, price: 380, desc: '可刷 2 次！直开顶级红卡保险箱，3件超高爆珍宝+必带装备（战败不掉）！' },
];

// 绝密行动【高危词条赌注】目录（出征前自由勾选，每条叠加撤离估值与大红爆率！）
const RISK_MODIFIER_CATALOG = [
  { id: 'enemy_fury',   name: '魔物狂暴', valBonus: 15, desc: '敌方攻/欲 +25% · 撤离估值 +15% · 大红爆率+' },
  { id: 'thin_cloth',   name: '薄衣出征', valBonus: 15, desc: '开局战衣 65% · 撤离估值 +15% · 大红爆率+' },
  { id: 'fast_erosion', name: '绯雾急涌', valBonus: 15, desc: '侵蚀增速 ×1.5 · 撤离估值 +15%（速钓红月！）' },
  { id: 'no_flee',      name: '背水死战', valBonus: 20, desc: '战中无法普通撤退 · 撤离估值 +20%' },
];
const INSURANCE_COST = 150;

// 塔科夫式【双子神社出征委托合同】（必须完成并活着撤离才能领奖，战败作废！）
const SHRINE_CONTRACT_TEMPLATES = [
  { id: 'sex_win_2',     giver: '雪织', title: '净雪反榨委任',   desc: '本趟以性斗反榨击溃 2 名魔物并撤离',         rewardText: '✦380 + 升级卡(+1)×1',     rewardTokens: 380, rewardItem: { kind: 'lvcard', id: 'lv_card_1', qty: 1 } },
  { id: 'damaged_elite', giver: '雪铃', title: '羞耻战损考验',   desc: '主战战损(衣<50%)状态下赢 1 场精英战并撤离', rewardText: '✦620 + 绯殿蓝卡(3次)',    rewardTokens: 620, rewardItem: { kind: 'keycard', id: 'blue_card', qty: 3 } },
  { id: 'bring_gold',    giver: '雪铃', title: '金红秘宝征集令', desc: '从第 3~4 层带出任意 1 件大金/小红/大红',    rewardText: '✦750 + 雪渊红卡(2次)',    rewardTokens: 750, rewardItem: { kind: 'keycard', id: 'red_card', qty: 2 } },
  { id: 'baron_hunt',    giver: '雪织', title: '红月巡猎讨伐书', desc: '满 100% 侵蚀击溃【红月巡猎使】并撤离',      rewardText: '✦1200 + 跃阶卡(+3)×1',   rewardTokens: 1200, rewardItem: { kind: 'lvcard', id: 'lv_card_3', qty: 1 } },
  { id: 'craft_1',       giver: '雪铃', title: '战地炼金演练',   desc: '局内使用「战地炼金」合成至少 1 次并撤离',   rewardText: '✦320 + 冰雪圣水×2',       rewardTokens: 320, rewardItem: { kind: 'cons', id: 'holy_water', qty: 2 } },
  { id: 'f4_extract',    giver: '双子', title: '漆黑雪渊凯旋令', desc: '深入第 4 层【漆黑雪渊】并成功撤离',         rewardText: '✦880 + 全队升级卡×1',     rewardTokens: 880, rewardItem: { kind: 'lvcard', id: 'lv_card_team', qty: 1 } },
];

// 红月巡猎使（100% 侵蚀 Baron）专属高阶遗物池
const BARON_RELIC_POOL = [
  { id: 'r_baron_blade', name: '红月弑神印', buffKey: 'critRate', val: 26, desc: '讨伐红月巡猎使专属！全队暴击率 +26%！' },
  { id: 'r_baron_eye',   name: '绯月汲欲瞳', buffKey: 'pleasurePct', val: 36, desc: '讨伐红月巡猎使专属！全队反榨威力 +36%！' },
  { id: 'r_baron_step',  name: '暗月幻影翼', buffKey: 'dodgeRate', val: 24, desc: '讨伐红月巡猎使专属！全队闪避率 +24%！' },
];

function rollShrineContracts(excludeIds = []) {
  const ex = new Set(excludeIds);
  const pool = SHRINE_CONTRACT_TEMPLATES.filter(c => !ex.has(c.id));
  const src = pool.length >= 3 ? pool : SHRINE_CONTRACT_TEMPLATES;
  return [...src].sort(() => Math.random() - 0.5).slice(0, 3).map(c => Object.assign({}, c));
}

// 背包乱斗式【2D 空间网格相邻星位共鸣】计算器
const RESONANCE_AMPLIFIERS = new Set(['千年樱魂勾玉', '寒潭青金香炉', '绯渊赤玉念珠', '【小红】绯渊赤玉念珠']);
function areGridItemsAdjacent(a, b) {
  if (!a || !b || a.id === b.id) return false;
  const xOverlap = a.x < b.x + b.w && b.x < a.x + a.w;
  const yOverlap = a.y < b.y + b.h && b.y < a.y + a.h;
  const touchHoriz = yOverlap && (a.x + a.w === b.x || b.x + b.w === a.x);
  const touchVert = xOverlap && (a.y + a.h === b.y || b.y + b.h === a.y);
  return touchHoriz || touchVert;
}
function computeGridResonance(grid) {
  const byId = {};
  let totalBonusTokens = 0;
  const items = grid?.items || [];
  for (const it of items) {
    if (it.lootKind !== 'treasure') continue;
    if (!isGoldRarity(it.rarity) && !isRedRarity(it.rarity)) continue;
    let pct = 0;
    for (const other of items) {
      if (other.id === it.id || other.lootKind !== 'treasure') continue;
      if (!areGridItemsAdjacent(it, other)) continue;
      if (RESONANCE_AMPLIFIERS.has(other.name)) pct += 18;
      else if (other.rarity === 'epic' || isGoldRarity(other.rarity) || isRedRarity(other.rarity)) pct += 12;
    }
    pct = Math.min(42, pct);
    if (pct > 0) {
      byId[it.id] = pct;
      totalBonusTokens += Math.round((Number(it.tokenVal) || 0) * pct / 100);
    }
  }
  return { byId, totalBonusTokens };
}

// 严格按 1格 / 2格 / 4格 / 6格 / 9格 分级的三角洲风格战利品池
const LOOT_POOL = [
  // 白·小物件（1×1）
  { iconKey: 'loot_snow_shard',      w: 1, h: 1, name: '碎霜玉片',           rarity: 'common',     baseToken: 22,   desc: '雪廊石阶上凝结的微光晶屑。' },
  { iconKey: 'loot_old_charm',       w: 1, h: 1, name: '旧朱红纸符',         rarity: 'common',     baseToken: 28,   desc: '残留些许山灵寒气的褪色古符。' },
  { iconKey: 'loot_wooden_comb',     w: 1, h: 1, name: '雪樱木梳',           rarity: 'common',     baseToken: 32,   desc: '旧花街遗落的精致和风小木梳。' },
  // 绿·精良（1×1）
  { iconKey: 'loot_silver_bell',     w: 1, h: 1, name: '银铃残片',           rarity: 'uncommon',   baseToken: 54,   desc: '晃动时会响起清澈风铃余音的银饰。' },
  { iconKey: 'loot_coral_pin',       w: 1, h: 1, name: '绯雪珊瑚簪',         rarity: 'uncommon',   baseToken: 68,   desc: '异境花街遗落的冰透珊瑚发簪。' },
  { iconKey: 'loot_sake_cup',        w: 1, h: 1, name: '绘雪朱漆酒盏',       rarity: 'uncommon',   baseToken: 76,   desc: '绘有金雪纹样的古雅小酒杯。' },
  // 蓝·稀有（1×2 / 2×2）
  { iconKey: 'loot_glass_bottle',    w: 1, h: 2, name: '净心琉璃瓶',         rarity: 'rare',       baseToken: 132,  desc: '盛着一缕不化山雪雾气的古琉璃器（1×2）。' },
  { iconKey: 'loot_silk_roll',       w: 2, h: 1, name: '织梦黑丝绸卷',       rarity: 'rare',       baseToken: 152,  desc: '触感冰滑细腻的异境灵织丝绸（2×1）。' },
  { iconKey: 'loot_fox_mask',        w: 2, h: 2, name: '霜绘白狐面',         rarity: 'rare',       baseToken: 195,  desc: '带着淡淡神灵气息的精美白狐假面（2×2）。' },
  // 紫·史诗（2×2）
  { iconKey: 'loot_sakura_magatama', w: 1, h: 2, name: '千年樱魂勾玉',       rarity: 'epic',       baseToken: 285,  desc: '高单格价值神物！仅占 1×2 的高纯勾玉！' },
  { iconKey: 'loot_moon_fan',        w: 2, h: 2, name: '绯月金箔折扇',       rarity: 'epic',       baseToken: 340,  desc: '展开便飘落冰蓝星屑的珍稀古扇（2×2）。' },
  { iconKey: 'loot_lapis_incense',   w: 2, h: 2, name: '寒潭青金香炉',       rarity: 'epic',       baseToken: 375,  desc: '静置便能沁出安神雪雾的紫阶古炉（2×2）。' },
  // 小金（2×2）
  { iconKey: 'loot_gs_tearbox',      w: 2, h: 2, name: '【小金】雪女泪晶匣',   rarity: 'gold_small', baseToken: 560,  desc: '泛着璀璨金光的传说秘宝匣（2×2），建议锁入安全箱！' },
  { iconKey: 'loot_gs_goldbell',     w: 2, h: 2, name: '【小金】双生鎏金神铃', rarity: 'gold_small', baseToken: 620,  desc: '古神社失落的纯金双铃（2×2），价值连城！' },
  // 大金（2×3 = 6格！）
  { iconKey: 'loot_gb_kagura',       w: 2, h: 3, name: '【大金】天霜神乐金铃杖', rarity: 'gold_big', baseToken: 880,  desc: '传世 6 格大金（2×3）！杖顶金环铭刻初代镇守祷文！' },
  { iconKey: 'loot_gb_mirror',       w: 2, h: 3, name: '【大金】鎏金八咫冰花镜', rarity: 'gold_big', baseToken: 960,  desc: '传世 6 格大金（2×3）！镜面浮现千年不化金雪幻景！' },
  // 小红（2×2 / 2×3）
  { iconKey: 'loot_rs_rosary',       w: 2, h: 2, name: '【小红】绯渊赤玉念珠', rarity: 'red_small',  baseToken: 1220, desc: '极品 4 格小红（2×2）！高单格天价秘宝，闭眼锁安全箱！' },
  { iconKey: 'loot_rs_ribbon',       w: 2, h: 3, name: '【小红】赤雪结缘神缎', rarity: 'red_small',  baseToken: 1380, desc: '罕见 6 格小红（2×3）！红月神力浸润的绝品织物！' },
  // 绝世大红（3×3 = 9格镇馆神宝！！可卖天价，或永久供奉神社宝殿激活永久全局光环！）
  { iconKey: 'mythic_snow_heart',    w: 3, h: 3, name: '【大红】无垢双生雪心',       rarity: 'red_big', baseToken: 1850, desc: '镇馆 9 格绝世大红（3×3）！双生冰晶中燃着绯红神核，带出去一夜暴富或永久供奉！' },
  { iconKey: 'mythic_mirror_shard',  w: 3, h: 3, name: '【大红】绯夜古神镜片',       rarity: 'red_big', baseToken: 2100, desc: '镇馆 9 格绝世大红（3×3）！与神秘小手机同源的传世圣物！' },
  { iconKey: 'mythic_maiden_crown',  w: 3, h: 3, name: '【大红】初代巫女霜冠',       rarity: 'red_big', baseToken: 2380, desc: '镇馆 9 格绝世大红（3×3）！封存于漆黑雪渊最深处的至宝王冠！' },
  // 硬核第 4 层专属暗黑 3×3 绝世大红（关闭纯爱保护并在第 4 层摸金方有概率掉落！）
  { iconKey: 'mythic_snow_heart',    w: 3, h: 3, name: '【大红·硬核】深渊绯缚神锁', rarity: 'red_big', baseToken: 2650, hardcoreOnly: true, desc: '硬核漆黑雪渊专属 3×3 暗黑大红！缠绕着不灭绯红神链的禁忌重宝！' },
  { iconKey: 'mythic_mirror_shard',  w: 3, h: 3, name: '【大红·硬核】红月欲魔圣杯', rarity: 'red_big', baseToken: 2880, hardcoreOnly: true, desc: '硬核漆黑雪渊专属 3×3 暗黑大红！盈满滚烫绯雾的古老神杯！' },
  { iconKey: 'mythic_maiden_crown',  w: 3, h: 3, name: '【大红·硬核】终焉暗雪新娘冠', rarity: 'red_big', baseToken: 3200, hardcoreOnly: true, desc: '硬核漆黑雪渊终极 3×3 镇殿大红！传说中的雪渊之主加冕圣冠！' },
];

// 绝世大红「永久供奉神社陈列柜」全局光环表
const MYTHIC_ALTAR_AURAS = {
  '【大红】无垢双生雪心':         { key: 'critRate',    val: 8,  label: '全队永久暴击率 +8%' },
  '【大红】绯夜古神镜片':         { key: 'dodgeRate',   val: 8,  label: '全队永久闪避率 +8%' },
  '【大红】初代巫女霜冠':         { key: 'lootValPct',  val: 12, label: '全队撤离估值永久 +12%' },
  '【大红·硬核】深渊绯缚神锁':     { key: 'atkPct',      val: 10, label: '全队永久正攻 +10%' },
  '【大红·硬核】红月欲魔圣杯':     { key: 'pleasurePct', val: 14, label: '全队永久反榨 +14%' },
  '【大红·硬核】终焉暗雪新娘冠':   { key: 'startShield', val: 25, label: '每战开局主战自动 +25 雪盾' },
};

// 女伴隐藏队内羁绊（编队上场即刻自动点亮生效！）
function computePartySynergies(partyNames) {
  const names = Array.isArray(partyNames) ? partyNames : [];
  const has = n => names.includes(n);
  const list = [];
  if (has('雪织') && has('雪铃')) {
    list.push({ id: 'twins', name: '双子神恩', desc: '回合末全队补衣 +6% · 奥义额外 +8%', clothEnd: 6, ultEnd: 8 });
  }
  if (has('日高舞夜') && has('西园寺爱丽莎')) {
    list.push({ id: 'noble', name: '名门双璧', desc: '暴伤 +25% · 战术换人自动触发连携追击斩！', critDmg: 25, switchStrike: true });
  }
  if (has('丰乡沙流') && has('高城紫云')) {
    list.push({ id: 'thunder', name: '热忱奔雷', desc: '全队闪避率 +10% · 二段追击率 +12%', dodgeRate: 10, comboRate: 12 });
  }
  if (has('神谷萤火') && has('织田流衣')) {
    list.push({ id: 'quiet_blade', name: '清幽剑韵', desc: '全队正攻 +14% · 攻击附带 10% 吸血', atkPct: 14, lifesteal: 10 });
  }
  if (names.length >= 3) {
    const allHyp = names.every(n => (Number(getCharRecord(n)?.催眠度) || 0) >= 80);
    const allLove = names.every(n => (Number(getCharRecord(n)?.好感度) || 0) >= 80);
    if (allHyp) {
      list.push({ id: 'crimson_res', name: '绯夜共鸣', desc: '三人深层开发！反榨暴击伤害 +30%', critDmg: 30, pleasurePct: 12 });
    } else if (allLove) {
      list.push({ id: 'pure_heart', name: '纯雪同心', desc: '三人真爱羁绊！护衣/抗快 +12% · 开局+20盾', clothResAdd: 12, pleasureResAdd: 12, startShield: 20 });
    }
  }
  return list;
}

// 离线/首局保底「雪渊漂流遗骸」彩蛋池（联网后会优先捞取真实其他玩家遗落的失落行囊！）
const OFFLINE_LOST_PACKS = [
  { nickname: '雪夜单刷佬', killer: '深渊吞欲魔主', note: '贪那只 3×3 大红多走了一格，兄弟替我带出去啊！！', item: { name: '【小红】绯渊赤玉念珠', rarity: 'red_small', iconKey: 'loot_rs_rosary', w: 2, h: 2, tokenVal: 2680, desc: '前辈摸金客在第4层战败时遗落的稀世小红！' } },
  { nickname: '纯爱战神007', killer: '缚衣魅藤妖', note: '忘带清心香囊被缠死了，这把金铃杖送给有缘人！', item: { name: '【大金】天霜神乐金铃杖', rarity: 'gold_big', iconKey: 'loot_gb_kagura', w: 2, h: 3, tokenVal: 1960, desc: '前辈在漆黑雪渊战败遗落的 6 格传世大金！' } },
  { nickname: '爱丽莎的狗', killer: '欲雾梦魔影', note: '关了纯爱护去看战败CG，东西掉这了随便拿哈哈哈！', item: { name: '【小金】双生鎏金神铃', rarity: 'gold_small', iconKey: 'loot_gs_goldbell', w: 2, h: 2, tokenVal: 1480, desc: '前辈故意赴死留下的璀璨小金神铃！' } },
];

const ENEMY_TEMPLATES_PURE = [
  { img: 'snow_wisp',     name: '雪雾游灵',     tag: '表层灵体',   weakness: 'hp',       hp: 95,  maxPleasure: 90,  atk: 15, pleasureAtk: 16, clothAtk: 14, desc: '由山雾与焦躁执念凝聚的半透明雪影。' },
  { img: 'frost_doll',    name: '霜缚丝偶',     tag: '拘束构造体', weakness: 'pleasure', hp: 114, maxPleasure: 98,  atk: 16, pleasureAtk: 21, clothAtk: 18, canBind: true, desc: '缠绕冰丝飘带的无面和风人偶，擅长束缚撕衣。' },
  { img: 'mirror_spirit', name: '镜花雪魅',     tag: '幻惑灵影',   weakness: 'pleasure', hp: 130, maxPleasure: 102, atk: 18, pleasureAtk: 25, clothAtk: 16, desc: '能映出心跳与红晕的雪镜幻影，擅长拉高快感值。' },
  { img: 'sakura_fiend',  name: '绯樱魔花灵',   tag: '精英妖花',   weakness: 'pleasure', hp: 164, maxPleasure: 118, atk: 22, pleasureAtk: 27, clothAtk: 24, canBind: true, elite: true, desc: '散发甜腻暖香的异境樱藤花灵，极具破衣威胁。' },
  { img: 'torii_warden',  name: '漆黑鸟居守卫', tag: '深渊巨灵',   weakness: 'hp',       hp: 198, maxPleasure: 145, atk: 26, pleasureAtk: 28, clothAtk: 28, canBind: true, elite: true, desc: '镇守深层雪渊的漆黑甲胄灵体，重甲刚猛。' },
];

const ENEMY_TEMPLATES_HARDCORE = [
  { img: 'frost_tentacles', name: '霜蔓触手群',   tag: '异境触手',   weakness: 'hp',       hp: 106, maxPleasure: 96,  atk: 16, pleasureAtk: 22, clothAtk: 20, canBind: true, desc: '半透明冰冷粘腻的灵脉触手群，专攻衣衫薄弱处与敏感带。' },
  { img: 'lust_phantom',    name: '欲雾梦魔影',   tag: '高危欲魔',   weakness: 'pleasure', hp: 130, maxPleasure: 102, atk: 18, pleasureAtk: 27, clothAtk: 19, canBind: true, desc: '能放大女伴每一丝羞耻与敏感燥热的绯红欲雾化身。' },
  { img: 'vine_succubus',   name: '缚衣魅藤妖',   tag: '精英拘束魔', weakness: 'pleasure', hp: 166, maxPleasure: 118, atk: 22, pleasureAtk: 30, clothAtk: 26, canBind: true, elite: true, desc: '擅长撕碎战衣、将女伴牢牢捆缚在半空反复挑逗的深殿妖藤。' },
  { img: 'abyss_lord',      name: '深渊吞欲魔主', tag: '深渊领主',   weakness: 'hp',       hp: 212, maxPleasure: 148, atk: 27, pleasureAtk: 34, clothAtk: 30, canBind: true, elite: true, desc: '汇集全樱川百年暗欲的漆黑魔主，蓄力爆发毁天灭地。' },
];

const FALLBACK_SHOP_POOL = [
  { type: 'equip', slot: 'weapon',    setId: 'sakura',  rarity: 'uncommon',   w: 1, h: 2, name: '绯樱暴裂短刃',     atk: 11, critRate: 14, critDmg: 22, price: 130, desc: '专叠暴击流！正攻 +11、暴击率 +14%、暴击伤害 +22%。' },
  { type: 'equip', slot: 'weapon',    setId: 'crimson', rarity: 'rare',       w: 1, h: 2, name: '绯月魅影权杖',     atk: 6,  pleasureAtk: 17, critRate: 10, lifesteal: 10, price: 215, desc: '反榨暴击吸血杖！反榨 +17、暴击 +10%、吸血 +10%。' },
  { type: 'equip', slot: 'armor',     setId: 'frost',   rarity: 'uncommon',   w: 2, h: 2, name: '冰丝抗裂战衣芯',   hp: 26, clothRes: 15, dodgeRate: 6, price: 125, desc: '贴合战斗装的雪灵核心，体力 +26、护衣 +15%、闪避 +6%。' },
  { type: 'equip', slot: 'armor',     setId: 'phantom', rarity: 'epic',       w: 2, h: 2, name: '雪影幻纱轻甲芯',   hp: 36, dodgeRate: 18, clothRes: 14, comboRate: 12, price: 345, desc: '闪避反击流神甲！闪避 +18%、连击追击 +12%、护衣 +14%。' },
  { type: 'equip', slot: 'lingerie',  setId: 'frost',   rarity: 'uncommon',   w: 1, h: 2, name: '纯白霜丝蕾丝内衣', hp: 14, pleasureRes: 16, clothRes: 8, dodgeRate: 5, price: 130, desc: '冰凉丝滑的贴身护敏内衬，防敏抗快感 +16%、闪避 +5%。' },
  { type: 'equip', slot: 'lingerie',  setId: 'crimson', rarity: 'rare',       w: 1, h: 2, name: '绯黑透纱诱惑束衣', pleasureAtk: 14, critRate: 12, critDmg: 18, hp: 16, price: 210, desc: '深殿透纱蕾丝束衣，反榨 +14、暴击 +12%、爆伤 +18%。' },
  { type: 'equip', slot: 'legwear',   setId: 'phantom', rarity: 'uncommon',   w: 1, h: 2, name: '黑丝吊带幻步袜',   atk: 5, pleasureAtk: 10, dodgeRate: 14, comboRate: 10, price: 145, desc: '轻盈紧致吊带黑丝！闪避 +14%、连击追击 +10%、反榨 +10。' },
  { type: 'equip', slot: 'legwear',   setId: 'sakura',  rarity: 'rare',       w: 1, h: 2, name: '朱砂赤足暴击银铃', pleasureAtk: 12, critRate: 15, critDmg: 25, pleasureRes: 12, price: 215, desc: '系于雪白脚踝的绯红银铃，暴击 +15%、爆伤 +25%！' },
  { type: 'equip', slot: 'accessory', setId: 'slayer',  rarity: 'rare',       w: 1, h: 1, name: '雪樱心眼勾玉坠',   atk: 8, critRate: 12, lifesteal: 12, ultBonus: 6, price: 195, desc: '清凉心眼勾玉！正攻 +8、暴击 +12%、吸血 +12%、奥义 +6%。' },
  { type: 'equip', slot: 'accessory', setId: 'phantom', rarity: 'epic',       w: 1, h: 1, name: '双子残影银铃簪',   hp: 26, dodgeRate: 16, comboRate: 16, ultBonus: 8, price: 315, desc: '极品残影发簪！闪避 +16%、连击率 +16%、奥义 +8%。' },
  { type: 'equip', slot: 'toy',       setId: 'crimson', rarity: 'rare',       w: 1, h: 1, name: '温热微震绯灵蛋',   pleasureAtk: 22, critRate: 14, toySelfPl: 5, ultBonus: 10, price: 245, desc: '【特殊道具】暗藏战衣内的微震灵玉！回合快感+5，换反榨 +22、暴击 +14%、奥义+10%！' },
  { type: 'equip', slot: 'toy',       setId: 'sakura',  rarity: 'epic',       w: 1, h: 1, name: '绯樱嗜欲震动环',   pleasureAtk: 18, critDmg: 35, lifesteal: 16, toySelfPl: 4, price: 355, desc: '【特殊道具】高爆伤+吸血灵环！爆伤 +35%、吸血 +16%、反榨 +18！' },
  { type: 'equip', slot: 'toy',       setId: 'crimson', rarity: 'gold_small', w: 1, h: 1, name: '双子共振红月灵珠', pleasureAtk: 30, atk: 10, critRate: 16, comboRate: 18, toySelfPl: 7, ultBonus: 14, price: 495, desc: '【小金特殊道具】高敏共振爆发！反榨+30、暴击+16%、二段追击+18%！' },
  { type: 'skill', rarity: 'uncommon', w: 1, h: 2, name: '雪影三连踏',   kind: 'pleasure', effect: 'multi_pleasure', hits: 3, power: 22, cd: 2, selfPleasure: 9, price: 145, desc: '【技能书】以玉足 3 连踩踏敏感弱点！每段独立暴击（CD 2）。' },
  { type: 'skill', rarity: 'rare',     w: 1, h: 2, name: '樱刃断魂斩',   kind: 'hp',       effect: 'execute_hp',     power: 56, cd: 2, price: 195, desc: '【技能书】残血收割绝技！敌血<45% 时威力暴涨 ×1.85（CD 2）！' },
  { type: 'skill', rarity: 'rare',     w: 1, h: 2, name: '霜裂血樱舞',   kind: 'hp',       effect: 'bleed_hp',       power: 46, bleed: 3, cd: 2, price: 185, desc: '【技能书】斩击并瞬间叠 3 层【霜裂流血】，持续溶血（CD 2）！' },
  { type: 'skill', rarity: 'rare',     w: 1, h: 2, name: '雪影见切反击', kind: 'guard',    effect: 'counter_stance', power: 34, repair: 28, cd: 3, price: 190, desc: '【技能书】获护盾+补衣且 2 回合【闪避+25% + 受击/闪避必反击】！' },
  { type: 'skill', rarity: 'epic',     w: 1, h: 2, name: '极欲绯焰催情', kind: 'pleasure', effect: 'incense_burn',   power: 68, cd: 3, selfPleasure: 12, price: 295, desc: '【技能书】轰出 68 欲念并挂 3 回合【绯焰催情】持续烧血涨欲（CD 3）！' },
  { type: 'skill', rarity: 'epic',     w: 1, h: 2, name: '幻步心眼觉醒', kind: 'util',     effect: 'evasion_focus',  power: 35, heal: 30, cd: 3, price: 285, desc: '【技能书】回血降欲并进入 2 回合【闪避+40% · 暴击+35% · 爆伤+40%】！' },
];

const VALID_EFFECTS = new Set([
  'dmg_hp', 'multi_hp', 'execute_hp', 'vamp_hp', 'bleed_hp', 'break_hp',
  'dmg_pleasure', 'multi_pleasure', 'arouse_enemy', 'incense_burn', 'weaken_enemy',
  'counter_stance', 'evasion_focus', 'heal_hp', 'calm', 'repair_cloth', 'shield', 'stun_enemy', 'unbind',
]);

// =========================================================================
// 4. 图标解析 + 进秘境即刻全量 93 份资源后台零等待预加载器
// =========================================================================
const sgPreloadState = { started: false, done: false, loaded: 0, total: 0, cache: [] };

function preloadAllSnowgateAssets() {
  if (sgPreloadState.started) return;
  const ImgCtor = (uiWin && uiWin.Image) || (typeof Image !== 'undefined' ? Image : null);
  if (!ImgCtor) return;
  sgPreloadState.started = true;

  const urls = [];
  const add = u => { if (u && !urls.includes(u)) urls.push(u); };
  const sd = state.snowgateData;
  const party = Array.isArray(sd?.partyIds) ? sd.partyIds : [];
  // 优先级 1：出战女伴立绘 + 6 张背景 + 全部 48 枚图标（开箱搜物品零等待！）
  party.forEach(nm => {
    const k = BATTLE_SPRITE_KEY[nm];
    if (k) ['normal', 'damaged', 'defeated'].forEach(st => add(`${GH_REPO_BASE}assets/battle/${k}_${st}.webp`));
  });
  ['floor_1', 'floor_2', 'floor_3', 'floor_4', 'battle_normal', 'battle_elite'].forEach(bg => add(`${GH_REPO_BASE}assets/battle/bg/${bg}.webp`));
  LOOT_POOL.forEach(x => add(getIconUrl(x.iconKey)));
  CONSUMABLE_CATALOG.forEach(x => add(getIconUrl(x.iconKey)));
  [
    'eq_weapon_blade', 'eq_weapon_staff', 'eq_weapon_gun',
    'eq_armor_plate', 'eq_armor_dress', 'eq_armor_silk',
    'eq_lingerie_dark', 'eq_lingerie_strap', 'eq_lingerie_white',
    'eq_leg_anklet', 'eq_leg_white', 'eq_leg_black',
    'eq_acc_hairpin', 'eq_acc_bell', 'eq_acc_jade',
    'eq_toy_beads', 'eq_toy_ring', 'eq_toy_vibe',
    'skill_hp', 'skill_pleasure', 'skill_arouse', 'skill_heal', 'skill_guard', 'skill_util',
  ].forEach(ik => add(getIconUrl(ik)));
  // 优先级 2：9 只魔物大图 + 其余女伴战斗立绘
  [...ENEMY_TEMPLATES_PURE, ...ENEMY_TEMPLATES_HARDCORE].forEach(e => add(`${GH_REPO_BASE}assets/battle/enemies/${e.img}.webp`));
  Object.values(BATTLE_SPRITE_KEY).forEach(k => ['normal', 'damaged', 'defeated'].forEach(st => add(`${GH_REPO_BASE}assets/battle/${k}_${st}.webp`)));

  sgPreloadState.total = urls.length;
  sgPreloadState.loaded = 0;
  let cursor = 0;
  const CONCURRENCY = 8;

  const updateBadgeDom = () => {
    if (!uiDoc) return;
    const pill = uiDoc.getElementById('sg-preload-pill');
    if (!pill) return;
    if (sgPreloadState.done) {
      pill.style.display = 'none';
    } else {
      pill.textContent = `预载 ${sgPreloadState.loaded}/${sgPreloadState.total}`;
    }
  };

  const next = () => {
    if (cursor >= urls.length) {
      if (sgPreloadState.loaded >= sgPreloadState.total) {
        sgPreloadState.done = true;
        updateBadgeDom();
      }
      return;
    }
    const u = urls[cursor++];
    const img = new ImgCtor();
    img.decoding = 'async';
    const finish = () => {
      sgPreloadState.loaded++;
      if (sgPreloadState.loaded >= sgPreloadState.total) sgPreloadState.done = true;
      updateBadgeDom();
      next();
    };
    img.onload = finish;
    img.onerror = finish;
    img.src = u;
    sgPreloadState.cache.push(img);
  };
  for (let i = 0; i < Math.min(CONCURRENCY, urls.length); i++) next();
}
function getBattleSpriteUrl(name, stateName = 'normal') {
  const key = BATTLE_SPRITE_KEY[name];
  return key ? `${GH_REPO_BASE}assets/battle/${key}_${stateName}.webp` : '';
}
function getIconUrl(iconKey) {
  return iconKey ? `${GH_REPO_BASE}assets/battle/icons/${iconKey}.webp` : '';
}
function resolveEquipIconKey(item) {
  if (item?.iconKey) return item.iconKey;
  const slot = item?.slot || 'weapon';
  const setId = item?.setId || '';
  const nm = String(item?.name || '');
  if (slot === 'weapon') {
    if (nm.includes('杖') || nm.includes('铃') || nm.includes('扇') || setId === 'crimson') return 'eq_weapon_staff';
    if (nm.includes('枪') || nm.includes('镰') || setId === 'agile') return 'eq_weapon_gun';
    return 'eq_weapon_blade';
  }
  if (slot === 'armor') {
    if (nm.includes('铠') || nm.includes('甲') || setId === 'slayer') return 'eq_armor_plate';
    if (nm.includes('蕾丝') || nm.includes('哥特') || setId === 'crimson') return 'eq_armor_dress';
    return 'eq_armor_silk';
  }
  if (slot === 'lingerie') {
    if (nm.includes('黑') || nm.includes('红') || nm.includes('透') || setId === 'crimson') return 'eq_lingerie_dark';
    if (nm.includes('束') || nm.includes('绑') || setId === 'agile') return 'eq_lingerie_strap';
    return 'eq_lingerie_white';
  }
  if (slot === 'legwear') {
    if (nm.includes('脚环') || nm.includes('铃') || nm.includes('赤足') || setId === 'frost') return 'eq_leg_anklet';
    if (nm.includes('白') || nm.includes('足袋') || setId === 'slayer') return 'eq_leg_white';
    return 'eq_leg_black';
  }
  if (slot === 'accessory') {
    if (nm.includes('簪') || nm.includes('樱') || setId === 'crimson') return 'eq_acc_hairpin';
    if (nm.includes('铃') || nm.includes('耳') || setId === 'agile') return 'eq_acc_bell';
    return 'eq_acc_jade';
  }
  if (slot === 'toy') {
    if (nm.includes('珠') || nm.includes('链') || setId === 'agile') return 'eq_toy_beads';
    if (nm.includes('环') || nm.includes('夹') || setId === 'frost') return 'eq_toy_ring';
    return 'eq_toy_vibe';
  }
  return 'eq_weapon_blade';
}
function resolveSkillIconKey(sk) {
  if (sk?.iconKey) return sk.iconKey;
  const eff = sk?.effect || '';
  if (eff === 'dmg_pleasure' || eff === 'multi_pleasure') return 'skill_pleasure';
  if (eff === 'arouse_enemy' || eff === 'incense_burn' || eff === 'weaken_enemy') return 'skill_arouse';
  if (eff === 'heal_hp' || eff === 'calm') return 'skill_heal';
  if (eff === 'repair_cloth' || eff === 'shield' || eff === 'counter_stance') return 'skill_guard';
  if (eff === 'stun_enemy' || eff === 'unbind' || eff === 'evasion_focus') return 'skill_util';
  return 'skill_hp';
}
function resolveAnyItemIcon(it) {
  if (!it) return 'loot_snow_shard';
  if (it.iconKey) return it.iconKey;
  if (it.lootKind === 'gear' || it.type === 'equip') return resolveEquipIconKey(it);
  if (it.lootKind === 'skill_book' || it.type === 'skill') return resolveSkillIconKey(it);
  return 'loot_snow_shard';
}
function renderItemIconHtml(iconKey, fallbackSvg = 'snow', sizeCls = '') {
  const url = getIconUrl(iconKey);
  return `<span class="sg-ico-box ${sizeCls}"><img src="${esc(url)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';"><span class="sg-ico-fb" style="display:none;">${svgIcon(fallbackSvg)}</span></span>`;
}
function getCharVisualState(m) {
  if (!m) return 'normal';
  if (m.hp <= 0 || m.out || m.cloth <= 0) return 'defeated';
  if (m.cloth < 45 || m.pleasure >= 70) return 'damaged';
  return 'normal';
}

// =========================================================================
// 5. 2D 空间网格背包算法引擎（支持 1×1 / 1×2 / 2×2 / 2×3 / 3×3 + 旋转 + 自动整理）
// =========================================================================
function createGrid(cols, rows) {
  return { cols, rows, items: [] };
}
function getItemDims(item) {
  let w = Number(item?.w) || 0;
  let h = Number(item?.h) || 0;
  if (!w || !h) {
    if (isBigRedRarity(item?.rarity)) { w = 3; h = 3; }
    else if (item?.rarity === 'gold_big' || item?.rarity === 'red_small') { w = 2; h = 3; }
    else if (isGoldRarity(item?.rarity) || item?.rarity === 'epic') { w = 2; h = 2; }
    else if (item?.lootKind === 'gear' || item?.type === 'equip') {
      const sm = EQUIP_SLOT_MAP[item?.slot];
      w = sm ? sm.w : 1; h = sm ? sm.h : 2;
    } else if (item?.lootKind === 'skill_book' || item?.type === 'skill' || item?.rarity === 'rare') {
      w = 1; h = 2;
    } else { w = 1; h = 1; }
  }
  return { w, h };
}
function buildOccMatrix(grid, ignoreId = '') {
  const mat = Array.from({ length: grid.rows }, () => Array(grid.cols).fill(false));
  for (const it of (grid.items || [])) {
    if (it.id === ignoreId) continue;
    for (let dy = 0; dy < it.h; dy++) {
      for (let dx = 0; dx < it.w; dx++) {
        const ny = it.y + dy, nx = it.x + dx;
        if (ny >= 0 && ny < grid.rows && nx >= 0 && nx < grid.cols) mat[ny][nx] = true;
      }
    }
  }
  return mat;
}
function canPlaceAt(grid, w, h, x, y, ignoreId = '') {
  if (x < 0 || y < 0 || x + w > grid.cols || y + h > grid.rows) return false;
  const mat = buildOccMatrix(grid, ignoreId);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (mat[y + dy][x + dx]) return false;
    }
  }
  return true;
}
function findFreeSpot(grid, w, h, allowRotate = true, ignoreId = '') {
  const mat = buildOccMatrix(grid, ignoreId);
  const tryOrient = (cw, ch, rotated) => {
    for (let y = 0; y <= grid.rows - ch; y++) {
      for (let x = 0; x <= grid.cols - cw; x++) {
        let ok = true;
        for (let dy = 0; dy < ch && ok; dy++) {
          for (let dx = 0; dx < cw; dx++) {
            if (mat[y + dy][x + dx]) { ok = false; break; }
          }
        }
        if (ok) return { x, y, w: cw, h: ch, rotated };
      }
    }
    return null;
  };
  const first = tryOrient(w, h, false);
  if (first) return first;
  if (allowRotate && w !== h) return tryOrient(h, w, true);
  return null;
}
function placeItemAuto(grid, rawItem) {
  const dims = getItemDims(rawItem);
  const spot = findFreeSpot(grid, dims.w, dims.h, true);
  if (!spot) return false;
  const placed = Object.assign({}, rawItem, { x: spot.x, y: spot.y, w: spot.w, h: spot.h });
  grid.items.push(placed);
  return placed;
}
function removeItemFromGrid(grid, id) {
  const idx = (grid.items || []).findIndex(x => x.id === id);
  if (idx < 0) return null;
  return grid.items.splice(idx, 1)[0];
}
function rotateItemInGrid(grid, id) {
  const it = (grid.items || []).find(x => x.id === id);
  if (!it) return { ok: false, msg: '未找到物品' };
  if (it.w === it.h) return { ok: false, msg: '正方形物品无需旋转' };
  const nw = it.h, nh = it.w;
  if (canPlaceAt(grid, nw, nh, it.x, it.y, it.id)) {
    it.w = nw; it.h = nh;
    return { ok: true };
  }
  const spot = findFreeSpot(grid, nw, nh, false, it.id);
  if (spot) {
    it.x = spot.x; it.y = spot.y; it.w = nw; it.h = nh;
    return { ok: true };
  }
  return { ok: false, msg: '当前网格空间不足以旋转，先挪开或丢弃杂物！' };
}
function autoPackGrid(grid) {
  const sorted = [...(grid.items || [])].sort((a, b) => (b.w * b.h) - (a.w * a.h) || (b.tokenVal || 0) - (a.tokenVal || 0));
  const temp = createGrid(grid.cols, grid.rows);
  for (const it of sorted) {
    if (!placeItemAuto(temp, it)) return false;
  }
  grid.items = temp.items;
  return true;
}
function countUsedCells(grid) {
  return (grid.items || []).reduce((s, it) => s + (it.w || 1) * (it.h || 1), 0);
}

// =========================================================================
// 6. 状态初始化、角色属性与旧存档无损升级
// =========================================================================
let sgUi = {
  tab: 'camp',
  inspectChar: '',
  inspectTab: 'equips',
  battleSubMenu: '',
  shopLoading: false,
  stsApiLoading: false,
  toast: '',
  toastTimer: null,
  showPureConfirm: false,
  selectedGridItem: null, // { zone: 'container'|'safe'|'bag', id }
  bigRedFlash: null,      // { name, tokenVal, seq }
  showRankModal: false,
  rankTab: 'wealth',      // 'wealth' | 'hardcore' | 'collector'
  rankLoading: false,
  rankData: null,         // { wealth, hardcore, collector, totalPlayers, updatedAt }
  rankError: '',
  showRankCfg: false,
  inspectSlotFilter: 'all',
  skillTipIdx: -1,
  selectedRisks: [],
  buyInsurance: false,
  draftNick: null,
  draftRankUrl: null,
  draftLostNote: '',
};

// 极速局部刷新：只更新 .screen-body，绝不销毁手机 90° 旋转层，不闪屏不重置滚动条！
function sgRender(full = false) {
  if (!full && typeof patchAppBody === 'function' && state.isOpen && state.activeApp === 'snowgate') {
    patchAppBody('snowgate', renderSnowgate());
    return;
  }
  render();
}

let searchAnimTimer = null;
let battleTimers = [];
let lockpickTimer = null;

function clearSearchTimer() {
  if (searchAnimTimer) { clearInterval(searchAnimTimer); searchAnimTimer = null; }
}
function clearLockpickTimer() {
  if (lockpickTimer) { clearInterval(lockpickTimer); lockpickTimer = null; }
}
function clearBattleTimers() {
  battleTimers.forEach(t => clearTimeout(t));
  battleTimers = [];
}
function pushBattleTimer(fn, ms) {
  const t = setTimeout(() => {
    battleTimers = battleTimers.filter(x => x !== t);
    fn();
  }, ms);
  battleTimers.push(t);
  return t;
}

function showSgToast(msg) {
  sgUi.toast = String(msg || '');
  if (sgUi.toastTimer) clearTimeout(sgUi.toastTimer);
  sgRender();
  sgUi.toastTimer = setTimeout(() => {
    sgUi.toast = '';
    sgUi.toastTimer = null;
    // 仅原地移除 Toast DOM，绝不重绘整页导致玩家正在输入的昵称/网址被清空失焦！
    try { uiDoc?.querySelector?.('.sg-toast')?.remove(); } catch {}
  }, 2400);
}

function getDefaultMetaForChar(name) {
  if (CHAR_BATTLE_META[name]) return CHAR_BATTLE_META[name];
  return {
    title: '异境契约女伴', outfit: '雪夜星纹战斗礼装', baseHp: 112, baseAtk: 14, basePleasureAtk: 13,
    skills: [
      { id: `gen_${name}_1`, name: '星芒连击', kind: 'hp', effect: 'dmg_hp', power: 36, cd: 0, desc: '利落的异境连击，造成 36 点退治伤害。' },
      { id: `gen_${name}_2`, name: '魅影贴身反榨', kind: 'pleasure', effect: 'dmg_pleasure', power: 48, cd: 2, selfPleasure: 10, desc: '主动贴近撩拨，造成 48 点欲念伤害。' },
      { id: `gen_${name}_3`, name: '迅捷挣脱', kind: 'util', effect: 'unbind', power: 28, cd: 1, desc: '解除【拘束】并反击 28 点伤害。' },
    ],
  };
}

function getAllCandidateCharNames() {
  const list = [...FIXED_CHAR_NAMES];
  const others = typeof getOtherCharNames === 'function' ? getOtherCharNames() : [];
  ['雪织', '雪铃', ...others].forEach(n => {
    const clean = String(n || '').trim();
    if (clean && !list.includes(clean)) list.push(clean);
  });
  return list;
}

function isCharConquered(name) {
  const rec = getCharRecord(name);
  if (!rec) return false;
  const aff = Number(rec.好感度) || 0;
  const hyp = Number(rec.催眠度) || 0;
  if (name === '雪织' || name === '雪铃') return aff >= 60 || hyp >= 80;
  return aff >= 80 || hyp >= 80;
}

function getSafeBoxTier(lv) { return SAFEBOX_TIERS[Math.max(0, Math.min(SAFEBOX_TIERS.length - 1, (Number(lv) || 1) - 1))]; }
function getBagTier(lv)     { return BAG_TIERS[Math.max(0, Math.min(BAG_TIERS.length - 1, (Number(lv) || 1) - 1))]; }

function ensureSnowgateData() {
  if (!state.snowgateData || typeof state.snowgateData !== 'object') {
    state.snowgateData = {
      pureLoveGuard: true,
      shopLevel: 1,
      safeBoxLv: 1,
      bagLv: 1,
      maxClearedFloor: 1,
      partyIds: [],
      roster: {},
      ownedEquips: [],
      ownedSkills: [],
      consumables: { holy_water: 2, repair_silk: 2, calm_incense: 1 },
      shopStock: [],
      stash: [],
      stats: { runs: 0, extracts: 0, sexWins: 0, mythicNames: [] },
      activeRun: null,
      savedRun: null,
      lastResult: null,
    };
  }
  const sd = state.snowgateData;
  if (typeof sd.pureLoveGuard !== 'boolean') sd.pureLoveGuard = true;
  sd.shopLevel = Math.max(1, Math.min(5, Number(sd.shopLevel) || 1));
  // 兼容旧存档安全箱/背包升级字段
  if (!sd.safeBoxLv) sd.safeBoxLv = Math.max(1, Math.min(5, Number(sd.safeBoxSlots) || 1));
  if (!sd.bagLv) {
    const oldBag = Number(sd.bagSlots) || 6;
    sd.bagLv = oldBag >= 24 ? 5 : oldBag >= 18 ? 4 : oldBag >= 14 ? 3 : oldBag >= 10 ? 2 : 1;
  }
  sd.safeBoxLv = Math.max(1, Math.min(5, Number(sd.safeBoxLv) || 1));
  sd.bagLv = Math.max(1, Math.min(5, Number(sd.bagLv) || 1));
  sd.maxClearedFloor = Math.max(1, Math.min(4, Number(sd.maxClearedFloor) || 1));
  if (!Array.isArray(sd.partyIds)) sd.partyIds = [];
  if (!sd.roster || typeof sd.roster !== 'object') sd.roster = {};
  if (!Array.isArray(sd.ownedEquips)) sd.ownedEquips = [];
  if (!Array.isArray(sd.ownedSkills)) sd.ownedSkills = [];
  if (!sd.consumables || typeof sd.consumables !== 'object') sd.consumables = { holy_water: 2, repair_silk: 2, calm_incense: 1 };
  if (!sd.levelCards || typeof sd.levelCards !== 'object') sd.levelCards = { lv_card_1: 0, lv_card_3: 0, lv_card_team: 0 };
  if (!sd.keycards || typeof sd.keycards !== 'object') sd.keycards = { blue_card: 0, red_card: 0 };
  if (!Array.isArray(sd.contracts) || !sd.contracts.length) sd.contracts = rollShrineContracts();
  if (!Array.isArray(sd.stash)) sd.stash = [];
  if (!Array.isArray(sd.enshrinedMythics)) sd.enshrinedMythics = [];
  if (!Array.isArray(sd.localRecords)) sd.localRecords = [];
  if (!sd.rankCfg || typeof sd.rankCfg !== 'object') {
    sd.rankCfg = {
      apiUrl: DEFAULT_RANK_API_URL,
      nickname: '',
      playerId: `sg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    };
  }
  if (!sd.rankCfg.playerId) sd.rankCfg.playerId = `sg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  if (!sd.rankCfg.apiUrl && DEFAULT_RANK_API_URL) sd.rankCfg.apiUrl = DEFAULT_RANK_API_URL;
  if (!sd.stats || typeof sd.stats !== 'object') sd.stats = { runs: 0, extracts: 0, sexWins: 0, mythicNames: [] };
  if (!Array.isArray(sd.stats.mythicNames)) sd.stats.mythicNames = [];
  if (!Array.isArray(sd.shopStock) || !sd.shopStock.length) sd.shopStock = buildOfflineShopStock(sd.shopLevel);
  if (sd.activeRun) migrateRunIfLegacy(sd.activeRun, sd);
  return sd;
}

function makeEmptyRunBuffs() {
  return {
    atkPct: 0, pleasurePct: 0, clothResAdd: 0, pleasureResAdd: 0, ultPerTurn: 0, killHeal: 0,
    critRate: 0, critDmg: 0, dodgeRate: 0, lifesteal: 0, comboRate: 0,
    startShield: 0, bleedOnHit: 0, burnOnPl: 0,
  };
}

function migrateRunIfLegacy(run, sd) {
  if (!run) return;
  const sbTier = getSafeBoxTier(sd.safeBoxLv);
  const bgTier = getBagTier(sd.bagLv);
  if (!run.safeBoxGrid || !Array.isArray(run.safeBoxGrid.items)) {
    const g = createGrid(sbTier.cols, sbTier.rows);
    (Array.isArray(run.safeBox) ? run.safeBox : []).forEach(it => placeItemAuto(g, it));
    run.safeBoxGrid = g;
  }
  if (!run.bagGrid || !Array.isArray(run.bagGrid.items)) {
    const g = createGrid(bgTier.cols, bgTier.rows);
    (Array.isArray(run.bag) ? run.bag : []).forEach(it => placeItemAuto(g, it));
    run.bagGrid = g;
  }
  if (!run.map || !run.map.cells || Array.isArray(run.map.cells)) {
    run.map = createInfiniteMap(run.map?.floor || 1);
  }
  if (!Array.isArray(run.battleRecords)) run.battleRecords = [];
  if (!Array.isArray(run.highlights)) run.highlights = [];
  if (typeof run.crystals !== 'number') run.crystals = 80;
  if (!Array.isArray(run.relics)) run.relics = [];
  if (!Array.isArray(run.synergies)) run.synergies = computePartySynergies((run.team || []).map(t => t.name));
  if (!Array.isArray(run.riskIds)) run.riskIds = [];
  if (typeof run.riskValBonusPct !== 'number') run.riskValBonusPct = 0;
  if (typeof run.insured !== 'boolean') run.insured = false;
  if (typeof run.bountyMult !== 'number') run.bountyMult = 1.0;
  if (typeof run.bossKilled !== 'boolean') run.bossKilled = false;
  if (typeof run.baronsKilled !== 'number') run.baronsKilled = 0;
  if (typeof run.damagedEliteWins !== 'number') run.damagedEliteWins = 0;
  if (typeof run.craftCount !== 'number') run.craftCount = 0;
  run.buffs = Object.assign(makeEmptyRunBuffs(), run.buffs || {});
  if (!Array.isArray(run.prefetchedEncounters)) run.prefetchedEncounters = [];
}

function saveSnowgateData() {
  ensureSnowgateData();
  syncPhoneToChatMetadata();
}

function makeEmptyEquips() {
  return { weapon: null, armor: null, lingerie: null, legwear: null, accessory: null, toy: null };
}
function ensureRosterEntry(name) {
  const sd = ensureSnowgateData();
  if (!sd.roster[name] || typeof sd.roster[name] !== 'object') {
    const meta = getDefaultMetaForChar(name);
    sd.roster[name] = { lv: 1, exp: 0, skills: meta.skills.map(s => Object.assign({}, s)), equips: makeEmptyEquips() };
  }
  const r = sd.roster[name];
  r.lv = Math.max(1, Number(r.lv) || 1);
  r.exp = Math.max(0, Number(r.exp) || 0);
  if (!Array.isArray(r.skills) || !r.skills.length) r.skills = getDefaultMetaForChar(name).skills.map(s => Object.assign({}, s));
  if (!r.equips || typeof r.equips !== 'object') r.equips = makeEmptyEquips();
  EQUIP_SLOT_KEYS.forEach(k => { if (r.equips[k] === undefined) r.equips[k] = null; });
  return r;
}
function getExpNeedForLevel(lv) { return 60 + (Math.max(1, lv) - 1) * 45; }

function getEnshrinedBonuses(sd) {
  const b = { critRate: 0, dodgeRate: 0, lootValPct: 0, atkPct: 0, pleasurePct: 0, startShield: 0 };
  (sd?.enshrinedMythics || []).forEach(nm => {
    const aura = MYTHIC_ALTAR_AURAS[nm];
    if (aura && typeof b[aura.key] === 'number') b[aura.key] += aura.val;
  });
  return b;
}

function getEquipEnhanceCost(eq) {
  const lv = Math.max(0, Number(eq?.enhLv) || 0);
  if (lv >= 5) return 0;
  return 70 + lv * 65;
}

function getEquipDismantleVal(eq) {
  const rm = RARITY_META[eq?.rarity] || RARITY_META.common;
  const enh = Math.max(0, Number(eq?.enhLv) || 0);
  return Math.max(25, Math.round((Number(eq?.price) || (65 * rm.mult)) * 0.42 + enh * 35));
}

// 实时将营地名册装备/技能/等级同步刷新到正在探索中的实战小队成员（保留营火淬技强化！）
function syncRunMemberFromRoster(charName) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || !charName) return;
  const m = (run.team || []).find(t => t.name === charName);
  if (!m) return;
  const r = ensureRosterEntry(charName);
  const st = computeMemberStats(charName);
  const oldMaxHp = m.maxHp || st.maxHp;
  m.lv = st.lv;
  m.maxHp = st.maxHp;
  if (!m.out) {
    if (st.maxHp > oldMaxHp) m.hp = Math.min(st.maxHp, m.hp + (st.maxHp - oldMaxHp));
    else m.hp = Math.min(st.maxHp, Math.max(1, m.hp));
  }
  m.atk = st.atk;
  m.pleasureAtk = st.pleasureAtk;
  m.clothRes = st.clothRes;
  m.pleasureRes = st.pleasureRes;
  m.critRate = st.critRate;
  m.critDmg = st.critDmg;
  m.dodgeRate = st.dodgeRate;
  m.lifesteal = st.lifesteal;
  m.comboRate = st.comboRate;
  m.ultBonus = st.ultBonus;
  m.toySelfPl = st.toySelfPl;
  m.setCounts = st.setCounts;
  m.activeSets = st.activeSets;
  m.equippedBrief = st.equippedBrief;
  // 保留营火已淬炼的技能威力强化与冷却状态
  const oldSkMap = new Map((m.skills || []).map(s => [s.id || s.name, s]));
  m.skills = r.skills.slice(0, 4).map(s => {
    const prev = oldSkMap.get(s.id || s.name);
    return prev
      ? Object.assign({}, s, { name: prev.name, power: prev.power, upgradeLv: prev.upgradeLv || 0, curCd: prev.curCd || 0 })
      : Object.assign({}, s, { curCd: 0 });
  });
}

function equipGridGearInRun(zone, itemId, charName) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || run.battle) return false;
  const fromGrid = findGridByZone(run, zone);
  const it = fromGrid?.items?.find(x => x.id === itemId);
  if (!it || it.lootKind !== 'gear') return false;
  if (zone === 'container' && !it.revealed) { showSgToast('该装备尚未鉴定完毕！'); return false; }
  const targetName = charName || run.team[run.activeIdx]?.name;
  if (!targetName) return false;

  removeItemFromGrid(fromGrid, it.id);
  const clean = Object.assign({}, it);
  delete clean.x; delete clean.y; delete clean.revealed; delete clean.searching; delete clean.justRevealed; delete clean.progress; delete clean.searchMs; delete clean.accMs;
  const r = ensureRosterEntry(targetName);
  const slot = clean.slot || 'weapon';
  if (r.equips[slot]) sd.ownedEquips.push(r.equips[slot]);
  r.equips[slot] = clean;
  syncRunMemberFromRoster(targetName);
  sgUi.selectedGridItem = null;
  SnowgateSFX.place();
  run.log.unshift(`🛡️ 战地换装：${targetName} 现场换上了「${clean.name}」！`);
  saveSnowgateData();
  showSgToast(`已为${targetName}现场穿戴「${clean.name}」（旧装备已安全收进装备库）！`);
  return true;
}

function learnGridSkillInRun(zone, itemId, charName) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || run.battle) return false;
  const fromGrid = findGridByZone(run, zone);
  const it = fromGrid?.items?.find(x => x.id === itemId);
  if (!it || it.lootKind !== 'skill_book') return false;
  if (zone === 'container' && !it.revealed) { showSgToast('该技能书尚未鉴定完毕！'); return false; }
  const targetName = charName || run.team[run.activeIdx]?.name;
  if (!targetName) return false;
  const r = ensureRosterEntry(targetName);
  if (r.skills.length >= 4) {
    showSgToast(`${targetName}技能槽已满 4 格！点右上「换装/换技 → 技能槽」先卸下 1 个旧技能回库吧！`);
    return false;
  }
  removeItemFromGrid(fromGrid, it.id);
  const clean = Object.assign({}, it, { curCd: 0 });
  delete clean.x; delete clean.y; delete clean.revealed; delete clean.searching; delete clean.justRevealed; delete clean.progress; delete clean.searchMs; delete clean.accMs;
  r.skills.push(clean);
  syncRunMemberFromRoster(targetName);
  sgUi.selectedGridItem = null;
  SnowgateSFX.heal();
  run.log.unshift(`📜 战地领悟：${targetName} 现场学会了新技能「${clean.name}」！`);
  saveSnowgateData();
  showSgToast(`${targetName}现场学会了新技能「${clean.name}」！`);
  return true;
}

async function enhanceEquippedItem(charName, slotKey) {
  const sd = ensureSnowgateData();
  const r = ensureRosterEntry(charName);
  const eq = r.equips?.[slotKey];
  if (!eq) return;
  const lv = Math.max(0, Number(eq.enhLv) || 0);
  if (lv >= 5) { showSgToast(`「${eq.name}」已强化至满级 +5！`); return; }
  const cost = getEquipEnhanceCost(eq);
  const pf = getProfileDataFromMvu();
  if (pf.tokens < cost) { showSgToast(`系统代币不足（强化需 ✦${cost}）！`); return; }
  await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - cost); });
  eq.enhLv = lv + 1;
  syncRunMemberFromRoster(charName);
  SnowgateSFX.reveal('gold_small');
  saveSnowgateData();
  showSgToast(`⚒️ 强化成功！「${eq.name}」跃升至 +${eq.enhLv}（基础属性 +${eq.enhLv * 15}%）！`);
}

async function dismantleOwnedEquip(eqId) {
  const sd = ensureSnowgateData();
  const idx = sd.ownedEquips.findIndex(x => x.id === eqId);
  if (idx < 0) return;
  const eq = sd.ownedEquips.splice(idx, 1)[0];
  const val = getEquipDismantleVal(eq);
  await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + val; });
  SnowgateSFX.reveal('uncommon');
  saveSnowgateData();
  showSgToast(`♻️ 分解闲置装备「${eq.name}」，回收 ✦${val} 系统代币！`);
}

async function batchDismantleLowEquips() {
  const sd = ensureSnowgateData();
  const lowSet = new Set(['common', 'uncommon', 'rare']);
  let cnt = 0, total = 0;
  sd.ownedEquips = sd.ownedEquips.filter(eq => {
    if (lowSet.has(eq.rarity || 'common') && !(Number(eq.enhLv) > 0)) {
      cnt++;
      total += getEquipDismantleVal(eq);
      return false;
    }
    return true;
  });
  if (!cnt) { showSgToast('装备库中没有未强化的白/绿/蓝低阶闲置装备可分解！'); return; }
  await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + total; });
  SnowgateSFX.reveal('gold_small');
  saveSnowgateData();
  showSgToast(`♻️ 一键分解 ${cnt} 件低阶装备，净赚 +✦${total.toLocaleString()} 系统代币！`);
}

function enshrineMythicFromStash(stashId) {
  const sd = ensureSnowgateData();
  const idx = sd.stash.findIndex(x => x.id === stashId);
  if (idx < 0) return;
  const it = sd.stash[idx];
  const aura = MYTHIC_ALTAR_AURAS[it.name];
  if (!aura) { showSgToast('仅限 3×3 绝世大红可供奉入神社陈列柜！'); return; }
  if (sd.enshrinedMythics.includes(it.name)) { showSgToast(`「${it.name}」已在陈列柜供奉生效，这件拿去卖天价吧！`); return; }
  sd.stash.splice(idx, 1);
  sd.enshrinedMythics.push(it.name);
  if (!sd.stats.mythicNames.includes(it.name)) sd.stats.mythicNames.push(it.name);
  SnowgateSFX.ultimate();
  saveSnowgateData();
  showSgToast(`⛩️ 供奉成功！「${it.name}」永久入驻神社宝殿：${aura.label}！`);
}

// =========================================================================
// 6.5 云端全服雪渊排行榜（Cloudflare Workers + KV）& 异步失落行囊客户端
// =========================================================================
function getEffectiveRankApiUrl(sd) {
  const raw = String(sd?.rankCfg?.apiUrl || DEFAULT_RANK_API_URL || '').trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(raw) ? raw : '';
}

async function fetchOnlineLeaderboard(forceToast = false) {
  const sd = ensureSnowgateData();
  const base = getEffectiveRankApiUrl(sd);
  if (!base) {
    sgUi.rankData = null;
    sgUi.rankError = '尚未配置云端排行榜网址，当前展示「本地个人雪渊殿堂」（点右上角【联网设置】填入 Worker 网址即可直连全服榜）。';
    sgUi.rankLoading = false;
    sgRender();
    return;
  }
  sgUi.rankLoading = true;
  sgUi.rankError = '';
  sgRender();
  try {
    const resp = await fetch(`${base}/api/rank`, { method: 'GET', cache: 'no-store' });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    sgUi.rankData = data;
    sgUi.rankError = '';
    if (forceToast) showSgToast('全服雪渊排行榜已刷新！');
  } catch (err) {
    sgUi.rankError = `云端拉取失败（${err?.message || '网络不可达'}），已切换显示本地记录。`;
  } finally {
    sgUi.rankLoading = false;
    sgRender();
  }
}

async function testRankApiConnection(urlInput) {
  const sd = ensureSnowgateData();
  const clean = String(urlInput || '').trim().replace(/\/+$/, '');
  sd.rankCfg.apiUrl = clean;
  saveSnowgateData();
  if (!clean) {
    sgUi.rankData = null;
    sgUi.rankError = '已清空云端地址，当前使用本地殿堂模式。';
    showSgToast('已切回本地殿堂模式');
    return;
  }
  if (!/^https?:\/\//i.test(clean)) { showSgToast('网址请以 https:// 开头！'); return; }
  sgUi.rankLoading = true;
  sgRender();
  try {
    const resp = await fetch(`${clean}/api/ping`, { method: 'GET', cache: 'no-store' });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    sgUi.showRankCfg = false;
    showSgToast('🎉 云端雪渊排行榜连通成功！');
    await fetchOnlineLeaderboard(false);
  } catch (err) {
    sgUi.rankLoading = false;
    sgUi.rankError = `连接测试失败：${err?.message || '无法访问该地址，请确认 Worker 已部署并绑定 SNOWGATE_KV'}`;
    sgRender();
  }
}

async function submitFloor4ResultToLeaderboard(res, nicknameInput) {
  const sd = ensureSnowgateData();
  if (!res || res.outcome !== 'extract' || res.floor < 4) {
    showSgToast('仅限第 4 层【漆黑雪渊】成功撤离的收获可上传冲榜！');
    return;
  }
  const nick = String(nicknameInput || sd.rankCfg.nickname || '').trim().slice(0, 14) || '雪渊摸金客';
  sd.rankCfg.nickname = nick;
  saveSnowgateData();

  const base = getEffectiveRankApiUrl(sd);
  if (!base) {
    sgUi.showRankModal = true;
    sgUi.showRankCfg = true;
    sgUi.rankError = '本趟第 4 层战绩已存入本地殿堂！填入 Cloudflare Worker 网址后即可一键传上全服榜。';
    sgRender();
    return;
  }
  sgUi.rankLoading = true;
  sgRender();
  try {
    const mythicNames = (res.securedLoot || []).filter(x => isBigRedRarity(x.rarity)).map(x => x.name);
    // 兼容云端 Worker 单件校验阈值：若多倍词条+Boss+共鸣叠加使单件超 16000，按安全分片拆分且总和分毫不差！
    const itemsDigest = [];
    for (const x of (res.securedLoot || [])) {
      let rem = Math.max(0, Math.round(Number(x.tokenVal) || 0));
      let part = 0;
      while (rem > 16000) {
        itemsDigest.push({ name: part === 0 ? x.name : `${x.name}·赏金加成`, rarity: x.rarity, tokenVal: 16000 });
        rem -= 16000;
        part++;
      }
      if (rem > 0 || part === 0) {
        itemsDigest.push({ name: part === 0 ? x.name : `${x.name}·赏金加成`, rarity: x.rarity, tokenVal: rem });
      }
    }
    const payload = {
      floor: res.floor,
      playerId: sd.rankCfg.playerId,
      runId: res.runId || `run_${Date.now()}`,
      nickname: nick,
      totalTokens: res.totalTokens,
      bountyMult: res.bountyMult || 1,
      bossKilled: Boolean(res.bossKilled),
      hardcore: !res.pureLoveGuard,
      mythicCount: mythicNames.length,
      mythicNames,
      party: (res.teamSnap || []).map(t => t.name).slice(0, 3),
      kills: res.kills || 0,
      sexWins: res.sexWins || 0,
      steps: res.steps || 1,
      durationSec: res.durationSec || 60,
      itemsDigest,
    };
    const resp = await fetch(`${base}/api/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    res.rankSubmitted = true;
    res.submittedRanks = data.ranks || {};
    sgUi.rankData = {
      wealth: data.wealth || [],
      hardcore: data.hardcore || [],
      collector: data.collector || [],
      totalPlayers: (data.collector || []).length,
      updatedAt: Date.now(),
    };
    SnowgateSFX.ultimate();
    saveSnowgateData();
    const rw = data.ranks?.wealth || '?';
    const rh = data.ranks?.hardcore ? ` · 硬核榜 #${data.ranks.hardcore}` : '';
    showSgToast(`🏆 上传成功！全服单局暴富榜第 #${rw} 名${rh}！`);
  } catch (err) {
    showSgToast(`上传失败：${err?.message || '网络异常'}`);
  } finally {
    sgUi.rankLoading = false;
    sgRender();
  }
}

async function dropFloor4LostPack(res, noteInput) {
  const sd = ensureSnowgateData();
  if (!res || res.outcome !== 'defeated' || !res.lostLoot?.length) return;
  const bestLost = [...res.lostLoot].sort((a, b) => (b.tokenVal || 0) - (a.tokenVal || 0))[0];
  const note = String(noteInput || '').trim().slice(0, 48) || '兄弟帮我把宝贝带出漆黑雪渊啊！';
  const nick = String(sd.rankCfg?.nickname || '雪渊勇者').trim().slice(0, 14);
  const base = getEffectiveRankApiUrl(sd);
  if (!base) {
    res.lostPackDropped = true;
    saveSnowgateData();
    showSgToast('已记入本地雪渊漂流日志（配置云端榜网址后其他玩家也能捡到你的遗物哦）！');
    return;
  }
  try {
    const killer = res.battleRecords?.[res.battleRecords.length - 1]?.enemyName || '深渊魔主';
    const resp = await fetch(`${base}/api/lostpack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: sd.rankCfg.playerId, nickname: nick, killer, note, item: bestLost }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) throw new Error(data?.error || '失败');
    res.lostPackDropped = true;
    SnowgateSFX.portal();
    saveSnowgateData();
    showSgToast(`📦 已将遗落的「${bestLost.name}」连同遗言投入全服雪渊漂流池！`);
  } catch (err) {
    showSgToast(`投入失败：${err?.message || '网络异常'}`);
  }
}

function prefetchLostPackInBg(run) {
  if (!run || run.map?.floor < 4 || run.lostPackCache) return;
  const sd = ensureSnowgateData();
  const base = getEffectiveRankApiUrl(sd);
  if (!base) {
    run.lostPackCache = Object.assign({}, OFFLINE_LOST_PACKS[Math.floor(Math.random() * OFFLINE_LOST_PACKS.length)]);
    return;
  }
  fetch(`${base}/api/lostpack/random?exclude=${encodeURIComponent(sd.rankCfg.playerId || '')}`, { method: 'GET', cache: 'no-store' })
    .then(r => r.json())
    .then(d => {
      if (d?.ok && d.pack?.item) run.lostPackCache = d.pack;
      else run.lostPackCache = Object.assign({}, OFFLINE_LOST_PACKS[Math.floor(Math.random() * OFFLINE_LOST_PACKS.length)]);
    })
    .catch(() => {
      run.lostPackCache = Object.assign({}, OFFLINE_LOST_PACKS[Math.floor(Math.random() * OFFLINE_LOST_PACKS.length)]);
    });
}

function computeMemberStats(name) {
  const sd = ensureSnowgateData();
  const r = ensureRosterEntry(name);
  const meta = getDefaultMetaForChar(name);
  const rec = getCharRecord(name) || {};
  const aff = Number(rec.好感度) || 0;
  const hyp = Number(rec.催眠度) || 0;
  const shrine = getEnshrinedBonuses(sd);

  const lvBonusHp = (r.lv - 1) * 14;
  const lvBonusAtk = (r.lv - 1) * 3;
  let eqHp = 0, eqAtk = 0, eqPleasure = 0, clothRes = 0, pleasureRes = 0, ultBonus = 0, toySelfPl = 0;
  let critRate = (Number(meta.baseCrit) || 10) + shrine.critRate;
  let critDmg = 155;
  let dodgeRate = (Number(meta.baseDodge) || 8) + shrine.dodgeRate;
  let lifesteal = 0;
  let comboRate = 0;
  const setCounts = {};
  const equippedBrief = [];
  EQUIP_SLOT_KEYS.forEach(slot => {
    const eq = r.equips?.[slot];
    if (!eq) return;
    const enhLv = Math.max(0, Math.min(5, Number(eq.enhLv) || 0));
    const em = 1 + enhLv * 0.15;
    eqHp += Math.round((Number(eq.hp) || 0) * em);
    eqAtk += Math.round((Number(eq.atk) || 0) * em);
    eqPleasure += Math.round((Number(eq.pleasureAtk) || 0) * em);
    clothRes += Math.round((Number(eq.clothRes) || 0) * (1 + enhLv * 0.08));
    pleasureRes += Math.round((Number(eq.pleasureRes) || 0) * (1 + enhLv * 0.08));
    ultBonus += Number(eq.ultBonus) || 0;
    toySelfPl += Number(eq.toySelfPl) || 0;
    critRate += Math.round((Number(eq.critRate) || 0) * (1 + enhLv * 0.1));
    critDmg += Math.round((Number(eq.critDmg) || 0) * (1 + enhLv * 0.1));
    dodgeRate += Math.round((Number(eq.dodgeRate) || 0) * (1 + enhLv * 0.1));
    lifesteal += Math.round((Number(eq.lifesteal) || 0) * (1 + enhLv * 0.1));
    comboRate += Math.round((Number(eq.comboRate) || 0) * (1 + enhLv * 0.1));
    if (eq.setId && EQUIP_SETS[eq.setId]) setCounts[eq.setId] = (setCounts[eq.setId] || 0) + 1;
    equippedBrief.push(`${EQUIP_SLOT_MAP[slot].label}「${eq.name}${enhLv > 0 ? `+${enhLv}` : ''}」`);
  });

  const activeSets = [];
  if ((setCounts.frost || 0) >= 2)   { clothRes += 15; activeSets.push({ id: 'frost', tier: setCounts.frost >= 4 ? 4 : 2, count: setCounts.frost }); }
  if ((setCounts.crimson || 0) >= 2) { critRate += 8; activeSets.push({ id: 'crimson', tier: setCounts.crimson >= 4 ? 4 : 2, count: setCounts.crimson }); }
  if ((setCounts.slayer || 0) >= 2)  { activeSets.push({ id: 'slayer', tier: setCounts.slayer >= 4 ? 4 : 2, count: setCounts.slayer }); }
  if ((setCounts.agile || 0) >= 2)   { dodgeRate += 10; activeSets.push({ id: 'agile', tier: setCounts.agile >= 4 ? 4 : 2, count: setCounts.agile }); }
  if ((setCounts.phantom || 0) >= 2) { dodgeRate += 16; activeSets.push({ id: 'phantom', tier: setCounts.phantom >= 4 ? 4 : 2, count: setCounts.phantom }); }
  if ((setCounts.sakura || 0) >= 2)  { critRate += 18; critDmg += 25; activeSets.push({ id: 'sakura', tier: setCounts.sakura >= 4 ? 4 : 2, count: setCounts.sakura }); }

  const pureLoveBonus = aff >= 80;
  const hypnoBonus = hyp >= 80;
  if (pureLoveBonus) { eqHp += 15; clothRes += 15; }

  let maxHp = meta.baseHp + lvBonusHp + eqHp;
  if ((setCounts.agile || 0) >= 2) maxHp = Math.round(maxHp * 1.18);
  let atk = meta.baseAtk + lvBonusAtk + eqAtk;
  if ((setCounts.slayer || 0) >= 2) atk = Math.round(atk * 1.2);
  let pleasureAtk = Math.round((meta.basePleasureAtk + lvBonusAtk + eqPleasure) * (hypnoBonus ? 1.22 : 1));
  if ((setCounts.crimson || 0) >= 2) pleasureAtk = Math.round(pleasureAtk * 1.2);

  return {
    lv: r.lv, exp: r.exp, expNeed: getExpNeedForLevel(r.lv),
    maxHp, atk, pleasureAtk,
    critRate: Math.min(85, Math.round(critRate + (r.lv - 1) * 1)),
    critDmg: Math.round(critDmg),
    dodgeRate: Math.min(65, Math.round(dodgeRate)),
    lifesteal: Math.min(55, Math.round(lifesteal)),
    comboRate: Math.min(55, Math.round(comboRate)),
    clothRes: Math.min(72, clothRes),
    pleasureRes: Math.min(72, pleasureRes),
    ultBonus: Math.min(25, ultBonus),
    toySelfPl: Math.min(12, toySelfPl),
    setCounts, activeSets, equippedBrief,
    pureLoveBonus, hypnoBonus,
    title: meta.title, outfit: meta.outfit,
  };
}

function applyLevelCardToTarget(cardId, charName = '') {
  const sd = ensureSnowgateData();
  const card = LEVEL_CARD_CATALOG.find(c => c.id === cardId);
  if (!card) return false;
  if ((sd.levelCards[cardId] || 0) <= 0) { showSgToast(`尚未持有「${card.name}」，去神社商店购买吧！`); return false; }
  if (card.teamWide) {
    if (!sd.partyIds.length) { showSgToast('请先编入出战小队女伴！'); return false; }
    sd.levelCards[cardId] -= 1;
    const ups = [];
    sd.partyIds.forEach(n => {
      const r = ensureRosterEntry(n);
      r.lv += card.levels;
      syncRunMemberFromRoster(n);
      ups.push(`${n}→Lv.${r.lv}`);
    });
    SnowgateSFX.victory(false);
    saveSnowgateData();
    showSgToast(`全队升级卡生效！${ups.join(' · ')}`);
    return true;
  }
  const target = charName || sgUi.inspectChar || sd.partyIds[0];
  if (!target) { showSgToast('请先选择要升级的女伴！'); return false; }
  sd.levelCards[cardId] -= 1;
  const r = ensureRosterEntry(target);
  r.lv += card.levels;
  syncRunMemberFromRoster(target);
  SnowgateSFX.victory(false);
  saveSnowgateData();
  showSgToast(`${target} 使用「${card.name}」，立刻升至 Lv.${r.lv}！`);
  return true;
}

// =========================================================================
// 7. 商店货架生成与副 API 动态铸造
// =========================================================================
function buildOfflineShopStock(shopLv) {
  const mult = 1 + (shopLv - 1) * 0.25;
  const picked = [...FALLBACK_SHOP_POOL].sort(() => Math.random() - 0.5).slice(0, Math.min(7, 4 + shopLv));
  return picked.map((item, idx) => {
    const copy = Object.assign({}, item, {
      id: `shop_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      price: Math.round((item.price || 120) * (0.9 + shopLv * 0.14)),
    });
    if (copy.type === 'equip') {
      if (copy.atk) copy.atk = Math.round(copy.atk * mult);
      if (copy.pleasureAtk) copy.pleasureAtk = Math.round(copy.pleasureAtk * mult);
      if (copy.hp) copy.hp = Math.round(copy.hp * mult);
      if (copy.clothRes) copy.clothRes = Math.min(35, Math.round(copy.clothRes * (1 + (shopLv - 1) * 0.12)));
      if (copy.pleasureRes) copy.pleasureRes = Math.min(35, Math.round(copy.pleasureRes * (1 + (shopLv - 1) * 0.12)));
    } else if (copy.type === 'skill') {
      copy.power = Math.round((copy.power || 45) * (1 + (shopLv - 1) * 0.15));
    }
    return copy;
  });
}

function clampGeneratedStockItem(raw, shopLv, idx) {
  const isSkill = raw?.type === 'skill' || VALID_EFFECTS.has(raw?.effect);
  const rarities = shopLv >= 4 ? ['rare', 'epic', 'gold_small'] : shopLv >= 2 ? ['uncommon', 'rare', 'epic'] : ['common', 'uncommon', 'rare'];
  const normRarity = raw?.rarity === 'legendary' ? 'gold_small' : raw?.rarity === 'mythic' ? 'red_small' : raw?.rarity;
  const rarity = rarities.includes(normRarity) ? normRarity : rarities[Math.min(rarities.length - 1, idx % rarities.length)];
  const rMult = (RARITY_META[rarity]?.mult || 1.2);
  const price = Math.max(85, Math.min(1800, Math.round((85 + shopLv * 45) * rMult * 0.72)));

  if (isSkill) {
    const eff = VALID_EFFECTS.has(raw?.effect) ? raw.effect : (idx % 2 === 0 ? 'dmg_pleasure' : 'dmg_hp');
    const isHpEff = ['dmg_hp', 'multi_hp', 'execute_hp', 'vamp_hp', 'bleed_hp', 'break_hp'].includes(eff);
    const isPlEff = ['dmg_pleasure', 'multi_pleasure', 'arouse_enemy', 'incense_burn', 'weaken_enemy'].includes(eff);
    const isGuardEff = ['heal_hp', 'calm', 'repair_cloth', 'shield', 'counter_stance'].includes(eff);
    const kind = isHpEff ? 'hp' : isPlEff ? 'pleasure' : isGuardEff ? 'guard' : 'util';
    const isMulti = eff === 'multi_hp' || eff === 'multi_pleasure';
    const hits = isMulti ? Math.max(2, Math.min(4, Math.round(Number(raw?.hits) || 3))) : 1;
    const maxPow = isMulti ? Math.round((24 + shopLv * 6) * (rMult * 0.65)) : Math.round(56 + shopLv * 14 + rMult * 8);
    const power = Math.max(isMulti ? 14 : 26, Math.min(maxPow, Math.round(Number(raw?.power) || (isMulti ? 18 + shopLv * 3 : 38 + shopLv * 8))));
    const cd = Math.max(1, Math.min(4, Math.round(Number(raw?.cd) || (power > 62 ? 3 : 2))));
    const selfPleasure = isPlEff ? Math.max(4, Math.min(18, Number(raw?.selfPleasure) || 10)) : 0;
    return {
      id: `api_sk_${Date.now()}_${idx}`, type: 'skill', rarity, w: 1, h: 2,
      name: String(raw?.name || '雪夜秘技').slice(0, 14),
      kind, effect: eff, power, hits, cd, selfPleasure,
      bleed: eff === 'bleed_hp' ? Math.max(1, Math.min(4, Math.round(Number(raw?.bleed) || 2))) : 0,
      regen: (eff === 'heal_hp' || eff === 'calm') ? 2 : 0,
      heal: eff === 'evasion_focus' ? Math.max(0, Math.min(45, Math.round(Number(raw?.heal) || 26))) : 0,
      repair: (eff === 'calm' || eff === 'counter_stance') ? Math.round(power * 0.55) : 0,
      calm: (eff === 'heal_hp' || eff === 'counter_stance') ? Math.round(power * 0.5) : 0,
      price, desc: String(raw?.desc || `异境秘传技能，威力 ${power}（CD ${cd}）。`).slice(0, 68), aiGen: true,
    };
  }
  const slot = EQUIP_SLOT_KEYS.includes(raw?.slot) ? raw.slot : EQUIP_SLOT_KEYS[idx % EQUIP_SLOT_KEYS.length];
  const slotMeta = EQUIP_SLOT_MAP[slot];
  const setId = EQUIP_SET_KEYS.includes(raw?.setId) ? raw.setId : EQUIP_SET_KEYS[(idx + shopLv) % EQUIP_SET_KEYS.length];
  const capStat = Math.round(8 + shopLv * 5 * rMult * 0.6);
  return {
    id: `api_eq_${Date.now()}_${idx}`, type: 'equip', slot, setId, rarity, w: slotMeta.w, h: slotMeta.h,
    name: String(raw?.name || '秘境灵装').slice(0, 14),
    atk: (slot === 'weapon' || slot === 'legwear' || slot === 'accessory') ? Math.max(slot === 'weapon' ? 5 : 0, Math.min(capStat, Math.round(Number(raw?.atk) || (slot === 'weapon' ? capStat * 0.65 : 0)))) : 0,
    pleasureAtk: (slot === 'weapon' || slot === 'lingerie' || slot === 'legwear' || slot === 'toy') ? Math.max(slot === 'toy' ? 8 : 2, Math.min(Math.round(capStat * 1.35), Math.round(Number(raw?.pleasureAtk) || (slot === 'toy' ? capStat * 0.95 : capStat * 0.5)))) : 0,
    hp: (slot === 'armor' || slot === 'lingerie' || slot === 'accessory') ? Math.max(slot === 'armor' ? 16 : 0, Math.min(capStat * 3, Math.round(Number(raw?.hp) || (slot === 'armor' ? capStat * 2 : 12)))) : 0,
    clothRes: (slot === 'armor' || slot === 'lingerie' || slot === 'legwear') ? Math.max(slot === 'armor' ? 8 : 0, Math.min(32, Math.round(Number(raw?.clothRes) || (slot === 'armor' ? 10 + shopLv * 3 : 6)))) : 0,
    pleasureRes: (slot === 'lingerie' || slot === 'legwear' || slot === 'accessory' || slot === 'toy') ? Math.max(slot === 'lingerie' || slot === 'accessory' ? 8 : 0, Math.min(32, Math.round(Number(raw?.pleasureRes) || (slot === 'toy' ? 0 : 10 + shopLv * 3)))) : 0,
    critRate: Math.max(0, Math.min(26, Math.round(Number(raw?.critRate) || (setId === 'sakura' || slot === 'weapon' ? 8 + shopLv * 2 : 0)))),
    critDmg: Math.max(0, Math.min(48, Math.round(Number(raw?.critDmg) || (setId === 'sakura' ? 18 + shopLv * 3 : 0)))),
    dodgeRate: Math.max(0, Math.min(24, Math.round(Number(raw?.dodgeRate) || (setId === 'phantom' || slot === 'legwear' ? 8 + shopLv * 2 : 0)))),
    lifesteal: Math.max(0, Math.min(24, Math.round(Number(raw?.lifesteal) || 0))),
    comboRate: Math.max(0, Math.min(24, Math.round(Number(raw?.comboRate) || (setId === 'phantom' ? 8 + shopLv * 2 : 0)))),
    ultBonus: (slot === 'accessory' || slot === 'toy') ? Math.max(4, Math.min(16, Math.round(Number(raw?.ultBonus) || (slot === 'toy' ? 10 : 6)))) : 0,
    toySelfPl: slot === 'toy' ? Math.max(0, Math.min(9, Math.round(Number(raw?.toySelfPl) ?? 5))) : 0,
    price, desc: String(raw?.desc || '由神社禁门深处凝结的异境灵物。').slice(0, 68), aiGen: true,
  };
}

async function refreshShopBySubApi() {
  if (sgUi.shopLoading) return;
  const sd = ensureSnowgateData();
  const pf = getProfileDataFromMvu();
  const refreshCost = 40;
  if (pf.tokens < refreshCost) { showSgToast(`刷新货架需 ${refreshCost} 系统代币，余额不足！`); return; }
  sgUi.shopLoading = true;
  sgRender();

  const prompt = [
    `你是日式二次元和风雪夜搜打撤深度策略性斗RPG【雪扉秘境】的装备与技能书生成器。当前神社商店等级 Lv.${sd.shopLevel}/5。`,
    `请构思 6 件鲜明流派商品：4 件装备（从 weapon/armor/lingerie/legwear/accessory/toy 选，含至少1件 lingerie/legwear/toy，自由叠加暴击率critRate、爆伤critDmg、闪避率dodgeRate、吸血lifesteal、二段追击comboRate！）+ 2 本特色技能书（skill）。`,
    `套装 setId 选其一：frost(护衣静心)、crimson(反榨暴击)、slayer(正攻奥义)、agile(血量闪避)、phantom(闪避反击)、sakura(暴击流血吸血)。`,
    `技能 effect 从17种白名单挑选：dmg_hp(正攻)、multi_hp(多段连斩,配hits:2~4)、execute_hp(残血斩杀×1.85)、vamp_hp(吸血45%)、bleed_hp(叠流血,配bleed:2~3)、break_hp(破甲×1.35)、dmg_pleasure(反榨)、multi_pleasure(多段反榨,配hits:2~3)、arouse_enemy(发情易伤)、incense_burn(绯焰催情灼烧3回合)、weaken_enemy(虚弱-35%攻)、counter_stance(护盾+闪避+受击必反击)、evasion_focus(闪避+40%/暴击+35%/爆伤+40%)、heal_hp(回血再生)、calm(降快感补衣)、repair_cloth(补衣护盾)、stun_enemy(震慑打断)、unbind(挣脱反击)。`,
    `只输出合法 JSON 数组：[{"type":"equip","slot":"weapon|armor|lingerie|legwear|accessory|toy","setId":"6选1","rarity":"uncommon|rare|epic|gold_small","name":"简短名","atk":0~25,"pleasureAtk":0~30,"hp":0~50,"clothRes":0~25,"pleasureRes":0~25,"critRate":0~22,"critDmg":0~40,"dodgeRate":0~20,"lifesteal":0~20,"comboRate":0~20,"ultBonus":0~14,"toySelfPl":0~8,"desc":"45字内"},{"type":"skill","rarity":"uncommon|rare|epic|gold_small","name":"技能名","effect":"白名单","power":16~88,"hits":1~4,"bleed":0~3,"cd":1~4,"selfPleasure":0~15,"desc":"45字内"}]`,
  ].join('\n');

  let items = null;
  try {
    const rawText = await callSubApi('你是严谨的 JSON 游戏数值策划，只返回合法 JSON 数组。', prompt, state.config.questModel || state.config.model, { maxTokens: 900, temperature: 0.9 });
    const parsed = tryParseJsonSafe(rawText);
    if (Array.isArray(parsed) && parsed.length >= 2) items = parsed.slice(0, 6).map((x, i) => clampGeneratedStockItem(x, sd.shopLevel, i));
  } catch (e) { console.warn('[snowgate] 副API刷新回退:', e); }

  await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - refreshCost); });
  sd.shopStock = items && items.length ? items : buildOfflineShopStock(sd.shopLevel);
  saveSnowgateData();
  sgUi.shopLoading = false;
  showSgToast(items ? '雪铃已用秘境灵气刷新了一批全新货架！' : '已刷新为秘境常备货架（副API未就绪已兜底）');
}

// =========================================================================
// 8. 无限大地图生成、步进探索、撤离门概率与硬保底
// =========================================================================
function cellKey(x, y) { return `${x},${y}`; }

function createInfiniteMap(floorNum) {
  const theme = FLOOR_THEMES[Math.min(FLOOR_THEMES.length - 1, Math.max(0, floorNum - 1))];
  return {
    floor: floorNum,
    themeName: theme.name,
    tag: theme.tag,
    pos: { x: 0, y: 0 },
    cells: {
      '0,0': { x: 0, y: 0, type: 'start', visited: true, cleared: true },
    },
    steps: 0,
    discovered: 1,
    exitPos: null, // 一旦发现撤离鸟居，记录坐标，允许先继续探索再一键回传！
    lastDir: '',
    moveSeq: 0,
  };
}

const EMPTY_PATH_FLAVORS = [
  '踏过覆盖新雪的朱红回廊，风铃在远方轻轻摇响，全队借机平稳呼吸（体力+4、快感-5）。',
  '四周只有落雪簌簌声，冷风掠过女伴裙摆与丝袜，紧绷的心神稍稍松弛（体力+4、快感-5）。',
  '这是一条寂静的空雪廊，石灯笼映出长长脚印，没有魔物潜伏（体力+4、快感-5）。',
  '绯红灯影在积雪上晃动，短暂的宁静让众人缓过一口气（体力+4、快感-5）。',
];

function rollInfiniteTileType(map, erosion) {
  // 终点撤离门概率 + 硬保底机制（前 5 步不刷，6~17 步概率渐升，第 18 步 100% 保底必出！）
  if (!map.exitPos && map.discovered >= 6) {
    const pityHit = map.discovered >= 18;
    const exitProb = 0.065 + (map.discovered - 6) * 0.022;
    if (pityHit || Math.random() < exitProb) {
      return 'exit';
    }
  }
  const r = Math.random();
  const eliteBoost = erosion >= 60 ? 0.025 : 0;
  // 留足 ~28% 自然寂静空雪廊，张弛有度，不再步步弹窗/连战！
  if (r < 0.28) return 'empty';
  if (r < 0.42) return 'chest';
  if (r < 0.59) return map.lastTileWasBattle && Math.random() < 0.55 ? 'empty' : 'enemy';
  if (r < 0.64 + eliteBoost) return map.lastTileWasBattle && Math.random() < 0.6 ? 'chest' : 'elite';
  if (r < 0.74) return 'encounter';              // 杀戮尖塔式多分支奇遇（支持副API动态生成）
  if (r < 0.81) return 'merchant';               // 杀戮尖塔式秘境行商
  if (r < 0.87) return 'campfire';               // 灵锻雪火营地（休整/技能淬火/冥想遗物）
  if (r < 0.92) return 'vault';
  if (r < 0.96) return 'altar';
  if (r < 0.985) return 'spring';
  return 'trap';
}

// =========================================================================
// 8.5 杀戮尖塔式 18 件局内遗物池 + 秘境行商 + 多分支奇遇库 + 副 API 动态生成
// =========================================================================
const RUN_RELIC_POOL = [
  { id: 'r_frost_edge',    name: '凛霜刃印',   buffKey: 'atkPct',         val: 20, desc: '全队本局正攻伤害 +20%' },
  { id: 'r_crimson_ring',  name: '绯月吮欲戒', buffKey: 'pleasurePct',    val: 24, desc: '全队本局性斗反榨伤害 +24%' },
  { id: 'r_crit_eye',      name: '寒樱心眼瞳', buffKey: 'critRate',       val: 18, desc: '全队本局暴击率 +18%！' },
  { id: 'r_crit_fang',     name: '断月暴裂牙', buffKey: 'critDmg',        val: 40, desc: '全队本局暴击伤害 +40%！' },
  { id: 'r_phantom_step',  name: '雪影残步符', buffKey: 'dodgeRate',      val: 16, desc: '全队本局闪避率 +16%（闪避免伤免碎衣！）' },
  { id: 'r_vamp_drop',     name: '绯露嗜血珠', buffKey: 'lifesteal',      val: 16, desc: '全队攻击/反榨附带 16% 吸血回复体力！' },
  { id: 'r_combo_ribbon',  name: '双影连击缎', buffKey: 'comboRate',      val: 22, desc: '出手时 22% 概率触发【二段追击】补打 45% 威力！' },
  { id: 'r_bleed_thorn',   name: '霜棘裂血刺', buffKey: 'bleedOnHit',     val: 1,  desc: '每次正攻命中额外给敌方叠 1 层【霜裂流血】！' },
  { id: 'r_incense_ember', name: '暗香催情烬', buffKey: 'burnOnPl',       val: 2,  desc: '每次反榨命中额外挂 2 回合【绯焰催情灼烧】！' },
  { id: 'r_start_ward',    name: '初雪御守阵', buffKey: 'startShield',    val: 32, desc: '每场战斗开局全队主战自动获 32 点雪盾！' },
  { id: 'r_silk_ward',     name: '织雪护衣纹', buffKey: 'clothResAdd',    val: 18, desc: '全队本局护衣抗破 +18%' },
  { id: 'r_calm_jade',     name: '冰心澄明玉', buffKey: 'pleasureResAdd', val: 16, desc: '全队本局抗快感 +16%' },
  { id: 'r_twin_chime',    name: '双子聚灵铃', buffKey: 'ultPerTurn',     val: 10, desc: '每回合额外回复 10% 雪契合体奥义槽' },
  { id: 'r_blood_blossom', name: '樱露汲生簪', buffKey: 'killHeal',       val: 22, desc: '每击败 1 名敌人全队恢复 22 体力并降 14 快感' },
  { id: 'r_moon_blade',    name: '断雪残锋',   buffKey: 'atkPct',         val: 28, desc: '高阶遗物！全队本局正攻伤害 +28%' },
  { id: 'r_succubus_bell', name: '魅夜颤音铃', buffKey: 'pleasurePct',    val: 32, desc: '高阶遗物！全队本局反榨威力 +32%' },
  { id: 'r_mirage_fan',    name: '白狐幻舞扇', buffKey: 'dodgeRate',      val: 22, desc: '高阶遗物！全队闪避率 +22%！' },
  { id: 'r_cherry_heart',  name: '绯樱极暴核', buffKey: 'critRate',       val: 24, desc: '高阶遗物！全队暴击率 +24%！' },
];

const STS_ENCOUNTER_POOL = [
  {
    title: '冻雪古剑塚',
    story: '风雪中插着数十柄缠满朱红纸符的古刃，最中央那柄正与女伴腰间灵气隐隐共振。',
    choices: [
      { label: '引导主战女伴拔剑共鸣', tag: '全队正攻 +18%', tone: 'bless', effect: 'buff_atk', val: 18, costHp: 12, desc: '承受轻微反噬（主战体力 -12），全队本局正攻永久 +18%！' },
      { label: '将灵符缠上兵刃淬火', tag: '随机技能 +30%威力', tone: 'bless', effect: 'upgrade_skill', val: 30, desc: '立刻强化主战女伴的一项技能（本局威力 +30%）！' },
      { label: '拾取散落灵晶离开', tag: '灵晶 +70', tone: '', effect: 'grant_crystals', val: 70, desc: '稳健收走 70 枚秘境灵晶，留着去雪市行商消费。' },
    ],
  },
  {
    title: '红月古镜的私语',
    story: '一面半掩在积雪里的古铜姿镜映出了女伴绯红的倒影，镜面里传来诱惑般的低语，仿佛只要坦诚展现羞耻就能换来惊人魔力。',
    choices: [
      { label: '任由镜光褪去外衣换取反榨神力', tag: '全队反榨 +26%', tone: 'risk', effect: 'buff_pleasure', val: 26, costCloth: 24, costPl: 18, desc: '主战战衣 -24%、快感 +18，换取全队本局反榨威力 +26%！' },
      { label: '用冰雪圣力净化镜面', tag: '随机局内遗物', tone: 'bless', effect: 'grant_relic', val: 1, desc: '破除邪魅，凝结出 1 件强力【局内祝福遗物】！' },
      { label: '打碎镜框取走灵晶', tag: '灵晶 +60 · 侵蚀-8%', tone: '', effect: 'calm_and_crystal', val: 60, desc: '获得 60 灵晶，全队平复 20 快感且深渊侵蚀 -8%。' },
    ],
  },
  {
    title: '迷途狐面老匠',
    story: '戴着裂纹白狐面的神秘老匠守着一只蓝火炉，正敲打着泛着星光的灵丝战衣芯。',
    choices: [
      { label: '支付 65 灵晶请他重铸战衣', tag: '护衣 +20% · 满修衣着', tone: 'bless', effect: 'forge_armor', costCrystals: 65, val: 20, desc: '全队战衣恢复 100%，且本局永久护衣抗破 +20%！' },
      { label: '让他免费给随机技能开锋', tag: '技能淬火 +30%', tone: 'bless', effect: 'upgrade_skill', val: 30, desc: '不花一分钱，为主战女伴强化 1 项技能（威力 +30%）！' },
      { label: '顺手换取两份战地补给', tag: '圣水×1 · 补衣纱×1', tone: '', effect: 'grant_consumable', val: 2, desc: '免费领取双子冰雪圣水 ×1 与灵织补衣雪纱 ×1。' },
    ],
  },
  {
    title: '绯樱缚衣残卷',
    story: '石灯笼下压着一册散发甜香的古老性斗秘卷，字里行间描绘着如何借高敏状态反客为主压榨妖魔。',
    choices: [
      { label: '当场演练反榨秘诀', tag: '反榨 +20% · 快感+15', tone: 'risk', effect: 'buff_pleasure', val: 20, costPl: 15, desc: '主战脸红心跳（快感 +15），全队本局反榨伤害永久 +20%！' },
      { label: '抄录成实战技能书收下', tag: '即得技能书', tone: 'bless', effect: 'grant_skill', val: 1, desc: '立刻获赠 1 本可马上给女伴学习的随机秘境技能书！' },
      { label: '烧毁秘卷稳住心神', tag: '全队快感清零', tone: '', effect: 'heal_team', val: 35, desc: '全队恢复 35 体力、快感清零，稳如泰山。' },
    ],
  },
  {
    title: '深渊赌徒的朱红骰盅',
    story: '无面雪影推来一只漆黑鎏金骰盅：「押上你的勇气，赢家抱走秘宝与神祝福，输家……就陪我的守卫玩一局吧。」',
    choices: [
      { label: '豪赌一把！摇响骰盅', tag: '60% 遗物+大宝箱 / 40% 精英战', tone: 'risk', effect: 'gamble_sts', val: 60, desc: '成功直接拿走 1 件局内遗物 + 丰厚宝箱；失败遭遇精英魔物！' },
      { label: '花 50 灵晶买下他的护身符', tag: '随机遗物', tone: 'bless', effect: 'buy_relic', costCrystals: 50, val: 1, desc: '花费 50 灵晶稳稳购入 1 件【局内祝福遗物】！' },
      { label: '冷笑转身离开', tag: '灵晶 +45', tone: '', effect: 'grant_crystals', val: 45, desc: '不吃这套，顺手捡走桌角 45 灵晶离开。' },
    ],
  },
  {
    title: '双子神女的雪泉幻影',
    story: '前方雾霭中竟浮现雪织与雪铃在温泉石畔赤足祈祷的残影，一缕清澈神力顺着微风涌向你们。',
    choices: [
      { label: '接受姐姐雪织的霜华加持', tag: '正攻+15% · 奥义满槽', tone: 'bless', effect: 'twin_xuezhi', val: 15, desc: '全队正攻 +15%、护衣恢复 +40%，且雪契合体奥义立刻蓄满 100%！' },
      { label: '接受妹妹雪铃的银铃治愈', tag: '全队大回血 · 抗快感+16%', tone: 'bless', effect: 'twin_xueling', val: 16, desc: '全队回满 60% 体力、快感 -45，且本局抗快感永久 +16%！' },
      { label: '讨要一盒秘境伴手礼', tag: '实战装备 + 55灵晶', tone: '', effect: 'grant_equip', val: 55, desc: '直接获得 1 件随机实战装备（现场可穿、撤离可带出）+ 55 灵晶！' },
    ],
  },
];

function applyRelicToRun(run, relic) {
  if (!run || !relic) return;
  if (!run.relics) run.relics = [];
  run.buffs = Object.assign(makeEmptyRunBuffs(), run.buffs || {});
  run.relics.push(Object.assign({}, relic));
  if (relic.buffKey && typeof run.buffs[relic.buffKey] === 'number') {
    run.buffs[relic.buffKey] += Number(relic.val) || 0;
  }
}

function pickRandomRelic(run) {
  const ownedIds = new Set((run?.relics || []).map(r => r.id));
  const pool = RUN_RELIC_POOL.filter(r => !ownedIds.has(r.id));
  const list = pool.length ? pool : RUN_RELIC_POOL;
  return Object.assign({}, list[Math.floor(Math.random() * list.length)]);
}

function buildMerchantModalData(floorNum, cellKeyStr, run) {
  const rel1 = pickRandomRelic(run);
  let rel2 = pickRandomRelic({ relics: [...(run?.relics || []), rel1] });
  const stockPool = buildOfflineShopStock(Math.min(5, floorNum + 1));
  const gear = stockPool.find(x => x.type === 'equip') || stockPool[0];
  const skill = stockPool.find(x => x.type === 'skill') || stockPool[stockPool.length - 1];
  const offers = [
    { id: `m_rel1_${Date.now()}`, kind: 'relic', name: rel1.name, relic: rel1, priceCrystals: 75 + floorNum * 15, priceTokens: 60 + floorNum * 15, desc: `【局内遗物】${rel1.desc}` },
    { id: `m_rel2_${Date.now()}`, kind: 'relic', name: rel2.name, relic: rel2, priceCrystals: 90 + floorNum * 18, priceTokens: 75 + floorNum * 18, desc: `【局内遗物】${rel2.desc}` },
    { id: `m_eq_${Date.now()}`,   kind: 'equip', name: gear.name, item: gear, priceCrystals: 85 + floorNum * 20, priceTokens: Math.round((gear.price || 140) * 0.75), desc: `【即穿装备】${gear.desc}` },
    { id: `m_sk_${Date.now()}`,   kind: 'skill', name: skill.name, item: skill, priceCrystals: 80 + floorNum * 18, priceTokens: Math.round((skill.price || 140) * 0.75), desc: `【即学技能】${skill.desc}` },
    { id: `m_heal_${Date.now()}`, kind: 'service_rest', name: '雪泉急救与战衣精修', priceCrystals: 45, priceTokens: 35, desc: '全队回复 60% 体力、战衣修满 100%、快感清零！' },
    { id: `m_sup_${Date.now()}`,  kind: 'service_supply', name: '战地补给补货包', priceCrystals: 50, priceTokens: 40, desc: '立刻补给 冰雪圣水×2 + 补衣雪纱×1 + 清心香囊×1！' },
  ];
  return { kind: 'merchant', cellKey: cellKeyStr, title: `第 ${floorNum} 层 · 异境雪市行商`, sub: '可用【局内灵晶】或【系统代币】购买局内强力遗物、即战技能/装备与服务！', offers, aiGenerated: false };
}

function sanitizeApiEncounter(raw, floorNum, cellKeyStr) {
  const allowedEff = new Set([
    'buff_atk', 'buff_pleasure', 'buff_crit', 'buff_dodge', 'buff_combo', 'buff_lifesteal',
    'forge_armor', 'upgrade_skill', 'grant_relic', 'grant_crystals', 'grant_consumable',
    'grant_skill', 'grant_equip', 'heal_team', 'gamble_sts', 'calm_and_crystal',
  ]);
  const choices = Array.isArray(raw?.choices) && raw.choices.length >= 2
    ? raw.choices.slice(0, 3).map((c, idx) => {
        const eff = allowedEff.has(c?.effect) ? c.effect : (idx === 0 ? 'buff_atk' : idx === 1 ? 'grant_relic' : 'grant_crystals');
        const val = Math.max(10, Math.min(85, Math.round(Number(c?.val) || (eff === 'grant_crystals' ? 75 : eff === 'upgrade_skill' ? 30 : 20))));
        return {
          label: String(c?.label || `抉择 ${idx + 1}`).slice(0, 24),
          tag: String(c?.tag || '奇遇收获').slice(0, 18),
          tone: c?.tone === 'risk' ? 'risk' : c?.tone === 'bless' ? 'bless' : '',
          effect: eff,
          val,
          costHp: Math.max(0, Math.min(30, Number(c?.costHp) || 0)),
          costCloth: Math.max(0, Math.min(35, Number(c?.costCloth) || 0)),
          costPl: Math.max(0, Math.min(30, Number(c?.costPl) || 0)),
          costCrystals: Math.max(0, Math.min(90, Number(c?.costCrystals) || 0)),
          desc: String(c?.desc || '做出你的抉择，改写本趟雪扉探索命运。').slice(0, 68),
        };
      })
    : STS_ENCOUNTER_POOL[0].choices;
  return {
    kind: 'encounter',
    cellKey: cellKeyStr,
    title: String(raw?.title || '雪夜异境奇遇').slice(0, 18),
    story: String(raw?.story || '风雪深处浮现出意料之外的异境奇景。').slice(0, 120),
    choices,
    aiGenerated: true,
    floor: floorNum,
  };
}

async function prefetchSubApiEncounterInBg(run) {
  if (!run || sgUi.stsApiLoading || (run.prefetchedEncounters?.length || 0) >= 1) return;
  if (!state.config?.apiKey && !state.config?.useTavernApi) return;
  try {
    const lead = run.team[run.activeIdx];
    const prompt = [
      `你是日式和风雪夜 Roguelite 搜打撤回合制性斗RPG【雪扉秘境】的杀戮尖塔风格奇遇事件策划。`,
      `当前楼层：第 ${run.map.floor} 层【${run.map.themeName}】；队内女伴：${run.team.map(t => `${t.name}(衣${t.cloth}%/快${t.pleasure}%)`).join('、')}；局内灵晶：${run.crystals}。`,
      `请创作 1 个极具画面感、带风险收益权衡的杀戮尖塔式三选一奇遇事件！`,
      `effect 严格从白名单选：buff_atk(正攻+val%)、buff_pleasure(反榨+val%)、buff_crit(暴击率+val%)、buff_dodge(闪避率+val%)、buff_combo(二段追击+val%)、buff_lifesteal(吸血+val%)、forge_armor(护衣+val%且修衣)、upgrade_skill(技能淬火+val%)、grant_relic(随机遗物)、grant_crystals(得val灵晶)、grant_consumable(得补给)、grant_skill(得技能书)、grant_equip(得装备)、heal_team(全队回血降快感)、gamble_sts(60%赌大礼/40%精英战)。`,
      `只返回合法 JSON 对象：{"title":"8字内标题","story":"60-100字和风雪夜奇遇情境","choices":[{"label":"按钮名","tag":"收益简标","tone":"bless|risk|","effect":"白名单值","val":15到80整数,"costHp":0到20,"costCloth":0到25,"costPl":0到20,"costCrystals":0到60,"desc":"45字内明确效果说明"}]}`,
    ].join('\n');
    const rawText = await callSubApi('你是严谨的 JSON 肉鸽奇遇策划，只返回合法 JSON 对象。', prompt, state.config.questModel || state.config.model, { maxTokens: 650, temperature: 0.92 });
    const parsed = tryParseJsonSafe(rawText);
    if (parsed && parsed.title && Array.isArray(parsed.choices)) {
      run.prefetchedEncounters.push(parsed);
    }
  } catch {}
}

async function regenerateCurrentEncounterBySubApi() {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.eventModal || run.eventModal.kind !== 'encounter' || sgUi.stsApiLoading) return;
  sgUi.stsApiLoading = true;
  sgRender();
  try {
    const prompt = [
      `你是日式和风雪夜 Roguelite 搜打撤回合制性斗RPG【雪扉秘境】的杀戮尖塔风格奇遇事件策划。`,
      `当前楼层：第 ${run.map.floor} 层【${run.map.themeName}】；出战女伴：${run.team.map(t => `${t.name}(体${t.hp}/${t.maxHp} 衣${t.cloth}% 快${t.pleasure}%)`).join('、')}；灵晶：${run.crystals}。`,
      `请立即生成 1 个全新且脑洞大开的杀戮尖塔三选一奇遇事件（可涉及增伤祝福、破衣换力、技能强化、神秘装备或补给）。`,
      `effect 严格从白名单选：buff_atk、buff_pleasure、buff_crit、buff_dodge、buff_combo、buff_lifesteal、forge_armor、upgrade_skill、grant_relic、grant_crystals、grant_consumable、grant_skill、grant_equip、heal_team、gamble_sts。`,
      `只返回合法 JSON 对象：{"title":"8字内标题","story":"60-100字和风情境","choices":[{"label":"选项名","tag":"收益简标","tone":"bless|risk|","effect":"白名单值","val":18到80整数,"costHp":0到20,"costCloth":0到25,"costPl":0到20,"costCrystals":0到60,"desc":"45字内明确效果说明"}]}`,
    ].join('\n');
    const rawText = await callSubApi('你是严谨的 JSON 肉鸽奇遇策划，只返回合法 JSON 对象。', prompt, state.config.questModel || state.config.model, { maxTokens: 700, temperature: 0.95 });
    const parsed = tryParseJsonSafe(rawText);
    if (parsed && parsed.title && Array.isArray(parsed.choices)) {
      run.eventModal = sanitizeApiEncounter(parsed, run.map.floor, run.eventModal.cellKey);
      sgUi.stsApiLoading = false;
      saveSnowgateData();
      showSgToast('副API 已推演出全新异境奇遇！');
      return;
    }
  } catch (e) { console.warn('[snowgate] 副API奇遇回退:', e); }
  sgUi.stsApiLoading = false;
  const pick = STS_ENCOUNTER_POOL[Math.floor(Math.random() * STS_ENCOUNTER_POOL.length)];
  run.eventModal = Object.assign({ kind: 'encounter', cellKey: run.eventModal.cellKey, aiGenerated: false }, JSON.parse(JSON.stringify(pick)));
  showSgToast('副API 未就绪，已为你换一批本地精选尖塔奇遇！');
}

async function refreshMerchantBySubApi() {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.eventModal || run.eventModal.kind !== 'merchant' || sgUi.stsApiLoading) return;
  sgUi.stsApiLoading = true;
  sgRender();
  try {
    const floor = run.map.floor;
    const prompt = [
      `你是日式和风雪夜 Roguelite【雪扉秘境】第 ${floor} 层【${run.map.themeName}】的异境雪市行商商品生成器（参考杀戮尖塔商店）。`,
      `请生成 4 件特色货品：2 件局内祝福遗物(kind:"relic") + 1 件实战装备(kind:"equip") + 1 本实战技能书(kind:"skill")。`,
      `relic 的 buffKey 只能是：atkPct(正攻+15~32%)、pleasurePct(反榨+18~36%)、critRate(暴击+12~24%)、critDmg(爆伤+25~48%)、dodgeRate(闪避+12~22%)、lifesteal(吸血+12~22%)、comboRate(连击追击+15~28%)、startShield(开局护盾25~45)、bleedOnHit(攻击叠流血1~2层)、burnOnPl(反榨挂催情灼烧2回合)、clothResAdd(护衣+14~26%)、pleasureResAdd(抗快感+14~24%)、ultPerTurn(回合奥义+8~15%)、killHeal(击杀回血18~30)。`,
      `只返回合法 JSON 数组：[{"kind":"relic","name":"遗物名","buffKey":"白名单","val":整数,"priceCrystals":70到150,"desc":"35字内效果"},{"kind":"equip","slot":"weapon|armor|lingerie|legwear|accessory|toy","setId":"frost|crimson|slayer|agile|phantom|sakura","rarity":"rare|epic|gold_small","name":"装备名","atk":0~25,"pleasureAtk":0~30,"hp":0~50,"critRate":0~22,"critDmg":0~40,"dodgeRate":0~20,"lifesteal":0~20,"comboRate":0~20,"clothRes":0~25,"pleasureRes":0~25,"desc":"35字内"},{"kind":"skill","rarity":"rare|epic|gold_small","name":"技能名","effect":"dmg_hp|multi_hp|execute_hp|vamp_hp|bleed_hp|break_hp|dmg_pleasure|multi_pleasure|arouse_enemy|incense_burn|weaken_enemy|counter_stance|evasion_focus|heal_hp|calm|repair_cloth|stun_enemy|unbind","power":18~88,"hits":1~4,"bleed":0~3,"cd":1~3,"selfPleasure":0~14,"desc":"35字内"}]`,
    ].join('\n');
    const rawText = await callSubApi('你是严谨的 JSON 肉鸽商店策划，只返回合法 JSON 数组。', prompt, state.config.questModel || state.config.model, { maxTokens: 900, temperature: 0.92 });
    const parsed = tryParseJsonSafe(rawText);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      const validKeys = new Set(['atkPct', 'pleasurePct', 'critRate', 'critDmg', 'dodgeRate', 'lifesteal', 'comboRate', 'startShield', 'bleedOnHit', 'burnOnPl', 'clothResAdd', 'pleasureResAdd', 'ultPerTurn', 'killHeal']);
      const offers = parsed.slice(0, 4).map((x, i) => {
        if (x.kind === 'relic' || validKeys.has(x.buffKey)) {
          const bk = validKeys.has(x.buffKey) ? x.buffKey : 'atkPct';
          const cap = bk === 'bleedOnHit' || bk === 'burnOnPl' ? 2 : bk === 'critDmg' || bk === 'startShield' ? 48 : 35;
          const val = Math.max(1, Math.min(cap, Math.round(Number(x.val) || (cap <= 2 ? 1 : 20))));
          const relic = { id: `api_rel_${Date.now()}_${i}`, name: String(x.name || '异境秘印').slice(0, 12), buffKey: bk, val, desc: String(x.desc || '强力局内秘境祝福').slice(0, 48) };
          const pc = Math.max(60, Math.min(180, Math.round(Number(x.priceCrystals) || (85 + floor * 15))));
          return { id: `mo_r_${Date.now()}_${i}`, kind: 'relic', name: relic.name, relic, priceCrystals: pc, priceTokens: Math.round(pc * 0.8), desc: `【副API遗物】${relic.desc}`, aiGen: true };
        }
        const clamped = clampGeneratedStockItem(x, Math.min(5, floor + 1), i);
        const pc = Math.max(65, Math.min(190, Math.round((clamped.price || 150) * 0.6)));
        return { id: `mo_i_${Date.now()}_${i}`, kind: clamped.type === 'skill' ? 'skill' : 'equip', name: clamped.name, item: clamped, priceCrystals: pc, priceTokens: Math.round(pc * 0.8), desc: `【副API${clamped.type === 'skill' ? '技能' : '装备'}】${clamped.desc}`, aiGen: true };
      });
      offers.push(
        { id: `m_heal_${Date.now()}`, kind: 'service_rest', name: '雪泉急救与战衣精修', priceCrystals: 45, priceTokens: 35, desc: '全队回复 60% 体力、战衣修满 100%、快感清零！' },
        { id: `m_sup_${Date.now()}`, kind: 'service_supply', name: '战地补给补货包', priceCrystals: 50, priceTokens: 40, desc: '立刻补给 冰雪圣水×2 + 补衣雪纱×1 + 清心香囊×1！' }
      );
      run.eventModal.offers = offers;
      run.eventModal.aiGenerated = true;
      sgUi.stsApiLoading = false;
      saveSnowgateData();
      showSgToast('副API 已为异境雪市铸造一批全新秘货！');
      return;
    }
  } catch (e) { console.warn('[snowgate] 副API行商回退:', e); }
  sgUi.stsApiLoading = false;
  run.eventModal = buildMerchantModalData(run.map.floor, run.eventModal.cellKey, run);
  showSgToast('副API 未就绪，已刷新行商常规货架！');
}

async function startNewExpedition(startFloor = 1) {
  const sd = ensureSnowgateData();
  const validParty = sd.partyIds.filter(n => isCharConquered(n)).slice(0, 3);
  if (!validParty.length) { showSgToast('请先编入至少 1 位已攻略的女伴再出征！'); return; }

  const activeRisks = (sgUi.selectedRisks || []).filter(id => RISK_MODIFIER_CATALOG.some(r => r.id === id));
  const riskValBonusPct = activeRisks.reduce((s, id) => s + (RISK_MODIFIER_CATALOG.find(r => r.id === id)?.valBonus || 0), 0);
  const thinCloth = activeRisks.includes('thin_cloth');

  let insured = false;
  if (sgUi.buyInsurance) {
    const pf = getProfileDataFromMvu();
    if (pf.tokens < INSURANCE_COST) {
      showSgToast(`代币不足 ✦${INSURANCE_COST}，无法购买【雪织全险保单】（已为你取消勾选或先去变卖秘宝）！`);
      sgUi.buyInsurance = false;
      sgRender();
      return;
    }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - INSURANCE_COST); });
    insured = true;
    sgUi.buyInsurance = false;
  }

  const team = validParty.map(name => {
    const r = ensureRosterEntry(name);
    const st = computeMemberStats(name);
    return {
      name, lv: st.lv, maxHp: st.maxHp, hp: st.maxHp,
      pleasure: 0, cloth: thinCloth ? 65 : 100, shield: 0, bound: false, stunned: false, out: false,
      atk: st.atk, pleasureAtk: st.pleasureAtk, clothRes: st.clothRes, pleasureRes: st.pleasureRes,
      critRate: st.critRate, critDmg: st.critDmg, dodgeRate: st.dodgeRate,
      lifesteal: st.lifesteal, comboRate: st.comboRate,
      ultBonus: st.ultBonus, toySelfPl: st.toySelfPl, setCounts: st.setCounts, activeSets: st.activeSets,
      equippedBrief: st.equippedBrief, frostShieldUsed: false,
      counterTurns: 0, evasionTurns: 0, critBuffTurns: 0, regenTurns: 0,
      climaxCount: 0, wasBound: false, fatalBlow: '',
      pureLoveBonus: st.pureLoveBonus, hypnoBonus: st.hypnoBonus,
      title: st.title, outfit: st.outfit,
      skills: r.skills.slice(0, 4).map(s => Object.assign({}, s, { curCd: 0 })),
    };
  });

  const hypLv = Math.max(1, Math.min(5, Number(state.statData?.主角?.催眠术等级) || 1));
  const sbTier = getSafeBoxTier(sd.safeBoxLv);
  const bgTier = getBagTier(sd.bagLv);
  const synergies = computePartySynergies(validParty);
  const shrine = getEnshrinedBonuses(sd);
  const initBuffs = makeEmptyRunBuffs();
  initBuffs.atkPct += shrine.atkPct;
  initBuffs.pleasurePct += shrine.pleasurePct;
  initBuffs.startShield += shrine.startShield;
  synergies.forEach(sy => {
    if (sy.atkPct) initBuffs.atkPct += sy.atkPct;
    if (sy.pleasurePct) initBuffs.pleasurePct += sy.pleasurePct;
    if (sy.critDmg) initBuffs.critDmg += sy.critDmg;
    if (sy.dodgeRate) initBuffs.dodgeRate += sy.dodgeRate;
    if (sy.comboRate) initBuffs.comboRate += sy.comboRate;
    if (sy.lifesteal) initBuffs.lifesteal += sy.lifesteal;
    if (sy.clothResAdd) initBuffs.clothResAdd += sy.clothResAdd;
    if (sy.pleasureResAdd) initBuffs.pleasureResAdd += sy.pleasureResAdd;
    if (sy.startShield) initBuffs.startShield += sy.startShield;
  });

  sd.stats.runs = (Number(sd.stats.runs) || 0) + 1;
  sd.activeRun = {
    runId: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    startedAt: Date.now(),
    map: createInfiniteMap(startFloor),
    team,
    activeIdx: 0,
    safeBoxGrid: createGrid(sbTier.cols, sbTier.rows),
    bagGrid: createGrid(bgTier.cols, bgTier.rows),
    keys: 0,
    crystals: 60 + startFloor * 25,
    relics: [],
    synergies,
    buffs: initBuffs,
    riskIds: activeRisks,
    riskValBonusPct,
    insured,
    bountyMult: 1.0,
    bossKilled: false,
    baronsKilled: 0,
    damagedEliteWins: 0,
    craftCount: 0,
    lostPackFoundOnFloor: false,
    lostPackCache: null,
    prefetchedEncounters: [],
    erosion: 0,
    ultGauge: 35,
    expEarned: 0,
    kills: 0,
    sexWins: 0,
    cmdCharges: { calm: 1 + Math.floor(hypLv / 2), overdrive: hypLv >= 3 ? 2 : 1, smoke: 1 },
    battle: null,
    lootModal: null,   // 三角洲逐格旋转搜索容器弹窗
    eventModal: null,
    exitPrompt: false,
    showBagDrawer: false,
    battleRecords: [], // 完整逐场战斗细节记录（写进正文绝不省略！）
    highlights: [],    // 摸金高光（大金/小红/绝世大红/金库/祭坛）
    log: [
      `踏入【第 ${startFloor} 层 · ${FLOOR_THEMES[startFloor - 1].name}】，${validParty.join('、')}在灵光中换上战斗装，步入无尽雪夜迷雾。`,
      ...(insured ? ['🛡️ 【雪织全险保单】已生效！本趟即便战败也 100% 保住所有装备与技能！'] : []),
      ...(activeRisks.length ? [`🔥 高危词条生效（撤离估值 +${riskValBonusPct}%）：${activeRisks.map(id => RISK_MODIFIER_CATALOG.find(x => x.id === id)?.name).join(' · ')}！`] : []),
      ...(synergies.length ? [`✨ 队内专属羁绊激活：${synergies.map(s => `【${s.name}】`).join(' · ')}！`] : []),
    ],
  };
  sd.lastResult = null;
  sgUi.battleSubMenu = '';
  sgUi.selectedGridItem = null;
  SnowgateSFX.portal();
  saveSnowgateData();
  prefetchSubApiEncounterInBg(sd.activeRun);
  if (startFloor >= 4) prefetchLostPackInBg(sd.activeRun);
  sgRender();
}

function resumeSavedExpedition() {
  const sd = ensureSnowgateData();
  if (!sd.savedRun) { showSgToast('当前没有临时存档。'); return; }
  sd.activeRun = JSON.parse(JSON.stringify(sd.savedRun));
  sd.savedRun = null;
  migrateRunIfLegacy(sd.activeRun, sd);
  sd.activeRun.exitPrompt = false;
  sd.activeRun.eventModal = null;
  sd.activeRun.lootModal = null;
  sd.activeRun.battle = null;
  sgUi.battleSubMenu = '';
  sgUi.selectedGridItem = null;
  saveSnowgateData();
  showSgToast(`已读取第 ${sd.activeRun.map.floor} 层临时存档，继续探索！`);
}

// =========================================================================
// 9. 严格梯度 4 层战利品掉率表 + 零闪屏 60FPS 逐格旋转鉴定系统
// =========================================================================
const FLOOR_LOOT_WEIGHTS = {
  // 第1层（入门发育场）：白绿蓝为主，偶出紫与极稀小金，绝不掉大金/小红/大红！
  1: { common: 50, uncommon: 30, rare: 14, epic: 4.8, gold_small: 1.2, gold_big: 0,   red_small: 0,   red_big: 0 },
  // 第2层（进阶中危场）：蓝紫主力，小金惊喜，极罕见大金，绝不掉3×3绝世大红！
  2: { common: 25, uncommon: 28, rare: 24, epic: 15,  gold_small: 6.2, gold_big: 1.6, red_small: 0.2, red_big: 0 },
  // 第3层（高危摸金场）：紫与小金主力，真正开始爆大金/小红，并有珍稀几率搏 3×3 大红！
  3: { common: 8,  uncommon: 15, rare: 24, epic: 24,  gold_small: 16,  gold_big: 8.5, red_small: 3.5, red_big: 1.0 },
  // 第4层（漆黑雪渊终极场）：满地紫金，专刷大金/小红与 3×3 绝世大红！
  4: { common: 2,  uncommon: 6,  rare: 15, epic: 24,  gold_small: 23,  gold_big: 16,  red_small: 9.5, red_big: 4.5 },
};

function rollLootItem(floorNum, erosion = 0, bonusBoost = false) {
  const f = Math.max(1, Math.min(4, Number(floorNum) || 1));
  const theme = FLOOR_THEMES[f - 1];
  const base = FLOOR_LOOT_WEIGHTS[f];
  const erMult = 1 + Math.min(0.65, (Math.max(0, erosion) / 100) * 0.65);
  const boostMult = bonusBoost ? 1.75 : 1.0;
  const sdNow = ensureSnowgateData();
  const riskBoost = 1 + Math.min(0.45, ((sdNow.activeRun?.riskIds?.length) || 0) * 0.14);
  const hiMult = erMult * boostMult * riskBoost;

  const w = {
    common: base.common,
    uncommon: base.uncommon,
    rare: base.rare * (bonusBoost ? 1.15 : 1),
    epic: base.epic * (bonusBoost ? 1.35 : 1) * (1 + (erosion / 100) * 0.25),
    gold_small: base.gold_small * hiMult,
    gold_big: base.gold_big * hiMult + (f === 1 && bonusBoost && erosion >= 50 ? 0.35 : 0),
    red_small: base.red_small * hiMult,
    red_big: base.red_big * hiMult,
  };
  const entries = Object.entries(w).filter(([, v]) => v > 0);
  const totalW = entries.reduce((s, [, v]) => s + v, 0);
  let roll = Math.random() * totalW;
  let pickedRarity = 'common';
  for (const [rk, rv] of entries) {
    roll -= rv;
    if (roll <= 0) { pickedRarity = rk; break; }
  }

  const cands = LOOT_POOL.filter(x => x.rarity === pickedRarity && (!x.hardcoreOnly || (!sdNow.pureLoveGuard && f >= 4)));
  const picked = (cands.length ? cands : LOOT_POOL.filter(x => !x.hardcoreOnly))[Math.floor(Math.random() * (cands.length || LOOT_POOL.filter(x => !x.hardcoreOnly).length))];
  const tokenVal = Math.round(picked.baseToken * theme.lootMult * (0.92 + Math.random() * 0.2));
  return {
    id: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lootKind: 'treasure',
    iconKey: picked.iconKey,
    w: picked.w, h: picked.h,
    name: picked.name, rarity: picked.rarity,
    tokenVal, yenVal: tokenVal * 100, desc: picked.desc,
  };
}

function rollGearDropForRun(floorNum) {
  const pool = buildOfflineShopStock(Math.min(5, floorNum + 1));
  const obj = pool[Math.floor(Math.random() * pool.length)];
  const dims = getItemDims(obj);
  return Object.assign({}, obj, {
    id: `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lootKind: obj.type === 'skill' ? 'skill_book' : 'gear',
    w: dims.w, h: dims.h,
    tokenVal: Math.round((obj.price || 140) * 0.65),
    yenVal: Math.round((obj.price || 140) * 65),
  });
}

function openLootContainer(title, rawItems, subDesc = '') {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run) return;
  clearSearchTimer();
  const grid = createGrid(6, 5);
  // 优先放尺寸大的物品确保能摆进容器
  const ordered = [...rawItems].sort((a, b) => {
    const da = getItemDims(a), db = getItemDims(b);
    return (db.w * db.h) - (da.w * da.h);
  });
  ordered.forEach(raw => {
    const rm = RARITY_META[raw.rarity] || RARITY_META.common;
    const item = Object.assign({}, raw, {
      revealed: false,
      searching: false,
      justRevealed: false,
      progress: 0,
      accMs: 0,
      searchMs: rm.searchMs || 650,
    });
    placeItemAuto(grid, item);
  });
  // 严格按三角洲顺序：从上到下、从左到右逐格扫描（绝不乱序跳动！）
  const queueIds = grid.items.slice().sort((a, b) => (a.y - b.y) || (a.x - b.x)).map(it => it.id);
  run.lootModal = {
    title,
    subDesc: subDesc || '正在按格序逐一检索物资，品质越高旋转鉴定越慢……',
    grid,
    queueIds,
    curIdx: 0,
    lastStepAt: Date.now(),
    lastTickAt: 0,
    fastMode: false,
    done: queueIds.length === 0,
  };
  sgUi.selectedGridItem = null;
  saveSnowgateData();
  sgRender();
  startContainerSearchLoop();
}

function triggerBigRedCelebration(item) {
  sgUi.bigRedFlash = { name: item.name, tokenVal: item.tokenVal, rarity: item.rarity, seq: Date.now() };
  setTimeout(() => {
    if (sgUi.bigRedFlash && Date.now() - sgUi.bigRedFlash.seq >= 2100) {
      sgUi.bigRedFlash = null;
      if (state.activeApp === 'snowgate') sgRender();
    }
  }, 2250);
}

function startContainerSearchLoop() {
  clearSearchTimer();
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || !run.lootModal || run.lootModal.done) return;

  const tickStep = () => {
    const curRun = ensureSnowgateData().activeRun;
    const lm = curRun?.lootModal;
    if (!lm || lm.done) { clearSearchTimer(); return; }

    while (lm.curIdx < lm.queueIds.length && !lm.grid.items.find(x => x.id === lm.queueIds[lm.curIdx])) {
      lm.curIdx++;
    }
    if (lm.curIdx >= lm.queueIds.length) {
      lm.done = true;
      lm.grid.items.forEach(x => { x.justRevealed = false; });
      lm.subDesc = '全部检索完毕！直接拖动或点击物品装入安全箱/行囊。';
      clearSearchTimer();
      saveSnowgateData();
      sgRender();
      return;
    }

    const curItem = lm.grid.items.find(x => x.id === lm.queueIds[lm.curIdx]);
    if (!curItem) return;
    const now = Date.now();
    let needDomPatch = false;
    if (!curItem.searching) {
      lm.grid.items.forEach(x => { x.justRevealed = false; });
      curItem.searching = true;
      curItem.progress = 0;
      curItem.accMs = 0;
      lm.lastStepAt = now;
      lm.lastTickAt = 0;
      needDomPatch = true;
    }

    const rm = RARITY_META[curItem.rarity] || RARITY_META.common;
    const dt = Math.max(0, Math.min(250, now - (lm.lastStepAt || now)));
    lm.lastStepAt = now;
    curItem.accMs = (curItem.accMs || 0) + dt * (lm.fastMode ? 3.5 : 1.0);
    const pct = Math.min(100, Math.round((curItem.accMs / Math.max(200, curItem.searchMs)) * 100));
    curItem.progress = pct;

    const nextDesc = rm.tier >= 3
      ? '🔴 警告！检测到极高纯度绯红神物波动！！正在屏息缓慢鉴定……'
      : rm.tier === 2
        ? '⚡ 检测到强烈金色灵脉共鸣！似乎是稀世金宝，鉴定中……'
        : '正在按格序逐一检索物资，品质越高旋转鉴定越慢……';
    lm.subDesc = nextDesc;

    const tickGap = Math.round((rm.tier >= 3 ? 340 : rm.tier === 2 ? 270 : rm.tier === 1 ? 210 : 160) / (lm.fastMode ? 2 : 1));
    if (now - lm.lastTickAt >= tickGap) {
      lm.lastTickAt = now;
      SnowgateSFX.searchTick(rm.tier);
    }

    if (curItem.accMs >= curItem.searchMs) {
      lm.grid.items.forEach(x => { x.justRevealed = false; });
      curItem.searching = false;
      curItem.revealed = true;
      curItem.justRevealed = true;
      curItem.progress = 100;
      SnowgateSFX.reveal(curItem.rarity);
      if (isRedRarity(curItem.rarity)) {
        triggerBigRedCelebration(curItem);
        curRun.highlights.push(`在【${lm.title}】中摸出绝世珍宝「${curItem.name}」（${curItem.w}×${curItem.h}格 · 估价✦${curItem.tokenVal}）！`);
        curRun.log.unshift(`🔴 震撼出红！！从【${lm.title}】检索出「${curItem.name}」（${curItem.w}×${curItem.h}格，估价 ✦${curItem.tokenVal}）！`);
      } else if (isGoldRarity(curItem.rarity)) {
        curRun.highlights.push(`在【${lm.title}】中摸出金宝「${curItem.name}」（估价✦${curItem.tokenVal}）`);
        curRun.log.unshift(`🟡 出金！！检索出「${curItem.name}」（${curItem.w}×${curItem.h}格，估价 ✦${curItem.tokenVal}）！`);
      }
      lm.curIdx++;
      lm.lastStepAt = now;
      // 立刻激活下一格的旋转态，省去一次多余重绘！
      if (lm.curIdx < lm.queueIds.length) {
        const nxt = lm.grid.items.find(x => x.id === lm.queueIds[lm.curIdx]);
        if (nxt && !nxt.revealed) { nxt.searching = true; nxt.progress = 0; nxt.accMs = 0; }
      } else {
        lm.done = true;
        lm.subDesc = '全部检索完毕！直接拖动或点击物品装入安全箱/行囊。';
        clearSearchTimer();
        saveSnowgateData();
      }
      // 仅在单格揭晓瞬间重绘一次，随后自动清除跳动标记，绝不反复闪跳！
      if (state.activeApp === 'snowgate') sgRender();
      const revealedId = curItem.id;
      setTimeout(() => {
        const itemRef = ensureSnowgateData().activeRun?.lootModal?.grid?.items?.find(x => x.id === revealedId);
        if (itemRef) itemRef.justRevealed = false;
      }, 500);
      return;
    }

    // 扫描进行中：零全页重绘！仅直接更新进度条宽度与标题文字，60FPS 零闪屏零卡顿！
    if (needDomPatch) {
      if (state.activeApp === 'snowgate') sgRender();
    } else if (uiDoc && state.activeApp === 'snowgate') {
      const progEl = uiDoc.querySelector(`[data-sg-cprog="${curItem.id}"]`);
      if (progEl) progEl.style.width = `${pct}%`;
      const descEl = uiDoc.getElementById('sg-loot-subdesc');
      if (descEl && descEl.textContent !== nextDesc) descEl.textContent = nextDesc;
    }
  };

  searchAnimTimer = setInterval(tickStep, 65);
  tickStep();
}

// =========================================================================
// 10. 无限大地图移动逻辑与事件交互
// =========================================================================
function movePlayerTo(nx, ny) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || run.battle || run.eventModal || run.lootModal || run.exitPrompt || sgUi.inspectChar || sgUi.showRankModal) return;
  const map = run.map;
  const dx = nx - map.pos.x, dy = ny - map.pos.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) { showSgToast('只能向上下左右相邻一格推进！'); return; }

  map.lastDir = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
  map.moveSeq = (map.moveSeq || 0) + 1;
  map.pos = { x: nx, y: ny };
  map.steps += 1;
  SnowgateSFX.step();

  const k = cellKey(nx, ny);
  let cell = map.cells[k];
  const isFirstVisit = !cell;
  if (!cell) {
    map.discovered += 1;
    const type = rollInfiniteTileType(map, run.erosion || 0);
    cell = { x: nx, y: ny, type, visited: true, cleared: false };
    map.cells[k] = cell;
    if (type === 'exit') map.exitPos = { x: nx, y: ny };
  }

  // 每步增加深渊侵蚀度（若开启【绯雾急涌】词条则增速 ×1.5！）
  const fastEr = (run.riskIds || []).includes('fast_erosion') ? 1.5 : 1.0;
  const erAdd = Math.round((isFirstVisit ? 5 : 3) * fastEr);
  run.erosion = Math.min(100, (run.erosion || 0) + erAdd);
  if (isFirstVisit) {
    run.team.forEach(m => { if (!m.out) m.pleasure = Math.max(0, m.pleasure - 4); });
  }

  if (cell.type === 'exit') {
    run.exitPrompt = true;
    SnowgateSFX.portal();
    run.log.unshift(`⛩️ 抵达【朱红撤离鸟居】(${nx},${ny})！可撤离、存档、下层，或先继续探索稍后再灵符回传！`);
    saveSnowgateData();
    sgRender();
    return;
  }

  // 《Quasimorph》经典机制：侵蚀达到 100% 触发【红月异变】——空降强敌【红月巡猎使】！
  if (run.erosion >= 100) {
    run.log.unshift('🌑 深渊侵蚀飙升至 100%！【红月异变】降临——强敌【红月巡猎使】撕裂迷雾扑来！！');
    saveSnowgateData();
    startRedMoonBaronBattle(k);
    return;
  }

  if (!cell.cleared) {
    if (cell.type === 'chest') {
      cell.cleared = true;
      // 第 4 层异步联机彩蛋：16% 概率偶遇其他玩家战败遗落的【雪渊失落行囊】！
      if (map.floor >= 4 && !run.lostPackFoundOnFloor && run.lostPackCache?.item && Math.random() < 0.16) {
        run.lostPackFoundOnFloor = true;
        const lp = run.lostPackCache;
        const dropped = Object.assign({
          id: `lp_${Date.now()}`, lootKind: 'treasure', yenVal: (lp.item.tokenVal || 500) * 100,
        }, lp.item);
        const bonus = rollLootItem(map.floor, run.erosion, true);
        run.highlights.push(`在第4层捡到玩家「${lp.nickname}」战败遗落的失落行囊（内藏「${dropped.name}」）`);
        run.log.unshift(`📦 坐标 (${nx},${ny}) 发现【雪渊漂流遗骸】！玩家「${lp.nickname}」被 ${lp.killer} 击败前留言：「${lp.note}」`);
        openLootContainer(
          `📦 玩家「${lp.nickname}」遗落的战损行囊`,
          [dropped, bonus],
          `临终留言：「${lp.note}」（击败者：${lp.killer}）`
        );
        return;
      }
      const cnt = Math.random() < 0.35 + run.erosion * 0.003 ? 3 : 2;
      const items = [];
      for (let i = 0; i < cnt; i++) items.push(rollLootItem(map.floor, run.erosion, i === 0 && Math.random() < 0.22));
      if (Math.random() < (map.floor >= 2 ? 0.18 : 0.1)) items.push(rollGearDropForRun(map.floor));
      run.log.unshift(`📦 坐标 (${nx},${ny}) 发现雪覆秘境物资箱，开始逐格检索！`);
      openLootContainer('雪覆秘境物资箱', items);
      return;
    }
    if (cell.type === 'merchant') {
      run.eventModal = buildMerchantModalData(map.floor, k, run);
      run.log.unshift(`🏪 坐标 (${nx},${ny}) 偶遇【异境雪市行商】，琳琅满目的局内遗物与技能等待选购！`);
      SnowgateSFX.reveal('rare');
      saveSnowgateData(); sgRender(); return;
    }
    if (cell.type === 'encounter') {
      if (run.prefetchedEncounters?.length) {
        const raw = run.prefetchedEncounters.shift();
        run.eventModal = sanitizeApiEncounter(raw, map.floor, k);
      } else {
        const pick = STS_ENCOUNTER_POOL[Math.floor(Math.random() * STS_ENCOUNTER_POOL.length)];
        run.eventModal = Object.assign({ kind: 'encounter', cellKey: k, aiGenerated: false }, JSON.parse(JSON.stringify(pick)));
      }
      prefetchSubApiEncounterInBg(run);
      run.log.unshift(`✨ 坐标 (${nx},${ny}) 触发尖塔式异境奇遇：【${run.eventModal.title}】！`);
      SnowgateSFX.portal();
      saveSnowgateData(); sgRender(); return;
    }
    if (cell.type === 'campfire') {
      run.eventModal = { kind: 'campfire', cellKey: k, step: 'main' };
      run.log.unshift(`🔥 坐标 (${nx},${ny}) 发现暖光流转的【灵锻雪火营地】！可休整、淬炼强化技能或冥想遗物！`);
      SnowgateSFX.heal();
      saveSnowgateData(); sgRender(); return;
    }
    if (cell.type === 'vault') {
      run.eventModal = { kind: 'vault', cellKey: k };
      run.log.unshift(`🗝️ 坐标 (${nx},${ny}) 发现贴满金纹封印的【秘境金库】！`);
      saveSnowgateData(); sgRender(); return;
    }
    if (cell.type === 'altar') {
      run.eventModal = { kind: 'altar', cellKey: k };
      run.log.unshift(`🔮 坐标 (${nx},${ny}) 踏入微光流转的【绯雪秘境祭坛】……`);
      saveSnowgateData(); sgRender(); return;
    }
    if (cell.type === 'spring') {
      cell.cleared = true;
      SnowgateSFX.heal();
      run.team.forEach(m => {
        if (!m.out) {
          m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.42));
          m.pleasure = Math.max(0, m.pleasure - 38);
          m.cloth = Math.min(100, m.cloth + 40);
          m.bound = false;
        }
      });
      run.erosion = Math.max(0, run.erosion - 14);
      run.log.unshift(`♨️ 发现【双子雪泉分流】，全队饮下圣水恢复体力与战衣、平复快感，深渊侵蚀 -14%！`);
    } else if (cell.type === 'trap') {
      cell.cleared = true;
      const m = run.team[run.activeIdx];
      if (m && !m.out) {
        const clothDmg = Math.max(8, Math.round(18 * (1 - Math.min(82, m.clothRes + (run.buffs?.clothResAdd || 0)) / 100)));
        const pGain = Math.max(8, Math.round(20 * (1 - Math.min(82, m.pleasureRes + (run.buffs?.pleasureResAdd || 0)) / 100)));
        m.cloth = Math.max(0, m.cloth - clothDmg);
        m.pleasure = Math.min(99, m.pleasure + pGain);
        SnowgateSFX.enemyHit(true);
        run.log.unshift(`⚠️ 触发【绯雾碎衣陷阱】！${m.name}战斗装受损 -${clothDmg}%、快感骤升 +${pGain}！`);
      }
    } else if (cell.type === 'enemy' || cell.type === 'elite') {
      map.lastTileWasBattle = true;
      startBattle(cell.type === 'elite', k);
      return;
    } else {
      cell.cleared = true;
      map.lastTileWasBattle = false;
      run.team.forEach(m => {
        if (!m.out) {
          m.hp = Math.min(m.maxHp, m.hp + 4);
          m.pleasure = Math.max(0, m.pleasure - 5);
        }
      });
      const flavor = EMPTY_PATH_FLAVORS[Math.floor(Math.random() * EMPTY_PATH_FLAVORS.length)];
      run.log.unshift(`❄️ (${nx},${ny}) ${flavor}`);
    }
  }
  if (cell.type !== 'enemy' && cell.type !== 'elite') map.lastTileWasBattle = false;
  saveSnowgateData();
  sgRender();
}

function teleportToDiscoveredExit() {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.map.exitPos || run.battle || run.lootModal || run.eventModal) return;
  const ex = run.map.exitPos;
  run.map.pos = { x: ex.x, y: ex.y };
  run.exitPrompt = true;
  SnowgateSFX.portal();
  run.log.unshift(`⛩️ 激活神社回传灵符！瞬间传送回已定位的朱红撤离鸟居 (${ex.x},${ex.y})！`);
  saveSnowgateData();
  sgRender();
}

function upgradeMemberSkillInRun(m, skillIdx, pct = 30) {
  if (!m || !m.skills?.[skillIdx]) return null;
  const sk = m.skills[skillIdx];
  sk.power = Math.round((Number(sk.power) || 35) * (1 + pct / 100));
  sk.upgradeLv = (Number(sk.upgradeLv) || 0) + 1;
  if (!sk.name.includes('+')) sk.name = `${sk.name}+1`;
  else sk.name = sk.name.replace(/\+\d+$/, `+${sk.upgradeLv}`);
  return sk;
}

async function resolveMerchantPurchase(offerId, payWith = 'crystals') {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const ev = run?.eventModal;
  if (!run || !ev || ev.kind !== 'merchant') return;
  const idx = (ev.offers || []).findIndex(o => o.id === offerId);
  if (idx < 0) return;
  const off = ev.offers[idx];
  const pf = getProfileDataFromMvu();
  const cost = payWith === 'tokens' ? off.priceTokens : off.priceCrystals;
  if (payWith === 'tokens') {
    if (pf.tokens < cost) { showSgToast(`系统代币不足（需 ✦${cost}）！`); return; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - cost); });
  } else {
    if ((run.crystals || 0) < cost) { showSgToast(`局内灵晶不足（需 ${cost}，可卖杂物或打怪获取，或改用系统代币）！`); return; }
    run.crystals -= cost;
  }

  ev.offers.splice(idx, 1);
  const lead = run.team[run.activeIdx];
  if (off.kind === 'relic' && off.relic) {
    applyRelicToRun(run, off.relic);
    run.highlights.push(`在异境雪市购得局内遗物「${off.relic.name}」（${off.relic.desc}）`);
    run.log.unshift(`💎 购入局内遗物「${off.relic.name}」：${off.relic.desc}！`);
    SnowgateSFX.reveal('gold_small');
  } else if (off.kind === 'equip' && off.item) {
    const eq = Object.assign({}, off.item, { id: `meq_${Date.now()}` });
    if (lead) {
      const r = ensureRosterEntry(lead.name);
      if (r.equips[eq.slot]) sd.ownedEquips.push(r.equips[eq.slot]);
      r.equips[eq.slot] = eq;
      const st = computeMemberStats(lead.name);
      lead.maxHp = st.maxHp; lead.atk = st.atk; lead.pleasureAtk = st.pleasureAtk;
      lead.clothRes = st.clothRes; lead.pleasureRes = st.pleasureRes;
      lead.critRate = st.critRate; lead.critDmg = st.critDmg; lead.dodgeRate = st.dodgeRate;
      lead.lifesteal = st.lifesteal; lead.comboRate = st.comboRate;
      lead.ultBonus = st.ultBonus; lead.toySelfPl = st.toySelfPl;
      lead.setCounts = st.setCounts; lead.activeSets = st.activeSets; lead.equippedBrief = st.equippedBrief;
    } else {
      sd.ownedEquips.push(eq);
    }
    run.highlights.push(`在异境雪市即买即穿「${eq.name}」`);
    run.log.unshift(`🛡️ 购入并立刻为${lead?.name || '队伍'}换上「${eq.name}」！`);
    SnowgateSFX.reveal(eq.rarity || 'rare');
  } else if (off.kind === 'skill' && off.item) {
    const sk = Object.assign({}, off.item, { id: `msk_${Date.now()}`, curCd: 0 });
    if (lead && lead.skills.length < 4) {
      lead.skills.push(sk);
      const r = ensureRosterEntry(lead.name);
      if (r.skills.length < 4) r.skills.push(Object.assign({}, sk));
      run.log.unshift(`📜 ${lead.name}在雪市现场领悟了新技能「${sk.name}」！`);
    } else {
      sd.ownedSkills.push(sk);
      run.log.unshift(`📜 购入技能书「${sk.name}」（技能槽已满，已自动收入营地技能库）！`);
    }
    SnowgateSFX.heal();
  } else if (off.kind === 'service_rest') {
    run.team.forEach(t => { if (!t.out) { t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.6)); t.cloth = 100; t.pleasure = 0; t.bound = false; } });
    run.log.unshift('♨️ 享受了雪泉急救精修！全队回血、战衣满修、快感清零！');
    SnowgateSFX.heal();
  } else if (off.kind === 'service_supply') {
    sd.consumables.holy_water = (sd.consumables.holy_water || 0) + 2;
    sd.consumables.repair_silk = (sd.consumables.repair_silk || 0) + 1;
    sd.consumables.calm_incense = (sd.consumables.calm_incense || 0) + 1;
    run.log.unshift('🎒 购入战地补给包：圣水+2、补衣纱+1、清心香囊+1！');
    SnowgateSFX.place();
  }
  saveSnowgateData();
  showSgToast(`已购得「${off.name}」！`);
}

function sellJunkToMerchant() {
  const run = ensureSnowgateData().activeRun;
  if (!run) return;
  const kept = [];
  let soldCnt = 0, gain = 0;
  for (const it of (run.bagGrid?.items || [])) {
    if (it.lootKind === 'treasure' && (it.rarity === 'common' || it.rarity === 'uncommon')) {
      soldCnt++;
      gain += Math.max(15, Math.round((it.tokenVal || 25) * 0.75));
    } else {
      kept.push(it);
    }
  }
  if (!soldCnt) { showSgToast('行囊里没有白/绿低阶杂物可卖！'); return; }
  run.bagGrid.items = kept;
  run.crystals = (run.crystals || 0) + gain;
  SnowgateSFX.reveal('uncommon');
  saveSnowgateData();
  showSgToast(`售出 ${soldCnt} 件杂物腾出空格，换得 +${gain} 秘境灵晶！`);
}

function resolveStsEncounterChoice(choiceIdx) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const ev = run?.eventModal;
  if (!run || !ev || ev.kind !== 'encounter') return;
  const ch = ev.choices?.[choiceIdx];
  if (!ch) return;
  if ((ch.costCrystals || 0) > 0 && (run.crystals || 0) < ch.costCrystals) {
    showSgToast(`局内灵晶不足（需 ${ch.costCrystals}）！`);
    return;
  }

  const cell = run.map.cells[ev.cellKey];
  if (cell) cell.cleared = true;
  run.eventModal = null;
  const lead = run.team[run.activeIdx];

  if (ch.costCrystals) run.crystals -= ch.costCrystals;
  if (lead && !lead.out) {
    if (ch.costHp) lead.hp = Math.max(1, lead.hp - ch.costHp);
    if (ch.costCloth) lead.cloth = Math.max(0, lead.cloth - ch.costCloth);
    if (ch.costPl) lead.pleasure = Math.min(96, lead.pleasure + ch.costPl);
  }

  const eff = ch.effect;
  const val = Number(ch.val) || 20;
  if (eff === 'buff_atk') {
    applyRelicToRun(run, { id: `enc_atk_${Date.now()}`, name: `${ev.title.slice(0, 5)}·锋芒`, buffKey: 'atkPct', val, desc: `全队正攻 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队正攻 +${val}% 强力增幅`);
    run.log.unshift(`⚔️ 【${ev.title}】抉择成功！全队本局正攻永久 +${val}%！`);
    SnowgateSFX.reveal('epic');
  } else if (eff === 'buff_pleasure') {
    applyRelicToRun(run, { id: `enc_pl_${Date.now()}`, name: `${ev.title.slice(0, 5)}·魅欲`, buffKey: 'pleasurePct', val, desc: `全队反榨 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队反榨 +${val}% 强力增幅`);
    run.log.unshift(`💖 【${ev.title}】抉择成功！全队本局反榨威力永久 +${val}%！`);
    SnowgateSFX.pleasureHit(true);
  } else if (eff === 'buff_crit') {
    applyRelicToRun(run, { id: `enc_cr_${Date.now()}`, name: `${ev.title.slice(0, 5)}·心眼`, buffKey: 'critRate', val, desc: `全队暴击率 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队暴击率 +${val}% 强力增幅`);
    run.log.unshift(`🎯 【${ev.title}】抉择成功！全队本局暴击率永久 +${val}%！`);
    SnowgateSFX.reveal('gold_small');
  } else if (eff === 'buff_dodge') {
    applyRelicToRun(run, { id: `enc_dg_${Date.now()}`, name: `${ev.title.slice(0, 5)}·幻步`, buffKey: 'dodgeRate', val, desc: `全队闪避率 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队闪避率 +${val}% 强力增幅`);
    run.log.unshift(`💨 【${ev.title}】抉择成功！全队本局闪避率永久 +${val}%！`);
    SnowgateSFX.reveal('epic');
  } else if (eff === 'buff_combo') {
    applyRelicToRun(run, { id: `enc_cb_${Date.now()}`, name: `${ev.title.slice(0, 5)}·连影`, buffKey: 'comboRate', val, desc: `全队二段追击 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队二段追击率 +${val}%`);
    run.log.unshift(`⚡ 【${ev.title}】抉择成功！全队本局二段追击率永久 +${val}%！`);
    SnowgateSFX.reveal('epic');
  } else if (eff === 'buff_lifesteal') {
    applyRelicToRun(run, { id: `enc_ls_${Date.now()}`, name: `${ev.title.slice(0, 5)}·汲血`, buffKey: 'lifesteal', val, desc: `全队攻击吸血 +${val}%` });
    run.highlights.push(`在奇遇【${ev.title}】获得全队攻击吸血 +${val}%`);
    run.log.unshift(`🩸 【${ev.title}】抉择成功！全队本局攻击吸血永久 +${val}%！`);
    SnowgateSFX.heal();
  } else if (eff === 'forge_armor') {
    applyRelicToRun(run, { id: `enc_arm_${Date.now()}`, name: `${ev.title.slice(0, 5)}·护衣`, buffKey: 'clothResAdd', val, desc: `全队护衣 +${val}%` });
    run.team.forEach(t => { if (!t.out) t.cloth = 100; });
    run.log.unshift(`🛡️ 【${ev.title}】全队战衣满修 100% 且本局永久护衣 +${val}%！`);
    SnowgateSFX.heal();
  } else if (eff === 'upgrade_skill') {
    const skIdx = lead ? Math.floor(Math.random() * lead.skills.length) : 0;
    const up = upgradeMemberSkillInRun(lead, skIdx, val);
    run.highlights.push(`在奇遇【${ev.title}】将${lead?.name || ''}的「${up?.name || '技能'}」淬火增威 +${val}%`);
    run.log.unshift(`🔥 【${ev.title}】${lead?.name}的「${up?.name}」淬炼强化！威力飙升 +${val}%！`);
    SnowgateSFX.reveal('gold_small');
  } else if (eff === 'grant_relic' || eff === 'buy_relic') {
    const rel = pickRandomRelic(run);
    applyRelicToRun(run, rel);
    run.highlights.push(`在奇遇【${ev.title}】获得局内祝福遗物「${rel.name}」`);
    run.log.unshift(`💎 【${ev.title}】获得局内祝福遗物「${rel.name}」：${rel.desc}！`);
    SnowgateSFX.reveal('gold_small');
  } else if (eff === 'grant_crystals') {
    run.crystals = (run.crystals || 0) + val;
    run.log.unshift(`💠 【${ev.title}】收获 ${val} 枚秘境灵晶！`);
    SnowgateSFX.place();
  } else if (eff === 'calm_and_crystal') {
    run.crystals = (run.crystals || 0) + val;
    run.erosion = Math.max(0, (run.erosion || 0) - 8);
    run.team.forEach(t => { if (!t.out) t.pleasure = Math.max(0, t.pleasure - 20); });
    run.log.unshift(`❄️ 【${ev.title}】收获 ${val} 灵晶、全队快感 -20、侵蚀 -8%！`);
    SnowgateSFX.heal();
  } else if (eff === 'grant_consumable') {
    sd.consumables.holy_water = (sd.consumables.holy_water || 0) + 1;
    sd.consumables.repair_silk = (sd.consumables.repair_silk || 0) + 1;
    run.log.unshift(`🎒 【${ev.title}】获赠 双子冰雪圣水×1 与 灵织补衣雪纱×1！`);
    SnowgateSFX.place();
  } else if (eff === 'grant_skill') {
    const skPool = buildOfflineShopStock(Math.min(5, run.map.floor + 1)).filter(x => x.type === 'skill');
    const sk = Object.assign({}, skPool[0] || FALLBACK_SHOP_POOL[FALLBACK_SHOP_POOL.length - 1], { id: `esk_${Date.now()}`, curCd: 0 });
    if (lead && lead.skills.length < 4) {
      lead.skills.push(sk);
      run.log.unshift(`📜 【${ev.title}】${lead.name}现场领悟新技能「${sk.name}」！`);
    } else {
      sd.ownedSkills.push(sk);
      run.log.unshift(`📜 【${ev.title}】获得技能书「${sk.name}」（已收入营地技能库）！`);
    }
    SnowgateSFX.reveal('epic');
  } else if (eff === 'grant_equip') {
    const eqPool = buildOfflineShopStock(Math.min(5, run.map.floor + 1)).filter(x => x.type === 'equip');
    const eq = Object.assign({}, eqPool[0] || FALLBACK_SHOP_POOL[0], { id: `eeq_${Date.now()}`, lootKind: 'gear' });
    run.crystals = (run.crystals || 0) + val;
    if (lead) {
      const r = ensureRosterEntry(lead.name);
      if (r.equips[eq.slot]) sd.ownedEquips.push(r.equips[eq.slot]);
      r.equips[eq.slot] = eq;
      const st = computeMemberStats(lead.name);
      lead.maxHp = st.maxHp; lead.atk = st.atk; lead.pleasureAtk = st.pleasureAtk;
      lead.clothRes = st.clothRes; lead.pleasureRes = st.pleasureRes;
      lead.critRate = st.critRate; lead.critDmg = st.critDmg; lead.dodgeRate = st.dodgeRate;
      lead.lifesteal = st.lifesteal; lead.comboRate = st.comboRate;
      lead.ultBonus = st.ultBonus; lead.toySelfPl = st.toySelfPl;
      lead.setCounts = st.setCounts; lead.activeSets = st.activeSets; lead.equippedBrief = st.equippedBrief;
    }
    run.log.unshift(`🎁 【${ev.title}】为${lead?.name}即刻装备「${eq.name}」，并附赠 ${val} 灵晶！`);
    SnowgateSFX.reveal('rare');
  } else if (eff === 'heal_team') {
    run.team.forEach(t => { if (!t.out) { t.hp = Math.min(t.maxHp, t.hp + val); t.pleasure = 0; t.bound = false; } });
    run.log.unshift(`💚 【${ev.title}】全队恢复 ${val} 体力、快感彻底平复！`);
    SnowgateSFX.heal();
  } else if (eff === 'twin_xuezhi') {
    applyRelicToRun(run, { id: `enc_xz_${Date.now()}`, name: '雪织·霜华赐福', buffKey: 'atkPct', val, desc: `全队正攻 +${val}%` });
    run.team.forEach(t => { if (!t.out) t.cloth = Math.min(100, t.cloth + 40); });
    run.ultGauge = 100;
    run.log.unshift(`❄️ 【双子幻影】雪织赐予霜华加持！全队正攻 +${val}%、补衣 +40%、奥义蓄满 100%！`);
    SnowgateSFX.heal();
  } else if (eff === 'twin_xueling') {
    applyRelicToRun(run, { id: `enc_xl_${Date.now()}`, name: '雪铃·银铃静心', buffKey: 'pleasureResAdd', val, desc: `全队抗快感 +${val}%` });
    run.team.forEach(t => { if (!t.out) { t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.6)); t.pleasure = Math.max(0, t.pleasure - 45); } });
    run.log.unshift(`🔔 【双子幻影】雪铃摇响银铃！全队大回血降欲、且本局抗快感 +${val}%！`);
    SnowgateSFX.heal();
  } else if (eff === 'gamble_sts') {
    if (Math.random() < 0.6) {
      const rel = pickRandomRelic(run);
      applyRelicToRun(run, rel);
      const items = [rollLootItem(run.map.floor, run.erosion + 20, true), rollLootItem(run.map.floor, run.erosion, false)];
      run.highlights.push(`在奇遇【${ev.title}】豪赌大胜，抱走遗物「${rel.name}」与宝箱`);
      openLootContainer(`${ev.title} · 豪赌胜利匣`, items);
      return;
    }
    run.log.unshift(`👹 【${ev.title}】赌局失利！潜伏的精英守卫猛扑而出！`);
    saveSnowgateData();
    startBattle(true, ev.cellKey);
    return;
  }

  saveSnowgateData();
  sgRender();
}

function resolveCampfireAction(act, payload = '') {
  const run = ensureSnowgateData().activeRun;
  const ev = run?.eventModal;
  if (!run || !ev || ev.kind !== 'campfire') return;
  const cell = run.map.cells[ev.cellKey];

  if (act === 'open_forge') {
    ev.step = 'forge';
    sgRender(); return;
  }
  if (act === 'back_main') {
    ev.step = 'main';
    sgRender(); return;
  }
  if (cell) cell.cleared = true;
  run.eventModal = null;

  if (act === 'rest') {
    run.team.forEach(t => {
      if (!t.out) {
        t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.45));
        t.pleasure = Math.max(0, t.pleasure - 45);
        t.cloth = Math.min(100, t.cloth + 45);
        t.bound = false;
      }
    });
    SnowgateSFX.heal();
    run.log.unshift('🔥 在灵锻雪火旁围炉休整：全队恢复 45% 体力与战衣、平复 45 点快感！');
  } else if (act === 'meditate') {
    const rel = pickRandomRelic(run);
    applyRelicToRun(run, rel);
    run.ultGauge = 100;
    run.erosion = Math.min(100, (run.erosion || 0) + 10);
    SnowgateSFX.reveal('gold_small');
    run.highlights.push(`在灵锻雪火冥想领悟遗物「${rel.name}」`);
    run.log.unshift(`✨ 雪契冥想悟道！领悟局内遗物「${rel.name}」（${rel.desc}）且奥义蓄满 100%！`);
  } else if (act === 'forge_skill') {
    const [mIdx, sIdx] = String(payload).split(':').map(Number);
    const m = run.team[mIdx];
    const up = upgradeMemberSkillInRun(m, sIdx, 30);
    SnowgateSFX.reveal('gold_small');
    if (up) {
      run.highlights.push(`在灵锻雪火将${m.name}的「${up.name}」淬火增威 +30%`);
      run.log.unshift(`⚒️ 灵光淬技完成！${m.name}的「${up.name}」威力永久强化 +30%（当前威力 ${up.power}）！`);
    }
  }
  saveSnowgateData();
  sgRender();
}

// 《Quasimorph》式局内战地炼金：融掉 2 件白/绿低阶杂物，腾格并当场手搓救命补给！
function performFieldAlchemy(recipe) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.bagGrid) return;
  const lowCands = (run.bagGrid.items || [])
    .filter(it => it.lootKind === 'treasure' && (it.rarity === 'common' || it.rarity === 'uncommon'))
    .sort((a, b) => (a.tokenVal || 0) - (b.tokenVal || 0));
  if (lowCands.length < 2) {
    showSgToast('战地炼金需要行囊里至少有 2 件白/绿低阶杂物！');
    return;
  }
  const used = lowCands.slice(0, 2);
  used.forEach(u => removeItemFromGrid(run.bagGrid, u.id));
  run.craftCount = (run.craftCount || 0) + 1;
  sgUi.selectedGridItem = null;
  const lead = run.team[run.activeIdx];
  let msg = '';
  if (recipe === 'heal') {
    if (lead && !lead.out) {
      const h = Math.round(lead.maxHp * 0.55);
      lead.hp = Math.min(lead.maxHp, lead.hp + h);
      lead.pleasure = Math.max(0, lead.pleasure - 25);
      msg = `⚗️ 战地炼金：融掉「${used.map(x => x.name).join('+')}」搓成应急圣水！${lead.name} 体力+${h}、快感-25！`;
    }
  } else if (recipe === 'cloth') {
    run.team.forEach(t => { if (!t.out) t.cloth = Math.min(100, t.cloth + 45); });
    msg = `⚗️ 战地炼金：融掉「${used.map(x => x.name).join('+')}」织出补衣雪符！全队战衣 +45%！`;
  } else if (recipe === 'calm_erosion') {
    run.erosion = Math.max(0, (run.erosion || 0) - 22);
    msg = `⚗️ 战地炼金：融掉「${used.map(x => x.name).join('+')}」炼出镇渊清雪符！深渊侵蚀 -22%！`;
  }
  SnowgateSFX.heal();
  if (msg) run.log.unshift(msg);
  saveSnowgateData();
  showSgToast(msg || '战地炼金完成，已腾出 2 格行囊！');
}

// 3 秒神符转盘撬锁小游戏（零卡顿直改游标 DOM，切页回来自动续跑不卡死！）
function resumeVaultLockpickTimer() {
  clearLockpickTimer();
  const lp0 = state.snowgateData?.activeRun?.eventModal?.lockpick;
  if (!lp0 || !lp0.active) return;
  lockpickTimer = setInterval(() => {
    const curEv = ensureSnowgateData().activeRun?.eventModal;
    const lp = curEv?.lockpick;
    if (!lp || !lp.active) { clearLockpickTimer(); return; }
    lp.pos += lp.dir * 3.8;
    if (lp.pos >= 96) { lp.pos = 96; lp.dir = -1; }
    if (lp.pos <= 4)  { lp.pos = 4;  lp.dir = 1; }
    const curEl = uiDoc?.getElementById?.('sg-lp-cursor');
    if (curEl) curEl.style.left = `${lp.pos}%`;
  }, 32);
}

function startVaultLockpick() {
  clearLockpickTimer();
  const run = ensureSnowgateData().activeRun;
  const ev = run?.eventModal;
  if (!run || !ev || ev.kind !== 'vault') return;
  const zoneStart = 24 + Math.floor(Math.random() * 44);
  ev.lockpick = { pos: 6, dir: 1, zoneStart, zoneWidth: 22, active: true };
  sgRender();
  resumeVaultLockpickTimer();
}

function stopVaultLockpick() {
  clearLockpickTimer();
  const run = ensureSnowgateData().activeRun;
  const ev = run?.eventModal;
  const lp = ev?.lockpick;
  if (!run || !ev || !lp) return;
  const cell = run.map.cells[ev.cellKey];
  const hit = lp.pos >= lp.zoneStart && lp.pos <= (lp.zoneStart + lp.zoneWidth);
  run.eventModal = null;
  if (cell) cell.cleared = true;
  if (hit) {
    SnowgateSFX.reveal('gold_big');
    const items = [
      rollLootItem(run.map.floor, run.erosion + 28, true),
      rollLootItem(run.map.floor, run.erosion + 12, true),
      rollGearDropForRun(run.map.floor),
    ];
    run.highlights.push(`凭精准手法无损撬开了第 ${run.map.floor} 层秘境金库！`);
    run.log.unshift('🎯 神符定印破译完美成功！！零损耗白嫖整个秘境金库！！');
    openLootContainer('🎯 无损撬锁 · 秘境金库珍宝', items);
  } else {
    SnowgateSFX.enemyHit(true);
    run.erosion = Math.min(100, (run.erosion || 0) + 15);
    run.log.unshift('🚨 神符破译偏了半寸！金库警报大作（侵蚀+15%），狂怒精英守卫扑杀而出！');
    saveSnowgateData();
    startBattle(true, ev.cellKey, true);
  }
}

function resolveEventChoice(choice) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run || !run.eventModal) return;
  const ev = run.eventModal;
  const cell = run.map.cells[ev.cellKey];
  const m = run.team[run.activeIdx];

  if (ev.kind === 'vault') {
    if (choice === 'lockpick') { startVaultLockpick(); return; }
    if (choice === 'lockpick_stop') { stopVaultLockpick(); return; }
    clearLockpickTimer();
    if (choice === 'leave') { run.eventModal = null; sgRender(); return; }
    if (choice === 'red_card') {
      if ((sd.keycards?.red_card || 0) <= 0) { showSgToast('尚未持有【雪渊金库红卡】（神社商店/委托可获）！'); return; }
      run.eventModal = null;
      sd.keycards.red_card -= 1;
      cell.cleared = true;
      const items = [
        rollLootItem(run.map.floor, run.erosion + 45, true),
        rollLootItem(run.map.floor, run.erosion + 30, true),
        rollLootItem(run.map.floor, run.erosion + 18, true),
        rollGearDropForRun(run.map.floor),
      ];
      run.highlights.push(`刷【雪渊金库红卡】开启了第 ${run.map.floor} 层顶配红卡贵宾保险箱！`);
      openLootContainer('🔴 顶级红卡贵宾保险箱（超高爆大金/大红！）', items);
      return;
    }
    if (choice === 'blue_card') {
      if ((sd.keycards?.blue_card || 0) <= 0) { showSgToast('尚未持有【绯殿贵宾蓝卡】（神社商店/委托可获）！'); return; }
      run.eventModal = null;
      sd.keycards.blue_card -= 1;
      cell.cleared = true;
      const items = [
        rollLootItem(run.map.floor, run.erosion + 32, true),
        rollLootItem(run.map.floor, run.erosion + 20, true),
        rollGearDropForRun(run.map.floor),
      ];
      run.highlights.push(`刷【绯殿贵宾蓝卡】无损开启了第 ${run.map.floor} 层贵宾金库`);
      openLootContainer('🔵 绯殿贵宾蓝卡金库（高爆珍宝）', items);
      return;
    }
    if (choice === 'key') {
      if ((run.keys || 0) <= 0) { showSgToast('尚未持有【朱红古钥】（击杀精英怪必掉）！'); return; }
      run.eventModal = null;
      run.keys -= 1;
      cell.cleared = true;
      const items = [
        rollLootItem(run.map.floor, run.erosion + 25, true),
        rollLootItem(run.map.floor, run.erosion + 10, true),
        rollGearDropForRun(run.map.floor),
      ];
      run.highlights.push(`使用朱红古钥无损开启了第 ${run.map.floor} 层上锁秘境金库`);
      openLootContainer('上锁秘境金库（高爆珍宝）', items);
      return;
    }
    if (choice === 'force') {
      run.eventModal = null;
      cell.cleared = true;
      run.erosion = Math.min(100, run.erosion + 18);
      run.highlights.push(`强行震碎第 ${run.map.floor} 层秘境金库封印并迎战狂怒守卫`);
      run.log.unshift('💥 强行震碎金库封印！警报唤醒精英守卫，击溃后可独占全箱金库秘宝！');
      saveSnowgateData();
      startBattle(true, ev.cellKey, true);
      return;
    }
    return;
  }
  run.eventModal = null;
  if (ev.kind === 'altar') {
    cell.cleared = true;
    if (choice === 'sacrifice_cloth') {
      if (m && !m.out) { m.cloth = Math.max(0, m.cloth - 28); m.pleasure = Math.min(96, m.pleasure + 22); }
      SnowgateSFX.enemyHit(true);
      const items = [rollLootItem(run.map.floor, run.erosion + 25, true), rollLootItem(run.map.floor, run.erosion, false)];
      run.highlights.push(`${m?.name || '主战女伴'}献出 28% 战斗装耐久供奉祭坛`);
      openLootContainer('绯雪祭坛赐福匣', items);
      return;
    }
    if (choice === 'gamble_mythic') {
      if (Math.random() < 0.48) {
        // 按楼层严格分级：1-2层赌紫/小金/大金，3-4层才能搏大金/小红/绝世3×3大红！
        const allowedRarities = run.map.floor >= 4 ? ['red_big', 'red_small']
          : run.map.floor === 3 ? ['red_small', 'gold_big', 'red_big']
          : run.map.floor === 2 ? ['gold_small', 'gold_big', 'epic']
          : ['epic', 'gold_small'];
        const pool = LOOT_POOL.filter(x => allowedRarities.includes(x.rarity));
        const pick = pool[Math.floor(Math.random() * pool.length)] || LOOT_POOL[0];
        const theme = FLOOR_THEMES[Math.min(FLOOR_THEMES.length - 1, run.map.floor - 1)];
        const tv = Math.round(pick.baseToken * theme.lootMult);
        const item = {
          id: `gamble_${Date.now()}`, lootKind: 'treasure', iconKey: pick.iconKey,
          w: pick.w, h: pick.h, name: pick.name, rarity: pick.rarity, tokenVal: tv, yenVal: tv * 100, desc: pick.desc,
        };
        openLootContainer('祭坛赌命觉醒匣', [item]);
        return;
      }
      run.log.unshift('👹 赌命失手！祭坛唤醒了一只狂怒精英魔物扑面而来！');
      saveSnowgateData();
      startBattle(true, ev.cellKey);
      return;
    }
    if (choice === 'bless_exp') {
      if ((sd.consumables.holy_water || 0) <= 0) {
        showSgToast('需要消耗 1 瓶【双子冰雪圣水】！');
        cell.cleared = false;
        run.eventModal = ev;
        sgRender(); return;
      }
      sd.consumables.holy_water -= 1;
      SnowgateSFX.heal();
      const lvUps = grantBattleExp(run, 48 + run.map.floor * 15);
      run.ultGauge = 100;
      run.log.unshift(`💧 倾倒冰雪圣水祈福！全队大额经验 + 雪契合体奥义蓄满 100%！${lvUps.length ? ' ' + lvUps.join('/') : ''}`);
    } else {
      run.log.unshift('冷静绕开了充满诱惑的秘境祭坛。');
    }
  }
  saveSnowgateData();
  sgRender();
}

// =========================================================================
// 11. 电影级分段演出回合制战斗引擎 + 全程战斗细节记录器
// =========================================================================
function rollEnemyIntent(enemy, hero) {
  if (enemy.charging) return { type: 'burst', label: '极欲必杀蓄满（高危碎衣+爆快感，快打断/换人！）', danger: true };
  const r = Math.random();
  if (enemy.elite && r < 0.24) return { type: 'charge', label: '深渊极欲蓄力中（下回合释放必杀！）', danger: true };
  if (enemy.canBind && !hero?.bound && r < 0.46) return { type: 'bind', label: '准备缠绕拘束（附带碎衣与快感挑逗）', danger: true };
  if (r < 0.76) return { type: 'strip', label: '锁定战衣破绽（撕扯碎衣 + 敏感挑逗）', danger: false };
  return { type: 'strike', label: `正面强袭（预计造成约 ${enemy.atk} 体力伤害）`, danger: false };
}

function startBattle(isElite, cellKeyStr, bonusVaultLoot = false) {
  clearBattleTimers();
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const floor = run.map.floor;
  const pool = sd.pureLoveGuard ? ENEMY_TEMPLATES_PURE : ENEMY_TEMPLATES_HARDCORE;
  const filtered = isElite ? pool.filter(e => e.elite) : pool.filter(e => !e.elite);
  const tpl = (filtered.length ? filtered : pool)[Math.floor(Math.random() * (filtered.length || pool.length))];

  const erosionMult = run.erosion >= 85 ? 1.38 : run.erosion >= 60 ? 1.18 : 1.0;
  const furyMult = (run.riskIds || []).includes('enemy_fury') ? 1.25 : 1.0;
  const scale = (1 + (floor - 1) * 0.34) * erosionMult;

  run.team.forEach(m => {
    m.bound = false; m.stunned = false; m.shield = 0; m.frostShieldUsed = false;
    m.counterTurns = 0; m.evasionTurns = 0; m.critBuffTurns = 0; m.regenTurns = 0;
    m.skills.forEach(s => { s.curCd = 0; });
  });
  const initLead = run.team[run.activeIdx];
  if (initLead && !initLead.out && (run.buffs?.startShield || 0) > 0) {
    initLead.shield += run.buffs.startShield;
  }

  const enemy = {
    img: tpl.img || 'snow_wisp',
    name: (run.erosion >= 85 ? '狂暴·' : floor >= 3 && isElite ? '深渊·' : '') + tpl.name,
    tag: tpl.tag,
    weakness: tpl.weakness || 'hp',
    desc: tpl.desc,
    maxHp: Math.round(tpl.hp * scale), hp: Math.round(tpl.hp * scale),
    maxPleasure: Math.round(tpl.maxPleasure * scale), pleasure: 0,
    atk: Math.round(tpl.atk * scale * furyMult), pleasureAtk: Math.round(tpl.pleasureAtk * scale * furyMult),
    clothAtk: Math.round(tpl.clothAtk * (1 + (floor - 1) * 0.16) * (erosionMult > 1 ? 1.12 : 1)),
    canBind: Boolean(tpl.canBind), arousedTurns: 0, stunned: false, charging: false,
    bleed: 0, burnTurns: 0, defBreakTurns: 0, weakenTurns: 0,
    intent: null,
  };
  enemy.intent = rollEnemyIntent(enemy, run.team[run.activeIdx]);

  const lead = run.team[run.activeIdx];
  const record = {
    floor,
    themeName: run.map.themeName,
    enemyName: enemy.name,
    enemyTag: enemy.tag,
    enemyImg: enemy.img,
    enemyDesc: enemy.desc,
    isElite,
    leadName: lead?.name || '',
    leadOutfit: lead?.outfit || '',
    leadEquips: lead?.equippedBrief || [],
    moments: [], // 忠实记录每一回合高光细节！
    outcome: '',
  };

  run.battle = {
    cellKey: cellKeyStr,
    isElite,
    bonusVaultLoot,
    turn: 1,
    overdriveTurns: 0,
    animLock: false,
    camClass: '',
    heroAnim: '',
    enemyAnim: '',
    vfx: null,    // { kind:'slash'|'pleasure'|'heal'|'enemy_slash'|'enemy_ring', onHero, dmgText, dmgCls, cutIn, cutInCls, seq }
    fxSeq: 0,
    victoryState: null, // { winType, baseExp, lvUps, keyDrop, pendingLoot }
    defeatState: null,  // { msg }
    record,
    enemy,
    logs: [`遭遇${isElite ? '精英强敌 ' : ''}【${enemy.name}】（弱点：${enemy.weakness === 'pleasure' ? '性斗反榨 ×1.35' : '正攻退治 ×1.35'}）！`],
  };
  sgUi.battleSubMenu = '';
  SnowgateSFX.slash(false);
  saveSnowgateData();
  sgRender();
}

function startRedMoonBaronBattle(cellKeyStr) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run) return;
  startBattle(true, cellKeyStr, true);
  const b = run.battle;
  if (!b) return;
  b.isBaron = true;
  const e = b.enemy;
  e.name = sd.pureLoveGuard ? '红月巡猎使·绯雪男爵' : '红月巡猎使·吞欲魔爵';
  e.tag = '100%侵蚀红月降临';
  e.img = sd.pureLoveGuard ? 'sakura_fiend' : 'vine_succubus';
  e.maxHp = Math.round(e.maxHp * 1.28);
  e.hp = e.maxHp;
  e.maxPleasure = Math.round(e.maxPleasure * 1.25);
  e.atk = Math.round(e.atk * 1.15);
  e.pleasureAtk = Math.round(e.pleasureAtk * 1.18);
  e.canBind = true;
  e.desc = '深渊侵蚀飙满 100% 时跨界降临的红月猎手！斩杀它可立刻清零侵蚀、夺取专属红月遗物与金红密匣！';
  b.record.enemyName = e.name;
  b.record.enemyTag = e.tag;
  b.record.enemyDesc = e.desc;
  b.logs.unshift(`🌑 【红月异变！】侵蚀 100% 召出【${e.name}】！击败它即刻清零侵蚀并爆红月遗物+金红密匣！`);
  SnowgateSFX.ultimate();
  saveSnowgateData();
  sgRender();
}

function startFloor4ExitBoss() {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run) return;
  startBattle(true, cellKey(run.map.pos.x, run.map.pos.y), true);
  const b = run.battle;
  if (!b) return;
  b.isExitBoss = true;
  const e = b.enemy;
  e.name = sd.pureLoveGuard ? '漆黑雪渊·终极鸟居魔神' : '漆黑雪渊·红月噬神欲主';
  e.tag = '第4层撤离守门Boss';
  e.img = sd.pureLoveGuard ? 'torii_warden' : 'abyss_lord';
  e.maxHp = Math.round(e.maxHp * 1.42);
  e.hp = e.maxHp;
  e.maxPleasure = Math.round(e.maxPleasure * 1.35);
  e.atk = Math.round(e.atk * 1.18);
  e.pleasureAtk = Math.round(e.pleasureAtk * 1.18);
  e.canBind = true;
  e.desc = '响应绯红撤离铃苏醒的漆黑雪渊终极镇守！击败它即可赢得全箱 ×1.35 冲榜赏金加成！';
  b.record.enemyName = e.name;
  b.record.enemyTag = e.tag;
  b.record.enemyDesc = e.desc;
  b.logs.unshift(`🔔 拉响绯红撤离铃！【${e.name}】降临阻截——击溃它即可享受全箱估值 ×1.35 冲榜赏金！！`);
  SnowgateSFX.ultimate();
  saveSnowgateData();
  sgRender();
}

function resetStageAnims(b) {
  if (!b) return;
  b.camClass = '';
  b.heroAnim = '';
  b.enemyAnim = '';
  b.vfx = null;
}

function grantBattleExp(run, baseExp) {
  run.expEarned += baseExp;
  const lvUps = [];
  run.team.forEach(m => {
    const r = ensureRosterEntry(m.name);
    r.exp += baseExp;
    while (r.exp >= getExpNeedForLevel(r.lv)) {
      r.exp -= getExpNeedForLevel(r.lv);
      r.lv += 1;
      const newSt = computeMemberStats(m.name);
      m.lv = r.lv; m.maxHp = newSt.maxHp; m.hp = Math.min(m.maxHp, m.hp + 20);
      m.atk = newSt.atk; m.pleasureAtk = newSt.pleasureAtk; m.critRate = newSt.critRate;
      lvUps.push(`${m.name} 升至 Lv.${r.lv}`);
    }
  });
  return lvUps;
}

function enterBattleVictoryShowcase(winType) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const b = run?.battle;
  if (!b || b.victoryState) return;
  clearBattleTimers();

  const floor = run.map.floor;
  const curCell = run.map.cells[b.cellKey];
  // 若是 100% 侵蚀空降的红月巡猎使，不覆盖底层未探索的特殊地标（金库/行商/营地/祭坛/宝箱）！
  if (curCell && (!b.isBaron || curCell.type === 'enemy' || curCell.type === 'elite')) {
    curCell.cleared = true;
  }
  run.kills += 1;
  if (winType === 'pleasure') {
    run.sexWins += 1;
    sd.stats.sexWins = (Number(sd.stats.sexWins) || 0) + 1;
  }

  const baseExp = Math.round((b.isElite ? 52 : 28) * (1 + (floor - 1) * 0.35) * (winType === 'pleasure' ? 1.25 : 1));
  const lvUps = grantBattleExp(run, baseExp);
  const crystalGain = Math.round((b.isElite ? 65 : 35) * (1 + (floor - 1) * 0.25));
  run.crystals = (run.crystals || 0) + crystalGain;
  if ((run.buffs?.killHeal || 0) > 0) {
    run.team.forEach(t => { if (!t.out) { t.hp = Math.min(t.maxHp, t.hp + run.buffs.killHeal); t.pleasure = Math.max(0, t.pleasure - 14); } });
  }
  let keyDrop = false;
  if (b.isElite) { run.keys = (run.keys || 0) + 1; keyDrop = true; }
  const activeLeadNow = run.team[run.activeIdx];
  if (b.isElite && activeLeadNow && activeLeadNow.cloth < 50) {
    run.damagedEliteWins = (run.damagedEliteWins || 0) + 1;
  }
  if (b.isBaron) {
    run.erosion = 0;
    run.baronsKilled = (run.baronsKilled || 0) + 1;
    const bRel = BARON_RELIC_POOL[Math.floor(Math.random() * BARON_RELIC_POOL.length)];
    applyRelicToRun(run, bRel);
    run.highlights.push(`在 100% 侵蚀下成功讨伐【${b.enemy.name}】，清零侵蚀并缴获红月遗物「${bRel.name}」！`);
    run.log.unshift(`🌑 讨伐红月巡猎使大捷！深渊侵蚀彻底清零，获得专属遗物「${bRel.name}」（${bRel.desc}）！`);
  }
  if (b.isExitBoss) {
    run.bountyMult = 1.35;
    run.bossKilled = true;
    run.highlights.push(`拉响绯红撤离铃并成功斩破终极关底 Boss【${b.enemy.name}】，全箱估值暴涨 ×1.35 冲榜赏金！`);
  }

  // 组装本场战利品箱（点“开启战利品箱”直接进入三角洲逐格搜索！）
  const dropCount = b.isBaron ? 3 : b.bonusVaultLoot ? 3 : b.isElite ? 3 : 2;
  const pendingLoot = [];
  for (let i = 0; i < dropCount; i++) {
    pendingLoot.push(rollLootItem(floor, (b.isBaron ? 95 : run.erosion) + (b.bonusVaultLoot ? 20 : 0), b.isBaron || b.isElite || (winType === 'pleasure' && i === 0)));
  }
  if (b.bonusVaultLoot || (b.isElite && Math.random() < 0.65) || (winType === 'pleasure' && Math.random() < 0.24)) {
    pendingLoot.push(rollGearDropForRun(floor));
  }

  // 归档完整战斗过程记录！
  const lead = run.team[run.activeIdx];
  b.record.outcome = winType === 'pleasure'
    ? `${lead?.name || '主战女伴'}以性斗反榨将【${b.enemy.name}】彻底榨干击溃（战后衣着 ${lead?.cloth ?? 100}%、快感 ${lead?.pleasure ?? 0}%）`
    : `${lead?.name || '主战女伴'}以正攻退治彻底斩破【${b.enemy.name}】（战后衣着 ${lead?.cloth ?? 100}%、快感 ${lead?.pleasure ?? 0}%）`;
  run.battleRecords.push(b.record);

  b.animLock = true;
  b.enemyAnim = 'anim-defeat';
  b.camClass = 'cam-break';
  SnowgateSFX.weakBreak();
  sgRender();

  pushBattleTimer(() => {
    if (!ensureSnowgateData().activeRun?.battle) return;
    b.camClass = '';
    b.victoryState = { winType, baseExp, crystalGain, lvUps, keyDrop, pendingLoot };
    SnowgateSFX.victory(winType === 'pleasure');
    run.log.unshift(winType === 'pleasure'
      ? `💖 反榨制胜！将【${b.enemy.name}】榨干击溃，全队 +${baseExp} EXP、灵晶 +${crystalGain}！`
      : `⚔️ 退治大捷！击溃【${b.enemy.name}】，全队 +${baseExp} EXP、灵晶 +${crystalGain}！`);
    saveSnowgateData();
    sgRender();
  }, 780);
}

function proceedAfterVictoryToLoot() {
  const run = ensureSnowgateData().activeRun;
  const b = run?.battle;
  if (!b || !b.victoryState) return;
  const vs = b.victoryState;
  const wasExitBoss = Boolean(b.isExitBoss);
  const title = wasExitBoss
    ? `🔔 终极Boss战利品匣（×1.35 冲榜赏金已激活！）`
    : b.bonusVaultLoot ? `强破金库 & ${b.enemy.name} 战利品箱` : `【${b.enemy.name}】战利品箱`;
  run.team.forEach(m => {
    m.bound = false; m.stunned = false; m.shield = 0;
    m.skills.forEach(s => { s.curCd = 0; });
  });
  run.battle = null;
  sgUi.battleSubMenu = '';
  if (wasExitBoss) run.exitPrompt = true;
  openLootContainer(title, vs.pendingLoot);
}

function tickCooldownsAndBench(run) {
  run.team.forEach((m, idx) => {
    m.skills.forEach(s => { if (s.curCd > 0) s.curCd -= 1; });
    if (idx === run.activeIdx && !m.out) {
      if (m.counterTurns > 0) m.counterTurns -= 1;
      if (m.evasionTurns > 0) m.evasionTurns -= 1;
      if (m.critBuffTurns > 0) m.critBuffTurns -= 1;
      if (m.regenTurns > 0) {
        m.regenTurns -= 1;
        m.hp = Math.min(m.maxHp, m.hp + 18);
        m.cloth = Math.min(100, m.cloth + 8);
      }
      const frostCnt = m.setCounts?.frost || 0;
      if (frostCnt >= 2) m.pleasure = Math.max(0, m.pleasure - 5);
      if (frostCnt >= 4) m.cloth = Math.min(100, m.cloth + 6);
      if (m.toySelfPl > 0) {
        m.pleasure = Math.min(98, m.pleasure + m.toySelfPl);
      }
    } else if (idx !== run.activeIdx && !m.out) {
      m.pleasure = Math.max(0, m.pleasure - 14);
      m.hp = Math.min(m.maxHp, m.hp + 9);
      m.bound = false;
    }
  });
  if ((run.buffs?.ultPerTurn || 0) > 0) {
    run.ultGauge = Math.min(100, (run.ultGauge || 0) + run.buffs.ultPerTurn);
  }
  const twinSyn = (run.synergies || []).find(s => s.id === 'twins');
  if (twinSyn) {
    run.team.forEach(t => { if (!t.out) t.cloth = Math.min(100, t.cloth + (twinSyn.clothEnd || 6)); });
    run.ultGauge = Math.min(100, (run.ultGauge || 0) + (twinSyn.ultEnd || 8));
  }
  if (run.battle && run.battle.overdriveTurns > 0) run.battle.overdriveTurns -= 1;
}

function runEnemyTurnAnimated() {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const b = run?.battle;
  if (!b || b.victoryState || b.defeatState) return;
  const e = b.enemy;
  const m = run.team[run.activeIdx];
  if (!m || m.out) { b.animLock = false; sgRender(); return; }

  // 敌方回合初结算持续异常（霜裂流血 / 绯焰催情灼烧）
  if ((e.bleed || 0) > 0) {
    const bDmg = e.bleed * 12;
    e.hp = Math.max(0, e.hp - bDmg);
    e.bleed = Math.max(0, e.bleed - 1);
    b.logs.unshift(`🩸 【${e.name}】受【霜裂流血】撕裂，损失 ${bDmg} 点体力！`);
    if (e.hp <= 0) { enterBattleVictoryShowcase('hp'); return; }
  }
  if ((e.burnTurns || 0) > 0) {
    e.burnTurns -= 1;
    e.hp = Math.max(0, e.hp - 14);
    e.pleasure = Math.min(e.maxPleasure, e.pleasure + 16);
    b.logs.unshift(`🔥 【${e.name}】受【绯焰催情灼烧】煎熬，体力 -14、欲念 +16！`);
    if (e.hp <= 0) { enterBattleVictoryShowcase('hp'); return; }
    if (e.pleasure >= e.maxPleasure) { enterBattleVictoryShowcase('pleasure'); return; }
  }

  const weakenMult = (e.weakenTurns || 0) > 0 ? 0.65 : 1.0;
  if (e.weakenTurns > 0) e.weakenTurns -= 1;
  if (e.defBreakTurns > 0) e.defBreakTurns -= 1;
  if (e.arousedTurns > 0) e.arousedTurns -= 1;
  if (e.stunned) {
    e.stunned = false; e.charging = false;
    b.logs.unshift(`⚡ 【${e.name}】处于震慑僵直中，本回合行动与蓄力被彻底打断！`);
    b.record.moments.push(`第${b.turn}回合：【${e.name}】陷入震慑僵直，蓄力被迫中断。`);
    e.intent = rollEnemyIntent(e, m);
    b.turn += 1;
    b.animLock = false;
    resetStageAnims(b);
    saveSnowgateData();
    sgRender();
    return;
  }

  // 第一段：敌方扑击起势
  const act = e.intent?.type || 'strip';
  const actLabel = act === 'charge' ? '深渊极欲蓄力！'
    : act === 'burst' ? '释放极欲必杀！！'
    : act === 'bind' ? '缠绕拘束压制！'
    : act === 'strip' ? '撕扯战衣挑逗！'
    : '正面狂猛强袭！';

  b.fxSeq += 1;
  b.enemyAnim = 'anim-lunge';
  b.heroAnim = '';
  b.vfx = { kind: 'cutin', cutIn: `${e.name} · ${actLabel}`, cutInCls: '', seq: b.fxSeq };
  sgRender();

  // 第二段：220ms 后结算闪避/反击/命中伤害、破衣/失神反馈与受击震屏
  pushBattleTimer(() => {
    if (!ensureSnowgateData().activeRun?.battle) return;
    const clothMult = m.cloth <= 0 ? 1.65 : m.cloth < 45 ? 1.32 : 1.0;
    const effClothRes = Math.min(82, (Number(m.clothRes) || 0) + (Number(run.buffs?.clothResAdd) || 0));
    const effPlRes = Math.min(82, (Number(m.pleasureRes) || 0) + (Number(run.buffs?.pleasureResAdd) || 0));
    const prevVis = getCharVisualState(m);
    b.fxSeq += 1;
    b.enemyAnim = '';

    // 闪避率判定（被拘束或失神时闪避折损 60%；蓄力回合不可闪避）
    if (act !== 'charge') {
      let effDodge = Math.min(78, (Number(m.dodgeRate) || 0) + (Number(run.buffs?.dodgeRate) || 0) + (m.evasionTurns > 0 ? 40 : 0) + (m.counterTurns > 0 ? 25 : 0));
      if (m.bound || m.stunned) effDodge = Math.round(effDodge * 0.4);
      if (effDodge > 0 && Math.random() * 100 < effDodge) {
        if (act === 'burst') e.charging = false;
        const ultAdd = 10 + ((m.setCounts?.phantom || 0) >= 2 ? 12 : 0);
        run.ultGauge = Math.min(100, (run.ultGauge || 0) + ultAdd);
        const canCounter = m.counterTurns > 0 || (m.setCounts?.phantom || 0) >= 4;
        if (canCounter) {
          const cDmg = Math.round((24 + m.atk * 1.15) * (e.defBreakTurns > 0 ? 1.35 : 1) * (1 + (Number(run.buffs?.atkPct) || 0) / 100));
          e.hp = Math.max(0, e.hp - cDmg);
          if ((m.setCounts?.phantom || 0) >= 4) m.hp = Math.min(m.maxHp, m.hp + 14);
          b.heroAnim = 'anim-lunge';
          b.enemyAnim = 'anim-hit';
          b.camClass = 'cam-shake-sm';
          b.vfx = { kind: 'slash', onHero: false, dmgText: `💨 闪避反击 -${cDmg}!`, dmgCls: 'crit', seq: b.fxSeq };
          b.logs.unshift(`💨 【灵巧闪避 & 反击！】${m.name}轻盈侧身避开攻击，顺势反手斩出 ${cDmg} 伤害（奥义+${ultAdd}%）！`);
          b.record.moments.push(`第${b.turn}回合：${m.name}灵巧闪避【${e.name}】的扑击并瞬间反击(-${cDmg}HP)！`);
          SnowgateSFX.slash(true);
          sgRender();
          if (e.hp <= 0) { pushBattleTimer(() => enterBattleVictoryShowcase('hp'), 320); return; }
        } else {
          b.heroAnim = 'anim-lunge';
          b.vfx = { kind: 'heal', onHero: true, dmgText: '💨 闪避 MISS!', dmgCls: 'heal', seq: b.fxSeq };
          b.logs.unshift(`💨 【灵巧闪避！】${m.name}翩然避开【${e.name}】的攻击，免伤免碎衣（奥义+${ultAdd}%）！`);
          b.record.moments.push(`第${b.turn}回合：${m.name}精准闪避开【${e.name}】的袭击，衣衫分毫不损。`);
          SnowgateSFX.rotate();
          sgRender();
        }
        pushBattleTimer(() => {
          if (!ensureSnowgateData().activeRun?.battle) return;
          e.intent = rollEnemyIntent(e, run.team[run.activeIdx]);
          b.turn += 1;
          b.animLock = false;
          resetStageAnims(b);
          saveSnowgateData();
          sgRender();
        }, 400);
        return;
      }
    }

    run.ultGauge = Math.min(100, (run.ultGauge || 0) + 16);
    let clothBrokenNow = false;
    if (act === 'charge') {
      e.charging = true;
      b.logs.unshift(`⚡ 【${e.name}】凝聚深渊绯雾开始蓄力！下回合必杀！`);
      b.record.moments.push(`第${b.turn}回合：【${e.name}】凝聚绯雾蓄力准备必杀。`);
      b.vfx = { kind: 'ring', onHero: false, dmgText: '极欲蓄力!', dmgCls: 'crit', seq: b.fxSeq };
      SnowgateSFX.searchTick(3);
    } else if (act === 'burst') {
      e.charging = false;
      const rawHp = Math.round(e.atk * 1.35 * weakenMult);
      const abs = Math.min(m.shield, rawHp); m.shield -= abs;
      const realHp = Math.max(5, rawHp - abs);
      const cDmg = Math.max(10, Math.round(e.clothAtk * 1.45 * weakenMult * (1 - effClothRes / 100)));
      const pDmg = Math.max(14, Math.round(e.pleasureAtk * 1.45 * weakenMult * clothMult * (1 - effPlRes / 100)));
      m.hp = Math.max(0, m.hp - realHp); m.cloth = Math.max(0, m.cloth - cDmg); m.pleasure = Math.min(100, m.pleasure + pDmg);
      clothBrokenNow = cDmg >= 12;
      b.heroAnim = 'anim-hit'; b.camClass = 'cam-shake-lg';
      b.vfx = { kind: 'slash', onHero: true, dmgText: `-${realHp} / 衣-${cDmg}% / 快+${pDmg}`, dmgCls: 'on-hero crit', seq: b.fxSeq };
      b.logs.unshift(`💥 【${e.name}】必杀重创${m.name}！体力 -${realHp}、衣着 -${cDmg}%、快感 +${pDmg}！`);
      b.record.moments.push(`第${b.turn}回合：【${e.name}】轰出极欲必杀，将${m.name}重创、战衣撕损-${cDmg}%（残余${m.cloth}%）、快感骤升至${m.pleasure}%！`);
      if (m.hp <= 0) m.fatalBlow = `被【${e.name}】蓄满的深渊极欲必杀当场击溃碎衣`;
      SnowgateSFX.enemyHit(true);
    } else if (act === 'bind') {
      m.bound = true; m.wasBound = true;
      const cDmg = Math.max(6, Math.round(e.clothAtk * weakenMult * (1 - effClothRes / 100)));
      const pDmg = Math.max(8, Math.round(e.pleasureAtk * 0.9 * weakenMult * clothMult * (1 - effPlRes / 100)));
      m.cloth = Math.max(0, m.cloth - cDmg); m.pleasure = Math.min(100, m.pleasure + pDmg);
      clothBrokenNow = cDmg >= 10;
      b.heroAnim = 'anim-hit'; b.camClass = 'cam-shake-sm';
      b.vfx = { kind: 'ring', onHero: true, dmgText: `拘束! 衣-${cDmg}% 快+${pDmg}`, dmgCls: 'on-hero', seq: b.fxSeq };
      b.logs.unshift(`🕸️ 【${e.name}】缠绕拘束住${m.name}！衣着 -${cDmg}%、快感 +${pDmg}！`);
      b.record.moments.push(`第${b.turn}回合：【${e.name}】死死缠绕拘束住${m.name}四肢并贴身抚弄敏感带，战衣跌至${m.cloth}%、快感攀至${m.pleasure}%。`);
      SnowgateSFX.enemyHit(clothBrokenNow);
    } else if (act === 'strip') {
      const cDmg = Math.max(6, Math.round(e.clothAtk * weakenMult * (0.95 + Math.random() * 0.2) * (1 - effClothRes / 100)));
      const pDmg = Math.max(9, Math.round(e.pleasureAtk * weakenMult * (0.95 + Math.random() * 0.2) * clothMult * (1 - effPlRes / 100)));
      const hpDmg = Math.max(4, Math.round(e.atk * 0.45 * weakenMult));
      const abs = Math.min(m.shield, hpDmg); m.shield -= abs;
      m.hp = Math.max(0, m.hp - (hpDmg - abs)); m.cloth = Math.max(0, m.cloth - cDmg); m.pleasure = Math.min(100, m.pleasure + pDmg);
      clothBrokenNow = cDmg >= 10;
      b.heroAnim = 'anim-hit'; b.camClass = 'cam-shake-sm';
      b.vfx = { kind: 'slash', onHero: true, dmgText: `碎衣-${cDmg}% · 快感+${pDmg}`, dmgCls: 'on-hero', seq: b.fxSeq };
      b.logs.unshift(`✂️ 【${e.name}】撕扯${m.name}战斗装并挑逗！衣着 -${cDmg}%、快感 +${pDmg}`);
      b.record.moments.push(`第${b.turn}回合：【${e.name}】撕开${m.name}战衣并肆意撩拨敏感处，衣着跌至${m.cloth}%、快感攀升至${m.pleasure}%。`);
      if (m.hp <= 0) m.fatalBlow = `被【${e.name}】在反复碎衣敏感挑逗中彻底磨尽气力`;
      SnowgateSFX.enemyHit(true);
    } else {
      const rawHp = Math.round(e.atk * weakenMult * (0.95 + Math.random() * 0.22));
      const abs = Math.min(m.shield, rawHp); m.shield -= abs;
      const realHp = Math.max(3, rawHp - abs);
      const cDmg = Math.max(4, Math.round(e.clothAtk * 0.65 * weakenMult * (1 - effClothRes / 100)));
      m.hp = Math.max(0, m.hp - realHp); m.cloth = Math.max(0, m.cloth - cDmg);
      b.heroAnim = 'anim-hit'; b.camClass = 'cam-shake-sm';
      b.vfx = { kind: 'slash', onHero: true, dmgText: `-${realHp} HP`, dmgCls: 'on-hero', seq: b.fxSeq };
      b.logs.unshift(`💢 【${e.name}】正面强袭${m.name}！体力 -${realHp}、衣着 -${cDmg}%`);
      if (m.hp <= 0) m.fatalBlow = `被【${e.name}】正面狂猛重击压倒制伏`;
      SnowgateSFX.enemyHit(false);
    }

    // 见切架势受击自动反斩！
    if (act !== 'charge' && m.counterTurns > 0 && m.hp > 0 && !m.stunned) {
      const cDmg = Math.round((20 + m.atk) * (e.defBreakTurns > 0 ? 1.35 : 1) * (1 + (Number(run.buffs?.atkPct) || 0) / 100));
      e.hp = Math.max(0, e.hp - cDmg);
      b.logs.unshift(`⚔️ 【见切反击！】${m.name}硬扛攻势当场反斩【${e.name}】${cDmg} 点伤害！`);
      if (e.hp <= 0) {
        sgRender();
        pushBattleTimer(() => enterBattleVictoryShowcase('hp'), 320);
        return;
      }
    }

    const nextVis = getCharVisualState(m);
    if (prevVis === 'normal' && nextVis === 'damaged') {
      b.logs.unshift(`🔥 ${m.name}战斗装大片撕裂进入【战损破衣】态，肌肤裸露敏感度上升！`);
      b.record.moments.push(`【战损名场面】${m.name}的「${m.outfit}」被撕开大片破口进入半裸战损态！`);
    } else if (prevVis !== 'defeated' && nextVis === 'defeated' && m.hp > 0) {
      b.logs.unshift(`😳 ${m.name}战斗装彻底爆裂化为全裸！浑身绯红喘息不止！`);
      b.record.moments.push(`【爆衣名场面】${m.name}战斗装彻底碎裂归零、沦为赤身羞耻的高敏状态！`);
    }

    if (m.pleasure >= 100 && m.hp > 0) {
      if ((m.setCounts?.frost || 0) >= 4 && !m.frostShieldUsed) {
        m.frostShieldUsed = true; m.pleasure = 55; m.shield += 20;
        b.logs.unshift(`❄️ 【霜雪清心 4件套护体！】${m.name}在失神边缘绽放雪盾，快感稳回 55%！`);
        b.record.moments.push(`【套装护体】${m.name}在绝顶失神边缘触发「霜雪清心」4件套雪盾，勉强稳住神智！`);
        SnowgateSFX.heal();
      } else {
        m.climaxCount = (m.climaxCount || 0) + 1;
        m.pleasure = 42; m.cloth = Math.max(0, m.cloth - 25); m.hp = Math.max(0, m.hp - Math.round(m.maxHp * 0.2)); m.stunned = true;
        if (m.hp <= 0) m.fatalBlow = `在【${e.name}】持续敏感玩弄下连续绝顶失神、腿软彻底失力`;
        b.camClass = 'cam-break';
        b.logs.unshift(`💥 ${m.name}快感槽满溢当场高潮失神（本局第${m.climaxCount}次）！下回合僵直！`);
        b.record.moments.push(`【高潮失神】${m.name}快感满溢当场浑身痉挛绝顶失神喘息、残余衣片进一步崩裂！`);
        SnowgateSFX.weakBreak();
      }
    }

    if (m.hp <= 0) {
      m.hp = 0; m.out = true; m.cloth = 0;
      const outMsg = sd.pureLoveGuard
        ? `${m.name}体力透支衣衫尽破，雪织与雪铃立刻挥洒圣水光幕将她护回后方安全区！`
        : `${m.name}战衣碎裂殆尽、浑身绯红颤抖着在【${e.name}】的拘束挑弄中彻底失神瘫软！`;
      b.logs.unshift(outMsg);
      b.record.moments.push(`【败退失守】${outMsg}`);
      const nextIdx = run.team.findIndex(x => !x.out);
      if (nextIdx >= 0) {
        run.activeIdx = nextIdx;
        b.logs.unshift(`🔄 ${run.team[nextIdx].name}立刻挺身顶上主战位！`);
        b.record.moments.push(`【紧急顶替】${run.team[nextIdx].name}迅速冲上前线接替主战位！`);
      } else {
        // 全队败退：先播完整舞台败退过场，不突兀跳转！
        b.record.outcome = sd.pureLoveGuard
          ? '全队力竭爆衣，被雪织与雪铃以双子圣水结界紧急传送护回神社内殿'
          : `全队在【${e.name}】的压制与拘束玩弄下战衣尽碎、相继绝顶失神，最终被神社禁门强制弹出`;
        run.battleRecords.push(b.record);
        b.defeatState = {
          msg: sd.pureLoveGuard
            ? '全队体力透支！雪织与雪铃及时展开【纯爱圣水结界】将你们护回神社内殿（虚空安全箱 100% 保底，出战女伴等级回落至 Lv.1）。'
            : `全队在【${e.name}】的缠绕拘束与敏感玩弄下彻底失神败退！禁门强制将你们弹出回神社内殿（虚空安全箱 100% 保底，出战女伴等级回落至 Lv.1）。`,
        };
        saveSnowgateData();
        sgRender();
        return;
      }
    }

    sgRender();
    pushBattleTimer(() => {
      if (!ensureSnowgateData().activeRun?.battle) return;
      e.intent = rollEnemyIntent(e, run.team[run.activeIdx]);
      b.turn += 1;
      b.animLock = false;
      resetStageAnims(b);
      saveSnowgateData();
      sgRender();
    }, 420);
  }, 220);
}

function useBattleSkill(skillIdx) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !run.battle) return;
  const b = run.battle;
  if (b.animLock || b.victoryState || b.defeatState) return;
  const m = run.team[run.activeIdx];
  const e = b.enemy;
  const sk = m.skills[skillIdx];
  if (!sk) return;

  if (m.stunned) {
    m.stunned = false;
    b.animLock = true;
    b.logs.unshift(`😵 ${m.name}刚从高潮失神余韵中勉强喘过气，错过了本次出手机会！`);
    b.record.moments.push(`第${b.turn}回合：${m.name}仍陷在失神余韵里发软喘息，没能出手。`);
    tickCooldownsAndBench(run);
    sgRender();
    pushBattleTimer(() => runEnemyTurnAnimated(), 400);
    return;
  }
  if (sk.curCd > 0) { showSgToast(`「${sk.name}」还需冷却 ${sk.curCd} 回合！`); return; }
  const boundAllowed = ['unbind', 'dmg_pleasure', 'multi_pleasure', 'arouse_enemy', 'incense_burn', 'weaken_enemy', 'calm', 'evasion_focus', 'counter_stance'];
  if (m.bound && !boundAllowed.includes(sk.effect)) {
    showSgToast('处于【拘束】状态！请用挣脱技、反榨技、见切/闪避、换人或清心香囊化解！'); return;
  }

  // 第一段：锁操作 + 女伴冲刺 + 技能横幅
  b.animLock = true;
  tickCooldownsAndBench(run);
  sk.curCd = Number(sk.cd) || 0;
  const offEffects = ['dmg_hp', 'multi_hp', 'execute_hp', 'vamp_hp', 'bleed_hp', 'break_hp', 'dmg_pleasure', 'multi_pleasure', 'incense_burn', 'weaken_enemy', 'stun_enemy', 'unbind'];
  const slayer4Ult = (m.setCounts?.slayer || 0) >= 4 && offEffects.includes(sk.effect) ? 10 : 0;
  run.ultGauge = Math.min(100, (run.ultGauge || 0) + 22 + (Number(m.ultBonus) || 0) + slayer4Ult);

  const isGuard = ['heal_hp', 'calm', 'repair_cloth', 'shield', 'counter_stance', 'evasion_focus'].includes(sk.effect);
  b.fxSeq += 1;
  b.heroAnim = isGuard ? '' : 'anim-lunge';
  b.enemyAnim = '';
  b.vfx = { kind: 'cutin', cutIn: `${m.name} · 「${sk.name}」`, cutInCls: sk.kind === 'hp' || isGuard ? 'ice' : '', seq: b.fxSeq };
  sgRender();

  // 第二段：190ms 后技能命中爆发（全面支持暴击/爆伤/吸血/二段追击/流血/灼烧/破甲/虚弱/见切/闪避专注！）
  pushBattleTimer(() => {
    if (!ensureSnowgateData().activeRun?.battle) return;
    const overMult = b.overdriveTurns > 0 ? 1.45 : 1.0;
    const relicAtkMult = 1 + (Number(run.buffs?.atkPct) || 0) / 100;
    const relicPlMult = 1 + (Number(run.buffs?.pleasurePct) || 0) / 100;
    const slayerWeakBonus = (m.setCounts?.slayer || 0) >= 2 ? 0.15 : 0;
    const hpWeakMult = e.weakness === 'hp' ? (1.35 + slayerWeakBonus) : 1.0;
    const plWeakMult = e.weakness === 'pleasure' ? (1.35 + slayerWeakBonus) : 1.0;
    const crimson4Mult = (m.setCounts?.crimson || 0) >= 4 && (m.cloth < 50 || m.pleasure >= 60) ? 1.35 : 1.0;
    const defBreakMult = (e.defBreakTurns || 0) > 0 ? 1.35 : 1.0;
    const effCritRate = Math.min(95, (Number(m.critRate) || 10) + (Number(run.buffs?.critRate) || 0) + (m.critBuffTurns > 0 ? 35 : 0));
    const effCritMult = ((Number(m.critDmg) || 155) + (Number(run.buffs?.critDmg) || 0) + (m.critBuffTurns > 0 ? 40 : 0)) / 100;
    const effLifesteal = Math.min(65, (Number(m.lifesteal) || 0) + (Number(run.buffs?.lifesteal) || 0));
    const effComboRate = Math.min(70, (Number(m.comboRate) || 0) + (Number(run.buffs?.comboRate) || 0));
    const effPlRes = Math.min(82, (Number(m.pleasureRes) || 0) + (Number(run.buffs?.pleasureResAdd) || 0));

    const rollCrit = (bonusRate = 0) => Math.random() * 100 < Math.min(98, effCritRate + bonusRate);
    const applyAftermath = (baseDmg, isPl, didCrit, extraVampPct = 0) => {
      const notes = [];
      let totalVampPct = effLifesteal + extraVampPct;
      if (didCrit && (m.setCounts?.sakura || 0) >= 4) {
        e.bleed = (e.bleed || 0) + 1;
        totalVampPct += 20;
        notes.push('绯樱暴流血');
      }
      if (!isPl && (run.buffs?.bleedOnHit || 0) > 0) {
        e.bleed = (e.bleed || 0) + run.buffs.bleedOnHit;
        notes.push(`流血+${run.buffs.bleedOnHit}`);
      }
      if (isPl && (run.buffs?.burnOnPl || 0) > 0) {
        e.burnTurns = Math.max(e.burnTurns || 0, run.buffs.burnOnPl);
        notes.push('绯焰灼烧');
      }
      if (totalVampPct > 0 && baseDmg > 0) {
        const healAmt = Math.max(3, Math.round(baseDmg * totalVampPct / 100));
        m.hp = Math.min(m.maxHp, m.hp + healAmt);
        notes.push(`吸血+${healAmt}`);
      }
      if (effComboRate > 0 && Math.random() * 100 < effComboRate) {
        const bonusHit = Math.max(6, Math.round(baseDmg * 0.45));
        if (isPl) e.pleasure = Math.min(e.maxPleasure, e.pleasure + bonusHit);
        else e.hp = Math.max(0, e.hp - bonusHit);
        notes.push(`二段追击+${bonusHit}`);
      }
      return notes;
    };

    b.fxSeq += 1;
    b.heroAnim = '';

    if (sk.effect === 'dmg_hp' || sk.effect === 'execute_hp' || sk.effect === 'vamp_hp' || sk.effect === 'bleed_hp' || sk.effect === 'break_hp') {
      const isExec = sk.effect === 'execute_hp' && (e.hp / Math.max(1, e.maxHp) < 0.45);
      const execMult = isExec ? 1.85 : 1.0;
      const didCrit = rollCrit(isExec ? 25 : 0);
      const critMult = didCrit ? effCritMult : 1.0;
      const dmg = Math.round((sk.power + m.atk) * hpWeakMult * defBreakMult * relicAtkMult * execMult * critMult * (0.94 + Math.random() * 0.12));
      e.hp = Math.max(0, e.hp - dmg);
      const extraTags = [];
      if (isExec) extraTags.push('残血斩杀!');
      if (sk.effect === 'bleed_hp') {
        const st = Math.max(1, Number(sk.bleed) || 2);
        e.bleed = (e.bleed || 0) + st;
        extraTags.push(`流血+${st}`);
      }
      if (sk.effect === 'break_hp') {
        e.defBreakTurns = Math.max(e.defBreakTurns || 0, 3);
        extraTags.push('破甲3回合');
      }
      if (sk.effect === 'vamp_hp') {
        m.pleasure = Math.max(0, m.pleasure - 8);
      }
      const afterNotes = applyAftermath(dmg, false, didCrit, sk.effect === 'vamp_hp' ? 45 : 0);
      const allTags = [...(didCrit ? ['暴击!'] : []), ...(hpWeakMult > 1 ? ['弱点'] : []), ...extraTags, ...afterNotes];
      const isBig = didCrit || hpWeakMult > 1 || isExec;
      b.enemyAnim = 'anim-hit';
      b.camClass = isBig ? 'cam-break' : 'cam-shake-sm';
      b.vfx = { kind: 'slash', onHero: false, dmgText: `-${dmg}${didCrit ? ' 💥暴击!' : isExec ? ' 斩杀!' : hpWeakMult > 1 ? ' 弱点!' : ''}`, dmgCls: isBig ? 'crit' : 'hp', seq: b.fxSeq };
      b.logs.unshift(`⚔️ ${m.name}施展「${sk.name}」，造成 ${dmg} 点伤害${allTags.length ? `（${allTags.join(' · ')}）` : ''}！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}施展「${sk.name}」重创【${e.name}】(-${dmg}HP${didCrit ? '，暴击爆发' : ''})。`);
      if (isBig) SnowgateSFX.weakBreak(); else SnowgateSFX.slash(false);
    } else if (sk.effect === 'multi_hp') {
      const hits = Math.max(2, Math.min(5, Number(sk.hits) || 3));
      let total = 0, crits = 0;
      for (let i = 0; i < hits; i++) {
        const dc = rollCrit();
        if (dc) crits++;
        total += Math.round((sk.power + m.atk * 0.65) * hpWeakMult * defBreakMult * relicAtkMult * (dc ? effCritMult : 1.0) * (0.92 + Math.random() * 0.14));
      }
      e.hp = Math.max(0, e.hp - total);
      const afterNotes = applyAftermath(total, false, crits > 0, 0);
      b.enemyAnim = 'anim-hit';
      b.camClass = crits > 0 || hpWeakMult > 1 ? 'cam-break' : 'cam-shake-lg';
      b.vfx = { kind: 'slash', onHero: false, dmgText: `${hits}连斩 -${total}${crits ? ` (${crits}暴!)` : ''}`, dmgCls: crits ? 'crit' : 'hp', seq: b.fxSeq };
      b.logs.unshift(`⚡ ${m.name}「${sk.name}」疾风 ${hits} 连击！总伤 ${total}${crits ? `（暴击×${crits}）` : ''}${afterNotes.length ? ` [${afterNotes.join('·')}]` : ''}！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}以「${sk.name}」打出${hits}段连击(-${total}HP${crits ? `，触发${crits}次暴击` : ''})。`);
      if (crits > 0) SnowgateSFX.weakBreak(); else SnowgateSFX.slash(true);
    } else if (sk.effect === 'dmg_pleasure' || sk.effect === 'multi_pleasure' || sk.effect === 'incense_burn' || sk.effect === 'weaken_enemy') {
      const arouseMult = e.arousedTurns > 0 ? 1.4 : 1.0;
      let dmg = 0, crits = 0;
      if (sk.effect === 'multi_pleasure') {
        const hits = Math.max(2, Math.min(5, Number(sk.hits) || 3));
        for (let i = 0; i < hits; i++) {
          const dc = rollCrit();
          if (dc) crits++;
          dmg += Math.round((sk.power + m.pleasureAtk * 0.65) * arouseMult * plWeakMult * defBreakMult * overMult * crimson4Mult * relicPlMult * (dc ? effCritMult : 1.0) * (0.92 + Math.random() * 0.14));
        }
      } else {
        const dc = rollCrit();
        if (dc) crits = 1;
        const baseScale = sk.effect === 'weaken_enemy' ? 0.78 : 1.0;
        dmg = Math.round((sk.power + m.pleasureAtk * baseScale) * arouseMult * plWeakMult * defBreakMult * overMult * crimson4Mult * relicPlMult * (dc ? effCritMult : 1.0) * (0.94 + Math.random() * 0.12));
      }
      e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg);
      if (sk.effect === 'incense_burn') e.burnTurns = Math.max(e.burnTurns || 0, 3);
      if (sk.effect === 'weaken_enemy') {
        e.weakenTurns = Math.max(e.weakenTurns || 0, 2);
        const sideHp = Math.round((sk.power * 0.45 + m.atk * 0.4) * defBreakMult);
        e.hp = Math.max(0, e.hp - sideHp);
      }
      const sp = Math.max(0, Math.round((Number(sk.selfPleasure) || 8) * (1 - effPlRes / 100)));
      m.pleasure = Math.min(99, m.pleasure + sp);
      const afterNotes = applyAftermath(dmg, true, crits > 0, 0);
      const extraTag = sk.effect === 'incense_burn' ? '绯焰催情3回合'
        : sk.effect === 'weaken_enemy' ? '敌方虚弱-35%攻击'
        : sk.effect === 'multi_pleasure' ? `${sk.hits || 3}连反榨` : '';
      const isBig = crits > 0 || plWeakMult > 1 || arouseMult > 1 || crimson4Mult > 1;
      b.enemyAnim = 'anim-hit';
      b.camClass = isBig ? 'cam-break' : 'cam-shake-sm';
      b.vfx = { kind: 'ring', onHero: false, dmgText: `+${dmg} 欲念${crits ? ' 💥暴榨!' : extraTag ? ` ${extraTag}` : ''}`, dmgCls: isBig ? 'crit' : 'pleasure', seq: b.fxSeq };
      b.logs.unshift(`💖 ${m.name}使出「${sk.name}」反榨【${e.name}】！敌欲念 +${dmg}${crits ? `（暴击×${crits}）` : ''}${extraTag ? ` · ${extraTag}` : ''}${afterNotes.length ? ` [${afterNotes.join('·')}]` : ''}（自快+${sp}）！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}施展性斗反榨技「${sk.name}」（${sk.desc}），令【${e.name}】欲念猛涨+${dmg}${extraTag ? `并附加${extraTag}` : ''}，自己也羞红升起+${sp}快感。`);
      SnowgateSFX.pleasureHit(isBig);
    } else if (sk.effect === 'arouse_enemy') {
      const didCrit = rollCrit();
      const dmg = Math.round((sk.power + m.pleasureAtk * 0.8) * plWeakMult * defBreakMult * overMult * crimson4Mult * relicPlMult * (didCrit ? effCritMult : 1.0));
      e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg); e.arousedTurns = 2;
      const sp = Math.max(0, Math.round((Number(sk.selfPleasure) || 6) * (1 - effPlRes / 100)));
      m.pleasure = Math.min(99, m.pleasure + sp);
      applyAftermath(dmg, true, didCrit, 0);
      b.enemyAnim = 'anim-hit'; b.camClass = didCrit ? 'cam-break' : 'cam-shake-sm';
      b.vfx = { kind: 'ring', onHero: false, dmgText: `发情易伤 +${dmg}${didCrit ? ' 暴!' : ''}`, dmgCls: didCrit ? 'crit' : 'pleasure', seq: b.fxSeq };
      b.logs.unshift(`🌸 ${m.name}施展「${sk.name}」，敌方陷入【发情易伤】2 回合，欲念 +${dmg}！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}以「${sk.name}」令【${e.name}】陷入发情易伤，欲念+${dmg}。`);
      SnowgateSFX.pleasureHit(true);
    } else if (sk.effect === 'counter_stance') {
      const sh = Math.round(sk.power || 28), rep = Math.round(sk.repair || 24);
      m.shield += sh; m.cloth = Math.min(100, m.cloth + rep); m.counterTurns = 2; m.bound = false;
      b.vfx = { kind: 'heal', onHero: true, dmgText: `⚔️ 见切反击架势 · 盾+${sh}`, dmgCls: 'heal', seq: b.fxSeq };
      b.logs.unshift(`🛡️ ${m.name}摆出「${sk.name}」架势！护盾 +${sh}、补衣 +${rep}%，2 回合闪避+25%且受击/闪避必自动反斩！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}摆出「${sk.name}」见切反击架势，随时准备反斩敌方破绽。`);
      SnowgateSFX.heal();
    } else if (sk.effect === 'evasion_focus') {
      const heal = Math.round(sk.heal || sk.power || 26), calm = 20;
      m.hp = Math.min(m.maxHp, m.hp + heal); m.pleasure = Math.max(0, m.pleasure - calm);
      m.evasionTurns = 2; m.critBuffTurns = 2; m.bound = false;
      b.vfx = { kind: 'heal', onHero: true, dmgText: `💨 幻步心眼 · 闪+40% 暴+35%`, dmgCls: 'heal', seq: b.fxSeq };
      b.logs.unshift(`✨ ${m.name}开启「${sk.name}」！回血 +${heal}、降欲 -${calm}，2 回合【闪避+40% · 暴击+35% · 爆伤+40%】！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}开启「${sk.name}」幻步心眼，身姿化作残影蓄势暴击！`);
      SnowgateSFX.heal();
    } else if (sk.effect === 'heal_hp') {
      const heal = Math.round(sk.power), calm = Number(sk.calm) || 18;
      m.hp = Math.min(m.maxHp, m.hp + heal); m.pleasure = Math.max(0, m.pleasure - calm);
      if (sk.power >= 45) m.regenTurns = 2;
      b.vfx = { kind: 'heal', onHero: true, dmgText: `+${heal} HP / 快-${calm}${sk.power >= 45 ? ' · 再生' : ''}`, dmgCls: 'heal', seq: b.fxSeq };
      b.logs.unshift(`💚 ${m.name}施展「${sk.name}」，恢复 ${heal} 体力、安抚 ${calm} 快感${sk.power >= 45 ? '并挂 2 回合【雪露再生】' : ''}！`);
      SnowgateSFX.heal();
    } else if (sk.effect === 'calm') {
      const calm = Math.round(sk.power), rep = Number(sk.repair) || 20;
      m.pleasure = Math.max(0, m.pleasure - calm); m.cloth = Math.min(100, m.cloth + rep);
      b.vfx = { kind: 'heal', onHero: true, dmgText: `快感-${calm} / 补衣+${rep}%`, dmgCls: 'heal', seq: b.fxSeq };
      b.logs.unshift(`❄️ ${m.name}运转「${sk.name}」，快感 -${calm}、衣着 +${rep}%！`);
      SnowgateSFX.heal();
    } else if (sk.effect === 'repair_cloth' || sk.effect === 'shield') {
      const rep = Math.round(sk.effect === 'repair_cloth' ? sk.power : (sk.repair || 18));
      const sh = Math.round(sk.effect === 'shield' ? sk.power : (sk.shield || 18));
      m.cloth = Math.min(100, m.cloth + rep); m.shield += sh;
      if (sk.calm) m.pleasure = Math.max(0, m.pleasure - sk.calm);
      b.vfx = { kind: 'heal', onHero: true, dmgText: `护盾+${sh} / 补衣+${rep}%`, dmgCls: 'heal', seq: b.fxSeq };
      b.logs.unshift(`🛡️ ${m.name}展开「${sk.name}」，护盾 +${sh}、衣着 +${rep}%！`);
      SnowgateSFX.heal();
    } else if (sk.effect === 'stun_enemy') {
      const didCrit = rollCrit();
      const dmg = Math.round((sk.power + m.atk * 0.6) * hpWeakMult * defBreakMult * (didCrit ? effCritMult : 1.0));
      e.hp = Math.max(0, e.hp - dmg); e.stunned = true; e.charging = false;
      applyAftermath(dmg, false, didCrit, 0);
      b.enemyAnim = 'anim-hit'; b.camClass = 'cam-break';
      b.vfx = { kind: 'slash', onHero: false, dmgText: `⚡ 震慑打断 -${dmg}${didCrit ? ' 暴!' : ''}`, dmgCls: 'crit', seq: b.fxSeq };
      b.logs.unshift(`⚡ ${m.name}发动「${sk.name}」，造成 ${dmg} 伤害并震慑打断【${e.name}】！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}以「${sk.name}」成功打断并震慑【${e.name}】(-${dmg}HP)。`);
      SnowgateSFX.weakBreak();
    } else if (sk.effect === 'unbind') {
      const didCrit = rollCrit();
      const agileMult = (m.setCounts?.agile || 0) >= 2 && m.bound ? 1.5 : 1.0;
      const dmg = Math.round((sk.power + m.atk * 0.7) * hpWeakMult * defBreakMult * agileMult * (didCrit ? effCritMult : 1.0));
      m.bound = false; e.hp = Math.max(0, e.hp - dmg);
      applyAftermath(dmg, false, didCrit, 0);
      b.enemyAnim = 'anim-hit'; b.camClass = 'cam-shake-lg';
      b.vfx = { kind: 'slash', onHero: false, dmgText: `挣脱反击 -${dmg}${didCrit ? ' 暴!' : ''}`, dmgCls: didCrit ? 'crit' : 'hp', seq: b.fxSeq };
      b.logs.unshift(`💨 ${m.name}发动「${sk.name}」强势挣脱拘束，反击 ${dmg} 点伤害！`);
      b.record.moments.push(`第${b.turn}回合：${m.name}施展「${sk.name}」强势挣脱束缚并凌厉反击(-${dmg}HP)。`);
      SnowgateSFX.slash(true);
    }

    sgRender();

    // 胜负判定 -> 走震撼胜利过场；否则停顿 450ms 后进入敌方动画回合！
    if (e.hp <= 0) { pushBattleTimer(() => enterBattleVictoryShowcase('hp'), 340); return; }
    if (e.pleasure >= e.maxPleasure) { pushBattleTimer(() => enterBattleVictoryShowcase('pleasure'), 340); return; }

    pushBattleTimer(() => runEnemyTurnAnimated(), 450);
  }, 190);
}

function useTeamUltimate(mode) {
  const run = ensureSnowgateData().activeRun;
  const b = run?.battle;
  if (!b || b.animLock || b.victoryState || b.defeatState) return;
  if ((run.ultGauge || 0) < 100) { showSgToast('雪契合体奥义槽尚未蓄满 100%！'); return; }
  const e = b.enemy;
  const alive = run.team.filter(x => !x.out);
  const names = alive.map(x => x.name).join(' × ');
  run.ultGauge = 0;
  b.animLock = true;
  b.fxSeq += 1;
  b.heroAnim = 'anim-lunge';
  b.vfx = {
    kind: 'cutin',
    cutIn: mode === 'hp' ? `✦ 合体奥义 · 雪华齐斩（${names}）✦` : `✦ 合体奥义 · 绯夜合榨（${names}）✦`,
    cutInCls: mode === 'hp' ? 'ice' : '',
    seq: b.fxSeq,
  };
  SnowgateSFX.ultimate();
  sgRender();

  pushBattleTimer(() => {
    if (!ensureSnowgateData().activeRun?.battle) return;
    b.fxSeq += 1;
    b.heroAnim = '';
    b.enemyAnim = 'anim-hit';
    b.camClass = 'cam-break';
    if (mode === 'hp') {
      const dmg = Math.round((72 + alive.reduce((s, x) => s + x.atk, 0) * 1.45) * (e.weakness === 'hp' ? 1.35 : 1) * (1 + (Number(run.buffs?.atkPct) || 0) / 100));
      e.hp = Math.max(0, e.hp - dmg); e.charging = false; e.stunned = true;
      alive.forEach(x => { x.cloth = Math.min(100, x.cloth + 18); });
      b.vfx = { kind: 'slash', onHero: false, dmgText: `雪华齐斩 -${dmg}!!`, dmgCls: 'crit', seq: b.fxSeq };
      b.logs.unshift(`❄️【雪华齐斩】${names}联手斩出 ${dmg} 点毁灭伤害，破蓄力震慑且全队补衣 +18%！`);
      b.record.moments.push(`【雪契合体奥义】${names}联手释放「雪华齐斩」，轰出 ${dmg} 点破冰剑芒震慑【${e.name}】！`);
    } else {
      const dmg = Math.round((82 + alive.reduce((s, x) => s + x.pleasureAtk, 0) * 1.6) * (e.weakness === 'pleasure' ? 1.35 : 1) * (1 + (Number(run.buffs?.pleasurePct) || 0) / 100));
      e.pleasure = Math.min(e.maxPleasure, e.pleasure + dmg); e.arousedTurns = 2;
      b.vfx = { kind: 'ring', onHero: false, dmgText: `绯夜合榨 +${dmg}!!`, dmgCls: 'crit', seq: b.fxSeq };
      b.logs.unshift(`💖【绯夜合榨】${names}协同撩拨反榨！轰出 ${dmg} 点爆发欲念并挂【发情易伤】！`);
      b.record.moments.push(`【雪契合体奥义】${names}贴身协同施展「绯夜合榨」，令【${e.name}】瞬间欲念狂飙+${dmg}并陷入发情！`);
    }
    sgRender();
    if (e.hp <= 0) { pushBattleTimer(() => enterBattleVictoryShowcase('hp'), 380); return; }
    if (e.pleasure >= e.maxPleasure) { pushBattleTimer(() => enterBattleVictoryShowcase('pleasure'), 380); return; }
    pushBattleTimer(() => { b.animLock = false; resetStageAnims(b); saveSnowgateData(); sgRender(); }, 500);
  }, 320);
}

function switchActiveMember(targetIdx) {
  const run = ensureSnowgateData().activeRun;
  const b = run?.battle;
  if (!b || b.animLock || b.victoryState || b.defeatState) return;
  const target = run.team[targetIdx];
  if (!target || target.out || targetIdx === run.activeIdx) return;
  const prev = run.team[run.activeIdx];
  prev.bound = false; prev.stunned = false;
  run.activeIdx = targetIdx;
  run.ultGauge = Math.min(100, (run.ultGauge || 0) + 15);
  let agileNote = '';
  if ((target.setCounts?.agile || 0) >= 4) { target.bound = false; target.shield += 25; agileNote = '（灵动4件套护盾+25）'; }
  // 队内羁绊【名门双璧】：战术换人登场立刻触发一次免费连携斩击！
  const nobleSyn = (run.synergies || []).find(s => s.switchStrike);
  if (nobleSyn && b.enemy && b.enemy.hp > 0) {
    const bonusDmg = Math.round((20 + prev.atk) * (1 + (Number(run.buffs?.atkPct) || 0) / 100));
    b.enemy.hp = Math.max(0, b.enemy.hp - bonusDmg);
    b.logs.unshift(`✨ 【名门双璧·连携换阵！】${prev.name}退场瞬间与${target.name}交叉斩击，免费追伤 ${bonusDmg} HP！`);
    if (b.enemy.hp <= 0) {
      sgUi.battleSubMenu = '';
      SnowgateSFX.weakBreak();
      enterBattleVictoryShowcase('hp');
      return;
    }
  }
  sgUi.battleSubMenu = '';
  b.animLock = true;
  b.logs.unshift(`🔄 战术换人！${prev.name}退回后排平复，${target.name}接管主战位${agileNote}！`);
  b.record.moments.push(`第${b.turn}回合：战术换人，衣着${prev.cloth}%/快感${prev.pleasure}%的${prev.name}退回后排，由${target.name}顶上主战！`);
  SnowgateSFX.rotate();
  tickCooldownsAndBench(run);
  sgRender();
  pushBattleTimer(() => runEnemyTurnAnimated(), 400);
}

function useHypnoCommand(cmd) {
  const run = ensureSnowgateData().activeRun;
  const b = run?.battle;
  if (!b || b.animLock || b.victoryState || b.defeatState) return;
  const m = run.team[run.activeIdx];
  if ((run.cmdCharges[cmd] || 0) <= 0) { showSgToast('本局该指挥技次数已用尽！'); return; }
  run.cmdCharges[cmd] -= 1;
  sgUi.battleSubMenu = '';
  b.fxSeq += 1;

  if (cmd === 'calm') {
    m.pleasure = Math.max(0, m.pleasure - 44); m.stunned = false;
    b.vfx = { kind: 'heal', onHero: true, dmgText: '精神镇静 快感-44', dmgCls: 'heal', seq: b.fxSeq };
    b.logs.unshift(`📱 主角动用小手机【精神镇静暗示】！${m.name}瞬间清醒，快感 -44！`);
    b.record.moments.push(`第${b.turn}回合：主角用小手机对${m.name}下达「精神镇静暗示」，帮她压下燥热快感。`);
    SnowgateSFX.heal();
  } else if (cmd === 'overdrive') {
    b.overdriveTurns = 2; m.pleasure = Math.min(95, m.pleasure + 10);
    b.vfx = { kind: 'cutin', cutIn: '📱 敏感超频指令 · 全队反榨 +45%!', cutInCls: '', seq: b.fxSeq };
    b.logs.unshift(`📱 主角下达【敏感超频指令】！未来 2 回合反榨威力暴涨 +45%！`);
    b.record.moments.push(`第${b.turn}回合：主角用小手机开启「敏感超频指令」，激发${m.name}大胆反榨潜能！`);
    SnowgateSFX.pleasureHit(true);
  } else if (cmd === 'smoke') {
    clearBattleTimers();
    b.record.outcome = `主角释放雪雾脱战烟幕掩护全队安全脱离与【${b.enemy.name}】的战斗`;
    run.battleRecords.push(b.record);
    run.battle = null;
    run.log.unshift('💨 主角释放【雪雾脱战烟幕】，安全脱离遭遇战！');
    SnowgateSFX.portal();
    saveSnowgateData();
    showSgToast('已安全脱战！');
    return;
  }
  saveSnowgateData();
  sgRender();
}

function useBattleItem(itemId) {
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  const b = run?.battle;
  if (!b || b.animLock || b.victoryState || b.defeatState) return;
  if ((sd.consumables[itemId] || 0) <= 0) { showSgToast('库存不足，回神社商店买一点吧！'); return; }
  sd.consumables[itemId] -= 1;
  const m = run.team[run.activeIdx];
  sgUi.battleSubMenu = '';
  b.fxSeq += 1;
  SnowgateSFX.heal();
  if (itemId === 'holy_water') {
    m.hp = Math.min(m.maxHp, m.hp + 55); m.pleasure = Math.max(0, m.pleasure - 35);
    b.vfx = { kind: 'heal', onHero: true, dmgText: '圣水 +55HP / 快-35', dmgCls: 'heal', seq: b.fxSeq };
    b.logs.unshift(`💧 给${m.name}饮下【双子冰雪圣水】，体力 +55、快感 -35！`);
  } else if (itemId === 'repair_silk') {
    m.cloth = Math.min(100, m.cloth + 55);
    b.vfx = { kind: 'heal', onHero: true, dmgText: '补衣雪纱 +55%', dmgCls: 'heal', seq: b.fxSeq };
    b.logs.unshift(`🧵 披上【灵织补衣雪纱】，${m.name}战斗装复原 +55%！`);
  } else if (itemId === 'calm_incense') {
    run.team.forEach(t => { if (!t.out) { t.bound = false; t.pleasure = Math.max(0, t.pleasure - 25); } });
    b.vfx = { kind: 'heal', onHero: true, dmgText: '全队解拘束 · 快-25', dmgCls: 'heal', seq: b.fxSeq };
    b.logs.unshift(`🎐 点燃【清心凝霜香囊】，全队解除拘束且快感 -25！`);
  }
  saveSnowgateData();
  sgRender();
}

// =========================================================================
// 12. 撤离结算 & 完整战斗过程正文剧本导出（绝不省略过程！）
// =========================================================================
async function finishRunSettlement(outcome) {
  clearSearchTimer();
  clearBattleTimers();
  clearLockpickTimer();
  const sd = ensureSnowgateData();
  const run = sd.activeRun;
  if (!run) return;
  const isExtract = outcome === 'extract';
  const levelDrops = [];
  const droppedGears = [];
  const droppedSkills = [];
  let insuranceSaved = false;

  // ★ 核心搜打撤肉鸽规则：无论撤离还是战败，出征女伴统一重置回 Lv.1（商店购升级卡可秒拉开局等级）！
  run.team.forEach(m => {
    const r = ensureRosterEntry(m.name);
    const fromLv = r.lv;
    r.lv = 1;
    r.exp = 0;
    levelDrops.push({ name: m.name, fromLv, toLv: 1 });
  });

  if (isExtract) {
    sd.stats.extracts = (Number(sd.stats.extracts) || 0) + 1;
    if (run.map.floor >= sd.maxClearedFloor && sd.maxClearedFloor < 4) {
      sd.maxClearedFloor = Math.min(4, run.map.floor + 1);
    }
    SnowgateSFX.victory(false);
  } else {
    // ★ 战败高危惩罚：有概率随机掉落穿戴装备与额外习得技能（也可能全保住！买【雪织全险保单】则 100% 免掉！）
    if (run.insured) {
      insuranceSaved = true;
    } else {
      run.team.forEach(m => {
        const r = ensureRosterEntry(m.name);
        const eqSlots = EQUIP_SLOT_KEYS.filter(k => Boolean(r.equips?.[k]));
        if (eqSlots.length > 0 && Math.random() < 0.42) {
          const dropSlot = eqSlots[Math.floor(Math.random() * eqSlots.length)];
          const lostEq = r.equips[dropSlot];
          r.equips[dropSlot] = null;
          droppedGears.push({ charName: m.name, slotLabel: EQUIP_SLOT_MAP[dropSlot]?.label || dropSlot, itemName: lostEq.name });
        }
        if ((r.skills?.length || 0) > 2 && Math.random() < 0.32) {
          const idx = 2 + Math.floor(Math.random() * (r.skills.length - 2));
          const lostSk = r.skills.splice(idx, 1)[0];
          if (lostSk) droppedSkills.push({ charName: m.name, skillName: lostSk.name });
        }
      });
    }
  }

  // 结算 2D 网格相邻【星位共鸣】增幅！
  const safeRes = computeGridResonance(run.safeBoxGrid);
  const bagRes = computeGridResonance(run.bagGrid);
  const resPctById = Object.assign({}, safeRes.byId, isExtract ? bagRes.byId : {});
  const totalResonanceBonus = safeRes.totalBonusTokens + (isExtract ? bagRes.totalBonusTokens : 0);

  const safeItems = [...(run.safeBoxGrid?.items || [])];
  const bagItems = [...(run.bagGrid?.items || [])];
  const securedAll = isExtract ? [...safeItems, ...bagItems] : safeItems;
  const lostCount = isExtract ? 0 : bagItems.length;
  const lostLoot = isExtract ? [] : bagItems.filter(x => x.lootKind === 'treasure').map(x => ({
    name: x.name, rarity: x.rarity, iconKey: x.iconKey, w: x.w, h: x.h, tokenVal: x.tokenVal, desc: x.desc,
  }));

  const shrineBonus = getEnshrinedBonuses(sd);
  const bountyMult = isExtract ? (Number(run.bountyMult) || 1.0) : 1.0;
  const riskValBonusPct = isExtract ? (Number(run.riskValBonusPct) || 0) : 0;
  const globalMult = bountyMult * (1 + riskValBonusPct / 100) * (1 + (shrineBonus.lootValPct || 0) / 100);

  const securedTreasures = [];
  const securedGears = [];
  securedAll.forEach(item => {
    const clean = Object.assign({}, item);
    const resPct = Number(resPctById[item.id]) || 0;
    delete clean.x; delete clean.y; delete clean.revealed; delete clean.searching; delete clean.justRevealed; delete clean.progress; delete clean.searchMs; delete clean.accMs;
    if (clean.lootKind === 'gear') { sd.ownedEquips.push(clean); securedGears.push(clean); }
    else if (clean.lootKind === 'skill_book') { sd.ownedSkills.push(clean); securedGears.push(clean); }
    else {
      const itemMult = globalMult * (1 + resPct / 100);
      if (itemMult > 1.001) {
        clean.tokenVal = Math.round((Number(clean.tokenVal) || 0) * itemMult);
        clean.yenVal = clean.tokenVal * 100;
      }
      if (resPct > 0) clean.resPct = resPct;
      sd.stash.push(clean);
      securedTreasures.push(clean);
      if (isBigRedRarity(clean.rarity) && !sd.stats.mythicNames.includes(clean.name)) {
        sd.stats.mythicNames.push(clean.name);
      }
    }
  });

  // 结算双子神社委托合同（仅限活着撤离才发奖，并自动补刷全新委托！）
  const completedContracts = [];
  if (isExtract && Array.isArray(sd.contracts)) {
    let contractTokens = 0;
    const hasHighLootF34 = run.map.floor >= 3 && securedTreasures.some(x => x.rarity === 'gold_big' || isRedRarity(x.rarity));
    const remaining = [];
    for (const c of sd.contracts) {
      const hit = (c.id === 'sex_win_2' && run.sexWins >= 2)
        || (c.id === 'damaged_elite' && (run.damagedEliteWins || 0) >= 1)
        || (c.id === 'bring_gold' && hasHighLootF34)
        || (c.id === 'baron_hunt' && (run.baronsKilled || 0) >= 1)
        || (c.id === 'craft_1' && (run.craftCount || 0) >= 1)
        || (c.id === 'f4_extract' && run.map.floor >= 4);
      if (hit) {
        contractTokens += Number(c.rewardTokens) || 0;
        if (c.rewardItem) {
          if (c.rewardItem.kind === 'lvcard') sd.levelCards[c.rewardItem.id] = (sd.levelCards[c.rewardItem.id] || 0) + (c.rewardItem.qty || 1);
          else if (c.rewardItem.kind === 'keycard') sd.keycards[c.rewardItem.id] = (sd.keycards[c.rewardItem.id] || 0) + (c.rewardItem.qty || 1);
          else if (c.rewardItem.kind === 'cons') sd.consumables[c.rewardItem.id] = (sd.consumables[c.rewardItem.id] || 0) + (c.rewardItem.qty || 1);
        }
        completedContracts.push({ title: c.title, giver: c.giver, rewardText: c.rewardText });
      } else {
        remaining.push(c);
      }
    }
    if (contractTokens > 0) {
      await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + contractTokens; });
    }
    if (completedContracts.length > 0) {
      const need = Math.max(0, 3 - remaining.length);
      const fresh = rollShrineContracts(remaining.map(x => x.id)).slice(0, need);
      sd.contracts = [...remaining, ...fresh];
    }
  }

  const totalTokens = securedTreasures.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
  const durationSec = Math.max(1, Math.round((Date.now() - (run.startedAt || Date.now())) / 1000));
  const mythicInRun = securedTreasures.filter(x => isBigRedRarity(x.rarity)).map(x => x.name);

  if (isExtract && run.map.floor >= 4 && totalTokens > 0) {
    sd.localRecords.push({
      runId: run.runId || `run_${Date.now()}`,
      nickname: sd.rankCfg?.nickname || '我（本地纪录）',
      totalTokens,
      totalYen: totalTokens * 100,
      bountyMult,
      bossKilled: Boolean(run.bossKilled),
      hardcore: !sd.pureLoveGuard,
      mythicCount: mythicInRun.length,
      mythicNames: mythicInRun,
      party: run.team.map(m => m.name),
      kills: run.kills,
      sexWins: run.sexWins,
      steps: run.map.steps,
      ts: Date.now(),
    });
    sd.localRecords.sort((a, b) => (b.totalTokens - a.totalTokens) || (a.ts - b.ts));
    sd.localRecords = sd.localRecords.slice(0, 30);
  }

  sd.lastResult = {
    runId: run.runId || `run_${Date.now()}`,
    outcome,
    pureLoveGuard: sd.pureLoveGuard,
    floor: run.map.floor,
    themeName: run.map.themeName,
    steps: run.map.steps,
    kills: run.kills,
    sexWins: run.sexWins,
    expEarned: run.expEarned,
    durationSec,
    bountyMult,
    riskValBonusPct,
    shrineValPct: shrineBonus.lootValPct || 0,
    totalResonanceBonus,
    bossKilled: Boolean(run.bossKilled),
    baronsKilled: Number(run.baronsKilled) || 0,
    levelDrops,
    droppedGears,
    droppedSkills,
    insuranceSaved,
    completedContracts,
    securedLoot: securedTreasures,
    securedIds: securedTreasures.map(x => x.id),
    securedGears,
    lostCount,
    lostLoot,
    totalTokens,
    totalYen: totalTokens * 100,
    settledCurrency: false,
    rankSubmitted: false,
    submittedRanks: null,
    lostPackDropped: false,
    battleRecords: run.battleRecords || [],
    highlights: run.highlights || [],
    relics: (run.relics || []).map(r => `${r.name}(${r.desc})`),
    teamSnap: run.team.map(m => {
      const r = ensureRosterEntry(m.name);
      return {
        name: m.name, lv: m.lv, hp: m.hp, maxHp: m.maxHp,
        cloth: m.cloth, pleasure: m.pleasure, out: m.out,
        visual: getCharVisualState(m), outfit: m.outfit,
        equippedBrief: m.equippedBrief || [],
        climaxCount: Number(m.climaxCount) || 0,
        wasBound: Boolean(m.wasBound),
        fatalBlow: m.fatalBlow || '',
        lingerieName: r.equips?.lingerie?.name || '',
        legwearName: r.equips?.legwear?.name || '',
        toyName: r.equips?.toy?.name || '',
      };
    }),
  };

  sd.activeRun = null;
  sgUi.battleSubMenu = '';
  sgUi.selectedGridItem = null;
  saveSnowgateData();
  sgRender();
}

function buildDetailedStoryReport(res) {
  const lootSummary = res.securedLoot.length
    ? res.securedLoot.map(x => `${x.name}[${(RARITY_META[x.rarity] || RARITY_META.common).label} · ✦${x.tokenVal}]`).join('、')
    : '暂无秘宝';

  // ==================== 战败专属剧本（绝不塞入前面赢过的战斗！） ====================
  if (res.outcome === 'defeated') {
    const fatalBattle = (res.battleRecords && res.battleRecords.length)
      ? res.battleRecords[res.battleRecords.length - 1]
      : null;
    const fatalMoments = fatalBattle?.moments?.length
      ? fatalBattle.moments.map(x => `  · ${x}`).join('\n')
      : '  · 在压倒性的碎衣与快感猛攻下节节败退，彻底陷入无力反抗的拘束失神态。';

    if (!res.pureLoveGuard) {
      // 硬核战败模式：100% 篇幅聚焦本场战败的拘束、碎衣全裸、敏感玩弄与羞耻失神细写！
      const defeatedRoster = res.teamSnap.map(t => {
        const intimateItems = [
          t.lingerieName ? `撕裂半挂的内衣【${t.lingerieName}】` : '',
          t.legwearName ? `勾丝凌乱的丝袜/腿饰【${t.legwearName}】` : '',
          t.toyName ? `仍在体内/敏处持续微震共振的特殊道具【${t.toyName}】` : '',
        ].filter(Boolean).join('、') || '战斗装已化作满地碎布，通体赤裸毫无遮蔽';
        return [
          `- **${t.name}**（原着「${t.outfit}」→ 现已 0% 彻底爆衣全裸）`,
          `  · 贴身与情趣状态：${intimateItems}`,
          `  · 战败受创实况：${t.wasBound ? '曾被魔物死死缠绕拘束悬空/压制，四肢无力挣脱；' : ''}${t.climaxCount > 0 ? `战中快感满溢连续绝顶失神 ${t.climaxCount} 次；` : '快感飙升至失神边缘；'}${t.fatalBlow || '彻底力竭瘫软、眼眸失焦喘息不止'}`,
        ].join('\n');
      }).join('\n');

      return [
        `【雪扉秘境 · 硬核战败拘束涩气专属实录（切勿描写前面赢过的杂兵战！仅聚焦本场致命战败！）】`,
        `战败地点：第 ${res.floor} 层【${res.themeName}】`,
        `致命强敌：【${fatalBattle?.enemyName || '深渊异境妖魔'}】（${fatalBattle?.enemyTag || '拘束欲魔'} · ${fatalBattle?.enemyDesc || '擅长缠绕拘束、撕裂衣衫与反复刺激敏感带'}）`,
        ``,
        `【致命一战 · 拘束与失守全过程】`,
        fatalMoments,
        `  · 终局：${fatalBattle?.outcome || '全队衣衫尽碎彻底失神，沦陷在拘束与快感余韵中，直到禁门安全机制强制将她们弹出回神社内殿'}`,
        ``,
        `【战败女伴全裸拘束与敏感状态清单（核心涩气刻画对象）】`,
        defeatedRoster,
        ``,
        `【硬核战败专属写作指令（极高优先级）】：`,
        `1. **严格跳过此前所有探索与获胜战斗**，开篇直接切入第 ${res.floor} 层【${res.themeName}】面对【${fatalBattle?.enemyName || '深渊妖魔'}】陷入绝境的致命一战！`,
        `2. **将全部笔墨深度倾注在细腻涩气的战败拘束与凌辱感官描写上**：细写魔物触手/藤蔓/欲雾如何层层撕碎每位女伴的战斗装（从半破战损到彻底 0% 赤裸）、如何死死捆缚锁死她们的双腕、脚踝与腰肢使之无力挣扎、如何精准揉搓拉扯裸露的敏感部位与勾丝丝袜/残留情趣道具，迫使平日矜持或傲气的她们在主角眼前羞耻喘息、娇躯弓颤、泪眼失神高潮并求饶/嘴硬崩防！`,
        `3. 写足战败屈辱与香艳失神张力后，再描写在彻底被吞没前的临界刹那，雪扉禁门发出猩红警报将浑身赤裸、浑身沾满冷汗与爱液香津的女伴们强行弹回神社内殿地板（行囊遗失 ${res.lostCount} 件，虚空安全箱保底留住：${lootSummary}；货币已由小手机记账，正文请勿改钱），让主角与闻声赶来的雪织、雪铃在余韵未散的羞耻氛围中替发抖瘫软的她们善后安抚。`,
      ].join('\n');
    }

    // 纯爱保护败退模式：同样只写本场致命战败 + 双子圣水紧急护回，绝不冗余前战
    const pureRoster = res.teamSnap.map(t => `- ${t.name}（${t.outfit}）：战斗装碎裂爆衣（衣着 ${t.cloth}%、快感余韵 ${t.pleasure}%），在力竭边缘被双子圣水结界护回。`).join('\n');
    return [
      `【雪扉秘境 · 致命一战紧急败退实录（仅写本场致命战与双子圣水救援，无需写前几场杂兵战！）】`,
      `战败地点：第 ${res.floor} 层【${res.themeName}】 ｜ 致命强敌：【${fatalBattle?.enemyName || '深渊灵体'}】（${fatalBattle?.enemyDesc || ''}）`,
      ``,
      `【致命一战危急过程】`,
      fatalMoments,
      ``,
      `【出战女伴战损状态】`,
      pureRoster,
      ``,
      `【写作指令】：跳过前面赢过的战斗，直接描写第 ${res.floor} 层遭遇【${fatalBattle?.enemyName || '强敌'}】陷入绝境、战斗装大片碎裂与敏感吃紧的惊险场面；在全队即将力竭倒下的瞬间，雪织与雪铃在禁门外展开耀眼的【纯爱双子圣水结界】（严格零 NTR）将衣衫凌乱羞红的女伴与主角平安护送回神社内殿（安全箱保底留住：${lootSummary}，行囊遗失 ${res.lostCount} 件；小手机已记账请勿改钱），着重写回殿后众人惊魂未定、战损羞涩与亲密安抚的温情收尾。`,
    ].join('\n');
  }

  // ==================== 成功撤离完整剧本 ====================
  const teamDesc = res.teamSnap.map(t => {
    const visLabel = t.visual === 'defeated' ? '战斗装彻底爆裂全裸、满身绯红喘息'
      : t.visual === 'damaged' ? '战斗装战损半破、肌肤微露带着热汗与红晕' : '战斗装基本完好、呼吸略微急促';
    const eqNote = t.equippedBrief?.length ? `（穿戴：${t.equippedBrief.join('、')}）` : '';
    return `- ${t.name}（Lv.${t.lv} · ${t.outfit}${eqNote}）：终局状态为【${visLabel}】（剩余体力 ${t.hp}/${t.maxHp}、衣着 ${t.cloth}%、快感余韵 ${t.pleasure}%）`;
  }).join('\n');

  const battleLines = (res.battleRecords && res.battleRecords.length)
    ? res.battleRecords.map((br, i) => {
        const ms = br.moments.length ? br.moments.slice(0, 8).map(x => `    · ${x}`).join('\n') : '    · 双方凌厉交锋数个回合后分出胜负';
        return `【第 ${i + 1} 战 · 第${br.floor}层${br.themeName}】遭遇${br.isElite ? '精英强敌' : ''}「${br.enemyName}」（${br.enemyDesc}）\n  主战首发：${br.leadName}（${br.leadOutfit}${br.leadEquips?.length ? '；装配 ' + br.leadEquips.join('、') : ''}）\n  交锋过程细节：\n${ms}\n  本战结局：${br.outcome}`;
      }).join('\n')
    : '（本趟主要进行潜行搜刮，未发生激烈正面对决）';

  const highLines = res.highlights?.length ? `\n【摸金与尖塔奇遇高光】\n- ${res.highlights.join('\n- ')}` : '';
  const relicLine = res.relics?.length ? `\n【本趟激活局内秘境祝福遗物】：${res.relics.join('、')}` : '';
  const gearLine = res.securedGears?.length ? `\n【带出实战装备/技能书】：${res.securedGears.map(g => g.name).join('、')}` : '';

  const endLine = `全队在探索 ${res.steps} 步、激战 ${res.kills} 场（其中性斗反榨制胜 ${res.sexWins} 场）后，穿过朱红鸟居成功撤离返回神社本殿内室！`;

  return [
    `【雪扉秘境 · 完整实战与摸金出征实录（请按过程细写，严禁一笔带过跳过战斗！）】`,
    `本次探索：深入第 ${res.floor} 层【${res.themeName}】 ｜ ${endLine}`,
    ``,
    `【出战女伴与穿戴状态】`,
    teamDesc,
    ``,
    `【逐场战斗交锋实录（正文核心重点）】`,
    battleLines,
    highLines,
    ``,
    `【本次带出战利品】：${lootSummary}（总估价 ✦${res.totalTokens} 系统代币 / ¥${res.totalYen.toLocaleString()}；货币结算已由小手机记账，正文请勿重复改动金钱或代币）${gearLine}${relicLine}`,
    ``,
    `【写作指令】：请不要直接省略秘境里的过程只写撤离！请把篇幅重点放在上述【逐场战斗交锋实录】中的精彩打斗、女伴的战斗装/情趣道具互动、破衣战损或拘束反榨名场面、以及摸出高价大金/大红时的激动反应；最后再自然过渡到穿过禁门回到神社内殿，雪织与雪铃端来冰雪圣水迎接、众人带着战后绯红余韵互动安抚的收尾。`,
  ].filter(Boolean).join('\n');
}

// =========================================================================
// 13. 空间网格渲染组件（安全箱 / 探索行囊 / 三角洲搜索容器通用）
// =========================================================================
function renderDeltaGridHtml(grid, zone, titleHtml, opts = {}) {
  const { isSafe = false, isContainer = false, cellPx = 42, extraTopHtml = '' } = opts;
  const sel = sgUi.selectedGridItem;
  const selectedObj = sel ? findGridItemByRef(sel) : null;
  const used = countUsedCells(grid);
  const total = grid.cols * grid.rows;
  const resInfo = !isContainer ? computeGridResonance(grid) : { byId: {}, totalBonusTokens: 0 };

  // 背景空槽位（若已选中某个物品，高亮可放置的起始格）
  let slotsHtml = '';
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      let canDrop = false;
      if (selectedObj && !isContainer) {
        const ignoreId = sel.zone === zone ? selectedObj.id : '';
        canDrop = canPlaceAt(grid, selectedObj.w, selectedObj.h, x, y, ignoreId);
      }
      slotsHtml += `<div class="sg-delta-slot ${canDrop ? 'can-place' : ''}" data-sg-slot="${zone}:${x}:${y}" style="grid-column:${x + 1};grid-row:${y + 1};" ${canDrop ? `data-sg-grid-place="${zone}:${x}:${y}"` : ''}></div>`;
    }
  }

  // 物品图层
  const itemsHtml = (grid.items || []).map(it => {
    const rm = RARITY_META[it.rarity] || RARITY_META.common;
    const isSel = sel && sel.zone === zone && sel.id === it.id;
    const posStyle = `grid-column:${it.x + 1} / span ${it.w};grid-row:${it.y + 1} / span ${it.h};`;

    if (isContainer && !it.revealed) {
      const tierCls = rm.tier >= 3 ? 'tier-red' : rm.tier === 2 ? 'tier-gold' : '';
      return `
        <div class="sg-delta-item unrevealed ${it.searching ? `searching ${tierCls}` : ''}" style="${posStyle}">
          ${it.searching ? `
            <div class="sg-search-spinner" style="--spin-dur:${rm.spinDur};"></div>
            <div class="sg-search-prog"><i data-sg-cprog="${esc(it.id)}" style="width:${it.progress || 0}%;"></i></div>
          ` : `<span style="font-size:13px;font-weight:900;color:rgba(148,163,184,0.45);">?</span>`}
          <div class="sg-di-top"><span class="sg-di-size">${it.w}×${it.h}</span></div>
        </div>`;
    }

    const icoUrl = getIconUrl(resolveAnyItemIcon(it));
    const resPct = Number(resInfo.byId[it.id]) || 0;
    return `
      <div class="sg-delta-item ${rm.cls} ${isSel ? 'selected' : ''} ${resPct > 0 ? 'resonated' : ''} ${it.justRevealed ? 'just-revealed' : ''}" style="${posStyle}" data-sg-grid-sel="${zone}:${esc(it.id)}" title="${esc(it.name)} (${it.w}×${it.h} · ✦${it.tokenVal || 0}${resPct > 0 ? ` · 相邻星位共鸣 +${resPct}%` : ''})">
        <img src="${esc(icoUrl)}" alt="${esc(it.name)}" />
        <div class="sg-di-top">
          <span class="sg-di-size">${it.w}×${it.h}</span>
          ${it.w >= 2 ? `<span class="sg-di-name">${esc(it.name.replace(/^【[^】]+】/, ''))}</span>` : ''}
        </div>
        ${resPct > 0 ? `<span class="sg-di-res">✨+${resPct}%</span>` : ''}
        <span class="sg-di-val">✦${it.tokenVal || 0}</span>
      </div>`;
  }).join('');

  return `
    <div class="sg-grid-panel ${isSafe ? 'safebox' : ''} ${isContainer ? 'container' : ''}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:3px;font-size:10px;">
        <span style="font-weight:800;display:inline-flex;align-items:center;gap:4px;">${titleHtml}</span>
        <span style="display:inline-flex;align-items:center;gap:5px;color:#94a3b8;font-size:9.2px;">
          ${resInfo.totalBonusTokens > 0 ? `<span style="color:#fde047;font-weight:900;">✨共鸣+✦${resInfo.totalBonusTokens}</span>` : ''}
          <span>${used}/${total}格</span>
          ${extraTopHtml}
        </span>
      </div>
      <div class="sg-delta-grid" style="--cols:${grid.cols};--rows:${grid.rows};--sg-cell-px:${cellPx}px;">
        ${slotsHtml}
        ${itemsHtml}
      </div>
    </div>`;
}

function findGridByZone(run, zone) {
  if (!run) return null;
  if (zone === 'safe') return run.safeBoxGrid;
  if (zone === 'bag') return run.bagGrid;
  if (zone === 'container') return run.lootModal?.grid || null;
  return null;
}
function findGridItemByRef(ref) {
  const run = ensureSnowgateData().activeRun;
  if (!run || !ref) return null;
  const g = findGridByZone(run, ref.zone);
  return g?.items?.find(x => x.id === ref.id) || null;
}

function renderSelectedGridItemBar(run) {
  const sel = sgUi.selectedGridItem;
  if (!sel) return '<div style="font-size:9.2px;color:#94a3b8;text-align:center;padding:2px 0;">按住物品可直接拖动至安全箱/行囊空格；轻点可选中旋转 90° 或一键收纳</div>';
  const it = findGridItemByRef(sel);
  if (!it) { sgUi.selectedGridItem = null; return ''; }
  const rm = RARITY_META[it.rarity] || RARITY_META.common;
  const unitVal = Math.round((it.tokenVal || 0) / Math.max(1, it.w * it.h));
  const leadName = run?.team?.[run.activeIdx]?.name || '主战';
  return `
    <div class="sg-card ${rm.cls}" style="padding:6px 8px;margin:4px 0 0;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
        <div style="min-width:0;">
          <div style="font-size:10.5px;font-weight:900;">${esc(it.name)} <span style="font-size:9px;">[${rm.label} · ${it.w}×${it.h}格]</span></div>
          <div style="font-size:9px;color:#cbd5e1;">估价 ✦${it.tokenVal || 0}（单格价值 ✦${unitVal}/格） · ${esc(it.desc || '')}</div>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;">
        ${it.lootKind === 'gear' ? `<button type="button" class="sg-btn primary xs" data-sg-grid-act="equip_now">${svgIcon('shield')} 给${esc(leadName.slice(-2))}现场穿戴</button>` : ''}
        ${it.lootKind === 'skill_book' ? `<button type="button" class="sg-btn primary xs" data-sg-grid-act="learn_now">${svgIcon('scroll')} 给${esc(leadName.slice(-2))}现场学习</button>` : ''}
        ${sel.zone !== 'safe' ? `<button type="button" class="sg-btn gold xs" data-sg-grid-act="to_safe">${svgIcon('safebox')} 锁进安全箱</button>` : ''}
        ${sel.zone !== 'bag'  ? `<button type="button" class="sg-btn ice xs" data-sg-grid-act="to_bag">${svgIcon('backpack')} 收入行囊</button>` : ''}
        ${sel.zone !== 'container' && it.w !== it.h ? `<button type="button" class="sg-btn xs" data-sg-grid-act="rotate">${svgIcon('rotate')} 旋转90°</button>` : ''}
        ${sel.zone !== 'container' ? `<button type="button" class="sg-btn xs" data-sg-grid-act="drop">${svgIcon('trash')} 丢弃腾格</button>` : ''}
        <button type="button" class="sg-btn xs" data-sg-grid-act="clear">取消选中</button>
      </div>
    </div>`;
}

// =========================================================================
// 14. 视图渲染：营地 / 商店 / 宝库 / 无限探索 / 横屏电影级战斗 / 结算
// =========================================================================
function renderCampView(sd) {
  const candidates = getAllCandidateCharNames();
  const conquered = candidates.filter(n => isCharConquered(n));
  sd.partyIds = sd.partyIds.filter(n => conquered.includes(n)).slice(0, 3);
  if (!sd.partyIds.length && conquered.length) sd.partyIds = conquered.slice(0, Math.min(3, conquered.length));
  const party = sd.partyIds;
  const sbTier = getSafeBoxTier(sd.safeBoxLv);
  const bgTier = getBagTier(sd.bagLv);

  const slotsHtml = [0, 1, 2].map(idx => {
    const name = party[idx];
    if (!name) {
      return `
        <div class="sg-slot-card">
          <div style="font-size:20px;color:rgba(125,211,252,0.45);">${svgIcon('snow', 'lg')}</div>
          <div style="font-size:10px;color:#94a3b8;font-weight:800;">女伴位 #${idx + 1}</div>
          <div style="font-size:8.6px;color:#64748b;">点击下方名单编入</div>
        </div>`;
    }
    const st = computeMemberStats(name);
    const sp = getBattleSpriteUrl(name, 'normal');
    const setBadge = st.activeSets?.length ? EQUIP_SETS[st.activeSets[0].id].name : st.title;
    return `
      <div class="sg-slot-card filled" data-sg-inspect="${esc(name)}">
        <span class="sg-slot-lv">Lv.${st.lv}</span>
        <button type="button" class="sg-slot-rm" data-sg-rm-party="${esc(name)}" title="移出小队">×</button>
        ${sp ? `<img class="sg-slot-sprite" src="${esc(sp)}" alt="${esc(name)}" />` : ''}
        <div style="font-size:11px;font-weight:900;color:#f8fafc;">${esc(name)}</div>
        <div style="font-size:8.6px;color:#7dd3fc;">${esc(setBadge)}</div>
      </div>`;
  }).join('');

  const floorBtns = FLOOR_THEMES.map(f => {
    const locked = f.floor > sd.maxClearedFloor;
    const bg = `${GH_REPO_BASE}assets/battle/bg/floor_${f.floor}.webp`;
    return `
      <button type="button" class="sg-floor-card" style="--sg-f-bg:url('${esc(bg)}');" data-sg-start-floor="${f.floor}" ${locked || !party.length ? 'disabled' : ''}>
        <div class="sg-floor-top">
          <span class="sg-floor-name">${locked ? '未解锁 · ' : ''}第 ${f.floor} 层 · ${esc(f.name)}</span>
          <span class="sg-floor-mult">×${f.lootMult}</span>
        </div>
        <div class="sg-floor-sub">${esc(f.tag)} · 推荐 ${esc(f.recLv)}</div>
        <div class="sg-floor-loot">${svgIcon('vault')} ${esc(f.lootHint)}</div>
      </button>`;
  }).join('');

  const rosterHtml = candidates.map(name => {
    const ok = isCharConquered(name);
    const inP = party.includes(name);
    const rec = getCharRecord(name) || {};
    const st = computeMemberStats(name);
    const avaUrl = state.avatars?.[name] || DEFAULT_AVATARS[name] || '';
    const needTip = (name === '雪织' || name === '雪铃') ? '需好感≥60或催眠≥80' : '需好感≥80或催眠≥80';
    return `
      <div class="sg-char-card ${inP ? 'in-party' : ''} ${ok ? '' : 'locked'}" data-sg-toggle-party="${esc(name)}">
        ${avaUrl ? `<img class="sg-char-ava" src="${esc(avaUrl)}" alt="${esc(name)}" />` : `<div class="sg-char-ava" style="display:flex;align-items:center;justify-content:center;background:${esc(getCharColor(name))};font-weight:800;">${esc(name[0])}</div>`}
        <div style="flex:1;min-width:0;">
          <div class="sg-char-name-row">
            <span class="sg-char-name">${esc(name)}</span>
            <span style="font-size:8.8px;flex-shrink:0;color:${inP ? '#fda4af' : '#7dd3fc'};">${ok ? `Lv.${st.lv}` : '未达标'}</span>
          </div>
          <div style="font-size:8.8px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${ok ? `好感${Number(rec.好感度) || 0} · 攻${st.atk}/欲${st.pleasureAtk}` : needTip}
          </div>
        </div>
        ${ok ? `<button type="button" class="sg-btn xs" style="flex-shrink:0;" data-sg-inspect="${esc(name)}">配装</button>` : ''}
      </div>`;
  }).join('');

  const partyStats = party.map(n => computeMemberStats(n));
  const sumAtk = partyStats.reduce((s, x) => s + x.atk, 0);
  const sumPl = partyStats.reduce((s, x) => s + x.pleasureAtk, 0);
  const sumHp = partyStats.reduce((s, x) => s + x.maxHp, 0);
  const activeSetLabels = [];
  partyStats.forEach(ps => {
    (ps.activeSets || []).forEach(as => {
      const sn = EQUIP_SETS[as.id]?.name;
      if (sn && !activeSetLabels.includes(`${sn}${as.count}件`)) activeSetLabels.push(`${sn}${as.count}件`);
    });
  });

  const activeSynergies = computePartySynergies(party);
  const enshrinedCount = (sd.enshrinedMythics || []).length;
  const prepCardHtml = `
    <div class="sg-card" style="margin-bottom:0;">
      <div class="sg-card-head" style="margin-bottom:4px;">
        <span class="sg-card-title">${svgIcon('shield')} 小队战备总览与补给</span>
        <button type="button" class="sg-btn xs ice" data-sg-tab="shop">${svgIcon('shop')} 补货/扩容</button>
      </div>
      <div class="sg-prep-stats">
        <span class="sg-prep-pill">总正攻 ${sumAtk}</span>
        <span class="sg-prep-pill pink">总反榨 ${sumPl}</span>
        <span class="sg-prep-pill">总生命 ${sumHp}</span>
        ${enshrinedCount > 0 ? `<span class="sg-prep-pill gold">供奉光环 ×${enshrinedCount}</span>` : ''}
        ${activeSetLabels.length
          ? activeSetLabels.map(lb => `<span class="sg-prep-pill gold">羁绊·${esc(lb)}</span>`).join('')
          : `<span class="sg-prep-pill" style="color:#94a3b8;">点上方立绘装配6格套装</span>`}
      </div>
      ${activeSynergies.length ? `
        <div class="sg-synergy-strip">
          ${activeSynergies.map(sy => `<span class="sg-synergy-pill" title="${esc(sy.desc)}">${svgIcon('heart')} ${esc(sy.name)}：${esc(sy.desc)}</span>`).join('')}
        </div>` : ''}
      <div class="sg-prep-grid">
        ${CONSUMABLE_CATALOG.map(c => `
          <div class="sg-prep-chip">
            ${renderItemIconHtml(c.iconKey, 'spring', 'sm')}
            <div style="min-width:0;">
              <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.name.slice(0, 4))}</div>
              <div style="color:#7dd3fc;font-weight:900;">持有 ×${sd.consumables[c.id] || 0}</div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;

  const resumeHtml = sd.savedRun ? `
    <div class="sg-card highlight" style="border-color:rgba(250,204,21,0.65);margin-bottom:8px;">
      <div class="sg-card-head">
        <span class="sg-card-title" style="color:#fde047;">${svgIcon('portal')} 发现第 ${sd.savedRun.map?.floor || 1} 层临时探索存档</span>
        <button type="button" class="sg-btn xs" data-sg-drop-save="1">放弃</button>
      </div>
      <button type="button" class="sg-btn gold full" data-sg-resume="1">继续未完成的秘境摸金</button>
    </div>` : '';

  const heroBg = `${GH_REPO_BASE}assets/battle/bg/floor_1.webp`;
  const leftCol = `
    <div class="sg-camp-hero" style="--sg-hero-bg:url('${esc(heroBg)}');">
      <div class="sg-hero-kicker" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span>${svgIcon('torii')} SNOWGATE EXTRACTION · 神社里界禁门</span>
        <button type="button" class="sg-btn gold xs" data-sg-open-rank="1">${svgIcon('trophy')} 第4层全服雪渊榜</button>
      </div>
      <div class="sg-hero-h1">雪扉秘境 · 无限迷雾搜打撤</div>
      <div class="sg-hero-desc">步入无尽问号雪夜大地图，逐格检索 1~9 格稀世大红，第 4 层拉铃斩 Boss 冲全服摸金榜！</div>
      <div class="sg-hero-metrics">
        <div class="sg-metric-box"><div class="sg-metric-val" style="color:#7dd3fc;">${sd.stats.extracts}/${sd.stats.runs}</div><div class="sg-metric-lbl">撤离 / 出征</div></div>
        <div class="sg-metric-box"><div class="sg-metric-val" style="color:#f472b6;">${sd.stats.sexWins}</div><div class="sg-metric-lbl">反榨制胜</div></div>
        <div class="sg-metric-box"><div class="sg-metric-val" style="color:#fda4af;">${sd.stats.mythicNames.length}/6</div><div class="sg-metric-lbl">3×3大红 · 供奉${enshrinedCount}</div></div>
        <div class="sg-metric-box"><div class="sg-metric-val" style="color:#fde68a;">${sbTier.cols}×${sbTier.rows}</div><div class="sg-metric-lbl">安全箱·包${bgTier.cols}×${bgTier.rows}</div></div>
      </div>
    </div>
    ${resumeHtml}
    <div class="sg-sec-label">${svgIcon('swords')} 出战三人小队（${party.length}/3 · 点立绘配置 6 格装备与技能）</div>
    <div class="sg-party-slots">${slotsHtml}</div>
    ${prepCardHtml}`;

  const selRisks = sgUi.selectedRisks || [];
  const totalRiskBonus = selRisks.reduce((s, id) => s + (RISK_MODIFIER_CATALOG.find(r => r.id === id)?.valBonus || 0), 0);
  const riskAndInsureHtml = `
    <div class="sg-card" style="margin-bottom:6px;">
      <div class="sg-card-head" style="margin-bottom:5px;">
        <span class="sg-card-title">${svgIcon('flame')} 高危词条冲榜加码 & 战败全险保单</span>
        ${totalRiskBonus > 0 ? `<span class="sg-badge amber">估值 +${totalRiskBonus}%</span>` : '<span style="font-size:9px;color:#94a3b8;">每趟撤离/战败重置Lv.1</span>'}
      </div>
      <div class="sg-risk-grid">
        ${RISK_MODIFIER_CATALOG.map(rm => {
          const on = selRisks.includes(rm.id);
          return `<button type="button" class="sg-risk-chip ${on ? 'on' : ''}" data-sg-toggle-risk="${rm.id}">
            <div style="display:flex;justify-content:space-between;font-size:9.6px;font-weight:900;"><span>${on ? '✓ ' : ''}${esc(rm.name)}</span><span style="color:#fde68a;">+${rm.valBonus}%</span></div>
            <div style="font-size:8.2px;color:#94a3b8;margin-top:1px;">${esc(rm.desc)}</div>
          </button>`;
        }).join('')}
      </div>
      <div class="sg-insure-row ${sgUi.buyInsurance ? 'on' : ''}" data-sg-toggle-insure="1">
        <div style="font-size:9.5px;min-width:0;">
          <div style="font-weight:900;color:${sgUi.buyInsurance ? '#6ee7b7' : '#e0f2fe'};">${sgUi.buyInsurance ? '✓ 已投保：' : ''}🛡️ 雪织全险保单（✦${INSURANCE_COST}/趟）</div>
          <div style="font-size:8.3px;color:#94a3b8;">战败有概率随机掉落穿戴装备与习得技能；勾选保单即 100% 免掉装备与技能！</div>
        </div>
        <span class="sg-badge ${sgUi.buyInsurance ? 'green' : 'cyan'}">${sgUi.buyInsurance ? '出征扣✦150' : '点击投保'}</span>
      </div>
    </div>`;

  const contractsHtml = `
    <div class="sg-card" style="margin-bottom:6px;">
      <div class="sg-card-head" style="margin-bottom:5px;">
        <span class="sg-card-title">${svgIcon('scroll')} 双子神社出征委托（完成并活着撤离自动领奖！）</span>
        <button type="button" class="sg-btn xs" data-sg-refresh-contracts="1">${svgIcon('refresh')} 换一批</button>
      </div>
      <div class="sg-contract-list">
        ${(sd.contracts || []).map(c => `
          <div class="sg-contract-card">
            <div style="min-width:0;flex:1;">
              <div style="font-size:10px;font-weight:900;color:#f8fafc;">[${esc(c.giver)}] ${esc(c.title)}</div>
              <div style="font-size:8.8px;color:#94a3b8;">${esc(c.desc)}</div>
            </div>
            <span class="sg-badge amber" style="flex-shrink:0;">${esc(c.rewardText)}</span>
          </div>`).join('')}
      </div>
    </div>`;

  const rightCol = `
    <div class="sg-sec-label">${svgIcon('portal')} 选择禁门楼层 · 开启无限探索（蓝卡:${sd.keycards?.blue_card || 0} · 红卡:${sd.keycards?.red_card || 0}）</div>
    <div class="sg-floor-grid">${floorBtns}</div>
    ${riskAndInsureHtml}
    ${contractsHtml}
    <div class="sg-sec-label">${svgIcon('heart')} 已攻略女伴名单（已解锁 ${conquered.length} 位）</div>
    <div class="sg-roster-grid">${rosterHtml}</div>`;

  return `<div class="sg-camp-grid"><div>${leftCol}</div><div>${rightCol}</div></div>`;
}

const SKILL_EFFECT_LABELS = {
  dmg_hp: '正攻斩击', multi_hp: '多段连斩', execute_hp: '残血斩杀', vamp_hp: '嗜血回复',
  bleed_hp: '霜裂流血', break_hp: '破甲增伤', dmg_pleasure: '性斗反榨', multi_pleasure: '多段反榨',
  arouse_enemy: '发情易伤', incense_burn: '绯焰催情', weaken_enemy: '魅惑虚弱',
  counter_stance: '见切反击', evasion_focus: '幻步心眼', heal_hp: '治愈再生',
  calm: '清心补衣', repair_cloth: '补衣护盾', shield: '雪盾防护', stun_enemy: '震慑打断', unbind: '挣脱反击',
};

function renderShopView(sd, pf) {
  const shopUpCost = SHOP_UPGRADE_COSTS[sd.shopLevel];
  const sbTier = getSafeBoxTier(sd.safeBoxLv);
  const bgTier = getBagTier(sd.bagLv);
  const nextSb = sd.safeBoxLv < SAFEBOX_TIERS.length ? SAFEBOX_TIERS[sd.safeBoxLv] : null;
  const nextBg = sd.bagLv < BAG_TIERS.length ? BAG_TIERS[sd.bagLv] : null;

  const facilitiesHtml = `
    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">${svgIcon('shop')} 神社营地设施升级（消耗系统代币）</span>
        <span style="font-size:10.5px;color:#fde68a;font-weight:800;">余额 ✦${pf.tokens.toLocaleString()}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">神社商店等级：Lv.${sd.shopLevel} / 5</div>
            <div style="font-size:9.4px;color:#94a3b8;">解锁紫/小金 6 格暴击闪避装备与高阶性斗技能书刷新</div>
          </div>
          ${shopUpCost ? `<button type="button" class="sg-btn gold sm" data-sg-up="shop" ${pf.tokens < shopUpCost ? 'disabled' : ''}>升级 ✦${shopUpCost}</button>` : '<span class="sg-badge cyan">已满级</span>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">虚空空间安全箱：${sbTier.label} <span style="color:#fde68a;">(Lv.${sd.safeBoxLv})</span></div>
            <div style="font-size:9.4px;color:#94a3b8;">${esc(sbTier.tip)}${nextSb ? ` → 下级 ${nextSb.label}` : ''}</div>
          </div>
          ${sbTier.nextCost ? `<button type="button" class="sg-btn gold sm" data-sg-up="safe" ${pf.tokens < sbTier.nextCost ? 'disabled' : ''}>扩至${nextSb.cols}×${nextSb.rows} ✦${sbTier.nextCost}</button>` : '<span class="sg-badge cyan">已满级</span>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div>
            <div style="font-size:11px;font-weight:800;">里界空间行囊：${bgTier.label} <span style="color:#7dd3fc;">(Lv.${sd.bagLv})</span></div>
            <div style="font-size:9.4px;color:#94a3b8;">装下更多 2×3 大金与 3×3 绝世大红！</div>
          </div>
          ${bgTier.nextCost ? `<button type="button" class="sg-btn gold sm" data-sg-up="bag" ${pf.tokens < bgTier.nextCost ? 'disabled' : ''}>扩至${nextBg.cols}×${nextBg.rows} ✦${bgTier.nextCost}</button>` : '<span class="sg-badge cyan">已满级</span>'}
        </div>
      </div>
    </div>`;

  const lvCardsHtml = LEVEL_CARD_CATALOG.map(c => {
    const owned = sd.levelCards?.[c.id] || 0;
    const useLabel = c.teamWide ? '给全队用' : (sd.partyIds[0] ? `给${sd.partyIds[0].slice(-2)}用` : '去配装用');
    return `
      <div class="sg-card sg-r-gold-small" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          ${renderItemIconHtml(c.iconKey, 'sparkle')}
          <div style="min-width:0;">
            <div style="font-size:11px;font-weight:900;color:#fef3c7;">${esc(c.name)} <span style="color:#7dd3fc;">(持有 ${owned})</span></div>
            <div style="font-size:9.3px;color:#cbd5e1;">${esc(c.desc)}</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;">
          <button type="button" class="sg-btn gold sm" data-sg-buy-lvcard="${esc(c.id)}" ${pf.tokens < c.price ? 'disabled' : ''}>购买 ✦${c.price}</button>
          ${owned > 0 && sd.partyIds.length ? `<button type="button" class="sg-btn emerald xs" data-sg-use-lvcard="${esc(c.id)}:${esc(c.teamWide ? '' : sd.partyIds[0])}">${esc(useLabel)}</button>` : ''}
        </div>
      </div>`;
  }).join('');

  const consHtml = CONSUMABLE_CATALOG.map(c => `
    <div class="sg-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        ${renderItemIconHtml(c.iconKey, 'spring')}
        <div style="min-width:0;">
          <div style="font-size:11px;font-weight:800;">${esc(c.name)} <span style="color:#7dd3fc;">(持有 ${sd.consumables[c.id] || 0})</span></div>
          <div style="font-size:9.4px;color:#94a3b8;">${esc(c.desc)}</div>
        </div>
      </div>
      <button type="button" class="sg-btn ice sm" data-sg-buy-cons="${esc(c.id)}" ${pf.tokens < c.price ? 'disabled' : ''}>✦${c.price}</button>
    </div>`).join('');

  const stockHtml = sd.shopStock.map(it => {
    const rm = RARITY_META[it.rarity] || RARITY_META.common;
    const slotMeta = EQUIP_SLOT_MAP[it.slot] || EQUIP_SLOTS[0];
    const setMeta = it.setId ? EQUIP_SETS[it.setId] : null;
    const icoKey = it.type === 'skill' ? resolveSkillIconKey(it) : resolveEquipIconKey(it);
    const tag = it.type === 'skill' ? `技能书 · CD ${it.cd}` : `${slotMeta.label}${setMeta ? ` · ${setMeta.name}` : ''}`;
    const effLabel = SKILL_EFFECT_LABELS[it.effect] || it.effect;
    const statLine = it.type === 'skill'
      ? `效果：${effLabel} · 威力 ${it.power}${it.hits ? ` ×${it.hits}段` : ''}${it.bleed ? ` · 流血+${it.bleed}` : ''}`
      : [
          it.atk ? `正攻+${it.atk}` : '',
          it.pleasureAtk ? `反榨+${it.pleasureAtk}` : '',
          it.hp ? `体力+${it.hp}` : '',
          it.critRate ? `暴击+${it.critRate}%` : '',
          it.critDmg ? `爆伤+${it.critDmg}%` : '',
          it.dodgeRate ? `闪避+${it.dodgeRate}%` : '',
          it.lifesteal ? `吸血+${it.lifesteal}%` : '',
          it.comboRate ? `追击+${it.comboRate}%` : '',
          it.clothRes ? `护衣+${it.clothRes}%` : '',
          it.pleasureRes ? `抗快+${it.pleasureRes}%` : '',
          it.ultBonus ? `奥义+${it.ultBonus}%` : '',
          it.toySelfPl ? `自快+${it.toySelfPl}` : '',
        ].filter(Boolean).join(' · ');
    return `
      <div class="sg-card ${rm.cls}" style="border-width:1.5px;">
        <div style="display:flex;gap:8px;align-items:flex-start;">
          ${renderItemIconHtml(icoKey, it.type === 'skill' ? 'scroll' : slotMeta.svg)}
          <div style="flex:1;min-width:0;">
            <div class="sg-card-head" style="margin-bottom:3px;">
              <span class="sg-card-title">${esc(it.name)} ${it.aiGen ? '<span style="font-size:9px;color:#38bdf8;">[副API]</span>' : ''}</span>
              <span style="font-size:9px;font-weight:800;flex-shrink:0;">${rm.label} · ${tag}</span>
            </div>
            <div style="font-size:9.5px;color:#cbd5e1;margin-bottom:6px;line-height:1.4;">${esc(it.desc)}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:9.2px;color:#94a3b8;">${esc(statLine)}</span>
              <button type="button" class="sg-btn gold sm" data-sg-buy-stock="${esc(it.id)}" ${pf.tokens < it.price ? 'disabled' : ''}>购买 ✦${it.price}</button>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');

  const keycardsHtml = KEYCARD_CATALOG.map(kc => {
    const owned = sd.keycards?.[kc.id] || 0;
    return `
      <div class="sg-card ${kc.id === 'red_card' ? 'sg-r-red-small' : 'sg-r-rare'}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          ${renderItemIconHtml(kc.iconKey, 'key')}
          <div style="min-width:0;">
            <div style="font-size:11px;font-weight:900;">${esc(kc.name)} <span style="color:#fde047;">(余 ${owned} 次)</span></div>
            <div style="font-size:9.2px;color:#cbd5e1;">${esc(kc.desc)}</div>
          </div>
        </div>
        <button type="button" class="sg-btn gold sm" data-sg-buy-keycard="${esc(kc.id)}" ${pf.tokens < kc.price ? 'disabled' : ''}>+${kc.charges}次 ✦${kc.price}</button>
      </div>`;
  }).join('');

  return `
    ${facilitiesHtml}
    <div class="sg-sec-label">${svgIcon('sparkle')} 女伴升级卡（撤离/战败后女伴重置 Lv.1，购卡秒拉开局等级！）</div>
    <div class="sg-shop-grid">${lvCardsHtml}</div>
    <div class="sg-sec-label">${svgIcon('key')} 贵宾多耐久房卡（存安全卡包 · 战败不掉 · 直开超高爆金库！）</div>
    <div class="sg-shop-grid">${keycardsHtml}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 0 5px;">
      <span class="sg-sec-label" style="margin:0;">${svgIcon('scroll')} 秘境装备与技能书（副API动态生成 · 支持暴击/闪避/连击/流血）</span>
      <button type="button" class="sg-btn primary sm" data-sg-api-shop="1" ${sgUi.shopLoading ? 'disabled' : ''}>
        ${svgIcon('refresh')} ${sgUi.shopLoading ? '生成中...' : '副API刷新 (✦40)'}
      </button>
    </div>
    <div class="sg-shop-grid">${stockHtml}</div>
    <div class="sg-sec-label">${svgIcon('spring')} 双子圣水与战地补给</div>
    <div class="sg-shop-grid">${consHtml}</div>`;
}

function renderVaultView(sd) {
  const sumTokens = sd.stash.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
  const sumYen = sumTokens * 100;
  const bigReds = LOOT_POOL.filter(x => x.rarity === 'red_big');

  const mythicHtml = bigReds.map(m => {
    const got = sd.stats.mythicNames.includes(m.name);
    const enshrined = (sd.enshrinedMythics || []).includes(m.name);
    const aura = MYTHIC_ALTAR_AURAS[m.name];
    return `
      <div class="sg-altar-card ${enshrined ? 'enshrined' : ''}" style="opacity:${got || enshrined ? 1 : 0.45};">
        ${renderItemIconHtml(m.iconKey, 'vault', 'big')}
        <div style="font-size:9px;font-weight:900;line-height:1.25;color:${enshrined ? '#fef08a' : '#f8fafc'};">
          ${enshrined ? '⛩️ ' : got ? '' : '[未获] '}${esc(m.name.replace(/^【[^】]+】/, ''))}
        </div>
        <div class="sg-altar-aura">${esc(aura ? aura.label : '3×3 绝世珍藏')}</div>
        <div style="font-size:7.8px;color:${m.hardcoreOnly ? '#fda4af' : '#94a3b8'};">${enshrined ? '✓ 永久光环生效中' : m.hardcoreOnly ? '硬核第4层限定' : `3×3 · ✦${m.baseToken}+`}</div>
      </div>`;
  }).join('');

  const lootHtml = sd.stash.length
    ? sd.stash.map(it => {
      const rm = RARITY_META[it.rarity] || RARITY_META.common;
      const isBig = isBigRedRarity(it.rarity);
      const canEnshrine = Boolean(MYTHIC_ALTAR_AURAS[it.name]) && !(sd.enshrinedMythics || []).includes(it.name);
      return `
        <div class="sg-card ${rm.cls}" style="padding:7px 9px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              ${renderItemIconHtml(resolveAnyItemIcon(it), 'vault', isBig ? 'big' : '')}
              <div style="min-width:0;">
                <div style="font-size:11px;font-weight:800;">${esc(it.name)} <span style="font-size:9px;">[${rm.label}]</span></div>
                <div style="font-size:9.2px;color:#cbd5e1;">${esc(it.desc)}</div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:10.5px;font-weight:900;color:#fde68a;">✦${it.tokenVal}</div>
              <div style="font-size:9px;color:#6ee7b7;">¥${it.yenVal.toLocaleString()}</div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;">
            ${canEnshrine ? `<button type="button" class="sg-btn primary sm" data-sg-enshrine="${esc(it.id)}">${svgIcon('torii')} 永久供奉 (${esc(MYTHIC_ALTAR_AURAS[it.name].label)})</button>` : ''}
            <button type="button" class="sg-btn gold sm" data-sg-sell-one="${esc(it.id)}:tokens">换 ✦${it.tokenVal}</button>
            <button type="button" class="sg-btn emerald sm" data-sg-sell-one="${esc(it.id)}:yen">折 ¥${it.yenVal.toLocaleString()}</button>
          </div>
        </div>`;
    }).join('')
    : '<div class="sg-card" style="text-align:center;color:#94a3b8;font-size:11px;padding:18px;">宝库空空如也，快进雪扉秘境摸 3×3 绝世大红吧！</div>';

  return `
    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">${svgIcon('token')} 战利品双币种结算（共 ${sd.stash.length} 件）</span>
        <span style="font-size:10.5px;color:#fde68a;font-weight:900;">✦${sumTokens.toLocaleString()} / ¥${sumYen.toLocaleString()}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;">
        <button type="button" class="sg-btn gold" data-sg-sell-all="tokens" ${!sd.stash.length ? 'disabled' : ''}>全部结算为代币</button>
        <button type="button" class="sg-btn emerald" data-sg-sell-all="yen" ${!sd.stash.length ? 'disabled' : ''}>全部折现为日元</button>
      </div>
    </div>
    <div class="sg-card">
      <div class="sg-card-head" style="margin-bottom:6px;">
        <span class="sg-card-title">${svgIcon('torii')} 绝世 3×3 大红神社陈列柜（已供奉 ${(sd.enshrinedMythics || []).length}/${bigReds.length}）</span>
        <button type="button" class="sg-btn gold xs" data-sg-open-rank="1">${svgIcon('trophy')} 雪渊榜</button>
      </div>
      <div class="sg-altar-grid">${mythicHtml}</div>
    </div>
    <div class="sg-sec-label">${svgIcon('backpack')} 仓库待售秘宝 · 营地闲置装备 (${sd.ownedEquips.length}) · 技能书 (${sd.ownedSkills.length})</div>
    ${lootHtml}`;
}

function renderRunExploreView(sd) {
  const run = sd.activeRun;
  const map = run.map;
  const isFs = Boolean(state.gamehallFullscreen);
  const viewCols = isFs ? 7 : 5;
  const viewRows = 5;
  const halfC = Math.floor(viewCols / 2);
  const halfR = Math.floor(viewRows / 2);
  const px = map.pos.x, py = map.pos.y;
  const lead = run.team[run.activeIdx];
  const leadAva = state.avatars?.[lead?.name] || DEFAULT_AVATARS[lead?.name] || '';

  let cellsHtml = '';
  for (let ry = -halfR; ry <= halfR; ry++) {
    for (let rx = -halfC; rx <= halfC; rx++) {
      const gx = px + rx, gy = py + ry;
      const isCur = rx === 0 && ry === 0;
      const adj = Math.abs(rx) + Math.abs(ry) === 1;
      const cell = map.cells[cellKey(gx, gy)];

      let inner = '<span style="font-size:15px;">?</span>';
      let lbl = '';
      let extraCls = 'mystery';
      if (isCur) {
        extraCls = 'cur';
        inner = leadAva ? `<img class="sg-cell cur-ava" src="${esc(leadAva)}" alt="" />` : svgIcon('compass', 'lg');
        lbl = `${gx},${gy}`;
      } else if (cell) {
        extraCls = cell.type === 'exit' ? 'exit'
          : (!cell.cleared && cell.type === 'merchant') ? 'merchant-cell'
          : (!cell.cleared && cell.type === 'encounter') ? 'encounter-cell'
          : (!cell.cleared && cell.type === 'campfire') ? 'campfire-cell'
          : (!cell.cleared && cell.type === 'vault') ? 'vault-cell'
          : (!cell.cleared && cell.type === 'altar') ? 'altar-cell'
          : cell.cleared ? 'cleared' : '';
        if (cell.type === 'exit') { inner = svgIcon('torii', 'lg'); lbl = '撤离门'; }
        else if (cell.type === 'start') { inner = svgIcon('portal'); lbl = '起点'; }
        else if (cell.cleared) { inner = '·'; lbl = '已探'; }
        else if (cell.type === 'merchant') { inner = svgIcon('shop', 'lg'); lbl = '雪市'; }
        else if (cell.type === 'encounter') { inner = svgIcon('sparkle', 'lg'); lbl = '奇遇'; }
        else if (cell.type === 'campfire') { inner = svgIcon('flame', 'lg'); lbl = '雪火'; }
        else if (cell.type === 'vault') { inner = svgIcon('key', 'lg'); lbl = '金库'; }
        else if (cell.type === 'altar') { inner = svgIcon('altar', 'lg'); lbl = '祭坛'; }
        else if (cell.type === 'chest') { inner = svgIcon('chest'); lbl = '物资'; }
        else if (cell.type === 'enemy' || cell.type === 'elite') { inner = svgIcon('skull'); lbl = cell.type === 'elite' ? '精英' : '魔物'; }
        else if (cell.type === 'spring') { inner = svgIcon('spring'); lbl = '雪泉'; }
        else { inner = svgIcon('snow'); lbl = '雪廊'; }
      }
      const cls = ['sg-cell', extraCls, adj ? 'adj' : ''].filter(Boolean).join(' ');
      cellsHtml += `<button type="button" class="${cls}" ${adj ? `data-sg-move="${gx}:${gy}"` : ''}>${inner}${lbl ? `<span class="sg-cell-lbl">${lbl}</span>` : ''}</button>`;
    }
  }

  // 灵脉罗盘感应提示（撤离门发现后实时显示相对方位箭头与距离！）
  let exitRadar = '';
  if (map.exitPos) {
    const edx = map.exitPos.x - px, edy = map.exitPos.y - py;
    const dist = Math.abs(edx) + Math.abs(edy);
    const arrow = dist === 0 ? '● 脚下'
      : (edy < 0 && edx > 0) ? `↗ 东北 ${dist}格`
      : (edy < 0 && edx < 0) ? `↖ 西北 ${dist}格`
      : (edy > 0 && edx > 0) ? `↘ 东南 ${dist}格`
      : (edy > 0 && edx < 0) ? `↙ 西南 ${dist}格`
      : edy < 0 ? `↑ 正北 ${dist}格`
      : edy > 0 ? `↓ 正南 ${dist}格`
      : edx > 0 ? `→ 正东 ${dist}格` : `← 正西 ${dist}格`;
    exitRadar = `<span class="sg-compass-pill found">${svgIcon('torii')} 撤离门 ${arrow}</span>`;
  } else if (map.discovered >= 14) {
    exitRadar = `<span class="sg-compass-pill found">${svgIcon('compass')} 撤离灵脉极强（保底将近 ${map.discovered}/18）</span>`;
  } else if (map.discovered >= 6) {
    exitRadar = `<span class="sg-compass-pill">${svgIcon('compass')} 灵脉波动感应中（${map.discovered}/18）</span>`;
  } else {
    exitRadar = `<span class="sg-compass-pill">${svgIcon('compass')} 深入探索中（已探 ${map.discovered} 格）</span>`;
  }

  const bgX = Math.max(0, Math.min(100, 50 + px * 4));
  const bgY = Math.max(0, Math.min(100, 50 + py * 4));
  const floorBgUrl = `${GH_REPO_BASE}assets/battle/bg/floor_${Math.max(1, Math.min(4, map.floor))}.webp`;
  const er = run.erosion || 0;
  const erState = er >= 85 ? '深渊狂暴（大红爆率++ / 敌攻+38%）' : er >= 60 ? '绯雾警戒（大金爆率+ / 敌攻+18%）' : '寒雾平稳（走得越远爆率越高）';

  const teamMini = run.team.map((m, idx) => {
    const sp = getBattleSpriteUrl(m.name, getCharVisualState(m));
    return `
      <div class="sg-card" style="padding:5px 6px;margin-bottom:0;border-color:${idx === run.activeIdx ? 'rgba(56,189,248,0.75)' : 'rgba(148,163,184,0.2)'};opacity:${m.out ? 0.42 : 1};cursor:pointer;" data-sg-set-lead="${idx}">
        <div style="display:flex;align-items:center;gap:5px;">
          ${sp ? `<img src="${esc(sp)}" style="width:28px;height:38px;object-fit:contain;" />` : ''}
          <div style="flex:1;min-width:0;font-size:9px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:3px;">
              <span style="font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.name)} <span style="color:#7dd3fc;">Lv.${m.lv}</span></span>
              <button type="button" class="sg-eq-enh" style="padding:1px 4px;font-size:7.6px;flex-shrink:0;" data-sg-inspect="${esc(m.name)}" title="随时更换该女伴装备与技能">换装</button>
            </div>
            <div style="color:#6ee7b7;">体 ${m.hp}/${m.maxHp}</div>
            <div style="color:#f472b6;">快 ${m.pleasure}% · 衣 ${m.cloth}%</div>
          </div>
        </div>
      </div>`;
  }).join('');

  // 各类探索弹窗
  const lootModalHtml = run.lootModal ? `
    <div class="sg-modal-mask">
      <div class="sg-modal wide">
        <div class="sg-card-head">
          <span class="sg-card-title" style="color:#7dd3fc;">${svgIcon('chest')} ${esc(run.lootModal.title)}</span>
          <div style="display:flex;gap:5px;">
            ${!run.lootModal.done ? `<button type="button" class="sg-btn ${run.lootModal.fastMode ? 'ice' : ''} sm" data-sg-speed-loot="1">${svgIcon('fastFwd')} ${run.lootModal.fastMode ? '加速中' : '加速'}</button>` : ''}
            ${run.lootModal.done ? `<button type="button" class="sg-btn gold sm" data-sg-loot-all="1">一键尽量收走</button>` : ''}
            <button type="button" class="sg-btn primary sm" data-sg-close-loot="1">${run.lootModal.done ? '收起离开' : '中止搜索离开'}</button>
          </div>
        </div>
        <div id="sg-loot-subdesc" style="font-size:9.8px;color:#cbd5e1;margin-bottom:6px;">${esc(run.lootModal.subDesc)}</div>
        <div class="sg-loot-dual">
          ${renderDeltaGridHtml(run.lootModal.grid, 'container', `${svgIcon('chest')} 秘境容器物资`, { isContainer: true, cellPx: isFs ? 44 : 40 })}
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${renderDeltaGridHtml(run.safeBoxGrid, 'safe', `${svgIcon('safebox')} 虚空安全箱（团灭不掉）`, { isSafe: true, cellPx: isFs ? 40 : 38, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="safe">${svgIcon('sort')} 整理</button>` })}
            ${renderDeltaGridHtml(run.bagGrid, 'bag', `${svgIcon('backpack')} 随身空间行囊`, { cellPx: isFs ? 36 : 36, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="bag">${svgIcon('sort')} 整理</button>` })}
          </div>
        </div>
        ${renderSelectedGridItemBar(run)}
      </div>
    </div>` : '';

  const lowJunkCnt = (run.bagGrid?.items || []).filter(it => it.lootKind === 'treasure' && (it.rarity === 'common' || it.rarity === 'uncommon')).length;
  const alchemyBarHtml = `
    <div class="sg-alchemy-bar">
      <span style="font-weight:900;color:#7dd3fc;">⚗️ 战地炼金 <span style="color:#94a3b8;font-weight:700;">(耗2白/绿杂物 · 现有${lowJunkCnt})</span></span>
      <span style="display:inline-flex;gap:4px;flex-wrap:wrap;">
        <button type="button" class="sg-btn emerald xs" data-sg-alchemy="heal" ${lowJunkCnt < 2 ? 'disabled' : ''}>搓圣水</button>
        <button type="button" class="sg-btn ice xs" data-sg-alchemy="cloth" ${lowJunkCnt < 2 ? 'disabled' : ''}>搓补衣</button>
        <button type="button" class="sg-btn primary xs" data-sg-alchemy="calm_erosion" ${lowJunkCnt < 2 ? 'disabled' : ''}>降22%侵蚀</button>
      </span>
    </div>`;

  const bagDrawerHtml = run.showBagDrawer ? `
    <div class="sg-modal-mask" data-sg-toggle-bag="1">
      <div class="sg-modal wide">
        <div class="sg-card-head">
          <span class="sg-card-title">${svgIcon('backpack')} 空间背包与安全箱管理（相邻高阶宝物触发 ✨星位共鸣！）</span>
          <button type="button" class="sg-btn sm" data-sg-toggle-bag="1">关闭</button>
        </div>
        <div class="sg-loot-dual">
          ${renderDeltaGridHtml(run.safeBoxGrid, 'safe', `${svgIcon('safebox')} 虚空安全箱 (${run.safeBoxGrid.cols}×${run.safeBoxGrid.rows})`, { isSafe: true, cellPx: 44, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="safe">${svgIcon('sort')} 智能整理</button>` })}
          ${renderDeltaGridHtml(run.bagGrid, 'bag', `${svgIcon('backpack')} 探索行囊 (${run.bagGrid.cols}×${run.bagGrid.rows})`, { cellPx: 40, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="bag">${svgIcon('sort')} 智能整理</button>` })}
        </div>
        <div style="margin-top:6px;">${alchemyBarHtml}</div>
        ${renderSelectedGridItemBar(run)}
      </div>
    </div>` : '';

  let eventModalHtml = '';
  if (run.eventModal) {
    const ev = run.eventModal;
    const pfNow = getProfileDataFromMvu();
    if (ev.kind === 'vault') {
      const lp = ev.lockpick;
      eventModalHtml = `
        <div class="sg-modal-mask"><div class="sg-modal">
          <div class="sg-card-title" style="font-size:14px;color:#fde047;margin-bottom:6px;">${svgIcon('key')} 发现上锁的【秘境金库】！</div>
          ${lp?.active ? `
            <div class="sg-lockpick-box">
              <div style="font-size:10.5px;color:#fef08a;font-weight:900;text-align:center;">🎯 3 秒神符转盘撬锁：趁金色指针滑进绿色灵脉区瞬间点「定印」！</div>
              <div class="sg-lockpick-track">
                <div class="sg-lockpick-zone" style="left:${lp.zoneStart}%;width:${lp.zoneWidth}%;"></div>
                <div id="sg-lp-cursor" class="sg-lockpick-cursor" style="left:${lp.pos}%;"></div>
              </div>
              <button type="button" class="sg-btn gold full" style="padding:10px;font-size:12.5px;" data-sg-ev="lockpick_stop">⚡ 立即定印破译！！</button>
            </div>` : `
            <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
              金库封存着高阶大金/大红与实战装备！当前持有：红卡 <strong>${sd.keycards?.red_card || 0}次</strong> · 蓝卡 <strong>${sd.keycards?.blue_card || 0}次</strong> · 古钥 <strong>${run.keys || 0}把</strong>。
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${(sd.keycards?.red_card || 0) > 0 ? `<button type="button" class="sg-btn primary full" data-sg-ev="red_card">🔴 刷【雪渊金库红卡】直开顶级贵宾保险箱（余${sd.keycards.red_card}次）</button>` : ''}
              ${(sd.keycards?.blue_card || 0) > 0 ? `<button type="button" class="sg-btn ice full" data-sg-ev="blue_card">🔵 刷【绯殿贵宾蓝卡】无损开高爆金库（余${sd.keycards.blue_card}次）</button>` : ''}
              <button type="button" class="sg-btn gold full" data-sg-ev="key" ${(run.keys || 0) <= 0 ? 'disabled' : ''}>${svgIcon('key')} 用朱红古钥无损开启（余${run.keys || 0}把）</button>
              <button type="button" class="sg-btn emerald full" data-sg-ev="lockpick">🎯 神符转盘白嫖撬锁（对准绿区无损开箱 / 失手触发精英警报！）</button>
              <button type="button" class="sg-btn full" data-sg-ev="force">${svgIcon('swords')} 强行破门抢宝（侵蚀+18% 且触发精英守卫战）</button>
              <button type="button" class="sg-btn full" data-sg-ev="leave">先留着，稍后再来</button>
            </div>`}
        </div></div>`;
    } else if (ev.kind === 'merchant') {
      eventModalHtml = `
        <div class="sg-modal-mask"><div class="sg-modal wide">
          <div class="sg-card-head">
            <span class="sg-card-title" style="font-size:13.5px;color:#6ee7b7;">${svgIcon('shop')} ${esc(ev.title)} ${ev.aiGenerated ? '<span style="font-size:9px;color:#38bdf8;">[副API铸造]</span>' : ''}</span>
            <div style="display:flex;gap:5px;align-items:center;">
              <span class="sg-badge cyan">${svgIcon('gem')} 灵晶 ${run.crystals || 0}</span>
              <span class="sg-badge">${svgIcon('token')} ✦${pfNow.tokens}</span>
              <button type="button" class="sg-btn primary xs" data-sg-merchant-api="1" ${sgUi.stsApiLoading ? 'disabled' : ''}>${svgIcon('sparkle')} ${sgUi.stsApiLoading ? '铸造中...' : '副API换奇货'}</button>
              <button type="button" class="sg-btn xs" data-sg-merchant-selljunk="1">卖杂物换灵晶</button>
              <button type="button" class="sg-btn sm" data-sg-merchant-close="1">离开</button>
            </div>
          </div>
          <div style="font-size:9.8px;color:#cbd5e1;margin-bottom:7px;">${esc(ev.sub || '')}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;">
            ${(ev.offers || []).map(off => `
              <div class="sg-card ${off.kind === 'relic' ? 'sg-r-gold-small' : off.kind === 'skill' ? 'sg-r-epic' : off.kind === 'equip' ? 'sg-r-rare' : ''}" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:6px;">
                <div>
                  <div style="font-size:11px;font-weight:900;color:#f8fafc;">${esc(off.name)} ${off.aiGen ? '<span style="font-size:8.5px;color:#38bdf8;">[AI]</span>' : ''}</div>
                  <div style="font-size:9.2px;color:#cbd5e1;line-height:1.4;margin-top:2px;">${esc(off.desc)}</div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                  <button type="button" class="sg-btn ice xs" data-sg-merchant-buy="${esc(off.id)}:crystals" ${(run.crystals || 0) < off.priceCrystals ? 'disabled' : ''}>${svgIcon('gem')} ${off.priceCrystals} 灵晶</button>
                  <button type="button" class="sg-btn gold xs" data-sg-merchant-buy="${esc(off.id)}:tokens" ${pfNow.tokens < off.priceTokens ? 'disabled' : ''}>✦${off.priceTokens} 代币</button>
                </div>
              </div>`).join('') || '<div style="font-size:11px;color:#94a3b8;padding:14px;">货架已被你一扫而空啦！</div>'}
          </div>
        </div></div>`;
    } else if (ev.kind === 'encounter') {
      eventModalHtml = `
        <div class="sg-modal-mask"><div class="sg-modal">
          <div class="sg-card-head">
            <span class="sg-card-title" style="font-size:14px;color:#a5b4fc;">${svgIcon('sparkle')} 奇遇 · ${esc(ev.title)} ${ev.aiGenerated ? '<span style="font-size:9px;color:#38bdf8;">[副API]</span>' : ''}</span>
            <button type="button" class="sg-btn ice xs" data-sg-enc-api="1" ${sgUi.stsApiLoading ? 'disabled' : ''}>${svgIcon('refresh')} ${sgUi.stsApiLoading ? '推演中...' : '副API换奇遇'}</button>
          </div>
          <div style="font-size:10.5px;color:#e2e8f0;line-height:1.58;margin-bottom:10px;padding:8px 9px;border-radius:9px;background:rgba(15,23,42,0.72);border:1px solid rgba(129,140,248,0.3);">${esc(ev.story)}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${(ev.choices || []).map((ch, idx) => `
              <button type="button" class="sg-sts-choice ${esc(ch.tone || '')}" data-sg-enc-choice="${idx}" ${(ch.costCrystals || 0) > (run.crystals || 0) ? 'disabled' : ''}>
                <div class="sg-sts-head">
                  <span>${esc(ch.label)}</span>
                  <span class="sg-sts-tag">${esc(ch.tag)}${ch.costCrystals ? ` · 耗${ch.costCrystals}灵晶` : ''}</span>
                </div>
                <div class="sg-sts-desc">${esc(ch.desc)}</div>
              </button>`).join('')}
          </div>
        </div></div>`;
    } else if (ev.kind === 'campfire') {
      eventModalHtml = `
        <div class="sg-modal-mask"><div class="sg-modal">
          <div class="sg-card-head">
            <span class="sg-card-title" style="font-size:14px;color:#fdba74;">${svgIcon('flame')} 灵锻雪火营地</span>
            ${ev.step === 'forge' ? `<button type="button" class="sg-btn xs" data-sg-camp-act="back_main">返回</button>` : ''}
          </div>
          ${ev.step === 'forge' ? `
            <div style="font-size:10px;color:#cbd5e1;margin-bottom:8px;">选择任意一位女伴的 1 项技能进行灵火淬炼（本局威力永久 +30%）：</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              ${run.team.map((tm, mIdx) => tm.skills.map((sk, sIdx) => `
                <button type="button" class="sg-sts-choice bless" data-sg-camp-upg="${mIdx}:${sIdx}">
                  <div class="sg-sts-head">
                    <span>${esc(tm.name)} · 「${esc(sk.name)}」</span>
                    <span class="sg-sts-tag">威力 ${sk.power} → ${Math.round((Number(sk.power) || 35) * 1.3)}</span>
                  </div>
                  <div class="sg-sts-desc">${esc(sk.desc || '')}</div>
                </button>`).join('')).join('')}
            </div>` : `
            <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">暖橙色灵火在风雪中静静燃烧，让疲惫的女伴们暂时卸下戒备——挑选一项营地整备：</div>
            <div style="display:flex;flex-direction:column;gap:7px;">
              <button type="button" class="sg-sts-choice bless" data-sg-camp-act="rest">
                <div class="sg-sts-head"><span>${svgIcon('spring')} 围炉休整</span><span class="sg-sts-tag">体/衣 +45% · 快感 -45</span></div>
                <div class="sg-sts-desc">全队恢复 45% 体力与战斗装完整度，大幅平复燥热快感。</div>
              </button>
              <button type="button" class="sg-sts-choice" data-sg-camp-act="open_forge">
                <div class="sg-sts-head"><span>${svgIcon('swords')} 灵光淬技（锻造升级）</span><span class="sg-sts-tag">自选技能 +30% 威力</span></div>
                <div class="sg-sts-desc">任选一位女伴的一项技能永久强化本次出征威力 +30%！</div>
              </button>
              <button type="button" class="sg-sts-choice risk" data-sg-camp-act="meditate">
                <div class="sg-sts-head"><span>${svgIcon('sparkle')} 雪契冥想</span><span class="sg-sts-tag">随机遗物 + 奥义满槽</span></div>
                <div class="sg-sts-desc">领悟 1 件强力【局内祝福遗物】且合体奥义蓄满 100%（深渊侵蚀 +10%）。</div>
              </button>
            </div>`}
        </div></div>`;
    } else {
      const gambleHint = map.floor >= 3 ? '48% 必出大金/小红/3×3大红 / 52% 精英伏击！' : '48% 必出紫/小金/大金 / 52% 精英伏击！';
      eventModalHtml = `
        <div class="sg-modal-mask"><div class="sg-modal">
          <div class="sg-card-title" style="font-size:14px;color:#d8b4fe;margin-bottom:6px;">${svgIcon('altar')} 【绯雪秘境祭坛】三选一奇遇</div>
          <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">古老雪石祭坛泛着妖异粉蓝微光，向你发出高风险高回报的交易诱惑：</div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            <button type="button" class="sg-btn primary full" data-sg-ev="gamble_mythic">赌命觉醒宝箱（${gambleHint}）</button>
            <button type="button" class="sg-btn ice full" data-sg-ev="sacrifice_cloth">献祭主战 28% 战衣（快感+22），必得本层高阶珍宝盒</button>
            <button type="button" class="sg-btn emerald full" data-sg-ev="bless_exp">献上 1 瓶冰雪圣水（余${sd.consumables.holy_water || 0}），全队巨额经验 + 奥义满槽</button>
            <button type="button" class="sg-btn full" data-sg-ev="leave">保持冷静，直接离开</button>
          </div>
        </div></div>`;
    }
  }

  const exitModalHtml = run.exitPrompt ? `
    <div class="sg-modal-mask">
      <div class="sg-modal">
        <div class="sg-card-title" style="font-size:14px;color:#fda4af;margin-bottom:6px;">${svgIcon('torii')} 第 ${map.floor} 层 · 朱红撤离鸟居</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          安全箱已装 <strong>${run.safeBoxGrid.items.length}</strong> 件、行囊已装 <strong>${run.bagGrid.items.length}</strong> 件、深渊侵蚀 <strong>${er}%</strong>。<br/>
          ${run.bossKilled ? '<span style="color:#fde047;font-weight:900;">🔔 终极镇守 Boss 已斩破！现在撤离全箱秘宝自动享 ×1.35 冲榜赏金！！</span>' : '若想继续摸金，可点下方「继续探索」，之后随时点 HUD 上的【回传撤离门】一键传回！'}
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          <button type="button" class="sg-btn emerald full" data-sg-exit-act="extract">${svgIcon('portal')} ${run.bossKilled ? '带着 ×1.35 冲榜赏金立刻撤离结算！' : '见好就收 · 立刻撤离并结算'}</button>
          ${map.floor === 4 && !run.bossKilled ? `<button type="button" class="sg-btn gold full" data-sg-exit-act="boss_exit">${svgIcon('bell')} 拉响绯红撤离铃 · 迎战终极守门Boss（胜则全箱估值 ×1.35 冲榜！）</button>` : ''}
          <button type="button" class="sg-btn ice full" data-sg-exit-act="save">${svgIcon('safebox')} 临时存档（退回营地随时续打）</button>
          ${map.floor < 4 ? `<button type="button" class="sg-btn primary full" data-sg-exit-act="next">${svgIcon('swords')} 深入第 ${map.floor + 1} 层继续冒险（爆率暴涨！）</button>` : '<div style="font-size:10px;color:#fde68a;text-align:center;">已抵达最深层【漆黑雪渊】！撤离后可将总收获上传全服雪渊榜！</div>'}
          <button type="button" class="sg-btn full" data-sg-exit-act="stay">暂不撤离 · 继续在本层大地图探索</button>
        </div>
      </div>
    </div>` : '';

  const sideBagHtml = isFs
    ? `
      ${renderDeltaGridHtml(run.safeBoxGrid, 'safe', `${svgIcon('safebox')} 虚空安全箱`, { isSafe: true, cellPx: 36, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="safe">整理</button>` })}
      ${renderDeltaGridHtml(run.bagGrid, 'bag', `${svgIcon('backpack')} 随身空间行囊`, { cellPx: 34, extraTopHtml: `<button type="button" class="sg-btn xs" data-sg-autopack="bag">整理</button>` })}
      ${alchemyBarHtml}
      ${renderSelectedGridItemBar(run)}`
    : '';

  const runContractsHtml = (sd.contracts?.length)
    ? `<div class="sg-contract-strip">${sd.contracts.map(c => {
        const allLoot = [...(run.safeBoxGrid?.items || []), ...(run.bagGrid?.items || [])];
        const done = (c.id === 'sex_win_2' && run.sexWins >= 2)
          || (c.id === 'damaged_elite' && (run.damagedEliteWins || 0) >= 1)
          || (c.id === 'bring_gold' && map.floor >= 3 && allLoot.some(x => x.rarity === 'gold_big' || isRedRarity(x.rarity)))
          || (c.id === 'baron_hunt' && (run.baronsKilled || 0) >= 1)
          || (c.id === 'craft_1' && (run.craftCount || 0) >= 1)
          || (c.id === 'f4_extract' && map.floor >= 4);
        return `<span class="sg-contract-pill ${done ? 'done' : ''}" title="${esc(c.desc)}">${done ? '✓ ' : '📜 '}${esc(c.title)}</span>`;
      }).join('')}</div>`
    : '';

  const relicsHtml = (run.relics && run.relics.length)
    ? `<div class="sg-relic-strip">${run.relics.map(r => `<span class="sg-relic-pill" title="${esc(r.desc)}">${svgIcon('sparkle')} ${esc(r.name)}</span>`).join('')}</div>`
    : '';

  // 未清理的高价值地标雷达（金库 / 雪市 / 灵锻雪火 / 祭坛），绝不迷路！
  const lmTypes = { vault: { lbl: '金库', cls: 'vault' }, merchant: { lbl: '雪市', cls: 'merchant' }, campfire: { lbl: '雪火', cls: 'campfire' }, altar: { lbl: '祭坛', cls: '' } };
  const landmarks = Object.values(map.cells || {})
    .filter(c => c && !c.cleared && lmTypes[c.type])
    .map(c => {
      const ldx = c.x - px, ldy = c.y - py;
      const dist = Math.abs(ldx) + Math.abs(ldy);
      const arr = dist === 0 ? '●' : (ldy < 0 && ldx > 0) ? '↗' : (ldy < 0 && ldx < 0) ? '↖' : (ldy > 0 && ldx > 0) ? '↘' : (ldy > 0 && ldx < 0) ? '↙' : ldy < 0 ? '↑' : ldy > 0 ? '↓' : ldx > 0 ? '→' : '←';
      return { type: c.type, dist, arr, meta: lmTypes[c.type] };
    })
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 4);
  const landmarkBarHtml = landmarks.length
    ? `<div class="sg-landmark-bar"><span style="color:#94a3b8;font-weight:800;">未探地标</span>${landmarks.map(l => `<span class="sg-lm-chip ${l.meta.cls}">${l.meta.lbl} ${l.arr}${l.dist}格</span>`).join('')}</div>`
    : '';

  return `
    <div class="sg-explore-layout">
      <div class="sg-explore-main">
        <div class="sg-map-hud">
          <span style="font-weight:900;display:inline-flex;align-items:center;gap:4px;">${svgIcon('torii')} 第${map.floor}层 · ${esc(map.themeName)}</span>
          ${exitRadar}
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="color:#7dd3fc;font-weight:800;" title="局内秘境灵晶（可在雪市行商买遗物/技能/装备）">${svgIcon('gem')} ${run.crystals || 0}</span>
            <span style="color:#fde68a;font-weight:800;" title="古钥 / 蓝卡 / 红卡">${svgIcon('key')} ${run.keys || 0}${(sd.keycards?.blue_card || sd.keycards?.red_card) ? ` · 🔵${sd.keycards.blue_card || 0} 🔴${sd.keycards.red_card || 0}` : ''}</span>
            <button type="button" class="sg-btn gold xs" data-sg-inspect="${esc(lead?.name || run.team[0]?.name || '')}">${svgIcon('shield')} 换装/换技</button>
            ${map.exitPos ? `<button type="button" class="sg-btn primary xs" data-sg-tp-exit="1">${svgIcon('portal')} 回传撤离门</button>` : ''}
            ${!isFs ? `<button type="button" class="sg-btn ice xs" data-sg-toggle-bag="1">${svgIcon('backpack')} 背包 (${run.bagGrid.items.length})</button>` : ''}
          </span>
        </div>

        <div class="sg-erosion-bar ${er >= 60 ? 'high' : ''}">
          <div style="display:flex;justify-content:space-between;font-size:9.2px;margin-bottom:3px;">
            <span style="font-weight:800;color:${er >= 60 ? '#fda4af' : '#bae6fd'};">${svgIcon('abyss')} ${erState}</span>
            <span style="font-weight:900;color:#fde68a;">侵蚀 ${er}% · 坐标 (${px},${py})</span>
          </div>
          <div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${er}%;"></div></div>
        </div>
        ${landmarkBarHtml}

        <div class="sg-inf-viewport" style="--sg-floor-bg:url('${esc(floorBgUrl)}');--sg-bg-x:${bgX}%;--sg-bg-y:${bgY}%;">
          <div class="sg-inf-grid ${map.lastDir ? `dir-${map.lastDir}` : ''}" data-mseq="${map.moveSeq}" style="grid-template-columns:repeat(${viewCols}, 1fr);">
            ${cellsHtml}
          </div>
        </div>
      </div>

      <div class="sg-explore-side">
        <div style="display:grid;grid-template-columns:repeat(${run.team.length}, 1fr);gap:5px;">
          ${teamMini}
        </div>
        ${runContractsHtml}
        ${relicsHtml}
        ${sideBagHtml}
        <div class="sg-log-box" style="flex:1;max-height:${isFs ? '110px' : '90px'};">
          ${run.log.slice(0, 8).map(l => `<div class="sg-log-line">${esc(l)}</div>`).join('')}
        </div>
      </div>
    </div>
    ${lootModalHtml}
    ${bagDrawerHtml}
    ${eventModalHtml}
    ${exitModalHtml}`;
}

function renderBattleView(sd) {
  const run = sd.activeRun;
  const b = run.battle;
  const e = b.enemy;
  const m = run.team[run.activeIdx];
  const vis = getCharVisualState(m);
  const spriteUrl = getBattleSpriteUrl(m.name, vis);
  const avaUrl = state.avatars?.[m.name] || DEFAULT_AVATARS[m.name] || '';
  const stageBgUrl = `${GH_REPO_BASE}assets/battle/bg/${b.isElite ? 'battle_elite' : 'battle_normal'}.webp`;
  const enemyImgUrl = `${GH_REPO_BASE}assets/battle/enemies/${e.img}.webp`;

  const clothText = m.cloth <= 0 ? '全裸爆衣' : m.cloth < 45 ? '战损半破' : m.cloth < 80 ? '微损' : '完好';
  const enemyHpPct = Math.round((e.hp / Math.max(1, e.maxHp)) * 100);
  const enemyPlPct = Math.round((e.pleasure / Math.max(1, e.maxPleasure)) * 100);
  const heroHpPct = Math.round((m.hp / Math.max(1, m.maxHp)) * 100);
  const ultPct = Math.min(100, Number(run.ultGauge) || 0);
  const ultReady = ultPct >= 100;

  // VFX 电影级矢量特效叠加层（新月剑气 / 利爪撕裂 / 绯红欲波 / 圣愈雪阵）
  let vfxHtml = '';
  if (b.vfx) {
    const v = b.vfx;
    if (v.cutIn) vfxHtml += `<div class="sg-cutin-bar ${esc(v.cutInCls || '')}" data-seq="${v.seq}">${esc(v.cutIn)}</div>`;
    if (v.kind === 'slash') {
      vfxHtml += `<div class="sg-vfx-slash ${v.onHero ? 'on-hero' : ''}" data-seq="${v.seq}">${v.onHero ? SG_SVG.enemySlash : SG_SVG.slashArc}</div>`;
    }
    if (v.kind === 'ring' || v.kind === 'heal') {
      vfxHtml += `<div class="sg-vfx-ring-svg ${v.kind === 'heal' ? 'heal' : v.onHero ? 'on-hero' : ''}" data-seq="${v.seq}">${v.kind === 'heal' ? SG_SVG.healAura : SG_SVG.pleasureBurst}</div>`;
    }
    if (v.dmgText) vfxHtml += `<div class="sg-dmg-float ${esc(v.dmgCls || '')}" data-seq="${v.seq}">${esc(v.dmgText)}</div>`;
  }

  // 胜负终结过场浮层（绝不突然消失！）
  let overlayHtml = '';
  if (b.victoryState) {
    const vs = b.victoryState;
    overlayHtml = `
      <div class="sg-victory-overlay">
        <div class="sg-vic-head">
          <span class="sg-vic-ico ${vs.winType === 'pleasure' ? 'pink' : 'ice'}">${svgIcon(vs.winType === 'pleasure' ? 'heart' : 'swords', 'lg')}</span>
          <span class="sg-vic-title">${vs.winType === 'pleasure' ? '性斗反榨 · 彻底制胜！' : '退治大捷 · 斩破魔影！'}</span>
        </div>
        <div style="font-size:11px;color:#e2e8f0;max-width:88%;line-height:1.5;">
          击溃【${esc(e.name)}】 · 全队经验 <strong style="color:#7dd3fc;">+${vs.baseExp} EXP</strong>${vs.crystalGain ? ` · 秘境灵晶 <strong style="color:#6ee7b7;">+${vs.crystalGain}</strong>` : ''}
          ${vs.lvUps.length ? `<br/><span style="color:#fde68a;font-weight:800;">升级：${esc(vs.lvUps.join(' / '))}</span>` : ''}
          ${vs.keyDrop ? `<br/><span style="color:#fde047;font-weight:800;">拾获【朱红古钥】×1（可无损开启秘境金库！）</span>` : ''}
        </div>
        <button type="button" class="sg-btn gold" style="padding:9px 20px;font-size:12px;" data-sg-vic-loot="1">
          ${svgIcon('chest')} 开启战利品箱（逐格搜索摸宝）→
        </button>
      </div>`;
  } else if (b.defeatState) {
    overlayHtml = `
      <div class="sg-victory-overlay">
        <div class="sg-vic-title" style="background:linear-gradient(90deg,#fda4af,#f43f5e);-webkit-background-clip:text;">
          ${sd.pureLoveGuard ? '双子圣水结界 · 紧急护回' : '全队力竭失神 · 强制弹出禁门'}
        </div>
        <div style="font-size:11px;color:#fecdd3;max-width:86%;line-height:1.5;">${esc(b.defeatState.msg)}</div>
        <button type="button" class="sg-btn primary" style="padding:9px 20px;" data-sg-defeat-done="1">查看本趟安全箱保底结算 →</button>
      </div>`;
  }

  let subPanelHtml = '';
  if (sgUi.battleSubMenu === 'switch') {
    subPanelHtml = `
      <div class="sg-modal-mask" data-sg-bsub="">
        <div class="sg-modal">
          <div class="sg-card-head"><span class="sg-card-title">${svgIcon('swap')} 战术换人（后排回稳 · 奥义+15%）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${run.team.map((t, idx) => `
              <button type="button" class="sg-btn full" data-sg-switch="${idx}" ${idx === run.activeIdx || t.out ? 'disabled' : ''} style="justify-content:space-between;">
                <span>${esc(t.name)} (Lv.${t.lv}) ${idx === run.activeIdx ? '[主战]' : t.out ? '[退场]' : ''}</span>
                <span style="font-size:9.5px;color:#7dd3fc;">体${t.hp}/${t.maxHp} · 快${t.pleasure}% · 衣${t.cloth}%</span>
              </button>`).join('')}
          </div>
        </div>
      </div>`;
  } else if (sgUi.battleSubMenu === 'cmd') {
    subPanelHtml = `
      <div class="sg-modal-mask" data-sg-bsub="">
        <div class="sg-modal">
          <div class="sg-card-head"><span class="sg-card-title">${svgIcon('command')} 小手机场外催眠指挥（不耗回合）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button type="button" class="sg-btn ice full" data-sg-cmd="calm" ${(run.cmdCharges.calm || 0) <= 0 ? 'disabled' : ''}>精神镇静暗示（快感 -44 & 解失神 · 余${run.cmdCharges.calm || 0}）</button>
            <button type="button" class="sg-btn primary full" data-sg-cmd="overdrive" ${(run.cmdCharges.overdrive || 0) <= 0 ? 'disabled' : ''}>敏感超频指令（2回合反榨+45% · 余${run.cmdCharges.overdrive || 0}）</button>
            <button type="button" class="sg-btn full" data-sg-cmd="smoke" ${(run.cmdCharges.smoke || 0) <= 0 ? 'disabled' : ''}>雪雾脱战烟幕（100% 脱离本战 · 余${run.cmdCharges.smoke || 0}）</button>
          </div>
        </div>
      </div>`;
  } else if (sgUi.battleSubMenu === 'item') {
    subPanelHtml = `
      <div class="sg-modal-mask" data-sg-bsub="">
        <div class="sg-modal">
          <div class="sg-card-head"><span class="sg-card-title">${svgIcon('spring')} 战地补给（不耗回合）</span><button type="button" class="sg-btn sm" data-sg-bsub="">取消</button></div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${CONSUMABLE_CATALOG.map(c => `
              <button type="button" class="sg-btn full" data-sg-item="${esc(c.id)}" ${(sd.consumables[c.id] || 0) <= 0 ? 'disabled' : ''} style="justify-content:space-between;">
                <span style="display:inline-flex;align-items:center;gap:6px;">${renderItemIconHtml(c.iconKey, 'spring', 'sm')}<span>${esc(c.name)}</span></span>
                <span style="color:#7dd3fc;">余 ${sd.consumables[c.id] || 0}</span>
              </button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="sg-battle-root">
      <div class="sg-stage-shell ${esc(b.camClass || '')}" data-fx="${b.fxSeq}" style="--sg-battle-bg:url('${esc(stageBgUrl)}');">
        <div class="sg-stage-top">
          <span class="sg-badge cyan">第 ${b.turn} 回合 · ${b.isElite ? '精英强敌战' : '秘境遭遇战'}</span>
          <span class="sg-intent-pill ${e.intent?.danger ? 'danger' : ''}">${svgIcon('abyss')} 敌方意图：${esc(e.intent?.label || '准备行动')}</span>
        </div>

        <div class="sg-duel-arena">
          <div class="sg-fighter-side">
            <div class="sg-status-badges">
              <span class="sg-badge cyan">${esc(m.name)} · Lv.${m.lv}</span>
              <span class="sg-badge ${m.cloth < 45 ? 'red' : ''}">衣着：${clothText}</span>
              <span class="sg-badge">暴${Math.min(95, (Number(m.critRate) || 10) + (Number(run.buffs?.critRate) || 0) + (m.critBuffTurns > 0 ? 35 : 0))}% · 闪${Math.min(78, (Number(m.dodgeRate) || 8) + (Number(run.buffs?.dodgeRate) || 0) + (m.evasionTurns > 0 ? 40 : 0) + (m.counterTurns > 0 ? 25 : 0))}%</span>
              ${m.bound ? '<span class="sg-badge red">被拘束压制</span>' : ''}
              ${m.stunned ? '<span class="sg-badge pink">高潮失神</span>' : ''}
              ${m.shield > 0 ? `<span class="sg-badge cyan">护盾 ${m.shield}</span>` : ''}
              ${m.counterTurns > 0 ? `<span class="sg-badge amber">见切反击 ${m.counterTurns}回</span>` : ''}
              ${m.evasionTurns > 0 ? `<span class="sg-badge purple">雪影闪避+40%</span>` : ''}
              ${m.critBuffTurns > 0 ? `<span class="sg-badge amber">心眼暴击+35%</span>` : ''}
              ${m.regenTurns > 0 ? `<span class="sg-badge green">雪露再生 ${m.regenTurns}回</span>` : ''}
              ${b.overdriveTurns > 0 ? '<span class="sg-badge pink">反榨超频 +45%</span>' : ''}
              ${(run.synergies?.length || 0) > 0 ? `<span class="sg-badge pink">${esc(run.synergies[0].name)}</span>` : ''}
              ${(run.relics?.length || 0) > 0 ? `<span class="sg-badge" style="border-color:rgba(251,191,36,0.65);color:#fde68a;">遗物 ×${run.relics.length}</span>` : ''}
            </div>
            <div class="sg-ground-shadow"></div>
            ${spriteUrl
              ? `<img class="sg-hero-sprite state-${vis} ${esc(b.heroAnim || '')}" src="${esc(spriteUrl)}" alt="${esc(m.name)}" />`
              : `<img src="${esc(avaUrl)}" style="width:128px;height:128px;border-radius:16px;border:2px solid #7dd3fc;" />`}
          </div>

          <div class="sg-fighter-side">
            <div class="sg-enemy-actor">
              <div class="sg-enemy-plate">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:3px;">
                  <span style="font-size:10.5px;font-weight:900;color:#fecdd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(e.name)}</span>
                  <span class="sg-weak-tag ${e.weakness === 'pleasure' ? 'sex' : ''}">${e.weakness === 'pleasure' ? '弱:反榨×1.35' : '弱:正攻×1.35'}</span>
                </div>
                <div class="sg-bars">
                  <div class="sg-bar-row"><span class="sg-bar-lbl">敌体</span><div class="sg-bar-track"><div class="sg-bar-fill enemy-hp" style="width:${enemyHpPct}%;"></div></div><span class="sg-bar-val">${e.hp}/${e.maxHp}</span></div>
                  <div class="sg-bar-row"><span class="sg-bar-lbl" style="color:#f472b6;">敌欲</span><div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${enemyPlPct}%;"></div></div><span class="sg-bar-val" style="color:#fbcfe8;">${e.pleasure}/${e.maxPleasure}</span></div>
                </div>
                ${(e.bleed > 0 || e.burnTurns > 0 || e.defBreakTurns > 0 || e.weakenTurns > 0 || e.arousedTurns > 0 || e.stunned) ? `
                  <div class="sg-enemy-debuffs">
                    ${e.bleed > 0 ? `<span class="sg-badge red">流血×${e.bleed}</span>` : ''}
                    ${e.burnTurns > 0 ? `<span class="sg-badge pink">绯焰催情 ${e.burnTurns}回</span>` : ''}
                    ${e.defBreakTurns > 0 ? `<span class="sg-badge amber">破甲×1.35 (${e.defBreakTurns}回)</span>` : ''}
                    ${e.weakenTurns > 0 ? `<span class="sg-badge purple">虚弱-35% (${e.weakenTurns}回)</span>` : ''}
                    ${e.arousedTurns > 0 ? `<span class="sg-badge pink">发情易伤 ${e.arousedTurns}回</span>` : ''}
                    ${e.stunned ? `<span class="sg-badge cyan">震慑僵直</span>` : ''}
                  </div>` : ''}
              </div>
              <div class="sg-enemy-stage-unit">
                <div class="sg-enemy-aura ${b.isElite ? 'elite' : ''}"></div>
                <div class="sg-enemy-magic-ring ${b.isElite ? 'elite' : ''}"></div>
                <div class="sg-enemy-body-wrap ${b.isElite ? 'elite' : ''} ${e.charging ? 'charging' : ''} ${esc(b.enemyAnim || '')}">
                  <img src="${esc(enemyImgUrl)}" alt="${esc(e.name)}" />
                </div>
              </div>
            </div>
            <div class="sg-ground-shadow"></div>
          </div>
        </div>

        <div class="sg-vfx-layer">${vfxHtml}</div>
        ${overlayHtml}
      </div>

      <div class="sg-battle-deck">
        <div class="sg-deck-stats">
          <div class="sg-bars">
            <div class="sg-bar-row"><span class="sg-bar-lbl" style="color:#6ee7b7;">体力</span><div class="sg-bar-track"><div class="sg-bar-fill hp" style="width:${heroHpPct}%;"></div></div><span class="sg-bar-val">${m.hp}/${m.maxHp}</span></div>
            <div class="sg-bar-row"><span class="sg-bar-lbl" style="color:#f472b6;">快感</span><div class="sg-bar-track"><div class="sg-bar-fill pleasure" style="width:${m.pleasure}%;"></div></div><span class="sg-bar-val" style="color:#fbcfe8;">${m.pleasure}%</span></div>
            <div class="sg-bar-row"><span class="sg-bar-lbl" style="color:#7dd3fc;">战衣</span><div class="sg-bar-track"><div class="sg-bar-fill cloth" style="width:${m.cloth}%;"></div></div><span class="sg-bar-val" style="color:#bae6fd;">${m.cloth}%</span></div>
          </div>
          <div class="sg-ult-box ${ultReady ? 'ready' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:9.5px;margin-bottom:3px;">
              <span style="font-weight:800;color:${ultReady ? '#fde047' : '#bae6fd'};">${svgIcon('token')} 雪契合体奥义</span>
              <span style="font-weight:900;">${ultPct}%</span>
            </div>
            ${ultReady ? `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                <button type="button" class="sg-btn ice xs" data-sg-ult="hp" ${b.animLock ? 'disabled' : ''}>雪华齐斩</button>
                <button type="button" class="sg-btn primary xs" data-sg-ult="pleasure" ${b.animLock ? 'disabled' : ''}>绯夜合榨</button>
              </div>` : `<div class="sg-bar-track"><div class="sg-bar-fill ult" style="width:${ultPct}%;"></div></div>`}
          </div>
          ${run.team.length > 1 ? `
            <div class="sg-bench-strip">
              ${run.team.map((t, idx) => idx === run.activeIdx ? '' : `
                <button type="button" class="sg-bench-chip" data-sg-switch="${idx}" ${t.out || b.animLock ? 'disabled' : ''} title="点击立刻切换上阵（后排每回合自动回血降快感）">
                  <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.name.length > 4 ? t.name.slice(-3) : t.name)}</span>
                  <span style="flex-shrink:0;color:${t.out ? '#64748b' : '#6ee7b7'};">${t.out ? '退场' : `体${Math.round((t.hp / Math.max(1, t.maxHp)) * 100)}%`}</span>
                </button>`).join('')}
            </div>` : ''}
        </div>

        <div class="sg-skill-grid">
          ${m.skills.map((sk, idx) => `
            <button type="button" class="sg-skill-btn kind-${esc(sk.kind || 'hp')}" data-sg-skill="${idx}" ${sk.curCd > 0 || b.animLock ? 'disabled' : ''}>
              ${renderItemIconHtml(resolveSkillIconKey(sk), 'scroll', 'sm')}
              <div style="flex:1;min-width:0;">
                <div class="sg-skill-top">
                  <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sk.name)}</span>
                  <span class="sg-skill-cd ${sk.curCd > 0 ? 'wait' : ''}">${sk.curCd > 0 ? `CD ${sk.curCd}` : (sk.cd ? `CD ${sk.cd}` : '普攻')}</span>
                </div>
                <div class="sg-skill-meta">${esc(sk.desc || `威力 ${sk.power}`)}</div>
              </div>
            </button>`).join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:5px;min-width:0;">
          <div class="sg-action-row">
            <button type="button" class="sg-btn sm" data-sg-bsub="switch" ${b.animLock ? 'disabled' : ''}>${svgIcon('swap')} 换人</button>
            <button type="button" class="sg-btn sm primary" data-sg-bsub="cmd" ${b.animLock ? 'disabled' : ''}>${svgIcon('command')} 指挥</button>
            <button type="button" class="sg-btn sm emerald" data-sg-bsub="item" ${b.animLock ? 'disabled' : ''}>${svgIcon('spring')} 补给</button>
            <button type="button" class="sg-btn sm" data-sg-flee="1" ${b.animLock ? 'disabled' : ''}>${svgIcon('flee')} 撤退</button>
          </div>
          <div class="sg-log-box">
            ${b.logs.slice(0, 6).map(l => `<div class="sg-log-line">${esc(l)}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>
    ${sgUi.skillTipIdx >= 0 && m.skills[sgUi.skillTipIdx] ? (() => {
      const tsk = m.skills[sgUi.skillTipIdx];
      return `<div class="sg-skill-tip-pop">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <strong style="font-size:11.5px;color:#f8fafc;">${esc(tsk.name)}</strong>
          <span class="sg-badge cyan">${esc(SKILL_EFFECT_LABELS[tsk.effect] || tsk.effect)} · 威力 ${tsk.power} · CD ${tsk.cd || 0}</span>
        </div>
        <div style="font-size:10px;color:#cbd5e1;line-height:1.48;">${esc(tsk.desc || '')}</div>
      </div>`;
    })() : ''}
    ${subPanelHtml}`;
}

function renderResultView(sd) {
  const res = sd.lastResult;
  const isWin = res.outcome === 'extract';
  const teamCards = res.teamSnap.map(t => {
    const sp = getBattleSpriteUrl(t.name, t.visual);
    const lvText = t.lv > 1
      ? `Lv.${t.lv} <span style="color:${isWin ? '#7dd3fc' : '#fb7185'};">→ Lv.1</span>`
      : 'Lv.1';
    return `
      <div class="sg-slot-card filled" style="cursor:default;">
        ${sp ? `<img class="sg-slot-sprite" src="${esc(sp)}" alt="${esc(t.name)}" />` : ''}
        <div style="font-size:10.5px;font-weight:800;">${esc(t.name)} · ${lvText}</div>
        <div style="font-size:9px;color:${t.cloth < 45 ? '#fda4af' : '#7dd3fc'};">衣着 ${t.cloth}% · 快感 ${t.pleasure}%</div>
      </div>`;
  }).join('');

  const gearsHtml = res.securedGears?.length
    ? `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(14,116,144,0.28);border:1px solid rgba(125,211,252,0.4);font-size:10px;color:#bae6fd;">
        成功带出实战装备/技能书（已收入营地装备库）：<strong>${esc(res.securedGears.map(g => g.name).join('、'))}</strong>
      </div>` : '';

  const recCount = res.battleRecords?.length || 0;
  const lvDropList = res.levelDrops?.some(d => d.fromLv > 1)
    ? `（${res.levelDrops.filter(d => d.fromLv > 1).map(d => `${esc(d.name)} Lv.${d.fromLv}→Lv.1`).join(' · ')}）`
    : '';
  const lvDropHtml = isWin
    ? `<div style="margin-top:5px;padding:5px 9px;border-radius:8px;background:rgba(14,116,144,0.28);border:1px solid rgba(125,211,252,0.42);font-size:9.8px;color:#bae6fd;text-align:left;">
        ❄️ <strong>秘境灵力回归：</strong>本趟撤离结束，出战女伴等级已统一重置回 <strong>Lv.1</strong>${lvDropList}（可回商店购升级卡备战下趟）。
      </div>`
    : `<div style="margin-top:5px;padding:6px 9px;border-radius:8px;background:rgba(159,18,57,0.34);border:1px solid rgba(251,113,133,0.55);font-size:10px;color:#fecdd3;text-align:left;line-height:1.5;">
        <div>⚠️ <strong>战败等级重置：</strong>参战女伴已全部回落至 <strong>Lv.1</strong>${lvDropList}！</div>
        ${res.insuranceSaved
          ? `<div style="color:#6ee7b7;font-weight:800;">🛡️ 【雪织全险保单】生效！已 100% 护住全队所有装备与习得技能，一件未丢！</div>`
          : (res.droppedGears?.length || res.droppedSkills?.length)
            ? `<div style="color:#fda4af;font-weight:800;">💔 <strong>战败随机掉落损失：</strong>${[
                ...(res.droppedGears || []).map(g => `${esc(g.charName)}遗落${esc(g.slotLabel)}【${esc(g.itemName)}】`),
                ...(res.droppedSkills || []).map(s => `${esc(s.charName)}忘却技能【${esc(s.skillName)}】`),
              ].join('；')}！</div>`
            : `<div style="color:#6ee7b7;font-weight:800;">🍀 <strong>万幸保住家当！</strong>女伴们死死护住了穿戴装备与秘技，本次战败未掉落任何装备或技能！</div>`}
      </div>`;

  const completedContractsHtml = res.completedContracts?.length
    ? `<div class="sg-card" style="border-color:rgba(52,211,153,0.68);background:linear-gradient(135deg,rgba(6,78,59,0.36),rgba(12,19,36,0.94));">
        <div class="sg-card-title" style="color:#6ee7b7;margin-bottom:4px;">${svgIcon('scroll')} 双子神社委托圆满交差（奖励已自动入账！）</div>
        ${res.completedContracts.map(c => `<div style="font-size:10px;color:#d1fae5;margin-top:2px;">✓ [${esc(c.giver)}] <strong>${esc(c.title)}</strong> → <span style="color:#fde68a;">${esc(c.rewardText)}</span></div>`).join('')}
      </div>` : '';
  const storyTipHtml = isWin
    ? `<strong>${svgIcon('scroll')} 完整战斗实录已记录（${recCount} 场交锋细节）：</strong>点下方「写入输入框」将自动填入逐场招式、破衣/拘束/反榨过程、大红出货与撤离余韵，让主 AI 细写全过程绝不跳戏！`
    : !res.pureLoveGuard
      ? `<strong>${svgIcon('abyss')} 硬核战败涩气专属实录已就绪：</strong>已自动剔除前面赢过的战斗，仅发送本场致命战败的拘束/碎衣全裸/情趣道具震动/高潮失神细节，让主 AI 把全部笔墨专心倾注在细腻涩气的战败拘束描写上！`
      : `<strong>${svgIcon('shield')} 纯爱战败紧急护回实录已就绪：</strong>已自动跳过前面赢过的战斗，仅发送本场致命危机与双子圣水结界零 NTR 护回的温情善后！`;
  const writeBtnLabel = isWin
    ? '写入完整战斗与撤离正文'
    : !res.pureLoveGuard ? '写入硬核战败专属正文' : '写入战败救援正文';

  // 第 4 层撤离专属：全服雪渊冲榜卡片
  const floor4RankHtml = isWin && res.floor >= 4
    ? `<div class="sg-card sg-r-gold-small" style="border-width:1.5px;">
        <div class="sg-card-head">
          <span class="sg-card-title" style="color:#fde047;">${svgIcon('trophy')} 第 4 层【漆黑雪渊】全服撤离冲榜</span>
          <span style="font-size:9.5px;color:#fef08a;font-weight:900;">
            ${res.bossKilled ? '🔔 Boss赏金 ×1.35 · ' : ''}${!res.pureLoveGuard ? '🔥 硬核猛男资格 · ' : ''}本趟总值 ✦${res.totalTokens.toLocaleString()}
          </span>
        </div>
        ${res.rankSubmitted ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10.5px;color:#6ee7b7;font-weight:800;">
            <span>✓ 已登榜！单局暴富榜第 #${res.submittedRanks?.wealth || '?'} 名${res.submittedRanks?.hardcore ? ` · 硬核猛男榜 #${res.submittedRanks.hardcore}` : ''}</span>
            <button type="button" class="sg-btn gold sm" data-sg-open-rank="1">${svgIcon('trophy')} 查看全服排名</button>
          </div>` : `
          <div style="display:flex;gap:6px;align-items:center;">
            <input id="sg-rank-nick-input" class="sg-rank-input" style="flex:1;" maxlength="14" placeholder="输入上榜昵称（如：雪夜战神）" value="${esc(sgUi.draftNick !== null ? sgUi.draftNick : (sd.rankCfg?.nickname || ''))}" />
            <button type="button" class="sg-btn gold sm" data-sg-rank-submit="1" ${sgUi.rankLoading ? 'disabled' : ''}>${sgUi.rankLoading ? '上传中...' : '上传冲榜'}</button>
            <button type="button" class="sg-btn sm" data-sg-open-rank="1">看榜</button>
          </div>`}
      </div>` : '';

  // 第 4 层战败异步轻联机彩蛋：将遗失物+遗言投入全服雪渊漂流池！
  const bestLost = (!isWin && res.floor >= 4 && res.lostLoot?.length)
    ? [...res.lostLoot].sort((a, b) => (b.tokenVal || 0) - (a.tokenVal || 0))[0]
    : null;
  const lostPackHtml = bestLost && !res.lostPackDropped
    ? `<div class="sg-card" style="border-color:rgba(167,139,250,0.45);">
        <div class="sg-card-head" style="margin-bottom:4px;">
          <span class="sg-card-title" style="color:#c4b5fd;">${svgIcon('chest')} 雪渊漂流彩蛋 · 遗落物留给有缘人</span>
          <span style="font-size:9px;color:#fde68a;">将投入「${esc(bestLost.name)}」</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="sg-lostpack-note-input" class="sg-rank-input" style="flex:1;" maxlength="48" placeholder="留一句临终吐槽（例：贪大红多走一格，兄弟帮我报仇！）" value="${esc(sgUi.draftLostNote || '')}" />
          <button type="button" class="sg-btn primary sm" data-sg-drop-lostpack="1">投入漂流池</button>
        </div>
      </div>` : '';

  return `
    <div class="sg-camp-hero" style="text-align:center;--sg-hero-bg:url('${esc(`${GH_REPO_BASE}assets/battle/bg/floor_${res.floor}.webp`)}');">
      <div style="font-size:17px;font-weight:900;color:${isWin ? '#6ee7b7' : '#fda4af'};margin-bottom:4px;">
        ${isWin ? (res.bossKilled ? '🔔 斩破终极 Boss · ×1.35 冲榜大撤离！' : '撤离成功 · 满载而归！') : (res.pureLoveGuard ? '双子圣水紧急护回（纯爱保护生效）' : '全队失神败退 · 强制弹出禁门')}
      </div>
      <div style="font-size:10.5px;color:#cbd5e1;">
        第 ${res.floor} 层【${esc(res.themeName)}】 · 探索 ${res.steps || 0} 步 · 激战 ${res.kills} 场（反榨胜 ${res.sexWins} 次）· 经验 +${res.expEarned}${res.riskValBonusPct ? ` · 高危词条+${res.riskValBonusPct}%` : ''}${res.shrineValPct ? ` · 供奉+${res.shrineValPct}%` : ''}${res.totalResonanceBonus ? ` · ✨星位共鸣+✦${res.totalResonanceBonus}` : ''}
      </div>
      ${res.lostCount > 0 ? `<div style="font-size:10px;color:#fda4af;margin-top:3px;">行囊遗失 ${res.lostCount} 件，虚空安全箱保底带回 ${res.securedLoot.length + (res.securedGears?.length || 0)} 件！</div>` : ''}
      ${lvDropHtml}
    </div>

    ${completedContractsHtml}
    ${floor4RankHtml}
    ${lostPackHtml}
    <div class="sg-party-slots">${teamCards}</div>

    <div class="sg-card highlight">
      <div class="sg-card-head">
        <span class="sg-card-title">${svgIcon('vault')} 本局带出秘宝（${res.securedLoot.length} 件）</span>
        <span style="font-size:10.5px;color:#fde68a;font-weight:900;">✦${res.totalTokens} / ¥${res.totalYen.toLocaleString()}</span>
      </div>
      ${res.securedLoot.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">${res.securedLoot.map(x => `<span class="sg-badge ${(RARITY_META[x.rarity] || RARITY_META.common).cls}">${esc(x.name)} ✦${x.tokenVal}</span>`).join('')}</div>`
        : '<div style="font-size:10px;color:#94a3b8;margin-bottom:6px;">本趟没有带出可出售秘宝。</div>'}
      ${res.securedIds?.length && !res.settledCurrency ? `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button type="button" class="sg-btn gold sm" data-sg-sell-run="tokens">结算本局为代币</button>
          <button type="button" class="sg-btn emerald sm" data-sg-sell-run="yen">折现本局为日元</button>
        </div>` : (res.settledCurrency ? '<div style="font-size:10px;color:#6ee7b7;font-weight:700;">✓ 本局秘宝已精准结算入账！</div>' : '')}
      ${gearsHtml}
    </div>

    <div class="sg-card" style="font-size:10px;color:#cbd5e1;line-height:1.45;">
      ${storyTipHtml}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
      <button type="button" class="sg-btn primary" data-sg-write-story="1" style="padding:10px 8px;">${svgIcon('scroll')} ${writeBtnLabel}</button>
      <button type="button" class="sg-btn ice" data-sg-skip-story="1" style="padding:10px 8px;">${svgIcon('swords')} 不生成正文 · 直接接着玩</button>
    </div>`;
}

function renderInspectModal(sd) {
  const name = sgUi.inspectChar;
  if (!name) return '';
  const r = ensureRosterEntry(name);
  const st = computeMemberStats(name);
  const spNormal = getBattleSpriteUrl(name, 'normal');

  const activeSetHtml = st.activeSets?.length
    ? `<div class="sg-set-strip">${st.activeSets.map(a => {
        const sm = EQUIP_SETS[a.id];
        return `<div class="sg-set-chip">${svgIcon('snow')} <strong>${sm.name} (${a.tier}件)</strong>：${a.tier >= 4 ? `${sm.b2} ｜ ${sm.b4}` : sm.b2}</div>`;
      }).join('')}</div>`
    : `<div style="font-size:9.3px;color:#94a3b8;margin-bottom:6px;">穿戴 2件/4件 同流派装备激活套装羁绊（霜雪清心 / 绯夜媚舞 / 斩魔退治 / 灵动挣脱 / 雪影幻步 / 绯樱暴斩）。</div>`;

  const pfNow = getProfileDataFromMvu();
  const inRunNow = Boolean(sd.activeRun && !sd.activeRun.battle);
  const runBagGears = [];
  const runBagSkills = [];
  if (inRunNow) {
    [['safe', sd.activeRun.safeBoxGrid, '安全箱'], ['bag', sd.activeRun.bagGrid, '行囊']].forEach(([z, g, zLbl]) => {
      (g?.items || []).forEach(it => {
        if (it.lootKind === 'gear') runBagGears.push({ zone: z, zLbl, item: it });
        else if (it.lootKind === 'skill_book') runBagSkills.push({ zone: z, zLbl, item: it });
      });
    });
  }
  const filteredRunGears = sgUi.inspectSlotFilter === 'all'
    ? runBagGears
    : runBagGears.filter(x => x.item.slot === sgUi.inspectSlotFilter);
  const filteredEquips = sgUi.inspectSlotFilter === 'all'
    ? sd.ownedEquips
    : sd.ownedEquips.filter(eq => eq.slot === sgUi.inspectSlotFilter);
  const lowCount = sd.ownedEquips.filter(eq => ['common', 'uncommon', 'rare'].includes(eq.rarity || 'common') && !(Number(eq.enhLv) > 0)).length;

  const runBagGearsHtml = (inRunNow && filteredRunGears.length)
    ? `<div class="sg-sec-label" style="color:#fde047;">${svgIcon('chest')} 本趟行囊/安全箱摸到的新装备 (${filteredRunGears.length})</div>
       ${filteredRunGears.map(({ zone, zLbl, item: eq }) => {
         const rm = RARITY_META[eq.rarity] || RARITY_META.common;
         const slotMeta = EQUIP_SLOT_MAP[eq.slot] || EQUIP_SLOTS[0];
         const sm = eq.setId ? EQUIP_SETS[eq.setId] : null;
         return `
           <div class="sg-card ${rm.cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-width:1.5px;">
             <div style="display:flex;align-items:center;gap:7px;min-width:0;">
               ${renderItemIconHtml(resolveEquipIconKey(eq), slotMeta.svg, 'sm')}
               <div style="font-size:10px;min-width:0;">
                 <div style="font-weight:900;">${esc(eq.name)} <span style="color:#fde047;">[${zLbl}新获 · ${slotMeta.label}${sm ? `·${sm.name}` : ''}]</span></div>
                 <div style="color:#cbd5e1;">${esc(eq.desc)}</div>
               </div>
             </div>
             <button type="button" class="sg-btn gold sm" data-sg-run-equip="${zone}:${esc(eq.id)}">现场穿戴</button>
           </div>`;
       }).join('')}` : '';

  const runBagSkillsHtml = (inRunNow && runBagSkills.length)
    ? `<div class="sg-sec-label" style="color:#fde047;">${svgIcon('chest')} 本趟行囊/安全箱摸到的新技能书 (${runBagSkills.length})</div>
       ${runBagSkills.map(({ zone, zLbl, item: sk }) => `
         <div class="sg-card ${(RARITY_META[sk.rarity] || RARITY_META.common).cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border-width:1.5px;">
           <div style="display:flex;align-items:center;gap:7px;min-width:0;">
             ${renderItemIconHtml(resolveSkillIconKey(sk), 'scroll', 'sm')}
             <div style="font-size:10px;min-width:0;">
               <div style="font-weight:900;">${esc(sk.name)} <span style="color:#fde047;">[${zLbl}新获 · 威力${sk.power}/CD${sk.cd}]</span></div>
               <div style="color:#cbd5e1;">${esc(sk.desc)}</div>
             </div>
           </div>
           <button type="button" class="sg-btn gold sm" data-sg-run-learn="${zone}:${esc(sk.id)}" ${r.skills.length >= 4 ? 'disabled' : ''}>${r.skills.length >= 4 ? '先卸旧技' : '现场学习'}</button>
         </div>`).join('')}` : '';

  const tabBody = sgUi.inspectTab === 'equips'
    ? `
      <div class="sg-sec-label">${svgIcon('shield')} 6 格完整配装（支持 +1~+5 淬火强化，每级基础属性 +15%${inRunNow ? ' · 探索中实时生效！' : ''}）</div>
      ${activeSetHtml}
      <div class="sg-eq-grid6">
        ${EQUIP_SLOTS.map(s => {
          const eq = r.equips[s.key];
          const rm = eq ? (RARITY_META[eq.rarity] || RARITY_META.common) : null;
          const sm = eq?.setId ? EQUIP_SETS[eq.setId] : null;
          const enhLv = Math.max(0, Number(eq?.enhLv) || 0);
          const enhCost = eq ? getEquipEnhanceCost(eq) : 0;
          return `
            <div class="sg-eq-cell ${eq ? rm.cls : 'empty'}">
              <div class="sg-eq-cell-top">
                <span class="sg-eq-slot-lbl">${svgIcon(s.svg)} ${s.label}</span>
                ${eq ? `<span style="display:inline-flex;gap:3px;">
                  ${enhLv < 5 ? `<button type="button" class="sg-eq-enh" data-sg-enhance-slot="${s.key}" ${pfNow.tokens < enhCost ? 'disabled' : ''}>+${enhLv + 1} ✦${enhCost}</button>` : '<span style="font-size:8px;color:#fde047;font-weight:900;">MAX+5</span>'}
                  <button type="button" class="sg-eq-unbtn" data-sg-unequip="${s.key}">卸下</button>
                </span>` : ''}
              </div>
              ${eq ? `
                <div class="sg-eq-cell-body">
                  ${renderItemIconHtml(resolveEquipIconKey(eq), s.svg, 'sm')}
                  <div style="min-width:0;flex:1;">
                    <div class="sg-eq-name">${esc(eq.name)}${enhLv > 0 ? ` <span style="color:#fde047;">+${enhLv}</span>` : ''}</div>
                    <div class="sg-eq-meta">${sm ? sm.name : rm.label}</div>
                  </div>
                </div>` : `<div class="sg-eq-empty">${esc(s.hint)}</div>`}
            </div>`;
        }).join('')}
      </div>
      <div class="sg-filter-bar" style="margin-top:8px;">
        <button type="button" class="sg-filter-chip ${sgUi.inspectSlotFilter === 'all' ? 'active' : ''}" data-sg-eq-filter="all">全部</button>
        ${EQUIP_SLOTS.map(s => `<button type="button" class="sg-filter-chip ${sgUi.inspectSlotFilter === s.key ? 'active' : ''}" data-sg-eq-filter="${s.key}">${s.label}</button>`).join('')}
      </div>
      ${runBagGearsHtml}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin:6px 0 4px;">
        <span class="sg-sec-label" style="margin:0;">${svgIcon('backpack')} ${inRunNow ? '随身储备装备库' : '营地装备库'} (${filteredEquips.length}/${sd.ownedEquips.length})</span>
        ${lowCount > 0 ? `<button type="button" class="sg-btn gold xs" data-sg-batch-dismantle="1">${svgIcon('trash')} 一键分解白绿蓝 (${lowCount}件)</button>` : ''}
      </div>
      ${filteredEquips.length ? filteredEquips.map(eq => {
        const rm = RARITY_META[eq.rarity] || RARITY_META.common;
        const slotMeta = EQUIP_SLOT_MAP[eq.slot] || EQUIP_SLOTS[0];
        const sm = eq.setId ? EQUIP_SETS[eq.setId] : null;
        const enhLv = Math.max(0, Number(eq.enhLv) || 0);
        const disVal = getEquipDismantleVal(eq);
        return `
          <div class="sg-card ${rm.cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
            <div style="display:flex;align-items:center;gap:7px;min-width:0;">
              ${renderItemIconHtml(resolveEquipIconKey(eq), slotMeta.svg, 'sm')}
              <div style="font-size:10px;min-width:0;">
                <div style="font-weight:800;">${esc(eq.name)}${enhLv > 0 ? ` <span style="color:#fde047;">+${enhLv}</span>` : ''} <span style="color:#7dd3fc;">[${slotMeta.label}${sm ? `·${sm.name}` : ''}]</span></div>
                <div style="color:#94a3b8;">${esc(eq.desc)}</div>
              </div>
            </div>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button type="button" class="sg-btn xs" data-sg-dismantle-eq="${esc(eq.id)}" title="分解换代币">拆✦${disVal}</button>
              <button type="button" class="sg-btn ice sm" data-sg-equip="${esc(eq.id)}">穿戴</button>
            </div>
          </div>`;
      }).join('') : '<div style="font-size:10px;color:#94a3b8;">该分类下暂无闲置装备，去神社商店或进秘境开金库获取吧！</div>'}`
    : `
      <div class="sg-sec-label">${svgIcon('scroll')} 已装配技能（最多 4 格 · 卸下安全回库不消失！）</div>
      ${r.skills.map((sk, idx) => `
        <div class="sg-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
          <div style="display:flex;align-items:center;gap:7px;min-width:0;">
            ${renderItemIconHtml(resolveSkillIconKey(sk), 'scroll', 'sm')}
            <div style="font-size:10px;min-width:0;">
              <div style="font-weight:800;">${idx + 1}. ${esc(sk.name)} <span style="color:#7dd3fc;">(CD ${sk.cd})</span></div>
              <div style="color:#94a3b8;">${esc(sk.desc)}</div>
            </div>
          </div>
          ${r.skills.length > 2 ? `<button type="button" class="sg-btn sm" data-sg-forget-sk="${idx}">卸下回库</button>` : ''}
        </div>`).join('')}
      ${runBagSkillsHtml}
      <div class="sg-sec-label">${svgIcon('book')} ${inRunNow ? '随身技能书库' : '技能书库'} (${sd.ownedSkills.length})</div>
      ${sd.ownedSkills.length ? sd.ownedSkills.map(sk => `
        <div class="sg-card ${(RARITY_META[sk.rarity] || RARITY_META.common).cls}" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;">
          <div style="display:flex;align-items:center;gap:7px;min-width:0;">
            ${renderItemIconHtml(resolveSkillIconKey(sk), 'scroll', 'sm')}
            <div style="font-size:10px;min-width:0;">
              <div style="font-weight:800;">${esc(sk.name)} (威力${sk.power} / CD ${sk.cd})</div>
              <div style="color:#94a3b8;">${esc(sk.desc)}</div>
            </div>
          </div>
          <button type="button" class="sg-btn gold sm" data-sg-learn-sk="${esc(sk.id)}" ${r.skills.length >= 4 ? 'disabled' : ''}>${r.skills.length >= 4 ? '先卸旧技' : '装备学习'}</button>
        </div>`).join('') : '<div style="font-size:10px;color:#94a3b8;">暂无技能书。</div>'}`;

  const runTeamSwitchHtml = (inRunNow && sd.activeRun.team.length > 1)
    ? `<div style="display:flex;gap:5px;margin-bottom:7px;">
        ${sd.activeRun.team.map(tm => `
          <button type="button" class="sg-btn xs ${tm.name === name ? 'gold' : ''}" style="flex:1;" data-sg-inspect="${esc(tm.name)}">
            ${esc(tm.name)} · Lv.${tm.lv}${tm.out ? '(退)' : ''}
          </button>`).join('')}
      </div>` : '';

  return `
    <div class="sg-modal-mask" data-sg-close-inspect="1">
      <div class="sg-modal wide">
        <div class="sg-card-head">
          <span class="sg-card-title">${inRunNow ? `${svgIcon('shield')} 战地整备 · ` : ''}${esc(name)} · ${esc(st.title)} (Lv.${st.lv})</span>
          <button type="button" class="sg-btn sm" data-sg-close-inspect="1">关闭</button>
        </div>
        ${runTeamSwitchHtml}
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
          ${spNormal ? `<img src="${esc(spNormal)}" style="height:112px;width:80px;object-fit:contain;background:rgba(15,23,42,0.75);border-radius:10px;padding:4px;" />` : ''}
          <div style="font-size:10px;line-height:1.52;color:#cbd5e1;flex:1;min-width:0;">
            <div><strong>战斗装：</strong>${esc(st.outfit)}</div>
            <div>体力上限：<strong style="color:#6ee7b7;">${st.maxHp}</strong> ｜ 经验：${st.exp}/${st.expNeed}</div>
            <div>正攻：<strong>${st.atk}</strong> ｜ 反榨：<strong>${st.pleasureAtk}</strong> ｜ 护衣：${st.clothRes}% ｜ 抗快：${st.pleasureRes}%</div>
            <div style="color:#7dd3fc;">暴击：<strong>${st.critRate}%</strong>（爆伤${st.critDmg}%）｜ 闪避：<strong>${st.dodgeRate}%</strong>${st.lifesteal ? ` ｜ 吸血+${st.lifesteal}%` : ''}${st.comboRate ? ` ｜ 追击+${st.comboRate}%` : ''}</div>
            <div style="color:#fde68a;">${[st.pureLoveBonus ? '纯爱护心(+15体/+15%护衣)' : '', st.hypnoBonus ? '深层开发(反榨×1.22)' : ''].filter(Boolean).join(' · ') || '普通契约状态'}</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">
              <button type="button" class="sg-btn gold xs" data-sg-use-lvcard="lv_card_1:${esc(name)}" ${(sd.levelCards?.lv_card_1 || 0) <= 0 ? 'disabled' : ''}>+1级卡 (余${sd.levelCards?.lv_card_1 || 0})</button>
              <button type="button" class="sg-btn gold xs" data-sg-use-lvcard="lv_card_3:${esc(name)}" ${(sd.levelCards?.lv_card_3 || 0) <= 0 ? 'disabled' : ''}>+3级卡 (余${sd.levelCards?.lv_card_3 || 0})</button>
            </div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:6px;">
          <button type="button" class="sg-btn sm ${sgUi.inspectTab === 'equips' ? 'ice' : ''}" data-sg-it="equips">${svgIcon('shield')} 6格配装</button>
          <button type="button" class="sg-btn sm ${sgUi.inspectTab === 'skills' ? 'primary' : ''}" data-sg-it="skills">${svgIcon('scroll')} 技能槽 (${r.skills.length}/4)</button>
        </div>
        ${tabBody}
      </div>
    </div>`;
}

function renderLeaderboardModal(sd) {
  if (!sgUi.showRankModal) return '';
  const apiUrl = getEffectiveRankApiUrl(sd);
  const isOnline = Boolean(apiUrl && sgUi.rankData);
  const tab = sgUi.rankTab || 'wealth';

  let rows = [];
  if (isOnline) {
    rows = (tab === 'hardcore' ? sgUi.rankData.hardcore : tab === 'collector' ? sgUi.rankData.collector : sgUi.rankData.wealth) || [];
  } else {
    const locals = sd.localRecords || [];
    rows = tab === 'hardcore' ? locals.filter(x => x.hardcore) : locals;
  }

  const listHtml = sgUi.rankLoading
    ? '<div style="text-align:center;padding:24px;color:#7dd3fc;font-size:11px;">正在连接雪渊云端榜……</div>'
    : rows.length
      ? rows.map((row, idx) => {
          const isMe = row.playerId ? row.playerId === sd.rankCfg?.playerId : true;
          const posCls = idx === 0 ? 'top1' : idx === 1 ? 'top2' : idx === 2 ? 'top3' : '';
          const valNum = tab === 'collector' && isOnline ? (row.lifetimeTokens || 0) : (row.totalTokens || 0);
          const subLine = tab === 'collector' && isOnline
            ? `累计第4层撤离 ${row.extracts || 1} 次 · 3×3大红 ×${row.totalMythics || 0} · 单局最高 ✦${(row.bestSingle || 0).toLocaleString()}`
            : `${(row.party || []).join('·') || '未知小队'} ｜ 激战${row.kills || 0}场 · ${row.steps || 0}步${row.mythicCount ? ` · 🔴大红×${row.mythicCount}` : ''}`;
          return `
            <div class="sg-rank-row ${isMe ? 'me' : ''}">
              <span class="sg-rank-pos ${posCls}">#${idx + 1}</span>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                  <strong style="font-size:11px;color:#f8fafc;">${esc(row.nickname || '无名摸金客')}</strong>
                  ${row.hardcore ? '<span class="sg-badge red">🔥硬核</span>' : '<span class="sg-badge green">纯爱护</span>'}
                  ${row.bossKilled ? '<span class="sg-badge amber">🔔斩Boss×1.35</span>' : ''}
                  ${isMe ? '<span class="sg-badge cyan">我</span>' : ''}
                </div>
                <div style="font-size:9px;color:#94a3b8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(subLine)}</div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div style="font-size:12px;font-weight:900;color:#fde047;">✦${valNum.toLocaleString()}</div>
                <div style="font-size:8.6px;color:#6ee7b7;">¥${(valNum * 100).toLocaleString()}</div>
              </div>
            </div>`;
        }).join('')
      : `<div class="sg-card" style="text-align:center;padding:20px;color:#94a3b8;font-size:10.5px;">
          ${tab === 'hardcore' ? '尚无关闭纯爱保护的硬核第 4 层通关记录，快来做全服首位硬核猛男！' : '尚无第 4 层【漆黑雪渊】撤离纪录！打通第 4 层撤离即可自动登榜！'}
        </div>`;

  const cfgHtml = sgUi.showRankCfg
    ? `<div class="sg-card" style="border-color:rgba(56,189,248,0.5);margin-bottom:8px;">
        <div style="font-size:10.5px;font-weight:900;color:#7dd3fc;margin-bottom:4px;">Cloudflare Workers 联网排行榜配置（免费云端托管，无需挂机）</div>
        <div style="font-size:9.2px;color:#cbd5e1;line-height:1.45;margin-bottom:6px;">
          按仓库内 <code>server/DEPLOY_LEADERBOARD.md</code> 2 分钟部署好 Worker 后，粘贴网址并点击测试连通即可全服同步排行榜与第 4 层失落行囊！
        </div>
        <div style="display:flex;gap:6px;margin-bottom:5px;">
          <input id="sg-rank-url-input" class="sg-rank-input" style="flex:1;" placeholder="https://snowgate-rank.你的名字.workers.dev" value="${esc(sgUi.draftRankUrl !== null ? sgUi.draftRankUrl : (sd.rankCfg?.apiUrl || ''))}" />
          <button type="button" class="sg-btn ice sm" data-sg-rank-save-cfg="1">保存并测试</button>
        </div>
      </div>` : '';

  return `
    <div class="sg-modal-mask" data-sg-close-rank="1">
      <div class="sg-modal wide">
        <div class="sg-card-head">
          <span class="sg-card-title" style="color:#fde047;">${svgIcon('trophy')} 第 4 层「漆黑雪渊」${isOnline ? '全服联网排行' : '本地个人殿堂'}</span>
          <div style="display:flex;gap:5px;">
            <button type="button" class="sg-btn xs" data-sg-rank-toggle-cfg="1">${sgUi.showRankCfg ? '收起设置' : '联网设置'}</button>
            <button type="button" class="sg-btn ice xs" data-sg-rank-refresh="1" ${sgUi.rankLoading ? 'disabled' : ''}>${svgIcon('refresh')} 刷新</button>
            <button type="button" class="sg-btn sm" data-sg-close-rank="1">关闭</button>
          </div>
        </div>
        ${cfgHtml}
        ${sgUi.rankError ? `<div style="font-size:9.2px;color:#fde68a;background:rgba(120,53,15,0.34);border:1px solid rgba(251,191,36,0.4);padding:5px 8px;border-radius:8px;margin-bottom:7px;">${esc(sgUi.rankError)}</div>` : ''}
        <div class="sg-rank-tabs">
          <button type="button" class="sg-btn sm ${tab === 'wealth' ? 'gold' : ''}" data-sg-rank-tab="wealth">${svgIcon('trophy')} 单局暴富榜</button>
          <button type="button" class="sg-btn sm ${tab === 'hardcore' ? 'primary' : ''}" data-sg-rank-tab="hardcore">${svgIcon('flame')} 硬核猛男榜</button>
          <button type="button" class="sg-btn sm ${tab === 'collector' ? 'ice' : ''}" data-sg-rank-tab="collector">${svgIcon('gem')} 大红总资产榜</button>
        </div>
        ${listHtml}
      </div>
    </div>`;
}

function renderSnowgate() {
  const sd = ensureSnowgateData();
  preloadAllSnowgateAssets();
  const pf = getProfileDataFromMvu();
  const inRun = Boolean(sd.activeRun);
  const inBattle = Boolean(sd.activeRun?.battle);
  const hasRes = Boolean(sd.lastResult);

  let mainHtml = '';
  if (hasRes) mainHtml = renderResultView(sd);
  else if (inBattle) mainHtml = renderBattleView(sd);
  else if (inRun) mainHtml = renderRunExploreView(sd);
  else if (sgUi.tab === 'shop') mainHtml = renderShopView(sd, pf);
  else if (sgUi.tab === 'vault') mainHtml = renderVaultView(sd);
  else mainHtml = renderCampView(sd);

  const fsActive = Boolean(state.gamehallFullscreen);
  const pureModal = sgUi.showPureConfirm ? `
    <div class="sg-modal-mask" data-sg-pure-cancel="1">
      <div class="sg-modal">
        <div style="font-size:13px;font-weight:800;color:#fda4af;margin-bottom:6px;">关闭「零 NTR 纯爱保护」？</div>
        <div style="font-size:10.5px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
          默认开启时，异境敌人为无意识雪雾灵体，团灭瞬间由双子圣水护回（绝对零 NTR）。关闭后解锁更硬核的异境触手/欲魔敌人与重口战败拘束描写。确认切换吗？
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
          <button type="button" class="sg-btn full" data-sg-pure-cancel="1">保持纯爱保护</button>
          <button type="button" class="sg-btn primary full" data-sg-pure-confirm="1">确认关闭保护</button>
        </div>
      </div>
    </div>` : '';

  const bigRedHtml = sgUi.bigRedFlash ? `
    <div class="sg-bigred-flash"></div>
    <div class="sg-bigred-banner">
      <div style="font-size:10px;letter-spacing:2px;color:#fde68a;font-weight:800;">MYTHIC EXTRACTION LOOT</div>
      <div style="font-size:18px;font-weight:900;color:#fff;margin:2px 0;">🔴 ${esc(sgUi.bigRedFlash.name)}</div>
      <div style="font-size:11px;color:#fde047;font-weight:800;">估价 ✦${sgUi.bigRedFlash.tokenVal} · 速锁虚空安全箱！</div>
    </div>` : '';

  const useFixedStage = (inBattle || (inRun && fsActive));
  return `
    <div class="sg-wrap">
      <div class="sg-topbar">
        <div class="sg-top-left">
          <button type="button" class="sg-circle-btn" data-open-app="home" title="返回桌面">${svgIcon('back')}</button>
          <div>
            <div class="sg-title">${svgIcon('torii')} 雪扉秘境</div>
            <div class="sg-sub">${inBattle ? '横屏性斗对峙中' : inRun ? `第${sd.activeRun.map.floor}层 · 无尽迷雾探索` : '神社禁门 · 搜打撤终端'}</div>
          </div>
        </div>
        <div class="sg-top-right">
          ${!sgPreloadState.done && sgPreloadState.total > 0 ? `<span id="sg-preload-pill" class="sg-preload-pill">预载 ${sgPreloadState.loaded}/${sgPreloadState.total}</span>` : ''}
          ${(!inRun && !hasRes) ? `<button type="button" class="sg-circle-btn" style="color:#fde047;border-color:rgba(250,204,21,0.48);" data-sg-open-rank="1" title="第4层全服雪渊排行榜">${svgIcon('trophy')}</button>` : ''}
          <button type="button" class="sg-pill ${sd.pureLoveGuard ? 'pure-on' : 'pure-off'}" data-sg-toggle-pure="1" title="切换零NTR纯爱保护模式">
            ${svgIcon('shield')} ${sd.pureLoveGuard ? '纯爱护' : '硬核'}
          </button>
          <span class="sg-pill gold">${svgIcon('token')} ${pf.tokens.toLocaleString()}</span>
          <button type="button" class="sg-circle-btn" data-sg-toggle-sfx="1" title="音效开关">${svgIcon(SnowgateSFX.muted ? 'soundOff' : 'soundOn')}</button>
          <button type="button" class="sg-circle-btn" data-sg-toggle-fs="1" title="${fsActive ? '退出横屏全屏' : '横屏全屏游玩'}">${svgIcon(fsActive ? 'exitfs' : 'fs')}</button>
        </div>
      </div>

      ${(!inRun && !hasRes) ? `
        <div class="sg-tabs">
          <button type="button" class="sg-tab ${sgUi.tab === 'camp' ? 'active' : ''}" data-sg-tab="camp">${svgIcon('torii')} 编队出征</button>
          <button type="button" class="sg-tab ${sgUi.tab === 'shop' ? 'active' : ''}" data-sg-tab="shop">${svgIcon('shop')} 神社商店</button>
          <button type="button" class="sg-tab ${sgUi.tab === 'vault' ? 'active' : ''}" data-sg-tab="vault">${svgIcon('vault')} 宝库 (${sd.stash.length})</button>
        </div>` : ''}

      <div class="sg-scroll ${useFixedStage ? 'no-pad' : ''}">${mainHtml}</div>
      ${renderInspectModal(sd)}
      ${renderLeaderboardModal(sd)}
      ${pureModal}
      ${bigRedHtml}
      ${sgUi.toast ? `<div class="sg-toast">${esc(sgUi.toast)}</div>` : ''}
    </div>`;
}

// =========================================================================
// 15. 全量交互点击与键盘方向控制
// =========================================================================
const SG_CLICK_SELECTOR = [
  '[data-sg-tab]', '[data-sg-toggle-fs]', '[data-sg-toggle-sfx]', '[data-sg-toggle-pure]', '[data-sg-pure-cancel]', '[data-sg-pure-confirm]',
  '[data-sg-open-rank]', '[data-sg-close-rank]', '[data-sg-rank-tab]', '[data-sg-rank-refresh]', '[data-sg-rank-toggle-cfg]', '[data-sg-rank-save-cfg]', '[data-sg-rank-submit]', '[data-sg-drop-lostpack]',
  '[data-sg-toggle-party]', '[data-sg-rm-party]', '[data-sg-inspect]', '[data-sg-close-inspect]', '[data-sg-it]',
  '[data-sg-equip]', '[data-sg-unequip]', '[data-sg-run-equip]', '[data-sg-run-learn]', '[data-sg-enhance-slot]', '[data-sg-dismantle-eq]', '[data-sg-batch-dismantle]', '[data-sg-eq-filter]',
  '[data-sg-learn-sk]', '[data-sg-forget-sk]', '[data-sg-enshrine]',
  '[data-sg-start-floor]', '[data-sg-resume]', '[data-sg-drop-save]',
  '[data-sg-toggle-risk]', '[data-sg-toggle-insure]', '[data-sg-refresh-contracts]', '[data-sg-buy-keycard]', '[data-sg-alchemy]',
  '[data-sg-up]', '[data-sg-buy-cons]', '[data-sg-buy-lvcard]', '[data-sg-use-lvcard]', '[data-sg-buy-stock]', '[data-sg-api-shop]', '[data-sg-sell-all]', '[data-sg-sell-one]', '[data-sg-sell-run]',
  '[data-sg-move]', '[data-sg-tp-exit]', '[data-sg-set-lead]', '[data-sg-ev]', '[data-sg-exit-act]', '[data-sg-toggle-bag]',
  '[data-sg-merchant-buy]', '[data-sg-merchant-selljunk]', '[data-sg-merchant-api]', '[data-sg-merchant-close]',
  '[data-sg-enc-choice]', '[data-sg-enc-api]', '[data-sg-camp-act]', '[data-sg-camp-upg]',
  '[data-sg-grid-sel]', '[data-sg-grid-place]', '[data-sg-grid-act]', '[data-sg-autopack]', '[data-sg-speed-loot]', '[data-sg-loot-all]', '[data-sg-close-loot]',
  '[data-sg-skill]', '[data-sg-ult]', '[data-sg-bsub]', '[data-sg-switch]', '[data-sg-cmd]', '[data-sg-item]', '[data-sg-flee]',
  '[data-sg-vic-loot]', '[data-sg-defeat-done]',
  '[data-sg-write-story]', '[data-sg-skip-story]',
].join(',');

async function handleClick(e) {
  if (Date.now() < suppressNextClickUntil) return true;
  const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
  const target = elTarget?.closest?.(SG_CLICK_SELECTOR);
  if (!target) return false;

  const sd = ensureSnowgateData();
  const pf = getProfileDataFromMvu();

  if (target.dataset.sgToggleFs) { state.gamehallFullscreen = !state.gamehallFullscreen; render(); return true; }
  if (target.dataset.sgToggleSfx) { SnowgateSFX.muted = !SnowgateSFX.muted; sgRender(); return true; }
  if (target.dataset.sgTogglePure) {
    if (sd.pureLoveGuard) { sgUi.showPureConfirm = true; sgRender(); }
    else { sd.pureLoveGuard = true; saveSnowgateData(); showSgToast('已重新开启【零 NTR 纯爱保护】！'); }
    return true;
  }
  if (target.dataset.sgPureCancel) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) { sgUi.showPureConfirm = false; sgRender(); }
    return true;
  }
  if (target.dataset.sgPureConfirm) {
    sgUi.showPureConfirm = false; sd.pureLoveGuard = false; saveSnowgateData();
    showSgToast('已切换为硬核战败模式（随时可右上角切回纯爱保护）。');
    return true;
  }
  if (target.dataset.sgTab) { sgUi.tab = target.dataset.sgTab; sgRender(); return true; }

  // 全服雪渊排行榜 & 失落行囊交互
  if (target.dataset.sgOpenRank) {
    sgUi.showRankModal = true;
    sgUi.showRankCfg = false;
    await fetchOnlineLeaderboard(false);
    return true;
  }
  if (target.dataset.sgCloseRank) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) {
      sgUi.showRankModal = false; sgRender();
    }
    return true;
  }
  if (target.dataset.sgRankTab) { sgUi.rankTab = target.dataset.sgRankTab; sgRender(); return true; }
  if (target.dataset.sgRankRefresh) { await fetchOnlineLeaderboard(true); return true; }
  if (target.dataset.sgRankToggleCfg) { sgUi.showRankCfg = !sgUi.showRankCfg; sgRender(); return true; }
  if (target.dataset.sgRankSaveCfg) {
    const inp = uiDoc?.getElementById?.('sg-rank-url-input');
    await testRankApiConnection(inp ? inp.value : '');
    return true;
  }
  if (target.dataset.sgRankSubmit && sd.lastResult) {
    const inp = uiDoc?.getElementById?.('sg-rank-nick-input');
    await submitFloor4ResultToLeaderboard(sd.lastResult, inp ? inp.value : '');
    return true;
  }
  if (target.dataset.sgDropLostpack && sd.lastResult) {
    const inp = uiDoc?.getElementById?.('sg-lostpack-note-input');
    await dropFloor4LostPack(sd.lastResult, inp ? inp.value : '');
    return true;
  }
  if (target.dataset.sgEnshrine) { enshrineMythicFromStash(target.dataset.sgEnshrine); return true; }

  // 营地编队与 6 格配装
  if (target.dataset.sgRmParty) {
    e.stopPropagation();
    sd.partyIds = sd.partyIds.filter(x => x !== target.dataset.sgRmParty);
    saveSnowgateData(); sgRender(); return true;
  }
  if (target.dataset.sgInspect) {
    e.stopPropagation();
    const wasOpen = Boolean(sgUi.inspectChar);
    sgUi.inspectChar = target.dataset.sgInspect;
    if (!wasOpen) sgUi.inspectTab = 'equips';
    sgRender(); return true;
  }
  if (target.dataset.sgCloseInspect) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) { sgUi.inspectChar = ''; sgRender(); }
    return true;
  }
  if (target.dataset.sgIt) { sgUi.inspectTab = target.dataset.sgIt; sgRender(); return true; }
  if (target.dataset.sgToggleParty) {
    const n = target.dataset.sgToggleParty;
    if (!isCharConquered(n)) { showSgToast(`${n}尚未达成攻略条件！`); return true; }
    if (sd.partyIds.includes(n)) sd.partyIds = sd.partyIds.filter(x => x !== n);
    else if (sd.partyIds.length >= 3) { showSgToast('最多携带 3 位女伴出战！'); return true; }
    else sd.partyIds.push(n);
    saveSnowgateData(); sgRender(); return true;
  }
  if (target.dataset.sgEquip && sgUi.inspectChar) {
    const idx = sd.ownedEquips.findIndex(x => x.id === target.dataset.sgEquip);
    if (idx >= 0) {
      const item = sd.ownedEquips.splice(idx, 1)[0];
      const r = ensureRosterEntry(sgUi.inspectChar);
      if (r.equips[item.slot]) sd.ownedEquips.push(r.equips[item.slot]);
      r.equips[item.slot] = item;
      syncRunMemberFromRoster(sgUi.inspectChar);
      SnowgateSFX.place();
      saveSnowgateData(); showSgToast(`已为${sgUi.inspectChar}装备「${item.name}」`);
    }
    return true;
  }
  if (target.dataset.sgUnequip && sgUi.inspectChar) {
    const slot = target.dataset.sgUnequip;
    const r = ensureRosterEntry(sgUi.inspectChar);
    if (r.equips[slot]) {
      sd.ownedEquips.push(r.equips[slot]);
      r.equips[slot] = null;
      syncRunMemberFromRoster(sgUi.inspectChar);
      SnowgateSFX.drop();
      saveSnowgateData(); sgRender();
    }
    return true;
  }
  if (target.dataset.sgRunEquip && sgUi.inspectChar) {
    const [z, iid] = String(target.dataset.sgRunEquip).split(':');
    equipGridGearInRun(z, iid, sgUi.inspectChar);
    return true;
  }
  if (target.dataset.sgRunLearn && sgUi.inspectChar) {
    const [z, iid] = String(target.dataset.sgRunLearn).split(':');
    learnGridSkillInRun(z, iid, sgUi.inspectChar);
    return true;
  }
  if (target.dataset.sgEnhanceSlot && sgUi.inspectChar) {
    await enhanceEquippedItem(sgUi.inspectChar, target.dataset.sgEnhanceSlot);
    return true;
  }
  if (target.dataset.sgDismantleEq) {
    await dismantleOwnedEquip(target.dataset.sgDismantleEq);
    return true;
  }
  if (target.dataset.sgBatchDismantle) {
    await batchDismantleLowEquips();
    return true;
  }
  if (target.dataset.sgEqFilter) {
    sgUi.inspectSlotFilter = target.dataset.sgEqFilter;
    sgRender();
    return true;
  }
  if (target.dataset.sgLearnSk && sgUi.inspectChar) {
    const r = ensureRosterEntry(sgUi.inspectChar);
    if (r.skills.length >= 4) { showSgToast('技能槽已满 4 格，请先点击「卸下回库」腾出 1 格！'); return true; }
    const idx = sd.ownedSkills.findIndex(x => x.id === target.dataset.sgLearnSk);
    if (idx >= 0) {
      const sk = sd.ownedSkills.splice(idx, 1)[0];
      r.skills.push(Object.assign({}, sk, { curCd: 0 }));
      syncRunMemberFromRoster(sgUi.inspectChar);
      SnowgateSFX.heal();
      saveSnowgateData(); showSgToast(`${sgUi.inspectChar}装备了新技能「${sk.name}」！`);
    }
    return true;
  }
  if (target.dataset.sgForgetSk !== undefined && sgUi.inspectChar) {
    const r = ensureRosterEntry(sgUi.inspectChar);
    const i = Number(target.dataset.sgForgetSk);
    if (r.skills.length > 2 && i >= 0 && i < r.skills.length) {
      const removed = r.skills.splice(i, 1)[0];
      if (removed) {
        sd.ownedSkills.push(Object.assign({}, removed, {
          id: removed.id || `sk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          rarity: removed.rarity || 'rare',
          curCd: 0,
        }));
      }
      syncRunMemberFromRoster(sgUi.inspectChar);
      SnowgateSFX.drop();
      saveSnowgateData();
      showSgToast(`已将「${removed?.name || '技能'}」卸下放回技能书库，随时可重新装备！`);
    }
    return true;
  }

  // 商店、升级与卖货
  if (target.dataset.sgUp) {
    const kind = target.dataset.sgUp;
    let cost = 0, okMsg = '';
    if (kind === 'shop') {
      cost = SHOP_UPGRADE_COSTS[sd.shopLevel] || 0;
      if (!cost || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.shopLevel += 1; sd.shopStock = buildOfflineShopStock(sd.shopLevel);
      okMsg = `神社商店升至 Lv.${sd.shopLevel}，货架已升级！`;
    } else if (kind === 'safe') {
      const cur = getSafeBoxTier(sd.safeBoxLv);
      cost = cur.nextCost || 0;
      if (!cost || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.safeBoxLv += 1;
      const nt = getSafeBoxTier(sd.safeBoxLv);
      okMsg = `虚空安全箱扩容至 ${nt.label}！`;
    } else if (kind === 'bag') {
      const cur = getBagTier(sd.bagLv);
      cost = cur.nextCost || 0;
      if (!cost || pf.tokens < cost) { showSgToast('系统代币不足！'); return true; }
      sd.bagLv += 1;
      const nt = getBagTier(sd.bagLv);
      okMsg = `里界空间行囊扩容至 ${nt.label}！`;
    }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - cost); });
    SnowgateSFX.reveal('gold_small');
    saveSnowgateData(); showSgToast(okMsg); return true;
  }
  if (target.dataset.sgBuyCons) {
    const c = CONSUMABLE_CATALOG.find(x => x.id === target.dataset.sgBuyCons);
    if (!c || pf.tokens < c.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - c.price); });
    sd.consumables[c.id] = (sd.consumables[c.id] || 0) + 1;
    SnowgateSFX.place();
    saveSnowgateData(); showSgToast(`已购入「${c.name}」×1`); return true;
  }
  if (target.dataset.sgBuyLvcard) {
    const c = LEVEL_CARD_CATALOG.find(x => x.id === target.dataset.sgBuyLvcard);
    if (!c || pf.tokens < c.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - c.price); });
    sd.levelCards[c.id] = (sd.levelCards[c.id] || 0) + 1;
    SnowgateSFX.reveal('gold_small');
    saveSnowgateData(); showSgToast(`已购入「${c.name}」×1！可直接使用或点女伴配装页指定升级！`); return true;
  }
  if (target.dataset.sgUseLvcard) {
    const [cardId, charName] = String(target.dataset.sgUseLvcard).split(':');
    applyLevelCardToTarget(cardId, charName || '');
    return true;
  }
  if (target.dataset.sgBuyKeycard) {
    const kc = KEYCARD_CATALOG.find(x => x.id === target.dataset.sgBuyKeycard);
    if (!kc || pf.tokens < kc.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - kc.price); });
    sd.keycards[kc.id] = (sd.keycards[kc.id] || 0) + kc.charges;
    SnowgateSFX.reveal(kc.id === 'red_card' ? 'red_small' : 'rare');
    saveSnowgateData(); showSgToast(`已购入「${kc.name}」+${kc.charges} 次使用耐久（存入安全卡包，战败不掉）！`); return true;
  }
  if (target.dataset.sgToggleRisk) {
    const rid = target.dataset.sgToggleRisk;
    const cur = sgUi.selectedRisks || [];
    sgUi.selectedRisks = cur.includes(rid) ? cur.filter(x => x !== rid) : [...cur, rid];
    SnowgateSFX.rotate();
    sgRender(); return true;
  }
  if (target.dataset.sgToggleInsure) {
    sgUi.buyInsurance = !sgUi.buyInsurance;
    SnowgateSFX.place();
    sgRender(); return true;
  }
  if (target.dataset.sgRefreshContracts) {
    sd.contracts = rollShrineContracts((sd.contracts || []).map(x => x.id));
    SnowgateSFX.rotate();
    saveSnowgateData(); showSgToast('已向雪织与雪铃换取全新 3 份出征委托！'); return true;
  }
  if (target.dataset.sgAlchemy) {
    performFieldAlchemy(target.dataset.sgAlchemy);
    return true;
  }
  if (target.dataset.sgBuyStock) {
    const idx = sd.shopStock.findIndex(x => x.id === target.dataset.sgBuyStock);
    if (idx < 0) return true;
    const it = sd.shopStock[idx];
    if (pf.tokens < it.price) { showSgToast('系统代币不足！'); return true; }
    await mutateMvuPlayer(p => { p.系统代币 = Math.max(0, (Number(p.系统代币) || 0) - it.price); });
    sd.shopStock.splice(idx, 1);
    if (it.type === 'skill') sd.ownedSkills.push(it);
    else sd.ownedEquips.push(it);
    SnowgateSFX.reveal(it.rarity || 'rare');
    saveSnowgateData(); showSgToast(`已购入「${it.name}」，快去编队卡片给女伴装备吧！`); return true;
  }
  if (target.dataset.sgApiShop) { await refreshShopBySubApi(); return true; }
  if (target.dataset.sgSellOne) {
    const [id, cur] = String(target.dataset.sgSellOne).split(':');
    const idx = sd.stash.findIndex(x => x.id === id);
    if (idx < 0) return true;
    const it = sd.stash.splice(idx, 1)[0];
    if (cur === 'tokens') await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + it.tokenVal; });
    else await mutateMvuPlayer(p => { p.金钱 = (Number(p.金钱) || 0) + it.yenVal; });
    SnowgateSFX.reveal('gold_small');
    saveSnowgateData(); showSgToast(`已售出「${it.name}」→ ${cur === 'tokens' ? `+✦${it.tokenVal}` : `+¥${it.yenVal.toLocaleString()}`}！`); return true;
  }
  if (target.dataset.sgSellAll) {
    const cur = target.dataset.sgSellAll;
    if (!sd.stash.length) return true;
    const totTok = sd.stash.reduce((s, x) => s + (Number(x.tokenVal) || 0), 0);
    const totYen = totTok * 100;
    sd.stash = [];
    if (cur === 'tokens') await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + totTok; });
    else await mutateMvuPlayer(p => { p.金钱 = (Number(p.金钱) || 0) + totYen; });
    SnowgateSFX.reveal('gold_big');
    saveSnowgateData(); showSgToast(cur === 'tokens' ? `全部结算为系统代币 +✦${totTok.toLocaleString()}！` : `全部折现为现实日元 +¥${totYen.toLocaleString()}！`); return true;
  }
  if (target.dataset.sgSellRun && sd.lastResult && !sd.lastResult.settledCurrency) {
    const cur = target.dataset.sgSellRun;
    const idSet = new Set(sd.lastResult.securedIds || []);
    let totTok = 0;
    sd.stash = sd.stash.filter(x => {
      if (idSet.has(x.id)) { totTok += (Number(x.tokenVal) || 0); return false; }
      return true;
    });
    const totYen = totTok * 100;
    if (totTok > 0) {
      if (cur === 'tokens') await mutateMvuPlayer(p => { p.系统代币 = (Number(p.系统代币) || 0) + totTok; });
      else await mutateMvuPlayer(p => { p.金钱 = (Number(p.金钱) || 0) + totYen; });
    }
    sd.lastResult.settledCurrency = true;
    SnowgateSFX.reveal('gold_big');
    saveSnowgateData(); showSgToast(cur === 'tokens' ? `本局秘宝已精准结算 +✦${totTok.toLocaleString()}！` : `本局秘宝已折现 +¥${totYen.toLocaleString()}！`); return true;
  }

  // 出征与无限地图操作
  if (target.dataset.sgStartFloor) { await startNewExpedition(Number(target.dataset.sgStartFloor) || 1); return true; }
  if (target.dataset.sgResume) { resumeSavedExpedition(); return true; }
  if (target.dataset.sgDropSave) { sd.savedRun = null; saveSnowgateData(); showSgToast('已清空临时存档。'); return true; }

  const run = sd.activeRun;
  if (target.dataset.sgMove && run) {
    const [nx, ny] = String(target.dataset.sgMove).split(':').map(Number);
    movePlayerTo(nx, ny); return true;
  }
  if (target.dataset.sgTpExit && run) { teleportToDiscoveredExit(); return true; }
  if (target.dataset.sgSetLead !== undefined && run) {
    const idx = Number(target.dataset.sgSetLead);
    if (run.team[idx] && !run.team[idx].out) { run.activeIdx = idx; saveSnowgateData(); sgRender(); }
    return true;
  }
  if (target.dataset.sgEv && run) { resolveEventChoice(target.dataset.sgEv); return true; }
  if (target.dataset.sgMerchantBuy && run) {
    const [oid, cur] = String(target.dataset.sgMerchantBuy).split(':');
    await resolveMerchantPurchase(oid, cur || 'crystals');
    return true;
  }
  if (target.dataset.sgMerchantSelljunk && run) { sellJunkToMerchant(); return true; }
  if (target.dataset.sgMerchantApi && run) { await refreshMerchantBySubApi(); return true; }
  if (target.dataset.sgMerchantClose && run && run.eventModal?.kind === 'merchant') {
    const c = run.map.cells[run.eventModal.cellKey];
    if (c) c.cleared = true;
    run.eventModal = null;
    saveSnowgateData(); sgRender(); return true;
  }
  if (target.dataset.sgEncChoice !== undefined && run) { resolveStsEncounterChoice(Number(target.dataset.sgEncChoice)); return true; }
  if (target.dataset.sgEncApi && run) { await regenerateCurrentEncounterBySubApi(); return true; }
  if (target.dataset.sgCampAct && run) { resolveCampfireAction(target.dataset.sgCampAct); return true; }
  if (target.dataset.sgCampUpg && run) { resolveCampfireAction('forge_skill', target.dataset.sgCampUpg); return true; }

  if (target.dataset.sgExitAct && run) {
    const act = target.dataset.sgExitAct;
    run.exitPrompt = false;
    if (act === 'extract') { await finishRunSettlement('extract'); return true; }
    if (act === 'boss_exit') { startFloor4ExitBoss(); return true; }
    if (act === 'save') {
      sd.savedRun = JSON.parse(JSON.stringify(run));
      sd.activeRun = null;
      saveSnowgateData(); showSgToast(`已存档第 ${sd.savedRun.map.floor} 层进度，回营地随时续打！`); return true;
    }
    if (act === 'next') {
      const nextF = Math.min(4, run.map.floor + 1);
      if (run.map.floor >= sd.maxClearedFloor) sd.maxClearedFloor = nextF;
      run.map = createInfiniteMap(nextF);
      run.keys = 0;
      run.lostPackFoundOnFloor = false;
      run.erosion = Math.max(0, Math.round((run.erosion || 0) * 0.45));
      run.team.forEach(m => { if (!m.out) { m.hp = Math.min(m.maxHp, m.hp + 25); m.pleasure = Math.max(0, m.pleasure - 20); } });
      SnowgateSFX.portal();
      run.log.unshift(`深入【第 ${nextF} 层 · ${run.map.themeName}】！全新无尽迷雾开启，爆率暴涨！`);
      saveSnowgateData();
      prefetchSubApiEncounterInBg(run);
      if (nextF >= 4) prefetchLostPackInBg(run);
      sgRender(); return true;
    }
    saveSnowgateData(); sgRender(); return true;
  }
  if (target.dataset.sgToggleBag && run) {
    if (elTarget.classList.contains('sg-modal-mask') || target.classList.contains('sg-btn')) {
      run.showBagDrawer = !run.showBagDrawer;
      sgUi.selectedGridItem = null;
      sgRender();
    }
    return true;
  }

  // 三角洲空间格子交互（选中 / 手动放空格 / 旋转 / 安全箱↔行囊 / 智能整理 / 一键收走）
  if (target.dataset.sgGridSel && run) {
    const [zone, id] = String(target.dataset.sgGridSel).split(':');
    if (sgUi.selectedGridItem && sgUi.selectedGridItem.zone === zone && sgUi.selectedGridItem.id === id) {
      sgUi.selectedGridItem = null;
    } else {
      sgUi.selectedGridItem = { zone, id };
      SnowgateSFX.rotate();
    }
    sgRender(); return true;
  }
  if (target.dataset.sgGridPlace && run && sgUi.selectedGridItem) {
    const [toZone, xs, ys] = String(target.dataset.sgGridPlace).split(':');
    const tx = Number(xs), ty = Number(ys);
    const fromZone = sgUi.selectedGridItem.zone;
    const fromGrid = findGridByZone(run, fromZone);
    const toGrid = findGridByZone(run, toZone);
    const it = fromGrid?.items?.find(x => x.id === sgUi.selectedGridItem.id);
    if (it && toGrid) {
      const ignoreId = fromZone === toZone ? it.id : '';
      if (canPlaceAt(toGrid, it.w, it.h, tx, ty, ignoreId)) {
        if (fromZone === toZone) { it.x = tx; it.y = ty; }
        else {
          removeItemFromGrid(fromGrid, it.id);
          toGrid.items.push(Object.assign({}, it, { x: tx, y: ty }));
        }
        sgUi.selectedGridItem = { zone: toZone, id: it.id };
        SnowgateSFX.place();
        saveSnowgateData(); sgRender();
      }
    }
    return true;
  }
  if (target.dataset.sgGridAct && run && sgUi.selectedGridItem) {
    const act = target.dataset.sgGridAct;
    const { zone, id } = sgUi.selectedGridItem;
    const fromGrid = findGridByZone(run, zone);
    if (act === 'clear') { sgUi.selectedGridItem = null; sgRender(); return true; }
    if (act === 'equip_now') { equipGridGearInRun(zone, id, run.team[run.activeIdx]?.name); return true; }
    if (act === 'learn_now') { learnGridSkillInRun(zone, id, run.team[run.activeIdx]?.name); return true; }
    if (act === 'rotate') {
      const res = rotateItemInGrid(fromGrid, id);
      if (res.ok) { SnowgateSFX.rotate(); saveSnowgateData(); sgRender(); }
      else showSgToast(res.msg);
      return true;
    }
    if (act === 'drop') {
      const rm = removeItemFromGrid(fromGrid, id);
      sgUi.selectedGridItem = null;
      if (rm) { SnowgateSFX.drop(); saveSnowgateData(); showSgToast(`已丢弃「${rm.name}」腾出 ${rm.w}×${rm.h} 格！`); }
      return true;
    }
    if (act === 'to_safe' || act === 'to_bag') {
      const toZone = act === 'to_safe' ? 'safe' : 'bag';
      const toGrid = findGridByZone(run, toZone);
      const it = fromGrid?.items?.find(x => x.id === id);
      if (!it || !toGrid) return true;
      const placed = placeItemAuto(toGrid, it);
      if (!placed) {
        showSgToast(toZone === 'safe'
          ? `虚空安全箱 (${toGrid.cols}×${toGrid.rows}) 塞不下「${it.name}」(${it.w}×${it.h})！先挪开/升级安全箱或收入行囊！`
          : `随身行囊空间不够塞入「${it.name}」(${it.w}×${it.h})！先整理或丢弃低价小物件！`);
        return true;
      }
      removeItemFromGrid(fromGrid, id);
      sgUi.selectedGridItem = null;
      SnowgateSFX.place();
      saveSnowgateData(); sgRender(); return true;
    }
  }
  if (target.dataset.sgAutopack && run) {
    const g = findGridByZone(run, target.dataset.sgAutopack);
    if (g && autoPackGrid(g)) { SnowgateSFX.rotate(); saveSnowgateData(); showSgToast('空间网格已按面积紧凑重排！'); }
    return true;
  }
  if (target.dataset.sgSpeedLoot && run && run.lootModal) {
    run.lootModal.fastMode = !run.lootModal.fastMode;
    sgRender(); return true;
  }
  if (target.dataset.sgLootAll && run && run.lootModal) {
    const cGrid = run.lootModal.grid;
    const revealed = cGrid.items.filter(x => x.revealed).sort((a, b) => (b.tokenVal || 0) - (a.tokenVal || 0));
    let moved = 0, skipped = 0;
    for (const it of revealed) {
      const preferSafe = isRedRarity(it.rarity) || isGoldRarity(it.rarity) || it.lootKind === 'gear' || it.lootKind === 'skill_book';
      let ok = preferSafe ? placeItemAuto(run.safeBoxGrid, it) : false;
      if (!ok) ok = placeItemAuto(run.bagGrid, it);
      if (!ok && !preferSafe) ok = placeItemAuto(run.safeBoxGrid, it);
      if (ok) { removeItemFromGrid(cGrid, it.id); moved++; }
      else skipped++;
    }
    sgUi.selectedGridItem = null;
    if (moved > 0) SnowgateSFX.place();
    saveSnowgateData();
    showSgToast(skipped > 0 ? `已收入 ${moved} 件，尚有 ${skipped} 件空间不足，请手动丢弃杂物腾格！` : `全部 ${moved} 件战利品已尽数装入空间格！`);
    return true;
  }
  if (target.dataset.sgCloseLoot && run && run.lootModal) {
    clearSearchTimer();
    run.lootModal = null;
    sgUi.selectedGridItem = null;
    saveSnowgateData(); sgRender(); return true;
  }

  // 战斗交互
  if (target.dataset.sgSkill !== undefined && run?.battle) { useBattleSkill(Number(target.dataset.sgSkill)); return true; }
  if (target.dataset.sgUlt && run?.battle) { useTeamUltimate(target.dataset.sgUlt); return true; }
  if (target.dataset.sgBsub !== undefined && run?.battle) {
    if (target.dataset.sgBsub === '' && !elTarget.classList.contains('sg-modal-mask') && !target.classList.contains('sg-btn')) return false;
    sgUi.battleSubMenu = target.dataset.sgBsub; sgRender(); return true;
  }
  if (target.dataset.sgSwitch !== undefined && run?.battle) { switchActiveMember(Number(target.dataset.sgSwitch)); return true; }
  if (target.dataset.sgCmd && run?.battle) { useHypnoCommand(target.dataset.sgCmd); return true; }
  if (target.dataset.sgItem && run?.battle) { useBattleItem(target.dataset.sgItem); return true; }
  if (target.dataset.sgFlee && run?.battle && !run.battle.animLock) {
    if ((run.riskIds || []).includes('no_flee')) {
      showSgToast('已开启【背水死战】高危词条，无法普通撤退（可使用小手机脱战烟幕）！');
      return true;
    }
    if (Math.random() < 0.72) {
      clearBattleTimers();
      run.battle.record.outcome = '全队抓住破绽疾步脱离战场';
      run.battleRecords.push(run.battle.record);
      run.battle = null;
      run.log.unshift('成功脱离战斗！');
      SnowgateSFX.portal();
      saveSnowgateData(); showSgToast('脱战成功！');
    } else {
      run.battle.animLock = true;
      run.battle.logs.unshift('撤退被魔物截住！敌方趁机发起追击！');
      sgRender();
      pushBattleTimer(() => runEnemyTurnAnimated(), 320);
    }
    return true;
  }
  if (target.dataset.sgVicLoot && run?.battle?.victoryState) { proceedAfterVictoryToLoot(); return true; }
  if (target.dataset.sgDefeatDone && run?.battle?.defeatState) { await finishRunSettlement('defeated'); return true; }

  // 结算双按钮
  if (target.dataset.sgWriteStory && sd.lastResult) {
    const text = buildDetailedStoryReport(sd.lastResult);
    const ok = appendToTavernInput(text);
    sd.lastResult = null;
    sgUi.tab = 'camp';
    saveSnowgateData();
    if (ok) { state.isOpen = false; render(); }
    showSgToast('完整战斗实录与撤离剧本已填入酒馆输入框！');
    return true;
  }
  if (target.dataset.sgSkipStory && sd.lastResult) {
    sd.lastResult = null;
    sgUi.tab = 'camp';
    saveSnowgateData(); sgRender(); return true;
  }
  return false;
}

// =========================================================================
// 16. 空间背包触控/鼠标丝滑拖拽引擎（原生兼容手机 90° 旋转横屏 + 自动试转落位）
// =========================================================================
let dragState = null;
let suppressNextClickUntil = 0;
let dragHandlersBound = false;

function clearDragVisuals() {
  if (!uiDoc) return;
  if (dragState?.ghostEl) { try { dragState.ghostEl.remove(); } catch {} }
  if (dragState?.srcEl) { try { dragState.srcEl.classList.remove('is-dragging'); } catch {} }
  uiDoc.querySelectorAll('.sg-delta-slot.drag-ok, .sg-delta-slot.drag-bad').forEach(el => {
    el.classList.remove('drag-ok', 'drag-bad');
  });
}

function evaluateDropHover(clientX, clientY) {
  if (!dragState || !uiDoc) return null;
  const run = state.snowgateData?.activeRun;
  if (!run) return null;
  const els = typeof uiDoc.elementsFromPoint === 'function' ? uiDoc.elementsFromPoint(clientX, clientY) : [];
  let slotEl = null;
  for (const el of els) {
    if (el?.dataset?.sgSlot) { slotEl = el; break; }
  }
  uiDoc.querySelectorAll('.sg-delta-slot.drag-ok, .sg-delta-slot.drag-bad').forEach(el => {
    el.classList.remove('drag-ok', 'drag-bad');
  });
  if (!slotEl) return null;

  const [toZone, xs, ys] = String(slotEl.dataset.sgSlot).split(':');
  if (toZone !== 'safe' && toZone !== 'bag') return null;
  const tx = Number(xs), ty = Number(ys);
  const toGrid = findGridByZone(run, toZone);
  if (!toGrid) return null;

  const ignoreId = dragState.fromZone === toZone ? dragState.id : '';
  let w = dragState.w, h = dragState.h, rotated = false;
  let ok = canPlaceAt(toGrid, w, h, tx, ty, ignoreId);
  if (!ok && w !== h && canPlaceAt(toGrid, h, w, tx, ty, ignoreId)) {
    const tmp = w; w = h; h = tmp; rotated = true; ok = true;
  }

  const cls = ok ? 'drag-ok' : 'drag-bad';
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const nx = tx + dx, ny = ty + dy;
      if (nx < toGrid.cols && ny < toGrid.rows) {
        const s = uiDoc.querySelector(`[data-sg-slot="${toZone}:${nx}:${ny}"]`);
        if (s) s.classList.add(cls);
      }
    }
  }
  return { ok, toZone, tx, ty, w, h, rotated };
}

function onGridPointerDown(e) {
  if (state.activeApp !== 'snowgate' || !state.isOpen) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const itemEl = e.target?.closest?.('.sg-delta-item[data-sg-grid-sel]');
  if (!itemEl) return;
  const run = state.snowgateData?.activeRun;
  if (!run) return;
  const [zone, id] = String(itemEl.dataset.sgGridSel).split(':');
  const grid = findGridByZone(run, zone);
  const it = grid?.items?.find(x => x.id === id);
  if (!it) return;
  dragState = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    active: false,
    fromZone: zone,
    id,
    w: it.w,
    h: it.h,
    name: it.name,
    icoUrl: getIconUrl(resolveAnyItemIcon(it)),
    tokenVal: it.tokenVal || 0,
    srcEl: itemEl,
    ghostEl: null,
    lastDrop: null,
  };
}

function onGridPointerMove(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  if (!dragState.active) {
    if (Math.hypot(dx, dy) < 9) return;
    dragState.active = true;
    dragState.srcEl.classList.add('is-dragging');
    const isRot = Boolean(uiDoc.querySelector('.sg-mobile-rotated'));
    const ghost = uiDoc.createElement('div');
    ghost.className = 'sg-drag-ghost';
    ghost.style.width = `${Math.min(108, Math.max(46, dragState.w * 36))}px`;
    ghost.style.height = `${Math.min(108, Math.max(46, dragState.h * 36))}px`;
    if (isRot) ghost.style.transform = 'translate(-50%, -50%) rotate(90deg) scale(1.06)';
    ghost.innerHTML = `<img src="${esc(dragState.icoUrl)}" alt="" /><span class="sg-drag-ghost-tag">${dragState.w}×${dragState.h}</span>`;
    uiDoc.body.appendChild(ghost);
    dragState.ghostEl = ghost;
  }
  if (dragState.ghostEl) {
    dragState.ghostEl.style.left = `${e.clientX}px`;
    dragState.ghostEl.style.top = `${e.clientY}px`;
  }
  dragState.lastDrop = evaluateDropHover(e.clientX, e.clientY);
}

function onGridPointerUp(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const ds = dragState;
  const wasActive = ds.active;
  const drop = wasActive ? (evaluateDropHover(e.clientX, e.clientY) || ds.lastDrop) : null;
  clearDragVisuals();
  dragState = null;
  if (!wasActive) return;

  suppressNextClickUntil = Date.now() + 260;
  const run = state.snowgateData?.activeRun;
  if (!run || !drop || !drop.ok) return;

  const fromGrid = findGridByZone(run, ds.fromZone);
  const toGrid = findGridByZone(run, drop.toZone);
  const it = fromGrid?.items?.find(x => x.id === ds.id);
  if (!it || !toGrid) return;

  const ignoreId = ds.fromZone === drop.toZone ? it.id : '';
  if (!canPlaceAt(toGrid, drop.w, drop.h, drop.tx, drop.ty, ignoreId)) return;

  if (ds.fromZone === drop.toZone) {
    it.x = drop.tx; it.y = drop.ty; it.w = drop.w; it.h = drop.h;
  } else {
    removeItemFromGrid(fromGrid, it.id);
    toGrid.items.push(Object.assign({}, it, { x: drop.tx, y: drop.ty, w: drop.w, h: drop.h, justRevealed: false }));
  }
  sgUi.selectedGridItem = { zone: drop.toZone, id: it.id };
  SnowgateSFX.place();
  saveSnowgateData();
  sgRender();
}

// =========================================================================
// 16.5 手机 90° 旋转横屏专属 60FPS 惯性触控滚动器（解决安卓 Chrome 旋转后无法滑动商店/宝库/弹窗！）
// =========================================================================
const ROT_SCROLL_SEL = '.sg-scroll:not(.no-pad), .sg-explore-side, .sg-modal, .sg-log-box';
let rotScrollState = null;
let rotScrollRaf = 0;

function stopRotScrollMomentum() {
  if (rotScrollRaf && uiWin?.cancelAnimationFrame) {
    try { uiWin.cancelAnimationFrame(rotScrollRaf); } catch {}
  }
  rotScrollRaf = 0;
}

function findRotatedScrollHost(startNode) {
  let node = startNode?.nodeType === 1 ? startNode : startNode?.parentElement;
  while (node && node !== uiDoc?.body) {
    if (node.matches?.(ROT_SCROLL_SEL) && node.scrollHeight > node.clientHeight + 2) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function onRotScrollDown(e) {
  if (state.activeApp !== 'snowgate' || !state.isOpen || !uiDoc) return;
  if (!uiDoc.querySelector('.sg-mobile-rotated')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/i.test(e.target?.tagName || '')) return;
  if (e.target?.closest?.('.sg-delta-item[data-sg-grid-sel]')) return;
  const host = findRotatedScrollHost(e.target);
  if (!host) return;
  stopRotScrollMomentum();
  rotScrollState = {
    pointerId: e.pointerId,
    el: host,
    startX: e.clientX,
    lastX: e.clientX,
    vel: 0,
    active: false,
  };
}

function onRotScrollMove(e) {
  if (!rotScrollState || e.pointerId !== rotScrollState.pointerId) return;
  if (dragState?.active) { rotScrollState = null; return; }
  const dx = e.clientX - rotScrollState.lastX;
  const totalDx = e.clientX - rotScrollState.startX;
  if (!rotScrollState.active) {
    if (Math.abs(totalDx) < 7) return;
    rotScrollState.active = true;
  }
  // 顺时针旋转 90° 容器：屏幕 +X 方向即为横屏视觉“由下向上滑动”，对应增大 scrollTop！
  rotScrollState.el.scrollTop += dx;
  rotScrollState.vel = rotScrollState.vel * 0.45 + dx * 0.55;
  rotScrollState.lastX = e.clientX;
}

function onRotScrollUp(e) {
  if (!rotScrollState || e.pointerId !== rotScrollState.pointerId) return;
  const rs = rotScrollState;
  rotScrollState = null;
  if (!rs.active) return;
  suppressNextClickUntil = Date.now() + 260;
  let v = rs.vel;
  const el = rs.el;
  const rafFn = uiWin?.requestAnimationFrame;
  if (rafFn && Math.abs(v) > 1.2) {
    const glide = () => {
      if (!el || !el.isConnected || Math.abs(v) < 0.4) { rotScrollRaf = 0; return; }
      const before = el.scrollTop;
      el.scrollTop += v;
      if (Math.abs(el.scrollTop - before) < 0.1) { rotScrollRaf = 0; return; }
      v *= 0.91;
      rotScrollRaf = rafFn(glide);
    };
    rotScrollRaf = rafFn(glide);
  }
}

let keyHandlerBound = false;
function onSnowgateKeydown(e) {
  if (state.activeApp !== 'snowgate' || !state.isOpen) return;
  const tag = String(e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = String(e.key || '').toLowerCase();
  // 拖拽中按 R 键实时旋转 90°！
  if (k === 'r' && dragState?.active && dragState.w !== dragState.h) {
    e.preventDefault();
    const t = dragState.w; dragState.w = dragState.h; dragState.h = t;
    if (dragState.ghostEl) {
      dragState.ghostEl.style.width = `${Math.min(108, Math.max(46, dragState.w * 36))}px`;
      dragState.ghostEl.style.height = `${Math.min(108, Math.max(46, dragState.h * 36))}px`;
      const tag = dragState.ghostEl.querySelector('.sg-drag-ghost-tag');
      if (tag) tag.textContent = `${dragState.w}×${dragState.h}`;
    }
    SnowgateSFX.rotate();
    return;
  }
  const run = state.snowgateData?.activeRun;
  if (!run || run.battle || run.lootModal || run.eventModal || run.exitPrompt || run.showBagDrawer || sgUi.inspectChar || sgUi.showRankModal) return;
  const px = run.map.pos.x, py = run.map.pos.y;
  if (k === 'w' || k === 'arrowup')    { e.preventDefault(); movePlayerTo(px, py - 1); }
  else if (k === 's' || k === 'arrowdown')  { e.preventDefault(); movePlayerTo(px, py + 1); }
  else if (k === 'a' || k === 'arrowleft')  { e.preventDefault(); movePlayerTo(px - 1, py); }
  else if (k === 'd' || k === 'arrowright') { e.preventDefault(); movePlayerTo(px + 1, py); }
}

// 长按技能按钮 320ms 弹出完整说明浮窗（松手自动关闭且不误触释放，专治手机横屏技能描述折叠！）
let skillTipTimer = null;
function clearSkillTipTimer() {
  if (skillTipTimer) { clearTimeout(skillTipTimer); skillTipTimer = null; }
}
function onSkillTipDown(e) {
  if (state.activeApp !== 'snowgate' || !state.isOpen) return;
  const btn = e.target?.closest?.('[data-sg-skill]');
  if (!btn) return;
  const idx = Number(btn.dataset.sgSkill);
  if (Number.isNaN(idx)) return;
  clearSkillTipTimer();
  skillTipTimer = setTimeout(() => {
    skillTipTimer = null;
    sgUi.skillTipIdx = idx;
    sgRender();
  }, 320);
}
function onSkillTipUp() {
  clearSkillTipTimer();
  if (sgUi.skillTipIdx >= 0) {
    sgUi.skillTipIdx = -1;
    suppressNextClickUntil = Date.now() + 260;
    if (state.activeApp === 'snowgate') sgRender();
  }
}

function onSgInputDraft(e) {
  const id = e?.target?.id;
  if (id === 'sg-rank-nick-input') sgUi.draftNick = e.target.value;
  else if (id === 'sg-rank-url-input') sgUi.draftRankUrl = e.target.value;
  else if (id === 'sg-lostpack-note-input') sgUi.draftLostNote = e.target.value;
}

function bindEvents() {
  preloadAllSnowgateAssets();
  if (!keyHandlerBound && uiWin) {
    uiWin.addEventListener('keydown', onSnowgateKeydown);
    keyHandlerBound = true;
  }
  if (!dragHandlersBound && uiDoc) {
    uiDoc.addEventListener('pointerdown', onGridPointerDown);
    uiDoc.addEventListener('pointermove', onGridPointerMove);
    uiDoc.addEventListener('pointerup', onGridPointerUp);
    uiDoc.addEventListener('pointercancel', onGridPointerUp);
    uiDoc.addEventListener('pointerdown', onRotScrollDown);
    uiDoc.addEventListener('pointermove', onRotScrollMove);
    uiDoc.addEventListener('pointerup', onRotScrollUp);
    uiDoc.addEventListener('pointercancel', onRotScrollUp);
    uiDoc.addEventListener('pointerdown', onSkillTipDown);
    uiDoc.addEventListener('pointerup', onSkillTipUp);
    uiDoc.addEventListener('pointercancel', onSkillTipUp);
    uiDoc.addEventListener('input', onSgInputDraft);
    dragHandlersBound = true;
  }
  // 若重新切回时容器搜索或金库撬锁尚未完成，自动续跑动画防卡死！
  const lm = state.snowgateData?.activeRun?.lootModal;
  if (lm && !lm.done && !searchAnimTimer) startContainerSearchLoop();
  const lp = state.snowgateData?.activeRun?.eventModal?.lockpick;
  if (lp && lp.active && !lockpickTimer) resumeVaultLockpickTimer();
}

function cleanupSnowgate() {
  clearSearchTimer();
  clearBattleTimers();
  clearLockpickTimer();
  clearDragVisuals();
  clearSkillTipTimer();
  stopRotScrollMomentum();
  dragState = null;
  rotScrollState = null;
  sgUi.skillTipIdx = -1;
  if (sgUi.toastTimer) { clearTimeout(sgUi.toastTimer); sgUi.toastTimer = null; }
  if (keyHandlerBound && uiWin) {
    try { uiWin.removeEventListener('keydown', onSnowgateKeydown); } catch {}
    keyHandlerBound = false;
  }
  if (dragHandlersBound && uiDoc) {
    try {
      uiDoc.removeEventListener('pointerdown', onGridPointerDown);
      uiDoc.removeEventListener('pointermove', onGridPointerMove);
      uiDoc.removeEventListener('pointerup', onGridPointerUp);
      uiDoc.removeEventListener('pointercancel', onGridPointerUp);
      uiDoc.removeEventListener('pointerdown', onRotScrollDown);
      uiDoc.removeEventListener('pointermove', onRotScrollMove);
      uiDoc.removeEventListener('pointerup', onRotScrollUp);
      uiDoc.removeEventListener('pointercancel', onRotScrollUp);
      uiDoc.removeEventListener('pointerdown', onSkillTipDown);
      uiDoc.removeEventListener('pointerup', onSkillTipUp);
      uiDoc.removeEventListener('pointercancel', onSkillTipUp);
      uiDoc.removeEventListener('input', onSgInputDraft);
    } catch {}
    dragHandlersBound = false;
  }
  // 若切出时战斗卡在 animLock，自动释放锁防卡死
  const b = state.snowgateData?.activeRun?.battle;
  if (b && b.animLock && !b.victoryState && !b.defeatState) {
    b.animLock = false;
    resetStageAnims(b);
  }
}

return {
  renderSnowgate,
  handleClick,
  bindEvents,
  onUnmount: cleanupSnowgate,
  cleanup: cleanupSnowgate,
};
