#!/usr/bin/env node
// MoonDesign · moon-devices.mjs — device matrix (Windows laptop, MacBook, iMac, iPhone, iPad, Android)
// Screenshots the page on every profile and measures what changes between devices:
//   horizontal scroll · touch targets · clipped text · optical centering of button labels ·
//   button heights · inconsistent headings · heading line counts · fonts that failed to load ·
//   images too low-res for the DPR · sizes that scale with the viewport · console errors.
// Requires Playwright (looked up in the project, globally or in the npx cache). WebKit is optional:
//   npx playwright install webkit      (if missing, it is emulated with Chromium and flagged in the report)
//
// Usage:
//   node moon-devices.mjs --url http://localhost:3000/ [--set cross|quick|desktop|mobile|all]
//        [--profiles a,b,c] [--out moondesign-shots] [--full] [--wait 800] [--scheme light|dark]
//        [--reduced-motion] [--locale en-US] [--json] [--list]
//        [--local-storage "key=value;key2=value2"]  (e.g. a demo session before the page loads)
//        [--eval "window.App.go('view')"]            (JS after load: open a view, a modal…)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync, execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

// ------------------------------------------------------------------ arguments
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def; };
const flag = (name) => argv.includes('--' + name);

const PROFILES = {
  'windows-125':       { label: 'Windows laptop 1080p · 125% (e.g. Lenovo Legion 5)', engine: 'chromium', viewport: { width: 1536, height: 730 }, dpr: 1.25 },
  'windows-150':       { label: 'Windows laptop 2K · 150%', engine: 'chromium', viewport: { width: 1707, height: 826 }, dpr: 1.5 },
  'monitor-1080':      { label: 'Monitor 1080p · 100%', engine: 'chromium', viewport: { width: 1920, height: 960 }, dpr: 1 },
  'macbook-air-13':    { label: 'MacBook Air 13" · Safari', engine: 'webkit', viewport: { width: 1470, height: 832 }, dpr: 2 },
  'macbook-pro-14':    { label: 'MacBook Pro 14" · Safari', engine: 'webkit', viewport: { width: 1512, height: 858 }, dpr: 2 },
  'macbook-pro-16':    { label: 'MacBook Pro 16" · Safari', engine: 'webkit', viewport: { width: 1728, height: 993 }, dpr: 2 },
  'imac-24':           { label: 'iMac 24" · Safari', engine: 'webkit', viewport: { width: 2240, height: 1136 }, dpr: 2 },
  'ipad-air':          { label: 'iPad Air 11"', engine: 'webkit', viewport: { width: 820, height: 1180 }, dpr: 2, mobile: true, touch: true, device: 'iPad Pro 11' },
  'iphone-se':         { label: 'iPhone SE', engine: 'webkit', viewport: { width: 375, height: 667 }, dpr: 2, mobile: true, touch: true, device: 'iPhone SE (3rd gen)' },
  'iphone-15':         { label: 'iPhone 15', engine: 'webkit', viewport: { width: 393, height: 659 }, dpr: 3, mobile: true, touch: true, device: 'iPhone 15' },
  'iphone-15-pro-max': { label: 'iPhone 15 Pro Max', engine: 'webkit', viewport: { width: 430, height: 739 }, dpr: 3, mobile: true, touch: true, device: 'iPhone 15 Pro Max' },
  'pixel-7':           { label: 'Pixel 7 · Android', engine: 'chromium', viewport: { width: 412, height: 839 }, dpr: 2.625, mobile: true, touch: true, device: 'Pixel 7' },
  'reflow-320':        { label: 'Reflow 320px (WCAG)', engine: 'chromium', viewport: { width: 320, height: 640 }, dpr: 2, mobile: true, touch: true },
};
const SETS = {
  quick: ['windows-125', 'macbook-air-13', 'iphone-15'],
  cross: ['windows-125', 'macbook-air-13', 'macbook-pro-14', 'imac-24', 'ipad-air', 'iphone-15'],
  desktop: ['windows-125', 'windows-150', 'monitor-1080', 'macbook-air-13', 'macbook-pro-14', 'macbook-pro-16', 'imac-24'],
  mobile: ['iphone-se', 'iphone-15', 'iphone-15-pro-max', 'pixel-7', 'ipad-air', 'reflow-320'],
  all: Object.keys(PROFILES),
};

