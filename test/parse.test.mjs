import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { parse, parseOne, convert, findUnit, listUnits, DIMENSIONLESS } from "../dist/esm/index.js";

const short = (text, opts) => parse(text, opts).map((q) => [q.text, q.value, q.unit.symbol]);
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps * Math.max(1, Math.abs(b)), `${a} != ${b}`);

const SINGLE = [
  // [text, matched text, value, unit symbol, dimension]
  ["5 km", "5 km", 5, "km", "length"],
  ["5km", "5km", 5, "km", "length"],
  ["5 kilometres", "5 kilometres", 5, "km", "length"],
  ["one kilometer", "one kilometer", 1, "km", "length"],
  ["a 5-km run", "5-km", 5, "km", "length"],
  ["3.5 m", "3.5 m", 3.5, "m", "length"],
  ["6 ft", "6 ft", 6, "ft", "length"],
  ["6 feet", "6 feet", 6, "ft", "length"],
  ["12 inches", "12 inches", 12, "in", "length"],
  ["5 in. long", "5 in.", 5, "in", "length"],
  ["26.2 miles", "26.2 miles", 26.2, "mi", "length"],
  ["70 kg", "70 kg", 70, "kg", "mass"],
  ["150 lbs", "150 lbs", 150, "lb", "mass"],
  ["200g", "200g", 200, "g", "mass"],
  ["8 oz", "8 oz", 8, "oz", "mass"],
  ["2 tonnes", "2 tonnes", 2, "t", "mass"],
  ["500ml", "500ml", 500, "mL", "volume"],
  ["2 L", "2 L", 2, "L", "volume"],
  ["3 gallons", "3 gallons", 3, "gal", "volume"],
  ["2 tbsp", "2 tbsp", 2, "tbsp", "volume"],
  ["3/4 cup", "3/4 cup", 0.75, "cup", "volume"],
  ["1 1/2 tsp", "1 1/2 tsp", 1.5, "tsp", "volume"],
  ["1½ cups", "1½ cups", 1.5, "cup", "volume"],
  ["½ cup", "½ cup", 0.5, "cup", "volume"],
  ["1,200 sq ft", "1,200 sq ft", 1200, "ft²", "area"],
  ["50 m²", "50 m²", 50, "m²", "area"],
  ["10 acres", "10 acres", 10, "ac", "area"],
  ["25°C", "25°C", 25, "°C", "temperature"],
  ["-5 °F", "-5 °F", -5, "°F", "temperature"],
  ["30 degrees Celsius", "30 degrees Celsius", 30, "°C", "temperature"],
  ["300 K", "300 K", 300, "K", "temperature"],
  ["90 degrees", "90 degrees", 90, "°", "angle"],
  ["120 km/h", "120 km/h", 120, "km/h", "speed"],
  ["60 mph", "60 mph", 60, "mph", "speed"],
  ["3 meters per second", "3 meters per second", 3, "m/s", "speed"],
  ["16 GB", "16 GB", 16, "GB", "data"],
  ["2.5GB", "2.5GB", 2.5, "GB", "data"],
  ["500mb", "500mb", 500, "MB", "data"],
  ["100 Mbps", "100 Mbps", 100, "Mbit/s", "data rate"],
  ["3.2 GHz", "3.2 GHz", 3.2, "GHz", "frequency"],
  ["1500 W", "1500 W", 1500, "W", "power"],
  ["200 hp", "200 hp", 200, "hp", "power"],
  ["2000 kcal", "2000 kcal", 2000, "kcal", "energy"],
  ["12 kWh", "12 kWh", 12, "kWh", "energy"],
  ["32 psi", "32 psi", 32, "psi", "pressure"],
  ["230 V", "230 V", 230, "V", "voltage"],
  ["5000 mAh", "5000 mAh", 5000, "mAh", "charge"],
  ["10%", "10%", 10, "%", "ratio"],
  ["ninety-nine percent", "ninety-nine percent", 99, "%", "ratio"],
  ["90 minutes", "90 minutes", 90, "min", "time"],
  ["2 hrs", "2 hrs", 2, "h", "time"],
  ["30s", "30s", 30, "s", "time"],
  ["an hour", "an hour", 1, "h", "time"],
  ["two and a half hours", "two and a half hours", 2.5, "h", "time"],
  ["a couple of minutes", "a couple of minutes", 2, "min", "time"],
  ["a few days", "a few days", 3, "d", "time"],
  ["twenty-one days", "twenty-one days", 21, "d", "time"],
  ["three quarters of an hour", "three quarters of an hour", 0.75, "h", "time"],
  ["half an hour", "half an hour", 0.5, "h", "time"],
  ["half a mile", "half a mile", 0.5, "mi", "length"],
  ["a quarter of a cup", "a quarter of a cup", 0.25, "cup", "volume"],
  ["1.5×10^3 m", "1.5×10^3 m", 1500, "m", "length"],
  ["2.5 x 10⁻³ kg", "2.5 x 10⁻³ kg", 0.0025, "kg", "mass"],
  ["1e-3 s", "1e-3 s", 0.001, "s", "time"],
  ["1.5 million km", "1.5 million km", 1.5e6, "km", "length"],
  ["2 dozen eggs", "2 dozen", 24, null, null],
];

