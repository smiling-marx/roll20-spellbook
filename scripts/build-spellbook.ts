import { mkdir } from "node:fs/promises";

import { NodeHtmlMarkdown } from "node-html-markdown";

const BASE_URL = "https://www.aidedd.org";
const ROOT_DIR = `${import.meta.dir}/..`;
const CACHE_DIR = `${ROOT_DIR}/.cache/aidedd`;
const OUTPUT_FILE = `${ROOT_DIR}/src/spellbook.json`;

const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) roll20-spellbook builder";

const CLASS_CODES = ["b", "c", "d", "p", "r", "s", "k", "w", "a"];
const SOURCE_CODES = ["phb", "xge", "tce", "fiz", "set"]; // "ext" omitted: AideDD's Extra entries lack English school, facts, and descriptions

const SCHOOLS = [
  "abjuration",
  "conjuration",
  "divination",
  "enchantment",
  "evocation",
  "illusion",
  "necromancy",
  "transmutation",
] as const;
type School = (typeof SCHOOLS)[number];

const SCHOOL_OPTIONS = SCHOOLS.map((school) => school.charAt(0).toUpperCase() + school.slice(1));
const SCHOOL_BY_KEY: Record<string, School> = {
  ...Object.fromEntries(SCHOOLS.map((school) => [school, school])),
  invocation: "conjuration",
  enchantement: "enchantment",
  necromancie: "necromancy",
};

const DESCRIPTION_TAGS = new Set(["a", "br", "em", "strong", "table", "tr", "th", "td"]);

const FIELD_LABELS = {
  en: {
    levelPrefix: "level",
    castingTime: "Casting Time",
    range: "Range",
    components: "Components",
    duration: "Duration",
  },
  fr: {
    levelPrefix: "niveau",
    castingTime: "Temps d'incantation",
    range: "Portée",
    components: "Composantes",
    duration: "Durée",
  },
} as const;

type Language = "en" | "fr";

interface ListRow {
  slug: string;
  name: string;
  vo: string;
  level: number;
  schoolRaw: string;
  source: string;
  concentration: boolean;
  ritual: boolean;
}

interface Components {
  v: boolean;
  s: boolean;
  m: boolean;
  material: string | null;
}

interface LocalizedSpell {
  name: string;
  castingTime: string;
  range: string;
  components: Components;
  duration: string;
  description: string;
  higherLevels: string | null;
  summaryOnly?: true;
}

interface BookSpell {
  name: string;
  level: number;
  schoolRaw: string;
  castingTime: string;
  range: string;
  components: Components;
  duration: string;
  description: string;
  higherLevels: string | null;
  summaryOnly: boolean;
  classes: string[];
  source: string;
}

interface Spell {
  id: string;
  level: number;
  school: School;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  source: string;
  en: LocalizedSpell;
  fr: LocalizedSpell;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  laquo: "«",
  lt: "<",
  nbsp: " ",
  quot: '"',
  raquo: "»",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity.startsWith("#")) {
      const hex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(hex ? entity.slice(2) : entity.slice(1), hex ? 16 : 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? whole;
  });
}

