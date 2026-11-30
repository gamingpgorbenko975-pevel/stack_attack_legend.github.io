import { getSprites } from '../sprites';
import type { WarehouseGame } from './engine';
import { W_CELL, W_COLS, W_FLOOR, W_HEIGHT, W_LEFT, W_TOP, W_WIDTH, WORKER_H, WORKER_W, type CargoKind, type Worker } from './types';

const backgrounds = new Map<number, HTMLCanvasElement>();
const ACCENTS = ['#F4BE57', '#90C0D1', '#F29458', '#B7A1E7'];

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function text(ctx: CanvasRenderingContext2D, content: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left'): void {
  ctx.font = `${size}px "Press Start 2P", monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(content, x, y);
}

function backdrop(area: number): HTMLCanvasElement {
  const cached = backgrounds.get(area);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = W_WIDTH;
  c.height = W_HEIGHT;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const accent = ACCENTS[area];
  const sky = ctx.createLinearGradient(0, 0, 0, W_HEIGHT);
  sky.addColorStop(0, area === 3 ? '#141C30' : '#263B40');
  sky.addColorStop(1, '#18282B');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W_WIDTH, W_HEIGHT);
  for (let y = 78; y < W_FLOOR; y += 28) {
    block(ctx, 0, y, W_WIDTH, 1, '#213437');
    for (let x = (y / 28 % 2) * 28; x < W_WIDTH; x += 56) block(ctx, x, y, 1, 28, '#213437');
  }
  for (const x of [36, 184, 332]) {
    block(ctx, x, 68, 12, 332, '#142326');
    block(ctx, x + 1, 70, 2, 330, '#405452');
    for (let y = 90; y < 380; y += 58) {
      block(ctx, x - 2, y, 16, 5, '#17282D');
      block(ctx, x + 1, y + 1, 2, 2, '#76847A');
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = 65 + i * 94;
    block(ctx, x, 104, 64, 92, '#101F25');
    const light = ctx.createLinearGradient(0, 104, 0, 198);
    light.addColorStop(0, area === 3 ? '#46647D' : '#B99B62');
    light.addColorStop(1, '#31484B');
    ctx.fillStyle = light;
    ctx.fillRect(x + 3, 107, 58, 86);
    block(ctx, x + 30, 106, 3, 88, '#233438');
    for (let y = 127; y < 190; y += 22) block(ctx, x + 2, y, 60, 3, '#233438');
  }
  block(ctx, 57, 239, 270, 7, '#15292C');
  block(ctx, 57, 239, 270, 1, '#385553');
  for (let i = 0; i < 7; i++) {
    block(ctx, 65 + i * 37, 247, 25, 68, '#1B3131');
    for (let j = 0; j < 4; j++) block(ctx, 68 + i * 37, 252 + j * 13, 19, 1, '#294441');
  }
  block(ctx, 0, 325, W_WIDTH, 4, '#44645D');
  block(ctx, 0, 329, W_WIDTH, 71, '#1B3433');
  for (const x of [10, 342]) {
    block(ctx, x, 331, 32, 69, '#101D21');
    block(ctx, x + 2, 333, 28, 66, '#27443D');
    block(ctx, x + 26, 364, 3, 2, '#94A28B');
    block(ctx, x + 6, 337, 20, 9, '#66A188');
    block(ctx, x + 10, 340, 12, 2, '#DDE4B8');
  }
  block(ctx, W_LEFT - 3, W_TOP, 2, W_FLOOR - W_TOP, '#5B6C55');
  block(ctx, W_LEFT + W_COLS * W_CELL + 1, W_TOP, 2, W_FLOOR - W_TOP, '#5B6C55');
  block(ctx, 0, W_FLOOR, W_WIDTH, 32, '#111C20');
  block(ctx, 0, W_FLOOR, W_WIDTH, 3, '#899383');
  for (let x = W_LEFT; x < W_LEFT + W_COLS * W_CELL; x += 14) {
    block(ctx, x, W_FLOOR, 7, 4, '#E8B655');
    block(ctx, x + 7, W_FLOOR, 7, 4, '#202D2B');
  }
  for (let col = 0; col < W_COLS; col++) text(ctx, String(col + 1).padStart(2, '0'), W_LEFT + (col + 0.5) * W_CELL, 414, 5, '#698078', 'center');
  block(ctx, 10, 9, 364, 9, '#121E23');
  block(ctx, 10, 9, 364, 2, '#778C84');
  for (let x = 17; x < W_WIDTH - 12; x += 20) block(ctx, x, 13, 2, 2, '#687A70');
  block(ctx, 10, 18, 364, 3, '#3D524B');
  for (const x of [79, 302]) {
    block(ctx, x, 20, 2, 55, '#16282C');
    block(ctx, x - 8, 75, 18, 3, '#142429');
    block(ctx, x - 6, 78, 14, 3, accent);
    const light = ctx.createLinearGradient(0, 80, 0, 335);
    light.addColorStop(0, area === 3 ? 'rgba(140,166,233,0.12)' : 'rgba(255,215,140,0.13)');
    light.addColorStop(1, 'rgba(255,215,140,0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x - 6, 81);
    ctx.lineTo(x + 8, 81);
    ctx.lineTo(x + 80, 340);
    ctx.lineTo(x - 80, 340);
    ctx.fill();
  }
  backgrounds.set(area, c);
  return c;
}

export function drawWarehouseWorker(ctx: CanvasRenderingContext2D, p: Worker, time: number): void {
  if (p.invulnerable > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.42;
  ctx.save();
  const x = Math.round(p.visualX);
  const y = Math.round(p.y);
  ctx.translate(x + WORKER_W / 2, y);
  ctx.scale(p.facing, 1);
  const walk = p.moving && p.grounded ? Math.floor(time * 10) % 2 : 0;
  block(ctx, -8, 1, 16, 6, '#181D25');
  block(ctx, -5, 0, 10, 2, '#FFE3A4');
  block(ctx, -7, 2, 14, 4, '#F4B93D');
  block(ctx, -8, 5, 18, 2, '#FFE085');
  block(ctx, -2, 1, 2, 4, '#FFF0BF');
  block(ctx, -5, 7, 11, 6, '#DE9F6B');
  block(ctx, -5, 7, 2, 3, '#80583A');
  block(ctx, 5, 9, 2, 3, '#F0BC85');
  block(ctx, 3, 8, 2, 2, '#132A34');
  block(ctx, 1, 12, 5, 1, '#835A45');
  block(ctx, -6, 13, 12, 7, '#3B9B9C');
  block(ctx, -3, 13, 2, 7, '#F5D275');
  block(ctx, 3, 13, 2, 7, '#F5D275');
  block(ctx, -6, 18, 12, 2, '#F5D275');
  if (p.grabbed !== null) {
    block(ctx, 6, 14, 6, 3, '#24737B');
    block(ctx, 10, 14, 3, 4, '#F3C18A');
  } else {
    block(ctx, 5, 14, 3, 5, '#27808A');
    block(ctx, 6 + walk, 18, 3, 2, '#F3C18A');
  }
  block(ctx, -5, 20, 10, 3, '#234C65');
  block(ctx, -5 - walk, 22, 4, 3 - walk, '#172C3B');
  block(ctx, 2 + walk, 22, 4, 3, '#172C3B');
  block(ctx, -6 - walk, 24 - walk, 6, 1, '#ADB49F');
  block(ctx, 2 + walk, 24, 6, 1, '#ADB49F');
  ctx.restore();
  ctx.globalAlpha = 1;
}

function bombSpark(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  block(ctx, x + 19, y + 4, 3, 3, Math.floor(time * 16) % 2 ? '#FFE14D' : '#FF7A1A');
}

function cargo(ctx: CanvasRenderingContext2D, kind: CargoKind, x: number, y: number, fuse = -1, time = 0): void {
  ctx.drawImage(getSprites().crates[kind], Math.round(x), Math.round(y), W_CELL, W_CELL);
  if (kind === 'bomb') {
    bombSpark(ctx, x, y, time);
    if (fuse > 0 && fuse < 0.9) block(ctx, x, y, W_CELL, W_CELL, `rgba(255,255,255,${0.16 + 0.3 * Math.abs(Math.sin(time * 28))})`);
  }
  if (kind === 'steel') {
    block(ctx, x + 8, y + 11, 12, 10, '#273844');
    block(ctx, x + 10, y + 6, 8, 3, '#D1DCDD');
    block(ctx, x + 9, y + 8, 3, 5, '#D1DCDD');
    block(ctx, x + 16, y + 8, 3, 5, '#D1DCDD');
    block(ctx, x + 13, y + 14, 2, 4, '#EAC364');
  }
}

export function renderWarehouse(ctx: CanvasRenderingContext2D, game: WarehouseGame, time: number): void {
  const accent = ACCENTS[game.cfg.area];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W_WIDTH, W_HEIGHT);
  if (game.shake > 0.1) ctx.translate(Math.round(Math.sin(time * 53) * game.shake / 2), Math.round(Math.cos(time * 47) * game.shake / 2));
  ctx.drawImage(backdrop(game.cfg.area), 0, 0);
  text(ctx, `SECTOR 0${game.cfg.area + 1}`, W_WIDTH / 2, 217, 9, '#42615A', 'center');
  for (let i = 0; i < 16; i++) {
    const x = (i * 97 + Math.sin(time * 0.25 + i) * 7) % W_WIDTH;
    const y = 96 + ((i * 37 + time * 3) % 250);
    block(ctx, x, y, 1, 1, 'rgba(231,208,154,0.18)');
  }
  const c = game.crane;
  const tx = W_LEFT + c.target * W_CELL;
  if (c.timer <= 1.05 && game.phase !== 'intro') {
    const blink = (Math.sin(time * 12) + 1) / 2;
    block(ctx, tx, W_TOP, W_CELL, W_FLOOR - W_TOP, `rgba(241,161,66,${0.04 + blink * 0.07})`);
    block(ctx, tx, W_FLOOR - 3, W_CELL, 3, '#EF995B');
    ctx.fillStyle = '#FFCE70';
    ctx.beginPath();
    ctx.moveTo(tx + 7, W_TOP + 6);
    ctx.lineTo(tx + 21, W_TOP + 6);
    ctx.lineTo(tx + 14, W_TOP + 15);
    ctx.fill();
  }
  for (const b of game.boxes) {
    block(ctx, b.visualX + 2, b.y + W_CELL - 2, W_CELL, 5, 'rgba(0,0,0,0.18)');
    cargo(ctx, b.kind, b.visualX, b.y, b.fuse, time);
    if (game.clearing.some((r) => Math.abs(b.y - (W_FLOOR - (r + 1) * W_CELL)) < 0.2)) {
      block(ctx, b.visualX, b.y, W_CELL, W_CELL, `rgba(255,236,159,${0.35 + 0.4 * Math.sin(game.phaseTime * 26) ** 2})`);
    }
    if (b.flash) block(ctx, b.visualX, b.y, W_CELL, W_CELL, 'rgba(255,112,82,0.38)');
    if (game.worker.grabbed === b.id) {
      ctx.strokeStyle = '#9CE0CC';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(b.visualX) - 1, Math.round(b.y) - 1, W_CELL + 2, W_CELL + 2);
    }
  }
  const p = game.worker;
  block(ctx, p.visualX - 1, p.y + WORKER_H - 1, WORKER_W + 2, 2, 'rgba(0,0,0,0.35)');
  drawWarehouseWorker(ctx, p, time);
  if (p.invulnerable > 0) {
    ctx.strokeStyle = 'rgba(154,224,205,0.5)';
    ctx.strokeRect(Math.round(p.visualX - 4), Math.round(p.y - 4), WORKER_W + 8, WORKER_H + 8);
  }
  block(ctx, c.x - 20, 17, 40, 11, '#111B21');
  block(ctx, c.x - 18, 19, 36, 7, accent);
  for (let i = 0; i < 5; i++) block(ctx, c.x - 16 + i * 7, 19, 3, 7, '#33372C');
  block(ctx, c.x - 12, 13, 5, 5, '#8C9690');
  block(ctx, c.x + 7, 13, 5, 5, '#8C9690');
  block(ctx, c.x - 1, 28, 2, 15, '#84978C');
  block(ctx, c.x - 4, 42, 7, 3, '#B7C2AF');
  const pieceLeft = c.x - (c.piece.w * W_CELL) / 2;
  if (c.piece.w > 1) {
    ctx.strokeStyle = '#5A6A60';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x, 44);
    ctx.lineTo(pieceLeft + 4, 50);
    ctx.moveTo(c.x, 44);
    ctx.lineTo(pieceLeft + c.piece.w * W_CELL - 4, 50);
    ctx.stroke();
  }
  for (const cell of c.piece.cells) {
    const cx = pieceLeft + cell.dx * W_CELL;
    const cy = 48 + cell.dy * W_CELL;
    cargo(ctx, cell.kind, cx, cy);
    if (cell.kind === 'bomb') bombSpark(ctx, cx, cy, time);
  }
  block(ctx, c.x - 14, 80, 28, 3, '#0D1C20');
  block(ctx, c.x - 14, 80, Math.max(0, 28 * Math.min(1, c.timer / game.cfg.interval)), 3, c.timer < 1.05 ? '#EA8F58' : '#91BDA5');
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.min(1, pt.life * 3);
    block(ctx, pt.x, pt.y, 2, 2, pt.color);
  }
  ctx.globalAlpha = 1;
  if (game.messageTime > 0) {
    const width = Math.min(348, game.message.length * 8 + 18);
    block(ctx, (W_WIDTH - width) / 2, 275, width, 22, 'rgba(12,24,29,0.9)');
    text(ctx, game.message, W_WIDTH / 2, 286, 8, game.message.startsWith('РЯД') ? '#AFDFC0' : '#F4CB87', 'center');
  }
  if (game.flash > 0) block(ctx, 0, 0, W_WIDTH, W_HEIGHT, `rgba(255,238,200,${Math.min(0.5, game.flash)})`);
  if (game.phase === 'hurt') block(ctx, 0, 0, W_WIDTH, W_HEIGHT, 'rgba(154,48,38,0.2)');
  ctx.restore();
}

let portrait: string | null = null;
export function warehouseWorkerPortrait(): string {
  if (portrait) return portrait;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  drawWarehouseWorker(ctx, { x: 6, visualX: 6, y: 4, vy: 0, facing: 1, grounded: true, moving: false, invulnerable: 0, grabbed: null }, 0);
  portrait = canvas.toDataURL();
  return portrait;
}