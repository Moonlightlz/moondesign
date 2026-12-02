#!/usr/bin/env python3
"""MoonDesign · moon-fontmetrics.py — vertical font metrics across operating systems.

Why: macOS/iOS position text with hhea.ascender/descender; Windows uses OS/2.usWinAscent/
usWinDescent (or sTypo* when the USE_TYPO_METRICS bit is set). If they disagree, the same
button shows its label centered on Windows and off-center on a Mac (or the other way round).

Usage:
  python moon-fontmetrics.py check font.woff2 [more fonts...] [--json]
  python moon-fontmetrics.py fix font.woff2 [--match windows|mac|typo] [--out output.woff2]
  python moon-fontmetrics.py css font.woff2 [--fallback C:/Windows/Fonts/arial.ttf] [--family "Brand"] [--match mac|windows]

Requires: pip install fonttools brotli   (brotli only to read/write .woff2)
Licenses: modifying a font file may be restricted (OFL with a Reserved Font Name, commercial
licenses). Check before using `fix`; if you cannot, use text-box-trim instead (ref 01).
"""
import argparse
import os
import sys

# The Windows console defaults to cp1252: force UTF-8 for accents and arrows
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

try:
    from fontTools.ttLib import TTFont
except ImportError:
    print("fontTools is missing. Install it with:  pip install fonttools brotli", file=sys.stderr)
    sys.exit(2)

# Sample used for the average glyph width (Latin letters, digits and common accented letters)
SAMPLE = "abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 áéíóúñ"


def glyph_bounds(font, char):
    cmap = font.getBestCmap() or {}
    g = cmap.get(ord(char))
    if not g:
        return None
    gs = font.getGlyphSet()
    try:
        from fontTools.pens.boundsPen import BoundsPen
        pen = BoundsPen(gs)
        gs[g].draw(pen)
        return pen.bounds  # (xMin, yMin, xMax, yMax)
    except Exception:
        return None


def avg_width(font):
    cmap = font.getBestCmap() or {}
    hmtx = font["hmtx"]
    widths = [hmtx[cmap[ord(c)]][0] for c in SAMPLE if ord(c) in cmap]
    return sum(widths) / len(widths) if widths else None


def read_metrics(path):
    f = TTFont(path, lazy=True)
    upm = f["head"].unitsPerEm
    hhea, os2 = f["hhea"], f["OS/2"]
    use_typo = bool(os2.fsSelection & (1 << 7))
    cap = getattr(os2, "sCapHeight", 0) or (glyph_bounds(f, "H") or (0, 0, 0, 0))[3]
    xh = getattr(os2, "sxHeight", 0) or (glyph_bounds(f, "x") or (0, 0, 0, 0))[3]
    m = {
        "path": path, "font": f, "upm": upm, "use_typo": use_typo, "os2_version": os2.version,
        "mac": (hhea.ascent, -hhea.descent, hhea.lineGap),
        "typo": (os2.sTypoAscender, -os2.sTypoDescender, os2.sTypoLineGap),
        "win": (os2.usWinAscent, os2.usWinDescent, 0),
        "bbox": (f["head"].yMax, -f["head"].yMin),
        "cap": cap, "xh": xh, "avgw": avg_width(f),
        "name": f["name"].getDebugName(4) or os.path.basename(path),
    }
    m["windows"] = m["typo"] if use_typo else m["win"]
    return m


def cap_offset_em(asc, desc, cap, upm):
    """Offset of the cap-height center from the center of the line box (em).
    Positive = the text sits LOW. Independent of line-height (the half-leading is symmetric)."""
    return ((asc - desc) - cap) / 2 / upm


def check(paths, as_json=False):
    worst = 0
    rows = []
    def say(*a, **k):  # human-readable text; silenced in JSON mode
        if not as_json:
            print(*a, **k)
    for p in paths:
        m = read_metrics(p)
        upm = m["upm"]
        say(f"\n== {m['name']}  ({os.path.basename(p)}) · unitsPerEm {upm}")
        say(f"   hhea (macOS/iOS):      asc {m['mac'][0]:>5}  desc {m['mac'][1]:>5}  gap {m['mac'][2]}")
        say(f"   OS/2 typo:             asc {m['typo'][0]:>5}  desc {m['typo'][1]:>5}  gap {m['typo'][2]}")
        say(f"   OS/2 win:              asc {m['win'][0]:>5}  desc {m['win'][1]:>5}")
        say(f"   USE_TYPO_METRICS:      {'yes' if m['use_typo'] else 'no'}  → Windows uses {'typo' if m['use_typo'] else 'win'}")
        say(f"   Cap height {m['cap']} · x-height {m['xh']} · bbox +{m['bbox'][0]}/-{m['bbox'][1]}")
        mac_off = cap_offset_em(m["mac"][0], m["mac"][1], m["cap"], upm)
        win_off = cap_offset_em(m["windows"][0], m["windows"][1], m["cap"], upm)
        diff = mac_off - win_off
        worst = max(worst, abs(diff))
        nl_mac = sum(m["mac"]) / upm
        nl_win = sum(m["windows"]) / upm
        say(f"   line-height 'normal':  Mac {nl_mac:.3f} · Windows {nl_win:.3f}")
        for size in (14, 16, 20):
            say(f"   At {size}px: caps {'low' if mac_off > 0 else 'high'} by {abs(mac_off * size):.2f}px on Mac, "
                  f"{'low' if win_off > 0 else 'high'} by {abs(win_off * size):.2f}px on Windows → difference {abs(diff * size):.2f}px")
        if abs(diff) < 0.01:
            say("   ✔ Consistent metrics across systems: centering will match on Windows and Mac.")
        else:
            side = "lower" if diff > 0 else "higher"
            say(f"   ✘ On Mac the text sits {abs(diff * 16):.2f}px {side} than on Windows at 16px.")
            say("     Fix: `fix` (if the license allows it) or text-box: trim-both cap alphabetic on the labels.")
        if abs(nl_mac - nl_win) > 0.02:
            say("   ✘ line-height 'normal' differs between operating systems: always use a numeric line-height.")
        rows.append({"file": p, "name": m["name"], "upm": upm, "use_typo": m["use_typo"],
                     "mac_offset_em": round(mac_off, 5), "win_offset_em": round(win_off, 5), "diff_em": round(diff, 5),
                     "normal_mac": round(nl_mac, 4), "normal_win": round(nl_win, 4),
                     "cap_em": round(m["cap"] / upm, 5), "mac_asc_em": round(m["mac"][0] / upm, 5),
                     "mac_desc_em": round(m["mac"][1] / upm, 5)})
    if as_json:
        import json
        print(json.dumps(rows, ensure_ascii=False))
    return 1 if worst >= 0.01 else 0


