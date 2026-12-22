import spellbookData from "./spellbook.json";

const POPUP_ID = "spellbook-popup";
const STYLE_ID = "spellbook-popup-style";
const ANCHOR_NAME = "--spellbook-active-spell-form";

type Lang = "en" | "fr";

type SpellText = {
  name: string;
  castingTime: string;
  range: string;
  components: { v: boolean; s: boolean; m: boolean; material: string | null };
  duration: string;
  description: string;
  higherLevels: string | null;
};

type Spell = {
  id: string;
  level: number;
  school: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  source: string;
  en: SpellText;
  fr: SpellText;
};

type Strings = {
  allClasses: string;
  allLevels: string;
  cantrip: string;
  level: string;
  classLabel: string;
  levelLabel: string;
  languageLabel: string;
  schoolLabel: string;
  castingTimeLabel: string;
  rangeLabel: string;
  durationLabel: string;
  materialLabel: string;
  classesLabel: string;
  sourceLabel: string;
  higherLevels: string;
  verbal: string;
  somatic: string;
  material: string;
  concentration: string;
  ritual: string;
  noSpells: string;
  fill: string;
  fillTitle: string;
  classes: Record<string, string>;
  schools: Record<string, string>;
};

type PopupUi = {
  classSelect: HTMLSelectElement;
  levelSelect: HTMLSelectElement;
  enButton: HTMLButtonElement;
  frButton: HTMLButtonElement;
  list: HTMLDivElement;
};

const SPELLS = spellbookData as Spell[];
const CLASSES = [...new Set(SPELLS.flatMap((spell) => spell.classes))].sort((a, b) => a.localeCompare(b, "en"));

const STRINGS: Record<Lang, Strings> = {
  en: {
    allClasses: "All classes",
    allLevels: "All levels",
    cantrip: "Cantrip",
    level: "Level {n}",
    classLabel: "Class",
    levelLabel: "Level",
    languageLabel: "Language",
    schoolLabel: "School",
    castingTimeLabel: "Casting time",
    rangeLabel: "Range",
    durationLabel: "Duration",
    materialLabel: "Material",
    classesLabel: "Classes",
    sourceLabel: "Source",
    higherLevels: "At Higher Levels",
    verbal: "Verbal component",
    somatic: "Somatic component",
    material: "Material component",
    concentration: "Concentration",
    ritual: "Ritual",
    noSpells: "No spells match",
    fill: "Fill",
    fillTitle: "Fill the spell form with {name}. This will erase any existing data.",
    classes: {
      Bard: "Bard",
      Cleric: "Cleric",
      Druid: "Druid",
      Paladin: "Paladin",
      Ranger: "Ranger",
      Sorcerer: "Sorcerer",
      Warlock: "Warlock",
      Wizard: "Wizard",
    },
    schools: {
      abjuration: "Abjuration",
      conjuration: "Conjuration",
      divination: "Divination",
      enchantment: "Enchantment",
      evocation: "Evocation",
      illusion: "Illusion",
      necromancy: "Necromancy",
      transmutation: "Transmutation",
    },
  },
  fr: {
    allClasses: "Toutes les classes",
    allLevels: "Tous les niveaux",
    cantrip: "Tour de magie",
    level: "Niveau {n}",
    classLabel: "Classe",
    levelLabel: "Niveau",
    languageLabel: "Langue",
    schoolLabel: "École",
    castingTimeLabel: "Temps d'incantation",
    rangeLabel: "Portée",
    durationLabel: "Durée",
    materialLabel: "Matériau",
    classesLabel: "Classes",
    sourceLabel: "Source",
    higherLevels: "Aux niveaux supérieurs",
    verbal: "Composante verbale",
    somatic: "Composante somatique",
    material: "Composante matérielle",
    concentration: "Concentration",
    ritual: "Rituel",
    noSpells: "Aucun sort ne correspond",
    fill: "Remplir",
    fillTitle: "Remplir la fiche de sort avec {name}. Cela effacera toutes les données existantes.",
    classes: {
      Bard: "Barde",
      Cleric: "Clerc",
      Druid: "Druide",
      Paladin: "Paladin",
      Ranger: "Rôdeur",
      Sorcerer: "Ensorceleur",
      Warlock: "Sorcier",
      Wizard: "Magicien",
    },
    schools: {
      abjuration: "Abjuration",
      conjuration: "Invocation",
      divination: "Divination",
      enchantment: "Enchantement",
      evocation: "Évocation",
      illusion: "Illusion",
      necromancy: "Nécromancie",
      transmutation: "Transmutation",
    },
  },
};

