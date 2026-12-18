import { findNumbers, type NumberSpan } from "./numbers.js";
import { CURRENCY_DEFS, UNIT_DEFS, type Unit } from "./units.js";

export type { Unit } from "./units.js";

/** A quantity found in text, such as "5 kg", "$20", "10-15 km/h" or "two and a half hours". */
export interface Quantity {
  /** The exact part of the input that was matched. */
  text: string;
  /** Position of the first character of `text` in the input. */
  index: number;
  /** Position just after the last character: `input.slice(index, end) === text`. */
  end: number;
  /** The number. For a range, its lower end. */
  value: number;
  /** The unit. Plain numbers, when asked for, have the unit `DIMENSIONLESS`. */
  unit: Unit;
  /** Set for ranges such as "10-15 kg" or "between 5 and 10 km". */
  range?: { from: number; to: number };
  /** Set for "5 ± 0.2 kg" or "5 +/- 0.2 kg". */
  uncertainty?: number;
}

/** Options for {@link parse}. */
export interface ParseOptions {
  /** Also return numbers that have no unit ("3 apples" gives 3). Default `false`. */
  includeNumbers?: boolean;
}

/** The unit given to plain numbers. */
export const DIMENSIONLESS: Unit = Object.freeze({ name: "", symbol: "", dimension: "dimensionless", factor: 1 });

// ------------------------------------------------------------------ unit lookup

interface Alias {
  text: string;
  unit: Unit;
  caseSensitive: boolean;
  word: boolean;
  spacedOnly: boolean;
  currency: boolean;
}

const CURRENCY_UNITS = new Map<string, Unit>();
const ALIASES: Alias[] = [];
const PREFIXES: { text: string; unit: Unit }[] = [];

function freezeUnit(def: Unit): Unit {
  const unit: Unit = { name: def.name, symbol: def.symbol, dimension: def.dimension, factor: def.factor };
  if (def.offset !== undefined) unit.offset = def.offset;
  return Object.freeze(unit);
}

for (const def of UNIT_DEFS) {
  const unit = freezeUnit(def);
  const words = new Set<string>();
  for (const w of def.words ?? []) {
    words.add(w.toLowerCase());
    if (def.plurals === undefined && !/s$/i.test(w)) words.add(w.toLowerCase() + "s");
  }
  for (const p of def.plurals ?? []) words.add(p.toLowerCase());
  for (const w of words) ALIASES.push({ text: w, unit, caseSensitive: false, word: true, spacedOnly: !!def.spacedOnly, currency: false });
  for (const s of def.symbols ?? []) ALIASES.push({ text: s, unit, caseSensitive: true, word: false, spacedOnly: !!def.spacedOnly, currency: false });
}
for (const c of CURRENCY_DEFS) {
  const unit: Unit = Object.freeze({ name: c.name, symbol: c.symbol, dimension: "currency", factor: NaN, code: c.code });
  CURRENCY_UNITS.set(c.code, unit);
  for (const w of c.words) ALIASES.push({ text: w.toLowerCase(), unit, caseSensitive: false, word: /^[a-z ]+$/i.test(w), spacedOnly: false, currency: true });
  for (const p of c.prefixes) PREFIXES.push({ text: p, unit });
}
ALIASES.sort((a, b) => b.text.length - a.text.length);
const MAX_ALIAS = ALIASES[0].text.length;
/** Aliases grouped by their first character, lower-cased, longest first. */
const BY_FIRST = new Map<string, Alias[]>();
for (const a of ALIASES) {
  const key = a.text[0].toLowerCase();
  if (!BY_FIRST.has(key)) BY_FIRST.set(key, []);
  BY_FIRST.get(key)!.push(a);
}
PREFIXES.sort((a, b) => b.text.length - a.text.length);

const isLetterOrDigit = (ch: string | undefined): boolean => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);

/** Reads the longest unit that starts exactly at `pos`. */
function unitAt(text: string, pos: number, wordsOnly = false): { alias: Alias; end: number } | null {
  // only the next few characters matter; lower-casing the whole text each time would be slow
  const window = text.slice(pos, pos + MAX_ALIAS + 1);
  if (window === "") return null;
  const lower = window.toLowerCase();
  for (const a of BY_FIRST.get(lower[0]) ?? []) {
    if (wordsOnly && !a.word) continue;
    const piece = a.caseSensitive ? window.slice(0, a.text.length) : lower.slice(0, a.text.length);
    if (piece !== a.text) continue;
    const end = pos + a.text.length;
    const lastIsWordChar = isLetterOrDigit(a.text[a.text.length - 1]);
    if (lastIsWordChar && isLetterOrDigit(text[end])) continue; // "5 mills" is not "5 m"
    if (a.text.endsWith(".") && isLetterOrDigit(text[end])) continue;
    return { alias: a, end };
  }
  return null;
}

/**
 * Finds a unit by any of its names or symbols: `findUnit("km")`, `findUnit("miles per hour")`, `findUnit("°F")`.
 * Currencies can also be found by their ISO code (`"USD"`).
 */
