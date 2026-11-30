import { mkdir } from 'node:fs/promises';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const bundle = await build({ stdin: { contents: "export { WarehouseGame } from './src/game/warehouse/engine'; export { getWarehouseLevel } from './src/game/warehouse/levels'; export * from './src/game/warehouse/types';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' });
const { WarehouseGame, getWarehouseLevel, W_LEFT, W_CELL, W_FLOOR, WORKER_H, WORKER_W } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
await mkdir('.verification', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const url = pathToFileURL(resolve('dist/index.html')).href;
const errors = [];
const key = 'stack-attack-legend-warehouse-v1';

function fixture(level = 1) {
  const g = new WarehouseGame(getWarehouseLevel(level), { sfx() {} }, 12340);
  g.boxes = [];
  g.crane.timer = 9;
  g.start();
  return g;
}

async function open(g, mobile = false) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 800 }, hasTouch: mobile, isMobile: mobile });
  await context.addInitScript(({ key, checkpoint }) => {
    localStorage.setItem(key, JSON.stringify({ checkpoint, unlocked: 40, highScore: 12000, wins: 0 }));
    localStorage.setItem('stack-attack-legend-save-v1', JSON.stringify({ level: 1, score: 0, lives: 3, unlocked: 1, highScore: 0, muted: true, music: false, wins: 0 }));
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0], connected: true };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.__pad] });
  }, { key, checkpoint: g.snapshot() });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForTimeout(400);
  await page.mouse.click(180, 180);
  await page.getByRole('button', { name: 'Склад' }).click();
  await page.getByRole('button', { name: /Продолжить · смена/ }).click();
  await page.getByText('Расстановка ящиков сохранена.').waitFor();
  return { page, context };
}

async function pad(page, buttons = [], axis = 0) {
  await page.evaluate(({ buttons, axis }) => {
    window.__pad.buttons.forEach((b, i) => { b.pressed = buttons.includes(i); b.value = b.pressed ? 1 : 0; });
    window.__pad.axes[0] = axis;
  }, { buttons, axis });
  await page.waitForTimeout(70);
}

{
  const g = fixture(3);
  g.addBox(3, W_FLOOR - W_CELL, 'wood', false);
  g.worker.x = W_LEFT + 3 * W_CELL - WORKER_W;
  g.worker.visualX = g.worker.x;
  const { page, context } = await open(g);
  await pad(page, [0]); await pad(page);
  await pad(page, [1]); await pad(page, [1], -1); await pad(page);
  await pad(page, [9]); await pad(page);
  await page.getByText('Расстановка ящиков сохранена.').waitFor();
  let save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  assert.equal(save.checkpoint.boxes[0].x, W_LEFT + 2 * W_CELL);
  assert.equal(save.checkpoint.moves, 1);
  assert.match(await page.locator('.warehouse-overlay .pbtn.selected').innerText(), /ПРОДОЛЖИТЬ/);
  await pad(page, [0]); await pad(page);
  assert.equal(await page.locator('.warehouse-overlay').count(), 0);
  await pad(page, [0]); await pad(page);
  await pad(page, [9]); await pad(page);
  save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  assert.ok(save.checkpoint.worker.y < W_FLOOR - WORKER_H, 'gamepad jump moves worker upwards');
  console.log('Gamepad: A resumes/jumps, B pulls, stick walks, Start pauses');
  await context.close();
}

{
  const g = fixture();
  g.worker.x = W_LEFT + 7 * W_CELL + 5;
  g.worker.visualX = g.worker.x;
  g.crane.x = W_LEFT + 7.5 * W_CELL;
  g.crane.target = 7;
  g.crane.timer = 1.6;
  const { page, context } = await open(g, true);
  await page.getByRole('button', { name: /Продолжить$/, exact: false }).click();
  await page.waitForTimeout(2800);
  await page.getByText('БЕРЕГИ КАСКУ!').waitFor();
  assert.ok(await page.locator('[aria-label="Жизни: 2"]').isVisible());
  await page.screenshot({ path: '.verification/warehouse-head-hit.png' });
  await page.waitForTimeout(1400);
  await page.getByRole('button', { name: 'Пауза склада' }).click();
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  assert.equal(save.checkpoint.lives, 2);
  console.log('Real auto-drop hits helmet, costs one life and saves respawn');
  await context.close();
}

for (const level of [1, 40]) {
  const g = fixture(level);
  g.lines = g.cfg.target - 1;
  for (let col = 0; col < 9; col++) g.addBox(col, W_FLOOR - W_CELL, col === 4 ? 'steel' : 'wood', false);
  g.addBox(8, W_FLOOR - 2 * W_CELL, 'wood', false);
  g.worker.x = W_LEFT + 8 * W_CELL - WORKER_W;
  g.worker.visualX = g.worker.x;
  g.worker.y = W_FLOOR - W_CELL - WORKER_H;
  const { page, context } = await open(g);
  await page.getByRole('button', { name: /Продолжить$/ }).click();
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(90); await page.keyboard.up('ArrowRight');
  await page.getByRole('heading', { name: level === 40 ? 'Легенда склада!' : 'Смена выполнена!' }).waitFor();
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  if (level === 40) {
    assert.equal(save.wins, 1);
    assert.equal(save.checkpoint, null);
  } else {
    assert.equal(save.checkpoint.level, 2);
    await page.getByRole('button', { name: /Следующая смена/ }).click();
    await page.getByRole('heading', { name: 'Один шаг назад' }).waitFor();
  }
  console.log(`Level ${level}: a real push into a gap clears the row and persists the result`);
  await page.screenshot({ path: `.verification/warehouse-result-${level}.png` });
  await context.close();
}

await browser.close();
assert.deepEqual(errors, []);
console.log('All additional browser flows passed.');