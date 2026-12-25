'use strict';
const {
  FIXED_CHAR_NAMES, ICONS, state, saveJSON, syncPhoneToChatMetadata, parseGameTime,
  tryParseJsonSafe, callSubApi, getCharRecord, getOtherCharNames, sanitizePromptText,
  getRecentStoryContext, retrieveBrainMemories, retrieveAcuSummaries,
  isCharWechatUnlocked, formatRichCharStateForSocial, getTavernUserIdentity,
  esc, getCharColor, getGameDateKey, appendToTavernInput, render, $id, $q,
  renderPersonAvatar, getCurrentPeriod, getPrimaryEventNameForDate, sliceStoryKeepEnding,
  compressImageFile, uiAlert, uiConfirm, releaseInputLock, reclaimInputFocus, focusShield,
  DEFAULT_PYQ_PROMPT, openCharWechatChat,
} = ctx;

// =========================================================
// 微信朋友圈 App（高拟真原生布局 · 仅限微信好友 · 可见分组 · 自由活人感）
// =========================================================

const COVER_PRESETS = [
  { id: 'sunset', label: '樱川黄昏', cls: 'pyq-hero-preset-sunset', deco: '樱川市 · 放学后的晚风' },
  { id: 'harbor', label: '临海灯塔', cls: 'pyq-hero-preset-harbor', deco: '海滨步道 · 夜色渐深' },
  { id: 'glasshouse', label: '玻璃花房', cls: 'pyq-hero-preset-glasshouse', deco: '午后光线 · 静谧一角' },
  { id: 'midnight', label: '深夜霓虹', cls: 'pyq-hero-preset-midnight', deco: '此刻在线 · 晚安樱川' },
];

// 本地 UI 态（不进存档）
const ui = {
  loading: false,
  reactingId: null,
  filterMode: 'all',      // 'all' | 'only_me'
  profileChar: '',        // 非空表示正在查看某位好友的个人朋友圈相册
  openActionPostId: '',   // 展开 ·· 操作浮层的动态 ID
  commentPostId: '',      // 打开评论输入框的动态 ID
  commentReplyTo: '',     // 评论回复对象（空=直接评论动态）
  commentDraft: '',
  commentJustOpened: false,
  composeOpen: false,
  composeText: '',
  composeLoc: '',
  composeImgDescDraft: '',
  composeImgUrlDraft: '',
  composeImages: [],      // [{ type:'desc'|'img', text, url }]
  composeVis: 'public',   // 'public' | 'include' | 'exclude'
  composeVisList: [],
  coverModalOpen: false,
  coverUrlDraft: '',
  sigDraft: '',
  notifOpen: false,
  lightbox: null,         // { type, url, text, tone, author, time }
  highlightPostId: '',
  toast: '',
  toastErr: false,
  toastTimer: null,
};

function showToast(msg, isErr = false) {
  ui.toast = String(msg || '');
  ui.toastErr = Boolean(isErr);
  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    ui.toast = '';
    ui.toastErr = false;
    ui.toastTimer = null;
    if (state.isOpen && state.activeApp === 'chat' && state.chatTab === 'moments') render();
  }, 3600);
}

function ensureMomentsData() {
  if (!state.momentsData || typeof state.momentsData !== 'object') {
    state.momentsData = {
      posts: [],
      notifications: [],
      coverPreset: 'sunset',
      customCoverUrl: '',
      signature: '',
    };
  }
  const md = state.momentsData;
  if (!Array.isArray(md.posts)) md.posts = [];
  if (!Array.isArray(md.notifications)) md.notifications = [];
  if (!md.coverPreset) md.coverPreset = 'sunset';
  if (typeof md.customCoverUrl !== 'string') md.customCoverUrl = '';
  if (typeof md.signature !== 'string') md.signature = '';
  return md;
}

function saveMomentsData() {
  ensureMomentsData();
  syncPhoneToChatMetadata();
}

function getUnreadNotifCount() {
  const md = ensureMomentsData();
  return md.notifications.filter(n => n && !n.read).length;
}

function isSubViewOpen() {
  return Boolean(ui.composeOpen || ui.profileChar);
}

function getUserDisplayName() {
  const id = typeof getTavernUserIdentity === 'function' ? getTavernUserIdentity() : null;
  const n = String(id?.name || '').trim();
  return n && n !== 'User' ? n : '我';
}

function getWechatFriendNames() {
  const out = [];
  const seen = new Set();
  const pushName = raw => {
    const n = String(raw || '').trim();
    if (!n || n === '我' || seen.has(n)) return;
    seen.add(n);
    out.push(n);
  };
  const contacts = Array.isArray(state.chatData?.contacts) ? state.chatData.contacts : [];
  for (const c of contacts) {
    if (c && c.type === 'single' && c.name) pushName(c.name);
  }
  const allKnown = [...FIXED_CHAR_NAMES, ...getOtherCharNames()];
  for (const name of allKnown) {
    if (isCharWechatUnlocked(name)) pushName(name);
  }
  return out;
}

function resolveFriendName(raw, allowedList) {
  const txt = String(raw || '').trim();
  if (!txt) return '';
  if (txt === '我' || txt === getUserDisplayName()) return '我';
  if (allowedList.includes(txt)) return txt;
  for (const f of allowedList) {
    if (f.endsWith(txt) || txt.includes(f) || (f.length >= 2 && txt === f.slice(-2))) {
      return f;
    }
  }
  return '';
}

function pickPhotoTone(text, isSecret = false) {
  const s = String(text || '');
  if (isSecret || /(黑丝|白丝|丝袜|蕾丝|内衣|胖次|裙底|锁骨|自拍|对镜|床|浴|腿|红晕|领口|拉链|睡衣)/.test(s)) return 'pyq-tone-intimate';
  if (/(夜|深夜|晚|路灯|月|星|黑|灯塔|酒吧|霓虹|KTV|影院|网咖|暗)/.test(s)) return 'pyq-tone-night';
  if (/(咖啡|奶茶|蛋糕|拉面|饭|炸鸡|烤|甜品|便利店|早饭|夕阳|黄昏|落日|暖)/.test(s)) return 'pyq-tone-warm';
  if (/(樱|粉|花|甜|草莓|猫|兔|发卡|蝴蝶结|大头贴)/.test(s)) return 'pyq-tone-sakura';
  if (/(海|蓝天|操场|风|树|泳池|云|天台|晴|雨|窗)/.test(s)) return 'pyq-tone-fresh';
  return 'pyq-tone-film';
}

function normalizeImageItem(raw, isSecret = false) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return null;
    if (/^(https?:\/\/|data:image\/)/i.test(t)) {
      return { type: 'img', url: t, text: '', blurred: false, revealed: true };
    }
    const cleanText = t.replace(/^[\[【(（]?(?:图片|配图|照片|图)[：:\s]*/i, '').replace(/[\]】)）]$/, '').trim();
    if (!cleanText) return null;
    return {
      type: 'desc',
      url: '',
      text: cleanText,
      blurred: Boolean(isSecret && /(丝袜|黑丝|白丝|内衣|胖次|腿|裙|自拍|浴|睡衣|床|胸|锁骨|红痕|镜子)/.test(cleanText)),
      revealed: false,
    };
  }
  if (typeof raw === 'object') {
    const url = String(raw.url || '').trim();
    const text = String(raw.text || raw.desc || raw.caption || '').trim();
    if (!url && !text) return null;
    const isBlur = Boolean(raw.blurred || raw.private || raw.flash);
    return {
      type: url ? 'img' : 'desc',
      url,
      text,
      blurred: isBlur,
      revealed: Boolean(raw.revealed || !isBlur),
    };
  }
  return null;
}

function getVisibleFriendsForPost(post, allFriends) {
  if (!post) return allFriends;
  if (post.visibility === 'only_me') {
    return post.isMe ? [] : [post.author].filter(n => allFriends.includes(n));
  }
  if (post.visibility === 'include') {
    const allow = new Set(Array.isArray(post.visibleList) ? post.visibleList : []);
    return allFriends.filter(f => allow.has(f));
  }
  if (post.visibility === 'exclude') {
    const block = new Set(Array.isArray(post.visibleList) ? post.visibleList : []);
    return allFriends.filter(f => !block.has(f));
  }
  return allFriends;
}

function pushNotification(item) {
  const md = ensureMomentsData();
  md.notifications.unshift({
    id: 'n_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    postId: item.postId || '',
    actor: item.actor || '',
    kind: item.kind || 'comment',
    text: String(item.text || '').slice(0, 80),
    time: item.time || parseGameTime().timeStr,
    read: false,
  });
  if (md.notifications.length > 40) md.notifications = md.notifications.slice(0, 40);
}

