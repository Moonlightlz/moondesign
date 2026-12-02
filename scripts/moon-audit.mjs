#!/usr/bin/env node
// MoonDesign · moon-audit.mjs — static scanner for cross-device compatibility risks
// (Windows 125%/150% · macOS · iPhone · iPad · iMac) and UI quality.
// No dependencies. Node 18+.
//
// Usage:
//   node moon-audit.mjs [path ...] [--json] [--strict] [--max N] [--quiet]
//     path      file or folder (default: current folder)
//     --json    JSON output
//     --strict  exit code 1 if there are errors
//     --max N   maximum occurrences listed per rule (default 8)
//     --quiet   summary only

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const maxIdx = args.indexOf('--max');
const MAX = maxIdx >= 0 ? Number(args[maxIdx + 1]) || 8 : 8;
const targets = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--max');
if (!targets.length) targets.push('.');

const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.output',
  'coverage', 'vendor', '.vercel', '.svelte-kit', '.astro', 'moondesign-shots', '.cache', '.turbo',
  '__pycache__', '.venv', 'venv', 'graphify-out', '.idea', '.vscode']);
const CSS_EXT = new Set(['.css', '.scss', '.sass', '.less', '.pcss']);
const HTML_EXT = new Set(['.html', '.htm']);
const TPL_EXT = new Set(['.jsx', '.tsx', '.vue', '.svelte', '.astro', '.js', '.ts', '.mjs']);

// ---------------------------------------------------------------- utilities
function walk(p, out = []) {
  let st; try { st = fs.statSync(p); } catch { return out; }
  if (st.isDirectory()) {
    if (IGNORE_DIRS.has(path.basename(p))) return out;
    for (const f of fs.readdirSync(p)) walk(path.join(p, f), out);
  } else {
    const ext = path.extname(p).toLowerCase();
    if (/\.min\.(css|js)$/i.test(p)) return out;
    if (st.size > 2_000_000) return out;
    if (CSS_EXT.has(ext) || HTML_EXT.has(ext) || TPL_EXT.has(ext)) out.push(p);
  }
  return out;
}
const lineAt = (src, idx) => { let n = 1; for (let i = 0; i < idx && i < src.length; i++) if (src.charCodeAt(i) === 10) n++; return n; };
const blank = (s) => s.replace(/[^\n]/g, ' ');