for (const [text, matched, value, symbol, dimension] of SINGLE) {
  test(`finds ${JSON.stringify(text)}`, () => {
    const found = parse(text, { includeNumbers: symbol === null });
    assert.equal(found.length, 1, JSON.stringify(found));
    const q = found[0];
    assert.equal(q.text, matched);
    close(q.value, value);
    if (symbol !== null) {
      assert.equal(q.unit.symbol, symbol);
      assert.equal(q.unit.dimension, dimension);
    } else {
      assert.equal(q.unit, DIMENSIONLESS);
    }
  });
}

const MONEY = [
  ["$20", 20, "USD"],
  ["$1,299.99", 1299.99, "USD"],
  ["US$ 50", 50, "USD"],
  ["€10.50", 10.5, "EUR"],
  ["10€", 10, "EUR"],
  ["£3", 3, "GBP"],
  ["Rs. 5,000", 5000, "PKR"],
  ["PKR 1,500", 1500, "PKR"],
  ["500 rupees", 500, "PKR"],
  ["₹999", 999, "INR"],
  ["20 USD", 20, "USD"],
  ["one hundred and twenty five dollars", 125, "USD"],
  ["$5m", 5e6, "USD"],
  ["$2.5bn", 2.5e9, "USD"],
  ["$50k", 50000, "USD"],
  ["$3 million", 3e6, "USD"],
  ["¥1000", 1000, "JPY"],
];

for (const [text, value, code] of MONEY) {
  test(`finds money ${JSON.stringify(text)}`, () => {
    const q = parseOne(text);
    assert.ok(q, "nothing found");
    assert.equal(q.text, text);
    close(q.value, value);
    assert.equal(q.unit.dimension, "currency");
    assert.equal(q.unit.code, code);
  });
}

test("finds several quantities with positions", () => {
  const text = "Run 5 km at 12 km/h, then drink 500ml of water. Costs $20.";
  const found = parse(text);
  assert.deepEqual(found.map((q) => q.text), ["5 km", "12 km/h", "500ml", "$20"]);
  for (const q of found) assert.equal(text.slice(q.index, q.end), q.text);
});

test("ranges", () => {
  const cases = [
    ["10-20 kg", 10, 20, "kg"],
    ["10 - 20kg", 10, 20, "kg"],
    ["5 to 10 km", 5, 10, "km"],
    ["between 5 and 10 km", 5, 10, "km"],
    ["from 3 to 4 hours", 3, 4, "h"],
    ["5 kg to 10 kg", 5, 10, "kg"],
    ["$5 - $10", 5, 10, "$"],
    ["20–25°C", 20, 25, "°C"],
  ];
  for (const [text, from, to, symbol] of cases) {
    const q = parseOne(text);
    assert.ok(q, text);
    assert.deepEqual(q.range, { from, to }, text);
    assert.equal(q.value, from);
    assert.equal(q.unit.symbol, symbol, text);
  }
  // different units are not a range
  assert.deepEqual(short("5 kg - 10 km"), [["5 kg", 5, "kg"], ["10 km", 10, "km"]]);
  // a backwards "range" is a subtraction or list, not a range
  assert.equal(parseOne("10 - 5 kg").range, undefined);
});

test("uncertainty", () => {
  for (const text of ["5 ± 0.2 kg", "5 +/- 0.2 kg", "5 kg ± 0.2 kg"]) {
    const q = parseOne(text);
    assert.equal(q.text, text);
    assert.equal(q.value, 5);
    assert.equal(q.uncertainty, 0.2);
    assert.equal(q.unit.symbol, "kg");
  }
});

test("compound units", () => {
  assert.deepEqual(short("60 miles an hour"), [["60 miles an hour", 60, "mi/h"]]);
  assert.deepEqual(short("$5 a day"), [["$5 a day", 5, "$/d"]]);
  assert.deepEqual(short("$20/hour"), [["$20/hour", 20, "$/h"]]);
  assert.deepEqual(short("3 g per kg"), [["3 g per kg", 3, "g/kg"]]);
  const q = parseOne("$20/hour");
  assert.equal(q.unit.name, "US dollar per hour");
  assert.equal(q.unit.dimension, "currency per time");
  // "5 kg a bag" is not a compound
  assert.deepEqual(short("5 kg a bag"), [["5 kg", 5, "kg"]]);
});