function plainText(value: string): string {
  return decodeEntities(value.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function schoolKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function toSchool(value: string, context: string): School {
  const school = SCHOOL_BY_KEY[schoolKey(value)];
  if (!school) throw new Error(`${context}: unknown school "${value}"`);
  return school;
}

function compact(value: string): string {
  return value.replace(/\s+/g, "");
}

function parseComponents(raw: string, context: string): Components {
  const text = plainText(raw);
  const match = /^((?:V|S|M)(?:,\s*(?:V|S|M))*)(?:\s*\(([\s\S]*)\))?\.?$/.exec(text);
  if (!match?.[1]) throw new Error(`${context}: unparseable components "${text}"`);

  const letters = match[1].split(",").map((letter) => letter.trim());
  const seen = new Set<string>();
  for (const letter of letters) {
    if (seen.has(letter)) throw new Error(`${context}: duplicate component "${letter}" in "${text}"`);
    seen.add(letter);
  }

  const m = seen.has("M");
  let material = match[2]?.trim() ?? "";
  if (m) {
    if (!material) throw new Error(`${context}: M component without material in "${text}"`);
    material = material.replace(/\.$/, "").trim();
    if (!material) throw new Error(`${context}: empty material in "${text}"`);
  } else if (material) {
    throw new Error(`${context}: material without M component in "${text}"`);
  }

  return {
    v: seen.has("V"),
    s: seen.has("S"),
    m,
    material: m ? material : null,
  };
}

function normalizeDescriptionHtml(raw: string, context: string): string {
  const html = raw.replace(/<ahref\b/gi, "<a href");
  for (const match of html.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b/g)) {
    const tag = match[1]?.toLowerCase() ?? "";
    if (!DESCRIPTION_TAGS.has(tag)) throw new Error(`${context}: unexpected HTML tag <${tag}>`);
  }
  return html;
}

function splitHigherLevels(raw: string, context: string): { descriptionHtml: string; higherHtml: string | null } {
  const marker = /<strong><em>(?:At Higher Levels|Aux niveaux supérieurs)<\/em><\/strong>/i.exec(raw);
  if (!marker) return { descriptionHtml: raw.trim(), higherHtml: null };

  const descriptionHtml = raw
    .slice(0, marker.index)
    .replace(/(?:<br\s*\/?>\s*)+$/i, "")
    .trim();
  const higherHtml = raw
    .slice(marker.index + marker[0].length)
    .replace(/^[\s.]+/, "")
    .trim();
  if (!descriptionHtml) throw new Error(`${context}: empty description before higher-level section`);
  if (!higherHtml) throw new Error(`${context}: empty higher-level section`);
  return { descriptionHtml, higherHtml };
}

function markdownFromHtml(html: string): string {
  return NodeHtmlMarkdown.translate(html).trim();
}

function filterBody(): string {
  const params = new URLSearchParams();
  for (const code of CLASS_CODES) params.append("Filtre1[]", code);
  for (const school of SCHOOL_OPTIONS) params.append("Filtre2[]", school);
  for (const source of SOURCE_CODES) params.append("source[]", source);
  params.set("nivMin", "0");
  params.set("nivMax", "9");
  params.set("filtrer", "FILTER");
  params.set("col5", "on");
  params.set("col6", "on");
  params.set("col10", "on");
  params.set("col11", "on");
  return params.toString();
}

function generateBody(slugs: string[], language: Language): string {
  const params = new URLSearchParams();
  for (const slug of slugs) params.append("select_item[]", `'${slug}'`);
  params.set("generate", "GENERATE");
  params.set("type", "R");
  params.set("l", language);
  params.set("ref", "on");
  return params.toString();
}

async function post(url: string, body: string): Promise<string> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": USER_AGENT,
    },
    body,
  });
  const bytes = await response.arrayBuffer();
  const text = new TextDecoder("utf-8").decode(bytes);
  if (!response.ok) {
    throw new Error(`POST ${url} failed: ${response.status} ${response.statusText}\n${text.slice(0, 500)}`);
  }
  console.log(`Fetched ${url} (${bytes.byteLength} bytes)`);
  return text;
}

function parseList(html: string, language: Language): ListRow[] {
  const rows: ListRow[] = [];
  for (const match of html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
    const rowHtml = match[1] ?? "";
    if (!rowHtml.includes("select_item[]")) continue;

    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => cell[1] ?? "");
    if (cells.length !== 14) {
      throw new Error(`${language} list: expected 14 cells, got ${cells.length}`);
    }
    const cell = (index: number): string => {
      const value = cells[index];
      if (value === undefined) throw new Error(`${language} list: missing cell ${index}`);
      return value;
    };

    const slug = /value="'([^']+)'"/.exec(cell(0))?.[1];
    if (!slug) throw new Error(`${language} list: row without slug`);

    const name = plainText(cell(1));
    const vo = plainText(cell(3));
    const levelText = plainText(cell(4));
    const level = Number(levelText);
    if (!Number.isInteger(level) || level < 0 || level > 9) {
      throw new Error(`${language} list "${name}": invalid level "${levelText}"`);
    }

    const source = plainText(cell(13));
    if (!name || !vo || !source) {
      throw new Error(`${language} list "${slug}": missing name, VO, or source`);
    }

    rows.push({
      slug,
      name,
      vo,
      level,
      schoolRaw: plainText(cell(5)).toLowerCase(),
      source,
      concentration: plainText(cell(10)).length > 0,
      ritual: plainText(cell(11)).length > 0,
    });
  }
  if (!rows.length) throw new Error(`${language} list: no spells found`);
  return rows;
}

