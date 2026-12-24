'use strict';
const {
  STORAGE_KEY_JOBS_PREFIX, saveJSON, getCurrentSaveKey, getCurrentChatMessageCount,
  state, syncPhoneToChatMetadata, parseGameTime, ICONS, esc, getGameDateKey,
  appendToTavernInput, getProfileDataFromMvu, mutateMvuPlayer, isMvuTaskCompleted,
  grantHypnosisExp, render, $id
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
    },
  ];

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
    saveJobsData();
    await mutateMvuPlayer(p => {
      if (!p.进行中任务 || typeof p.进行中任务 !== 'object' || Array.isArray(p.进行中任务)) p.进行中任务 = {};
      p.进行中任务[job.title] = {
        类型: '打工',
        地点: job.loc,
        报酬: `¥${job.pay.toLocaleString()}`,
        进度: '进行中',
        是否完成: false,
      };
    });
    showJobsToast(`已报名「${job.title}」，同步至进行中任务`);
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
    const text = `前往「${job.loc}」参加日结打工「${job.title}」（班次 ${job.shift}，日结 ¥${job.pay.toLocaleString()}）。`;
    const ok = appendToTavernInput(text);
    showJobsToast(ok ? '已写入酒馆输入框，直接发送即可推进剧情' : '未找到酒馆输入框，请切回聊天页');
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

    const filtered = DAILY_JOBS_LIST.filter(j => {
      if (state.jobsTab === 'active' && !activeSet.has(j.id)) return false;
      if (state.jobsTab === 'find' && state.jobsCat !== 'all' && j.cat !== state.jobsCat) return false;
      if (q && !(j.title.toLowerCase().includes(q) || j.loc.toLowerCase().includes(q) || j.desc.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });

    return filtered.length
      ? filtered.map(j => {
          const isAct = activeSet.has(j.id);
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
              <input id="st-jb-search" type="text" placeholder="搜索岗位、地点或关键词..." value="${esc(state.jobsQuery || '')}" />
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