function stripComments(src, scss) {
  let s = src.replace(/\/\*[\s\S]*?\*\//g, blank);
  if (scss) s = s.replace(/(^|[^:"'\\])\/\/[^\n]*/g, (m, p) => p + blank(m.slice(p.length)));
  return s;
}

// Minimal CSS parser: returns rules {selector, decls[], body, line, ctx[]}
function parseCss(src) {
  const rules = []; const stack = []; let seg = 0; let quote = null; let paren = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === quote && src[i - 1] !== '\\') quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '(') { paren++; continue; }
    if (c === ')') { paren = Math.max(0, paren - 1); continue; }
    if (paren) continue;
    if (c === '{') {
      const raw = src.slice(seg, i);
      stack.push({ header: raw.trim(), headerIdx: seg + (raw.length - raw.trimStart().length), bodyStart: i + 1 });
      seg = i + 1;
    }
    else if (c === ';') { seg = i + 1; }
    else if (c === '}') {
      const fr = stack.pop(); seg = i + 1; if (!fr) continue;
      const rawBody = src.slice(fr.bodyStart, i);
      const body = removeNested(rawBody);
      const ctx = stack.map((s) => s.header);
      rules.push({ selector: fr.header, body, decls: parseDecls(body), line: lineAt(src, fr.headerIdx), ctx });
    }
  }
  return rules;
}
function removeNested(body) {
  let out = ''; let depth = 0;
  for (const ch of body) { if (ch === '{') depth++; else if (ch === '}') depth--; else if (depth === 0) out += ch; }
  // leftover headers of nested blocks (text without ':' before a removed '{') are dropped by parseDecls
  return out;
}
function parseDecls(body) {
  const decls = []; let cur = ''; let paren = 0;
  for (const ch of body) {
    if (ch === '(') paren++; if (ch === ')') paren--;
    if (ch === ';' && paren <= 0) { pushDecl(cur, decls); cur = ''; } else cur += ch;
  }
  pushDecl(cur, decls);
  return decls;
}
function pushDecl(raw, decls) {
  const i = raw.indexOf(':'); if (i < 1) return;
  const prop = raw.slice(0, i).trim().toLowerCase(); const value = raw.slice(i + 1).trim();
  if (!/^-?-?[a-z-]+$/.test(prop)) return;
  decls.push({ prop, value, important: /!important/i.test(value) });
}
const toPx = (v) => {
  const m = String(v).trim().match(/^(-?\d*\.?\d+)(px|rem|em)?$/i); if (!m) return null;
  const n = parseFloat(m[1]); const u = (m[2] || 'px').toLowerCase();
  return u === 'px' ? n : n * 16;
};

// ---------------------------------------------------------------- findings
const findings = [];
const project = { hasFocusVisible: false, hasTextSizeAdjust: false, hasSmoothing: false, hasGutter: false,
  usesSafeArea: false, hasViewportFit: false, htmlFiles: 0, hexColors: 0, varColors: 0, important: 0,
  pxFont: 0, remFont: 0, hoverUnguarded: 0, hoverGuarded: 0 };
function add(id, sev, file, line, msg, fix, ref) { findings.push({ id, sev, file, line, msg, fix, ref }); }

// "boton" and "campo" also catch Spanish class names (button / field)
const CONTROL_RE = /(^|[\s.#\-_>+~,(])(btn|button|boton|chip|badge|pill|tag|tab|toggle|nav-link|menu-item|input|select|segmented|cta)([\s.:\-_#[)>+~,]|$)/i;
const INPUT_RE = /(^|[\s,>+~(])(input|select|textarea)([\s.:#[,)>+~]|$)|\.(form-control|input|field|campo|textbox)\b/i;
const OVERLAY_RE = /modal|dialog|popup|popover|overlay|toast|lightbox|drawer|sheet/i;
// The element that actually receives the rule: last compound of each selector (no pseudo-elements)
const targetsOf = (sel) => sel.split(',').map((s) => s.trim().split(/\s*[\s>+~]\s*/).pop() || '')
  .filter((t) => !t.includes('::') && !/:(before|after)\b/.test(t));
const isControl = (sel) => targetsOf(sel).some((t) => CONTROL_RE.test(' ' + t));
const isInput = (sel) => targetsOf(sel).some((t) => INPUT_RE.test(' ' + t));
const cappedClamp = (v) => /clamp\(/.test(v) && (() => { const p = v.slice(v.indexOf('clamp(') + 6).split(','); return p.length >= 3 && !/v[hw]|[dsl]vh/.test(p[0]) && !/v[hw]|[dsl]vh/.test(p[2]); })();

function auditCss(file, src) {
  if (/@import\s+["']tailwindcss|@tailwind\s+base/.test(src)) project.tailwind = true;
  const scss = /\.(scss|sass|less)$/i.test(file);
  const clean = stripComments(src, scss);
  const rules = parseCss(clean);
  for (const r of rules) {
    const sel = r.selector; const ctx = r.ctx.join(' ');
    const has = (p) => r.decls.find((d) => d.prop === p);
    const isFontFace = /^@font-face/i.test(sel);
    if (/:focus-visible/.test(sel)) project.hasFocusVisible = true;
    for (const d of r.decls) {
      const v = d.value.toLowerCase();
      if (d.important) project.important++;
      if (d.prop === '-webkit-text-size-adjust' || d.prop === 'text-size-adjust') project.hasTextSizeAdjust = true;
      if (d.prop === '-webkit-font-smoothing') project.hasSmoothing = true;
      if (d.prop === 'scrollbar-gutter') project.hasGutter = true;
      if (/env\(\s*safe-area-inset/.test(v)) project.usesSafeArea = true;
      if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(v) && !d.prop.startsWith('--')) project.hexColors++;
      if (/var\(--/.test(v)) project.varColors++;

      // --- font sizes
      if (d.prop === 'font-size' || (d.prop === 'font' && /\d/.test(v))) {
        if (/\d(\.\d+)?vw\b/.test(v) || /\d(\.\d+)?vmin\b|\d(\.\d+)?vmax\b/.test(v)) {
          if (!/clamp\(/.test(v)) add('vw-font', 'error', file, r.line, `Uncapped vw font-size in "${sel}" (${d.value})`, 'Use rem tokens; for landing headlines: clamp(min-rem, rem + vw, max-rem).', '01 R2');
          else {
            const parts = v.slice(v.indexOf('clamp(') + 6).split(',');
            if (parts.length >= 3 && /vw/.test(parts[2])) add('vw-font-max', 'warn', file, r.line, `clamp() with a vw maximum in "${sel}"`, 'The third argument must be rem, otherwise it keeps growing on an iMac.', '01 R2');
            if (parts.length >= 2 && /vw/.test(parts[1]) && !/rem|em|px/.test(parts[1])) add('vw-font-zoom', 'warn', file, r.line, `clamp() with a vw-only preferred value in "${sel}"`, 'Use "1rem + 2vw" so the user\'s zoom still works (WCAG 1.4.4).', '03 §1');
          }
        }
        const px = toPx(d.value.replace(/!important/i, ''));
        if (px !== null && !isFontFace) {
          if (/px\s*(!important)?$/i.test(d.value)) project.pxFont++; else project.remFont++;
          if (px < 11) add('tiny-text', 'error', file, r.line, `${px}px text in "${sel}"`, 'Nothing below 11px; metadata ≥12–13px.', '03 §2');
          else if (px < 12) add('tiny-text', 'warn', file, r.line, `${px}px text in "${sel}"`, 'Recommended minimum 12px (13–14 for metadata).', '03 §2');
          if (px < 16 && isInput(sel) && !/min-width|pointer:\s*fine|hover:\s*hover/.test(ctx))
            add('ios-input-zoom', 'warn', file, r.line, `Field with ${px}px text in "${sel}": iOS zooms in on focus`, 'font-size ≥16px on touch; 14px only inside @media (pointer: fine).', '01 §1.8');
        }
      }
      // --- viewport heights
      if (/^(min-|max-)?height$/.test(d.prop) && /\d(\.\d+)?vh\b/.test(v) && !r.decls.some((x) => /[dsl]vh/.test(x.value)))
        add('vh-ios', 'warn', file, r.line, `${d.prop}: ${d.value} in "${sel}" without dvh/svh`, 'Add a second declaration with dvh (or svh) after the vh one.', '01 §1.8');
      if (/vh|vw/.test(v) && /^(min-)?height$|^padding/.test(d.prop) && isControl(sel))
        add('control-viewport-unit', cappedClamp(v) ? 'info' : 'error', file, r.line, `Control "${sel}" sized with viewport units (${d.prop}: ${d.value})`, 'Use --moon-control-h (rem) per pointer type.', '01 R4');
      if (/^(min-)?width$/.test(d.prop) && /\b100vw\b/.test(v))
        add('width-100vw', 'warn', file, r.line, `${d.prop}: 100vw in "${sel}"`, 'On Windows it includes the scrollbar → horizontal scroll. Use 100%.', '01 §1.6');
      // --- centering with translate
      if (((d.prop === 'transform' && /translate\(\s*-50%\s*,\s*-50%\s*\)/.test(v)) || (d.prop === 'translate' && /-50%\s+-50%/.test(v))) && targetsOf(sel).length)
        add('translate-center', OVERLAY_RE.test(sel) ? 'warn' : 'info', file, r.line, `translate(-50%,-50%) in "${sel}"`, 'Can blur text at 1.25x/1.5x (Windows). Center with inset:0; margin:auto or grid.', '01 §1.7');
      // --- Safari prefixes
      if (d.prop === 'backdrop-filter' && !has('-webkit-backdrop-filter'))
        add('safari-prefix', 'warn', file, r.line, `backdrop-filter without -webkit-backdrop-filter in "${sel}"`, 'Safari <18 needs the prefix.', '01 §1.9');
      if (d.prop === 'background-clip' && /text/.test(v)) {
        if (!has('-webkit-background-clip')) add('safari-prefix', 'error', file, r.line, `background-clip: text without the prefix in "${sel}"`, 'Add -webkit-background-clip: text.', '01 §1.9');
        add('gradient-text', 'info', file, r.line, `Gradient text in "${sel}"`, 'A "slop" pattern (ref 09) unless the brand asks for it.', '09 §2');
      }
      if (d.prop === 'line-clamp' && !has('-webkit-line-clamp'))
        add('safari-prefix', 'warn', file, r.line, `line-clamp without -webkit-line-clamp in "${sel}"`, 'Use display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:N.', '01 §1.9');
      if (d.prop === 'user-select' && !has('-webkit-user-select'))
        add('safari-prefix', 'info', file, r.line, `user-select without -webkit-user-select in "${sel}"`, 'Safari needs the prefix.', '01 §1.9');
      if ((d.prop === 'mask' || d.prop === 'mask-image') && !has('-webkit-' + d.prop))
        add('safari-prefix', 'info', file, r.line, `${d.prop} without the -webkit- prefix in "${sel}"`, 'Safari <15.4 needs -webkit-mask.', '01 §1.9');
      // --- focus
      if (d.prop === 'outline' && /^(none|0)\b/.test(v) && /:focus(?!-visible|-within)/.test(sel))
        add('focus-removed', 'warn', file, r.line, `outline removed in "${sel}"`, 'Use :focus-visible with a 2–3px ring at 3:1 contrast.', '07 §1');
      // --- motion
      if (/^transition(-property)?$/.test(d.prop) && /(^|[\s,])all\b/.test(v))
        add('transition-all', 'info', file, r.line, `transition: all in "${sel}"`, 'List the exact properties (transform, opacity, color…).', '08 §6');
      if (/scale\(\s*0\s*\)/.test(v)) add('scale-zero', 'info', file, r.line, `scale(0) in "${sel}"`, 'Enter from scale(.95) + opacity 0.', '08 §5');
      if (/^(transition|animation)(-timing-function)?$/.test(d.prop) && /\bease-in\b(?!-out)/.test(v))
        add('ease-in', 'info', file, r.line, `ease-in in "${sel}"`, 'For UI use ease-out (cubic-bezier(.23,1,.32,1)).', '08 §3');
      if (/^(width|height|top|left|right|bottom|margin|padding)/.test(v.split(/[\s,]/)[0]) && /^transition(-property)?$/.test(d.prop))
        add('animate-layout', 'info', file, r.line, `Transition on a layout property in "${sel}" (${d.value})`, 'Animate transform/opacity.', '08 §6');
      // --- layers, hairlines, line height
      if (d.prop === 'z-index' && Number(v) >= 1000) add('z-index-arbitrary', 'info', file, r.line, `z-index: ${d.value} in "${sel}"`, 'Use the semantic scale (--moon-z-*).', '02 §3');
      if (/^border(-(top|right|bottom|left))?(-width)?$/.test(d.prop) && /(^|\s)0?\.5px/.test(v))
        add('half-px-border', 'info', file, r.line, `0.5px border in "${sel}"`, 'Disappears at 1x/1.25x (Windows). Use 1px.', '01 §1.7');
      if (d.prop === 'line-height' && v === 'normal') add('line-height-normal', 'info', file, r.line, `line-height: normal in "${sel}"`, 'Varies by font and OS; use a unitless value.', '03 §4');
    }
    // --- controls with a fixed height / centering via line-height
    const h = has('height'); const lh = has('line-height');
    if (h && isControl(sel) && !/^@/.test(sel) && /\d(px|rem|em)\b/.test(h.value) && !/auto|100%|fit-content/.test(h.value)) {
      if (lh && lh.value.trim() === h.value.trim()) add('lineheight-centering', 'warn', file, r.line, `"${sel}" centers its text with line-height = height (${h.value})`, 'Depends on each OS\'s font metrics. Use inline-flex + align-items:center + min-height.', '01 R5');
      else add('fixed-height-control', 'info', file, r.line, `"${sel}" with a fixed height (${h.value})`, 'Prefer min-height + inline-flex so the text is neither clipped nor off-center.', '01 R5');
    }
    let pt = has('padding-top')?.value, pb = has('padding-bottom')?.value;
    const pad = has('padding');
    if (pad && (!pt || !pb)) {
      const p = pad.value.replace(/!important/i, '').trim().split(/\s+/);
      if (p.length === 3 || p.length === 4) { pt = pt || p[0]; pb = pb || p[2]; }
    }
    if (pt && pb && isControl(sel)) {
      const a = toPx(pt), b = toPx(pb);
      if (a !== null && b !== null && Math.abs(a - b) >= 1 && Math.abs(a - b) <= 4)
        add('magic-padding', 'warn', file, r.line, `"${sel}" with asymmetric vertical padding (${pt} / ${pb})`, 'A typical "eyeballed" fix for one OS: fix the font metrics or use text-box-trim.', '01 §1.3');
    }
    // --- fixed bars without safe area
    const pos = has('position');
    if (pos && /fixed|sticky/.test(pos.value) && r.decls.some((d) => d.prop === 'bottom' && /^0(px)?$/.test(d.value.trim())) && !/safe-area/.test(r.body))
      add('safe-area', 'warn', file, r.line, `"${sel}" fixed to the bottom without env(safe-area-inset-bottom)`, 'padding-bottom: max(1rem, env(safe-area-inset-bottom)).', '04 §6');
    // --- hover without a media query
    if (/:hover/.test(sel)) {
      if (/hover:\s*hover|any-hover/.test(ctx)) project.hoverGuarded++;
      else { project.hoverUnguarded++; if (has('transform')) add('hover-sticky', 'info', file, r.line, `"${sel}" moves on :hover without @media (hover: hover)`, 'On iOS the hover state sticks after a tap.', '01 §1.8'); }
    }
    // --- @font-face
    if (isFontFace) {
      if (!has('font-display')) add('font-display', 'warn', file, r.line, '@font-face without font-display', 'font-display: swap (or optional).', '01 R8');
      const src2 = has('src');
      if (src2 && !/woff2/.test(src2.value)) add('font-format', 'info', file, r.line, '@font-face without woff2', 'Serve woff2 (lighter, supported everywhere).', '01 R8');
      if (has('ascent-override') || has('descent-override')) add('font-override-safari', 'info', file, r.line, '@font-face with ascent/descent-override', 'Safari ignores them: normalize the file with moon-fontmetrics.py for Mac/iPhone.', '01 §1.3');
    }
  }
}

function auditHtml(file, src) {
  if (!/<head[\s>]/i.test(src)) return;
  project.htmlFiles++;
  const vp = src.match(/<meta[^>]+name=["']viewport["'][^>]*>/i);
  if (!vp) add('viewport-missing', 'error', file, 1, 'Missing <meta name="viewport">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', '01 R1');
  else {
    const l = lineAt(src, vp.index);
    if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(vp[0])) add('viewport-zoom-blocked', 'warn', file, l, 'The viewport blocks zoom', 'Remove user-scalable/maximum-scale; fix iOS zoom with inputs ≥16px.', '01 §1.8');
    if (/viewport-fit\s*=\s*cover/i.test(vp[0])) project.hasViewportFit = true;
  }
  if (!/format-detection/i.test(src)) add('format-detection', 'info', file, 1, 'No <meta name="format-detection" content="telephone=no">', 'iOS turns numbers into blue links and shifts the alignment.', '01 §1.8');
  if (/<html(?![^>]*\blang=)[^>]*>/i.test(src)) add('lang-missing', 'warn', file, 1, '<html> without lang', 'Add lang="en" (or the actual language).', '07 §2');
  let m; const imgRe = /<img\b[^>]*>/gi; let noDim = 0; let first = 0;
  while ((m = imgRe.exec(src))) if (!/\bwidth=|\bheight=|aspect-ratio/i.test(m[0])) { noDim++; first = first || lineAt(src, m.index); }
  if (noDim) add('img-dimensions', 'info', file, first, `${noDim} <img> without width/height`, 'Prevents layout shifts (CLS).', '12 §2');
  auditInline(file, src);
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
function auditInline(file, src) {
  if (/["'`\s]antialiased["'`\s]/.test(src)) project.hasSmoothing = true;
  if (/["'`\s]\[?scrollbar-gutter/.test(src)) project.hasGutter = true;
  const rx = [
    [/text-\[\d+(\.\d+)?vw\]/g, 'vw-font', 'error', 'text-[Nvw] class: grows without limit on wide screens', 'Use the Tailwind scale or a capped clamp.', '01 R2'],
    [/fontSize\s*:\s*['"`]?[\d.]+vw/g, 'vw-font', 'error', 'fontSize in vw (inline style)', 'Use rem/tokens.', '01 R2'],
    [/style=["'][^"']*font-size\s*:\s*[\d.]+vw/g, 'vw-font', 'error', 'font-size in vw (style attribute)', 'Use rem/tokens.', '01 R2'],
    [/\bw-screen\b/g, 'width-100vw', 'warn', 'w-screen class (100vw)', 'On Windows it includes the scrollbar. Use w-full.', '01 §1.6'],
    [/\b(min-)?h-screen\b/g, 'vh-ios', 'info', 'h-screen/min-h-screen class (100vh)', 'On iPhone use min-h-dvh.', '01 §1.8'],
    [/height\s*:\s*['"`]100vh/g, 'vh-ios', 'warn', 'Inline height 100vh', 'Use 100dvh with a fallback.', '01 §1.8'],
    [/text-\[(\d|1[01])(\.\d+)?px\]/g, 'tiny-text', 'warn', 'Arbitrary text <12px', 'Minimum 12px.', '03 §2'],
  ];
  for (const [re, id, sev, msg, fix, ref] of rx) { let m; re.lastIndex = 0; while ((m = re.exec(src))) add(id, sev, file, lineAt(src, m.index), msg, fix, ref); }
  const btnRe = /<(button|a)\b[^>]*>([^<]{0,40})</gi; let m;
  while ((m = btnRe.exec(src))) if (EMOJI_RE.test(m[2])) add('emoji-icon', 'info', file, lineAt(src, m.index), `Emoji used as an icon in <${m[1]}>: "${m[2].trim()}"`, 'Looks different on Windows and Apple. Use SVG (Lucide).', '12 §1');
  if (/\boutline-none\b/.test(src) && !/focus-visible:|focus-within:|has-\[|focus:ring/.test(src))
    add('focus-check', 'info', file, 1, 'outline-none without focus-visible: variants in the file', 'Check that focus stays visible (focus-visible:ring-* here or on the container).', '07 §1');
  for (const b of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    const start = b.index + b[0].indexOf('>') + 1;              // keeps line numbers
    auditCss(file, src.slice(0, start).replace(/[^\n]/g, ' ') + b[1]);
  }
}

// ---------------------------------------------------------------- run
const roots = targets.map((t) => path.resolve(t));
const files = roots.flatMap((t) => walk(t));
const relOf = (f) => {
  for (const r of roots) {
    const base = fs.statSync(r).isDirectory() ? r : path.dirname(r);
    if (f.startsWith(base)) return path.relative(base, f) || path.basename(f);
  }
  return f;
};
for (const f of files) {
  let src; try { src = fs.readFileSync(f, 'utf8'); } catch { continue; }
  const ext = path.extname(f).toLowerCase(); const rel = relOf(f).split(path.sep).join('/');
  if (CSS_EXT.has(ext)) auditCss(rel, src);
  else if (HTML_EXT.has(ext)) auditHtml(rel, src);
  else if (TPL_EXT.has(ext)) { if (/<head[\s>]/i.test(src) && /\.(astro|vue|svelte)$/.test(ext)) auditHtml(rel, src); else auditInline(rel, src); }
}

// project-wide findings
const P = (id, sev, msg, fix, ref) => add(id, sev, '(project)', 0, msg, fix, ref);
const cssCount = files.filter((f) => CSS_EXT.has(path.extname(f).toLowerCase())).length;
if (cssCount || project.htmlFiles) {
  if (!project.hasTextSizeAdjust && !project.tailwind) P('text-size-adjust', 'info', 'No -webkit-text-size-adjust anywhere', 'iOS enlarges text on rotation. html { -webkit-text-size-adjust:100%; text-size-adjust:100% }', '01 §1.8');
  if (!project.hasSmoothing) P('font-smoothing', 'info', 'No -webkit-font-smoothing', 'macOS draws text heavier than Windows: body { -webkit-font-smoothing: antialiased }', '01 §1.5');
  if (!project.hasGutter) P('scrollbar-gutter', 'info', 'No scrollbar-gutter', 'Centered content "jumps" on Windows when the scrollbar appears: html { scrollbar-gutter: stable }', '01 §1.6');
  if (!project.hasFocusVisible) P('focus-visible', 'warn', 'No :focus-visible rule', 'Define a visible focus ring.', '07 §1');
  if (project.usesSafeArea && project.htmlFiles && !project.hasViewportFit) P('viewport-fit', 'warn', 'env(safe-area-inset-*) is used but the viewport lacks viewport-fit=cover', 'Without viewport-fit=cover the insets are 0.', '04 §6');
  if (project.hoverUnguarded > 0 && !project.tailwind) P('hover-unguarded', 'info', `${project.hoverUnguarded} :hover rules without @media (hover: hover) (${project.hoverGuarded} guarded)`, 'On touch the hover sticks; guard at least the ones that move or change layout.', '01 R11');
  if (project.pxFont > project.remFont && project.pxFont > 10) P('font-px', 'info', `${project.pxFont} font-size in px vs ${project.remFont} in rem`, 'rem respects the user\'s text-size preference.', '01 R2');
  if (project.hexColors > 40 && project.hexColors > project.varColors) P('hardcoded-colors', 'info', `${project.hexColors} literal colors vs ${project.varColors} var() uses`, 'Move colors into semantic tokens.', '02 §2');
  if (project.important > 25) P('important', 'info', `${project.important} !important declarations`, 'Usually a sign of runaway specificity; use @layer.', '02 §1');
}

// ---------------------------------------------------------------- output
const order = { error: 0, warn: 1, info: 2 };
findings.sort((a, b) => order[a.sev] - order[b.sev] || a.id.localeCompare(b.id) || String(a.file).localeCompare(String(b.file)) || a.line - b.line);
const counts = { error: 0, warn: 0, info: 0 }; for (const f of findings) counts[f.sev]++;
// Score by breadth of problems (each rule counts up to 3 occurrences), not by repetitions
const W = { error: 6, warn: 2, info: 0.5 }; const perId = new Map();
for (const f of findings) perId.set(f.id + f.sev, { sev: f.sev, n: Math.min(3, (perId.get(f.id + f.sev)?.n || 0) + 1) });
const score = Math.max(0, 100 - [...perId.values()].reduce((a, x) => a + W[x.sev] * x.n, 0));

if (flags.has('--json')) {
  console.log(JSON.stringify({ files: files.length, counts, score: Math.round(score), findings }, null, 2));
} else {
  const label = { error: 'ERROR', warn: 'WARN ', info: 'INFO ' };
  console.log(`\nMoonDesign · static audit — ${files.length} files scanned`);
  console.log(`Errors: ${counts.error} · Warnings: ${counts.warn} · Info: ${counts.info} · Score: ${Math.round(score)}/100\n`);
  if (!flags.has('--quiet')) {
    const byId = new Map(); for (const f of findings) { if (!byId.has(f.id)) byId.set(f.id, []); byId.get(f.id).push(f); }
    for (const [id, list] of byId) {
      const f0 = list[0];
      console.log(`[${label[f0.sev]}] ${id} (${list.length}) — ${f0.fix}  ·  ref ${f0.ref}`);
      for (const f of list.slice(0, MAX)) console.log(`   ${f.file}${f.line ? ':' + f.line : ''}  ${f.msg}`);
      if (list.length > MAX) console.log(`   … and ${list.length - MAX} more (use --max ${list.length})`);
    }
  }
  console.log('\nRefs: <skill>/references/<nn>-*.md');
}
if (flags.has('--strict') && counts.error > 0) process.exit(1);
