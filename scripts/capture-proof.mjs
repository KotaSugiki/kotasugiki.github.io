/**
 * Proof screenshots against production build (vite preview).
 * Requires: npm run build && npm install -D playwright
 */
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = '/opt/cursor/artifacts';
const PREVIEW_PORT = 4173;
const PREVIEW_HOST = '127.0.0.1';
const BASE = `http://${PREVIEW_HOST}:${PREVIEW_PORT}`;

function waitForHttp(url, attempts = 60) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      http.get(url, (res) => {
        res.resume();
        resolve();
      }).on('error', () => {
        n += 1;
        if (n >= attempts) reject(new Error(`preview not ready: ${url}`));
        else setTimeout(tick, 250);
      });
    };
    tick();
  });
}

function startPreview() {
  const child = spawn(
    'npm',
    ['run', 'preview', '--', '--host', PREVIEW_HOST, '--port', String(PREVIEW_PORT)],
    { cwd: root, stdio: 'pipe' },
  );
  child.stderr?.on('data', () => {});
  child.stdout?.on('data', () => {});
  return child;
}

async function waitForRoomArt(page) {
  await page.waitForSelector('#bg', { state: 'attached', timeout: 20000 });
  await page.waitForFunction(async () => {
    const img = document.querySelector('#bg');
    if (!img) return false;
    if (!img.complete) {
      await new Promise((resolve, reject) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', () => reject(new Error('room image failed to load')));
      });
    }
    if (img.decode) {
      try {
        await img.decode();
      } catch {
        /* older browsers */
      }
    }
    return img.naturalWidth > 400 && img.naturalHeight > 400;
  }, undefined, { timeout: 30000 });
  await page.waitForTimeout(80);
}

async function showMonitorHover(page) {
  const hot = page.locator('#hot');
  await hot.focus({ force: true });
  await hot.dispatchEvent('mouseenter');
  await page.evaluate(() => {
    document.querySelector('#hot')?.classList.add('hov');
    document.querySelector('#scrglow')?.classList.add('on', 'e2e-show');
  });
  await page.waitForTimeout(200);
}

async function setZoomProgress(page, progress) {
  await page.waitForFunction(() => window.__AFTERHOURS_E2E__?.setProgress);
  await page.evaluate((p) => {
    window.__AFTERHOURS_E2E__.setProgress(p);
  }, progress);
  await page.waitForTimeout(50);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const preview = startPreview();
  try {
    await waitForHttp(`${BASE}/`);
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();

    // Desktop hover — room art + monitor glow
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?e2e=1`);
    await waitForRoomArt(page);
    await showMonitorHover(page);
    await page.screenshot({ path: path.join(outDir, 'proof-monitor-hover-desktop-1440.png') });

    // Mobile hover/focus
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/?e2e=1`);
    await waitForRoomArt(page);
    await showMonitorHover(page);
    await page.screenshot({ path: path.join(outDir, 'proof-monitor-hover-mobile-390.png') });

    // Zoom mid-frames via E2E hook
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/?e2e=1`);
    await waitForRoomArt(page);
    for (const [tag, p] of [
      ['25', 0.25],
      ['50', 0.5],
      ['75', 0.75],
    ]) {
      await setZoomProgress(page, p);
      await page.screenshot({
        path: path.join(outDir, `proof-zoom-${tag}pct-desktop-1440.png`),
      });
    }

    // Blog — scroll to first in-article image
    for (const [w, h, tag] of [
      [1440, 900, 'desktop-1440'],
      [390, 844, 'mobile-390'],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`${BASE}/posts/58de799c8d2f0a13463e?e2e=1`);
      await page.waitForSelector('#editor', { state: 'visible', timeout: 15000 });
      const img = page.locator('.editor-prose img').first();
      await img.waitFor({ state: 'attached', timeout: 30000 });
      await img.scrollIntoViewIfNeeded();
      await page.waitForFunction(async (sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        if (!el.complete) {
          await new Promise((resolve, reject) => {
            el.addEventListener('load', resolve, { once: true });
            el.addEventListener('error', () => reject(new Error('blog img load failed')));
          });
        }
        if (el.decode) await el.decode();
        return el.naturalWidth > 0;
      }, '.editor-prose img', { timeout: 30000 });
      await page.waitForTimeout(150);
      await page.screenshot({
        path: path.join(outDir, `proof-blog-image-${tag}.png`),
      });
    }

    await browser.close();
    console.log('Proof screenshots saved to', outDir);
  } finally {
    preview.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});