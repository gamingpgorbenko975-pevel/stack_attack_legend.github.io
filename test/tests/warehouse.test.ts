import assert from 'node:assert/strict';
import { WarehouseGame } from '../src/game/warehouse/engine';
import { getWarehouseLevel, WAREHOUSE_LEVELS } from '../src/game/warehouse/levels';
import { validWarehouseSnapshot } from '../src/game/warehouse/storage';
import { W_CELL, W_COLS, W_FLOOR, W_LEFT, WORKER_H, WORKER_W, type WarehouseInput } from '../src/game/warehouse/types';

const sound = { sfx() {} };
const idle: WarehouseInput = { left: false, right: false, grab: false };
let passed = 0;

function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (error) { console.error(`FAIL ${name}`); throw error; }
}

function advance(game: WarehouseGame, seconds: number, input = idle) {
  for (let i = 0; i < Math.ceil(seconds * 120); i++) game.update(1 / 120, input);
}

function fresh(level = 1) {
  const g = new WarehouseGame(getWarehouseLevel(level), sound);
  g.boxes = [];
  g.crane.timer = 9;
  g.start();
  return g;
}

function beside(game: WarehouseGame, col: number) {
  game.worker.x = W_LEFT + col * W_CELL - WORKER_W;
  game.worker.visualX = game.worker.x;
  game.worker.y = W_FLOOR - WORKER_H;
  game.worker.facing = 1;
  game.worker.grounded = true;
}

test('walking into a wooden crate pushes it exactly one cell', () => {
  const g = fresh();
  const b = g.addBox(3, W_FLOOR - W_CELL, 'wood', false);
  beside(g, 3);
  advance(g, 0.06, { ...idle, right: true });
  assert.equal(b.x, W_LEFT + 4 * W_CELL);
  assert.equal(g.moves, 1);
  assert.ok(g.worker.x > W_LEFT + 3 * W_CELL - WORKER_W);
});

test('holding grab then stepping backwards pulls a crate and keeps facing it', () => {
  const g = fresh();
  const b = g.addBox(3, W_FLOOR - W_CELL, 'wood', false);
  beside(g, 3);
  const oldX = g.worker.x;
  advance(g, 0.01, { ...idle, grab: true });
  assert.equal(g.worker.grabbed, b.id);
  advance(g, 0.04, { ...idle, left: true, grab: true });
  assert.equal(b.x, W_LEFT + 2 * W_CELL);
  assert.equal(g.worker.x, oldX - W_CELL);
  assert.equal(g.worker.facing, 1);
});

test('steel cannot be pushed or pulled', () => {
  const g = fresh(3);
  const b = g.addBox(3, W_FLOOR - W_CELL, 'steel', false);
  const x = b.x;
  beside(g, 3);
  advance(g, 0.1, { ...idle, right: true });
  advance(g, 0.3, { ...idle, left: true, grab: true });
  assert.equal(b.x, x);
  assert.equal(g.moves, 0);
  assert.match(g.message, /СТАЛЬ/);
});

test('loaded crates and occupied destinations cannot be moved', () => {
  const g = fresh();
  const base = g.addBox(3, W_FLOOR - W_CELL, 'wood', false);
  g.addBox(3, W_FLOOR - W_CELL * 2, 'wood', false);
  beside(g, 3);
  advance(g, 0.1, { ...idle, right: true });
  assert.equal(base.x, W_LEFT + 3 * W_CELL);
  assert.match(g.message, /ВЕРХНИЙ/);
  g.boxes.pop();
  g.addBox(4, W_FLOOR - W_CELL, 'wood', false);
  advance(g, 0.8, { ...idle, right: true });
  assert.equal(base.x, W_LEFT + 3 * W_CELL);
  assert.equal(g.moves, 0);
});

test('jumping reaches a two-crate stack', () => {
  const g = fresh();
  g.addBox(1, W_FLOOR - W_CELL, 'wood', false);
  g.addBox(1, W_FLOOR - 2 * W_CELL, 'wood', false);
  g.jump();
  advance(g, 0.4, { ...idle, right: true });
  advance(g, 0.6);
  assert.equal(g.worker.y + WORKER_H, W_FLOOR - 2 * W_CELL);
  assert.equal(g.worker.grounded, true);
});

test('an airborne jump cannot create a double jump', () => {
  const g = fresh();
  g.jump();
  advance(g, 0.2);
  const velocity = g.worker.vy;
  g.jump();
  advance(g, 0.02);
  assert.ok(g.worker.vy > velocity);
});

