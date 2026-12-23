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

## License

Code and icons are licensed under ISC — see [LICENSE](LICENSE) and [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

The userscript bundles spell data from [AideDD's Spell List](https://www.aidedd.org/en/spell-dnd5/). That data is not covered by the ISC license and remains the property of its respective rights holders.
