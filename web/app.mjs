import {projects} from './config.mjs';
import {calculate, chargeFraction, duration, exampleValues, read, resistance} from './model.mjs';

const $ = id => document.getElementById(id);
const write = (id, value) => { $(id).textContent = value; };
const show = (id, visible) => $(id).toggleAttribute('hidden', !visible);
const states = {};
const paint = {black:'#111417', brown:'#723213', red:'#db1c15', orange:'#ff7611', yellow:'#ffef42',
  green:'#087249', blue:'#184fbc', violet:'#79358e', grey:'#828483', white:'#fff', gold:'#ab7805'};
let active;

for (const [id, project] of Object.entries(projects)) {
  states[id] = {values: exampleValues(project, 0), preset: 0, offset: 0};
  $('tab-' + id).addEventListener('click', () => switchProject(id));
}

function stats(entries) {
  const rows = entries.map(([name, value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = name;
    dd.textContent = value;
    row.append(dt, dd);
    return row;
  });
  $('stats').replaceChildren(...rows);
}

function renderLED(d, keepChoices) {
  const part = resistance(d.ohms);
  write('quantity', 'Resistor ±5%');
  write('answer', part);
  write('series-label', part);
  write('vf-label', d.vf + ' V');
  stats([['LED current', read(d.current,'mA')], ['Upper estimate', read(d.maximum,'mA')], ['Peak R power', read(d.power, 'mW')]]);
  if (!keepChoices) {
    $('choice').replaceChildren(...d.options.map((part, i) =>
      new Option(resistance(part) + (i === 0 ? ' · smallest fit' : ''), i)));
    $('choice').value = states.led.offset;
  }

  for (const [index, colour] of d.bands.entries()) {
    $('bands').children[index].setAttribute('fill', paint[colour]);
  }
  write('band-text', d.bands.join(' · '));
  write('parts', 'One LED and one ' + part + ' ±5% resistor in series. Connect supply positive through the resistor to the LED anode (A). Return the cathode (K, bar side) to 0 V.');
  write('math', 'Minimum nominal R = (' + d.supply + ' V − ' + d.low + ' V) ÷ (' + d.limit +
    ' mA × 0.95) ≈ ' + read(d.minimum, 'Ω') + '. The first suitable E24 part from 10 Ω up is ' + resistance(d.options[0]) + '.');
  write('explain', 'At a ' + d.vf + ' V drop, I = (' + d.supply + ' V − ' + d.vf + ' V) ÷ ' +
    part + ' ≈ ' + read(d.current,'mA') + '. The upper current and resistor power use the minimum drop and 95% of nominal resistance. P = I²R.');
}

function renderDivider(d) {
  const voltage = read(d.output,'V');
  write('quantity', d.load ? 'Loaded output' : 'Open output');
  write('answer', voltage);
  write('out-label', voltage);
  write('r1-label', d.top + ' kΩ');
  write('r2-label', d.bottom + ' kΩ');
  show('parallel', Boolean(d.load));
  write('load-label', d.load ? d.load + ' kΩ' : '');
  stats([['Open output', read(d.open,'V')], ['Output loss', read(d.drop,'%')], ['Supply current', read(d.current, 'mA')]]);
  write('parts', 'Connect R1 (' + d.top + ' kΩ) from positive to OUT and R2 (' + d.bottom +
    ' kΩ) from OUT to 0 V. ' + (d.load ? 'Add RL (' + d.load + ' kΩ) across R2.' : 'Leave OUT unloaded.'));
  write('math', (d.load ? 'Rlower = 1 ÷ (1/R2 + 1/RL) ≈ ' : 'Rlower = R2 = ') + read(d.equivalent, 'kΩ') +
    '. Vout = Vin × Rlower ÷ (R1 + Rlower) ≈ ' + voltage + '.');
  write('explain', 'A load shares the lower branch with R2. With no load the output is ' + read(d.open,'V') +
    '. Loss is the percentage decrease from that open voltage.');
}

function renderRC(d) {
  write('quantity', 'Time to ' + d.target + '%');
  write('answer', duration(d.time));
  write('series-label', d.r + ' kΩ');
  write('c-label', d.c + ' µF');
  stats([['Time constant', duration(d.tau)], ['Target voltage', read(d.voltage,'V')], ['Initial current', read(d.initial,'mA')]]);
  write('parts', 'Connect positive through ' + d.r + ' kΩ to one side of a ' + d.c +
    ' µF capacitor (positive if polarized). Connect the other side to 0 V.');
  write('math', 'τ = R × C = ' + d.r + ' kΩ × ' + d.c + ' µF = ' + duration(d.tau) +
    '. Time = −τ × ln(1 − ' + d.target + '/100) ≈ ' + duration(d.time) + '.');
  write('explain', 'At time t the capacitor voltage is supply × (1 − exp(−t/τ)). After one τ the voltage reaches about 63.2% of the supply.');
  $('point').setAttribute('cx', 42 + 252 * d.time / (5 * d.tau));
  $('point').setAttribute('cy', 121 - 106 * d.target / 100);
  write('marker', 'Charge vs. time. The dot marks ' + read(d.voltage,'V') + ' at ' + duration(d.time) + '.');
}

$('curve').setAttribute('d', Array.from({length:101}, (_, i) =>
  (i === 0 ? 'M' : 'L') + (42 + 252 * i / 100) + ' ' + (121 - 106 * chargeFraction(i / 20))).join(' '));

function update(keepChoices = false) {
  const state = states[active];
  const result = calculate(active, state.values, state.offset);
  for (const input of $('inputs').querySelectorAll('input')) {
    input.setAttribute('aria-invalid', String(input.id === result.field));
    if (result.field === input.id) input.setAttribute('aria-describedby', 'error');
    else input.removeAttribute('aria-describedby');
  }

  write('error', result.error || '');
  show('error', Boolean(result.error));
  $('print').disabled = Boolean(result.error);
  show('sheet', !result.error);
  show('diagram', !result.error);
  show('chooser', active === 'led' && !result.error);
  if (result.error) {
    write('quantity', 'Check values');
    write('answer', '—');
    stats([]);
    return;
  }
  show('series', active !== 'divider');
  for (const id of Object.keys(projects)) show(id, id === active);
  show('graph', active === 'rc');
  write('supply-label', result.supply + ' V');
  if (active === 'led') renderLED(result, keepChoices);
  if (active === 'divider') renderDivider(result);
  if (active === 'rc') renderRC(result);
  write('diagram-title', projects[active].name + ' at ' + result.supply + ' V DC');
  write('diagram-desc', $('parts').textContent);
}

function switchProject(id) {
  active = id;
  const state = states[id];
  const project = projects[id];
  for (const key of Object.keys(projects)) {
    $('tab-' + key).setAttribute('aria-pressed', String(key === id));
  }
  write('question', project.question);
  write('hint', project.help);
  write('sheet-title', project.name + ' · Build sheet');
  write('caution', project.caution);
  write('try', project.tryIt);

  const custom = new Option('Custom values', -1);
  custom.disabled = true;
  $('example').replaceChildren(...project.examples.map(([name], i) => new Option(name, i)), custom);
  $('example').value = state.preset;
  const fields = Object.entries(project.fields).map(([key, [name, unit, min, max]]) => {
    const row = document.createElement('div');
    const label = document.createElement('label');
    label.htmlFor = key;
    label.textContent = name;
    const input = document.createElement('input');
    Object.assign(input, {id: key, type:'number', inputMode:'decimal', min, max, step:'any',
      required:key !== 'load', value: state.values[key], autocomplete: 'off'});
    input.setAttribute('aria-label', name + ' in ' + unit);
    if (key === 'load') input.placeholder = 'Open';
    const units = document.createElement('span');
    units.textContent = unit;
    row.append(label, input, units);
    input.addEventListener('input', () => {
      state.values[key] = input.validity.badInput ? NaN : input.value;
      state.preset = -1;
      state.offset = 0;
      $('example').value = -1;
      update();
    });
    return row;
  });
  $('inputs').replaceChildren(...fields);
  update();
}

function restore(preset) {
  states[active] = {values:exampleValues(projects[active], preset), preset, offset:0};
  switchProject(active);
}

$('example').addEventListener('change', event => restore(Number(event.target.value)));
$('reset').addEventListener('click', () => restore(0));
$('choice').addEventListener('change', event => {
  states.led.offset = Number(event.target.value);
  update(true);
});
$('print').addEventListener('click', () => window.print());
switchProject('led');
document.querySelector('.bench').hidden = false;