if (flag('list')) {
  console.log('Profiles:'); for (const [k, p] of Object.entries(PROFILES)) console.log(`  ${k.padEnd(18)} ${p.viewport.width}×${p.viewport.height} @${p.dpr}x  ${p.engine}${p.touch ? ' touch' : ''}  ${p.label}`);
  console.log('\nSets:'); for (const [k, v] of Object.entries(SETS)) console.log(`  ${k.padEnd(9)} ${v.join(', ')}`);
  process.exit(0);
}

let urls = (opt('url', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!urls.length) { console.error('Missing --url (e.g. --url http://localhost:3000/). Use --list to see the profiles.'); process.exit(2); }
urls = urls.map((u) => (/^[a-z]+:\/\//i.test(u) ? u : pathToFileURL(path.resolve(u)).href));
const profileNames = (opt('profiles', '') ? opt('profiles').split(',') : SETS[opt('set', 'cross')] || SETS.cross).map((s) => s.trim());
for (const n of profileNames) if (!PROFILES[n]) { console.error(`Unknown profile: ${n}. Use --list.`); process.exit(2); }
const OUT = path.resolve(opt('out', 'moondesign-shots'));
const WAIT = Number(opt('wait', '800'));
const FULL = flag('full');

// ------------------------------------------------------------------ load Playwright
function loadPlaywright() {
  const bases = [path.join(process.cwd(), 'noop.js'), new URL(import.meta.url).pathname];
  try { bases.push(path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'noop.js')); } catch {}
  const npxRoots = [path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx'), path.join(os.homedir(), '.npm', '_npx'), path.join(process.env.APPDATA || '', 'npm-cache', '_npx')];
  for (const r of npxRoots) { try { for (const d of fs.readdirSync(r)) bases.push(path.join(r, d, 'node_modules', 'noop.js')); } catch {} }
  const found = [];
  for (const b of bases) for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
    try { const req = createRequire(b); const pw = req(name); if (pw.chromium && !found.includes(pw)) found.push(pw); } catch {}
  }
  // Prefer a version whose browsers are already downloaded
  const has = (pw, e) => { try { return fs.existsSync(pw[e].executablePath()); } catch { return false; } };
  // (Chromium can fall back to the system Chrome/Edge; WebKit has no substitute, so it weighs more)
  return found.find((pw) => has(pw, 'chromium') && has(pw, 'webkit')) || found.find((pw) => has(pw, 'webkit'))
    || found.find((pw) => has(pw, 'chromium')) || found[0] || null;
}
const pw = loadPlaywright();
if (!pw) {
  console.error('Playwright not found. Install it in the project (npm i -D playwright && npx playwright install chromium webkit)\n or globally (npm i -g playwright).');
  process.exit(2);
}

// ------------------------------------------------------------------ in-page analysis
function analyze({ touch }) {
  const vw = document.documentElement.clientWidth;
  const res = { vw, vh: innerHeight, dpr: devicePixelRatio, rootFont: getComputedStyle(document.documentElement).fontSize,
    overflowX: 0, overflowEls: [], smallTargets: [], clipped: [], centering: [], buttonHeights: {}, bigButtons: [],
    headings: [], titleRows: [], fonts: [], blurryImgs: [], fontSizes: {}, buttons: [] };
  const visible = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.01; };
  const desc = (el) => {
    let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id;
    const c = (typeof el.className === 'string' ? el.className : el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (c.length) s += '.' + c.join('.');
    const t = (el.innerText || el.getAttribute('aria-label') || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 36);
    return t ? `${s} "${t}"` : s;
  };
  // 1. Horizontal scroll
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) {
    res.overflowX = sw - vw;
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 && r.width > 0 && visible(el)) {
        const p = el.parentElement; if (!p || p.getBoundingClientRect().right <= vw + 1) res.overflowEls.push({ el: desc(el), right: Math.round(r.right) });
      }
      if (res.overflowEls.length >= 8) break;
    }
  }
  // 2. Interactive targets
  const inter = document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [tabindex]:not([tabindex="-1"])');
  for (const el of inter) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (el.tagName === 'A' && cs.display === 'inline' && el.closest('p, li, td, dd, blockquote')) continue; // links inside running text are exempt
    if (r.width < 24 || r.height < 24) res.smallTargets.push({ el: desc(el), w: Math.round(r.width), h: Math.round(r.height), sev: 'error' });
    else if (touch && (r.width < 44 || r.height < 44)) res.smallTargets.push({ el: desc(el), w: Math.round(r.width), h: Math.round(r.height), sev: 'warn' });
  }
  // 3. Buttons: heights, oversized buttons, optical centering
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
  // a[class*="boton"] also catches Spanish class names ("boton" = button)
  const btnSel = 'button, [role=button], input[type=submit], input[type=button], a.btn, a[class*="btn"], a[class*="button"], a[class*="boton"], [data-slot=button], .btn, [class*="btn-"], [class*="button"]';
  const btns = [...new Set(document.querySelectorAll(btnSel))].filter((el) => visible(el) && (el.innerText || el.value || '').trim());
  for (const el of btns.slice(0, 60)) {
    const r = el.getBoundingClientRect(); const h = Math.round(r.height);
    res.buttonHeights[h] = (res.buttonHeights[h] || 0) + 1;
    const label = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    res.buttons.push({ key: label, h: r.height, w: r.width, fs: parseFloat(getComputedStyle(el).fontSize) });
    const oneLineText = !(el.innerText || '').trim().includes(String.fromCharCode(10));
    const singleLine = oneLineText && r.height <= 64;
    if (!touch && r.height > 56 && r.width < vw * 0.6 && oneLineText) res.bigButtons.push({ el: desc(el), h });
    if (!singleLine) continue; // card-like buttons (several lines/blocks): centering is not measured
    // text (first non-empty text node)
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    const tn = tw.nextNode(); if (!tn) continue;
    const range = document.createRange(); range.selectNodeContents(tn);
    const rects = [...range.getClientRects()].filter((x) => x.width > 0);
    if (rects.length !== 1) continue; // multi-line: skipped
    const tr = rects[0]; const pcs = getComputedStyle(tn.parentElement);
    ctx.font = `${pcs.fontStyle} ${pcs.fontWeight} ${pcs.fontSize} ${pcs.fontFamily}`;
    const m = ctx.measureText(tn.nodeValue.trim()); const mH = ctx.measureText('H');
    const fA = m.fontBoundingBoxAscent, fD = m.fontBoundingBoxDescent; if (!fA || !fD) continue;
    const baseline = tr.top + tr.height * (fA / (fA + fD));
    const capTop = baseline - mH.actualBoundingBoxAscent;
    const optical = (capTop + baseline) / 2;
    const center = r.top + r.height / 2;
    const off = Math.round((optical - center) * 10) / 10;
    res.centering.push({ el: desc(el), offset: off, h, font: pcs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), ascent: Math.round(fA * 10) / 10, descent: Math.round(fD * 10) / 10 });
  }
  // 4. Headings
  const heads = [...document.querySelectorAll('h1, h2, h3, h4, [role=heading]')].filter(visible);
  for (const el of heads.slice(0, 80)) {
    const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize);
    const lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
    const r = el.getBoundingClientRect();
    res.headings.push({ tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 2).join('.'),
      text: el.innerText.trim().replace(/\s+/g, ' ').slice(0, 50), fs, fw: cs.fontWeight, lh: Math.round(lh * 10) / 10,
      ls: cs.letterSpacing, family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), lines: Math.max(1, Math.round((r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh)), top: Math.round(r.top + scrollY) });
  }
  // headings of the same class on the same row with different line counts → uneven cards
  const groups = {};
  for (const h of res.headings) { if (!h.cls) continue; (groups[h.cls + '@' + h.top] ||= []).push(h); }
  for (const [k, list] of Object.entries(groups)) { const ls = new Set(list.map((x) => x.lines)); if (list.length > 1 && ls.size > 1) res.titleRows.push({ cls: k.split('@')[0], lines: [...ls].sort().join(' and '), n: list.length }); }
  // 5. Declared fonts
  if (document.fonts) for (const f of document.fonts) res.fonts.push({ family: f.family.replace(/["']/g, ''), weight: f.weight, style: f.style, status: f.status });
  // 6. Images too low-res for the DPR
  for (const img of document.images) {
    if (!visible(img) || !img.naturalWidth || /\.svg(\?|$)/i.test(img.currentSrc || img.src)) continue;
    const r = img.getBoundingClientRect();
    if (img.naturalWidth < r.width * devicePixelRatio * 0.75 && r.width > 40) res.blurryImgs.push({ el: desc(img), natural: img.naturalWidth, needed: Math.round(r.width * devicePixelRatio) });
  }
  // 7. Clipped text and font-size inventory
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.firstChild || !visible(el)) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!hasText) continue;
    const cs = getComputedStyle(el);
    res.fontSizes[cs.fontSize] = (res.fontSizes[cs.fontSize] || 0) + 1;
    const srOnly = el.clientWidth <= 2 || /inset\(50%\)|rect\(0/.test(cs.clipPath + cs.clip);
    if (!srOnly && /hidden|clip/.test(cs.overflowX + cs.overflow) && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && res.clipped.length < 10)
      res.clipped.push({ el: desc(el), over: el.scrollWidth - el.clientWidth });
  }
  // 8. Declared @font-face rules (to predict macOS rendering with its hhea metrics)
  res.fontFaces = [];
  const walkRules = (rules, base) => {
    for (const r of rules) {
      if (r.type === CSSRule.FONT_FACE_RULE) {
        const fam = r.style.getPropertyValue('font-family').replace(/["']/g, '').trim();
        const urls = [...r.style.getPropertyValue('src').matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)].map((x) => { try { return new URL(x[2], base).href; } catch { return null; } }).filter(Boolean);
        const pct = (p) => { const v = r.style.getPropertyValue(p).trim(); return /%$/.test(v) ? parseFloat(v) / 100 : null; };
        if (fam && urls.length) res.fontFaces.push({ family: fam, weight: r.style.getPropertyValue('font-weight') || '400', url: urls.find((u) => /\.woff2(\?|#|$)/i.test(u)) || urls[0],
          ascentOverride: pct('ascent-override'), descentOverride: pct('descent-override') });
      } else if (r.cssRules) walkRules(r.cssRules, base);
    }
  };
  for (const sheet of document.styleSheets) { try { walkRules(sheet.cssRules, sheet.href || location.href); } catch { /* cross-origin stylesheet */ } }
  return res;
}

// ------------------------------------------------------------------ run
fs.mkdirSync(OUT, { recursive: true });
const browsers = {}; let webkitOk = true; const notes = [];
async function getBrowser(engine) {
  if (engine === 'webkit' && !webkitOk) engine = 'chromium';
  if (browsers[engine]) return { browser: browsers[engine], engine };
  try { browsers[engine] = await pw[engine].launch(); return { browser: browsers[engine], engine }; }
  catch (e) {
    if (engine === 'webkit') { webkitOk = false; notes.push('WebKit is not installed: the Safari/iPhone profiles were emulated with Chromium (install it with: npx playwright install webkit).'); return getBrowser('chromium'); }
    if (engine === 'chromium') {   // Playwright's Chromium not downloaded: use the system Chrome or Edge
      for (const channel of ['chrome', 'msedge']) {
        try { browsers[engine] = await pw.chromium.launch({ channel }); notes.push(`Playwright's Chromium is not downloaded: used the installed ${channel === 'msedge' ? 'Microsoft Edge' : 'Google Chrome'}.`); return { browser: browsers[engine], engine }; } catch {}
      }
    }
    throw new Error(`Could not launch ${engine}: ${String(e.message).split('\n')[0]}. Run: npx playwright install ${engine}`);
  }
}

const results = [];
for (const url of urls) {
  for (const name of profileNames) {
    const p = PROFILES[name];
    const { browser, engine } = await getBrowser(p.engine);
    const dev = p.device && pw.devices?.[p.device];
    const ctxOpts = { viewport: p.viewport, deviceScaleFactor: p.dpr, isMobile: !!p.mobile && engine !== 'firefox', hasTouch: !!p.touch,
      locale: opt('locale', 'en-US'), colorScheme: opt('scheme', 'light'), reducedMotion: flag('reduced-motion') ? 'reduce' : 'no-preference' };
    if (dev?.userAgent) ctxOpts.userAgent = dev.userAgent;
    const context = await browser.newContext(ctxOpts);
    const lsPairs = (opt('local-storage', '') || '').split(';').map((x) => x.split('=')).filter((x) => x[0] && x.length >= 2).map(([k, ...v]) => [k.trim(), v.join('=').trim()]);
    if (lsPairs.length) await context.addInitScript((pairs) => { try { for (const [k, v] of pairs) localStorage.setItem(k, v); } catch {} }, lsPairs);
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => consoleErrors.push(String(e.message || e).slice(0, 200)));
    const item = { url, profile: name, label: p.label, engine, requested: p.engine, emulated: engine !== p.engine, viewport: p.viewport, dpr: p.dpr, touch: !!p.touch };
    try {
      try { await page.goto(url, { waitUntil: 'networkidle', timeout: Number(opt('timeout', '30000')) }); }
      catch { await page.goto(url, { waitUntil: 'load', timeout: 30000 }); }
      await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
      await page.waitForTimeout(WAIT);
      if (opt('eval', '')) { await page.evaluate(opt('eval')); await page.waitForTimeout(WAIT); }
      const slug = (urls.length > 1 ? new URL(url).pathname.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') + '__' : '') + name;
      item.shot = path.join(OUT, slug + '.png');
      await page.screenshot({ path: item.shot, fullPage: FULL, scale: FULL ? 'css' : 'device' });
      item.data = await page.evaluate(analyze, { touch: !!p.touch });
    } catch (e) { item.error = String(e.message || e).split('\n')[0]; }
    item.consoleErrors = consoleErrors;
    results.push(item);
    await context.close();
    process.stdout.write(`· ${name.padEnd(18)} ${item.error ? 'ERROR ' + item.error : 'ok'}${item.emulated ? ' (emulated with Chromium)' : ''}\n`);
  }
}
for (const b of Object.values(browsers)) await b.close();

// ------------------------------------------------------------------ findings
const findings = [];
const F = (sev, profile, id, msg) => findings.push({ sev, profile, id, msg });
for (const r of results) {
  if (r.error) { F('error', r.profile, 'load', `Could not load: ${r.error}`); continue; }
  const d = r.data;
  if (d.overflowX) F('error', r.profile, 'horizontal-scroll', `${d.overflowX}px of horizontal scroll. Culprits: ${d.overflowEls.map((x) => x.el).slice(0, 4).join(' · ')}`);
  const errT = d.smallTargets.filter((t) => t.sev === 'error'); const warnT = d.smallTargets.filter((t) => t.sev === 'warn');
  if (errT.length) F('error', r.profile, 'target-24', `${errT.length} controls <24px: ${errT.slice(0, 4).map((t) => `${t.el} (${t.w}×${t.h})`).join(' · ')}`);
  if (warnT.length) F('warn', r.profile, 'target-44', `${warnT.length} controls <44px on touch: ${warnT.slice(0, 4).map((t) => `${t.el} (${t.w}×${t.h})`).join(' · ')}`);
  const off = d.centering.filter((c) => Math.abs(c.offset) >= 1);
  if (off.length) F(off.some((c) => Math.abs(c.offset) >= 2) ? 'error' : 'warn', r.profile, 'optical-centering', `${off.length} buttons with off-center text: ${off.slice(0, 4).map((c) => `${c.el} ${c.offset > 0 ? '↓' : '↑'}${Math.abs(c.offset)}px [${c.font}]`).join(' · ')}`);
  const hs = Object.keys(d.buttonHeights).map(Number).sort((a, b) => a - b);
  if (hs.length > 4) F('warn', r.profile, 'button-heights', `${hs.length} different button heights (${hs.join(', ')}px): no size system`);
  if (d.bigButtons.length) F('warn', r.profile, 'huge-button', `Desktop buttons taller than 56px: ${d.bigButtons.slice(0, 4).map((b) => `${b.el} (${b.h}px)`).join(' · ')}`);
  const byTag = {}; for (const h of d.headings) (byTag[h.tag] ||= new Set()).add(h.fs);
  for (const [tag, set] of Object.entries(byTag)) if (set.size > 1) F('warn', r.profile, 'inconsistent-headings', `${tag} with ${set.size} different sizes (${[...set].sort((a, b) => a - b).join(', ')}px)`);
  for (const t of d.titleRows) F('info', r.profile, 'heading-rows', `".${t.cls}" headings on the same row take ${t.lines} lines (cards of different heights): use subgrid or min-height: 2lh`);
  const failedFonts = d.fonts.filter((f) => f.status === 'error'); const pending = d.fonts.filter((f) => f.status === 'loading');
  if (failedFonts.length) F('error', r.profile, 'font-failed', `Fonts that failed to load: ${[...new Set(failedFonts.map((f) => f.family))].join(', ')} → the system fallback is shown`);
  if (pending.length) F('warn', r.profile, 'font-pending', `Fonts still loading: ${[...new Set(pending.map((f) => f.family))].join(', ')}`);
  if (d.blurryImgs.length) F('warn', r.profile, 'blurry-image', `${d.blurryImgs.length} images too low-res for ${r.dpr}x: ${d.blurryImgs.slice(0, 3).map((i) => `${i.el} (${i.natural}px, needs ~${i.needed}px)`).join(' · ')}`);
  if (d.clipped.length) F('warn', r.profile, 'clipped-text', `Text clipped without an ellipsis: ${d.clipped.slice(0, 4).map((c) => c.el).join(' · ')}`);
  const nSizes = Object.keys(d.fontSizes).length; if (nSizes > 12) F('info', r.profile, 'text-sizes', `${nSizes} different text sizes in the view: review the type scale`);
  if (r.consoleErrors.length) F('warn', r.profile, 'console', `${r.consoleErrors.length} console errors: ${r.consoleErrors[0]}`);
  if (d.rootFont !== '16px') F('info', r.profile, 'root-font', `Root font-size = ${d.rootFont} (16px is the norm)`);
}
// Comparisons between desktop profiles
const desk = results.filter((r) => r.data && !r.touch);
if (desk.length > 1) {
  const sorted = [...desk].sort((a, b) => a.viewport.width - b.viewport.width);
  const narrow = sorted[0], wide = sorted[sorted.length - 1];
  const hmap = (r) => new Map(r.data.headings.map((h) => [h.tag + '|' + h.text, h]));
  const A = hmap(narrow), B = hmap(wide);
  const grow = []; for (const [k, h] of A) { const o = B.get(k); if (o && o.fs / h.fs > 1.15) grow.push(`${h.tag} "${h.text.slice(0, 28)}" ${h.fs}→${o.fs}px`); }
  if (grow.length) F('error', `${narrow.profile}→${wide.profile}`, 'viewport-scaling', `${grow.length} headings grow with the screen width (vw/clamp without a cap): ${grow.slice(0, 4).join(' · ')}`);
  const bmap = (r) => new Map(r.data.buttons.map((b) => [b.key, b]));
  const C = bmap(narrow), D = bmap(wide); const bgrow = [];
  for (const [k, b] of C) { const o = D.get(k); if (o && (o.h / b.h > 1.15 || o.fs / b.fs > 1.15)) bgrow.push(`"${k.slice(0, 24)}" height ${Math.round(b.h)}→${Math.round(o.h)}px, text ${Math.round(b.fs * 10) / 10}→${Math.round(o.fs * 10) / 10}px`); }
  if (bgrow.length) F('error', `${narrow.profile}→${wide.profile}`, 'viewport-scaling', `${bgrow.length} buttons grow with the screen width: ${bgrow.slice(0, 4).join(' · ')}`);
  // heading line counts that differ between desktop devices
  const ref = desk.find((r) => r.profile.startsWith('windows')) || narrow;
  const R = hmap(ref); const diff = [];
  for (const r of desk) { if (r === ref) continue; for (const [k, h] of hmap(r)) { const o = R.get(k); if (o && o.lines !== h.lines) diff.push(`${h.tag} "${h.text.slice(0, 24)}": ${o.lines} line(s) on ${ref.profile}, ${h.lines} on ${r.profile}`); } }
  if (diff.length) F('warn', 'desktop', 'heading-lines', `${diff.length} headings change their line count between devices: ${diff.slice(0, 4).join(' · ')}`);
}
// macOS/iOS prediction: WebKit and Chromium on Windows use the Windows metrics (usWin/typo),
// so the offset a Mac will show (hhea metrics) can only be computed from the font file.
async function predictMac() {
  const faces = new Map();
  for (const r of results) for (const f of r.data?.fontFaces || []) { const k = f.family + '|' + f.url; if (!faces.has(k)) faces.set(k, f); }
  const used = new Set(results.flatMap((r) => [...(r.data?.centering || []).map((c) => c.font), ...(r.data?.headings || []).map((h) => h.family)]).map((x) => x.toLowerCase()));
  const list = [...faces.values()].filter((f) => used.has(f.family.toLowerCase())).slice(0, 8);
  if (!list.length) return;
  const dir = path.join(OUT, 'fonts'); fs.mkdirSync(dir, { recursive: true });
  const files = []; let req = null;
  for (const [i, f] of list.entries()) {
    try {
      let buf;
      if (f.url.startsWith('file:')) buf = fs.readFileSync(fileURLToPath(f.url));
      else if (/^https?:/.test(f.url)) { req ||= await pw.request.newContext(); const r = await req.get(f.url); if (!r.ok()) continue; buf = await r.body(); }
      else continue;
      const ext = (f.url.match(/\.(woff2|woff|ttf|otf)(\?|#|$)/i) || [, 'font'])[1];
      const file = path.join(dir, `${i}-${f.family.replace(/[^a-z0-9]+/gi, '_')}-${f.weight}.${ext}`);
      fs.writeFileSync(file, buf); files.push({ ...f, file });
    } catch {}
  }
  if (req) await req.dispose();
  if (!files.length) return;
  const py = path.join(path.dirname(fileURLToPath(import.meta.url)), 'moon-fontmetrics.py');
  let rows = null;
  for (const cmd of ['python', 'python3', 'py']) {
    try { rows = JSON.parse(execFileSync(cmd, [py, 'check', '--json', ...files.map((f) => f.file)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); break; }
    catch (e) { if (e.stdout && /^\s*\[/.test(e.stdout)) { rows = JSON.parse(e.stdout); break; } }
  }
  if (!rows) { notes.push('No macOS metrics prediction: Python with fontTools is missing (pip install fonttools brotli).'); return; }
  for (const [i, row] of rows.entries()) {
    const f = files[i];
    // With ascent/descent-override, Chrome/Edge/Firefox (on Windows too) use those values; Safari ignores them and uses hhea.
    let diff = row.diff_em; let how = '';
    if (f.ascentOverride != null && f.descentOverride != null && row.cap_em != null) {
      const winOff = ((f.ascentOverride - f.descentOverride) - row.cap_em) / 2;
      diff = row.mac_offset_em - winOff;
      how = ' (with ascent/descent-override)';
    }
    const px = Math.abs(diff * 16); const dirTxt = diff > 0 ? 'lower' : 'higher';
    if (px < 0.5 && how) { F('info', 'macOS/iOS (prediction)', 'font-metrics', `"${f.family}" ${f.weight}: same on Windows and Mac thanks to the overrides (difference ${px.toFixed(2)}px at 16px).`); continue; }
    if (px >= 0.5) F(px >= 1 ? 'error' : 'warn', 'macOS/iOS (prediction)', 'font-metrics', `"${f.family}" ${f.weight}: on Mac/iPhone the text will sit ${px.toFixed(2)}px ${dirTxt} than on Windows at 16px (${(px * 0.875).toFixed(2)}px at 14px). Windows screenshots do not show it. Fix: moon-fontmetrics.py fix (if the license allows it) or text-box-trim on the labels.`);
    else F('info', 'macOS/iOS (prediction)', 'font-metrics', `"${f.family}" ${f.weight}: metrics consistent between Windows and Mac (difference ${px.toFixed(2)}px at 16px).`);
  }
}
await predictMac();

const order = { error: 0, warn: 1, info: 2 };
// Merge identical findings across profiles
{
  const map = new Map();
  for (const f of findings) { const k = f.sev + '|' + f.id + '|' + f.msg; if (map.has(k)) map.get(k).profiles.push(f.profile); else map.set(k, { ...f, profiles: [f.profile] }); }
  findings.length = 0;
  for (const g of map.values()) findings.push({ sev: g.sev, id: g.id, msg: g.msg, profile: g.profiles.length === results.length && results.length > 1 ? 'all' : g.profiles.join(', ') });
}
findings.sort((a, b) => order[a.sev] - order[b.sev]);

// ------------------------------------------------------------------ report
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const report = { generated: new Date().toISOString(), urls, notes, profiles: results.map(({ data, ...r }) => ({ ...r, metrics: data && { vw: data.vw, dpr: data.dpr, rootFont: data.rootFont, buttonHeights: data.buttonHeights, centering: data.centering, headings: data.headings, fonts: data.fonts, fontFaces: data.fontFaces } })), findings };
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
const cards = results.map((r) => `<figure><figcaption><b>${esc(r.label)}</b><span>${r.viewport.width}×${r.viewport.height} @${r.dpr}x · ${r.engine}${r.emulated ? ' <em>emulated</em>' : ''}</span></figcaption>${r.shot ? `<a href="${esc(path.basename(r.shot))}"><img loading="lazy" src="${esc(path.basename(r.shot))}" alt="${esc(r.label)}"></a>` : `<p class="err">${esc(r.error || '')}</p>`}</figure>`).join('\n');
const rows = findings.map((f) => `<tr class="${f.sev}"><td>${{ error: 'Error', warn: 'Warning', info: 'Info' }[f.sev]}</td><td>${esc(f.profile)}</td><td><code>${esc(f.id)}</code></td><td>${esc(f.msg)}</td></tr>`).join('\n');
const centerRows = results.filter((r) => r.data).map((r) => {
  const c = r.data.centering; if (!c.length) return '';
  const max = c.reduce((m, x) => (Math.abs(x.offset) > Math.abs(m.offset) ? x : m), c[0]);
  return `<tr><td>${esc(r.profile)}</td><td>${r.engine}</td><td>${c.length}</td><td>${max.offset > 0 ? '↓' : '↑'}${Math.abs(max.offset)}px</td><td>${esc(max.el)}</td><td>${esc(max.font)} (asc ${max.ascent} / desc ${max.descent})</td></tr>`;
}).join('\n');
fs.writeFileSync(path.join(OUT, 'report.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MoonDesign · device matrix</title>
<style>:root{color-scheme:light dark;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}body{margin:0 auto;padding:2rem;max-width:110rem}h1{font-size:1.6rem;margin:0 0 .25rem}h2{font-size:1.15rem;margin:2.5rem 0 .75rem}.meta{opacity:.7;margin:0 0 1rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(18rem,1fr));gap:1rem}figure{margin:0;border:1px solid color-mix(in oklab,currentColor 15%,transparent);border-radius:.6rem;overflow:hidden}figcaption{display:flex;flex-direction:column;padding:.6rem .8rem;font-size:.85rem}figcaption span{opacity:.7}figure img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;object-position:top center;background:color-mix(in oklab,currentColor 6%,transparent)}
table{width:100%;border-collapse:collapse;font-size:.88rem}td,th{text-align:left;padding:.45rem .6rem;border-bottom:1px solid color-mix(in oklab,currentColor 12%,transparent);vertical-align:top}tr.error td:first-child{color:#c62828;font-weight:600}tr.warn td:first-child{color:#b26a00;font-weight:600}em{font-style:normal;background:#b26a0022;padding:0 .3rem;border-radius:.3rem}.note{padding:.75rem 1rem;border-radius:.5rem;background:#b26a0018}.err{padding:1rem;color:#c62828}code{font-size:.82rem}</style></head><body>
<h1>MoonDesign · device matrix</h1><p class="meta">${esc(urls.join(', '))} · ${esc(report.generated)}</p>
${notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
<p class="note">WebKit on Windows reproduces Safari's layout, units and engine, but it uses Windows font metrics and rasterization: the offset caused by macOS metrics is computed separately (rule <code>font-metrics</code>). Confirm the final look on a real Apple device.</p>
<h2>Screenshots</h2><div class="grid">${cards}</div>
<h2>Findings (${findings.length})</h2><table><thead><tr><th>Level</th><th>Profile</th><th>Rule</th><th>Detail</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No findings.</td></tr>'}</tbody></table>
<h2>Optical centering of button labels</h2><table><thead><tr><th>Profile</th><th>Engine</th><th>Buttons measured</th><th>Worst offset</th><th>Button</th><th>Font (metrics used)</th></tr></thead><tbody>${centerRows}</tbody></table>
</body></html>`);

if (flag('json')) console.log(JSON.stringify(report, null, 2));
else {
  const c = { error: 0, warn: 0, info: 0 }; for (const f of findings) c[f.sev]++;
  console.log(`\nMoonDesign · device matrix — ${results.length} screenshots · Errors ${c.error} · Warnings ${c.warn} · Info ${c.info}`);
  for (const n of notes) console.log('NOTE: ' + n);
  for (const f of findings) console.log(`[${{ error: 'ERROR', warn: 'WARN ', info: 'INFO ' }[f.sev]}] ${f.profile} · ${f.id} — ${f.msg}`);
  console.log(`\nReport: ${path.join(OUT, 'report.html')}`);
}
