# Roll20 Spellbook

Userscript that helps fill in spell entries on Roll20 D&D 5e (Classic) character sheets.

## Language

**Spell Form**:
The inline editor on a Roll20 character sheet where one spell is entered or edited.
_Avoid_: options block, spell editor, spell popup

**Spell Level**:
A Spell's level from 0 to 9. A level-0 Spell is a cantrip. A Spell Form belongs to one Spell Level.
_Avoid_: spell tier, spell rank

**Spell**:
One spell in the Spellbook, with a stable identity and localized English and French details.
_Avoid_: spellbook entry, compendium entry, spell record, spell row

**Spellbook**:
The userscript, and — depending on context — the spells it shows in the Spellbook Popup.
_Avoid_: compendium, spell database, spell list

**Spellbook Popup**:
The Spellbook shown next to a Spell Form, used to pre-fill that form with a chosen spell.
_Avoid_: compendium popup, spellbook panel, picker, overlay

**Game Editor**:
Roll20's in-game interface at `/editor/`, where a Character Window hosts a Character Sheet in a floating dialog.
_Avoid_: VTT, game page, tabletop

**Character Window**:
The floating window in the Game Editor that displays one Character Sheet. It can be popped out into its own browser window.
_Avoid_: character editor, sheet popup, character dialog

**Spell Summary**:
The row in a Spellbook Popup that summarizes one Spell.
_Avoid_: spell row, spellbook row

**Spell Details**:
The expanded part of a Spell Summary showing a Spell's facts and description.
_Avoid_: spell body, full spell

**Fill**:
Replacing every value in the active Spell Form with a chosen Spell's values. Any existing form data not supplied by the Spellbook is erased.
_Avoid_: apply, insert, load, autofill

**AideDD's Spell List**:
The external bilingual list of D&D 5e spells that the Spellbook is built from.
_Avoid_: compendium, spell database