// =========================================================
// AI 生成引擎：刷好友朋友圈 & 互动回复（自由开放无八股）
// =========================================================

async function generateMomentsFeed(focusChar = '') {
  if (ui.loading) return;
  const friends = getWechatFriendNames();
  if (!friends.length) {
    showToast('通讯录里还没有微信好友，先在正文加角色微信吧', true);
    render();
    return;
  }
  const reqSaveKey = state.currentSaveKey;
  ui.loading = true;
  render();
  try {
    const md = ensureMomentsData();
    const parsed = parseGameTime();
    const period = typeof getCurrentPeriod === 'function' ? getCurrentPeriod(parsed) : '';
    const eventToday = typeof getPrimaryEventNameForDate === 'function'
      ? (getPrimaryEventNameForDate(parsed.year, parsed.month, parsed.day) || '')
      : '';
    const world = state.statData?.世界 || {};
    const suspicion = Number(world.公众怀疑度) || 0;
    const myName = getUserDisplayName();

    const targetList = focusChar && friends.includes(focusChar) ? [focusChar] : friends;
    const storyCtx = sliceStoryKeepEnding(
      await getRecentStoryContext(Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10))),
      15000
    );
    const queryTxt = [
      focusChar || friends.join(' '),
      world.当前地点 || '',
      eventToday,
      '朋友圈 微信 熟人 角色人设 近期事件',
      storyCtx.slice(-500),
    ].filter(Boolean).join(' ');

    const [brainMem, acu] = await Promise.all([
      retrieveBrainMemories({ members: friends, queryText: queryTxt, maxPersona: 10, maxMemories: 6 }),
      retrieveAcuSummaries({ members: friends, queryText: queryTxt, storySnippet: storyCtx.slice(-600) }),
    ]);
    const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');

    const friendStates = friends
      .map(name => formatRichCharStateForSocial(name, '微信好友'))
      .filter(Boolean)
      .join('\n');

    const recentPyq = md.posts.slice(0, 6).map(p => {
      const who = p.isMe ? myName : p.author;
      const tag = p.visibility === 'only_me' ? '[仅我可见]' : '';
      return `- ${who}${tag}（${p.time}）：${String(p.content || '').slice(0, 80)}`;
    }).join('\n');

    const basePrompt = (state.config.wxMomentsPrompt && state.config.wxMomentsPrompt.trim())
      ? state.config.wxMomentsPrompt.trim()
      : DEFAULT_PYQ_PROMPT;

    const countWant = focusChar ? 1 : Math.min(3, Math.max(1, friends.length >= 2 ? 3 : 2));
    const systemPrompt = `${basePrompt}

【技术约束】
1. 朋友圈是微信实名熟人圈，发帖人、点赞人、评论人都必须直接写【当前微信好友列表】里的真实姓名，不要编造列表外的人物，也不要用微博网名。
2. 如果某条动态设为仅主角可见（visibility: "only_me"），表示她只勾选了让主角一个人看到，此时 likes 和 comments 留空数组 []，不出现其他不知情好友。
3. 严格输出合法 JSON（不要 markdown 代码块或额外解释）：
{"posts":[{"author":"角色真名","content":"文案","images":["简短画面描述，没图就空数组"],"location":"地点，可为空","time":"HH:MM","visibility":"public或only_me","blurred":false,"likes":["好友真名"],"comments":[{"author":"好友真名","replyTo":"","content":"评论内容"}]}]}`;

    const pyqWeather = String(world.当前天气 || '').trim();
    const pyqRumors = Array.isArray(world.校园传闻) ? world.校园传闻.map(x => String(x || '').trim()).filter(Boolean) : [];
    const userPrompt = [
      `【当前时间】${parsed.raw}${period ? `（${period}）` : ''}${pyqWeather ? ` · 天气：${pyqWeather}` : ''}${eventToday ? ` · 今日节点：${eventToday}` : ''}`,
      `【当前地点】${world.当前地点 || '樱川市'}（公众怀疑度：${suspicion}/100）`,
      pyqRumors.length ? `【近期校园传闻】\n${pyqRumors.map(r => `- ${r}`).join('\n')}` : '',
      `【主角微信名】${myName}`,
      `【当前微信好友列表（发帖/点赞/评论仅限以下人物）】\n${friends.join('、')}`,
      friendStates ? `【各好友当前状态、穿着痕迹与生效暗示】\n${friendStates}` : '',
      acu.text ? `【历史纪要记忆（${acu.codes.join('、')}）】\n${acu.text}` : '',
      loreCtx ? `【世界书人设与背景】\n${loreCtx.slice(0, 6000)}` : '',
      `【最近正文剧情】\n${storyCtx}`,
      recentPyq ? `【最近已刷过的朋友圈（避免重复题材）】\n${recentPyq}` : '',
      focusChar
        ? `请生成 1 条「${focusChar}」刚刚发出的微信朋友圈（其他已在好友列表里的熟人可以按关系自然点赞或留言；若她发的是仅主角可见的私密动态则 visibility 填 "only_me" 且不带他人赞评）。`
        : `请从当前微信好友里自然挑选合适的人，生成 ${countWant} 条刚发出的微信朋友圈。`,
    ].filter(Boolean).join('\n\n');

    const toolSpec = {
      name: 'submit_wechat_moments',
      description: '提交生成的微信朋友圈动态列表',
      parameters: {
        type: 'object',
        properties: {
          posts: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                author: { type: 'string' },
                content: { type: 'string' },
                images: { type: 'array', items: { type: 'string' } },
                location: { type: 'string' },
                time: { type: 'string' },
                visibility: { type: 'string', enum: ['public', 'only_me'] },
                blurred: { type: 'boolean' },
                likes: { type: 'array', items: { type: 'string' } },
                comments: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      author: { type: 'string' },
                      replyTo: { type: 'string' },
                      content: { type: 'string' },
                    },
                    required: ['author', 'content'],
                  },
                },
              },
              required: ['author', 'content'],
            },
          },
        },
        required: ['posts'],
      },
    };

    const res = await callSubApi(systemPrompt, userPrompt, toolSpec, true, 'forum');
    if (state.currentSaveKey !== reqSaveKey) return;

    let items = [];
    if (res && typeof res === 'object' && Array.isArray(res.__toolArgs?.posts)) {
      items = res.__toolArgs.posts;
    } else {
      const parsedJson = tryParseJsonSafe(res);
      if (Array.isArray(parsedJson)) items = parsedJson;
      else if (parsedJson && Array.isArray(parsedJson.posts)) items = parsedJson.posts;
      else if (parsedJson && Array.isArray(parsedJson.arguments?.posts)) items = parsedJson.arguments.posts;
      else throw new Error('返回内容不是有效的朋友圈 JSON 数据');
    }

    const added = [];
    const dateKey = getGameDateKey(parsed);
    items.forEach((raw, idx) => {
      const author = resolveFriendName(raw?.author, targetList) || resolveFriendName(raw?.author, friends) || targetList[0];
      if (!author || author === '我') return;
      const content = String(raw?.content || '').trim();
      const rawImgs = Array.isArray(raw?.images) ? raw.images : (raw?.image ? [raw.image] : []);
      const isOnlyMe = String(raw?.visibility || '').toLowerCase() === 'only_me';
      const images = rawImgs
        .map(im => normalizeImageItem(im, isOnlyMe || Boolean(raw?.blurred)))
        .filter(Boolean)
        .slice(0, 9);
      if (raw?.blurred && images.length) {
        images.forEach(im => { im.blurred = true; im.revealed = false; });
      }
      if (!content && !images.length) return;

      const likes = isOnlyMe
        ? []
        : Array.from(new Set(
            (Array.isArray(raw?.likes) ? raw.likes : [])
              .map(n => resolveFriendName(n, friends))
              .filter(n => n && n !== '我')
          ));

      const comments = isOnlyMe
        ? []
        : (Array.isArray(raw?.comments) ? raw.comments : [])
            .map((c, ci) => {
              const ca = resolveFriendName(c?.author, friends);
              const ct = String(c?.content || '').trim();
              if (!ca || ca === '我' || !ct) return null;
              const rt = c?.replyTo ? (resolveFriendName(c.replyTo, friends) || '') : '';
              return {
                id: `pc_${Date.now()}_${idx}_${ci}`,
                author: ca,
                replyTo: rt === ca ? '' : rt,
                content: ct,
                isMe: false,
                time: String(raw?.time || parsed.timeStr),
              };
            })
            .filter(Boolean);

      const postObj = {
        id: `pyq_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        author,
        isMe: false,
        content,
        images,
        location: String(raw?.location || '').trim(),
        time: String(raw?.time || parsed.timeStr),
        dateKey,
        visibility: isOnlyMe ? 'only_me' : 'public',
        visibleList: [],
        likes,
        comments,
        syncedToStory: false,
      };
      added.push(postObj);

      if (isOnlyMe) {
        pushNotification({
          postId: postObj.id,
          actor: author,
          kind: 'only_me_post',
          text: `发了一条仅你可见的私密朋友圈：${content || '[图片]'}`,
          time: postObj.time,
        });
      }
    });

    if (added.length) {
      md.posts = [...added, ...md.posts].slice(0, 50);
      saveMomentsData();
      const onlyMeCnt = added.filter(p => p.visibility === 'only_me').length;
      showToast(onlyMeCnt ? `刷出 ${added.length} 条新动态（含 ${onlyMeCnt} 条仅你可见 🔒）` : `刷新了 ${added.length} 条朋友圈动态`);
    } else {
      showToast('这次没刷出新动态，可以再试一次', true);
    }
  } catch (e) {
    showToast('刷朋友圈失败：' + (e?.message || e), true);
  } finally {
    ui.loading = false;
    render();
  }
}

async function triggerMomentReactions(post, triggerType = 'comment', userComment = '', replyTo = '') {
  if (!post || ui.reactingId) return;
  const allFriends = getWechatFriendNames();
  const visibleFriends = getVisibleFriendsForPost(post, allFriends);
  if (!visibleFriends.length) {
    showToast('当前可见范围内没有微信好友', true);
    render();
    return;
  }

  const reqSaveKey = state.currentSaveKey;
  ui.reactingId = post.id;
  render();
  try {
    const md = ensureMomentsData();
    const parsed = parseGameTime();
    const period = typeof getCurrentPeriod === 'function' ? getCurrentPeriod(parsed) : '';
    const world = state.statData?.世界 || {};
    const myName = getUserDisplayName();

    const storyCtx = sliceStoryKeepEnding(
      await getRecentStoryContext(Math.max(1, Math.min(30, Number(state.config.contextFloors) || 10))),
      14000
    );
    const queryTxt = `${post.author} ${post.content} ${userComment} ${visibleFriends.join(' ')} 朋友圈 微信 人设 ${storyCtx.slice(-400)}`;
    const [brainMem, acu] = await Promise.all([
      retrieveBrainMemories({ members: visibleFriends, queryText: queryTxt, maxPersona: 10, maxMemories: 5 }),
      retrieveAcuSummaries({ members: visibleFriends, queryText: `${post.content} ${userComment}`, storySnippet: storyCtx.slice(-500) }),
    ]);
    const loreCtx = [brainMem.personaCtx, brainMem.memoryCtx].filter(Boolean).join('\n\n');

    const friendStates = visibleFriends
      .map(name => formatRichCharStateForSocial(name, '微信好友'))
      .filter(Boolean)
      .join('\n');

    const imgSummary = (post.images || [])
      .map((im, i) => `图${i + 1}：${im.text || (im.url ? '[相片]' : '')}`)
      .filter(Boolean)
      .join('；');
    const existingCmts = (post.comments || [])
      .slice(-10)
      .map(c => `${c.isMe ? myName : c.author}${c.replyTo ? ` 回复 ${c.replyTo}` : ''}：${c.content}`)
      .join('\n');

    let visibilityNote = '所有已加微信的好友都能看到这条动态。';
    if (post.visibility === 'only_me') {
      visibilityNote = `这是「${post.author}」勾选了【仅主角可见】发出的私密朋友圈，除你和她之外没有任何其他好友看得到，所以只能由「${post.author}」本人回应。`;
    } else if (post.visibility === 'include') {
      visibilityNote = `主角发这条动态时勾选了【仅部分好友可见】，只有：${visibleFriends.join('、')} 能看到（其他好友完全看不到）。`;
    } else if (post.visibility === 'exclude') {
      const blocked = allFriends.filter(f => !visibleFriends.includes(f));
      visibilityNote = `主角发这条动态时屏蔽了部分人（屏蔽了：${blocked.join('、') || '无'}），能看到的好友只有：${visibleFriends.join('、')}。`;
    }

    const triggerDesc = triggerType === 'post'
      ? `主角（${myName}）刚发了这条朋友圈，请让可见范围内此刻刚好刷到手机的好友自然决定要不要点赞、要不要留言（可以只点赞不评论，也可以两三个人接话，全看当下关系与兴致）。`
      : triggerType === 'refresh'
        ? `请顺着这条朋友圈目前的互动，让可见范围内的好友自然再添一点新的点赞或后续接话（没新话可说就少写）。`
        : `主角（${myName}）刚刚在下面留了言${replyTo ? `（回复 ${replyTo}）` : ''}：「${userComment}」。请顺着这句话，让原发帖人或看见这条评论的好友按真实性格和当下关系自然回应。`;

    const systemPrompt = `你在模拟微信朋友圈的真人好友互动（点赞与评论区）。
直接依照【角色人设】、【最近正文】和【角色当前状态与生效暗示】来写——熟人在朋友圈底下怎么接梗、怎么互相调侃、在公开评论区里愿不愿意露馅、或是看到主角评论后心里泛起什么波澜，都随人物当下真实心境自然流露，不要写端着演戏的套话。

约束：
1. 点赞人（addLikes）和评论人（author）都只能从【可见此条动态的好友列表】中选真实姓名，绝不编造名单外的人。
2. 如果要回复主角，replyTo 写「${myName}」；回复某位好友，replyTo 写对方真名；普通评论 replyTo 留空字符串。
3. 严格输出合法 JSON（无代码块）：
{"addLikes":["好友真名"],"comments":[{"author":"好友真名","replyTo":"","content":"回复内容"}]}`;

    const userPrompt = [
      `【当前时间】${parsed.raw}${period ? `（${period}）` : ''}`,
      `【当前地点】${world.当前地点 || '樱川市'}`,
      `【可见性说明】${visibilityNote}`,
      `【可见此条动态的好友列表】${visibleFriends.join('、')}`,
      friendStates ? `【可见好友当前状态与生效暗示】\n${friendStates}` : '',
      acu.text ? `【历史纪要】\n${acu.text}` : '',
      loreCtx ? `【世界书人设与背景】\n${loreCtx.slice(0, 5500)}` : '',
      `【最近正文剧情】\n${storyCtx}`,
      `【目标朋友圈】\n发帖人：${post.isMe ? myName : post.author}\n文案：${post.content || '（无文字）'}${imgSummary ? `\n配图：${imgSummary}` : ''}${post.location ? `\n地点：${post.location}` : ''}`,
      post.likes?.length ? `【已点赞】${post.likes.map(n => (n === '我' ? myName : n)).join('、')}` : '',
      existingCmts ? `【已有评论】\n${existingCmts}` : '',
      triggerDesc,
    ].filter(Boolean).join('\n\n');

    const reactToolSpec = {
      name: 'submit_moment_reactions',
      description: '提交微信朋友圈的新增点赞与评论',
      parameters: {
        type: 'object',
        properties: {
          addLikes: { type: 'array', items: { type: 'string' } },
          comments: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                author: { type: 'string' },
                replyTo: { type: 'string' },
                content: { type: 'string' },
              },
              required: ['author', 'content'],
            },
          },
        },
        required: ['comments'],
      },
    };

    const res = await callSubApi(systemPrompt, userPrompt, reactToolSpec, true, 'forum');
    if (state.currentSaveKey !== reqSaveKey) return;

    let parsedObj = null;
    if (res && typeof res === 'object' && (Array.isArray(res.__toolArgs?.comments) || Array.isArray(res.__toolArgs?.addLikes))) {
      parsedObj = res.__toolArgs;
    } else {
      const pj = tryParseJsonSafe(res);
      if (pj && typeof pj === 'object') {
        parsedObj = pj.arguments && typeof pj.arguments === 'object' ? pj.arguments : pj;
      }
    }

    if (parsedObj) {
      let changed = false;
      const newLikes = Array.isArray(parsedObj.addLikes) ? parsedObj.addLikes : [];
      if (!Array.isArray(post.likes)) post.likes = [];
      for (const rawL of newLikes) {
        const who = resolveFriendName(rawL, visibleFriends);
        if (!who || who === '我' || post.likes.includes(who)) continue;
        post.likes.push(who);
        changed = true;
        if (post.isMe) {
          pushNotification({
            postId: post.id,
            actor: who,
            kind: 'like',
            text: '赞了你的朋友圈',
            time: parsed.timeStr,
          });
        }
      }

      const newCmts = Array.isArray(parsedObj.comments) ? parsedObj.comments : [];
      if (!Array.isArray(post.comments)) post.comments = [];
      newCmts.forEach((c, idx) => {
        const who = resolveFriendName(c?.author, visibleFriends);
        const text = String(c?.content || '').trim();
        if (!who || who === '我' || !text) return;
        let rt = String(c?.replyTo || '').trim();
        if (rt === myName || rt === '我') rt = '我';
        else if (rt) rt = resolveFriendName(rt, visibleFriends) || '';
        if (rt === who) rt = '';
        post.comments.push({
          id: `pc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          author: who,
          replyTo: rt,
          content: text,
          isMe: false,
          time: parsed.timeStr,
        });
        changed = true;
        if (post.isMe || rt === '我' || triggerType === 'comment') {
          pushNotification({
            postId: post.id,
            actor: who,
            kind: rt === '我' ? 'reply' : 'comment',
            text: rt === '我' ? `回复了你：${text}` : `评论：${text}`,
            time: parsed.timeStr,
          });
        }
      });

      if (changed) {
        saveMomentsData();
      }
    }
  } catch (e) {
    showToast('互动生成失败：' + (e?.message || e), true);
  } finally {
    ui.reactingId = null;
    render();
  }
}

