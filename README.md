# quantext

Find **quantities and units** in plain text, with their positions.

```js
import { parse } from "quantext";

parse("Run 5 km at 12 km/h, then drink 500ml of water. Entry is $20.");
// [
//   { text: "5 km",    index: 4,  end: 8,  value: 5,   unit: { name: "kilometre", symbol: "km", dimension: "length", ... } },
//   { text: "12 km/h", index: 12, end: 19, value: 12,  unit: { name: "kilometre per hour", symbol: "km/h", dimension: "speed", ... } },
//   { text: "500ml",   index: 32, end: 37, value: 500, unit: { name: "millilitre", symbol: "mL", dimension: "volume", ... } },
//   { text: "$20",     index: 58, end: 61, value: 20,  unit: { name: "US dollar", symbol: "$", dimension: "currency", code: "USD", ... } },
// ]
```

Python has had [quantulum3](https://pypi.org/project/quantulum3/) for this for years. JavaScript had no direct
equivalent: only recipe-ingredient parsers, unit converters that need a clean `"5 km"` string, or packages that find a
unit but not the number. **quantext** reads free text the way a person does:

- Numbers in any form: `1,200.50`, `.5`, `-4`, `1/2`, `1 1/2`, `1½`, `1.5×10^3`, `2.5 x 10⁻³`, `1e-3`, `1.5 million`, `5k`, `2 dozen`.
- Numbers in words: `twenty-one`, `one hundred and twenty five`, `two and a half`, `a couple of`, `a few`, `three quarters of an hour`, `an hour`.
- 120+ units in 25 dimensions, with their plurals, spellings and symbols (`metre`/`meter`/`m`, `°C`/`degrees Celsius`).
- Money: `$20`, `€10.50`, `10€`, `£3`, `Rs. 5,000`, `PKR 1,500`, `₹999`, `20 USD`, `500 rupees`, `$5m`, `$2.5bn`, `$50k`.
- Compound units: `km/h`, `3 meters per second`, `60 miles an hour`, `$20/hour`, `$5 a day`, `3 g per kg`.
- Ranges and uncertainty: `10-20 kg`, `between 5 and 10 km`, `$5 - $10`, `20–25°C`, `5 ± 0.2 kg`.
- Unit conversion between any two units of the same dimension.
- Careful about false hits: `the 1990s`, `5 in the box`, `version 1.2.3`, `12/25/2027`, `A4 paper` find nothing.
- No dependencies, ESM and CommonJS, TypeScript types included, about 1 MB of text per second.

## Install

```
npm install quantext
```

## API

### `parse(text, options?) => Quantity[]`

Every quantity in the text, in order.

| Option | Default | Meaning |
| --- | --- | --- |
| `includeNumbers` | `false` | Also return numbers with no unit (`"3 apples"` gives 3, with the unit `DIMENSIONLESS`). |

A `Quantity`:

| Field | Meaning |
| --- | --- |
| `text`, `index`, `end` | What was matched and where: `input.slice(index, end) === text` |
| `value` | The number. For a range, its lower end. |
| `unit` | `{ name, symbol, dimension, factor, offset?, code? }` |
| `range` | `{ from, to }` for ranges such as `10-20 kg` |
| `uncertainty` | For `5 ± 0.2 kg` |

### `parseOne(text, options?) => Quantity | undefined`

The first quantity, or `undefined`.

### `convert(value, from, to) => number`

```js
import { convert, parseOne } from "quantext";

convert(100, "°C", "°F");   // 212
convert(5, "km", "miles");  // 3.106855...
convert(1, "GiB", "MB");    // 1073.741824

const q = parseOne("It was 77°F outside");
convert(q.value, q.unit, "°C"); // 25
```

Units can be given by symbol, name or any spelling `parse` understands, or as a `Unit` object. Throws for unknown
units, different dimensions, and currencies (they have no fixed rate).

### `findUnit(name) => Unit | undefined`

`findUnit("km")`, `findUnit("miles per hour")`, `findUnit("USD")`, `findUnit("kg/m³")`.

### `listUnits() => Unit[]`

Every unit quantext knows.

## Dimensions

length, mass, time, volume, area, temperature, speed, data, data rate, frequency, power, energy, pressure,
voltage, current, charge, resistance, angle, ratio (percent), level (dB), currency, and a few more.
`unit.factor` converts to the dimension's base unit (metre, kilogram, second, litre, square metre, kelvin,
metre per second, byte, bit per second, hertz, watt, joule, pascal, ...).

## Rules worth knowing

- `5K`, `5k`, `2.5M` and `3bn` are read as thousands, millions and billions. Kelvin needs a space: `300 K`.
- `5B` is 5 billion, not 5 bytes; write `bytes`, `KB`, `MB` or `GB` for data. Casual `500mb` is read as megabytes.
- A decade such as `1990s` or `the 80s` is not seconds. `30s` on its own is 30 seconds.
- `in` is only read as inches when written `in.` or `inch`, so `5 in the box` finds nothing.
- `a` and `an` count as 1 only before a unit word: `an hour`, `a mile`.
- English text only. Decimal point is `.` and thousands separator is `,`.

## License

MIT, by Abdul Moueed Alvi.
