'use strict';
const {
  state, esc, ICONS, VISITOR_THEME_PRESETS,
  render, patchAppBody, renderOverlayLayer, clearOverlayLayer,
  callSubApi, tryParseJsonSafe, compressImageFile, loadAllCharLorebookEntries,
  uiAlert, uiConfirm, releaseInputLock, focusShield,
  findVisitorById, getVisitorMembers, getVisitorMemberAvatar,
  getVisitorUnlockProgress, triggerVisitorUnlock,
  ensureVisitorLorebookEntries, removeVisitorLorebookEntries,
  removeVisitorFromMvuVariables, buildVisitorMvuRecord,
  formatVisitorStoryForReader, findVisitorAliasesForName,
  loadVisitorsData, getVisitorsFailedFiles,
  getCustomVisitors, setCustomVisitors, saveCustomVisitorsToStorage, rebuildVisitorsList,
  applyVisitorCustomAvatarById, resetVisitorCustomAvatarById,
  ensureDynamicContacts, saveChatData,
  $id, $q, $qa,
} = ctx;

// =========================================================
// 异界来客 App（次元通行证 · 自定义头像 · 世界书导用 · 副 API 造人工坊）
// =========================================================
const VISITOR_PAGE_SIZE = 5;
const VISITOR_CLICK_SELECTOR =
  '[data-visitor-trigger],[data-visitor-story],[data-visitor-chat],[data-visitor-page],[data-visitor-clear-search],[data-visitor-reload],[data-visitor-open-creator],[data-visitor-ava-open],[data-visitor-ava-close],[data-visitor-ava-save-url],[data-visitor-ava-reset],[data-visitor-edit],[data-visitor-sync-lore],[data-visitor-export],[data-visitor-delete],[data-vc-close],[data-vc-ava-url-apply],[data-vc-ava-clear],[data-vc-theme],[data-vc-load-lore],[data-vc-toggle-lore-picker],[data-vc-clear-lore-sel],[data-vc-toggle-lore],[data-vc-apply-imported-visitor],[data-vc-generate],[data-vc-manual-init],[data-vc-save-unlock],[data-vc-save-only]';

function createEmptyVisitorCreatorState() {
  return {
    open: false,
    editId: '',
    origName: '',
    busy: false,
    stepText: '',
    error: '',
    name: '',
    origin: '',
    prompt: '',
    unlockType: 'none',
    themeIdx: 0,
    avatarUrl: '',
    avatarUrlDraft: '',
    lorePickerOpen: false,
    loreSearch: '',
    loreEntriesCache: [],
    selectedLoreIds: [],
    importLoreText: '',
    generated: null,
  };
}

function ensureCreatorState() {
  if (!state.visitorCreator || typeof state.visitorCreator !== 'object') {
    state.visitorCreator = createEmptyVisitorCreatorState();
  }
  return state.visitorCreator;
}

function parseImportedLoreOrVisitorText(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return { kind: 'empty', text: '' };
  if (txt.startsWith('{') || txt.startsWith('[')) {
    try {
      const obj = JSON.parse(txt);
      // 情况 A：直接导入导出的标准异界来客 JSON
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.name && (obj.openingStory || (Array.isArray(obj.members) && obj.members[0]?.loreContent))) {
        return { kind: 'visitor_json', visitor: obj };
      }
      // 情况 B：SillyTavern World Info JSON（含 entries 对象或数组）
      const entryList = Array.isArray(obj)
        ? obj
        : (obj?.entries && Array.isArray(obj.entries)
          ? obj.entries
          : (obj?.entries && typeof obj.entries === 'object' ? Object.values(obj.entries) : []));
      if (entryList.length) {
        const blocks = [];
        const keysSet = new Set();
        entryList.forEach(e => {
          if (!e || typeof e !== 'object') return;
          const title = String(e.comment || e.name || '').trim();
          const content = String(e.content || '').trim();
          const ks = Array.isArray(e.key) ? e.key : (Array.isArray(e.keys) ? e.keys : (Array.isArray(e.strategy?.keys) ? e.strategy.keys : []));
          ks.forEach(k => { const s = String(k || '').trim(); if (s) keysSet.add(s); });
          if (content) {
            blocks.push(`${title ? `【${title}】` : ''}${ks.length ? `（关键词：${ks.join('、')}）` : ''}\n${content}`);
          }
        });
        if (blocks.length) {
          return { kind: 'worldbook_json', text: blocks.join('\n\n'), keys: Array.from(keysSet), count: blocks.length };
        }
      }
    } catch {}
  }
  return { kind: 'plain_text', text: txt, keys: [] };
}