// =========================================================
// 发朋友圈 & 同步正文
// =========================================================

async function submitComposeMoment() {
  const text = ui.composeText.trim();
  const images = ui.composeImages.slice(0, 9);
  if (!text && !images.length) {
    showToast('先写点什么或者加张图片再发表吧', true);
    render();
    return;
  }
  const md = ensureMomentsData();
  const parsed = parseGameTime();
  const vis = ui.composeVis;
  const visList = (vis === 'include' || vis === 'exclude') ? [...ui.composeVisList] : [];
  if (vis === 'include' && !visList.length) {
    showToast('选择了「仅部分可见」，请至少勾选一位好友', true);
    render();
    return;
  }

  const post = {
    id: `pyq_me_${Date.now()}`,
    author: '我',
    isMe: true,
    content: text,
    images: images.map(im => ({ ...im, blurred: false, revealed: true })),
    location: ui.composeLoc.trim(),
    time: parsed.timeStr,
    dateKey: getGameDateKey(parsed),
    visibility: vis,
    visibleList: visList,
    likes: [],
    comments: [],
    syncedToStory: false,
  };
  md.posts.unshift(post);
  if (md.posts.length > 50) md.posts = md.posts.slice(0, 50);
  saveMomentsData();

  ui.composeOpen = false;
  ui.composeText = '';
  ui.composeLoc = '';
  ui.composeImgDescDraft = '';
  ui.composeImgUrlDraft = '';
  ui.composeImages = [];
  ui.composeVis = 'public';
  ui.composeVisList = [];
  releaseInputLock();
  render();

  const visibleFriends = getVisibleFriendsForPost(post, getWechatFriendNames());
  if (visibleFriends.length) {
    await triggerMomentReactions(post, 'post');
  }
}

