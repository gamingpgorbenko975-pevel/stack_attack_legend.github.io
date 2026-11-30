import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
await mkdir('.verification', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const url = pathToFileURL(resolve('dist/index.html')).href;
const errors = [];
const key = 'stack-attack-legend-warehouse-v1';
const originalKey = 'stack-attack-legend-save-v1';
const original = { level: 12, score: 8700, lives: 2, unlocked: 12, highScore: 15000, muted: true, music: false, wins: 0 };

async function setup(viewport, mobile = false) {
  const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 });
  await context.addInitScript(([k, value]) => localStorage.setItem(k, JSON.stringify(value)), [originalKey, original]);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForTimeout(600);
  await page.mouse.click(viewport.width / 2, viewport.height / 2);
  await page.getByRole('button', { name: 'Склад' }).waitFor();
  return { page, context };
}

{
  const { page, context } = await setup({ width: 1440, height: 900 });
  await page.screenshot({ path: '.verification/menu.png' });
  await page.getByRole('button', { name: 'Склад' }).click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: '.verification/warehouse-lobby.png' });
  await page.getByRole('button', { name: /Новая смена/ }).click();
  await page.getByRole('button', { name: /Начать смену/ }).waitFor();
  await page.screenshot({ path: '.verification/warehouse-intro.png' });
  await page.getByRole('button', { name: /Начать смену/ }).click();
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(280);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('Shift');
  await page.waitForTimeout(70);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(240);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Shift');
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: '.verification/warehouse-desktop.png' });
  console.log('Desktop bounds', await page.evaluate(() => {
    const r = document.querySelector('.warehouse-machine').getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, height: innerHeight, scroll: document.querySelector('.warehouse-screen').scrollHeight };
  }));
  await page.keyboard.press('Escape');
  await page.getByText('Расстановка ящиков сохранена.').waitFor();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  assert.ok(saved.checkpoint.moves >= 1, 'push was saved');
  assert.ok(saved.checkpoint.elapsed > 0, 'time was saved');
  await page.getByRole('button', { name: /Сохранить и выйти/ }).click();
  assert.deepEqual(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), originalKey), original, 'crane save is untouched');
  await page.reload();
  await page.waitForTimeout(600);
  await page.mouse.click(500, 300);
  await page.getByRole('button', { name: 'Склад' }).click();
  await page.getByRole('button', { name: /Продолжить · смена/ }).click();
  await page.getByText('Расстановка ящиков сохранена.').waitFor();
  const restored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  assert.equal(restored.checkpoint.worker.x, saved.checkpoint.worker.x);
  assert.equal(restored.checkpoint.lines, saved.checkpoint.lines);
  assert.deepEqual(restored.checkpoint.boxes.map(({ x, y, kind }) => ({ x, y, kind })), saved.checkpoint.boxes.map(({ x, y, kind }) => ({ x, y, kind })));
  await page.getByRole('button', { name: /Сохранить и выйти/ }).click();
  await page.getByRole('button', { name: /Продолжить · Ур. 12/ }).click();
  await page.waitForTimeout(150);
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1200);
  assert.ok(await page.locator('.hud').isVisible(), 'original crane mode still launches');
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    if (await page.getByText('ПАУЗА', { exact: true }).isVisible().catch(() => false)) break;
  }
  await page.getByText('ПАУЗА', { exact: true }).waitFor();
  console.log('Desktop: warehouse controls, reload, exact resume and original crane mode passed');
  await context.close();
}

{
  const { page, context } = await setup({ width: 390, height: 844 }, true);
  await page.getByRole('button', { name: 'Склад' }).tap();
  await page.getByRole('button', { name: /Новая смена/ }).tap();
  await page.screenshot({ path: '.verification/warehouse-mobile-intro.png' });
  await page.getByRole('button', { name: /Начать смену/ }).tap();
  await page.getByRole('button', { name: 'Захват ящика' }).tap();
  assert.equal(await page.getByRole('button', { name: 'Захват ящика' }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Захват ящика' }).tap();
  const right = page.getByRole('button', { name: 'Рабочий вправо' });
  await right.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', bubbles: true });
  await page.waitForTimeout(450);
  await right.dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch', bubbles: true });
  await page.getByRole('button', { name: 'Прыжок рабочего' }).tap();
  await page.waitForTimeout(180);
  await page.screenshot({ path: '.verification/warehouse-mobile.png' });
  console.log('Mobile bounds', await page.evaluate(() => {
    const r = document.querySelector('.warehouse-machine').getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, width: r.width, height: innerHeight, overflow: document.documentElement.scrollWidth > innerWidth };
  }));
  await page.getByRole('button', { name: 'Пауза склада' }).tap();
  await page.getByRole('button', { name: /Сохранить и выйти/ }).tap();
  console.log('Mobile: touch controls, grab toggle and exit passed');
  await context.close();
}

await browser.close();
assert.deepEqual(errors, []);
console.log('No browser runtime errors.');