import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  controlShown,
  labSettings,
  resultText,
  sliderText,
  timeLabel,
  timeText,
  trialTable,
  trialsCsv,
  trialsTsv,
} from '../src/lib/labs/trials.ts';

const { labs } = JSON.parse(readFileSync(new URL('../src/lib/labs/content.json', import.meta.url), 'utf8'));
const lab = (slug) => labs.find((l) => l.slug === slug);
const tr = (text) => text;

test('settings are the controls a student can see, written as the control bar writes them', () => {
  const glaciers = lab('glaciers');
  const valley = labSettings(glaciers, { params: { view: 0, extent: 0.5, ice: 1 }, t: 0, explode: 0 }, tr);
  // The glacier lab runs as a process, so its clock comes first, as in the control bar.
  assert.deepEqual(valley, [
    ['Process', '0.00'],
    ['Landform view', 'Valley glacier'],
    ['Ice extent', '0.50'],
    ['Ice', 'On'],
  ]);
  // The real Yosemite view hides the ice controls, so a trial there does not record them.
  const yosemite = labSettings(glaciers, { params: { view: 2, extent: 0.5, ice: 1 }, t: 0, explode: 0 }, tr);
  assert.deepEqual(yosemite, [['Process', '0.00'], ['Landform view', 'Real: Yosemite Valley, CA']]);
  assert.equal(controlShown(glaciers, { view: 2 }, glaciers.controls.extra[1]), false);
  // Defaults apply when a control has not been touched.
  assert.deepEqual(labSettings(glaciers, { params: {}, t: 0, explode: 0 }, tr).map(([, v]) => v), ['0.00', 'Valley glacier', '0.50', 'On']);
});

test('labs with a clock record its reading first', () => {
  const day = labs.find((l) => l.controls.time === 'day' && l.controls.playback !== false);
  assert.ok(day, 'a lab with a day clock');
  assert.equal(timeLabel(day, {}, 0), 'Day');
  assert.deepEqual(labSettings(day, { params: {}, t: 0.5, explode: 0 }, tr)[0], ['Day', '12.0 h']);
  assert.equal(timeText(day, 0.25), '6.0 h');
  const drift = lab('continental-drift');
  assert.equal(timeLabel(drift, {}, 0), null, 'an age slider is already the time control');
  assert.equal(sliderText(2, 0.25, ' km'), '2.00 km');
  assert.equal(sliderText(40, 5, '°'), '40°');
});

test('every lab yields settings without errors, and only labels from its own controls', () => {
  for (const l of labs) {
    const settings = labSettings(l, { params: {}, t: 0.3, explode: 0 }, tr);
    const names = new Set([
      ...(l.controls.extra ?? []).map((e) => e.label),
      ...(l.controls.toggles ?? []).map((g) => g.label),
      'Year', 'Day', 'Month', 'Transit', 'Tracer progress', 'Animation', 'Process',
    ]);
    for (const [name, value] of settings) {
      assert.ok(names.has(name), `${l.slug}: unexpected setting ${name}`);
      assert.ok(value.length > 0, `${l.slug}: ${name} has no value`);
    }
  }
});

test('the table joins every setting any trial recorded, leaving gaps blank', () => {
  const trials = [
    { at: 1, settings: [['Slope', '20°'], ['Rain', '50 mm/h']], result: 'Soil loss: 12 t/ha.' },
    { at: 2, settings: [['Slope', '30°'], ['Cover', 'Grass']], result: 'Soil loss: 3 t/ha.' },
  ];
  assert.deepEqual(trialTable(trials, tr), [
    ['Trial', 'Slope', 'Rain', 'Cover', 'Result'],
    ['1', '20°', '50 mm/h', '', 'Soil loss: 12 t/ha.'],
    ['2', '30°', '', 'Grass', 'Soil loss: 3 t/ha.'],
  ]);
  assert.equal(resultText('  Wave  speed: 3.1 km/s  '), 'Wave speed: 3.1 km/s');
  // A result laid out as a table keeps its cells and rows apart.
  assert.equal(
    resultText('Minute 24\nStore\tIn place\tExported\nBare plot\t5451 kg\t404 kg\n'),
    'Minute 24 / Store · In place · Exported / Bare plot · 5451 kg · 404 kg',
  );
});

test('CSV and pasted tables are safe in a spreadsheet and keep negative numbers', () => {
  const trials = [
    { at: 1, settings: [['Temperature', '-5°C'], ['Note', '=cmd()']], result: 'He said "cold"\tthen\nleft' },
  ];
  const csv = trialsCsv(trials, tr).split('\n');
  assert.equal(csv[0], '"Trial","Temperature","Note","Result"');
  assert.equal(csv[1], '"1","-5°C","\'=cmd()","He said ""cold""\tthen');
  const tsv = trialsTsv(trials, tr).split('\n');
  assert.equal(tsv.length, 2, 'line breaks inside a cell do not start a new row');
  assert.equal(tsv[1], "1\t-5°C\t'=cmd()\tHe said \"cold\" then left");
});
