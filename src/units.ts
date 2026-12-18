/** A unit of measurement. */
export interface Unit {
  /** Full name, such as "kilometre" or "kilometre per hour". */
  name: string;
  /** Short symbol, such as "km" or "km/h". */
  symbol: string;
  /** What it measures, such as "length", "mass", "speed" or "currency". */
  dimension: string;
  /**
   * Multiply by this to get the dimension's base unit
   * (metre, kilogram, second, litre, square metre, kelvin, metre per second, byte, ...).
   * `NaN` for currencies, which have no fixed rate.
   */
  factor: number;
  /** Added after `factor` for units whose zero is shifted (°C, °F). */
  offset?: number;
  /** ISO 4217 code, for currencies ("USD", "PKR"). */
  code?: string;
}

interface UnitDef extends Unit {
  /** Words and symbols that mean this unit. Plurals of words are added for you. */
  words?: string[];
  /** Case-sensitive symbols, such as "m", "B" or "K". */
  symbols?: string[];
  /** Plural forms that are not just "+s". */
  plurals?: string[];
  /** Only counts with a space after the number ("300 K", not "300K", which reads as 300 thousand). */
  spacedOnly?: boolean;
}

const u = (
  name: string,
  symbol: string,
  dimension: string,
  factor: number,
  words: string[] = [],
  symbols: string[] = [],
  extra: Partial<UnitDef> = {},
): UnitDef => ({ name, symbol, dimension, factor, words, symbols, ...extra });