test('crane drops automatically without any player input', () => {
  const g = fresh();
  g.crane.timer = 0.95;
  advance(g, 1.25);
  assert.equal(g.crane.delivered, 1);
  assert.equal(g.boxes.length, 1);
  assert.equal(g.boxes[0].falling, true);
});

test('a falling crate hitting the helmet costs exactly one life', () => {
  const g = fresh();
  g.addBox(0, W_FLOOR - 110, 'wood');
  advance(g, 0.6);
  assert.equal(g.lives, 2);
  assert.equal(g.phase, 'hurt');
  advance(g, 1.3);
  assert.equal(g.lives, 2);
  assert.equal(g.phase, 'playing');
  assert.equal(g.worker.x, 19);
  assert.ok(g.worker.invulnerable > 0);
});

test('the final life leads to game over', () => {
  const g = fresh();
  g.lives = 1;
  g.addBox(0, W_FLOOR - 110, 'steel');
  advance(g, 2);
  assert.equal(g.phase, 'lost');
  assert.equal(g.lives, 0);
  assert.equal(g.snapshot(), null);
});

test('temporary protection does not leave the worker trapped inside landed cargo', () => {
  const g = fresh();
  g.worker.invulnerable = 2;
  g.addBox(0, W_FLOOR - 110, 'wood');
  advance(g, 0.7);
  assert.equal(g.lives, 3);
  assert.equal(g.boxes.length, 0);
});

test('full rows remove both steel and wood, then unsupported cargo falls', () => {
  const g = fresh();
  g.worker.x = 19;
  for (let col = 0; col < W_COLS; col++) g.addBox(col, W_FLOOR - W_CELL, col === 4 ? 'steel' : 'wood', false);
  const top = g.addBox(4, W_FLOOR - W_CELL * 2, 'wood', false);
  advance(g, 0.02);
  assert.equal(g.phase, 'clearing');
  advance(g, 1);
  assert.equal(g.lines, 1);
  assert.equal(g.boxes.length, 1);
  assert.equal(g.boxes[0].id, top.id);
  assert.equal(top.y, W_FLOOR - W_CELL);
  assert.equal(g.score, 270);
});

test('completed targets unlock the result phase with a life bonus', () => {
  const g = fresh();
  g.worker.x = 19;
  for (let row = 0; row < g.cfg.target; row++) {
    for (let col = 0; col < W_COLS; col++) g.addBox(col, W_FLOOR - W_CELL, 'wood', false);
    advance(g, 0.6);
  }
  assert.equal(g.phase, 'won');
  assert.equal(g.lines, 3);
  assert.equal(g.bonus, 2500);
});

test('a bomb explodes after its fuse and destroys the 3x3 around it except steel', () => {
  const g = fresh();
  g.worker.x = 19;
  g.addBox(4, W_FLOOR - W_CELL, 'wood', false);
  const steel = g.addBox(5, W_FLOOR - W_CELL, 'steel', false);
  g.addBox(6, W_FLOOR - W_CELL, 'wood', false);
  const bomb = g.addBox(5, W_FLOOR - 2 * W_CELL, 'bomb', false);
  bomb.fuse = 0.4;
  advance(g, 0.7);
  assert.deepEqual(g.boxes, [steel]);
  assert.equal(g.message, 'ВЗРЫВ!');
  assert.ok(g.flash > 0 || g.shake > 0);
});

test('a bomb near the worker costs a life with the bomb reason', () => {
  const g = fresh();
  g.worker.x = W_LEFT + 4 * W_CELL;
  g.worker.visualX = g.worker.x;
  const bomb = g.addBox(5, W_FLOOR - W_CELL, 'bomb', false);
  bomb.fuse = 0.4;
  advance(g, 0.7);
  assert.equal(g.lives, 2);
  assert.equal(g.reason, 'bomb');
  assert.equal(g.phase, 'hurt');
});

test('bombs chain and a landed crate starts its fuse', () => {
  const g = fresh();
  g.worker.x = 19;
  const a = g.addBox(4, W_FLOOR - W_CELL, 'bomb', false);
  const b = g.addBox(5, W_FLOOR - W_CELL, 'bomb', false);
  a.fuse = 0.3;
  b.fuse = 5;
  advance(g, 0.6);
  assert.equal(g.boxes.length, 0);
  const landed = g.addBox(7, W_FLOOR - W_CELL, 'bomb', false);
  landed.fuse = 0.3;
  advance(g, 0.5);
  assert.equal(g.boxes.length, 0);
});