function parseEcole(raw: string, language: Language, context: string): { level: number; schoolRaw: string } {
  const text = plainText(raw);
  const prefix = FIELD_LABELS[language].levelPrefix;
  const match = new RegExp(`^${prefix}\\s+(\\d+)\\s+-\\s+(.+)$`, "i").exec(text);
  if (!match?.[1] || !match[2]) throw new Error(`${context}: unparseable school line "${text}"`);
  const schoolRaw = match[2]
    .replace(/\s*\((?:ritual|rituel)\)\s*$/i, "")
    .trim()
    .toLowerCase();
  if (!schoolRaw) throw new Error(`${context}: empty school in "${text}"`);
  return { level: Number(match[1]), schoolRaw };
}

function parseBook(html: string, language: Language): Map<string, BookSpell> {
  const blocks = [...html.matchAll(/<div class='bloc'>([\s\S]*?)(?=<div class='bloc'>|<script|<\/div><\/body>)/g)].map(
    (match) => match[1] ?? "",
  );
  if (!blocks.length) throw new Error(`${language} book: no spell blocks found`);

  const books = new Map<string, BookSpell>();
  for (const block of blocks) {
    const name = plainText(/<h1>([\s\S]*?)<\/h1>/.exec(block)?.[1] ?? "");
    const context = `${language} book "${name || "?"}"`;
    if (!name) throw new Error(`${language} book: block without title`);

    const ecoleRaw = /<div class='ecole'>([\s\S]*?)<\/div>/.exec(block)?.[1];
    if (ecoleRaw === undefined) throw new Error(`${context}: missing school line`);
    const { level, schoolRaw } = parseEcole(ecoleRaw, language, context);

    const fields = new Map<string, string>();
    for (const match of block.matchAll(/<div><strong>([\s\S]*?)<\/strong>\s*[:：]\s*([\s\S]*?)<\/div>/g)) {
      fields.set(plainText(match[1] ?? ""), match[2] ?? "");
    }
    const labels = FIELD_LABELS[language];
    const fieldText = (label: string): string => {
      const raw = fields.get(label);
      if (raw === undefined) throw new Error(`${context}: missing field "${label}"`);
      const text = plainText(raw);
      if (!text) throw new Error(`${context}: empty field "${label}"`);
      return text;
    };

    const castingTime = fieldText(labels.castingTime);
    const range = fieldText(labels.range);
    const components = parseComponents(fieldText(labels.components), context);
    const duration = fieldText(labels.duration);

    const descriptionRaw = /<div class='description'>([\s\S]*?)<\/div>/.exec(block)?.[1];
    if (descriptionRaw === undefined) throw new Error(`${context}: missing description`);
    const normalizedHtml = normalizeDescriptionHtml(descriptionRaw, context);
    const { descriptionHtml, higherHtml } = splitHigherLevels(normalizedHtml, context);
    const description = markdownFromHtml(descriptionHtml);
    const higherLevels = higherHtml === null ? null : markdownFromHtml(higherHtml);
    if (!description) throw new Error(`${context}: empty description`);

    const classes = [...block.matchAll(/<div class='classe'>([\s\S]*?)<\/div>/g)].map((match) =>
      plainText(match[1] ?? ""),
    );
    if (!classes.length || classes.some((name) => !name)) {
      throw new Error(`${context}: missing or empty class`);
    }

    const sourceRaw = /<div class='source'>([\s\S]*?)<\/div>/.exec(block)?.[1];
    if (sourceRaw === undefined) throw new Error(`${context}: missing source`);
    const source = plainText(sourceRaw);
    if (!source) throw new Error(`${context}: empty source`);

    const key = normalizeTitle(name);
    if (books.has(key)) throw new Error(`${language} book: duplicate title "${name}"`);
    books.set(key, {
      name,
      level,
      schoolRaw,
      castingTime,
      range,
      components,
      duration,
      description,
      higherLevels,
      summaryOnly: block.includes("class='resume'"),
      classes,
      source,
    });
  }
  return books;
}

