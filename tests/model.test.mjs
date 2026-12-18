import test from 'node:test';
import assert from 'node:assert/strict';
import {projects} from '../web/config.mjs';
import {bands, calculate, chargeFraction, duration, exampleValues, read, resistance, stock} from '../web/model.mjs';

const led = exampleValues(projects.led, 0);
const divider = exampleValues(projects.divider, 0);
const rc = exampleValues(projects.rc, 0);

test('LED selection uses the lowest drop, resistor tolerance and the next preferred value', () => {
  const result = calculate('led', led);
  assert.equal(result.ohms, 330);
  assert.equal(result.minimum.toFixed(2), '326.32');
  assert.equal(read(result.current, 'mA'), '9.09 mA');
  assert.equal(read(result.maximum, 'mA'), '9.89 mA');
  assert.equal(read(result.power, 'mW'), '30.65 mW');
  assert.deepEqual(result.bands, ['orange', 'orange', 'brown', 'gold']);
  assert.equal(calculate('led', {...led, supply:3.3}).ohms, 150);
  const larger = calculate('led', led, result.options.indexOf(1000));
  assert.equal(larger.current, 3);
  assert.equal(resistance(larger.ohms), '1 kΩ');
  assert.deepEqual(larger.bands, ['brown', 'black', 'red', 'gold']);
  assert.ok(calculate('led', led, -1).error);
  assert.ok(calculate('led', led, 1e6).error);
});

test('no missing preferred values or undefined colours, including decade boundaries', () => {
  assert.equal(stock.length, 120);
  assert.deepEqual(stock.slice(0, 24), [10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91]);
  for (const [i, ohms] of stock.entries()) {
    if (i) assert.ok(ohms > stock[i - 1]);
    assert.ok(bands(ohms).every(Boolean));
  }
  assert.deepEqual(bands(910000), ['white','brown','yellow','gold']);
});

test('exact boundary and extremes always stay within the current limit', () => {
  assert.equal(calculate('led', {...led, low:1.865}).ohms, 330);
  assert.equal(calculate('led', {...led, low:1.864}).ohms, 360);
  for (const limit of [0.1,0.2,1,1.234,2,5,10,15]) {
    for (const low of [0.5,1.7,2.35,3,3.8,4.99]) {
      const result = calculate('led', {...led, vf:low, low, limit});
      assert.ok(result.maximum <= limit + 1e-10);
      const previous = stock[stock.indexOf(result.ohms) - 1];
      if (previous) assert.ok(previous < result.minimum);
    }
  }
});

test('divider models a parallel load and conserves current at OUT', () => {
  const open = calculate('divider', divider);
  assert.equal(open.output, 2.5);
  assert.equal(open.current, 0.25);
  assert.equal(open.drop, 0);
  const d = calculate('divider', {...divider,load:'10'});
  assert.equal(d.equivalent, 5);
  assert.equal(read(d.output, 'V'), '1.67 V');
  assert.equal(read(d.drop, '%'), '33.33 %');
  assert.ok(Math.abs(d.current - d.output / d.bottom - d.output / d.load) < 1e-12);
});

test('RC timing and chart agree for 1%, 63.2%, 90% and 99% targets', () => {
  const d = calculate('rc', rc);
  assert.equal(d.tau, 1000);
  assert.equal(duration(d.time), '2.30 s');
  assert.equal(d.voltage, 4.5);
  for (const target of [1,63.2,90,99]) {
    const {time,tau} = calculate('rc', {...rc,target});
    assert.ok(Math.abs(chargeFraction(time / tau) - target / 100) < 1e-12);
    assert.equal(calculate('rc', {...rc,target,r:20}).time, 2 * time);
  }
  assert.equal(duration(0.001),'1.00 µs');
  assert.equal(duration(10),'10.00 ms');
  assert.notEqual(read(0.00023,'V'), '0.00 V');
});

test('invalid or incomplete input never yields a working result', () => {
  for (const [id, project] of Object.entries(projects)) {
    for (const [key, [, , min, max]] of Object.entries(project.fields)) {
      for (const invalid of [NaN, Infinity, -1, 0, min / 2, max * 2, 'bad', '2.00001']) {
        assert.equal(calculate(id, {...exampleValues(project,0), [key]:invalid}).field, key);
      }
    }
    assert.ok(calculate(id, {...exampleValues(project,0), supply:''}).error);
    assert.ok(calculate(id, {...exampleValues(project,0), supply:5.001}).error);
  }
  assert.equal(calculate('led', {...led, supply:2}).field, 'vf');
  assert.equal(calculate('led', {...led, low:2.01}).field, 'low');
});

test('all examples are independent and new presets work outside the shipped list', () => {
  for (const [mode, project] of Object.entries(projects)) {
    for (const i of project.examples.keys()) {
      assert.equal(calculate(mode,exampleValues(project,i)).error,undefined);
    }
  }
  const extra = {...projects.divider, examples:[...projects.divider.examples,
    ['Added example', {supply:4.5, top:2.2, bottom:4.4, load:''}]]};
  const values = exampleValues(extra, extra.examples.length - 1);
  assert.equal(calculate('divider', values).output, 3);
  values.supply = 12;
  assert.equal(extra.examples.at(-1)[1].supply,4.5);
});
