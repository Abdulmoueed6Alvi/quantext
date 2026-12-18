/** A number found in text. */
export interface NumberSpan {
  start: number;
  end: number;
  value: number;
  /** "a" or "an": only counts as 1 when a unit word follows ("an hour"). */
  weak?: boolean;
}

const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = {
  thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12,
};
const FRACTION_WORDS: Record<string, number> = { half: 0.5, halves: 0.5, quarter: 0.25, quarters: 0.25, third: 1 / 3, thirds: 1 / 3 };

const VULGAR: Record<string, number> = {
  "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅕": 1 / 5, "⅖": 2 / 5, "⅗": 3 / 5,
  "⅘": 4 / 5, "⅙": 1 / 6, "⅚": 5 / 6, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8,
};
const VULGAR_CLASS = "[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]";

const SUPERSCRIPT: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-",
};

const DECIMAL = String.raw`(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|\.\d+`;
const SIGN = String.raw`(?:(?<![\w.,\d])[-−+])?`;

const RE_SCI = new RegExp(
  String.raw`${SIGN}(?<![\w.])(${DECIMAL})\s*[×x*]\s*10(?:\^([-−]?\d+)|([⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))`,
  "gu",
);
const RE_E = new RegExp(String.raw`${SIGN}(?<![\w.])((?:\d+(?:\.\d+)?|\.\d+)[eE][-+]?\d+)(?![\w.])`, "gu");
const RE_MIXED = new RegExp(
  String.raw`(?<![\w.,/])(\d+)(?:\s+|-)(\d+)\/(\d+)(?![\w/.]|\.\d)|(?<![\w.,/])(\d+)\s*(${VULGAR_CLASS})`,
  "gu",
);
const RE_FRACTION = new RegExp(String.raw`(?<![\w.,/-])(\d+)\/(\d+)(?![\w/]|\.\d)|(${VULGAR_CLASS})`, "gu");
const RE_DECIMAL = new RegExp(String.raw`${SIGN}(?<![\w.])(${DECIMAL})`, "gu");
const RE_SCALE_AFTER = /^(\s+|-)(hundred|thousand|million|billion|trillion|dozen)s?\b/i;
const RE_SHORT_SCALE_AFTER = /^(k|K|M|mn|bn|B|Bn|MM)(?![\p{L}\p{N}])/u;

const WORD_VOCAB = [
  ...Object.keys(ONES), ...Object.keys(TENS), ...Object.keys(SCALES), "hundred", "dozen",
  ...Object.keys(FRACTION_WORDS), "a", "an", "and", "couple", "few",
];
/** Longest run of number words read as one number; longer runs are read in pieces. */
const MAX_RUN = 10;
const RE_WORD = new RegExp(String.raw`\b(?:${WORD_VOCAB.join("|")})\b`, "giu");

function parseDecimal(s: string): number {
  return Number(s.replace(/,/g, ""));
}

function signOf(match: string): number {
  return /^[-−]/.test(match) ? -1 : 1;
}

/** Turns a run of number words into a value, or null if the run is not a number. */
export function wordsToNumber(words: string[]): number | null {
  const w = words.map((x) => x.toLowerCase());
  if (w.length === 0) return null;
  const joined = w.join(" ");

  const special: Record<string, number> = {
    "a couple": 2, "a couple of": 2, couple: 2, "a few": 3, few: 3,
    half: 0.5, "a half": 0.5, "one half": 0.5, "a quarter": 0.25, "one quarter": 0.25,
    "a third": 1 / 3, "one third": 1 / 3, "half a dozen": 6, "a dozen": 12,
    "a hundred": 100, "a thousand": 1000, "a million": 1e6, "a billion": 1e9,
  };
  if (joined in special) return special[joined];

  // "two and a half", "one and a quarter"
  const andFrac = joined.match(/^(.+?) and (?:a|one) (half|quarter|third)$/);
  if (andFrac) {
    const whole = wordsToNumber(andFrac[1].split(" "));
    return whole === null ? null : whole + FRACTION_WORDS[andFrac[2]];
  }
  // "three quarters", "two thirds"
  const fracOf = joined.match(/^(\S+) (quarters|thirds|halves)$/);
  if (fracOf && fracOf[1] in ONES) return ONES[fracOf[1]] * FRACTION_WORDS[fracOf[2]];

  let total = 0;
  let current = 0;
  let seen = false;
  let i = 0;
  if (w[0] === "a" || w[0] === "an") {
    if (w.length < 2 || !(w[1] in SCALES || w[1] === "hundred" || w[1] === "dozen")) return null;
    current = 1;
    seen = true;
    i = 1;
  }
  for (; i < w.length; i++) {
    const word = w[i];
    if (word === "and") {
      if (!seen || i === w.length - 1) return null;
      continue;
    }
    if (word in ONES) {
      if (current % 100 !== 0 && current % 10 === 0 && current % 100 >= 20 && ONES[word] < 10) current += ONES[word];
      else if (current % 100 === 0) current += ONES[word];
      else return null; // "five six"
      seen = true;
    } else if (word in TENS) {
      if (current % 100 !== 0) return null;
      current += TENS[word];
      seen = true;
    } else if (word === "hundred") {
      if (!seen) return null; // a lone "hundred" is not a number
      current = (current || 1) * 100;
      seen = true;
    } else if (word === "dozen") {
      if (!seen) return null;
      current = (current || 1) * 12;
      seen = true;
    } else if (word in SCALES) {
      if (!seen) return null;
      total += (current || 1) * SCALES[word];
      current = 0;
      seen = true;
    } else {
      return null;
    }
  }
  return seen ? total + current : null;
}