const SORTED: Record<Lang, Spell[]> = {
  en: [...SPELLS].sort((a, b) => a.en.name.localeCompare(b.en.name, "en")),
  fr: [...SPELLS].sort((a, b) => a.fr.name.localeCompare(b.fr.name, "fr")),
};

let popup: HTMLDivElement | null = null;
let popupUi: PopupUi | null = null;
let activeForm: HTMLElement | null = null;
let classFilter = "";
let levelFilter: number | null = null;
let langOverride: Lang | null = null;
const expandedSpells = new Set<string>();

const sheetLang: Lang = detectSheetLanguage();

function detectSheetLanguage(): Lang {
  const param = new URLSearchParams(location.search).get("language")?.toLowerCase();
  if (param?.startsWith("fr")) return "fr";
  if (param?.startsWith("en")) return "en";
  const htmlLang = document.documentElement.lang.toLowerCase();
  return htmlLang.startsWith("fr") ? "fr" : "en";
}

function currentLang(): Lang {
  return langOverride ?? sheetLang;
}

function classLabel(name: string, lang: Lang): string {
  return STRINGS[lang].classes[name] ?? name;
}

function schoolLabel(school: string, lang: Lang): string {
  return STRINGS[lang].schools[school] ?? school;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function pill(text: string, title: string, className = ""): HTMLSpanElement {
  const node = el("span", className ? `sb-pill ${className}` : "sb-pill", text);
  node.title = title;
  return node;
}

function withTitle<T extends HTMLElement>(node: T, title: string): T {
  node.title = title;
  return node;
}

type MarkdownLink = { label: string; url: string; end: number };

function findUnescaped(text: string, char: string, from: number): number {
  for (let index = from; index < text.length; index++) {
    if (text[index] === "\\") {
      index++;
      continue;
    }
    if (text[index] === char) return index;
  }
  return -1;
}

function matchMarkdownLink(text: string, start: number): MarkdownLink | null {
  const labelEnd = findUnescaped(text, "]", start + 1);
  if (labelEnd === -1 || text[labelEnd + 1] !== "(") return null;
  const urlEnd = findUnescaped(text, ")", labelEnd + 2);
  if (urlEnd === -1) return null;
  return { label: text.slice(start + 1, labelEnd), url: text.slice(labelEnd + 2, urlEnd), end: urlEnd + 1 };
}

function stripMarkdownLinks(text: string): string {
  let result = "";
  let index = 0;
  while (index < text.length) {
    if (text[index] === "\\" && index + 1 < text.length) {
      result += text[index]! + text[index + 1]!;
      index += 2;
      continue;
    }
    if (text[index] === "[") {
      const link = matchMarkdownLink(text, index);
      if (link) {
        result += link.label;
        index = link.end;
        continue;
      }
    }
    result += text[index]!;
    index++;
  }
  return result;
}

function dispatchFieldChange(field: HTMLElement): void {
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

type CharacterStore = {
  updateAttribute: (attributes: Record<string, unknown>) => void;
};

type SheetVueApp = {
  config?: { globalProperties?: { $pinia?: { _s?: Map<string, CharacterStore> } } };
};

function getCharacterStore(): CharacterStore | null {
  const container = document.getElementById("dialog-window") as (HTMLElement & { __vue_app__?: SheetVueApp }) | null;
  const store = container?.__vue_app__?.config?.globalProperties?.$pinia?._s?.get("character");
  return store && typeof store.updateAttribute === "function" ? store : null;
}

function formAttributeValues(form: HTMLElement): Record<string, string> {
  const values: Record<string, string> = {};
  const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input[name^="attr_"]:not([type="hidden"]), select[name^="attr_"], textarea[name^="attr_"]',
  );
  for (const field of fields) {
    const name = field.name.replace(/^attr_/, "");
    if (name === "options-flag") continue;
    values[name] =
      field instanceof HTMLInputElement && field.type === "checkbox"
        ? field.checked
          ? field.value
          : "0"
        : field.value;
  }
  return values;
}

function commitFormAttributes(form: HTMLElement): void {
  const values = formAttributeValues(form);
  const store = getCharacterStore();
  if (store) {
    const group = form.closest<HTMLElement>(".repcontainer")?.dataset.groupname?.replace(/^repeating_/, "");
    const row = form.closest<HTMLElement>(".repitem")?.dataset.reprowid;
    store.updateAttribute(group && row ? { repeating: { [group]: { [row]: values } } } : values);
    return;
  }
  for (const field of form.querySelectorAll<HTMLElement>(
    'input:not([type="hidden"]):not([name="attr_options-flag"])[name^="attr_"], select[name^="attr_"], textarea[name^="attr_"]',
  )) {
    dispatchFieldChange(field);
  }
}

function setFormText(form: HTMLElement, name: string, value: string): void {
  const field = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `input:not([type="checkbox"]):not([type="hidden"])[name="${name}"], textarea[name="${name}"]`,
  );
  if (!field) return;
  field.value = value;
}