function writeMomentToStory(postId) {
  const md = ensureMomentsData();
  const post = md.posts.find(p => p.id === postId);
  if (!post) return;
  const myName = getUserDisplayName();
  const who = post.isMe ? myName : post.author;
  const parts = [];
  const visTag = post.visibility === 'only_me' ? '（仅你可见的私密朋友圈）' : '';
  parts.push(`（查看微信朋友圈：${who}${visTag}发了一条动态`);
  if (post.content) parts.push(`，文案写着「${post.content}」`);
  if (post.images?.length) {
    const imgDesc = post.images.map(im => im.text || '照片').filter(Boolean).join(' / ');
    if (imgDesc) parts.push(`，配图是：${imgDesc}`);
  }
  if (post.location) parts.push(`，定位在${post.location}`);
  const recentCmts = (post.comments || []).slice(-3);
  if (recentCmts.length) {
    const cStr = recentCmts
      .map(c => `${c.isMe ? myName : c.author}${c.replyTo ? `回复${c.replyTo === '我' ? myName : c.replyTo}` : ''}说「${c.content}」`)
      .join('；');
    parts.push(`；评论区：${cStr}`);
  }
  parts.push('）');
  const ok = appendToTavernInput(parts.join(''));
  if (ok) {
    post.syncedToStory = true;
    saveMomentsData();
    showToast('已填入酒馆输入框，可在正文里自然提起这条朋友圈');
  } else {
    showToast('未找到酒馆输入框，请检查酒馆主界面', true);
  }
  render();
}

// =========================================================
// 渲染视图
// =========================================================

function renderSmallAvatar(name, cls = 'pyq-ava') {
  const isMe = name === '我';
  const custom = state.avatars?.[name];
  const tavernId = isMe && typeof getTavernUserIdentity === 'function' ? getTavernUserIdentity() : null;
  const imgUrl = custom || (isMe ? (tavernId?.avatarUrl || '') : '');
  const label = isMe ? getUserDisplayName() : name;
  if (imgUrl) {
    return `<div class="${cls}" style="background:transparent;"><img src="${esc(imgUrl)}" alt="${esc(label)}"></div>`;
  }
  const bg = isMe ? '#3b82f6' : getCharColor(name);
  return `<div class="${cls}" style="background:${bg};">${esc(String(label || '友')[0])}</div>`;
}

function renderMediaGrid(post) {
  const imgs = Array.isArray(post.images) ? post.images : [];
  if (!imgs.length) return '';
  const colCls = imgs.length === 1 ? 'cols-1' : (imgs.length === 2 || imgs.length === 4 ? 'cols-2' : 'cols-3');
  const isSecret = post.visibility === 'only_me';
  return `<div class="pyq-media-grid ${colCls}">
    ${imgs.map((im, idx) => {
      const tone = pickPhotoTone(im.text, isSecret || im.blurred);
      const isBlur = Boolean(im.blurred && !im.revealed);
      const inner = im.type === 'img' && im.url
        ? `<img class="pyq-photo-real" loading="lazy" src="${esc(im.url)}" alt="${esc(im.text || '配图')}">`
        : `<div class="pyq-photo-vignette"></div>
           <span class="pyq-photo-badge">${isSecret ? '私拍' : '实拍'}</span>
           <div class="pyq-photo-caption">${esc(im.text || '随手拍')}</div>`;
      return `<button type="button" class="pyq-photo-tile ${im.type === 'img' ? '' : tone} ${isBlur ? 'is-blurred' : ''}" data-pyq-photo="${esc(post.id)}:${idx}">
        ${inner}
        ${isBlur ? `<div class="pyq-blur-veil"><span>🔒</span><span>私密照片<br>点击查看</span></div>` : ''}
      </button>`;
    }).join('')}
  </div>`;
}