/** Finds every number in the text: digits, fractions, scientific notation and English number words. */
export function findNumbers(text: string): NumberSpan[] {
  const found: NumberSpan[] = [];

  for (const m of text.matchAll(RE_SCI)) {
    const exp = m[2] !== undefined
      ? Number(m[2].replace("−", "-"))
      : Number([...m[3]].map((c) => SUPERSCRIPT[c]).join(""));
    found.push({ start: m.index!, end: m.index! + m[0].length, value: signOf(m[0]) * parseDecimal(m[1]) * 10 ** exp });
  }
  for (const m of text.matchAll(RE_E)) {
    found.push({ start: m.index!, end: m.index! + m[0].length, value: signOf(m[0]) * Number(m[1]) });
  }
  for (const m of text.matchAll(RE_MIXED)) {
    let value: number;
    if (m[1] !== undefined) {
      const den = Number(m[3]);
      if (den === 0 || Number(m[2]) >= den) continue;
      value = Number(m[1]) + Number(m[2]) / den;
    } else {
      value = Number(m[4]) + VULGAR[m[5]];
    }
    found.push({ start: m.index!, end: m.index! + m[0].length, value });
  }
  for (const m of text.matchAll(RE_FRACTION)) {
    let value: number;
    if (m[3] !== undefined) value = VULGAR[m[3]];
    else {
      const num = Number(m[1]);
      const den = Number(m[2]);
      if (den === 0 || den > 100 || num >= den * 10) continue; // "12/2027" is a date
      value = num / den;
    }
    found.push({ start: m.index!, end: m.index! + m[0].length, value });
  }
  for (const m of text.matchAll(RE_DECIMAL)) {
    found.push({ start: m.index!, end: m.index! + m[0].length, value: signOf(m[0]) * parseDecimal(m[1]) });
  }

  // runs of number words: "two hundred and fifty", "a couple of", "three and a half"
  const words = [...text.matchAll(RE_WORD)];
  const lowerWords = words.map((x) => x[0].toLowerCase());
  // a number never starts with "and", and never ends with "and", "a" or "an"
  const canStart = (k: number) => lowerWords[k] !== "and";
  const canEnd = (k: number) => lowerWords[k] !== "and" && lowerWords[k] !== "a" && lowerWords[k] !== "an";
  let i = 0;
  while (i < words.length) {
    let j = i;
    while (j + 1 < words.length && j - i < MAX_RUN - 1 && /^[\s-]+$/.test(text.slice(words[j].index! + words[j][0].length, words[j + 1].index!))) j++;
    // try the longest run first, then shorter ones
    let matched = false;
    for (let end = j; end >= i && !matched; end--) {
      if (!canEnd(end)) continue;
      for (let start = i; start <= end && !matched; start++) {
        if (!canStart(start)) continue;
        const run = words.slice(start, end + 1);
        let list = run.map((x) => x[0]);
        // "a couple of" keeps its "of"
        const afterAt = run[run.length - 1].index! + run[run.length - 1][0].length;
        const after = text.slice(afterAt, afterAt + 16);
        let extraEnd = 0;
        if (/^(a\s+)?couple$/i.test(list.join(" ")) && /^\s+of\b/i.test(after)) {
          const ofm = after.match(/^\s+of/i)!;
          extraEnd = ofm[0].length;
          list = [...list, "of"];
        }
        const value = wordsToNumber(list);
        if (value === null) continue;
        const s = run[0].index!;
        const e = run[run.length - 1].index! + run[run.length - 1][0].length + extraEnd;
        found.push({ start: s, end: e, value });
        matched = true;
        i = end + 1;
      }
    }
    if (!matched) {
      const lone = words[i][0].toLowerCase();
      if (lone === "a" || lone === "an") {
        found.push({ start: words[i].index!, end: words[i].index! + lone.length, value: 1, weak: true });
      }
      i++;
    }
  }

  // where spans overlap, keep the longest
  const chosen: NumberSpan[] = [];
  for (const n of [...found].sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start))) {
    const last = chosen[chosen.length - 1];
    if (!last || n.start >= last.end) {
      chosen.push(n);
    } else if (n.end - n.start > last.end - last.start) {
      const before = chosen[chosen.length - 2];
      if (!before || n.start >= before.end) chosen[chosen.length - 1] = n;
    }
  }

  // "1.5 million", "2 dozen", "5k", "3bn"
  for (let k = 0; k < chosen.length; k++) {
    const n = chosen[k];
    if (n.weak) continue;
    const rest = text.slice(n.end, n.end + 64);
    const scale = rest.match(RE_SCALE_AFTER);
    if (scale) {
      const next = chosen[k + 1];
      if (!next || next.start >= n.end + scale[0].length) {
        const word = scale[2].toLowerCase();
        n.value *= word === "hundred" ? 100 : word === "dozen" ? 12 : SCALES[word];
        n.end += scale[0].length;
        continue;
      }
    }
    const short = rest.match(RE_SHORT_SCALE_AFTER);
    if (short) {
      const s = short[1];
      n.value *= s === "k" || s === "K" ? 1e3 : s === "M" || s === "mn" || s === "MM" ? 1e6 : 1e9;
      n.end += s.length;
    }
  }
  return chosen;
}