function setFormSelect(form: HTMLElement, name: string, value: string): void {
  const field = form.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
  if (!field) return;
  field.value = value;
}

function resetFormSelect(form: HTMLElement, name: string): void {
  const field = form.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
  if (!field) return;
  setFormSelect(form, name, field.options[0]?.value ?? "");
}

function setFormCheckbox(form: HTMLElement, name: string, checked: boolean): void {
  const field = form.querySelector<HTMLInputElement>(`input[type="checkbox"][name="${name}"]`);
  if (!field) return;
  field.checked = checked;
}

function fillSpellForm(spell: Spell, lang: Lang): void {
  const form = activeForm;
  if (!form || !isOpenForm(form)) return;
  const details = spell[lang];
  const components = details.components;
  const classNames = spell.classes
    .map((name) => classLabel(name, lang))
    .sort((a, b) => a.localeCompare(b, lang))
    .join(", ");

  setFormText(form, "attr_spellname", details.name);
  setFormSelect(form, "attr_spellschool", spell.school);
  setFormCheckbox(form, "attr_spellritual", spell.ritual);
  setFormText(form, "attr_spellcastingtime", details.castingTime);
  setFormText(form, "attr_spellrange", details.range);
  setFormText(form, "attr_spelltarget", "");
  setFormCheckbox(form, "attr_spellcomp_v", components.v);
  setFormCheckbox(form, "attr_spellcomp_s", components.s);
  setFormCheckbox(form, "attr_spellcomp_m", components.m);
  setFormText(form, "attr_spellcomp_materials", components.m ? (components.material ?? "") : "");
  setFormCheckbox(form, "attr_spellconcentration", spell.concentration);
  setFormText(form, "attr_spellduration", details.duration);
  resetFormSelect(form, "attr_spell_ability");
  setFormText(form, "attr_innate", "");
  setFormSelect(form, "attr_spelloutput", "SPELLCARD");
  resetFormSelect(form, "attr_spellattack");
  setFormText(form, "attr_spelldamage", "");
  setFormText(form, "attr_spelldamagetype", "");
  setFormText(form, "attr_spelldamage2", "");
  setFormText(form, "attr_spelldamagetype2", "");
  setFormText(form, "attr_spellhealing", "");
  setFormCheckbox(form, "attr_spelldmgmod", false);
  resetFormSelect(form, "attr_spell_damage_progression");
  resetFormSelect(form, "attr_spellsave");
  setFormText(form, "attr_spellsavesuccess", "");
  setFormText(form, "attr_spellhldie", "");
  resetFormSelect(form, "attr_spellhldietype");
  setFormText(form, "attr_spellhlbonus", "");
  resetFormSelect(form, "attr_includedesc");
  setFormText(form, "attr_spelldescription", stripMarkdownLinks(details.description));
  setFormText(form, "attr_spellathigherlevels", details.higherLevels ? stripMarkdownLinks(details.higherLevels) : "");
  setFormText(form, "attr_spellclass", classNames);
  setFormText(form, "attr_spellsource", spell.source);
  commitFormAttributes(form);
}

function findClosingDelimiter(text: string, delimiter: string, from: number): number {
  let index = from;
  while (index < text.length) {
    if (text[index] === "\\") {
      index += 2;
      continue;
    }
    if (text[index] === "[") {
      const link = matchMarkdownLink(text, index);
      if (link) {
        index = link.end;
        continue;
      }
    }
    if (text.startsWith(delimiter, index)) return index;
    index++;
  }
  return -1;
}

function wrapInline(parent: Node, tag: "strong" | "em", source: string): void {
  const node = document.createElement(tag);
  appendInline(node, source);
  parent.appendChild(node);
}

