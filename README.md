# roll20-spellbook

Roll20 userscript for the D&D 5 (Classic) spell creation popup.

## Setup

```bash
bun install
```

`bun install` also activates the git hooks via `prepare`.

## Commands

- Build: `bun run build` (outputs `roll20-spellbook.user.js`)
- Dev (watch + localhost server): `bun run dev`
- Serve only: `bun run serve` (`http://localhost:12020/roll20-spellbook.user.js`)
- Typecheck: `bun check`
- Format: `bun fmt`
- Spellbook: `bun run spellbook` (builds `src/spellbook.json` from AideDD's Spell List, caches raw HTML in `.cache/aidedd/`)

## Dev userscript

Start `bun run dev`, open `http://localhost:12020/roll20-spellbook.user.js` in Violentmonkey, click **Track external edits**, and enable **Reload tab**. Keep the installer tab open.

Dev-only iframe bridge (not part of the bundle): `http://localhost:12020/dev-bridge.user.js`.
Each eval replaces the previous bridge output instead of appending, and long results are truncated (first 16000 chars plus a notice; `browser_get_html` may truncate further). Return concise values.
