"use client";

import { useEffect, useRef } from "react";

type Variant = "hero" | "footer" | "map" | "plan" | "mark";

type Props = {
  variant: Variant;
  className?: string;
};

// ロゴマークの形（lockup.svg と同じ座標。0〜1000 の枠）
const MARK_PATHS = [
  { d: "M596 52V451c-105-8-212 31-274 177-6 15-13 13-13-5V289c0-56 28-101 73-133L596 52Z", blue: true },
  { d: "M294 507c-112 69-211 169-241 287-24 94 28 143 108 130 120-19 220-74 315-147-69-18-126-47-162-91-31-38-34-113-20-179Z", blue: true },
  { d: "M617 354c80 30 139 89 157 178l-167-78v-96c0-6 4-7 10-4Z", blue: false },
  { d: "M610 477c126 50 239 125 288 226 24 49 28 119 20 231L510 776c58-23 99-62 112-108 17-59 7-129-12-191Z", blue: false },
  { d: "M349 874c78-13 164-46 266-82l-109-18c-44 48-99 80-157 100Z", blue: false },
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Pt = { x: number; y: number };

function polyLength(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

// 道筋を progress (0〜1) まで描く。終点の座標を返す
function strokePartial(ctx: CanvasRenderingContext2D, pts: Pt[], progress: number): Pt {
  const total = polyLength(pts);
  let remain = total * progress;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  let end = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (remain >= seg) {
      ctx.lineTo(b.x, b.y);
      remain -= seg;
      end = b;
    } else {
      const t = seg === 0 ? 0 : remain / seg;
      end = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      ctx.lineTo(end.x, end.y);
      break;
    }
  }
  ctx.stroke();
  return end;
}

function node(ctx: CanvasRenderingContext2D, p: Pt, r: number, color: string, ring: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/* ---------- 明るい地：画面いっぱいの白い立体の街と、一本の道（トップの最初の画面）
   参考の最初の画面（白い箱の街を低い視点で見下ろし、巨大な英字を重ねる）を、
   会社の「構想を実行まで運ぶ」に合わせて一本の青い道にした。
   スクロール（scroll 0〜1）で、道が伸び、視点が街へ寄り、昼の街が夜の街（濃い地）へ移る ---------- */
type G = { x: number; y: number };

function poly(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// 昼の色と夜の色を n（0〜1）で混ぜる。途中はそのままだと灰色に濁るので、夕方の青へ寄せる
const DUSK: RGB = [38, 78, 140];
const mix = (day: string, night: string, n: number, a = 1) => {
  const d = hex(day);
  const k = hex(night);
  const t = Math.sin(Math.PI * n) * 0.42;
  const c = d.map((v, i) => Math.round((v + (k[i] - v) * n) * (1 - t) + DUSK[i] * t));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function drawHero(ctx: CanvasRenderingContext2D, w: number, h: number, progress: number, scroll = 0) {
  const rand = rng(7);
  const cos = Math.cos(Math.PI / 6);
  const sin = Math.sin(Math.PI / 6);
  const narrow = w < 720;
  // スクロールの段取り：道が伸びる（0〜0.6）、寄る（0〜1）、夜になる（0.35〜0.9）
  const grow = smooth(0, 0.6, scroll);
  const zoom = smooth(0, 1, scroll);
  const n = smooth(0.35, 0.9, scroll);
  // 終わりぎわ：夜の街が地面へ沈み、画面全体がそのまま濃い地になる（境目を作らない）
  const sink = smooth(0.74, 1, scroll);
  const base = narrow ? Math.max(w * 1.5, h * 0.9) / 30 : Math.max(w, h * 1.5) / 33;
  const s = base * (1 + zoom * 0.22);
  const blk = 2.7;
  const st = 1.7;
  const pitch = blk + st;
  const ox0 = w * (narrow ? 0.5 : 0.56);
  const oy0 = h * (narrow ? 0.22 : 0.18);
  const ox = ox0 - zoom * w * 0.08;
  const oy = oy0 - zoom * h * 0.32;
  const P = (gx: number, gy: number, z = 0): Pt => ({
    x: ox + (gx - gy) * cos * s,
    y: oy + (gx + gy) * sin * s - z * s,
  });
  const c = (k: number) => k * pitch - st / 2; // 通りの中心線

  // 地面（道は白く、夜は濃い地の色に）
  const ground = ctx.createLinearGradient(0, 0, 0, h);
  ground.addColorStop(0, mix("#f7f9fd", "#15191e", n));
  ground.addColorStop(1, mix("#f1f5fb", "#15191e", n));
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);

  // 道の折れ点は、最初の画面での位置（左の中ほど→上→右下→右上へ抜ける）から通りに合わせて決める
  const toG = (X: number, Y: number): G => {
    const a = (X - ox0) / (cos * base);
    const b2 = (Y - oy0) / (sin * base);
    return { x: (a + b2) / 2, y: (b2 - a) / 2 };
  };
  const snap = (v: number) => c(Math.round((v + st / 2) / pitch));
  const A = toG(-0.06 * w, 0.72 * h);
  const B = toG(0.42 * w, 0.26 * h);
  const C = toG(0.84 * w, 0.74 * h);
  const routeG: G[] = [
    { x: snap(A.x), y: snap(A.y) },
    { x: snap(A.x), y: snap(B.y) },
    { x: snap(C.x), y: snap(B.y) },
    { x: snap(C.x), y: snap(B.y) - pitch * 7 },
  ];
  // 道からの近さ（道沿いの建物は低くして、道が隠れないようにする）
  const nearRoute = (gx: number, gy: number) => {
    let d = Infinity;
    for (let i = 1; i < routeG.length; i++) {
      const p = routeG[i - 1];
      const q = routeG[i];
      const tx = Math.max(Math.min(p.x, q.x), Math.min(Math.max(p.x, q.x), gx));
      const ty = Math.max(Math.min(p.y, q.y), Math.min(Math.max(p.y, q.y), gy));
      d = Math.min(d, Math.hypot(gx - tx, gy - ty));
    }
    return d;
  };

  // 区画を小さな敷地に割り、高さの違う建物を建てる（奥から手前へ描く）
  const K = 15;
  type Lot = { x0: number; y0: number; w: number; d: number; tall: number; depth: number };
  const plates: G[] = [];
  const lots: Lot[] = [];
  const al = 0.2; // 敷地のあいだの路地
  for (let i = -K; i <= K; i++) {
    for (let j = -K; j <= K; j++) {
      const rs = [rand(), rand(), rand(), rand(), rand(), rand(), rand()];
      const bx = i * pitch;
      const by = j * pitch;
      const m = P(bx + blk / 2, by + blk / 2);
      if (m.x < -s * 5 || m.x > w + s * 5 || m.y < -s * 4 || m.y > h + s * 10) continue;
      plates.push({ x: bx, y: by });
      const near = nearRoute(bx + blk / 2, by + blk / 2) < pitch * 1.2;
      const zone = rs[0];
      const f = 0.36 + rs[2] * 0.28;
      const A0 = blk * f - al / 2;
      const B0 = blk * f + al / 2;
      const B1 = blk * (1 - f) - al / 2;
      const parts: [number, number, number, number][] =
        rs[1] < 0.28
          ? [[0, 0, blk, blk]]
          : rs[1] < 0.54
            ? [[0, 0, A0, blk], [B0, 0, B1, blk]]
            : rs[1] < 0.8
              ? [[0, 0, blk, A0], [0, B0, blk, B1]]
              : [[0, 0, A0, A0], [B0, 0, B1, A0], [0, B0, A0, B1], [B0, B0, B1, B1]];
      parts.forEach((q, k) => {
        const r = rs[3 + k];
        let tall = zone > 0.94 && k === 0 ? 3.6 + r * 2.8 : 0.3 + Math.pow(r, 1.5) * (0.7 + zone * 1.7);
        if (near) tall = Math.min(tall, 0.28 + r * 0.3);
        tall *= 1 - sink;
        lots.push({ x0: bx + q[0], y0: by + q[1], w: q[2], d: q[3], tall, depth: bx + q[0] + q[2] / 2 + by + q[1] + q[3] / 2 });
      });
    }
  }
  lots.sort((p, q) => p.depth - q.depth);

  // 歩道の板と影（地面の層）
  ctx.fillStyle = mix("#e3ebf6", "#1a2027", n);
  for (const b of plates) {
    const e = 0.26;
    poly(ctx, [P(b.x - e, b.y - e), P(b.x + blk + e, b.y - e), P(b.x + blk + e, b.y + blk + e), P(b.x - e, b.y + blk + e)]);
    ctx.fill();
  }
  if (n < 1) {
    ctx.fillStyle = `rgba(96,128,172,${(0.12 * (1 - n)).toFixed(3)})`;
    for (const b of lots) {
      const k = b.tall * 0.42;
      poly(ctx, [
        P(b.x0, b.y0),
        P(b.x0 + k, b.y0 - k),
        P(b.x0 + b.w + k, b.y0 - k),
        P(b.x0 + b.w + k, b.y0 + b.d - k),
        P(b.x0 + b.w, b.y0 + b.d),
        P(b.x0, b.y0 + b.d),
      ]);
      ctx.fill();
    }
  }

  // 一本の道（地面に引くので、手前の建物に隠れる）。最初に少し描き、残りはスクロールで伸びる
  const route = routeG.map((p) => P(p.x, p.y));
  const len = progress * 0.22 + grow * 0.78;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = `rgba(79,155,255,${(0.2 + n * 0.18).toFixed(3)})`;
  ctx.lineWidth = Math.max(10, s * 0.42);
  strokePartial(ctx, route, len);
  const rg = ctx.createLinearGradient(route[1].x, route[0].y, route[2].x, route[3].y);
  rg.addColorStop(0, mix("#5b9be0", "#8cc0ff", n));
  rg.addColorStop(1, mix("#1f5eaa", "#4f9bff", n));
  ctx.strokeStyle = rg;
  ctx.shadowColor = `rgba(79,155,255,${(n * 0.9).toFixed(3)})`;
  ctx.shadowBlur = n * 16;
  ctx.lineWidth = Math.max(3, s * 0.085);
  const tip = strokePartial(ctx, route, len);
  ctx.restore();
  if (len > 0) {
    // 道の先端：いま進んでいる所
    const glow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, s * 0.8);
    glow.addColorStop(0, "rgba(79,155,255,0.55)");
    glow.addColorStop(1, "rgba(79,155,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(tip.x - s, tip.y - s, s * 2, s * 2);
    node(ctx, tip, Math.max(3.5, s * 0.08), mix("#1f5eaa", "#cfe2ff", n), "rgba(79,155,255,0.45)");
  }

  // 建物：昼は白い箱、夜は濃い箱に青い点（参考の点群の街）
  const leftTop = mix("#c9daee", "#1d242d", n);
  const leftBot = mix("#a9c0de", "#181e25", n);
  const rightTop = mix("#f1f5fb", "#232b35", n);
  const rightBot = mix("#d6e2f1", "#1d242d", n);
  const roof = mix("#fdfeff", "#28313c", n);
  const edge = n < 0.5 ? `rgba(255,255,255,${(0.95 * (1 - n * 2)).toFixed(3)})` : `rgba(111,169,236,${((n - 0.5) * 0.9).toFixed(3)})`;
  const dotA = (n * 0.55).toFixed(3);
  const dot = Math.max(1.1, s * 0.028);
  for (const b of lots) {
    const { x0, y0, tall } = b;
    const bw = b.w;
    const bd = b.d;
    const L0 = P(x0, y0 + bd);
    const L1 = P(x0 + bw, y0 + bd);
    const R1 = P(x0 + bw, y0);
    const top = [P(x0, y0, tall), P(x0 + bw, y0, tall), P(x0 + bw, y0 + bd, tall), P(x0, y0 + bd, tall)];
    const lg = ctx.createLinearGradient(0, top[3].y, 0, L0.y);
    lg.addColorStop(0, leftTop);
    lg.addColorStop(1, leftBot);
    ctx.fillStyle = lg;
    poly(ctx, [L0, L1, top[2], top[3]]);
    ctx.fill();
    const rgr = ctx.createLinearGradient(0, top[1].y, 0, L1.y);
    rgr.addColorStop(0, rightTop);
    rgr.addColorStop(1, rightBot);
    ctx.fillStyle = rgr;
    poly(ctx, [L1, R1, top[1], top[2]]);
    ctx.fill();
    ctx.fillStyle = roof;
    poly(ctx, top);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(top[3].x, top[3].y);
    ctx.lineTo(top[2].x, top[2].y);
    ctx.lineTo(top[1].x, top[1].y);
    ctx.lineTo(R1.x, R1.y);
    ctx.moveTo(top[2].x, top[2].y);
    ctx.lineTo(L1.x, L1.y);
    ctx.stroke();
    // 夜：窓の点
    if (n > 0.05) {
      ctx.fillStyle = `rgba(140,180,240,${dotA})`;
      const step = 0.36;
      for (let z = 0.24; z < tall - 0.1; z += step) {
        for (let u = 0.2; u < bw - 0.08; u += step) {
          const p1 = P(x0 + u, y0 + bd, z);
          ctx.fillRect(p1.x, p1.y, dot, dot);
        }
        for (let u = 0.2; u < bd - 0.08; u += step) {
          const p2 = P(x0 + bw, y0 + u, z);
          ctx.fillRect(p2.x, p2.y, dot, dot);
        }
      }
    }
  }

  // 昼：見出しの後ろだけ空気を明るくして、字を街に負けさせない
  if (n < 1) {
    const tx = narrow ? w * 0.45 : w * 0.34;
    const ty = h * 0.52;
    const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, Math.max(w * 0.5, h * 0.6));
    tg.addColorStop(0, `rgba(248,250,253,${(0.5 * (1 - n)).toFixed(3)})`);
    tg.addColorStop(0.55, `rgba(248,250,253,${(0.22 * (1 - n)).toFixed(3)})`);
    tg.addColorStop(1, "rgba(248,250,253,0)");
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, w, h);
  }

  // 奥を空気に溶かす（上の方ほど地の色に）
  const hzc = mix("#f5f8fc", "#15191e", n, 0.9).replace(/,0\.9\)$/, "");
  const haze = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  haze.addColorStop(0, `${hzc},0.9)`);
  haze.addColorStop(1, `${hzc},0)`);
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h * 0.55);

  if (sink > 0) {
    ctx.fillStyle = `rgba(21,25,30,${sink.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/* ---------- 濃い地のカード：真上から見た街路図（WEBシステム開発） ---------- */
/* ---------- フッター：最初の画面の街を遠くから見た昼の街。
   一本の道が左から入り、会社の建物の前で止まる（構想を実行まで運んだ先）。
   返り値は、社名の札を立てる位置 ---------- */
function drawFooter(ctx: CanvasRenderingContext2D, w: number, h: number, progress: number): Pt {
  const rand = rng(23);
  const cos = Math.cos(Math.PI / 6);
  const sin = Math.sin(Math.PI / 6);
  const narrow = w < 720;
  const s = narrow ? Math.max(12, w / 25) : Math.max(17, w / 58);
  const blk = 2.7;
  const st = 1.7;
  const pitch = blk + st;
  const ox = w * 0.5;
  const oy = -h * 0.1;
  const P = (gx: number, gy: number, z = 0): Pt => ({
    x: ox + (gx - gy) * cos * s,
    y: oy + (gx + gy) * sin * s - z * s,
  });
  const toG = (X: number, Y: number): G => {
    const a = (X - ox) / (cos * s);
    const b = (Y - oy) / (sin * s);
    return { x: (a + b) / 2, y: (b - a) / 2 };
  };
  const ki = (v: number) => Math.round((v + st / 2) / pitch);
  const c = (k: number) => k * pitch - st / 2;

  // 地面：フッターの濃い地と同じ色（夜の街）
  ctx.fillStyle = "#15191e";
  ctx.fillRect(0, 0, w, h);

  // 道：左下の外から入り、右上へ上ってから右下へ折れ、会社の建物の前で止まる
  const A = toG(-0.08 * w, 1.05 * h);
  const B = toG(narrow ? 0.3 * w : 0.36 * w, 0.42 * h);
  const E = toG(narrow ? 0.52 * w : 0.72 * w, 0.78 * h);
  const ax = ki(A.x);
  const by = ki(B.y);
  // スマホ幅では会社の建物が右端で切れないよう、終点を一区画手前にする
  const ex = Math.max(ax + 2, ki(E.x) - (narrow ? 1 : 0));
  const routeG: G[] = [
    { x: c(ax), y: c(ki(A.y)) },
    { x: c(ax), y: c(by) },
    { x: c(ex), y: c(by) },
  ];
  // 会社の建物：道の終点の奥（画面では終点の真上）の区画に一本だけ高く建てる
  const hq = { i: ex - 1, j: by - 1 };
  const nearRoute = (gx: number, gy: number) => {
    let d = Infinity;
    for (let i = 1; i < routeG.length; i++) {
      const p = routeG[i - 1];
      const q = routeG[i];
      const tx = Math.max(Math.min(p.x, q.x), Math.min(Math.max(p.x, q.x), gx));
      const ty = Math.max(Math.min(p.y, q.y), Math.min(Math.max(p.y, q.y), gy));
      d = Math.min(d, Math.hypot(gx - tx, gy - ty));
    }
    return d;
  };

  type Lot = { x0: number; y0: number; w: number; d: number; tall: number; depth: number; hq?: boolean };
  const plates: G[] = [];
  const lots: Lot[] = [];
  const al = 0.2;
  const K = 22;
  for (let i = -K; i <= K; i++) {
    for (let j = -K; j <= K; j++) {
      const rs = [rand(), rand(), rand(), rand(), rand(), rand(), rand()];
      const bx = i * pitch;
      const by2 = j * pitch;
      const m = P(bx + blk / 2, by2 + blk / 2);
      if (m.x < -s * 6 || m.x > w + s * 6 || m.y < -s * 2 || m.y > h + s * 8) continue;
      plates.push({ x: bx, y: by2 });
      if (i === hq.i && j === hq.j) {
        lots.push({ x0: bx + 0.35, y0: by2 + 0.35, w: blk - 0.7, d: blk - 0.7, tall: 4.6, depth: bx + by2 + blk, hq: true });
        continue;
      }
      const near = nearRoute(bx + blk / 2, by2 + blk / 2) < pitch * 1.2;
      const zone = rs[0];
      const f = 0.36 + rs[2] * 0.28;
      const A0 = blk * f - al / 2;
      const B0 = blk * f + al / 2;
      const B1 = blk * (1 - f) - al / 2;
      const parts: [number, number, number, number][] =
        rs[1] < 0.28
          ? [[0, 0, blk, blk]]
          : rs[1] < 0.54
            ? [[0, 0, A0, blk], [B0, 0, B1, blk]]
            : rs[1] < 0.8
              ? [[0, 0, blk, A0], [0, B0, blk, B1]]
              : [[0, 0, A0, A0], [B0, 0, B1, A0], [0, B0, A0, B1], [B0, B0, B1, B1]];
      parts.forEach((q, k) => {
        const r = rs[3 + k];
        let tall = 0.3 + Math.pow(r, 1.5) * (0.6 + zone * 1.3);
        if (near) tall = Math.min(tall, 0.26 + r * 0.26);
        lots.push({ x0: bx + q[0], y0: by2 + q[1], w: q[2], d: q[3], tall, depth: bx + q[0] + q[2] / 2 + by2 + q[1] + q[3] / 2 });
      });
    }
  }
  lots.sort((p, q) => p.depth - q.depth);

  ctx.fillStyle = "#1a2027";
  for (const b of plates) {
    const e = 0.26;
    poly(ctx, [P(b.x - e, b.y - e), P(b.x + blk + e, b.y - e), P(b.x + blk + e, b.y + blk + e), P(b.x - e, b.y + blk + e)]);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (const b of lots) {
    const k = b.tall * 0.42;
    poly(ctx, [
      P(b.x0, b.y0),
      P(b.x0 + k, b.y0 - k),
      P(b.x0 + b.w + k, b.y0 - k),
      P(b.x0 + b.w + k, b.y0 + b.d - k),
      P(b.x0 + b.w, b.y0 + b.d),
      P(b.x0, b.y0 + b.d),
    ]);
    ctx.fill();
  }

  // 道
  const route = routeG.map((p) => P(p.x, p.y));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(79,155,255,0.3)";
  ctx.lineWidth = Math.max(8, s * 0.42);
  strokePartial(ctx, route, progress);
  const rg = ctx.createLinearGradient(route[0].x, route[0].y, route[2].x, route[2].y);
  rg.addColorStop(0, "#8cc0ff");
  rg.addColorStop(1, "#4f9bff");
  ctx.strokeStyle = rg;
  ctx.shadowColor = "rgba(79,155,255,0.9)";
  ctx.shadowBlur = 14;
  ctx.lineWidth = Math.max(2.5, s * 0.1);
  const tip = strokePartial(ctx, route, progress);
  ctx.restore();

  // 建物（夜の濃い箱、縁だけ青く光る）。会社の建物だけ、青い明かりが灯る
  let pin: Pt = { x: w * 0.7, y: h * 0.2 };
  const hqLot = lots.find((b) => b.hq);
  if (hqLot) {
    const cpt = P(hqLot.x0 + hqLot.w / 2, hqLot.y0 + hqLot.d / 2, hqLot.tall * 0.5);
    const halo = ctx.createRadialGradient(cpt.x, cpt.y, 0, cpt.x, cpt.y, s * 5.5);
    halo.addColorStop(0, "rgba(79,155,255,0.28)");
    halo.addColorStop(1, "rgba(79,155,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(cpt.x - s * 5.5, cpt.y - s * 5.5, s * 11, s * 11);
  }
  for (const b of lots) {
    const { x0, y0, tall } = b;
    const bw = b.w;
    const bd = b.d;
    const L0 = P(x0, y0 + bd);
    const L1 = P(x0 + bw, y0 + bd);
    const R1 = P(x0 + bw, y0);
    const top = [P(x0, y0, tall), P(x0 + bw, y0, tall), P(x0 + bw, y0 + bd, tall), P(x0, y0 + bd, tall)];
    const lg = ctx.createLinearGradient(0, top[3].y, 0, L0.y);
    lg.addColorStop(0, b.hq ? "#3d7fd6" : "#1d242d");
    lg.addColorStop(1, b.hq ? "#1b3f72" : "#181e25");
    ctx.fillStyle = lg;
    poly(ctx, [L0, L1, top[2], top[3]]);
    ctx.fill();
    const rgr = ctx.createLinearGradient(0, top[1].y, 0, L1.y);
    rgr.addColorStop(0, b.hq ? "#8cc0ff" : "#232b35");
    rgr.addColorStop(1, b.hq ? "#2f6cbc" : "#1d242d");
    ctx.fillStyle = rgr;
    poly(ctx, [L1, R1, top[1], top[2]]);
    ctx.fill();
    ctx.fillStyle = b.hq ? "#cfe2ff" : "#28313c";
    poly(ctx, top);
    ctx.fill();
    ctx.strokeStyle = b.hq ? "rgba(207,226,255,0.9)" : "rgba(111,169,236,0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(top[3].x, top[3].y);
    ctx.lineTo(top[2].x, top[2].y);
    ctx.lineTo(top[1].x, top[1].y);
    ctx.lineTo(R1.x, R1.y);
    ctx.moveTo(top[2].x, top[2].y);
    ctx.lineTo(L1.x, L1.y);
    ctx.stroke();
    if (b.hq) pin = P(x0 + bw / 2, y0 + bd / 2, tall);
  }

  // 道の先端（着いたら会社の前で止まる）
  if (progress > 0) {
    const glow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, s * 1.2);
    glow.addColorStop(0, "rgba(79,155,255,0.5)");
    glow.addColorStop(1, "rgba(79,155,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(tip.x - s * 1.2, tip.y - s * 1.2, s * 2.4, s * 2.4);
    node(ctx, tip, Math.max(3.5, s * 0.12), "#cfe2ff", `rgba(79,155,255,${(0.2 + progress * 0.35).toFixed(3)})`);
  }

  // 奥を地の色に溶かす（上端はフッターの地と同じ色になる）
  const haze = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  haze.addColorStop(0, "rgba(21,25,30,1)");
  haze.addColorStop(0.3, "rgba(21,25,30,0.85)");
  haze.addColorStop(1, "rgba(21,25,30,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h * 0.62);

  return pin;
}

function drawMap(ctx: CanvasRenderingContext2D, w: number, h: number, progress: number) {
  const rand = rng(21);
  const cols = 5;
  const rows = 7;
  const street = Math.min(w, h) * 0.05;
  const bw = (w - street * (cols + 1)) / cols;
  const bh = (h - street * (rows + 1)) / rows;
  const step = 5;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x0 = street + c * (bw + street);
      const y0 = street + r * (bh + street);
      const density = 0.25 + rand() * 0.55;
      for (let x = 0; x <= bw; x += step) {
        for (let y = 0; y <= bh; y += step) {
          const edge = x < step || y < step || x > bw - step || y > bh - step;
          if (!edge && rand() > density) continue;
          ctx.fillStyle = `rgba(140,180,240,${edge ? 0.5 : 0.22 + rand() * 0.2})`;
          ctx.fillRect(x0 + x, y0 + y, 1.3, 1.3);
        }
      }
    }
  }
  // 車線の破線
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.strokeStyle = "rgba(140,180,240,0.35)";
  ctx.lineWidth = 1;
  const sx = (k: number) => street / 2 + k * (bw + street);
  const sy = (k: number) => street / 2 + k * (bh + street);
  for (let k = 0; k <= cols; k++) {
    ctx.beginPath();
    ctx.moveTo(sx(k), 0);
    ctx.lineTo(sx(k), h);
    ctx.stroke();
  }
  ctx.restore();
  const route: Pt[] = [
    { x: sx(1), y: h + 4 },
    { x: sx(1), y: sy(5) },
    { x: sx(3), y: sy(5) },
    { x: sx(3), y: sy(2) },
    { x: sx(2), y: sy(2) },
    { x: sx(2), y: -4 },
  ];
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(79,155,255,0.9)";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#4f9bff";
  ctx.lineWidth = 3;
  const end = strokePartial(ctx, route, progress);
  ctx.restore();
  if (progress > 0 && progress < 1) node(ctx, end, 4, "#cfe2ff", "rgba(79,155,255,0.6)");
}

/* ---------- 濃い地のカード：積み上がる計画（経営コンサルティング） ---------- */
function drawPlan(ctx: CanvasRenderingContext2D, w: number, h: number, progress: number) {
  const rand = rng(5);
  const s = Math.min(w / 14, h / 16);
  const cos = Math.cos(Math.PI / 6);
  const sin = Math.sin(Math.PI / 6);
  const ox = w * 0.54;
  const oy = h * 0.5;
  const P = (gx: number, gy: number, z = 0): Pt => ({
    x: ox + (gx - gy) * cos * s,
    y: oy + (gx + gy) * sin * s - z * s,
  });
  const steps = 6;
  const tops: Pt[] = [];
  for (let i = 0; i < steps; i++) {
    const gx = -1.5 + i * 1.15;
    const gy = 4.8 - i * 1.15;
    const tall = 0.8 + i * 1.05;
    const size = 0.9;
    const st = 0.16;
    for (let z = 0; z <= tall; z += st) {
      for (let u = 0; u <= size + 0.001; u += st) {
        const edge = u < 0.01 || u > size - 0.01 || z > tall - st;
        if (!edge && rand() > 0.35) continue;
        for (const p of [P(gx + u, gy + size, z), P(gx + size, gy + u, z)]) {
          ctx.fillStyle = `rgba(140,180,240,${edge ? 0.6 : 0.25})`;
          ctx.fillRect(p.x, p.y, 1.3, 1.3);
        }
      }
    }
    for (let u = 0; u <= size + 0.001; u += st) {
      for (let v = 0; v <= size + 0.001; v += st) {
        const p = P(gx + u, gy + v, tall);
        ctx.fillStyle = "rgba(140,180,240,0.55)";
        ctx.fillRect(p.x, p.y, 1.3, 1.3);
      }
    }
    tops.push(P(gx + size / 2, gy + size / 2, tall));
  }
  // 床の方眼
  ctx.save();
  ctx.setLineDash([2, 6]);
  ctx.strokeStyle = "rgba(140,180,240,0.22)";
  for (let k = -3; k <= 8; k++) {
    let a = P(k, -3);
    let b = P(k, 9);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    a = P(-3, k);
    b = P(9, k);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(79,155,255,0.9)";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#4f9bff";
  ctx.lineWidth = 3;
  const end = strokePartial(ctx, tops, progress);
  ctx.restore();
  tops.forEach((p, i) => {
    if (progress * (steps - 1) >= i - 0.01) node(ctx, p, 2.6, "#cfe2ff", "rgba(79,155,255,0.45)");
  });
  if (progress > 0 && progress < 1) node(ctx, end, 4, "#cfe2ff", "rgba(79,155,255,0.6)");
}

/* ---------- 濃い地のカード：点で描いたロゴマーク（クリエイティブデザイン） ---------- */
function drawMark(ctx: CanvasRenderingContext2D, w: number, h: number, progress: number) {
  const rand = rng(11);
  const size = Math.min(w, h) * 0.86;
  const scale = size / 1000;
  const ox = (w - size) / 2 + size * 0.02;
  const oy = (h - size) / 2;
  const paths = MARK_PATHS.map((m) => ({ ...m, p: new Path2D(m.d) }));
  const step = 9;
  ctx.save();
  // 背景の点
  for (let x = 0; x < w; x += 14) {
    for (let y = 0; y < h; y += 14) {
      ctx.fillStyle = "rgba(140,180,240,0.12)";
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // 当たり判定は変換なしで行う（isPointInPath は今の変換を形にかけるため）
  const dots: { x: number; y: number; blue: boolean }[] = [];
  ctx.save();
  ctx.resetTransform();
  const inc = step / scale / 2.4;
  for (let x = 0; x <= 1000; x += inc) {
    for (let y = 0; y <= 1000; y += inc) {
      for (const m of paths) {
        if (ctx.isPointInPath(m.p, x, y)) {
          if (rand() <= 0.62) dots.push({ x, y, blue: m.blue });
          break;
        }
      }
    }
  }
  ctx.restore();
  for (const d of dots) {
    ctx.fillStyle = d.blue ? "rgba(120,175,255,0.85)" : "rgba(190,205,225,0.5)";
    ctx.fillRect(ox + d.x * scale, oy + d.y * scale, 1.5, 1.5);
  }
  // 青い形の輪郭を光の線で
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3 / scale;
  ctx.strokeStyle = "#4f9bff";
  ctx.shadowColor = "rgba(79,155,255,0.9)";
  ctx.shadowBlur = 14;
  ctx.setLineDash([2400 * progress, 4000]);
  for (const m of paths) if (m.blue) ctx.stroke(m.p);
  ctx.restore();
}

const DRAW: Record<Variant, (ctx: CanvasRenderingContext2D, w: number, h: number, p: number, t?: number) => Pt | void> = {
  hero: drawHero,
  footer: drawFooter,
  map: drawMap,
  plan: drawPlan,
  mark: drawMark,
};

export default function CityArt({ variant, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let progress = reduce ? 1 : 0;
    let scroll = 0;
    let raf = 0;
    let frame = 0;
    let started = reduce;

    const paint = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const pin = DRAW[variant](ctx, width, height, progress, scroll);
      // フッター：社名の札を会社の建物の上に立てる。道が着いたら札を出す
      const box = canvas.parentElement;
      if (pin && box) {
        box.style.setProperty("--pin-x", `${pin.x.toFixed(1)}px`);
        box.style.setProperty("--pin-y", `${pin.y.toFixed(1)}px`);
        box.toggleAttribute("data-arrived", progress >= 1);
        // 札が画面の右からはみ出すときは、線の左側に寄せる
        const label = box.querySelector<HTMLElement>(".footer-pin");
        box.toggleAttribute("data-flip", !!label && pin.x + label.offsetWidth / 2 > width - 16);
      }
    };

    // 最初に一度だけ描き始める（道・点・図の線）
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const dur = variant === "hero" ? 1600 : 2200;
      const delay = variant === "hero" ? 500 : 0;
      const t = Math.min(1, Math.max(0, (now - t0 - delay) / dur));
      progress = easeInOut(t);
      paint();
      raf = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (started) return;
      started = true;
      raf = requestAnimationFrame(tick);
    };

    // 最初の画面：その区画をどこまでスクロールしたか（0〜1）で街を描き変える。
    // 値は --p として区画にも渡し、文字の退き方を CSS で決める
    const hero = variant === "hero" ? (canvas.closest(".hero") as HTMLElement | null) : null;
    // 値が変わらないとき（区画を通り過ぎたあと・手前にいるとき）は描き直さない
    const readScroll = () => {
      if (!hero) return false;
      const r = hero.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const next = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      if (next === scroll && hero.style.getPropertyValue("--p")) return false;
      scroll = next;
      hero.style.setProperty("--p", scroll.toFixed(4));
      hero.toggleAttribute("data-gone", scroll > 0.42);
      return true;
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (readScroll() && !raf) paint();
      });
    };

    readScroll();
    paint();
    const ro = new ResizeObserver(() => {
      readScroll();
      paint();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          io.disconnect();
        }
      },
      { threshold: variant === "hero" ? 0 : 0.35 },
    );
    if (!reduce) io.observe(canvas);
    if (hero && !reduce) window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [variant]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
