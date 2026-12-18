// UI labels, accepted ranges, worked examples and preferred values.
// V, kΩ, mA and µF are the input units. Keep the bench supply within 5 V DC.
const supply = ['Supply ceiling', 'V', 0.5, 5];
const resistor = ['Resistance', 'kΩ', 1, 1000];
export const E24 = [10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91];
export const projects = {
  led: {
    name: 'LED resistor',
    question: 'Which series resistor keeps a single LED within your current limit?',
    fields: {
      supply,
      vf: ['Typical LED drop', 'V', 0.5, 4.99],
      low: ['Minimum LED drop', 'V', 0.5, 4.99],
      limit: ['Current limit', 'mA', 0.1, 15],
    },
    examples: [
      ['5 V indicator', {supply: 5, vf: 2, low: 1.9, limit: 10}],
      ['3.3 V indicator', {supply: 3.3, vf: 2, low: 1.9, limit: 10}],
      ['Low current', {supply: 5, vf: 2.1, low: 1.8, limit: 2}],
    ],
    help: 'Use your LED data sheet for both voltage drops and choose a limit below its continuous rating. Example values are illustrative.',
    caution: 'The LED drop changes with current and temperature. The upper estimate depends on your minimum drop and maximum supply being valid. Check the resistor power rating with margin.',
    tryIt: 'Try 3.3 V with the same LED. The resistor has less voltage to drop. Now try the next larger part and compare the current.',
  },
  divider: {
    name: 'Voltage divider',
    question: 'How much will a load pull down the midpoint voltage?',
    fields: {
      supply,
      top: ['Upper resistor R1', ...resistor.slice(1)],
      bottom: ['Lower resistor R2', ...resistor.slice(1)],
      load: ['Load RL (optional)', ...resistor.slice(1)],
    },
    examples: [
      ['Two equal parts', {supply: 5, top: 10, bottom: 10, load: ''}],
      ['10 kΩ load', {supply: 5, top: 10, bottom: 10, load: 10}],
      ['Unequal pair', {supply: 3.3, top: 4.7, bottom: 10, load: 100}],
    ],
    help: 'Leave the load blank for an open output. Enter a resistance to model a load from the midpoint to the return.',
    caution: 'This model assumes nominal resistances and a steady resistive load. Real parts have tolerances. Use the midpoint as a test point only. It is unsuitable as a regulated power source.',
    tryIt: 'Start with two 10 kΩ resistors at 5 V. Add 10 kΩ across R2. The lower branch now behaves like 5 kΩ and the midpoint falls from 2.50 V to 1.67 V.',
  },
  rc: {
    name: 'RC charging',
    question: 'How long does a capacitor take to reach a target voltage?',
    fields: {
      supply,
      r: resistor,
      c: ['Capacitance', 'µF', 0.001, 100],
      target: ['Target charge', '%', 1, 99],
    },
    examples: [
      ['One second RC', {supply: 5, r: 10, c: 100, target: 90}],
      ['Fast response', {supply: 3.3, r: 4.7, c: 0.1, target: 50}],
      ['Near full charge', {supply: 5, r: 47, c: 47, target: 99}],
    ],
    help: 'Start with an uncharged capacitor. Set the target as a percentage of the supply. A 100 nF capacitor is 0.1 µF.',
    caution: 'Use a capacitor rated above the supply. Observe polarity if marked. This ideal step ignores part tolerances, leakage, source resistance and meter loading. Verify zero voltage before rewiring.',
    tryIt: 'Double the resistance. The target takes twice as long to reach. Set the target to 63.2% and the time will be very close to one time constant.',
  },
};
