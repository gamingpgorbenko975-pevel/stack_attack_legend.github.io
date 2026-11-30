import type { Game } from './engine';
import { WORLDS } from './levels';
import { BOMB_SPARK, getSprites, type Sprites } from './sprites';
import {
  CANVAS_H,
  CANVAS_W,
  CELL,
  CRATE_HANG_Y,
  FIELD_BOTTOM,
  FIELD_TOP,
  RAIL_Y,
  ROWS,
  type WorldInfo,
} from './types';

const fract = (x: number) => x - Math.floor(x);
const rnd = (i: number) => fract(Math.sin(i * 12.9898 + 78.233) * 43758.5453);
let darkLayer: HTMLCanvasElement | null = null;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function tri(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function dune(
  ctx: CanvasRenderingContext2D,
  baseY: number,
  amp: number,
  f1: number,
  p1: number,
  f2: number,
  p2: number,
  par: number,
): void {
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H);
  for (let x = -8; x <= CANVAS_W + 8; x += 4) {
    const sx = x - par;
    const y = baseY + Math.sin(sx * f1 + p1) * amp + Math.sin(sx * f2 + p2) * amp * 0.5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(CANVAS_W + 8, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

function gear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, teeth: number, rot: number, color: string, hole: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.rotate((Math.PI * 2) / teeth);
    ctx.fillRect(-3, -r - 5, 6, 7);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillRect(-2, -r * 0.78, 4, r * 0.3);
  }
  ctx.restore();
}

function windows(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  color: string,
  alpha: number,
  seed: number,
  t: number,
  blink: boolean,
): void {
  for (let gy = 0; gy + 3 < bh && gy < 110; gy += 7) {
    for (let gx = 0; gx + 2 < bw; gx += 6) {
      const h = rnd(seed + gx * 3 + gy * 7);
      if (h > 0.55) continue;
      if (blink && h < 0.07 && Math.sin(t * 2 + gx + gy) < 0) continue;
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * (0.7 + 0.3 * rnd(seed + gx + gy));
      ctx.fillRect(bx + 3 + gx, by + 4 + gy, 2, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function drawHarbor(ctx: CanvasRenderingContext2D, w: WorldInfo, t: number, par: number): void {
  ctx.fillStyle = 'rgba(255,241,184,0.22)';
  circle(ctx, 250, 70, 32);
  ctx.fillStyle = '#FFF1B8';
  circle(ctx, 250, 70, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const x = ((t * 7 + i * 95) % 420) - 60 + par * 0.5;
    const y = 34 + (i % 2) * 26 + i * 5;
    ctx.fillRect(x, y, 30, 6);
    ctx.fillRect(x + 6, y - 5, 16, 6);
    ctx.fillRect(x - 6, y + 5, 42, 4);
  }
  ctx.fillStyle = w.mid;
  ctx.fillRect(0, 250, CANVAS_W, 170);
  ctx.fillStyle = w.far;
  ctx.fillRect(0, 250, CANVAS_W, 2);
  for (let k = 0; k < 9; k++) {
    const y = 258 + k * 14;
    ctx.fillStyle = `rgba(255,255,255,${0.08 + 0.04 * Math.sin(k * 1.7 + t * 2)})`;
    const off = -((t * (14 + k * 2)) % 28);
    for (let x = off; x < CANVAS_W; x += 28) ctx.fillRect(Math.round(x + par), y, 12, 1);
  }
  const sx = 24 + par * 1.5;
  ctx.fillStyle = w.far;
  ctx.fillRect(sx, 236, 84, 12);
  ctx.fillRect(sx + 30, 222, 22, 14);
  ctx.fillRect(sx + 36, 214, 6, 8);
  ctx.fillRect(sx + 12, 210, 1, 26);
  ctx.fillRect(sx + 8, 214, 9, 2);
  for (let i = 0; i < 3; i++) {
    const cx = 150 + i * 62 + par * 2;
    ctx.fillStyle = w.far;
    ctx.fillRect(cx, 180, 3, 70);
    ctx.fillRect(cx - 20, 180, 48, 3);
    ctx.fillRect(cx - 20, 183, 10, 3);
    ctx.fillRect(cx + 25, 183, 1, 22);
    ctx.fillRect(cx + 23, 205, 5, 3);
  }
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 3; i++) {
    const gx = ((t * 22 + i * 130) % 440) - 60;
    const gy = 96 + i * 26 + Math.sin(t * 2 + i) * 6;
    const flap = Math.sin(t * 9 + i * 2) > 0 ? 0 : 1;
    ctx.fillRect(gx, gy + flap, 3, 1);
    ctx.fillRect(gx + 3, gy, 3, 1);
    ctx.fillRect(gx + 6, gy + flap, 3, 1);
  }
}

function drawDesert(ctx: CanvasRenderingContext2D, w: WorldInfo, t: number, par: number): void {
  ctx.fillStyle = 'rgba(255,244,194,0.25)';
  circle(ctx, 96, 72, 42);
  ctx.fillStyle = '#FFF4C2';
  circle(ctx, 96, 72, 26);
  const px = par * 2;
  ctx.fillStyle = w.far;
  tri(ctx, 196 + px, 300, 252 + px, 176, 308 + px, 300);
  ctx.fillStyle = w.mid;
  tri(ctx, 252 + px, 176, 308 + px, 300, 330 + px, 300);
  ctx.fillStyle = '#E9B57A';
  tri(ctx, 100 + px, 300, 142 + px, 212, 184 + px, 300);
  ctx.fillStyle = w.far;
  tri(ctx, 142 + px, 212, 184 + px, 300, 200 + px, 300);
  ctx.fillStyle = w.mid;
  dune(ctx, 300, 14, 0.02, 1, 0.05, 0, par * 1.2);
  ctx.fillStyle = w.near;
  dune(ctx, 342, 12, 0.03, 3, 0.07, 2, par * 2);
  const cx = 36 + par * 1.5;
  ctx.fillStyle = w.near;
  ctx.fillRect(cx, 290, 6, 30);
  ctx.fillRect(cx - 8, 300, 8, 4);
  ctx.fillRect(cx - 8, 292, 4, 10);
  ctx.fillRect(cx + 6, 304, 8, 4);
  ctx.fillRect(cx + 10, 296, 4, 10);
  const tx = ((t * 36) % 440) - 60;
  const ty = 338 - Math.abs(Math.sin(t * 3)) * 9;
  ctx.strokeStyle = w.near;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(tx, ty, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tx, ty, 3, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFactory(ctx: CanvasRenderingContext2D, w: WorldInfo, t: number, par: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 6; i++) ctx.fillRect(i * 56, 0, 2, CANVAS_H);
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 104;
    const y = 48;
    ctx.fillStyle = w.near;
    ctx.fillRect(x - 3, y - 3, 56, 44);
    const glow = ctx.createLinearGradient(0, y, 0, y + 38);
    glow.addColorStop(0, 'rgba(255,138,43,0.55)');
    glow.addColorStop(1, 'rgba(255,138,43,0.08)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, 50, 38);
    ctx.fillStyle = w.near;
    ctx.fillRect(x + 24, y, 2, 38);
    ctx.fillRect(x, y + 18, 50, 2);
  }
  ctx.fillStyle = w.mid;
  ctx.fillRect(0, 22, CANVAS_W, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 24, CANVAS_W, 2);
  ctx.fillStyle = w.near;
  for (let x = 20; x < CANVAS_W; x += 64) ctx.fillRect(x, 20, 8, 14);
  ctx.fillStyle = w.mid;
  ctx.fillRect(296, 22, 10, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(298, 22, 2, 380);
  for (let k = 0; k < 5; k++) {
    const ph = fract(t * 0.35 + k * 0.2);
    const px = 150 + Math.sin(t + k) * 6;
    const py = 18 - ph * 40;
    ctx.fillStyle = `rgba(220,230,240,${0.35 * (1 - ph)})`;
    circle(ctx, px, py, 4 + ph * 8);
  }
  gear(ctx, 262 + par, 150, 24, 8, t * 0.7, w.mid, w.near);
  gear(ctx, 226 + par, 170, 15, 6, -t * 1.05 + 0.35, w.near, w.mid);
  ctx.fillStyle = w.near;
  ctx.fillRect(24, 200, 64, 64);
  ctx.fillStyle = '#0E1418';
  ctx.fillRect(40, 218, 32, 32);
  const heat = 0.45 + 0.3 * Math.sin(t * 3.1);
  ctx.fillStyle = `rgba(255,138,43,${heat})`;
  ctx.fillRect(43, 221, 26, 26);
  ctx.fillStyle = `rgba(255,230,150,${heat * 0.8})`;
  ctx.fillRect(49, 230, 14, 12);
  for (let k = 0; k < 6; k++) {
    const ph = fract(t * 0.8 + k * 0.37);
    const sx = 56 + Math.sin(k * 3.1 + t * 2) * 10;
    const sy = 222 - ph * 60;
    ctx.fillStyle = `rgba(255,220,120,${1 - ph})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
}

function drawNight(ctx: CanvasRenderingContext2D, w: WorldInfo, t: number, par: number): void {
  for (let i = 0; i < 46; i++) {
    const sx = rnd(i) * CANVAS_W;
    const sy = rnd(i + 100) * 230;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i));
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(sx, sy, rnd(i + 50) > 0.8 ? 2 : 1, rnd(i + 50) > 0.8 ? 2 : 1);
  }
  ctx.fillStyle = 'rgba(255,246,213,0.12)';
  circle(ctx, 262, 62, 28);
  ctx.fillStyle = '#FFF6D5';
  circle(ctx, 262, 62, 16);
  ctx.fillStyle = '#E8DDB5';
  circle(ctx, 256, 58, 3);
  circle(ctx, 267, 67, 4);
  circle(ctx, 266, 56, 2);
  for (let i = 0; i < 11; i++) {
    const bw = 22 + rnd(i) * 16;
    const bh = 50 + rnd(i + 7) * 90;
    const bx = i * 32 - 12 + par * 1.5;
    const by = 300 - bh;
    ctx.fillStyle = w.far;
    ctx.fillRect(bx, by, bw, bh + 120);
    windows(ctx, bx, by, bw, bh, w.accent, 0.35, i, t, false);
  }
  for (let i = 0; i < 9; i++) {
    const bw = 30 + rnd(i + 20) * 20;
    const bh = 40 + rnd(i + 30) * 70;
    const bx = i * 40 - 16 + par * 2.5;
    const by = 360 - bh;
    ctx.fillStyle = w.mid;
    ctx.fillRect(bx, by, bw, bh + 80);
    windows(ctx, bx, by, bw, bh, w.accent, 0.55, i + 40, t, true);
  }
  const ang = -Math.PI / 2 + Math.sin(t * 0.5) * 0.7;
  ctx.fillStyle = 'rgba(255,241,184,0.08)';
  ctx.beginPath();
  ctx.moveTo(236, 172);
  ctx.lineTo(236 + Math.cos(ang - 0.08) * 260, 172 + Math.sin(ang - 0.08) * 260);
  ctx.lineTo(236 + Math.cos(ang + 0.08) * 260, 172 + Math.sin(ang + 0.08) * 260);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = w.far;
  ctx.fillRect(235, 150, 1, 22);
  ctx.fillStyle = Math.sin(t * 4) > 0 ? '#FF5A4A' : 'rgba(255,90,74,0.25)';
  ctx.fillRect(234, 168, 3, 3);
}

function drawBackground(ctx: CanvasRenderingContext2D, w: WorldInfo, game: Game, t: number): void {
  const par = (game.crane.x - CANVAS_W / 2) * 0.05;
  const g = ctx.createLinearGradient(0, 0, 0, FIELD_BOTTOM + 30);
  g.addColorStop(0, w.skyTop);
  g.addColorStop(1, w.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  switch (w.key) {
    case 'harbor':
      drawHarbor(ctx, w, t, par);
      break;
    case 'desert':
      drawDesert(ctx, w, t, par);
      break;
    case 'factory':
      drawFactory(ctx, w, t, par);
      break;
    default:
      drawNight(ctx, w, t, par);
  }
}

function drawStructure(ctx: CanvasRenderingContext2D, game: Game, w: WorldInfo): void {
  const fl = game.fieldLeft;
  const fr = game.fieldRight;
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.fillRect(fl - 10, FIELD_TOP - 6, fr - fl + 20, ROWS * CELL + 6);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  for (let c = 0; c <= game.cfg.width; c++) {
    for (let r = 0; r <= ROWS; r++) {
      ctx.fillRect(fl + c * CELL - 1, FIELD_BOTTOM - r * CELL - 1, 2, 2);
    }
  }
  ctx.fillStyle = w.near;
  ctx.fillRect(fl - 13, FIELD_TOP - 14, 7, ROWS * CELL + 14);
  ctx.fillRect(fr + 6, FIELD_TOP - 14, 7, ROWS * CELL + 14);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(fl - 13, FIELD_TOP - 14, 2, ROWS * CELL + 14);
  ctx.fillRect(fr + 6, FIELD_TOP - 14, 2, ROWS * CELL + 14);
  ctx.fillStyle = w.near;
  for (let y = FIELD_TOP + 10; y < FIELD_BOTTOM - 20; y += 64) {
    ctx.fillRect(fl - 16, y, 13, 3);
    ctx.fillRect(fr + 3, y, 13, 3);
  }
  ctx.fillStyle = w.ground;
  ctx.fillRect(0, FIELD_BOTTOM, CANVAS_W, CANVAS_H - FIELD_BOTTOM);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, FIELD_BOTTOM, CANVAS_W, 4);
  for (let x = 0; x < CANVAS_W; x += 16) {
    ctx.fillStyle = w.accent;
    ctx.fillRect(x, FIELD_BOTTOM, 8, 4);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, FIELD_BOTTOM + 4, CANVAS_W, 2);
  ctx.fillStyle = '#2B2B2B';
  ctx.fillRect(4, 0, 6, RAIL_Y - 3);
  ctx.fillRect(310, 0, 6, RAIL_Y - 3);
  ctx.fillRect(0, 0, CANVAS_W, 3);
  ctx.fillRect(0, RAIL_Y - 3, CANVAS_W, 7);
  ctx.fillStyle = '#6A6A6A';
  ctx.fillRect(0, RAIL_Y - 3, CANVAS_W, 1);
  ctx.fillStyle = '#8A8A8A';
  for (let x = 6; x < CANVAS_W; x += 16) ctx.fillRect(x, RAIL_Y + 1, 2, 2);
}

function drawCrates(ctx: CanvasRenderingContext2D, game: Game, t: number, sp: Sprites): void {
  const sprites = sp.crates;
  for (let c = 0; c < game.columns.length; c++) {
    const col = game.columns[c];
    for (let r = 0; r < col.length; r++) {
      const cr = col[r];
      const x = game.fieldLeft + c * CELL;
      const y = FIELD_BOTTOM - (r + 1) * CELL;
      const img = sprites[cr.kind];
      const bump = game.bumps.find((b) => b.col === c && b.row === r);
      if (bump) {
        const k = Math.min(1, bump.t / 0.18);
        ctx.save();
        ctx.translate(x + 16, y + 32);
        ctx.scale(1.14 - 0.14 * k, 0.8 + 0.2 * k);
        ctx.drawImage(img, -16, -32);
        ctx.restore();
      } else {
        ctx.drawImage(img, x, y);
      }
      if (cr.kind === 'bomb' && cr.fuse > 0) {
        ctx.fillStyle = Math.floor(t * 16) % 2 ? '#FFE14D' : '#FF7A1A';
        ctx.fillRect(x + BOMB_SPARK.x, y + BOMB_SPARK.y, 3, 3);
        if (cr.fuse < 0.8) {
          ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.35 * Math.abs(Math.sin(t * 28))})`;
          ctx.fillRect(x + 1, y + 1, 30, 30);
        }
      }
      if (game.clearingRows.includes(r)) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.55 * Math.abs(Math.sin(game.clearT * 22))})`;
        ctx.fillRect(x, y, CELL, CELL);
      }
    }
  }
}

function pieceLeft(x: number, w: number): number {
  return x - (w * CELL) / 2;
}

function drawSpark(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.fillStyle = Math.floor(t * 16) % 2 ? '#FFE14D' : '#FF7A1A';
  ctx.fillRect(x + BOMB_SPARK.x, y + BOMB_SPARK.y, 3, 3);
}

function drawCrane(ctx: CanvasRenderingContext2D, game: Game, t: number, sp: Sprites): void {
  const x = Math.round(game.crane.x);
  const p = game.carrying;
  const sway = Math.round(Math.sin(t * 5) * 1.5);
  if (p) {
    const left = pieceLeft(x, p.w) + sway;
    const cols = new Set<number>();
    for (const c of p.cells) {
      const col = game.colAt(left + c.dx * CELL + CELL / 2);
      if (col >= 0) cols.add(col);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    cols.forEach((col) => ctx.fillRect(game.fieldLeft + col * CELL, FIELD_TOP, CELL, ROWS * CELL));
  }
  ctx.strokeStyle = game.overEdge ? '#E8574A' : '#1A1A1A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, RAIL_Y + 11);
  ctx.lineTo(x, 36);
  ctx.stroke();
  ctx.drawImage(sp.trolley, x - 20, RAIL_Y - 4);
  if (game.crane.warn && Math.floor(t * 12) % 2 === 0) {
    ctx.fillStyle = '#FFE14D';
    ctx.fillRect(x - 5, RAIL_Y + 5, 10, 6);
  }
  ctx.drawImage(sp.hook, x - 8, 34);
  if (p) {
    const left = pieceLeft(x, p.w) + sway;
    if (p.w > 1) {
      ctx.strokeStyle = '#2A2A2A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(left + 5, CRATE_HANG_Y + 1);
      ctx.moveTo(x, 44);
      ctx.lineTo(left + p.w * CELL - 5, CRATE_HANG_Y + 1);
      ctx.stroke();
    }
    for (const c of p.cells) {
      const cx = left + c.dx * CELL;
      const cy = CRATE_HANG_Y + c.dy * CELL;
      ctx.drawImage(sp.crates[c.kind], cx, cy);
      if (c.kind === 'bomb') drawSpark(ctx, cx, cy, t);
    }
    if (game.cfg.autoDrop > 0 && game.phase === 'playing') {
      const ratio = Math.max(0, Math.min(1, game.holdT / game.cfg.autoDrop));
      const bw = p.w * CELL - 4;
      const by = CRATE_HANG_Y + p.h * CELL + 3;
      ctx.fillStyle = 'rgba(11,15,20,0.85)';
      ctx.fillRect(left + 2, by, bw, 5);
      ctx.fillStyle =
        ratio < 0.3 ? (Math.floor(t * 10) % 2 ? '#E8574A' : '#FF8A7A') : ratio < 0.6 ? '#F2B134' : '#5BBF6A';
      ctx.fillRect(left + 3, by + 1, Math.max(0, (bw - 2) * ratio), 3);
    }
  }
  if (game.cfg.mods.includes('dark')) {
    ctx.fillStyle = '#FFF6D5';
    ctx.fillRect(x - 2, RAIL_Y + 12, 4, 3);
  }
}

function drawChute(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const sw = Math.round(Math.sin(t * 3 + x * 0.1) * 2);
  const cx = x + 16 + sw;
  const top = y - 30;
  ctx.strokeStyle = '#E6ECF2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 1);
  ctx.lineTo(cx - 14, top + 10);
  ctx.moveTo(x + 29, y + 1);
  ctx.lineTo(cx + 14, top + 10);
  ctx.moveTo(x + 16, y + 1);
  ctx.lineTo(cx, top + 10);
  ctx.stroke();
  ctx.fillStyle = '#E8574A';
  ctx.fillRect(cx - 8, top, 16, 2);
  ctx.fillRect(cx - 12, top + 2, 24, 2);
  ctx.fillRect(cx - 15, top + 4, 30, 3);
  ctx.fillRect(cx - 16, top + 7, 32, 3);
  ctx.fillStyle = '#F5E9C9';
  ctx.fillRect(cx - 6, top + 1, 4, 9);
  ctx.fillRect(cx + 3, top + 1, 4, 9);
  ctx.fillStyle = '#FFB3A8';
  ctx.fillRect(cx - 10, top + 2, 4, 1);
  ctx.fillStyle = '#8A2A20';
  ctx.fillRect(cx - 16, top + 10, 32, 1);
}

function drawFalling(ctx: CanvasRenderingContext2D, game: Game, sp: Sprites, t: number): void {
  const f = game.falling;
  if (f) {
    const p = f.piece;
    const left = pieceLeft(f.x, p.w);
    let d = Infinity;
    const ghost: { col: number; dy: number }[] = [];
    for (const c of p.cells) {
      const col = game.colAt(left + c.dx * CELL + CELL / 2);
      if (col < 0) continue;
      const top = FIELD_BOTTOM - game.columns[col].length * CELL;
      d = Math.min(d, top - (f.y + (c.dy + 1) * CELL));
      ghost.push({ col, dy: c.dy });
    }
    if (d < Infinity && d > 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (const g of ghost) ctx.fillRect(game.fieldLeft + g.col * CELL + 2, f.y + d + g.dy * CELL + 2, CELL - 4, CELL - 4);
    }
    for (const c of p.cells) {
      const img = sp.crates[c.kind];
      const cx = Math.round(left + c.dx * CELL);
      const cy = Math.round(f.y + c.dy * CELL);
      ctx.globalAlpha = 0.12;
      ctx.drawImage(img, cx, cy - 14);
      ctx.globalAlpha = 0.25;
      ctx.drawImage(img, cx, cy - 7);
      ctx.globalAlpha = 1;
      ctx.drawImage(img, cx, cy);
      if (c.kind === 'bomb') drawSpark(ctx, cx, cy, t);
    }
  }
  for (const l of game.loose) {
    const lx = Math.round(l.x - 16);
    const ly = Math.round(l.y);
    if (l.chute) drawChute(ctx, lx, ly, t);
    ctx.drawImage(sp.crates[l.kind], lx, ly);
    if (l.kind === 'bomb') drawSpark(ctx, lx, ly, t);
  }
}

function drawSkyWarn(ctx: CanvasRenderingContext2D, game: Game, t: number): void {
  for (const w of game.skyWarns) {
    const x = game.fieldLeft + w.col * CELL;
    ctx.fillStyle = `rgba(255,209,102,${0.07 + 0.07 * Math.abs(Math.sin(t * 8))})`;
    ctx.fillRect(x, FIELD_TOP, CELL, ROWS * CELL);
    if (Math.floor(t * 6) % 2 === 0) {
      ctx.fillStyle = '#0B0F14';
      tri(ctx, x + 6, FIELD_TOP + 3, x + 26, FIELD_TOP + 3, x + 16, FIELD_TOP + 17);
      ctx.fillStyle = '#FFD166';
      tri(ctx, x + 9, FIELD_TOP + 5, x + 23, FIELD_TOP + 5, x + 16, FIELD_TOP + 14);
    }
  }
}

function drawLaser(ctx: CanvasRenderingContext2D, game: Game, t: number): void {
  if (game.laserRow < 0 || game.phase !== 'clearing') return;
  const y = FIELD_BOTTOM - (game.laserRow + 1) * CELL + 16;
  const k = Math.min(1, game.clearT / 0.12);
  const h = 5 + 7 * Math.abs(Math.sin(t * 40));
  const x0 = game.fieldLeft - 12;
  const w = (game.fieldRight - game.fieldLeft + 24) * k;
  ctx.fillStyle = 'rgba(180,140,255,0.5)';
  ctx.fillRect(x0, y - h, w, h * 2);
  ctx.fillStyle = '#FFE14D';
  ctx.fillRect(x0, y - 3, w, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x0, y - 1, w, 2);
}

function drawParticles(ctx: CanvasRenderingContext2D, game: Game): void {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.6);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawWind(ctx: CanvasRenderingContext2D, game: Game, t: number): void {
  const wv = game.wind;
  if (Math.abs(wv) < 1 || game.phase === 'paused') return;
  const dir = wv > 0 ? 1 : -1;
  const speed = Math.abs(wv) * 1.6 + 40;
  const span = CANVAS_W + 80;
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let k = 0; k < 8; k++) {
    let x = (t * speed * dir + k * 53) % span;
    if (x < 0) x += span;
    x -= 40;
    const y = 110 + k * 34 + Math.sin(t * 1.3 + k) * 5;
    ctx.fillRect(Math.round(x), Math.round(y), 12, 1);
    ctx.fillRect(Math.round(x - dir * 9), Math.round(y), 6, 1);
  }
}

function drawDark(ctx: CanvasRenderingContext2D, game: Game): void {
  if (!game.cfg.mods.includes('dark')) return;
  if (!darkLayer) {
    darkLayer = document.createElement('canvas');
    darkLayer.width = CANVAS_W;
    darkLayer.height = CANVAS_H;
  }
  const d = darkLayer.getContext('2d');
  if (!d) return;
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, CANVAS_W, CANVAS_H);
  d.fillStyle = 'rgba(4,8,16,0.74)';
  d.fillRect(0, 0, CANVAS_W, CANVAS_H);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x: number, y: number, r: number, a: number): void => {
    const g = d.createRadialGradient(x, y, r * 0.3, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.fillRect(x - r, y - r, r * 2, r * 2);
  };
  hole(game.crane.x, 64, 96, 1);
  if (game.falling) hole(game.falling.x, game.falling.y + 16 * game.falling.piece.h, 64 + 16 * (game.falling.piece.w - 1), 1);
  for (const l of game.loose) hole(l.x, l.y + 16, 46, 1);
  for (const w of game.skyWarns) hole(game.colCenter(w.col), FIELD_TOP + 10, 30, 1);
  hole(game.centerX, FIELD_TOP + 150, 210, 0.5);
  hole(game.centerX, FIELD_BOTTOM - 20, 160, 0.6);
  ctx.drawImage(darkLayer, 0, 0);
}

function drawPopups(ctx: CanvasRenderingContext2D, game: Game): void {
  if (game.popups.length === 0) return;
  ctx.font = '10px "Press Start 2P", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0B0F14';
  for (const p of game.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2.5);
    const x = Math.min(CANVAS_W - 4, Math.max(4, p.x));
    ctx.strokeText(p.text, x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawFlashes(ctx: CanvasRenderingContext2D, game: Game, t: number): void {
  const playing = game.phase === 'playing' || game.phase === 'clearing';
  if (playing && game.maxHeight >= ROWS - 2) {
    ctx.fillStyle = `rgba(232,87,74,${0.12 + 0.15 * Math.abs(Math.sin(t * 6))})`;
    ctx.fillRect(game.fieldLeft - 10, FIELD_TOP - 6, game.fieldRight - game.fieldLeft + 20, CELL + 6);
  }
  if (game.cfg.timeLimit > 0 && playing && game.timeLeft < 10) {
    ctx.strokeStyle = `rgba(232,87,74,${0.15 + 0.2 * Math.abs(Math.sin(t * 8))})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, CANVAS_W, CANVAS_H);
  }
  if (game.whiteFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${game.whiteFlash * 0.5})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  if (game.redFlash > 0) {
    const g = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 100, CANVAS_W / 2, CANVAS_H / 2, 300);
    g.addColorStop(0, 'rgba(232,87,74,0)');
    g.addColorStop(1, `rgba(232,87,74,${game.redFlash * 0.45})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
}

export function render(ctx: CanvasRenderingContext2D, game: Game, t: number): void {
  const w = WORLDS[game.cfg.world] ?? WORLDS[0];
  const sp = getSprites();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1;
  if (game.shake > 0.5) {
    ctx.translate(Math.round((Math.random() - 0.5) * game.shake), Math.round((Math.random() - 0.5) * game.shake));
  }
  drawBackground(ctx, w, game, t);
  drawStructure(ctx, game, w);
  drawCrates(ctx, game, t, sp);
  drawCrane(ctx, game, t, sp);
  drawFalling(ctx, game, sp, t);
  drawSkyWarn(ctx, game, t);
  drawLaser(ctx, game, t);
  drawParticles(ctx, game);
  drawWind(ctx, game, t);
  ctx.restore();
  drawDark(ctx, game);
  drawPopups(ctx, game);
  drawFlashes(ctx, game, t);
}