function appendInline(parent: Node, text: string): void {
  let buffer = "";
  const flush = () => {
    if (!buffer) return;
    parent.appendChild(document.createTextNode(buffer));
    buffer = "";
  };

  let index = 0;
  while (index < text.length) {
    const char = text[index]!;
    if (char === "\\" && index + 1 < text.length && "\\`*_[]{}()#+-.!|>".includes(text[index + 1]!)) {
      buffer += text[index + 1];
      index += 2;
      continue;
    }
    if (char === "[") {
      const link = matchMarkdownLink(text, index);
      if (link) {
        flush();
        if (/^(https?:|mailto:)/i.test(link.url)) {
          const anchor = document.createElement("a");
          anchor.className = "sb-md-link";
          anchor.href = link.url;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          appendInline(anchor, link.label);
          parent.appendChild(anchor);
        } else {
          appendInline(parent, link.label);
        }
        index = link.end;
        continue;
      }
    }
    if (text.startsWith("**_", index)) {
      const end = findClosingDelimiter(text, "_**", index + 3);
      if (end !== -1) {
        flush();
        const strong = document.createElement("strong");
        wrapInline(strong, "em", text.slice(index + 3, end));
        parent.appendChild(strong);
        index = end + 3;
        continue;
      }
    }
    if (text.startsWith("**", index)) {
      const end = findClosingDelimiter(text, "**", index + 2);
      if (end !== -1) {
        flush();
        wrapInline(parent, "strong", text.slice(index + 2, end));
        index = end + 2;
        continue;
      }
    }
    if (char === "*" || char === "_") {
      const end = findClosingDelimiter(text, char, index + 1);
      if (end !== -1) {
        flush();
        wrapInline(parent, "em", text.slice(index + 1, end));
        index = end + 1;
        continue;
      }
    }
    buffer += char;
    index++;
  }
  flush();
}

function splitTableRow(line: string): string[] {
  const cells = line.trim().split("|");
  if (cells[0] === "") cells.shift();
  if (cells[cells.length - 1] === "") cells.pop();
  return cells.map((cell) => cell.trim());
}

function isTableSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