function composeCustomVisitorLoreContent(charName, aliases, profileBody, affStates = {}) {
  const cleanName = String(charName || '异界来客').trim();
  const primaryKey = cleanName.replace(/['"\\.\[\]\n\r]/g, '') || '来客';
  const altAlias = (Array.isArray(aliases) ? aliases : [])
    .map(s => String(s || '').trim().replace(/['"\\.\[\]\n\r]/g, ''))
    .find(s => s && s !== primaryKey) || '';

  const affLookup = altAlias
    ? `getvar('stat_data.其他角色.${primaryKey}.好感度', { defaults: getvar('stat_data.其他角色.${altAlias}.好感度', { defaults: 0 }) })`
    : `getvar('stat_data.其他角色.${primaryKey}.好感度', { defaults: 0 })`;
  const hypLookup = altAlias
    ? `getvar('stat_data.其他角色.${primaryKey}.催眠度', { defaults: getvar('stat_data.其他角色.${altAlias}.催眠度', { defaults: 0 }) })`
    : `getvar('stat_data.其他角色.${primaryKey}.催眠度', { defaults: 0 })`;
  const vigLookup = altAlias
    ? `getvar('stat_data.其他角色.${primaryKey}.警戒度', { defaults: getvar('stat_data.其他角色.${altAlias}.警戒度', { defaults: 0 }) })`
    : `getvar('stat_data.其他角色.${primaryKey}.警戒度', { defaults: 0 })`;

  // 消毒模型误生成的 EJS 定界符，防止副 API 输出残缺 <% %> 导致酒馆 EJS 编译崩溃
  const stripRawEjs = (txt, allowHypnoExpr = false) => {
    let s = String(txt || '');
    if (allowHypnoExpr) s = s.replace(/<%=\s*hypno\s*%>/g, '__SAFE_HYPNO_EXPR__');
    s = s.replace(/<%[\s\S]*?%>/g, '').replace(/<%|%>/g, '');
    if (allowHypnoExpr) s = s.replace(/__SAFE_HYPNO_EXPR__/g, '<%= hypno %>');
    return s.trim();
  };

  const st = affStates && typeof affStates === 'object' ? affStates : {};
  const escapedTag = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = stripRawEjs(
    String(profileBody || '')
      .replace(new RegExp(`^<${escapedTag}_基础信息>\\s*`, 'i'), '')
      .replace(new RegExp(`\\s*</${escapedTag}_基础信息>$`, 'i'), ''),
    false
  );

  return [
    `<${cleanName}_基础信息>`,
    body,
    '',
    `<%_ { _%>`,
    `<%_`,
    `  const rawAff = ${affLookup};`,
    `  const rawHyp = ${hypLookup};`,
    `  const rawVig = ${vigLookup};`,
    `  const affection = Math.max(0, Math.min(100, Number.isFinite(Number(rawAff)) ? Number(rawAff) : 0));`,
    `  const hypno = Math.max(0, Math.min(100, Number(rawHyp) || 0));`,
    `  const vig = Math.max(0, Math.min(100, Number(rawVig) || 0));`,
    `_%>\n[${cleanName}当前互动状态（好感度：<%= affection %>/100 ｜ 催眠度：<%= hypno %>/100 ｜ 个人警戒：<%= vig %>/100）]`,
    `<%_ if (vig >= 55 && hypno < 70) { _%>`,
    `- ${stripRawEjs(st.vig || '【戒备防备态】：察觉到明显的越界或不适感，立刻拉开安全距离、收起轻松神态并保持高度警觉，需要耐心安抚或降温冷却。')}`,
    `<%_ } else if (affection < 20) { _%>`,
    `- ${stripRawEjs(st.lv0 || '【初识阶段（0-19）】：刚刚与 {{user}} 相遇，按自身性格保持初见时的打量、试探与基本社交分寸。')}`,
    `<%_ } else if (affection < 40) { _%>`,
    `- ${stripRawEjs(st.lv20 || '【熟络日常（20-39）】：对 {{user}} 放下初步防备，开始自然搭话、吐槽或分享日常琐事，互动明显轻松起来。')}`,
    `<%_ } else if (affection < 60) { _%>`,
    `- ${stripRawEjs(st.lv40 || '【信任靠近（40-59）】：心里已把 {{user}} 当成重要且可靠的人，距离感显著缩短，会在不经意间展露柔软或依赖的一面。')}`,
    `<%_ } else if (affection < 80) { _%>`,
    `- ${stripRawEjs(st.lv60 || '【心动升温（60-79）】：明确察觉到超越普通友情的特别心动，靠近或被直球夸奖时情绪起伏剧烈，展现出独有的反差魅力。')}`,
    `<%_ } else { _%>`,
    `- ${stripRawEjs(st.lv80 || '【深度依恋（80-100）】：全心信赖并深爱着 {{user}}，卸下所有外在包袱，将最真实的温柔、撒娇与独占欲毫无保留地展现出来。')}`,
    `<%_ } _%>`,
    `<%_ if (hypno >= 40) { _%>`,
    `- ${stripRawEjs(st.hypno || '【催眠顺从叠加（催眠度 <%= hypno %>）】：在催眠暗示作用下防线大幅松动，眼神蒙上一层微醺迷离的水雾，平时压抑或嘴硬的矜持迅速软化，听从 {{user}} 低声引导时显得温顺而毫无抗拒。', true)}`,
    `<%_ } _%>`,
    `<%_ } _%>`,
    `</${cleanName}_基础信息>`,
  ].join('\n');
}

function buildVisitorUnlockPreset(unlockType, charName) {
  const nm = String(charName || '异界来客').trim();
  if (unlockType === 'tokens') {
    return {
      type: 'tokens',
      title: `✨ 与「${nm}」邂逅条件`,
      tokenGoal: 50,
      ctaReady: `✨ 触发「${nm}」初遇剧情`,
      ctaBusy: `正在呼唤 ${nm}...`,
      ctaLocked: '条件未达成（系统代币大于 50 后解锁）',
      busyStatus: `正在打开异界裂隙：写入「${nm}」绿灯世界书、新增 MVU 角色并载入初遇剧情...`,
    };
  }
  if (unlockType === 'money') {
    return {
      type: 'money',
      title: `✨ 与「${nm}」邂逅条件`,
      moneyGoal: 50000,
      ctaReady: `✨ 触发「${nm}」初遇剧情`,
      ctaBusy: `正在前往相遇地点...`,
      ctaLocked: '条件未达成（金钱达到 ¥50,000 后解锁）',
      busyStatus: `正在打开异界裂隙：写入「${nm}」绿灯世界书、新增 MVU 角色并载入初遇剧情...`,
    };
  }
  if (unlockType === 'affOrHyp') {
    return {
      type: 'affOrHyp',
      title: `✨ 与「${nm}」邂逅条件（满足任一项即可）`,
      affGoal: 20,
      hypGoal: 15,
      ctaReady: `✨ 触发「${nm}」初遇剧情`,
      ctaBusy: `正在打开异界裂隙...`,
      ctaLocked: '条件未达成（推进任意主线角色好感或催眠度后解锁）',
      busyStatus: `正在打开异界裂隙：写入「${nm}」绿灯世界书、新增 MVU 角色并载入初遇剧情...`,
    };
  }
  if (unlockType === 'hypnoLevel') {
    return {
      type: 'hypnoLevel',
      title: `✨ 与「${nm}」邂逅条件`,
      levelGoal: 2,
      ctaReady: `✨ 触发「${nm}」初遇剧情`,
      ctaBusy: `正在打开异界裂隙...`,
      ctaLocked: '条件未达成（催眠术等级达到 Lv.2 后解锁）',
      busyStatus: `正在打开异界裂隙：写入「${nm}」绿灯世界书、新增 MVU 角色并载入初遇剧情...`,
    };
  }
  return {
    type: 'none',
    title: `✨ 随时邂逅「${nm}」`,
    ctaReady: `✨ 触发「${nm}」初遇剧情（写入世界书+开场白）`,
    ctaBusy: `正在打开异界裂隙...`,
    ctaLocked: '',
    busyStatus: `正在打开异界裂隙：写入「${nm}」绿灯世界书、新增 MVU 角色并载入初遇剧情...`,
  };
}

// =========================================================
// 局部 DOM 刷新辅助（避免整树重绘导致的闪烁与滚动跳动）
// =========================================================
function updateVisitorView(resetScroll = false) {
  const screenEl = $id('st-android-screen');
  if (screenEl && state.activeApp === 'visitor') {
    const nextVisView = state.visitorCreator?.open ? 'creator' : 'list';
    const viewChanged = screenEl.dataset.visView !== nextVisView;
    screenEl.dataset.visView = nextVisView;
    const patched = patchAppBody('visitor', renderVisitor());
    if (patched) {
      if (resetScroll || viewChanged) {
        const ras = $q('.real-app-scroll');
        if (ras) ras.scrollTop = 0;
      }
      return true;
    }
  }
  render();
  return false;
}

function buildStatusBannerHtml() {
  if (!state.visitorStatus) return '';
  return `<div style="margin-bottom:10px;font-size:11.5px;line-height:1.5;color:#4F46E5;background:#EEF2FF;border:1px solid #C7D2FE;padding:8px 10px;border-radius:10px;font-weight:600;">${esc(state.visitorStatus)}</div>`;
}

function patchVisitorStatusLocal() {
  const slot = $id('st-visitor-status-slot');
  if (slot) {
    slot.innerHTML = buildStatusBannerHtml();
    return true;
  }
  return false;
}

function patchVisitorListLocal() {
  const listEl = $id('st-visitor-list-body');
  if (!listEl || state.visitorCreator?.open) {
    updateVisitorView(false);
    return;
  }
  listEl.innerHTML = buildVisitorListInnerHtml();
  patchVisitorStatusLocal();
  const pill = $id('st-visitor-count-pill');
  if (pill) {
    const visitors = ctx.CROSSOVER_VISITORS || [];
    const unlockedCount = visitors.filter(v => getVisitorUnlockProgress(v).unlocked).length;
    pill.textContent = `${unlockedCount}/${visitors.length}`;
    pill.style.background = unlockedCount > 0 ? '#DCFCE7' : '';
    pill.style.color = unlockedCount > 0 ? '#15803D' : '';
  }
}

function buildCreatorBannerHtml(vc) {
  return `${vc.error ? `<div class="vc-banner err">⚠️ ${esc(vc.error)}</div>` : ''}${vc.stepText ? `<div class="vc-banner info">${vc.busy ? '⏳ ' : ''}${esc(vc.stepText)}</div>` : ''}`;
}

function patchCreatorBannerLocal() {
  const vc = ensureCreatorState();
  const slot = $id('st-vc-banner-slot');
  if (!slot) {
    updateVisitorView(false);
    return;
  }
  slot.innerHTML = buildCreatorBannerHtml(vc);
  const genBtn = $q('[data-vc-generate]');
  if (genBtn) {
    genBtn.disabled = Boolean(vc.busy);
    genBtn.textContent = vc.busy
      ? '⏳ 副 API 双段生成中...'
      : (vc.generated ? '🔄 用副 API 重新生成' : '✨ 副 API 一键生成（世界书 + 2000字开场白）');
  }
  const manBtn = $q('[data-vc-manual-init]');
  if (manBtn) manBtn.disabled = Boolean(vc.busy);
  $qa('[data-vc-save-unlock],[data-vc-save-only]').forEach(b => { b.disabled = Boolean(vc.busy); });
}

function buildImportDetectHtml(rawText) {
  const parsedImport = parseImportedLoreOrVisitorText(rawText);
  if (parsedImport.kind === 'visitor_json') {
    return `<button type="button" class="vc-btn-sm primary" style="margin-top:6px;width:100%;" data-vc-apply-imported-visitor="1">📥 识别到标准异界人物 JSON（${esc(parsedImport.visitor.name)}），点击直接载入预览！</button>`;
  }
  if (parsedImport.kind === 'worldbook_json') {
    return `<div style="margin-top:5px;font-size:11px;color:#059669;font-weight:700;">✓ 已识别 SillyTavern 世界书 JSON（含 ${parsedImport.count} 条设定），生成时将自动提取导用</div>`;
  }
  return '';
}

function renderVisitorAvatarWithFallback(u, alt, charText, bgColor, fontSize = 22) {
  const fallbackStyle = `width:100%;height:100%;display:${u ? 'none' : 'flex'};align-items:center;justify-content:center;color:#fff;font-size:${fontSize}px;font-weight:800;background:${bgColor || '#8b5cf6'};`;
  return `${u ? `<img src="${esc(u)}" alt="${esc(alt)}" data-fb-next="1">` : ''}<div style="${fallbackStyle}">${esc(charText || '客')}</div>`;
}

// =========================================================
// 独立浮层挂载：快捷自定义头像弹窗（不重建底层异界来客列表）
// =========================================================
function buildVisitorAvatarModalHtml() {
  if (!state.visitorAvatarTarget) return '';
  const v = findVisitorById(state.visitorAvatarTarget);
  if (!v) return '';
  const m = getVisitorMembers(v)[0];
  const curAva = getVisitorMemberAvatar(m);
  return `
    <div class="vis-modal-mask">
      <div class="vis-modal-backdrop" data-visitor-ava-close="1"></div>
      <div class="vis-modal-card">
        <div class="vis-modal-head">
          <span>📷 自定义「${esc(v.name)}」头像</span>
          <button type="button" class="vis-modal-x" data-visitor-ava-close="1">×</button>
        </div>
        <div style="display:flex;align-items:center;gap:12px;margin:10px 0;">
          <div id="st-vis-ava-modal-preview" class="vis-ava" style="width:64px;height:64px;border-color:${v.borderColor || '#E2E8F0'};">
            ${renderVisitorAvatarWithFallback(curAva, v.name, m?.avatarChar || v.name.slice(0, 1), m?.color || v.accent || '#8b5cf6', 24)}
          </div>
          <div style="flex:1;min-width:0;font-size:11.5px;color:#64748B;line-height:1.5;">
            上传后自动存入 IndexedDB，并同步到异界来客、角色档案、微信与微博全站显示。
          </div>
        </div>
        <label class="vc-lbl">方式一：上传本地图片（推荐，自动压缩保存）</label>
        <input id="st-vis-ava-file" type="file" accept="image/*" class="vc-inp" style="padding:6px;">
        <label class="vc-lbl" style="margin-top:8px;">方式二：粘贴图片链接 (URL)</label>
        <div style="display:flex;gap:6px;">
          <input id="st-vis-ava-url" type="text" class="vc-inp" value="${esc(state.visitorAvatarUrlDraft || '')}" placeholder="https://...jpg / png / webp">
          <button type="button" class="vc-btn-sm primary" data-visitor-ava-save-url="1">应用</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button type="button" class="vc-btn-sm ghost" style="flex:1;" data-visitor-ava-reset="1">恢复默认头像</button>
          <button type="button" class="vc-btn-sm primary" style="flex:1;" data-visitor-ava-close="1">完成</button>
        </div>
      </div>
    </div>
  `;
}

function bindAvatarModalEvents() {
  const urlInp = $id('st-vis-ava-url');
  if (urlInp) {
    urlInp.addEventListener('input', ev => { state.visitorAvatarUrlDraft = ev.target.value; });
  }
  const visAvaFile = $id('st-vis-ava-file');
  if (visAvaFile) {
    visAvaFile.addEventListener('change', async ev => {
      const file = ev.target.files?.[0];
      if (!file || !state.visitorAvatarTarget) return;
      try {
        const dataUrl = await compressImageFile(file, 220, 0.86);
        applyVisitorCustomAvatarById(state.visitorAvatarTarget, dataUrl);
        state.visitorStatus = '✓ 已更新异界角色自定义头像（已写入 IndexedDB 并全站同步）';
        mountVisitorAvatarOverlay();
        patchVisitorListLocal();
      } catch (err) {
        uiAlert('头像上传失败：' + err.message);
      }
    });
  }
}

function mountVisitorAvatarOverlay() {
  const html = buildVisitorAvatarModalHtml();
  if (!html) {
    clearOverlayLayer('visitor');
    return;
  }
  renderOverlayLayer(html, { owner: 'visitor', bindFn: bindAvatarModalEvents });
}

function closeVisitorAvatarOverlay() {
  state.visitorAvatarTarget = '';
  state.visitorAvatarUrlDraft = '';
  clearOverlayLayer('visitor');
}

// =========================================================
// 世界书导用 & 副 API 造人核心逻辑
// =========================================================
async function loadCreatorLorebookOptions() {
  const vc = ensureCreatorState();
  vc.error = '';
  vc.stepText = '正在读取当前酒馆世界书条目...';
  patchCreatorBannerLocal();
  try {
    const rows = await loadAllCharLorebookEntries(true);
    const list = (rows || [])
      .map((row, idx) => {
        const e = row?.entry;
        if (!e) return null;
        const title = String(e.comment || e.name || `条目#${idx + 1}`).trim();
        const content = String(e.content || '').trim();
        if (!content) return null;
        const keys = Array.isArray(e.keys) ? e.keys : [];
        return {
          id: `${row.bookName || 'wb'}::${e.uid ?? idx}::${title.slice(0, 24)}`,
          bookName: String(row.bookName || '主世界书'),
          title,
          keys,
          enabled: e.enabled !== false,
          content,
        };
      })
      .filter(Boolean);
    vc.loreEntriesCache = list;
    vc.lorePickerOpen = true;
    vc.stepText = list.length ? `已读取 ${list.length} 条世界书条目，可勾选作为导用参考` : '当前酒馆未检测到可读取的世界书条目，可直接粘贴或上传外部世界书文件';
  } catch (e) {
    vc.error = '读取酒馆世界书失败：' + e.message;
    vc.stepText = '';
  }
  updateVisitorView(false);
}

async function generateCustomVisitorWithSubApi() {
  const vc = ensureCreatorState();
  if (vc.busy) return;
  const charName = String(vc.name || '').trim();
  if (!charName) {
    vc.error = '请先填写「角色名称」再启动副 API 生成！';
    patchCreatorBannerLocal();
    return;
  }
  const cfg = state.config || {};
  const useTavernRoute = cfg.questRoute === 'tavern' || (cfg.questRoute !== 'sub' && cfg.chatRoute === 'tavern');
  const subModel = String(cfg.questModel || cfg.genModel || cfg.model || '').trim();
  if (!useTavernRoute && (!String(cfg.apiBaseUrl || '').trim() || !String(cfg.apiKey || '').trim() || !subModel)) {
    vc.error = '尚未配置可用的副 API（地址 / Key / 模型名）。请先前往「设置 → API与记忆」配置副 API，或将生成通道切换为酒馆主 API。';
    patchCreatorBannerLocal();
    return;
  }

  vc.busy = true;
  vc.error = '';
  vc.stepText = '第 1/2 步：正在通过副 API 生成完整世界书绿灯人设与语料...';
  patchCreatorBannerLocal();

  try {
    const selectedEntries = (vc.loreEntriesCache || []).filter(it => (vc.selectedLoreIds || []).includes(it.id));
    const loreRefParts = [];
    if (selectedEntries.length) {
      loreRefParts.push(
        '【导用的酒馆世界书条目参考】\n' +
        selectedEntries.map(it => `--- 条目：${it.title}（来源：${it.bookName}｜关键词：${it.keys.join('、') || '无'}）---\n${it.content.slice(0, 1800)}`).join('\n\n')
      );
    }
    const parsedImport = parseImportedLoreOrVisitorText(vc.importLoreText);
    if (parsedImport.kind === 'visitor_json' && parsedImport.visitor) {
      const iv = parsedImport.visitor;
      const m0 = Array.isArray(iv.members) && iv.members[0] ? iv.members[0] : iv;
      loreRefParts.push(`【导入的参考角色卡数据】\n角色：${iv.name}\n简介：${iv.subtitle || ''}\n设定：${String(m0.loreContent || '').slice(0, 2600)}`);
    } else if (parsedImport.text) {
      loreRefParts.push(`【导入的外部世界书/设定文本】\n${parsedImport.text.slice(0, 3200)}`);
    }
    const refBlock = loreRefParts.join('\n\n');

    const worldOverview = `故事舞台位于海滨都市「樱川市」，核心场景包括：私立樱川高等学校、樱川海湾与退潮可至的鹦川小岛、海滨红白灯塔、樱川河畔中央公园、站前商店街与住宅公寓、后山温泉街等。主角 {{user}} 是樱川高校学生，拥有秘密的催眠能力。`;

    // -------- 第 1 步：生成结构化绿灯世界书档案 --------
    const sys1 = [
      `你是一名精通 ACG 二次元角色考据、轻小说人设编剧与 SillyTavern 世界书构建的顶级策划师。`,
      `现在需要为手机「异界来客」联动系统创建一位高质量新角色，使其既 100% 还原角色灵魂（若是动漫/游戏角色则忠实原作身材、口癖、名台词与反差萌；若是原创角色则立体鲜活有记忆点），又能自然衔接进当前舞台：${worldOverview}`,
      `请严格只输出一个合法 JSON 对象（严禁 Markdown 代码块、严禁多余解释），字段如下：`,
      `{`,
      `  "subtitle": "一句话副标题（如：《作品名》联动 · 身高/核心标签定位，26字以内）",`,
      `  "quote": "最具代表性的一句角色招牌台词（带中文双引号，45字以内）",`,
      `  "handle": "她的微信/微博网名（贴合人设，12字以内）",`,
      `  "aliases": ["角色全名", "常用简称或昵称", "外文名或别名"],`,
      `  "loreKeys": ["绿灯触发关键词1", "关键词2", "相关人物或梗或地名，共5-10个"],`,
      `  "loreProfile": "详尽的中文世界书人设正文（800～1600字，不含外层XML标签也不含EJS代码），需清晰分节包含：基本信息（姓名/年龄/身份/背景/喜好与弱点）、外貌与身材资料（身高体重或体型比例、发色瞳色、标志穿搭与贴身细节）、核心性格与防OOC最高准则（含微信/手机聊天习惯）、经典台词语料参考（4～8句代表性语录并注明严禁机械照抄）。",`,
      `  "affStates": {`,
      `    "vig": "【戒备态名称】：高警戒时的具体反应描写（1～2句）",`,
      `    "lv0": "【初识阶段（0-19）】：0-19好感时的互动状态（1～2句）",`,
      `    "lv20": "【熟络阶段（20-39）】：20-39好感时的互动状态（1～2句）",`,
      `    "lv40": "【亲近阶段（40-59）】：40-59好感时的互动状态（1～2句）",`,
      `    "lv60": "【心动阶段（60-79）】：60-79好感时的互动状态（1～2句）",`,
      `    "lv80": "【恋人阶段（80-100）】：80-100好感时的互动状态（1～2句）",`,
      `    "hypno": "【催眠叠加态（催眠度 <%= hypno %>）】：结合她自身性格弱点的催眠顺从反差描写（2句）"`,
      `  },`,
      `  "mvuInitial": {`,
      `    "好感度": 0,`,
      `    "当前状态": "4字初始状态",`,
      `    "脸部描写": "外貌五官与初见神情细节（25～55字）",`,
      `    "当前穿着": "初遇时的完整穿搭描写（25～60字）",`,
      `    "内衣": "贴合人设的内衣描述或未暴露"`,
      `  }`,
      `}`,
    ].join('\n');

    const usr1 = [
      `【目标角色名称】${charName}`,
      vc.origin ? `【出处作品 / 身份定位】${vc.origin}` : '',
      vc.prompt ? `【玩家补充人设、身材与剧情要求】\n${vc.prompt}` : '【玩家补充要求】请充分还原该角色的经典身材特征、性格反差与标志语料，自然接入樱川世界观。',
      refBlock,
      `请立刻生成上述完整 JSON。`,
    ].filter(Boolean).join('\n\n');

    const raw1 = await callSubApi(sys1, usr1, null, false, 'gen');
    const data1 = (raw1 && typeof raw1 === 'object' && raw1.__toolArgs)
      ? raw1.__toolArgs
      : tryParseJsonSafe(typeof raw1 === 'string' ? raw1 : '');
    if (!data1 || typeof data1 !== 'object') {
      throw new Error('第 1 步副 API 未返回合法的角色档案 JSON，请重试或检查副 API 模型配置');
    }

    const aliases = Array.from(new Set([
      charName,
      ...(Array.isArray(data1.aliases) ? data1.aliases : []),
    ].map(s => String(s || '').trim()).filter(Boolean)));
    const importKeys = Array.isArray(parsedImport.keys) ? parsedImport.keys : [];
    const loreKeys = Array.from(new Set([
      ...aliases,
      ...(Array.isArray(data1.loreKeys) ? data1.loreKeys : []),
      ...importKeys.slice(0, 6),
    ].map(s => String(s || '').trim()).filter(Boolean)));

    const composedLore = composeCustomVisitorLoreContent(charName, aliases, data1.loreProfile || '', data1.affStates || {});
    const mvuInit = data1.mvuInitial && typeof data1.mvuInitial === 'object' ? data1.mvuInitial : {};

    // -------- 第 2 步：纯文本生成 2000 字以上完整初遇开场白 --------
    vc.stepText = '第 2/2 步：档案与绿灯世界书已就绪，正在通过副 API 撰写 2000 字以上长篇初遇开场白...';
    patchCreatorBannerLocal();

    const sys2 = [
      `你是一名顶级日系轻小说与沉浸式互动剧情作家。现在请为「异界来客」新角色「${charName}」撰写一篇**完整、生动、极具代入感、字数务必达到 2000 字以上（建议 2200～3000 字）**的初遇开场白！`,
      `【写作要求】`,
      `1. 第二人称「你」视角（代表 {{user}}），自然衔接当前舞台（${worldOverview}）；若玩家指定了特殊出场场景（如鹦川小岛、经典原作初遇、教室、海滨等），严格按玩家要求展开。`,
      `2. 篇幅扎实丰满、严禁偷懒缩水：写出完整的起因铺垫 → 场景氛围与登场视觉冲击（细腻刻画她的发型、五官、身材曲线与标志穿搭） → 连续有来有回的标志性互动与性格反差名场面 → 留出绝佳的互动悬念收尾。`,
      `3. 该角色的关键公开发言请使用 <say name="${charName}" mood="情绪">台词内容</say> 标签包裹（mood 仅限：平静、开心、坏笑、害羞、委屈、生气、失神），方便手机端精准解析气泡语气；其余旁白与「你」的对话正常书写。`,
      `4. 直接输出纯开场白正文，严禁输出 JSON、Markdown 代码块、标题或任何作者说明。`,
    ].join('\n');

    const usr2 = [
      `【角色名称】${charName}`,
      vc.origin ? `【出处与定位】${vc.origin}` : '',
      vc.prompt ? `【玩家指定的开场白与人设要求】\n${vc.prompt}` : '',
      `【刚刚生成的角色核心档案】\n${String(data1.loreProfile || '').slice(0, 2600)}`,
      refBlock ? refBlock.slice(0, 2400) : '',
      `请直接开始撰写 2000 字以上的初遇开场白正文：`,
    ].filter(Boolean).join('\n\n');

    const raw2 = await callSubApi(sys2, usr2, null, false, 'gen');
    const openingStory = String(typeof raw2 === 'string' ? raw2 : (raw2?.content || raw2?.text || '')).trim();
    if (!openingStory) {
      throw new Error('第 2 步副 API 未返回开场白内容，请重试');
    }

    const customList = getCustomVisitors();
    vc.generated = {
      subtitle: String(data1.subtitle || `${vc.origin || '自定义异界'}联动 · ${charName}`).trim(),
      quote: String(data1.quote || `“你好，我是${charName}。”`).trim(),
      handle: String(data1.handle || charName).trim(),
      aliases,
      loreKeys,
      loreOrder: 130 + customList.length,
      loreContent: composedLore,
      openingStory,
      mvuInitial: {
        好感度: Math.max(0, Math.min(100, Number(mvuInit.好感度) || 0)),
        催眠度: 0,
        催眠深度: 0,
        警戒度: 0,
        当前状态: String(mvuInit.当前状态 || '初次相遇').trim(),
        脸部描写: String(mvuInit.脸部描写 || '神情鲜活生动，带着初见时的打量').trim(),
        当前穿着: String(mvuInit.当前穿着 || '标志性常服或制服').trim(),
        内衣: String(mvuInit.内衣 || '未暴露').trim(),
        已加微信: false,
        短期暗示: {},
        永久暗示: {},
      },
    };
    const storyCharCnt = openingStory.replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
    vc.stepText = `✓ 生成完成！世界书条目 ${composedLore.length} 字 · 开场白 ${storyCharCnt} 字（可下方自由微调后保存或一键解锁）`;
  } catch (e) {
    vc.error = '副 API 生成失败：' + (e?.message || e);
    vc.stepText = '';
  } finally {
    vc.busy = false;
    updateVisitorView(false);
  }
}

async function saveCustomVisitorFromCreator(unlockNow = false) {
  const vc = ensureCreatorState();
  const charName = String(vc.name || '').trim();
  if (!charName) {
    vc.error = '角色名称不能为空';
    patchCreatorBannerLocal();
    return;
  }
  const gen = vc.generated;
  if (!gen || !String(gen.loreContent || '').trim()) {
    vc.error = '请先点击「副 API 一键生成」或填写世界书人设后再保存';
    patchCreatorBannerLocal();
    return;
  }

  const customList = getCustomVisitors().slice();
  const theme = VISITOR_THEME_PRESETS[Number(vc.themeIdx) || 0] || VISITOR_THEME_PRESETS[0];
  const id = vc.editId || ('custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
  const aliases = Array.from(new Set([charName, ...(Array.isArray(gen.aliases) ? gen.aliases : [])].map(s => String(s || '').trim()).filter(Boolean)));
  const loreKeys = Array.from(new Set([...aliases, ...(Array.isArray(gen.loreKeys) ? gen.loreKeys : [])].map(s => String(s || '').trim()).filter(Boolean)));
  const customAvatar = String(vc.avatarUrl || '').trim();
  const storyTag = `${id.replace(/[^a-z0-9_]/gi, '')}_monologue`;

  const visitorObj = {
    id,
    isCustom: true,
    name: charName,
    subtitle: String(gen.subtitle || `${vc.origin || '自定义异界'}联动`).trim(),
    quote: String(gen.quote || '').trim(),
    handle: String(gen.handle || charName).trim(),
    customAvatar: customAvatar.startsWith('data:') ? '' : customAvatar,
    accent: theme.accent,
    borderColor: theme.borderColor,
    shadowColor: theme.shadowColor,
    btnGradient: theme.btnGradient,
    barGradient: theme.barGradient,
    storyTag,
    openingStory: String(gen.openingStory || '').trim(),
    unlock: buildVisitorUnlockPreset(vc.unlockType || 'none', charName),
    creatorMeta: {
      origin: String(vc.origin || ''),
      prompt: String(vc.prompt || ''),
      themeIdx: Number(vc.themeIdx) || 0,
    },
    members: [
      {
        name: charName,
        mvuKey: charName,
        aliases,
        handle: String(gen.handle || charName).trim(),
        avatarChar: charName.slice(0, 1) || '客',
        color: theme.accent,
        customAvatar: customAvatar.startsWith('data:') ? '' : customAvatar,
        loreEntryName: `${charName}_基础信息`,
        legacyLoreNames: Array.from(new Set([
          `${charName}_角色设定`,
          ...(vc.origName && vc.origName !== charName ? [`${vc.origName}_基础信息`, `${vc.origName}_角色设定`] : []),
        ])),
        loreKeys,
        loreOrder: Number(gen.loreOrder) || (130 + customList.length),
        loreContent: String(gen.loreContent || '').trim(),
        mvuInitial: gen.mvuInitial || buildVisitorMvuRecord(null),
      },
    ],
  };

  const existIdx = customList.findIndex(x => x && x.id === id);
  if (existIdx >= 0) customList[existIdx] = visitorObj;
  else customList.unshift(visitorObj);
  setCustomVisitors(customList);
  void saveCustomVisitorsToStorage();
  rebuildVisitorsList();

  if (customAvatar) {
    applyVisitorCustomAvatarById(id, customAvatar);
  }

  vc.open = false;
  vc.editId = '';
  vc.origName = '';
  vc.error = '';
  vc.stepText = '';
  state.visitorPage = 1;
  state.visitorStatus = `✓ 已保存自定义异界人物「${charName}」（已存入 IndexedDB，支持世界书导用、MVU 与开场白）`;
  updateVisitorView(true);

  if (unlockNow) {
    await triggerVisitorUnlock(id, true);
  }
}

function openVisitorCreatorForNew() {
  const prevCache = state.visitorCreator?.loreEntriesCache || [];
  state.visitorCreator = Object.assign(createEmptyVisitorCreatorState(), {
    open: true,
    loreEntriesCache: prevCache,
  });
  closeVisitorAvatarOverlay();
  updateVisitorView(true);
}

function openVisitorCreatorForEdit(visitorId) {
  const v = getCustomVisitors().find(x => x && x.id === visitorId);
  if (!v) return;
  const m = getVisitorMembers(v)[0] || {};
  const prevCache = state.visitorCreator?.loreEntriesCache || [];
  state.visitorCreator = Object.assign(createEmptyVisitorCreatorState(), {
    open: true,
    editId: v.id,
    origName: v.name || '',
    name: v.name || '',
    origin: v.creatorMeta?.origin || '',
    prompt: v.creatorMeta?.prompt || '',
    unlockType: v.unlock?.type || 'none',
    themeIdx: Number(v.creatorMeta?.themeIdx) || 0,
    avatarUrl: getVisitorMemberAvatar(m) || v.customAvatar || '',
    loreEntriesCache: prevCache,
    generated: {
      subtitle: v.subtitle || '',
      quote: v.quote || '',
      handle: m.handle || v.handle || v.name || '',
      aliases: m.aliases || [v.name],
      loreKeys: m.loreKeys || [v.name],
      loreOrder: m.loreOrder || 130,
      loreContent: m.loreContent || '',
      openingStory: v.openingStory || '',
      mvuInitial: m.mvuInitial || buildVisitorMvuRecord(null),
    },
  });
  closeVisitorAvatarOverlay();
  updateVisitorView(true);
}

async function deleteCustomVisitorById(visitorId) {
  const customList = getCustomVisitors().slice();
  const idx = customList.findIndex(x => x && x.id === visitorId);
  if (idx < 0) return;
  const v = customList[idx];
  const ok = await uiConfirm(`确定要删除自定义异界来客「${v.name}」吗？\n这会移除该角色卡片，并同步从当前世界书与 MVU 变量中清理对应记录。`);
  if (!ok) return;
  state.visitorBusy = true;
  state.visitorStatus = `正在删除「${v.name}」并清理世界书条目...`;
  patchVisitorListLocal();
  try {
    await removeVisitorLorebookEntries(v);
    await removeVisitorFromMvuVariables(v);
    resetVisitorCustomAvatarById(v.id);
    customList.splice(idx, 1);
    setCustomVisitors(customList, v.id);
    await saveCustomVisitorsToStorage();
    rebuildVisitorsList();
    if (state.visitorStoryOpen === v.id) state.visitorStoryOpen = '';
    state.visitorStatus = `已删除自定义异界来客「${v.name}」`;
  } catch (e) {
    state.visitorStatus = '删除失败：' + e.message;
  } finally {
    state.visitorBusy = false;
    patchVisitorListLocal();
  }
}

async function syncSingleVisitorLorebook(visitorId) {
  const v = findVisitorById(visitorId);
  if (!v) return;
  state.visitorBusy = true;
  state.visitorStatus = `正在向当前酒馆主世界书导用写入「${v.name}」绿灯条目...`;
  patchVisitorStatusLocal();
  try {
    const res = await ensureVisitorLorebookEntries(v);
    state.visitorStatus = res.ok ? `📚 世界书导用成功：${res.msg}` : `⚠️ 世界书写入失败：${res.msg}`;
  } catch (e) {
    state.visitorStatus = '世界书写入异常：' + e.message;
  } finally {
    state.visitorBusy = false;
    patchVisitorStatusLocal();
  }
}

async function exportVisitorJsonToClipboard(visitorId) {
  const v = findVisitorById(visitorId);
  if (!v) return;
  const cleanCopy = JSON.parse(JSON.stringify(v));
  delete cleanCopy.isCustom;
  delete cleanCopy.creatorMeta;
  let strippedBase64 = false;
  if (String(cleanCopy.customAvatar || '').startsWith('data:')) { delete cleanCopy.customAvatar; strippedBase64 = true; }
  if (Array.isArray(cleanCopy.members)) {
    cleanCopy.members.forEach(m => {
      if (String(m?.customAvatar || '').startsWith('data:')) { delete m.customAvatar; strippedBase64 = true; }
    });
  }
  const text = JSON.stringify(cleanCopy, null, 2);
  const base64Tip = strippedBase64 ? '（已自动省略超长本地 Base64 头像保持文件整洁）' : '';
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      state.visitorStatus = `📦 已复制「${v.name}」标准异界 JSON 到剪贴板${base64Tip}`;
      patchVisitorStatusLocal();
      return;
    }
  } catch {}
  try {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = ctx.uiDoc.createElement('a');
    a.href = url;
    a.download = `${v.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    state.visitorStatus = `📦 已触发下载「${v.id}.json」`;
  } catch (e) {
    state.visitorStatus = '导出失败：' + e.message;
  }
  patchVisitorStatusLocal();
}

// =========================================================
// 视图渲染
// =========================================================
function buildVisitorListInnerHtml() {
  const openStory = state.visitorStoryOpen === true ? 'komaro' : String(state.visitorStoryOpen || '');
  const kw = String(state.visitorSearch || '').trim().toLowerCase();
  const visitors = ctx.CROSSOVER_VISITORS || [];
  const failedFiles = getVisitorsFailedFiles() || [];
  const allItems = visitors.map(v => ({
    v,
    members: getVisitorMembers(v),
    prog: getVisitorUnlockProgress(v),
  }));
  const filtered = kw
    ? allItems.filter(({ v, members }) => {
        const hay = [
          v.name, v.id, v.subtitle, v.quote, v.unlock?.title,
          ...members.flatMap(m => [m.name, m.mvuKey, ...(m.aliases || [])]),
        ].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(kw);
      })
    : allItems;

  const totalPages = Math.max(1, Math.ceil(filtered.length / VISITOR_PAGE_SIZE));
  const page = Math.max(1, Math.min(totalPages, Number(state.visitorPage) || 1));
  state.visitorPage = page;
  const start = (page - 1) * VISITOR_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + VISITOR_PAGE_SIZE);

  const renderCondBlock = (v, prog) => {
    const cfg = v.unlock || { type: 'none' };
    const barBg = v.barGradient || 'linear-gradient(90deg,#f472b6,#a78bfa)';
    if (prog.type === 'affOrHyp') {
      const affPct = Math.min(100, Math.round((prog.maxAff / prog.affGoal) * 100));
      const hypPct = Math.min(100, Math.round((prog.maxHyp / prog.hypGoal) * 100));
      return `
        <div style="margin-top:12px;padding:11px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #EEF2F6;">
          <div style="font-size:11.5px;font-weight:800;color:#334155;">${esc(cfg.title || '邂逅条件')}</div>
          <div class="vis-cond-item" style="font-size:11.5px;">
            <span style="color:#64748B;font-weight:600;">任一女主好感度 ≥ ${prog.affGoal}</span>
            <span style="color:${prog.maxAff >= prog.affGoal ? '#059669' : '#D97706'};font-weight:800;">${prog.maxAff} / ${prog.affGoal}</span>
          </div>
          <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${affPct}%;background:${barBg};"></div></div>
          <div class="vis-cond-item" style="margin-top:8px;font-size:11.5px;">
            <span style="color:#64748B;font-weight:600;">任一女主催眠度 ≥ ${prog.hypGoal}%</span>
            <span style="color:${prog.maxHyp >= prog.hypGoal ? '#059669' : '#7C3AED'};font-weight:800;">${prog.maxHyp}% / ${prog.hypGoal}%</span>
          </div>
          <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${hypPct}%;background:${barBg};"></div></div>
        </div>`;
    }
    if (prog.type === 'money') {
      const pct = Math.min(100, Math.round((prog.money / prog.moneyGoal) * 100));
      return `
        <div style="margin-top:12px;padding:11px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #EEF2F6;">
          <div style="font-size:11.5px;font-weight:800;color:#334155;">${esc(cfg.title || '邂逅条件')}</div>
          <div class="vis-cond-item" style="font-size:11.5px;">
            <span style="color:#64748B;font-weight:600;">持有金钱 ≥ ¥${prog.moneyGoal.toLocaleString()}${cfg.deductMoney ? '（触发扣除）' : ''}</span>
            <span style="color:${prog.money >= prog.moneyGoal ? '#059669' : (v.accent || '#4F46E5')};font-weight:800;">¥${prog.money.toLocaleString()} / ¥${prog.moneyGoal.toLocaleString()}</span>
          </div>
          <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${pct}%;background:${barBg};"></div></div>
        </div>`;
    }
    if (prog.type === 'hypnoLevel') {
      const pct = Math.min(100, Math.round((prog.level / prog.levelGoal) * 100));
      return `
        <div style="margin-top:12px;padding:11px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #EEF2F6;">
          <div style="font-size:11.5px;font-weight:800;color:#334155;">${esc(cfg.title || '邂逅条件')}</div>
          <div class="vis-cond-item" style="font-size:11.5px;">
            <span style="color:#64748B;font-weight:600;">催眠术等级 ≥ Lv.${prog.levelGoal}</span>
            <span style="color:${prog.level >= prog.levelGoal ? '#059669' : (v.accent || '#EC4899')};font-weight:800;">Lv.${prog.level} / Lv.${prog.levelGoal}</span>
          </div>
          <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${pct}%;background:${barBg};"></div></div>
        </div>`;
    }
    if (prog.type === 'tokens') {
      const pct = Math.min(100, Math.round((prog.tokens / (prog.tokenGoal + 1)) * 100));
      return `
        <div style="margin-top:12px;padding:11px 12px;border-radius:14px;background:#F8FAFC;border:1px solid #EEF2F6;">
          <div style="font-size:11.5px;font-weight:800;color:#334155;">${esc(cfg.title || '邂逅条件')}</div>
          <div class="vis-cond-item" style="font-size:11.5px;">
            <span style="color:#64748B;font-weight:600;">持有系统代币 &gt; ${prog.tokenGoal}</span>
            <span style="color:${prog.tokens > prog.tokenGoal ? '#059669' : (v.accent || '#4F46E5')};font-weight:800;">✦${prog.tokens.toLocaleString()} / &gt;${prog.tokenGoal.toLocaleString()}</span>
          </div>
          <div class="vis-bar" style="background:#E2E8F0;height:6px;"><div class="vis-bar-fill" style="width:${pct}%;background:${barBg};"></div></div>
        </div>`;
    }
    return '';
  };

  const cardsHtml = pageItems.length
    ? pageItems.map(({ v, members, prog }, idx) => {
        const btnBg = v.btnGradient || 'linear-gradient(135deg,#EC4899,#8B5CF6)';
        const avaHtml = members.length >= 2
          ? `<div class="vis-ava-duo ${prog.unlocked ? '' : 'locked'}">
               ${members.slice(0, 2).map(m => {
                 const u = getVisitorMemberAvatar(m);
                 return `<div class="vis-ava-mini" style="border-color:${v.borderColor || '#fff'};">${renderVisitorAvatarWithFallback(u, m.name, m.avatarChar, m.color, 16)}</div>`;
               }).join('')}
             </div>`
          : (() => {
              const m = members[0];
              const u = getVisitorMemberAvatar(m);
              return `<div class="vis-ava-wrap">
                <div class="vis-ava ${prog.unlocked ? '' : 'locked'}" style="border-color:${v.borderColor || '#EDE9FE'};box-shadow:0 6px 16px ${v.shadowColor || 'rgba(139,92,246,0.18)'};">
                  ${renderVisitorAvatarWithFallback(u, v.name, m?.avatarChar || v.name.slice(0, 1), m?.color || v.accent || '#8b5cf6', 22)}
                </div>
                <button type="button" class="vis-ava-edit-btn" data-visitor-ava-open="${esc(v.id)}" title="自定义头像">📷</button>
              </div>`;
            })();

        const actionsHtml = prog.unlocked
          ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
               <button class="vis-cta" style="margin-top:0;flex:1;min-width:110px;background:${btnBg};" data-visitor-story="${esc(v.id)}">${openStory === v.id ? '收起初遇记录' : '📖 重温初遇剧情'}</button>
               ${members.map(m => `<button class="vis-cta" style="margin-top:0;flex:1;min-width:86px;background:linear-gradient(135deg,#10B981,#059669);box-shadow:0 6px 16px rgba(16,185,129,0.28);" data-visitor-chat="${esc(m.mvuKey)}">💬 ${members.length > 1 ? `找${esc(m.name)}` : '微信找她'}</button>`).join('')}
             </div>`
          : `<button class="vis-cta" style="background:${btnBg};" data-visitor-trigger="${esc(v.id)}" ${!prog.eligible || state.visitorBusy ? 'disabled' : ''}>${state.visitorBusy ? esc(v.unlock?.ctaBusy || '正在载入联动剧情...') : prog.eligible ? esc(v.unlock?.ctaReady || `✨ 触发「${v.name}」初遇剧情`) : esc(v.unlock?.ctaLocked || '条件未达成')}</button>`;

        const manageToolsHtml = v.isCustom
          ? `<div class="vis-custom-tools">
               <button type="button" class="vis-tool-chip" data-visitor-edit="${esc(v.id)}">✏ 编辑人设/开场白</button>
               <button type="button" class="vis-tool-chip" data-visitor-sync-lore="${esc(v.id)}">📚 写入世界书</button>
               <button type="button" class="vis-tool-chip" data-visitor-export="${esc(v.id)}">📦 导出JSON</button>
               <button type="button" class="vis-tool-chip danger" data-visitor-delete="${esc(v.id)}">🗑 删除</button>
             </div>`
          : (prog.unlocked
            ? `<div class="vis-custom-tools">
                 <button type="button" class="vis-tool-chip" data-visitor-sync-lore="${esc(v.id)}">📚 刷新世界书条目</button>
               </div>`
            : '');

        return `
          <div class="vis-pass-card" ${idx > 0 ? 'style="margin-top:12px;"' : ''}>
            <div class="vis-row">
              ${avaHtml}
              <div style="flex:1;min-width:0;">
                <div style="font-size:16px;font-weight:800;color:#0F172A;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span>${esc(v.name)}</span>
                  ${v.isCustom ? `<span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:#EDE9FE;color:#6D28D9;">✨ 自建</span>` : ''}
                  <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;${prog.unlocked ? 'background:#DCFCE7;color:#15803D;' : 'background:#F1F5F9;color:#64748B;'}">${prog.unlocked ? '已加入日常' : '尚未相遇'}</span>
                </div>
                ${v.subtitle ? `<div style="font-size:11.5px;color:${v.accent || '#6D28D9'};font-weight:700;margin-top:3px;">${esc(v.subtitle)}</div>` : ''}
                ${v.quote ? `<div style="font-size:11.5px;color:#64748B;margin-top:4px;line-height:1.45;">${esc(v.quote)}</div>` : ''}
              </div>
            </div>
            ${renderCondBlock(v, prog)}
            ${actionsHtml}
            ${manageToolsHtml}
          </div>
          ${openStory === v.id ? `<div class="vis-reader-card" style="margin-bottom:12px;">${esc(formatVisitorStoryForReader(v.openingStory))}</div>` : ''}
        `;
      }).join('')
    : `<div class="ios-group-card" style="text-align:center;padding:28px 16px;color:#64748B;font-size:12.5px;">
         <div style="font-weight:700;color:#334155;margin-bottom:4px;">${kw ? `没有找到包含「${esc(state.visitorSearch)}」的来客` : '暂无可显示的异界来客'}</div>
         <div style="font-size:11.5px;">${kw ? '试试换个角色名、作品关键词或清空搜索' : '可以点击右上角「＋ 副API造人」或重新加载来客数据'}</div>
       </div>`;

  const pagerHtml = filtered.length > 0
    ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:8px 10px;border-radius:14px;background:#F8FAFC;border:1px solid #E2E8F0;">
         <button data-visitor-page="prev" ${page <= 1 ? 'disabled' : ''} style="display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 12px;border-radius:10px;border:1px solid ${page <= 1 ? '#E2E8F0' : '#CBD5E1'};background:${page <= 1 ? '#F1F5F9' : '#FFFFFF'};color:${page <= 1 ? '#94A3B8' : '#0F172A'};font-size:12px;font-weight:700;cursor:${page <= 1 ? 'default' : 'pointer'};">◀ 上一页</button>
         <div style="font-size:12px;font-weight:700;color:#475569;text-align:center;">第 <span style="color:#4F46E5;font-weight:800;">${page}</span> / ${totalPages} 页<span style="color:#94A3B8;font-weight:600;"> · 共 ${filtered.length} 位</span></div>
         <button data-visitor-page="next" ${page >= totalPages ? 'disabled' : ''} style="display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 12px;border-radius:10px;border:1px solid ${page >= totalPages ? '#E2E8F0' : '#CBD5E1'};background:${page >= totalPages ? '#F1F5F9' : '#FFFFFF'};color:${page >= totalPages ? '#94A3B8' : '#0F172A'};font-size:12px;font-weight:700;cursor:${page >= totalPages ? 'default' : 'pointer'};">下一页 ▶</button>
       </div>`
    : '';

  const failedBanner = failedFiles.length
    ? `<div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;padding:8px 10px;border-radius:10px;">
         <span>部分来客拉取失败：${esc(failedFiles.join('、'))}</span>
         <button data-visitor-reload="1" style="flex-shrink:0;padding:3px 9px;border-radius:8px;border:1px solid #F59E0B;background:#FFFFFF;color:#B45309;font-size:11px;font-weight:700;cursor:pointer;">重试</button>
       </div>`
    : '';

  return `${failedBanner}${cardsHtml}${pagerHtml}`;
}

function renderVisitorCreatorView() {
  const vc = ensureCreatorState();
  const theme = VISITOR_THEME_PRESETS[Number(vc.themeIdx) || 0] || VISITOR_THEME_PRESETS[0];
  const loreList = Array.isArray(vc.loreEntriesCache) ? vc.loreEntriesCache : [];
  const loreKw = String(vc.loreSearch || '').trim().toLowerCase();
  const filteredLore = loreKw
    ? loreList.filter(it => `${it.title} ${it.bookName} ${(it.keys || []).join(' ')}`.toLowerCase().includes(loreKw))
    : loreList;
  const selectedIds = Array.isArray(vc.selectedLoreIds) ? vc.selectedLoreIds : [];
  const gen = vc.generated;
  const storyPlainLen = gen?.openingStory ? gen.openingStory.replace(/<[^>]+>/g, '').replace(/\s+/g, '').length : 0;

  return `
    <div class="real-app-wrap white-bg">
      <div class="real-app-header">
        <div class="real-nav-left">
          <button class="real-back-btn" data-vc-close="1">${ICONS.back}<span>返回</span></button>
          <span class="real-nav-title">${vc.editId ? '编辑异界人物' : '副 API 造人工坊'}</span>
        </div>
        <span class="real-action-pill" style="background:#EDE9FE;color:#6D28D9;">✨ 副API + 世界书</span>
      </div>

      <div id="st-visitor-creator-scroll" class="real-app-scroll">
        <div id="st-vc-banner-slot">${buildCreatorBannerHtml(vc)}</div>

        <div class="vc-card">
          <div class="vc-sec-title">1. 基础资料与自定义头像</div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
            <div id="st-vc-ava-preview" class="vis-ava" style="width:62px;height:62px;border-color:${theme.borderColor};">
              ${renderVisitorAvatarWithFallback(vc.avatarUrl, vc.name || '新角色', (vc.name || '新').slice(0, 1), theme.accent, 22)}
            </div>
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;">
              <input id="st-vc-ava-file" type="file" accept="image/*" class="vc-inp" style="padding:4px 6px;font-size:11px;">
              <div style="display:flex;gap:5px;">
                <input id="st-vc-ava-url" type="text" class="vc-inp" value="${esc(vc.avatarUrlDraft || '')}" placeholder="或粘贴头像 URL..." style="padding:5px 8px;font-size:11px;">
                <button type="button" class="vc-btn-sm primary" data-vc-ava-url-apply="1">应用</button>
                <button id="st-vc-ava-clear-btn" type="button" class="vc-btn-sm ghost" data-vc-ava-clear="1" style="${vc.avatarUrl ? '' : 'display:none;'}">清空</button>
              </div>
            </div>
          </div>

          <label class="vc-lbl">角色名称（必填）</label>
          <input id="st-vc-name" type="text" class="vc-inp" value="${esc(vc.name || '')}" placeholder="例如：惠惠 / 时崎狂三 / 原创大小姐">

          <label class="vc-lbl">出处作品 / 身份定位（选填）</label>
          <input id="st-vc-origin" type="text" class="vc-inp" value="${esc(vc.origin || '')}" placeholder="例如：《为美好的世界献上祝福！》爆裂魔法红魔族少女">

          <label class="vc-lbl">身材资料、性格反差、口癖与开场白要求</label>
          <textarea id="st-vc-prompt" class="vc-ta" rows="4" placeholder="写明你想要的身材比例、穿搭细节、口癖、经典桥段或怎么在樱川/鹦川小岛遇到主角…（越详细，副 API 生成越精准还原）">${esc(vc.prompt || '')}</textarea>

          <div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap;">
            <div style="flex:1;min-width:130px;">
              <label class="vc-lbl" style="margin-top:0;">解锁条件</label>
              <select id="st-vc-unlock" class="vc-inp" style="padding:6px 8px;">
                <option value="none" ${vc.unlockType === 'none' ? 'selected' : ''}>✨ 免费随时触发</option>
                <option value="tokens" ${vc.unlockType === 'tokens' ? 'selected' : ''}>✦ 系统代币 &gt; 50</option>
                <option value="money" ${vc.unlockType === 'money' ? 'selected' : ''}>¥ 金钱 ≥ 50,000</option>
                <option value="affOrHyp" ${vc.unlockType === 'affOrHyp' ? 'selected' : ''}>💗 任一女主好感20/催眠15</option>
                <option value="hypnoLevel" ${vc.unlockType === 'hypnoLevel' ? 'selected' : ''}>🌀 催眠术 Lv.2</option>
              </select>
            </div>
            <div>
              <label class="vc-lbl" style="margin-top:0;">主题配色</label>
              <div style="display:flex;gap:6px;padding:4px 0;">
                ${VISITOR_THEME_PRESETS.map((t, idx) => `
                  <button type="button" class="vc-swatch ${Number(vc.themeIdx) === idx ? 'active' : ''}" data-vc-theme="${idx}" title="${esc(t.name)}" style="background:${t.btnGradient};"></button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="vc-card">
          <div class="vc-sec-title" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span>2. 世界书导用（参考 / 导入）</span>
            <span id="st-vc-lore-sel-badge" style="font-size:10.5px;font-weight:700;color:#6D28D9;">已选 ${selectedIds.length} 条酒馆条目</span>
          </div>
          <div style="font-size:11px;color:#64748B;line-height:1.45;margin-bottom:8px;">
            可勾选当前酒馆世界书条目，或上传/粘贴外部世界书 JSON（支持 SillyTavern World Info 或导出的异界 JSON），副 API 会吸收其中设定并在解锁时自动生成绿灯条目写回主世界书。
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <button type="button" class="vc-btn-sm primary" data-vc-load-lore="1">${loreList.length ? '🔄 刷新酒馆世界书' : '📚 读取当前酒馆世界书'}</button>
            ${loreList.length ? `<button type="button" class="vc-btn-sm ghost" data-vc-toggle-lore-picker="1">${vc.lorePickerOpen ? '收起条目列表' : `展开选择 (${loreList.length})`}</button>` : ''}
            <button id="st-vc-clear-lore-btn" type="button" class="vc-btn-sm ghost" data-vc-clear-lore-sel="1" style="${selectedIds.length ? '' : 'display:none;'}">清空已选</button>
          </div>

          ${vc.lorePickerOpen && loreList.length ? `
            <div class="vc-lore-box">
              <input id="st-vc-lore-search" type="text" class="vc-inp" value="${esc(vc.loreSearch || '')}" placeholder="筛选世界书条目名或关键词…" style="margin-bottom:6px;padding:5px 8px;font-size:11.5px;">
              <div class="vc-lore-list">
                ${filteredLore.slice(0, 60).map(it => {
                  const checked = selectedIds.includes(it.id);
                  return `
                    <button type="button" class="vc-lore-item ${checked ? 'checked' : ''}" data-vc-toggle-lore="${esc(it.id)}">
                      <span class="vc-lore-chk">${checked ? '✓' : '+'}</span>
                      <div style="flex:1;min-width:0;text-align:left;">
                        <div style="font-size:11.5px;font-weight:700;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.title)}</div>
                        <div style="font-size:10px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.bookName)}${it.keys.length ? ' · 词: ' + esc(it.keys.slice(0, 4).join('、')) : ''}</div>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <label class="vc-lbl">导入外部世界书文件 (.json / .txt) 或直接粘贴设定</label>
          <input id="st-vc-lore-file" type="file" accept=".json,.txt,.md" class="vc-inp" style="padding:5px 6px;font-size:11px;margin-bottom:6px;">
          <textarea id="st-vc-import-lore" class="vc-ta" rows="3" placeholder="可粘贴外部 SillyTavern 世界书 JSON、角色语料或设定文本作为参考…">${esc(vc.importLoreText || '')}</textarea>
          <div id="st-vc-import-detect-slot">${buildImportDetectHtml(vc.importLoreText)}</div>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <button type="button" class="vis-cta vc-theme-cta" style="margin-top:0;flex:1;background:${theme.btnGradient};" data-vc-generate="1" ${vc.busy ? 'disabled' : ''}>
            ${vc.busy ? '⏳ 副 API 双段生成中...' : (gen ? '🔄 用副 API 重新生成' : '✨ 副 API 一键生成（世界书 + 2000字开场白）')}
          </button>
          ${!gen ? `<button type="button" class="vc-btn-sm ghost" style="flex-shrink:0;padding:0 12px;" data-vc-manual-init="1" ${vc.busy ? 'disabled' : ''}>📝 手动填写</button>` : ''}
        </div>

        ${gen ? `
          <div class="vc-card">
            <div class="vc-sec-title" style="display:flex;align-items:center;justify-content:space-between;">
              <span>3. 生成结果预览与微调</span>
              <span id="st-vc-story-len-top" style="font-size:10.5px;color:#059669;font-weight:700;">开场白 ${storyPlainLen} 字</span>
            </div>

            <label class="vc-lbl">卡片副标题</label>
            <input id="st-vc-gen-sub" type="text" class="vc-inp" value="${esc(gen.subtitle || '')}">

            <label class="vc-lbl">招牌展示台词</label>
            <input id="st-vc-gen-quote" type="text" class="vc-inp" value="${esc(gen.quote || '')}">

            <div style="display:flex;gap:6px;">
              <div style="flex:1;">
                <label class="vc-lbl">微信/微博网名</label>
                <input id="st-vc-gen-handle" type="text" class="vc-inp" value="${esc(gen.handle || '')}">
              </div>
              <div style="flex:1;">
                <label class="vc-lbl">常用别名（逗号分隔）</label>
                <input id="st-vc-gen-aliases" type="text" class="vc-inp" value="${esc((gen.aliases || []).join('、'))}">
              </div>
            </div>

            <label class="vc-lbl">世界书绿灯触发关键词（顿号或逗号分隔）</label>
            <input id="st-vc-gen-keys" type="text" class="vc-inp" value="${esc((gen.loreKeys || []).join('、'))}">

            <label class="vc-lbl">绿灯世界书完整人设（含动态好感/催眠 EJS，共 <span id="st-vc-lore-len">${String(gen.loreContent || '').length}</span> 字）</label>
            <textarea id="st-vc-gen-lore" class="vc-ta" rows="7">${esc(gen.loreContent || '')}</textarea>

            <label class="vc-lbl">初遇长篇开场白（当前 <span id="st-vc-story-len-lbl">${storyPlainLen}</span> 字，支持 &lt;say name="角色" mood="情绪"&gt;）</label>
            <textarea id="st-vc-gen-story" class="vc-ta" rows="9">${esc(gen.openingStory || '')}</textarea>

            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
              <button type="button" class="vis-cta vc-theme-cta" style="margin-top:0;flex:1;min-width:140px;background:${theme.btnGradient};" data-vc-save-unlock="1" ${vc.busy ? 'disabled' : ''}>✨ 保存并立即解锁</button>
              <button type="button" class="vis-cta" style="margin-top:0;flex:1;min-width:110px;background:linear-gradient(135deg,#475569,#334155);box-shadow:none;" data-vc-save-only="1" ${vc.busy ? 'disabled' : ''}>💾 仅保存到列表</button>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderVisitor() {
  if (state.visitorCreator?.open) {
    return renderVisitorCreatorView();
  }
  const visitors = ctx.CROSSOVER_VISITORS || [];
  const unlockedCount = visitors.filter(v => getVisitorUnlockProgress(v).unlocked).length;
  const totalCount = visitors.length;
  const hasSearch = Boolean(String(state.visitorSearch || '').trim());

  return `
    <div class="real-app-wrap white-bg" style="position:relative;">
      <div class="real-app-header">
        <div class="real-nav-left">
          <button class="real-back-btn" data-open-app="home">${ICONS.back}<span>桌面</span></button>
          <span class="real-nav-title">异界来客</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span id="st-visitor-count-pill" class="real-action-pill" style="${unlockedCount > 0 ? 'background:#DCFCE7;color:#15803D;' : ''}">${unlockedCount}/${totalCount}</span>
          <button type="button" class="real-action-pill" data-visitor-open-creator="1" style="background:linear-gradient(135deg,#6D28D9,#EC4899);color:#FFFFFF;border:none;cursor:pointer;font-weight:800;">＋ 副API造人</button>
        </div>
      </div>
      <div style="padding:8px 14px;background:#FFFFFF;border-bottom:1px solid #F1F5F9;flex-shrink:0;">
        <div style="display:flex;align-items:center;gap:8px;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:12px;padding:6px 10px;">
          <span style="display:inline-flex;color:#94A3B8;flex-shrink:0;">${ICONS.search}</span>
          <input id="st-visitor-search" type="text" value="${esc(state.visitorSearch || '')}" placeholder="搜索来客名字、作品或关键词…" style="flex:1;min-width:0;border:none;outline:none;background:transparent;font-size:12.5px;color:#0F172A;">
          <button id="st-visitor-clear-search-btn" data-visitor-clear-search="1" title="清空搜索" style="${hasSearch ? '' : 'display:none;'}border:none;background:#CBD5E1;color:#FFFFFF;width:18px;height:18px;border-radius:999px;font-size:11px;line-height:18px;padding:0;cursor:pointer;flex-shrink:0;">×</button>
        </div>
      </div>
      <div id="st-visitor-scroll" class="real-app-scroll">
        <div id="st-visitor-status-slot">${buildStatusBannerHtml()}</div>
        <div id="st-visitor-list-body">${buildVisitorListInnerHtml()}</div>
        <div class="ios-group-card" style="font-size:12px;line-height:1.7;color:#475569;margin-top:12px;">
          <div style="font-weight:800;color:#0F172A;margin-bottom:5px;">📋 解锁通行证 &amp; 副API造人说明</div>
          <div>1. 自动向当前世界书写入对应角色的绿灯（关键词触发）人设条目</div>
          <div>2. 在 MVU 变量「其他角色」中同步建立角色档案</div>
          <div>3. 将长篇初遇剧情写入酒馆正文，正式开启联动互动</div>
          <div>4. 点击右上角「＋ 副API造人」可导用世界书生成全新角色，点击任意角色头像右下角 📷 可随时更换自定义头像</div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================
// 事件绑定与点击委托
// =========================================================
function bindEvents() {
  if (state.activeApp !== 'visitor') return;

  const bindVal = (id, cb) => {
    const el = $id(id);
    if (el) el.addEventListener('input', e => cb(e.target.value));
  };

  // 搜索框：局部无损更新列表与清空按钮，绝不销毁输入框、不打断 IME 拼音候选词
  const visSearch = $id('st-visitor-search');
  if (visSearch) {
    const updateVisitorList = val => {
      state.visitorSearch = val;
      state.visitorPage = 1;
      const listEl = $id('st-visitor-list-body');
      if (listEl) listEl.innerHTML = buildVisitorListInnerHtml();
      const clrBtn = $id('st-visitor-clear-search-btn');
      if (clrBtn) clrBtn.style.display = String(val || '').trim() ? '' : 'none';
    };
    visSearch.addEventListener('input', e => {
      if (e.isComposing || focusShield.isComposing) return;
      updateVisitorList(e.target.value);
    });
    visSearch.addEventListener('compositionend', e => updateVisitorList(e.target.value));
  }

  // 若快捷自定义头像弹窗正处于打开状态，确保浮层已挂载并绑定事件
  if (state.visitorAvatarTarget && !state.visitorCreator?.open) {
    mountVisitorAvatarOverlay();
  }

  // 造人工坊表单与文件导入绑定
  const vc = state.visitorCreator;
  if (vc && vc.open) {
    bindVal('st-vc-name', v => { vc.name = v; });
    bindVal('st-vc-origin', v => { vc.origin = v; });
    bindVal('st-vc-prompt', v => { vc.prompt = v; });
    bindVal('st-vc-ava-url', v => { vc.avatarUrlDraft = v; });
    bindVal('st-vc-import-lore', v => {
      vc.importLoreText = v;
      const slot = $id('st-vc-import-detect-slot');
      if (slot) slot.innerHTML = buildImportDetectHtml(v);
    });

    const vcUnlock = $id('st-vc-unlock');
    if (vcUnlock) vcUnlock.addEventListener('change', e => { vc.unlockType = e.target.value || 'none'; });

    const vcAvaFile = $id('st-vc-ava-file');
    if (vcAvaFile) {
      vcAvaFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          vc.avatarUrl = await compressImageFile(file, 220, 0.86);
          vc.error = '';
          const theme = VISITOR_THEME_PRESETS[Number(vc.themeIdx) || 0] || VISITOR_THEME_PRESETS[0];
          const prevEl = $id('st-vc-ava-preview');
          if (prevEl) prevEl.innerHTML = renderVisitorAvatarWithFallback(vc.avatarUrl, vc.name || '新角色', (vc.name || '新').slice(0, 1), theme.accent, 22);
          const clrBtn = $id('st-vc-ava-clear-btn');
          if (clrBtn) clrBtn.style.display = '';
          patchCreatorBannerLocal();
        } catch (err) {
          uiAlert('头像上传失败：' + err.message);
        }
      });
    }

    const vcLoreFile = $id('st-vc-lore-file');
    if (vcLoreFile) {
      vcLoreFile.addEventListener('change', async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const fullText = String(await file.text() || '');
          const parsed = parseImportedLoreOrVisitorText(fullText);
          if (parsed.kind === 'worldbook_json') {
            vc.importLoreText = parsed.text.slice(0, 60000);
            vc.stepText = `✓ 已完整解析外部世界书文件「${file.name}」（提取 ${parsed.count} 条设定）`;
          } else if (parsed.kind === 'visitor_json') {
            vc.importLoreText = fullText;
            vc.stepText = `✓ 已识别标准异界人物 JSON「${parsed.visitor.name}」，可点击下方按钮一键载入预览`;
          } else {
            vc.importLoreText = fullText.slice(0, 60000);
            vc.stepText = `✓ 已载入设定文本「${file.name}」`;
          }
          vc.error = '';
          const ta = $id('st-vc-import-lore');
          if (ta) ta.value = vc.importLoreText;
          const slot = $id('st-vc-import-detect-slot');
          if (slot) slot.innerHTML = buildImportDetectHtml(vc.importLoreText);
          patchCreatorBannerLocal();
        } catch (err) {
          uiAlert('读取世界书文件失败：' + err.message);
        }
      });
    }

    const vcLoreSearch = $id('st-vc-lore-search');
    if (vcLoreSearch) {
      const filterLoreDom = val => {
        vc.loreSearch = val;
        const kw = String(val || '').trim().toLowerCase();
        $qa('.vc-lore-item').forEach(btn => {
          const txt = (btn.textContent || '').toLowerCase();
          btn.style.display = (!kw || txt.includes(kw)) ? '' : 'none';
        });
      };
      vcLoreSearch.addEventListener('input', e => {
        if (e.isComposing || focusShield.isComposing) return;
        filterLoreDom(e.target.value);
      });
      vcLoreSearch.addEventListener('compositionend', e => filterLoreDom(e.target.value));
    }

    if (vc.generated) {
      const splitList = s => Array.from(new Set(String(s || '').split(/[、,，\n]+/).map(x => x.trim()).filter(Boolean)));
      bindVal('st-vc-gen-sub', v => { vc.generated.subtitle = v; });
      bindVal('st-vc-gen-quote', v => { vc.generated.quote = v; });
      bindVal('st-vc-gen-handle', v => { vc.generated.handle = v; });
      bindVal('st-vc-gen-aliases', v => { vc.generated.aliases = splitList(v); });
      bindVal('st-vc-gen-keys', v => { vc.generated.loreKeys = splitList(v); });
      bindVal('st-vc-gen-lore', v => {
        vc.generated.loreContent = v;
        const lenEl = $id('st-vc-lore-len');
        if (lenEl) lenEl.textContent = String(String(v || '').length);
      });
      bindVal('st-vc-gen-story', v => {
        vc.generated.openingStory = v;
        const plainLen = String(v || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
        const topEl = $id('st-vc-story-len-top');
        if (topEl) topEl.textContent = `开场白 ${plainLen} 字`;
        const lblEl = $id('st-vc-story-len-lbl');
        if (lblEl) lblEl.textContent = String(plainLen);
      });
    }
  }
}

async function handleClick(e) {
  const rawTarget = e?.target;
  const elTarget = rawTarget && rawTarget.nodeType === 1 ? rawTarget : rawTarget?.parentElement;
  if (!elTarget || typeof elTarget.closest !== 'function') return false;
  const target = elTarget.closest(VISITOR_CLICK_SELECTOR);
  if (!target) return false;

  // 1) 异界来客列表与通行证交互
  if (target.dataset.visitorPage) {
    const dir = target.dataset.visitorPage;
    const cur = Number(state.visitorPage) || 1;
    state.visitorPage = dir === 'prev' ? Math.max(1, cur - 1) : cur + 1;
    const listEl = $id('st-visitor-list-body');
    if (listEl) listEl.innerHTML = buildVisitorListInnerHtml();
    const scrollEl = $id('st-visitor-scroll');
    if (scrollEl) scrollEl.scrollTop = 0;
    return true;
  }
  if (target.dataset.visitorClearSearch) {
    state.visitorSearch = '';
    state.visitorPage = 1;
    const inp = $id('st-visitor-search');
    if (inp) inp.value = '';
    const clrBtn = $id('st-visitor-clear-search-btn');
    if (clrBtn) clrBtn.style.display = 'none';
    patchVisitorListLocal();
    return true;
  }
  if (target.dataset.visitorReload) {
    state.visitorStatus = '正在重新加载异界来客数据…';
    patchVisitorStatusLocal();
    await loadVisitorsData(true);
    const failed = getVisitorsFailedFiles() || [];
    state.visitorStatus = failed.length ? '' : '已重新加载全部异界来客';
    patchVisitorListLocal();
    return true;
  }
  if (target.dataset.visitorTrigger) {
    await triggerVisitorUnlock(target.dataset.visitorTrigger, false);
    return true;
  }
  if (target.dataset.visitorStory !== undefined) {
    const key = target.dataset.visitorStory;
    state.visitorStoryOpen = (state.visitorStoryOpen === key) ? '' : key;
    patchVisitorListLocal();
    return true;
  }
  if (target.dataset.visitorChat) {
    ensureDynamicContacts();
    const who = target.dataset.visitorChat;
    const aliases = findVisitorAliasesForName(who);
    const sess = state.chatData.contacts.find(c => c.type === 'single' && (c.name === who || aliases.includes(c.name)));
    if (sess) {
      closeVisitorAvatarOverlay();
      sess.hiddenInChatList = false;
      sess.unread = 0;
      saveChatData();
      state.activeApp = 'chat';
      state.activeChatId = sess.id;
      render();
    } else {
      state.visitorStatus = `尚未与「${who}」添加微信好友，先在正文互动中要到微信吧～`;
      patchVisitorStatusLocal();
    }
    return true;
  }

  // 2) 快捷自定义头像浮层（全程独立浮层局部渲染，不重建列表）
  if (target.dataset.visitorOpenCreator) {
    releaseInputLock();
    openVisitorCreatorForNew();
    return true;
  }
  if (target.dataset.visitorAvaOpen) {
    releaseInputLock();
    state.visitorAvatarTarget = target.dataset.visitorAvaOpen;
    state.visitorAvatarUrlDraft = '';
    mountVisitorAvatarOverlay();
    return true;
  }
  if (target.dataset.visitorAvaClose) {
    releaseInputLock();
    closeVisitorAvatarOverlay();
    return true;
  }
  if (target.dataset.visitorAvaSaveUrl) {
    const u = String($id('st-vis-ava-url')?.value || state.visitorAvatarUrlDraft || '').trim();
    if (u && state.visitorAvatarTarget) {
      applyVisitorCustomAvatarById(state.visitorAvatarTarget, u);
      state.visitorAvatarUrlDraft = '';
      state.visitorStatus = '✓ 已应用自定义头像链接（已写入 IndexedDB 并全站同步）';
      mountVisitorAvatarOverlay();
      patchVisitorListLocal();
    }
    return true;
  }
  if (target.dataset.visitorAvaReset) {
    if (state.visitorAvatarTarget) {
      resetVisitorCustomAvatarById(state.visitorAvatarTarget);
      state.visitorStatus = '已恢复默认头像';
      mountVisitorAvatarOverlay();
      patchVisitorListLocal();
    }
    return true;
  }

  // 3) 自定义来客卡片工具栏
  if (target.dataset.visitorEdit) {
    releaseInputLock();
    openVisitorCreatorForEdit(target.dataset.visitorEdit);
    return true;
  }
  if (target.dataset.visitorSyncLore) {
    await syncSingleVisitorLorebook(target.dataset.visitorSyncLore);
    return true;
  }
  if (target.dataset.visitorExport) {
    await exportVisitorJsonToClipboard(target.dataset.visitorExport);
    return true;
  }
  if (target.dataset.visitorDelete) {
    await deleteCustomVisitorById(target.dataset.visitorDelete);
    return true;
  }

  // 4) 副 API 造人工坊内部事件（尽可能原位局部 DOM 更新）
  if (target.dataset.vcClose) {
    releaseInputLock();
    ensureCreatorState().open = false;
    updateVisitorView(true);
    return true;
  }
  if (target.dataset.vcAvaUrlApply) {
    const vc = ensureCreatorState();
    const urlInp = $id('st-vc-ava-url');
    const u = String(urlInp?.value || vc.avatarUrlDraft || '').trim();
    if (u) {
      vc.avatarUrl = u;
      vc.avatarUrlDraft = '';
      if (urlInp) urlInp.value = '';
      const theme = VISITOR_THEME_PRESETS[Number(vc.themeIdx) || 0] || VISITOR_THEME_PRESETS[0];
      const prevEl = $id('st-vc-ava-preview');
      if (prevEl) prevEl.innerHTML = renderVisitorAvatarWithFallback(vc.avatarUrl, vc.name || '新角色', (vc.name || '新').slice(0, 1), theme.accent, 22);
      const clrBtn = $id('st-vc-ava-clear-btn');
      if (clrBtn) clrBtn.style.display = '';
    }
    return true;
  }
  if (target.dataset.vcAvaClear) {
    const vc = ensureCreatorState();
    vc.avatarUrl = '';
    const theme = VISITOR_THEME_PRESETS[Number(vc.themeIdx) || 0] || VISITOR_THEME_PRESETS[0];
    const prevEl = $id('st-vc-ava-preview');
    if (prevEl) prevEl.innerHTML = renderVisitorAvatarWithFallback('', vc.name || '新角色', (vc.name || '新').slice(0, 1), theme.accent, 22);
    const clrBtn = $id('st-vc-ava-clear-btn');
    if (clrBtn) clrBtn.style.display = 'none';
    return true;
  }
  if (target.dataset.vcTheme !== undefined) {
    const vc = ensureCreatorState();
    const nextIdx = Number(target.dataset.vcTheme) || 0;
    vc.themeIdx = nextIdx;
    const theme = VISITOR_THEME_PRESETS[nextIdx] || VISITOR_THEME_PRESETS[0];
    $qa('.vc-swatch').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.vcTheme) === nextIdx);
    });
    const prevEl = $id('st-vc-ava-preview');
    if (prevEl) {
      prevEl.style.borderColor = theme.borderColor;
      if (!vc.avatarUrl) {
        prevEl.innerHTML = renderVisitorAvatarWithFallback('', vc.name || '新角色', (vc.name || '新').slice(0, 1), theme.accent, 22);
      }
    }
    $qa('.vc-theme-cta').forEach(btn => { btn.style.background = theme.btnGradient; });
    return true;
  }
  if (target.dataset.vcLoadLore) {
    await loadCreatorLorebookOptions();
    return true;
  }
  if (target.dataset.vcToggleLorePicker) {
    const vc = ensureCreatorState();
    vc.lorePickerOpen = !vc.lorePickerOpen;
    updateVisitorView(false);
    return true;
  }
  if (target.dataset.vcClearLoreSel) {
    const vc = ensureCreatorState();
    vc.selectedLoreIds = [];
    $qa('.vc-lore-item.checked').forEach(btn => {
      btn.classList.remove('checked');
      const chk = btn.querySelector('.vc-lore-chk');
      if (chk) chk.textContent = '+';
    });
    const badge = $id('st-vc-lore-sel-badge');
    if (badge) badge.textContent = '已选 0 条酒馆条目';
    const clrBtn = $id('st-vc-clear-lore-btn');
    if (clrBtn) clrBtn.style.display = 'none';
    return true;
  }
  if (target.dataset.vcToggleLore) {
    const vc = ensureCreatorState();
    const lid = target.dataset.vcToggleLore;
    const arr = Array.isArray(vc.selectedLoreIds) ? vc.selectedLoreIds : [];
    const idx = arr.indexOf(lid);
    let nowChecked = false;
    if (idx >= 0) {
      arr.splice(idx, 1);
      nowChecked = false;
    } else {
      arr.push(lid);
      nowChecked = true;
    }
    vc.selectedLoreIds = arr;
    target.classList.toggle('checked', nowChecked);
    const chk = target.querySelector('.vc-lore-chk');
    if (chk) chk.textContent = nowChecked ? '✓' : '+';
    const badge = $id('st-vc-lore-sel-badge');
    if (badge) badge.textContent = `已选 ${arr.length} 条酒馆条目`;
    const clrBtn = $id('st-vc-clear-lore-btn');
    if (clrBtn) clrBtn.style.display = arr.length ? '' : 'none';
    return true;
  }
  if (target.dataset.vcApplyImportedVisitor) {
    const vc = ensureCreatorState();
    const parsed = parseImportedLoreOrVisitorText(vc.importLoreText);
    if (parsed.kind === 'visitor_json' && parsed.visitor) {
      const iv = parsed.visitor;
      const m0 = Array.isArray(iv.members) && iv.members[0] ? iv.members[0] : iv;
      vc.name = String(iv.name || vc.name || '').trim();
      vc.unlockType = iv.unlock?.type || 'none';
      if (iv.customAvatar || m0.customAvatar) vc.avatarUrl = iv.customAvatar || m0.customAvatar;
      vc.generated = {
        subtitle: String(iv.subtitle || '').trim(),
        quote: String(iv.quote || '').trim(),
        handle: String(m0.handle || iv.handle || iv.name || '').trim(),
        aliases: Array.isArray(m0.aliases) && m0.aliases.length ? m0.aliases : [vc.name],
        loreKeys: Array.isArray(m0.loreKeys) && m0.loreKeys.length ? m0.loreKeys : [vc.name],
        loreOrder: Number(m0.loreOrder) || (130 + getCustomVisitors().length),
        loreContent: String(m0.loreContent || '').trim(),
        openingStory: String(iv.openingStory || '').trim(),
        mvuInitial: m0.mvuInitial || buildVisitorMvuRecord(null),
      };
      vc.stepText = `✓ 已直接载入「${vc.name}」的完整人设、世界书与开场白，可预览微调后保存！`;
      vc.error = '';
      updateVisitorView(false);
    }
    return true;
  }
  if (target.dataset.vcGenerate) {
    releaseInputLock();
    await generateCustomVisitorWithSubApi();
    return true;
  }
  if (target.dataset.vcManualInit) {
    const vc = ensureCreatorState();
    const nm = String(vc.name || '').trim() || '新异界来客';
    vc.name = nm;
    const parsed = parseImportedLoreOrVisitorText(vc.importLoreText);
    const bodySeed = parsed.text || `角色档案:\n  基本信息:\n    姓名: ${nm}\n    身份: ${vc.origin || '樱川联动角色'}\n  外貌与身材:\n    - 在此填写身高、发型、穿搭与身材细节\n  核心性格与语料:\n    - ${vc.prompt || '在此填写性格反差与经典台词'}`;
    vc.generated = {
      subtitle: `${vc.origin || '自定义异界'}联动 · ${nm}`,
      quote: `“你好，我是${nm}！”`,
      handle: nm,
      aliases: [nm],
      loreKeys: Array.from(new Set([nm, ...(parsed.keys || [])])),
      loreOrder: 130 + getCustomVisitors().length,
      loreContent: composeCustomVisitorLoreContent(nm, [nm], bodySeed, {}),
      openingStory: '',
      mvuInitial: buildVisitorMvuRecord(null),
    };
    vc.stepText = '已初始化手动编辑模板（已自动嵌入动态好感/催眠 EJS 框架），填写完世界书和开场白后即可保存！';
    vc.error = '';
    updateVisitorView(false);
    return true;
  }
  if (target.dataset.vcSaveUnlock) {
    releaseInputLock();
    await saveCustomVisitorFromCreator(true);
    return true;
  }
  if (target.dataset.vcSaveOnly) {
    releaseInputLock();
    await saveCustomVisitorFromCreator(false);
    return true;
  }

  return false;
}

function onUnmount() {
  state.visitorAvatarTarget = '';
  state.visitorAvatarUrlDraft = '';
  clearOverlayLayer('visitor');
}

function refreshView() {
  if (!state.isOpen || state.activeApp !== 'visitor') return;
  if (state.visitorCreator?.open) {
    updateVisitorView(false);
  } else {
    patchVisitorListLocal();
    if (state.visitorAvatarTarget) mountVisitorAvatarOverlay();
  }
}

return {
  renderVisitor,
  buildVisitorListInnerHtml,
  composeCustomVisitorLoreContent,
  parseImportedLoreOrVisitorText,
  refreshView,
  handleClick,
  bindEvents,
  onUnmount,
  cleanup: onUnmount,
};
