'use strict';
const _bridge = ctx;
const {
  FIXED_CHAR_NAMES, DEFAULT_AVATARS, state, getStatData, getCharRecord,
  getOtherCharNames, ICONS, esc, getCharColor, render, getMvuSnapshotSafe,
  getRecentStoryContext, getGameDateKey,
  $id, $q, $qa
} = _bridge;

  // ==================== V4 Retina 零锯齿私密窥视独立 App & MVU 变量双向联动引擎（模块化衣橱版） ====================
  const PeekPantiesModule = (() => {
      'use strict';

      const TYPES = [
        { id: 'commando', label: '真空未穿', mvuText: '真空未穿胖次', sheer: 0, bow: false },
        // 四角与平角裤款 (1000015125 Row 1)
        { id: 'sport_boxer', label: '纯棉休闲平角', mvuText: '纯棉休闲平角裤（白腰边双扣）', sheer: 0, bow: false, cut: 'boyshort' },
        { id: 'lace_boyshort', label: '蕾丝花边平角', mvuText: '蕾丝花边平角裤（配小蝴蝶结）', sheer: 20, bow: true, cut: 'boyshort' },
        { id: 'gym_boxer', label: '学院四角体操', mvuText: '日系学院四角体操裤（侧双白杠）', sheer: 0, bow: false, cut: 'boyshort' },
        { id: 'pumpkin_boxer', label: '荷叶南瓜平角', mvuText: '荷叶边南瓜平角裤（双层花边）', sheer: 5, bow: true, cut: 'pumpkin' },
        // 蕾丝与刺绣镂空款 (1000015125 Row 2)
        { id: 'lace_brief', label: '全蕾丝花卉款', mvuText: '全蕾丝花卉半透三角胖次', sheer: 40, bow: true, cut: 'brief' },
        { id: 'mesh_lace_brief', label: '镂空薄纱拼接', mvuText: '镂空薄纱拼接蕾丝胖次', sheer: 46, bow: true, cut: 'brief' },
        { id: 'gothic_lace', label: '黑蕾丝哥特边', mvuText: '哥特风交叉绑带蕾丝花边胖次', sheer: 32, bow: true, cut: 'brief' },
        { id: 'tulle_embroider', label: '刺绣网纱轻透', mvuText: '刺绣网纱轻透花卉胖次', sheer: 48, bow: false, cut: 'brief' },
        // 丁字裤 / T-back 款式 (1000015125 Row 3)
        { id: 'thong_classic', label: '经典细带丁字', mvuText: '经典极简细带T-back丁字裤', sheer: 10, bow: false, cut: 'thong' },
        { id: 'thong_lace', label: '蕾丝花边丁字', mvuText: '蕾丝花边细带丁字裤', sheer: 32, bow: true, cut: 'thong' },
        { id: 'thong_sidetie', label: '侧绑带蝴蝶结丁字', mvuText: '侧腰系带蝴蝶结花边丁字裤', sheer: 16, bow: false, cut: 'thong' },
        { id: 'string_high', label: '镂空交叉细带丁字', mvuText: '镂空交叉双细带金环高叉丁字裤', sheer: 18, bow: false, cut: 'thong' },
        // 细带、低腰与功能剪裁款 (1000015125 Row 4)
        { id: 'side_tie', label: '双侧细带系结', mvuText: '双侧可调节细带系结胖次', sheer: 14, bow: false, cut: 'brief' },
        { id: 'classic_clean', label: '低腰无痕V型', mvuText: '低腰无痕冰丝V型剪裁胖次', sheer: 6, bow: false, cut: 'vcut' },
        { id: 'criss_cross_brief', label: '交叉多带镂空', mvuText: '前腰交叉多带镂空轻纱胖次', sheer: 28, bow: false, cut: 'brief' },
        { id: 'frill_cute', label: '复古荷叶绑带', mvuText: '复古荷叶花边侧绑带胖次', sheer: 6, bow: true, cut: 'brief' },
        { id: 'satin_bow', label: '真丝缎面细结', mvuText: '真丝缎面低腰胖次（配细丝带蝴蝶结）', sheer: 8, bow: true, cut: 'brief' },
      ];

      const COLORS = [
        { id: 'black_noir', label: '魅夜纯黑', main: '#2a2538', mid: '#1a1624', dark: '#0d0b14', trim: '#4b3f63', edge: 'rgba(12,9,20,0.68)', bow: '#be123c', bowHi: '#fb7185', bowDark: '#6b0a22' },
        { id: 'pure_white', label: '纯白', main: '#ffffff', mid: '#f3f0fa', dark: '#d8d0ea', trim: '#ffffff', edge: 'rgba(154,142,182,0.44)', bow: '#b388eb', bowHi: '#e9d5ff', bowDark: '#6b42a8' },
        { id: 'wine_red', label: '酒红', main: '#ab1943', mid: '#801031', dark: '#470619', trim: '#fda4af', edge: 'rgba(68,6,24,0.62)', bow: '#e5a93c', bowHi: '#fef08a', bowDark: '#854d0e' },
        { id: 'sakura_pink', label: '樱花粉', main: '#ffebf3', mid: '#fccde2', dark: '#eb93bb', trim: '#fff7fa', edge: 'rgba(196,118,154,0.48)', bow: '#ec4899', bowHi: '#fbcfe8', bowDark: '#9d174d' },
        { id: 'hot_pink', label: '艳桃粉', main: '#f66db4', mid: '#db2c83', dark: '#941453', trim: '#fce7f3', edge: 'rgba(128,16,72,0.56)', bow: '#fde047', bowHi: '#fef9c3', bowDark: '#a16207' },
        { id: 'sky_stripe', label: '蓝白横条纹', main: '#ebf7ff', mid: '#c4e6fc', dark: '#8ec7f0', trim: '#ffffff', edge: 'rgba(98,150,196,0.48)', bow: '#3b82f6', bowHi: '#bfdbfe', bowDark: '#1d4ed8', stripe: '#6db5f5' },
        { id: 'lavender', label: '丁香浅紫', main: '#f6edff', mid: '#e5d1fc', dark: '#be98eb', trim: '#fcf9ff', edge: 'rgba(148,112,196,0.48)', bow: '#9333ea', bowHi: '#e9d5ff', bowDark: '#581c87' },
        { id: 'peach_milk', label: '蜜桃奶杏', main: '#fff5eb', mid: '#ffe0c4', dark: '#e8b694', trim: '#ffffff', edge: 'rgba(184,132,102,0.46)', bow: '#f43f5e', bowHi: '#fecdd3', bowDark: '#9f1239', dots: '#f898a8' },
        { id: 'lemon_cream', label: '柠檬鹅黄', main: '#fefce2', mid: '#fef09c', dark: '#e6c54c', trim: '#ffffff', edge: 'rgba(184,154,58,0.46)', bow: '#eab308', bowHi: '#fef9c3', bowDark: '#854d0e' },
        { id: 'sage_mint', label: '鼠尾草绿', main: '#e6f4e1', mid: '#c2deb9', dark: '#8eb584', trim: '#f5fbf3', edge: 'rgba(104,142,96,0.46)', bow: '#4d7c43', bowHi: '#bbf7d0', bowDark: '#264521' },
      ];

      function getMetrics(env) {
        const { W, H, cfg, phys, liveRows, getBodyParams, clampN, lerp, smoothstep } = env;
        const bp = getBodyParams();
        const yTopL = lerp(bp.pantyTopY, 348, phys.pantyDropL);
        const yTopR = lerp(bp.pantyTopY, 348, phys.pantyDropR);
        const avgDrop = (phys.pantyDropL + phys.pantyDropR) * 0.5;
        const stretchT = smoothstep(0.08, 0.55, avgDrop);
        const rL = liveRows[clampN(Math.round(yTopL), 0, H)];
        const rR = liveRows[clampN(Math.round(yTopR), 0, H)];
        const xL = rL.xL0 - 1.2, xR = rR.xR1 + 1.2;
        const slidePx = phys.pantySlideX * 23 * (1 - stretchT * 0.85);
        const cx = rL.cx + slidePx;
        const pt = cfg.pantyType;
        const isV = pt === 'classic_clean' || pt === 'satin_bow';
        const isThong = ['thong_classic', 'thong_lace', 'thong_sidetie', 'string_high'].includes(pt);
        const isStrappy = pt === 'criss_cross_brief';
        const dip = isV ? (bp.isPetite ? 24 : 28) : (isStrappy ? (bp.isPetite ? 20 : 24) : (bp.isPetite ? 13 : 16));
        const yMidTop = (yTopL + yTopR) * 0.5 + lerp(dip, 9, stretchT);
        const yCrotch = lerp(bp.crotchY + 2.5, (yTopL + yTopR) * 0.5 + 39, stretchT);
        const baseGusset = isThong ? 10.2 : (bp.isPetite ? 13.8 : 15.2);
        const gussetHalf = lerp(baseGusset, (xR - xL) * 0.35, stretchT);
        const isBoyshort = ['sport_boxer', 'lace_boyshort', 'gym_boxer', 'pumpkin_boxer'].includes(pt);
        const pScale = bp.isPetite ? 0.83 : 1.0;
        const sideSpan = isBoyshort
          ? Math.round((pt === 'pumpkin_boxer' ? 92 : (pt === 'lace_boyshort' ? 80 : 86)) * pScale)
          : Math.round((pt === 'side_tie' || pt === 'frill_cute' ? 13 : (pt === 'classic_clean' ? 25 : 22)) * pScale);
        return { xL, yTopL, xR, yTopR, yMidTop, yCrotch, cx, slidePx, gussetHalf, avgDrop, stretchT, sideSpan, isBoyshort, isThong, bp };
      }

      function tracePath(c, g, env) {
        const { W, H, cfg, liveRows, clampN, lerp, smoothstep } = env;
        const { yTopL, yTopR, yMidTop, yCrotch, cx, gussetHalf, stretchT, sideSpan, isBoyshort, isThong, bp } = g;
        const pt = cfg.pantyType;
        c.beginPath();
        if (stretchT > 0.46) {
          const bandH = lerp(56, 34, smoothstep(0.46, 0.85, stretchT));
          const rTL = liveRows[clampN(Math.round(yTopL), 0, H)], rTR = liveRows[clampN(Math.round(yTopR), 0, H)];
          const rBL = liveRows[clampN(Math.round(yTopL + bandH), 0, H)], rBR = liveRows[clampN(Math.round(yTopR + bandH), 0, H)];
          c.moveTo(rTL.xL0 - 1.5, yTopL); c.quadraticCurveTo(cx, yMidTop + 4, rTR.xR1 + 1.5, yTopR);
          c.lineTo(rBR.xR1 + 1.5, yTopR + bandH); c.quadraticCurveTo(cx, yMidTop + bandH + 6, rBL.xL0 - 1.5, yTopL + bandH);
          c.closePath();
          return;
        }
        // Thong / T-back high-cut sculpted triangle front
        if (isThong) {
          const baseInset = pt === 'thong_classic' ? 30 : (pt === 'string_high' ? 28 : 22);
          const inset = baseInset * (bp.isPetite ? 0.84 : 1.0) * (1 - stretchT * 0.6);
          const triL = g.xL + inset;
          const triR = g.xR - inset;
          const dropY = pt === 'string_high' ? 12 : 8;
          c.moveTo(triL, yTopL + dropY);
          c.quadraticCurveTo(cx, yMidTop + (pt === 'thong_classic' ? 6 : 4), triR, yTopR + dropY);
          c.bezierCurveTo(triR - 9, lerp(yTopR + 30, yCrotch, 0.42), cx + gussetHalf + 2.2, yCrotch - 20, cx + gussetHalf, yCrotch);
          c.quadraticCurveTo(cx, yCrotch + 3.0, cx - gussetHalf, yCrotch);
          c.bezierCurveTo(cx - gussetHalf - 2.2, yCrotch - 20, triL + 9, lerp(yTopL + 30, yCrotch, 0.42), triL, yTopL + dropY);
          c.closePath();
          return;
        }
        const ySideBotL = clampN(yTopL + sideSpan, 0, H), ySideBotR = clampN(yTopR + sideSpan, 0, H);
        const rTL = liveRows[clampN(Math.round(yTopL), 0, H)], rTR = liveRows[clampN(Math.round(yTopR), 0, H)];
        const rBL = liveRows[clampN(Math.round(ySideBotL), 0, H)], rBR = liveRows[clampN(Math.round(ySideBotR), 0, H)];
        const puff = pt === 'pumpkin_boxer' ? 5.5 : 1.2;

        // Criss-cross brief drops its main front waistline slightly lower so the crossed upper straps create a real skin cutout!
        const topDrop = pt === 'criss_cross_brief' ? 10 : 0;
        const rTopL = liveRows[clampN(Math.round(yTopL + topDrop), 0, H)];
        const rTopR = liveRows[clampN(Math.round(yTopR + topDrop), 0, H)];
        c.moveTo(rTopL.xL0 - 1.4, yTopL + topDrop);
        c.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, yMidTop + topDrop * 0.65, rTopR.xR1 + 1.4, yTopR + topDrop);
        for (let y = Math.round(yTopR + topDrop) + 3; y <= Math.round(ySideBotR); y += 3) {
          const tS = (y - (yTopR + topDrop)) / Math.max(1, ySideBotR - (yTopR + topDrop));
          const pOut = pt === 'pumpkin_boxer' ? Math.sin(tS * Math.PI) * 5.2 + 1.2 : 1.2;
          c.lineTo(liveRows[clampN(y, 0, H)].xR1 + pOut, y);
        }
        c.lineTo(rBR.xR1 + puff * 0.45, ySideBotR);
        if (isBoyshort) {
          const hemLift = pt === 'lace_boyshort' ? 3 : (pt === 'pumpkin_boxer' ? -2 : 4);
          c.quadraticCurveTo(lerp(cx + gussetHalf, rBR.xR1, 0.54), ySideBotR - hemLift, cx + gussetHalf + 3.5, yCrotch - 2);
          c.quadraticCurveTo(cx, yCrotch + 3.0, cx - gussetHalf - 3.5, yCrotch - 2);
          c.quadraticCurveTo(lerp(rBL.xL0, cx - gussetHalf, 0.46), ySideBotL - hemLift, rBL.xL0 - puff * 0.45, ySideBotL);
        } else {
          c.bezierCurveTo(rBR.xR1 - 22, lerp(ySideBotR, yCrotch, 0.32), cx + gussetHalf + 10, lerp(ySideBotR, yCrotch, 0.72), cx + gussetHalf, yCrotch);
          c.quadraticCurveTo(cx, yCrotch + 3.2, cx - gussetHalf, yCrotch);
          c.bezierCurveTo(cx - gussetHalf - 10, lerp(ySideBotL, yCrotch, 0.72), rBL.xL0 + 22, lerp(ySideBotL, yCrotch, 0.32), rBL.xL0 - 1.4, ySideBotL);
        }
        for (let y = Math.round(ySideBotL); y >= Math.round(yTopL + topDrop); y -= 3) {
          const tS = (y - (yTopL + topDrop)) / Math.max(1, ySideBotL - (yTopL + topDrop));
          const pOut = pt === 'pumpkin_boxer' ? Math.sin(tS * Math.PI) * 5.2 + 1.2 : 1.2;
          c.lineTo(liveRows[clampN(y, 0, H)].xL0 - pOut, y);
        }
        c.closePath();
      }

      // Sculpted satin lingerie bow with soft shadow, shaded loops, swallowtail ribbons & optional pearl/gem center
      function drawSmallBow(ctx, bx, by, colObj, rot, scale, opts = {}) {
        const colMain = typeof colObj === 'string' ? colObj : colObj.bow;
        const colHi = (typeof colObj === 'object' && colObj.bowHi) ? colObj.bowHi : '#ffffff';
        const colDark = (typeof colObj === 'object' && colObj.bowDark) ? colObj.bowDark : 'rgba(20,8,24,0.65)';
        const tailLen = opts.tailLen || 1.0;
        const pearl = opts.pearl !== false;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot || 0);
        ctx.scale(scale || 1, scale || 1);

        // Soft cast shadow on fabric/skin
        ctx.fillStyle = 'rgba(20, 8, 22, 0.24)';
        ctx.beginPath(); ctx.ellipse(0, 2.2, 9.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();

        // Flowing ribbon tails with subtle V-cut ends
        [-1, 1].forEach(dir => {
          ctx.beginPath();
          ctx.moveTo(dir * 1.2, 1.4);
          ctx.quadraticCurveTo(dir * 4.8, 7.5 * tailLen, dir * 7.6, 14.5 * tailLen);
          ctx.lineTo(dir * 5.0, 13.0 * tailLen);
          ctx.lineTo(dir * 3.8, 15.6 * tailLen);
          ctx.quadraticCurveTo(dir * 2.0, 7.8 * tailLen, 0, 2.0);
          ctx.closePath();
          ctx.fillStyle = colMain;
          ctx.fill();
          ctx.strokeStyle = colDark;
          ctx.lineWidth = 0.65;
          ctx.stroke();
        });

        // Sculpted satin loops with sheen & inner fold shadow
        [-1, 1].forEach(dir => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(dir * 6.8, -6.2, dir * 13.8, -1.8, dir * 10.8, 3.8);
          ctx.bezierCurveTo(dir * 8.2, 6.8, dir * 3.5, 4.2, 0, 1.5);
          ctx.closePath();
          const lg = ctx.createLinearGradient(0, -5, dir * 12, 5);
          lg.addColorStop(0, colDark);
          lg.addColorStop(0.4, colMain);
          lg.addColorStop(0.72, colHi);
          lg.addColorStop(1, colMain);
          ctx.fillStyle = lg;
          ctx.fill();
          ctx.strokeStyle = colDark;
          ctx.lineWidth = 0.65;
          ctx.stroke();
          // Tiny inner fold crease
          ctx.strokeStyle = colDark;
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(dir * 2, 0.7); ctx.quadraticCurveTo(dir * 6.5, 0.2, dir * 8.6, 1.6); ctx.stroke();
          ctx.globalAlpha = 1;
        });

        // Center satin knot + pearlescent bead/crystal accent
        ctx.beginPath(); ctx.roundRect(-2.1, -2.0, 4.2, 4.5, 1.6);
        ctx.fillStyle = colMain; ctx.fill();
        ctx.strokeStyle = colDark; ctx.lineWidth = 0.65; ctx.stroke();
        if (pearl) {
          const pg = ctx.createRadialGradient(-0.5, -0.5, 0.2, 0, 0.2, 1.8);
          pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.7, '#f1e8fa'); pg.addColorStop(1, '#cbd5e1');
          ctx.fillStyle = pg;
          ctx.beginPath(); ctx.arc(0, 0.3, 1.55, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Delicate scalloped eyelash lace / chiffon ruffle trim along any polyline or quadratic curve
      function drawLaceScallopsOnPts(ctx, pts, amp, fillCol, strokeCol, lw, scallops, isRuffle = false) {
        if (!pts || pts.length < 2) return;
        const N = pts.length - 1;
        const sample = t => {
          const idx = t * N, a = Math.floor(idx), b = Math.min(N, a + 1), f = idx - a;
          return { x: pts[a].x + (pts[b].x - pts[a].x) * f, y: pts[a].y + (pts[b].y - pts[a].y) * f };
        };
        const getNormal = t => {
          const p0 = sample(Math.max(0, t - 0.02)), p1 = sample(Math.min(1, t + 0.02));
          const dx = p1.x - p0.x, dy = p1.y - p0.y, len = Math.hypot(dx, dy) || 1;
          return { nx: dy / len, ny: -dx / len }; // outward normal
        };

        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < scallops; i++) {
          const t0 = i / scallops, t1 = (i + 1) / scallops, tm = (t0 + t1) * 0.5;
          const p0 = sample(t0), p1 = sample(t1), pm = sample(tm);
          const n = getNormal(tm);
          if (i === 0) ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(pm.x + n.nx * amp, pm.y + n.ny * amp, p1.x, p1.y);
        }
        if (fillCol) {
          for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.closePath();
          ctx.fillStyle = fillCol;
          ctx.fill();
        }
        if (strokeCol) {
          ctx.beginPath();
          for (let i = 0; i < scallops; i++) {
            const t0 = i / scallops, t1 = (i + 1) / scallops, tm = (t0 + t1) * 0.5;
            const p0 = sample(t0), p1 = sample(t1), pm = sample(tm);
            const n = getNormal(tm);
            if (i === 0) ctx.moveTo(p0.x, p0.y);
            ctx.quadraticCurveTo(pm.x + n.nx * amp, pm.y + n.ny * amp, p1.x, p1.y);
          }
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
        // Subtle chiffon pleat ribs inside ruffles
        if (isRuffle) {
          ctx.strokeStyle = 'rgba(135,115,148,0.22)';
          ctx.lineWidth = 0.7;
          for (let i = 0; i < scallops; i++) {
            const tm = (i + 0.5) / scallops;
            const pm = sample(tm), n = getNormal(tm);
            ctx.beginPath();
            ctx.moveTo(pm.x, pm.y);
            ctx.lineTo(pm.x + n.nx * amp * 0.65, pm.y + n.ny * amp * 0.65);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Metallic gold/silver O-ring helper for strappy styles
      function drawMetalRing(ctx, rx, ry, r, isGold = true) {
        ctx.save();
        ctx.strokeStyle = 'rgba(15,8,20,0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rx, ry + 0.8, r, 0, Math.PI * 2); ctx.stroke();
        const rg = ctx.createLinearGradient(rx - r, ry - r, rx + r, ry + r);
        if (isGold) {
          rg.addColorStop(0, '#fef9c3'); rg.addColorStop(0.45, '#eab308'); rg.addColorStop(0.85, '#92400e'); rg.addColorStop(1, '#fde047');
        } else {
          rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.5, '#cbd5e1'); rg.addColorStop(1, '#475569');
        }
        ctx.strokeStyle = rg;
        ctx.lineWidth = 1.95;
        ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      function drawBackBand(env) {
        const { ctx, W, cfg } = env;
        if (cfg.pantyType === 'commando') return;
        const g = getMetrics(env);
        if (g.avgDrop <= 0.13) return;
        const col = COLORS.find(c => c.id === cfg.pantyColor) || COLORS[0];
        ctx.save(); ctx.beginPath();
        ctx.moveTo(g.xL + 2, g.yTopL + 1); ctx.quadraticCurveTo(W * 0.5, (g.yTopL + g.yTopR) * 0.5 - 8, g.xR - 2, g.yTopR + 1);
        ctx.lineTo(g.xR - 2, g.yTopR + 20); ctx.quadraticCurveTo(W * 0.5, (g.yTopL + g.yTopR) * 0.5 + 11, g.xL + 2, g.yTopL + 20);
        ctx.closePath(); ctx.fillStyle = col.dark; ctx.fill(); ctx.fillStyle = 'rgba(8,5,16,0.38)'; ctx.fill(); ctx.restore();
      }

      function drawLayer(env) {
        const { ctx, W, H, cfg, phys, liveRows, traceBodySilhouette, traceOuterEnvelope, patLaceDark, patLaceLight, patTwill, clampN, lerp } = env;
        if (cfg.pantyType === 'commando') return;
        const pt = cfg.pantyType;
        const col = COLORS.find(x => x.id === cfg.pantyColor) || COLORS[0];
        const g = getMetrics(env);
        const bp = g.bp;
        const isDarkCol = col.id === 'black_noir' || col.id === 'wine_red';
        const isLightCol = ['pure_white', 'sakura_pink', 'sky_stripe', 'lavender', 'peach_milk', 'lemon_cream', 'sage_mint'].includes(col.id);
        const typeMeta = TYPES.find(t => t.id === pt) || TYPES[1];
        const rainWetBoost = clampN((cfg.rainWet || 0) * 16, 0, 18);
        const effSheer = clampN(Math.max(cfg.sheer, typeMeta.sheer || 0) + rainWetBoost, 0, 74);
        const baseOp = clampN(1 - (effSheer / 100) * 0.72, 0.24, 0.99);
        const isThong = g.isThong;
        const isBoyshort = g.isBoyshort;

        // Helper: sample quadratic top curve & curved leg-opening polylines for accurate lace/ruffle trims
        const qSample = (p0, p1, p2, n) => {
          const out = [];
          for (let i = 0; i <= n; i++) {
            const t = i / n, mt = 1 - t;
            out.push({
              x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
              y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
            });
          }
          return out;
        };
        const cSample = (p0, p1, p2, p3, n) => {
          const out = [];
          for (let i = 0; i <= n; i++) {
            const t = i / n, mt = 1 - t;
            out.push({
              x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
              y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
            });
          }
          return out;
        };

        // 1. Body-clipped core garment rendering
        ctx.save();
        if (g.stretchT > 0.06 || pt === 'pumpkin_boxer') traceOuterEnvelope(ctx);
        else traceBodySilhouette(ctx);
        ctx.clip();

        // Soft warm skin-hugging cast shadow under garment
        ctx.save();
        ctx.translate(0, 2.0); tracePath(ctx, g, env);
        ctx.fillStyle = isDarkCol ? 'rgba(42, 16, 26, 0.26)' : 'rgba(92, 46, 56, 0.16)';
        ctx.filter = 'blur(2.4px)'; ctx.fill();
        ctx.restore();

        // Side straps / criss-cross upper waistbands for thong & strappy styles (before main body fill)
        if (isThong && g.stretchT < 0.5) {
          const baseInset = pt === 'thong_classic' ? 30 : (pt === 'string_high' ? 28 : 22);
          const inset = baseInset * (bp.isPetite ? 0.84 : 1.0) * (1 - g.stretchT * 0.6);
          const triL = g.xL + inset, triR = g.xR - inset;
          const dropY = pt === 'string_high' ? 12 : 8;
          ctx.lineCap = 'round';
          // Subtle strap shadow on skin
          const drawThongStraps = (dyOff, colStr, lw) => {
            ctx.strokeStyle = colStr; ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(g.xL - 1, g.yTopL + dyOff);
            ctx.quadraticCurveTo((g.xL + triL) * 0.5, g.yTopL + 5.5 + dyOff, triL + 1, g.yTopL + dropY + dyOff);
            ctx.moveTo(g.xR + 1, g.yTopR + dyOff);
            ctx.quadraticCurveTo((g.xR + triR) * 0.5, g.yTopR + 5.5 + dyOff, triR - 1, g.yTopR + dropY + dyOff);
            if (pt === 'string_high' || pt === 'thong_lace') {
              const gap2 = pt === 'string_high' ? 9.5 : 6.5;
              ctx.moveTo(g.xL - 1, g.yTopL + gap2 + dyOff);
              ctx.quadraticCurveTo((g.xL + triL) * 0.5, g.yTopL + gap2 + 4.5 + dyOff, triL + 2, g.yTopL + dropY + 5 + dyOff);
              ctx.moveTo(g.xR + 1, g.yTopR + gap2 + dyOff);
              ctx.quadraticCurveTo((g.xR + triR) * 0.5, g.yTopR + gap2 + 4.5 + dyOff, triR - 2, g.yTopR + dropY + 5 + dyOff);
            }
            if (pt === 'string_high') {
              // Sculpted high-cut criss-cross front accent straps meeting center golden O-ring
              ctx.moveTo(g.xL + 1, g.yTopL + 1 + dyOff);
              ctx.quadraticCurveTo(g.cx - 18, g.yMidTop - 7 + dyOff, g.cx, g.yMidTop + 1 + dyOff);
              ctx.moveTo(g.xR - 1, g.yTopR + 1 + dyOff);
              ctx.quadraticCurveTo(g.cx + 18, g.yMidTop - 7 + dyOff, g.cx, g.yMidTop + 1 + dyOff);
            }
            ctx.stroke();
          };
          drawThongStraps(1.4, 'rgba(60,24,36,0.22)', pt === 'thong_classic' ? 2.5 : 2.8);
          drawThongStraps(0, col.mid, pt === 'thong_classic' ? 1.85 : 2.1);
          // Delicate tiny adjuster rings on thong_classic & gleaming gold O-rings on string_high
          if (pt === 'thong_classic') {
            drawMetalRing(ctx, lerp(g.xL, triL, 0.58), g.yTopL + 6.5, 2.2, false);
            drawMetalRing(ctx, lerp(g.xR, triR, 0.58), g.yTopR + 6.5, 2.2, false);
          } else if (pt === 'string_high') {
            drawMetalRing(ctx, triL, g.yTopL + 13.5, 3.6, true);
            drawMetalRing(ctx, triR, g.yTopR + 13.5, 3.6, true);
            drawMetalRing(ctx, g.cx, g.yMidTop + 1.5, 4.0, true);
          }
        }

        // Front multi-strap criss-cross cutout cage above waistband for criss_cross_brief (clearly reveals skin triangles!)
        if (pt === 'criss_cross_brief' && g.stretchT < 0.45) {
          ctx.save();
          ctx.lineCap = 'round';
          const drawCage = (dy, colS, lw) => {
            ctx.strokeStyle = colS; ctx.lineWidth = lw;
            ctx.beginPath();
            // Upper continuous waist strap
            ctx.moveTo(g.xL - 1, g.yTopL - 2 + dy);
            ctx.quadraticCurveTo(g.cx, g.yMidTop - 5 + dy, g.xR + 1, g.yTopR - 2 + dy);
            // Twin seductive V-cross straps connecting upper waist to lower sheer front panel
            ctx.moveTo(g.xL + 8, g.yTopL + 1 + dy);
            ctx.quadraticCurveTo(lerp(g.xL, g.cx, 0.55), g.yMidTop + 7 + dy, g.cx, g.yMidTop + 10 + dy);
            ctx.moveTo(g.xR - 8, g.yTopR + 1 + dy);
            ctx.quadraticCurveTo(lerp(g.xR, g.cx, 0.55), g.yMidTop + 7 + dy, g.cx, g.yMidTop + 10 + dy);
            // Reverse cross diagonal accents creating geometric peek-a-boo diamonds
            ctx.moveTo(lerp(g.xL, g.cx, 0.46), g.yMidTop - 3 + dy);
            ctx.lineTo(lerp(g.xL, g.cx, 0.72), g.yMidTop + 11 + dy);
            ctx.moveTo(lerp(g.xR, g.cx, 0.46), g.yMidTop - 3 + dy);
            ctx.lineTo(lerp(g.xR, g.cx, 0.72), g.yMidTop + 11 + dy);
            ctx.stroke();
          };
          drawCage(1.5, 'rgba(42,16,26,0.24)', 2.8);
          drawCage(0, isDarkCol ? col.main : col.dark, 2.05);
          drawMetalRing(ctx, g.cx, g.yMidTop + 9.5, 3.2, !isDarkCol);
          ctx.restore();
        }

        // 2. Main clipped fabric body
        ctx.save();
        tracePath(ctx, g, env);
        ctx.clip();

        const hipIdx = clampN(Math.round(bp.hipY), 0, H);
        const minX = liveRows[hipIdx].xL0 - 20, maxX = liveRows[hipIdx].xR1 + 20, minY = Math.min(g.yTopL, g.yTopR) - 18;
        const fabG = ctx.createLinearGradient(0, minY, 0, g.yCrotch + 28);
        fabG.addColorStop(0, col.main);
        fabG.addColorStop(0.58, col.mid);
        fabG.addColorStop(1, col.dark);

        // Base fill (extra airy translucent for mesh_lace_brief & tulle_embroider)
        const centerAlpha = (pt === 'mesh_lace_brief' || pt === 'tulle_embroider') ? clampN(baseOp * 0.72, 0.24, 0.54) : baseOp;
        ctx.globalAlpha = centerAlpha;
        ctx.fillStyle = fabG;
        ctx.fillRect(minX, minY, maxX - minX, 260);

        // Subtle cotton/ice-silk weave grain for non-sheer styles
        if (patTwill && !['mesh_lace_brief', 'tulle_embroider', 'satin_bow', 'classic_clean'].includes(pt)) {
          ctx.globalAlpha = isDarkCol ? 0.35 : 0.28;
          ctx.fillStyle = patTwill;
          ctx.fillRect(minX, minY, maxX - minX, 260);
        }

        // Soft borderless bottom density feathering for sheer lace/tulle styles (ZERO hard boxy patch!)
        if (['lace_brief', 'lace_boyshort', 'mesh_lace_brief', 'tulle_embroider', 'gothic_lace', 'thong_lace'].includes(pt) && g.stretchT < 0.45) {
          ctx.save();
          const softR = isThong ? 20 : 28;
          const gusG = ctx.createRadialGradient(g.cx, g.yCrotch - 10, 2, g.cx, g.yCrotch - 10, softR);
          gusG.addColorStop(0, col.mid);
          gusG.addColorStop(0.55, col.mid);
          gusG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = gusG;
          ctx.beginPath();
          ctx.ellipse(g.cx, g.yCrotch - 10, isThong ? 15 : 22, softR, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Sculpted sheer mesh center window + dense floral lace side wings (mesh_lace_brief)
        if (pt === 'mesh_lace_brief' && g.stretchT < 0.45) {
          const panelL = g.cx - (bp.isPetite ? 19 : 23), panelR = g.cx + (bp.isPetite ? 19 : 23);
          const traceSideWings = () => {
            ctx.beginPath();
            ctx.moveTo(minX, minY); ctx.lineTo(panelL - 6, minY);
            ctx.quadraticCurveTo(panelL + 2, lerp(g.yMidTop, g.yCrotch, 0.45), g.cx - g.gussetHalf - 2, g.yCrotch + 6);
            ctx.lineTo(minX, g.yCrotch + 6); ctx.closePath();
            ctx.moveTo(maxX, minY); ctx.lineTo(panelR + 6, minY);
            ctx.quadraticCurveTo(panelR - 2, lerp(g.yMidTop, g.yCrotch, 0.45), g.cx + g.gussetHalf + 2, g.yCrotch + 6);
            ctx.lineTo(maxX, g.yCrotch + 6); ctx.closePath();
          };
          ctx.save();
          traceSideWings();
          ctx.globalAlpha = clampN(baseOp + 0.24, 0.60, 0.88);
          ctx.fillStyle = fabG; ctx.fill();
          ctx.clip();
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = isDarkCol ? patLaceDark : patLaceLight;
          ctx.fillRect(minX, minY, maxX - minX, 240);
          ctx.restore();
          // Crisp satin piping framing the translucent central mesh V-window
          ctx.strokeStyle = isDarkCol ? 'rgba(255,255,255,0.28)' : col.dark;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(panelL - 6, g.yTopL);
          ctx.quadraticCurveTo(panelL + 2, lerp(g.yMidTop, g.yCrotch, 0.45), g.cx - g.gussetHalf - 1, g.yCrotch);
          ctx.moveTo(panelR + 6, g.yTopR);
          ctx.quadraticCurveTo(panelR - 2, lerp(g.yMidTop, g.yCrotch, 0.45), g.cx + g.gussetHalf + 1, g.yCrotch);
          ctx.stroke();
        }

        // Color patterns (gentle contoured stripes / delicate polka dots)
        if (col.stripe) {
          ctx.strokeStyle = col.stripe; ctx.lineWidth = 3.6; ctx.globalAlpha = baseOp * 0.42;
          for (let yy = minY; yy < g.yCrotch + 28; yy += 8.5) {
            ctx.beginPath(); ctx.moveTo(minX, yy - 3.5); ctx.quadraticCurveTo(W * 0.5, yy + 4.5, maxX, yy - 3.5); ctx.stroke();
          }
        } else if (col.dots) {
          ctx.fillStyle = col.dots; ctx.globalAlpha = baseOp * 0.54;
          for (let yy = minY; yy < g.yCrotch + 20; yy += 11.5) {
            for (let xx = minX; xx < maxX; xx += 13.5) {
              ctx.beginPath(); ctx.arc(xx + ((Math.round(yy / 11.5)) % 2) * 6.5, yy, 1.75, 0, Math.PI * 2); ctx.fill();
            }
          }
        }

        // High-res Chantilly floral lace texture overlay
        if (['lace_brief', 'lace_boyshort', 'gothic_lace', 'thong_lace'].includes(pt) || (cfg.sheer > 24 && pt !== 'mesh_lace_brief' && pt !== 'tulle_embroider')) {
          ctx.globalAlpha = ['lace_brief', 'gothic_lace', 'thong_lace'].includes(pt) ? 0.86 : 0.72;
          ctx.fillStyle = isDarkCol ? patLaceDark : patLaceLight;
          ctx.fillRect(minX, minY, maxX - minX, 260);
        }

        // Exquisite symmetrical botanical floral vine embroidery on sheer tulle (tulle_embroider)
        if (pt === 'tulle_embroider' && g.stretchT < 0.45) {
          ctx.save();
          const sc = bp.isPetite ? 0.86 : 1.0;
          const drawEmbroiderySide = dir => {
            const bx = g.cx + dir * 24 * sc, by = g.yMidTop + 25 * sc;
            // Delicate curved vine stem + tiny leaves
            ctx.strokeStyle = isDarkCol ? 'rgba(216,245,228,0.62)' : 'rgba(134,176,142,0.72)';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(g.cx + dir * 48 * sc, g.yMidTop + 6 * sc);
            ctx.bezierCurveTo(g.cx + dir * 36 * sc, g.yMidTop + 20 * sc, g.cx + dir * 22 * sc, g.yMidTop + 34 * sc, g.cx + dir * 10 * sc, g.yCrotch - 14 * sc);
            ctx.stroke();
            // Embroidered tiny silk leaves along vine
            ctx.fillStyle = isDarkCol ? 'rgba(205,240,220,0.66)' : 'rgba(148,192,155,0.76)';
            [[38, 14, -0.5], [29, 28, 0.6], [17, 42, -0.4]].forEach(([dx, dy, ang]) => {
              ctx.save();
              ctx.translate(g.cx + dir * dx * sc, g.yMidTop + dy * sc);
              ctx.rotate(dir * ang);
              ctx.beginPath(); ctx.ellipse(0, 0, 4.4 * sc, 1.8 * sc, 0, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            });
            // Two finely stitched 5-petal silk blossoms (main + bud)
            const drawFlower = (fx, fy, fr) => {
              for (let a = 0; a < 5; a++) {
                const ang = (a / 5) * Math.PI * 2 - Math.PI * 0.5;
                ctx.save();
                ctx.translate(fx + Math.cos(ang) * fr * 0.76, fy + Math.sin(ang) * fr * 0.76);
                ctx.rotate(ang);
                ctx.fillStyle = isDarkCol ? 'rgba(255,242,250,0.88)' : 'rgba(255,255,255,0.94)';
                ctx.strokeStyle = isDarkCol ? 'rgba(244,180,210,0.6)' : 'rgba(192,148,210,0.68)';
                ctx.lineWidth = 0.6;
                ctx.beginPath(); ctx.ellipse(0, 0, fr * 0.68, fr * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
              }
              ctx.fillStyle = '#facc15';
              ctx.beginPath(); ctx.arc(fx, fy, fr * 0.28, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fffbeb';
              ctx.beginPath(); ctx.arc(fx - 0.5, fy - 0.5, fr * 0.12, 0, Math.PI * 2); ctx.fill();
            };
            drawFlower(bx, by, 5.2 * sc);
            drawFlower(g.cx + dir * 15 * sc, g.yMidTop + 44 * sc, 3.6 * sc);
            drawFlower(g.cx + dir * 39 * sc, g.yMidTop + 13 * sc, 3.4 * sc);
          };
          drawEmbroiderySide(-1);
          drawEmbroiderySide(1);
          ctx.restore();
        }

        // 3D cylindrical wrap shading + lush liquid silk sheen for satin_bow / classic_clean
        ctx.globalAlpha = 1;
        const wrap3d = ctx.createLinearGradient(minX + 14, 0, maxX - 14, 0);
        if (pt === 'satin_bow') {
          // Liquid silk multi-band specular sheen!
          wrap3d.addColorStop(0, 'rgba(15,10,30,0.34)');
          wrap3d.addColorStop(0.18, 'rgba(15,10,30,0.08)');
          wrap3d.addColorStop(0.32, 'rgba(255,255,255,0.32)');
          wrap3d.addColorStop(0.42, 'rgba(255,255,255,0.06)');
          wrap3d.addColorStop(0.54, 'rgba(255,255,255,0.44)');
          wrap3d.addColorStop(0.68, 'rgba(255,255,255,0.05)');
          wrap3d.addColorStop(0.84, 'rgba(15,10,30,0.12)');
          wrap3d.addColorStop(1, 'rgba(15,10,30,0.38)');
        } else if (pt === 'classic_clean') {
          // Silky seamless ice-silk soft glow
          wrap3d.addColorStop(0, 'rgba(25,16,38,0.28)');
          wrap3d.addColorStop(0.18, 'rgba(25,16,38,0.06)');
          wrap3d.addColorStop(0.46, 'rgba(255,255,255,0.24)');
          wrap3d.addColorStop(0.82, 'rgba(25,16,38,0.06)');
          wrap3d.addColorStop(1, 'rgba(25,16,38,0.28)');
        } else {
          wrap3d.addColorStop(0, 'rgba(15,10,25,0.34)');
          wrap3d.addColorStop(0.16, 'rgba(15,10,25,0.10)');
          wrap3d.addColorStop(0.36, 'rgba(255,255,255,0.06)');
          wrap3d.addColorStop(0.50, pt === 'gym_boxer' ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.14)');
          wrap3d.addColorStop(0.64, 'rgba(255,255,255,0.06)');
          wrap3d.addColorStop(0.84, 'rgba(15,10,25,0.10)');
          wrap3d.addColorStop(1, 'rgba(15,10,25,0.34)');
        }
        ctx.fillStyle = wrap3d; ctx.fillRect(minX, minY, maxX - minX, 260);

        // Specific style details inside clip
        if (pt === 'sport_boxer' && g.stretchT < 0.45) {
          // Soft ribbed pure white athletic waistband + contoured fly placket + 2 pearlescent mini buttons
          ctx.beginPath();
          ctx.moveTo(minX, g.yTopL - 3); ctx.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, g.yMidTop - 2, maxX, g.yTopR - 3);
          ctx.lineTo(maxX, g.yTopR + 10.5); ctx.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, g.yMidTop + 11.5, minX, g.yTopL + 10.5);
          ctx.closePath();
          const wbg = ctx.createLinearGradient(g.xL, 0, g.xR, 0);
          wbg.addColorStop(0, '#dbe4f0'); wbg.addColorStop(0.22, '#f8fafc'); wbg.addColorStop(0.5, '#ffffff'); wbg.addColorStop(0.78, '#f8fafc'); wbg.addColorStop(1, '#dbe4f0');
          ctx.fillStyle = wbg; ctx.fill();
          ctx.strokeStyle = 'rgba(100,116,139,0.28)'; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(minX, g.yTopL + 10.5); ctx.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, g.yMidTop + 11.5, maxX, g.yTopR + 10.5); ctx.stroke();
          // Subtle color accent stripe woven along center of white waistband
          ctx.strokeStyle = col.bow; ctx.globalAlpha = 0.38; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(minX, g.yTopL + 5); ctx.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, g.yMidTop + 6, maxX, g.yTopR + 5); ctx.stroke();
          ctx.globalAlpha = 1;
          // Center mock fly panel & twin pearlescent buttons with tiny shadow
          ctx.strokeStyle = 'rgba(40,65,98,0.22)'; ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(g.cx - 5.5, g.yMidTop + 12); ctx.lineTo(g.cx - 5.5, g.yMidTop + 44);
          ctx.moveTo(g.cx + 5.5, g.yMidTop + 12); ctx.lineTo(g.cx + 5.5, g.yMidTop + 44);
          ctx.stroke();
          [22, 34].forEach(dy => {
            ctx.fillStyle = 'rgba(30,50,80,0.25)';
            ctx.beginPath(); ctx.arc(g.cx + 0.4, g.yMidTop + dy + 0.7, 2.5, 0, Math.PI * 2); ctx.fill();
            const bg = ctx.createRadialGradient(g.cx - 0.7, g.yMidTop + dy - 0.7, 0.2, g.cx, g.yMidTop + dy, 2.5);
            bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.7, '#e2e8f0'); bg.addColorStop(1, '#94a3b8');
            ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(100,116,139,0.5)'; ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.arc(g.cx, g.yMidTop + dy, 2.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
        } else if (pt === 'gym_boxer' && g.stretchT < 0.45) {
          // Ribbed athletic waist channel + body-hugging twin curved white side stripes (follows liveRows contour!)
          ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = 0.95;
          [4, 10.5].forEach(dy => {
            ctx.beginPath(); ctx.moveTo(minX, g.yTopL + dy); ctx.quadraticCurveTo(g.cx, g.yMidTop + dy, maxX, g.yTopR + dy); ctx.stroke();
          });
          const yBotL = clampN(g.yTopL + g.sideSpan, 0, H), yBotR = clampN(g.yTopR + g.sideSpan, 0, H);
          const sGrad = ctx.createLinearGradient(g.xL, 0, g.xR, 0);
          sGrad.addColorStop(0, '#cbd5e1'); sGrad.addColorStop(0.16, '#f8fafc'); sGrad.addColorStop(0.5, '#ffffff'); sGrad.addColorStop(0.84, '#f8fafc'); sGrad.addColorStop(1, '#cbd5e1');
          ctx.strokeStyle = sGrad; ctx.lineWidth = 2.4;
          [4.5, 9.8].forEach(off => {
            ctx.beginPath();
            for (let y = Math.round(g.yTopL + 11); y <= Math.round(yBotL); y += 3) {
              const px = liveRows[clampN(y, 0, H)].xL0 + off;
              if (y === Math.round(g.yTopL + 11)) ctx.moveTo(px, y); else ctx.lineTo(px, y);
            }
            ctx.stroke();
            ctx.beginPath();
            for (let y = Math.round(g.yTopR + 11); y <= Math.round(yBotR); y += 3) {
              const px = liveRows[clampN(y, 0, H)].xR1 - off;
              if (y === Math.round(g.yTopR + 11)) ctx.moveTo(px, y); else ctx.lineTo(px, y);
            }
            ctx.stroke();
          });
          // Clean center contoured athletic stitch seam
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(g.cx, g.yMidTop + 12); ctx.lineTo(g.cx, g.yCrotch - 4); ctx.stroke();
        } else if (pt === 'pumpkin_boxer' && g.stretchT < 0.45) {
          // Fluffy soft-gathered bloomers radial vertical puffs (soft shadow + pillowy highlight bands)
          const yBot = g.yTopL + g.sideSpan;
          for (let dx = -54; dx <= 54; dx += 13.5) {
            const xTop = g.cx + dx * 0.78, xMid = g.cx + dx * 1.08, xBot = g.cx + dx * 0.94;
            ctx.strokeStyle = isDarkCol ? 'rgba(0,0,0,0.34)' : 'rgba(135,112,148,0.22)';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(xTop, g.yMidTop + 2); ctx.quadraticCurveTo(xMid, (g.yMidTop + yBot) * 0.5, xBot, yBot); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.34)';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(xTop + 3.2, g.yMidTop + 4); ctx.quadraticCurveTo(xMid + 3.5, (g.yMidTop + yBot) * 0.5, xBot + 2.8, yBot - 2); ctx.stroke();
          }
        } else if (pt === 'gothic_lace' && g.stretchT < 0.45) {
          // Gothic center corset panel: 4 pairs of miniature silver grommets + criss-cross wine satin ribbon lacing
          const lStart = g.yMidTop + 10, lStep = bp.isPetite ? 8.2 : 9.5;
          for (let k = 0; k < 4; k++) {
            const ly = lStart + k * lStep;
            [-9.5, 9.5].forEach(dx => {
              ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.65;
              ctx.beginPath(); ctx.arc(g.cx + dx, ly, 1.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
          }
          ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) {
            const y1 = lStart + k * lStep, y2 = y1 + lStep;
            ctx.strokeStyle = 'rgba(10,4,14,0.52)'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(g.cx - 9, y1 + 0.6); ctx.lineTo(g.cx + 9, y2 + 0.6); ctx.moveTo(g.cx + 9, y1 + 0.6); ctx.lineTo(g.cx - 9, y2 + 0.6); ctx.stroke();
            ctx.strokeStyle = col.bow; ctx.lineWidth = 1.45;
            ctx.beginPath(); ctx.moveTo(g.cx - 9, y1); ctx.lineTo(g.cx + 9, y2); ctx.moveTo(g.cx + 9, y1); ctx.lineTo(g.cx - 9, y2); ctx.stroke();
          }
        }

        // Delicate anatomically-contoured center volume light + soft radiating fabric tension folds (NO plastic ball spot!)
        if (g.stretchT < 0.42) {
          const cupOp = pt === 'satin_bow' ? 0.28 : (isDarkCol ? 0.08 : (pt === 'gym_boxer' ? 0.06 : 0.15));
          const cupLight = ctx.createRadialGradient(g.cx, g.yCrotch - 26, 2, g.cx, g.yCrotch - 24, 34);
          cupLight.addColorStop(0, 'rgba(255,255,255,' + cupOp + ')');
          cupLight.addColorStop(0.55, 'rgba(255,255,255,' + (cupOp * 0.32).toFixed(3) + ')');
          cupLight.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = cupLight; ctx.beginPath(); ctx.ellipse(g.cx, g.yCrotch - 25, 25, 30, 0, 0, Math.PI * 2); ctx.fill();

          // Liquid diagonal silk sheen ribbon for satin_bow
          if (pt === 'satin_bow') {
            ctx.save();
            ctx.filter = 'blur(2.0px)';
            ctx.strokeStyle = 'rgba(255,255,255,0.42)';
            ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(g.xL + 22, g.yTopL + 10);
            ctx.quadraticCurveTo(g.cx - 8, lerp(g.yMidTop, g.yCrotch, 0.45), g.cx + 12, g.yCrotch - 14);
            ctx.stroke();
            ctx.filter = 'none';
            ctx.restore();
          }

          // Soft paired inguinal tension folds on smooth briefs & satin styles
          if (!isBoyshort && pt !== 'tulle_embroider') {
            ctx.save();
            ctx.filter = 'blur(0.7px)';
            ctx.strokeStyle = isDarkCol ? 'rgba(0,0,0,0.28)' : 'rgba(120,85,112,0.14)';
            ctx.lineWidth = 1.4;
            [-1, 1].forEach(dir => {
              ctx.beginPath();
              ctx.moveTo(g.cx + dir * (g.gussetHalf + 3), g.yCrotch - 14);
              ctx.quadraticCurveTo(g.cx + dir * 24, g.yCrotch - 28, g.cx + dir * 38, g.yMidTop + 18);
              ctx.stroke();
            });
            ctx.filter = 'none';
            ctx.restore();
          }

          const underTuck = ctx.createLinearGradient(0, g.yCrotch - 13, 0, g.yCrotch + 4);
          underTuck.addColorStop(0, 'rgba(0,0,0,0)');
          underTuck.addColorStop(1, isDarkCol ? 'rgba(0,0,0,0.34)' : 'rgba(92,62,88,0.22)');
          ctx.fillStyle = underTuck; ctx.fillRect(g.cx - 42, g.yCrotch - 13, 84, 19);
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1.3;
          for (let k = 1; k <= 3; k++) {
            const off = k * 9.5;
            ctx.beginPath(); ctx.moveTo(minX + 10, g.yTopL + off); ctx.quadraticCurveTo(g.cx, g.yMidTop + off + 5, maxX - 10, g.yTopR + off); ctx.stroke();
          }
        }
        // Subtle moisture damp patch right at center gusset when aroused/wet in story or deep hypnosis (no hard border!)
        const dampAmt = clampN(((cfg.wetBoost || 0) - 0.36) / 0.64, 0, 1);
        if (dampAmt > 0.04 && g.stretchT < 0.55) {
          const dCx = g.cx;
          const dCy = g.yCrotch - (isBoyshort ? 14 : 11) * (bp.isPetite ? 0.88 : 1.0);
          const dRx = (isThong ? 8.5 : 12.5) * (0.76 + dampAmt * 0.32) * (bp.isPetite ? 0.88 : 1.0);
          const dRy = (isThong ? 13.0 : 17.5) * (0.78 + dampAmt * 0.34) * (bp.isPetite ? 0.88 : 1.0);
          ctx.save();
          ctx.translate(dCx, dCy);
          ctx.scale(1, dRy / dRx);
          const dG = ctx.createRadialGradient(0, 0, 1.0, 0, 0, dRx);
          if (isDarkCol) {
            dG.addColorStop(0, 'rgba(6,4,12,' + (dampAmt * 0.42).toFixed(3) + ')');
            dG.addColorStop(0.55, 'rgba(10,6,18,' + (dampAmt * 0.22).toFixed(3) + ')');
            dG.addColorStop(1, 'rgba(10,6,18,0)');
          } else {
            // Damp sheer-warm soak-through on light panties (softly darker & warm-skin translucent)
            dG.addColorStop(0, 'rgba(176,122,138,' + (dampAmt * 0.30).toFixed(3) + ')');
            dG.addColorStop(0.55, 'rgba(168,128,144,' + (dampAmt * 0.15).toFixed(3) + ')');
            dG.addColorStop(1, 'rgba(168,128,144,0)');
          }
          ctx.fillStyle = dG;
          ctx.beginPath(); ctx.arc(0, 0, dRx, 0, Math.PI * 2); ctx.fill();
          // Tiny delicate wet sheen highlight along center damp crest
          const wHi = ctx.createRadialGradient(-dRx * 0.16, -dRx * 0.12, 0.5, 0, 0, dRx * 0.65);
          wHi.addColorStop(0, 'rgba(255,250,254,' + (dampAmt * (isDarkCol ? 0.14 : 0.24)).toFixed(3) + ')');
          wHi.addColorStop(1, 'rgba(255,250,254,0)');
          ctx.fillStyle = wHi;
          ctx.beginPath(); ctx.arc(0, 0, dRx * 0.65, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.restore(); // end fabric clip

        // Subtle color-harmonized outline (seamless classic_clean has ultra-soft rim instead of dark line!)
        tracePath(ctx, g, env);
        if (pt === 'classic_clean') {
          ctx.strokeStyle = isDarkCol ? 'rgba(0,0,0,0.24)' : 'rgba(160,128,148,0.20)';
          ctx.lineWidth = 0.75;
        } else if (pt === 'sport_boxer') {
          ctx.strokeStyle = isLightCol ? 'rgba(140,165,198,0.55)' : 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 1.1;
        } else {
          ctx.strokeStyle = col.edge;
          ctx.lineWidth = 0.95;
        }
        ctx.stroke();

        // Delicate scalloped eyelash lace & chiffon ruffles hugging waist AND curved leg openings!
        if (['lace_brief', 'frill_cute', 'lace_boyshort', 'pumpkin_boxer', 'gothic_lace', 'tulle_embroider', 'mesh_lace_brief', 'thong_lace', 'thong_sidetie'].includes(pt) && g.stretchT < 0.55) {
          const isFrill = pt === 'frill_cute' || pt === 'pumpkin_boxer';
          const isSubtle = pt === 'thong_sidetie' || pt === 'tulle_embroider';
          const trimFill = isFrill
            ? 'rgba(255,255,255,0.88)'
            : (isDarkCol ? 'rgba(22,16,32,0.55)' : 'rgba(255,255,255,0.58)');
          const trimStroke = isFrill
            ? (isDarkCol ? 'rgba(220,210,235,0.75)' : 'rgba(182,158,188,0.68)')
            : (isDarkCol ? 'rgba(215,202,238,0.48)' : col.dark);

          // Top waist lace / ruffle
          let topStart, topEnd, topMid;
          if (isThong) {
            const baseInset = pt === 'thong_classic' ? 30 : (pt === 'string_high' ? 28 : 22);
            const inset = baseInset * (bp.isPetite ? 0.84 : 1.0) * (1 - g.stretchT * 0.6);
            topStart = { x: g.xL + inset, y: g.yTopL + 8 };
            topEnd = { x: g.xR - inset, y: g.yTopR + 8 };
            topMid = { x: g.cx, y: g.yMidTop + 4 };
          } else {
            topStart = { x: g.xL, y: g.yTopL };
            topEnd = { x: g.xR, y: g.yTopR };
            topMid = { x: W * 0.5 + g.slidePx * 0.3, y: g.yMidTop };
          }
          const waistPts = qSample(topStart, topMid, topEnd, 24);
          drawLaceScallopsOnPts(ctx, waistPts, isFrill ? 6.2 : (isSubtle ? 3.2 : 4.6), trimFill, trimStroke, isFrill ? 1.1 : 0.9, isThong ? 11 : (isFrill ? 18 : 16), isFrill);

          // Curved thigh-opening lace / double-layer bloomer ruffles
          if (pt === 'pumpkin_boxer' || pt === 'lace_boyshort') {
            const yBotL = clampN(g.yTopL + g.sideSpan, 0, H), yBotR = clampN(g.yTopR + g.sideSpan, 0, H);
            const rBL = liveRows[Math.round(yBotL)], rBR = liveRows[Math.round(yBotR)];
            const hemLift = pt === 'lace_boyshort' ? 3 : -2;
            const leftLegPts = qSample(
              { x: g.cx - g.gussetHalf - 3.5, y: g.yCrotch - 2 },
              { x: lerp(rBL.xL0, g.cx - g.gussetHalf, 0.46), y: yBotL - hemLift },
              { x: rBL.xL0 - 2.5, y: yBotL },
              16
            );
            const rightLegPts = qSample(
              { x: rBR.xR1 + 2.5, y: yBotR },
              { x: lerp(g.cx + g.gussetHalf, rBR.xR1, 0.54), y: yBotR - hemLift },
              { x: g.cx + g.gussetHalf + 3.5, y: g.yCrotch - 2 },
              16
            );
            if (pt === 'pumpkin_boxer') {
              // Double-tiered fluffy chiffon bloomer leg ruffles!
              const shiftY = (arr, dy) => arr.map(p => ({ x: p.x, y: p.y + dy }));
              drawLaceScallopsOnPts(ctx, shiftY(leftLegPts, 2.5), 7.8, 'rgba(255,255,255,0.92)', 'rgba(176,158,192,0.62)', 1.0, 10, true);
              drawLaceScallopsOnPts(ctx, shiftY(rightLegPts, 2.5), 7.8, 'rgba(255,255,255,0.92)', 'rgba(176,158,192,0.62)', 1.0, 10, true);
              drawLaceScallopsOnPts(ctx, shiftY(leftLegPts, -2.5), 6.2, 'rgba(252,248,255,0.95)', 'rgba(190,170,206,0.58)', 0.9, 10, true);
              drawLaceScallopsOnPts(ctx, shiftY(rightLegPts, -2.5), 6.2, 'rgba(252,248,255,0.95)', 'rgba(190,170,206,0.58)', 0.9, 10, true);
            } else {
              // Wide delicate eyelash lace band on boyshort hems
              drawLaceScallopsOnPts(ctx, leftLegPts, 6.0, trimFill, trimStroke, 0.95, 11, false);
              drawLaceScallopsOnPts(ctx, rightLegPts, 6.0, trimFill, trimStroke, 0.95, 11, false);
            }
          } else if (['lace_brief', 'frill_cute', 'gothic_lace', 'thong_lace'].includes(pt)) {
            // Curved eyelash lace / sweet frill hugging both thigh leg openings!
            const ySideBotL = clampN(g.yTopL + g.sideSpan, 0, H), ySideBotR = clampN(g.yTopR + g.sideSpan, 0, H);
            const rBL = liveRows[Math.round(ySideBotL)], rBR = liveRows[Math.round(ySideBotR)];
            let leftOpen, rightOpen;
            if (isThong) {
              const inset = 22 * (bp.isPetite ? 0.84 : 1.0) * (1 - g.stretchT * 0.6);
              const triL = g.xL + inset, triR = g.xR - inset;
              rightOpen = cSample(
                { x: triR, y: g.yTopR + 8 },
                { x: triR - 9, y: lerp(g.yTopR + 30, g.yCrotch, 0.42) },
                { x: g.cx + g.gussetHalf + 2.2, y: g.yCrotch - 20 },
                { x: g.cx + g.gussetHalf, y: g.yCrotch },
                16
              );
              leftOpen = cSample(
                { x: g.cx - g.gussetHalf, y: g.yCrotch },
                { x: g.cx - g.gussetHalf - 2.2, y: g.yCrotch - 20 },
                { x: triL + 9, y: lerp(g.yTopL + 30, g.yCrotch, 0.42) },
                { x: triL, y: g.yTopL + 8 },
                16
              );
            } else {
              rightOpen = cSample(
                { x: rBR.xR1 - 1, y: ySideBotR },
                { x: rBR.xR1 - 22, y: lerp(ySideBotR, g.yCrotch, 0.32) },
                { x: g.cx + g.gussetHalf + 10, y: lerp(ySideBotR, g.yCrotch, 0.72) },
                { x: g.cx + g.gussetHalf, y: g.yCrotch },
                16
              );
              leftOpen = cSample(
                { x: g.cx - g.gussetHalf, y: g.yCrotch },
                { x: g.cx - g.gussetHalf - 10, y: lerp(ySideBotL, g.yCrotch, 0.72) },
                { x: rBL.xL0 + 22, y: lerp(ySideBotL, g.yCrotch, 0.32) },
                { x: rBL.xL0 + 1, y: ySideBotL },
                16
              );
            }
            const legAmp = isFrill ? 6.0 : 4.2;
            drawLaceScallopsOnPts(ctx, rightOpen, legAmp, trimFill, trimStroke, isFrill ? 1.0 : 0.85, 11, isFrill);
            drawLaceScallopsOnPts(ctx, leftOpen, legAmp, trimFill, trimStroke, isFrill ? 1.0 : 0.85, 11, isFrill);
          }
        }

        ctx.restore(); // end body silhouette clip so side ribbon bows can flutter naturally past outer hip edge!

        // 3. Unclipped delicate 3D ribbon bows & side ties (never chopped off at hip outline!)
        if (['side_tie', 'thong_sidetie', 'frill_cute'].includes(pt) && g.stretchT < 0.5) {
          const isThongTie = pt === 'thong_sidetie';
          const bowScale = isThongTie ? 0.92 : (pt === 'side_tie' ? 1.04 : 0.88);
          const bowXOff = isThongTie ? 4 : 2;
          drawSmallBow(ctx, g.xL + bowXOff, g.yTopL + 4, col, -0.34 + phys.bowSwing * 0.5, bowScale, { tailLen: isThongTie ? 1.18 : 1.25 });
          drawSmallBow(ctx, g.xR - bowXOff, g.yTopR + 4, col, 0.34 + phys.bowSwing * 0.5, bowScale, { tailLen: isThongTie ? 1.18 : 1.25 });
        }

        // Center bow for bow-equipped styles (including luxe long-tail satin bow & gothic mini-bow charm)
        if (typeMeta && typeMeta.bow) {
          const bowY = pt === 'gothic_lace' ? (g.yMidTop + 10 + 3 * (bp.isPetite ? 8.2 : 9.5) + 4) : (g.yMidTop + 4.5);
          const bowSc = pt === 'pumpkin_boxer' ? 1.16 : (pt === 'satin_bow' ? 1.12 : (pt === 'gothic_lace' ? 0.86 : 0.98));
          const tailM = pt === 'satin_bow' ? 1.48 : (pt === 'pumpkin_boxer' ? 1.22 : 1.05);
          drawSmallBow(ctx, W * 0.5 + g.slidePx * 0.35, bowY, col, phys.bowSwing, bowSc, { tailLen: tailM, pearl: true });
        }
      }

      return { TYPES, COLORS, getMetrics, tracePath, drawBackBand, drawLayer };
    })();

  const PeekBottomsModule = (() => {
      'use strict';

      const ITEMS = [
        // 运动与休闲短裤 1, 2, 3 (1000015127)
        { id: 'short_dolphin', label: '经典海豚运动短裤', kind: 'shorts', style: 'dolphin', restHemY: 256, light: '#3b5180', mid: '#263861', dark: '#15203b', inner: '#10182e', trim: '#ffffff', belt: '#203054' },
        { id: 'short_denim', label: '高腰毛边牛仔短裤', kind: 'shorts', style: 'denim', restHemY: 262, light: '#99c0e6', mid: '#6b97c7', dark: '#3f6796', inner: '#2c4a70', trim: '#e8b86d', belt: '#5b86b6' },
        { id: 'short_gym', label: '日系学院体操短裤', kind: 'shorts', style: 'gym', restHemY: 254, light: '#3a5eb0', mid: '#26448c', dark: '#162b61', inner: '#11214a', trim: '#ffffff', belt: '#203a7a' },
        // 长裙系列 2, 3 (1000015126)
        { id: 'maxi_goth', label: '哥特萝莉多层长裙', kind: 'goth_maxi', restHemY: 404, light: '#3c3856', mid: '#242038', dark: '#110e1d', inner: '#0a0812', trim: '#2b2542', lace: '#0b0914', belt: '#1b172c' },
        { id: 'maxi_acad', label: '学院风折褶长裙', kind: 'acad_maxi', restHemY: 408, light: '#872438', mid: '#631626', dark: '#3d0b16', inner: '#28070e', trim: '#e0b262', gold: '#f3d185', belt: '#521120' },
        // 短裙系列 1, 4 (1000015126)
        { id: 'short_sailor', label: '经典水手百褶裙', kind: 'pleated', restHemY: 256, light: '#354c80', mid: '#24365e', dark: '#15213d', inner: '#101930', trim: '#ffffff', doubleTrim: true, belt: '#1e2e54' },
        { id: 'short_belt_pencil', label: '高腰系带包臀短裙', kind: 'pencil', style: 'belted_cream', restHemY: 274, light: '#faf3e8', mid: '#eadbc6', dark: '#cab698', inner: '#b09a7c', trim: '#b8a082', belt: '#e4d4bc' },
        // 超短裙系列 1, 2 (1000015126)
        { id: 'mini_tennis', label: '活力网球百褶超短裙', kind: 'pleated', restHemY: 222, light: '#ffffff', mid: '#edf2fa', dark: '#c9d5e8', inner: '#b3c2db', trim: '#1e3a8a', doubleTrim: true, tennisWaist: true, belt: '#f8fafc' },
        { id: 'mini_punk', label: '朋克皮带抽绳超短裙', kind: 'pencil', style: 'punk_leather', restHemY: 226, light: '#3f414d', mid: '#22242c', dark: '#101116', inner: '#090a0d', trim: '#71717a', belt: '#16171d' },
        // 保留经典预设（兼容原有角色配置）
        { id: 'pencil_dark', label: 'OL深色包臀裙', kind: 'pencil', restHemY: 312, light: '#3f4761', mid: '#282e42', dark: '#151824', inner: '#10131e', trim: '#64748b', belt: '#1d2233' },
        { id: 'pencil_wine', label: '酒红OL包臀裙', kind: 'pencil', restHemY: 312, light: '#872743', mid: '#61192e', dark: '#380c1a', inner: '#260711', trim: '#fda4af', belt: '#4e1224' },
        { id: 'jk_white', label: '樱川白百褶裙', kind: 'pleated', restHemY: 248, light: '#ffffff', mid: '#f0ecf8', dark: '#cfc5e3', inner: '#b9add4', trim: '#4c1d95', gold: '#eab308', belt: '#ece7f6' },
        { id: 'jk_navy', label: '藏青百褶裙', kind: 'pleated', restHemY: 248, light: '#364d82', mid: '#24355e', dark: '#14203b', inner: '#0e172c', trim: '#f1f5f9', belt: '#203056' },
        { id: 'jk_red', label: '酒红百褶裙', kind: 'pleated', restHemY: 250, light: '#a82d4c', mid: '#7d1b36', dark: '#4a0d1f', inner: '#360815', trim: '#f3d185', plaid: 'wine', belt: '#701830' },
        { id: 'jk_black', label: '暗夜黑百褶裙', kind: 'pleated', restHemY: 248, light: '#3c384d', mid: '#252233', dark: '#13111c', inner: '#0c0a12', trim: '#cbd5e1', belt: '#1f1c2b' },
        { id: 'jk_gyaru', label: '辣妹亮绿腰带裙', kind: 'pleated', restHemY: 234, light: '#5a3266', mid: '#3f204a', dark: '#220f29', inner: '#170a1d', trim: '#e2b857', plaid: 'gyaru', gyaruBelt: true, belt: '#34193d' },
        { id: 'none', label: '无下装(无裙)', kind: 'none' },
      ];

      function getCfg(cfg) {
        return ITEMS.find(s => s.id === cfg.skirtId) || ITEMS[0];
      }

      function getWaistY(bp) {
        return bp && bp.isPetite ? 48 : 56;
      }

      function getRestHemY(skirtCfg, bp) {
        if (!skirtCfg || skirtCfg.kind === 'none') return 246;
        const p = bp && bp.isPetite;
        if (skirtCfg.kind === 'shorts') {
          const cY = bp ? bp.crotchY : 218;
          if (skirtCfg.style === 'dolphin') return cY + (p ? 28 : 34);
          if (skirtCfg.style === 'denim') return cY + (p ? 33 : 40);
          return cY + (p ? 26 : 32);
        }
        const raw = skirtCfg.restHemY || 246;
        if (!p) return raw;
        return Math.round(48 + (raw - 56) * 0.855);
      }

      function getEnvelope(y, liftAmt, env) {
        const { H, cfg, liveRows, getBodyParams, clampN, lerp } = env;
        const skirtCfg = getCfg(cfg);
        const bp = getBodyParams();
        const yc = clampN(Math.round(y), 0, H), r = liveRows[yc], waistY = getWaistY(bp);
        const restHem = getRestHemY(skirtCfg, bp);
        const t = clampN((y - waistY) / Math.max(1, restHem - waistY), 0, 1.15);
        if (skirtCfg.kind === 'pencil') {
          const hipRowIdx = clampN(Math.round(bp.hipY + 6), 0, H);
          const hipMaxL = liveRows[hipRowIdx].xL0 - 3.6, hipMaxR = liveRows[hipRowIdx].xR1 + 3.6;
          if (y <= hipRowIdx + 4) return { xL: r.xL0 - 3.6, xR: r.xR1 + 3.6 };
          const kt = clampN((y - (hipRowIdx + 4)) / Math.max(1, restHem - (hipRowIdx + 4)), 0, 1);
          const hemRow = liveRows[clampN(Math.round(restHem), 0, H)];
          return {
            xL: Math.min(r.xL0 - 3.4, lerp(hipMaxL, hemRow.xL0 - 4.2, Math.pow(kt, 0.85))),
            xR: Math.max(r.xR1 + 3.4, lerp(hipMaxR, hemRow.xR1 + 4.2, Math.pow(kt, 0.85))),
          };
        }
        if (skirtCfg.kind === 'shorts') {
          const maxPad = skirtCfg.style === 'dolphin' ? 4.8 : (skirtCfg.style === 'denim' ? 2.6 : 3.4);
          const pad = 2.6 + Math.pow(t, 0.9) * maxPad + liftAmt * 6.5;
          return { xL: r.xL0 - pad, xR: r.xR1 + pad };
        }
        if (skirtCfg.kind === 'goth_maxi' || skirtCfg.kind === 'acad_maxi') {
          // Graceful monotonic A-line / bell silhouette for maxi skirts (never pinches back in at the calves!)
          const hipY = bp.hipY;
          const hipRow = liveRows[clampN(Math.round(hipY), 0, H)];
          const waistRow = liveRows[clampN(Math.round(waistY), 0, H)];
          const maxFlare = skirtCfg.kind === 'goth_maxi' ? 38 : 26;
          if (y <= hipY) {
            const ht = clampN((y - waistY) / Math.max(1, hipY - waistY), 0, 1);
            const pad = 3.5 + Math.pow(ht, 0.85) * 10 + liftAmt * 14;
            return { xL: r.xL0 - pad, xR: r.xR1 + pad };
          }
          const lt = clampN((y - hipY) / Math.max(1, restHem - hipY), 0, 1.15);
          const baseL = hipRow.xL0 - 13.5, baseR = hipRow.xR1 + 13.5;
          const extra = Math.pow(lt, 0.78) * maxFlare + liftAmt * 14;
          return {
            xL: Math.min(r.xL0 - 12, baseL - extra),
            xR: Math.max(r.xR1 + 12, baseR + extra),
          };
        }
        const maxFlare = 24;
        const pad = 3.8 + Math.pow(t, 0.86) * maxFlare + liftAmt * 14;
        return { xL: r.xL0 - pad, xR: r.xR1 + pad };
      }

      function getMesh(env) {
        const { H, SKIRT_COLS, cfg, phys, getBodyParams, clampN, lerp } = env;
        const skirtCfg = getCfg(cfg);
        const bp = getBodyParams();
        const waistY = getWaistY(bp);
        const restBase = getRestHemY(skirtCfg, bp);
        const avgLift = phys.skirtCols.reduce((a, b) => a + b, 0) / SKIRT_COLS;
        const topEnv = getEnvelope(waistY, 0, env);
        const cols = [];
        for (let c = 0; c < SKIRT_COLS; c++) {
          const u = c / (SKIRT_COLS - 1), lift = clampN(phys.skirtCols[c], 0, 1);
          const restY = restBase + Math.sin(u * Math.PI) * (skirtCfg.kind === 'shorts' ? 2.5 : 8.5);
          const liftedY = (waistY + 24) - Math.sin(u * Math.PI) * 24 + Math.sin(u * Math.PI * 7) * 3.5 * lift;
          const hemY = lerp(restY, liftedY, lift);
          const hemEnv = getEnvelope(clampN(hemY, waistY, H), lift, env);
          const fl = Math.sin(lift * Math.PI * 0.72) * (skirtCfg.kind === 'shorts' ? 7 : 14);
          cols.push({
            u, lift,
            topX: lerp(topEnv.xL, topEnv.xR, u),
            topY: waistY + Math.sin(u * Math.PI) * 5.0,
            x: lerp(hemEnv.xL - fl, hemEnv.xR + fl, u),
            y: hemY,
          });
        }
        return { cols, avgLift, waistY };
      }

      function drawShirt(env) {
        const { ctx, liveRows, getBodyParams, clampN } = env;
        const bp = getBodyParams();
        const endY = bp.isPetite ? 33 : 38;
        const r0 = liveRows[0], rE = liveRows[endY];
        ctx.save();
        // Soft shadow cast onto waist skin under tucked/cropped blouse hem
        ctx.beginPath();
        ctx.moveTo(rE.xL0 - 7, endY - 1);
        ctx.quadraticCurveTo(rE.cx, endY + 8, rE.xR1 + 7, endY - 1);
        ctx.lineTo(rE.xR1 + 6, endY + 4);
        ctx.quadraticCurveTo(rE.cx, endY + 12, rE.xL0 - 6, endY + 4);
        ctx.closePath();
        ctx.fillStyle = 'rgba(72, 46, 62, 0.14)';
        ctx.filter = 'blur(2.2px)';
        ctx.fill();
        ctx.filter = 'none';

        // Crisp tailored anime blouse silhouette
        ctx.beginPath();
        ctx.moveTo(r0.xL0 - 11, 0);
        ctx.lineTo(r0.xR1 + 11, 0);
        ctx.quadraticCurveTo(rE.xR1 + 8, endY * 0.55, rE.xR1 + 5.5, endY - 2);
        ctx.quadraticCurveTo(rE.cx, endY + 6.5, rE.xL0 - 5.5, endY - 2);
        ctx.quadraticCurveTo(rE.xL0 - 8, endY * 0.55, r0.xL0 - 11, 0);
        ctx.closePath();

        const sg = ctx.createLinearGradient(r0.xL0 - 12, 0, r0.xR1 + 12, 0);
        sg.addColorStop(0, '#c8d2e5');
        sg.addColorStop(0.16, '#e6ecf6');
        sg.addColorStop(0.42, '#ffffff');
        sg.addColorStop(0.58, '#fdfdff');
        sg.addColorStop(0.84, '#e6ecf6');
        sg.addColorStop(1, '#c8d2e5');
        ctx.fillStyle = sg;
        ctx.fill();

        ctx.save();
        ctx.clip();
        // Gentle blouse tuck folds radiating toward waist
        const foldCols = [-0.62, -0.30, 0.30, 0.62];
        foldCols.forEach(f => {
          const xTop = r0.cx + f * (r0.xR1 - r0.cx) * 0.95;
          const xBot = rE.cx + f * (rE.xR1 - rE.cx) * 0.85;
          const fg = ctx.createLinearGradient(xBot - 5, 0, xBot + 5, 0);
          fg.addColorStop(0, 'rgba(148,163,196,0)');
          fg.addColorStop(0.5, 'rgba(148,163,196,0.22)');
          fg.addColorStop(1, 'rgba(148,163,196,0)');
          ctx.strokeStyle = fg;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(xTop, 0);
          ctx.quadraticCurveTo((xTop + xBot) * 0.5 + f * 3, endY * 0.55, xBot, endY + 4);
          ctx.stroke();
        });
        // Center shirt placket + delicate pearlescent button
        ctx.fillStyle = 'rgba(241,245,252,0.72)';
        ctx.fillRect(r0.cx - 5.5, 0, 11, endY + 6);
        ctx.strokeStyle = 'rgba(148,163,184,0.46)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(r0.cx - 5.5, 0); ctx.lineTo(rE.cx - 5.2, endY + 6);
        ctx.moveTo(r0.cx + 5.5, 0); ctx.lineTo(rE.cx + 5.2, endY + 6);
        ctx.stroke();
        // Pearl button near hem
        const btnY = endY * 0.44;
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(r0.cx, btnY + 0.7, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.arc(r0.cx, btnY, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Subtle warm skin cling translucency on white shirt hem when rain-soaked or sweaty
        const shirtDamp = clampN(((env.cfg?.rainWet || 0) * 0.85 + (env.cfg?.sweat || 0) * 0.30), 0, 1);
        if (shirtDamp > 0.22) {
          const dampG = ctx.createRadialGradient(r0.cx, endY * 0.72, 4, r0.cx, endY * 0.72, (rE.xR1 - rE.xL0) * 0.52);
          dampG.addColorStop(0, 'rgba(232,196,184,' + (shirtDamp * 0.30).toFixed(3) + ')');
          dampG.addColorStop(0.6, 'rgba(222,188,180,' + (shirtDamp * 0.14).toFixed(3) + ')');
          dampG.addColorStop(1, 'rgba(222,188,180,0)');
          ctx.fillStyle = dampG;
          ctx.fillRect(rE.xL0 - 10, 0, (rE.xR1 - rE.xL0) + 20, endY + 12);
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(148,163,184,0.72)';
        ctx.lineWidth = 1.05;
        ctx.stroke();
        ctx.restore();
      }

      // Reusable delicate satin ribbon bow for skirts & waistbands
      function drawFabricBow(ctx, cx, cy, colMain, colDark, colHi, scale = 1, droop = 1) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        // Drop shadow
        ctx.fillStyle = 'rgba(15,10,25,0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 2.2, 11, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Flowing tails
        const drawTail = dir => {
          ctx.beginPath();
          ctx.moveTo(dir * 1.5, 1.5);
          ctx.quadraticCurveTo(dir * 5.5, 11 * droop, dir * 8.8, 20 * droop);
          ctx.lineTo(dir * 5.2, 18.5 * droop);
          ctx.lineTo(dir * 3.8, 21.5 * droop);
          ctx.quadraticCurveTo(dir * 2.2, 11 * droop, 0, 2.5);
          ctx.closePath();
          ctx.fillStyle = colMain;
          ctx.fill();
          ctx.strokeStyle = colDark;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        };
        drawTail(-1);
        drawTail(1);
        // Sculpted loops
        const drawLoop = dir => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(dir * 8, -7.5, dir * 16.5, -2.5, dir * 13.5, 4.5);
          ctx.bezierCurveTo(dir * 10.5, 8.2, dir * 4.5, 5.2, 0, 1.8);
          ctx.closePath();
          const lg = ctx.createLinearGradient(0, -6, dir * 14, 6);
          lg.addColorStop(0, colDark);
          lg.addColorStop(0.45, colMain);
          lg.addColorStop(0.75, colHi);
          lg.addColorStop(1, colDark);
          ctx.fillStyle = lg;
          ctx.fill();
          ctx.strokeStyle = colDark;
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // Inner loop crease
          ctx.strokeStyle = colDark;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(dir * 2.2, 0.8);
          ctx.quadraticCurveTo(dir * 7.5, 0.2, dir * 10.5, 2.0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        };
        drawLoop(-1);
        drawLoop(1);
        // Center knot
        ctx.beginPath();
        ctx.roundRect(-2.6, -2.6, 5.2, 5.6, 2.0);
        ctx.fillStyle = colMain;
        ctx.fill();
        ctx.strokeStyle = colDark;
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.fillStyle = colHi;
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.ellipse(-0.4, -0.8, 1.2, 1.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawAcadMaxi(env, skirtCfg, cols, avgLift, waistY) {
        const { ctx, H, SKIRT_COLS, patTwill, clampN, lerp } = env;
        const restFade = clampN(1 - avgLift * 1.1, 0, 1);

        const sampleRow = (v, extraFlare = 0) => {
          const pts = [];
          const N = 36;
          for (let i = 0; i <= N; i++) {
            const u = i / N;
            const fi = u * (SKIRT_COLS - 1), i0 = Math.floor(fi), i1 = Math.min(SKIRT_COLS - 1, i0 + 1), fr = fi - i0;
            const c0 = cols[i0], c1 = cols[i1];
            const topY = lerp(c0.topY, c1.topY, fr);
            const hemY = lerp(c0.y, c1.y, fr);
            const lift = lerp(c0.lift, c1.lift, fr);
            const yy = lerp(topY, hemY, v);
            const e = getEnvelope(clampN(yy, waistY, H), lift, env);
            const fl = Math.sin(lift * Math.PI * 0.72) * 14 * v + extraFlare * (1 - lift * 0.6);
            pts.push({ x: lerp(e.xL - fl, e.xR + fl, u), y: yy, u });
          }
          return pts;
        };

        const topPts = sampleRow(0);
        const botPts = sampleRow(1);
        const sideSteps = 12;

        // 1. Trace complete A-line maxi silhouette with softly undulating pleated hem
        const hemPts = botPts.map((p, i) => {
          const wave = Math.sin(p.u * Math.PI * 11) * 2.4 * restFade;
          return { x: p.x, y: p.y + wave, u: p.u };
        });

        // Subtle dark inner hem lining at bottom wave recesses
        if (restFade > 0.15) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(hemPts[0].x + 2, hemPts[0].y - 2);
          for (let i = 1; i < hemPts.length; i++) ctx.lineTo(hemPts[i].x, hemPts[i].y - 2);
          for (let i = hemPts.length - 1; i >= 0; i--) ctx.lineTo(hemPts[i].x, hemPts[i].y + 4.2 * restFade);
          ctx.closePath();
          ctx.fillStyle = skirtCfg.inner;
          ctx.fill();
          ctx.restore();
        }

        const traceSkirtBody = () => {
          ctx.beginPath();
          ctx.moveTo(topPts[0].x, topPts[0].y);
          for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
          for (let s = 1; s < sideSteps; s++) {
            const rp = sampleRow(s / sideSteps).slice(-1)[0];
            ctx.lineTo(rp.x, rp.y);
          }
          for (let i = hemPts.length - 1; i >= 0; i--) ctx.lineTo(hemPts[i].x, hemPts[i].y);
          for (let s = sideSteps - 1; s >= 1; s--) {
            const lp = sampleRow(s / sideSteps)[0];
            ctx.lineTo(lp.x, lp.y);
          }
          ctx.closePath();
        };

        ctx.save();
        traceSkirtBody();
        const minX = hemPts[0].x, maxX = hemPts[hemPts.length - 1].x;
        const baseG = ctx.createLinearGradient(minX, 0, maxX, 0);
        baseG.addColorStop(0, skirtCfg.dark);
        baseG.addColorStop(0.16, skirtCfg.mid);
        baseG.addColorStop(0.45, skirtCfg.light);
        baseG.addColorStop(0.56, skirtCfg.light);
        baseG.addColorStop(0.84, skirtCfg.mid);
        baseG.addColorStop(1, skirtCfg.dark);
        ctx.fillStyle = baseG;
        ctx.fill();

        ctx.save();
        ctx.clip();

        // Fine academy wool twill weave
        if (patTwill) {
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = patTwill;
          ctx.fillRect(minX - 10, topPts[0].y - 10, (maxX - minX) + 20, 420);
          ctx.globalAlpha = 1;
        }

        // Flowing wide accordion/knife pleats releasing gracefully from hip yoke (v >= 0.34 for center placket)
        const pleatCount = 11;
        const yokePts = sampleRow(0.34);
        for (let k = 0; k < pleatCount; k++) {
          const u0 = k / pleatCount, u1 = (k + 1) / pleatCount, uCrease = lerp(u0, u1, 0.72);
          const pick = (arr, u) => {
            const f = u * (arr.length - 1), a = Math.floor(f), b = Math.min(arr.length - 1, a + 1);
            return { x: lerp(arr[a].x, arr[b].x, f - a), y: lerp(arr[a].y, arr[b].y, f - a) };
          };
          const t0 = pick(topPts, u0), t1 = pick(topPts, u1), tc = pick(topPts, uCrease);
          const y0 = pick(yokePts, u0), y1 = pick(yokePts, u1), yc = pick(yokePts, uCrease);
          const b0 = pick(hemPts, u0), b1 = pick(hemPts, u1), bc = pick(hemPts, uCrease);
          // Skip central button-placket panel on upper yoke so top front stays tailored & smooth
          const isCenterPanel = Math.abs((u0 + u1) * 0.5 - 0.5) < 0.16;
          const start0 = isCenterPanel ? y0 : t0;
          const startC = isCenterPanel ? yc : tc;
          const start1 = isCenterPanel ? y1 : t1;

          // Soft sunlit pleat face
          const faceG = ctx.createLinearGradient(b0.x, 0, bc.x, 0);
          faceG.addColorStop(0, 'rgba(255,220,228,0.02)');
          faceG.addColorStop(0.45, 'rgba(255,220,228,0.12)');
          faceG.addColorStop(1, 'rgba(255,220,228,0.01)');
          ctx.fillStyle = faceG;
          ctx.beginPath();
          ctx.moveTo(start0.x, start0.y); ctx.lineTo(startC.x, startC.y);
          ctx.lineTo(bc.x, bc.y + 4); ctx.lineTo(b0.x, b0.y + 4);
          ctx.closePath(); ctx.fill();

          // Deep velvety pleat valley shadow
          const valG = ctx.createLinearGradient(bc.x, 0, b1.x, 0);
          valG.addColorStop(0, 'rgba(24,4,10,0.44)');
          valG.addColorStop(0.55, 'rgba(34,6,14,0.30)');
          valG.addColorStop(1, 'rgba(24,4,10,0.04)');
          ctx.fillStyle = valG;
          ctx.beginPath();
          ctx.moveTo(startC.x, startC.y); ctx.lineTo(start1.x, start1.y);
          ctx.lineTo(b1.x, b1.y + 4); ctx.lineTo(bc.x, bc.y + 4);
          ctx.closePath(); ctx.fill();

          // Crisp soft-pressed pleat knife ridge highlight
          ctx.strokeStyle = 'rgba(255,215,222,0.18)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(startC.x, startC.y);
          ctx.lineTo(bc.x, bc.y + 2);
          ctx.stroke();
        }

        // Tailored double-breasted upper front placket panel + ornate antique brass buttons
        if (restFade > 0.15) {
          const midIdx = Math.floor(yokePts.length * 0.5);
          const cx = topPts[midIdx].x;
          const panelBotY = lerp(topPts[midIdx].y, hemPts[midIdx].y, 0.34);
          const pwTop = 26, pwBot = 30;
          // Subtle tailored placket shadow & seam
          ctx.fillStyle = 'rgba(135,36,56,0.28)';
          ctx.beginPath();
          ctx.moveTo(cx - pwTop, topPts[midIdx].y);
          ctx.lineTo(cx + pwTop, topPts[midIdx].y);
          ctx.lineTo(cx + pwBot, panelBotY);
          ctx.quadraticCurveTo(cx, panelBotY + 6, cx - pwBot, panelBotY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(26,4,10,0.36)'; ctx.lineWidth = 1.05; ctx.stroke();
          ctx.strokeStyle = 'rgba(243,209,133,0.34)'; ctx.lineWidth = 0.75; ctx.setLineDash([2.5, 2.0]);
          ctx.beginPath();
          ctx.moveTo(cx - pwTop + 2.5, topPts[midIdx].y + 8); ctx.lineTo(cx - pwBot + 2.5, panelBotY - 2);
          ctx.moveTo(cx + pwTop - 2.5, topPts[midIdx].y + 8); ctx.lineTo(cx + pwBot - 2.5, panelBotY - 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // 6 sculpted golden academy crest buttons (double-breasted)
          [0.10, 0.20, 0.30].forEach((frac, bi) => {
            const by = lerp(topPts[midIdx].y + 12, hemPts[midIdx].y, frac);
            const spread = 17.5 + bi * 1.4;
            [-spread, spread].forEach(dx => {
              const bx = cx + dx;
              ctx.fillStyle = 'rgba(20,3,8,0.48)';
              ctx.beginPath(); ctx.arc(bx + 0.6, by + 1.1, 3.8, 0, Math.PI * 2); ctx.fill();
              const bg = ctx.createRadialGradient(bx - 1.1, by - 1.1, 0.4, bx, by, 3.8);
              bg.addColorStop(0, '#fef9c3'); bg.addColorStop(0.5, '#d4a048'); bg.addColorStop(1, '#784c14');
              ctx.fillStyle = bg; ctx.strokeStyle = '#5c360c'; ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              // Engraved inner ring
              ctx.strokeStyle = 'rgba(255,250,220,0.58)'; ctx.lineWidth = 0.55;
              ctx.beginPath(); ctx.arc(bx, by, 2.0, 0, Math.PI * 2); ctx.stroke();
            });
          });
        }

        // Elegant dual gold academy hem braids conforming to pleated wave
        const drawGoldTrim = (upPx, col, lw) => {
          ctx.strokeStyle = col; ctx.lineWidth = lw;
          ctx.beginPath();
          hemPts.forEach((p, i) => {
            const vy = p.y - upPx * (1 - avgLift * 0.45);
            if (i === 0) ctx.moveTo(p.x, vy); else ctx.lineTo(p.x, vy);
          });
          ctx.stroke();
        };
        drawGoldTrim(7.0, '#d4a359', 2.2);
        drawGoldTrim(12.5, '#f3d185', 1.1);

        // Refined heraldic academy shield crest embroidered at lower right hem (never a crude center circle!)
        if (restFade > 0.30) {
          const cIdx = Math.round(hemPts.length * 0.74);
          const cp = hemPts[cIdx];
          const ex = cp.x, ey = cp.y - 31 * restFade;
          ctx.save();
          ctx.translate(ex, ey);
          // Shield silhouette
          ctx.beginPath();
          ctx.moveTo(-6.5, -7); ctx.lineTo(6.5, -7);
          ctx.lineTo(6.5, 0.5); ctx.quadraticCurveTo(6.5, 6.2, 0, 9.0);
          ctx.quadraticCurveTo(-6.5, 6.2, -6.5, 0.5); ctx.closePath();
          ctx.fillStyle = 'rgba(212,163,89,0.22)'; ctx.fill();
          ctx.strokeStyle = '#e6bd6c'; ctx.lineWidth = 1.15; ctx.stroke();
          // Inner cross + tiny crown dots
          ctx.strokeStyle = 'rgba(254,240,138,0.85)'; ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(0, -5.2); ctx.lineTo(0, 6.8);
          ctx.moveTo(-4.5, -1.2); ctx.lineTo(4.5, -1.2);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          [-3.2, 0, 3.2].forEach((kx, ki) => {
            ctx.beginPath(); ctx.arc(kx, -9.2 - (ki === 1 ? 1.0 : 0), 0.9, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        }

        ctx.restore(); // end clip

        // Crisp subtle outer silhouette line
        traceSkirtBody();
        ctx.strokeStyle = 'rgba(32,6,14,0.44)'; ctx.lineWidth = 1.05; ctx.stroke();
        ctx.restore();
      }

      function drawGothMaxi(env, skirtCfg, cols, avgLift, waistY) {
        const { ctx, H, SKIRT_COLS, patLaceDark, clampN, lerp } = env;
        const restFade = clampN(1 - avgLift * 1.1, 0, 1);

        // Helper: sample smooth curve across skirt mesh at vertical ratio v in [0, 1]
        const sampleRow = (v, extraFlare = 0, waveAmp = 0, waveFreq = 10, phase = 0) => {
          const pts = [];
          const N = 36;
          for (let i = 0; i <= N; i++) {
            const u = i / N;
            const fi = u * (SKIRT_COLS - 1), i0 = Math.floor(fi), i1 = Math.min(SKIRT_COLS - 1, i0 + 1), fr = fi - i0;
            const c0 = cols[i0], c1 = cols[i1];
            const topY = lerp(c0.topY, c1.topY, fr);
            const hemY = lerp(c0.y, c1.y, fr);
            const lift = lerp(c0.lift, c1.lift, fr);
            const yy = lerp(topY, hemY, v);
            const e = getEnvelope(clampN(yy, waistY, H), lift, env);
            const fl = Math.sin(lift * Math.PI * 0.72) * 14 * v + extraFlare * (1 - lift * 0.6);
            const x = lerp(e.xL - fl, e.xR + fl, u);
            const wave = Math.sin(u * Math.PI * waveFreq + phase) * waveAmp * (1 - lift * 0.65);
            pts.push({ x, y: yy + wave, u });
          }
          return pts;
        };

        // Helper: draw delicate scalloped lace trim ribbon along a bottom curve
        const drawLaceTrim = (pts, depth, fillCol, strokeCol, eyeletCol, scallops = 24) => {
          ctx.save();
          // Lace band backing
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y - 1.5);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y - 1.5);
          const N = pts.length - 1;
          for (let s = scallops - 1; s >= 0; s--) {
            const t1 = (s + 1) / scallops, t0 = s / scallops, tm = (t0 + t1) * 0.5;
            const getP = t => {
              const idx = t * N, a = Math.floor(idx), b = Math.min(N, a + 1), f = idx - a;
              return { x: lerp(pts[a].x, pts[b].x, f), y: lerp(pts[a].y, pts[b].y, f) };
            };
            const p1 = getP(t1), p0 = getP(t0), pm = getP(tm);
            if (s === scallops - 1) ctx.lineTo(p1.x, p1.y + depth * 0.45);
            ctx.quadraticCurveTo(pm.x, pm.y + depth * 1.28, p0.x, p0.y + depth * 0.45);
          }
          ctx.closePath();
          ctx.fillStyle = fillCol;
          ctx.fill();
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Tiny delicate eyelet dots inside each scallop
          if (eyeletCol) {
            ctx.fillStyle = eyeletCol;
            for (let s = 0; s < scallops; s++) {
              const tm = (s + 0.5) / scallops;
              const idx = tm * N, a = Math.floor(idx), b = Math.min(N, a + 1), f = idx - a;
              const px = lerp(pts[a].x, pts[b].x, f), py = lerp(pts[a].y, pts[b].y, f);
              ctx.beginPath(); ctx.arc(px, py + depth * 0.52, 1.05, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        };

        // 0. Delicate translucent smoky-ivory petticoat lace peeking below the bottommost tier
        if (restFade > 0.15) {
          const petPts = sampleRow(1.0, 2, 2.2, 11, 0.4).map(p => ({ x: p.x, y: p.y + 4 * restFade, u: p.u }));
          drawLaceTrim(
            petPts,
            9.5 * restFade,
            'rgba(226, 222, 238, 0.72)',
            'rgba(180, 172, 206, 0.85)',
            'rgba(140, 130, 170, 0.45)',
            26
          );
        }

        // Helper: render one rich velvet gothic ruffled tier with soft cylindrical drapery folds & lace border
        const drawTier = (vTop, vBot, flareTop, flareBot, waveAmp, waveFreq, phase, foldCount, hasRibbonBand, isOverskirt) => {
          const topPts = sampleRow(vTop, flareTop, 0, 1, 0);
          const rawBot = sampleRow(vBot, flareBot, waveAmp, waveFreq, phase);
          const botPts = isOverskirt
            ? rawBot.map(p => {
                // Classic gothic bustle swag: graceful dipped center apron arched up at left/right ribbon tie-ups
                const d = Math.abs(p.u - 0.5) * 2; // 0 center, 1 outer
                const swag = (Math.cos(d * Math.PI * 1.45) * 0.5 + 0.5) * 24 * restFade - Math.exp(-Math.pow((d - 0.56) / 0.14, 2)) * 18 * restFade;
                return { x: p.x, y: p.y + swag, u: p.u };
              })
            : rawBot;

          // Cast tier shadow onto the tier underneath
          if (vBot < 0.99 && restFade > 0.1) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(botPts[0].x, botPts[0].y - 3);
            for (let i = 1; i < botPts.length; i++) ctx.lineTo(botPts[i].x, botPts[i].y - 3);
            for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y + 11 * restFade);
            ctx.closePath();
            ctx.fillStyle = 'rgba(5, 3, 12, 0.46)';
            ctx.filter = 'blur(3.2px)';
            ctx.fill();
            ctx.restore();
          }

          // Trace smooth curved tier polygon along left/right envelope sides (zero boxy side ledges)
          const sideSteps = 10;
          const traceTier = () => {
            ctx.beginPath();
            ctx.moveTo(topPts[0].x, topPts[0].y);
            for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
            // Smooth right edge curve
            for (let s = 1; s < sideSteps; s++) {
              const st = s / sideSteps;
              const vv = lerp(vTop, vBot, st);
              const rEdge = sampleRow(vv, lerp(flareTop, flareBot, st), 0, 1, 0);
              const rp = rEdge[rEdge.length - 1];
              ctx.lineTo(rp.x, rp.y);
            }
            for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
            // Smooth left edge curve
            for (let s = sideSteps - 1; s >= 1; s--) {
              const st = s / sideSteps;
              const vv = lerp(vTop, vBot, st);
              const lEdge = sampleRow(vv, lerp(flareTop, flareBot, st), 0, 1, 0);
              const lp = lEdge[0];
              ctx.lineTo(lp.x, lp.y);
            }
            ctx.closePath();
          };

          // Base dark velvet horizontal cylindrical lighting
          ctx.save();
          traceTier();
          const minX = botPts[0].x, maxX = botPts[botPts.length - 1].x;
          const bg = ctx.createLinearGradient(minX, 0, maxX, 0);
          bg.addColorStop(0, skirtCfg.dark);
          bg.addColorStop(0.16, skirtCfg.mid);
          bg.addColorStop(0.46, skirtCfg.light);
          bg.addColorStop(0.56, skirtCfg.light);
          bg.addColorStop(0.84, skirtCfg.mid);
          bg.addColorStop(1, skirtCfg.dark);
          ctx.fillStyle = bg;
          ctx.fill();

          ctx.save();
          ctx.clip();

          // Subtle jacquard floral damask overlay inside velvet
          if (patLaceDark) {
            ctx.globalAlpha = 0.14;
            ctx.fillStyle = patLaceDark;
            ctx.fillRect(minX - 10, topPts[0].y - 10, (maxX - minX) + 20, 380);
            ctx.globalAlpha = 1;
          }

          // Soft sculpted vertical drapery gathers (NOT rigid stripes — wide soft velvet peaks & valleys)
          for (let f = 0; f < foldCount; f++) {
            const uf = (f + 0.5) / foldCount;
            const idx = Math.round(uf * (topPts.length - 1));
            const tp = topPts[idx], bp = botPts[idx];
            const wHalf = (maxX - minX) / (foldCount * 1.45);
            // Deep fold valley shadow
            const vg = ctx.createLinearGradient(bp.x - wHalf, 0, bp.x + wHalf, 0);
            vg.addColorStop(0, 'rgba(6,4,14,0)');
            vg.addColorStop(0.46, 'rgba(6,4,14,0.34)');
            vg.addColorStop(0.72, 'rgba(180,170,220,0.10)');
            vg.addColorStop(1, 'rgba(6,4,14,0)');
            ctx.fillStyle = vg;
            ctx.beginPath();
            ctx.moveTo(tp.x - wHalf * 0.55, tp.y);
            ctx.lineTo(tp.x + wHalf * 0.55, tp.y);
            ctx.lineTo(bp.x + wHalf, bp.y + 8);
            ctx.lineTo(bp.x - wHalf, bp.y + 8);
            ctx.closePath();
            ctx.fill();
          }

          // Satin piping accent band near tier bottom edge
          if (hasRibbonBand) {
            const bandUp = 9.5 * (1 - avgLift * 0.5);
            ctx.strokeStyle = 'rgba(14,10,24,0.85)';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            botPts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y - bandUp); else ctx.lineTo(p.x, p.y - bandUp); });
            ctx.stroke();
            ctx.strokeStyle = 'rgba(168,148,205,0.38)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            botPts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y - bandUp - 1.6); else ctx.lineTo(p.x, p.y - bandUp - 1.6); });
            ctx.stroke();
            ctx.beginPath();
            botPts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y - bandUp + 1.6); else ctx.lineTo(p.x, p.y - bandUp + 1.6); });
            ctx.stroke();
          }

          // Soft top darkening right under previous tier / waistband
          const topYMin = topPts[0].y;
          const tdG = ctx.createLinearGradient(0, topYMin, 0, topYMin + 24);
          tdG.addColorStop(0, 'rgba(6,4,14,0.42)');
          tdG.addColorStop(1, 'rgba(6,4,14,0)');
          ctx.fillStyle = tdG;
          ctx.fillRect(minX - 10, topYMin, (maxX - minX) + 20, 24);

          ctx.restore(); // end clip

          // Delicate scalloped black eyelash lace edging along bottom of tier
          drawLaceTrim(
            botPts,
            (isOverskirt ? 7.5 : 8.5) * (0.4 + 0.6 * restFade),
            'rgba(14, 11, 24, 0.88)',
            'rgba(145, 134, 178, 0.45)',
            'rgba(215, 206, 238, 0.34)',
            isOverskirt ? 22 : 26
          );

          // Crisp soft outer side contour (follows smooth curved side edge)
          ctx.strokeStyle = 'rgba(8,6,16,0.48)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          for (let s = 0; s <= sideSteps; s++) {
            const st = s / sideSteps, vv = lerp(vTop, vBot, st);
            const rp = s === 0 ? topPts[topPts.length - 1] : (s === sideSteps ? botPts[botPts.length - 1] : sampleRow(vv, lerp(flareTop, flareBot, st), 0, 1, 0).slice(-1)[0]);
            if (s === 0) ctx.moveTo(rp.x, rp.y); else ctx.lineTo(rp.x, rp.y);
          }
          for (let s = 0; s <= sideSteps; s++) {
            const st = s / sideSteps, vv = lerp(vTop, vBot, st);
            const lp = s === 0 ? topPts[0] : (s === sideSteps ? botPts[0] : sampleRow(vv, lerp(flareTop, flareBot, st), 0, 1, 0)[0]);
            if (s === 0) ctx.moveTo(lp.x, lp.y); else ctx.lineTo(lp.x, lp.y);
          }
          ctx.stroke();
          ctx.restore();

          return botPts;
        };

        // Render bottom -> mid -> overskirt bustle tiers (each tier seamlessly tucks underneath the one above)
        drawTier(0.58, 1.00, -5.0, 2.0, 3.0, 10, 0.0, 10, true, false);
        drawTier(0.32, 0.69, -4.5, 1.5, 2.6, 9, 1.2, 9, true, false);
        const overBot = drawTier(0.00, 0.40, 0.0, 2.0, 1.8, 8, 0.5, 8, false, true);

        // Twin exquisite gothic wine-velvet satin bows pinning the left & right overskirt swags
        if (restFade > 0.15) {
          [0.22, 0.78].forEach(uPos => {
            const idx = Math.round(uPos * (overBot.length - 1));
            const pt = overBot[idx];
            drawFabricBow(ctx, pt.x, pt.y - 4, '#5b142c', '#290713', '#a83358', 0.92, 1.15);
            // Tiny antique silver rose charm at bow center
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.arc(pt.x, pt.y - 4, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
        }
      }

      function drawShorts(env, skirtCfg, cols, avgLift, waistY) {
        const { ctx, H, SKIRT_COLS, liveRows, getBodyParams, patDenim, patTwill, clampN, lerp } = env;
        const bp = getBodyParams();
        const leftC = cols[0], rightC = cols[SKIRT_COLS - 1];
        const cx = liveRows[waistY].cx;
        const isDolphin = skirtCfg.style === 'dolphin';
        const isDenim = skirtCfg.style === 'denim';
        const isGym = skirtCfg.style === 'gym';
        const restFade = clampN(1 - avgLift * 1.15, 0, 1);

        // Compute realistic dual-leg hem points
        const legHemR = rightC.y;
        const legHemL = leftC.y;
        const outerUp = isDolphin ? (bp.isPetite ? 22 : 27) : (isDenim ? (bp.isPetite ? 8 : 10) : 6);
        const outerYR = legHemR - outerUp * restFade;
        const outerYL = legHemL - outerUp * restFade;
        // Center crotch apex stays organically below anatomical crotchY when at rest
        const restCrotchY = bp.crotchY + (isDolphin ? 9 : (isDenim ? 13 : 10));
        const crotchY = lerp(restCrotchY, waistY + 26, avgLift);
        const legLowR = lerp(legHemR + (isDolphin ? 2 : 0), waistY + 32, rightC.lift);
        const legLowL = lerp(legHemL + (isDolphin ? 2 : 0), waistY + 32, leftC.lift);

        // Compute exact outer side points at outerYR / outerYL so sides wrap thighs tightly
        const eOuterR = getEnvelope(clampN(outerYR, waistY, H), rightC.lift, env);
        const eOuterL = getEnvelope(clampN(outerYL, waistY, H), leftC.lift, env);
        const outXR = eOuterR.xR + Math.sin(rightC.lift * Math.PI * 0.72) * 7;
        const outXL = eOuterL.xL - Math.sin(leftC.lift * Math.PI * 0.72) * 7;

        const rLegRowR = liveRows[clampN(Math.round(legLowR), 0, H)];
        const rLegRowL = liveRows[clampN(Math.round(legLowL), 0, H)];
        const midLegXR = lerp(rLegRowR.xR0, outXR, isDolphin ? 0.52 : 0.48);
        const midLegXL = lerp(rLegRowL.xL1, outXL, isDolphin ? 0.52 : 0.48);
        const innerXR = rLegRowR.xR0 + (isDolphin ? 2.5 : 1.2);
        const innerXL = rLegRowL.xL1 - (isDolphin ? 2.5 : 1.2);
        const innerHemYR = lerp(legLowR - (isDolphin ? 5 : 1.5), crotchY + 3, 0.28);
        const innerHemYL = lerp(legLowL - (isDolphin ? 5 : 1.5), crotchY + 3, 0.28);

        const steps = 18;
        const sampleRightSide = t => {
          const yy = lerp(rightC.topY, outerYR, t);
          const e = getEnvelope(clampN(yy, waistY, H), rightC.lift, env);
          return { x: e.xR + Math.sin(rightC.lift * Math.PI * 0.72) * 7 * t, y: yy };
        };
        const sampleLeftSide = t => {
          const yy = lerp(leftC.topY, outerYL, t);
          const e = getEnvelope(clampN(yy, waistY, H), leftC.lift, env);
          return { x: e.xL - Math.sin(leftC.lift * Math.PI * 0.72) * 7 * t, y: yy };
        };

        const traceShortsOutline = () => {
          ctx.beginPath();
          ctx.moveTo(leftC.topX, leftC.topY);
          for (let c = 1; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].topX, cols[c].topY);
          for (let s = 1; s <= steps; s++) {
            const p = sampleRightSide(s / steps);
            ctx.lineTo(p.x, p.y);
          }
          if (isDolphin) {
            // Iconic playful curved dolphin hem: crisp rounded side notch arching smoothly down over thigh front
            ctx.bezierCurveTo(
              outXR - 1.5, lerp(outerYR, legLowR, 0.56),
              lerp(outXR, midLegXR, 0.58), legLowR + 2.5,
              midLegXR, legLowR + 1.5
            );
            ctx.bezierCurveTo(
              lerp(midLegXR, innerXR, 0.62), legLowR - 0.5,
              innerXR + 4, innerHemYR + 2,
              cx + 2.2, crotchY
            );
            ctx.quadraticCurveTo(cx, crotchY - 2.2 * restFade, cx - 2.2, crotchY);
            ctx.bezierCurveTo(
              innerXL - 4, innerHemYL + 2,
              lerp(midLegXL, innerXL, 0.62), legLowL - 0.5,
              midLegXL, legLowL + 1.5
            );
            ctx.bezierCurveTo(
              lerp(outXL, midLegXL, 0.58), legLowL + 2.5,
              outXL + 1.5, lerp(outerYL, legLowL, 0.56),
              outXL, outerYL
            );
          } else {
            // Clean slightly-angled modern shorts legs with smooth natural inseam curve
            ctx.quadraticCurveTo(lerp(outXR, midLegXR, 0.52), lerp(outerYR, legLowR, 0.78), midLegXR, legLowR);
            ctx.quadraticCurveTo(lerp(midLegXR, innerXR, 0.65), legLowR - 0.5, innerXR, innerHemYR);
            ctx.quadraticCurveTo(lerp(innerXR, cx + 2, 0.55), lerp(innerHemYR, crotchY, 0.7), cx + 2, crotchY);
            ctx.quadraticCurveTo(cx, crotchY - 2.0 * restFade, cx - 2, crotchY);
            ctx.quadraticCurveTo(lerp(innerXL, cx - 2, 0.55), lerp(innerHemYL, crotchY, 0.7), innerXL, innerHemYL);
            ctx.quadraticCurveTo(lerp(midLegXL, innerXL, 0.65), legLowL - 0.5, midLegXL, legLowL);
            ctx.quadraticCurveTo(lerp(outXL, midLegXL, 0.52), lerp(outerYL, legLowL, 0.78), outXL, outerYL);
          }
          for (let s = steps - 1; s >= 0; s--) {
            const p = sampleLeftSide(s / steps);
            ctx.lineTo(p.x, p.y);
          }
          ctx.closePath();
        };

        // 0a. Soft silhouette-conforming contact shadow cast onto bare thigh skin directly under shorts hem
        ctx.save();
        env.traceBodySilhouette(ctx);
        ctx.clip();
        ctx.translate(0, 4.0);
        traceShortsOutline();
        ctx.fillStyle = 'rgba(28,14,34,0.22)';
        ctx.filter = 'blur(3.2px)';
        ctx.fill();
        ctx.restore();

        // 0b. Back-hem interior lining peeking cleanly behind each leg tube (adds authentic 3D depth)
        if (restFade > 0.2) {
          ctx.save();
          ctx.globalAlpha = restFade;
          const drawBackCuff = isR => {
            const ox = isR ? outXR : outXL, oy = isR ? outerYR : outerYL;
            const mx = isR ? midLegXR : midLegXL, ly = isR ? legLowR : legLowL;
            const ix = isR ? innerXR : innerXL, iy = isR ? innerHemYR : innerHemYL;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.bezierCurveTo(
              lerp(ox, mx, 0.45), ly + 3.8,
              lerp(mx, ix, 0.55), ly + 3.8,
              ix, iy + 3.5
            );
            ctx.lineTo(cx + (isR ? 1.5 : -1.5), crotchY + 2.5);
            ctx.lineTo(cx + (isR ? 1.5 : -1.5), crotchY - 4);
            ctx.lineTo(ox, oy - 6);
            ctx.closePath();
            ctx.fillStyle = skirtCfg.inner;
            ctx.fill();
          };
          drawBackCuff(false);
          drawBackCuff(true);
          ctx.restore();
        }

        ctx.save();
        traceShortsOutline();
        const wSpan = getEnvelope(bp.hipY, avgLift, env);
        const pg = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
        pg.addColorStop(0, skirtCfg.dark);
        pg.addColorStop(0.17, skirtCfg.mid);
        pg.addColorStop(0.45, skirtCfg.light);
        pg.addColorStop(0.55, skirtCfg.light);
        pg.addColorStop(0.83, skirtCfg.mid);
        pg.addColorStop(1, skirtCfg.dark);
        ctx.fillStyle = pg;
        ctx.fill();

        // Details clipped inside shorts
        ctx.save();
        ctx.clip();

        // Subtle fabric weave texture
        if (patDenim && isDenim) {
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = patDenim;
          ctx.fillRect(wSpan.xL - 10, waistY - 10, (wSpan.xR - wSpan.xL) + 20, 260);
          ctx.globalAlpha = 1;
        } else if (patTwill) {
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = patTwill;
          ctx.fillRect(wSpan.xL - 10, waistY - 10, (wSpan.xR - wSpan.xL) + 20, 260);
          ctx.globalAlpha = 1;
        }

        // Soft 3D thigh volume shading (two gentle cylindrical highlights on left & right leg fronts + central dip shadow)
        const legShade = (isR) => {
          const lx = isR ? midLegXR : midLegXL;
          const ly = lerp(bp.hipY, isR ? legLowR : legLowL, 0.45);
          const lg = ctx.createRadialGradient(lx, ly - 10, 4, lx, ly, 58);
          lg.addColorStop(0, 'rgba(255,255,255,0.14)');
          lg.addColorStop(0.65, 'rgba(255,255,255,0.03)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lx, ly, 58, 0, Math.PI * 2); ctx.fill();
        };
        legShade(false);
        legShade(true);

        // Soft center fly/crotch drape valley + gentle tension folds
        const valleyG = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
        valleyG.addColorStop(0, 'rgba(0,0,0,0)');
        valleyG.addColorStop(0.5, 'rgba(6,10,24,0.26)');
        valleyG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = valleyG;
        ctx.fillRect(cx - 18, waistY + 14, 36, crotchY - waistY);

        // Center rise stitch seam (subtle & realistic)
        ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx, waistY + 13);
        ctx.lineTo(cx, crotchY);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx + 1.3, waistY + 13);
        ctx.lineTo(cx + 1.3, crotchY - 2);
        ctx.stroke();

        // Natural soft diagonal fabric creases radiating from crotch & hip curve
        if (restFade > 0.15) {
          ctx.save();
          ctx.globalAlpha = restFade * 0.78;
          ctx.strokeStyle = 'rgba(8,12,28,0.18)';
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          ctx.filter = 'blur(0.7px)';
          [
            [-1, 0.24, 18, 22], [-1, 0.42, 26, 12],
            [1, 0.24, 18, 22], [1, 0.42, 26, 12],
          ].forEach(([dir, frac, lenX, lenY]) => {
            const sy = lerp(crotchY - 8, bp.hipY, frac);
            ctx.beginPath();
            ctx.moveTo(cx + dir * 4, sy);
            ctx.quadraticCurveTo(cx + dir * (4 + lenX * 0.55), sy - lenY * 0.35, cx + dir * (4 + lenX), sy - lenY);
            ctx.stroke();
          });
          ctx.filter = 'none';
          // Soft elastic-waist gathering vertical pleats below waistband (for dolphin & gym)
          if (isDolphin || isGym) {
            for (let dx = -44; dx <= 44; dx += 11) {
              if (Math.abs(dx) < 6) continue;
              ctx.strokeStyle = 'rgba(6,10,26,0.20)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(cx + dx, waistY + 12);
              ctx.quadraticCurveTo(cx + dx * 1.08, waistY + 26, cx + dx * 1.15, waistY + 38);
              ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,0.08)';
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(cx + dx + 2, waistY + 13);
              ctx.quadraticCurveTo(cx + dx * 1.08 + 2, waistY + 25, cx + dx * 1.15 + 2, waistY + 35);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        if (isDolphin) {
          // Signature curved white dolphin piping: seamlessly follows outer contour into side slit and wraps both hems
          const traceDolphinPiping = () => {
            ctx.beginPath();
            // Left piping
            for (let s = 0; s <= steps; s++) {
              const t = s / steps;
              const p = sampleLeftSide(t);
              const inset = lerp(3.2, 1.8, t);
              if (s === 0) ctx.moveTo(p.x + inset, Math.max(waistY + 11, p.y));
              else ctx.lineTo(p.x + inset, p.y);
            }
            ctx.bezierCurveTo(
              outXL + 3.0, lerp(outerYL, legLowL, 0.56),
              lerp(outXL, midLegXL, 0.58), legLowL + 0.6,
              midLegXL, legLowL - 0.3
            );
            ctx.bezierCurveTo(
              lerp(midLegXL, innerXL, 0.62), legLowL - 2.0,
              innerXL - 3, innerHemYL + 0.5,
              cx - 2.2, crotchY - 1.5
            );
            // Right piping
            for (let s = 0; s <= steps; s++) {
              const t = s / steps;
              const p = sampleRightSide(t);
              const inset = lerp(3.2, 1.8, t);
              if (s === 0) ctx.moveTo(p.x - inset, Math.max(waistY + 11, p.y));
              else ctx.lineTo(p.x - inset, p.y);
            }
            ctx.bezierCurveTo(
              outXR - 3.0, lerp(outerYR, legLowR, 0.56),
              lerp(outXR, midLegXR, 0.58), legLowR + 0.6,
              midLegXR, legLowR - 0.3
            );
            ctx.bezierCurveTo(
              lerp(midLegXR, innerXR, 0.62), legLowR - 2.0,
              innerXR + 3, innerHemYR + 0.5,
              cx + 2.2, crotchY - 1.5
            );
          };
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          traceDolphinPiping();
          ctx.strokeStyle = 'rgba(10,16,34,0.45)';
          ctx.lineWidth = 4.5;
          ctx.stroke();
          const pipeG = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
          pipeG.addColorStop(0, '#cfd8e8');
          pipeG.addColorStop(0.18, '#f4f7fc');
          pipeG.addColorStop(0.5, '#ffffff');
          pipeG.addColorStop(0.82, '#f4f7fc');
          pipeG.addColorStop(1, '#cfd8e8');
          traceDolphinPiping();
          ctx.strokeStyle = pipeG;
          ctx.lineWidth = 2.7;
          ctx.stroke();
          traceDolphinPiping();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        } else if (isGym) {
          // Twin white athletic side stripes seamlessly following the 3D hip-to-thigh silhouette curve
          const traceGymStripe = (isR, inset) => {
            ctx.beginPath();
            for (let s = 0; s <= steps; s++) {
              const t = s / steps;
              const p = isR ? sampleRightSide(t) : sampleLeftSide(t);
              const px = p.x + (isR ? -inset : inset);
              const py = Math.max(waistY + 11, p.y);
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
          };
          const stripeG = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
          stripeG.addColorStop(0, '#c8d6ee');
          stripeG.addColorStop(0.14, '#eef4ff');
          stripeG.addColorStop(0.5, '#ffffff');
          stripeG.addColorStop(0.86, '#eef4ff');
          stripeG.addColorStop(1, '#c8d6ee');
          [4.2, 10.0].forEach(inset => {
            [false, true].forEach(isR => {
              traceGymStripe(isR, inset);
              ctx.strokeStyle = 'rgba(10,18,48,0.34)';
              ctx.lineWidth = 4.0;
              ctx.stroke();
              traceGymStripe(isR, inset);
              ctx.strokeStyle = stripeG;
              ctx.lineWidth = 2.6;
              ctx.stroke();
            });
          });
          // Crisp double-needle athletic hem stitch lines along both leg openings
          if (restFade > 0.2) {
            ctx.save();
            ctx.globalAlpha = restFade * 0.55;
            ctx.strokeStyle = 'rgba(220,234,255,0.55)';
            ctx.lineWidth = 0.85;
            ctx.setLineDash([2.4, 1.8]);
            [3.5, 6.2].forEach(up => {
              ctx.beginPath();
              ctx.moveTo(outXR - 2, outerYR - up);
              ctx.quadraticCurveTo(lerp(outXR, midLegXR, 0.52), lerp(outerYR, legLowR, 0.78) - up, midLegXR, legLowR - up);
              ctx.quadraticCurveTo(lerp(midLegXR, innerXR, 0.65), legLowR - up - 0.5, innerXR, innerHemYR - up);
              ctx.moveTo(outXL + 2, outerYL - up);
              ctx.quadraticCurveTo(lerp(outXL, midLegXL, 0.52), lerp(outerYL, legLowL, 0.78) - up, midLegXL, legLowL - up);
              ctx.quadraticCurveTo(lerp(midLegXL, innerXL, 0.65), legLowL - up - 0.5, innerXL, innerHemYL - up);
              ctx.stroke();
            });
            ctx.setLineDash([]);
            // Minimalist school sports chevron emblem on lower right leg
            const ex = midLegXR + 14, ey = legLowR - 14;
            ctx.strokeStyle = 'rgba(255,255,255,0.88)';
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - 4, ey - 2); ctx.lineTo(ex, ey + 2); ctx.lineTo(ex + 4, ey - 2);
            ctx.moveTo(ex - 4, ey - 5.5); ctx.lineTo(ex, ey - 1.5); ctx.lineTo(ex + 4, ey - 5.5);
            ctx.stroke();
            ctx.restore();
          }
        } else if (isDenim) {
          // Authentic Japanese vintage stone-wash denim detailing
          const washAlpha = 0.32 * restFade;
          // 1. Soft stone-wash thigh fades
          [midLegXL, midLegXR].forEach(wx => {
            const wy = lerp(bp.hipY - 4, legLowR - 14, 0.52);
            const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, 46);
            wg.addColorStop(0, 'rgba(232,244,255,' + washAlpha.toFixed(3) + ')');
            wg.addColorStop(0.6, 'rgba(210,232,250,' + (washAlpha * 0.4).toFixed(3) + ')');
            wg.addColorStop(1, 'rgba(210,232,250,0)');
            ctx.fillStyle = wg;
            ctx.beginPath(); ctx.ellipse(wx, wy, 36, 48, 0, 0, Math.PI * 2); ctx.fill();
          });

          // 2. Sculpted zipper fly placket + classic golden-ochre double topstitching
          const flyBot = lerp(waistY + 26, Math.min(crotchY - 12, bp.hipY + 16), restFade);
          const flyW = 12;
          // Subtle raised fly edge shadow
          ctx.strokeStyle = 'rgba(22,42,74,0.34)'; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx + flyW, waistY + 12);
          ctx.lineTo(cx + flyW, flyBot - 10);
          ctx.quadraticCurveTo(cx + flyW, flyBot, cx, flyBot + 2);
          ctx.stroke();
          // Golden-ochre fly J-stitch (double dashed line)
          ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 1.15; ctx.setLineDash([3.2, 2.0]);
          [flyW - 1.5, flyW - 4.2].forEach(fw => {
            ctx.beginPath();
            ctx.moveTo(cx + fw, waistY + 12);
            ctx.lineTo(cx + fw, flyBot - 9);
            ctx.quadraticCurveTo(cx + fw, flyBot - 1, cx + 1, flyBot + 1);
            ctx.stroke();
          });
          ctx.setLineDash([]);
          // Bartack reinforcement at fly base
          ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(cx - 2, flyBot + 1); ctx.lineTo(cx + 6, flyBot + 1); ctx.stroke();

          // 3. Curved front western pockets + coin pocket on right + double ochre stitching + copper rivets
          const pckSpanY = lerp(waistY + 22, waistY + (bp.isPetite ? 48 : 56), restFade);
          const drawPocket = (isR) => {
            const dir = isR ? 1 : -1;
            const sideT = clampN((pckSpanY - waistY) / Math.max(1, outerYR - waistY), 0, 1);
            const sideP = isR ? sampleRightSide(sideT) : sampleLeftSide(sideT);
            const topEdgeX = isR ? rightC.topX - (bp.isPetite ? 32 : 38) : leftC.topX + (bp.isPetite ? 32 : 38);
            const ctrlX = isR ? lerp(sideP.x, topEdgeX, 0.45) : lerp(sideP.x, topEdgeX, 0.45);
            const ctrlY = pckSpanY - 3;

            // Deep pocket opening lip shadow
            ctx.strokeStyle = 'rgba(20,38,68,0.52)'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sideP.x - dir * 1.5, pckSpanY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, topEdgeX, waistY + 11);
            ctx.stroke();

            // Subtle pocket lining edge peek
            ctx.strokeStyle = 'rgba(218,234,250,0.55)'; ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(sideP.x - dir * 2, pckSpanY - 1.5);
            ctx.quadraticCurveTo(ctrlX, ctrlY - 1.5, topEdgeX - dir * 1.5, waistY + 11);
            ctx.stroke();

            // Double ochre denim stitch along pocket rim
            ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 1.05; ctx.setLineDash([2.8, 1.8]);
            [2.6, 5.2].forEach(off => {
              ctx.beginPath();
              ctx.moveTo(sideP.x - dir * 1.5, pckSpanY + off);
              ctx.quadraticCurveTo(ctrlX, ctrlY + off, topEdgeX - dir * (off * 0.75), waistY + 12);
              ctx.stroke();
            });
            ctx.setLineDash([]);

            // Miniature coin pocket tucked inside right pocket
            if (isR && restFade > 0.35) {
              const cL = topEdgeX + 6, cR = sideP.x - 10, cTop = waistY + 19, cBot = waistY + 34;
              ctx.strokeStyle = 'rgba(20,38,68,0.42)'; ctx.lineWidth = 1.3;
              ctx.beginPath(); ctx.moveTo(cL, cTop); ctx.lineTo(cR, cTop + 2); ctx.stroke();
              ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 0.95; ctx.setLineDash([2.2, 1.6]);
              ctx.beginPath(); ctx.moveTo(cL, cTop + 2.5); ctx.lineTo(cR, cTop + 4.5); ctx.moveTo(cL + 1, cTop + 2.5); ctx.lineTo(cL + 3, cBot); ctx.stroke();
              ctx.setLineDash([]);
            }

            // Shaded metallic copper rivets with crisp specular glint
            const drawRivet = (rx, ry) => {
              ctx.fillStyle = 'rgba(18,32,56,0.45)';
              ctx.beginPath(); ctx.arc(rx, ry + 0.8, 2.5, 0, Math.PI * 2); ctx.fill();
              const rg = ctx.createRadialGradient(rx - 0.7, ry - 0.7, 0.3, rx, ry, 2.5);
              rg.addColorStop(0, '#fde68a'); rg.addColorStop(0.55, '#c27834'); rg.addColorStop(1, '#783f12');
              ctx.fillStyle = rg;
              ctx.beginPath(); ctx.arc(rx, ry, 2.3, 0, Math.PI * 2); ctx.fill();
            };
            drawRivet(topEdgeX - dir * 2, waistY + 15.5);
            drawRivet(sideP.x - dir * 5.5, pckSpanY - 2);
          };
          drawPocket(false);
          drawPocket(true);

          // 4. Organic soft-blurred curved denim whiskers
          if (restFade > 0.25) {
            ctx.save();
            ctx.globalAlpha = restFade;
            ctx.lineCap = 'round';
            ctx.filter = 'blur(1.1px)';
            [
              { frac: 0.05, span: 28, bend: 3.5, op: 0.24 },
              { frac: 0.48, span: 38, bend: 6.0, op: 0.28 },
              { frac: 0.88, span: 30, bend: 4.5, op: 0.20 },
            ].forEach(w => {
              const wy = lerp(bp.hipY - 8, crotchY - 12, w.frac);
              [-1, 1].forEach(dir => {
                ctx.strokeStyle = 'rgba(240,248,255,' + w.op + ')'; ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(cx + dir * 14, wy);
                ctx.quadraticCurveTo(cx + dir * (14 + w.span * 0.55), wy - w.bend, cx + dir * (14 + w.span), wy - w.bend * 0.25);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(26,50,84,' + (w.op * 0.45).toFixed(3) + ')'; ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(cx + dir * 14, wy + 2.0);
                ctx.quadraticCurveTo(cx + dir * (14 + w.span * 0.55), wy - w.bend + 2.0, cx + dir * (14 + w.span), wy - w.bend * 0.25 + 2.0);
                ctx.stroke();
              });
            });
            ctx.filter = 'none';
            ctx.restore();
          }

          // 5. Subtle frayed cotton edge white band right along the cut hem inside clip
          if (restFade > 0.25) {
            ctx.strokeStyle = 'rgba(232,242,252,0.52)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(outXR, outerYR - 1);
            ctx.quadraticCurveTo(lerp(outXR, midLegXR, 0.52), lerp(outerYR, legLowR, 0.78) - 1, midLegXR, legLowR - 1);
            ctx.quadraticCurveTo(lerp(midLegXR, innerXR, 0.65), legLowR - 1.5, innerXR, innerHemYR - 1);
            ctx.moveTo(outXL, outerYL - 1);
            ctx.quadraticCurveTo(lerp(outXL, midLegXL, 0.52), lerp(outerYL, legLowL, 0.78) - 1, midLegXL, legLowL - 1);
            ctx.quadraticCurveTo(lerp(midLegXL, innerXL, 0.65), legLowL - 1.5, innerXL, innerHemYL - 1);
            ctx.stroke();
          }
        }
        ctx.restore();

        ctx.strokeStyle = isDenim ? 'rgba(30,54,86,0.42)' : 'rgba(15,23,42,0.34)'; ctx.lineWidth = 1.15; ctx.stroke();

        // Frayed raw hem cotton threads strictly following the exact curved left & right denim leg hems!
        if (isDenim && restFade > 0.25) {
          ctx.save();
          ctx.globalAlpha = restFade;
          const qPt = (p0, p1, p2, t) => {
            const mt = 1 - t;
            return {
              x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
              y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
            };
          };
          const drawFrayCurve = (p0, p1, p2, count, seedOff) => {
            for (let i = 0; i <= count; i++) {
              const t = i / count;
              const pt = qPt(p0, p1, p2, t);
              const h1 = Math.sin((i + seedOff) * 12.7) * 0.5 + 0.5;
              const h2 = Math.cos((i + seedOff) * 7.3);
              const len = 3.2 + h1 * 5.2;
              const drift = h2 * 1.8;
              ctx.strokeStyle = (i % 3 === 0) ? 'rgba(165,198,230,0.82)' : 'rgba(241,246,252,0.92)';
              ctx.lineWidth = (i % 2 === 0) ? 1.15 : 0.85;
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y - 0.5);
              ctx.quadraticCurveTo(pt.x + drift * 0.5, pt.y + len * 0.55, pt.x + drift, pt.y + len);
              ctx.stroke();
            }
          };
          // Right leg outer -> mid -> inner
          drawFrayCurve(
            { x: outXR, y: outerYR },
            { x: lerp(outXR, midLegXR, 0.52), y: lerp(outerYR, legLowR, 0.78) },
            { x: midLegXR, y: legLowR },
            16, 1
          );
          drawFrayCurve(
            { x: midLegXR, y: legLowR },
            { x: lerp(midLegXR, innerXR, 0.65), y: legLowR - 0.5 },
            { x: innerXR, y: innerHemYR },
            14, 21
          );
          // Left leg outer -> mid -> inner
          drawFrayCurve(
            { x: outXL, y: outerYL },
            { x: lerp(outXL, midLegXL, 0.52), y: lerp(outerYL, legLowL, 0.78) },
            { x: midLegXL, y: legLowL },
            16, 43
          );
          drawFrayCurve(
            { x: midLegXL, y: legLowL },
            { x: lerp(midLegXL, innerXL, 0.65), y: legLowL - 0.5 },
            { x: innerXL, y: innerHemYL },
            14, 67
          );
          ctx.restore();
        }
        ctx.restore();
      }

      function drawBottom(env) {
        const { ctx, W, H, SKIRT_COLS, cfg, liveRows, traceBodySilhouette, clampN, lerp } = env;
        drawShirt(env);
        const skirtCfg = getCfg(cfg);
        if (skirtCfg.kind === 'none') return;

        const { cols, avgLift, waistY } = getMesh(env);
        const cx = liveRows[waistY].cx;

        // Soft ambient shadow cast onto legs (skirts cast wider flare shadow; shorts cast tight hem shadow)
        if (skirtCfg.kind !== 'shorts') {
          ctx.save(); traceBodySilhouette(ctx); ctx.clip();
          ctx.beginPath(); ctx.moveTo(cols[0].topX - 30, cols[0].topY);
          for (let c = 0; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].x, cols[c].y + 10 + (1 - cols[c].lift) * 4);
          ctx.lineTo(cols[SKIRT_COLS - 1].topX + 30, cols[SKIRT_COLS - 1].topY); ctx.closePath();
          ctx.fillStyle = 'rgba(20,12,34,0.20)'; ctx.filter = 'blur(5.0px)'; ctx.fill();
          ctx.restore();
        }

        // Inner skirt lining when lifted (only for skirts; shorts render their own tailored cuffs)
        if (avgLift > 0.08 && skirtCfg.kind !== 'shorts') {
          ctx.save(); ctx.beginPath(); ctx.moveTo(cols[0].x, cols[0].y);
          for (let c = 1; c < SKIRT_COLS; c++) {
            const p0 = cols[c - 1], p1 = cols[c];
            ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, p1.x, p1.y);
          }
          for (let c = SKIRT_COLS - 1; c >= 0; c--) {
            const cl = cols[c];
            ctx.lineTo(cl.x, cl.y + (3.5 + Math.sin(c * 1.6) * 2.2) * cl.lift);
          }
          ctx.closePath(); ctx.fillStyle = skirtCfg.inner; ctx.fill(); ctx.restore();
        }

        if (skirtCfg.kind === 'shorts') {
          drawShorts(env, skirtCfg, cols, avgLift, waistY);
        } else if (skirtCfg.kind === 'goth_maxi') {
          drawGothMaxi(env, skirtCfg, cols, avgLift, waistY);
        } else if (skirtCfg.kind === 'acad_maxi') {
          drawAcadMaxi(env, skirtCfg, cols, avgLift, waistY);
        } else if (skirtCfg.kind === 'pencil') {
          const bp = env.getBodyParams();
          const leftC = cols[0], rightC = cols[SKIRT_COLS - 1], steps = 20;
          const restFade = clampN(1 - avgLift * 1.1, 0, 1);
          const midCol = cols[Math.floor(SKIRT_COLS * 0.5)];
          const isCream = skirtCfg.style === 'belted_cream';
          const isPunk = skirtCfg.style === 'punk_leather';
          const isOL = !isCream && !isPunk;

          // Build hem curve with real anatomical slit cutout (reveals real skin/stocking underneath!)
          const slitColIdx = isPunk ? Math.floor(SKIRT_COLS * 0.72) : (isCream ? Math.floor(SKIRT_COLS * 0.66) : Math.floor(SKIRT_COLS * 0.75));
          const slitDepth = (isPunk ? 24 : (isCream ? 13 : 22)) * restFade;

          const tracePencilPath = () => {
            ctx.beginPath();
            ctx.moveTo(leftC.topX, leftC.topY);
            for (let c = 1; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].topX, cols[c].topY);
            for (let s = 1; s <= steps; s++) {
              const t = s / steps, yy = lerp(rightC.topY, rightC.y, t);
              const e = getEnvelope(clampN(yy, waistY, H), rightC.lift, env);
              ctx.lineTo(e.xR + Math.sin(rightC.lift * Math.PI * 0.72) * 14 * t, yy);
            }
            // Hem from right to left with authentic narrow V-slit cutout
            for (let c = SKIRT_COLS - 1; c >= 0; c--) {
              const cl = cols[c];
              if (c === slitColIdx && slitDepth > 2) {
                const prev = cols[Math.min(SKIRT_COLS - 1, c + 1)];
                const next = cols[Math.max(0, c - 1)];
                const wL = lerp(cl.x, next.x, isPunk ? 0.42 : 0.28);
                const wR = lerp(cl.x, prev.x, isPunk ? 0.42 : 0.28);
                ctx.lineTo(wR, cl.y);
                ctx.lineTo(cl.x, cl.y - slitDepth);
                ctx.lineTo(wL, cl.y);
              } else {
                ctx.lineTo(cl.x, cl.y);
              }
            }
            for (let s = steps - 1; s >= 0; s--) {
              const t = s / steps, yy = lerp(leftC.topY, leftC.y, t);
              const e = getEnvelope(clampN(yy, waistY, H), leftC.lift, env);
              ctx.lineTo(e.xL - Math.sin(leftC.lift * Math.PI * 0.72) * 14 * t, yy);
            }
            ctx.closePath();
          };

          ctx.save();
          tracePencilPath();
          const wSpan = getEnvelope(bp.hipY, avgLift, env);
          const pg = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
          pg.addColorStop(0, skirtCfg.dark);
          pg.addColorStop(0.16, skirtCfg.mid);
          pg.addColorStop(0.46, skirtCfg.light);
          pg.addColorStop(0.56, skirtCfg.light);
          pg.addColorStop(0.84, skirtCfg.mid);
          pg.addColorStop(1, skirtCfg.dark);
          ctx.fillStyle = pg;
          ctx.fill();

          ctx.save();
          ctx.clip();

          // Subtle fine suiting twill texture (non-leather skirts)
          if (!isPunk && env.patTwill) {
            ctx.globalAlpha = isCream ? 0.55 : 0.65;
            ctx.fillStyle = env.patTwill;
            ctx.fillRect(wSpan.xL - 10, waistY - 10, (wSpan.xR - wSpan.xL) + 20, 320);
            ctx.globalAlpha = 1;
          }

          // Tailored left/right waist darts sculpting the high waist into curvy hips
          if (restFade > 0.15) {
            const dartLen = (bp.hipY - waistY) * 0.56 * restFade;
            ctx.strokeStyle = isCream ? 'rgba(130,108,82,0.28)' : 'rgba(6,8,18,0.34)';
            ctx.lineWidth = 1.05;
            [-1, 1].forEach(dir => {
              const dxTop = dir * (bp.isPetite ? 24 : 29);
              ctx.beginPath();
              ctx.moveTo(cx + dxTop, waistY + 12);
              ctx.quadraticCurveTo(cx + dxTop * 1.12, waistY + 12 + dartLen * 0.55, cx + dxTop * 1.18, waistY + 12 + dartLen);
              ctx.stroke();
            });
            // Subtle body-hugging horizontal tension folds across curved hips
            ctx.save();
            ctx.globalAlpha = restFade;
            ctx.filter = 'blur(1.0px)';
            [0.42, 0.56, 0.72].forEach((fr, fi) => {
              const fy = lerp(waistY + 20, midCol.y - 12, fr);
              const fSpan = (wSpan.xR - wSpan.xL) * (fi === 1 ? 0.34 : 0.25);
              ctx.strokeStyle = isCream ? 'rgba(128,104,76,0.16)' : 'rgba(6,8,18,0.22)';
              ctx.lineWidth = fi === 1 ? 2.1 : 1.5;
              ctx.beginPath();
              ctx.moveTo(cx - fSpan, fy - 2);
              ctx.quadraticCurveTo(cx, fy + 3.5, cx + fSpan, fy - 2);
              ctx.stroke();
              ctx.strokeStyle = isCream ? 'rgba(255,252,245,0.35)' : 'rgba(255,255,255,0.08)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(cx - fSpan * 0.9, fy - 4);
              ctx.quadraticCurveTo(cx, fy + 1.5, cx + fSpan * 0.9, fy - 4);
              ctx.stroke();
            });
            ctx.filter = 'none';
            ctx.restore();
          }

          if (avgLift > 0.08) {
            for (let f = 0.30; f <= 0.80; f += 0.25) {
              ctx.beginPath();
              for (let c = 0; c < SKIRT_COLS; c++) {
                const cl = cols[c], fx = lerp(cl.topX, cl.x, f), fy = lerp(cl.topY, cl.y, f);
                if (c === 0) ctx.moveTo(fx - 14, fy); else ctx.lineTo(fx, fy);
              }
              ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2.0 * avgLift; ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.0; ctx.stroke();
            }
          }

          if (isCream) {
            // Chic tailored cream wrap-front pencil skirt with double-breasted tortoiseshell buttons & delicate stitching
            const slitCol = cols[slitColIdx];
            const wrapX = slitCol.x;
            // Subtle overlap edge shadow running vertically down to the wrap notch
            const ovG = ctx.createLinearGradient(wrapX - 2, 0, wrapX + 10, 0);
            ovG.addColorStop(0, 'rgba(115,92,66,0.28)');
            ovG.addColorStop(0.45, 'rgba(115,92,66,0.08)');
            ovG.addColorStop(1, 'rgba(115,92,66,0)');
            ctx.fillStyle = ovG;
            ctx.fillRect(wrapX - 1, waistY + 12, 12, midCol.y - waistY);

            ctx.strokeStyle = 'rgba(130,104,76,0.44)'; ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(lerp(cx + 12, wrapX, 0.72), waistY + 12);
            ctx.quadraticCurveTo(wrapX + 1, lerp(waistY + 12, slitCol.y, 0.5), wrapX, slitCol.y - slitDepth);
            ctx.stroke();

            // Delicate topstitching along hem
            ctx.strokeStyle = 'rgba(148,122,92,0.42)'; ctx.lineWidth = 0.85; ctx.setLineDash([2.8, 2.0]);
            ctx.beginPath();
            for (let c = 0; c < SKIRT_COLS; c++) {
              const cl = cols[c];
              if (c === 0) ctx.moveTo(cl.x, cl.y - 5.5); else ctx.lineTo(cl.x, cl.y - 5.5);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // 6 lustrous sculpted amber-tortoiseshell buttons positioned cleanly inside wrap panel
            const btnSpread = bp.isPetite ? 15 : 18.5;
            [0.22, 0.48, 0.74].forEach(frac => {
              const by = lerp(waistY + 18, midCol.y - 16, frac);
              [-btnSpread, btnSpread].forEach(dx => {
                const bx = cx + dx;
                ctx.fillStyle = 'rgba(92,68,42,0.32)';
                ctx.beginPath(); ctx.arc(bx + 0.6, by + 1.2, 4.4, 0, Math.PI * 2); ctx.fill();
                const bg = ctx.createRadialGradient(bx - 1.4, by - 1.4, 0.5, bx, by, 4.4);
                bg.addColorStop(0, '#c89254');
                bg.addColorStop(0.55, '#6e4522');
                bg.addColorStop(1, '#3d220d');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#d9c5a8'; ctx.lineWidth = 0.8; ctx.stroke();
                ctx.strokeStyle = 'rgba(250,235,210,0.45)'; ctx.lineWidth = 0.6;
                ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = '#f5e6cf'; ctx.lineWidth = 0.7;
                ctx.beginPath();
                ctx.moveTo(bx - 1.0, by - 1.0); ctx.lineTo(bx + 1.0, by + 1.0);
                ctx.moveTo(bx + 1.0, by - 1.0); ctx.lineTo(bx - 1.0, by + 1.0);
                ctx.stroke();
              });
            });
          } else if (isPunk) {
            // 1. Supple glossy-matte faux leather sculpted highlight bands + princess panel seams
            const sheen1 = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
            sheen1.addColorStop(0.18, 'rgba(255,255,255,0)');
            sheen1.addColorStop(0.32, 'rgba(226,232,250,0.16)');
            sheen1.addColorStop(0.40, 'rgba(255,255,255,0.26)');
            sheen1.addColorStop(0.49, 'rgba(226,232,250,0.06)');
            sheen1.addColorStop(0.68, 'rgba(255,255,255,0)');
            sheen1.addColorStop(0.78, 'rgba(220,226,245,0.11)');
            sheen1.addColorStop(0.88, 'rgba(255,255,255,0)');
            ctx.fillStyle = sheen1;
            ctx.fillRect(wSpan.xL - 6, waistY, (wSpan.xR - wSpan.xL) + 12, 230);

            // Tailored leather panel stitch lines (center + left/right seams)
            ctx.strokeStyle = 'rgba(113,113,122,0.44)'; ctx.lineWidth = 0.85; ctx.setLineDash([2.6, 1.8]);
            ctx.beginPath();
            ctx.moveTo(cx, waistY + 12); ctx.lineTo(cx, midCol.y - 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // 2. Ruched drawstring channel directly above the right-front slit!
            const slitCol = cols[slitColIdx];
            const ruchTopY = waistY + 18;
            const ruchBotY = slitCol.y - slitDepth;
            if (restFade > 0.2 && ruchBotY > ruchTopY + 16) {
              ctx.save();
              ctx.globalAlpha = restFade;
              // Vertical stitched casing
              ctx.strokeStyle = 'rgba(0,0,0,0.52)'; ctx.lineWidth = 5.5;
              ctx.beginPath(); ctx.moveTo(slitCol.x, ruchTopY); ctx.lineTo(slitCol.x, ruchBotY); ctx.stroke();
              ctx.strokeStyle = 'rgba(161,161,170,0.42)'; ctx.lineWidth = 0.8; ctx.setLineDash([2.2, 1.6]);
              [-2.8, 2.8].forEach(dx => {
                ctx.beginPath(); ctx.moveTo(slitCol.x + dx, ruchTopY); ctx.lineTo(slitCol.x + dx, ruchBotY); ctx.stroke();
              });
              ctx.setLineDash([]);
              // Radiating diagonal gathering ruching creases pulled into the drawstring channel
              for (let k = 0; k < 5; k++) {
                const ry = lerp(ruchTopY + 10, ruchBotY - 4, k / 4.2);
                ctx.strokeStyle = 'rgba(0,0,0,0.46)'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(slitCol.x - 16, ry + 5); ctx.quadraticCurveTo(slitCol.x - 6, ry + 1, slitCol.x - 2, ry);
                ctx.moveTo(slitCol.x + 15, ry + 4); ctx.quadraticCurveTo(slitCol.x + 6, ry + 1, slitCol.x + 2, ry);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(228,228,236,0.16)'; ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(slitCol.x - 15, ry + 3.2); ctx.quadraticCurveTo(slitCol.x - 6, ry - 0.5, slitCol.x - 2, ry - 1.5);
                ctx.moveTo(slitCol.x + 14, ry + 2.2); ctx.quadraticCurveTo(slitCol.x + 6, ry - 0.5, slitCol.x + 2, ry - 1.5);
                ctx.stroke();
              }
              ctx.restore();
            }

            // 3. Sculpted 3D moto flap cargo pocket on left hip with metallic zipper & silver snap stud
            if (restFade > 0.25) {
              const pckW = bp.isPetite ? 24 : 28, pckH = bp.isPetite ? 28 : 34;
              const px = lerp(leftC.x, cx, 0.34) - pckW * 0.5;
              const py = lerp(waistY + 34, cols[3].y - pckH - 14, 0.48);
              ctx.save();
              ctx.globalAlpha = restFade;
              // Cast shadow under pocket
              ctx.fillStyle = 'rgba(0,0,0,0.52)';
              ctx.beginPath(); ctx.roundRect(px + 1.5, py + 2.0, pckW, pckH, 3); ctx.fill();
              // Pocket body
              const pkG = ctx.createLinearGradient(px, py, px + pckW, py + pckH);
              pkG.addColorStop(0, '#2e3038'); pkG.addColorStop(0.5, '#1d1e24'); pkG.addColorStop(1, '#121318');
              ctx.fillStyle = pkG; ctx.strokeStyle = '#52525b'; ctx.lineWidth = 0.95;
              ctx.beginPath(); ctx.roundRect(px, py, pckW, pckH, 2.8); ctx.fill(); ctx.stroke();
              // Subtle silver decorative zip line below flap
              ctx.strokeStyle = '#a1a1aa'; ctx.lineWidth = 1.1; ctx.setLineDash([1.6, 1.4]);
              ctx.beginPath(); ctx.moveTo(px + 3, py + 11.5); ctx.lineTo(px + pckW - 3, py + 11.5); ctx.stroke();
              ctx.setLineDash([]);
              // Sculpted angled moto pocket flap + shadow + silver snap button
              ctx.fillStyle = 'rgba(0,0,0,0.45)';
              ctx.beginPath(); ctx.moveTo(px - 0.5, py + 1); ctx.lineTo(px + pckW + 0.5, py + 1); ctx.lineTo(px + pckW + 0.5, py + 9); ctx.lineTo(px + pckW * 0.5, py + 13); ctx.lineTo(px - 0.5, py + 9); ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#272932'; ctx.strokeStyle = '#636674'; ctx.lineWidth = 0.85;
              ctx.beginPath(); ctx.moveTo(px - 0.5, py); ctx.lineTo(px + pckW + 0.5, py); ctx.lineTo(px + pckW + 0.5, py + 7.5); ctx.lineTo(px + pckW * 0.5, py + 11.2); ctx.lineTo(px - 0.5, py + 7.5); ctx.closePath(); ctx.fill(); ctx.stroke();
              const snapG = ctx.createRadialGradient(px + pckW * 0.5 - 0.5, py + 6.5, 0.3, px + pckW * 0.5, py + 7.2, 2.2);
              snapG.addColorStop(0, '#ffffff'); snapG.addColorStop(0.6, '#a1a1aa'); snapG.addColorStop(1, '#3f3f46');
              ctx.fillStyle = snapG;
              ctx.beginPath(); ctx.arc(px + pckW * 0.5, py + 7.2, 2.0, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }

            // 4. Layered gleaming silver linked wallet chains draping gracefully across right hip
            if (restFade > 0.2) {
              const drawChainCurve = (p0, p1, p2, links) => {
                ctx.save();
                ctx.globalAlpha = restFade;
                const qAt = t => {
                  const mt = 1 - t;
                  return {
                    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
                    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
                  };
                };
                // Soft drop shadow of chain on leather
                ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(p0.x, p0.y + 2.5); ctx.quadraticCurveTo(p1.x, p1.y + 3.0, p2.x, p2.y + 2.5); ctx.stroke();
                for (let i = 0; i < links; i++) {
                  const tA = i / links, tB = (i + 1) / links;
                  const a = qAt(tA), b = qAt(tB);
                  const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
                  const ang = Math.atan2(b.y - a.y, b.x - a.x);
                  ctx.save();
                  ctx.translate(mx, my);
                  ctx.rotate(ang);
                  ctx.strokeStyle = (i & 1) ? '#f4f4f5' : '#cbd5e1';
                  ctx.lineWidth = 1.25;
                  ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.45, 0, 0, Math.PI * 2); ctx.stroke();
                  ctx.restore();
                }
                ctx.restore();
              };
              const cStart = { x: cx + (bp.isPetite ? 18 : 22), y: waistY + 12 };
              const cEnd1 = { x: rightC.x - 5, y: waistY + (bp.isPetite ? 48 : 58) * restFade };
              const cEnd2 = { x: rightC.x - 3, y: waistY + (bp.isPetite ? 64 : 78) * restFade };
              drawChainCurve(cStart, { x: lerp(cStart.x, cEnd1.x, 0.45), y: cEnd1.y + 18 * restFade }, cEnd1, 16);
              drawChainCurve(cStart, { x: lerp(cStart.x, cEnd2.x, 0.42), y: cEnd2.y + 32 * restFade }, cEnd2, 20);
            }
          } else if (isOL) {
            // Refined OL office suiting details: crisp angled welt pocket hints, subtle slit reinforcement & fine hem stitch
            if (restFade > 0.2) {
              ctx.save();
              ctx.globalAlpha = restFade;
              // Tailored hidden angled side-pocket hints near hips
              ctx.strokeStyle = 'rgba(6,8,18,0.42)'; ctx.lineWidth = 1.4;
              const pTop = waistY + 26, pBot = waistY + (bp.isPetite ? 56 : 66);
              const eT = getEnvelope(pTop, avgLift, env), eB = getEnvelope(pBot, avgLift, env);
              ctx.beginPath();
              ctx.moveTo(eT.xL + 13, pTop); ctx.quadraticCurveTo(eB.xL + 8, lerp(pTop, pBot, 0.55), eB.xL + 4, pBot);
              ctx.moveTo(eT.xR - 13, pTop); ctx.quadraticCurveTo(eB.xR - 8, lerp(pTop, pBot, 0.55), eB.xR - 4, pBot);
              ctx.stroke();
              // Subtle high-gloss suiting sheen highlight down center-left hip curve
              const olSheen = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
              olSheen.addColorStop(0.24, 'rgba(255,255,255,0)');
              olSheen.addColorStop(0.42, 'rgba(255,255,255,0.08)');
              olSheen.addColorStop(0.58, 'rgba(255,255,255,0)');
              ctx.fillStyle = olSheen;
              ctx.fillRect(wSpan.xL, waistY + 12, wSpan.xR - wSpan.xL, midCol.y - waistY);
              // Fine tailored hem blind-stitch + subtle contrast piping on wine OL
              ctx.strokeStyle = skirtCfg.id === 'pencil_wine' ? 'rgba(253,164,175,0.42)' : 'rgba(148,163,184,0.34)';
              ctx.lineWidth = 0.9;
              ctx.setLineDash([3.0, 2.2]);
              ctx.beginPath();
              for (let c = 0; c < SKIRT_COLS; c++) {
                const cl = cols[c];
                if (c === 0) ctx.moveTo(cl.x, cl.y - 6.5); else ctx.lineTo(cl.x, cl.y - 6.5);
              }
              ctx.stroke();
              ctx.setLineDash([]);
              // Vertical seam running straight down into the refined front-right OL slit
              const slitCol = cols[slitColIdx];
              ctx.strokeStyle = 'rgba(6,8,18,0.34)'; ctx.lineWidth = 1.05;
              ctx.beginPath();
              ctx.moveTo(lerp(cx + 22, slitCol.x, 0.65), waistY + 14);
              ctx.quadraticCurveTo(slitCol.x + 2, lerp(waistY + 14, slitCol.y, 0.52), slitCol.x, slitCol.y - slitDepth);
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.restore();

          tracePencilPath();
          ctx.strokeStyle = isCream ? 'rgba(130,104,76,0.46)' : 'rgba(12,16,28,0.42)';
          ctx.lineWidth = 1.05;
          ctx.stroke();

          // Punk drawstring bow hanging dynamically at the apex of the right-front ruched slit (drawn outside clip so cord hangs freely!)
          if (isPunk && restFade > 0.22) {
            const slitCol = cols[slitColIdx];
            const bx = slitCol.x, by = slitCol.y - slitDepth + 1.5;
            ctx.save();
            ctx.globalAlpha = restFade;
            ctx.lineCap = 'round';
            // Subtle shadow
            ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(bx, by + 1); ctx.bezierCurveTo(bx - 8, by - 4, bx - 9, by + 5, bx - 1.5, by + 3);
            ctx.moveTo(bx, by + 1); ctx.bezierCurveTo(bx + 8, by - 4, bx + 9, by + 5, bx + 1.5, by + 3);
            ctx.moveTo(bx - 1, by + 2); ctx.quadraticCurveTo(bx - 5, by + 12, bx - 6, by + 22);
            ctx.moveTo(bx + 1, by + 2); ctx.quadraticCurveTo(bx + 5, by + 13, bx + 7, by + 24);
            ctx.stroke();
            // Black waxed drawstring cord + gleaming silver aglet tips
            ctx.strokeStyle = '#27272a'; ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx - 8, by - 5, bx - 9, by + 4, bx - 1.5, by + 2);
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx + 8, by - 5, bx + 9, by + 4, bx + 1.5, by + 2);
            ctx.moveTo(bx - 1, by + 1); ctx.quadraticCurveTo(bx - 5, by + 11, bx - 6, by + 21);
            ctx.moveTo(bx + 1, by + 1); ctx.quadraticCurveTo(bx + 5, by + 12, bx + 7, by + 23);
            ctx.stroke();
            // Waxed dark-charcoal drawstring cord with crisp rim highlight + gleaming silver aglet tips
            ctx.strokeStyle = '#52525b'; ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx - 8.5, by - 5.2, bx - 9.5, by + 4.5, bx - 1.5, by + 2.2);
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx + 8.5, by - 5.2, bx + 9.5, by + 4.5, bx + 1.5, by + 2.2);
            ctx.moveTo(bx - 1, by + 1); ctx.quadraticCurveTo(bx - 5.5, by + 11.5, bx - 6.5, by + 22);
            ctx.moveTo(bx + 1, by + 1); ctx.quadraticCurveTo(bx + 5.5, by + 12.5, bx + 7.5, by + 24);
            ctx.stroke();
            ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx - 8.5, by - 5.2, bx - 9.5, by + 4.5, bx - 1.5, by + 2.2);
            ctx.moveTo(bx, by); ctx.bezierCurveTo(bx + 8.5, by - 5.2, bx + 9.5, by + 4.5, bx + 1.5, by + 2.2);
            ctx.stroke();
            ctx.fillStyle = '#e4e4e7';
            ctx.beginPath(); ctx.arc(bx, by + 0.5, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f4f4f5'; ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(bx - 5.9, by + 19.0); ctx.lineTo(bx - 6.6, by + 22.8);
            ctx.moveTo(bx + 6.7, by + 21.0); ctx.lineTo(bx + 7.6, by + 24.6);
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        } else {
          // Sculpted Japanese anime knife-pleated JK / Sailor / Tennis / Gyaru Plaid skirt engine
          const restFade = clampN(1 - avgLift * 1.1, 0, 1);
          const isLightSkirt = skirtCfg.id === 'mini_tennis' || skirtCfg.id === 'jk_white';
          const numPleats = skirtCfg.id === 'mini_tennis' ? 9 : 10;

          // Perspective-foreshortened u coordinates (wider pleats in center front, gracefully compressed near sides)
          const pleatU = [];
          for (let i = 0; i <= numPleats; i++) {
            const lin = i / numPleats; // 0..1
            const s = lin * 2 - 1;     // -1..1
            const warped = Math.sign(s) * Math.pow(Math.abs(s), 0.88);
            pleatU.push((warped + 1) * 0.5);
          }

          const sampleMesh = (uV, vR) => {
            const fi = uV * (SKIRT_COLS - 1), i0 = Math.floor(fi), i1 = Math.min(SKIRT_COLS - 1, i0 + 1), fr = fi - i0;
            const c0 = cols[i0], c1 = cols[i1];
            const lV = lerp(c0.lift, c1.lift, fr);
            const topY = lerp(c0.topY, c1.topY, fr);
            const hemY = lerp(c0.y, c1.y, fr);
            const yy = lerp(topY, hemY, vR);
            const e = getEnvelope(clampN(yy, waistY, H), lV, env);
            const fl = Math.sin(lV * Math.PI * 0.72) * 14 * vR;
            return { x: lerp(e.xL - fl, e.xR + fl, uV), y: yy, lift: lV };
          };

          // 1. Subtle back-pleat lining peeking behind hem valleys (creates authentic floating 3D volume!)
          if (restFade > 0.12) {
            ctx.save();
            ctx.beginPath();
            const firstH = sampleMesh(0, 1);
            ctx.moveTo(firstH.x + 2, firstH.y - 2);
            for (let i = 0; i < numPleats; i++) {
              const pMid = sampleMesh((pleatU[i] + pleatU[i + 1]) * 0.5, 1);
              const pEnd = sampleMesh(pleatU[i + 1], 1);
              ctx.lineTo(pMid.x, pMid.y - 2);
              ctx.lineTo(pEnd.x, pEnd.y - 2);
            }
            for (let i = numPleats; i >= 0; i--) {
              const p = sampleMesh(pleatU[i], 1);
              ctx.lineTo(p.x, p.y + (3.6 + (i % 2) * 1.6) * restFade);
            }
            ctx.closePath();
            ctx.fillStyle = skirtCfg.inner;
            ctx.fill();
            ctx.restore();
          }

          // Build unified undulating outer silhouette for clean global shading & pattern pass
          const hemWavePts = [];
          for (let i = 0; i < numPleats; i++) {
            const u0 = pleatU[i], u1 = pleatU[i + 1];
            const uRidge = lerp(u0, u1, 0.74);
            const p0 = sampleMesh(u0, 1);
            const pR = sampleMesh(uRidge, 1);
            const bump = 3.2 * (1 - pR.lift * 0.55);
            if (i === 0) hemWavePts.push({ x: p0.x, y: p0.y - bump * 0.35, u: u0 });
            hemWavePts.push({ x: pR.x, y: pR.y + bump, u: uRidge });
            const p1 = sampleMesh(u1, 1);
            hemWavePts.push({ x: p1.x, y: p1.y - bump * 0.45, u: u1 });
          }

          // 2. Render each sculptural knife pleat with soft gradient faces, deep velvety fold valleys & delicate twill/plaid
          for (let i = 0; i < numPleats; i++) {
            const u0 = pleatU[i], u1 = pleatU[i + 1], uMid = (u0 + u1) * 0.5;
            const uRidge = lerp(u0, u1, 0.75);
            const sideFactor = Math.abs(uMid - 0.5) * 2; // 0 center .. 1 side

            const a0 = sampleMesh(u0, 0), a1 = sampleMesh(u0, 0.35), a2 = sampleMesh(u0, 0.70), a3 = sampleMesh(u0, 1);
            const r0 = sampleMesh(uRidge, 0), r1 = sampleMesh(uRidge, 0.35), r2 = sampleMesh(uRidge, 0.70), r3 = sampleMesh(uRidge, 1);
            const b0 = sampleMesh(u1, 0), b1 = sampleMesh(u1, 0.35), b2 = sampleMesh(u1, 0.70), b3 = sampleMesh(u1, 1);
            const bump = 3.2 * (1 - r3.lift * 0.55);

            // A) Sunlit front pleat face (u0 -> uRidge)
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(a0.x, a0.y); ctx.lineTo(r0.x, r0.y);
            ctx.bezierCurveTo(r1.x, r1.y, r2.x, r2.y, r3.x, r3.y + bump);
            ctx.quadraticCurveTo((a3.x + r3.x) * 0.5, (a3.y + r3.y) * 0.5 + bump * 0.7, a3.x, a3.y - bump * 0.35);
            ctx.bezierCurveTo(a2.x, a2.y, a1.x, a1.y, a0.x, a0.y);
            ctx.closePath();

            const fg = ctx.createLinearGradient(a3.x, a3.y, r3.x, r3.y);
            fg.addColorStop(0, skirtCfg.mid);
            fg.addColorStop(0.42, skirtCfg.light);
            fg.addColorStop(0.86, skirtCfg.light);
            fg.addColorStop(1, skirtCfg.mid);
            ctx.fillStyle = fg;
            ctx.fill();

            ctx.save();
            ctx.clip();

            // Soft fabric twill texture
            if (env.patTwill) {
              ctx.globalAlpha = isLightSkirt ? 0.35 : 0.62;
              ctx.fillStyle = env.patTwill;
              ctx.fillRect(Math.min(a0.x, a3.x) - 6, a0.y - 4, Math.abs(r3.x - a3.x) + 18, (r3.y - a0.y) + 18);
              ctx.globalAlpha = 1;
            }

            // Tartan plaid pattern for jk_red & jk_gyaru (follows each pleat's 3D tilt!)
            if (skirtCfg.plaid) {
              const isGy = skirtCfg.plaid === 'gyaru';
              // Vertical tartan bands aligned with the pleat axis
              const drawVStripe = (fU, col, lw) => {
                const pT = { x: lerp(a0.x, r0.x, fU), y: lerp(a0.y, r0.y, fU) };
                const pB = { x: lerp(a3.x, r3.x, fU), y: lerp(a3.y, r3.y, fU) + bump };
                ctx.strokeStyle = col; ctx.lineWidth = lw;
                ctx.beginPath(); ctx.moveTo(pT.x, pT.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
              };
              drawVStripe(0.45, isGy ? 'rgba(20,8,28,0.45)' : 'rgba(28,8,16,0.42)', 5.2);
              drawVStripe(0.45, isGy ? 'rgba(236,72,153,0.45)' : 'rgba(243,209,133,0.48)', 1.1);
              drawVStripe(0.20, isGy ? 'rgba(52,211,153,0.34)' : 'rgba(255,236,179,0.28)', 0.9);
              drawVStripe(0.72, isGy ? 'rgba(244,114,182,0.32)' : 'rgba(255,236,179,0.28)', 0.9);

              // Horizontal tartan cross-stripes arching softly across the pleat
              [0.24, 0.52, 0.80].forEach(fv => {
                const pL = { x: lerp(a0.x, a3.x, fv), y: lerp(a0.y, a3.y, fv) };
                const pR = { x: lerp(r0.x, r3.x, fv), y: lerp(r0.y, r3.y, fv) + bump * fv };
                ctx.strokeStyle = isGy ? 'rgba(18,6,26,0.38)' : 'rgba(28,6,14,0.34)'; ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.moveTo(pL.x - 4, pL.y); ctx.lineTo(pR.x + 4, pR.y); ctx.stroke();
                ctx.strokeStyle = isGy ? 'rgba(244,114,182,0.46)' : 'rgba(243,209,133,0.48)'; ctx.lineWidth = 1.05;
                ctx.beginPath(); ctx.moveTo(pL.x - 4, pL.y); ctx.lineTo(pR.x + 4, pR.y); ctx.stroke();
              });
            }

            // Soft cylindrical outer-side darkening so the whole skirt reads as one curved 3D volume
            if (sideFactor > 0.35) {
              ctx.fillStyle = isLightSkirt
                ? 'rgba(130,120,165,' + ((sideFactor - 0.35) * 0.24).toFixed(3) + ')'
                : 'rgba(6,8,20,' + ((sideFactor - 0.35) * 0.42).toFixed(3) + ')';
              ctx.fillRect(Math.min(a0.x, a3.x) - 6, a0.y - 4, Math.abs(r3.x - a3.x) + 18, (r3.y - a0.y) + 18);
            }

            // Soft vertical darkening right below waistband
            const topDrop = ctx.createLinearGradient(0, a0.y, 0, a0.y + 22);
            topDrop.addColorStop(0, isLightSkirt ? 'rgba(120,115,155,0.22)' : 'rgba(5,6,16,0.38)');
            topDrop.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = topDrop;
            ctx.fillRect(Math.min(a0.x, a3.x) - 6, a0.y, Math.abs(r3.x - a3.x) + 18, 22);

            // Crisp integrated hem trim ribbons following THIS pleat face cleanly!
            const drawFaceTrim = (upPx, col, lw) => {
              const up = upPx * (1 - r3.lift * 0.45);
              ctx.strokeStyle = col; ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(a3.x - 2, a3.y - bump * 0.35 - up);
              ctx.quadraticCurveTo((a3.x + r3.x) * 0.5, (a3.y + r3.y) * 0.5 + bump * 0.7 - up, r3.x + 2, r3.y + bump - up);
              ctx.stroke();
            };
            if (!skirtCfg.plaid || skirtCfg.id === 'jk_gyaru') {
              drawFaceTrim(6.0, skirtCfg.trim, isLightSkirt ? 2.1 : 2.0);
              if (skirtCfg.gold) drawFaceTrim(11.0, skirtCfg.gold, 1.3);
              if (skirtCfg.doubleTrim) drawFaceTrim(11.5, skirtCfg.trim, 1.65);
            } else {
              // Subtle hem stitch line on plaid jk_red
              drawFaceTrim(5.5, 'rgba(243,209,133,0.42)', 1.15);
            }
            ctx.restore(); // end face clip

            // B) Velvety recessed pleat valley (uRidge -> u1) with smooth gradient instead of harsh solid block
            ctx.beginPath();
            ctx.moveTo(r0.x, r0.y); ctx.lineTo(b0.x, b0.y);
            ctx.bezierCurveTo(b1.x, b1.y, b2.x, b2.y, b3.x, b3.y - bump * 0.45);
            ctx.lineTo(r3.x, r3.y + bump);
            ctx.bezierCurveTo(r2.x, r2.y, r1.x, r1.y, r0.x, r0.y);
            ctx.closePath();
            const vg = ctx.createLinearGradient(r3.x, r3.y, b3.x, b3.y);
            vg.addColorStop(0, skirtCfg.inner);
            vg.addColorStop(0.55, skirtCfg.dark);
            vg.addColorStop(1, skirtCfg.mid);
            ctx.fillStyle = vg;
            ctx.fill();

            // Subtle soft highlight along the pressed knife-pleat ridge edge (never harsh white wire)
            ctx.strokeStyle = isLightSkirt ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(r0.x, r0.y);
            ctx.bezierCurveTo(r1.x, r1.y, r2.x, r2.y, r3.x, r3.y + bump);
            ctx.stroke();

            // Soft crisp bottom hem edge outline
            ctx.strokeStyle = isLightSkirt ? 'rgba(130,125,165,0.34)' : 'rgba(8,10,20,0.42)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a3.x, a3.y - bump * 0.35);
            ctx.quadraticCurveTo((a3.x + r3.x) * 0.5, (a3.y + r3.y) * 0.5 + bump * 0.7, r3.x, r3.y + bump);
            ctx.lineTo(b3.x, b3.y - bump * 0.45);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Hem trims are now drawn directly inside each sculpted pleat face for authentic 3D continuity!

        // Waistband / Belt / Corset top (with cylindrical shading & subtle lower drop shadow)
        const rW = liveRows[waistY];
        ctx.save();
        ctx.globalAlpha = clampN(1 - (avgLift - 0.72) * 1.4, 0.35, 1);
        const bandH = skirtCfg.kind === 'goth_maxi' ? 28 : (skirtCfg.kind === 'acad_maxi' ? 18 : (skirtCfg.style === 'dolphin' || skirtCfg.style === 'gym' ? 15 : 14));
        const bwL = rW.xL0 - 3.6, bwR = rW.xR1 + 3.6;
        // Soft shadow directly below waistband onto garment
        ctx.beginPath();
        ctx.moveTo(bwL - 1, waistY - 4 + bandH);
        ctx.quadraticCurveTo(rW.cx, waistY + 4 + bandH, bwR + 1, waistY - 4 + bandH);
        ctx.lineTo(bwR + 1, waistY + bandH);
        ctx.quadraticCurveTo(rW.cx, waistY + 8 + bandH, bwL - 1, waistY + bandH);
        ctx.closePath();
        ctx.fillStyle = 'rgba(10,8,20,0.22)';
        ctx.filter = 'blur(1.8px)';
        ctx.fill();
        ctx.filter = 'none';

        const traceBand = () => {
          ctx.beginPath();
          ctx.moveTo(bwL, waistY - 5);
          ctx.quadraticCurveTo(rW.cx, waistY + 3.2, bwR, waistY - 5);
          ctx.lineTo(bwR + 1.0, waistY - 5 + bandH);
          ctx.quadraticCurveTo(rW.cx, waistY + 3.2 + bandH, bwL - 1.0, waistY - 5 + bandH);
          ctx.closePath();
        };
        traceBand();
        const wbG = ctx.createLinearGradient(bwL, 0, bwR, 0);
        if (skirtCfg.gyaruBelt) {
          wbG.addColorStop(0, '#0f5c43'); wbG.addColorStop(0.22, '#10b981'); wbG.addColorStop(0.5, '#34d399'); wbG.addColorStop(0.78, '#10b981'); wbG.addColorStop(1, '#0f5c43');
        } else {
          wbG.addColorStop(0, skirtCfg.dark); wbG.addColorStop(0.2, skirtCfg.belt); wbG.addColorStop(0.5, skirtCfg.light); wbG.addColorStop(0.8, skirtCfg.belt); wbG.addColorStop(1, skirtCfg.dark);
        }
        ctx.fillStyle = wbG;
        ctx.fill();
        // Top highlight bevel & subtle stitching inside waistband
        ctx.save();
        ctx.clip();
        if (skirtCfg.style === 'dolphin' || skirtCfg.style === 'gym') {
          // Ribbed elastic gathered waistband texture
          for (let dx = -56; dx <= 56; dx += 5.5) {
            ctx.strokeStyle = 'rgba(8,12,28,0.24)';
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(rW.cx + dx, waistY - 6); ctx.lineTo(rW.cx + dx, waistY + bandH + 4); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.10)';
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(rW.cx + dx + 1.4, waistY - 6); ctx.lineTo(rW.cx + dx + 1.4, waistY + bandH + 4); ctx.stroke();
          }
          // Twin horizontal elastic channel stitch lines
          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 0.85;
          [4.5, bandH - 4.0].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(bwL, waistY - 5 + off);
            ctx.quadraticCurveTo(rW.cx, waistY + 3.2 + off, bwR, waistY - 5 + off);
            ctx.stroke();
          });
        }
        ctx.restore();
        traceBand();
        ctx.strokeStyle = 'rgba(10,12,24,0.34)'; ctx.lineWidth = 1.0; ctx.stroke();

        if (skirtCfg.gyaruBelt) {
          // Chic Shibuya gyaru patent-emerald belt: glossy highlight ribbon, gold eyelets, sculpted gold buckle & dangling charm chain!
          ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bwL + 2, waistY - 2.6);
          ctx.quadraticCurveTo(rW.cx, waistY + 5.4, bwR - 2, waistY - 2.6);
          ctx.stroke();
          // Gold eyelets flanking buckle
          const gSpan = (bwR - bwL) * 0.5;
          [-0.65, -0.40, 0.40, 0.65].forEach(fr => {
            const gx = rW.cx + fr * gSpan;
            const gy = waistY + 2.2 + Math.cos(fr * Math.PI * 0.5) * 4.2;
            ctx.fillStyle = '#064e3b'; ctx.beginPath(); ctx.arc(gx, gy, 1.9, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.arc(gx, gy, 2.1, 0, Math.PI * 2); ctx.stroke();
          });
          // Sculpted rounded-gold gyaru buckle + prong
          const by = waistY + bandH * 0.5 - 0.5;
          ctx.fillStyle = 'rgba(6,45,32,0.38)';
          ctx.beginPath(); ctx.roundRect(rW.cx - 9.5, by - 5.2, 19, 11.8, 3.0); ctx.fill();
          const gbG = ctx.createLinearGradient(rW.cx - 9, by - 6, rW.cx + 9, by + 6);
          gbG.addColorStop(0, '#fef9c3'); gbG.addColorStop(0.45, '#eab308'); gbG.addColorStop(1, '#854d0e');
          ctx.strokeStyle = gbG; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.roundRect(rW.cx - 9.2, by - 5.8, 18.4, 11.4, 2.8); ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(rW.cx - 2, by - 4.8); ctx.lineTo(rW.cx - 2, by + 4.8); ctx.moveTo(rW.cx - 2, by); ctx.lineTo(rW.cx + 7.5, by); ctx.stroke();
          // Dangling subtle gold heart/star waist chain swooping toward right hip
          if (avgLift < 0.45) {
            const c0 = { x: rW.cx + 18, y: waistY + bandH - 1.5 };
            const c2 = { x: bwR - 2, y: waistY + bandH + 22 };
            const c1 = { x: lerp(c0.x, c2.x, 0.45), y: c2.y + 12 };
            ctx.strokeStyle = 'rgba(20,8,28,0.34)'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.moveTo(c0.x, c0.y + 1.5); ctx.quadraticCurveTo(c1.x, c1.y + 2, c2.x, c2.y + 1.5); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.25; ctx.setLineDash([2.2, 1.4]);
            ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.quadraticCurveTo(c1.x, c1.y, c2.x, c2.y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(c1.x, c1.y - 3, 2.2, 0, Math.PI * 2); ctx.fill();
          }
        } else if (skirtCfg.tennisWaist) {
          // Crisp athletic navy stripe accent on white tennis skirt waistband
          ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(bwL + 1, waistY + bandH * 0.5 - 5.5);
          ctx.quadraticCurveTo(rW.cx, waistY + bandH * 0.5 + 2.8, bwR - 1, waistY + bandH * 0.5 - 5.5);
          ctx.stroke();
        } else if (skirtCfg.kind === 'pleated') {
          // Refined JK pleated waistband: subtle topstitch + crisp side metal adjuster clasp
          ctx.strokeStyle = (skirtCfg.id === 'jk_white') ? 'rgba(120,100,165,0.28)' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(bwL + 1.5, waistY - 2.6);
          ctx.quadraticCurveTo(rW.cx, waistY + 5.5, bwR - 1.5, waistY - 2.6);
          ctx.stroke();
          // Tiny Japanese school-skirt side adjuster clasp on left waist
          const ax = lerp(bwL, rW.cx, 0.32), ay = waistY + bandH * 0.44;
          ctx.strokeStyle = (skirtCfg.id === 'jk_white' || skirtCfg.id === 'jk_red') ? '#d4a359' : '#cbd5e1';
          ctx.lineWidth = 1.3;
          ctx.strokeRect(ax - 3.5, ay - 2.2, 7.0, 4.4);
        } else if (skirtCfg.style === 'dolphin') {
          // Soft athletic white cotton drawstring bow with silver grommets & aglets
          ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.8;
          [-5.2, 5.2].forEach(dx => {
            ctx.beginPath(); ctx.arc(rW.cx + dx, waistY + 5.8, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
          // Soft drop shadow for cord
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(10,16,32,0.38)'; ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(rW.cx, waistY + 6.5); ctx.bezierCurveTo(rW.cx - 11, waistY + 0.5, rW.cx - 14, waistY + 12.5, rW.cx - 2, waistY + 9.2);
          ctx.moveTo(rW.cx, waistY + 6.5); ctx.bezierCurveTo(rW.cx + 11, waistY + 0.5, rW.cx + 14, waistY + 12.5, rW.cx + 2, waistY + 9.2);
          ctx.moveTo(rW.cx - 1.2, waistY + 7.5); ctx.quadraticCurveTo(rW.cx - 6.5, waistY + 18, rW.cx - 9, waistY + 29);
          ctx.moveTo(rW.cx + 1.2, waistY + 7.5); ctx.quadraticCurveTo(rW.cx + 6.5, waistY + 18, rW.cx + 9, waistY + 29);
          ctx.stroke();
          // Crisp bright cotton cord
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(rW.cx, waistY + 6.0); ctx.bezierCurveTo(rW.cx - 11, waistY, rW.cx - 14, waistY + 12, rW.cx - 2, waistY + 8.6);
          ctx.moveTo(rW.cx, waistY + 6.0); ctx.bezierCurveTo(rW.cx + 11, waistY, rW.cx + 14, waistY + 12, rW.cx + 2, waistY + 8.6);
          ctx.moveTo(rW.cx - 1.2, waistY + 7.0); ctx.quadraticCurveTo(rW.cx - 6.5, waistY + 17.5, rW.cx - 9, waistY + 28.5);
          ctx.moveTo(rW.cx + 1.2, waistY + 7.0); ctx.quadraticCurveTo(rW.cx + 6.5, waistY + 17.5, rW.cx + 9, waistY + 28.5);
          ctx.stroke();
          // Center knot & metallic cord tips (aglets)
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.roundRect(rW.cx - 2.6, waistY + 4.4, 5.2, 4.2, 1.8); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(rW.cx - 8.5, waistY + 26.2); ctx.lineTo(rW.cx - 9.2, waistY + 29.2);
          ctx.moveTo(rW.cx + 8.5, waistY + 26.2); ctx.lineTo(rW.cx + 9.2, waistY + 29.2);
          ctx.stroke();
        } else if (skirtCfg.style === 'gym') {
          // Crisp minimalist white upper trim band + tiny centered inner cord knot for school gym shorts
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bwL + 1.5, waistY - 3.2);
          ctx.quadraticCurveTo(rW.cx, waistY + 5.0, bwR - 1.5, waistY - 3.2);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 0.75;
          [-4.2, 4.2].forEach(dx => {
            ctx.beginPath(); ctx.arc(rW.cx + dx, waistY + 6.8, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(rW.cx - 4.0, waistY + 7.2); ctx.quadraticCurveTo(rW.cx - 6.5, waistY + 14.5, rW.cx - 5.2, waistY + 20.5);
          ctx.moveTo(rW.cx + 4.0, waistY + 7.2); ctx.quadraticCurveTo(rW.cx + 6.5, waistY + 14.5, rW.cx + 5.2, waistY + 20.5);
          ctx.stroke();
        } else if (skirtCfg.style === 'denim') {
          // Double golden-ochre denim waistband topstitching
          ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 0.95; ctx.setLineDash([2.8, 1.8]);
          [2.4, bandH - 2.4].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(bwL + 1, waistY - 5 + off);
            ctx.quadraticCurveTo(rW.cx, waistY + 3.2 + off, bwR - 1, waistY - 5 + off);
            ctx.stroke();
          });
          ctx.setLineDash([]);
          // Sculpted antique brass denim button + buttonhole
          ctx.strokeStyle = '#d4a359'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(rW.cx - 8, waistY + 5.8); ctx.lineTo(rW.cx - 2, waistY + 5.8); ctx.stroke();
          ctx.fillStyle = 'rgba(15,28,48,0.42)';
          ctx.beginPath(); ctx.arc(rW.cx + 0.5, waistY + 6.6, 4.3, 0, Math.PI * 2); ctx.fill();
          const btnG = ctx.createRadialGradient(rW.cx - 1.2, waistY + 4.4, 0.5, rW.cx, waistY + 5.8, 4.4);
          btnG.addColorStop(0, '#fef3c7'); btnG.addColorStop(0.55, '#c2853e'); btnG.addColorStop(1, '#6b3e12');
          ctx.fillStyle = btnG; ctx.strokeStyle = '#5c340e'; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.arc(rW.cx, waistY + 5.8, 4.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,245,215,0.6)'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.arc(rW.cx, waistY + 5.8, 2.3, 0, Math.PI * 2); ctx.stroke();
          // Sculpted denim belt loops with drop shadows & ochre bartacks
          const loopRatio = (bwR - bwL) * 0.5;
          [-0.64, -0.34, 0.34, 0.64].forEach(fr => {
            const lx = rW.cx + fr * loopRatio;
            const curveOff = Math.cos(fr * Math.PI * 0.5) * 4.2;
            const ly = waistY - 4.5 + curveOff;
            ctx.fillStyle = 'rgba(15,28,48,0.34)';
            ctx.fillRect(lx - 2.6, ly + 0.8, 6.2, bandH + 0.5);
            const lpg = ctx.createLinearGradient(lx - 2.5, 0, lx + 2.5, 0);
            lpg.addColorStop(0, skirtCfg.dark); lpg.addColorStop(0.5, skirtCfg.light); lpg.addColorStop(1, skirtCfg.dark);
            ctx.fillStyle = lpg;
            ctx.strokeStyle = 'rgba(25,48,80,0.52)'; ctx.lineWidth = 0.75;
            ctx.fillRect(lx - 2.6, ly, 5.2, bandH + 0.5);
            ctx.strokeRect(lx - 2.6, ly, 5.2, bandH + 0.5);
            ctx.strokeStyle = '#e8b86d'; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(lx - 2.1, ly + 1.5); ctx.lineTo(lx + 2.1, ly + 1.5); ctx.moveTo(lx - 2.1, ly + bandH - 1.2); ctx.lineTo(lx + 2.1, ly + bandH - 1.2); ctx.stroke();
          });
        } else if (skirtCfg.style === 'belted_cream') {
          // Tailored matching fabric belt loops + clean sash seam + chic off-center soft ribbon tie bow
          const loopSpan = (bwR - bwL) * 0.5;
          [-0.58, 0.58].forEach(fr => {
            const lx = rW.cx + fr * loopSpan;
            const ly = waistY - 4.5 + Math.cos(fr * Math.PI * 0.5) * 4.2;
            ctx.fillStyle = 'rgba(112,88,62,0.22)'; ctx.fillRect(lx - 2.3, ly + 0.8, 5.4, bandH + 0.4);
            ctx.fillStyle = '#f2e6d5'; ctx.strokeStyle = '#b59c7c'; ctx.lineWidth = 0.8;
            ctx.fillRect(lx - 2.3, ly, 4.6, bandH + 0.4); ctx.strokeRect(lx - 2.3, ly, 4.6, bandH + 0.4);
          });
          ctx.strokeStyle = 'rgba(148,120,88,0.42)'; ctx.lineWidth = 0.85;
          [2.8, bandH - 2.8].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(bwL + 1, waistY - 5 + off);
            ctx.quadraticCurveTo(rW.cx, waistY + 3.2 + off, bwR - 1, waistY - 5 + off);
            ctx.stroke();
          });
          // Soft draped matching sash bow tied cleanly slightly right of center
          const by = waistY + bandH * 0.5;
          drawFabricBow(ctx, rW.cx + 10, by, '#ebdcca', '#a48968', '#fffaf2', 1.15, 1.42);
        } else if (skirtCfg.style === 'punk_leather') {
          // Leather belt gloss + double-row silver grommet eyelets + sculpted twin-prong metal punk buckle + metal D-ring
          ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(bwL + 2, waistY - 2.5);
          ctx.quadraticCurveTo(rW.cx, waistY + 5.6, bwR - 2, waistY - 2.5);
          ctx.stroke();
          const spanHalf = (bwR - bwL) * 0.5;
          for (let fr = -0.80; fr <= 0.80; fr += 0.20) {
            if (Math.abs(fr) < 0.22) continue;
            const gx = rW.cx + fr * spanHalf;
            const gy = waistY + 2.2 + Math.cos(fr * Math.PI * 0.5) * 4.2;
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(gx, gy, 2.2, 0, Math.PI * 2); ctx.fill();
            const eg = ctx.createRadialGradient(gx - 0.8, gy - 0.8, 0.3, gx, gy, 2.8);
            eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.55, '#a1a1aa'); eg.addColorStop(1, '#3f3f46');
            ctx.strokeStyle = eg; ctx.lineWidth = 1.25;
            ctx.beginPath(); ctx.arc(gx, gy, 2.35, 0, Math.PI * 2); ctx.stroke();
          }
          // Heavy chrome rectangular punk belt buckle + prong + keeper loop
          const by = waistY + bandH * 0.5 - 0.5;
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath(); ctx.roundRect(rW.cx - 10.5, by - 5.2, 21, 12.2, 2.2); ctx.fill();
          const bklG = ctx.createLinearGradient(rW.cx - 10, by - 6, rW.cx + 10, by + 6);
          bklG.addColorStop(0, '#ffffff'); bklG.addColorStop(0.4, '#cbd5e1'); bklG.addColorStop(0.75, '#71717a'); bklG.addColorStop(1, '#e4e4e7');
          ctx.strokeStyle = bklG; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.roundRect(rW.cx - 10, by - 6.0, 20, 12.0, 2.0); ctx.stroke();
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(rW.cx - 2, by - 5.2); ctx.lineTo(rW.cx - 2, by + 5.2); ctx.moveTo(rW.cx - 2, by); ctx.lineTo(rW.cx + 8, by); ctx.stroke();
          // Silver D-ring hanging at right belt anchor for wallet chain
          const dRingX = rW.cx + 21;
          ctx.strokeStyle = '#e4e4e7'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(dRingX, waistY + bandH - 1.0, 3.0, 0, Math.PI * 2); ctx.stroke();
        } else if (skirtCfg.kind === 'pencil') {
          // Refined OL waist seam + understated metallic minimalist waist clasp (silver on dark OL, champagne-gold on wine OL)
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(bwL + 2, waistY - 2.6);
          ctx.quadraticCurveTo(rW.cx, waistY + 5.5, bwR - 2, waistY - 2.6);
          ctx.stroke();
          const isWine = skirtCfg.id === 'pencil_wine';
          const by = waistY + bandH * 0.5 - 0.5;
          const claspG = ctx.createLinearGradient(rW.cx - 7, by - 4, rW.cx + 7, by + 4);
          if (isWine) {
            claspG.addColorStop(0, '#fef3c7'); claspG.addColorStop(0.5, '#d4a359'); claspG.addColorStop(1, '#8a5d20');
          } else {
            claspG.addColorStop(0, '#ffffff'); claspG.addColorStop(0.5, '#cbd5e1'); claspG.addColorStop(1, '#64748b');
          }
          ctx.strokeStyle = claspG; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(rW.cx - 6.5, by - 3.6, 13, 7.2, 2.2); ctx.stroke();
        } else if (skirtCfg.kind === 'goth_maxi') {
          // Delicate gothic corset boning lines + antique silver grommets + crimson satin criss-cross lacing + mini bow
          ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1.0;
          [-34, -20, 20, 34].forEach(dx => {
            ctx.beginPath();
            ctx.moveTo(rW.cx + dx, waistY - 2);
            ctx.lineTo(rW.cx + dx * 1.05, waistY + bandH + 1);
            ctx.stroke();
          });
          // Top & bottom miniature dark-silver picot lace edge on corset
          ctx.strokeStyle = 'rgba(180,170,210,0.42)'; ctx.lineWidth = 1.0;
          const cnt = 18;
          for (let i = 0; i < cnt; i++) {
            const t0 = i / cnt, t1 = (i + 1) / cnt, tm = (t0 + t1) * 0.5;
            const x0 = lerp(bwL, bwR, t0), x1 = lerp(bwL, bwR, t1), xm = lerp(bwL, bwR, tm);
            const curve = t => Math.sin(t * Math.PI) * 4.2;
            ctx.beginPath();
            ctx.moveTo(x0, waistY - 5 + curve(t0));
            ctx.quadraticCurveTo(xm, waistY - 7.5 + curve(tm), x1, waistY - 5 + curve(t1));
            ctx.stroke();
          }
          // Silver eyelets + criss-cross wine satin ribbon lacing
          const laceTop = waistY + 2.5, laceStep = 5.4;
          for (let k = 0; k < 4; k++) {
            const ly = laceTop + k * laceStep;
            [-11.5, 11.5].forEach(dx => {
              ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.arc(rW.cx + dx, ly, 1.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
          }
          ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) {
            const y1 = laceTop + k * laceStep, y2 = y1 + laceStep;
            ctx.strokeStyle = 'rgba(10,5,14,0.55)'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(rW.cx - 11, y1 + 0.6); ctx.lineTo(rW.cx + 11, y2 + 0.6);
            ctx.moveTo(rW.cx + 11, y1 + 0.6); ctx.lineTo(rW.cx - 11, y2 + 0.6);
            ctx.stroke();
            ctx.strokeStyle = '#9f1239'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(rW.cx - 11, y1); ctx.lineTo(rW.cx + 11, y2);
            ctx.moveTo(rW.cx + 11, y1); ctx.lineTo(rW.cx - 11, y2);
            ctx.stroke();
          }
          drawFabricBow(ctx, rW.cx, laceTop + 3 * laceStep + 3, '#6b1230', '#2b0613', '#be2a56', 0.68, 0.85);
        } else if (skirtCfg.kind === 'acad_maxi') {
          // Gold upper/lower braided trim + ornate antique brass oval academy waist clasp
          ctx.strokeStyle = '#e5bc6a'; ctx.lineWidth = 1.1;
          [2.2, bandH - 2.2].forEach(off => {
            ctx.beginPath();
            ctx.moveTo(bwL + 1, waistY - 5 + off);
            ctx.quadraticCurveTo(rW.cx, waistY + 3.2 + off, bwR - 1, waistY - 5 + off);
            ctx.stroke();
          });
          // Oval brushed-gold buckle
          const by = waistY + bandH * 0.5 - 0.5;
          ctx.fillStyle = 'rgba(20,4,10,0.42)';
          ctx.beginPath(); ctx.ellipse(rW.cx + 0.5, by + 1, 9.5, 6.2, 0, 0, Math.PI * 2); ctx.fill();
          const clG = ctx.createLinearGradient(rW.cx - 9, by - 6, rW.cx + 9, by + 6);
          clG.addColorStop(0, '#fef3c7'); clG.addColorStop(0.5, '#d4a359'); clG.addColorStop(1, '#784c14');
          ctx.strokeStyle = clG; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(rW.cx, by, 8.8, 5.6, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#4a0d1a';
          ctx.beginPath(); ctx.ellipse(rW.cx, by, 6.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath(); ctx.arc(rW.cx, by, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      return { ITEMS, getCfg, getEnvelope, getMesh, drawShirt, drawBottom };
    })();

  const PK_STOCKINGS = [
    { id: 'bare', label: '白嫩光腿', mvuText: '白嫩光腿', isTights: false, d: 15, g: 10 },
    { id: 'black_tights', label: '透肉黑丝连裤', mvuText: '20D哑光透肉黑丝连裤袜', isTights: true, d: 20, g: 13 },
    { id: 'oiled_black', label: '油亮黑丝马油', mvuText: '18D油亮黑丝马油连裤袜', isTights: true, d: 18, g: 88 },
    { id: 'skin_tights', label: '裸感肉丝连裤', mvuText: '16D裸感肉丝连裤袜', isTights: true, d: 16, g: 14 },
    { id: 'oiled_skin', label: '油亮肉丝马油', mvuText: '14D油亮肉丝马油袜', isTights: true, d: 14, g: 85 },
    { id: 'white_tights', label: '纯欲白丝连裤', mvuText: '26D纯白丝袜连裤袜', isTights: true, d: 26, g: 16 },
    { id: 'brown_tights', label: '摩卡咖啡连裤', mvuText: '22D摩卡咖啡连裤袜', isTights: true, d: 22, g: 22 },
    { id: 'fishnet_black', label: '细格黑渔网袜', mvuText: '细格黑渔网连裤袜', isTights: true, d: 25, g: 12 },
    { id: 'garter_black', label: '黑蕾丝吊带袜', mvuText: '黑蕾丝吊带过膝袜', isTights: false, garter: true, d: 24, g: 18 },
    { id: 'thigh_white', label: '白蕾丝过膝袜', mvuText: '纯白蕾丝过膝袜', isTights: false, d: 34, g: 15 },
    { id: 'thigh_purple_gold', label: '樱川金边过膝', mvuText: '深紫褐金边过膝大腿袜', isTights: false, d: 48, g: 16 },
    { id: 'thigh_sport', label: '三道杠运动袜', mvuText: '黑色三道杠运动过膝袜', isTights: false, d: 58, g: 8 },
  ];

  const PK_PANTY_TYPES = PeekPantiesModule.TYPES;
  const PK_PANTY_COLORS = PeekPantiesModule.COLORS;
  const PK_BOTTOMS = PeekBottomsModule.ITEMS;

  const PK_SKIN_TONES = {
    porcelain:    { lit: [255, 243, 238], base: [248, 223, 214], shade: [220, 174, 163], deep: [185, 129, 120], mucosal: [236, 126, 144] },
    fair:         { lit: [255, 241, 232], base: [246, 219, 204], shade: [216, 169, 151], deep: [181, 124, 109], mucosal: [234, 122, 138] },
    cream:        { lit: [254, 239, 227], base: [245, 214, 195], shade: [214, 164, 142], deep: [179, 119, 100], mucosal: [232, 120, 136] },
    warm:         { lit: [252, 233, 215], base: [240, 203, 176], shade: [207, 152, 124], deep: [170, 110, 88],  mucosal: [226, 114, 126] },
    sport_coffee: { lit: [222, 178, 143], base: [202, 151, 115], shade: [168, 113, 81],  deep: [132, 81, 55],   mucosal: [198, 102, 105] },
  };

  // 严格三种体型分配：鹦川流衣、西园寺爱丽莎与宇崎花为丰腴(curvy)，小麻吕、小鸟游六花与拉姆为娇小(petite)，古见硝子及其余均为正常(normal)
  const PK_CHAR_PROFILES = {
    '鹦川流衣': {
      bodyType: 'curvy', skinTone: 'porcelain', hasMole: true,
      defaultPanty: '魅夜纯黑半透花卉蕾丝低腰三角胖次（无蝴蝶结）',
      dailyPanties: [
        '魅夜纯黑全蕾丝花卉半透三角胖次',
        '酒红镂空薄纱拼接蕾丝胖次',
        '魅夜纯黑蕾丝花边细带丁字裤',
        '丁香浅紫刺绣网纱轻透花卉胖次',
      ],
      sportPanty: '魅夜纯黑低腰无痕冰丝V型剪裁胖次',
    },
    '西园寺爱丽莎': {
      bodyType: 'curvy', skinTone: 'cream', hasMole: false,
      defaultPanty: '樱花粉荷叶花边胖次（配小蝴蝶结）',
      dailyPanties: [
        '樱花粉复古荷叶花边侧绑带胖次',
        '纯白蕾丝花边平角裤（配小蝴蝶结）',
        '樱花粉侧腰系带蝴蝶结花边丁字裤',
        '蜜桃奶杏真丝缎面低腰胖次（配细丝带蝴蝶结）',
      ],
      sportPanty: '纯白低腰无痕冰丝V型剪裁胖次',
    },
    '爱丽莎': {
      bodyType: 'curvy', skinTone: 'cream', hasMole: false,
      defaultPanty: '樱花粉荷叶花边胖次（配小蝴蝶结）',
      dailyPanties: [
        '樱花粉复古荷叶花边侧绑带胖次',
        '纯白蕾丝花边平角裤（配小蝴蝶结）',
        '樱花粉侧腰系带蝴蝶结花边丁字裤',
      ],
      sportPanty: '纯白低腰无痕冰丝V型剪裁胖次',
    },
    '丰乡沙流': {
      bodyType: 'normal', skinTone: 'warm', hasMole: false,
      defaultPanty: '艳桃粉细双带金环高叉胖次（无蝴蝶结）',
      dailyPanties: [
        '艳桃粉镂空交叉双细带金环高叉丁字裤',
        '魅夜纯黑前腰交叉多带镂空轻纱胖次',
        '酒红镂空薄纱拼接蕾丝胖次',
        '艳桃粉双侧可调节细带系结胖次',
      ],
      sportPanty: '艳桃粉低腰无痕冰丝V型剪裁胖次',
    },
    '犬冢夏美': {
      bodyType: 'normal', skinTone: 'sport_coffee', hasMole: false,
      defaultPanty: '蓝白横条纹纯棉罗纹运动平角胖次（无蝴蝶结）',
      dailyPanties: [
        '蓝白横条纹纯棉休闲平角裤（白腰边双扣）',
        '魅夜纯黑日系学院四角体操裤（侧双白杠）',
        '柠檬鹅黄低腰无痕冰丝V型剪裁胖次',
        '纯白纯棉休闲平角裤（白腰边双扣）',
      ],
      sportPanty: '蓝白横条纹纯棉休闲平角裤（白腰边双扣）',
    },
    '夏美': {
      bodyType: 'normal', skinTone: 'sport_coffee', hasMole: false,
      defaultPanty: '蓝白横条纹纯棉罗纹运动平角胖次（无蝴蝶结）',
      dailyPanties: [
        '蓝白横条纹纯棉休闲平角裤（白腰边双扣）',
        '魅夜纯黑日系学院四角体操裤（侧双白杠）',
        '柠檬鹅黄低腰无痕冰丝V型剪裁胖次',
      ],
      sportPanty: '蓝白横条纹纯棉休闲平角裤（白腰边双扣）',
    },
    '静内萤火': {
      bodyType: 'normal', skinTone: 'fair', hasMole: false,
      defaultPanty: '柠檬鹅黄无痕冰丝包臀低腰胖次（无蝴蝶结）',
      dailyPanties: [
        '柠檬鹅黄低腰无痕冰丝V型剪裁胖次',
        '樱花粉蕾丝花边平角裤（配小蝴蝶结）',
        '蜜桃奶杏复古荷叶花边侧绑带胖次',
        '鼠尾草绿纯棉休闲平角裤（白腰边双扣）',
      ],
      sportPanty: '柠檬鹅黄低腰无痕冰丝V型剪裁胖次',
    },
    '日高舞夜': {
      bodyType: 'normal', skinTone: 'porcelain', hasMole: false,
      defaultPanty: '纯白真丝缎面低腰胖次（配细丝带蝴蝶结）',
      dailyPanties: [
        '纯白真丝缎面低腰胖次（配细丝带蝴蝶结）',
        '纯白全蕾丝花卉半透三角胖次',
        '丁香浅紫真丝缎面低腰胖次（配细丝带蝴蝶结）',
        '魅夜纯黑哥特风交叉绑带蕾丝花边胖次',
      ],
      sportPanty: '纯白低腰无痕冰丝V型剪裁胖次',
    },
    '富川紫云': {
      bodyType: 'normal', skinTone: 'porcelain', hasMole: false,
      defaultPanty: '丁香浅紫侧腰系带低腰胖次（无蝴蝶结）',
      dailyPanties: [
        '丁香浅紫双侧可调节细带系结胖次',
        '丁香浅紫刺绣网纱轻透花卉胖次',
        '魅夜纯黑经典极简细带T-back丁字裤',
        '魅夜纯黑哥特风交叉绑带蕾丝花边胖次',
      ],
      sportPanty: '魅夜纯黑低腰无痕冰丝V型剪裁胖次',
    },
    '田浦汐见': {
      bodyType: 'normal', skinTone: 'cream', hasMole: false,
      defaultPanty: '蜜桃奶杏无痕冰丝包臀低腰胖次（无蝴蝶结）',
      dailyPanties: [
        '蜜桃奶杏低腰无痕冰丝V型剪裁胖次',
        '纯白荷叶边南瓜平角裤（双层花边）',
        '樱花粉纯棉休闲平角裤（白腰边双扣）',
      ],
      sportPanty: '蜜桃奶杏低腰无痕冰丝V型剪裁胖次',
    },
    '小麻吕': {
      bodyType: 'petite', skinTone: 'porcelain', hasMole: false,
      defaultPanty: '蜜桃奶杏波点荷叶花边胖次（配小蝴蝶结）',
      dailyPanties: [
        '蜜桃奶杏复古荷叶花边侧绑带胖次',
        '纯白荷叶边南瓜平角裤（双层花边）',
        '樱花粉蕾丝花边平角裤（配小蝴蝶结）',
      ],
      sportPanty: '纯白纯棉休闲平角裤（白腰边双扣）',
    },
    '陆奥小麻吕': {
      bodyType: 'petite', skinTone: 'porcelain', hasMole: false,
      defaultPanty: '蜜桃奶杏波点荷叶花边胖次（配小蝴蝶结）',
      dailyPanties: [
        '蜜桃奶杏复古荷叶花边侧绑带胖次',
        '纯白荷叶边南瓜平角裤（双层花边）',
        '樱花粉蕾丝花边平角裤（配小蝴蝶结）',
      ],
      sportPanty: '纯白纯棉休闲平角裤（白腰边双扣）',
    },
    '六花': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质小蕾丝边胖次', dailyPanties: ['纯白蕾丝花边平角裤（配小蝴蝶结）', '魅夜纯黑哥特风交叉绑带蕾丝花边胖次'] },
    '小鸟游六花': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质小蕾丝边胖次', dailyPanties: ['纯白蕾丝花边平角裤（配小蝴蝶结）', '魅夜纯黑哥特风交叉绑带蕾丝花边胖次'] },
    '蕾姆': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '浅水蓝纯棉荷叶边胖次（配白色小蝴蝶结）', dailyPanties: ['蓝白横条纹复古荷叶花边侧绑带胖次', '纯白荷叶边南瓜平角裤（双层花边）'] },
    '拉姆': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '淡桃粉真丝蕾丝边低腰胖次（配粉色细丝带）', dailyPanties: ['樱花粉真丝缎面低腰胖次（配细丝带蝴蝶结）', '樱花粉全蕾丝花卉半透三角胖次'] },
    '古见': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（配细丝带小蝴蝶结）', dailyPanties: ['纯白真丝缎面低腰胖次（配细丝带蝴蝶结）', '纯白低腰无痕冰丝V型剪裁胖次'] },
    '古见硝子': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（配细丝带小蝴蝶结）', dailyPanties: ['纯白真丝缎面低腰胖次（配细丝带蝴蝶结）', '纯白低腰无痕冰丝V型剪裁胖次'] },
    '宇崎': { bodyType: 'curvy', skinTone: 'fair', hasMole: false, defaultPanty: '天蓝色棉质运动低腰胖次（无蝴蝶结）', dailyPanties: ['蓝白横条纹纯棉休闲平角裤（白腰边双扣）', '纯白低腰无痕冰丝V型剪裁胖次'] },
    '宇崎花': { bodyType: 'curvy', skinTone: 'fair', hasMole: false, defaultPanty: '天蓝色棉质运动低腰胖次（无蝴蝶结）', dailyPanties: ['蓝白横条纹纯棉休闲平角裤（白腰边双扣）', '纯白低腰无痕冰丝V型剪裁胖次'] },
    '阿库娅': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '神力隐形透明胖次（视觉近乎真空，仅边缘泛着极淡的水蓝微光）', dailyPanties: ['水蓝薄纱半透蕾丝低腰胖次（配淡紫细丝带）', '纯白水滴纹无痕冰丝低腰胖次'] },
    '阿克娅': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '神力隐形透明胖次（视觉近乎真空，仅边缘泛着极淡的水蓝微光）', dailyPanties: ['水蓝薄纱半透蕾丝低腰胖次（配淡紫细丝带）', '纯白水滴纹无痕冰丝低腰胖次'] },
    '花畑佳子': { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（印着小小一串黄色香蕉图案）', dailyPanties: ['鹅黄白条纹纯棉运动低腰胖次', '纯白全棉基础三角胖次（配小蝴蝶结）'] },
    '花田佳子': { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（印着小小一串黄色香蕉图案）', dailyPanties: ['鹅黄白条纹纯棉运动低腰胖次', '纯白全棉基础三角胖次（配小蝴蝶结）'] },
    '佳子': { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（印着小小一串黄色香蕉图案）', dailyPanties: ['鹅黄白条纹纯棉运动低腰胖次', '纯白全棉基础三角胖次（配小蝴蝶结）'] },
  };

  function getCharPhysicalTraits(name) {
    const p = PK_CHAR_PROFILES[name];
    if (p) return p;
    return { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '纯白无痕冰丝包臀低腰胖次（无蝴蝶结）' };
  }

  function hashStr32(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  // 剧情/日程感知：未暴露胖次时按游戏日期与当前场景自然轮换；穿着文本省略下装或袜类时按场景补全（绝不覆盖已有显式描述）
  function resolveDailySceneWardrobe(charName, clothesRaw, underwearRaw, rec, world) {
    const traits = getCharPhysicalTraits(charName);
    const isExposed = Boolean(underwearRaw && underwearRaw !== '未暴露' && !underwearRaw.includes('未暴露') && underwearRaw !== '未知');
    const loc = String(world?.当前地点 || '');
    const timeStr = String(world?.当前时间 || '');
    const statusStr = `${rec?.当前状态 || ''} ${rec?.脸部描写 || ''} ${clothesRaw || ''}`;
    const sceneAll = `${loc} ${timeStr} ${statusStr}`;
    const isSportScene = /(体育|操场|体育馆|跑步|训练|运动|球场|田径|部活|社团训练|体操)/.test(sceneAll);
    const isHomeNight = /(卧室|宿舍|家中|家里|浴室|睡前|深夜|旅馆|酒店)/.test(sceneAll);
    const dateKey = (typeof getGameDateKey === 'function' ? getGameDateKey() : '') || (timeStr.match(/\d{1,2}月\d{1,2}日/)?.[0] || 'day0');

    let effectivePanty = underwearRaw;
    let scenePantyRotated = false;
    if (!isExposed) {
      if (isSportScene && traits.sportPanty) {
        effectivePanty = traits.sportPanty;
        scenePantyRotated = true;
      } else if (Array.isArray(traits.dailyPanties) && traits.dailyPanties.length) {
        const idx = hashStr32(`${dateKey}|${charName}`) % traits.dailyPanties.length;
        effectivePanty = traits.dailyPanties[idx];
        scenePantyRotated = idx > 0;
      } else {
        effectivePanty = traits.defaultPanty;
      }
    }

    let effectiveClothes = String(clothesRaw || '').trim();
    const hasBottomWord = /(百褶|包臀|一步裙|铅笔裙|短裙|长裙|超短裙|裙|短裤|无下装|赤裸下半身|未穿裙)/.test(effectiveClothes);
    const hasLegWord = /(连裤袜|丝袜|黑丝|白丝|肉丝|咖啡|马油|油亮|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜|光腿|赤脚|短袜|船袜|中筒袜|无袜)/.test(effectiveClothes);
    let sceneClothesHint = false;
    if (!hasBottomWord && !hasLegWord && (!effectiveClothes || /(日常着装|常服|校服|制服|运动服|居家服)/.test(effectiveClothes))) {
      if (isSportScene) {
        effectiveClothes = (effectiveClothes ? effectiveClothes + '，' : '') + '经典海豚运动短裤，双腿为白嫩光腿';
        sceneClothesHint = true;
      } else if (isHomeNight) {
        effectiveClothes = (effectiveClothes ? effectiveClothes + '，' : '') + '经典海豚运动短裤，双腿为白嫩光腿';
        sceneClothesHint = true;
      }
    }

    return {
      effectiveClothes: effectiveClothes || clothesRaw,
      effectivePanty,
      isSportScene,
      isHomeNight,
      sceneWardrobeActive: scenePantyRotated || sceneClothesHint,
    };
  }

  // 从 MVU 状态、场景与近期正文中提取当前体表视觉状态（纯外观联动，不生成对话气泡）
  function extractCharRelevantText(storyText, charName) {
    if (!storyText || !charName) return '';
    const shortName = charName.length >= 2 ? charName.slice(-2) : charName;
    const chunks = String(storyText).split(/[\n。！？!?]+/);
    const hits = [];
    for (let i = 0; i < chunks.length; i++) {
      const seg = chunks[i].trim();
      if (!seg) continue;
      if (seg.includes(charName) || (shortName.length >= 2 && seg.includes(shortName))) {
        hits.push(seg);
        if (chunks[i + 1]) hits.push(chunks[i + 1].trim());
      }
    }
    return hits.slice(-14).join(' ');
  }

  function analyzeStoryConditions(charName, rec, world, depth, hypno, storyText = '') {
    const statusTxt = `${rec?.当前状态 || ''} ${rec?.脸部描写 || ''} ${rec?.内衣 || ''} ${rec?.贴身痕迹 || ''}`;
    const hintTxt = `${JSON.stringify(rec?.短期暗示 || '')} ${JSON.stringify(rec?.永久暗示 || '')}`;
    const worldTxt = `${world?.当前地点 || ''} ${world?.当前时间 || ''} ${world?.当前天气 || ''} ${world?.天气 || ''}`;
    const relStory = extractCharRelevantText(storyText, charName);
    const charAll = `${statusTxt} ${hintTxt} ${relStory}`;
    const envAll = `${charAll} ${worldTxt}`;

    const countHits = (text, re) => {
      const m = String(text || '').match(re);
      return m ? m.length : 0;
    };

    const sweatHits = countHits(charAll, /(出汗|微汗|汗湿|香汗|流汗|薄汗|汗珠|燥热|闷热|喘气|刚跑完|发烫|汗津津)/g)
      + countHits(envAll, /(体育课|操场|体育馆|跑步|训练|田径|烈日|盛夏|闷热|酷暑|温泉|私汤|泡汤)/g) * 0.65;
    const rainHits = countHits(charAll, /(淋雨|淋湿|湿透|水珠|打湿|沐浴|刚洗完澡|出浴|浴室|水汽|滴水)/g)
      + countHits(worldTxt, /(雨天|暴雨|阵雨|大雨|小雨|细雨|雷雨|泳池|浴室|温泉|私汤)/g) * 0.7;
    const flushHits = countHits(charAll, /(潮红|发情|情动|酥软|腿软|发软|高潮|事后|余韵|羞耻|敏感|发颤|失神|迷离|春潮|动情|喘息|心跳加速|滚烫|脸红|泛红|软绵)/g);
    const wetHits = countHits(charAll, /(湿润|湿透|水渍|拉丝|滑腻|粘腻|渗湿|流水|晶莹|水光|事后|高潮|潮吹|爱液|湿漉|浸湿|打湿)/g);

    const depthNorm = Math.max(0, Math.min(1, (depth - 55) / 80));
    const hypnoBase = hypno >= 85 ? 0.18 : 0;
    const sweat = Math.max(0, Math.min(1, sweatHits * 0.42));
    const rainWet = Math.max(0, Math.min(1, rainHits * 0.46));
    const arousalFlush = Math.max(0, Math.min(1, flushHits * 0.34 + depthNorm * 0.48 + hypnoBase));
    const wetBoost = Math.max(0, Math.min(1, wetHits * 0.38 + depthNorm * 0.58 + (flushHits >= 2 ? 0.22 : 0)));

    const fingerMarks = /(指印|掐痕|捏红|勒痕|巴掌印|红痕|抓痕|握痕|轻触微红)/.test(charAll);
    const kissMark = /(吻痕|草莓|咬痕|牙印|吸红)/.test(charAll);
    const bandAid = /(创可贴|擦伤|贴布|磕伤)/.test(charAll)
      || ((charName === '犬冢夏美' || charName === '夏美') && /(操场|体育|跑步|训练)/.test(envAll));

    const tags = [];
    if (rainWet >= 0.35) tags.push('🌧️ 雨水微湿');
    if (sweat >= 0.35) tags.push('✨ 运动微汗');
    if (arousalFlush >= 0.48) tags.push('💗 潮热余韵');
    if (wetBoost >= 0.45) tags.push('💧 润泽水痕');
    if (fingerMarks) tags.push('🖐️ 肌肤红痕');
    if (kissMark) tags.push('💋 隐约吻痕');
    if (bandAid) tags.push('🩹 腿侧创可贴');

    return { sweat, rainWet, arousalFlush, wetBoost, fingerMarks, kissMark, bandAid, tags };
  }

  // 供羁绊档案「穿着」页与窥视引擎共用的腿部解析函数（先提取腿部/袜类分句，防止“白色衬衫/运动短袖”跨逗号误匹配）
  function parseLegwear(clothesText, underwearText) {
    const c = String(clothesText || '');
    const all = c + ' ' + String(underwearText || '');
    const dMatch = all.match(/(\d{1,2})\s*[dD]/);
    const legSegRe = /连裤袜|丝袜|黑丝|白丝|肉丝|灰丝|咖啡|摩卡|棕丝|马油|油亮|油光|亮面|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜|光腿|赤脚|短袜|船袜|中筒袜|无袜/;
    const segs = c.split(/[，,；;。]+/).map(s => s.trim()).filter(Boolean);
    const legSegs = segs.filter(s => legSegRe.test(s));
    const lc = legSegs.length ? legSegs.join('，') : c;

    const hasLong = /连裤袜|丝袜|黑丝|白丝|肉丝|灰丝|咖啡|摩卡|棕丝|马油|油亮|油光|亮面|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜/.test(lc);

    let id = 'bare';
    if (!hasLong || (/短袜|船袜|中筒袜|光腿|赤脚|无袜/.test(lc) && !/连裤袜|过膝|大腿袜|长筒袜|吊带袜|黑丝|白丝|肉丝|咖啡|马油|油亮|渔网|网袜/.test(lc))) {
      id = 'bare';
    } else if (/渔网|网袜/.test(lc)) {
      id = 'fishnet_black';
    } else if (/马油|油亮|油光|亮面/.test(lc)) {
      id = /肉|肤/.test(lc) ? 'oiled_skin' : 'oiled_black';
    } else if (/吊带/.test(lc)) {
      id = 'garter_black';
    } else if (/过膝|大腿袜|长筒袜/.test(lc)) {
      if (/金边|紫褐/.test(lc)) id = 'thigh_purple_gold';
      else if (/三道杠|条纹|运动/.test(lc)) id = 'thigh_sport';
      else if (/白/.test(lc)) id = 'thigh_white';
      else id = 'garter_black';
    } else if (/咖啡|摩卡|棕/.test(lc)) {
      id = 'brown_tights';
    } else if (/肉丝|肤色/.test(lc)) {
      id = 'skin_tights';
    } else if (/黑丝|透肉黑/.test(lc)) {
      id = 'black_tights';
    } else if (/白丝|纯白[^，,；;。]*(?:连裤|丝袜)|白色[^，,；;。]*(?:连裤|丝袜)/.test(lc)) {
      id = 'white_tights';
    } else {
      id = 'black_tights';
    }

    const meta = PK_STOCKINGS.find(s => s.id === id) || PK_STOCKINGS[0];
    const denier = dMatch ? Math.max(5, Math.min(85, Number(dMatch[1]))) : meta.d;
    const gloss = meta.g;
    let dropL = 0, dropR = 0;
    if (/左腿.*(?:脱|褪)/.test(c)) { dropL = 1.06; dropR = 0; }
    else if (/右腿.*(?:脱|褪)/.test(c)) { dropR = 1.06; dropL = 0; }
    else if (/丝袜.*(?:褪至|半褪)/.test(c)) { dropL = 0.56; dropR = 0.56; }
    else if (/丝袜.*(?:已脱|脱掉)/.test(c)) { dropL = 1.06; dropR = 1.06; }

    return { id, type: id, label: meta.label, isTights: meta.isTights, denier, gloss, dropL, dropR };
  }

  // 解析下装（支持运动/休闲短裤、长裙、短裙、超短裙及无下装，统一由 PeekBottomsModule 提供配置）
  function parseSkirtFromClothes(clothesText) {
    const c = String(clothesText || '');
    const pick = id => PK_BOTTOMS.find(s => s.id === id) || PK_BOTTOMS[0];
    if (/无下装|赤裸下半身|未穿裙/.test(c)) return pick('none');
    if (/海豚.*短裤|运动短裤/.test(c)) return pick('short_dolphin');
    if (/牛仔短裤|毛边.*短裤/.test(c)) return pick('short_denim');
    if (/体操短裤|学院.*短裤/.test(c)) return pick('short_gym');
    if (/哥特.*长裙|多层长裙/.test(c)) return pick('maxi_goth');
    if (/学院.*长裙|折褶长裙/.test(c)) return pick('maxi_acad');
    if (/网球.*裙/.test(c)) return pick('mini_tennis');
    if (/朋克.*裙|皮带.*超短裙/.test(c)) return pick('mini_punk');
    if (/高腰系带.*包臀|米色.*包臀|杏色.*包臀/.test(c)) return pick('short_belt_pencil');
    if (/水手.*百褶|经典水手/.test(c)) return pick('short_sailor');
    if (/包臀|一步裙|及膝.*裙|西装裙|铅笔裙/.test(c)) {
      if (/酒红|红/.test(c)) return pick('pencil_wine');
      return pick('pencil_dark');
    }
    if (/亮绿.*腰带|辣妹/.test(c)) return pick('jk_gyaru');
    if (/藏青|海军|深蓝.*裙/.test(c)) return pick('jk_navy');
    if (/红.*裙|酒红.*裙|暗红/.test(c)) return pick('jk_red');
    if (/黑.*百褶|黑.*短裙/.test(c)) return pick('jk_black');
    return pick('jk_white');
  }

  function parsePantyFromText(pantyText) {
    const p = String(pantyText || '');
    if (/真空|未穿胖次|没穿胖次|无胖次/.test(p)) {
      return { pantyType: 'commando', pantyColor: 'pure_white', sheer: 0, stripped: false };
    }
    let pantyType = 'classic_clean';
    if (/南瓜.*平角|荷叶.*南瓜/.test(p)) pantyType = 'pumpkin_boxer';
    else if (/体操.*平角|四角体操/.test(p)) pantyType = 'gym_boxer';
    else if (/蕾丝.*平角/.test(p)) pantyType = 'lace_boyshort';
    else if (/平角|四角|运动|安全裤/.test(p)) pantyType = 'sport_boxer';
    else if (/交叉.*多带|多带镂空/.test(p)) pantyType = 'criss_cross_brief';
    else if (/侧绑带.*丁字|蝴蝶结.*丁字/.test(p)) pantyType = 'thong_sidetie';
    else if (/蕾丝.*丁字/.test(p)) pantyType = 'thong_lace';
    else if (/细带|双带|金环|丁字|高叉/.test(p) && /环|交叉|双带/.test(p)) pantyType = 'string_high';
    else if (/丁字|T-back/i.test(p)) pantyType = 'thong_classic';
    else if (/哥特/.test(p)) pantyType = 'gothic_lace';
    else if (/刺绣.*网纱|网纱轻透/.test(p)) pantyType = 'tulle_embroider';
    else if (/镂空薄纱|薄纱拼接/.test(p)) pantyType = 'mesh_lace_brief';
    else if (/荷叶|花边|波点|软萌/.test(p)) pantyType = 'frill_cute';
    else if (/系带|绑带|系结/.test(p)) pantyType = 'side_tie';
    else if (/缎面|真丝|丝绸/.test(p)) pantyType = 'satin_bow';
    else if (/蕾丝|花卉/.test(p)) pantyType = 'lace_brief';

    let pantyColor = 'pure_white';
    if (/酒红|暗红|绯红/.test(p)) pantyColor = 'wine_red';
    else if (/黑/.test(p)) pantyColor = 'black_noir';
    else if (/艳粉|桃粉|玫红/.test(p)) pantyColor = 'hot_pink';
    else if (/粉|樱/.test(p)) pantyColor = 'sakura_pink';
    else if (/条纹|蓝/.test(p)) pantyColor = 'sky_stripe';
    else if (/紫|丁香/.test(p)) pantyColor = 'lavender';
    else if (/绿|鼠尾草/.test(p)) pantyColor = 'sage_mint';
    else if (/黄|柠檬/.test(p)) pantyColor = 'lemon_cream';
    else if (/杏|桃|奶油|米/.test(p)) pantyColor = 'peach_milk';

    const sheer = /全透明|极薄透视/.test(p) ? 62 : (/半透|薄纱|透视|蕾丝|网纱/.test(p) ? 38 : 6);
    const stripped = /褪至|褪下|滑落/.test(p);
    return { pantyType, pantyColor, sheer, stripped };
  }

  // 修改任意角色的 MVU stat_data 变量（用于催眠度100换装写回 & 催眠窥视发现胖次写回）
  async function mutateMvuCharRecord(charName, mutatorFn) {
    if (!charName) return false;
    const isFixed = FIXED_CHAR_NAMES.includes(charName);
    let synced = false;
    try {
      if (typeof Mvu !== 'undefined' && typeof Mvu.getMvuData === 'function' && typeof Mvu.replaceMvuData === 'function') {
        const msgId = typeof getLastMessageId === 'function' ? getLastMessageId() : 'latest';
        const data = Mvu.getMvuData({ type: 'message', message_id: msgId });
        if (data && data.stat_data) {
          const rec = isFixed ? data.stat_data[charName] : data.stat_data.其他角色?.[charName];
          if (rec && typeof rec === 'object') {
            mutatorFn(rec);
            await Mvu.replaceMvuData(data, { type: 'message', message_id: msgId });
            synced = true;
          }
        }
      }
    } catch (e) {
      console.warn('[AndroidPhone] mutateMvuCharRecord replaceMvuData 失败:', e);
    }
    if (!synced) {
      try {
        if (typeof updateVariablesWith === 'function') {
          await updateVariablesWith(vars => {
            if (!vars.stat_data) return vars;
            const rec = isFixed ? vars.stat_data[charName] : vars.stat_data.其他角色?.[charName];
            if (rec && typeof rec === 'object') mutatorFn(rec);
            return vars;
          }, { type: 'chat' });
          synced = true;
        }
      } catch (e) {
        console.warn('[AndroidPhone] mutateMvuCharRecord updateVariablesWith 失败:', e);
      }
    }
    const localRec = getCharRecord(charName);
    if (localRec) mutatorFn(localRec);
    try { ctx.lastMvuSnapshot = getMvuSnapshotSafe(getStatData()); } catch {}
    return synced;
  }

  function replaceStockingClauseInClothes(oldClothes, newStockingMvuText) {
    const raw = String(oldClothes || '').trim();
    if (!raw) return '白色衬衫，白色百褶短裙，双腿穿着' + newStockingMvuText;
    const cleaned = raw.replace(/配黑色运动打底短裤/g, '');
    const parts = cleaned.split(/([，；])/);
    let replaced = false;
    const legRe = /(?:连裤袜|丝袜|黑丝|白丝|肉丝|咖啡|马油|过膝|大腿袜|长筒袜|吊带袜|渔网|网袜|光腿|短袜|船袜)/;
    const upperOrSkirtRe = /(?:外套|西服|西装|衬衫|衬衣|背心|马甲|领带|领结|百褶|包臀|短裙)/;

    for (let i = 0; i < parts.length; i += 2) {
      const seg = parts[i];
      if (legRe.test(seg) && !upperOrSkirtRe.test(seg)) {
        // 若原句同时带了鞋子（如“白色运动短袜与跑鞋”），保留鞋履部分
        const shoeMatch = seg.match(/(?:与|配|及)?([^，；与配及]*(?:皮鞋|高跟鞋|跑鞋|球鞋|靴|鞋))$/);
        const shoeSuffix = shoeMatch ? ('，' + shoeMatch[1]) : '';
        parts[i] = (newStockingMvuText === '白嫩光腿' ? '双腿为白嫩光腿' : ('双腿穿着' + newStockingMvuText)) + shoeSuffix;
        replaced = true;
        break;
      }
    }
    if (replaced) return parts.join('');
    // 原穿着未提及袜子时，插在裙子后面或末尾
    const phrase = newStockingMvuText === '白嫩光腿' ? '双腿为白嫩光腿' : ('双腿穿着' + newStockingMvuText);
    for (let i = 0; i < parts.length; i += 2) {
      if (/裙/.test(parts[i])) {
        parts[i] = parts[i] + '，' + phrase;
        return parts.join('');
      }
    }
    return cleaned + '，' + phrase;
  }

  function buildStandardPantyMvuText(typeId, colorId) {
    if (typeId === 'commando') return '真空未穿胖次';
    const tObj = PK_PANTY_TYPES.find(t => t.id === typeId) || PK_PANTY_TYPES[1];
    const cObj = PK_PANTY_COLORS.find(c => c.id === colorId) || PK_PANTY_COLORS[0];
    return cObj.label + tObj.mvuText;
  }

  function replaceBottomClauseInClothes(oldClothes, newBottomLabel) {
    const raw = String(oldClothes || '').trim();
    if (!raw) return '白色衬衫，' + newBottomLabel;
    const parts = raw.split(/([，；])/);
    const botRe = /(?:百褶|包臀|一步裙|铅笔裙|短裙|长裙|超短裙|牛仔短裤|运动短裤|海豚.*短裤|体操短裤|短裤|无下装)/;
    for (let i = 0; i < parts.length; i += 2) {
      if (botRe.test(parts[i])) {
        parts[i] = newBottomLabel === '无下装(无裙)' ? '无下装' : newBottomLabel;
        return parts.join('');
      }
    }
    return raw + '，' + (newBottomLabel === '无下装(无裙)' ? '无下装' : newBottomLabel);
  }

  async function applyPeekWardrobeCustomization(charName, { stockingId, pantyTypeId, pantyColorId, bottomId }) {
    const rec = getCharRecord(charName);
    if (!rec) return;
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    if (hypno < 100) return;

    const curPanty = String(rec.内衣 || '');
    const traits = getCharPhysicalTraits(charName);
    const parsedP = parsePantyFromText(curPanty && curPanty !== '未暴露' ? curPanty : traits.defaultPanty);

    const nextPType = pantyTypeId || parsedP.pantyType;
    const nextPCol = pantyColorId || parsedP.pantyColor;

    await mutateMvuCharRecord(charName, target => {
      if (stockingId) {
        const stMeta = PK_STOCKINGS.find(s => s.id === stockingId) || PK_STOCKINGS[0];
        target.当前穿着 = replaceStockingClauseInClothes(target.当前穿着, stMeta.mvuText);
      }
      if (bottomId) {
        const bMeta = PK_BOTTOMS.find(s => s.id === bottomId) || PK_BOTTOMS[0];
        target.当前穿着 = replaceBottomClauseInClothes(target.当前穿着, bMeta.label);
      }
      if (pantyTypeId || pantyColorId) {
        target.内衣 = buildStandardPantyMvuText(nextPType, nextPCol);
      }
      if (stockingId || pantyTypeId || pantyColorId || bottomId) {
        delete target.贴身痕迹;
      }
    });

    const pose = state.peekPose[charName] || (state.peekPose[charName] = {});
    if (bottomId) {
      state.peekKeepLifted = false;
      pose.skirtPinned = false;
    } else {
      state.peekKeepLifted = true;
      pose.skirtPinned = true;
    }
    if (stockingId) { pose.hoseTargetL = 0; pose.hoseTargetR = 0; pose.hoseTears = []; }
    if (pantyTypeId || pantyColorId) { pose.pantyTargetL = 0; pose.pantyTargetR = 0; }
    pose.skinTouchCount = 0;
    pose.mvuTrace = '';
    state.peekSyncNotice = '✓ 已植入换装暗示并同步更新角色变量';
    render();
  }

  let _peekTraceTimer = null;
  let _lastSyncedTraceByChar = {};

  async function syncPeekTraceToMvu(charName, traceText) {
    const clean = String(traceText || '').trim();
    if (!charName) return false;
    if (_lastSyncedTraceByChar[charName] === clean) return true;
    _lastSyncedTraceByChar[charName] = clean;
    return mutateMvuCharRecord(charName, target => {
      if (clean) target.贴身痕迹 = clean;
      else delete target.贴身痕迹;
    });
  }

  async function resetPeekCharTraces(charName) {
    if (!charName) return;
    if (!state.peekPose) state.peekPose = {};
    state.peekPose[charName] = {
      skirtPinned: false,
      hoseTargetL: 0,
      hoseTargetR: 0,
      pantyTargetL: 0,
      pantyTargetR: 0,
      hoseTears: [],
      skinTouchCount: 0,
      mvuTrace: '',
    };
    state.peekKeepLifted = false;
    _lastSyncedTraceByChar[charName] = '';
    await mutateMvuCharRecord(charName, target => { delete target.贴身痕迹; });
    render();
  }

  let _peekStripCleanup = null;
  let _peekAsideTimer = null;

  function playPeekTone(kind) {
    try {
      let ac = typeof _bridge.getSharedAudioCtx === 'function' ? _bridge.getSharedAudioCtx() : null;
      if (!ac) {
        const AC = (ctx.uiWin && (ctx.uiWin.AudioContext || ctx.uiWin.webkitAudioContext)) || window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!ctx.peekAudioCtx) ctx.peekAudioCtx = new AC();
        if (ctx.peekAudioCtx.state === 'suspended') ctx.peekAudioCtx.resume().catch(() => {});
        ac = ctx.peekAudioCtx;
      }
      if (!ac) return;
      const now = ac.currentTime;
      if (kind === 'silk' || kind === 'skirt') {
        const dur = kind === 'silk' ? 0.045 : 0.065;
        const len = Math.floor(ac.sampleRate * dur);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
        const src = ac.createBufferSource(); src.buffer = buf;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'silk' ? 2850 : 1500;
        const g = ac.createGain();
        g.gain.setValueAtTime(kind === 'silk' ? 0.02 : 0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
      } else if (kind === 'snap') {
        const osc = ac.createOscillator(); const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.09);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g).connect(ac.destination);
        osc.start(now); osc.stop(now + 0.12);
      } else if (kind === 'strain') {
        // High-tension taut nylon fiber creak warning
        const dur = 0.09;
        const len = Math.floor(ac.sampleRate * dur);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          d[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(i * 0.18));
        }
        const src = ac.createBufferSource(); src.buffer = buf;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(3200, now); bp.frequency.linearRampToValueAtTime(4800, now + dur); bp.Q.value = 3.2;
        const g = ac.createGain(); g.gain.setValueAtTime(0.028, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
      } else if (kind === 'rip') {
        // Authentic crisp nylon tearing sound ("ssshhhk-rrip!")
        const dur = 0.24;
        const len = Math.floor(ac.sampleRate * dur);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI), 0.7) * Math.exp(-t * 2.1);
          const grain = 0.55 + 0.45 * Math.sin(i * 0.11 + Math.sin(i * 0.017) * 6);
          d[i] = (Math.random() * 2 - 1) * env * grain;
        }
        const src = ac.createBufferSource(); src.buffer = buf;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.setValueAtTime(4400, now);
        bp.frequency.exponentialRampToValueAtTime(1650, now + dur);
        bp.Q.value = 1.4;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.085, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
      }
    } catch {}
  }

  function renderPeekApp() {
    const dynamicNames = getOtherCharNames();
    const allNames = [...FIXED_CHAR_NAMES, ...dynamicNames];
    if (!state.peekCharName || !allNames.includes(state.peekCharName)) {
      state.peekCharName = allNames[0] || '鹦川流衣';
    }
    const name = state.peekCharName;
    const rec = getCharRecord(name) || {};
    const world = (typeof getStatData === 'function' ? getStatData()?.世界 : state.statData?.世界) || {};
    const hypno = Math.max(0, Math.min(100, Number(rec.催眠度) || 0));
    const depth = Math.max(0, Math.min(150, Number(rec.催眠深度) || 0));
    const clothesRaw = String(rec.当前穿着 || '').trim();
    const underwearRaw = String(rec.内衣 || '未暴露').trim();
    const traits = getCharPhysicalTraits(name);

    const isExposedInMvu = Boolean(underwearRaw && underwearRaw !== '未暴露' && !underwearRaw.includes('未暴露') && underwearRaw !== '未知');
    const canLiftSkirt = isExposedInMvu || depth >= 40 || hypno >= 60;
    const canPeelHose = canLiftSkirt;
    const canStripPanty = depth > 100 || hypno >= 100;
    const canCustomWardrobe = hypno >= 100;

    const dynWardrobe = resolveDailySceneWardrobe(name, clothesRaw, underwearRaw, rec, world);
    const effectiveClothes = dynWardrobe.effectiveClothes;
    const effectivePantyText = dynWardrobe.effectivePanty;
    const leg = parseLegwear(effectiveClothes, effectivePantyText);
    const pt = parsePantyFromText(effectivePantyText);
    const curBottom = parseSkirtFromClothes(effectiveClothes);
    const bodyLabel = traits.bodyType === 'curvy' ? '丰腴' : ((traits.bodyType === 'petite' || traits.bodyType === 'slender') ? '娇小' : '正常');
    const cond = analyzeStoryConditions(name, rec, world, depth, hypno, '');
    const curTrace = String(rec.贴身痕迹 || state.peekPose?.[name]?.mvuTrace || '').trim();
    const condTagsHtml = (cond.tags.length || dynWardrobe.sceneWardrobeActive)
      ? `<div id="st-peek-cond-row" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">
          ${dynWardrobe.sceneWardrobeActive && !isExposedInMvu ? `<span style="font-size:10px;padding:1px 6px;border-radius:999px;background:#F3E8FF;color:#7C3AED;font-weight:700;">🎀 场景穿搭</span>` : ''}
          ${cond.tags.map(t => `<span style="font-size:10px;padding:1px 6px;border-radius:999px;background:#FDF2F8;color:#BE185D;font-weight:700;">${esc(t)}</span>`).join('')}
        </div>`
      : `<div id="st-peek-cond-row" style="display:none;flex-wrap:wrap;gap:4px;margin-top:6px;"></div>`;
    const traceRowHtml = `
      <div id="st-peek-trace-row" style="${curTrace ? 'display:flex;' : 'display:none;'}align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px dashed #F1E4F5;">
        <span id="st-peek-trace-txt" style="font-size:10.5px;color:#059669;font-weight:700;line-height:1.35;">${curTrace ? '🔗 已同步主线：' + esc(curTrace) : ''}</span>
        <button type="button" class="pk-wchip" style="padding:2px 7px;font-size:10px;flex-shrink:0;" data-pk-reset-traces="1">整理复原</button>
      </div>`;

    const charStripHtml = allNames.map(cn => {
      const r = getCharRecord(cn) || {};
      const hy = Math.max(0, Math.min(100, Number(r.催眠度) || 0));
      const dp = Math.max(0, Math.min(150, Number(r.催眠深度) || 0));
      const uw = String(r.内衣 || '未暴露');
      const exp = uw && uw !== '未暴露' && !uw.includes('未暴露') && uw !== '未知';
      const unlocked = exp || dp >= 40 || hy >= 60;
      const avaUrl = state.avatars?.[cn] || DEFAULT_AVATARS[cn] || '';
      const badge = hy >= 100 ? '💜100' : unlocked ? '✨' : '🔒';
      return `
        <button type="button" class="pk-char-pill ${cn === name ? 'active' : ''}" data-pk-char="${esc(cn)}">
          <div class="pk-pill-ava" style="background:${getCharColor(cn)};">
            ${avaUrl ? `<img class="wx-avatar-img" src="${esc(avaUrl)}" alt="${esc(cn)}" data-fb-text="${esc(cn[0] || '角')}">` : esc(cn[0] || '角')}
          </div>
          <span class="pk-pill-name">${esc(cn)}</span>
          <span class="pk-pill-dot">${badge}</span>
        </button>`;
    }).join('');

    let wardrobeHtml = '';
    if (canCustomWardrobe) {
      wardrobeHtml = `
        <div class="pk-wardrobe-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="font-size:11.5px;font-weight:800;color:#BE185D;">👗 专属贴身支配（催眠度 100 已解锁）</span>
            <button type="button" class="pk-wchip pink ${state.peekWardrobeOpen ? 'active' : ''}" data-pk-toggle-wardrobe="1">
              ${state.peekWardrobeOpen ? '收起衣橱' : '更换丝袜/胖次'}
            </button>
          </div>
          ${state.peekSyncNotice ? `<div style="font-size:10.5px;color:#059669;font-weight:700;margin-top:4px;">${esc(state.peekSyncNotice)}</div>` : ''}
          ${state.peekWardrobeOpen ? `
            <div style="margin-top:8px;">
              <div style="font-size:10.5px;font-weight:700;color:#475569;">1. 指定丝袜材质（自动同步当前穿着变量）</div>
              <div class="pk-chip-wrap">
                ${PK_STOCKINGS.map(s => `<button type="button" class="pk-wchip ${s.id === leg.id ? 'active' : ''}" data-pk-set-stocking="${s.id}">${esc(s.label)}</button>`).join('')}
              </div>
              <div style="font-size:10.5px;font-weight:700;color:#475569;margin-top:8px;">2. 指定胖次剪裁（可选真空）</div>
              <div class="pk-chip-wrap">
                ${PK_PANTY_TYPES.map(t => `<button type="button" class="pk-wchip pink ${t.id === pt.pantyType ? 'active' : ''}" data-pk-set-panty-type="${t.id}">${esc(t.label)}</button>`).join('')}
              </div>
              ${pt.pantyType !== 'commando' ? `
                <div style="font-size:10.5px;font-weight:700;color:#475569;margin-top:8px;">3. 指定胖次颜色</div>
                <div class="pk-chip-wrap">
                  ${PK_PANTY_COLORS.map(c => `<button type="button" class="pk-wchip ${c.id === pt.pantyColor ? 'active' : ''}" data-pk-set-panty-col="${c.id}">${esc(c.label)}</button>`).join('')}
                </div>
              ` : ''}
              <div style="font-size:10.5px;font-weight:700;color:#475569;margin-top:8px;">4. 指定下装（短裤 / 长裙 / 短裙 / 超短裙）</div>
              <div class="pk-chip-wrap">
                ${PK_BOTTOMS.map(b => `<button type="button" class="pk-wchip ${b.id === curBottom.id ? 'active' : ''}" data-pk-set-bottom="${b.id}">${esc(b.label)}</button>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>`;
    } else {
      wardrobeHtml = `
        <div class="pk-info-card" style="background:#F8FAFC;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:11px;color:#64748B;font-weight:600;">🔒 催眠度达 100 可自由指定丝袜与胖次</span>
          <span style="font-size:11px;font-weight:800;color:#7C3AED;">${hypno} / 100</span>
        </div>`;
    }

    return `
      <div class="pk-app">
        <div class="pk-header">
          <div class="ch-head-left">
            <button class="ch-back-btn" data-open-app="home">${ICONS.back}</button>
            <div>
              <div class="ch-title">私密窥视</div>
              <div class="ch-sub-lbl">${esc(name)} · ${bodyLabel}体态 · 催眠度 ${hypno}% · 深度 ${depth}</div>
            </div>
          </div>
          <button class="ch-top-pill" data-refresh-mvu="1">↻ 同步</button>
        </div>

        <div class="pk-scroll">
          <div class="pk-strip-wrap">
            <button type="button" id="st-pk-strip-prev" class="pk-strip-nav" data-pk-strip-nav="-1" title="向左翻角色">‹</button>
            <div id="st-pk-char-strip" class="pk-char-strip">${charStripHtml}</div>
            <button type="button" id="st-pk-strip-next" class="pk-strip-nav" data-pk-strip-nav="1" title="向右翻角色">›</button>
          </div>

          <div class="pk-stage-card">
            <div id="st-peek-stage" class="pk-stage-box"
                 data-char="${esc(name)}"
                 data-hypno="${hypno}"
                 data-depth="${depth}"
                 data-can-lift="${canLiftSkirt ? '1' : '0'}"
                 data-can-hose="${canPeelHose ? '1' : '0'}"
                 data-can-strip="${canStripPanty ? '1' : '0'}"
                 data-exposed="${isExposedInMvu ? '1' : '0'}"
                 data-clothes="${esc(effectiveClothes)}"
                 data-panty="${esc(effectivePantyText)}"
                 data-cond-json="${esc(JSON.stringify(cond))}">
              <div class="pk-hud-top">
                <span id="st-peek-badge" class="pk-hud-tag">
                  ${canLiftSkirt ? '▲ 按住裙摆向上掀(支持单角斜掀)' : '🔒 戒备中 · 需窥见隐私或深度≥40'}
                </span>
              </div>
              <canvas id="st-peek-canvas" class="pk-canvas"></canvas>
            </div>

            <div class="pk-quick-bar">
              <button type="button" id="st-pk-btn-skirt" class="pk-qbtn pri" ${canLiftSkirt ? '' : 'disabled'}>
                ${canLiftSkirt ? '掀开裙摆' : '防线未破'}
              </button>
              <button type="button" id="st-pk-btn-hose" class="pk-qbtn" ${leg.id !== 'bare' && canPeelHose ? '' : 'disabled'}>
                ${leg.id === 'bare' ? '当前光腿' : canPeelHose ? '脱下丝袜' : '防线未破'}
              </button>
              <button type="button" id="st-pk-btn-panty" class="pk-qbtn" ${pt.pantyType !== 'commando' && canLiftSkirt ? '' : 'disabled'}>
                ${pt.pantyType === 'commando' ? '真空未穿' : canStripPanty ? '褪下胖次' : '深度>100可褪'}
              </button>
            </div>
          </div>

          <div class="pk-info-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;">
              <span style="font-size:11px;font-weight:800;color:#DB2777;">${isExposedInMvu ? '🔓 已记录贴身隐私' : '🔒 当前贴身状态'}</span>
              <span id="st-peek-tags" style="font-size:10.5px;font-weight:700;color:#7C3AED;">${esc(bodyLabel + ' · ' + leg.label)}</span>
            </div>
            <div id="st-peek-desc" style="font-size:11.5px;color:#475569;line-height:1.45;">
              ${isExposedInMvu
                ? esc(underwearRaw)
                : canLiftSkirt
                  ? '处于催眠破防状态，向上掀起裙摆即可窥探并记录今日胖次…'
                  : '当前意识戒备，裙摆被严密护住。在正文中设法窥见或将催眠深度推至 40 以上即可掀开。'}
            </div>
            ${condTagsHtml}
            ${traceRowHtml}
          </div>

          ${wardrobeHtml}
        </div>
      </div>`;
  }

  function cleanupPeek() {
    if (_bridge.peekAnimRaf) { cancelAnimationFrame(_bridge.peekAnimRaf); _bridge.peekAnimRaf = 0; }
    if (_peekAsideTimer) { clearTimeout(_peekAsideTimer); _peekAsideTimer = null; }
    if (_peekTraceTimer) { clearTimeout(_peekTraceTimer); _peekTraceTimer = null; }
    if (typeof _peekStripCleanup === 'function') {
      try { _peekStripCleanup(); } catch {}
      _peekStripCleanup = null;
    }
  }

  function bindGarmentMiniGame() {
    cleanupPeek();
    const stage = $id('st-peek-stage');
    const canvas = $id('st-peek-canvas');
    if (!stage || !canvas) return;

    // 顶部角色条支持 PC 滚轮横向滚动、鼠标/触屏按住拖拽滑动、以及左右箭头点击翻页
    const charStrip = $id('st-pk-char-strip');
    if (charStrip) {
      charStrip.addEventListener('wheel', ev => {
        if (Math.abs(ev.deltaY) >= Math.abs(ev.deltaX) && ev.deltaY !== 0) {
          ev.preventDefault();
          charStrip.scrollLeft += ev.deltaY;
        }
      }, { passive: false });

      let stripDown = false, stripPid = null, stripStartX = 0, stripStartScroll = 0, stripDragged = false;
      const onStripMove = ev => {
        if (!stripDown || (stripPid !== null && ev.pointerId !== stripPid)) return;
        const dx = ev.clientX - stripStartX;
        if (Math.abs(dx) > 4) stripDragged = true;
        charStrip.scrollLeft = stripStartScroll - dx;
      };
      const detachStripListeners = () => {
        stripDown = false;
        stripPid = null;
        charStrip.classList.remove('dragging');
        if (_bridge.uiWin) {
          _bridge.uiWin.removeEventListener('pointermove', onStripMove);
          _bridge.uiWin.removeEventListener('pointerup', onStripUp);
          _bridge.uiWin.removeEventListener('pointercancel', onStripUp);
        }
      };
      const onStripUp = ev => {
        if (!stripDown || (stripPid !== null && ev && ev.pointerId !== stripPid)) return;
        detachStripListeners();
        if (stripDragged) setTimeout(() => { stripDragged = false; }, 0);
      };
      _peekStripCleanup = detachStripListeners;
      charStrip.addEventListener('pointerdown', ev => {
        if (ev.button && ev.button !== 0) return;
        stripDown = true;
        stripPid = ev.pointerId;
        stripDragged = false;
        stripStartX = ev.clientX;
        stripStartScroll = charStrip.scrollLeft;
        charStrip.classList.add('dragging');
        if (_bridge.uiWin) {
          _bridge.uiWin.addEventListener('pointermove', onStripMove);
          _bridge.uiWin.addEventListener('pointerup', onStripUp);
          _bridge.uiWin.addEventListener('pointercancel', onStripUp);
        }
      });
      charStrip.addEventListener('click', ev => {
        if (stripDragged) { ev.preventDefault(); ev.stopPropagation(); stripDragged = false; }
      }, true);

    }

    const badgeEl = $id('st-peek-badge');
    const zoneEl = $id('st-peek-zone');
    const descEl = $id('st-peek-desc');
    const btnSkirt = $id('st-pk-btn-skirt');
    const btnHose = $id('st-pk-btn-hose');
    const btnPanty = $id('st-pk-btn-panty');

    const charName = stage.dataset.char || '鹦川流衣';
    const depth = Number(stage.dataset.depth) || 0;
    const canLift = stage.dataset.canLift === '1';
    const canHose = stage.dataset.canHose === '1';
    const canStrip = stage.dataset.canStrip === '1';
    let alreadyExposed = stage.dataset.exposed === '1';

    const clothesRaw = stage.dataset.clothes || '';
    const pantyRaw = stage.dataset.panty || '';
    const traits = getCharPhysicalTraits(charName);
    const legParsed = parseLegwear(clothesRaw, pantyRaw);
    const skirtCfg = parseSkirtFromClothes(clothesRaw);
    const pantyParsed = parsePantyFromText(pantyRaw);

    const W = 372, H = 444, SS = 2, SW = W * SS, SH = H * SS;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min((_bridge.uiWin && _bridge.uiWin.devicePixelRatio) || 1, 2.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const skinCache = _bridge.uiDoc.createElement('canvas');
    skinCache.width = SW; skinCache.height = SH;
    const skinCacheCtx = skinCache.getContext('2d');

    const hoseBaseCache = _bridge.uiDoc.createElement('canvas');
    hoseBaseCache.width = SW; hoseBaseCache.height = SH;
    const hoseBaseCtx = hoseBaseCache.getContext('2d');

    const hoseSpecCache = _bridge.uiDoc.createElement('canvas');
    hoseSpecCache.width = SW; hoseSpecCache.height = SH;
    const hoseSpecCtx = hoseSpecCache.getContext('2d');

    const hoseCompCache = _bridge.uiDoc.createElement('canvas');
    hoseCompCache.width = SW; hoseCompCache.height = SH;
    const hoseCompCtx = hoseCompCache.getContext('2d');

    function makeLacePattern(strokeCol, fillCol, accentCol) {
      const t = _bridge.uiDoc.createElement('canvas');
      t.width = 48; t.height = 48;
      const lc = t.getContext('2d');
      // Ultra-fine hexagonal tulle net
      lc.strokeStyle = strokeCol;
      lc.lineWidth = 0.55;
      lc.globalAlpha = 0.45;
      for (let y = -12; y <= 60; y += 12) {
        for (let x = -12; x <= 60; x += 12) {
          const ox = ((Math.round(y / 12) & 1) ? 6 : 0);
          lc.beginPath();
          lc.moveTo(x + ox, y);
          lc.lineTo(x + ox + 6, y + 6);
          lc.lineTo(x + ox, y + 12);
          lc.lineTo(x + ox - 6, y + 6);
          lc.closePath();
          lc.stroke();
        }
      }
      // Delicate floral Chantilly medallion + vine scrolls (tiled seamlessly at center & corners)
      const drawBlossom = (cx, cy, r) => {
        lc.globalAlpha = 0.82;
        lc.fillStyle = fillCol;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
          lc.save();
          lc.translate(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
          lc.rotate(a);
          lc.beginPath();
          lc.ellipse(0, 0, r * 0.62, r * 0.36, 0, 0, Math.PI * 2);
          lc.fill();
          lc.restore();
        }
        lc.globalAlpha = 0.92;
        lc.strokeStyle = accentCol || strokeCol;
        lc.lineWidth = 0.7;
        lc.beginPath(); lc.arc(cx, cy, r * 0.30, 0, Math.PI * 2); lc.stroke();
        lc.fillStyle = accentCol || fillCol;
        lc.beginPath(); lc.arc(cx, cy, r * 0.16, 0, Math.PI * 2); lc.fill();
        // Tiny leaves
        lc.globalAlpha = 0.65;
        lc.fillStyle = fillCol;
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI * 0.5 + Math.PI * 0.25;
          lc.save();
          lc.translate(cx + Math.cos(a) * r * 1.55, cy + Math.sin(a) * r * 1.55);
          lc.rotate(a);
          lc.beginPath(); lc.ellipse(0, 0, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); lc.fill();
          lc.restore();
        }
      };
      drawBlossom(24, 24, 6.4);
      [[0, 0], [48, 0], [0, 48], [48, 48]].forEach(([bx, by]) => drawBlossom(bx, by, 5.2));
      // Subtle connecting tendrils
      lc.globalAlpha = 0.52;
      lc.strokeStyle = strokeCol;
      lc.lineWidth = 0.85;
      lc.beginPath();
      lc.moveTo(8, 8); lc.quadraticCurveTo(18, 12, 18, 18);
      lc.moveTo(40, 8); lc.quadraticCurveTo(30, 12, 30, 18);
      lc.moveTo(8, 40); lc.quadraticCurveTo(18, 36, 18, 30);
      lc.moveTo(40, 40); lc.quadraticCurveTo(30, 36, 30, 30);
      lc.stroke();
      const pat = ctx.createPattern(t, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        pat.setTransform(new DOMMatrix().scale(0.55, 0.55));
      }
      return pat;
    }
    function makeFabricPattern(kind) {
      const t = _bridge.uiDoc.createElement('canvas');
      t.width = 24; t.height = 24;
      const fc = t.getContext('2d');
      if (kind === 'denim') {
        fc.strokeStyle = 'rgba(255,255,255,0.14)';
        fc.lineWidth = 1.0;
        for (let i = -24; i < 48; i += 3.5) {
          fc.beginPath(); fc.moveTo(i, 0); fc.lineTo(i + 24, 24); fc.stroke();
        }
        fc.strokeStyle = 'rgba(20,38,68,0.12)';
        fc.lineWidth = 0.8;
        for (let i = -24; i < 48; i += 4.5) {
          fc.beginPath(); fc.moveTo(i + 24, 0); fc.lineTo(i, 24); fc.stroke();
        }
      } else {
        // Subtle fine wool/twill weave
        fc.strokeStyle = 'rgba(255,255,255,0.06)';
        fc.lineWidth = 0.7;
        for (let i = 0; i < 24; i += 3) {
          fc.beginPath(); fc.moveTo(0, i); fc.lineTo(24, i); fc.stroke();
          fc.beginPath(); fc.moveTo(i, 0); fc.lineTo(i, 24); fc.stroke();
        }
      }
      const pat = ctx.createPattern(t, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        pat.setTransform(new DOMMatrix().scale(0.6, 0.6));
      }
      return pat;
    }
    const patLaceDark = makeLacePattern('rgba(255,248,255,0.42)', 'rgba(255,245,252,0.34)', 'rgba(255,255,255,0.55)');
    const patLaceLight = makeLacePattern('rgba(168,145,186,0.46)', 'rgba(255,255,255,0.72)', 'rgba(185,160,204,0.62)');
    const patDenim = makeFabricPattern('denim');
    const patTwill = makeFabricPattern('twill');

    let initCond = { sweat: 0, rainWet: 0, arousalFlush: 0, wetBoost: 0, fingerMarks: false, kissMark: false, bandAid: false, tags: [] };
    try {
      if (stage.dataset.condJson) {
        initCond = Object.assign(initCond, JSON.parse(stage.dataset.condJson));
      } else {
        const recNow = getCharRecord(charName) || {};
        const worldNow = (typeof getStatData === 'function' ? getStatData()?.世界 : state.statData?.世界) || {};
        initCond = Object.assign(initCond, analyzeStoryConditions(charName, recNow, worldNow, depth, Number(stage.dataset.hypno) || 0, ''));
      }
    } catch {}

    const cfg = {
      bodyType: traits.bodyType,
      skinTone: traits.skinTone,
      hasMole: !!traits.hasMole,
      stocking: legParsed.id,
      denier: legParsed.denier,
      gloss: legParsed.gloss,
      pantyType: pantyParsed.pantyType,
      pantyColor: pantyParsed.pantyColor,
      sheer: pantyParsed.sheer,
      skirtId: skirtCfg.id,
      depth,
      sweat: Number(initCond.sweat) || 0,
      rainWet: Number(initCond.rainWet) || 0,
      arousalFlush: Number(initCond.arousalFlush) || 0,
      wetBoost: Number(initCond.wetBoost) || 0,
      fingerMarks: Boolean(initCond.fingerMarks),
      kissMark: Boolean(initCond.kissMark),
      bandAid: Boolean(initCond.bandAid),
    };

    const SKIRT_COLS = 17;
    const savedPose = (state.peekPose && state.peekPose[charName]) || {};
    const mvuRecNow = getCharRecord(charName) || {};
    const mvuTraceNow = String(mvuRecNow.贴身痕迹 || '').trim();
    const initOpen = skirtCfg.kind === 'none' || (canLift && (savedPose.skirtPinned !== undefined ? !!savedPose.skirtPinned : (pantyParsed.stripped || state.peekKeepLifted)));
    const initPantyL = canStrip ? (typeof savedPose.pantyTargetL === 'number' ? savedPose.pantyTargetL : (pantyParsed.stripped ? 0.80 : 0)) : 0;
    const initPantyR = canStrip ? (typeof savedPose.pantyTargetR === 'number' ? savedPose.pantyTargetR : (pantyParsed.stripped ? 0.80 : 0)) : 0;
    const initHoseL = (cfg.stocking !== 'bare' && canHose && typeof savedPose.hoseTargetL === 'number') ? savedPose.hoseTargetL : legParsed.dropL;
    const initHoseR = (cfg.stocking !== 'bare' && canHose && typeof savedPose.hoseTargetR === 'number') ? savedPose.hoseTargetR : legParsed.dropR;
    let initTears = (cfg.stocking !== 'bare' && Array.isArray(savedPose.hoseTears)) ? savedPose.hoseTears.map(t => ({ ...t })) : [];
    // 若重载后本地临时态清空但 MVU 仍留有撕破痕迹，则还原对应破口保持图文一致
    if (!initTears.length && cfg.stocking !== 'bare' && /撕破|破洞/.test(mvuTraceNow)) {
      initTears = [{
        side: /左腿/.test(mvuTraceNow) ? 'L' : 'R',
        relY: traits.bodyType === 'petite' ? 242 : 284,
        uLeg: /左腿/.test(mvuTraceNow) ? 0.44 : 0.56,
        rx: 15, ry: 26, angle: 0.10, seed: 4.3, runsUp: 28, runsDown: 46,
      }];
    }
    const phys = {
      time: 0,
      skirtCols: new Array(SKIRT_COLS).fill(initOpen ? 0.94 : 0),
      skirtVel: new Array(SKIRT_COLS).fill(0),
      skirtPinned: initOpen,
      pantyDropL: initPantyL,
      pantyDropR: initPantyR,
      pantyVelL: 0, pantyVelR: 0,
      pantyTargetL: initPantyL,
      pantyTargetR: initPantyR,
      pantySlideX: 0, pantySlideVel: 0, pantySlideTarget: 0,
      hoseDropL: initHoseL, hoseDropR: initHoseR,
      hoseVelL: 0, hoseVelR: 0,
      hoseTargetL: initHoseL, hoseTargetR: initHoseR,
      pinchActive: false, pinchSide: 'R', pinchAnchorX: 0, pinchAnchorY: 0,
      pinchDX: 0, pinchDY: 0, pinchVelX: 0, pinchVelY: 0,
      pinchStress: 0, pinchStrainPlayed: false,
      hoseTears: initTears,
      skinTouchCount: Number(savedPose.skinTouchCount) || 0,
      pantyDisturbed: Boolean(savedPose.pantyDisturbed),
      touchActive: false, touchSide: 'R', touchX: W * 0.5, touchY: 220,
      touchTargetX: W * 0.5, touchTargetY: 220, touchDepth: 0, touchVel: 0,
      touchWarmth: 0, touchTrail: [],
      bowSwing: 0, bowVel: 0, shySqueeze: 0, shiver: 0,
      dragMode: null, dragStartX: 0, dragStartY: 0, dragOrigA: 0, dragOrigB: 0, movedDist: 0,
    };

    const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (e0, e1, x) => {
      const t = clampN((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };

    const baseRows = new Array(H + 1);
    const liveRows = new Array(H + 1);
    const isTH = () => ['garter_black', 'thigh_white', 'thigh_purple_gold', 'thigh_sport'].includes(cfg.stocking);
    const isPH = () => ['black_tights', 'oiled_black', 'skin_tights', 'oiled_skin', 'white_tights', 'brown_tights', 'fishnet_black'].includes(cfg.stocking);
    const BODY_PROFILES = {
      curvy: {
        waistW: 59.0, hipW: 100.5, squishAmp: 2.0,
        navelY: 86, hipY: 170, crotchY: 218, kneeY: 364, thighTopY: 274, pantyTopY: 114, phTopY: 84,
        isPetite: false,
        outerPts: [
          [0, 60.5], [38, 59.0], [94, 79.0], [150, 97.5], [192, 100.5],
          [242, 94.8], [300, 80.2], [354, 68.0], [374, 66.2], [410, 66.8], [444, 59.5]
        ],
        gapPts: [
          [218, 0.5], [242, 1.5], [280, 4.0], [326, 6.4], [364, 5.6], [390, 7.6], [418, 7.2], [444, 9.4]
        ],
      },
      normal: {
        waistW: 55.0, hipW: 92.0, squishAmp: 1.4,
        navelY: 88, hipY: 172, crotchY: 220, kneeY: 368, thighTopY: 278, pantyTopY: 116, phTopY: 86,
        isPetite: false,
        outerPts: [
          [0, 56.5], [40, 55.0], [96, 72.5], [152, 89.5], [194, 92.0],
          [244, 86.5], [304, 73.2], [358, 62.0], [378, 60.4], [412, 61.2], [444, 54.5]
        ],
        gapPts: [
          [220, 0.7], [244, 2.8], [282, 5.6], [328, 7.8], [368, 6.8], [394, 8.8], [420, 8.4], [444, 10.6]
        ],
      },
      petite: {
        // Clearly shorter & compact stature (crotchY=186, kneeY=312) while keeping healthy soft thighs & calves
        waistW: 48.0, hipW: 81.5, squishAmp: 1.15,
        navelY: 72, hipY: 146, crotchY: 186, kneeY: 312, thighTopY: 234, pantyTopY: 98, phTopY: 70,
        isPetite: true,
        outerPts: [
          [0, 49.5], [32, 48.0], [80, 63.5], [130, 79.0], [166, 81.5],
          [208, 77.0], [258, 65.5], [302, 56.2], [322, 54.8], [360, 56.0], [404, 49.5], [444, 45.0]
        ],
        gapPts: [
          [186, 0.7], [208, 2.4], [240, 4.8], [280, 6.8], [312, 6.0], [338, 8.0], [374, 7.6], [444, 10.0]
        ],
      },
    };

    const getBodyParams = () => {
      const bt = cfg.bodyType === 'slender' ? 'petite' : cfg.bodyType;
      return BODY_PROFILES[bt] || BODY_PROFILES.normal;
    };

    const getStTop = () => {
      if (cfg.stocking === 'bare') return { yL: H + 50, yR: H + 50, offL: true, offR: true };
      const bp = getBodyParams();
      const baseTop = isPH() ? bp.phTopY : bp.thighTopY;
      const yL = lerp(baseTop, H + 30, phys.hoseDropL);
      const yR = lerp(baseTop, H + 30, phys.hoseDropR);
      return { yL, yR, offL: yL >= H + 4, offR: yR >= H + 4 };
    };

    function evalPchip(pts, y) {
      const n = pts.length;
      if (y <= pts[0][0]) return pts[0][1];
      if (y >= pts[n - 1][0]) return pts[n - 1][1];
      const d = new Array(n - 1);
      for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
      const m = new Array(n);
      m[0] = d[0];
      m[n - 1] = d[n - 2];
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) m[i] = 0;
        else {
          const h0 = pts[i][0] - pts[i - 1][0], h1 = pts[i + 1][0] - pts[i][0];
          const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
          m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
      }
      let i = 0;
      while (i < n - 2 && y > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0];
      const t = (y - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
    }

    function computeBaseRows() {
      const bp = getBodyParams();
      const cx = W * 0.5, crotchY = bp.crotchY;
      for (let y = 0; y <= H; y++) {
        const bo = evalPchip(bp.outerPts, y);
        const gapHalf = y < crotchY ? 0 : Math.max(0.5, evalPchip(bp.gapPts, y));
        baseRows[y] = {
          cx,
          crotchY,
          xL0: cx - bo,
          xL1: y < crotchY ? cx : cx - gapHalf,
          xR0: y < crotchY ? cx : cx + gapHalf,
          xR1: cx + bo,
          outer: bo,
          gapHalf,
        };
      }
    }

    function sampleNormal(x, y, row, bleed = 0) {
      const bp = getBodyParams();
      const cx = row.cx;
      const xL0 = row.xL0 - bleed, xR1 = row.xR1 + bleed;
      const nxP = clampN((x - (xL0 + xR1) * 0.5) / Math.max(1, (xR1 - xL0) * 0.5), -0.97, 0.97);
      let nxL = nxP;
      if (x <= cx) {
        const l0 = row.xL0 - bleed, l1 = row.xL1 + bleed * 0.4;
        nxL = clampN((x - (l0 + l1) * 0.5) / Math.max(4, (l1 - l0) * 0.5), -0.97, 0.97);
      } else {
        const r0 = row.xR0 - bleed * 0.4, r1 = row.xR1 + bleed;
        nxL = clampN((x - (r0 + r1) * 0.5) / Math.max(4, (r1 - r0) * 0.5), -0.97, 0.97);
      }
      let nx = lerp(nxP, nxL, smoothstep(bp.hipY - 2, bp.crotchY + 2, y));
      let ny = 0;

      if (y >= 44 && y <= bp.crotchY + 12) {
        const dx = x - cx, adx = Math.abs(dx);
        const nY = bp.navelY;
        const sc = bp.isPetite ? 0.86 : 1.0;
        const alba = Math.exp(-(dx * dx) / 34) * smoothstep(nY - 36, nY - 20, y) * (1 - smoothstep(nY - 6, nY + 4, y));
        nx += (dx / 6) * alba * 0.14;
        // Soft rounded lower belly cushion
        const bx = dx / (43 * sc), by = (y - (nY + 36 * sc)) / (30 * sc), bd = Math.exp(-(bx * bx + by * by));
        nx += bx * bd * 0.16; ny += by * bd * 0.20;
        // Delicate hip-bone (iliac crest / ASIS) subtle feminine prominence framing waist-to-hip transition
        const ilX = (adx - 50 * sc) / (15 * sc), ilY = (y - (nY + 34 * sc)) / (20 * sc), ilM = Math.exp(-(ilX * ilX + ilY * ilY));
        nx += Math.sign(dx) * ilX * ilM * 0.18; ny += ilY * ilM * 0.14;
        // Soft medial iliac hollow just inside hip bone
        const hx = (adx - 36 * sc) / (13 * sc), hy = (y - (nY + 46 * sc)) / (22 * sc), hl = Math.exp(-(hx * hx + hy * hy));
        nx -= Math.sign(dx) * hl * 0.10; ny += hy * hl * 0.08;
        // Sculpted plump rounded mons cushion dome + subtle upper-thigh plush rise
        const mW = 21 * sc, mH = 19 * sc;
        const mx = dx / mW, my = (y - (bp.crotchY - 22 * sc)) / mH, md = Math.exp(-(mx * mx + my * my));
        nx += mx * md * 0.30; ny += my * md * 0.34;
        // Upper front thigh plumpness just outside the groin V-line
        const thX = (adx - 42 * sc) / (20 * sc), thY = (y - (bp.crotchY - 4 * sc)) / (26 * sc), thM = Math.exp(-(thX * thX + thY * thY));
        nx += Math.sign(dx) * thX * thM * 0.14; ny += thY * thM * 0.12;
      }
      // Gentle, natural patella (kneecap) form — smooth on both fair and tanned skin (no bump)
      const kY = bp.kneeY, kR = bp.isPetite ? 11.5 : 13.5;
      if (y > kY - 24 && y < kY + 26) {
        const legC = x <= cx ? lerp(row.xL0, row.xL1, 0.51) : lerp(row.xR0, row.xR1, 0.49);
        const kx = (x - legC) / kR, ky = (y - (kY - 1)) / (kR - 0.5), km = Math.exp(-(kx * kx + ky * ky));
        nx += kx * km * 0.11;
        ny += ky * km * 0.12;
      }
      // Subtle anterior tibia (shin) ridge below knee
      if (y > kY + 18) {
        const legC = x <= cx ? lerp(row.xL0, row.xL1, 0.52) : lerp(row.xR0, row.xR1, 0.48);
        const sx = (x - legC) / (bp.isPetite ? 10 : 12);
        const shin = Math.exp(-(sx * sx)) * smoothstep(kY + 18, kY + 36, y);
        nx += sx * shin * 0.08;
      }
      const nz = Math.sqrt(Math.max(0.04, 1 - nx * nx - ny * ny));
      return { nx, ny, nz };
    }

    function bakeSkinCache() {
      const bp = getBodyParams();
      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      const img = skinCacheCtx.createImageData(SW, SH);
      const buf = new Uint32Array(img.data.buffer);
      const blushAmt = 0.17 + clampN((cfg.depth - 50) / 180, 0, 0.16);
      const isWet = cfg.depth > 100;
      const BLEED = 16, lx = -0.24, ly = -0.26, lz = 0.935;
      const nY = bp.navelY, cY = bp.crotchY, kY = bp.kneeY;

      for (let sy = 0; sy < SH; sy++) {
        const y = sy / SS, yi = clampN(Math.floor(y), 0, H - 1), yf = y - yi;
        const r0 = baseRows[yi], r1 = baseRows[yi + 1];
        const row = {
          cx: r0.cx, crotchY: r0.crotchY,
          xL0: lerp(r0.xL0, r1.xL0, yf), xL1: lerp(r0.xL1, r1.xL1, yf),
          xR0: lerp(r0.xR0, r1.xR0, yf), xR1: lerp(r0.xR1, r1.xR1, yf),
          gapHalf: lerp(r0.gapHalf, r1.gapHalf, yf),
        };
        const cx = row.cx;
        const sx0 = Math.max(0, Math.floor((row.xL0 - BLEED) * SS));
        const sx1 = Math.min(SW - 1, Math.ceil((row.xR1 + BLEED) * SS));

        for (let sx = sx0; sx <= sx1; sx++) {
          const x = sx / SS;
          if (y >= row.crotchY + 6 && x > row.xL1 + 6 && x < row.xR0 - 6) continue;
          const { nx, ny, nz } = sampleNormal(x, y, row, 6);
          const ndotl = clampN(nx * lx + ny * ly + nz * lz, 0, 1);
          let ao = 1.0;

          // Inner thigh soft ambient occlusion (smoothly rises to meet crotch fold)
          if (y > cY - 10) {
            const dGap = Math.abs(x - cx) - row.gapHalf;
            if (dGap < 20) ao -= (1 - clampN(dGap / 20, 0, 1)) * 0.19 * smoothstep(cY - 10, cY + 4, y);
          }
          // Refined curved inguinal V-line (groin fold), delicate iliac crest shadow & lower belly softness
          const pSc = bp.isPetite ? 0.86 : 1.0;
          if (y > cY - 94 * pSc && y < cY + 14) {
            const dx = x - cx, adx = Math.abs(dx);
            const vTop = cY - 88 * pSc;
            const vSpan = 86 * pSc;
            const vt = clampN((y - vTop) / vSpan, 0, 1);
            // Gracefully bowed feminine inguinal curve wrapping from hip-bone into inner thigh crease
            const vTarget = lerp(55 * pSc, 10.5 * pSc, Math.pow(vt, 0.84)) + Math.sin(vt * Math.PI) * 3.8 * pSc;
            const vEnv = smoothstep(vTop, vTop + 18 * pSc, y) * (1 - smoothstep(cY - 3, cY + 10, y));
            const vBroad = Math.exp(-Math.pow((adx - vTarget) / (8.8 * pSc), 2)) * vEnv;
            const vCore = Math.exp(-Math.pow((adx - vTarget) / (3.4 * pSc), 2)) * smoothstep(vTop + 16 * pSc, vTop + 42 * pSc, y) * (1 - smoothstep(cY - 6, cY + 4, y));
            const bellyAO = Math.exp(-(dx * dx) / (1280 * pSc * pSc) - Math.pow((y - (cY - 62 * pSc)) / (14 * pSc), 2));
            ao -= vBroad * 0.13 + vCore * 0.085 + bellyAO * 0.055;
          }
          // Delicate natural knee shading (smooth on fair and tanned skin alike)
          if (y > kY - 22 && y < kY + 28) {
            const legC = x <= cx ? lerp(row.xL0, row.xL1, 0.51) : lerp(row.xR0, row.xR1, 0.49);
            const kdx = x - legC;
            const kScale = bp.isPetite ? 0.86 : 1.0;
            const underPatella = Math.exp(-Math.pow(kdx / (9.5 * kScale), 2) - Math.pow((y - (kY + 10 * kScale)) / (5.2 * kScale), 2));
            const sideHollow = Math.exp(-Math.pow((Math.abs(kdx) - 11.4 * kScale) / (5.2 * kScale), 2) - Math.pow((y - (kY + 1)) / (11.0 * kScale), 2));
            const topCapRim = Math.exp(-Math.pow(kdx / (10.0 * kScale), 2) - Math.pow((y - (kY - 11 * kScale)) / (5.0 * kScale), 2));
            ao -= underPatella * 0.065 + sideHollow * 0.055 + topCapRim * 0.02;
          }

          const lit = clampN(ndotl * ao, 0, 1);
          let r, g, b;
          if (lit > 0.64) {
            const t = Math.pow((lit - 0.64) / 0.36, 1.08);
            r = lerp(pal.base[0], pal.lit[0], t); g = lerp(pal.base[1], pal.lit[1], t); b = lerp(pal.base[2], pal.lit[2], t);
          } else if (lit > 0.25) {
            const t = (lit - 0.25) / 0.39;
            r = lerp(pal.shade[0], pal.base[0], t); g = lerp(pal.shade[1], pal.base[1], t); b = lerp(pal.shade[2], pal.base[2], t);
          } else {
            const t = lit / 0.25;
            r = lerp(pal.deep[0], pal.shade[0], t); g = lerp(pal.deep[1], pal.shade[1], t); b = lerp(pal.deep[2], pal.shade[2], t);
          }

          // Subtle warm-peach SSS along midtone terminator
          const sss = Math.exp(-Math.pow((lit - 0.52) / 0.14, 2)) * 0.14;
          r = lerp(r, Math.min(255, pal.mucosal[0] + 18), sss);
          g = lerp(g, pal.mucosal[1] + 18, sss * 0.75);
          b = lerp(b, pal.mucosal[2] + 20, sss * 0.75);

          // Soft hip warmth, delicate hip-bone catchlights & upper-thigh plush glow
          if (y > nY - 16 && y < cY + 12) {
            const dx = x - cx, adx = Math.abs(dx);
            const w = Math.exp(-Math.pow((adx - 62 * pSc) / (25 * pSc), 2) - Math.pow((y - (cY - 72 * pSc)) / (40 * pSc), 2)) * blushAmt * 0.44
              + Math.exp(-Math.pow(dx / (36 * pSc), 2) - Math.pow((y - (nY + 46 * pSc)) / (26 * pSc), 2)) * blushAmt * 0.24;
            r = lerp(r, pal.mucosal[0] + 15, w); g = lerp(g, pal.mucosal[1] + 20, w * 0.78); b = lerp(b, pal.mucosal[2] + 20, w * 0.78);

            // Subtle iliac hip-bone soft porcelain highlight (gives refined anime waist-to-hip anatomy)
            const hipBoneHi = Math.exp(-Math.pow((adx - 52 * pSc) / (11 * pSc), 2) - Math.pow((y - (cY - 78 * pSc)) / (15 * pSc), 2)) * 0.14;
            // Warm rosy peach blush nestled softly along lower groin V-fold
            const vt = clampN((y - (cY - 88 * pSc)) / (86 * pSc), 0, 1);
            const vTarget = lerp(55 * pSc, 10.5 * pSc, Math.pow(vt, 0.84)) + Math.sin(vt * Math.PI) * 3.8 * pSc;
            const groinBlush = Math.exp(-Math.pow((adx - vTarget) / (9.5 * pSc), 2)) * smoothstep(cY - 62 * pSc, cY - 26 * pSc, y) * (1 - smoothstep(cY - 2, cY + 10, y)) * (0.14 + blushAmt * 0.35);
            // Soft upper-thigh outer-front plush catchlight
            const thRootHi = Math.exp(-Math.pow((adx - 40 * pSc) / (17 * pSc), 2) - Math.pow((y - (cY - 4 * pSc)) / (20 * pSc), 2)) * 0.13;
            const pelvicHi = clampN(hipBoneHi + thRootHi, 0, 0.22);
            r = lerp(r, pal.lit[0], pelvicHi); g = lerp(g, pal.lit[1], pelvicHi); b = lerp(b, pal.lit[2], pelvicHi);
            // Apply groin peach warmth cleanly
            r = lerp(r, pal.mucosal[0] + 12, groinBlush);
            g = lerp(g, pal.mucosal[1] + 14, groinBlush * 0.82);
            b = lerp(b, pal.mucosal[2] + 16, groinBlush * 0.82);
          }

          // Clean teardrop navel — smooth Gaussian falloff with ZERO bounding-box artifact
          if (y > nY - 26 && y < nY + 28 && Math.abs(x - cx) < 24) {
            const dx = x - cx, dy = y - nY;
            const basin = Math.exp(-(dx * dx) / 56 - (dy * dy) / 76);
            const topRim = basin * clampN((-dy + 2) / 12, 0, 1) * 0.14;
            r = lerp(r, pal.shade[0], topRim); g = lerp(g, pal.shade[1], topRim); b = lerp(b, pal.shade[2], topRim);

            const pitW = 1.75 + smoothstep(-3.5, 3.5, dy) * 0.62;
            const ndx = dx / pitW, ndy = dy / 4.1;
            const pit = Math.exp(-(ndx * ndx + ndy * ndy) * 1.55);
            const dep = pit * (0.36 + smoothstep(2.2, -3.2, dy) * 0.44);
            r = lerp(r, pal.deep[0] * 0.74, dep); g = lerp(g, pal.deep[1] * 0.68, dep); b = lerp(b, pal.deep[2] * 0.70, dep);

            const lip = Math.exp(-(dx * dx) / 9 - Math.pow((dy - 5.0) / 2.0, 2)) * 0.22;
            r = lerp(r, pal.lit[0], lip); g = lerp(g, pal.lit[1], lip); b = lerp(b, pal.lit[2], lip);
          }

          // Soft luminous vertical thigh highlight ribbon (palette-aware for all skin tones)
          if (y > cY && y < kY - 22) {
            const isL = x <= cx;
            const l0 = isL ? row.xL0 : row.xR0, l1 = isL ? row.xL1 : row.xR1;
            const u = (x - l0) / Math.max(10, l1 - l0);
            const targetU = isL ? 0.42 : 0.58;
            const rib = Math.exp(-Math.pow((u - targetU) / 0.13, 2)) * smoothstep(cY + 4, cY + 34, y) * (1 - smoothstep(kY - 52, kY - 24, y)) * 0.18;
            r = lerp(r, Math.min(255, pal.lit[0] + 8), rib);
            g = lerp(g, Math.min(255, pal.lit[1] + 6), rib);
            b = lerp(b, Math.min(255, pal.lit[2] + 6), rib);
          }

          // Soft knee warmth + palette-matched patella sheen (zero white-ball lump on tanned skin)
          if (y > kY - 16 && y < kY + 20) {
            const legC = x < cx ? lerp(row.xL0, row.xL1, 0.51) : lerp(row.xR0, row.xR1, 0.49);
            const kScale = bp.isPetite ? 0.86 : 1.0;
            const kd2 = Math.pow((x - legC) / (18 * kScale), 2) + Math.pow((y - (kY + 2)) / (14 * kScale), 2);
            if (kd2 < 1.2) {
              const kb = Math.exp(-kd2 * 1.6) * blushAmt * 0.22;
              r = lerp(r, pal.mucosal[0], kb); g = lerp(g, pal.mucosal[1], kb * 0.72); b = lerp(b, pal.mucosal[2], kb * 0.72);
            }
            const kHi = Math.exp(-Math.pow((x - legC) / (7.5 * kScale), 2) - Math.pow((y - (kY - 3)) / (7.0 * kScale), 2)) * 0.13;
            r = lerp(r, pal.lit[0], kHi); g = lerp(g, pal.lit[1], kHi); b = lerp(b, pal.lit[2], kHi);
          }

          // High-detail anime sculpted mons & delicate vulva anatomy (smooth bottom fade, ZERO horizontal cutoff!)
          if (y >= cY - 46 * pSc && y <= cY + 14 && Math.abs(x - cx) < 34 * pSc) {
            const dx = x - cx, adx = Math.abs(dx), dyC = (y - cY) / pSc;
            const botFade = 1 - smoothstep(1.5, 11.0, dyC);
            const wetAmt = clampN(Math.max((cfg.depth - 65) / 55, cfg.wetBoost || 0), 0, 1);
            const effectiveBlush = clampN(Math.max(blushAmt, (cfg.arousalFlush || 0) * 0.85), 0, 1);

            // 1. Soft warm rose-peach blush cradling the plump mons & outer labia (softly blended into skin tone)
            const vBlush = Math.exp(-(dx * dx) / (300 * pSc * pSc) - Math.pow((dyC + 12) / 17, 2)) * (0.12 + effectiveBlush * 0.30) * botFade;
            r = lerp(r, pal.mucosal[0] + 12, vBlush);
            g = lerp(g, pal.mucosal[1] + 16, vBlush * 0.86);
            b = lerp(b, pal.mucosal[2] + 18, vBlush * 0.86);

            // 2. Luminous sculpted upper mons dome + twin plump outer labia highlights
            const topDome = Math.exp(-(dx * dx) / (230 * pSc * pSc) - Math.pow((dyC + 27) / 9.0, 2)) * 0.16;
            const lipPeakX = lerp(7.8, 5.0, smoothstep(-22, 0, dyC)) * pSc;
            const puffHi = Math.exp(-Math.pow((adx - lipPeakX) / (4.4 * pSc), 2) - Math.pow((dyC + 11.5) / 9.5, 2)) * 0.28 * botFade;
            const hiAmt = clampN(topDome + puffHi, 0, 0.36);
            r = lerp(r, pal.lit[0], hiAmt); g = lerp(g, pal.lit[1], hiAmt); b = lerp(b, pal.lit[2], hiAmt);

            // 3. Sculpted outer labia lateral boundary curves framing the twin soft cushions
            if (dyC >= -28) {
              const tC = clampN((dyC + 28) / 31, 0, 1);
              const moundHalf = (lerp(15.2, 7.6, Math.pow(tC, 0.78)) + Math.sin(tC * Math.PI) * 1.8) * pSc;
              const sideEnv = smoothstep(-28, -16, dyC) * botFade;
              const sideAO = Math.exp(-Math.pow((adx - moundHalf) / (3.3 * pSc), 2)) * sideEnv * 0.27;
              r = lerp(r, pal.shade[0] * 0.94, sideAO);
              g = lerp(g, pal.shade[1] * 0.89, sideAO);
              b = lerp(b, pal.shade[2] * 0.91, sideAO);

              // Subtle rosy warmth right along inner slope of outer labia
              const innerSlope = Math.exp(-Math.pow((adx - 2.6 * pSc) / (2.5 * pSc), 2)) * smoothstep(-22, -10, dyC) * botFade * (0.18 + wetAmt * 0.12);
              r = lerp(r, pal.mucosal[0] + 6, innerSlope);
              g = lerp(g, pal.mucosal[1] + 6, innerSlope);
              b = lerp(b, pal.mucosal[2] + 8, innerSlope);

              // 4. Delicate upper clitoral-hood micro-arch & refined translucent vertical slit
              if (dyC >= -23) {
                // Tiny delicate inverted-V / hood fold at upper apex (dyC around -19..-15)
                const hoodT = clampN((dyC + 21) / 6.5, 0, 1);
                const hoodX = lerp(0.35, 3.2, hoodT) * pSc;
                const hoodEnv = smoothstep(-22, -19.5, dyC) * (1 - smoothstep(-16, -13, dyC));
                const hoodLine = Math.exp(-Math.pow((adx - hoodX) / (0.95 * pSc), 2)) * hoodEnv * 0.22;
                // Tiny central hood bead highlight
                const hoodBead = Math.exp(-Math.pow(dx / (1.25 * pSc), 2) - Math.pow((dyC + 16.5) / 1.7, 2)) * (0.20 + wetAmt * 0.16);

                // Soft central recessed valley transitioning smoothly into inner cleft
                const cleftStart = smoothstep(-20.5, -12.0, dyC) * botFade;
                const cleftW = (1.45 + Math.sin(clampN((dyC + 19) / 21, 0, 1) * Math.PI) * 0.95) * pSc;
                const rosyPetal = Math.exp(-Math.pow(adx / (cleftW * 1.40), 2)) * cleftStart * (0.28 + wetAmt * 0.14);
                r = lerp(r, pal.mucosal[0] * 0.96, rosyPetal);
                g = lerp(g, pal.mucosal[1] * 0.84, rosyPetal);
                b = lerp(b, pal.mucosal[2] * 0.89, rosyPetal);

                // Crisp ultra-fine anime center cleft line (tapers gracefully at top & blends cleanly into thigh gap)
                const fineW = lerp(0.75, 1.35, smoothstep(-19, -2, dyC)) * pSc;
                const fineCrease = Math.exp(-Math.pow(adx / fineW, 2)) * smoothstep(-19.5, -9.0, dyC) * botFade * 0.56;
                const deepMix = clampN(fineCrease + hoodLine, 0, 0.64);
                r = lerp(r, pal.deep[0] * 0.78, deepMix);
                g = lerp(g, pal.deep[1] * 0.66, deepMix);
                b = lerp(b, pal.deep[2] * 0.71, deepMix);

                // Tiny inner top bead glow
                r = lerp(r, pal.lit[0], hoodBead);
                g = lerp(g, pal.lit[1], hoodBead);
                b = lerp(b, pal.lit[2], hoodBead);

                // 5. Delicate glossy moisture sheen along inner petals & cleft when aroused/deeply hypnotized
                if (wetAmt > 0.05 && dyC > -16 && dyC < 2) {
                  const wEnv = Math.sin(clampN((dyC + 16) / 18, 0, 1) * Math.PI);
                  const wLineL = Math.exp(-Math.pow((dx + 1.45 * pSc) / (0.85 * pSc), 2)) * wEnv;
                  const wLineR = Math.exp(-Math.pow((dx - 1.65 * pSc) / (0.75 * pSc), 2)) * wEnv * 0.75;
                  const wSpec = clampN((wLineL + wLineR) * wetAmt * 0.42, 0, 0.46);
                  r = lerp(r, 255, wSpec);
                  g = lerp(g, 248, wSpec);
                  b = lerp(b, 250, wSpec);
                }
              }
            }
          }

          if (cfg.hasMole) {
            const mx = lerp(row.xR0, row.xR1, 0.26), md2 = (x - mx) * (x - mx) + (y - 275) * (y - 275);
            if (md2 < 2.4) { const mt = (1 - md2 / 2.4) * 0.8; r = lerp(r, 72, mt); g = lerp(g, 38, mt); b = lerp(b, 38, mt); }
          }
          const rim = Math.pow(1 - nz, 3.2) * 0.22;
          r = clampN(r + rim * 34, 0, 255); g = clampN(g + rim * 15, 0, 255); b = clampN(b + rim * 42, 0, 255);
          buf[sy * SW + sx] = (255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
        }
      }
      skinCacheCtx.putImageData(img, 0, 0);
    }

    function bakeHoseCache() {
      hoseBaseCtx.clearRect(0, 0, SW, SH);
      hoseSpecCtx.clearRect(0, 0, SW, SH);
      if (cfg.stocking === 'bare') return;

      const bp = getBodyParams();
      const cY = bp.crotchY, kY = bp.kneeY, hY = bp.hipY;
      const stId = cfg.stocking, isFish = stId === 'fishnet_black', gloss = cfg.gloss / 100;
      const isWhite = stId === 'white_tights' || stId === 'thigh_white';
      const isSkin = stId === 'skin_tights' || stId === 'oiled_skin';
      const isOiled = stId === 'oiled_black' || stId === 'oiled_skin';

      // Refined palette: center (lit) & rim (edge-taut deeper velvet tone) for rich 3D volume
      let fr = 22, fg = 17, fb = 28, er = 10, eg = 7, eb = 15, sr = 255, sg = 242, sb = 236;
      if (stId === 'oiled_black') { fr = 20; fg = 14; fb = 20; er = 8; eg = 5; eb = 10; sr = 255; sg = 228; sb = 204; }
      else if (isWhite) { fr = 253; fg = 249; fb = 255; er = 176; eg = 166; eb = 202; sr = 255; sg = 255; sb = 255; }
      else if (isSkin) { fr = 238; fg = 202; fb = 180; er = 196; eg = 148; eb = 124; sr = 255; sg = 244; sb = 232; }
      else if (stId === 'brown_tights') { fr = 86; fg = 48; fb = 38; er = 44; eg = 22; eb = 17; sr = 255; sg = 230; sb = 212; }
      else if (stId === 'thigh_purple_gold') { fr = 58; fg = 28; fb = 68; er = 28; eg = 12; eb = 36; sr = 242; sg = 226; sb = 255; }
      else if (stId === 'thigh_sport') { fr = 28; fg = 32; fb = 46; er = 14; eg = 16; eb = 26; sr = 220; sg = 228; sb = 245; }

      const effD = stId === 'oiled_black' ? Math.max(cfg.denier, 15) : (isWhite ? Math.min(cfg.denier, 28) : (isSkin ? Math.min(cfg.denier, 13) : cfg.denier));
      const tau = isSkin
        ? (0.06 + Math.pow(effD / 64, 1.05) * 0.72)
        : (isWhite ? (0.14 + Math.pow(effD / 64, 1.05) * 1.18) : (0.11 + Math.pow(effD / 64, 1.05) * 1.48));
      const bImg = hoseBaseCtx.createImageData(SW, SH), b32 = new Uint32Array(bImg.data.buffer);
      const sImg = hoseSpecCtx.createImageData(SW, SH), s32 = new Uint32Array(sImg.data.buffer);
      const BLEED = 16;
      const startSy = Math.max(0, Math.floor((bp.phTopY - 12) * SS));

      for (let sy = startSy; sy < SH; sy++) {
        const y = sy / SS, yi = clampN(Math.floor(y), 0, H - 1), yf = y - yi;
        const r0 = baseRows[yi], r1 = baseRows[yi + 1];
        const row = {
          cx: r0.cx, crotchY: r0.crotchY,
          xL0: lerp(r0.xL0, r1.xL0, yf), xL1: lerp(r0.xL1, r1.xL1, yf),
          xR0: lerp(r0.xR0, r1.xR0, yf), xR1: lerp(r0.xR1, r1.xR1, yf),
          gapHalf: lerp(r0.gapHalf, r1.gapHalf, yf),
        };
        const cx = row.cx;
        const sx0 = Math.max(0, Math.floor((row.xL0 - BLEED) * SS));
        const sx1 = Math.min(SW - 1, Math.ceil((row.xR1 + BLEED) * SS));

        for (let sx = sx0; sx <= sx1; sx++) {
          const x = sx / SS;
          if (y >= row.crotchY + 6 && x > row.xL1 + 6 && x < row.xR0 - 6) continue;
          const idx = sy * SW + sx;
          const { nx, nz } = sampleNormal(x, y, row, 6);

          if (isFish) {
            // True 3D cylindrical-foreshortened micro-diamond fishnet with woven intersection knots!
            const isL = x <= cx;
            const segL = y < cY ? row.xL0 : (isL ? row.xL0 : row.xR0);
            const segR = y < cY ? row.xR1 : (isL ? row.xL1 : row.xR1);
            const segHalf = Math.max(10, (segR - segL) * 0.5);
            const segMid = (segL + segR) * 0.5;
            const uCyl = clampN((x - segMid) / segHalf, -0.97, 0.97);
            const theta = Math.asin(uCyl);
            // Smoothly blend pelvis cylindrical arc into individual leg cylindrical arcs
            const legBlend = smoothstep(hY, cY + 4, y);
            const hipHalf = Math.max(16, (row.xR1 - row.xL0) * 0.5);
            const hipTheta = Math.asin(clampN((x - cx) / hipHalf, -0.97, 0.97));
            const arcU = lerp(hipTheta * hipHalf * 0.74, theta * segHalf * 0.86 + (isL ? -14 : 14), legBlend);

            const P = 9.4;
            const yStretch = y * 0.96;
            const d1 = Math.abs(((arcU + yStretch) % P + P) % P - P * 0.5);
            const d2 = Math.abs(((arcU - yStretch) % P + P) % P - P * 0.5);
            const dMin = Math.min(d1, d2);
            const strandW = 0.62 + (1 - nz) * 0.34;
            let cov = clampN((1.18 - dMin / strandW) * 0.88, 0, 0.94);
            // Delicate woven knot thickening where two fishnet strands cross
            const knotD = Math.hypot(d1, d2);
            if (knotD < 1.35) cov = Math.max(cov, (1 - knotD / 1.35) * 0.96);
            const ab = (cov * 255) | 0;
            if (ab > 2) {
              const shade = Math.round(14 + nz * 12);
              b32[idx] = (ab << 24) | ((shade + 8) << 16) | ((shade - 2) << 8) | (shade + 2);
            }
            continue;
          }

          // Anatomical stretch-thinning (sheerer across plump front thigh & stretched kneecap, richer near edges & groin)
          const kneeThin = Math.exp(-Math.pow((y - kY) / 18, 2)) * 0.22;
          const thighThin = Math.exp(-Math.pow((y - lerp(cY, kY, 0.44)) / 48, 2)) * (isWhite ? 0.24 : 0.16);
          const grDeep = Math.exp(-Math.pow((x - cx) / 22, 2) - Math.pow((y - (cY - 2)) / 20, 2)) * (isSkin ? 0.12 : 0.26);
          const nzPow = isWhite ? 1.08 : (isSkin ? 0.88 : 0.98);
          const T = Math.exp(-Math.max(0.03, tau * (1 - kneeThin - thighThin) + grDeep) / Math.pow(nz, nzPow));
          const alpha = clampN(1 - T, 0, isWhite ? 0.86 : (isSkin ? 0.52 : 0.97));

          // Cylindrical velvet color shift (gives white & nude stockings gorgeous sculpted 3D leg depth!)
          const rimMix = Math.pow(1 - nz, isWhite ? 1.25 : 1.55);
          const wv = (((sx * 3 + sy * 5) & 3) - 1.5) * (isWhite || isSkin ? 1.4 : 2.6);
          const cr = clampN(lerp(fr, er, rimMix) + wv, 0, 255);
          const cg = clampN(lerp(fg, eg, rimMix) + wv, 0, 255);
          const cb = clampN(lerp(fb, eb, rimMix) + wv, 0, 255);
          b32[idx] = (((alpha * 255) | 0) << 24) | ((cb | 0) << 16) | ((cg | 0) << 8) | (cr | 0);

          if (gloss > 0.05) {
            let si = 0;
            // Thigh & knee wet-look / silk sheen following curved leg centerline
            if (y > cY + 6 && y < kY + 24) {
              const env = smoothstep(cY + 6, cY + 34, y) * (1 - smoothstep(kY - 6, kY + 22, y));
              const isL = x <= cx;
              const lMid = isL ? (row.xL0 + row.xL1) * 0.5 : (row.xR0 + row.xR1) * 0.5;
              const lHalf = Math.max(8, (isL ? (row.xL1 - row.xL0) : (row.xR1 - row.xR0)) * 0.5);
              // Subtle S-curve shift following quadriceps ridge down to kneecap
              const legT = clampN((y - cY) / Math.max(1, kY - cY), 0, 1);
              const ridgeShift = (isL ? -0.15 : 0.11) + Math.sin(legT * Math.PI) * (isL ? 0.06 : -0.05);
              const du = Math.abs((x - lMid) / lHalf - ridgeShift);
              const shim = 0.90 + 0.10 * Math.sin(sy * 0.55 + sx * 0.25);
              if (isOiled) {
                // Dual-layered wet-look specular: wide silky glow + crisp liquid specular core ridge!
                si += (Math.exp(-(du * du) / 0.16) * 0.18 + Math.exp(-(du * du) / 0.014) * 0.44 * shim + Math.exp(-(du * du) / 0.0032) * 0.26) * env * gloss;
              } else {
                si += (Math.exp(-(du * du) / 0.18) * 0.18 + Math.exp(-(du * du) / 0.022) * 0.24 * shim) * env * gloss;
              }
              // Delicate kneecap specular kiss
              const kDu = Math.abs((x - lMid) / lHalf - (isL ? -0.06 : 0.04));
              const kGlow = Math.exp(-(kDu * kDu) / 0.045 - Math.pow((y - (kY - 2)) / 10, 2));
              si += kGlow * (isOiled ? 0.34 : 0.15) * gloss;
            }
            // Shin / calf specular ribbon below knee
            if (y > kY + 14) {
              const env = smoothstep(kY + 14, kY + 34, y), isL = x <= cx;
              const lMid = isL ? (row.xL0 + row.xL1) * 0.5 : (row.xR0 + row.xR1) * 0.5;
              const lHalf = Math.max(8, (isL ? (row.xL1 - row.xL0) : (row.xR1 - row.xR0)) * 0.5);
              const du = Math.abs((x - lMid) / lHalf - (isL ? -0.10 : 0.08));
              si += (Math.exp(-(du * du) / 0.12) * 0.16 + Math.exp(-(du * du) / (isOiled ? 0.011 : 0.018)) * (isOiled ? 0.36 : 0.22)) * env * gloss;
            }
            // Soft outer hip silk luster
            if (y > bp.phTopY + 18 && y < cY - 6) {
              const hipPeakX = bp.isPetite ? 48 : 58;
              const dH = (Math.abs(x - cx) - hipPeakX) / 22;
              si += Math.exp(-(dH * dH)) * Math.sin(clampN((y - (bp.phTopY + 18)) / Math.max(1, cY - bp.phTopY - 24), 0, 1) * Math.PI) * 0.22 * gloss;
            }
            // Wet-look outer Fresnel edge glint for oiled horse-oil stockings
            if (y > cY + 12 && isOiled) {
              const rd = Math.abs(Math.abs(nx) - 0.78);
              if (rd < 0.10) si += (1 - rd / 0.10) * 0.20 * smoothstep(cY + 12, cY + 42, y);
            }
            const sa = clampN(si, 0, isOiled ? 0.72 : 0.46);
            if (sa > 0.004) s32[idx] = (((sa * 255) | 0) << 24) | (sb << 16) | (sg << 8) | sr;
          }
        }
      }
      hoseBaseCtx.putImageData(bImg, 0, 0);
      hoseSpecCtx.putImageData(sImg, 0, 0);
    }

    function rebakeAll(skin = true, hose = true) {
      computeBaseRows();
      if (skin) bakeSkinCache();
      if (hose) bakeHoseCache();
    }

    /* =========================================================================
     * 04. LIVE BODY & GARMENT GEOMETRY + RENDERING
     * ========================================================================= */
    function updateLiveRows() {
      const bp = getBodyParams();
      const { squishAmp, pantyTopY } = bp;
      const trem = phys.shiver > 0.01 ? Math.sin(phys.time * 42) * phys.shiver * 1.2 : 0;
      const breath = Math.sin(phys.time * 2.0) * 0.35;
      const stTop = getStTop();
      const th = isTH(), ph = isPH();
      const pYL = lerp(pantyTopY, 348, phys.pantyDropL), pYR = lerp(pantyTopY, 348, phys.pantyDropR);

      // Smooth C-infinity elastic sock-bite curve (Reference #3 middle: gentle soft bulge, NO hard step!)
      const cuffSq = (y, cy, amp) => {
        if (cy < 135 || cy > 385) return 0;
        const dy = y - cy;
        if (dy < -42 || dy > 22) return 0;
        const bulge = Math.exp(-Math.pow((dy + 11.5) / 12.5, 2)) * amp * 0.88;
        const pinch = Math.exp(-Math.pow((dy - 1.5) / 6.2, 2)) * amp * 0.72;
        return bulge - pinch;
      };

      for (let y = 0; y <= H; y++) {
        const b = baseRows[y];
        const cx = b.cx + trem;
        let oL = b.outer - phys.shySqueeze * (y > 195 ? 1.8 : 0.4) + (y < 60 ? breath : 0);
        let oR = oL;
        let inL = 0, inR = 0;

        if (th) {
          if (!stTop.offL) { oL += cuffSq(y, stTop.yL, squishAmp); inL = cuffSq(y, stTop.yL, squishAmp * 0.82); }
          if (!stTop.offR) { oR += cuffSq(y, stTop.yR, squishAmp); inR = cuffSq(y, stTop.yR, squishAmp * 0.82); }
        } else if (ph && (phys.hoseDropL > 0.14 || phys.hoseDropR > 0.14)) {
          if (!stTop.offL) { oL += cuffSq(y, stTop.yL, squishAmp * 0.50); inL = cuffSq(y, stTop.yL, squishAmp * 0.42); }
          if (!stTop.offR) { oR += cuffSq(y, stTop.yR, squishAmp * 0.50); inR = cuffSq(y, stTop.yR, squishAmp * 0.42); }
        }

        if (cfg.pantyType !== 'commando') {
          oL -= Math.exp(-Math.pow((y - (pYL + 6)) / 5.5, 2)) * (0.7 + squishAmp * 0.20);
          oR -= Math.exp(-Math.pow((y - (pYR + 6)) / 5.5, 2)) * (0.7 + squishAmp * 0.20);
        }

        if (Math.abs(phys.touchDepth) > 0.015) {
          const tdy = y - phys.touchY;
          if (Math.abs(tdy) < 46) {
            const dent = Math.exp(-Math.pow(tdy / 14.5, 2)) * phys.touchDepth;
            const rimBulge = (Math.exp(-Math.pow((tdy - 16) / 10, 2)) + Math.exp(-Math.pow((tdy + 16) / 10, 2))) * phys.touchDepth * 0.22;
            const isTouchR = phys.touchX >= cx;
            const legOut = isTouchR ? (cx + b.outer) : (cx - b.outer);
            const edgeProx = Math.exp(-Math.pow((phys.touchX - legOut) / 28, 2));
            const innerEdge = isTouchR ? (cx + b.gapHalf) : (cx - b.gapHalf);
            const inProx = y >= b.crotchY ? Math.exp(-Math.pow((phys.touchX - innerEdge) / 22, 2)) : 0;
            const softAmp = 2.35 * (0.55 + squishAmp * 0.24);
            if (isTouchR) {
              oR -= (dent - rimBulge) * softAmp * edgeProx;
              inR -= (dent - rimBulge * 0.6) * softAmp * 0.65 * inProx;
            } else {
              oL -= (dent - rimBulge) * softAmp * edgeProx;
              inL -= (dent - rimBulge * 0.6) * softAmp * 0.65 * inProx;
            }
          }
        }

        const baseGap = b.gapHalf * (1 - phys.shySqueeze * 0.52);
        const gapL = y < b.crotchY ? 0 : Math.max(0.45, baseGap - inL);
        const gapR = y < b.crotchY ? 0 : Math.max(0.45, baseGap - inR);

        liveRows[y] = {
          cx,
          crotchY: b.crotchY,
          xL0: cx - oL,
          xL1: y < b.crotchY ? cx : cx - gapL,
          xR0: y < b.crotchY ? cx : cx + gapR,
          xR1: cx + oR,
          gapHalf: (gapL + gapR) * 0.5,
        };
      }
    }

    function traceBodySilhouette(c) {
      const cY = liveRows[0].crotchY;
      const cY1 = cY + 1;
      c.beginPath();
      c.moveTo(liveRows[0].xL0, 0);
      for (let y = 2; y <= H; y += 2) c.lineTo(liveRows[y].xL0, y);
      c.lineTo(liveRows[H].xL1, H);
      for (let y = H; y >= cY1; y -= 2) c.lineTo(liveRows[y].xL1, y);
      const cx = liveRows[cY].cx;
      c.quadraticCurveTo(cx, cY - 0.8, liveRows[cY1].xR0, cY1);
      for (let y = cY + 3; y <= H; y += 2) c.lineTo(liveRows[y].xR0, y);
      c.lineTo(liveRows[H].xR1, H);
      for (let y = H; y >= 0; y -= 2) c.lineTo(liveRows[y].xR1, y);
      c.closePath();
    }

    // Outer leg envelope (without center thigh-gap cutout) so pulled-down panties bridge smoothly across both thighs
    function traceOuterEnvelope(c) {
      c.beginPath();
      c.moveTo(liveRows[0].xL0 - 2, 0);
      for (let y = 2; y <= H; y += 2) c.lineTo(liveRows[y].xL0 - 2, y);
      c.lineTo(liveRows[H].xR1 + 2, H);
      for (let y = H; y >= 0; y -= 2) c.lineTo(liveRows[y].xR1 + 2, y);
      c.closePath();
    }

    // Tight, subtle 3px contact crease right at the stocking cuff rim (never a floating dark stain above the cuff)
    function drawCuffSoftShadow() {
      const stTop = getStTop();
      const th = isTH(), ph = isPH();
      if (!th && !(ph && (phys.hoseDropL > 0.14 || phys.hoseDropR > 0.14))) return;
      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      const { squishAmp } = getBodyParams();
      const strength = clampN(squishAmp / 2.2, 0.25, 0.9) * (th ? 1.0 : 0.5);

      ctx.save();
      traceBodySilhouette(ctx);
      ctx.clip();
      const drawRim = (isR, cy) => {
        if (cy < 140 || cy > 382) return;
        const r = liveRows[clampN(Math.round(cy), 0, H)];
        const x0 = isR ? r.xR0 : r.xL0, x1 = isR ? r.xR1 : r.xL1, xm = (x0 + x1) * 0.5;
        ctx.beginPath();
        ctx.moveTo(x0 - 2, cy - 0.5);
        ctx.quadraticCurveTo(xm, cy + 8.5, x1 + 2, cy - 0.5);
        ctx.strokeStyle = 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',' + (0.14 * strength).toFixed(3) + ')';
        ctx.lineWidth = 2.6;
        ctx.filter = 'blur(0.8px)';
        ctx.stroke();
      };
      if (!stTop.offL) drawRim(false, stTop.yL);
      if (!stTop.offR) drawRim(true, stTop.yR);
      ctx.restore();
    }

    // 剧情体表外观联动层（微汗高光水珠 / 雨水湿润水珠 / 潮热红晕 / 肌肤指印吻痕 / 腿侧创可贴；纯视觉，无对话气泡）
    function drawStoryConditionLayer() {
      const sweat = clampN(cfg.sweat || 0, 0, 1);
      const rain = clampN(cfg.rainWet || 0, 0, 1);
      const flush = clampN(cfg.arousalFlush || 0, 0, 1);
      const hasMarks = Boolean(cfg.fingerMarks || cfg.kissMark || cfg.bandAid || phys.skinTouchCount >= 2);
      if (sweat < 0.14 && rain < 0.14 && flush < 0.20 && !hasMarks) return;

      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      const bp = getBodyParams();
      const pSc = bp.isPetite ? 0.84 : 1.0;

      ctx.save();
      traceBodySilhouette(ctx);
      ctx.clip();

      // 1. Arousal / afterglow warm rose flush blooming across lower belly, hips & inner thighs
      if (flush >= 0.20) {
        const fa = clampN((flush - 0.15) / 0.85, 0, 1);
        const rHip = liveRows[clampN(Math.round(bp.hipY + 8), 0, H)];
        const rThigh = liveRows[clampN(Math.round(bp.crotchY + 46 * pSc), 0, H)];
        const drawFlush = (fx, fy, rx, ry, a) => {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(1, ry / rx);
          const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
          fg.addColorStop(0, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + a.toFixed(3) + ')');
          fg.addColorStop(0.6, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (a * 0.42).toFixed(3) + ')');
          fg.addColorStop(1, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        // Inner upper thigh warmth
        drawFlush(lerp(rThigh.xL0, rThigh.xL1, 0.72), bp.crotchY + 42 * pSc, 28 * pSc, 36 * pSc, fa * 0.22);
        drawFlush(lerp(rThigh.xR0, rThigh.xR1, 0.28), bp.crotchY + 42 * pSc, 28 * pSc, 36 * pSc, fa * 0.22);
        // Subtle iliac hip & lower tummy glow
        drawFlush(lerp(rHip.xL0, rHip.cx, 0.45), bp.hipY - 4, 34 * pSc, 24 * pSc, fa * 0.16);
        drawFlush(lerp(rHip.cx, rHip.xR1, 0.55), bp.hipY - 4, 34 * pSc, 24 * pSc, fa * 0.16);
      }

      // 2. Sweat & rain glistening skin sheen bands + crisp delicate micro-droplets
      const glossLvl = clampN(Math.max(sweat, rain * 1.05), 0, 1);
      if (glossLvl >= 0.18) {
        // Soft glossy skin sheen on lower belly & outer thighs
        const rBelly = liveRows[clampN(Math.round(bp.navelY + 12), 0, H)];
        const rTh = liveRows[clampN(Math.round(bp.crotchY + 62 * pSc), 0, H)];
        const drawSheen = (sx, sy, rx, ry, rot, a) => {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(rot);
          ctx.scale(1, ry / rx);
          const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          sg.addColorStop(0, 'rgba(255,252,250,' + a.toFixed(3) + ')');
          sg.addColorStop(0.55, 'rgba(255,248,246,' + (a * 0.35).toFixed(3) + ')');
          sg.addColorStop(1, 'rgba(255,248,246,0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        drawSheen(rBelly.cx - 10 * pSc, bp.navelY + 12, 22 * pSc, 11 * pSc, -0.08, glossLvl * 0.26);
        drawSheen(lerp(rTh.xL0, rTh.xL1, 0.44), bp.crotchY + 60 * pSc, 14 * pSc, 46 * pSc, 0.05, glossLvl * 0.30);
        drawSheen(lerp(rTh.xR0, rTh.xR1, 0.54), bp.crotchY + 60 * pSc, 14 * pSc, 46 * pSc, -0.05, glossLvl * 0.26);

        // Crisp organic micro-droplets & sliding sweat/rain beads
        const drawDroplet = (dx, dy, r, stretchY = 1.38) => {
          ctx.save();
          ctx.translate(dx, dy);
          ctx.scale(1, stretchY);
          // Delicate drop cast shadow
          ctx.fillStyle = 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',' + (0.24 * glossLvl).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(0.45, 0.75, r * 1.02, 0, Math.PI * 2); ctx.fill();
          // Translucent droplet body
          const dg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
          dg.addColorStop(0, 'rgba(255,255,255,' + (0.76 * glossLvl).toFixed(3) + ')');
          dg.addColorStop(0.55, 'rgba(246,248,255,' + (0.22 * glossLvl).toFixed(3) + ')');
          dg.addColorStop(1, 'rgba(255,255,255,' + (0.48 * glossLvl).toFixed(3) + ')');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          // Crisp pinpoint light catch
          ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.92, glossLvl * 0.95).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(-r * 0.30, -r * 0.30, Math.max(0.55, r * 0.32), 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };

        const r1 = liveRows[clampN(Math.round(bp.navelY + 18), 0, H)];
        const r2 = liveRows[clampN(Math.round(bp.crotchY + 40 * pSc), 0, H)];
        const r3 = liveRows[clampN(Math.round(bp.crotchY + 86 * pSc), 0, H)];
        const r4 = liveRows[clampN(Math.round(bp.crotchY + 128 * pSc), 0, H)];
        const beadScale = rain >= 0.4 ? 1.18 : 0.95;
        const drops = [
          [r1.cx + 18 * pSc, bp.navelY + 16, 1.55 * beadScale],
          [r1.cx - 22 * pSc, bp.navelY + 26, 1.35 * beadScale],
          [lerp(r2.xR0, r2.xR1, 0.62), bp.crotchY + 38 * pSc, 1.75 * beadScale],
          [lerp(r2.xL0, r2.xL1, 0.34), bp.crotchY + 50 * pSc, 1.55 * beadScale],
          [lerp(r3.xR0, r3.xR1, 0.40), bp.crotchY + 84 * pSc, 1.85 * beadScale],
          [lerp(r3.xL0, r3.xL1, 0.58), bp.crotchY + 94 * pSc, 1.60 * beadScale],
        ];
        if (rain >= 0.32 || sweat >= 0.62) {
          drops.push(
            [lerp(r4.xL0, r4.xL1, 0.44), bp.crotchY + 126 * pSc, 1.70 * beadScale],
            [lerp(r4.xR0, r4.xR1, 0.64), bp.crotchY + 118 * pSc, 1.45 * beadScale],
            [lerp(r2.xR0, r2.xR1, 0.26), bp.crotchY + 62 * pSc, 1.35 * beadScale]
          );
        }
        drops.forEach(([x, y, r]) => drawDroplet(x, y, r));
      }

      // 3. Subtle rosy finger-grip impressions on outer upper thigh (from story marks or accumulated bare-skin touch!)
      if (cfg.fingerMarks || phys.skinTouchCount >= 2) {
        const yBase = bp.crotchY + 48 * pSc;
        const rM = liveRows[clampN(Math.round(yBase), 0, H)];
        const fx0 = lerp(rM.xR0, rM.xR1, 0.72);
        const mkA = cfg.fingerMarks ? 0.30 : 0.22;
        [[-2, -10, 6.5, 4.2, -0.25], [2, -1, 7.2, 4.5, -0.18], [0, 8, 6.2, 4.0, -0.12]].forEach(([ox, oy, rx, ry, rot]) => {
          ctx.save();
          ctx.translate(fx0 + ox, yBase + oy);
          ctx.rotate(rot);
          ctx.scale(1, ry / rx);
          const mg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          mg.addColorStop(0, 'rgba(' + pal.mucosal[0] + ',' + Math.max(0, pal.mucosal[1] - 18) + ',' + Math.max(0, pal.mucosal[2] - 10) + ',' + mkA.toFixed(3) + ')');
          mg.addColorStop(0.65, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (mkA * 0.42).toFixed(3) + ')');
          mg.addColorStop(1, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      // 4. Delicate faint rose kiss mark on upper inner thigh
      if (cfg.kissMark) {
        const ky = bp.crotchY + 34 * pSc;
        const rK = liveRows[clampN(Math.round(ky), 0, H)];
        const kx = lerp(rK.xL0, rK.xL1, 0.66);
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(-0.22);
        const kg = ctx.createRadialGradient(0, 0, 1, 0, 0, 7.2);
        kg.addColorStop(0, 'rgba(198,64,98,0.34)');
        kg.addColorStop(0.55, 'rgba(218,92,120,0.18)');
        kg.addColorStop(1, 'rgba(218,92,120,0)');
        ctx.fillStyle = kg;
        ctx.beginPath(); ctx.ellipse(0, 0, 7.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 5. Crisp miniature pastel band-aid on outer lower thigh / above knee
      if (cfg.bandAid) {
        const by = bp.kneeY - 26 * pSc;
        const rB = liveRows[clampN(Math.round(by), 0, H)];
        const bx = lerp(rB.xL0, rB.xL1, 0.34);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.34);
        ctx.fillStyle = 'rgba(65,35,30,0.16)';
        ctx.beginPath(); ctx.roundRect(-11.5, -4.0 + 1.0, 23, 8.6, 4.2); ctx.fill();
        const bg = ctx.createLinearGradient(-11, -4, 11, 4);
        bg.addColorStop(0, '#f3d8c4'); bg.addColorStop(0.5, '#fae7d8'); bg.addColorStop(1, '#ecc8b0');
        ctx.fillStyle = bg;
        ctx.strokeStyle = 'rgba(176,126,96,0.55)';
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.roundRect(-11.5, -4.2, 23, 8.4, 4.2); ctx.fill(); ctx.stroke();
        // Center gauze pad
        ctx.fillStyle = 'rgba(255,251,247,0.88)';
        ctx.beginPath(); ctx.roundRect(-4.2, -3.2, 8.4, 6.4, 1.4); ctx.fill();
        // Tiny breathable perforations
        ctx.fillStyle = 'rgba(168,118,92,0.42)';
        [-8.5, -6.5, 6.5, 8.5].forEach(px => {
          ctx.beginPath(); ctx.arc(px, -1.4, 0.55, 0, Math.PI * 2); ctx.arc(px, 1.4, 0.55, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      ctx.restore();
    }

    function drawSkinTouchLayer() {
      const d = Math.max(0, phys.touchDepth);
      if (d < 0.015 && phys.touchTrail.length === 0) return;
      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;

      ctx.save();
      traceBodySilhouette(ctx);
      ctx.clip();

      // Soft warm blush trail left by gentle sliding touch
      for (let i = 0; i < phys.touchTrail.length; i++) {
        const pt = phys.touchTrail[i];
        if (pt.a <= 0.01) continue;
        const rad = 22 + (1 - pt.a) * 10;
        const tg = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, rad);
        tg.addColorStop(0, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (pt.a * 0.24).toFixed(3) + ')');
        tg.addColorStop(0.6, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (pt.a * 0.09).toFixed(3) + ')');
        tg.addColorStop(1, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',0)');
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2); ctx.fill();
      }

      // Elastic soft-tissue dimple shading under fingertip
      if (d >= 0.015) {
        const tx = phys.touchX, ty = phys.touchY;
        const rOuter = 20 + d * 8;
        // 1. Displaced skin soft rim highlight
        const rimG = ctx.createRadialGradient(tx + 2.5, ty + 2.8, rOuter * 0.32, tx, ty, rOuter);
        rimG.addColorStop(0, 'rgba(' + pal.lit[0] + ',' + pal.lit[1] + ',' + pal.lit[2] + ',0)');
        rimG.addColorStop(0.62, 'rgba(' + pal.lit[0] + ',' + pal.lit[1] + ',' + pal.lit[2] + ',' + (d * 0.24).toFixed(3) + ')');
        rimG.addColorStop(1, 'rgba(' + pal.lit[0] + ',' + pal.lit[1] + ',' + pal.lit[2] + ',0)');
        ctx.fillStyle = rimG;
        ctx.beginPath(); ctx.arc(tx, ty, rOuter, 0, Math.PI * 2); ctx.fill();

        // 2. Concave inward shadow + subtle rosy warmth at press core
        const coreR = 13 + d * 5;
        const depG = ctx.createRadialGradient(tx - 2.2, ty - 2.4, 1.5, tx, ty, coreR);
        depG.addColorStop(0, 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',' + (d * 0.25).toFixed(3) + ')');
        depG.addColorStop(0.55, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (d * 0.16).toFixed(3) + ')');
        depG.addColorStop(1, 'rgba(' + pal.shade[0] + ',' + pal.shade[1] + ',' + pal.shade[2] + ',0)');
        ctx.fillStyle = depG;
        ctx.beginPath(); ctx.arc(tx, ty, coreR, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    // 剧情体表外观联动层（微汗高光水珠 / 雨水湿润水珠 / 潮热红晕 / 肌肤指印吻痕 / 腿侧创可贴；纯视觉，无对话气泡）
    function drawStoryConditionLayer() {
      const sweat = clampN(cfg.sweat || 0, 0, 1);
      const rain = clampN(cfg.rainWet || 0, 0, 1);
      const flush = clampN(cfg.arousalFlush || 0, 0, 1);
      const hasMarks = Boolean(cfg.fingerMarks || cfg.kissMark || cfg.bandAid || phys.skinTouchCount >= 2);
      if (sweat < 0.14 && rain < 0.14 && flush < 0.20 && !hasMarks) return;

      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      const bp = getBodyParams();
      const pSc = bp.isPetite ? 0.84 : 1.0;

      ctx.save();
      traceBodySilhouette(ctx);
      ctx.clip();

      // 1. Arousal / afterglow warm rose flush blooming across lower belly, hips & inner thighs
      if (flush >= 0.20) {
        const fa = clampN((flush - 0.15) / 0.85, 0, 1);
        const rHip = liveRows[clampN(Math.round(bp.hipY + 8), 0, H)];
        const rThigh = liveRows[clampN(Math.round(bp.crotchY + 46 * pSc), 0, H)];
        const drawFlush = (fx, fy, rx, ry, a) => {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(1, ry / rx);
          const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
          fg.addColorStop(0, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + a.toFixed(3) + ')');
          fg.addColorStop(0.6, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (a * 0.42).toFixed(3) + ')');
          fg.addColorStop(1, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        // Inner upper thigh warmth
        drawFlush(lerp(rThigh.xL0, rThigh.xL1, 0.72), bp.crotchY + 42 * pSc, 28 * pSc, 36 * pSc, fa * 0.22);
        drawFlush(lerp(rThigh.xR0, rThigh.xR1, 0.28), bp.crotchY + 42 * pSc, 28 * pSc, 36 * pSc, fa * 0.22);
        // Subtle iliac hip & lower tummy glow
        drawFlush(lerp(rHip.xL0, rHip.cx, 0.45), bp.hipY - 4, 34 * pSc, 24 * pSc, fa * 0.16);
        drawFlush(lerp(rHip.cx, rHip.xR1, 0.55), bp.hipY - 4, 34 * pSc, 24 * pSc, fa * 0.16);
      }

      // 2. Sweat & rain glistening skin sheen bands + crisp delicate micro-droplets
      const glossLvl = clampN(Math.max(sweat, rain * 1.05), 0, 1);
      if (glossLvl >= 0.18) {
        // Soft glossy skin sheen on lower belly & outer thighs
        const rBelly = liveRows[clampN(Math.round(bp.navelY + 12), 0, H)];
        const rTh = liveRows[clampN(Math.round(bp.crotchY + 62 * pSc), 0, H)];
        const drawSheen = (sx, sy, rx, ry, rot, a) => {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(rot);
          ctx.scale(1, ry / rx);
          const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          sg.addColorStop(0, 'rgba(255,252,250,' + a.toFixed(3) + ')');
          sg.addColorStop(0.55, 'rgba(255,248,246,' + (a * 0.35).toFixed(3) + ')');
          sg.addColorStop(1, 'rgba(255,248,246,0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };
        drawSheen(rBelly.cx - 10 * pSc, bp.navelY + 12, 22 * pSc, 11 * pSc, -0.08, glossLvl * 0.26);
        drawSheen(lerp(rTh.xL0, rTh.xL1, 0.44), bp.crotchY + 60 * pSc, 14 * pSc, 46 * pSc, 0.05, glossLvl * 0.30);
        drawSheen(lerp(rTh.xR0, rTh.xR1, 0.54), bp.crotchY + 60 * pSc, 14 * pSc, 46 * pSc, -0.05, glossLvl * 0.26);

        // Crisp organic micro-droplets & sliding sweat/rain beads
        const drawDroplet = (dx, dy, r, stretchY = 1.38) => {
          ctx.save();
          ctx.translate(dx, dy);
          ctx.scale(1, stretchY);
          // Delicate drop cast shadow
          ctx.fillStyle = 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',' + (0.24 * glossLvl).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(0.45, 0.75, r * 1.02, 0, Math.PI * 2); ctx.fill();
          // Translucent droplet body
          const dg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
          dg.addColorStop(0, 'rgba(255,255,255,' + (0.76 * glossLvl).toFixed(3) + ')');
          dg.addColorStop(0.55, 'rgba(246,248,255,' + (0.22 * glossLvl).toFixed(3) + ')');
          dg.addColorStop(1, 'rgba(255,255,255,' + (0.48 * glossLvl).toFixed(3) + ')');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          // Crisp pinpoint light catch
          ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.92, glossLvl * 0.95).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(-r * 0.30, -r * 0.30, Math.max(0.55, r * 0.32), 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };

        const r1 = liveRows[clampN(Math.round(bp.navelY + 18), 0, H)];
        const r2 = liveRows[clampN(Math.round(bp.crotchY + 40 * pSc), 0, H)];
        const r3 = liveRows[clampN(Math.round(bp.crotchY + 86 * pSc), 0, H)];
        const r4 = liveRows[clampN(Math.round(bp.crotchY + 128 * pSc), 0, H)];
        const beadScale = rain >= 0.4 ? 1.18 : 0.95;
        const drops = [
          [r1.cx + 18 * pSc, bp.navelY + 16, 1.55 * beadScale],
          [r1.cx - 22 * pSc, bp.navelY + 26, 1.35 * beadScale],
          [lerp(r2.xR0, r2.xR1, 0.62), bp.crotchY + 38 * pSc, 1.75 * beadScale],
          [lerp(r2.xL0, r2.xL1, 0.34), bp.crotchY + 50 * pSc, 1.55 * beadScale],
          [lerp(r3.xR0, r3.xR1, 0.40), bp.crotchY + 84 * pSc, 1.85 * beadScale],
          [lerp(r3.xL0, r3.xL1, 0.58), bp.crotchY + 94 * pSc, 1.60 * beadScale],
        ];
        if (rain >= 0.32 || sweat >= 0.62) {
          drops.push(
            [lerp(r4.xL0, r4.xL1, 0.44), bp.crotchY + 126 * pSc, 1.70 * beadScale],
            [lerp(r4.xR0, r4.xR1, 0.64), bp.crotchY + 118 * pSc, 1.45 * beadScale],
            [lerp(r2.xR0, r2.xR1, 0.26), bp.crotchY + 62 * pSc, 1.35 * beadScale]
          );
        }
        drops.forEach(([x, y, r]) => drawDroplet(x, y, r));
      }

      // 3. Subtle rosy finger-grip impressions on outer upper thigh (from story marks or accumulated bare-skin touch!)
      if (cfg.fingerMarks || phys.skinTouchCount >= 2) {
        const yBase = bp.crotchY + 48 * pSc;
        const rM = liveRows[clampN(Math.round(yBase), 0, H)];
        const fx0 = lerp(rM.xR0, rM.xR1, 0.72);
        const mkA = cfg.fingerMarks ? 0.30 : 0.22;
        [[-2, -10, 6.5, 4.2, -0.25], [2, -1, 7.2, 4.5, -0.18], [0, 8, 6.2, 4.0, -0.12]].forEach(([ox, oy, rx, ry, rot]) => {
          ctx.save();
          ctx.translate(fx0 + ox, yBase + oy);
          ctx.rotate(rot);
          ctx.scale(1, ry / rx);
          const mg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          mg.addColorStop(0, 'rgba(' + pal.mucosal[0] + ',' + Math.max(0, pal.mucosal[1] - 18) + ',' + Math.max(0, pal.mucosal[2] - 10) + ',' + mkA.toFixed(3) + ')');
          mg.addColorStop(0.65, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',' + (mkA * 0.42).toFixed(3) + ')');
          mg.addColorStop(1, 'rgba(' + pal.mucosal[0] + ',' + pal.mucosal[1] + ',' + pal.mucosal[2] + ',0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      // 4. Delicate faint rose kiss mark on upper inner thigh
      if (cfg.kissMark) {
        const ky = bp.crotchY + 34 * pSc;
        const rK = liveRows[clampN(Math.round(ky), 0, H)];
        const kx = lerp(rK.xL0, rK.xL1, 0.66);
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(-0.22);
        const kg = ctx.createRadialGradient(0, 0, 1, 0, 0, 7.2);
        kg.addColorStop(0, 'rgba(198,64,98,0.34)');
        kg.addColorStop(0.55, 'rgba(218,92,120,0.18)');
        kg.addColorStop(1, 'rgba(218,92,120,0)');
        ctx.fillStyle = kg;
        ctx.beginPath(); ctx.ellipse(0, 0, 7.2, 4.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 5. Crisp miniature pastel band-aid on outer lower thigh / above knee
      if (cfg.bandAid) {
        const by = bp.kneeY - 26 * pSc;
        const rB = liveRows[clampN(Math.round(by), 0, H)];
        const bx = lerp(rB.xL0, rB.xL1, 0.34);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.34);
        ctx.fillStyle = 'rgba(65,35,30,0.16)';
        ctx.beginPath(); ctx.roundRect(-11.5, -4.0 + 1.0, 23, 8.6, 4.2); ctx.fill();
        const bg = ctx.createLinearGradient(-11, -4, 11, 4);
        bg.addColorStop(0, '#f3d8c4'); bg.addColorStop(0.5, '#fae7d8'); bg.addColorStop(1, '#ecc8b0');
        ctx.fillStyle = bg;
        ctx.strokeStyle = 'rgba(176,126,96,0.55)';
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.roundRect(-11.5, -4.2, 23, 8.4, 4.2); ctx.fill(); ctx.stroke();
        // Center gauze pad
        ctx.fillStyle = 'rgba(255,251,247,0.88)';
        ctx.beginPath(); ctx.roundRect(-4.2, -3.2, 8.4, 6.4, 1.4); ctx.fill();
        // Tiny breathable perforations
        ctx.fillStyle = 'rgba(168,118,92,0.42)';
        [-8.5, -6.5, 6.5, 8.5].forEach(px => {
          ctx.beginPath(); ctx.arc(px, -1.4, 0.55, 0, Math.PI * 2); ctx.arc(px, 1.4, 0.55, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }

      ctx.restore();
    }


    function getWardrobeEnv() {
      return {
        ctx, W, H, SKIRT_COLS, cfg, phys, liveRows,
        getBodyParams, traceBodySilhouette, traceOuterEnvelope,
        patLaceDark, patLaceLight, patDenim, patTwill, clampN, lerp, smoothstep,
      };
    }

    function getPantyMetrics() {
      return PeekPantiesModule.getMetrics(getWardrobeEnv());
    }

    function drawPantiesLayer() {
      PeekPantiesModule.drawLayer(getWardrobeEnv());
    }

    function getTearLiveGeom(tear, stTop) {
      const bp = getBodyParams();
      const isR = tear.side === 'R';
      if (isR ? stTop.offR : stTop.offL) return null;
      const baseTop = isPH() ? bp.phTopY : bp.thighTopY;
      const curTop = isR ? stTop.yR : stTop.yL;
      const ty = tear.relY + (curTop - baseTop);
      if (ty < curTop + 8 || ty > H + 10) return null;
      const r = liveRows[clampN(Math.round(ty), 0, H)];
      const legL = ty < bp.crotchY ? (isR ? r.cx + 2 : r.xL0) : (isR ? r.xR0 : r.xL0);
      const legR = ty < bp.crotchY ? (isR ? r.xR1 : r.cx - 2) : (isR ? r.xR1 : r.xL1);
      const legW = Math.max(16, legR - legL);
      const tx = lerp(legL, legR, clampN(tear.uLeg, 0.16, 0.84));
      const rx = clampN(tear.rx, 7, legW * 0.40);
      const ry = clampN(tear.ry, 13, 44);
      const seed = tear.seed || 1.7;
      const N = 32;
      const pts = [];
      const cosA = Math.cos(tear.angle || 0), sinA = Math.sin(tear.angle || 0);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Authentic vertically-split spindle/almond stocking gash: sharp tapered top & bottom V-tips where ladder runs launch, natural uneven fiber scallops along sides
        const tipTaper = 1 - 0.56 * Math.pow(Math.abs(sa), 2.15);
        const sideWave = 1 + 0.085 * Math.sin(a * 3 + seed * 2.4) + 0.055 * Math.cos(a * 7 - seed * 4.1) + 0.03 * Math.sin(a * 11 + seed * 1.9);
        const yWave = 1 + 0.04 * Math.sin(a * 4 + seed * 3.3);
        const lx = ca * rx * tipTaper * sideWave;
        const ly = sa * ry * yWave;
        pts.push({
          x: tx + lx * cosA - ly * sinA,
          y: ty + lx * sinA + ly * cosA,
        });
      }
      // Compute exact top & bottom apex coordinates for seamless ladder-run anchoring
      const topPt = { x: tx + ry * sinA, y: ty - ry * cosA };
      const botPt = { x: tx - ry * sinA, y: ty + ry * cosA };
      return {
        isR, tx, ty, rx, ry, legL, legR, legTop: curTop,
        angle: tear.angle || 0, seed,
        runsUp: tear.runsUp || 28,
        runsDown: tear.runsDown || 44,
        topPt, botPt,
        pts,
      };
    }

    function traceClosedPoly(c, pts) {
      if (!pts || pts.length < 3) return;
      c.beginPath();
      const last = pts[pts.length - 1], first = pts[0];
      c.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], nxt = pts[(i + 1) % pts.length];
        c.quadraticCurveTo(p.x, p.y, (p.x + nxt.x) * 0.5, (p.y + nxt.y) * 0.5);
      }
      c.closePath();
    }

    function drawStockingsLayer() {
      if (cfg.stocking === 'bare') return;
      const stTop = getStTop();
      if (stTop.offL && stTop.offR) return;
      const ph = isPH(), th = isTH(), stId = cfg.stocking, pullLen = Math.hypot(phys.pinchDX, phys.pinchDY);
      const stress = clampN(phys.pinchStress || 0, 0, 1);
      const activeTears = (phys.hoseTears && phys.hoseTears.length)
        ? phys.hoseTears.map(t => getTearLiveGeom(t, stTop)).filter(Boolean)
        : [];
      const hasTears = activeTears.length > 0;
      const isW = stId === 'white_tights' || stId === 'thigh_white';
      const isSkin = stId.includes('skin');
      const isBrown = stId === 'brown_tights';
      const isFish = stId === 'fishnet_black';

      // When torn holes exist, compose the stocking onto an offscreen Retina layer first so destination-out cleanly reveals real skin & panties underneath!
      let hc = ctx;
      if (hasTears) {
        hoseCompCtx.setTransform(1, 0, 0, 1, 0, 0);
        hoseCompCtx.clearRect(0, 0, SW, SH);
        hoseCompCtx.setTransform(SS, 0, 0, SS, 0, 0);
        hc = hoseCompCtx;
      }

      hc.save();
      // Exact body silhouette clip: guarantees pantyhose NEVER overflows or leaves hip triangles
      traceBodySilhouette(hc);
      hc.clip();

      hc.beginPath();
      if (ph) {
        const rL = liveRows[clampN(Math.round(stTop.yL), 0, H)], rR = liveRows[clampN(Math.round(stTop.yR), 0, H)];
        hc.moveTo(0, stTop.yL);
        hc.lineTo(rL.xL0 - 16, stTop.yL);
        hc.quadraticCurveTo(W * 0.5, (stTop.yL + stTop.yR) * 0.5 + 11, rR.xR1 + 16, stTop.yR);
        hc.lineTo(W, stTop.yR);
        hc.lineTo(W, H + 10);
        hc.lineTo(0, H + 10);
        hc.closePath();
      } else {
        if (!stTop.offL) {
          const r = liveRows[clampN(Math.round(stTop.yL), 0, H)], clipX = lerp(r.xL0, r.xL1, 0.44);
          const pullY = (stId === 'garter_black' && phys.hoseDropL < 0.08) ? -5.5 : 0;
          hc.moveTo(0, stTop.yL);
          hc.lineTo(r.xL0 - 10, stTop.yL);
          if (pullY < 0) {
            hc.quadraticCurveTo((r.xL0 + clipX) * 0.5, stTop.yL + 6, clipX, stTop.yL + 5 + pullY);
            hc.quadraticCurveTo((clipX + r.xL1) * 0.5, stTop.yL + 6, r.xL1 + 8, stTop.yL + 1);
          } else {
            hc.quadraticCurveTo((r.xL0 + r.xL1) * 0.5, stTop.yL + 9, r.xL1 + 8, stTop.yL + 1);
          }
          hc.lineTo(r.cx, stTop.yL + 1);
          hc.lineTo(r.cx, H + 10);
          hc.lineTo(0, H + 10);
          hc.closePath();
        }
        if (!stTop.offR) {
          const r = liveRows[clampN(Math.round(stTop.yR), 0, H)], clipX = lerp(r.xR0, r.xR1, 0.56);
          const pullY = (stId === 'garter_black' && phys.hoseDropR < 0.08) ? -5.5 : 0;
          hc.moveTo(r.cx, stTop.yR + 1);
          hc.lineTo(r.xR0 - 8, stTop.yR + 1);
          if (pullY < 0) {
            hc.quadraticCurveTo((r.xR0 + clipX) * 0.5, stTop.yR + 6, clipX, stTop.yR + 5 + pullY);
            hc.quadraticCurveTo((clipX + r.xR1) * 0.5, stTop.yR + 6, r.xR1 + 10, stTop.yR);
          } else {
            hc.quadraticCurveTo((r.xR0 + r.xR1) * 0.5, stTop.yR + 9, r.xR1 + 10, stTop.yR);
          }
          hc.lineTo(W, stTop.yR);
          hc.lineTo(W, H + 10);
          hc.lineTo(r.cx, H + 10);
          hc.closePath();
        }
      }
      hc.clip();

      hc.drawImage(hoseBaseCache, 0, 0, W, H);
      if (cfg.gloss > 5 && !isFish) {
        hc.save(); hc.globalCompositeOperation = 'screen'; hc.drawImage(hoseSpecCache, 0, 0, W, H); hc.restore();
      }

      const bandCol = isW ? 'rgba(246,242,253,0.92)'
        : (isSkin ? 'rgba(222,182,160,0.52)' : (isBrown ? 'rgba(66,36,28,0.82)' : (stId === 'thigh_purple_gold' ? 'rgba(46,20,56,0.94)' : 'rgba(22,17,30,0.86)')));

      // Temporarily bind drawing context alias for waistbands/cuffs/on-leg pinch rendering
      const origCtx = ctx;
      const drawWaistAndCuffs = c => {
      if (ph) {
        const rL = liveRows[clampN(Math.round(stTop.yL), 0, H)], rR = liveRows[clampN(Math.round(stTop.yR), 0, H)];
        const ym = (stTop.yL + stTop.yR) * 0.5 + 11;
        const wbH = isFish ? 14 : 11;

        c.save();
        c.beginPath();
        c.moveTo(rL.xL0 - 16, stTop.yL); c.quadraticCurveTo(W * 0.5, ym, rR.xR1 + 16, stTop.yR);
        c.lineTo(rR.xR1 + 16, stTop.yR + wbH); c.quadraticCurveTo(W * 0.5, ym + wbH, rL.xL0 - 16, stTop.yL + wbH);
        c.closePath();
        c.fillStyle = bandCol;
        c.fill();
        c.save();
        c.clip();
        if (isFish) {
          c.fillStyle = patLaceDark; c.globalAlpha = 0.72;
          c.fillRect(rL.xL0 - 16, Math.min(stTop.yL, stTop.yR) - 4, (rR.xR1 - rL.xL0) + 32, wbH + 20);
          c.globalAlpha = 1;
        } else {
          c.strokeStyle = isW ? 'rgba(176,166,202,0.28)' : (isSkin ? 'rgba(182,138,116,0.24)' : 'rgba(255,255,255,0.10)');
          c.lineWidth = 0.8;
          [3.5, 7.2].forEach(off => {
            c.beginPath();
            c.moveTo(rL.xL0 - 10, stTop.yL + off); c.quadraticCurveTo(W * 0.5, ym + off, rR.xR1 + 10, stTop.yR + off);
            c.stroke();
          });
        }
        const wbg = c.createLinearGradient(rL.xL0, 0, rR.xR1, 0);
        wbg.addColorStop(0, isW ? 'rgba(145,134,175,0.24)' : (isSkin ? 'rgba(162,116,94,0.18)' : 'rgba(0,0,0,0.34)'));
        wbg.addColorStop(0.5, 'rgba(255,255,255,0.16)');
        wbg.addColorStop(1, isW ? 'rgba(145,134,175,0.24)' : (isSkin ? 'rgba(162,116,94,0.18)' : 'rgba(0,0,0,0.34)'));
        c.fillStyle = wbg;
        c.fillRect(rL.xL0 - 16, Math.min(stTop.yL, stTop.yR) - 4, (rR.xR1 - rL.xL0) + 32, wbH + 22);
        c.restore();
        c.strokeStyle = isW ? 'rgba(176,166,202,0.44)' : (isSkin ? 'rgba(182,138,116,0.32)' : 'rgba(255,255,255,0.14)');
        c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(rL.xL0 - 10, stTop.yL + wbH); c.quadraticCurveTo(W * 0.5, ym + wbH, rR.xR1 + 10, stTop.yR + wbH); c.stroke();
        c.restore();

        if ((phys.hoseDropL + phys.hoseDropR) * 0.5 > 0.08) {
          c.save();
          c.filter = 'blur(0.8px)';
          c.strokeStyle = isW ? 'rgba(168,158,196,0.42)' : (isSkin ? 'rgba(172,126,102,0.30)' : 'rgba(10,7,16,0.44)');
          for (let k = 1; k <= 3; k++) {
            c.lineWidth = 3.0 - k * 0.55;
            c.beginPath(); c.moveTo(rL.xL0 - 10, stTop.yL + 9 + k * 7); c.quadraticCurveTo(W * 0.5, ym + 9 + k * 7, rR.xR1 + 10, stTop.yR + 9 + k * 7); c.stroke();
          }
          c.restore();
        }

        const seamEnd = liveRows[0].crotchY - 2;
        if (ym < seamEnd - 12 && !isFish) {
          c.save();
          c.strokeStyle = isW ? 'rgba(182,172,208,0.28)' : (isSkin ? 'rgba(176,128,106,0.18)' : 'rgba(12,8,20,0.24)');
          c.lineWidth = 0.85;
          c.beginPath(); c.moveTo(liveRows[150].cx, ym + wbH); c.lineTo(liveRows[seamEnd].cx, seamEnd); c.stroke();
          c.restore();
        }
      } else if (th) {
        const drawHoseBow = (bx, by, mainCol, darkCol, hiCol, sc = 0.85, pearl = true) => {
          c.save();
          c.translate(bx, by);
          c.scale(sc, sc);
          c.fillStyle = 'rgba(12,6,18,0.28)';
          c.beginPath(); c.ellipse(0, 1.8, 7.5, 2.8, 0, 0, Math.PI * 2); c.fill();
          [-1, 1].forEach(dir => {
            c.beginPath();
            c.moveTo(dir * 1.0, 1.2);
            c.quadraticCurveTo(dir * 4.0, 6.2, dir * 6.0, 12.2);
            c.lineTo(dir * 3.8, 10.8); c.lineTo(dir * 2.8, 13.0);
            c.quadraticCurveTo(dir * 1.5, 6.5, 0, 1.6);
            c.closePath();
            c.fillStyle = mainCol; c.fill();
            c.strokeStyle = darkCol; c.lineWidth = 0.6; c.stroke();
          });
          [-1, 1].forEach(dir => {
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(dir * 5.8, -5.0, dir * 11.2, -1.5, dir * 8.8, 3.2);
            c.bezierCurveTo(dir * 6.5, 5.6, dir * 2.8, 3.6, 0, 1.3);
            c.closePath();
            const lg = c.createLinearGradient(0, -4, dir * 10, 4);
            lg.addColorStop(0, darkCol); lg.addColorStop(0.45, mainCol); lg.addColorStop(0.75, hiCol); lg.addColorStop(1, mainCol);
            c.fillStyle = lg; c.fill();
            c.strokeStyle = darkCol; c.lineWidth = 0.6; c.stroke();
          });
          c.beginPath(); c.roundRect(-1.8, -1.7, 3.6, 3.8, 1.4);
          c.fillStyle = mainCol; c.fill(); c.strokeStyle = darkCol; c.lineWidth = 0.6; c.stroke();
          if (pearl) {
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(0, 0.2, 1.25, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        };

        const drawCuff = isR => {
          if (isR ? stTop.offR : stTop.offL) return;
          const cy = isR ? stTop.yR : stTop.yL, r = liveRows[clampN(Math.round(cy), 0, H)];
          const x0 = (isR ? r.xR0 : r.xL0) - 4, x1 = (isR ? r.xR1 : r.xL1) + 4, xm = (x0 + x1) * 0.5;
          const isWideLace = stId === 'garter_black' || stId === 'thigh_white';
          const bandH = isWideLace ? 25 : 21;
          const dipY = 8.5;

          c.save();
          c.beginPath();
          c.moveTo(x0, cy + bandH - 1); c.quadraticCurveTo(xm, cy + bandH + dipY - 1, x1, cy + bandH - 1);
          c.lineTo(x1, cy + bandH + 3.5); c.quadraticCurveTo(xm, cy + bandH + dipY + 3.5, x0, cy + bandH + 3.5);
          c.closePath();
          c.fillStyle = stId === 'thigh_white' ? 'rgba(136,120,168,0.22)' : 'rgba(6,4,14,0.34)';
          c.fill();

          const traceCuffBand = () => {
            c.beginPath();
            c.moveTo(x0, cy); c.quadraticCurveTo(xm, cy + dipY, x1, cy);
            c.lineTo(x1, cy + bandH); c.quadraticCurveTo(xm, cy + bandH + dipY, x0, cy + bandH);
            c.closePath();
          };
          traceCuffBand();

          if (isWideLace) {
            const isWhiteLace = stId === 'thigh_white';
            c.fillStyle = isWhiteLace ? 'rgba(255, 252, 255, 0.90)' : 'rgba(20, 15, 28, 0.86)';
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = isWhiteLace ? patLaceLight : patLaceDark;
            c.globalAlpha = isWhiteLace ? 0.92 : 0.86;
            c.fillRect(x0, cy - 4, x1 - x0, bandH + 18);
            c.globalAlpha = 1;
            if (isWhiteLace) {
              c.strokeStyle = 'rgba(244, 154, 194, 0.52)';
              c.lineWidth = 2.4;
              c.beginPath();
              c.moveTo(x0, cy + bandH * 0.56); c.quadraticCurveTo(xm, cy + bandH * 0.56 + dipY, x1, cy + bandH * 0.56);
              c.stroke();
              c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
              c.lineWidth = 0.8;
              c.beginPath();
              c.moveTo(x0, cy + bandH * 0.56 - 1.2); c.quadraticCurveTo(xm, cy + bandH * 0.56 + dipY - 1.2, x1, cy + bandH * 0.56 - 1.2);
              c.stroke();
            } else {
              c.strokeStyle = 'rgba(215, 198, 240, 0.24)';
              c.lineWidth = 0.9;
              c.beginPath();
              c.moveTo(x0, cy + bandH - 3.0); c.quadraticCurveTo(xm, cy + bandH + dipY - 3.0, x1, cy + bandH - 3.0);
              c.stroke();
            }
            const lg = c.createLinearGradient(x0, 0, x1, 0);
            if (isWhiteLace) {
              lg.addColorStop(0, 'rgba(148,136,178,0.34)');
              lg.addColorStop(0.22, 'rgba(182,172,208,0.08)');
              lg.addColorStop(0.50, 'rgba(255,255,255,0.44)');
              lg.addColorStop(0.78, 'rgba(182,172,208,0.08)');
              lg.addColorStop(1, 'rgba(148,136,178,0.34)');
            } else {
              lg.addColorStop(0, 'rgba(0,0,0,0.44)');
              lg.addColorStop(0.5, 'rgba(255,255,255,0.16)');
              lg.addColorStop(1, 'rgba(0,0,0,0.44)');
            }
            c.fillStyle = lg;
            c.fillRect(x0, cy - 4, x1 - x0, bandH + 18);
            c.restore();

            const drawCuffScallops = (yBase, amp) => {
              const scCount = 10;
              c.beginPath();
              for (let i = 0; i < scCount; i++) {
                const t0 = i / scCount, t1 = (i + 1) / scCount, tm = (t0 + t1) * 0.5;
                const yAt = t => yBase + Math.sin(t * Math.PI) * (dipY * 0.5);
                if (i === 0) c.moveTo(lerp(x0, x1, t0), yAt(t0));
                c.quadraticCurveTo(lerp(x0, x1, tm), yAt(tm) + amp, lerp(x0, x1, t1), yAt(t1));
              }
              c.strokeStyle = isWhiteLace ? 'rgba(198, 186, 222, 0.85)' : 'rgba(205, 192, 232, 0.42)';
              c.lineWidth = 1.15;
              c.stroke();
            };
            drawCuffScallops(cy + 1.0, -3.8);
            drawCuffScallops(cy + bandH, 3.2);

            if (isWhiteLace) {
              const bowX = lerp(x0, x1, isR ? 0.56 : 0.44);
              const bowY = cy + bandH * 0.56 + dipY * 0.48;
              drawHoseBow(bowX, bowY, '#f472b6', '#be185d', '#fce7f3', 0.84, true);
            }
          } else {
            c.fillStyle = bandCol; c.fill();
            c.save();
            c.clip();
            for (let rx = x0 + 2; rx < x1; rx += 3.5) {
              c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 0.7;
              c.beginPath(); c.moveTo(rx, cy - 2); c.lineTo(rx, cy + bandH + 12); c.stroke();
            }
            const cg = c.createLinearGradient(x0, 0, x1, 0);
            cg.addColorStop(0, 'rgba(0,0,0,0.44)');
            cg.addColorStop(0.22, 'rgba(0,0,0,0.08)');
            cg.addColorStop(0.50, 'rgba(255,255,255,0.14)');
            cg.addColorStop(0.78, 'rgba(0,0,0,0.08)');
            cg.addColorStop(1, 'rgba(0,0,0,0.44)');
            c.fillStyle = cg;
            c.fillRect(x0, cy - 4, x1 - x0, bandH + 18);

            if (stId === 'thigh_purple_gold') {
              const goldG = c.createLinearGradient(x0, 0, x1, 0);
              goldG.addColorStop(0, '#926114'); goldG.addColorStop(0.25, '#eab308'); goldG.addColorStop(0.5, '#fef08a'); goldG.addColorStop(0.75, '#eab308'); goldG.addColorStop(1, '#926114');
              c.strokeStyle = 'rgba(20,6,26,0.45)'; c.lineWidth = 3.8;
              c.beginPath(); c.moveTo(x0, cy + 6.5); c.quadraticCurveTo(xm, cy + 6.5 + dipY, x1, cy + 6.5); c.stroke();
              c.strokeStyle = goldG; c.lineWidth = 2.6;
              c.beginPath(); c.moveTo(x0, cy + 6.2); c.quadraticCurveTo(xm, cy + 6.2 + dipY, x1, cy + 6.2); c.stroke();
              c.strokeStyle = goldG; c.lineWidth = 1.35;
              c.beginPath(); c.moveTo(x0, cy + 12.2); c.quadraticCurveTo(xm, cy + 12.2 + dipY, x1, cy + 12.2); c.stroke();
            } else if (stId === 'thigh_sport') {
              const sportG = c.createLinearGradient(x0, 0, x1, 0);
              sportG.addColorStop(0, '#a6b3c8'); sportG.addColorStop(0.22, '#eef3fa'); sportG.addColorStop(0.5, '#ffffff'); sportG.addColorStop(0.78, '#eef3fa'); sportG.addColorStop(1, '#a6b3c8');
              c.strokeStyle = sportG;
              [{ dy: 5.5, lw: 3.1 }, { dy: 11.2, lw: 1.75 }, { dy: 15.6, lw: 1.75 }].forEach(st => {
                c.lineWidth = st.lw;
                c.beginPath(); c.moveTo(x0, cy + st.dy); c.quadraticCurveTo(xm, cy + st.dy + dipY, x1, cy + st.dy); c.stroke();
              });
            }
            c.restore();
            c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 0.85;
            c.beginPath(); c.moveTo(x0, cy + 0.6); c.quadraticCurveTo(xm, cy + dipY + 0.6, x1, cy + 0.6); c.stroke();
          }
          c.restore();
        };
        drawCuff(false); drawCuff(true);
      }
      };
      drawWaistAndCuffs(hc);

      // Enhanced on-leg nylon stretch deformation + realistic pre-rip splitting precursor when pulling!
      if (pullLen > 2) {
        const vibX = stress > 0.28 ? Math.sin(phys.time * 68) * stress * 1.35 : 0;
        const vibY = stress > 0.28 ? Math.cos(phys.time * 54) * stress * 0.95 : 0;
        const ax = phys.pinchAnchorX, ay = phys.pinchAnchorY;
        const rA = liveRows[clampN(Math.round(ay), 0, H)];
        const isR = phys.pinchSide ? phys.pinchSide === 'R' : (ax >= rA.cx);
        const legTopY = isR ? stTop.yR : stTop.yL;
        const gy = clampN(ay + phys.pinchDY + vibY, legTopY + 5, H - 5);
        const rG = liveRows[clampN(Math.round(gy), 0, H)];
        const legL = isR ? rG.xR0 : rG.xL0;
        const legR = isR ? rG.xR1 : rG.xL1;
        const legW = Math.max(18, legR - legL);
        const gx = clampN(ax + phys.pinchDX + vibX, legL + 2.5, legR - 2.5);
        const aClampedX = clampN(ax, (isR ? rA.xR0 : rA.xL0) + 3, (isR ? rA.xR1 : rA.xL1) - 3);
        const gdx = gx - aClampedX, gdy = gy - ay;
        const gLen = Math.hypot(gdx, gdy);
        const dirLen = gLen > 1.5 ? gLen : pullLen;
        const ux = (gLen > 1.5 ? gdx : phys.pinchDX) / dirLen;
        const uy = (gLen > 1.5 ? gdy : phys.pinchDY) / dirLen;
        const px = -uy, py = ux;
        const pullAngle = Math.atan2(uy, ux);
        const foldAlpha = clampN((pullLen - 2.0) / 22 + stress * 0.30, 0, 1);

        hc.save();
        hc.beginPath();
        if (isR) hc.rect(rA.cx + 0.5, 0, W - rA.cx, H);
        else hc.rect(0, 0, rA.cx - 0.5, H);
        hc.clip();

        // 1. Directional stretched-sheer thinning zone (softly reveals warmer skin through stretched weave, never a milky sticker!)
        const midX = lerp(aClampedX, gx, 0.44), midY = lerp(ay, gy, 0.44);
        const stretchRx = clampN(14 + pullLen * 0.56 + stress * 7, 14, Math.min(38, legW * 0.72));
        const stretchRy = clampN(11 + pullLen * 0.30 + stress * 4, 11, 24);
        const palSkin = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
        const thinA = clampN((pullLen / 46 + stress * 0.24) * (isW ? 0.22 : (isSkin ? 0.24 : 0.34)), 0, 0.36);
        hc.save();
        hc.translate(midX, midY);
        hc.rotate(pullAngle);
        const tgThin = hc.createRadialGradient(0, 0, 1.5, 0, 0, stretchRx);
        tgThin.addColorStop(0, 'rgba(' + palSkin.base[0] + ',' + palSkin.base[1] + ',' + palSkin.base[2] + ',' + thinA.toFixed(3) + ')');
        tgThin.addColorStop(0.58, 'rgba(' + palSkin.base[0] + ',' + palSkin.base[1] + ',' + palSkin.base[2] + ',' + (thinA * 0.35).toFixed(3) + ')');
        tgThin.addColorStop(1, 'rgba(' + palSkin.base[0] + ',' + palSkin.base[1] + ',' + palSkin.base[2] + ',0)');
        hc.fillStyle = tgThin;
        hc.scale(1, stretchRy / stretchRx);
        hc.beginPath(); hc.arc(0, 0, stretchRx, 0, Math.PI * 2); hc.fill();
        hc.restore();

        // 2. Smooth catenary fabric tension pleats converging cleanly into the pinched fingertip gather
        const foldDark = isW ? 'rgba(168,158,194,' : (isSkin ? 'rgba(154,104,80,' : (isBrown ? 'rgba(38,18,12,' : 'rgba(8,5,14,'));
        const foldLite = isW ? 'rgba(255,255,255,' : (isSkin ? 'rgba(255,248,242,' : 'rgba(232,226,248,');
        const maxSpan = Math.min(25, legW * 0.42);
        const backDist = Math.min(26, 12 + gLen * 0.46);

        hc.save();
        hc.filter = 'blur(1.7px)';
        [-0.86, -0.44, -0.14, 0.14, 0.44, 0.86].forEach((f, idx) => {
          const spread = maxSpan * f;
          const sx = clampN(aClampedX - ux * backDist + px * spread, legL + 2, legR - 2);
          const sy = clampN(ay - uy * backDist + py * spread, legTopY + 3, H - 3);
          const mx = clampN(lerp(sx, gx, 0.56) + px * (f * 2.2), legL + 2, legR - 2);
          const my = clampN(lerp(sy, gy, 0.56) + py * (f * 2.2), legTopY + 3, H - 3);
          const core = idx === 2 || idx === 3;
          const fGrad = hc.createLinearGradient(sx, sy, gx, gy);
          fGrad.addColorStop(0, foldDark + '0)');
          fGrad.addColorStop(0.45, foldDark + (foldAlpha * (core ? 0.24 : 0.15)).toFixed(3) + ')');
          fGrad.addColorStop(1, foldDark + (foldAlpha * (core ? 0.42 : 0.24)).toFixed(3) + ')');
          hc.beginPath();
          hc.moveTo(sx, sy); hc.quadraticCurveTo(mx, my, gx, gy);
          hc.strokeStyle = fGrad;
          hc.lineWidth = core ? 2.4 : 1.5;
          hc.stroke();

          const lGrad = hc.createLinearGradient(sx, sy, gx, gy);
          lGrad.addColorStop(0, foldLite + '0)');
          lGrad.addColorStop(0.5, foldLite + (foldAlpha * (core ? 0.20 : 0.11)).toFixed(3) + ')');
          lGrad.addColorStop(1, foldLite + (foldAlpha * (core ? 0.14 : 0.08)).toFixed(3) + ')');
          hc.beginPath();
          hc.moveTo(sx + px * 1.3, sy + py * 1.3); hc.quadraticCurveTo(mx + px * 1.3, my + py * 1.3, gx, gy);
          hc.strokeStyle = lGrad;
          hc.lineWidth = core ? 1.25 : 0.9;
          hc.stroke();
        });
        // Bunched nylon pucker directly under the pinched fingertip
        const bunchR = clampN(7.5 + pullLen * 0.18, 7.5, 15);
        const bunchG = hc.createRadialGradient(gx, gy, 0.8, gx, gy, bunchR);
        bunchG.addColorStop(0, foldDark + (foldAlpha * (isW ? 0.24 : 0.44)).toFixed(3) + ')');
        bunchG.addColorStop(0.60, foldDark + (foldAlpha * 0.14).toFixed(3) + ')');
        bunchG.addColorStop(1, 'rgba(0,0,0,0)');
        hc.fillStyle = bunchG; hc.beginPath(); hc.arc(gx, gy, bunchR, 0, Math.PI * 2); hc.fill();
        hc.restore();

        // 3. Organic incipient micro-split & faint ladder stress right before snapping into a full tear!
        if (stress > 0.34) {
          const snA = clampN((stress - 0.34) / 0.66, 0, 1);
          const cxS = lerp(aClampedX, gx, 0.34), cyS = lerp(ay, gy, 0.34);
          const splitH = 6.5 + snA * 11.5;
          const splitW = 1.4 + snA * 3.8;
          hc.save();
          // Faint vertical stress run beginning to separate above & below
          const runLen = 9 + snA * 18;
          const runG = hc.createLinearGradient(0, cyS - splitH - runLen, 0, cyS + splitH + runLen);
          const rCol = palSkin.base[0] + ',' + palSkin.base[1] + ',' + palSkin.base[2];
          runG.addColorStop(0, 'rgba(' + rCol + ',0)');
          runG.addColorStop(0.35, 'rgba(' + rCol + ',' + (snA * 0.28).toFixed(3) + ')');
          runG.addColorStop(0.5, 'rgba(' + rCol + ',' + (snA * 0.45).toFixed(3) + ')');
          runG.addColorStop(0.65, 'rgba(' + rCol + ',' + (snA * 0.28).toFixed(3) + ')');
          runG.addColorStop(1, 'rgba(' + rCol + ',0)');
          hc.strokeStyle = runG;
          hc.lineWidth = 1.8 + snA * 1.4;
          hc.beginPath();
          hc.moveTo(cxS, cyS - splitH - runLen);
          hc.lineTo(cxS, cyS + splitH + runLen);
          hc.stroke();

          // Slender vertical almond micro-gap peeking warm skin right before tearing
          hc.beginPath();
          hc.moveTo(cxS, cyS - splitH);
          hc.quadraticCurveTo(cxS + splitW, cyS, cxS, cyS + splitH);
          hc.quadraticCurveTo(cxS - splitW, cyS, cxS, cyS - splitH);
          hc.closePath();
          hc.fillStyle = 'rgba(' + rCol + ',' + (snA * (isW ? 0.45 : 0.72)).toFixed(3) + ')';
          hc.fill();
          hc.strokeStyle = isW ? 'rgba(176,166,196,' + (snA * 0.45).toFixed(3) + ')' : 'rgba(14,10,22,' + (snA * 0.56).toFixed(3) + ')';
          hc.lineWidth = 0.75;
          hc.stroke();

          // Tiny delicate horizontal micro-fibers straining across the opening gap
          hc.strokeStyle = isW ? 'rgba(255,255,255,' + (snA * 0.62).toFixed(3) + ')' : 'rgba(32,24,42,' + (snA * 0.52).toFixed(3) + ')';
          hc.lineWidth = 0.5;
          for (let yy = -splitH * 0.65; yy <= splitH * 0.65; yy += 2.6) {
            const frac = 1 - Math.abs(yy / splitH);
            const hw = splitW * frac * 0.92;
            hc.beginPath();
            hc.moveTo(cxS - hw, cyS + yy);
            hc.lineTo(cxS + hw, cyS + yy);
            hc.stroke();
          }
          hc.restore();
        }
        hc.restore();
      }

      // 4. Carve authentic torn holes & tapered vertical ladder runs out of the offscreen stocking canvas!
      if (hasTears) {
        hc.save();
        hc.globalCompositeOperation = 'destination-out';
        activeTears.forEach(tg => {
          // Tapered ladder-run thinning channels anchored seamlessly at the top & bottom V-tips of the gash!
          const drawTaperedRun = (anchorX, anchorY, dirY, runLen, baseW) => {
            if (isFish || runLen < 4) return;
            const endY = clampN(anchorY + dirY * runLen, tg.legTop + 2, H - 2);
            const steps = 10;
            for (let k = 0; k < steps; k++) {
              const t0 = k / steps, t1 = (k + 1) / steps;
              const y0 = lerp(anchorY, endY, t0), y1 = lerp(anchorY, endY, t1);
              const w = baseW * (1 - t0 * 0.74);
              const a = (1 - t0) * (isW ? 0.34 : 0.48);
              const drift0 = Math.sin(t0 * 2.5 + tg.seed) * 1.1;
              const drift1 = Math.sin(t1 * 2.5 + tg.seed) * 1.1;
              hc.strokeStyle = 'rgba(0,0,0,' + a.toFixed(3) + ')';
              hc.lineWidth = Math.max(0.8, w);
              hc.beginPath();
              hc.moveTo(anchorX + drift0, y0);
              hc.lineTo(anchorX + drift1, y1);
              hc.stroke();
            }
          };
          drawTaperedRun(tg.topPt.x, tg.topPt.y, -1, tg.runsUp, 3.6);
          drawTaperedRun(tg.botPt.x, tg.botPt.y, 1, tg.runsDown, 4.2);
          drawTaperedRun(tg.topPt.x + tg.rx * 0.22, tg.topPt.y + 4, -1, tg.runsUp * 0.52, 2.0);
          drawTaperedRun(tg.botPt.x - tg.rx * 0.20, tg.botPt.y - 4, 1, tg.runsDown * 0.62, 2.2);

          // Main organic jagged gash cleanly punched through both base nylon & specular gloss!
          traceClosedPoly(hc, tg.pts);
          hc.fillStyle = 'rgba(0,0,0,1)';
          hc.fill();
        });
        hc.restore();
        hc.restore(); // end clip on hoseCompCtx

        // Composite punched stocking layer onto main stage canvas (reveals genuine underlying skin, mole & blush!)
        origCtx.drawImage(hoseCompCache, 0, 0, W, H);

        // 5. Render ultra-fine curled elastic rims, skin shadows, delicate tapered ladder rungs & wispy edge threads!
        origCtx.save();
        traceBodySilhouette(origCtx);
        origCtx.clip();

        // Stocking-material-accurate curled edge colors (zero heavy cartoon ink outlines!)
        const rimSoftHalo = isW ? 'rgba(252,249,255,0.58)'
          : (isSkin ? 'rgba(196,150,126,0.34)' : (isBrown ? 'rgba(54,28,20,0.44)' : 'rgba(14,10,22,0.46)'));
        const rimRoll = isW ? 'rgba(255,253,255,0.92)'
          : (isSkin ? 'rgba(208,162,138,0.62)' : (isBrown ? 'rgba(62,32,22,0.74)' : 'rgba(18,14,26,0.74)'));
        const rimSeam = isW ? 'rgba(194,184,210,0.42)'
          : (isSkin ? 'rgba(255,244,234,0.32)' : 'rgba(218,208,238,0.22)');
        const skinCast = isW ? 'rgba(156,126,138,0.24)' : 'rgba(44,16,26,0.26)';
        const threadCol = isW ? 'rgba(250,246,255,0.76)'
          : (isSkin ? 'rgba(202,154,128,0.48)' : (isBrown ? 'rgba(64,34,24,0.52)' : 'rgba(24,18,34,0.54)'));

        activeTears.forEach(tg => {
          // A) Tapered vertical ladder runs with crisp micro horizontal nylon rungs + subtle side gather borders
          const drawLadderDetail = (anchorX, anchorY, dirY, runLen, baseHalfW) => {
            if (isFish || runLen < 5) return;
            const endY = clampN(anchorY + dirY * runLen, tg.legTop + 3, H - 3);
            const span = Math.max(1, Math.abs(endY - anchorY));
            const rungColBase = isW ? 'rgba(248,244,255,' : (isSkin ? 'rgba(192,146,122,' : (isBrown ? 'rgba(56,28,20,' : 'rgba(18,13,26,'));
            const edgeColBase = isW ? 'rgba(192,182,208,' : (isSkin ? 'rgba(170,122,98,' : 'rgba(12,8,20,');

            // Whisper-thin tightened nylon side edges of the ladder channel
            origCtx.lineWidth = 0.55;
            [-1, 1].forEach(sideSign => {
              origCtx.beginPath();
              for (let k = 0; k <= 8; k++) {
                const t = k / 8;
                const yy = lerp(anchorY, endY, t);
                const hw = baseHalfW * (1 - t * 0.72);
                const drift = Math.sin(t * 2.5 + tg.seed) * 1.1;
                const px = anchorX + drift + sideSign * hw;
                if (k === 0) origCtx.moveTo(px, yy); else origCtx.lineTo(px, yy);
              }
              origCtx.strokeStyle = edgeColBase + (isW ? '0.26)' : '0.32)');
              origCtx.stroke();
            });

            // Microscopic horizontal pulled ladder rungs
            origCtx.lineWidth = 0.5;
            const stepY = 1.9;
            for (let d = 1.5; d < span; d += stepY) {
              const t = d / span;
              const yy = anchorY + dirY * d;
              const hw = baseHalfW * (1 - t * 0.74);
              const env = (1 - t) * clampN(d / 4, 0.25, 1);
              const drift = Math.sin(t * 2.5 + tg.seed) * 1.1;
              origCtx.strokeStyle = rungColBase + (env * (isW ? 0.58 : 0.42)).toFixed(3) + ')';
              origCtx.beginPath();
              origCtx.moveTo(anchorX + drift - hw, yy);
              origCtx.lineTo(anchorX + drift + hw, yy);
              origCtx.stroke();
            }
          };
          drawLadderDetail(tg.topPt.x, tg.topPt.y, -1, tg.runsUp, 2.2);
          drawLadderDetail(tg.botPt.x, tg.botPt.y, 1, tg.runsDown, 2.5);
          drawLadderDetail(tg.topPt.x + tg.rx * 0.22, tg.topPt.y + 4, -1, tg.runsUp * 0.52, 1.25);
          drawLadderDetail(tg.botPt.x - tg.rx * 0.20, tg.botPt.y - 4, 1, tg.runsDown * 0.62, 1.35);

          // B) Soft inner cast shadow on exposed bare thigh skin + delicate near-tip bridging strands (keeps center bare skin crisp & unobstructed!)
          origCtx.save();
          traceClosedPoly(origCtx, tg.pts);
          origCtx.clip();

          // Subtle directional drop shadow of fabric rim on skin
          origCtx.save();
          origCtx.translate(0.7, 1.0);
          traceClosedPoly(origCtx, tg.pts);
          origCtx.strokeStyle = skinCast;
          origCtx.lineWidth = 3.0;
          origCtx.filter = 'blur(1.4px)';
          origCtx.stroke();
          origCtx.restore();

          // Delicate ultra-fine translucent nylon micro-fibers mostly bridging near the narrow top & bottom V-tips + 1 faint sweeping strand
          const sway = Math.sin(phys.time * 2.4 + tg.seed) * 0.7 + phys.shiver * 1.8 * Math.sin(phys.time * 36);
          const Np = tg.pts.length;
          const tipPairs = isFish
            ? [[3, 13], [6, 10], [18, 30], [21, 27], [1, 15]]
            : [[5, 11], [7, 9], [21, 27], [23, 25]];
          tipPairs.forEach((pair, si) => {
            const pA = tg.pts[pair[0] % Np], pB = tg.pts[pair[1] % Np];
            const mx = (pA.x + pB.x) * 0.5 + (si % 2 ? 1.8 : -1.8) + sway * 0.5;
            const my = (pA.y + pB.y) * 0.5 + (si < 2 ? 1.4 : -1.4);
            origCtx.strokeStyle = threadCol;
            origCtx.lineWidth = isFish ? 0.72 : 0.48;
            origCtx.beginPath();
            origCtx.moveTo(pA.x, pA.y);
            origCtx.quadraticCurveTo(mx, my, pB.x, pB.y);
            origCtx.stroke();
          });

          // 3 tiny loose curled micro-threads clinging inward along the torn rim
          [2, 14, 19].forEach((idx, wi) => {
            const p0 = tg.pts[(idx + Math.floor(tg.seed)) % Np];
            const vx = tg.tx - p0.x, vy = tg.ty - p0.y;
            const vn = Math.max(1, Math.hypot(vx, vy));
            const len = 3.2 + (wi % 2) * 2.2;
            const ex = p0.x + (vx / vn) * len + sway * 0.6;
            const ey = p0.y + (vy / vn) * len + 1.8;
            origCtx.strokeStyle = threadCol;
            origCtx.lineWidth = 0.45;
            origCtx.beginPath();
            origCtx.moveTo(p0.x, p0.y);
            origCtx.quadraticCurveTo(p0.x + (vx / vn) * len * 0.45 + (wi - 1) * 1.6, p0.y + (vy / vn) * len * 0.35 + 1.2, ex, ey);
            origCtx.stroke();
          });
          origCtx.restore();

          // C) Delicate curled elastic stocking edge (soft blurred gather halo + fine rolled fabric rim, tailored per stocking type!)
          if (isFish) {
            // Broken fishnet edges: tiny frayed open diamond knots around perimeter instead of a solid band
            origCtx.strokeStyle = 'rgba(18,13,26,0.72)';
            origCtx.lineWidth = 0.9;
            traceClosedPoly(origCtx, tg.pts);
            origCtx.stroke();
            for (let k = 0; k < tg.pts.length; k += 2) {
              const p = tg.pts[k];
              const vx = p.x - tg.tx, vy = p.y - tg.ty;
              const vn = Math.max(1, Math.hypot(vx, vy));
              origCtx.beginPath();
              origCtx.moveTo(p.x, p.y);
              origCtx.lineTo(p.x + (vx / vn) * 2.6 + Math.sin(k + tg.seed) * 1.4, p.y + (vy / vn) * 2.6 + Math.cos(k) * 1.2);
              origCtx.stroke();
            }
          } else {
            // Soft outer bunched fabric halo (mimics double-layer rolled sheer nylon!)
            origCtx.save();
            traceClosedPoly(origCtx, tg.pts);
            origCtx.strokeStyle = rimSoftHalo;
            origCtx.lineWidth = 2.6;
            origCtx.filter = 'blur(1.1px)';
            origCtx.lineJoin = 'round';
            origCtx.stroke();
            origCtx.restore();

            // Crisp slender curled elastic edge
            traceClosedPoly(origCtx, tg.pts);
            origCtx.strokeStyle = rimRoll;
            origCtx.lineWidth = isW ? 1.55 : 1.15;
            origCtx.lineJoin = 'round';
            origCtx.stroke();

            // Subtle silk edge seam / sheen highlight
            origCtx.strokeStyle = rimSeam;
            origCtx.lineWidth = 0.55;
            origCtx.stroke();
          }

          // D) Whisper-soft tension gather lines radiating subtly from the top & bottom V-tips
          if (!isFish) {
            origCtx.save();
            origCtx.filter = 'blur(0.8px)';
            origCtx.strokeStyle = isW ? 'rgba(182,172,202,0.22)' : 'rgba(14,10,22,0.22)';
            origCtx.lineWidth = 0.9;
            [{ p: tg.topPt, s: -1 }, { p: tg.botPt, s: 1 }].forEach(({ p, s }) => {
              [-1, 1].forEach(lr => {
                origCtx.beginPath();
                origCtx.moveTo(p.x + lr * 2.2, p.y - s * 2);
                origCtx.quadraticCurveTo(p.x + lr * 7.5, p.y + s * 3, p.x + lr * 12, p.y + s * 7.5);
                origCtx.stroke();
              });
            });
            origCtx.restore();
          }
        });
        origCtx.restore();
      } else {
        hc.restore();
      }

      // Upgraded outward pulled elastic sheer cone with micro-tremor, 4 radial sheen bands & pinched fabric knot!
      if (pullLen > 3) {
        const vibX = stress > 0.28 ? Math.sin(phys.time * 68) * stress * 1.65 : 0;
        const vibY = stress > 0.28 ? Math.cos(phys.time * 54) * stress * 1.15 : 0;
        const ax = phys.pinchAnchorX, ay = phys.pinchAnchorY;
        const rMid = liveRows[clampN(Math.round(ay), 0, H)], isR = ax > rMid.cx;
        const edgeX = isR ? rMid.xR1 : rMid.xL0;
        const tipX = ax + phys.pinchDX + vibX, tipY = ay + phys.pinchDY + vibY;
        const outDist = isR ? (tipX - edgeX) : (edgeX - tipX);
        if (outDist > 1.5) {
          const ext = Math.min(outDist, 30);
          const spanY = clampN(24 + ext * 0.92, 24, 48);
          const yTop = clampN(Math.round(ay - spanY), 0, H), yBot = clampN(Math.round(ay + spanY), 0, H);
          const xTop = isR ? liveRows[yTop].xR1 - 1.2 : liveRows[yTop].xL0 + 1.2;
          const xBot = isR ? liveRows[yBot].xR1 - 1.2 : liveRows[yBot].xL0 + 1.2;
          const cTipX = edgeX + (isR ? 1 : -1) * ext;
          const dir = isR ? 1 : -1;

          const cBase = isW ? '248,246,254' : (isSkin ? '224,182,158' : (isBrown ? '76,44,34' : '22,17,30'));
          const cDeep = isW ? '176,166,204' : (isSkin ? '174,126,102' : (isBrown ? '44,22,16' : '10,6,18'));
          // Stretches noticeably sheerer as tension climbs toward tearing!
          const op0 = clampN(((isW ? 0.36 : 0.30) + (cfg.denier / 100) * 0.38) * (1 - stress * 0.28), 0.18, 0.68);

          const tracePulledTent = () => {
            ctx.beginPath();
            ctx.moveTo(xTop, yTop);
            ctx.bezierCurveTo(
              xTop + dir * ext * 0.06, lerp(yTop, tipY, 0.62),
              lerp(xTop, cTipX, 0.70), tipY - 5.2,
              cTipX, tipY - 2.8
            );
            ctx.quadraticCurveTo(cTipX + dir * 2.2, tipY, cTipX, tipY + 2.8);
            ctx.bezierCurveTo(
              lerp(xBot, cTipX, 0.70), tipY + 5.2,
              xBot + dir * ext * 0.06, lerp(yBot, tipY, 0.62),
              xBot, yBot
            );
            for (let yy = yBot; yy >= yTop; yy -= 3) {
              ctx.lineTo(isR ? liveRows[yy].xR1 - 1.2 : liveRows[yy].xL0 + 1.2, yy);
            }
            ctx.closePath();
          };

          ctx.save();
          tracePulledTent();
          const tg = ctx.createLinearGradient(edgeX, tipY, cTipX, tipY);
          tg.addColorStop(0.0, 'rgba(' + cBase + ',' + (op0 * 0.92).toFixed(2) + ')');
          tg.addColorStop(0.42, 'rgba(' + cBase + ',' + (op0 * 0.50).toFixed(2) + ')');
          tg.addColorStop(0.78, 'rgba(' + cBase + ',' + (op0 * 0.64).toFixed(2) + ')');
          tg.addColorStop(1.0, 'rgba(' + cBase + ',' + Math.min(0.94, op0 * 1.18).toFixed(2) + ')');
          ctx.fillStyle = tg;
          ctx.fill();

          ctx.save();
          ctx.clip();
          // Leg-edge depth separation shadow
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(xTop, yTop);
          for (let yy = yTop; yy <= yBot; yy += 3) ctx.lineTo(isR ? liveRows[yy].xR1 - 1.0 : liveRows[yy].xL0 + 1.0, yy);
          ctx.strokeStyle = 'rgba(' + cDeep + ',' + (isW ? 0.26 : 0.42) + ')';
          ctx.lineWidth = 4.2;
          ctx.filter = 'blur(1.5px)';
          ctx.stroke();
          ctx.restore();

          // 4 taut radiating nylon fiber tension lines & specular streaks converging at fingertips
          ctx.save();
          ctx.filter = 'blur(0.9px)';
          const sheenCol = isW ? 'rgba(255,255,255,0.52)' : (isSkin ? 'rgba(255,248,240,0.34)' : 'rgba(238,232,252,0.24)');
          [-0.64, -0.24, 0.22, 0.62].forEach((frac, fi) => {
            const sy = clampN(Math.round(ay + frac * spanY * 0.78), yTop, yBot);
            const sx = isR ? liveRows[sy].xR1 - 1 : liveRows[sy].xL0 + 1;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(lerp(sx, cTipX, 0.54), lerp(sy, tipY, 0.72), cTipX, tipY);
            ctx.strokeStyle = (fi === 1 || fi === 2) ? sheenCol : ('rgba(' + cDeep + ',' + (isW ? 0.22 : 0.30) + ')');
            ctx.lineWidth = (fi === 1 || fi === 2) ? 2.2 : 1.4;
            ctx.stroke();
          });
          // Pinched fabric bunch knot right at tip
          const knotG = ctx.createRadialGradient(cTipX - dir * 1.5, tipY, 0.5, cTipX - dir * 1.5, tipY, 6.5);
          knotG.addColorStop(0, 'rgba(' + cDeep + ',0.62)');
          knotG.addColorStop(1, 'rgba(' + cDeep + ',0)');
          ctx.fillStyle = knotG;
          ctx.beginPath(); ctx.arc(cTipX - dir * 1.5, tipY, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.restore();

          // Crisp rim contour
          ctx.beginPath();
          ctx.moveTo(xTop, yTop);
          ctx.bezierCurveTo(
            xTop + dir * ext * 0.06, lerp(yTop, tipY, 0.62),
            lerp(xTop, cTipX, 0.70), tipY - 5.2,
            cTipX, tipY - 2.8
          );
          ctx.quadraticCurveTo(cTipX + dir * 2.2, tipY, cTipX, tipY + 2.8);
          ctx.bezierCurveTo(
            lerp(xBot, cTipX, 0.70), tipY + 5.2,
            xBot + dir * ext * 0.06, lerp(yBot, tipY, 0.62),
            xBot, yBot
          );
          ctx.strokeStyle = 'rgba(' + cDeep + ',' + (isW ? 0.38 : Math.min(0.72, op0 * 0.92)).toFixed(2) + ')';
          ctx.lineWidth = 0.95;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (stId === 'garter_black') {
        const bp = getBodyParams();
        const garterY = bp.phTopY + 3;
        const rg = liveRows[clampN(Math.round(garterY), 0, H)];
        const bandH = bp.isPetite ? 13 : 15;
        const gbDip = 10;

        // Helper for delicate crimson-velvet miniature garter bows
        const drawGarterBow = (bx, by, sc = 0.85) => {
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(sc, sc);
          ctx.fillStyle = 'rgba(10,4,14,0.34)';
          ctx.beginPath(); ctx.ellipse(0, 1.8, 8.2, 3.0, 0, 0, Math.PI * 2); ctx.fill();
          [-1, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(dir * 1.1, 1.2);
            ctx.quadraticCurveTo(dir * 4.4, 6.8, dir * 6.5, 13.5);
            ctx.lineTo(dir * 4.2, 12.0); ctx.lineTo(dir * 3.1, 14.2);
            ctx.quadraticCurveTo(dir * 1.6, 6.8, 0, 1.6);
            ctx.closePath();
            ctx.fillStyle = '#9f1239'; ctx.fill();
            ctx.strokeStyle = '#4c0519'; ctx.lineWidth = 0.65; ctx.stroke();
          });
          [-1, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(dir * 6.2, -5.5, dir * 12.2, -1.5, dir * 9.5, 3.4);
            ctx.bezierCurveTo(dir * 7.2, 6.0, dir * 3.0, 3.8, 0, 1.4);
            ctx.closePath();
            const lg = ctx.createLinearGradient(0, -5, dir * 10, 5);
            lg.addColorStop(0, '#4c0519'); lg.addColorStop(0.45, '#9f1239'); lg.addColorStop(0.76, '#fb7185'); lg.addColorStop(1, '#881337');
            ctx.fillStyle = lg; ctx.fill();
            ctx.strokeStyle = '#4c0519'; ctx.lineWidth = 0.65; ctx.stroke();
          });
          ctx.beginPath(); ctx.roundRect(-2.0, -1.9, 4.0, 4.2, 1.5);
          ctx.fillStyle = '#9f1239'; ctx.fill(); ctx.strokeStyle = '#4c0519'; ctx.lineWidth = 0.65; ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(0, 0.2, 1.25, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };

        ctx.save(); traceBodySilhouette(ctx); ctx.clip();

        // 1. Contoured elastic suspender straps with subtle skin cast shadow, metallic adjuster sliders & authentic vintage garter clasps
        const drawStrap = isR => {
          if (isR ? stTop.offR : stTop.offL) return;
          const cy = isR ? stTop.yR : stTop.yL;
          if (cy > 365) return;
          const dir = isR ? 1 : -1;
          const r = liveRows[clampN(Math.round(cy), 0, H)];
          const clipX = lerp(isR ? r.xR0 : r.xL0, isR ? r.xR1 : r.xL1, isR ? 0.56 : 0.44);
          const topX = rg.cx + dir * ((rg.xR1 - rg.xL0) * 0.34);
          const topY = garterY + bandH * 0.65 + 4;
          const ctrlX = lerp(topX, clipX, 0.45) + dir * 7.5;
          const ctrlY = lerp(topY, cy, 0.48);

          // Soft shadow on skin & panties
          ctx.strokeStyle = 'rgba(28,12,24,0.28)'; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.moveTo(topX + dir * 1.2, topY + 1.2); ctx.quadraticCurveTo(ctrlX + dir * 1.2, ctrlY + 1.2, clipX + dir * 1.2, cy + 4); ctx.stroke();

          // Satin-matte black elastic garter strap with crisp center highlight
          ctx.strokeStyle = '#181324'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(topX, topY); ctx.quadraticCurveTo(ctrlX, ctrlY, clipX, cy + 4); ctx.stroke();
          ctx.strokeStyle = 'rgba(210,198,236,0.22)'; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(topX, topY); ctx.quadraticCurveTo(ctrlX, ctrlY, clipX, cy + 4); ctx.stroke();

          // Metallic silver length-adjuster slider midway down strap
          const adjT = 0.58, mt = 1 - adjT;
          const adjX = mt * mt * topX + 2 * mt * adjT * ctrlX + adjT * adjT * clipX;
          const adjY = mt * mt * topY + 2 * mt * adjT * ctrlY + adjT * adjT * (cy + 4);
          ctx.save();
          ctx.translate(adjX, adjY);
          const ag = ctx.createLinearGradient(-3.5, -2.5, 3.5, 2.5);
          ag.addColorStop(0, '#ffffff'); ag.addColorStop(0.5, '#cbd5e1'); ag.addColorStop(1, '#475569');
          ctx.strokeStyle = ag; ctx.lineWidth = 1.35;
          ctx.beginPath(); ctx.roundRect(-3.4, -2.4, 6.8, 4.8, 1.2); ctx.stroke();
          ctx.restore();

          // Authentic metallic vintage garter clip + rubber grip button + petite crimson bow at stocking top!
          ctx.fillStyle = 'rgba(10,6,18,0.42)';
          ctx.beginPath(); ctx.roundRect(clipX - 3.6, cy - 1.5, 7.6, 10.6, 2.2); ctx.fill();
          const cg = ctx.createLinearGradient(clipX - 3.5, cy - 2, clipX + 3.5, cy + 9);
          cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.45, '#cbd5e1'); cg.addColorStop(1, '#475569');
          ctx.strokeStyle = cg; ctx.lineWidth = 1.45;
          ctx.fillStyle = '#1e192c';
          ctx.beginPath(); ctx.roundRect(clipX - 3.4, cy - 2.2, 6.8, 9.8, 2.2); ctx.fill(); ctx.stroke();
          // Tiny central clasp stud
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath(); ctx.arc(clipX, cy + 4.4, 1.45, 0, Math.PI * 2); ctx.fill();
          // Miniature bow topping each garter clasp
          drawGarterBow(clipX, cy - 3.2, 0.62);
        };
        drawStrap(false); drawStrap(true);

        // 2. Exquisite wide black floral-lace garter belt around high waist (replaces crude 4.6px black bar!)
        // Soft drop shadow on tummy skin
        ctx.beginPath();
        ctx.moveTo(rg.xL0 - 4, garterY + 2);
        ctx.quadraticCurveTo(rg.cx, garterY + gbDip + 2, rg.xR1 + 4, garterY + 2);
        ctx.lineTo(rg.xR1 + 4, garterY + bandH + 3.5);
        ctx.quadraticCurveTo(rg.cx, garterY + gbDip + bandH + 3.5, rg.xL0 - 4, garterY + bandH + 3.5);
        ctx.closePath();
        ctx.fillStyle = 'rgba(42,14,28,0.22)'; ctx.filter = 'blur(1.8px)'; ctx.fill();
        ctx.filter = 'none';

        const traceGarterBelt = () => {
          ctx.beginPath();
          ctx.moveTo(rg.xL0 - 4, garterY);
          ctx.quadraticCurveTo(rg.cx, garterY + gbDip, rg.xR1 + 4, garterY);
          ctx.lineTo(rg.xR1 + 4, garterY + bandH);
          ctx.quadraticCurveTo(rg.cx, garterY + gbDip + bandH, rg.xL0 - 4, garterY + bandH);
          ctx.closePath();
        };
        traceGarterBelt();
        ctx.fillStyle = 'rgba(20,15,28,0.88)'; ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = patLaceDark; ctx.globalAlpha = 0.85;
        ctx.fillRect(rg.xL0 - 6, garterY - 4, (rg.xR1 - rg.xL0) + 12, bandH + gbDip + 12);
        ctx.globalAlpha = 1;
        // Satin center ribbon accent woven along waist belt
        ctx.strokeStyle = 'rgba(159,18,57,0.42)'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(rg.xL0 - 4, garterY + bandH * 0.5); ctx.quadraticCurveTo(rg.cx, garterY + gbDip + bandH * 0.5, rg.xR1 + 4, garterY + bandH * 0.5); ctx.stroke();
        // Cylindrical highlight
        const bg = ctx.createLinearGradient(rg.xL0, 0, rg.xR1, 0);
        bg.addColorStop(0, 'rgba(0,0,0,0.44)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.16)'); bg.addColorStop(1, 'rgba(0,0,0,0.44)');
        ctx.fillStyle = bg; ctx.fillRect(rg.xL0 - 6, garterY - 4, (rg.xR1 - rg.xL0) + 12, bandH + gbDip + 12);
        ctx.restore();

        // Delicate scalloped eyelash lace along upper & lower edges of garter belt
        const drawBeltScallop = (yOff, amp) => {
          const n = 16;
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) * 0.5;
            const yAt = t => garterY + yOff + Math.sin(t * Math.PI) * (gbDip * 0.55);
            if (i === 0) ctx.moveTo(lerp(rg.xL0 - 2, rg.xR1 + 2, t0), yAt(t0));
            ctx.quadraticCurveTo(lerp(rg.xL0 - 2, rg.xR1 + 2, tm), yAt(tm) + amp, lerp(rg.xL0 - 2, rg.xR1 + 2, t1), yAt(t1));
          }
          ctx.strokeStyle = 'rgba(210,198,236,0.46)'; ctx.lineWidth = 1.05; ctx.stroke();
        };
        drawBeltScallop(0.5, -3.2);
        drawBeltScallop(bandH - 0.5, 3.0);

        // Centerpiece crimson velvet satin bow on garter belt front!
        drawGarterBow(rg.cx, garterY + gbDip * 0.52 + bandH * 0.48, 0.94);

        ctx.restore();
      }
    }


    function getSkirtMesh() {
      return PeekBottomsModule.getMesh(getWardrobeEnv());
    }

    function drawShirtAndSkirt() {
      PeekBottomsModule.drawBottom(getWardrobeEnv());
    }

    computeBaseRows();
    bakeSkinCache();
    bakeHoseCache();
    updateLiveRows();

    function detectHitZone(mx, my) {
      if (skirtCfg.kind !== 'none') {
        const { cols } = getSkirtMesh();
        const xMin = cols[0].x, xMax = cols[SKIRT_COLS - 1].x;
        if (mx >= xMin - 18 && mx <= xMax + 18) {
          const u = clampN((mx - xMin) / Math.max(1, xMax - xMin), 0, 1);
          const fi = u * (SKIRT_COLS - 1), i0 = Math.floor(fi), i1 = Math.min(SKIRT_COLS - 1, i0 + 1);
          const hemY = lerp(cols[i0].y, cols[i1].y, fi - i0), topY = lerp(cols[i0].topY, cols[i1].topY, fi - i0);
          if (my >= Math.min(topY - 10, hemY - 16) && my <= Math.max(topY + 14, hemY + 18)) return { zone: 'skirt' };
        }
      }
      const stTop = getStTop(), ph = isPH(), th = isTH();
      const row = liveRows[clampN(Math.round(my), 0, H)];
      const onL = mx >= row.xL0 - 8 && mx <= row.xL1 + 6, onR = mx >= row.xR0 - 6 && mx <= row.xR1 + 8;

      if (ph && (!stTop.offL || !stTop.offR)) {
        const u = clampN((mx - row.xL0) / Math.max(1, row.xR1 - row.xL0), 0, 1);
        const hTop = lerp(stTop.yL, stTop.yR, u) + Math.sin(u * Math.PI) * 11;
        if ((onL || onR) && Math.abs(my - hTop) <= 18) return { zone: 'hoseWaist' };
      }
      if (th) {
        if (!stTop.offL && onL && Math.abs(my - (stTop.yL + 8)) <= 20) return { zone: 'hoseCuffL' };
        if (!stTop.offR && onR && Math.abs(my - (stTop.yR + 8)) <= 20) return { zone: 'hoseCuffR' };
      }

      if (cfg.pantyType !== 'commando') {
        const g = getPantyMetrics();
        const hoseCov = ph && ((stTop.yL + stTop.yR) * 0.5 < g.yMidTop + 26);
        if (!hoseCov) {
          if (Math.hypot(mx - (g.xL + 15), my - (g.yTopL + 10)) <= 23) return { zone: 'pantyL' };
          if (Math.hypot(mx - (g.xR - 15), my - (g.yTopR + 10)) <= 23) return { zone: 'pantyR' };
          if (Math.abs(mx - (W * 0.5 + g.slidePx * 0.35)) <= 34 && Math.abs(my - (g.yMidTop + 4)) <= 20) return { zone: 'pantyBoth' };
          if (g.stretchT < 0.45 && Math.abs(mx - g.cx) <= g.gussetHalf + 18 && my >= g.yMidTop + 20 && my <= g.yCrotch + 12) return { zone: 'pantyAside' };
        }
      }

      if (my >= 65 && (onL || onR)) {
        const side = onR ? 'R' : 'L';
        const legTop = side === 'R' ? stTop.yR : stTop.yL;
        if (cfg.stocking !== 'bare' && my >= legTop + 14) {
          // If touching directly inside an already torn stocking hole, touch bare exposed skin directly!
          if (phys.hoseTears && phys.hoseTears.length) {
            for (let i = 0; i < phys.hoseTears.length; i++) {
              const tg = getTearLiveGeom(phys.hoseTears[i], stTop);
              if (!tg) continue;
              const nd = Math.hypot((mx - tg.tx) / (tg.rx * 0.92), (my - tg.ty) / (tg.ry * 0.92));
              if (nd <= 1.0) return { zone: 'skinTouch', side };
            }
          }
          return { zone: 'hosePinch', side };
        }
        return { zone: 'skinTouch', side };
      }
      return { zone: 'none' };
    }

    function buildPeekTraceSummary() {
      const parts = [];
      const hoseOff = cfg.stocking === 'bare' || (phys.hoseTargetL >= 0.95 && phys.hoseTargetR >= 0.95);
      if (cfg.stocking !== 'bare') {
        if (hoseOff) {
          parts.push(legParsed.label + '已被完全脱下');
        } else {
          if (phys.hoseTears && phys.hoseTears.length) {
            const hasL = phys.hoseTears.some(t => t.side === 'L');
            const hasR = phys.hoseTears.some(t => t.side === 'R');
            const sideTxt = (hasL && hasR) ? '双腿' : (hasL ? '左腿' : '右腿');
            parts.push(sideTxt + legParsed.label + '被撕破' + phys.hoseTears.length + '处（露出大腿肌肤并带抽丝）');
          }
          if (phys.hoseTargetL > 0.14 || phys.hoseTargetR > 0.14) {
            const bothDown = phys.hoseTargetL > 0.14 && phys.hoseTargetR > 0.14;
            const which = bothDown ? '' : (phys.hoseTargetL > 0.14 ? '左腿' : '右腿');
            const avgH = bothDown ? (phys.hoseTargetL + phys.hoseTargetR) * 0.5 : Math.max(phys.hoseTargetL, phys.hoseTargetR);
            parts.push(which + legParsed.label + (avgH > 0.65 ? '被褪至膝下' : '被褪至大腿中下'));
          }
        }
      }
      if (cfg.pantyType !== 'commando') {
        const avgP = (phys.pantyTargetL + phys.pantyTargetR) * 0.5;
        const diffP = Math.abs(phys.pantyTargetL - phys.pantyTargetR);
        if (avgP > 0.45) parts.push('胖次被褪至大腿处');
        else if (avgP > 0.14 || diffP > 0.16) parts.push('胖次被斜拉偏落至一侧');
        else if (Math.abs(phys.pantySlideTarget) > 0.35 || phys.pantyDisturbed) parts.push('胖次裆部边缘被拨偏凌乱');
      }
      if (skirtCfg.kind !== 'none' && phys.skirtPinned && parts.length > 0) {
        parts.push('裙摆被掀在腰际');
      }
      if (phys.skinTouchCount >= 2) {
        parts.push('大腿肌肤留有轻触微红印痕');
      }
      return parts.join('；');
    }

    function updateTraceBarDOM(traceTxt) {
      const rowEl = $id('st-peek-trace-row');
      const txtEl = $id('st-peek-trace-txt');
      if (rowEl && txtEl) {
        if (traceTxt) {
          txtEl.textContent = '🔗 已同步主线：' + traceTxt;
          rowEl.style.display = 'flex';
        } else {
          txtEl.textContent = '';
          rowEl.style.display = 'none';
        }
      }
    }

    function savePose(immediateSync = false) {
      if (!state.peekPose) state.peekPose = {};
      const traceSummary = buildPeekTraceSummary();
      state.peekPose[charName] = {
        skirtPinned: !!phys.skirtPinned,
        hoseTargetL: phys.hoseTargetL,
        hoseTargetR: phys.hoseTargetR,
        pantyTargetL: phys.pantyTargetL,
        pantyTargetR: phys.pantyTargetR,
        hoseTears: (phys.hoseTears || []).map(t => ({ ...t })),
        skinTouchCount: phys.skinTouchCount || 0,
        pantyDisturbed: !!phys.pantyDisturbed,
        mvuTrace: traceSummary,
      };
      state.peekKeepLifted = !!phys.skirtPinned;
      updateTraceBarDOM(traceSummary);
      if (_peekTraceTimer) { clearTimeout(_peekTraceTimer); _peekTraceTimer = null; }
      if (immediateSync) {
        void syncPeekTraceToMvu(charName, traceSummary);
      } else {
        _peekTraceTimer = setTimeout(() => {
          _peekTraceTimer = null;
          void syncPeekTraceToMvu(charName, traceSummary);
        }, 320);
      }
    }

    function ripStockingAtPinch() {
      const bp = getBodyParams();
      const stTop = getStTop();
      const side = phys.pinchSide || (phys.pinchAnchorX >= W * 0.5 ? 'R' : 'L');
      const isR = side === 'R';
      const baseTop = isPH() ? bp.phTopY : bp.thighTopY;
      const curTop = isR ? stTop.yR : stTop.yL;
      const hitY = clampN(phys.pinchAnchorY + phys.pinchDY * 0.22, curTop + (isTH() ? 24 : 16), H - 18);
      const r = liveRows[clampN(Math.round(hitY), 0, H)];
      const legL = hitY < bp.crotchY ? (isR ? r.cx + 2 : r.xL0) : (isR ? r.xR0 : r.xL0);
      const legR = hitY < bp.crotchY ? (isR ? r.xR1 : r.cx - 2) : (isR ? r.xR1 : r.xL1);
      const legW = Math.max(18, legR - legL);
      const hitX = clampN(phys.pinchAnchorX + phys.pinchDX * 0.20, legL + legW * 0.18, legR - legW * 0.18);
      const uLeg = clampN((hitX - legL) / legW, 0.18, 0.82);
      const pullAng = Math.atan2(phys.pinchDY, phys.pinchDX);
      const tilt = clampN(Math.sin(pullAng) * 0.22, -0.25, 0.25);

      // Merge / enlarge if tearing very close to an existing hole, otherwise create a fresh organic tear
      const relY = hitY - (curTop - baseTop);
      let merged = false;
      for (let i = 0; i < phys.hoseTears.length; i++) {
        const old = phys.hoseTears[i];
        if (old.side === side && Math.abs(old.relY - relY) < 22 && Math.abs(old.uLeg - uLeg) < 0.26) {
          old.rx = Math.min(28, old.rx + 5.5);
          old.ry = Math.min(38, old.ry + 7.5);
          old.runsUp = Math.min(62, old.runsUp + 12);
          old.runsDown = Math.min(84, old.runsDown + 16);
          merged = true;
          break;
        }
      }
      if (!merged) {
        const tear = {
          side,
          relY,
          uLeg,
          rx: 12.5 + Math.random() * 5.5,
          ry: 22 + Math.random() * 10,
          angle: tilt,
          seed: 1 + Math.random() * 20,
          runsUp: 24 + Math.random() * 16,
          runsDown: 38 + Math.random() * 26,
        };
        phys.hoseTears.push(tear);
        if (phys.hoseTears.length > 6) phys.hoseTears.shift();
      }

      // Snap back with dramatic physical recoil, blush on exposed skin & crisp nylon rip audio!
      phys.pinchActive = false;
      phys.dragMode = null;
      phys.pinchStress = 0;
      phys.pinchStrainPlayed = false;
      phys.pinchVelX = -phys.pinchDX * 0.45;
      phys.pinchVelY = -phys.pinchDY * 0.45;
      phys.shiver = 1.0;
      phys.shySqueeze = 0.92;
      phys.touchTrail.push({ x: hitX, y: hitY, a: 0.85 });
      if (phys.touchTrail.length > 8) phys.touchTrail.shift();
      playPeekTone('rip');
      savePose(true);
      syncControlsUI();
      if (badgeEl) badgeEl.textContent = '✂️ 嘶啦——丝袜撕破了！(可抚摸破口嫩肉 · 脱下重穿可换新)';
    }

    // 当趁催眠第一次掀开未暴露角色的裙摆时，自动记录发现的胖次并写回 MVU 内衣变量！
    function revealDiscoveryIfNeeded() {
      if (!alreadyExposed && canLift) {
        alreadyExposed = true;
        savePose();
        if (descEl) descEl.textContent = pantyRaw;
        mutateMvuCharRecord(charName, target => {
          if (!target.内衣 || target.内衣 === '未暴露' || target.内衣 === '未知') {
            target.内衣 = pantyRaw;
          }
        });
      }
    }

    function syncControlsUI() {
      const hoseOff = cfg.stocking === 'bare' || (phys.hoseTargetL >= 0.95 && phys.hoseTargetR >= 0.95);
      const hoseHalf = !hoseOff && (phys.hoseTargetL > 0.12 || phys.hoseTargetR > 0.12);
      const pantyOff = (phys.pantyTargetL + phys.pantyTargetR) * 0.5 > 0.45;

      if (btnSkirt) {
        if (skirtCfg.kind === 'none') { btnSkirt.textContent = '当前无裙'; btnSkirt.disabled = true; }
        else if (!canLift) { btnSkirt.textContent = '防线未破'; btnSkirt.disabled = true; }
        else { btnSkirt.textContent = phys.skirtPinned ? '放下裙摆' : '掀开裙摆'; btnSkirt.disabled = false; }
      }
      if (btnHose) {
        if (cfg.stocking === 'bare') { btnHose.textContent = '当前光腿'; btnHose.disabled = true; }
        else if (!canHose) { btnHose.textContent = '防线未破'; btnHose.disabled = true; }
        else {
          btnHose.disabled = false;
          btnHose.textContent = hoseOff ? '穿回丝袜' : (hoseHalf ? '彻底脱袜' : '褪下丝袜');
          btnHose.classList.toggle('on', hoseOff || hoseHalf);
        }
      }
      if (btnPanty) {
        if (cfg.pantyType === 'commando') { btnPanty.textContent = '真空未穿'; btnPanty.disabled = true; }
        else if (!canLift) { btnPanty.textContent = '防线未破'; btnPanty.disabled = true; }
        else if (!canStrip) { btnPanty.textContent = '深度>100可褪'; btnPanty.disabled = false; btnPanty.classList.remove('on'); }
        else {
          btnPanty.disabled = false;
          btnPanty.textContent = pantyOff ? '穿回胖次' : '褪下胖次';
          btnPanty.classList.toggle('on', pantyOff);
        }
      }
      if (badgeEl) {
        const tearN = (phys.hoseTears && cfg.stocking !== 'bare' && !hoseOff) ? phys.hoseTears.length : 0;
        if (!canLift) badgeEl.textContent = '🔒 戒备中 · 需窥见隐私或深度≥40';
        else if (!phys.skirtPinned && skirtCfg.kind !== 'none') badgeEl.textContent = '▲ 按住裙摆向上掀(支持单角斜掀)';
        else if (tearN > 0) badgeEl.textContent = '✂️ 丝袜已撕破(' + tearN + '处) · 可摸破口肌肤/脱下重穿换新';
        else if (isPH() && !hoseHalf && !hoseOff) badgeEl.textContent = '🧦 连裤袜包在外面 · 久扯可撕破/下拉腰头脱袜';
        else if (pantyOff) badgeEl.textContent = '💗 已褪至大腿 · 可拉回穿好';
        else badgeEl.textContent = '✨ 久扯可撕破丝袜 · 斜拉/拨开胖次';
      }
    }

    const ZONE_TIPS = {
      none: legParsed.label,
      skirt: canLift ? '👗 向上掀裙摆' : '🔒 裙摆护住',
      hoseWaist: canHose ? '🧦 下拉脱连裤袜' : '🔒 防线未破',
      hoseCuffL: canHose ? '🧦 下拉单脱左袜' : '🔒 防线未破',
      hoseCuffR: canHose ? '🧦 下拉单脱右袜' : '🔒 防线未破',
      hosePinch: '🤏 拉扯丝袜（持续强拉可撕破）',
      pantyL: '🩲 左腰斜拉',
      pantyR: '🩲 右腰斜拉',
      pantyBoth: '🩲 正中褪下/穿回',
      pantyAside: '↔ 左右拨开边缘',
      skinTouch: '✨ 肌肤轻触',
    };

    const getPos = ev => {
      const r = canvas.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / (r.width || W)) * W, y: ((ev.clientY - r.top) / (r.height || H)) * H };
    };

    let lastSfx = 0;
    let idleFrames = 0;
    let wakeAnim = () => {};
    canvas.addEventListener('pointerdown', ev => {
      if (ev.button && ev.button !== 0) return;
      const pos = getPos(ev);
      const hit = detectHitZone(pos.x, pos.y);
      if (hit.zone === 'none') return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
      wakeAnim();

      if (hit.zone === 'skirt' && !canLift) {
        phys.shiver = 0.95; phys.shySqueeze = 0.85;
        for (let c = 0; c < SKIRT_COLS; c++) phys.skirtVel[c] += 0.055;
        playPeekTone('snap');
        return;
      }

      phys.dragMode = hit.zone;
      phys.dragStartX = pos.x; phys.dragStartY = pos.y; phys.movedDist = 0;
      if (hit.zone === 'pantyL' || hit.zone === 'pantyR' || hit.zone === 'pantyBoth') {
        phys.dragOrigA = phys.pantyTargetL; phys.dragOrigB = phys.pantyTargetR;
      } else if (hit.zone === 'hoseWaist' || hit.zone === 'hoseCuffL' || hit.zone === 'hoseCuffR') {
        phys.dragOrigA = phys.hoseTargetL; phys.dragOrigB = phys.hoseTargetR;
      } else if (hit.zone === 'hosePinch') {
        phys.pinchActive = true; phys.pinchSide = hit.side || (pos.x >= W * 0.5 ? 'R' : 'L');
        phys.pinchAnchorX = pos.x; phys.pinchAnchorY = pos.y;
        phys.pinchDX = 0; phys.pinchDY = 0;
        phys.pinchStress = 0; phys.pinchStrainPlayed = false;
        playPeekTone('silk');
      } else if (hit.zone === 'skinTouch') {
        phys.touchActive = true; phys.touchSide = hit.side || (pos.x >= W * 0.5 ? 'R' : 'L');
        phys.touchX = phys.touchTargetX = pos.x;
        phys.touchY = phys.touchTargetY = pos.y;
        phys.touchVel += 0.24;
        phys.touchWarmth = Math.min(1, phys.touchWarmth + 0.45);
        phys.skinTouchCount = Math.min(10, (phys.skinTouchCount || 0) + 1);
        phys.touchTrail.push({ x: pos.x, y: pos.y, a: 0.72 });
        if (phys.touchTrail.length > 8) phys.touchTrail.shift();
        phys.shySqueeze = Math.max(phys.shySqueeze, 0.48);
        phys.shiver = Math.max(phys.shiver, 0.26);
        playPeekTone('silk');
      }
    });

    canvas.addEventListener('pointermove', ev => {
      const pos = getPos(ev);
      if (!phys.dragMode) {
        const hit = detectHitZone(pos.x, pos.y);
        if (zoneEl) zoneEl.textContent = ZONE_TIPS[hit.zone] || legParsed.label;
        canvas.style.cursor = hit.zone === 'none' ? 'default' : (hit.zone === 'pantyAside' ? 'ew-resize' : 'grab');
        return;
      }
      const dx = pos.x - phys.dragStartX, dy = pos.y - phys.dragStartY;
      phys.movedDist = Math.max(phys.movedDist, Math.hypot(dx, dy));

      if (phys.dragMode === 'skirt') {
        const restY = skirtCfg.restHemY || 246;
        const targetLift = clampN((restY - pos.y) / (restY - 56), 0, 1.0);
        const centerU = clampN(pos.x / W, 0, 1);
        const baseHold = phys.skirtPinned ? 0.94 : 0;
        for (let c = 0; c < SKIRT_COLS; c++) {
          const u = c / (SKIRT_COLS - 1);
          const inf = Math.exp(-Math.pow((u - centerU) / 0.48, 2));
          phys.skirtVel[c] += (lerp(baseHold, targetLift, inf * 0.92 + 0.08) - phys.skirtCols[c]) * 0.36;
        }
        if (targetLift > 0.52) revealDiscoveryIfNeeded();
        if (Date.now() - lastSfx > 115 && phys.movedDist > 8) { lastSfx = Date.now(); playPeekTone('skirt'); }
      } else if (phys.dragMode === 'hoseWaist') {
        const lim = canHose ? 1.06 : 0.09;
        const delta = dy / 330;
        phys.hoseTargetL = clampN(phys.dragOrigA + delta, 0, lim);
        phys.hoseTargetR = clampN(phys.dragOrigB + delta, 0, lim);
        if (Date.now() - lastSfx > 115 && phys.movedDist > 8) { lastSfx = Date.now(); playPeekTone('silk'); }
      } else if (phys.dragMode === 'hoseCuffL') {
        phys.hoseTargetL = clampN(phys.dragOrigA + dy / 155, 0, canHose ? 1.06 : 0.10);
        if (Date.now() - lastSfx > 115 && phys.movedDist > 8) { lastSfx = Date.now(); playPeekTone('silk'); }
      } else if (phys.dragMode === 'hoseCuffR') {
        phys.hoseTargetR = clampN(phys.dragOrigB + dy / 155, 0, canHose ? 1.06 : 0.10);
        if (Date.now() - lastSfx > 115 && phys.movedDist > 8) { lastSfx = Date.now(); playPeekTone('silk'); }
      } else if (phys.dragMode === 'hosePinch') {
        const dist = Math.hypot(dx, dy), sc = dist > 34 ? 34 / dist : 1;
        phys.pinchDX = dx * sc; phys.pinchDY = dy * sc;
      } else if (phys.dragMode === 'pantyL' || phys.dragMode === 'pantyR' || phys.dragMode === 'pantyBoth') {
        const maxLim = canStrip ? 0.86 : 0.10;
        const delta = dy / 230;
        if (phys.dragMode === 'pantyL') {
          phys.pantyTargetL = clampN(phys.dragOrigA + delta, 0, maxLim);
          if (phys.pantyTargetL - phys.pantyTargetR > 0.35) phys.pantyTargetR = phys.pantyTargetL - 0.35;
        } else if (phys.dragMode === 'pantyR') {
          phys.pantyTargetR = clampN(phys.dragOrigB + delta, 0, maxLim);
          if (phys.pantyTargetR - phys.pantyTargetL > 0.35) phys.pantyTargetL = phys.pantyTargetR - 0.35;
        } else {
          phys.pantyTargetL = clampN(phys.dragOrigA + delta, 0, maxLim);
          phys.pantyTargetR = clampN(phys.dragOrigB + delta, 0, maxLim);
        }
        if (Date.now() - lastSfx > 120 && phys.movedDist > 8) { lastSfx = Date.now(); playPeekTone('silk'); }
      } else if (phys.dragMode === 'pantyAside') {
        const lim = canStrip ? 1.0 : 0.20;
        phys.pantySlideTarget = clampN(dx / 25, -lim, lim);
        phys.shySqueeze = 0.55;
      } else if (phys.dragMode === 'skinTouch') {
        const stepDist = Math.hypot(pos.x - phys.touchTargetX, pos.y - phys.touchTargetY);
        phys.touchTargetX = pos.x;
        phys.touchTargetY = pos.y;
        phys.touchSide = pos.x >= W * 0.5 ? 'R' : 'L';
        phys.touchWarmth = Math.min(1, phys.touchWarmth + 0.06);
        phys.shySqueeze = Math.max(phys.shySqueeze, 0.52);
        if (stepDist > 2.2) {
          phys.shiver = Math.max(phys.shiver, clampN(stepDist * 0.032, 0.14, 0.44));
          const lastPt = phys.touchTrail[phys.touchTrail.length - 1];
          if (!lastPt || Math.hypot(pos.x - lastPt.x, pos.y - lastPt.y) > 7) {
            phys.touchTrail.push({ x: pos.x, y: pos.y, a: 0.65 });
            if (phys.touchTrail.length > 8) phys.touchTrail.shift();
          }
          if (Date.now() - lastSfx > 190) { lastSfx = Date.now(); playPeekTone('silk'); }
        }
      }
    });

    const onRelease = () => {
      if (!phys.dragMode) return;
      const mode = phys.dragMode;
      phys.dragMode = null;

      if (mode === 'skirt') {
        const avg = phys.skirtCols.reduce((a, b) => a + b, 0) / SKIRT_COLS;
        phys.skirtPinned = avg >= 0.50;
        state.peekKeepLifted = phys.skirtPinned;
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        else phys.pantySlideTarget = 0;
      } else if (mode === 'hosePinch') {
        const pulled = Math.hypot(phys.pinchDX, phys.pinchDY);
        phys.pinchActive = false;
        phys.pinchStress = 0;
        phys.pinchStrainPlayed = false;
        if (pulled > 8) { playPeekTone('snap'); phys.shiver = clampN(pulled / 36, 0.25, 0.75); phys.shySqueeze = 0.45; }
      } else if (mode === 'hoseWaist' || mode === 'hoseCuffL' || mode === 'hoseCuffR') {
        if (!canHose) {
          phys.hoseTargetL = 0; phys.hoseTargetR = 0; phys.shiver = 0.7; phys.shySqueeze = 0.7; playPeekTone('snap');
        } else {
          // 脱到哪就卡在哪个位置；仅在极接近穿好(<0.04)或极接近脱完(>0.92)时轻微吸附
          if (phys.hoseTargetL > 0.92) phys.hoseTargetL = 1.06; else if (phys.hoseTargetL < 0.04) phys.hoseTargetL = 0;
          if (phys.hoseTargetR > 0.92) phys.hoseTargetR = 1.06; else if (phys.hoseTargetR < 0.04) phys.hoseTargetR = 0;
        }
      } else if (mode === 'pantyL' || mode === 'pantyR' || mode === 'pantyBoth') {
        if (!canStrip) {
          phys.pantyTargetL = 0; phys.pantyTargetR = 0; phys.shiver = 0.75; phys.shySqueeze = 0.75; playPeekTone('snap');
        } else {
          const avg = (phys.pantyTargetL + phys.pantyTargetR) * 0.5, mx = Math.max(phys.pantyTargetL, phys.pantyTargetR);
          if (avg < 0.14 && mx < 0.24) {
            phys.pantyTargetL = 0; phys.pantyTargetR = 0; phys.bowVel = 0.28; phys.shiver = 0.5; playPeekTone('snap');
          } else if (avg > 0.68) {
            phys.pantyTargetL = 0.80; phys.pantyTargetR = 0.80;
          }
        }
      } else if (mode === 'pantyAside') {
        if (Math.abs(phys.pantySlideTarget) > 0.48) phys.pantyDisturbed = true;
        if (_peekAsideTimer) clearTimeout(_peekAsideTimer);
        _peekAsideTimer = setTimeout(() => {
          _peekAsideTimer = null;
          if (phys.dragMode !== 'pantyAside') {
            phys.pantySlideTarget = 0;
            wakeAnim();
          }
        }, 1050);
      } else if (mode === 'skinTouch') {
        phys.touchActive = false;
        phys.touchVel -= 0.14;
        phys.shiver = Math.max(phys.shiver, 0.18);
      }
      wakeAnim();
      savePose();
      syncControlsUI();
    };
    canvas.addEventListener('pointerup', onRelease);
    canvas.addEventListener('pointercancel', onRelease);

    if (btnSkirt) {
      btnSkirt.addEventListener('click', () => {
        if (!canLift || skirtCfg.kind === 'none') return;
        phys.skirtPinned = !phys.skirtPinned;
        savePose(true);
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('skirt'); syncControlsUI(); wakeAnim();
      });
    }
    if (btnHose) {
      btnHose.addEventListener('click', () => {
        if (cfg.stocking === 'bare' || !canHose) return;
        if (skirtCfg.kind !== 'none' && canLift) phys.skirtPinned = true;
        if (phys.hoseTargetL >= 0.95 && phys.hoseTargetR >= 0.95) { phys.hoseTargetL = 0; phys.hoseTargetR = 0; phys.hoseTears = []; }
        else if (phys.hoseTargetL < 0.45) { phys.hoseTargetL = 0.56; phys.hoseTargetR = 0.56; }
        else { phys.hoseTargetL = 1.06; phys.hoseTargetR = 1.06; }
        savePose(true);
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('silk'); syncControlsUI(); wakeAnim();
      });
    }
    if (btnPanty) {
      btnPanty.addEventListener('click', () => {
        if (cfg.pantyType === 'commando' || !canLift) return;
        if (skirtCfg.kind !== 'none') phys.skirtPinned = true;
        if (!canStrip) {
          phys.shiver = 0.8; phys.shySqueeze = 0.75;
          savePose(true);
          if (phys.skirtPinned) revealDiscoveryIfNeeded();
          playPeekTone('snap');
          syncControlsUI(); wakeAnim();
          if (badgeEl) badgeEl.textContent = '🔒 催眠深度>100或催眠度100才可褪下胖次';
          return;
        }
        const off = (phys.pantyTargetL + phys.pantyTargetR) * 0.5 > 0.45;
        if (!off) {
          if (isPH() && canHose && phys.hoseTargetL < 0.5) { phys.hoseTargetL = 0.64; phys.hoseTargetR = 0.64; }
          phys.pantyTargetL = 0.80; phys.pantyTargetR = 0.80;
        } else {
          phys.pantyTargetL = 0; phys.pantyTargetR = 0; phys.pantyDisturbed = false;
        }
        savePose(true);
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('silk'); syncControlsUI(); wakeAnim();
      });
    }

    syncControlsUI();

    const isPhysAtRest = () => {
      if (phys.dragMode || phys.pinchActive || phys.touchActive) return false;
      const eps = 0.0015;
      const skirtGoal = phys.skirtPinned ? 0.94 : 0;
      for (let c = 0; c < SKIRT_COLS; c++) {
        if (Math.abs(phys.skirtVel[c]) > eps || Math.abs(phys.skirtCols[c] - skirtGoal) > 0.008) return false;
      }
      if (Math.abs(phys.pantyVelL) > eps || Math.abs(phys.pantyVelR) > eps) return false;
      if (Math.abs(phys.pantyDropL - phys.pantyTargetL) > 0.004 || Math.abs(phys.pantyDropR - phys.pantyTargetR) > 0.004) return false;
      if (Math.abs(phys.pantySlideVel) > eps || Math.abs(phys.pantySlideX - phys.pantySlideTarget) > 0.004) return false;
      if (Math.abs(phys.hoseVelL) > eps || Math.abs(phys.hoseVelR) > eps) return false;
      if (Math.abs(phys.hoseDropL - phys.hoseTargetL) > 0.004 || Math.abs(phys.hoseDropR - phys.hoseTargetR) > 0.004) return false;
      if (Math.abs(phys.pinchDX) > 0.1 || Math.abs(phys.pinchDY) > 0.1 || Math.abs(phys.pinchVelX) > 0.05 || Math.abs(phys.pinchVelY) > 0.05) return false;
      if (Math.abs(phys.touchDepth) > 0.005 || Math.abs(phys.touchVel) > eps || phys.touchWarmth > 0.015 || phys.touchTrail.length > 0) return false;
      if (Math.abs(phys.bowSwing) > 0.005 || Math.abs(phys.bowVel) > eps) return false;
      if (phys.shySqueeze > 0.01 || phys.shiver > 0.01) return false;
      return true;
    };

    const tick = () => {
      if (!stage.isConnected) { _bridge.peekAnimRaf = 0; return; }
      phys.time += 0.016;
      if (phys.dragMode !== 'skirt') {
        const goal = phys.skirtPinned ? 0.94 : 0;
        for (let c = 0; c < SKIRT_COLS; c++) {
          phys.skirtVel[c] += (goal - phys.skirtCols[c]) * 0.16;
        }
      }
      for (let c = 0; c < SKIRT_COLS; c++) {
        if (c > 0) phys.skirtVel[c] += (phys.skirtCols[c - 1] - phys.skirtCols[c]) * 0.18;
        if (c < SKIRT_COLS - 1) phys.skirtVel[c] += (phys.skirtCols[c + 1] - phys.skirtCols[c]) * 0.18;
        phys.skirtVel[c] *= 0.72;
        phys.skirtCols[c] = clampN(phys.skirtCols[c] + phys.skirtVel[c], 0, 1.02);
      }

      phys.pantyVelL = (phys.pantyVelL + (phys.pantyTargetL - phys.pantyDropL) * 0.24) * 0.72;
      phys.pantyVelR = (phys.pantyVelR + (phys.pantyTargetR - phys.pantyDropR) * 0.24) * 0.72;
      phys.pantyDropL += phys.pantyVelL; phys.pantyDropR += phys.pantyVelR;

      phys.pantySlideVel = (phys.pantySlideVel + (phys.pantySlideTarget - phys.pantySlideX) * 0.24) * 0.72;
      phys.pantySlideX += phys.pantySlideVel;

      phys.hoseVelL = (phys.hoseVelL + (phys.hoseTargetL - phys.hoseDropL) * 0.24) * 0.74;
      phys.hoseVelR = (phys.hoseVelR + (phys.hoseTargetR - phys.hoseDropR) * 0.24) * 0.74;
      phys.hoseDropL += phys.hoseVelL; phys.hoseDropR += phys.hoseVelR;

      if (!phys.pinchActive) {
        phys.pinchVelX = (phys.pinchVelX - phys.pinchDX * 0.38) * 0.60;
        phys.pinchVelY = (phys.pinchVelY - phys.pinchDY * 0.38) * 0.60;
        phys.pinchDX += phys.pinchVelX; phys.pinchDY += phys.pinchVelY;
        phys.pinchStress = Math.max(0, phys.pinchStress - 0.06);
      } else {
        // Sustained strong pull builds nylon tension until the stocking visibly strains and rips!
        const curPull = Math.hypot(phys.pinchDX, phys.pinchDY);
        if (curPull > 16) {
          const rate = ((curPull - 13) / 21) * 0.0175;
          phys.pinchStress = clampN(phys.pinchStress + rate, 0, 1.05);
          if (phys.pinchStress > 0.32) {
            phys.shiver = Math.max(phys.shiver, phys.pinchStress * 0.48);
            phys.shySqueeze = Math.max(phys.shySqueeze, phys.pinchStress * 0.42);
          }
          if (phys.pinchStress > 0.52 && !phys.pinchStrainPlayed) {
            phys.pinchStrainPlayed = true;
            playPeekTone('strain');
          }
          if (badgeEl && phys.pinchStress > 0.25) {
            badgeEl.textContent = '🤏 丝袜绷紧 ' + Math.min(99, Math.round(phys.pinchStress * 100)) + '% · 继续用力拉扯即将撕破！';
          }
          if (phys.pinchStress >= 1.0) {
            ripStockingAtPinch();
          }
        } else {
          phys.pinchStress = Math.max(0, phys.pinchStress - 0.025);
        }
      }

      phys.touchX = lerp(phys.touchX, phys.touchTargetX, 0.34);
      phys.touchY = lerp(phys.touchY, phys.touchTargetY, 0.34);
      const touchGoal = phys.touchActive ? 1.0 : 0.0;
      phys.touchVel = (phys.touchVel + (touchGoal - phys.touchDepth) * 0.28) * 0.68;
      phys.touchDepth = clampN(phys.touchDepth + phys.touchVel, -0.18, 1.18);
      phys.touchWarmth *= phys.touchActive ? 0.992 : 0.965;
      for (let i = phys.touchTrail.length - 1; i >= 0; i--) {
        phys.touchTrail[i].a *= 0.962;
        if (phys.touchTrail[i].a < 0.015) phys.touchTrail.splice(i, 1);
      }

      phys.bowVel = (phys.bowVel - phys.bowSwing * 0.18) * 0.85;
      phys.bowSwing += phys.bowVel + (phys.pantyVelL - phys.pantyVelR) * 0.45;
      if (phys.dragMode !== 'skinTouch' && phys.dragMode !== 'pantyAside') phys.shySqueeze *= 0.94;
      phys.shiver *= 0.89;

      updateLiveRows();
      ctx.clearRect(0, 0, W, H);

      // 0. 胖次后腰圈（独立胖次模块）
      PeekPantiesModule.drawBackBand(getWardrobeEnv());

      // 1. 2x Retina 肌肤层 + 软弹触碰压痕 + 剧情体表联动层 + 轻柔袜口阴影
      ctx.save(); traceBodySilhouette(ctx); ctx.clip(); ctx.drawImage(skinCache, 0, 0, W, H); ctx.restore();
      drawSkinTouchLayer();
      drawStoryConditionLayer();
      drawCuffSoftShadow();
      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      ctx.save(); traceBodySilhouette(ctx); ctx.strokeStyle = 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',0.62)'; ctx.lineWidth = 1.15; ctx.stroke(); ctx.restore();

      // 2. 内层全包裹胖次
      drawPantiesLayer();

      // 3. 外层无锯齿丝袜/马油袜合成层
      drawStockingsLayer();

      // 4. 上衣与双裙系（OL包臀裙 / 百褶超短裙）
      drawShirtAndSkirt();

      if (isPhysAtRest()) {
        idleFrames += 1;
        if (idleFrames >= 10) {
          _bridge.peekAnimRaf = 0;
          return;
        }
      } else {
        idleFrames = 0;
      }

      _bridge.peekAnimRaf = requestAnimationFrame(tick);
    };

    wakeAnim = () => {
      idleFrames = 0;
      if (!_bridge.peekAnimRaf && stage.isConnected) {
        _bridge.peekAnimRaf = requestAnimationFrame(tick);
      }
    };

    wakeAnim();

    // 非阻塞读取最近 2 层正文，同步最新剧情里的微汗/淋湿/余韵/印记到体表外观（不卡首帧）
    if (typeof getRecentStoryContext === 'function') {
      getRecentStoryContext(2, 1800).then(storyText => {
        if (!stage.isConnected || !storyText) return;
        const recNow = getCharRecord(charName) || {};
        const worldNow = (typeof getStatData === 'function' ? getStatData()?.世界 : state.statData?.世界) || {};
        const nextCond = analyzeStoryConditions(charName, recNow, worldNow, depth, Number(stage.dataset.hypno) || 0, storyText);
        const changed =
          Math.abs(nextCond.sweat - cfg.sweat) > 0.05 ||
          Math.abs(nextCond.rainWet - cfg.rainWet) > 0.05 ||
          Math.abs(nextCond.arousalFlush - cfg.arousalFlush) > 0.05 ||
          Math.abs(nextCond.wetBoost - cfg.wetBoost) > 0.05 ||
          nextCond.fingerMarks !== cfg.fingerMarks ||
          nextCond.kissMark !== cfg.kissMark ||
          nextCond.bandAid !== cfg.bandAid;
        if (!changed) return;
        const needSkinRebake = Math.abs(nextCond.wetBoost - cfg.wetBoost) > 0.05 || Math.abs(nextCond.arousalFlush - cfg.arousalFlush) > 0.05;
        cfg.sweat = nextCond.sweat;
        cfg.rainWet = nextCond.rainWet;
        cfg.arousalFlush = nextCond.arousalFlush;
        cfg.wetBoost = nextCond.wetBoost;
        cfg.fingerMarks = nextCond.fingerMarks;
        cfg.kissMark = nextCond.kissMark;
        cfg.bandAid = nextCond.bandAid;
        if (needSkinRebake) bakeSkinCache();
        const condRow = $id('st-peek-cond-row');
        if (condRow && nextCond.tags.length) {
          condRow.style.display = 'flex';
          condRow.innerHTML = nextCond.tags.map(t => `<span style="font-size:10px;padding:1px 6px;border-radius:999px;background:#FDF2F8;color:#BE185D;font-weight:700;">${esc(t)}</span>`).join('');
        }
        wakeAnim();
      }).catch(() => {});
    }
  }

  async function handleClick(e) {
    const elTarget = e?.target?.nodeType === 1 ? e.target : e?.target?.parentElement;
    const target = elTarget?.closest?.('[data-pk-strip-nav],[data-pk-char],[data-pk-toggle-wardrobe],[data-pk-set-stocking],[data-pk-set-panty-type],[data-pk-set-panty-col],[data-pk-set-bottom],[data-pk-reset-traces]');
    if (!target) return false;
    if (target.dataset.pkResetTraces) {
      await resetPeekCharTraces(state.peekCharName);
      return true;
    }
    if (target.dataset.pkStripNav) {
      const dir = Number(target.dataset.pkStripNav) || 1;
      const strip = $id('st-pk-char-strip') || $q('.pk-char-strip');
      if (strip) {
        const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
        const step = Math.max(140, Math.round(strip.clientWidth * 0.72));
        strip.scrollLeft = Math.max(0, Math.min(maxScroll, strip.scrollLeft + dir * step));
      }
      return true;
    }
    if (target.dataset.pkChar) {
      state.peekCharName = target.dataset.pkChar;
      state.peekKeepLifted = false;
      state.peekSyncNotice = '';
      render();
      return true;
    }
    if (target.dataset.pkToggleWardrobe) {
      state.peekWardrobeOpen = !state.peekWardrobeOpen;
      render();
      return true;
    }
    if (target.dataset.pkSetStocking) { await applyPeekWardrobeCustomization(state.peekCharName, { stockingId: target.dataset.pkSetStocking }); return true; }
    if (target.dataset.pkSetPantyType) { await applyPeekWardrobeCustomization(state.peekCharName, { pantyTypeId: target.dataset.pkSetPantyType }); return true; }
    if (target.dataset.pkSetPantyCol) { await applyPeekWardrobeCustomization(state.peekCharName, { pantyColorId: target.dataset.pkSetPantyCol }); return true; }
    if (target.dataset.pkSetBottom) { await applyPeekWardrobeCustomization(state.peekCharName, { bottomId: target.dataset.pkSetBottom }); return true; }
    return false;
  }


return {
  parseLegwear, applyPeekWardrobeCustomization, renderPeekApp, bindGarmentMiniGame,
  handleClick, bindEvents: bindGarmentMiniGame, onUnmount: cleanupPeek, cleanup: cleanupPeek
};
