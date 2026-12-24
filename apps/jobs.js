'use strict';
const {
  STORAGE_KEY_JOBS_PREFIX, saveJSON, getCurrentSaveKey, getCurrentChatMessageCount,
  state, syncPhoneToChatMetadata, parseGameTime, ICONS, esc, getGameDateKey,
  appendToTavernInput, getProfileDataFromMvu, mutateMvuPlayer, isMvuTaskCompleted,
  grantHypnosisExp, render, $id,
  DEFAULT_AVATARS, getCharRecord, getCharColor
} = ctx;

  // =========================================================================
  // 模块：打工日结（现代轻爽移动端 App）
  // =========================================================================
  const DAILY_JOBS_LIST = [
    {
      id: 'jb_konbini',
      title: '站前 24h 便利店早班理货',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川站前商业街 · 便利店',
      shift: '07:00 - 11:00',
      pay: 4200,
      exp: 6,
      tags: ['日结现领', '零风险', '新手友好'],
      desc: '负责货架补货、便当上架与收银协助，店长人很随和，下班即可现结工资。',
      encounters: [
        { char: '犬冢夏美', role: '晨跑常客', scene: '晨跑结束后带着薄汗进来买冰镇运动饮料，凑在收银台前顺口和你搭话' },
        { char: '静内萤火', role: '抢限量甜点', scene: '上学前溜进来翻找新品布丁，一眼认出穿制服的你，笑着凑过来求帮忙留货' },
        { char: '田浦汐见', role: '挑早饭便当', scene: '睡眼惺忪站在热柜前纠结饭团口味，结账时迷迷糊糊差点忘拿零钱' },
        { char: '富川紫云', role: '买无糖咖啡', scene: '一大早冷着脸挑走罐装黑咖啡，临出门前淡淡扫了眼柜台里的你' },
      ],
    },
    {
      id: 'jb_bakery',
      title: '樱花洋果子店前台协助',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川商业街 · 樱花洋果子店',
      shift: '15:30 - 19:30',
      pay: 5800,
      exp: 8,
      tags: ['日结现领', '包甜点', '零风险'],
      desc: '负责打包西点礼盒与迎宾结账，客流稳定，还能免费带走当日余下的泡芙。',
      encounters: [
        { char: '西园寺爱丽莎', role: '甜品常客', scene: '放学后独自来买限量草莓千层，撞见系着围裙的你时微微挑眉端起架子' },
        { char: '田浦汐见', role: '闻香驻足', scene: '趴在橱窗前盯着刚出炉的泡芙挪不动步，眼巴巴等你打包完递出来' },
        { char: '静内萤火', role: '社团采购', scene: '替社团来订放学茶点盒，顺手拉你在试吃区兴致勃勃聊个不停' },
        { char: '小麻吕', role: '红豆面包控', crossover: true, scene: '慢吞吞指着刚上架的红豆夹心点心，轻声问你今天还有没有热的' },
      ],
    },
    {
      id: 'jb_library',
      title: '樱川高校图书馆闭馆整理',
      cat: 'campus',
      catLabel: '校内/周边',
      loc: '樱川高等学校 · 图书馆',
      shift: '16:30 - 19:00',
      pay: 3500,
      exp: 10,
      tags: ['校内安全', '安静轻松', '高经验'],
      desc: '协助图书归架与借阅登记，环境安静，顺便能观察各色来往人流锻炼专注力。',
      encounters: [
        { char: '日高舞夜', role: '留校自习', scene: '放学后仍在深处书架旁安静刷题，临近闭馆时偌大阅览室只剩你们两人' },
        { char: '鹦川流衣', role: '查阅教案', scene: '抱着几本古籍站在高书架前踮脚归书，正好需要你在身后顺手托一把' },
        { char: '富川紫云', role: '角落躲清静', scene: '靠在窗边死角戴着耳机翻看画册，听见推书车声懒洋洋抬眼看你' },
        { char: '古见硝子', role: '静静还书', crossover: true, scene: '抱着厚厚一摞参考书站在还书台前，有点紧张地把笔记递给你看' },
      ],
    },
    {
      id: 'jb_catcafe',
      title: '肉球猫咖周末/放学兼职',
      cat: 'street',
      catLabel: '商业街',
      loc: '樱川商业街 · 肉球猫咖',
      shift: '14:00 - 19:00',
      pay: 6800,
      exp: 10,
      tags: ['日结现领', '人气店', '零风险'],
      desc: '照顾店里的猫咪、端送饮品并维持包厢整洁，小费和日结薪水都很可观。',
      encounters: [
        { char: '西园寺爱丽莎', role: '偷偷吸猫', scene: '避开同学独自窝在软垫包厢里撸橘猫，被端饮品进来的你当场撞个正着' },
        { char: '静内萤火', role: '撸猫狂魔', scene: '被三只奶猫围在膝头笑成一团，立刻招呼你拿逗猫棒过来一起坐' },
        { char: '丰乡沙流', role: '打卡自拍', scene: '在窗边卡座里补完妆拍照，发现服务生是你后坏笑着勾手让你过来点单' },
        { char: '宇崎花', role: '热闹包厢', crossover: true, scene: '盘腿坐在软垫上和布偶猫较劲，见你端来饮料立刻嚷嚷着凑过来调侃' },
      ],
    },
    {
      id: 'jb_florist',
      title: '站前花店花束包装与配送',
      cat: 'campus',
      catLabel: '校内/周边',
      loc: '樱川站南口 · 晴空花店',
      shift: '13:00 - 17:00',
      pay: 5000,
      exp: 8,
      tags: ['日结现领', '短途配送', '零风险'],
      desc: '帮忙修剪花枝、包装预订花束并送到附近街区，节奏轻松，适合课余赚外快。',
      encounters: [
        { char: '鹦川流衣', role: '挑选瓶花', scene: '俯身挑着摆在教员室里的白桔梗与百合，选花束时与你肩并肩站得很近' },
        { char: '日高舞夜', role: '替家订花', scene: '替家中晚宴核对预订礼花卡片，在安静的花房包装台前与你短暂独处' },
        { char: '丰乡沙流', role: '顺路逛店', scene: '拎着购物袋进来买配饰小花，靠在柜台边饶有兴致地打量穿围裙的你' },
        { char: '蕾姆', role: '挑选窗台花', crossover: true, scene: '认真挑着摆在窗台的新鲜白花，温柔礼貌地向你请教养护细节' },
      ],
    },
    {
      id: 'jb_bookstore',
      title: '椿木古书店晚班盘点',
      cat: 'night',
      catLabel: '晚间高薪',
      loc: '旧城区边缘 · 椿木古书店',
      shift: '19:30 - 23:00',
      pay: 11500,
      exp: 15,
      tags: ['晚间高薪', '高经验', '日结现领'],
      desc: '清点古旧藏书与录入目录，老板出手阔绰，适合想一次攒够生活费的学生。',
      encounters: [
        { char: '鹦川流衣', role: '晚间淘孤本', scene: '天黑后独自来翻找绝版文学注本，昏黄灯光下的狭窄书廊里静得只剩呼吸声' },
        { char: '富川紫云', role: '夜寻旧画册', scene: '窝在里间冷门艺术书架前翻找旧画集，夜深店里几乎没有其他客人' },
        { char: '日高舞夜', role: '晚归顺路', scene: '补习班散场后顺路来找绝版参考辞典，见店里只有你值晚班微怔片刻' },
        { char: '小鸟游六花', role: '寻找魔导书', crossover: true, scene: '煞有介事地在深处书架翻找奇怪古籍，被你轻喊一声吓得一激灵' },
      ],
    },
  ];

  function hashJobKey(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  // 按游戏日期为今日 6 份打工稳定轮换「今日偶遇角色」（联动角色仅在已解锁入档时参与，且尽量错开同日重复）
  function buildTodayJobEncounters(dateKey) {
    const usedChars = new Set();
    const map = {};
    const dk = String(dateKey || 'day0');
    DAILY_JOBS_LIST.forEach(job => {
      const list = Array.isArray(job.encounters) ? job.encounters : [];
      const avail = list.filter(e => {
        if (!e.crossover) return true;
        return typeof getCharRecord === 'function' && Boolean(getCharRecord(e.char) || getCharRecord(`陆奥${e.char}`));
      });
      const pool = avail.length ? avail : list;
      if (!pool.length) return;
      const start = hashJobKey(`${dk}|${job.id}`) % pool.length;
      let picked = pool[start];
      for (let step = 0; step < pool.length; step++) {
        const cand = pool[(start + step) % pool.length];
        if (!usedChars.has(cand.char)) {
          picked = cand;
          break;
        }
      }
      usedChars.add(picked.char);
      map[job.id] = picked;
    });
    return map;
  }

  function getJobTodayEncounter(jobId) {
    const dateKey = getGameDateKey(parseGameTime());
    const encMap = buildTodayJobEncounters(dateKey);
    return encMap[jobId] || null;
  }

  function cloneDefaultJobsData() {
    return {
      activeIds: [],
      todayDone: 0,
      totalEarned: 0,
    };
  }


  const JOBS_DAILY_LIMIT = 2;
  function ensureJobsData() {
    if (!state.jobsData || typeof state.jobsData !== 'object') {
      state.jobsData = cloneDefaultJobsData();
    }
    if (!Array.isArray(state.jobsData.activeIds)) state.jobsData.activeIds = [];
    if (typeof state.jobsData.todayDone !== 'number') state.jobsData.todayDone = 0;
    if (typeof state.jobsData.totalEarned !== 'number') state.jobsData.totalEarned = 0;
    if (!Array.isArray(state.jobsData.todayDoneIds)) state.jobsData.todayDoneIds = [];
    if (!state.jobsData.acceptedFloors || typeof state.jobsData.acceptedFloors !== 'object') state.jobsData.acceptedFloors = {};
    const curDateKey = getGameDateKey(parseGameTime());
    if (state.jobsData.lastWorkDate && state.jobsData.lastWorkDate !== curDateKey) {
      state.jobsData.todayDone = 0;
      state.jobsData.todayDoneIds = [];
      state.jobsData.lastWorkDate = curDateKey;
    } else if (!state.jobsData.lastWorkDate) {
      state.jobsData.lastWorkDate = curDateKey;
    }
    return state.jobsData;
  }

  function saveJobsData() {
    ensureJobsData();
    syncPhoneToChatMetadata();
  }

  function showJobsToast(msg) {
    state.jobsToast = msg;
    if (state.jobsToastTimer) clearTimeout(state.jobsToastTimer);
    render();
    state.jobsToastTimer = setTimeout(() => {
      state.jobsToast = '';
      state.jobsToastTimer = null;
      if (state.activeApp === 'jobs') render();
    }, 2400);
  }

  async function applyDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    if (jd.activeIds.includes(jobId)) {
      showJobsToast('你已经报名过这个岗位啦');
      return;
    }
    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
      showJobsToast(`今日已完成 ${JOBS_DAILY_LIMIT} 份日结工，请推进至次日再接`);
      return;
    }
    if (jd.todayDoneIds.includes(jobId)) {
      showJobsToast('该岗位今日已完成过，换个岗位或明天再来吧');
      return;
    }
    jd.activeIds.push(jobId);
    jd.acceptedFloors[jobId] = getCurrentChatMessageCount();
    const enc = getJobTodayEncounter(jobId);
    saveJobsData();
    await mutateMvuPlayer(p => {
      if (!p.进行中任务 || typeof p.进行中任务 !== 'object' || Array.isArray(p.进行中任务)) p.进行中任务 = {};
      p.进行中任务[job.title] = {
        类型: '打工',
        地点: job.loc,
        报酬: `¥${job.pay.toLocaleString()}`,
        ...(enc ? { 今日偶遇: `${enc.char}（${enc.role}）` } : {}),
        进度: '进行中',
        是否完成: false,
      };
    });
    showJobsToast(enc ? `已报名「${job.title}」（今日偶遇：${enc.char}）` : `已报名「${job.title}」，同步至进行中任务`);
  }

  async function cancelDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    jd.activeIds = jd.activeIds.filter(id => id !== jobId);
    delete jd.acceptedFloors[jobId];
    saveJobsData();
    await mutateMvuPlayer(p => {
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[job.title];
      }
    });
    showJobsToast(`已取消「${job.title}」排班`);
  }

  function writeDailyJobToStory(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const enc = getJobTodayEncounter(jobId);
    const encClause = enc ? `期间正好在店内偶遇「${enc.char}」——${enc.scene}。` : '';
    const text = `前往「${job.loc}」参加日结打工「${job.title}」（班次 ${job.shift}，日结 ¥${job.pay.toLocaleString()}）。${encClause}`;
    const ok = appendToTavernInput(text);
    showJobsToast(ok ? (enc ? `已带入「${enc.char}」偶遇契机写入酒馆输入框` : '已写入酒馆输入框，直接发送即可推进剧情') : '未找到酒馆输入框，请切回聊天页');
  }

  async function settleDailyJob(jobId) {
    const job = DAILY_JOBS_LIST.find(j => j.id === jobId);
    if (!job) return;
    const jd = ensureJobsData();
    if (!jd.activeIds.includes(jobId)) return;
    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
      showJobsToast(`今日已达日结上限（${JOBS_DAILY_LIMIT} 份），请推进至次日再结算`);
      return;
    }
    if (!isMvuTaskCompleted(job.title)) {
      showJobsToast('需先在正文中完成该打工，待变量「是否完成」变为 true 后即可领薪！');
      return;
    }
    jd.activeIds = jd.activeIds.filter(id => id !== jobId);
    delete jd.acceptedFloors[jobId];
    jd.todayDone += 1;
    if (!jd.todayDoneIds.includes(jobId)) jd.todayDoneIds.push(jobId);
    jd.totalEarned += job.pay;
    saveJobsData();
    let leveledUp = false;
    await mutateMvuPlayer(p => {
      p.金钱 = (Number(p.金钱) || 0) + job.pay;
      if (typeof grantHypnosisExp === 'function') {
        const lvRes = grantHypnosisExp(p, job.exp);
        if (lvRes && lvRes.leveledUp) leveledUp = true;
      } else {
        p.催眠术经验 = (Number(p.催眠术经验) || 0) + job.exp;
        if ((Number(p.催眠术等级) || 1) === 1 && p.催眠术经验 >= 80) {
          p.催眠术等级 = 2;
          leveledUp = true;
        }
      }
      if (p.进行中任务 && typeof p.进行中任务 === 'object') {
        delete p.进行中任务[job.title];
      }
    });
    showJobsToast(
      leveledUp
        ? `领薪成功！+¥${job.pay.toLocaleString()}，催眠术升至 Lv.2！`
        : `领薪成功！+¥${job.pay.toLocaleString()}，+${job.exp} EXP`
    );
  }

  function buildJobsListHtml() {
    const jd = ensureJobsData();
    const activeSet = new Set(jd.activeIds);
    const q = String(state.jobsQuery || '').trim().toLowerCase();
    const encMap = buildTodayJobEncounters(getGameDateKey(parseGameTime()));

    const filtered = DAILY_JOBS_LIST.filter(j => {
      if (state.jobsTab === 'active' && !activeSet.has(j.id)) return false;
      if (state.jobsTab === 'find' && state.jobsCat !== 'all' && j.cat !== state.jobsCat) return false;
      if (q) {
        const enc = encMap[j.id];
        const encTxt = enc ? `${enc.char} ${enc.role} ${enc.scene}`.toLowerCase() : '';
        if (!(j.title.toLowerCase().includes(q) || j.loc.toLowerCase().includes(q) || j.desc.toLowerCase().includes(q) || encTxt.includes(q))) {
          return false;
        }
      }
      return true;
    });

    return filtered.length
      ? filtered.map(j => {
          const isAct = activeSet.has(j.id);
          const enc = encMap[j.id];
          const encAva = enc ? (state.avatars?.[enc.char] || DEFAULT_AVATARS?.[enc.char] || '') : '';
          const encColor = enc && typeof getCharColor === 'function' ? getCharColor(enc.char) : '#ec4899';
          const encHtml = enc ? `
            <div class="jb-enc-strip">
              <div class="jb-enc-ava" style="background:${esc(encColor)};">
                ${encAva ? `<img src="${esc(encAva)}" alt="${esc(enc.char)}" data-fb-text="${esc(enc.char[0] || '遇')}">` : esc(enc.char[0] || '遇')}
              </div>
              <div class="jb-enc-body">
                <div class="jb-enc-head">
                  <span>✨ 今日偶遇 · ${esc(enc.char)}</span>
                  <span class="jb-enc-role">${esc(enc.role)}</span>
                </div>
                <div class="jb-enc-scene">${esc(enc.scene)}</div>
              </div>
            </div>` : '';
          return `
            <div class="jb-card">
              <div class="jb-card-top">
                <div class="jb-card-title">${esc(j.title)}</div>
                <div class="jb-card-pay">¥${j.pay.toLocaleString()}</div>
              </div>
              <div class="jb-card-meta">
                <span>📍 ${esc(j.loc)}</span>
                <span>🕒 ${esc(j.shift)}</span>
              </div>
              <div class="jb-card-meta">
                <span class="jb-tag blue">${esc(j.catLabel)}</span>
                ${j.tags.map(t => `<span class="jb-tag ${t.includes('零风险') || t.includes('安全') ? 'green' : ''}">${esc(t)}</span>`).join('')}
              </div>
              <div class="jb-card-desc">${esc(j.desc)}</div>
              ${encHtml}
              <div class="jb-card-foot">
                <span class="jb-exp-pill">+${j.exp} EXP · 零怀疑度</span>
                <div class="jb-btn-row">
                  ${(() => {
                    if (isAct) {
                      const ready = isMvuTaskCompleted(j.title);
                      return `<button class="jb-btn ghost" data-jb-write="${j.id}">写入剧情</button>
                       <button class="jb-btn ${ready ? 'success' : 'ghost'}" data-jb-settle="${j.id}">${ready ? '结算领薪' : '待正文完成'}</button>
                       <button class="jb-btn danger" data-jb-cancel="${j.id}">取消</button>`;
                    }
                    if (jd.todayDoneIds.includes(j.id)) {
                      return `<button class="jb-btn ghost" disabled>今日已完工</button>`;
                    }
                    if (jd.todayDone >= JOBS_DAILY_LIMIT) {
                      return `<button class="jb-btn ghost" disabled>今日已达上限(${JOBS_DAILY_LIMIT})</button>`;
                    }
                    return `<button class="jb-btn primary" data-jb-apply="${j.id}">立即报名</button>`;
                  })()}
                </div>
              </div>
            </div>`;
        }).join('')
      : `<div class="jb-empty">${state.jobsTab === 'active' ? '当前还没有已报名的兼职排班，去「找兼职」挑一个吧～' : '没有匹配该条件的日结岗位'}</div>`;
  }

  function renderJobs() {
    const jd = ensureJobsData();
    const pf = getProfileDataFromMvu();

    const cats = [
      { id: 'all', label: '全部岗位' },
      { id: 'street', label: '商业街' },
      { id: 'campus', label: '校内/周边' },
      { id: 'night', label: '晚间高薪' },
    ];

    const listHtml = buildJobsListHtml();

    return `
      <div class="jb-app">
        <div class="jb-topbar">
          <button class="jb-back" data-open-app="home" title="返回桌面">${ICONS.back}</button>
          <div class="jb-title-wrap">
            <div class="jb-title">打工日结</div>
            <div class="jb-sub">樱川本地直招 · 下班现结</div>
          </div>
          <span class="jb-city-pill">樱川市</span>
        </div>
        <div class="jb-scroll">
          <div class="jb-summary">
            <div>
              <div class="jb-sum-lbl">当前持有现金</div>
              <div class="jb-sum-val">¥${Number(pf.yen || 0).toLocaleString()}</div>
            </div>
            <div class="jb-sum-right">
              <div class="jb-sum-badge">今日已结算 ${jd.todayDone} 单</div>
              <div class="jb-sum-safe">正规打工 · 0 公众怀疑度</div>
            </div>
          </div>

          ${state.jobsTab === 'find' ? `
            <div class="jb-search-box">
              ${ICONS.search}
              <input id="st-jb-search" type="text" placeholder="搜索岗位、地点或今日偶遇角色..." value="${esc(state.jobsQuery || '')}" />
            </div>
            <div class="jb-chips">
              ${cats.map(c => `<button class="jb-chip ${state.jobsCat === c.id ? 'active' : ''}" data-jb-cat="${c.id}">${c.label}</button>`).join('')}
            </div>
          ` : ''}

          <div id="st-jb-list-body">${listHtml}</div>
        </div>
        <div class="jb-bottom-nav">
          <button class="jb-nav-btn ${state.jobsTab === 'find' ? 'active' : ''}" data-jb-tab="find">🔍 找兼职</button>
          <button class="jb-nav-btn ${state.jobsTab === 'active' ? 'active' : ''}" data-jb-tab="active">📋 我的排班 (${jd.activeIds.length})</button>
        </div>
        ${state.jobsToast ? `<div class="jb-toast">${esc(state.jobsToast)}</div>` : ''}
      </div>
    `;
  }

  function handleClick(e) {
    const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
    const target = elTarget?.closest?.('[data-jb-tab],[data-jb-cat],[data-jb-apply],[data-jb-cancel],[data-jb-write],[data-jb-settle]');
    if (!target) return false;
    if (target.dataset.jbTab) {
      state.jobsTab = target.dataset.jbTab;
      render();
      return true;
    }
    if (target.dataset.jbCat) {
      state.jobsCat = target.dataset.jbCat;
      render();
      return true;
    }
    if (target.dataset.jbApply) {
      applyDailyJob(target.dataset.jbApply);
      return true;
    }
    if (target.dataset.jbCancel) {
      cancelDailyJob(target.dataset.jbCancel);
      return true;
    }
    if (target.dataset.jbWrite) {
      writeDailyJobToStory(target.dataset.jbWrite);
      return true;
    }
    if (target.dataset.jbSettle) {
      settleDailyJob(target.dataset.jbSettle);
      return true;
    }
    return false;
  }

  function bindEvents() {
    const jbSearch = $id('st-jb-search');
    if (jbSearch) {
      const updateList = val => {
        state.jobsQuery = val;
        const listEl = $id('st-jb-list-body');
        if (listEl) listEl.innerHTML = buildJobsListHtml();
      };
      jbSearch.addEventListener('input', ev => {
        if (ev.isComposing) return;
        updateList(ev.target.value);
      });
      jbSearch.addEventListener('compositionend', ev => updateList(ev.target.value));
    }
  }

return {
  DAILY_JOBS_LIST, ensureJobsData, saveJobsData,
  applyDailyJob, cancelDailyJob, writeDailyJobToStory, settleDailyJob, renderJobs,
  handleClick, bindEvents
};
