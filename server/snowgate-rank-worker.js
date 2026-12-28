/**
 * 雪扉秘境 v4.0 · Cloudflare Workers + KV 零运维免费联网排行榜 & 雪渊失落行囊后端
 *
 * 部署方式：
 * 1. Cloudflare Dashboard -> Workers & Pages -> Create Worker -> 粘贴本文件全部代码并部署
 * 2. Storage & Databases -> KV -> Create Namespace，命名为 SNOWGATE_KV
 * 3. 在 Worker 的 Settings -> Bindings -> Add KV Namespace，Variable name 严格填：SNOWGATE_KV
 * 4. 把 Worker 网址（如 https://snowgate-rank.你的名字.workers.dev）填进雪扉秘境「雪渊榜 -> 联网设置」即可！
 *
 * 永久不休眠 · 每天 100,000 次免费请求 · 无需电脑挂机
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

const MAX_BOARD_SIZE = 20;
const MAX_LOST_PACKS = 40;
const MAX_SINGLE_ITEM_TOKEN = 80000;
const MAX_RUN_TOTAL_TOKEN = 500000;

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: CORS_HEADERS });
}

function cleanStr(s, maxLen = 18) {
  return String(s ?? '')
    .replace(/[<>&"'`\r\n\t]/g, '')
    .trim()
    .slice(0, maxLen);
}

async function getJson(kv, key, fallback) {
  try {
    const raw = await kv.get(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const kv = env && env.SNOWGATE_KV;
    if (!kv) {
      return jsonResp({ ok: false, error: '未绑定 KV 命名空间 SNOWGATE_KV，请检查 Worker Settings -> Bindings！' }, 500);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // 1. 连通性探测
    if (request.method === 'GET' && (path === '/' || path === '/api/ping')) {
      return jsonResp({ ok: true, service: 'snowgate-rank', version: '4.0', ts: Date.now() });
    }

    // 2. 读取排行榜（支持单局暴富榜 / 硬核猛男榜 / 大红总资产榜）
    if (request.method === 'GET' && path === '/api/rank') {
      const board = url.searchParams.get('board') || 'all';
      const [wealth, hardcore, collector] = await Promise.all([
        getJson(kv, 'board:wealth', []),
        getJson(kv, 'board:hardcore', []),
        getJson(kv, 'board:collector', []),
      ]);
      if (board === 'wealth') return jsonResp({ ok: true, board: 'wealth', list: wealth.slice(0, MAX_BOARD_SIZE) });
      if (board === 'hardcore') return jsonResp({ ok: true, board: 'hardcore', list: hardcore.slice(0, MAX_BOARD_SIZE) });
      if (board === 'collector') return jsonResp({ ok: true, board: 'collector', list: collector.slice(0, MAX_BOARD_SIZE) });
      return jsonResp({
        ok: true,
        wealth: wealth.slice(0, MAX_BOARD_SIZE),
        hardcore: hardcore.slice(0, MAX_BOARD_SIZE),
        collector: collector.slice(0, MAX_BOARD_SIZE),
        totalPlayers: collector.length,
        updatedAt: Date.now(),
      });
    }

    // 3. 提交任意楼层成功撤离收获（按撤离价值排序，上限 20 人，高价值挤兑低价值）
    // 注：当前基于 Cloudflare KV 整块读改写（最终一致性），高并发下可能出现覆盖；若玩家量增大可迁移至 D1 或 Durable Objects
    if (request.method === 'POST' && path === '/api/submit') {
      let body;
      try { body = await request.json(); } catch { return jsonResp({ ok: false, error: 'JSON 格式无效' }, 400); }

      const floor = Math.max(0, Math.min(4, Math.round(Number(body.floor) || 0)));
      if (floor < 1) {
        return jsonResp({ ok: false, error: '缺少有效的撤离楼层信息！' }, 400);
      }

      const playerId = cleanStr(body.playerId, 40);
      const runId = cleanStr(body.runId, 48);
      const nickname = cleanStr(body.nickname, 14) || '无名摸金客';
      if (!playerId || !runId) {
        return jsonResp({ ok: false, error: '缺少 playerId 或 runId' }, 400);
      }

      // 防连点重复提交同一趟撤离
      const seenKey = `seen:${runId}`;
      const alreadySeen = await kv.get(seenKey);
      if (alreadySeen) {
        return jsonResp({ ok: false, error: '本趟撤离记录已上传过啦，不能重复刷榜哦！' }, 409);
      }

      // 冷却限流（同设备 12 秒内限传 1 次）
      const cdKey = `cd:${playerId}`;
      if (await kv.get(cdKey)) {
        return jsonResp({ ok: false, error: '上传太快啦，请稍等几秒再试！' }, 429);
      }

      const totalTokens = Math.round(Number(body.totalTokens) || 0);
      const bountyMult = Number(body.bountyMult) >= 1.3 ? 1.35 : 1.0;
      const durationSec = Math.max(0, Math.round(Number(body.durationSec) || 0));
      const steps = Math.max(1, Math.min(999, Math.round(Number(body.steps) || 1)));
      const kills = Math.max(0, Math.min(200, Math.round(Number(body.kills) || 0)));
      const sexWins = Math.max(0, Math.min(kills, Math.round(Number(body.sexWins) || 0)));
      const hardcore = Boolean(body.hardcore);
      const bossKilled = Boolean(body.bossKilled);
      const party = Array.isArray(body.party) ? body.party.map(x => cleanStr(x, 10)).filter(Boolean).slice(0, 3) : [];
      const itemsDigest = Array.isArray(body.itemsDigest) ? body.itemsDigest.slice(0, 60) : [];

      if (totalTokens <= 0 || totalTokens > MAX_RUN_TOTAL_TOKEN) {
        return jsonResp({ ok: false, error: '收获估值超出合法区间，校验未通过' }, 400);
      }
      if (durationSec > 0 && durationSec < 4) {
        return jsonResp({ ok: false, error: '探索耗时异常过短，校验未通过' }, 400);
      }

      // 核对明细估值总和，防止前端直接篡改 totalTokens
      if (itemsDigest.length > 0) {
        let sumDigest = 0;
        for (const it of itemsDigest) {
          const tv = Math.round(Number(it.tokenVal) || 0);
          if (tv < 0 || tv > MAX_SINGLE_ITEM_TOKEN) {
            return jsonResp({ ok: false, error: '单件秘宝估值异常，校验未通过' }, 400);
          }
          sumDigest += tv;
        }
        const diff = Math.abs(sumDigest - totalTokens);
        if (diff > Math.max(60, totalTokens * 0.08)) {
          return jsonResp({ ok: false, error: '战利品明细与总估值不符，校验未通过' }, 400);
        }
      }

      const mythicNames = Array.isArray(body.mythicNames)
        ? body.mythicNames.map(x => cleanStr(x, 18)).filter(Boolean).slice(0, 8)
        : [];
      const mythicCount = Math.max(mythicNames.length, Math.min(12, Math.round(Number(body.mythicCount) || 0)));

      const entry = {
        playerId,
        nickname,
        floor,
        totalTokens,
        totalYen: totalTokens * 100,
        bountyMult,
        bossKilled,
        hardcore,
        mythicCount,
        mythicNames,
        party,
        kills,
        sexWins,
        steps,
        ts: Date.now(),
      };

      const [wealth, hardcoreList, collector] = await Promise.all([
        getJson(kv, 'board:wealth', []),
        getJson(kv, 'board:hardcore', []),
        getJson(kv, 'board:collector', []),
      ]);

      // 更新单局暴富榜（每位玩家保留历史最高一局，同分先到先得）
      const upsertBest = (list, item) => {
        const idx = list.findIndex(x => x.playerId === item.playerId);
        if (idx >= 0) {
          if (item.totalTokens >= list[idx].totalTokens) {
            list[idx] = item;
          } else {
            list[idx].nickname = item.nickname;
          }
        } else {
          list.push(item);
        }
        list.sort((a, b) => (b.totalTokens - a.totalTokens) || (a.ts - b.ts));
        return list.slice(0, MAX_BOARD_SIZE);
      };

      const nextWealth = upsertBest(wealth, entry);
      const nextHardcore = hardcore ? upsertBest(hardcoreList, entry) : hardcoreList;

      // 更新大红与累计资产榜
      const cIdx = collector.findIndex(x => x.playerId === playerId);
      if (cIdx >= 0) {
        const cur = collector[cIdx];
        cur.nickname = nickname;
        cur.lifetimeTokens = (Number(cur.lifetimeTokens) || 0) + totalTokens;
        cur.totalMythics = (Number(cur.totalMythics) || 0) + mythicCount;
        cur.extracts = (Number(cur.extracts) || 0) + 1;
        cur.bestSingle = Math.max(Number(cur.bestSingle) || 0, totalTokens);
        cur.hardcore = cur.hardcore || hardcore;
        cur.party = party;
        cur.ts = Date.now();
      } else {
        collector.push({
          playerId,
          nickname,
          lifetimeTokens: totalTokens,
          totalMythics: mythicCount,
          extracts: 1,
          bestSingle: totalTokens,
          hardcore,
          party,
          ts: Date.now(),
        });
      }
      collector.sort((a, b) => (b.lifetimeTokens - a.lifetimeTokens) || (b.totalMythics - a.totalMythics));
      const nextCollector = collector.slice(0, MAX_BOARD_SIZE);

      await Promise.all([
        kv.put('board:wealth', JSON.stringify(nextWealth)),
        hardcore ? kv.put('board:hardcore', JSON.stringify(nextHardcore)) : Promise.resolve(),
        kv.put('board:collector', JSON.stringify(nextCollector)),
        kv.put(seenKey, '1', { expirationTtl: 60 * 60 * 24 * 30 }),
        kv.put(cdKey, '1', { expirationTtl: 12 }),
      ]);

      const rankWealth = nextWealth.findIndex(x => x.playerId === playerId) + 1;
      const rankHardcore = hardcore ? (nextHardcore.findIndex(x => x.playerId === playerId) + 1) : 0;
      const rankCollector = nextCollector.findIndex(x => x.playerId === playerId) + 1;

      return jsonResp({
        ok: true,
        ranks: { wealth: rankWealth, hardcore: rankHardcore, collector: rankCollector },
        wealth: nextWealth.slice(0, MAX_BOARD_SIZE),
        hardcore: nextHardcore.slice(0, MAX_BOARD_SIZE),
        collector: nextCollector.slice(0, MAX_BOARD_SIZE),
      });
    }

    // 4. 异步轻联机彩蛋：第 4 层战败投入「雪渊失落行囊」
    // 注：当前基于 Cloudflare KV 整块读改写（最终一致性），高并发下可能出现覆盖；若玩家量增大可迁移至 D1 或 Durable Objects
    if (request.method === 'POST' && path === '/api/lostpack') {
      let body;
      try { body = await request.json(); } catch { return jsonResp({ ok: false, error: 'JSON 无效' }, 400); }
      const playerId = cleanStr(body.playerId, 40);
      const nickname = cleanStr(body.nickname, 14) || '倒霉摸金客';
      const note = cleanStr(body.note, 48) || '替我把宝贝带出漆黑雪渊啊……！';
      const killer = cleanStr(body.killer, 20) || '深渊妖魔';
      const item = body.item && typeof body.item === 'object' ? body.item : null;
      if (!playerId || !item || !item.name) return jsonResp({ ok: false, error: '缺少遗落物品信息' }, 400);

      // 冷却限流（同设备 15 秒内限投 1 次，防止恶意刷爆行囊池）
      const lpCdKey = `lpcd:${playerId}`;
      if (await kv.get(lpCdKey)) {
        return jsonResp({ ok: false, error: '投递太快啦，请稍等几秒再试！' }, 429);
      }

      const safeItem = {
        name: cleanStr(item.name, 22),
        rarity: cleanStr(item.rarity, 16) || 'epic',
        iconKey: cleanStr(item.iconKey, 32) || 'loot_moon_fan',
        w: Math.max(1, Math.min(3, Number(item.w) || 2)),
        h: Math.max(1, Math.min(3, Number(item.h) || 2)),
        tokenVal: Math.max(50, Math.min(MAX_SINGLE_ITEM_TOKEN, Math.round(Number(item.tokenVal) || 300))),
        desc: cleanStr(item.desc, 60) || '其他玩家在漆黑雪渊战败时遗落的珍宝。',
      };

      const packs = await getJson(kv, 'lostpacks', []);
      packs.unshift({ id: `lp_${Date.now()}`, playerId, nickname, killer, note, item: safeItem, ts: Date.now() });
      await Promise.all([
        kv.put('lostpacks', JSON.stringify(packs.slice(0, MAX_LOST_PACKS))),
        kv.put(lpCdKey, '1', { expirationTtl: 15 }),
      ]);
      return jsonResp({ ok: true, count: Math.min(packs.length, MAX_LOST_PACKS) });
    }

    // 5. 随机捞取 1 个其他玩家遗落的「雪渊失落行囊」
    if (request.method === 'GET' && path === '/api/lostpack/random') {
      const exclude = cleanStr(url.searchParams.get('exclude'), 40);
      const packs = await getJson(kv, 'lostpacks', []);
      const cands = packs.filter(p => !exclude || p.playerId !== exclude);
      if (!cands.length) return jsonResp({ ok: true, pack: null });
      const pick = cands[Math.floor(Math.random() * cands.length)];
      return jsonResp({ ok: true, pack: pick });
    }

    return jsonResp({ ok: false, error: 'Not Found' }, 404);
  },
};