/** Every unit quantext knows about. */
export const UNIT_DEFS: readonly UnitDef[] = [
  // length (base: metre)
  u("kilometre", "km", "length", 1000, ["kilometre", "kilometer", "kms"], ["km", "KM", "Km"]),
  u("metre", "m", "length", 1, ["metre", "meter", "mtr", "mtrs"], ["m"]),
  u("centimetre", "cm", "length", 0.01, ["centimetre", "centimeter"], ["cm"]),
  u("millimetre", "mm", "length", 0.001, ["millimetre", "millimeter"], ["mm"]),
  u("micrometre", "µm", "length", 1e-6, ["micrometre", "micrometer", "micron"], ["µm", "μm", "um"]),
  u("nanometre", "nm", "length", 1e-9, ["nanometre", "nanometer"], ["nm"]),
  u("mile", "mi", "length", 1609.344, ["mile"], ["mi"]),
  u("nautical mile", "nmi", "length", 1852, ["nautical mile"], ["nmi", "NM"]),
  u("yard", "yd", "length", 0.9144, ["yard"], ["yd", "yds"]),
  u("foot", "ft", "length", 0.3048, ["foot"], ["ft"], { plurals: ["feet"] }),
  u("inch", "in", "length", 0.0254, ["inch"], ["in."], { plurals: ["inches"] }),
  u("light-year", "ly", "length", 9.4607304725808e15, ["light-year", "light year", "lightyear"], ["ly"]),

  // mass (base: kilogram)
  u("tonne", "t", "mass", 1000, ["tonne", "metric ton", "ton"], ["t"]),
  u("kilogram", "kg", "mass", 1, ["kilogram", "kilogramme", "kilo", "kgs"], ["kg", "KG", "Kg"]),
  u("gram", "g", "mass", 0.001, ["gram", "gramme", "gm", "gms", "grams"], ["g", "gr"]),
  u("milligram", "mg", "mass", 1e-6, ["milligram", "milligramme"], ["mg"]),
  u("microgram", "µg", "mass", 1e-9, ["microgram"], ["µg", "μg", "mcg", "ug"]),
  u("pound", "lb", "mass", 0.45359237, ["pound"], ["lb", "lbs", "Lb", "Lbs"]),
  u("ounce", "oz", "mass", 0.028349523125, ["ounce"], ["oz"]),
  u("stone", "st", "mass", 6.35029318, ["stone"], [], { plurals: ["stones"] }),

  // time (base: second)
  u("millisecond", "ms", "time", 0.001, ["millisecond", "msec", "msecs"], ["ms"]),
  u("second", "s", "time", 1, ["second", "sec", "secs"], ["s"]),
  u("minute", "min", "time", 60, ["minute", "min", "mins"], []),
  u("hour", "h", "time", 3600, ["hour", "hr", "hrs"], ["h"]),
  u("day", "d", "time", 86400, ["day"], []),
  u("week", "wk", "time", 604800, ["week", "wk", "wks"], []),
  u("month", "mo", "time", 2629746, ["month"], []),
  u("year", "yr", "time", 31556952, ["year", "yr", "yrs"], []),
  u("decade", "dec", "time", 315569520, ["decade"], []),
  u("century", "c", "time", 3155695200, ["century"], [], { plurals: ["centuries"] }),

  // volume (base: litre)
  u("litre", "L", "volume", 1, ["litre", "liter", "ltr", "ltrs"], ["L", "l"]),
  u("millilitre", "mL", "volume", 0.001, ["millilitre", "milliliter"], ["ml", "mL", "ML"]),
  u("centilitre", "cL", "volume", 0.01, ["centilitre", "centiliter"], ["cl", "cL"]),
  u("decilitre", "dL", "volume", 0.1, ["decilitre", "deciliter"], ["dl", "dL"]),
  u("cubic metre", "m³", "volume", 1000, ["cubic metre", "cubic meter"], ["m³", "m3", "m^3"]),
  u("cubic centimetre", "cm³", "volume", 0.001, ["cubic centimetre", "cubic centimeter"], ["cm³", "cm3", "cm^3", "cc"]),
  u("gallon", "gal", "volume", 3.785411784, ["gallon"], ["gal"]),
  u("quart", "qt", "volume", 0.946352946, ["quart"], ["qt"]),
  u("pint", "pt", "volume", 0.473176473, ["pint"], []),
  u("cup", "cup", "volume", 0.2365882365, ["cup"], []),
  u("fluid ounce", "fl oz", "volume", 0.0295735295625, ["fluid ounce", "fl oz", "fl. oz.", "fl. oz"], []),
  u("tablespoon", "tbsp", "volume", 0.01478676478125, ["tablespoon", "tbsp", "tbsps", "tbs"], ["Tbsp"]),
  u("teaspoon", "tsp", "volume", 0.00492892159375, ["teaspoon", "tsp", "tsps"], []),

  // area (base: square metre)
  u("square kilometre", "km²", "area", 1e6, ["square kilometre", "square kilometer", "sq km", "sq. km"], ["km²", "km2", "km^2"]),
  u("square metre", "m²", "area", 1, ["square metre", "square meter", "sq m", "sq. m", "sqm"], ["m²", "m2", "m^2"]),
  u("square centimetre", "cm²", "area", 1e-4, ["square centimetre", "square centimeter", "sq cm"], ["cm²", "cm2", "cm^2"]),
  u("square foot", "ft²", "area", 0.09290304, ["square foot", "sq ft", "sq. ft.", "sq. ft", "sqft"], ["ft²", "ft2", "ft^2"], { plurals: ["square feet"] }),
  u("square mile", "mi²", "area", 2589988.110336, ["square mile", "sq mi"], ["mi²"]),
  u("acre", "ac", "area", 4046.8564224, ["acre"], []),
  u("hectare", "ha", "area", 10000, ["hectare"], ["ha"]),

  // temperature (base: kelvin)
  u("degree Celsius", "°C", "temperature", 1, ["degree celsius", "degrees celsius", "celsius", "centigrade", "degree c", "degrees c", "deg c"], ["°C", "ºC", "℃", "C°"], { offset: 273.15 }),
  u("degree Fahrenheit", "°F", "temperature", 5 / 9, ["degree fahrenheit", "degrees fahrenheit", "fahrenheit", "degree f", "degrees f", "deg f"], ["°F", "ºF", "℉", "F°"], { offset: 459.67 * (5 / 9) }),
  u("kelvin", "K", "temperature", 1, ["kelvin"], ["K"], { plurals: ["kelvins"], spacedOnly: true }),

  // speed (base: metre per second)
  u("kilometre per hour", "km/h", "speed", 1000 / 3600, ["kilometres per hour", "kilometers per hour", "kilometre per hour", "kilometer per hour", "kph", "kmph"], ["km/h", "km/hr", "kmh", "KPH", "Km/h"]),
  u("mile per hour", "mph", "speed", 0.44704, ["miles per hour", "mile per hour", "mph"], ["MPH", "mi/h"]),
  u("metre per second", "m/s", "speed", 1, ["metres per second", "meters per second", "metre per second", "meter per second"], ["m/s", "mps"]),
  u("knot", "kn", "speed", 1852 / 3600, ["knot"], ["kn", "kt", "kts"]),

  // data (base: byte)
  u("bit", "bit", "data", 0.125, ["bit"], []),
  u("byte", "B", "data", 1, ["byte"], []),
  u("kilobyte", "kB", "data", 1e3, ["kilobyte", "kb"], ["kB", "KB", "Kb"]),
  u("megabyte", "MB", "data", 1e6, ["megabyte", "meg", "megs", "mb"], ["MB", "Mb"]),
  u("gigabyte", "GB", "data", 1e9, ["gigabyte", "gig", "gigs", "gb"], ["GB", "Gb"]),
  u("terabyte", "TB", "data", 1e12, ["terabyte", "tb"], ["TB", "Tb"]),
  u("petabyte", "PB", "data", 1e15, ["petabyte"], ["PB"]),
  u("kibibyte", "KiB", "data", 1024, ["kibibyte"], ["KiB"]),
  u("mebibyte", "MiB", "data", 1024 ** 2, ["mebibyte"], ["MiB"]),
  u("gibibyte", "GiB", "data", 1024 ** 3, ["gibibyte"], ["GiB"]),
  u("tebibyte", "TiB", "data", 1024 ** 4, ["tebibyte"], ["TiB"]),

  // data rate (base: bit per second)
  u("kilobit per second", "kbit/s", "data rate", 1e3, ["kilobits per second"], ["kbps", "Kbps", "kbit/s", "kb/s"]),
  u("megabit per second", "Mbit/s", "data rate", 1e6, ["megabits per second"], ["Mbps", "mbps", "Mbit/s", "Mb/s"]),
  u("gigabit per second", "Gbit/s", "data rate", 1e9, ["gigabits per second"], ["Gbps", "gbps", "Gbit/s", "Gb/s"]),

  // frequency (base: hertz)
  u("hertz", "Hz", "frequency", 1, ["hertz"], ["Hz", "hz"], { plurals: [] }),
  u("kilohertz", "kHz", "frequency", 1e3, ["kilohertz"], ["kHz", "KHz", "khz"], { plurals: [] }),
  u("megahertz", "MHz", "frequency", 1e6, ["megahertz"], ["MHz", "Mhz", "mhz"], { plurals: [] }),
  u("gigahertz", "GHz", "frequency", 1e9, ["gigahertz"], ["GHz", "Ghz", "ghz"], { plurals: [] }),

  // power (base: watt)
  u("watt", "W", "power", 1, ["watt"], ["W"]),
  u("kilowatt", "kW", "power", 1e3, ["kilowatt"], ["kW", "KW"]),
  u("megawatt", "MW", "power", 1e6, ["megawatt"], ["MW"]),
  u("gigawatt", "GW", "power", 1e9, ["gigawatt"], ["GW"]),
  u("horsepower", "hp", "power", 745.69987158227022, ["horsepower", "horse power"], ["hp", "HP", "bhp"], { plurals: [] }),

  // energy (base: joule)
  u("joule", "J", "energy", 1, ["joule"], ["J"]),
  u("kilojoule", "kJ", "energy", 1e3, ["kilojoule"], ["kJ", "KJ"]),
  u("megajoule", "MJ", "energy", 1e6, ["megajoule"], ["MJ"]),
  u("calorie", "cal", "energy", 4.184, ["calorie"], ["cal"], { plurals: ["calories"] }),
  u("kilocalorie", "kcal", "energy", 4184, ["kilocalorie", "kcals"], ["kcal", "Cal"]),
  u("watt-hour", "Wh", "energy", 3600, ["watt-hour", "watt hour"], ["Wh"]),
  u("kilowatt-hour", "kWh", "energy", 3.6e6, ["kilowatt-hour", "kilowatt hour"], ["kWh", "KWh", "kwh"]),
  u("megawatt-hour", "MWh", "energy", 3.6e9, ["megawatt-hour", "megawatt hour"], ["MWh"]),

  // pressure (base: pascal)
  u("pascal", "Pa", "pressure", 1, ["pascal"], ["Pa"]),
  u("kilopascal", "kPa", "pressure", 1e3, ["kilopascal"], ["kPa"]),
  u("megapascal", "MPa", "pressure", 1e6, ["megapascal"], ["MPa"]),
  u("bar", "bar", "pressure", 1e5, ["bar"], [], { plurals: ["bars"] }),
  u("millibar", "mbar", "pressure", 100, ["millibar"], ["mbar"]),
  u("pound per square inch", "psi", "pressure", 6894.757293168, ["pounds per square inch", "pound per square inch"], ["psi", "PSI"]),
  u("atmosphere", "atm", "pressure", 101325, ["atmosphere"], ["atm"]),

  // electricity
  u("volt", "V", "voltage", 1, ["volt"], ["V"]),
  u("kilovolt", "kV", "voltage", 1e3, ["kilovolt"], ["kV", "KV"]),
  u("millivolt", "mV", "voltage", 1e-3, ["millivolt"], ["mV"]),
  u("ampere", "A", "current", 1, ["ampere", "amp", "amps"], ["A"]),
  u("milliampere", "mA", "current", 1e-3, ["milliampere", "milliamp", "milliamps"], ["mA"]),
  u("milliampere-hour", "mAh", "charge", 3.6, ["milliampere-hour", "milliamp hour", "milliamp hours"], ["mAh", "mah"]),
  u("ohm", "Ω", "resistance", 1, ["ohm"], ["Ω", "ohms"]),

  // angle (base: degree)
  u("degree", "°", "angle", 1, ["degree", "deg"], ["°", "º"]),
  u("radian", "rad", "angle", 180 / Math.PI, ["radian"], ["rad"]),

  // ratio
  u("percent", "%", "ratio", 0.01, ["percent", "per cent", "pct"], ["%"], { plurals: [] }),
  u("per mille", "‰", "ratio", 0.001, ["per mille", "per mil"], ["‰"], { plurals: [] }),

  // other
  u("calorie per day", "kcal/day", "energy rate", 4184 / 86400, ["calories per day", "kcal per day"], ["kcal/day"]),
  u("revolution per minute", "rpm", "frequency", 1 / 60, ["revolutions per minute"], ["rpm", "RPM"]),
  u("decibel", "dB", "level", 1, ["decibel"], ["dB", "db"]),
  u("pixel", "px", "length (screen)", 1, ["pixel"], ["px"]),
  u("dot per inch", "dpi", "resolution", 1, ["dots per inch"], ["dpi", "DPI"]),
];

