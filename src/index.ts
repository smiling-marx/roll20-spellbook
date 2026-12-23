import spellbookData from "./spellbook.json";

const POPUP_ID = "spellbook-popup";
const STYLE_ID = "spellbook-popup-style";
const ANCHOR_NAME = "--spellbook-active-spell-form";
const SPELL_FORM_SELECTOR = ".spell div.options";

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
  allSources: string;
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
  spellbook: string;
  spellbookTitle: string;
  close: string;
  classes: Record<string, string>;
  schools: Record<string, string>;
};

type PopupUi = {
  sourceSelect: HTMLSelectElement;
  classSelect: HTMLSelectElement;
  levelSelect: HTMLSelectElement;
  enButton: HTMLButtonElement;
  frButton: HTMLButtonElement;
  closeButton: HTMLButtonElement;
  list: HTMLDivElement;
};

type SpellSummary = {
  spell: Spell;
  lang: Lang;
  element: HTMLDetailsElement;
  detailsRendered: boolean;
};

type SpellSummaryList = {
  root: HTMLDivElement;
  summaries: SpellSummary[];
  empty: HTMLDivElement;
};

const SPELLS = spellbookData as Spell[];
const CLASSES = [...new Set(SPELLS.flatMap((spell) => spell.classes))].sort((a, b) => a.localeCompare(b, "en"));
const SOURCE_COUNTS = new Map<string, number>();
for (const spell of SPELLS) SOURCE_COUNTS.set(spell.source, (SOURCE_COUNTS.get(spell.source) ?? 0) + 1);
const SOURCES = [...SOURCE_COUNTS.keys()].sort((a, b) => a.localeCompare(b, "en"));
const SOURCE_COLORS: Record<string, string> = {
  "Fizban's Treasury of Dragons": "#b03838",
  "Player's Handbook": "#2e6da4",
  "Player's Handbook (BR+)": "#1f7a8c",
  "Player's Handbook (SRD)": "#3f51b5",
  "Settings (Planescape)": "#7d4bb0",
  "Settings (Strixhaven)": "#a53f8a",
  "Tasha's Cauldron of Everything": "#a05a18",
  "Xanathar's Guide to Everything": "#2f7d4f",
};
const FALLBACK_SOURCE_COLOR = "#555555";
const LEVEL_COLORS = [
  "#666666",
  "#5b5b5b",
  "#4f4f4f",
  "#444444",
  "#393939",
  "#2d2d2d",
  "#222222",
  "#171717",
  "#0b0b0b",
  "#000000",
];