def set_typo_bit(os2):
    if os2.version < 4:
        os2.version = 4
        for attr, val in (("sxHeight", 0), ("sCapHeight", 0), ("usDefaultChar", 0), ("usBreakChar", 32), ("usMaxContext", 0)):
            if not hasattr(os2, attr):
                setattr(os2, attr, val)
    os2.fsSelection |= (1 << 7)


def fix(path, match, out):
    m = read_metrics(path)
    f = TTFont(path)
    hhea, os2 = f["hhea"], f["OS/2"]
    asc, desc, gap = {"windows": m["windows"], "mac": m["mac"], "typo": m["typo"]}[match]
    # Fold the line gap into asc/desc so 'normal' is the same everywhere (and gap = 0)
    if gap:
        asc += gap // 2
        desc += gap - gap // 2
    hhea.ascent, hhea.descent, hhea.lineGap = asc, -desc, 0
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = asc, -desc, 0
    # win must cover the bbox so old Windows does not clip glyphs; with USE_TYPO_METRICS it does not affect layout
    os2.usWinAscent = max(asc, m["bbox"][0])
    os2.usWinDescent = max(desc, m["bbox"][1])
    set_typo_bit(os2)
    if not out:
        base, ext = os.path.splitext(path)
        out = f"{base}.moon{ext}"
    f.flavor = TTFont(path, lazy=True).flavor
    f.save(out)
    print(f"✔ Saved {out}  (based on {match} metrics; asc {asc}, desc {desc}, gap 0, USE_TYPO_METRICS on)")
    print("  Next: swap the file in @font-face, bump the cache version (service worker / ?v=) and verify with moon-devices.mjs.")
    check([out])


def css(path, fallback, family, match="mac"):
    m = read_metrics(path)
    upm = m["upm"]
    # mac (default): Chrome/Firefox end up like Safari, the only browser that ignores overrides →
    #   every browser matches. windows: Chrome/Firefox end up like Windows (Safari will still differ).
    asc, desc, gap = m["mac"] if match == "mac" else m["windows"]
    fam = family or m["name"]
    print(f"/* Overrides ({'= Mac metrics: every browser renders like Safari' if match == 'mac' else '= Windows metrics: Safari will still differ'}). Safari ignores them; the complete fix is `fix`. */")
    print(f"@font-face {{\n  font-family: \"{fam}\";\n  /* src … */\n  ascent-override: {asc / upm * 100:.2f}%;\n  descent-override: {desc / upm * 100:.2f}%;\n  line-gap-override: 0%;\n}}")
    if fallback:
        fb = read_metrics(fallback)
        size_w = (m["avgw"] / upm) / (fb["avgw"] / fb["upm"]) if m["avgw"] and fb["avgw"] else 1
        size_c = (m["cap"] / upm) / (fb["cap"] / fb["upm"]) if m["cap"] and fb["cap"] else 1
        local = fb["name"]
        print(f"\n/* Fallback with similar metrics (less shift on load and the same line breaks) */")
        print(f"@font-face {{\n  font-family: \"{fam} Fallback\";\n  src: local(\"{local}\");\n  size-adjust: {size_w * 100:.2f}%;  /* by average width; by cap height it would be {size_c * 100:.2f}% */")
        print(f"  ascent-override: {asc / (upm * size_w) * 100:.2f}%;\n  descent-override: {desc / (upm * size_w) * 100:.2f}%;\n  line-gap-override: 0%;\n}}")
        print(f"/* font-family: \"{fam}\", \"{fam} Fallback\", system-ui, sans-serif; */")


def main():
    ap = argparse.ArgumentParser(description="MoonDesign: vertical font metrics across operating systems")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check"); c.add_argument("fonts", nargs="+"); c.add_argument("--json", action="store_true")
    x = sub.add_parser("fix"); x.add_argument("font"); x.add_argument("--match", choices=["windows", "mac", "typo"], default="windows"); x.add_argument("--out")
    s = sub.add_parser("css"); s.add_argument("font"); s.add_argument("--fallback"); s.add_argument("--family"); s.add_argument("--match", choices=["mac", "windows"], default="mac")
    a = ap.parse_args()
    if a.cmd == "check":
        sys.exit(check(a.fonts, a.json))
    if a.cmd == "fix":
        fix(a.font, a.match, a.out)
    if a.cmd == "css":
        css(a.font, a.fallback, a.family, a.match)


if __name__ == "__main__":
    main()