test('bombs can be pushed like wooden crates', () => {
  const g = fresh();
  const b = g.addBox(3, W_FLOOR - W_CELL, 'bomb', false);
  beside(g, 3);
  advance(g, 0.06, { ...idle, right: true });
  assert.equal(b.x, W_LEFT + 4 * W_CELL);
  assert.equal(g.moves, 1);
});

test('a row clear removes bombs quietly without detonating them', () => {
  const g = fresh();
  g.worker.x = 19;
  for (let col = 0; col < W_COLS; col++) g.addBox(col, W_FLOOR - W_CELL, col === 4 ? 'bomb' : 'wood', false);
  advance(g, 0.7);
  assert.equal(g.lines, 1);
  assert.equal(g.boxes.length, 0);
  assert.equal(g.lives, 3);
});

test('a crane shape drops as one piece and breaks apart on landing', () => {
  const g = fresh();
  g.crane.piece = { cells: [{ dx: 0, dy: 0, kind: 'wood' }, { dx: 1, dy: 0, kind: 'wood' }, { dx: 2, dy: 0, kind: 'wood' }], w: 3, h: 1 };
  g.crane.target = 4;
  g.crane.x = W_LEFT + 4.5 * W_CELL;
  g.crane.timer = 0;
  advance(g, 1.2);
  const landed = g.boxes.filter((b) => !b.falling);
  assert.equal(landed.length, 3);
  assert.deepEqual(landed.map((b) => b.x).sort((a, b2) => a - b2), [3, 4, 5].map((c) => W_LEFT + c * W_CELL));
  assert.ok(g.boxes.every((b) => b.group === null));
});

test('a corner shape over an uneven stack settles cell by cell', () => {
  const g = fresh();
  g.addBox(4, W_FLOOR - W_CELL, 'wood', false);
  g.addBox(4, W_FLOOR - 2 * W_CELL, 'wood', false);
  g.crane.piece = { cells: [{ dx: 0, dy: 0, kind: 'wood' }, { dx: 0, dy: 1, kind: 'wood' }, { dx: 1, dy: 1, kind: 'wood' }], w: 2, h: 2 };
  g.crane.target = 4;
  g.crane.x = W_LEFT + 4.5 * W_CELL;
  g.crane.timer = 0;
  advance(g, 1.6);
  const landed = g.boxes.filter((b) => !b.falling);
  assert.equal(landed.length, 5);
  const col3 = landed.filter((b) => Math.round((b.x - W_LEFT) / W_CELL) === 3).map((b) => b.y).sort((a, b2) => a - b2);
  const col4 = landed.filter((b) => Math.round((b.x - W_LEFT) / W_CELL) === 4).map((b) => b.y).sort((a, b2) => a - b2);
  assert.deepEqual(col3, [W_FLOOR - 2 * W_CELL, W_FLOOR - W_CELL]);
  assert.deepEqual(col4, [W_FLOOR - 3 * W_CELL, W_FLOOR - 2 * W_CELL, W_FLOOR - W_CELL]);
  assert.ok(g.boxes.every((b) => b.group === null));
});

test('snapshots keep bomb fuses and airborne shape groups', () => {
  const g = fresh(13);
  const bomb = g.addBox(2, W_FLOOR - W_CELL, 'bomb', false);
  bomb.fuse = 1.2;
  g.crane.piece = { cells: [{ dx: 0, dy: 0, kind: 'wood' }, { dx: 1, dy: 0, kind: 'gold' }], w: 2, h: 1 };
  g.crane.x = W_LEFT + (g.crane.target + 0.5) * W_CELL;
  g.crane.timer = 0;
  advance(g, 0.25);
  g.pause();
  const snapshot = g.snapshot()!;
  assert.equal(validWarehouseSnapshot(snapshot), true);
  const loaded = new WarehouseGame(g.cfg, sound, 0, JSON.parse(JSON.stringify(snapshot)));
  const loadedBomb = loaded.boxes.find((b) => b.kind === 'bomb');
  assert.ok(loadedBomb && Math.abs(loadedBomb.fuse - bomb.fuse) < 0.001);
  assert.ok(loaded.boxes.some((b) => b.group !== null && b.falling));
});

test('an overflowing stack costs a life and removes the unsafe top', () => {
  const g = fresh();
  for (let row = 0; row < 11; row++) g.addBox(3, W_FLOOR - (row + 1) * W_CELL, 'wood', false);
  g.addBox(3, 52, 'wood');
  advance(g, 0.3);
  assert.equal(g.lives, 2);
  assert.equal(g.reason, 'overflow');
  assert.equal(g.boxes.length, 6);
});

