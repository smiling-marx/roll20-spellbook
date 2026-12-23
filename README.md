# Roll20 Spellbook

Userscript for Roll20 D&D 5e (Classic) character sheets. It adds a **Spellbook** button to every spell form; open it to browse spells and fill the form with one click.

| Dark mode                                                                  | Light mode                                                                   |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![Spell list in dark mode](docs/screenshots/spellbook-dark-list.png)       | ![Spell list in light mode](docs/screenshots/spellbook-light-list.png)       |
| ![Spell details in dark mode](docs/screenshots/spellbook-dark-details.png) | ![Spell details in light mode](docs/screenshots/spellbook-light-details.png) |

## Features

- **Spellbook with 487 spells** from [AideDD's Spell List](https://www.aidedd.org/spell-dnd5/), with English and French versions for all spells.
- Filter spells by source, class, and spell level. Level is automatically filtered based on the spell being edited. Source and class are remembered until a page refresh.
- Expand a spell to see casting time, range, duration, components, material, classes, source, and description.
- **Fill** the chosen spell into the spell form, pre-filling a new spell or replacing existing values if any.
- Works in Roll20 character sheets and the in-game character editor.
- Respects Roll20's color mode (light/dark) and language (English/French).

## Installation

1. Install a userscript manager such as [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/).
2. Install [roll20-spellbook.user.js](https://raw.githubusercontent.com/smiling-marx/roll20-spellbook/main/roll20-spellbook.user.js).

## Usage

1. Open a character sheet and go to the **Spells** tab.
2. Create or edit a spell.
3. Click **Spellbook**, choose a spell, and click **Fill**.

## Development

### Setup

```bash
bun install
```

`bun install` also activates the git hooks via `prepare`.

### Commands

- Build: `bun run build` (outputs `roll20-spellbook.user.js`)
- Dev (watch + localhost server): `bun run dev`
- Serve only: `bun run serve` (`http://localhost:12020/roll20-spellbook.user.js`)
- Typecheck: `bun check`
- Format: `bun fmt`
- Spellbook: `bun run spellbook` (builds `src/spellbook.json` from AideDD's Spell List, caches raw HTML in `.cache/aidedd/`)

### Dev userscript

Start `bun run dev`, open `http://localhost:12020/roll20-spellbook.user.js` in Violentmonkey, click **Track external edits**, and enable **Reload tab**. Keep the installer tab open.

## License

Code and icons are licensed under ISC — see [LICENSE](LICENSE) and [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

The userscript bundles spell data from [AideDD's Spell List](https://www.aidedd.org/en/spell-dnd5/). That data is not covered by the ISC license and remains the property of its respective rights holders.