const STRINGS: Record<Lang, Strings> = {
  en: {
    allClasses: "All classes",
    allLevels: "All levels",
    allSources: "All sources",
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
    spellbook: "Spellbook",
    spellbookTitle: "Open AideDD's spells to pre-fill this form",
    close: "Close",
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
    allSources: "Toutes les sources",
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
    spellbook: "Grimoire",
    spellbookTitle: "Ouvrir les sorts d'AideDD pour pré-remplir cette fiche",
    close: "Fermer",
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
let activeFormResizeObserver: ResizeObserver | null = null;
let sourceFilter = "";
let classFilter = "";
let levelFilter: number | null = null;
let langOverride: Lang | null = null;
const expandedSpells = new Set<string>();
const listsByLang: Partial<Record<Lang, SpellSummaryList>> = {};
let decorateScheduled = false;

const sheetLang: Lang = detectSheetLanguage();

function languageFromPage(search: string, htmlLang: string): Lang | null {
  const param = new URLSearchParams(search).get("language")?.toLowerCase();
  if (param?.startsWith("fr")) return "fr";
  if (param?.startsWith("en")) return "en";
  const lang = htmlLang.toLowerCase();
  if (lang.startsWith("fr")) return "fr";
  if (lang.startsWith("en")) return "en";
  return null;
}

function hostWindows(): Window[] {
  const hosts: Window[] = [];
  if (window.parent !== window) hosts.push(window.parent);
  if (window.opener && !hosts.includes(window.opener)) hosts.push(window.opener);
  return hosts;
}

function fromHosts<T>(read: (host: Window) => T | null): T | null {
  for (const host of hostWindows()) {
    try {
      const value = read(host);
      if (value) return value;
    } catch {
      // Cross-origin host, such as the legacy sheet viewer.
    }
  }
  return null;
}

function detectSheetLanguage(): Lang {
  const param = new URLSearchParams(location.search).get("language")?.toLowerCase();
  if (param?.startsWith("fr")) return "fr";
  if (param?.startsWith("en")) return "en";
  const host = fromHosts((host) => languageFromPage(host.location.search, host.document.documentElement.lang));
  if (host) return host;
  return document.documentElement.lang.toLowerCase().startsWith("fr") ? "fr" : "en";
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

function coloredPill(text: string, title: string, className: string, color: string): HTMLSpanElement {
  const node = pill(text, title, className);
  node.style.backgroundColor = color;
  node.style.color = "#fff";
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

type FormField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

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

type EditorAttribute = {
  get(name: string): unknown;
  syncedSave(values: Record<string, string>): Promise<unknown>;
};

type EditorCharacter = {
  attribs: {
    find(predicate: (attribute: EditorAttribute) => boolean): EditorAttribute | undefined;
    create(values: Record<string, string>): EditorAttribute;
  };
};

type EditorWindow = Window & {
  Campaign?: { characters?: { get(id: string): EditorCharacter | undefined } };
};

function getEditorCharacter(): EditorCharacter | null {
  const d20Id = (window as Window & { d20?: { characterId?: unknown } }).d20?.characterId;
  const pathMatch = /^\/editor\/character\/([^/]+)\/([^/]+)/.exec(location.pathname);
  const ids = new Set<string>();
  if (typeof d20Id === "string" && d20Id) ids.add(d20Id);
  if (pathMatch) {
    ids.add(pathMatch[2]!);
    ids.add(pathMatch[1]!);
  }
  if (ids.size === 0) return null;
  return fromHosts((host) => {
    const characters = (host as EditorWindow).Campaign?.characters;
    if (!characters) return null;
    for (const rawId of ids) {
      const character = characters.get(decodeURIComponent(rawId));
      if (character && typeof character.attribs?.find === "function") return character;
    }
    return null;
  });
}

function commitThroughEditor(form: HTMLElement, values: Record<string, string>): Promise<unknown>[] | null {
  const group = form.closest<HTMLElement>(".repcontainer")?.dataset.groupname;
  const row = form.closest<HTMLElement>(".repitem")?.dataset.reprowid;
  if (!group || !row) return null;
  const character = getEditorCharacter();
  if (!character) return null;
  const attribs = character.attribs;
  const saves: Promise<unknown>[] = [];
  try {
    for (const [name, value] of Object.entries(values)) {
      const fullName = `${group}_${row}_${name}`;
      const existing = attribs.find(
        (attribute) => String(attribute.get("name")).toLowerCase() === fullName.toLowerCase(),
      );
      let save: Promise<unknown>;
      if (existing) {
        save = existing.syncedSave({ current: value });
      } else if (value !== "") {
        const attribute = attribs.create({ name: fullName, current: value });
        save = attribute.syncedSave({ name: fullName, current: value });
      } else {
        continue;
      }
      if (!save || typeof save.then !== "function") return null;
      saves.push(save);
    }
  } catch {
    return null;
  }
  return saves;
}

function attributeFields(form: HTMLElement): FormField[] {
  return [
    ...form.querySelectorAll<FormField>(
      'input:not([type="hidden"]):not([name="attr_options-flag"])[name^="attr_"], select[name^="attr_"], textarea[name^="attr_"]',
    ),
  ];
}

function formAttributeValues(form: HTMLElement): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of attributeFields(form)) {
    const name = field.name.replace(/^attr_/, "");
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
  const commitByEvents = () => {
    const fields = attributeFields(form);
    const commitNext = () => {
      const field = fields.shift();
      if (!field) return;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new Event("change", { bubbles: true }));
      setTimeout(commitNext, 520);
    };
    commitNext();
  };
  const saves = commitThroughEditor(form, values);
  if (!saves) {
    commitByEvents();
    return;
  }
  void Promise.allSettled(saves).then((results) => {
    if (results.some((result) => result.status === "rejected")) commitByEvents();
  });
}

function setFormValue(form: HTMLElement, name: string, value: string): void {
  const field = form.querySelector<FormField>(
    `input:not([type="checkbox"]):not([type="hidden"])[name="${name}"], select[name="${name}"], textarea[name="${name}"]`,
  );
  if (field) field.value = value;
}

function resetFormSelect(form: HTMLElement, name: string): void {
  const field = form.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
  if (!field) return;
  setFormValue(form, name, field.options[0]?.value ?? "");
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

  const textValues: Record<string, string> = {
    attr_spellname: details.name,
    attr_spellcastingtime: details.castingTime,
    attr_spellrange: details.range,
    attr_spellcomp_materials: components.m ? (components.material ?? "") : "",
    attr_spellduration: details.duration,
    attr_spelldescription: stripMarkdownLinks(details.description),
    attr_spellathigherlevels: details.higherLevels ? stripMarkdownLinks(details.higherLevels) : "",
    attr_spellclass: classNames,
    attr_spellsource: spell.source,
  };
  for (const [name, value] of Object.entries(textValues)) setFormValue(form, name, value);

  for (const name of [
    "attr_spelltarget",
    "attr_innate",
    "attr_spelldamage",
    "attr_spelldamagetype",
    "attr_spelldamage2",
    "attr_spelldamagetype2",
    "attr_spellhealing",
    "attr_spellsavesuccess",
    "attr_spellhldie",
    "attr_spellhlbonus",
  ]) {
    setFormValue(form, name, "");
  }

  const checkboxValues: Record<string, boolean> = {
    attr_spellritual: spell.ritual,
    attr_spellcomp_v: components.v,
    attr_spellcomp_s: components.s,
    attr_spellcomp_m: components.m,
    attr_spellconcentration: spell.concentration,
    attr_spelldmgmod: false,
  };
  for (const [name, checked] of Object.entries(checkboxValues)) setFormCheckbox(form, name, checked);

  setFormValue(form, "attr_spellschool", spell.school);
  setFormValue(form, "attr_spelloutput", "SPELLCARD");
  for (const name of [
    "attr_spell_ability",
    "attr_spellattack",
    "attr_spell_damage_progression",
    "attr_spellsave",
    "attr_spellhldietype",
    "attr_includedesc",
  ]) {
    resetFormSelect(form, name);
  }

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
      flex-direction: column;
      gap: 6px;
      flex: none;
      padding: 8px;
      border-bottom: 1px solid #cfcfcf;
      background: #f4f4f4;
    }

    #${POPUP_ID} .sb-filter-row {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    #${POPUP_ID} .sb-filter-row > * {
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

    #${POPUP_ID} .sb-source-select {
      flex: 1 1 0;
    }

    #${POPUP_ID} .sb-class-select {
      flex: 2 1 0;
    }

    #${POPUP_ID} .sb-level-select {
      flex: 1 1 0;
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

    #${POPUP_ID} [hidden] {
      display: none !important;
    }

    #${POPUP_ID} .sb-close-btn {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      margin: 0;
      padding: 0;
      border: 1px solid #999;
      border-radius: 4px;
      background: #fff;
      color: #333;
      font: inherit;
      font-size: 16px;
      line-height: 1;
      cursor: pointer;
    }

    #${POPUP_ID} .sb-close-btn svg {
      display: block;
      width: 12px;
      height: 12px;
    }

    #${POPUP_ID} .sb-close-btn:hover {
      background: #e7e7e7;
    }

    #${POPUP_ID} .sb-close-btn:focus-visible {
      outline: 2px solid #1a5fb4;
      outline-offset: -2px;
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
      user-select: text;
      -webkit-user-select: text;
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
      vertical-align: top;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-level-pill,
    #${POPUP_ID} .sb-source-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      min-width: 20px;
      height: 20px;
      padding: 0 0 1px;
      border-color: rgba(255, 255, 255, 0.28);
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
      vertical-align: top;
      white-space: nowrap;
    }

    #${POPUP_ID} .sb-empty {
      padding: 18px 12px;
      color: #666;
      text-align: center;
    }

    button.sb-spellbook-btn {
      display: inline-flex;
      float: right;
      align-items: center;
      justify-content: center;
      gap: 4px;
      box-sizing: border-box;
      height: 24px;
      margin: 5px 6px 10px 0;
      /* Match .options-done's inline label baseline, which sits 1.5px below center. */
      padding: 4.5px 10px 1.5px;
      border: 0;
      border-radius: 13px;
      background: #000;
      color: #fff;
      font: 700 9px/12px "Helvetica Neue", Helvetica, Arial, sans-serif;
      white-space: nowrap;
      cursor: pointer;
    }

    button.sb-spellbook-btn:hover {
      opacity: 0.6;
    }

    button.sb-spellbook-btn:focus-visible {
      outline: 2px solid #1a5fb4;
      outline-offset: 2px;
    }

    button.sb-spellbook-btn .sb-spellbook-label {
      margin: 0;
    }

    button.sb-spellbook-btn svg {
      display: block;
      flex: none;
      width: 14px;
      height: 14px;
      /* Center the icon 1px above the text, like .options-done's pictos icon. */
      margin-bottom: 2px;
    }

    body.sheet-darkmode #${POPUP_ID} {
      border-color: #666;
      background: #1f1f1f;
      color: #e6e6e6;
      color-scheme: dark;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-app,
    body.sheet-darkmode #${POPUP_ID} .sb-list {
      background: #1f1f1f;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-filters {
      border-bottom-color: #3f3547;
      background: #2b2130;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-select,
    body.sheet-darkmode #${POPUP_ID} .sb-lang-toggle,
    body.sheet-darkmode #${POPUP_ID} .sb-close-btn {
      border-color: #666;
      background: #353535;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-select option {
      background: #353535;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-close-btn:hover {
      background: #8d56a7;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-close-btn:focus-visible,
    body.sheet-darkmode #${POPUP_ID} .sb-fill-btn:focus-visible {
      outline-color: #a980bd;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-lang-btn {
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-lang-btn + .sb-lang-btn {
      border-left-color: #666;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-lang-btn[aria-pressed="true"] {
      background: #702c91;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-spell {
      border-bottom-color: #353535;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-summary:hover {
      background: #29212e;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-spell[open] .sb-summary {
      background: #2b2130;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-fill-btn {
      border-right-color: #3f3547;
      background: #2b2130;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-fill-btn:hover {
      background: #8d56a7;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-body {
      border-top-color: #353535;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-fact-label,
    body.sheet-darkmode #${POPUP_ID} .sb-line2,
    body.sheet-darkmode #${POPUP_ID} .sb-empty {
      color: #b3b3b3;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-higher-title {
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-md-table th,
    body.sheet-darkmode #${POPUP_ID} .sb-md-table td {
      border-color: #555;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-md-table th {
      background: #353535;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-md-link {
      color: #c6abd3;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-pill {
      border-color: #666;
      background: #353535;
      color: #e6e6e6;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-school-pill {
      border-color: #702c91;
      background: #2b2130;
    }

    body.sheet-darkmode #${POPUP_ID} .sb-cr-pill {
      border-color: #665a44;
      background: #3a3026;
    }

    body.sheet-darkmode button.sb-spellbook-btn {
      height: 25px;
      margin-top: 0;
      padding-bottom: 2.5px;
      border-radius: 10px;
      background: #702c91;
      color: #e6e6e6;
    }

    body.sheet-darkmode button.sb-spellbook-btn svg {
      color: #b3b3b3;
    }

    body.sheet-darkmode button.sb-spellbook-btn:focus-visible {
      outline-color: #a980bd;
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

function createSpellSummary(spell: Spell, lang: Lang): SpellSummary {
  const strings = STRINGS[lang];
  const details = spell[lang];
  const row = el("details", "sb-spell");

  const summary = el("summary", "sb-summary");
  const line1 = el("span", "sb-line1");
  const levelTitle = spell.level === 0 ? strings.cantrip : strings.level.replace("{n}", String(spell.level));
  line1.append(
    coloredPill(
      spell.source.charAt(0).toUpperCase(),
      `${strings.sourceLabel}: ${spell.source}`,
      "sb-source-pill",
      SOURCE_COLORS[spell.source] ?? FALLBACK_SOURCE_COLOR,
    ),
    coloredPill(String(spell.level), levelTitle, "sb-level-pill", LEVEL_COLORS[spell.level] ?? LEVEL_COLORS[9]!),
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
  row.append(summary);

  const state: SpellSummary = { spell, lang, element: row, detailsRendered: false };
  const setExpanded = (open: boolean): void => {
    if (open) {
      expandedSpells.add(spell.id);
      renderSpellDetails(state);
    } else {
      expandedSpells.delete(spell.id);
    }
  };
  summary.addEventListener("click", () => setExpanded(!row.open));
  row.addEventListener("toggle", () => setExpanded(row.open));
  return state;
}

function renderSpellDetails(state: SpellSummary): void {
  if (state.detailsRendered) return;
  state.detailsRendered = true;
  const { spell, lang, element: row } = state;
  const strings = STRINGS[lang];
  const details = spell[lang];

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
  row.append(body);
}

function syncExpandedSummaries(lang: Lang): void {
  for (const summary of listsByLang[lang]?.summaries ?? []) {
    const open = expandedSpells.has(summary.spell.id);
    if (summary.element.open !== open) summary.element.open = open;
    if (open) renderSpellDetails(summary);
  }
}

function mountSpellSummaries(lang: Lang): void {
  if (listsByLang[lang]) return;
  const root = el("div", "sb-lang-list");
  const summaries: SpellSummary[] = [];
  const fragment = document.createDocumentFragment();
  for (const spell of SORTED[lang]) {
    const summary = createSpellSummary(spell, lang);
    summaries.push(summary);
    fragment.append(summary.element);
  }
  const empty = el("div", "sb-empty", STRINGS[lang].noSpells);
  empty.hidden = true;
  fragment.append(empty);
  root.append(fragment);
  listsByLang[lang] = { root, summaries, empty };
  popupUi?.list.append(root);
  syncExpandedSummaries(lang);
}

function renderList(): void {
  if (!popupUi) return;
  const lang = currentLang();
  mountSpellSummaries(lang);
  syncExpandedSummaries(lang);

  for (const other of ["en", "fr"] as const) {
    const list = listsByLang[other];
    if (list) list.root.hidden = other !== lang;
  }

  let count = 0;
  for (const summary of listsByLang[lang]?.summaries ?? []) {
    const spell = summary.spell;
    const visible =
      (!sourceFilter || spell.source === sourceFilter) &&
      (!classFilter || spell.classes.includes(classFilter)) &&
      (levelFilter === null || spell.level === levelFilter);
    summary.element.hidden = !visible;
    if (visible) count++;
  }
  const empty = listsByLang[lang]?.empty;
  if (empty) empty.hidden = count > 0;
  popupUi.list.scrollTop = 0;
}

function syncControls(): void {
  if (!popupUi) return;
  const lang = currentLang();
  const strings = STRINGS[lang];
  const sourceOptions = [
    { value: "", label: `${strings.allSources} (${SPELLS.length})` },
    ...SOURCES.map((name) => ({ value: name, label: `${name} (${SOURCE_COUNTS.get(name) ?? 0})` })),
  ];
  const classOptions = [
    { value: "", label: strings.allClasses },
    ...CLASSES.map((name) => ({ value: name, label: classLabel(name, lang) })),
  ];
  const levelOptions = [
    { value: "", label: strings.allLevels },
    { value: "0", label: strings.cantrip },
    ...Array.from({ length: 9 }, (_, index) => ({ value: String(index + 1), label: String(index + 1) })),
  ];
  fillSelect(popupUi.sourceSelect, sourceOptions, sourceFilter);
  fillSelect(popupUi.classSelect, classOptions, classFilter);
  fillSelect(popupUi.levelSelect, levelOptions, levelFilter === null ? "" : String(levelFilter));
  popupUi.sourceSelect.setAttribute("aria-label", strings.sourceLabel);
  popupUi.sourceSelect.title = strings.sourceLabel;
  popupUi.classSelect.setAttribute("aria-label", strings.classLabel);
  popupUi.classSelect.title = strings.classLabel;
  popupUi.levelSelect.setAttribute("aria-label", strings.levelLabel);
  popupUi.levelSelect.title = strings.levelLabel;
  popupUi.enButton.setAttribute("aria-pressed", String(lang === "en"));
  popupUi.enButton.title = "English";
  popupUi.frButton.setAttribute("aria-pressed", String(lang === "fr"));
  popupUi.frButton.title = "Français";
  popupUi.closeButton.title = strings.close;
  popupUi.closeButton.setAttribute("aria-label", strings.close);
  for (const button of document.querySelectorAll<HTMLButtonElement>("button.sb-spellbook-btn")) {
    updateSpellbookButton(button);
  }
  renderList();
}

function ensurePopup(): HTMLDivElement {
  if (popup?.isConnected) return popup;
  popup = document.createElement("div");
  popup.id = POPUP_ID;
  popup.setAttribute("popover", "manual");

  const app = el("div", "sb-app");
  const filters = el("div", "sb-filters");
  const filterRow1 = el("div", "sb-filter-row");
  const filterRow2 = el("div", "sb-filter-row");
  const sourceSelect = el("select", "sb-select sb-source-select");
  const classSelect = el("select", "sb-select sb-class-select");
  const levelSelect = el("select", "sb-select sb-level-select");
  const langToggle = el("div", "sb-lang-toggle");
  const enButton = el("button", "sb-lang-btn", "EN");
  const frButton = el("button", "sb-lang-btn", "FR");
  const closeButton = el("button", "sb-close-btn");
  closeButton.innerHTML = CLOSE_ICON;
  enButton.type = "button";
  frButton.type = "button";
  closeButton.type = "button";
  langToggle.append(enButton, frButton);
  filterRow1.append(sourceSelect, langToggle, closeButton);
  filterRow2.append(classSelect, levelSelect);
  filters.append(filterRow1, filterRow2);
  const list = el("div", "sb-list");
  app.append(filters, list);
  popup.append(app);
  document.body.append(popup);

  popupUi = { sourceSelect, classSelect, levelSelect, enButton, frButton, closeButton, list };
  sourceSelect.addEventListener("change", () => {
    sourceFilter = sourceSelect.value;
    renderList();
  });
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
  closeButton.addEventListener("click", () => {
    closePopup();
  });
  return popup;
}

const CLOSE_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x preview-icon" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

const BOOK_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v16"/><path d="M16 13h2"/><path d="M16 9h2"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/><path d="M6 13h2"/><path d="M6 9h2"/></svg>';

function updateSpellbookButton(button: HTMLButtonElement): void {
  const strings = STRINGS[currentLang()];
  const label = button.querySelector<HTMLElement>(".sb-spellbook-label");
  if (label) label.textContent = strings.spellbook;
  button.title = strings.spellbookTitle;
  button.setAttribute("aria-label", strings.spellbookTitle);
}

function setActiveButtonExpanded(form: HTMLElement | null, expanded: boolean): void {
  if (!form) return;
  form
    .querySelector<HTMLButtonElement>(":scope > button.sb-spellbook-btn")
    ?.setAttribute("aria-expanded", String(expanded));
}

function decorateSpellForm(options: HTMLElement): void {
  if (options.querySelector(":scope > button.sb-spellbook-btn")) return;
  const button = el("button", "sb-spellbook-btn");
  button.type = "button";
  button.setAttribute("aria-expanded", "false");
  button.innerHTML = BOOK_ICON;
  button.append(el("span", "sb-spellbook-label"));
  updateSpellbookButton(button);
  const done = options.querySelector<HTMLElement>(":scope > .options-done");
  if (done) done.after(button);
  else options.append(button);
}

function decorateSpellForms(root: ParentNode = document): void {
  const forms: HTMLElement[] = [];
  if (root instanceof HTMLElement && root.matches(SPELL_FORM_SELECTOR)) forms.push(root);
  root.querySelectorAll<HTMLElement>(SPELL_FORM_SELECTOR).forEach((form) => forms.push(form));
  for (const form of forms) decorateSpellForm(form);
}

function scheduleDecorate(): void {
  if (decorateScheduled) return;
  decorateScheduled = true;
  queueMicrotask(() => {
    decorateScheduled = false;
    decorateSpellForms();
    if (activeForm && !activeForm.isConnected) closePopup();
  });
}

function startDecoratingSpellForms(): void {
  ensureStyle();
  decorateSpellForms();
  const observer = new MutationObserver((mutations) => {
    let shouldDecorate = false;
    let activeGone = false;
    for (const mutation of mutations) {
      if (activeForm && !activeForm.isConnected) activeGone = true;
      if (!shouldDecorate) {
        const targetForm =
          mutation.target instanceof Element ? mutation.target.closest<HTMLElement>(SPELL_FORM_SELECTOR) : null;
        if (targetForm && !targetForm.querySelector(":scope > button.sb-spellbook-btn")) {
          shouldDecorate = true;
        } else {
          for (const node of mutation.addedNodes) {
            if (!(node instanceof Element)) continue;
            if (node.matches(SPELL_FORM_SELECTOR) || node.querySelector(SPELL_FORM_SELECTOR)) {
              shouldDecorate = true;
              break;
            }
          }
        }
      }
      if (shouldDecorate && activeGone) break;
    }
    if (activeGone) closePopup();
    if (shouldDecorate) scheduleDecorate();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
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
    if (activeForm) {
      activeForm.style.removeProperty("anchor-name");
      setActiveButtonExpanded(activeForm, false);
    }
    activeForm = form;
    form.style.setProperty("anchor-name", ANCHOR_NAME);
    setActiveButtonExpanded(form, true);
    if (!activeFormResizeObserver) {
      activeFormResizeObserver = new ResizeObserver(() => {
        if (activeForm && !isOpenForm(activeForm)) closePopup();
      });
    }
    activeFormResizeObserver.disconnect();
    activeFormResizeObserver.observe(form);
  }
  if (!wasOpen || formChanged) levelFilter = levelFromForm(form);
  const popupElement = ensurePopup();
  if (!wasOpen || formChanged) syncControls();
  if (!wasOpen) popupElement.showPopover();
}

function closePopup(): void {
  activeFormResizeObserver?.disconnect();
  if (activeForm) {
    activeForm.style.removeProperty("anchor-name");
    setActiveButtonExpanded(activeForm, false);
    activeForm = null;
  }
  if (popup?.matches(":popover-open")) popup.hidePopover();
}

document.addEventListener(
  "click",
  (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>("button.sb-spellbook-btn");
    if (!button) return;
    const form = button.closest<HTMLElement>("div.options");
    if (!form) return;
    event.preventDefault();
    event.stopPropagation();
    if (activeForm === form && popup?.matches(":popover-open")) closePopup();
    else showPopupFor(form);
  },
  true,
);

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.name !== "attr_options-flag") return;
  const form = target.closest(".wrapper")?.querySelector<HTMLElement>("div.options") ?? null;
  if (!form) return;
  if (!target.checked && activeForm === form) closePopup();
});

startDecoratingSpellForms();