async function fetchLanguage(language: Language): Promise<{ rows: ListRow[]; books: Map<string, BookSpell> }> {
  const listPath = language === "en" ? "/spell-dnd5/" : "/spell-dnd5/fr/";
  const listHtml = await post(`${BASE_URL}${listPath}`, filterBody());
  await Bun.write(`${CACHE_DIR}/${language}-list.html`, listHtml);

  const rows = parseList(listHtml, language);
  const slugs = rows.map((row) => row.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error(`${language} list: duplicate slugs`);

  const bookHtml = await post(`${BASE_URL}/dnd/sortsList.php`, generateBody(slugs, language));
  await Bun.write(`${CACHE_DIR}/${language}-book.html`, bookHtml);

  const books = parseBook(bookHtml, language);
  if (books.size !== rows.length) {
    throw new Error(`${language}: list has ${rows.length} spells but book has ${books.size}`);
  }

  const seenTitles = new Set<string>();
  for (const row of rows) {
    const key = normalizeTitle(row.name);
    if (seenTitles.has(key)) throw new Error(`${language} list: duplicate title "${row.name}"`);
    seenTitles.add(key);
    if (!books.has(key)) throw new Error(`${language}: no book block for list title "${row.name}"`);
  }

  console.log(`${language}: ${rows.length} list spells, ${books.size} book spells`);
  return { rows, books };
}

interface ResolvedSpell {
  row: ListRow;
  book: BookSpell;
}

function resolveItems(language: Language, data: { rows: ListRow[]; books: Map<string, BookSpell> }): ResolvedSpell[] {
  return data.rows.map((row) => {
    const book = data.books.get(normalizeTitle(row.name));
    if (!book) throw new Error(`${language}: missing book data for "${row.name}"`);
    return { row, book };
  });
}

function buildLocalized(row: ListRow, book: BookSpell, language: Language, context: string): LocalizedSpell {
  if (row.level !== book.level) {
    throw new Error(`${context}: level mismatch (list ${row.level}, book ${book.level})`);
  }
  if (schoolKey(row.schoolRaw) !== schoolKey(book.schoolRaw)) {
    throw new Error(`${context}: school mismatch (list "${row.schoolRaw}", book "${book.schoolRaw}")`);
  }
  if (compact(row.source) !== compact(book.source)) {
    throw new Error(`${context}: source mismatch (list "${row.source}", book "${book.source}")`);
  }
  if (row.name !== book.name) {
    throw new Error(`${context}: name mismatch (list "${row.name}", book "${book.name}")`);
  }
  const durationConcentration = /concentration/i.test(book.duration);
  // The FR list's Concentration column is empty upstream, so only reject false positives there.
  const concentrationValid =
    language === "en" ? row.concentration === durationConcentration : !row.concentration || durationConcentration;
  if (!concentrationValid) {
    throw new Error(`${context}: concentration mismatch (list ${row.concentration}, duration "${book.duration}")`);
  }

  const localized: LocalizedSpell = {
    name: book.name,
    castingTime: book.castingTime,
    range: book.range,
    components: book.components,
    duration: book.duration,
    description: book.description,
    higherLevels: book.higherLevels,
  };
  if (book.summaryOnly) localized.summaryOnly = true;
  return localized;
}

async function main(): Promise<void> {
  await mkdir(CACHE_DIR, { recursive: true });

  const en = await fetchLanguage("en");
  const fr = await fetchLanguage("fr");

  const enItems = resolveItems("en", en);
  const frItems = resolveItems("fr", fr);

  const frByVo = new Map<string, (typeof frItems)[number]>();
  for (const item of frItems) {
    const key = normalizeTitle(item.row.vo);
    if (frByVo.has(key)) throw new Error(`fr: duplicate VO title "${item.row.vo}"`);
    frByVo.set(key, item);
  }

  const entries: Spell[] = [];
  const usedFr = new Set<string>();
  const idSet = new Set<string>();
  let summaryOnlyEn = 0;

  for (const enItem of enItems) {
    const titleKey = normalizeTitle(enItem.row.name);
    const frItem = frByVo.get(titleKey);
    if (!frItem) throw new Error(`en/fr merge: no FR spell with VO "${enItem.row.name}"`);
    if (usedFr.has(titleKey)) throw new Error(`en/fr merge: duplicate FR match for "${enItem.row.name}"`);
    usedFr.add(titleKey);

    const context = `${enItem.row.slug} (${enItem.row.name})`;
    if (!enItem.row.slug || idSet.has(enItem.row.slug)) throw new Error(`${context}: duplicate or empty id`);
    idSet.add(enItem.row.slug);

    const enSchool = toSchool(enItem.book.schoolRaw, context);
    const frSchool = toSchool(frItem.book.schoolRaw, context);
    if (enSchool !== frSchool) throw new Error(`${context}: EN/FR school mismatch (${enSchool} vs ${frSchool})`);

    if (enItem.row.level !== frItem.row.level) {
      throw new Error(`${context}: EN/FR level mismatch (${enItem.row.level} vs ${frItem.row.level})`);
    }
    const enConcentration = /concentration/i.test(enItem.book.duration);
    const frConcentration = /concentration/i.test(frItem.book.duration);
    if (enConcentration !== frConcentration) {
      throw new Error(`${context}: EN/FR concentration mismatch (${enConcentration} vs ${frConcentration})`);
    }
    const ritual = enItem.row.ritual;
    if (ritual !== frItem.row.ritual) {
      throw new Error(`${context}: EN/FR ritual mismatch (${enItem.row.ritual} vs ${frItem.row.ritual})`);
    }
    if (compact(enItem.row.source) !== compact(frItem.row.source)) {
      throw new Error(`${context}: EN/FR source mismatch ("${enItem.row.source}" vs "${frItem.row.source}")`);
    }
    if (JSON.stringify(enItem.book.classes) !== JSON.stringify(frItem.book.classes)) {
      throw new Error(
        `${context}: EN/FR class mismatch (${enItem.book.classes.join(", ")} vs ${frItem.book.classes.join(", ")})`,
      );
    }

    const enLocalized = buildLocalized(enItem.row, enItem.book, "en", `${context} [en]`);
    const frLocalized = buildLocalized(frItem.row, frItem.book, "fr", `${context} [fr]`);
    if (enItem.book.summaryOnly) summaryOnlyEn += 1;

    entries.push({
      id: enItem.row.slug,
      level: enItem.row.level,
      school: enSchool,
      concentration: enConcentration,
      ritual,
      classes: enItem.book.classes,
      source: enItem.row.source,
      en: enLocalized,
      fr: frLocalized,
    });
  }

  if (usedFr.size !== frItems.length) {
    const unmatched = frItems.filter((item) => !usedFr.has(normalizeTitle(item.row.vo)));
    throw new Error(
      `en/fr merge: ${unmatched.length} FR spells without EN match: ${unmatched
        .slice(0, 5)
        .map((item) => item.row.vo)
        .join(", ")}`,
    );
  }

  const json = `${JSON.stringify(entries, null, 2)}\n`;
  await Bun.write(OUTPUT_FILE, json);
  const formatted = Bun.spawnSync(["bun", "fmt", "src/spellbook.json"], { cwd: ROOT_DIR, stdout: "ignore" });
  if (formatted.exitCode !== 0) throw new Error("Failed to format src/spellbook.json with bun fmt");
  console.log(`Wrote ${entries.length} spells to src/spellbook.json (EN summary-only: ${summaryOnlyEn})`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
