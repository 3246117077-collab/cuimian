'use strict';
const _bridge = ctx;
const {
  FIXED_CHAR_NAMES, DEFAULT_AVATARS, state, getStatData, getCharRecord,
  getOtherCharNames, ICONS, esc, getCharColor, render, getMvuSnapshotSafe,
  $id, $q, $qa
} = _bridge;

  // ==================== V4 Retina 零锯齿私密窥视独立 App & MVU 变量双向联动引擎（模块化衣橱版） ====================
  const PeekPantiesModule = (() => {
      'use strict';

      const TYPES = [
        { id: 'commando', label: '真空未穿', mvuText: '真空未穿胖次', sheer: 0, bow: false },
        // 四角与平角裤款 (1000015125 Row 1)
        { id: 'sport_boxer', label: '纯棉休闲平角', mvuText: '纯棉休闲平角裤（白腰边双扣）', sheer: 0, bow: false, cut: 'boyshort' },
        { id: 'lace_boyshort', label: '蕾丝花边平角', mvuText: '蕾丝花边平角裤（配小蝴蝶结）', sheer: 18, bow: true, cut: 'boyshort' },
        { id: 'gym_boxer', label: '学院四角体操', mvuText: '日系学院四角体操裤（侧双白杠）', sheer: 0, bow: false, cut: 'boyshort' },
        { id: 'pumpkin_boxer', label: '荷叶南瓜平角', mvuText: '荷叶边南瓜平角裤（双层花边）', sheer: 6, bow: true, cut: 'pumpkin' },
        // 蕾丝与刺绣镂空款 (1000015125 Row 2)
        { id: 'lace_brief', label: '全蕾丝花卉款', mvuText: '全蕾丝花卉半透三角胖次', sheer: 38, bow: true, cut: 'brief' },
        { id: 'mesh_lace_brief', label: '镂空薄纱拼接', mvuText: '镂空薄纱拼接蕾丝胖次', sheer: 42, bow: true, cut: 'brief' },
        { id: 'gothic_lace', label: '黑蕾丝哥特边', mvuText: '哥特风交叉绑带蕾丝花边胖次', sheer: 34, bow: true, cut: 'brief' },
        { id: 'tulle_embroider', label: '刺绣网纱轻透', mvuText: '刺绣网纱轻透花卉胖次', sheer: 44, bow: false, cut: 'brief' },
        // 丁字裤 / T-back 款式 (1000015125 Row 3)
        { id: 'thong_classic', label: '经典细带丁字', mvuText: '经典极简细带T-back丁字裤', sheer: 12, bow: false, cut: 'thong' },
        { id: 'thong_lace', label: '蕾丝花边丁字', mvuText: '蕾丝花边细带丁字裤', sheer: 30, bow: true, cut: 'thong' },
        { id: 'thong_sidetie', label: '侧绑带蝴蝶结丁字', mvuText: '侧腰系带蝴蝶结花边丁字裤', sheer: 16, bow: false, cut: 'thong' },
        { id: 'string_high', label: '镂空交叉细带丁字', mvuText: '镂空交叉双细带金环高叉丁字裤', sheer: 22, bow: false, cut: 'thong' },
        // 细带、低腰与功能剪裁款 (1000015125 Row 4)
        { id: 'side_tie', label: '双侧细带系结', mvuText: '双侧可调节细带系结胖次', sheer: 16, bow: false, cut: 'brief' },
        { id: 'classic_clean', label: '低腰无痕V型', mvuText: '低腰无痕冰丝V型剪裁胖次', sheer: 8, bow: false, cut: 'vcut' },
        { id: 'criss_cross_brief', label: '交叉多带镂空', mvuText: '前腰交叉多带镂空轻纱胖次', sheer: 24, bow: false, cut: 'brief' },
        { id: 'frill_cute', label: '复古荷叶绑带', mvuText: '复古荷叶花边侧绑带胖次', sheer: 8, bow: true, cut: 'brief' },
        { id: 'satin_bow', label: '真丝缎面细结', mvuText: '真丝缎面低腰胖次（配细丝带蝴蝶结）', sheer: 10, bow: true, cut: 'brief' },
      ];

      const COLORS = [
        { id: 'black_noir', label: '魅夜纯黑', main: '#231f2d', mid: '#17141f', dark: '#0c0a12', trim: '#3b324a', bow: '#be123c' },
        { id: 'pure_white', label: '纯白', main: '#fbfaff', mid: '#eeeaf7', dark: '#d5cde6', trim: '#ffffff', bow: '#a855f7' },
        { id: 'wine_red', label: '酒红', main: '#9f1239', mid: '#7f1030', dark: '#4c0519', trim: '#fb7185', bow: '#fbbf24' },
        { id: 'sakura_pink', label: '樱花粉', main: '#ffe4ef', mid: '#fbcfe8', dark: '#f472b6', trim: '#fff5f9', bow: '#ec4899' },
        { id: 'hot_pink', label: '艳桃粉', main: '#f472b6', mid: '#db2777', dark: '#9d174d', trim: '#fbcfe8', bow: '#fde047' },
        { id: 'sky_stripe', label: '蓝白横条纹', main: '#e0f2fe', mid: '#bae6fd', dark: '#7dd3fc', trim: '#ffffff', bow: '#3b82f6', stripe: '#60a5fa' },
        { id: 'lavender', label: '丁香浅紫', main: '#f3e8ff', mid: '#e9d5ff', dark: '#c084fc', trim: '#faf5ff', bow: '#9333ea' },
        { id: 'peach_milk', label: '蜜桃奶杏', main: '#fff3e6', mid: '#ffe0c2', dark: '#f7bfa0', trim: '#ffffff', bow: '#fb7185', dots: '#fda4af' },
        { id: 'lemon_cream', label: '柠檬鹅黄', main: '#fef9c3', mid: '#fef08a', dark: '#facc15', trim: '#ffffff', bow: '#eab308' },
        { id: 'sage_mint', label: '鼠尾草绿', main: '#d9ead3', mid: '#b7d4ae', dark: '#8fb684', trim: '#f2f9ef', bow: '#4d7c43' },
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
        const isV = cfg.pantyType === 'classic_clean';
        const isThong = ['thong_classic', 'thong_lace', 'thong_sidetie', 'string_high'].includes(cfg.pantyType);
        const dip = isV ? (bp.isPetite ? 24 : 27) : (bp.isPetite ? 14 : 16);
        const yMidTop = (yTopL + yTopR) * 0.5 + lerp(dip, 9, stretchT);
        const yCrotch = lerp(bp.crotchY + 2.5, (yTopL + yTopR) * 0.5 + 39, stretchT);
        const baseGusset = isThong ? 10.5 : (bp.isPetite ? 14.0 : 15.5);
        const gussetHalf = lerp(baseGusset, (xR - xL) * 0.35, stretchT);
        return { xL, yTopL, xR, yTopR, yMidTop, yCrotch, cx, slidePx, gussetHalf, avgDrop, stretchT };
      }

      function tracePath(c, g, env) {
        const { W, H, cfg, liveRows, clampN, lerp, smoothstep } = env;
        const { yTopL, yTopR, yMidTop, yCrotch, cx, gussetHalf, stretchT } = g;
        const pt = cfg.pantyType;
        c.beginPath();
        if (stretchT > 0.46) {
          const bandH = lerp(58, 35, smoothstep(0.46, 0.85, stretchT));
          const rTL = liveRows[clampN(Math.round(yTopL), 0, H)], rTR = liveRows[clampN(Math.round(yTopR), 0, H)];
          const rBL = liveRows[clampN(Math.round(yTopL + bandH), 0, H)], rBR = liveRows[clampN(Math.round(yTopR + bandH), 0, H)];
          c.moveTo(rTL.xL0 - 1.5, yTopL); c.quadraticCurveTo(cx, yMidTop + 4, rTR.xR1 + 1.5, yTopR);
          c.lineTo(rBR.xR1 + 1.5, yTopR + bandH); c.quadraticCurveTo(cx, yMidTop + bandH + 6, rBL.xL0 - 1.5, yTopL + bandH);
          c.closePath();
          return;
        }
        // Thong / T-back narrow triangle front cuts
        if (['thong_classic', 'thong_lace', 'thong_sidetie', 'string_high'].includes(pt)) {
          const inset = pt === 'thong_classic' ? 32 : (pt === 'string_high' ? 30 : 24);
          const triL = g.xL + inset * (1 - stretchT * 0.6);
          const triR = g.xR - inset * (1 - stretchT * 0.6);
          const dropY = pt === 'string_high' ? 11 : 8;
          c.moveTo(triL, yTopL + dropY);
          c.quadraticCurveTo(cx, yMidTop + (pt === 'thong_classic' ? 5 : 4), triR, yTopR + dropY);
          c.bezierCurveTo(triR - 7, lerp(yTopR + 34, yCrotch, 0.44), cx + gussetHalf + 2.5, yCrotch - 20, cx + gussetHalf, yCrotch);
          c.quadraticCurveTo(cx, yCrotch + 3.2, cx - gussetHalf, yCrotch);
          c.bezierCurveTo(cx - gussetHalf - 2.5, yCrotch - 20, triL + 7, lerp(yTopL + 34, yCrotch, 0.44), triL, yTopL + dropY);
          c.closePath();
          return;
        }
        const isBoyshort = ['sport_boxer', 'lace_boyshort', 'gym_boxer', 'pumpkin_boxer'].includes(pt);
        const sideSpan = isBoyshort ? (pt === 'pumpkin_boxer' ? 98 : (pt === 'lace_boyshort' ? 84 : 92))
          : (pt === 'side_tie' || pt === 'frill_cute' ? 14 : (pt === 'classic_clean' ? 28 : 24));
        const ySideBotL = clampN(yTopL + sideSpan, 0, H), ySideBotR = clampN(yTopR + sideSpan, 0, H);
        const rTL = liveRows[clampN(Math.round(yTopL), 0, H)], rTR = liveRows[clampN(Math.round(yTopR), 0, H)];
        const rBL = liveRows[clampN(Math.round(ySideBotL), 0, H)], rBR = liveRows[clampN(Math.round(ySideBotR), 0, H)];
        const puff = pt === 'pumpkin_boxer' ? 6.5 : 1.5;

        c.moveTo(rTL.xL0 - 1.5, yTopL);
        c.quadraticCurveTo(W * 0.5 + g.slidePx * 0.3, yMidTop, rTR.xR1 + 1.5, yTopR);
        for (let y = Math.round(yTopR) + 3; y <= Math.round(ySideBotR); y += 3) {
          const tS = (y - yTopR) / Math.max(1, ySideBotR - yTopR);
          const pOut = pt === 'pumpkin_boxer' ? Math.sin(tS * Math.PI) * 5.5 + 1.5 : 1.5;
          c.lineTo(liveRows[clampN(y, 0, H)].xR1 + pOut, y);
        }
        c.lineTo(rBR.xR1 + puff * 0.5, ySideBotR);
        if (isBoyshort) {
          const hemLift = pt === 'lace_boyshort' ? 4 : 6;
          c.quadraticCurveTo(lerp(cx + gussetHalf, rBR.xR1, 0.55), ySideBotR - hemLift, cx + gussetHalf + 4, yCrotch - 2);
          c.quadraticCurveTo(cx, yCrotch + 3.2, cx - gussetHalf - 4, yCrotch - 2);
          c.quadraticCurveTo(lerp(rBL.xL0, cx - gussetHalf, 0.45), ySideBotL - hemLift, rBL.xL0 - puff * 0.5, ySideBotL);
        } else {
          c.bezierCurveTo(rBR.xR1 - 24, lerp(ySideBotR, yCrotch, 0.30), cx + gussetHalf + 11, lerp(ySideBotR, yCrotch, 0.72), cx + gussetHalf, yCrotch);
          c.quadraticCurveTo(cx, yCrotch + 3.5, cx - gussetHalf, yCrotch);
          c.bezierCurveTo(cx - gussetHalf - 11, lerp(ySideBotL, yCrotch, 0.72), rBL.xL0 + 24, lerp(ySideBotL, yCrotch, 0.30), rBL.xL0 - 1.5, ySideBotL);
        }
        for (let y = Math.round(ySideBotL); y >= Math.round(yTopL); y -= 3) {
          const tS = (y - yTopL) / Math.max(1, ySideBotL - yTopL);
          const pOut = pt === 'pumpkin_boxer' ? Math.sin(tS * Math.PI) * 5.5 + 1.5 : 1.5;
          c.lineTo(liveRows[clampN(y, 0, H)].xL0 - pOut, y);
        }
        c.closePath();
      }

      function drawSmallBow(ctx, bx, by, col, rot, scale) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot || 0);
        ctx.scale(scale || 1, scale || 1);
        ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.45; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-8.5, -5.5, -11.5, 2.8, -3.8, 3.8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(8.5, -5.5, 11.5, 2.8, 3.8, 3.8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-1, 1); ctx.quadraticCurveTo(-4.2, 7.5, -6.2, 12.2); ctx.moveTo(1, 1); ctx.quadraticCurveTo(4.2, 7.5, 6.2, 12.2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0.5, 1.65, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawScallopEdge(ctx, x0, y0, x1, y1, midDip, count, amp, strokeCol, lw) {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const t0 = i / count, t1 = (i + 1) / count, tm = (t0 + t1) * 0.5;
          const ax = x0 + (x1 - x0) * t0, bx = x0 + (x1 - x0) * t1, mx = x0 + (x1 - x0) * tm;
          const ay = y0 + (y1 - y0) * t0 + Math.sin(t0 * Math.PI) * midDip;
          const by = y0 + (y1 - y0) * t1 + Math.sin(t1 * Math.PI) * midDip;
          const my = y0 + (y1 - y0) * tm + Math.sin(tm * Math.PI) * midDip;
          if (i === 0) ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(mx, my - amp, bx, by);
        }
        ctx.stroke();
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
        const { ctx, W, H, cfg, phys, liveRows, traceBodySilhouette, traceOuterEnvelope, patLaceDark, patLaceLight, clampN, lerp } = env;
        if (cfg.pantyType === 'commando') return;
        const pt = cfg.pantyType;
        const col = COLORS.find(x => x.id === cfg.pantyColor) || COLORS[0];
        const g = getMetrics(env);
        const isDarkCol = col.id === 'black_noir' || col.id === 'wine_red';
        const baseOp = clampN(1 - (cfg.sheer / 100) * 0.70, 0.28, 0.99);
        const isThong = ['thong_classic', 'thong_lace', 'thong_sidetie', 'string_high'].includes(pt);

        ctx.save();
        if (g.stretchT > 0.06 || pt === 'pumpkin_boxer') traceOuterEnvelope(ctx);
        else traceBodySilhouette(ctx);
        ctx.clip();

        // Soft cast shadow under garment
        ctx.save();
        ctx.translate(0, 2.2); tracePath(ctx, g, env);
        ctx.fillStyle = 'rgba(56, 22, 32, 0.20)'; ctx.filter = 'blur(2.2px)'; ctx.fill();
        ctx.restore();

        // Side straps / criss-cross waistbands for thong & strappy styles (before main body fill)
        if (isThong && g.stretchT < 0.5) {
          const inset = pt === 'thong_classic' ? 32 : (pt === 'string_high' ? 30 : 24);
          const triL = g.xL + inset * (1 - g.stretchT * 0.6);
          const triR = g.xR - inset * (1 - g.stretchT * 0.6);
          const dropY = pt === 'string_high' ? 11 : 8;
          ctx.strokeStyle = col.mid;
          ctx.lineWidth = pt === 'thong_classic' ? 2.1 : 2.5;
          ctx.beginPath();
          ctx.moveTo(g.xL, g.yTopL); ctx.quadraticCurveTo((g.xL + triL) * 0.5, g.yTopL + 6, triL, g.yTopL + dropY);
          ctx.moveTo(g.xR, g.yTopR); ctx.quadraticCurveTo((g.xR + triR) * 0.5, g.yTopR + 6, triR, g.yTopR + dropY);
          if (pt === 'string_high') {
            ctx.moveTo(g.xL - 1, g.yTopL + 10); ctx.quadraticCurveTo((g.xL + triL) * 0.5, g.yTopL + 14, triL + 1, g.yTopL + 15);
            ctx.moveTo(g.xR + 1, g.yTopR + 10); ctx.quadraticCurveTo((g.xR + triR) * 0.5, g.yTopR + 14, triR - 1, g.yTopR + 15);
            // Criss-cross front accent straps meeting center gold ring
            ctx.moveTo(g.xL + 2, g.yTopL + 2); ctx.quadraticCurveTo(g.cx - 18, g.yMidTop - 4, g.cx, g.yMidTop + 2);
            ctx.moveTo(g.xR - 2, g.yTopR + 2); ctx.quadraticCurveTo(g.cx + 18, g.yMidTop - 4, g.cx, g.yMidTop + 2);
          }
          ctx.stroke();
          if (pt === 'string_high') {
            ctx.strokeStyle = '#eab308'; ctx.lineWidth = 1.9;
            ctx.beginPath(); ctx.arc(triL, g.yTopL + 12, 3.3, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(triR, g.yTopR + 12, 3.3, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(g.cx, g.yMidTop + 2, 3.6, 0, Math.PI * 2); ctx.stroke();
          }
        }

        // Front criss-cross waist straps for criss_cross_brief
        if (pt === 'criss_cross_brief' && g.stretchT < 0.45) {
          ctx.save();
          ctx.strokeStyle = col.dark; ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(g.xL + 4, g.yTopL - 4); ctx.quadraticCurveTo(g.cx, g.yMidTop + 12, g.xR - 4, g.yTopR + 8);
          ctx.moveTo(g.xR - 4, g.yTopR - 4); ctx.quadraticCurveTo(g.cx, g.yMidTop + 12, g.xL + 4, g.yTopL + 8);
          ctx.stroke();
          ctx.restore();
        }

        // Main clipped fabric body
        ctx.save();
        tracePath(ctx, g, env);
        ctx.clip();

        const minX = liveRows[176].xL0 - 20, maxX = liveRows[176].xR1 + 20, minY = Math.min(g.yTopL, g.yTopR) - 18;
        const fabG = ctx.createLinearGradient(0, minY, 0, g.yCrotch + 32);
        fabG.addColorStop(0, col.main); fabG.addColorStop(0.6, col.mid); fabG.addColorStop(1, col.dark);
        ctx.globalAlpha = baseOp; ctx.fillStyle = fabG; ctx.fillRect(minX, minY, maxX - minX, 260);

        // Sheer mesh center + lace side panels (mesh_lace_brief)
        if (pt === 'mesh_lace_brief' && g.stretchT < 0.45) {
          ctx.globalAlpha = clampN(baseOp + 0.18, 0.58, 0.92);
          ctx.fillStyle = col.main;
          ctx.fillRect(minX, minY, (g.cx - 24) - minX, 240);
          ctx.fillRect(g.cx + 24, minY, maxX - (g.cx + 24), 240);
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = isDarkCol ? patLaceDark : patLaceLight;
          ctx.fillRect(minX, minY, (g.cx - 24) - minX, 240);
          ctx.fillRect(g.cx + 24, minY, maxX - (g.cx + 24), 240);
        }

        // Opaque lower body under sheer floral lace top (lace_brief)
        if (pt === 'lace_brief' && g.stretchT < 0.45) {
          ctx.globalAlpha = clampN(baseOp + 0.16, 0.55, 0.94);
          ctx.beginPath();
          ctx.moveTo(minX, g.yTopL + 22);
          ctx.quadraticCurveTo(g.cx, g.yMidTop + 20, maxX, g.yTopR + 22);
          ctx.lineTo(maxX, g.yCrotch + 20); ctx.lineTo(minX, g.yCrotch + 20); ctx.closePath();
          ctx.fillStyle = fabG; ctx.fill();
        }

        // Color patterns (stripes / polka dots)
        if (col.stripe) {
          ctx.strokeStyle = col.stripe; ctx.lineWidth = 4.0; ctx.globalAlpha = baseOp * 0.38;
          for (let yy = minY; yy < g.yCrotch + 28; yy += 9.5) {
            ctx.beginPath(); ctx.moveTo(minX, yy - 4); ctx.quadraticCurveTo(W * 0.5, yy + 4, maxX, yy - 4); ctx.stroke();
          }
        } else if (col.dots) {
          ctx.fillStyle = col.dots; ctx.globalAlpha = baseOp * 0.52;
          for (let yy = minY; yy < g.yCrotch + 20; yy += 13) {
            for (let xx = minX; xx < maxX; xx += 15) {
              ctx.beginPath(); ctx.arc(xx + ((yy / 13) % 2) * 7, yy, 2.0, 0, Math.PI * 2); ctx.fill();
            }
          }
        }

        // Lace texture overlay
        if (['lace_brief', 'lace_boyshort', 'gothic_lace', 'thong_lace'].includes(pt) || cfg.sheer > 24) {
          ctx.globalAlpha = ['lace_brief', 'gothic_lace', 'thong_lace'].includes(pt) ? 0.78 : clampN(0.30 + (cfg.sheer / 100) * 0.42, 0.24, 0.68);
          ctx.fillStyle = isDarkCol ? patLaceDark : patLaceLight;
          ctx.fillRect(minX, minY, maxX - minX, 260);
        }

        // Embroidered floral motifs (tulle_embroider)
        if (pt === 'tulle_embroider' && g.stretchT < 0.45) {
          ctx.globalAlpha = 0.75;
          const petals = [
            { x: g.cx - 28, y: g.yMidTop + 26 },
            { x: g.cx + 28, y: g.yMidTop + 26 },
            { x: g.cx - 16, y: g.yMidTop + 46 },
            { x: g.cx + 16, y: g.yMidTop + 46 },
          ];
          petals.forEach(p => {
            ctx.fillStyle = isDarkCol ? 'rgba(255,235,245,0.8)' : 'rgba(255,255,255,0.88)';
            for (let a = 0; a < 5; a++) {
              const ang = (a / 5) * Math.PI * 2;
              ctx.beginPath(); ctx.arc(p.x + Math.cos(ang) * 3.2, p.y + Math.sin(ang) * 3.2, 2.0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2); ctx.fill();
          });
        }

        // 3D cylindrical wrap shading
        ctx.globalAlpha = 1;
        const wrap3d = ctx.createLinearGradient(minX + 14, 0, maxX - 14, 0);
        wrap3d.addColorStop(0, 'rgba(0,0,0,0.42)'); wrap3d.addColorStop(0.14, 'rgba(0,0,0,0.13)');
        wrap3d.addColorStop(0.32, 'rgba(255,255,255,0.06)'); wrap3d.addColorStop(0.50, pt === 'satin_bow' ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.14)');
        wrap3d.addColorStop(0.68, 'rgba(255,255,255,0.06)'); wrap3d.addColorStop(0.86, 'rgba(0,0,0,0.13)'); wrap3d.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = wrap3d; ctx.fillRect(minX, minY, maxX - minX, 260);

        // Specific style details inside clip
        if (pt === 'sport_boxer' && g.stretchT < 0.45) {
          // Crisp white waistband + center fly placket with 2 mini buttons
          ctx.beginPath();
          ctx.moveTo(minX, g.yTopL - 4); ctx.quadraticCurveTo(W * 0.5, g.yMidTop - 2, maxX, g.yTopR - 4);
          ctx.lineTo(maxX, g.yTopR + 9.5); ctx.quadraticCurveTo(W * 0.5, g.yMidTop + 10.5, minX, g.yTopL + 9.5);
          ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(g.cx, g.yMidTop + 12); ctx.lineTo(g.cx, g.yMidTop + 44); ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          [22, 34].forEach(dy => { ctx.beginPath(); ctx.arc(g.cx, g.yMidTop + dy, 2.0, 0, Math.PI * 2); ctx.fill(); });
        } else if (pt === 'gym_boxer' && g.stretchT < 0.45) {
          // Ribbed elastic waist + twin white vertical side stripes
          ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(minX, g.yTopL + 10); ctx.quadraticCurveTo(g.cx, g.yMidTop + 10, maxX, g.yTopR + 10); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
          [0, 5].forEach(off => {
            ctx.beginPath(); ctx.moveTo(g.xL + 7 + off, g.yTopL + 12); ctx.lineTo(g.xL + 5 + off, g.yTopL + 92); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(g.xR - 7 - off, g.yTopR + 12); ctx.lineTo(g.xR - 5 - off, g.yTopR + 92); ctx.stroke();
          });
        } else if (pt === 'pumpkin_boxer' && g.stretchT < 0.45) {
          // Soft gathered vertical pleat lines for fluffy bloomers look
          ctx.strokeStyle = 'rgba(120,90,95,0.16)'; ctx.lineWidth = 1.2;
          for (let dx = -56; dx <= 56; dx += 14) {
            ctx.beginPath(); ctx.moveTo(g.cx + dx * 0.82, g.yMidTop + 4); ctx.quadraticCurveTo(g.cx + dx * 1.06, g.yMidTop + 48, g.cx + dx * 0.94, g.yTopL + 92); ctx.stroke();
          }
        } else if (pt === 'gothic_lace' && g.stretchT < 0.45) {
          // Front corset criss-cross lacing
          ctx.strokeStyle = col.bow; ctx.lineWidth = 1.7;
          for (let k = 0; k < 3; k++) {
            const y1 = g.yMidTop + 8 + k * 10, y2 = y1 + 9;
            ctx.beginPath(); ctx.moveTo(g.cx - 8, y1); ctx.lineTo(g.cx + 8, y2); ctx.moveTo(g.cx + 8, y1); ctx.lineTo(g.cx - 8, y2); ctx.stroke();
          }
        }

        // Subtle center volume & fold shading
        if (g.stretchT < 0.42) {
          const cupLight = ctx.createRadialGradient(g.cx, g.yCrotch - 25, 2, g.cx, g.yCrotch - 25, 28);
          cupLight.addColorStop(0, 'rgba(255,255,255,0.20)'); cupLight.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = cupLight; ctx.beginPath(); ctx.arc(g.cx, g.yCrotch - 25, 28, 0, Math.PI * 2); ctx.fill();
          const underTuck = ctx.createLinearGradient(0, g.yCrotch - 14, 0, g.yCrotch + 4);
          underTuck.addColorStop(0, 'rgba(0,0,0,0)'); underTuck.addColorStop(1, 'rgba(0,0,0,0.32)');
          ctx.fillStyle = underTuck; ctx.fillRect(g.cx - 40, g.yCrotch - 14, 80, 20);
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1.3;
          for (let k = 1; k <= 3; k++) {
            const off = k * 9.5;
            ctx.beginPath(); ctx.moveTo(minX + 10, g.yTopL + off); ctx.quadraticCurveTo(g.cx, g.yMidTop + off + 5, maxX - 10, g.yTopR + off); ctx.stroke();
          }
        }
        ctx.restore(); // end fabric clip

        // Outer crisp outline
        tracePath(ctx, g, env);
        ctx.strokeStyle = pt === 'sport_boxer' ? '#ffffff' : 'rgba(0,0,0,0.28)';
        ctx.lineWidth = pt === 'sport_boxer' ? 1.5 : 1.1;
        ctx.stroke();

        // Scalloped / ruffled top trims
        if (['lace_brief', 'frill_cute', 'lace_boyshort', 'pumpkin_boxer', 'gothic_lace', 'tulle_embroider', 'mesh_lace_brief', 'thong_lace'].includes(pt) && g.stretchT < 0.6) {
          const isFr = pt === 'frill_cute' || pt === 'pumpkin_boxer';
          const midDip = g.yMidTop - (g.yTopL + g.yTopR) * 0.5;
          drawScallopEdge(ctx, g.xL, g.yTopL, g.xR, g.yTopR, midDip, isFr ? 20 : 18, isFr ? 5.6 : 3.6, isFr ? '#ffffff' : (isDarkCol ? col.trim : col.mid), isFr ? 2.0 : 1.35);
          if (pt === 'pumpkin_boxer' || pt === 'lace_boyshort') {
            // Bottom leg ruffle / scalloped lace hem
            const yBotL = clampN(g.yTopL + (pt === 'pumpkin_boxer' ? 96 : 82), 0, H);
            const yBotR = clampN(g.yTopR + (pt === 'pumpkin_boxer' ? 96 : 82), 0, H);
            const rBL = liveRows[Math.round(yBotL)], rBR = liveRows[Math.round(yBotR)];
            drawScallopEdge(ctx, rBL.xL0 - 3, yBotL, g.cx - 4, g.yCrotch - 2, 2, 10, pt === 'pumpkin_boxer' ? -5.0 : -3.2, '#ffffff', pt === 'pumpkin_boxer' ? 2.1 : 1.4);
            drawScallopEdge(ctx, g.cx + 4, g.yCrotch - 2, rBR.xR1 + 3, yBotR, 2, 10, pt === 'pumpkin_boxer' ? -5.0 : -3.2, '#ffffff', pt === 'pumpkin_boxer' ? 2.1 : 1.4);
          }
        }

        // Side ribbon ties (side_tie, thong_sidetie, frill_cute)
        if (['side_tie', 'thong_sidetie', 'frill_cute'].includes(pt) && g.stretchT < 0.5) {
          drawSmallBow(ctx, g.xL + 8, g.yTopL + 6, col.bow, -0.35 + phys.bowSwing * 0.5, 0.82);
          drawSmallBow(ctx, g.xR - 8, g.yTopR + 6, col.bow, 0.35 + phys.bowSwing * 0.5, 0.82);
        }

        // Center bow for bow-equipped styles
        const meta = TYPES.find(t => t.id === pt);
        if (meta && meta.bow) {
          drawSmallBow(ctx, W * 0.5 + g.slidePx * 0.35, g.yMidTop + 3.5, col.bow, phys.bowSwing, pt === 'pumpkin_boxer' ? 1.12 : 0.92);
        }

        ctx.restore();
      }

      return { TYPES, COLORS, getMetrics, tracePath, drawBackBand, drawLayer };
    })();

  const PeekBottomsModule = (() => {
      'use strict';

      const ITEMS = [
        // 运动与休闲短裤 1, 2, 3 (1000015127)
        { id: 'short_dolphin', label: '经典海豚运动短裤', kind: 'shorts', style: 'dolphin', restHemY: 256, light: '#354873', mid: '#233257', dark: '#16203a', inner: '#121a30', trim: '#ffffff', belt: '#1e2b4b' },
        { id: 'short_denim', label: '高腰毛边牛仔短裤', kind: 'shorts', style: 'denim', restHemY: 262, light: '#8eb5d9', mid: '#6f99c4', dark: '#4f76a1', inner: '#3f5f85', trim: '#dbeafe', belt: '#6088b5' },
        { id: 'short_gym', label: '日系学院体操短裤', kind: 'shorts', style: 'gym', restHemY: 254, light: '#3658a6', mid: '#254287', dark: '#172c5e', inner: '#13234a', trim: '#ffffff', belt: '#203a78' },
        // 长裙系列 2, 3 (1000015126)
        { id: 'maxi_goth', label: '哥特萝莉多层长裙', kind: 'goth_maxi', restHemY: 404, light: '#3a3f5c', mid: '#25293d', dark: '#141624', inner: '#0f111c', trim: '#1e2030', lace: '#0d0f18', belt: '#181a28' },
        { id: 'maxi_acad', label: '学院风折褶长裙', kind: 'acad_maxi', restHemY: 408, light: '#7d2031', mid: '#5f1523', dark: '#3e0c16', inner: '#2c080f', trim: '#d4a359', gold: '#eab308', belt: '#561320' },
        // 短裙系列 1, 4 (1000015126)
        { id: 'short_sailor', label: '经典水手百褶裙', kind: 'pleated', restHemY: 256, light: '#334878', mid: '#24355c', dark: '#16223d', inner: '#111a30', trim: '#ffffff', doubleTrim: true, belt: '#1f2e52' },
        { id: 'short_belt_pencil', label: '高腰系带包臀短裙', kind: 'pencil', style: 'belted_cream', restHemY: 274, light: '#f4ede1', mid: '#e5dac7', dark: '#c9bba3', inner: '#b8a88d', trim: '#b8a88d', belt: '#dfd2bc' },
        // 超短裙系列 1, 2 (1000015126)
        { id: 'mini_tennis', label: '活力网球百褶超短裙', kind: 'pleated', restHemY: 218, light: '#ffffff', mid: '#f2f5fa', dark: '#d8dfec', inner: '#cbd5e1', trim: '#1e3a8a', doubleTrim: true, belt: '#f8fafc' },
        { id: 'mini_punk', label: '朋克皮带抽绳超短裙', kind: 'pencil', style: 'punk_leather', restHemY: 222, light: '#3b3c42', mid: '#24252a', dark: '#141518', inner: '#0f1012', trim: '#52525b', belt: '#18181b' },
        // 保留经典预设（兼容原有角色配置）
        { id: 'pencil_dark', label: 'OL深色包臀裙', kind: 'pencil', restHemY: 312, light: '#3b4259', mid: '#282d3f', dark: '#171a26', inner: '#131622', trim: '#64748b', belt: '#1e2333' },
        { id: 'pencil_wine', label: '酒红OL包臀裙', kind: 'pencil', restHemY: 312, light: '#7a243d', mid: '#59182b', dark: '#360c19', inner: '#290812', trim: '#fda4af', belt: '#4a1223' },
        { id: 'jk_white', label: '樱川白百褶裙', kind: 'pleated', restHemY: 246, light: '#fbfaff', mid: '#ece8f6', dark: '#d0c7e4', inner: '#bfb4d6', trim: '#4c1d95', gold: '#eab308', belt: '#eae6f5' },
        { id: 'jk_navy', label: '藏青百褶裙', kind: 'pleated', restHemY: 246, light: '#35497a', mid: '#26365e', dark: '#17223f', inner: '#121a30', trim: '#f8fafc', belt: '#24345a' },
        { id: 'jk_red', label: '酒红百褶裙', kind: 'pleated', restHemY: 248, light: '#9f2b48', mid: '#7f1d38', dark: '#561024', inner: '#420b1b', trim: '#fde68a', belt: '#781b35' },
        { id: 'jk_black', label: '暗夜黑百褶裙', kind: 'pleated', restHemY: 246, light: '#383446', mid: '#262333', dark: '#171521', inner: '#12101a', trim: '#e2e8f0', belt: '#221f2e' },
        { id: 'jk_gyaru', label: '辣妹亮绿腰带裙', kind: 'pleated', restHemY: 238, light: '#4e3152', mid: '#3b223f', dark: '#241228', inner: '#1a0d1e', trim: '#eab308', gyaruBelt: true, belt: '#3b223f' },
        { id: 'none', label: '无下装(无裙)', kind: 'none' },
      ];

      function getCfg(cfg) {
        return ITEMS.find(s => s.id === cfg.skirtId) || ITEMS[0];
      }

      function getEnvelope(y, liftAmt, env) {
        const { H, cfg, liveRows, clampN, lerp } = env;
        const skirtCfg = getCfg(cfg);
        const yc = clampN(Math.round(y), 0, H), r = liveRows[yc], waistY = 56;
        const restHem = skirtCfg.restHemY || 246;
        const t = clampN((y - waistY) / Math.max(1, restHem - waistY), 0, 1.15);
        if (skirtCfg.kind === 'pencil') {
          const hipMaxL = liveRows[176].xL0 - 4.5, hipMaxR = liveRows[176].xR1 + 4.5;
          if (y <= 180) return { xL: r.xL0 - 4.5, xR: r.xR1 + 4.5 };
          const kt = clampN((y - 180) / Math.max(1, restHem - 180), 0, 1);
          const hemRow = liveRows[clampN(Math.round(restHem), 0, H)];
          return {
            xL: Math.min(r.xL0 - 4.2, lerp(hipMaxL, hemRow.xL0 - 5.0, Math.pow(kt, 0.85))),
            xR: Math.max(r.xR1 + 4.2, lerp(hipMaxR, hemRow.xR1 + 5.0, Math.pow(kt, 0.85))),
          };
        }
        if (skirtCfg.kind === 'shorts') {
          const pad = 5.5 + Math.pow(t, 0.85) * 9.5 + liftAmt * 8;
          return { xL: r.xL0 - pad, xR: r.xR1 + pad };
        }
        const maxFlare = (skirtCfg.kind === 'goth_maxi' || skirtCfg.kind === 'acad_maxi') ? 34 : 21;
        const pad = 4.5 + Math.pow(t, 0.82) * maxFlare + liftAmt * 14;
        return { xL: r.xL0 - pad, xR: r.xR1 + pad };
      }

      function getMesh(env) {
        const { H, SKIRT_COLS, cfg, phys, clampN, lerp } = env;
        const skirtCfg = getCfg(cfg);
        const waistY = 56;
        const avgLift = phys.skirtCols.reduce((a, b) => a + b, 0) / SKIRT_COLS;
        const topEnv = getEnvelope(waistY, 0, env);
        const cols = [];
        for (let c = 0; c < SKIRT_COLS; c++) {
          const u = c / (SKIRT_COLS - 1), lift = clampN(phys.skirtCols[c], 0, 1);
          const restY = (skirtCfg.restHemY || 246) + Math.sin(u * Math.PI) * (skirtCfg.kind === 'shorts' ? 4 : 8);
          const liftedY = (waistY + 24) - Math.sin(u * Math.PI) * 26 + Math.sin(u * Math.PI * 7) * 3.5 * lift;
          const hemY = lerp(restY, liftedY, lift);
          const hemEnv = getEnvelope(clampN(hemY, waistY, H), lift, env);
          const fl = Math.sin(lift * Math.PI * 0.72) * (skirtCfg.kind === 'shorts' ? 8 : 14);
          cols.push({
            u, lift,
            topX: lerp(topEnv.xL, topEnv.xR, u),
            topY: waistY + Math.sin(u * Math.PI) * 5.5,
            x: lerp(hemEnv.xL - fl, hemEnv.xR + fl, u),
            y: hemY,
          });
        }
        return { cols, avgLift, waistY };
      }

      function drawShirt(env) {
        const { ctx, liveRows } = env;
        ctx.save();
        const r0 = liveRows[0], r36 = liveRows[36];
        ctx.beginPath();
        ctx.moveTo(r0.xL0 - 13, 0); ctx.lineTo(r0.xR1 + 13, 0);
        ctx.lineTo(r36.xR1 + 6, 34); ctx.quadraticCurveTo(r36.cx, 41, r36.xL0 - 6, 34);
        ctx.closePath();
        const sg = ctx.createLinearGradient(r0.xL0 - 12, 0, r0.xR1 + 12, 0);
        sg.addColorStop(0, '#cfd6e4'); sg.addColorStop(0.22, '#f3f6fa'); sg.addColorStop(0.5, '#ffffff'); sg.addColorStop(0.78, '#f3f6fa'); sg.addColorStop(1, '#cfd6e4');
        ctx.fillStyle = sg; ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.strokeStyle = 'rgba(148,163,184,0.42)';
        ctx.beginPath(); ctx.moveTo(r0.cx - 5.5, 0); ctx.lineTo(r36.cx - 5, 38); ctx.moveTo(r0.cx + 5.5, 0); ctx.lineTo(r36.cx + 5, 38); ctx.stroke();
        ctx.restore();
      }

      function drawShorts(env, skirtCfg, cols, avgLift, waistY) {
        const { ctx, W, H, SKIRT_COLS, liveRows, clampN, lerp } = env;
        const leftC = cols[0], rightC = cols[SKIRT_COLS - 1];
        const midC = cols[Math.floor(SKIRT_COLS * 0.5)];
        const cx = liveRows[waistY].cx;
        const crotchLiftY = lerp(liveRows[0].crotchY + 8, waistY + 26, avgLift);
        const steps = 16;

        const traceShortsOutline = () => {
          ctx.beginPath();
          ctx.moveTo(leftC.topX, leftC.topY);
          for (let c = 1; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].topX, cols[c].topY);
          for (let s = 1; s <= steps; s++) {
            const t = s / steps, yy = lerp(rightC.topY, rightC.y, t);
            const e = getEnvelope(clampN(yy, waistY, H), rightC.lift, env);
            const curveUp = skirtCfg.style === 'dolphin' ? Math.pow(t, 3) * 14 * (1 - avgLift) : 0;
            ctx.lineTo(e.xR + Math.sin(rightC.lift * Math.PI * 0.72) * 8 * t, yy - curveUp);
          }
          // Right leg hem -> center inseam notch -> left leg hem
          const hemYR = rightC.y - (skirtCfg.style === 'dolphin' ? 14 * (1 - avgLift) : 0);
          const hemYL = leftC.y - (skirtCfg.style === 'dolphin' ? 14 * (1 - avgLift) : 0);
          const legBotR = lerp(rightC.y + 8, waistY + 34, rightC.lift);
          const legBotL = lerp(leftC.y + 8, waistY + 34, leftC.lift);
          ctx.quadraticCurveTo(lerp(rightC.x, cx + 6, 0.52), legBotR, cx + 3, crotchLiftY);
          ctx.quadraticCurveTo(cx, crotchLiftY - 6 * (1 - avgLift), cx - 3, crotchLiftY);
          ctx.quadraticCurveTo(lerp(leftC.x, cx - 6, 0.52), legBotL, leftC.x, hemYL);
          for (let s = steps - 1; s >= 0; s--) {
            const t = s / steps, yy = lerp(leftC.topY, leftC.y, t);
            const e = getEnvelope(clampN(yy, waistY, H), leftC.lift, env);
            const curveUp = skirtCfg.style === 'dolphin' ? Math.pow(t, 3) * 14 * (1 - avgLift) : 0;
            ctx.lineTo(e.xL - Math.sin(leftC.lift * Math.PI * 0.72) * 8 * t, yy - curveUp);
          }
          ctx.closePath();
        };

        ctx.save();
        traceShortsOutline();
        const wSpan = getEnvelope(176, avgLift, env);
        const pg = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
        pg.addColorStop(0, skirtCfg.dark); pg.addColorStop(0.20, skirtCfg.mid); pg.addColorStop(0.48, skirtCfg.light);
        pg.addColorStop(0.80, skirtCfg.mid); pg.addColorStop(1, skirtCfg.dark);
        ctx.fillStyle = pg;
        ctx.fill();

        // Details clipped inside shorts
        ctx.save();
        ctx.clip();

        // Center rise seam
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx, waistY + 12); ctx.lineTo(cx, crotchLiftY); ctx.stroke();

        if (skirtCfg.style === 'dolphin') {
          // Curved white athletic piping along outer slits and leg hems
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(leftC.topX + 4, waistY + 12);
          ctx.quadraticCurveTo(leftC.x + 8, lerp(waistY + 12, leftC.y, 0.72), leftC.x + 2, leftC.y - 12 * (1 - avgLift));
          ctx.quadraticCurveTo(lerp(leftC.x, cx, 0.5), lerp(leftC.y + 6, waistY + 32, avgLift), cx - 3, crotchLiftY - 2);
          ctx.moveTo(rightC.topX - 4, waistY + 12);
          ctx.quadraticCurveTo(rightC.x - 8, lerp(waistY + 12, rightC.y, 0.72), rightC.x - 2, rightC.y - 12 * (1 - avgLift));
          ctx.quadraticCurveTo(lerp(rightC.x, cx, 0.5), lerp(rightC.y + 6, waistY + 32, avgLift), cx + 3, crotchLiftY - 2);
          ctx.stroke();
        } else if (skirtCfg.style === 'gym') {
          // Twin white vertical side stripes down both outer legs
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0;
          [5, 11].forEach(off => {
            ctx.beginPath(); ctx.moveTo(leftC.topX + off, waistY + 12); ctx.lineTo(leftC.x + off + 2, leftC.y + 4); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(rightC.topX - off, waistY + 12); ctx.lineTo(rightC.x - off - 2, rightC.y + 4); ctx.stroke();
          });
        } else if (skirtCfg.style === 'denim') {
          // Denim fly stitching, curved front pockets, rivets, and subtle whiskering
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.25; ctx.setLineDash([3, 2]);
          ctx.beginPath(); ctx.moveTo(cx + 9, waistY + 14); ctx.lineTo(cx + 9, waistY + 56 * (1 - avgLift * 0.7)); ctx.quadraticCurveTo(cx + 9, waistY + 66 * (1 - avgLift * 0.7), cx, waistY + 68 * (1 - avgLift * 0.7)); ctx.stroke();
          ctx.setLineDash([]);
          // Front curved pockets
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(leftC.topX + 4, waistY + 50 * (1 - avgLift * 0.7)); ctx.quadraticCurveTo(leftC.topX + 34, waistY + 46 * (1 - avgLift * 0.7), leftC.topX + 44, waistY + 14);
          ctx.moveTo(rightC.topX - 4, waistY + 50 * (1 - avgLift * 0.7)); ctx.quadraticCurveTo(rightC.topX - 34, waistY + 46 * (1 - avgLift * 0.7), rightC.topX - 44, waistY + 14);
          ctx.stroke();
          // Copper rivets & subtle white distressing
          ctx.fillStyle = '#d97706';
          [leftC.topX + 42, rightC.topX - 42].forEach(rx => { ctx.beginPath(); ctx.arc(rx, waistY + 18, 2.1, 0, Math.PI * 2); ctx.fill(); });
          ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            const wy = lerp(waistY + 75, crotchLiftY - 12, i / 3);
            ctx.beginPath(); ctx.moveTo(cx - 58, wy); ctx.lineTo(cx - 26, wy + 3); ctx.moveTo(cx + 26, wy + 3); ctx.lineTo(cx + 58, wy); ctx.stroke();
          }
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(15,23,42,0.32)'; ctx.lineWidth = 1.2; ctx.stroke();

        // Frayed raw hem fringe for denim shorts
        if (skirtCfg.style === 'denim' && avgLift < 0.5) {
          ctx.strokeStyle = 'rgba(226,232,240,0.92)'; ctx.lineWidth = 1.1;
          for (let c = 0; c < SKIRT_COLS; c++) {
            const cl = cols[c];
            if (Math.abs(cl.x - cx) < 6) continue;
            for (let k = -3; k <= 3; k += 3) {
              ctx.beginPath(); ctx.moveTo(cl.x + k, cl.y + 1); ctx.lineTo(cl.x + k + (k * 0.3), cl.y + 6.5); ctx.stroke();
            }
          }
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

        // Soft ambient shadow cast onto legs
        ctx.save(); traceBodySilhouette(ctx); ctx.clip();
        ctx.beginPath(); ctx.moveTo(cols[0].topX - 30, cols[0].topY);
        for (let c = 0; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].x, cols[c].y + 11 + (1 - cols[c].lift) * 5);
        ctx.lineTo(cols[SKIRT_COLS - 1].topX + 30, cols[SKIRT_COLS - 1].topY); ctx.closePath();
        ctx.fillStyle = 'rgba(20,12,34,0.22)'; ctx.filter = 'blur(5.5px)'; ctx.fill();
        ctx.restore();

        // Inner skirt lining when lifted
        if (avgLift > 0.08) {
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
        } else if (skirtCfg.kind === 'pencil') {
          const leftC = cols[0], rightC = cols[SKIRT_COLS - 1], steps = 20;
          ctx.save(); ctx.beginPath();
          ctx.moveTo(leftC.topX, leftC.topY);
          for (let c = 1; c < SKIRT_COLS; c++) ctx.lineTo(cols[c].topX, cols[c].topY);
          for (let s = 1; s <= steps; s++) {
            const t = s / steps, yy = lerp(rightC.topY, rightC.y, t);
            const e = getEnvelope(clampN(yy, waistY, H), rightC.lift, env);
            ctx.lineTo(e.xR + Math.sin(rightC.lift * Math.PI * 0.72) * 14 * t, yy);
          }
          for (let c = SKIRT_COLS - 1; c >= 0; c--) ctx.lineTo(cols[c].x, cols[c].y);
          for (let s = steps - 1; s >= 0; s--) {
            const t = s / steps, yy = lerp(leftC.topY, leftC.y, t);
            const e = getEnvelope(clampN(yy, waistY, H), leftC.lift, env);
            ctx.lineTo(e.xL - Math.sin(leftC.lift * Math.PI * 0.72) * 14 * t, yy);
          }
          ctx.closePath();
          const wSpan = getEnvelope(176, avgLift, env);
          const pg = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
          pg.addColorStop(0, skirtCfg.dark); pg.addColorStop(0.18, skirtCfg.mid); pg.addColorStop(0.46, skirtCfg.light); pg.addColorStop(0.80, skirtCfg.mid); pg.addColorStop(1, skirtCfg.dark);
          ctx.fillStyle = pg; ctx.fill();

          ctx.save(); ctx.clip();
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
          if (skirtCfg.style === 'belted_cream') {
            // Double-breasted tortoiseshell buttons + tailored seam
            ctx.strokeStyle = 'rgba(130,112,92,0.34)'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(cx, waistY + 14); ctx.lineTo(cx, cols[Math.floor(SKIRT_COLS * 0.5)].y); ctx.stroke();
            [0.24, 0.50, 0.76].forEach(frac => {
              const by = lerp(waistY + 18, cols[Math.floor(SKIRT_COLS * 0.5)].y - 16, frac);
              [-24, 24].forEach(dx => {
                ctx.fillStyle = '#785a3c'; ctx.beginPath(); ctx.arc(cx + dx, by, 4.0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#d6c3a5'; ctx.lineWidth = 1.0; ctx.stroke();
              });
            });
          } else if (skirtCfg.style === 'punk_leather') {
            // Faux leather glossy sheen + cargo pocket + silver side chain + mini slit
            const sheen = ctx.createLinearGradient(wSpan.xL, 0, wSpan.xR, 0);
            sheen.addColorStop(0.28, 'rgba(255,255,255,0)'); sheen.addColorStop(0.42, 'rgba(255,255,255,0.16)'); sheen.addColorStop(0.54, 'rgba(255,255,255,0)');
            ctx.fillStyle = sheen; ctx.fillRect(wSpan.xL, waistY, wSpan.xR - wSpan.xL, 220);
            // Left cargo pocket
            const py = lerp(waistY + 46, cols[2].y - 36, 0.45);
            ctx.fillStyle = '#1c1d21'; ctx.strokeStyle = '#52525b'; ctx.lineWidth = 1.1;
            ctx.fillRect(leftC.x + 12, py, 24, 30); ctx.strokeRect(leftC.x + 12, py, 24, 30);
            // Right silver wallet chain
            ctx.strokeStyle = '#d4d4d8'; ctx.lineWidth = 1.7; ctx.setLineDash([3, 2]);
            ctx.beginPath(); ctx.moveTo(cx + 26, waistY + 14); ctx.quadraticCurveTo(rightC.x - 16, waistY + 86 * (1 - avgLift * 0.6), rightC.x - 4, waistY + 58 * (1 - avgLift * 0.6)); ctx.stroke();
            ctx.setLineDash([]);
            // Front right mini slit
            ctx.fillStyle = '#09090b';
            const sy = cols[Math.floor(SKIRT_COLS * 0.72)].y;
            ctx.beginPath(); ctx.moveTo(cx + 30, sy); ctx.lineTo(cx + 36, sy - 26 * (1 - avgLift)); ctx.lineTo(cx + 42, sy); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.restore();
        } else {
          // Pleated / Gothic Maxi / Academic Maxi skirts
          for (let c = 0; c < SKIRT_COLS - 1; c++) {
            const a = cols[c], b = cols[c + 1];
            const samplePt = (uV, vR, lV) => {
              const topY = waistY + Math.sin(uV * Math.PI) * 5.5;
              const hemY = lerp(a.y, b.y, (uV - a.u) / Math.max(0.001, b.u - a.u));
              const yy = lerp(topY, hemY, vR);
              const e = getEnvelope(clampN(yy, waistY, H), lV, env);
              const fl = Math.sin(lV * Math.PI * 0.72) * 14 * vR;
              return { x: lerp(e.xL - fl, e.xR + fl, uV), y: yy };
            };
            const uS = lerp(a.u, b.u, 0.78), lM = (a.lift + b.lift) * 0.5;
            const a1 = samplePt(a.u, 0.36, a.lift), a2 = samplePt(a.u, 0.70, a.lift);
            const s0 = samplePt(uS, 0, lM), s1 = samplePt(uS, 0.36, lM), s2 = samplePt(uS, 0.70, lM), s3 = samplePt(uS, 1, lM);
            const b1 = samplePt(b.u, 0.36, b.lift), b2 = samplePt(b.u, 0.70, b.lift);
            const stOut = 2.2 * (1 - lM * 0.4);

            ctx.beginPath();
            ctx.moveTo(a.topX, a.topY); ctx.lineTo(s0.x, s0.y);
            ctx.bezierCurveTo(s1.x, s1.y, s2.x, s2.y, s3.x, s3.y + stOut);
            ctx.lineTo(a.x, a.y); ctx.bezierCurveTo(a2.x, a2.y, a1.x, a1.y, a.topX, a.topY);
            ctx.closePath();
            const fg = ctx.createLinearGradient(a.x, a.y, s3.x, s3.y);
            fg.addColorStop(0, skirtCfg.mid); fg.addColorStop(0.38, skirtCfg.light); fg.addColorStop(1, skirtCfg.mid);
            ctx.fillStyle = fg; ctx.fill();

            ctx.beginPath();
            ctx.moveTo(s0.x, s0.y); ctx.lineTo(b.topX, b.topY);
            ctx.bezierCurveTo(b1.x, b1.y, b2.x, b2.y, b.x, b.y - stOut * 0.6);
            ctx.lineTo(s3.x, s3.y + stOut); ctx.bezierCurveTo(s2.x, s2.y, s1.x, s1.y, s0.x, s0.y);
            ctx.closePath(); ctx.fillStyle = skirtCfg.dark; ctx.fill();

            ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.bezierCurveTo(s1.x, s1.y, s2.x, s2.y, s3.x, s3.y + stOut); ctx.stroke();
          }

          // Gothic Lolita Maxi tiered lace ruffles & ribbons
          if (skirtCfg.kind === 'goth_maxi') {
            [0.64, 0.84, 0.99].forEach((tierF, ti) => {
              ctx.save();
              ctx.beginPath();
              for (let c = 0; c < SKIRT_COLS; c++) {
                const cl = cols[c];
                const tx = lerp(cl.topX, cl.x, tierF), ty = lerp(cl.topY, cl.y, tierF);
                const wave = Math.sin(c * 2.2) * 3.5;
                if (c === 0) ctx.moveTo(tx, ty + wave); else ctx.lineTo(tx, ty + wave);
              }
              ctx.strokeStyle = ti === 2 ? '#0b0d14' : 'rgba(15,17,28,0.85)';
              ctx.lineWidth = ti === 2 ? 5.5 : 3.5;
              ctx.stroke();
              ctx.strokeStyle = 'rgba(148,163,184,0.30)'; ctx.lineWidth = 1.0; ctx.stroke();
              ctx.restore();
            });
            // Twin side gothic satin ribbons on tier 1
            [3, SKIRT_COLS - 4].forEach(ci => {
              const cl = cols[ci], rx = lerp(cl.topX, cl.x, 0.62), ry = lerp(cl.topY, cl.y, 0.62);
              ctx.fillStyle = '#0f111a'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.ellipse(rx - 6, ry, 6, 3.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.beginPath(); ctx.ellipse(rx + 6, ry, 6, 3.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
          }

          // Academic Maxi double-breasted gold buttons + crest emblem
          if (skirtCfg.kind === 'acad_maxi') {
            const midHemY = cols[Math.floor(SKIRT_COLS * 0.5)].y;
            [0.14, 0.24, 0.34].forEach(frac => {
              const by = lerp(waistY + 14, midHemY, frac);
              [-19, 19].forEach(dx => {
                ctx.fillStyle = '#d4a359'; ctx.beginPath(); ctx.arc(cx + dx, by, 3.2, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 0.8; ctx.stroke();
              });
            });
            if (avgLift < 0.35) {
              const ey = midHemY - 34;
              ctx.strokeStyle = '#d4a359'; ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.arc(cx, ey, 9.5, 0, Math.PI * 2); ctx.stroke();
              ctx.fillStyle = 'rgba(212,163,89,0.28)'; ctx.fill();
            }
          }
        }

        // Hem trims for pleated & maxi skirts
        if (skirtCfg.kind !== 'shorts' && skirtCfg.kind !== 'goth_maxi') {
          const drawTrim = (upPx, col, lw) => {
            ctx.beginPath();
            for (let c = 0; c < SKIRT_COLS; c++) {
              const cl = cols[c], vy = cl.y - upPx * (1 - cl.lift * 0.45);
              if (c === 0) ctx.moveTo(cl.x, vy); else ctx.lineTo(cl.x, vy);
            }
            ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
          };
          drawTrim(5.5, skirtCfg.trim, 2.2);
          if (skirtCfg.gold) drawTrim(10.5, skirtCfg.gold, 1.35);
          if (skirtCfg.doubleTrim) drawTrim(11.5, skirtCfg.trim, 1.8);
        }

        // Waistband / Belt / Corset top
        const rW = liveRows[waistY];
        ctx.save();
        ctx.globalAlpha = clampN(1 - (avgLift - 0.72) * 1.4, 0.35, 1);
        const bandH = skirtCfg.kind === 'goth_maxi' ? 24 : 13.5;
        ctx.beginPath();
        ctx.moveTo(rW.xL0 - 4.5, waistY - 5); ctx.quadraticCurveTo(rW.cx, waistY + 3.5, rW.xR1 + 4.5, waistY - 5);
        ctx.lineTo(rW.xR1 + 5.5, waistY - 5 + bandH); ctx.quadraticCurveTo(rW.cx, waistY + 3.5 + bandH, rW.xL0 - 5.5, waistY - 5 + bandH);
        ctx.closePath();
        ctx.fillStyle = skirtCfg.gyaruBelt ? '#22c55e' : skirtCfg.belt; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.24)'; ctx.lineWidth = 1.05; ctx.stroke();

        if (skirtCfg.gyaruBelt) {
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.6; ctx.strokeRect(rW.cx - 8, waistY - 1, 16, 13);
        } else if (skirtCfg.style === 'dolphin') {
          // Crisp white front drawstring bow
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(rW.cx, waistY + 5); ctx.bezierCurveTo(rW.cx - 10, waistY - 1, rW.cx - 11, waistY + 11, rW.cx - 2, waistY + 8);
          ctx.moveTo(rW.cx, waistY + 5); ctx.bezierCurveTo(rW.cx + 10, waistY - 1, rW.cx + 11, waistY + 11, rW.cx + 2, waistY + 8);
          ctx.moveTo(rW.cx - 1, waistY + 6); ctx.quadraticCurveTo(rW.cx - 5, waistY + 18, rW.cx - 7, waistY + 26);
          ctx.moveTo(rW.cx + 1, waistY + 6); ctx.quadraticCurveTo(rW.cx + 5, waistY + 18, rW.cx + 7, waistY + 26);
          ctx.stroke();
        } else if (skirtCfg.style === 'denim') {
          // Metallic denim button + belt loops
          ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(rW.cx, waistY + 5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = skirtCfg.dark;
          [-34, 34].forEach(dx => ctx.fillRect(rW.cx + dx - 2.5, waistY - 4, 5, 13));
        } else if (skirtCfg.style === 'belted_cream') {
          // Tailored metallic belt buckle
          ctx.strokeStyle = '#8b6f47'; ctx.lineWidth = 2.4;
          ctx.strokeRect(rW.cx - 9, waistY - 1, 18, 12);
          ctx.beginPath(); ctx.moveTo(rW.cx - 2, waistY + 5); ctx.lineTo(rW.cx + 7, waistY + 5); ctx.stroke();
        } else if (skirtCfg.style === 'punk_leather') {
          // Silver grommets + punk buckle
          ctx.strokeStyle = '#d4d4d8'; ctx.lineWidth = 2.2;
          ctx.strokeRect(rW.cx - 9, waistY - 1, 18, 12);
          for (let dx = -44; dx <= 44; dx += 14) {
            if (Math.abs(dx) < 12) continue;
            ctx.beginPath(); ctx.arc(rW.cx + dx, waistY + 4, 2.2, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (skirtCfg.kind === 'goth_maxi') {
          // Corset front criss-cross lacing
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.3;
          for (let k = 0; k < 3; k++) {
            const ly = waistY + 2 + k * 6.5;
            ctx.beginPath(); ctx.moveTo(rW.cx - 10, ly); ctx.lineTo(rW.cx + 10, ly + 5.5); ctx.moveTo(rW.cx + 10, ly); ctx.lineTo(rW.cx - 10, ly + 5.5); ctx.stroke();
          }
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
    '鹦川流衣': { bodyType: 'curvy', skinTone: 'porcelain', hasMole: true, defaultPanty: '魅夜纯黑半透花卉蕾丝低腰三角胖次（无蝴蝶结）' },
    '西园寺爱丽莎': { bodyType: 'curvy', skinTone: 'cream', hasMole: false, defaultPanty: '樱花粉荷叶花边胖次（配小蝴蝶结）' },
    '爱丽莎': { bodyType: 'curvy', skinTone: 'cream', hasMole: false, defaultPanty: '樱花粉荷叶花边胖次（配小蝴蝶结）' },
    '丰乡沙流': { bodyType: 'normal', skinTone: 'warm', hasMole: false, defaultPanty: '艳桃粉细双带金环高叉胖次（无蝴蝶结）' },
    '犬冢夏美': { bodyType: 'normal', skinTone: 'sport_coffee', hasMole: false, defaultPanty: '蓝白横条纹纯棉罗纹运动平角胖次（无蝴蝶结）' },
    '夏美': { bodyType: 'normal', skinTone: 'sport_coffee', hasMole: false, defaultPanty: '蓝白横条纹纯棉罗纹运动平角胖次（无蝴蝶结）' },
    '静内萤火': { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '柠檬鹅黄无痕冰丝包臀低腰胖次（无蝴蝶结）' },
    '日高舞夜': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白真丝缎面低腰胖次（配细丝带蝴蝶结）' },
    '富川紫云': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '丁香浅紫侧腰系带低腰胖次（无蝴蝶结）' },
    '田浦汐见': { bodyType: 'normal', skinTone: 'cream', hasMole: false, defaultPanty: '蜜桃奶杏无痕冰丝包臀低腰胖次（无蝴蝶结）' },
    '小麻吕': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '蜜桃奶杏波点荷叶花边胖次（配小蝴蝶结）' },
    '陆奥小麻吕': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '蜜桃奶杏波点荷叶花边胖次（配小蝴蝶结）' },
    '六花': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质小蕾丝边胖次' },
    '小鸟游六花': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质小蕾丝边胖次' },
    '蕾姆': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '浅水蓝纯棉荷叶边胖次（配白色小蝴蝶结）' },
    '拉姆': { bodyType: 'petite', skinTone: 'porcelain', hasMole: false, defaultPanty: '淡桃粉真丝蕾丝边低腰胖次（配粉色细丝带）' },
    '古见': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（配细丝带小蝴蝶结）' },
    '古见硝子': { bodyType: 'normal', skinTone: 'porcelain', hasMole: false, defaultPanty: '纯白棉质简约低腰胖次（配细丝带小蝴蝶结）' },
    '宇崎': { bodyType: 'curvy', skinTone: 'fair', hasMole: false, defaultPanty: '天蓝色棉质运动低腰胖次（无蝴蝶结）' },
    '宇崎花': { bodyType: 'curvy', skinTone: 'fair', hasMole: false, defaultPanty: '天蓝色棉质运动低腰胖次（无蝴蝶结）' },
  };

  function getCharPhysicalTraits(name) {
    const p = PK_CHAR_PROFILES[name];
    if (p) return p;
    return { bodyType: 'normal', skinTone: 'fair', hasMole: false, defaultPanty: '纯白无痕冰丝包臀低腰胖次（无蝴蝶结）' };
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
    else if (/系带|绑带/.test(p)) pantyType = 'side_tie';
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
    });

    const pose = state.peekPose[charName] || (state.peekPose[charName] = {});
    if (bottomId) {
      state.peekKeepLifted = false;
      pose.skirtPinned = false;
    } else {
      state.peekKeepLifted = true;
      pose.skirtPinned = true;
    }
    if (stockingId) { pose.hoseTargetL = 0; pose.hoseTargetR = 0; }
    if (pantyTypeId || pantyColorId) { pose.pantyTargetL = 0; pose.pantyTargetR = 0; }
    state.peekSyncNotice = '✓ 已植入换装暗示并同步更新角色变量';
    render();
  }

  function playPeekTone(kind) {
    try {
      const AC = (ctx.uiWin && (ctx.uiWin.AudioContext || ctx.uiWin.webkitAudioContext)) || window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx.peekAudioCtx) ctx.peekAudioCtx = new AC();
      if (ctx.peekAudioCtx.state === 'suspended') ctx.peekAudioCtx.resume().catch(() => {});
      const now = ctx.peekAudioCtx.currentTime;
      if (kind === 'silk' || kind === 'skirt') {
        const dur = kind === 'silk' ? 0.045 : 0.065;
        const len = Math.floor(ctx.peekAudioCtx.sampleRate * dur);
        const buf = ctx.peekAudioCtx.createBuffer(1, len, ctx.peekAudioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
        const src = ctx.peekAudioCtx.createBufferSource(); src.buffer = buf;
        const bp = ctx.peekAudioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'silk' ? 2850 : 1500;
        const g = ctx.peekAudioCtx.createGain();
        g.gain.setValueAtTime(kind === 'silk' ? 0.02 : 0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(bp).connect(g).connect(ctx.peekAudioCtx.destination);
        src.start(now);
      } else if (kind === 'snap') {
        const osc = ctx.peekAudioCtx.createOscillator(); const g = ctx.peekAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.09);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g).connect(ctx.peekAudioCtx.destination);
        osc.start(now); osc.stop(now + 0.12);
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

    const effectivePantyText = isExposedInMvu ? underwearRaw : traits.defaultPanty;
    const leg = parseLegwear(clothesRaw, effectivePantyText);
    const pt = parsePantyFromText(effectivePantyText);
    const curBottom = parseSkirtFromClothes(clothesRaw);
    const bodyLabel = traits.bodyType === 'curvy' ? '丰腴' : ((traits.bodyType === 'petite' || traits.bodyType === 'slender') ? '娇小' : '正常');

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
            ${avaUrl ? `<img class="wx-avatar-img" src="${esc(avaUrl)}" alt="${esc(cn)}" onerror="this.style.display='none';this.parentElement.textContent='${esc(cn[0] || '角')}';">` : esc(cn[0] || '角')}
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
                 data-clothes="${esc(clothesRaw)}"
                 data-panty="${esc(effectivePantyText)}">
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
          </div>

          ${wardrobeHtml}
        </div>
      </div>`;
  }

  function bindGarmentMiniGame() {
    if (_bridge.peekAnimRaf) { cancelAnimationFrame(_bridge.peekAnimRaf); _bridge.peekAnimRaf = 0; }
    const stage = $id('st-peek-stage');
    const canvas = $id('st-peek-canvas');
    if (!stage || !canvas) return;

    // 顶部角色条支持 PC 滚轮横向滚动、鼠标按住拖拽滑动、以及左右箭头点击翻页
    const charStrip = $id('st-pk-char-strip');
    if (charStrip) {
      charStrip.addEventListener('wheel', ev => {
        if (Math.abs(ev.deltaY) >= Math.abs(ev.deltaX) && ev.deltaY !== 0) {
          ev.preventDefault();
          charStrip.scrollLeft += ev.deltaY;
        }
      }, { passive: false });

      let stripDown = false, stripStartX = 0, stripStartScroll = 0, stripDragged = false;
      const onStripMove = ev => {
        if (!stripDown) return;
        const dx = ev.clientX - stripStartX;
        if (Math.abs(dx) > 4) stripDragged = true;
        charStrip.scrollLeft = stripStartScroll - dx;
      };
      const onStripUp = () => {
        if (!stripDown) return;
        stripDown = false;
        charStrip.classList.remove('dragging');
        if (_bridge.uiWin) {
          _bridge.uiWin.removeEventListener('mousemove', onStripMove);
          _bridge.uiWin.removeEventListener('mouseup', onStripUp);
        }
        if (stripDragged) setTimeout(() => { stripDragged = false; }, 0);
      };
      charStrip.addEventListener('mousedown', ev => {
        if (ev.button !== 0) return;
        stripDown = true;
        stripDragged = false;
        stripStartX = ev.clientX;
        stripStartScroll = charStrip.scrollLeft;
        charStrip.classList.add('dragging');
        if (_bridge.uiWin) {
          _bridge.uiWin.addEventListener('mousemove', onStripMove);
          _bridge.uiWin.addEventListener('mouseup', onStripUp);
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

    function makeLacePattern(strokeCol, fillCol) {
      const t = _bridge.uiDoc.createElement('canvas');
      t.width = 22; t.height = 22;
      const lc = t.getContext('2d');
      lc.strokeStyle = strokeCol; lc.lineWidth = 0.85;
      lc.beginPath(); lc.moveTo(0, 11); lc.lineTo(11, 0); lc.lineTo(22, 11); lc.lineTo(11, 22); lc.closePath(); lc.stroke();
      lc.fillStyle = fillCol;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        lc.beginPath(); lc.arc(11 + Math.cos(a) * 3.4, 11 + Math.sin(a) * 3.4, 2.0, 0, Math.PI * 2); lc.fill();
      }
      return ctx.createPattern(t, 'repeat');
    }
    const patLaceDark = makeLacePattern('rgba(255,255,255,0.28)', 'rgba(255,255,255,0.24)');
    const patLaceLight = makeLacePattern('rgba(162,140,175,0.38)', 'rgba(190,164,198,0.34)');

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
    };

    const SKIRT_COLS = 17;
    const savedPose = (state.peekPose && state.peekPose[charName]) || {};
    const initOpen = skirtCfg.kind === 'none' || (canLift && (savedPose.skirtPinned !== undefined ? !!savedPose.skirtPinned : (pantyParsed.stripped || state.peekKeepLifted)));
    const initPantyL = canStrip ? (typeof savedPose.pantyTargetL === 'number' ? savedPose.pantyTargetL : (pantyParsed.stripped ? 0.80 : 0)) : 0;
    const initPantyR = canStrip ? (typeof savedPose.pantyTargetR === 'number' ? savedPose.pantyTargetR : (pantyParsed.stripped ? 0.80 : 0)) : 0;
    const initHoseL = (cfg.stocking !== 'bare' && canHose && typeof savedPose.hoseTargetL === 'number') ? savedPose.hoseTargetL : legParsed.dropL;
    const initHoseR = (cfg.stocking !== 'bare' && canHose && typeof savedPose.hoseTargetR === 'number') ? savedPose.hoseTargetR : legParsed.dropR;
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

      if (y >= 44 && y <= bp.crotchY + 4) {
        const dx = x - cx;
        const nY = bp.navelY;
        const alba = Math.exp(-(dx * dx) / 34) * smoothstep(nY - 36, nY - 20, y) * (1 - smoothstep(nY - 6, nY + 4, y));
        nx += (dx / 6) * alba * 0.14;
        const bx = dx / (bp.isPetite ? 39 : 44), by = (y - (nY + 38)) / 32, bd = Math.exp(-(bx * bx + by * by));
        nx += bx * bd * 0.18; ny += by * bd * 0.22;
        const hx = (Math.abs(dx) - (bp.isPetite ? 42 : 48)) / 16, hy = (y - (nY + 32)) / 25, hl = Math.exp(-(hx * hx + hy * hy));
        nx -= Math.sign(dx) * hl * 0.14; ny += hy * hl * 0.10;
        // Sculpted soft rounded mons cushion dome (creates natural plump 3D roundness under light)
        const mW = bp.isPetite ? 19 : 21.5, mH = bp.isPetite ? 16.5 : 18.5;
        const mx = dx / mW, my = (y - (bp.crotchY - 21)) / mH, md = Math.exp(-(mx * mx + my * my));
        nx += mx * md * 0.28; ny += my * md * 0.32;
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

          // Inner thigh soft ambient occlusion
          if (y > cY - 9) {
            const dGap = Math.abs(x - cx) - row.gapHalf;
            if (dGap < 18) ao -= (1 - clampN(dGap / 18, 0, 1)) * 0.18;
          }
          // Delicate inguinal V-crease (groin line) & subtle lower belly shadow framing the soft cushion
          if (y > cY - 86 && y < cY + 1) {
            const dx = x - cx, adx = Math.abs(dx);
            const vTop = cY - 84;
            const vTarget = lerp(bp.isPetite ? 47 : 55, 11.0, clampN((y - vTop) / 78, 0, 1));
            const vCrease = Math.exp(-Math.pow((adx - vTarget) / 8.2, 2)) * smoothstep(vTop, vTop + 18, y) * (1 - smoothstep(cY - 10, cY + 1, y));
            const bellyAO = Math.exp(-(dx * dx) / 1350 - Math.pow((y - (cY - 62)) / 14, 2));
            ao -= vCrease * 0.155 + bellyAO * 0.065;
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

          // Soft hip & belly warmth
          if (y > nY - 18 && y < cY - 14) {
            const w = Math.exp(-Math.pow((Math.abs(x - cx) - (bp.isPetite ? 56 : 64)) / 26, 2) - Math.pow((y - (cY - 76)) / 42, 2)) * blushAmt * 0.45
              + Math.exp(-Math.pow((x - cx) / 38, 2) - Math.pow((y - (nY + 46)) / 28, 2)) * blushAmt * 0.24;
            r = lerp(r, pal.mucosal[0] + 15, w); g = lerp(g, pal.mucosal[1] + 20, w * 0.78); b = lerp(b, pal.mucosal[2] + 20, w * 0.78);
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

          // Enriched silky-smooth warm-skin lower-pelvic cushion contour (strictly on innermost skinCache layer)
          if (y >= cY - 38 && y <= cY + 4 && Math.abs(x - cx) < 28) {
            const dx = x - cx, adx = Math.abs(dx), dyC = y - cY;
            const vGlow = Math.exp(-(dx * dx) / 250 - Math.pow((dyC + 10) / 16, 2)) * 0.14;
            r = lerp(r, pal.shade[0] + 18, vGlow);
            g = lerp(g, pal.shade[1] + 12, vGlow);
            b = lerp(b, pal.shade[2] + 14, vGlow);

            // Richer soft twin cushion highlights + gentle upper dome sheen
            const puffHi = Math.exp(-Math.pow((adx - 6.4) / 5.2, 2) - Math.pow((dyC + 13.0) / 8.2, 2)) * 0.25;
            const topDome = Math.exp(-(dx * dx) / 180 - Math.pow((dyC + 24.0) / 7.5, 2)) * 0.12;
            const hiAmt = clampN(puffHi + topDome, 0, 0.34);
            r = lerp(r, pal.lit[0], hiAmt); g = lerp(g, pal.lit[1], hiAmt); b = lerp(b, pal.lit[2], hiAmt);

            if (dyC >= -23) {
              const tC = clampN((dyC + 23) / 27, 0, 1);
              const arch = Math.sin(tC * Math.PI);
              const moundHalf = lerp(13.6, 6.6, Math.pow(tC, 0.72));
              const sideAO = Math.exp(-Math.pow((adx - moundHalf) / 3.6, 2)) * smoothstep(-23, -12, dyC) * 0.26;
              r = lerp(r, pal.shade[0] * 0.96, sideAO); g = lerp(g, pal.shade[1] * 0.93, sideAO); b = lerp(b, pal.shade[2] * 0.94, sideAO);

              if (dyC >= -15.5) {
                const midFade = smoothstep(-15.5, -5.5, dyC);
                const softVal = Math.exp(-Math.pow(adx / 4.0, 2)) * midFade * 0.34;
                r = lerp(r, pal.shade[0] * 0.90, softVal);
                g = lerp(g, pal.shade[1] * 0.86, softVal);
                b = lerp(b, pal.shade[2] * 0.88, softVal);

                const fineCrease = Math.exp(-Math.pow(adx / 1.55, 2)) * smoothstep(-13.5, -4.0, dyC) * 0.42;
                r = lerp(r, pal.deep[0] * 0.82, fineCrease);
                g = lerp(g, pal.deep[1] * 0.77, fineCrease);
                b = lerp(b, pal.deep[2] * 0.79, fineCrease);

                if (isWet && dyC > -10 && dyC < 0) {
                  const wl = Math.exp(-Math.pow((dx + 1.4) / 1.2, 2)) * arch * 0.24;
                  r = lerp(r, pal.lit[0], wl); g = lerp(g, pal.lit[1], wl); b = lerp(b, pal.lit[2], wl);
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

      const stId = cfg.stocking, isFish = stId === 'fishnet_black', gloss = cfg.gloss / 100;
      let fr = 20, fg = 16, fb = 26, sr = 255, sg = 240, sb = 232;
      if (stId === 'oiled_black') { fr = 16; fg = 11; fb = 16; sr = 255; sg = 224; sb = 198; }
      else if (stId === 'white_tights' || stId === 'thigh_white') { fr = 246; fg = 243; fb = 252; sr = 255; sg = 255; sb = 255; }
      else if (stId === 'skin_tights' || stId === 'oiled_skin') { fr = 202; fg = 144; fb = 114; sr = 255; sg = 238; sb = 220; }
      else if (stId === 'brown_tights') { fr = 74; fg = 42; fb = 32; sr = 255; sg = 226; sb = 206; }
      else if (stId === 'thigh_purple_gold') { fr = 48; fg = 23; fb = 54; }
      else if (stId === 'thigh_sport') { fr = 22; fg = 28; fb = 45; }

      const effD = stId === 'oiled_black' ? Math.max(cfg.denier, 16) : cfg.denier;
      const tau = 0.11 + Math.pow(effD / 64, 1.05) * 1.48;
      const bImg = hoseBaseCtx.createImageData(SW, SH), b32 = new Uint32Array(bImg.data.buffer);
      const sImg = hoseSpecCtx.createImageData(SW, SH), s32 = new Uint32Array(sImg.data.buffer);
      const BLEED = 16;

      for (let sy = Math.floor(70 * SS); sy < SH; sy++) {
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
            const P = 11.5, uw = x + nx * 3.2;
            const d1 = Math.abs(((uw + y) % P + P) % P - P * 0.5);
            const d2 = Math.abs(((uw - y) % P + P) % P - P * 0.5);
            const ab = (clampN((1.25 - Math.min(d1, d2) / (0.82 + (1 - nz) * 0.62)) * 0.86, 0, 0.94) * 255) | 0;
            if (ab > 0) b32[idx] = (ab << 24) | (24 << 16) | (13 << 8) | 18;
            continue;
          }

          const stThin = Math.exp(-Math.pow((y - 394) / 16, 2)) * 0.18 + Math.exp(-Math.pow((y - 280) / 50, 2)) * 0.12;
          const grDeep = Math.exp(-Math.pow((x - cx) / 24, 2) - Math.pow((y - 216) / 22, 2)) * 0.35;
          const T = Math.exp(-Math.max(0.04, tau * (1 - stThin) + grDeep) / Math.pow(nz, 0.96));
          const alpha = clampN(1 - T, 0, 0.985);
          const wv = (((sx * 3 + sy * 5) & 3) - 1.5) * 3;
          b32[idx] = (((alpha * 255) | 0) << 24) | (clampN(fb + wv, 0, 255) << 16) | (clampN(fg + wv, 0, 255) << 8) | clampN(fr + wv, 0, 255);

          if (gloss > 0.05) {
            let si = 0;
            if (y > 228 && y < 394) {
              const env = smoothstep(228, 258, y) * (1 - smoothstep(366, 394, y));
              const isL = x <= cx;
              const lMid = isL ? (row.xL0 + row.xL1) * 0.5 : (row.xR0 + row.xR1) * 0.5;
              const lHalf = Math.max(8, (isL ? (row.xL1 - row.xL0) : (row.xR1 - row.xR0)) * 0.5);
              const du = Math.abs((x - lMid) / lHalf - (isL ? -0.14 : 0.10));
              const shim = 0.88 + 0.12 * Math.sin(sy * 0.65 + sx * 0.35);
              si += (Math.exp(-(du * du) / 0.14) * 0.22 + Math.exp(-(du * du) / 0.016) * 0.36 * shim) * env * gloss;
            }
            if (y > 400) {
              const env = smoothstep(400, 418, y), isL = x <= cx;
              const lMid = isL ? (row.xL0 + row.xL1) * 0.5 : (row.xR0 + row.xR1) * 0.5;
              const lHalf = Math.max(8, (isL ? (row.xL1 - row.xL0) : (row.xR1 - row.xR0)) * 0.5);
              const du = Math.abs((x - lMid) / lHalf - (isL ? -0.10 : 0.08));
              si += (Math.exp(-(du * du) / 0.11) * 0.18 + Math.exp(-(du * du) / 0.015) * 0.28) * env * gloss;
            }
            if (y > 105 && y < 210) {
              const dH = (Math.abs(x - cx) - 58) / 22;
              si += Math.exp(-(dH * dH)) * Math.sin(clampN((y - 105) / 105, 0, 1) * Math.PI) * 0.24 * gloss;
            }
            if (y > 235 && gloss > 0.45) {
              const rd = Math.abs(Math.abs(nx) - 0.80);
              if (rd < 0.11) si += (1 - rd / 0.11) * (gloss - 0.4) * 0.18 * smoothstep(235, 265, y);
            }
            const sa = clampN(si, 0, 0.64);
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
      c.bezierCurveTo(cx - 8, cY + 1.5, cx - 2.2, cY + 3.0, cx, cY - 0.2);
      c.bezierCurveTo(cx + 2.2, cY + 3.0, cx + 8, cY + 1.5, liveRows[cY1].xR0, cY1);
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


    function getWardrobeEnv() {
      return {
        ctx, W, H, SKIRT_COLS, cfg, phys, liveRows,
        getBodyParams, traceBodySilhouette, traceOuterEnvelope,
        patLaceDark, patLaceLight, clampN, lerp, smoothstep,
      };
    }

    function getPantyMetrics() {
      return PeekPantiesModule.getMetrics(getWardrobeEnv());
    }

    function drawPantiesLayer() {
      PeekPantiesModule.drawLayer(getWardrobeEnv());
    }

    function drawStockingsLayer() {
      if (cfg.stocking === 'bare') return;
      const stTop = getStTop();
      if (stTop.offL && stTop.offR) return;
      const ph = isPH(), th = isTH(), stId = cfg.stocking, pullLen = Math.hypot(phys.pinchDX, phys.pinchDY);

      ctx.save();
      // Exact body silhouette clip: guarantees pantyhose NEVER overflows or leaves hip triangles
      traceBodySilhouette(ctx);
      ctx.clip();

      ctx.beginPath();
      if (ph) {
        const rL = liveRows[clampN(Math.round(stTop.yL), 0, H)], rR = liveRows[clampN(Math.round(stTop.yR), 0, H)];
        ctx.moveTo(0, stTop.yL);
        ctx.lineTo(rL.xL0 - 16, stTop.yL);
        ctx.quadraticCurveTo(W * 0.5, (stTop.yL + stTop.yR) * 0.5 + 11, rR.xR1 + 16, stTop.yR);
        ctx.lineTo(W, stTop.yR);
        ctx.lineTo(W, H + 10);
        ctx.lineTo(0, H + 10);
        ctx.closePath();
      } else {
        if (!stTop.offL) {
          const r = liveRows[clampN(Math.round(stTop.yL), 0, H)], clipX = lerp(r.xL0, r.xL1, 0.44);
          const pullY = (stId === 'garter_black' && phys.hoseDropL < 0.08) ? -5.5 : 0;
          ctx.moveTo(0, stTop.yL);
          ctx.lineTo(r.xL0 - 10, stTop.yL);
          if (pullY < 0) {
            ctx.quadraticCurveTo((r.xL0 + clipX) * 0.5, stTop.yL + 6, clipX, stTop.yL + 5 + pullY);
            ctx.quadraticCurveTo((clipX + r.xL1) * 0.5, stTop.yL + 6, r.xL1 + 8, stTop.yL + 1);
          } else {
            ctx.quadraticCurveTo((r.xL0 + r.xL1) * 0.5, stTop.yL + 9, r.xL1 + 8, stTop.yL + 1);
          }
          ctx.lineTo(r.cx, stTop.yL + 1);
          ctx.lineTo(r.cx, H + 10);
          ctx.lineTo(0, H + 10);
          ctx.closePath();
        }
        if (!stTop.offR) {
          const r = liveRows[clampN(Math.round(stTop.yR), 0, H)], clipX = lerp(r.xR0, r.xR1, 0.56);
          const pullY = (stId === 'garter_black' && phys.hoseDropR < 0.08) ? -5.5 : 0;
          ctx.moveTo(r.cx, stTop.yR + 1);
          ctx.lineTo(r.xR0 - 8, stTop.yR + 1);
          if (pullY < 0) {
            ctx.quadraticCurveTo((r.xR0 + clipX) * 0.5, stTop.yR + 6, clipX, stTop.yR + 5 + pullY);
            ctx.quadraticCurveTo((clipX + r.xR1) * 0.5, stTop.yR + 6, r.xR1 + 10, stTop.yR);
          } else {
            ctx.quadraticCurveTo((r.xR0 + r.xR1) * 0.5, stTop.yR + 9, r.xR1 + 10, stTop.yR);
          }
          ctx.lineTo(W, stTop.yR);
          ctx.lineTo(W, H + 10);
          ctx.lineTo(r.cx, H + 10);
          ctx.closePath();
        }
      }
      ctx.clip();

      ctx.drawImage(hoseBaseCache, 0, 0, W, H);
      if (cfg.gloss > 5 && stId !== 'fishnet_black') {
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.drawImage(hoseSpecCache, 0, 0, W, H); ctx.restore();
      }

      const bandCol = (stId === 'white_tights' || stId === 'thigh_white') ? 'rgba(248,245,253,0.92)'
        : (stId.includes('skin') ? 'rgba(192,136,108,0.78)' : (stId === 'brown_tights' ? 'rgba(66,36,28,0.88)' : (stId === 'thigh_purple_gold' ? 'rgba(44,20,50,0.92)' : 'rgba(20,16,28,0.88)')));

      if (ph) {
        const rL = liveRows[clampN(Math.round(stTop.yL), 0, H)], rR = liveRows[clampN(Math.round(stTop.yR), 0, H)];
        const ym = (stTop.yL + stTop.yR) * 0.5 + 11;
        ctx.beginPath();
        ctx.moveTo(rL.xL0 - 16, stTop.yL); ctx.quadraticCurveTo(W * 0.5, ym, rR.xR1 + 16, stTop.yR);
        ctx.lineTo(rR.xR1 + 16, stTop.yR + 10); ctx.quadraticCurveTo(W * 0.5, ym + 10, rL.xL0 - 16, stTop.yL + 10);
        ctx.closePath(); ctx.fillStyle = bandCol; ctx.fill();
        if ((phys.hoseDropL + phys.hoseDropR) * 0.5 > 0.08) {
          ctx.strokeStyle = stId === 'white_tights' ? 'rgba(180,170,205,0.45)' : 'rgba(10,7,16,0.42)';
          for (let k = 1; k <= 3; k++) {
            ctx.lineWidth = 3.2 - k * 0.6;
            ctx.beginPath(); ctx.moveTo(rL.xL0 - 10, stTop.yL + 8 + k * 7); ctx.quadraticCurveTo(W * 0.5, ym + 8 + k * 7, rR.xR1 + 10, stTop.yR + 8 + k * 7); ctx.stroke();
          }
        }
        const seamEnd = liveRows[0].crotchY - 2;
        if (ym < seamEnd - 12 && stId !== 'fishnet_black') {
          ctx.strokeStyle = stId === 'white_tights' ? 'rgba(185,175,208,0.42)' : 'rgba(14,10,22,0.34)';
          ctx.lineWidth = 1.05;
          ctx.beginPath(); ctx.moveTo(liveRows[150].cx, ym + 10); ctx.lineTo(liveRows[seamEnd].cx, seamEnd); ctx.stroke();
        }
      } else if (th) {
        const drawCuff = isR => {
          if (isR ? stTop.offR : stTop.offL) return;
          const cy = isR ? stTop.yR : stTop.yL, r = liveRows[clampN(Math.round(cy), 0, H)];
          const x0 = (isR ? r.xR0 : r.xL0) - 4, x1 = (isR ? r.xR1 : r.xL1) + 4, xm = (x0 + x1) * 0.5;
          const isWideLace = stId === 'garter_black' || stId === 'thigh_white';
          const bandH = isWideLace ? 22 : 18;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(x0, cy); ctx.quadraticCurveTo(xm, cy + 9, x1, cy);
          ctx.lineTo(x1, cy + bandH); ctx.quadraticCurveTo(xm, cy + bandH + 9, x0, cy + bandH);
          ctx.closePath();

          if (isWideLace) {
            const isWhiteLace = stId === 'thigh_white';
            ctx.fillStyle = isWhiteLace ? 'rgba(252, 248, 255, 0.84)' : 'rgba(22, 17, 30, 0.82)';
            ctx.fill();
            ctx.save();
            ctx.clip();
            ctx.fillStyle = isWhiteLace ? patLaceLight : patLaceDark;
            ctx.globalAlpha = 0.80;
            ctx.fillRect(x0, cy - 4, x1 - x0, bandH + 16);
            ctx.globalAlpha = 1;
            const lg = ctx.createLinearGradient(x0, 0, x1, 0);
            lg.addColorStop(0, 'rgba(0,0,0,0.32)');
            lg.addColorStop(0.5, isWhiteLace ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.18)');
            lg.addColorStop(1, 'rgba(0,0,0,0.32)');
            ctx.fillStyle = lg;
            ctx.fillRect(x0, cy - 4, x1 - x0, bandH + 16);
            ctx.restore();

            ctx.strokeStyle = isWhiteLace ? '#e5ddf2' : 'rgba(210, 198, 228, 0.38)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let i = 0; i < 9; i++) {
              const t0 = i / 9, t1 = (i + 1) / 9, tm = (t0 + t1) * 0.5;
              if (i === 0) ctx.moveTo(lerp(x0, x1, t0), cy + Math.sin(t0 * Math.PI) * 9);
              ctx.quadraticCurveTo(lerp(x0, x1, tm), cy + Math.sin(tm * Math.PI) * 9 - 3.4, lerp(x0, x1, t1), cy + Math.sin(t1 * Math.PI) * 9);
            }
            ctx.stroke();
          } else {
            ctx.fillStyle = bandCol; ctx.fill();
            if (stId === 'thigh_purple_gold') {
              ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x0, cy + 5.5); ctx.quadraticCurveTo(xm, cy + 14.5, x1, cy + 5.5); ctx.stroke();
              ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x0, cy + 11); ctx.quadraticCurveTo(xm, cy + 20, x1, cy + 11); ctx.stroke();
            } else if (stId === 'thigh_sport') {
              ctx.strokeStyle = '#ffffff';
              [5.5, 11, 15.5].forEach((dy, i) => {
                ctx.lineWidth = i === 0 ? 2.8 : 1.6;
                ctx.beginPath(); ctx.moveTo(x0, cy + dy); ctx.quadraticCurveTo(xm, cy + dy + 9, x1, cy + dy); ctx.stroke();
              });
            }
          }
          ctx.restore();
        };
        drawCuff(false); drawCuff(true);
      }

      if (pullLen > 2) {
        // On-leg sheer stretch + single-leg clipped soft gather folds (NEVER clips across thigh gap onto other leg)
        const ax = phys.pinchAnchorX, ay = phys.pinchAnchorY;
        const rA = liveRows[clampN(Math.round(ay), 0, H)];
        const isR = phys.pinchSide ? phys.pinchSide === 'R' : (ax >= rA.cx);
        const legTopY = isR ? stTop.yR : stTop.yL;
        const gy = clampN(ay + phys.pinchDY, legTopY + 5, H - 5);
        const rG = liveRows[clampN(Math.round(gy), 0, H)];
        const legL = isR ? rG.xR0 : rG.xL0;
        const legR = isR ? rG.xR1 : rG.xL1;
        const legW = Math.max(18, legR - legL);
        const gx = clampN(ax + phys.pinchDX, legL + 3.5, legR - 3.5);
        const aClampedX = clampN(ax, (isR ? rA.xR0 : rA.xL0) + 3, (isR ? rA.xR1 : rA.xL1) - 3);

        const isW = stId === 'white_tights' || stId === 'thigh_white';
        const isSkin = stId.includes('skin');
        const isBrown = stId === 'brown_tights';
        const rad = clampN(18 + pullLen * 0.56, 18, Math.min(44, legW * 0.85));

        // Strictly clip to the single pinched leg half-plane (on top of traceBodySilhouette + stocking clip)
        ctx.save();
        ctx.beginPath();
        if (isR) ctx.rect(rA.cx + 0.5, 0, W - rA.cx, H);
        else ctx.rect(0, 0, rA.cx - 0.5, H);
        ctx.clip();

        // 1. Stretched sheer brightening behind the pulled area
        const pg = ctx.createRadialGradient(lerp(aClampedX, gx, 0.45), lerp(ay, gy, 0.45), 2, aClampedX, ay, rad);
        const pa = clampN(pullLen / 42, 0, isW ? 0.22 : 0.32);
        pg.addColorStop(0, isW ? 'rgba(255,254,255,' + pa.toFixed(3) + ')' : 'rgba(255,240,232,' + pa.toFixed(3) + ')');
        pg.addColorStop(0.55, isW ? 'rgba(250,247,255,' + (pa * 0.34).toFixed(3) + ')' : 'rgba(255,234,225,' + (pa * 0.32).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(255,240,235,0)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(aClampedX, ay, rad, 0, Math.PI * 2); ctx.fill();

        // 2. Soft blurred fabric gather folds strictly anchored inside the pinched leg's width
        const gdx = gx - aClampedX, gdy = gy - ay;
        const gLen = Math.hypot(gdx, gdy);
        const dirLen = gLen > 1.5 ? gLen : pullLen;
        const ux = (gLen > 1.5 ? gdx : phys.pinchDX) / dirLen;
        const uy = (gLen > 1.5 ? gdy : phys.pinchDY) / dirLen;
        const px = -uy, py = ux;
        const foldAlpha = clampN((pullLen - 2.5) / 26, 0, 1);
        const foldDark = isW ? 'rgba(162,154,186,' : (isSkin ? 'rgba(154,104,80,' : (isBrown ? 'rgba(42,20,14,' : 'rgba(10,7,18,'));
        const foldLite = isW ? 'rgba(255,255,255,' : (isSkin ? 'rgba(255,242,232,' : 'rgba(230,224,244,');
        const maxSpan = Math.min(20, legW * 0.36);

        ctx.save();
        ctx.filter = 'blur(2.0px)';
        [-0.85, -0.32, 0.32, 0.85].forEach((f, idx) => {
          const spread = maxSpan * f;
          const backDist = Math.min(18, 9 + gLen * 0.35);
          const sx = clampN(aClampedX - ux * backDist + px * spread, legL + 2, legR - 2);
          const sy = clampN(ay - uy * backDist + py * spread, legTopY + 3, H - 3);
          const mx = clampN(lerp(sx, gx, 0.56) + px * (f * 2.6), legL + 2, legR - 2);
          const my = clampN(lerp(sy, gy, 0.56) + py * (f * 2.6), legTopY + 3, H - 3);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(mx, my, gx, gy);
          ctx.strokeStyle = foldDark + (foldAlpha * (idx === 1 || idx === 2 ? 0.25 : 0.16)).toFixed(3) + ')';
          ctx.lineWidth = idx === 1 || idx === 2 ? 2.8 : 2.0;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(sx + px * 1.4, sy + py * 1.4);
          ctx.quadraticCurveTo(mx + px * 1.4, my + py * 1.4, gx, gy);
          ctx.strokeStyle = foldLite + (foldAlpha * (isW ? 0.20 : 0.12)).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });
        // Soft fabric bunching shadow right around the pinched spot
        const bunchR = clampN(8 + pullLen * 0.20, 8, 16);
        const bunchG = ctx.createRadialGradient(gx, gy, 1, gx, gy, bunchR);
        bunchG.addColorStop(0, foldDark + (foldAlpha * (isW ? 0.24 : 0.30)).toFixed(3) + ')');
        bunchG.addColorStop(0.65, foldDark + (foldAlpha * (isW ? 0.08 : 0.11)).toFixed(3) + ')');
        bunchG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bunchG; ctx.beginPath(); ctx.arc(gx, gy, bunchR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.restore();
      }
      ctx.restore();

      if (pullLen > 3) {
        const ax = phys.pinchAnchorX, ay = phys.pinchAnchorY;
        const rMid = liveRows[clampN(Math.round(ay), 0, H)], isR = ax > rMid.cx;
        const edgeX = isR ? rMid.xR1 : rMid.xL0, tipX = ax + phys.pinchDX, tipY = ay + phys.pinchDY;
        const outDist = isR ? (tipX - edgeX) : (edgeX - tipX);
        if (outDist > 1.5) {
          // Smooth organic outward sheer tent with rounded pinched tip & soft separation shadow
          const ext = Math.min(outDist, 26);
          const spanY = clampN(22 + ext * 0.85, 22, 44);
          const yTop = clampN(Math.round(ay - spanY), 0, H), yBot = clampN(Math.round(ay + spanY), 0, H);
          const xTop = isR ? liveRows[yTop].xR1 - 1.2 : liveRows[yTop].xL0 + 1.2;
          const xBot = isR ? liveRows[yBot].xR1 - 1.2 : liveRows[yBot].xL0 + 1.2;
          const cTipX = edgeX + (isR ? 1 : -1) * ext;
          const dir = isR ? 1 : -1;

          const isW = stId === 'white_tights' || stId === 'thigh_white';
          const isSkin = stId.includes('skin');
          const isBrown = stId === 'brown_tights';
          const cBase = isW ? '248,246,254' : (isSkin ? '216,166,138' : (isBrown ? '72,42,32' : '22,17,30'));
          const cDeep = isW ? '186,180,206' : (isSkin ? '168,118,92' : (isBrown ? '44,22,16' : '12,8,20'));
          const op0 = clampN((isW ? 0.34 : 0.28) + (cfg.denier / 100) * 0.40, 0.22, 0.68);

          const tracePulledTent = () => {
            ctx.beginPath();
            ctx.moveTo(xTop, yTop);
            ctx.bezierCurveTo(
              xTop + dir * ext * 0.08, lerp(yTop, tipY, 0.58),
              lerp(xTop, cTipX, 0.68), tipY - 6.0,
              cTipX, tipY - 3.2
            );
            ctx.quadraticCurveTo(cTipX + dir * 2.2, tipY, cTipX, tipY + 3.2);
            ctx.bezierCurveTo(
              lerp(xBot, cTipX, 0.68), tipY + 6.0,
              xBot + dir * ext * 0.08, lerp(yBot, tipY, 0.58),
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
          tg.addColorStop(0.0, 'rgba(' + cBase + ',' + (op0 * 0.86).toFixed(2) + ')');
          tg.addColorStop(0.38, 'rgba(' + cBase + ',' + (op0 * 0.44).toFixed(2) + ')');
          tg.addColorStop(0.80, 'rgba(' + cBase + ',' + (op0 * 0.60).toFixed(2) + ')');
          tg.addColorStop(1.0, 'rgba(' + cBase + ',' + Math.min(0.88, op0 * 0.98).toFixed(2) + ')');
          ctx.fillStyle = tg;
          ctx.fill();

          ctx.save();
          ctx.clip();
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(xTop, yTop);
          for (let yy = yTop; yy <= yBot; yy += 3) ctx.lineTo(isR ? liveRows[yy].xR1 - 1.0 : liveRows[yy].xL0 + 1.0, yy);
          ctx.strokeStyle = 'rgba(' + cDeep + ',' + (isW ? 0.22 : 0.36) + ')';
          ctx.lineWidth = 3.8;
          ctx.filter = 'blur(1.5px)';
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.filter = 'blur(1.4px)';
          const sheenCol = isW ? 'rgba(255,255,255,0.42)' : (isSkin ? 'rgba(255,244,234,0.26)' : 'rgba(232,226,244,0.15)');
          [-0.38, 0.34].forEach(frac => {
            const sy = clampN(Math.round(ay + frac * spanY * 0.70), yTop, yBot);
            const sx = isR ? liveRows[sy].xR1 - 1 : liveRows[sy].xL0 + 1;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(lerp(sx, cTipX, 0.50), lerp(sy, tipY, 0.66), cTipX, tipY);
            ctx.strokeStyle = sheenCol;
            ctx.lineWidth = 3.0;
            ctx.stroke();
          });
          ctx.restore();
          ctx.restore();

          ctx.beginPath();
          ctx.moveTo(xTop, yTop);
          ctx.bezierCurveTo(
            xTop + dir * ext * 0.08, lerp(yTop, tipY, 0.58),
            lerp(xTop, cTipX, 0.68), tipY - 6.0,
            cTipX, tipY - 3.2
          );
          ctx.quadraticCurveTo(cTipX + dir * 2.2, tipY, cTipX, tipY + 3.2);
          ctx.bezierCurveTo(
            lerp(xBot, cTipX, 0.68), tipY + 6.0,
            xBot + dir * ext * 0.08, lerp(yBot, tipY, 0.58),
            xBot, yBot
          );
          ctx.strokeStyle = 'rgba(' + cDeep + ',' + (isW ? 0.34 : Math.min(0.66, op0 * 0.82)).toFixed(2) + ')';
          ctx.lineWidth = 0.95;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (stId === 'garter_black') {
        ctx.save(); traceBodySilhouette(ctx); ctx.clip();
        const drawStrap = isR => {
          if (isR ? stTop.offR : stTop.offL) return;
          const cy = isR ? stTop.yR : stTop.yL;
          if (cy > 350) return;
          const r = liveRows[clampN(Math.round(cy), 0, H)];
          const clipX = lerp(isR ? r.xR0 : r.xL0, isR ? r.xR1 : r.xL1, isR ? 0.56 : 0.44);
          const topX = isR ? r.cx + 56 : r.cx - 56;
          ctx.strokeStyle = '#181322'; ctx.lineWidth = 3.4;
          ctx.beginPath(); ctx.moveTo(topX, 88); ctx.quadraticCurveTo((topX + clipX) * 0.5, (88 + cy) * 0.5, clipX, cy + 2); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.9;
          ctx.fillRect(clipX - 3, cy - 3, 6, 8.5); ctx.strokeRect(clipX - 3, cy - 3, 6, 8.5);
        };
        drawStrap(false); drawStrap(true);
        const rg = liveRows[88];
        ctx.strokeStyle = '#181322'; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(rg.xL0 - 2, 86); ctx.quadraticCurveTo(rg.cx, 97, rg.xR1 + 2, 86); ctx.stroke();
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
        if (cfg.stocking !== 'bare' && my >= legTop + 14) return { zone: 'hosePinch', side };
        return { zone: 'skinTouch', side };
      }
      return { zone: 'none' };
    }

    function savePose() {
      if (!state.peekPose) state.peekPose = {};
      state.peekPose[charName] = {
        skirtPinned: !!phys.skirtPinned,
        hoseTargetL: phys.hoseTargetL,
        hoseTargetR: phys.hoseTargetR,
        pantyTargetL: phys.pantyTargetL,
        pantyTargetR: phys.pantyTargetR,
      };
      state.peekKeepLifted = !!phys.skirtPinned;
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
        if (!canLift) badgeEl.textContent = '🔒 戒备中 · 需窥见隐私或深度≥40';
        else if (!phys.skirtPinned && skirtCfg.kind !== 'none') badgeEl.textContent = '▲ 按住裙摆向上掀(支持单角斜掀)';
        else if (isPH() && !hoseHalf && !hoseOff) badgeEl.textContent = '🧦 连裤袜包在外面 · 下拉腰头脱袜';
        else if (pantyOff) badgeEl.textContent = '💗 已褪至大腿 · 可拉回穿好';
        else badgeEl.textContent = '✨ 可轻扯/脱丝袜 · 斜拉/拨开胖次';
      }
    }

    const ZONE_TIPS = {
      none: legParsed.label,
      skirt: canLift ? '👗 向上掀裙摆' : '🔒 裙摆护住',
      hoseWaist: canHose ? '🧦 下拉脱连裤袜' : '🔒 防线未破',
      hoseCuffL: canHose ? '🧦 下拉单脱左袜' : '🔒 防线未破',
      hoseCuffR: canHose ? '🧦 下拉单脱右袜' : '🔒 防线未破',
      hosePinch: '🤏 轻扯弹性丝袜',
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
    canvas.addEventListener('pointerdown', ev => {
      if (ev.button && ev.button !== 0) return;
      const pos = getPos(ev);
      const hit = detectHitZone(pos.x, pos.y);
      if (hit.zone === 'none') return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch {}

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
        playPeekTone('silk');
      } else if (hit.zone === 'skinTouch') {
        phys.touchActive = true; phys.touchSide = hit.side || (pos.x >= W * 0.5 ? 'R' : 'L');
        phys.touchX = phys.touchTargetX = pos.x;
        phys.touchY = phys.touchTargetY = pos.y;
        phys.touchVel += 0.24;
        phys.touchWarmth = Math.min(1, phys.touchWarmth + 0.45);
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
        setTimeout(() => { if (phys.dragMode !== 'pantyAside') phys.pantySlideTarget = 0; }, 1050);
      } else if (mode === 'skinTouch') {
        phys.touchActive = false;
        phys.touchVel -= 0.14;
        phys.shiver = Math.max(phys.shiver, 0.18);
      }
      savePose();
      syncControlsUI();
    };
    canvas.addEventListener('pointerup', onRelease);
    canvas.addEventListener('pointercancel', onRelease);

    if (btnSkirt) {
      btnSkirt.addEventListener('click', () => {
        if (!canLift || skirtCfg.kind === 'none') return;
        phys.skirtPinned = !phys.skirtPinned;
        savePose();
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('skirt'); syncControlsUI();
      });
    }
    if (btnHose) {
      btnHose.addEventListener('click', () => {
        if (cfg.stocking === 'bare' || !canHose) return;
        if (skirtCfg.kind !== 'none' && canLift) phys.skirtPinned = true;
        if (phys.hoseTargetL >= 0.95 && phys.hoseTargetR >= 0.95) { phys.hoseTargetL = 0; phys.hoseTargetR = 0; }
        else if (phys.hoseTargetL < 0.45) { phys.hoseTargetL = 0.56; phys.hoseTargetR = 0.56; }
        else { phys.hoseTargetL = 1.06; phys.hoseTargetR = 1.06; }
        savePose();
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('silk'); syncControlsUI();
      });
    }
    if (btnPanty) {
      btnPanty.addEventListener('click', () => {
        if (cfg.pantyType === 'commando' || !canLift) return;
        if (skirtCfg.kind !== 'none') phys.skirtPinned = true;
        if (!canStrip) {
          phys.shiver = 0.8; phys.shySqueeze = 0.75;
          savePose();
          if (phys.skirtPinned) revealDiscoveryIfNeeded();
          playPeekTone('snap');
          syncControlsUI();
          if (badgeEl) badgeEl.textContent = '🔒 催眠深度>100或催眠度100才可褪下胖次';
          return;
        }
        const off = (phys.pantyTargetL + phys.pantyTargetR) * 0.5 > 0.45;
        if (!off) {
          if (isPH() && canHose && phys.hoseTargetL < 0.5) { phys.hoseTargetL = 0.64; phys.hoseTargetR = 0.64; }
          phys.pantyTargetL = 0.80; phys.pantyTargetR = 0.80;
        } else {
          phys.pantyTargetL = 0; phys.pantyTargetR = 0;
        }
        savePose();
        if (phys.skirtPinned) revealDiscoveryIfNeeded();
        playPeekTone('silk'); syncControlsUI();
      });
    }

    syncControlsUI();

    const tick = () => {
      if (!stage.isConnected) { _bridge.peekAnimRaf = 0; return; }
      phys.time += 0.016;
      if (phys.dragMode !== 'skirt') {
        const goal = phys.skirtPinned ? 0.94 : 0;
        for (let c = 0; c < SKIRT_COLS; c++) {
          const sway = phys.skirtPinned ? Math.sin(phys.time * 2.0 + c * 0.4) * 0.008 : 0;
          phys.skirtVel[c] += (goal + sway - phys.skirtCols[c]) * 0.16;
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

      // 1. 2x Retina 肌肤层 + 软弹触碰压痕 + 轻柔袜口阴影
      ctx.save(); traceBodySilhouette(ctx); ctx.clip(); ctx.drawImage(skinCache, 0, 0, W, H); ctx.restore();
      drawSkinTouchLayer();
      drawCuffSoftShadow();
      const pal = PK_SKIN_TONES[cfg.skinTone] || PK_SKIN_TONES.porcelain;
      ctx.save(); traceBodySilhouette(ctx); ctx.strokeStyle = 'rgba(' + pal.deep[0] + ',' + pal.deep[1] + ',' + pal.deep[2] + ',0.62)'; ctx.lineWidth = 1.15; ctx.stroke(); ctx.restore();

      // 2. 内层全包裹胖次
      drawPantiesLayer();

      // 3. 外层无锯齿丝袜/马油袜合成层
      drawStockingsLayer();

      // 4. 上衣与双裙系（OL包臀裙 / 百褶超短裙）
      drawShirtAndSkirt();

      _bridge.peekAnimRaf = requestAnimationFrame(tick);
    };

    _bridge.peekAnimRaf = requestAnimationFrame(tick);
  }


return {
  parseLegwear, applyPeekWardrobeCustomization, renderPeekApp, bindGarmentMiniGame
};
