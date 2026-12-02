# MoonDesign

A skill for [Claude Code](https://claude.com/claude-code) that improves, audits and redesigns web
interfaces with one priority above everything else: **they must look the same on every device**.
Windows at 125 % or 150 % scaling, MacBook, iMac, iPhone, iPad and Android.

It fixes the classic "it looks fine on my laptop, but on someone else's Mac or iPhone the buttons are
huge, the text is off-center and the headings don't match" problem.

## What's inside

| Folder | Contents |
|---|---|
| `SKILL.md` | The skill's instructions: principles, commands, workflow and 15 non-negotiable rules |
| `references/` | 15 guides: cross-device compatibility, tokens, typography, layout, color, components, accessibility, motion, AI anti-patterns, auditing, charts, icons, stack recipes and verification |
| `assets/moon-base.css` | Base layer in `@layer`: cross-platform reset, tokens, controls sized by pointer type and centering utilities |
| `scripts/moon-audit.mjs` | Static CSS/HTML scanner, no dependencies |
| `scripts/moon-devices.mjs` | Device matrix with Playwright: screenshots, measurements and `report.html` |
| `scripts/moon-fontmetrics.py` | Diagnoses and fixes vertical font metrics between Windows and macOS |
| `engine/` | Search engine for styles, palettes, typography and UX rules (copy of UI UX Pro Max, MIT) |

## Installation

Clone the repository into Claude Code's skills folder.

macOS / Linux:

```bash
git clone https://github.com/Moonlightlz/moondesign.git ~/.claude/skills/moondesign
```

Windows (PowerShell):

```powershell
git clone https://github.com/Moonlightlz/moondesign.git "$env:USERPROFILE\.claude\skills\moondesign"
```

Restart Claude Code. The skill triggers on its own when you ask to improve a design, or with `/moondesign`.

### Requirements

- **Node.js 18+** for `moon-audit.mjs` and `moon-devices.mjs`.
- **Python 3.9+** for the engine and `moon-fontmetrics.py`.
- Optional, for the device matrix: Playwright with Chromium and WebKit
  (`npx playwright install chromium webkit`). Without them, the script falls back to the system
  Chrome or Edge and says so in the report.
- Optional, for font metrics: `pip install fonttools brotli`.

## Usage

```text
/moondesign audit <path or URL>     diagnosis with a /24 score and a prioritized plan (changes nothing)
/moondesign crossdevice             Windows ↔ Mac/iPhone/iMac protocol and fix
/moondesign fix                     applies the fixes and verifies again
/moondesign system                  creates or normalizes tokens and DESIGN.md
/moondesign typeset | layout | color | motion | a11y
/moondesign harden                  extreme data, empty, loading and error states
/moondesign new                     new surface or project
```

The scripts also work on their own:

```bash
node scripts/moon-audit.mjs ./my-project
node scripts/moon-devices.mjs --url http://localhost:3000/ --set cross --out shots/before
python scripts/moon-fontmetrics.py check ./fonts/MyFont.woff2
```

`moon-devices.mjs --list` shows the available profiles: Windows laptops at 125 % and 150 %, a 1080p
monitor, MacBook Air/Pro, iMac 24", iPad, iPhone SE/15/15 Pro Max, Pixel 7 and 320 px reflow.

## Limits

- WebKit on Windows does not reproduce macOS font rendering. That is why the matrix predicts the font
  offset from the font file itself, but the final confirmation happens on a real Apple device.
- The skill does not install packages or modify font files without permission.

## Credits and license

MoonDesign gathers and deduplicates ideas from UI UX Pro Max, Taste Skill, Impeccable, Emil Kowalski
Skills, Penpot, shadcn/ui, Tailwind CSS, Radix UI, Lucide, Motion, Magic UI, Floating UI, Sonner,
dnd kit, Recharts, Storybook and Playwright. Each project and its license is listed in
[LICENSES.md](LICENSES.md).

MoonDesign's own code and text are released under the [MIT](LICENSE) license. The `engine/` folder
keeps its own MIT license ([engine/LICENSE](engine/LICENSE)).
