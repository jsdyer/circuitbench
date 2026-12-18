import {E24, projects} from './config.mjs';

export const stock = [1,10,100,1000,10000].flatMap(scale => E24.map(r => r * scale));
const colours = ['black','brown','red','orange','yellow','green','blue','violet','grey','white'];

export function bands(ohms) {
  const exponent = Math.floor(Math.log10(ohms)) - 1;
  const digits = ohms / 10 ** exponent;
  return [colours[Math.floor(digits / 10)], colours[digits % 10], colours[exponent], 'gold'];
}

export function exampleValues(project, index) {
  return {...project.examples[index][1]};
}

export function calculate(mode, values, offset = 0) {
  const fields = projects[mode].fields;
  const data = {};
  for (const [key, [label, unit, min, max]] of Object.entries(fields)) {
    const value = values[key];
    if (key === 'load' && value === '') continue;
    const number = Number(value);
    if (!Number.isFinite(number) || number < min || number > max) {
      return {field: key, error: label + ' must be between ' + min + ' and ' + max + ' ' + unit + '.'};
    }
    if (Number(number.toFixed(3)) !== number) return {field:key, error:label + ' accepts up to three decimal places.'};
    data[key] = number;
  }

  const {supply, vf, low, limit, top, bottom, load, r, c, target} = data;
  if (mode === 'led') {
    if (vf >= supply) return {field:'vf', error:'The typical LED drop must be below the supply ceiling.'};
    if (low > vf) return {field:'low', error:'The minimum LED drop cannot exceed the typical drop.'};
    // Use the smallest possible voltage drop and the low end of the resistor tolerance.
    const minimum = (supply - low) * 1000 / (limit * 0.95);
    const index = stock.findIndex(ohms => ohms >= minimum - 1e-9);
    if (index < 0 || !Number.isInteger(offset) || offset < 0 || !stock[index + offset]) {
      return {field:'limit', error:'No matching resistor in the E24 range.'};
    }
    const ohms = stock[index + offset];
    const current = (supply - vf) * 1000 / ohms;
    const maximum = (supply - low) * 1000 / (ohms * 0.95);
    return {...data, minimum, ohms, current, maximum, power: maximum * (supply - low),
      bands: bands(ohms), options: stock.slice(index)};
  }

  if (mode === 'divider') {
    const equivalent = load ? 1 / (1 / bottom + 1 / load) : bottom;
    const current = supply / (top + equivalent);
    const output = current * equivalent;
    const open = supply * bottom / (top + bottom);
    return {...data, equivalent, current, output, open, drop: load ? 100 * (1 - output / open) : 0};
  }

  // kΩ × µF = ms. Use log1p to invert the exponential without subtractive cancellation.
  const tau = r * c;
  const time = -tau * Math.log1p(-target / 100);
  return {...data, time, tau, voltage: supply * target / 100, initial: supply / r};
}

export function chargeFraction(timeConstants) {
  return -Math.expm1(-timeConstants);
}

// Avoid rounding small nonzero quantities to zero.
export function read(value, unit) {
  const count = value !== 0 && Math.abs(value) < 0.1 ? Number(value.toPrecision(3)) : value.toFixed(2);
  return count + ' ' + unit;
}

export function duration(ms) {
  if (ms < 1) return read(ms * 1000, 'µs');
  if (ms < 1000) return read(ms, 'ms');
  return read(ms / 1000, 's');
}

export function resistance(ohms) {
  return ohms >= 1000 ? (ohms / 1000) + ' kΩ' : ohms + ' Ω';
}