function renderMarkdownTable(lines: string[]): HTMLDivElement {
  const wrap = el("div", "sb-table-wrap");
  const table = el("table", "sb-md-table");
  const rows = lines.map(splitTableRow);
  let header: string[] | null = null;
  if (rows.length >= 2 && isTableSeparator(rows[1]!)) {
    header = rows[0]!;
    rows.splice(0, 2);
  } else if (rows.length >= 1 && isTableSeparator(rows[0]!)) {
    rows.shift();
  }
  if (header) {
    const thead = el("thead");
    const tr = el("tr");
    for (const cell of header) {
      const th = el("th");
      appendInline(th, cell);
      tr.append(th);
    }
    thead.append(tr);
    table.append(thead);
  }
  const tbody = el("tbody");
  for (const row of rows) {
    if (isTableSeparator(row)) continue;
    const tr = el("tr");
    for (const cell of row) {
      const td = el("td");
      appendInline(td, cell);
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  wrap.append(table);
  return wrap;
}

function renderMarkdown(source: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let index = 0;
  while (index < lines.length) {
    const line = lines[index]!;
    if (line.trim() === "") {
      index++;
      continue;
    }
    if (line.trimStart().startsWith("|")) {
      const tableLines: string[] = [];
      while (index < lines.length && lines[index]!.trimStart().startsWith("|")) {
        tableLines.push(lines[index]!);
        index++;
      }
      fragment.append(renderMarkdownTable(tableLines));
      continue;
    }
    const paragraphLines: string[] = [];
    while (index < lines.length && lines[index]!.trim() !== "" && !lines[index]!.trimStart().startsWith("|")) {
      paragraphLines.push(lines[index]!);
      index++;
    }
    const paragraph = el("p");
    paragraphLines.forEach((raw, lineIndex) => {
      const hardBreak = raw.endsWith("  ") && lineIndex < paragraphLines.length - 1;
      appendInline(paragraph, raw.trim());
      if (lineIndex < paragraphLines.length - 1) {
        paragraph.append(hardBreak ? el("br") : document.createTextNode(" "));
      }
    });
    fragment.append(paragraph);
  }
  return fragment;
}

function getOptionsFlag(form: HTMLElement): HTMLInputElement | null {
  return form.closest(".wrapper")?.querySelector<HTMLInputElement>("input.options-flag") ?? null;
}

function spellFormForFlag(flag: HTMLInputElement): HTMLElement | null {
  return flag.closest(".wrapper")?.querySelector<HTMLElement>("div.options") ?? null;
}

function isOpenForm(form: HTMLElement): boolean {
  const flag = getOptionsFlag(form);
  return !!flag?.checked && form.getClientRects().length > 0;
}

function levelFromForm(form: HTMLElement): number | null {
  const input = form.querySelector<HTMLInputElement>('input[name="attr_spelllevel"]');
  if (!input) return null;
  const value = input.value.trim().toLowerCase();
  if (value === "cantrip") return 0;
  const level = Number(value);
  return Number.isInteger(level) && level >= 0 && level <= 9 ? level : null;
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #${POPUP_ID} {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      width: 440px;
      height: 440px;
      height: anchor-size(height);
      border: 1px solid #000;
      background: #fff;
      color: #000;
      overflow: hidden;
      font: 13px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
      position-anchor: ${ANCHOR_NAME};
      top: anchor(top);
      left: calc(anchor(right) + 8px);
      position-try-fallbacks: --spellbook-right-above, --spellbook-right-below, --spellbook-left,
        --spellbook-left-above, --spellbook-left-below, --spellbook-below, --spellbook-above;
      z-index: 2147483647;
    }

    @position-try --spellbook-right-above {
      top: auto;
      bottom: calc(anchor(top) + 8px);
    }

    @position-try --spellbook-right-below {
      top: calc(anchor(bottom) + 8px);
    }

    @position-try --spellbook-left {
      left: auto;
      right: calc(anchor(left) + 8px);
    }

    @position-try --spellbook-left-above {
      left: auto;
      right: calc(anchor(left) + 8px);
      top: auto;
      bottom: calc(anchor(top) + 8px);
    }

    @position-try --spellbook-left-below {
      left: auto;
      right: calc(anchor(left) + 8px);
      top: calc(anchor(bottom) + 8px);
    }

    @position-try --spellbook-below {
      top: calc(anchor(bottom) + 8px);
      left: anchor(left);
    }

    @position-try --spellbook-above {
      top: auto;
      bottom: calc(anchor(top) + 8px);
      left: anchor(left);
    }

    #${POPUP_ID}, #${POPUP_ID} * {
      box-sizing: border-box;
    }

    #${POPUP_ID} .sb-app {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      min-height: 0;
      background: #fff;
      color: #111;
    }

    #${POPUP_ID} .sb-filters {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
      padding: 8px;
      border-bottom: 1px solid #cfcfcf;
      background: #f4f4f4;
    }

    #${POPUP_ID} .sb-filters > * {
      margin: 0;
    }

    #${POPUP_ID} .sb-select {
      min-width: 0;
      height: 26px;
      margin: 0;
      padding: 2px 6px;
      border: 1px solid #999;
      border-radius: 4px;
      background: #fff;
      color: #111;
      font: inherit;
      font-size: 12px;
    }

    #${POPUP_ID} .sb-class-select {
      flex: 1 1 0;
    }

    #${POPUP_ID} .sb-level-select {
      flex: 0 1 138px;
    }

    #${POPUP_ID} .sb-lang-toggle {
      display: flex;
      flex: none;
      align-items: stretch;
      height: 26px;
      overflow: hidden;
      border: 1px solid #999;
      border-radius: 4px;
      background: #fff;
    }

    #${POPUP_ID} .sb-lang-btn {
      display: block;
      height: 24px;
      margin: 0;
      padding: 0 6px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: #333;
      font: inherit;
      font-size: 11px;
      line-height: 24px;
      cursor: pointer;
    }

    #${POPUP_ID} .sb-lang-btn + .sb-lang-btn {
      border-left: 1px solid #999;
    }

    #${POPUP_ID} .sb-lang-btn[aria-pressed="true"] {
      background: #222;
      color: #fff;
    }

    #${POPUP_ID} .sb-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      background: #fff;
    }

    #${POPUP_ID} .sb-spell {
      border-bottom: 1px solid #ececec;
    }

    #${POPUP_ID} .sb-summary {
      position: relative;
      display: block;
      padding: 6px 10px;
      list-style: none;
      cursor: pointer;
      transition: padding-left 200ms ease;
    }

    #${POPUP_ID} .sb-spell:hover .sb-summary,
    #${POPUP_ID} .sb-spell:focus-within .sb-summary {
      padding-left: 58px;
    }

    #${POPUP_ID} .sb-fill-btn {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      width: 50px;
      margin: 0;
      padding: 0;
      border: 0;
      border-right: 1px solid #e3e3e3;
      border-radius: 0;
      background: #f2f2f2;
      color: #222;
      font: inherit;
      cursor: pointer;
      transform: translateX(-100%);
      transition: transform 200ms ease;
    }

    #${POPUP_ID} .sb-spell:hover .sb-fill-btn,
    #${POPUP_ID} .sb-spell:focus-within .sb-fill-btn {
      transform: translateX(0);
    }

    #${POPUP_ID} .sb-fill-btn:hover {
      background: #e7e7e7;
    }

    #${POPUP_ID} .sb-fill-btn:focus-visible {
      outline: 2px solid #1a5fb4;
      outline-offset: -2px;
    }

    #${POPUP_ID} .sb-fill-icon {
      font-size: 18px;
      font-weight: 700;
      line-height: 14px;
    }

    #${POPUP_ID} .sb-fill-label {
      font-size: 9px;
      font-weight: 600;
      line-height: 11px;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-summary::-webkit-details-marker {
      display: none;
    }

    #${POPUP_ID} .sb-summary::marker {
      content: "";
    }

    #${POPUP_ID} .sb-summary:hover {
      background: #fafafa;
    }

    #${POPUP_ID} .sb-spell[open] .sb-summary {
      background: #f7f7f7;
    }

    #${POPUP_ID} .sb-body {
      padding: 6px 10px 10px;
      border-top: 1px solid #ececec;
      color: #222;
      font-size: 12px;
      line-height: 1.4;
    }

    #${POPUP_ID} .sb-facts {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      gap: 2px 8px;
      margin-bottom: 8px;
    }

    #${POPUP_ID} .sb-fact-label {
      color: #666;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-fact-value {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    #${POPUP_ID} .sb-md p {
      margin: 0 0 6px;
    }

    #${POPUP_ID} .sb-md p:last-child {
      margin-bottom: 0;
    }

    #${POPUP_ID} .sb-higher-title {
      margin: 8px 0 3px;
      color: #333;
      font-weight: 600;
    }

    #${POPUP_ID} .sb-table-wrap {
      max-width: 100%;
      margin: 4px 0 6px;
      overflow-x: auto;
    }

    #${POPUP_ID} .sb-md-table {
      border-collapse: collapse;
      font-size: 11px;
      line-height: 1.3;
    }

    #${POPUP_ID} .sb-md-table th,
    #${POPUP_ID} .sb-md-table td {
      padding: 2px 4px;
      border: 1px solid #ccc;
      text-align: left;
      vertical-align: top;
    }

    #${POPUP_ID} .sb-md-table th {
      background: #f2f2f2;
      font-weight: 600;
    }

    #${POPUP_ID} .sb-md-link {
      color: #1a5fb4;
      text-decoration: underline;
    }

    #${POPUP_ID} .sb-line1 {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    #${POPUP_ID} .sb-name {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
      font-size: 13px;
      line-height: 18px;
    }

    #${POPUP_ID} .sb-line2 {
      display: block;
      min-width: 0;
      margin-top: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #555;
      font-size: 11.5px;
      line-height: 18px;
    }

    #${POPUP_ID} .sb-pill {
      display: inline-block;
      flex: none;
      padding: 0 5px;
      border: 1px solid #c6c6c6;
      border-radius: 9999px;
      background: #efefef;
      color: #333;
      font-size: 10.5px;
      line-height: 16px;
      vertical-align: middle;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-level-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      min-width: 20px;
      height: 20px;
      padding: 0;
      border-color: #222;
      background: #222;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      text-align: center;
    }

    #${POPUP_ID} .sb-line2 .sb-pill {
      margin-right: 3px;
    }

    #${POPUP_ID} .sb-school-pill {
      background: #e8eef5;
      border-color: #b9c6d4;
    }

    #${POPUP_ID} .sb-cr-pill {
      background: #f5efe2;
      border-color: #d4c6a6;
    }

    #${POPUP_ID} .sb-meta-text {
      vertical-align: middle;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-empty {
      padding: 18px 12px;
      color: #666;
      text-align: center;
    }
  `;
  document.documentElement.append(style);
}

function fillSelect(select: HTMLSelectElement, options: { value: string; label: string }[], value: string): void {
  const fragment = document.createDocumentFragment();
  for (const option of options) {
    const node = document.createElement("option");
    node.value = option.value;
    node.textContent = option.label;
    fragment.append(node);
  }
  select.replaceChildren(fragment);
  select.value = value;
}

function buildSpellRow(spell: Spell, lang: Lang): HTMLDetailsElement {
  const strings = STRINGS[lang];
  const details = spell[lang];
  const row = el("details", "sb-spell");
  if (expandedSpells.has(spell.id)) row.open = true;

  const summary = el("summary", "sb-summary");
  const line1 = el("span", "sb-line1");
  const levelTitle = spell.level === 0 ? strings.cantrip : strings.level.replace("{n}", String(spell.level));
  line1.append(
    pill(String(spell.level), levelTitle, "sb-level-pill"),
    withTitle(el("span", "sb-name", details.name), details.name),
  );

  const line2 = el("span", "sb-line2");
  const schoolText = schoolLabel(spell.school, lang);
  line2.append(pill(schoolText, `${strings.schoolLabel}: ${schoolText}`, "sb-school-pill"));
  if (details.components.v) line2.append(pill("V", strings.verbal));
  if (details.components.s) line2.append(pill("S", strings.somatic));
  if (details.components.m) line2.append(pill("M", strings.material));
  if (spell.concentration) line2.append(pill("C", strings.concentration, "sb-cr-pill"));
  if (spell.ritual) line2.append(pill("R", strings.ritual, "sb-cr-pill"));
  line2.append(
    withTitle(el("span", "sb-meta-text", details.castingTime), `${strings.castingTimeLabel}: ${details.castingTime}`),
    document.createTextNode(" · "),
    withTitle(el("span", "sb-meta-text", details.range), `${strings.rangeLabel}: ${details.range}`),
  );

  const fillTitle = strings.fillTitle.replace("{name}", details.name);
  const fillButton = el("button", "sb-fill-btn");
  fillButton.type = "button";
  fillButton.title = fillTitle;
  fillButton.setAttribute("aria-label", fillTitle);
  fillButton.append(el("span", "sb-fill-icon", "‹"), el("span", "sb-fill-label", strings.fill));
  fillButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    fillSpellForm(spell, lang);
  });
  summary.append(fillButton, line1, line2);

  const body = el("div", "sb-body");
  const facts = el("div", "sb-facts");
  const addFact = (label: string, value: string) => {
    facts.append(el("span", "sb-fact-label", label), el("span", "sb-fact-value", value));
  };
  addFact(strings.castingTimeLabel, details.castingTime);
  addFact(strings.rangeLabel, details.range);
  addFact(strings.durationLabel, details.duration);
  if (details.components.material) addFact(strings.materialLabel, details.components.material);
  addFact(
    strings.classesLabel,
    spell.classes
      .map((name) => classLabel(name, lang))
      .sort((a, b) => a.localeCompare(b, lang))
      .join(", "),
  );
  addFact(strings.sourceLabel, spell.source);
  body.append(facts);

  const description = el("div", "sb-md");
  description.append(renderMarkdown(details.description));
  body.append(description);

  if (details.higherLevels) {
    const higher = el("div", "sb-higher");
    higher.append(el("div", "sb-higher-title", strings.higherLevels));
    const higherMarkdown = el("div", "sb-md");
    higherMarkdown.append(renderMarkdown(details.higherLevels));
    higher.append(higherMarkdown);
    body.append(higher);
  }

  row.append(summary, body);
  row.addEventListener("toggle", () => {
    if (row.open) expandedSpells.add(spell.id);
    else expandedSpells.delete(spell.id);
  });
  return row;
}

function renderList(): void {
  if (!popupUi) return;
  const lang = currentLang();
  const list = popupUi.list;
  const fragment = document.createDocumentFragment();
  let count = 0;

  for (const spell of SORTED[lang]) {
    if (classFilter && !spell.classes.includes(classFilter)) continue;
    if (levelFilter !== null && spell.level !== levelFilter) continue;
    fragment.append(buildSpellRow(spell, lang));
    count++;
  }

  if (count === 0) fragment.append(el("div", "sb-empty", STRINGS[lang].noSpells));
  list.replaceChildren(fragment);
  list.scrollTop = 0;
}

function syncControls(): void {
  if (!popupUi) return;
  const lang = currentLang();
  const strings = STRINGS[lang];
  const classOptions = [
    { value: "", label: strings.allClasses },
    ...CLASSES.map((name) => ({ value: name, label: classLabel(name, lang) })),
  ];
  const levelOptions = [
    { value: "", label: strings.allLevels },
    { value: "0", label: strings.cantrip },
    ...Array.from({ length: 9 }, (_, index) => ({ value: String(index + 1), label: String(index + 1) })),
  ];
  fillSelect(popupUi.classSelect, classOptions, classFilter);
  fillSelect(popupUi.levelSelect, levelOptions, levelFilter === null ? "" : String(levelFilter));
  popupUi.classSelect.setAttribute("aria-label", strings.classLabel);
  popupUi.classSelect.title = strings.classLabel;
  popupUi.levelSelect.setAttribute("aria-label", strings.levelLabel);
  popupUi.levelSelect.title = strings.levelLabel;
  popupUi.enButton.setAttribute("aria-pressed", String(lang === "en"));
  popupUi.enButton.title = "English";
  popupUi.frButton.setAttribute("aria-pressed", String(lang === "fr"));
  popupUi.frButton.title = "Français";
  renderList();
}

function ensurePopup(): HTMLDivElement {
  if (popup?.isConnected) return popup;
  popup = document.createElement("div");
  popup.id = POPUP_ID;
  popup.setAttribute("popover", "manual");

  const app = el("div", "sb-app");
  const filters = el("div", "sb-filters");
  const classSelect = el("select", "sb-select sb-class-select");
  const levelSelect = el("select", "sb-select sb-level-select");
  const langToggle = el("div", "sb-lang-toggle");
  const enButton = el("button", "sb-lang-btn", "EN");
  const frButton = el("button", "sb-lang-btn", "FR");
  enButton.type = "button";
  frButton.type = "button";
  langToggle.append(enButton, frButton);
  filters.append(classSelect, levelSelect, langToggle);
  const list = el("div", "sb-list");
  app.append(filters, list);
  popup.append(app);
  document.body.append(popup);

  popupUi = { classSelect, levelSelect, enButton, frButton, list };
  classSelect.addEventListener("change", () => {
    classFilter = classSelect.value;
    renderList();
  });
  levelSelect.addEventListener("change", () => {
    levelFilter = levelSelect.value === "" ? null : Number(levelSelect.value);
    renderList();
  });
  enButton.addEventListener("click", () => {
    langOverride = "en";
    syncControls();
  });
  frButton.addEventListener("click", () => {
    langOverride = "fr";
    syncControls();
  });
  return popup;
}

function showPopupFor(form: HTMLElement): void {
  if (!isOpenForm(form)) {
    if (activeForm === form) closePopup();
    return;
  }
  ensureStyle();
  const wasOpen = popup?.matches(":popover-open") ?? false;
  const formChanged = activeForm !== form;
  if (formChanged) {
    if (activeForm) activeForm.style.removeProperty("anchor-name");
    activeForm = form;
    form.style.setProperty("anchor-name", ANCHOR_NAME);
  }
  if (!wasOpen || formChanged) levelFilter = levelFromForm(form);
  const popupElement = ensurePopup();
  if (!wasOpen || formChanged) syncControls();
  if (!wasOpen) popupElement.showPopover();
}

function closePopup(): void {
  if (activeForm) {
    activeForm.style.removeProperty("anchor-name");
    activeForm = null;
  }
  if (popup?.matches(":popover-open")) popup.hidePopover();
}

function openFormFromTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const form = target.closest<HTMLElement>("div.options");
  return form && isOpenForm(form) ? form : null;
}

document.addEventListener(
  "click",
  (event) => {
    const target = event.target;
    if (popup?.contains(target as Node)) return;
    const form = openFormFromTarget(target);
    if (form) {
      showPopupFor(form);
      return;
    }
    closePopup();
  },
  true,
);

document.addEventListener("focusin", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (popup?.contains(target)) {
    if (activeForm && isOpenForm(activeForm)) showPopupFor(activeForm);
    return;
  }
  const form = openFormFromTarget(target);
  if (form) showPopupFor(form);
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.matches("input.options-flag")) return;
  const form = spellFormForFlag(target);
  if (!form) return;
  if (target.checked && isOpenForm(form)) showPopupFor(form);
  else if (activeForm === form) closePopup();
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const addButton = target.closest(".repcontrol_add");
  if (!addButton) return;
  const section = addButton.closest("fieldset, .repcontainer") ?? document;
  setTimeout(() => {
    if (!section.isConnected) return;
    const spells = section.querySelectorAll(".spell");
    const last = spells[spells.length - 1];
    const form = last?.querySelector<HTMLElement>("div.options");
    if (form && isOpenForm(form)) showPopupFor(form);
  }, 0);
});