export function findUnit(name: string): Unit | undefined {
  const trimmed = name.trim();
  if (CURRENCY_UNITS.has(trimmed.toUpperCase())) return CURRENCY_UNITS.get(trimmed.toUpperCase());
  const exact = ALIASES.find((a) => a.caseSensitive && a.text === trimmed);
  if (exact) return exact.unit;
  const lower = trimmed.toLowerCase();
  const loose = ALIASES.find((a) => !a.caseSensitive && a.text === lower);
  if (loose) return loose.unit;
  const byName = ALIASES.find((a) => a.unit.name.toLowerCase() === lower || a.unit.symbol === trimmed);
  if (byName) return byName.unit;
  const compound = trimmed.match(/^(.+?)\s*(?:\/|\sper\s)\s*(.+)$/i);
  if (compound) {
    const a = findUnit(compound[1]);
    const b = findUnit(compound[2]);
    if (a && b) return perUnit(a, b);
  }
  return undefined;
}

function perUnit(a: Unit, b: Unit): Unit {
  return Object.freeze({
    name: `${a.name} per ${b.name}`,
    symbol: `${a.symbol}/${b.symbol}`,
    dimension: `${a.dimension} per ${b.dimension}`,
    factor: a.factor / b.factor,
  });
}

/**
 * Converts a value between two units of the same dimension.
 *
 * ```ts
 * convert(100, "°C", "°F"); // 212
 * convert(5, "km", "mi");   // 3.1068...
 * ```
 *
 * @throws If a unit is unknown, the dimensions differ, or the units are currencies.
 */
export function convert(value: number, from: string | Unit, to: string | Unit): number {
  const a = typeof from === "string" ? findUnit(from) : from;
  const b = typeof to === "string" ? findUnit(to) : to;
  if (!a) throw new Error(`Unknown unit: ${String(from)}`);
  if (!b) throw new Error(`Unknown unit: ${String(to)}`);
  if (a.dimension !== b.dimension) throw new Error(`Cannot convert ${a.dimension} to ${b.dimension}`);
  if (Number.isNaN(a.factor) || Number.isNaN(b.factor)) throw new Error("Currencies have no fixed rate");
  const base = value * a.factor + (a.offset ?? 0);
  return (base - (b.offset ?? 0)) / b.factor;
}

// ------------------------------------------------------------------ extraction

interface Found {
  start: number;
  end: number;
  value: number;
  unit: Unit | null;
  numEnd: number;
  numStart: number;
  weak: boolean;
  /** The unit came before the number ("$5"). */
  prefix: boolean;
}

const RE_PER = /^\s*(?:\/|per\s+|an?\s+)/i;
const RE_CURRENCY_SCALE = /^\s?(m|mn|mm|bn|b|k|million|billion|thousand|trillion|tn)(?![\p{L}\p{N}])/iu;