/** Currencies: symbols that can stand before a number, and words or codes that can stand after it. */
export const CURRENCY_DEFS: readonly { name: string; symbol: string; code: string; prefixes: string[]; words: string[] }[] = [
  { name: "US dollar", symbol: "$", code: "USD", prefixes: ["US$", "$", "USD"], words: ["dollar", "dollars", "usd", "bucks", "buck", "$"] },
  { name: "euro", symbol: "€", code: "EUR", prefixes: ["€", "EUR"], words: ["euro", "euros", "eur", "€"] },
  { name: "pound sterling", symbol: "£", code: "GBP", prefixes: ["£", "GBP"], words: ["pounds sterling", "pound sterling", "quid", "gbp", "£"] },
  { name: "Japanese yen", symbol: "¥", code: "JPY", prefixes: ["¥", "JPY", "JP¥"], words: ["yen", "jpy"] },
  { name: "Chinese yuan", symbol: "¥", code: "CNY", prefixes: ["CN¥", "CNY", "RMB"], words: ["yuan", "renminbi", "cny", "rmb"] },
  { name: "Indian rupee", symbol: "₹", code: "INR", prefixes: ["₹", "INR"], words: ["indian rupees", "indian rupee", "inr"] },
  { name: "Pakistani rupee", symbol: "Rs", code: "PKR", prefixes: ["PKR", "Rs.", "Rs", "₨"], words: ["pakistani rupees", "pakistani rupee", "pkr", "rupees", "rupee", "rs"] },
  { name: "Canadian dollar", symbol: "C$", code: "CAD", prefixes: ["C$", "CA$", "CAD"], words: ["canadian dollars", "canadian dollar", "cad"] },
  { name: "Australian dollar", symbol: "A$", code: "AUD", prefixes: ["A$", "AU$", "AUD"], words: ["australian dollars", "australian dollar", "aud"] },
  { name: "Swiss franc", symbol: "CHF", code: "CHF", prefixes: ["CHF"], words: ["swiss francs", "swiss franc", "chf", "francs", "franc"] },
  { name: "Russian ruble", symbol: "₽", code: "RUB", prefixes: ["₽", "RUB"], words: ["rubles", "ruble", "roubles", "rouble", "₽"] },
  { name: "South Korean won", symbol: "₩", code: "KRW", prefixes: ["₩", "KRW"], words: ["won", "krw"] },
  { name: "Turkish lira", symbol: "₺", code: "TRY", prefixes: ["₺", "TRY"], words: ["lira", "liras"] },
  { name: "Nigerian naira", symbol: "₦", code: "NGN", prefixes: ["₦", "NGN"], words: ["naira", "ngn"] },
  { name: "UAE dirham", symbol: "AED", code: "AED", prefixes: ["AED"], words: ["dirhams", "dirham", "aed"] },
  { name: "Saudi riyal", symbol: "SAR", code: "SAR", prefixes: ["SAR"], words: ["riyals", "riyal"] },
  { name: "Bitcoin", symbol: "₿", code: "BTC", prefixes: ["₿", "BTC"], words: ["bitcoins", "bitcoin", "btc"] },
];