function renderPostCard(post) {
  const myName = getUserDisplayName();
  const displayAuthor = post.isMe ? myName : post.author;
  const isOnlyMe = post.visibility === 'only_me';
  const iLiked = Array.isArray(post.likes) && post.likes.includes('我');
  const isPopOpen = ui.openActionPostId === post.id;
  const isCmtOpen = ui.commentPostId === post.id;
  const isReacting = ui.reactingId === post.id;

  let visBadge = '';
  if (isOnlyMe) {
    visBadge = `<span class="pyq-vis-tag">🔒 仅你可见</span>`;
  } else if (post.isMe && post.visibility === 'include') {
    visBadge = `<span class="pyq-vis-tag scope">🔒 仅 ${(post.visibleList || []).slice(0, 2).map(esc).join('、')}${(post.visibleList || []).length > 2 ? `等${post.visibleList.length}人` : ''}可见</span>`;
  } else if (post.isMe && post.visibility === 'exclude') {
    visBadge = `<span class="pyq-vis-tag scope">🙈 屏蔽了 ${(post.visibleList || []).length} 人</span>`;
  }

  const likesArr = Array.isArray(post.likes) ? post.likes : [];
  const cmtsArr = Array.isArray(post.comments) ? post.comments : [];
  const hasInteract = likesArr.length > 0 || cmtsArr.length > 0 || isReacting;

  const likesHtml = likesArr.length
    ? `<div class="pyq-likes"><span class="pyq-likes-heart">♡</span>${likesArr.map(n => esc(n === '我' ? myName : n)).join('，')}</div>`
    : '';

  const cmtsHtml = (cmtsArr.length || isReacting)
    ? `<div class="pyq-cmts">
        ${cmtsArr.map(c => {
          const ca = c.isMe || c.author === '我' ? myName : c.author;
          const rt = c.replyTo ? (c.replyTo === '我' ? myName : c.replyTo) : '';
          const replyTarget = c.isMe ? '' : c.author;
          return `<div class="pyq-cmt-line" data-pyq-reply="${esc(post.id)}:${esc(replyTarget)}" title="${replyTarget ? `点击回复 ${esc(ca)}` : ''}">
            <span class="pyq-cmt-author">${esc(ca)}</span>${rt ? ` 回复 <span class="pyq-cmt-author">${esc(rt)}</span>` : ''}：${esc(c.content)}
          </div>`;
        }).join('')}
        ${isReacting ? `<div class="pyq-cmt-reacting">好友正在回复...</div>` : ''}
      </div>`
    : '';

  const cmtBoxHtml = isCmtOpen
    ? `<div class="pyq-cmt-box">
        <input id="st-pyq-cmt-input" class="pyq-cmt-input" value="${esc(ui.commentDraft)}" placeholder="${ui.commentReplyTo ? `回复 ${esc(ui.commentReplyTo)}：` : '评论...'}" ${isReacting ? 'disabled' : ''}>
        <button type="button" class="pyq-cmt-send" data-pyq-cmt-send="${esc(post.id)}" ${isReacting ? 'disabled' : ''}>发送</button>
      </div>`
    : '';

  return `
    <div id="pyq-card-${esc(post.id)}" class="pyq-card ${isOnlyMe ? 'is-only-me' : ''} ${ui.highlightPostId === post.id ? 'is-highlight' : ''}">
      <button type="button" class="pyq-ava-btn" ${post.isMe ? '' : `data-pyq-profile="${esc(post.author)}"`} title="${post.isMe ? '' : `查看 ${esc(displayAuthor)} 的朋友圈`}">
        ${renderSmallAvatar(post.isMe ? '我' : post.author, 'pyq-ava')}
      </button>
      <div class="pyq-main">
        <div class="pyq-author-row">
          <button type="button" class="pyq-author-name" ${post.isMe ? '' : `data-pyq-profile="${esc(post.author)}"`}>${esc(displayAuthor)}</button>
          ${visBadge}
        </div>
        ${post.content ? `<div class="pyq-text">${esc(post.content)}</div>` : ''}
        ${renderMediaGrid(post)}
        ${post.location ? `<div class="pyq-loc">${esc(post.location)}</div>` : ''}
        <div class="pyq-meta-row">
          <div class="pyq-meta-left">
            <span>${esc(post.time || '刚刚')}</span>
            <button type="button" class="pyq-meta-link ${post.syncedToStory ? 'synced' : ''}" data-pyq-story="${esc(post.id)}" title="将此条朋友圈写入酒馆输入框，在正文里顺嘴提起">${post.syncedToStory ? '✓ 已提' : '✍ 提一嘴'}</button>
            <button type="button" class="pyq-meta-link del" data-pyq-del="${esc(post.id)}" title="删除此条动态">删除</button>
          </div>
          <div class="pyq-more-wrap">
            ${isPopOpen ? `
              <div class="pyq-action-pop">
                <button type="button" class="pyq-pop-btn" data-pyq-like="${esc(post.id)}">${iLiked ? '♥ 取消' : '♡ 赞'}</button>
                <span class="pyq-pop-sep"></span>
                <button type="button" class="pyq-pop-btn" data-pyq-cmt-open="${esc(post.id)}">💬 评论</button>
                <span class="pyq-pop-sep"></span>
                <button type="button" class="pyq-pop-btn" data-pyq-react="${esc(post.id)}" ${isReacting ? 'disabled' : ''}>✨ 续评</button>
              </div>
            ` : ''}
            <button type="button" class="pyq-more-btn" data-pyq-more="${esc(post.id)}" title="赞 / 评论">··</button>
          </div>
        </div>
        ${hasInteract ? `<div class="pyq-interact">${likesHtml}${cmtsHtml}</div>` : ''}
        ${cmtBoxHtml}
      </div>
    </div>`;
}