/** "1990s", "the 80s", "'90s": decades, not seconds. */
function isDecade(text: string, n: NumberSpan): boolean {
  const v = n.value;
  if (!Number.isInteger(v) || v % 10 !== 0) return false;
  if (v >= 1000 && v <= 2990) return true;
  return v >= 10 && v <= 90 && /(?:\bthe|['’])\s*$/i.test(text.slice(Math.max(0, n.start - 8), n.start));
}

function attachUnit(text: string, n: NumberSpan, taken: number): Found {
  const base: Found = { start: n.start, end: n.end, value: n.value, unit: null, numEnd: n.end, numStart: n.start, weak: !!n.weak, prefix: false };

  // currency before the number: "$5", "Rs. 500", "PKR 1,000", "US$ 20"
  if (!n.weak) {
    for (const p of PREFIXES) {
      for (const gap of ["", " "]) {
        const at = n.start - gap.length - p.text.length;
        if (at < taken) continue;
        if (text.slice(at, n.start) !== p.text + gap) continue;
        if (isLetterOrDigit(p.text[0]) && isLetterOrDigit(text[at - 1])) continue;
        const found: Found = { ...base, start: at, unit: p.unit, prefix: true };
        const scale = text.slice(n.end, n.end + 64).match(RE_CURRENCY_SCALE);
        if (scale) {
          const s = scale[1].toLowerCase();
          found.value *= s === "k" || s === "thousand" ? 1e3 : s === "m" || s === "mn" || s === "mm" || s === "million" ? 1e6 : s === "tn" || s === "trillion" ? 1e12 : 1e9;
          found.end += scale[0].length;
          found.numEnd = found.end;
        }
        return withPer(text, found);
      }
    }
  }

  // unit after the number: "5 kg", "5kg", "5-km", "25 °C", "20 USD"
  const gaps = ["", " ", "-", "  "];
  // "half an hour", "three quarters of an hour", "a quarter of a mile"
  const ofA = n.value > 0 && n.value < 1 ? text.slice(n.end, n.end + 64).match(/^(?:\s+of)?\s+an?\s+/i) : null;
  if (ofA) gaps.push(ofA[0]);
  for (const gap of gaps) {
    const pos = n.end + gap.length;
    if (text.slice(n.end, pos) !== gap) continue;
    if (gap === "-" && !isLetterOrDigit(text[pos])) continue;
    const hit = unitAt(text, pos, n.weak);
    if (!hit) continue;
    const a = hit.alias;
    if (a.spacedOnly && gap === "") continue;
    if (a.unit.symbol === "s" && !a.word && gap === "" && isDecade(text, n)) continue; // "1990s"
    if (n.weak && !a.word) continue;
    if (a.unit.symbol === "°" && /^\s*[CF]\b/.test(text.slice(hit.end, hit.end + 8))) continue;
    return withPer(text, { ...base, end: hit.end, unit: a.unit });
  }
  return base;
}

/** "km per hour", "$5 a day", "$20/hour". */
function withPer(text: string, f: Found): Found {
  if (!f.unit) return f;
  const rest = text.slice(f.end, f.end + 64);
  const per = rest.match(RE_PER);
  if (!per) return f;
  const pos = f.end + per[0].length;
  const article = /^\s*an?\s+$/i.test(per[0]);
  const hit = unitAt(text, pos, article);
  if (!hit || hit.alias.currency) return f;
  if (article && hit.alias.unit.dimension !== "time" && f.unit.dimension !== "currency") {
    // "60 miles an hour" yes, "5 kg a bag" no
    if (!(f.unit.dimension === "length" && hit.alias.unit.dimension === "time")) return f;
  }
  return { ...f, end: hit.end, unit: perUnit(f.unit, hit.alias.unit) };
}

const RE_RANGE_GAP = /^\s*(?:-|–|—|to|through|thru)\s*$/i;
const RE_AND_GAP = /^\s*and\s*$/i;
const RE_BETWEEN = /\b(?:between|from)\s*$/i;
const RE_PM_GAP = /^\s*(?:±|\+\/-|\+-|plus or minus)\s*$/i;

function sameUnit(a: Unit | null, b: Unit | null): boolean {
  return !!a && !!b && a.name === b.name && a.dimension === b.dimension;
}

/**
 * Finds every quantity written in `text`.
 *
 * ```ts
 * parse("Run 5 km at 12 km/h, then drink 500ml of water.");
 * // [{ text: "5 km", value: 5, unit: { name: "kilometre", ... } }, { text: "12 km/h", ... }, { text: "500ml", ... }]
 * ```
 */
export function parse(text: string, options: ParseOptions = {}): Quantity[] {
  if (typeof text !== "string") throw new TypeError("parse() expects a string");
  const numbers = findNumbers(text);
  const found: Found[] = [];
  let taken = 0;
  for (const n of numbers) {
    if (n.start < taken) continue;
    const f = attachUnit(text, n, taken);
    found.push(f);
    taken = f.end;
  }

  const out: Quantity[] = [];
  for (let i = 0; i < found.length; i++) {
    const a = found[i];
    const b = found[i + 1];
    if (b) {
      const gap = text.slice(a.end, b.start);
      const between = RE_BETWEEN.test(text.slice(Math.max(0, a.start - 16), a.start));
      // "10-20 kg", "$5 - $10", "between 5 and 10 km", "5 kg to 10 kg"
      if ((RE_RANGE_GAP.test(gap) || (between && RE_AND_GAP.test(gap))) && b.unit && !a.weak && !b.weak &&
          (a.unit === null || sameUnit(a.unit, b.unit)) && b.value >= a.value) {
        out.push({
          text: text.slice(a.start, b.end), index: a.start, end: b.end, value: a.value, unit: b.unit,
          range: { from: a.value, to: b.value },
        });
        i++;
        continue;
      }
      // "5 ± 0.2 kg", "5 kg +/- 0.2 kg"
      if (RE_PM_GAP.test(gap) && b.unit && !a.weak && (a.unit === null || sameUnit(a.unit, b.unit))) {
        out.push({
          text: text.slice(a.start, b.end), index: a.start, end: b.end, value: a.value, unit: b.unit,
          uncertainty: Math.abs(b.value),
        });
        i++;
        continue;
      }
    }
    if (a.unit) {
      out.push({ text: text.slice(a.start, a.end), index: a.start, end: a.end, value: a.value, unit: a.unit });
    } else if (options.includeNumbers && !a.weak) {
      out.push({ text: text.slice(a.start, a.end), index: a.start, end: a.end, value: a.value, unit: DIMENSIONLESS });
    }
  }
  return out;
}

/** The first quantity in `text`, or `undefined`. */
export function parseOne(text: string, options: ParseOptions = {}): Quantity | undefined {
  return parse(text, options)[0];
}

/** Every unit quantext knows, one entry per unit. */
export function listUnits(): Unit[] {
  const seen = new Set<Unit>();
  for (const a of ALIASES) seen.add(a.unit);
  return [...seen];
}