test("numbers without units are skipped unless asked for", () => {
  assert.deepEqual(parse("I have 3 apples and 1,000 friends"), []);
  assert.deepEqual(short("I have 3 apples and 1,000 friends", { includeNumbers: true }), [["3", 3, ""], ["1,000", 1000, ""]]);
  assert.deepEqual(short("5K fans, 2.5M views, 3bn users", { includeNumbers: true }), [["5K", 5000, ""], ["2.5M", 2.5e6, ""], ["3bn", 3e9, ""]]);
  assert.deepEqual(short("negative -4 and .5", { includeNumbers: true }), [["-4", -4, ""], [".5", 0.5, ""]]);
});

test("no false positives", () => {
  const texts = [
    "the 1990s were great",
    "back in the 80s",
    "music of the '90s",
    "a hundred reasons",
    "thousands of km",
    "version 1.2.3",
    "born on 12/25/2027",
    "5 in the box",
    "5 mills",
    "a man in a hat",
    "I am at home",
    "she has a dog",
    "call me at 5",
    "Section 3 of the act",
    "",
  ];
  for (const t of texts) assert.deepEqual(parse(t), [], t);
});

test("numbers inside words are not numbers", () => {
  assert.deepEqual(parse("covid19 kg"), []);
  assert.deepEqual(parse("A4 paper"), []);
  assert.deepEqual(short("model X5 weighs 2 kg"), [["2 kg", 2, "kg"]]);
});

test("convert", () => {
  close(convert(100, "°C", "°F"), 212);
  close(convert(32, "°F", "°C"), 0);
  close(convert(0, "°C", "K"), 273.15);
  close(convert(5, "km", "mi"), 3.10685596118667);
  close(convert(1, "mile", "feet"), 5280);
  close(convert(1, "kg", "lb"), 2.2046226218487757);
  close(convert(1, "GiB", "MB"), 1073.741824);
  close(convert(100, "km/h", "m/s"), 27.777777777777778);
  close(convert(1, "gallon", "L"), 3.785411784);
  close(convert(1, "hour", "seconds"), 3600);
  const q = parseOne("It was 77°F");
  close(convert(q.value, q.unit, "°C"), 25);
  assert.throws(() => convert(1, "kg", "km"), /Cannot convert mass to length/);
  assert.throws(() => convert(1, "USD", "EUR"), /no fixed rate/);
  assert.throws(() => convert(1, "furlong", "m"), /Unknown unit/);
});

test("findUnit", () => {
  assert.equal(findUnit("km").name, "kilometre");
  assert.equal(findUnit("Kilometers").symbol, "km");
  assert.equal(findUnit("miles per hour").symbol, "mph");
  assert.equal(findUnit("USD").code, "USD");
  assert.equal(findUnit("pkr").code, "PKR");
  assert.equal(findUnit("kilometre").symbol, "km");
  assert.equal(findUnit("kg/m³").dimension, "mass per volume");
  assert.equal(findUnit("M"), undefined);
  assert.equal(findUnit("nope"), undefined);
});

test("units are frozen and listed", () => {
  const units = listUnits();
  assert.ok(units.length > 80);
  assert.ok(Object.isFrozen(units[0]));
  assert.throws(() => {
    "use strict";
    units[0].factor = 2;
  });
});

test("rejects non-strings", () => {
  assert.throws(() => parse(42), TypeError);
});

test("random text never crashes and positions are right", () => {
  const words = ["5", "kg", "km/h", "-", "to", "$", "10", "1/2", "½", "a", "few", "hours", "and", "between",
    "±", "0.2", "°C", "x", "10^3", "per", "an", "hour", "1,000", "million", "Rs.", "s", "1990", "in", ",", "."];
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 3000; i++) {
    const n = 1 + rnd(12);
    const text = Array.from({ length: n }, () => words[rnd(words.length)]).join(rnd(2) ? " " : "");
    for (const q of parse(text, { includeNumbers: true })) {
      assert.equal(text.slice(q.index, q.end), q.text, text);
      assert.ok(Number.isFinite(q.value), text);
      if (q.range) assert.ok(q.range.to >= q.range.from, text);
    }
  }
});

test("CommonJS build works", () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/index.js");
  assert.equal(cjs.parseOne("5 kg").unit.symbol, "kg");
});

test("large input stays fast", () => {
  const text = "Run 5 km at 12 km/h, then drink 500ml of water and pay $20 for a couple of hours. ".repeat(1500);
  const start = Date.now();
  assert.equal(parse(text).length, 7500);
  assert.ok(Date.now() - start < 3000);
  const odd = "a a a a and and one and a half and ".repeat(1000);
  const s2 = Date.now();
  parse(odd);
  assert.ok(Date.now() - s2 < 3000);
});