test('pause freezes drops, player motion and elapsed time', () => {
  const g = fresh();
  g.pause();
  const before = JSON.stringify(g.snapshot());
  advance(g, 3, { ...idle, right: true });
  assert.equal(JSON.stringify(g.snapshot()), before);
});

test('save/resume preserves exact cargo, position and deterministic deliveries', () => {
  const g = fresh(13);
  g.crane.timer = 0.95;
  advance(g, 0.25, { ...idle, right: true });
  g.pause();
  const snapshot = g.snapshot()!;
  assert.equal(validWarehouseSnapshot(snapshot), true);
  const loaded = new WarehouseGame(g.cfg, sound, 0, JSON.parse(JSON.stringify(snapshot)));
  assert.equal(loaded.phase, 'paused');
  assert.equal(loaded.worker.x, g.worker.x);
  assert.equal(loaded.crane.timer, g.crane.timer);
  g.worker.invulnerable = 1.2;
  g.start(); loaded.start();
  advance(g, 1); advance(loaded, 1);
  assert.deepEqual(loaded.boxes, g.boxes);
  assert.equal(loaded.crane.target, g.crane.target);
  assert.equal(loaded.score, g.score);
});

test('saving a row animation does not lose or double-count that row', () => {
  const g = fresh();
  g.worker.x = 19;
  for (let col = 0; col < W_COLS; col++) g.addBox(col, W_FLOOR - W_CELL, 'wood', false);
  advance(g, 0.02);
  g.pause();
  const snapshot = g.snapshot()!;
  assert.equal(validWarehouseSnapshot(snapshot), true);
  const loaded = new WarehouseGame(g.cfg, sound, 0, snapshot);
  loaded.start(); advance(loaded, 0.8);
  assert.equal(loaded.lines, 1);
  assert.equal(loaded.boxes.length, 0);
});

test('corrupt saves are rejected', () => {
  const snapshot = fresh().snapshot()!;
  assert.equal(validWarehouseSnapshot({ ...snapshot, lives: 0 }), false);
  assert.equal(validWarehouseSnapshot({ ...snapshot, worker: { ...snapshot.worker, x: NaN } }), false);
  assert.equal(validWarehouseSnapshot({ ...snapshot, boxes: [{ id: 'bad' }] }), false);
  assert.equal(validWarehouseSnapshot({ ...snapshot, pendingRows: [99] }), false);
  assert.equal(validWarehouseSnapshot(null), false);
});

test('all 40 warehouse levels have valid setups and survive a random-input stress run', () => {
  assert.equal(WAREHOUSE_LEVELS.length, 40);
  for (const cfg of WAREHOUSE_LEVELS) {
    const g = new WarehouseGame(cfg, sound);
    assert.equal(validWarehouseSnapshot(g.snapshot()), true, `level ${cfg.index}`);
    assert.ok(!g.boxes.some((b) => b.x === W_LEFT), 'worker starts in a free column');
    g.start();
    let seed = cfg.seed;
    for (let segment = 0; segment < 90 && g.phase !== 'lost'; segment++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      if (seed % 3 === 0) g.jump();
      const direction = seed % 3;
      advance(g, 0.3, { left: direction === 0, right: direction === 1, grab: seed % 4 === 0 });
      assert.ok(Number.isFinite(g.worker.x) && Number.isFinite(g.worker.y));
      assert.ok(g.lives >= 0 && g.lives <= 3);
      for (const b of g.boxes) {
        assert.ok(Number.isFinite(b.y) && Number.isFinite(b.fuse));
        assert.ok(b.fuse <= 1.8 && b.fuse >= -1, 'fuse out of range');
        assert.ok(b.x >= W_LEFT && b.x < W_LEFT + W_COLS * W_CELL);
        assert.ok(b.y + W_CELL <= W_FLOOR + 0.01);
        for (const other of g.boxes) {
          if (b.id !== other.id && b.x === other.x) assert.ok(b.y + W_CELL <= other.y + 0.05 || other.y + W_CELL <= b.y + 0.05, `crates overlap at level ${cfg.index}`);
        }
        if (g.phase === 'playing' && !b.falling) {
          const p = g.worker;
          const ox = Math.min(p.x + WORKER_W, b.x + W_CELL) - Math.max(p.x, b.x);
          const oy = Math.min(p.y + WORKER_H, b.y + W_CELL) - Math.max(p.y, b.y);
          assert.ok(ox <= 0.5 || oy <= 0.5, `worker trapped in a crate at level ${cfg.index}`);
        }
      }
    }
  }
});

console.log(`\n${passed} warehouse tests passed.`);