function renderComposeView() {
  const friends = getWechatFriendNames();
  const worldLoc = state.statData?.世界?.当前地点 || '';
  const visLabels = {
    public: '🌍 公开',
    include: '🔒 仅谁看',
    exclude: '🙈 不给谁看',
  };
  return `
    <div class="pyq-wrap">
      <div class="pyq-compose">
        <div class="pyq-topbar solid">
          <div class="pyq-topbar-left">
            <button type="button" class="pyq-top-btn" data-pyq-compose-close="1">取消</button>
          </div>
          <div class="pyq-topbar-title">发表文字</div>
          <div class="pyq-topbar-right">
            <button type="button" class="pyq-top-btn pyq-top-green" data-pyq-compose-submit="1">发表</button>
          </div>
        </div>
        ${ui.toast ? `<div class="pyq-toast ${ui.toastErr ? 'err' : ''}">${esc(ui.toast)}</div>` : ''}
        <div class="pyq-compose-body">
          <textarea id="st-pyq-compose-ta" class="pyq-compose-ta" placeholder="这一刻的想法...">${esc(ui.composeText)}</textarea>

          <div class="pyq-compose-section">
            <div class="pyq-compose-label">
              <span>配图（文字意象图 / 上传照片，最多 9 张）</span>
              <span style="color:#9CA3AF;font-weight:400;">${ui.composeImages.length}/9</span>
            </div>
            ${ui.composeImages.length ? `
              <div class="pyq-draft-imgs">
                ${ui.composeImages.map((im, i) => `
                  <div class="pyq-draft-img-chip">
                    ${im.url ? `<img class="pyq-draft-img-thumb" src="${esc(im.url)}">` : '<span>🖼</span>'}
                    <span style="max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(im.text || '照片')}</span>
                    <button type="button" class="pyq-draft-img-del" data-pyq-rm-img="${i}">×</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <div class="pyq-row-flex" style="margin-bottom:6px;">
              <input id="st-pyq-img-desc" class="pyq-input-sm" value="${esc(ui.composeImgDescDraft)}" placeholder="写一句照片画面（如：便利店冰美式配晚霞）">
              <button type="button" class="pyq-btn-lite" data-pyq-add-desc-img="1">+ 加配图</button>
            </div>
            <div class="pyq-row-flex">
              <input id="st-pyq-img-url" class="pyq-input-sm" value="${esc(ui.composeImgUrlDraft)}" placeholder="或粘贴图片 URL">
              <button type="button" class="pyq-btn-lite" data-pyq-add-url-img="1">+ 链接</button>
              <label class="pyq-btn-lite" style="display:inline-flex;align-items:center;cursor:pointer;">
                传图<input id="st-pyq-img-file" type="file" accept="image/*" style="display:none;">
              </label>
            </div>
          </div>

          <div class="pyq-compose-section">
            <div class="pyq-compose-label">
              <span>所在位置</span>
              ${worldLoc ? `<button type="button" class="pyq-meta-link" data-pyq-fill-loc="${esc(worldLoc)}">填入：${esc(worldLoc)}</button>` : ''}
            </div>
            <input id="st-pyq-loc-input" class="pyq-input-sm" style="width:100%;" value="${esc(ui.composeLoc)}" placeholder="不显示位置（可自由填写）">
          </div>

          <div class="pyq-compose-section">
            <div class="pyq-compose-label"><span>谁可以看</span></div>
            <div class="pyq-vis-modes">
              ${['public', 'include', 'exclude'].map(m => `
                <button type="button" class="pyq-vis-btn ${ui.composeVis === m ? 'active' : ''}" data-pyq-vis-mode="${m}">${visLabels[m]}</button>
              `).join('')}
            </div>
            ${ui.composeVis !== 'public' ? `
              <div style="font-size:11px;color:#6B7280;margin-top:6px;">
                ${ui.composeVis === 'include' ? '勾选允许看到此条动态的好友（其他人完全不可见）：' : '勾选要屏蔽的好友（这些人不会看到也不会来评论）：'}
              </div>
              <div class="pyq-friend-picks">
                ${friends.length
                  ? friends.map(f => {
                      const picked = ui.composeVisList.includes(f);
                      return `<button type="button" class="pyq-friend-pick ${picked ? 'picked' : ''} ${ui.composeVis === 'exclude' ? 'exclude' : ''}" data-pyq-vis-friend="${esc(f)}">${picked ? (ui.composeVis === 'exclude' ? '✕ ' : '✓ ') : ''}${esc(f)}</button>`;
                    }).join('')
                  : `<span style="font-size:11.5px;color:#9CA3AF;">暂无已加微信的好友</span>`}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>`;
}

function renderModals() {
  const md = ensureMomentsData();
  let html = '';

  // 1. 封面 & 个性签名弹窗
  if (ui.coverModalOpen) {
    html += `
      <div class="pyq-modal-mask" data-pyq-close-modal="cover">
        <div class="pyq-sheet" data-pyq-stop="1">
          <div class="pyq-sheet-head">
            <span>更换封面与个性签名</span>
            <button type="button" class="pyq-btn-lite" style="height:26px;padding:0 9px;" data-pyq-close-modal="cover">关闭</button>
          </div>
          <div class="pyq-sheet-body">
            <div style="font-size:12px;font-weight:600;color:#374151;">个性签名</div>
            <div class="pyq-row-flex">
              <input id="st-pyq-sig-input" class="pyq-input-sm" value="${esc(ui.sigDraft)}" placeholder="写一句展示在封面右下角的签名...">
              <button type="button" class="pyq-cmt-send" data-pyq-save-sig="1">保存</button>
            </div>
            <div style="font-size:12px;font-weight:600;color:#374151;margin-top:4px;">内置氛围封面</div>
            <div class="pyq-cover-grid">
              ${COVER_PRESETS.map(p => `
                <button type="button" class="pyq-cover-opt ${p.cls} ${!md.customCoverUrl && md.coverPreset === p.id ? 'active' : ''}" data-pyq-cover-preset="${p.id}">${esc(p.label)}</button>
              `).join('')}
            </div>
            <div style="font-size:12px;font-weight:600;color:#374151;margin-top:4px;">自定义封面图片</div>
            <div class="pyq-row-flex">
              <input id="st-pyq-cover-url" class="pyq-input-sm" value="${esc(ui.coverUrlDraft)}" placeholder="粘贴封面图片 URL">
              <button type="button" class="pyq-btn-lite" data-pyq-save-cover-url="1">应用</button>
              <label class="pyq-btn-lite" style="display:inline-flex;align-items:center;cursor:pointer;">
                上传<input id="st-pyq-cover-file" type="file" accept="image/*" style="display:none;">
              </label>
            </div>
          </div>
        </div>
      </div>`;
  }

  // 2. 消息通知抽屉
  if (ui.notifOpen) {
    html += `
      <div class="pyq-modal-mask" data-pyq-close-modal="notif">
        <div class="pyq-sheet" data-pyq-stop="1">
          <div class="pyq-sheet-head">
            <span>朋友圈消息</span>
            <div style="display:flex;gap:6px;">
              ${md.notifications.length ? `<button type="button" class="pyq-btn-lite" style="height:26px;padding:0 8px;font-size:11px;" data-pyq-clear-notifs="1">清空</button>` : ''}
              <button type="button" class="pyq-btn-lite" style="height:26px;padding:0 9px;" data-pyq-close-modal="notif">关闭</button>
            </div>
          </div>
          <div class="pyq-sheet-body" style="gap:2px;">
            ${md.notifications.length
              ? md.notifications.map(n => `
                  <div class="pyq-notif-row ${n.read ? '' : 'unread'}" data-pyq-jump-notif="${esc(n.id)}">
                    ${renderSmallAvatar(n.actor, 'pyq-ava')}
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;justify-content:space-between;gap:6px;">
                        <span style="font-size:13px;font-weight:600;color:#576B95;">${esc(n.actor)}</span>
                        <span style="font-size:11px;color:#9CA3AF;">${esc(n.time || '')}</span>
                      </div>
                      <div style="font-size:12px;color:#374151;margin-top:2px;line-height:1.45;">${esc(n.text)}</div>
                    </div>
                  </div>
                `).join('')
              : `<div style="text-align:center;color:#9CA3AF;font-size:12.5px;padding:28px 0;">暂时还没有新消息</div>`}
          </div>
        </div>
      </div>`;
  }

  // 3. 大图灯箱
  if (ui.lightbox) {
    const lb = ui.lightbox;
    html += `
      <div class="pyq-lightbox" data-pyq-close-modal="lightbox">
        ${lb.type === 'img' && lb.url
          ? `<img class="pyq-lightbox-img" src="${esc(lb.url)}" alt="预览">`
          : `<div class="pyq-lightbox-card ${lb.tone || 'pyq-tone-film'}">
               <div class="pyq-photo-vignette"></div>
               <div class="pyq-lightbox-desc">${esc(lb.text || '')}</div>
             </div>`}
        ${lb.type === 'img' && lb.text ? `<div style="font-size:13px;max-width:300px;line-height:1.5;">${esc(lb.text)}</div>` : ''}
        <div class="pyq-lightbox-meta">${esc(lb.author || '')} · ${esc(lb.time || '')}（轻触任意处关闭）</div>
      </div>`;
  }

  return html;
}

function renderMomentsApp() {
  ensureMomentsData();
  if (ui.composeOpen) return renderComposeView();

  const md = state.momentsData;
  const friends = getWechatFriendNames();
  const myName = getUserDisplayName();
  const preset = COVER_PRESETS.find(p => p.id === md.coverPreset) || COVER_PRESETS[0];
  const isProfile = Boolean(ui.profileChar);
  const profileRec = isProfile ? getCharRecord(ui.profileChar) : null;

  const unreadNotifs = md.notifications.filter(n => !n.read);
  const latestNotif = unreadNotifs[0] || null;

  let posts = md.posts;
  if (isProfile) {
    posts = posts.filter(p => !p.isMe && p.author === ui.profileChar);
  } else if (ui.filterMode === 'only_me') {
    posts = posts.filter(p => p.visibility === 'only_me' || (p.isMe && p.visibility === 'include'));
  }

  const onlyMeCount = md.posts.filter(p => p.visibility === 'only_me').length;

  const heroHtml = isProfile
    ? `
      <div class="pyq-hero">
        <div class="pyq-hero-bg-layer ${preset.cls}">
          ${md.customCoverUrl ? `<img class="pyq-hero-img" src="${esc(md.customCoverUrl)}" alt="封面">` : ''}
          <div class="pyq-hero-scrim"></div>
        </div>
        <div class="pyq-hero-user">
          <div class="pyq-hero-name">${esc(ui.profileChar)}</div>
          ${renderSmallAvatar(ui.profileChar, 'pyq-hero-ava')}
        </div>
      </div>
      <div class="pyq-profile-banner">
        <div class="pyq-profile-meta">
          <div class="pyq-profile-sub">${esc(profileRec?.当前状态 ? `当前状态：${profileRec.当前状态}` : '微信好友的个人朋友圈')}</div>
        </div>
        <button type="button" class="pyq-profile-chat-btn" data-pyq-jump-chat="${esc(ui.profileChar)}">发消息</button>
      </div>`
    : `
      <div class="pyq-hero" data-pyq-open-cover="1" title="点击更换封面或编辑个性签名">
        <div class="pyq-hero-bg-layer ${preset.cls}">
          ${md.customCoverUrl ? `<img class="pyq-hero-img" src="${esc(md.customCoverUrl)}" alt="封面">` : ''}
          <div class="pyq-hero-scrim"></div>
        </div>
        <div class="pyq-hero-deco">${esc(preset.deco)}</div>
        <div class="pyq-hero-user">
          <div class="pyq-hero-name">${esc(myName)}</div>
          ${renderSmallAvatar('我', 'pyq-hero-ava')}
        </div>
      </div>
      <div class="pyq-sig-bar">
        <div class="pyq-sig-text" data-pyq-open-cover="1" title="点击编辑个性签名">${esc(md.signature || '点击封面更换背景或写一句个性签名')}</div>
      </div>`;

  const notifBarHtml = !isProfile && latestNotif
    ? `<div class="pyq-notif-wrap">
         <button type="button" class="pyq-notif-pill" data-pyq-open-notifs="1">
           ${renderSmallAvatar(latestNotif.actor, 'pyq-notif-ava')}
           <span>${unreadNotifs.length} 条新消息 ›</span>
         </button>
       </div>`
    : '';

  const filterBarHtml = !isProfile
    ? `<div class="pyq-filter-bar">
         <button type="button" class="pyq-chip ${ui.filterMode === 'all' ? 'active' : ''}" data-pyq-filter="all">全部动态</button>
         <button type="button" class="pyq-chip secret ${ui.filterMode === 'only_me' ? 'active' : ''}" data-pyq-filter="only_me">🔒 私密/仅你可见${onlyMeCount ? ` (${onlyMeCount})` : ''}</button>
         ${md.notifications.length ? `<button type="button" class="pyq-chip" data-pyq-open-notifs="1">消息记录${unreadNotifs.length ? ` · ${unreadNotifs.length}` : ''}</button>` : ''}
       </div>`
    : '';

  const feedHtml = posts.length
    ? posts.map(renderPostCard).join('')
    : `<div class="pyq-empty">
         <div class="pyq-empty-title">${isProfile ? `${esc(ui.profileChar)} 还没发过朋友圈` : (friends.length ? '朋友圈还空着' : '通讯录还没有好友')}</div>
         <div>${isProfile
           ? '点一下右上角「刷动态」，看看她这会儿会不会随手发一条。'
           : (friends.length
               ? `目前已加微信好友 ${friends.length} 位（${esc(friends.slice(0, 4).join('、'))}${friends.length > 4 ? '等' : ''}）。点「刷动态」看看她们最近都在发什么，或者发一条自己的动态。`
               : '先在正文里要到角色的微信（已加微信 ✔），就能在朋友圈刷到她们的日常和小心思了。你现在也可以先发一条自己的动态。')}</div>
         <div class="pyq-empty-actions">
           ${friends.length ? `<button type="button" class="wx-send-btn" style="height:33px;font-size:12.5px;" data-pyq-refresh="1" ${ui.loading ? 'disabled' : ''}>${ui.loading ? '刷新中...' : (isProfile ? `刷一条 ${esc(ui.profileChar)} 的动态` : '刷好友朋友圈')}</button>` : ''}
           ${!isProfile ? `<button type="button" class="wx-ai-btn" style="height:33px;font-size:12.5px;" data-pyq-compose-open="1">📷 发一条朋友圈</button>` : ''}
         </div>
       </div>`;

  return `
    <div class="pyq-wrap">
      <div class="pyq-scroll">
        <div class="pyq-topbar">
          <div class="pyq-topbar-left">
            ${isProfile
              ? `<button type="button" class="pyq-top-btn" data-pyq-profile="">${ICONS.back}</button>
                 <div class="pyq-topbar-title">${esc(ui.profileChar)} 的相册</div>`
              : `<button type="button" class="pyq-top-btn" data-open-app="home">${ICONS.back}</button>
                 <div class="pyq-topbar-title">朋友圈</div>`}
          </div>
          <div class="pyq-topbar-right">
            <button type="button" class="pyq-top-btn" data-pyq-refresh="1" ${ui.loading ? 'disabled' : ''} title="${isProfile ? `刷一条 ${esc(ui.profileChar)} 的动态` : '结合正文与人设刷新好友朋友圈'}">${ui.loading ? '刷新中' : '↻ 刷动态'}</button>
            ${!isProfile ? `<button type="button" class="pyq-top-btn" data-wx-open-prompt="moments" title="自定义朋友圈提示词">⚙</button>` : ''}
            ${!isProfile ? `<button type="button" class="pyq-top-btn" data-pyq-compose-open="1" title="发朋友圈">📷</button>` : ''}
          </div>
        </div>
        ${heroHtml}
        ${notifBarHtml}
        ${filterBarHtml}
        ${ui.toast ? `<div class="pyq-toast ${ui.toastErr ? 'err' : ''}">${esc(ui.toast)}</div>` : ''}
        ${feedHtml}
        <div style="height:18px;"></div>
      </div>
      ${renderModals()}
    </div>`;
}

// =========================================================
// 输入绑定 & 点击委托
// =========================================================

function bindEvents() {
  const scEl = $q('.pyq-scroll');
  const topBarEl = $q('.pyq-topbar:not(.solid)');
  if (scEl && topBarEl) {
    const syncTopBar = () => {
      topBarEl.classList.toggle('is-scrolled', scEl.scrollTop > 130);
    };
    syncTopBar();
    scEl.addEventListener('scroll', syncTopBar, { passive: true });
  }

  const cmtInp = $id('st-pyq-cmt-input');
  if (cmtInp) {
    cmtInp.addEventListener('input', e => { ui.commentDraft = e.target.value; });
    if (ui.commentJustOpened) {
      ui.commentJustOpened = false;
      focusShield.lockedInputId = 'st-pyq-cmt-input';
      focusShield.reclaimCount = 0;
      reclaimInputFocus(true);
    }
    cmtInp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !focusShield.isComposing && !ui.reactingId) {
        e.preventDefault();
        $q('[data-pyq-cmt-send]')?.click();
      }
    });
  }

  const bindInp = (id, fn) => {
    const el = $id(id);
    if (el) el.addEventListener('input', e => fn(e.target.value));
  };
  bindInp('st-pyq-compose-ta', v => { ui.composeText = v; });
  bindInp('st-pyq-img-desc', v => { ui.composeImgDescDraft = v; });
  bindInp('st-pyq-img-url', v => { ui.composeImgUrlDraft = v; });
  bindInp('st-pyq-loc-input', v => { ui.composeLoc = v; });
  bindInp('st-pyq-sig-input', v => { ui.sigDraft = v; });
  bindInp('st-pyq-cover-url', v => { ui.coverUrlDraft = v; });

  const imgFile = $id('st-pyq-img-file');
  if (imgFile) {
    imgFile.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 720, 0.82);
        if (ui.composeImages.length < 9) {
          ui.composeImages.push({ type: 'img', url: dataUrl, text: ui.composeImgDescDraft.trim() || file.name.replace(/\.[^.]+$/, '') });
          ui.composeImgDescDraft = '';
          render();
        }
      } catch (err) {
        showToast('读取图片失败：' + (err?.message || err), true);
        render();
      }
    });
  }

  const coverFile = $id('st-pyq-cover-file');
  if (coverFile) {
    coverFile.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 900, 0.82);
        const md = ensureMomentsData();
        md.customCoverUrl = dataUrl;
        saveMomentsData();
        ui.coverModalOpen = false;
        showToast('朋友圈封面已更换');
        render();
      } catch (err) {
        showToast('上传封面失败：' + (err?.message || err), true);
        render();
      }
    });
  }
}

async function handleClick(e) {
  const raw = e.target;
  const el = raw && raw.nodeType === 1 ? raw : raw?.parentElement;
  if (!el || typeof el.closest !== 'function') return false;

  const target = el.closest(
    '[data-pyq-refresh],[data-pyq-filter],[data-pyq-profile],[data-pyq-jump-chat],[data-pyq-open-cover],[data-pyq-cover-preset],[data-pyq-save-sig],[data-pyq-save-cover-url],[data-pyq-open-notifs],[data-pyq-clear-notifs],[data-pyq-jump-notif],[data-pyq-close-modal],[data-pyq-stop],[data-pyq-compose-open],[data-pyq-compose-close],[data-pyq-compose-submit],[data-pyq-add-desc-img],[data-pyq-add-url-img],[data-pyq-rm-img],[data-pyq-fill-loc],[data-pyq-vis-mode],[data-pyq-vis-friend],[data-pyq-more],[data-pyq-like],[data-pyq-cmt-open],[data-pyq-cmt-send],[data-pyq-reply],[data-pyq-react],[data-pyq-del],[data-pyq-story],[data-pyq-photo]'
  );

  // 点卡片外空白自动收起 ·· 浮层
  if (!target) {
    if (ui.openActionPostId) {
      ui.openActionPostId = '';
      if (!el.closest('[data-wx-tab],[data-open-app],[data-wx-open-prompt],[data-toggle-phone],[data-toggle-island]')) {
        render();
      }
    }
    return false;
  }

  if (target.dataset.pyqStop && !target.dataset.pyqCloseModal) {
    return true;
  }

  if (target.dataset.pyqCloseModal) {
    const kind = target.dataset.pyqCloseModal;
    if (kind === 'cover' && el.closest('[data-pyq-stop]') && !el.closest('[data-pyq-close-modal="cover"]')) return true;
    if (kind === 'notif' && el.closest('[data-pyq-stop]') && !el.closest('[data-pyq-close-modal="notif"]')) return true;
    releaseInputLock();
    if (kind === 'cover') ui.coverModalOpen = false;
    else if (kind === 'notif') ui.notifOpen = false;
    else if (kind === 'lightbox') ui.lightbox = null;
    render();
    return true;
  }

  if (target.dataset.pyqRefresh) {
    ui.openActionPostId = '';
    await generateMomentsFeed(ui.profileChar || '');
    return true;
  }

  if (target.dataset.pyqFilter) {
    ui.filterMode = target.dataset.pyqFilter;
    ui.openActionPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqProfile !== undefined) {
    releaseInputLock();
    ui.profileChar = target.dataset.pyqProfile || '';
    ui.openActionPostId = '';
    ui.commentPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqJumpChat) {
    const who = target.dataset.pyqJumpChat;
    ui.profileChar = '';
    if (typeof openCharWechatChat === 'function') openCharWechatChat(who);
    return true;
  }

  if (target.dataset.pyqOpenCover) {
    const md = ensureMomentsData();
    ui.sigDraft = md.signature || '';
    ui.coverUrlDraft = md.customCoverUrl && !md.customCoverUrl.startsWith('data:') ? md.customCoverUrl : '';
    ui.coverModalOpen = true;
    ui.openActionPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqCoverPreset) {
    const md = ensureMomentsData();
    md.coverPreset = target.dataset.pyqCoverPreset;
    md.customCoverUrl = '';
    saveMomentsData();
    ui.coverModalOpen = false;
    showToast('已切换封面风格');
    render();
    return true;
  }

  if (target.dataset.pyqSaveSig) {
    const md = ensureMomentsData();
    md.signature = ($id('st-pyq-sig-input')?.value ?? ui.sigDraft).trim().slice(0, 48);
    saveMomentsData();
    releaseInputLock();
    ui.coverModalOpen = false;
    showToast('个性签名已更新');
    render();
    return true;
  }

  if (target.dataset.pyqSaveCoverUrl) {
    const u = ($id('st-pyq-cover-url')?.value ?? ui.coverUrlDraft).trim();
    if (!u) return true;
    const md = ensureMomentsData();
    md.customCoverUrl = u;
    saveMomentsData();
    releaseInputLock();
    ui.coverModalOpen = false;
    showToast('封面图片已应用');
    render();
    return true;
  }

  if (target.dataset.pyqOpenNotifs) {
    const md = ensureMomentsData();
    md.notifications.forEach(n => { n.read = true; });
    saveMomentsData();
    ui.notifOpen = true;
    ui.openActionPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqClearNotifs) {
    const md = ensureMomentsData();
    md.notifications = [];
    saveMomentsData();
    ui.notifOpen = false;
    render();
    return true;
  }

  if (target.dataset.pyqJumpNotif) {
    const md = ensureMomentsData();
    const item = md.notifications.find(n => n.id === target.dataset.pyqJumpNotif);
    ui.notifOpen = false;
    ui.profileChar = '';
    ui.filterMode = 'all';
    if (item?.postId) {
      ui.highlightPostId = item.postId;
      render();
      setTimeout(() => {
        const card = $id('pyq-card-' + item.postId);
        if (card && typeof card.scrollIntoView === 'function') {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 30);
      setTimeout(() => { ui.highlightPostId = ''; }, 1600);
    } else {
      render();
    }
    return true;
  }

  if (target.dataset.pyqComposeOpen) {
    releaseInputLock();
    ui.composeOpen = true;
    ui.openActionPostId = '';
    ui.commentPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqComposeClose) {
    releaseInputLock();
    ui.composeOpen = false;
    render();
    return true;
  }

  if (target.dataset.pyqComposeSubmit) {
    await submitComposeMoment();
    return true;
  }

  if (target.dataset.pyqAddDescImg) {
    const txt = ($id('st-pyq-img-desc')?.value ?? ui.composeImgDescDraft).trim();
    if (!txt) return true;
    if (ui.composeImages.length >= 9) { showToast('最多只能配 9 张图', true); render(); return true; }
    ui.composeImages.push({ type: 'desc', url: '', text: txt });
    ui.composeImgDescDraft = '';
    render();
    return true;
  }

  if (target.dataset.pyqAddUrlImg) {
    const u = ($id('st-pyq-img-url')?.value ?? ui.composeImgUrlDraft).trim();
    if (!u) return true;
    if (ui.composeImages.length >= 9) { showToast('最多只能配 9 张图', true); render(); return true; }
    ui.composeImages.push({ type: 'img', url: u, text: ui.composeImgDescDraft.trim() });
    ui.composeImgUrlDraft = '';
    ui.composeImgDescDraft = '';
    render();
    return true;
  }

  if (target.dataset.pyqRmImg !== undefined) {
    const idx = Number(target.dataset.pyqRmImg);
    if (idx >= 0 && idx < ui.composeImages.length) {
      ui.composeImages.splice(idx, 1);
      render();
    }
    return true;
  }

  if (target.dataset.pyqFillLoc) {
    ui.composeLoc = target.dataset.pyqFillLoc;
    render();
    return true;
  }

  if (target.dataset.pyqVisMode) {
    ui.composeVis = target.dataset.pyqVisMode;
    ui.composeVisList = [];
    render();
    return true;
  }

  if (target.dataset.pyqVisFriend) {
    const f = target.dataset.pyqVisFriend;
    if (ui.composeVisList.includes(f)) ui.composeVisList = ui.composeVisList.filter(x => x !== f);
    else ui.composeVisList.push(f);
    render();
    return true;
  }

  if (target.dataset.pyqMore) {
    const pid = target.dataset.pyqMore;
    ui.openActionPostId = ui.openActionPostId === pid ? '' : pid;
    render();
    return true;
  }

  if (target.dataset.pyqLike) {
    const md = ensureMomentsData();
    const post = md.posts.find(p => p.id === target.dataset.pyqLike);
    if (post) {
      if (!Array.isArray(post.likes)) post.likes = [];
      if (post.likes.includes('我')) post.likes = post.likes.filter(x => x !== '我');
      else post.likes.push('我');
      saveMomentsData();
    }
    ui.openActionPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqCmtOpen) {
    const pid = target.dataset.pyqCmtOpen;
    ui.openActionPostId = '';
    ui.commentPostId = pid;
    ui.commentReplyTo = '';
    ui.commentDraft = '';
    ui.commentJustOpened = true;
    render();
    return true;
  }

  if (target.dataset.pyqReply) {
    const rawVal = target.dataset.pyqReply;
    const sep = rawVal.indexOf(':');
    const pid = sep >= 0 ? rawVal.slice(0, sep) : rawVal;
    const replyTo = sep >= 0 ? rawVal.slice(sep + 1) : '';
    ui.openActionPostId = '';
    ui.commentPostId = pid;
    ui.commentReplyTo = replyTo;
    ui.commentDraft = '';
    ui.commentJustOpened = true;
    render();
    return true;
  }

  if (target.dataset.pyqCmtSend) {
    const pid = target.dataset.pyqCmtSend;
    const txt = ($id('st-pyq-cmt-input')?.value ?? ui.commentDraft).trim();
    if (!txt) return true;
    const md = ensureMomentsData();
    const post = md.posts.find(p => p.id === pid);
    if (!post) return true;
    if (!Array.isArray(post.comments)) post.comments = [];
    const replyTo = ui.commentReplyTo || '';
    post.comments.push({
      id: `pc_me_${Date.now()}`,
      author: '我',
      replyTo,
      content: txt,
      isMe: true,
      time: parseGameTime().timeStr,
    });
    saveMomentsData();
    ui.commentDraft = '';
    ui.commentReplyTo = '';
    ui.commentPostId = '';
    releaseInputLock();
    render();
    await triggerMomentReactions(post, 'comment', txt, replyTo);
    return true;
  }

  if (target.dataset.pyqReact) {
    const md = ensureMomentsData();
    const post = md.posts.find(p => p.id === target.dataset.pyqReact);
    ui.openActionPostId = '';
    if (post) await triggerMomentReactions(post, 'refresh');
    return true;
  }

  if (target.dataset.pyqDel) {
    const pid = target.dataset.pyqDel;
    if (!uiConfirm('确定删除这条朋友圈动态吗？')) return true;
    const md = ensureMomentsData();
    md.posts = md.posts.filter(p => p.id !== pid);
    md.notifications = md.notifications.filter(n => n.postId !== pid);
    saveMomentsData();
    if (ui.commentPostId === pid) ui.commentPostId = '';
    if (ui.openActionPostId === pid) ui.openActionPostId = '';
    render();
    return true;
  }

  if (target.dataset.pyqStory) {
    writeMomentToStory(target.dataset.pyqStory);
    return true;
  }

  if (target.dataset.pyqPhoto) {
    const [pid, idxStr] = String(target.dataset.pyqPhoto).split(':');
    const idx = Number(idxStr);
    const md = ensureMomentsData();
    const post = md.posts.find(p => p.id === pid);
    const im = post?.images?.[idx];
    if (!im) return true;
    if (im.blurred && !im.revealed) {
      im.revealed = true;
      saveMomentsData();
      render();
      return true;
    }
    ui.lightbox = {
      type: im.type,
      url: im.url,
      text: im.text,
      tone: pickPhotoTone(im.text, post.visibility === 'only_me' || im.blurred),
      author: post.isMe ? getUserDisplayName() : post.author,
      time: post.time,
    };
    render();
    return true;
  }

  return false;
}

function onDeleteCharacter(name) {
  const n = String(name || '').trim();
  if (!n) return;
  if (ui.profileChar === n) ui.profileChar = '';
  const md = ensureMomentsData();
  md.posts = md.posts.filter(p => p.author !== n);
  md.notifications = md.notifications.filter(it => it.actor !== n);
  saveMomentsData();
}

return {
  ensureMomentsData,
  saveMomentsData,
  getUnreadNotifCount,
  isSubViewOpen,
  renderMomentsApp,
  bindEvents,
  handleClick,
  generateMomentsFeed,
  triggerMomentReactions,
  onDeleteCharacter,
};
