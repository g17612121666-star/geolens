import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SECTIONS,
  HALF_WIDTH_KM,
  EVENT_LIMIT,
  MAX_LENGTH_KM,
  boundaryCrossings,
  catalogUrl,
  csvRows,
  distanceStep,
  depthStretch,
  inSection,
  parseCatalog,
  placeOnSection,
  pointOnSection,
  sectionCsv,
  sectionFrame,
} from '../src/lib/quake-section.ts';

const plates = JSON.parse(readFileSync(new URL('../public/geo/plate-boundaries.json', import.meta.url), 'utf8'));
const near = (actual, expected, tolerance, what) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} is not within ${tolerance} of ${expected}`);

test('a line along the equator measures distance along it and to each side', () => {
  const frame = sectionFrame({ lat: 0, lon: 0 }, { lat: 0, lon: 10 });
  near(frame.lengthKm, 1111.95, 0.5, 'length of 10 degrees of the equator');
  const p = placeOnSection(frame, 1, 5);
  near(p.alongKm, 555.97, 1, 'along');
  near(p.acrossKm, 111.2, 0.5, 'north of an eastward line is to its left');
  near(placeOnSection(frame, -1, 5).acrossKm, -111.2, 0.5, 'south is to its right');
  assert.ok(placeOnSection(frame, 0, -3).alongKm < 0, 'a point behind A has a negative distance');
});

test('points placed on a line are found again where they were put, across the date line too', () => {
  const tonga = SECTIONS.find((s) => s.id === 'tonga');
  const frame = sectionFrame(tonga.from, tonga.to);
  for (const [along, across] of [[0, 0], [300, 120], [frame.lengthKm, -80], [700, -149]]) {
    const point = pointOnSection(frame, along, across);
    const back = placeOnSection(frame, point.lat, point.lon);
    near(back.alongKm, along, 1, 'along');
    near(back.acrossKm, across, 1, 'across');
  }
  const end = pointOnSection(frame, frame.lengthKm);
  near(end.lat, tonga.to.lat, 1e-6, 'end latitude');
  near(end.lon, tonga.to.lon, 1e-6, 'end longitude');
});

test('the catalog request covers the whole band and asks only for what the section shows', () => {
  for (const section of SECTIONS) {
    const frame = sectionFrame(section.from, section.to);
    const url = new URL(catalogUrl(frame, Date.UTC(2026, 10, 29, 15)));
    assert.equal(url.origin + url.pathname, 'https://earthquake.usgs.gov/fdsnws/event/1/query');
    const q = url.searchParams;
    assert.equal(q.get('format'), 'csv');
    assert.equal(q.get('eventtype'), 'earthquake');
    assert.equal(q.get('minmagnitude'), '4.5');
    assert.equal(q.get('starttime'), '2016-11-29');
    assert.equal(q.get('limit'), String(EVENT_LIMIT));
    const center = { lat: Number(q.get('latitude')), lon: Number(q.get('longitude')) };
    const reach = Number(q.get('maxradiuskm'));
    // Every corner of the band lies inside the circle.
    for (const along of [0, frame.lengthKm])
      for (const across of [-HALF_WIDTH_KM, HALF_WIDTH_KM]) {
        const corner = pointOnSection(frame, along, across);
        const fromCenter = sectionFrame(center, corner).lengthKm;
        assert.ok(fromCenter <= reach, `${section.id}: corner ${fromCenter} km is outside ${reach} km`);
      }
    assert.ok(reach < frame.lengthKm / 2 + HALF_WIDTH_KM, `${section.id}: the circle is no larger than it needs to be`);
  }
});

test('every preset crosses a trench in its ocean half, so the sinking plate enters from A', () => {
  for (const section of SECTIONS) {
    const frame = sectionFrame(section.from, section.to);
    assert.ok(frame.lengthKm > 1100 && frame.lengthKm < MAX_LENGTH_KM, `${section.id} is ${frame.lengthKm} km long`);
    const trenches = boundaryCrossings(frame, plates).filter((c) => c.trench);
    assert.ok(trenches.length >= 1, `${section.id} crosses no subduction boundary`);
    assert.ok(trenches[0].alongKm < frame.lengthKm / 2, `${section.id}: its first trench is ${trenches[0].alongKm} km from A`);
    assert.ok(trenches[0].alongKm > 50, `${section.id}: A should lie out in the ocean, beyond the trench`);
  }
});

test('boundary crossings are reported once each, in order along the line', () => {
  const frame = sectionFrame({ lat: 0, lon: 0 }, { lat: 0, lon: 10 });
  const geo = {
    features: [
      { properties: { class: 'SUB' }, geometry: { type: 'LineString', coordinates: [[3, -1], [3, 0], [3, 1]] } },
      { properties: { class: 'OSR' }, geometry: { type: 'LineString', coordinates: [[7, 1], [7, -1]] } },
      // Crosses the great circle on the far side of the globe, not the line itself.
      { properties: { class: 'OSR' }, geometry: { type: 'LineString', coordinates: [[-175, 1], [-175, -1]] } },
      // Never reaches the line.
      { properties: { class: 'SUB' }, geometry: { type: 'LineString', coordinates: [[5, 2], [5, 1]] } },
    ],
  };
  const crossings = boundaryCrossings(frame, geo);
  assert.equal(crossings.length, 2);
  near(crossings[0].alongKm, 333.6, 1, 'first crossing');
  assert.equal(crossings[0].trench, true);
  near(crossings[1].alongKm, 778.4, 1, 'second crossing');
  assert.equal(crossings[1].trench, false);
});

test('CSV rows keep quoted commas and quotes, and the catalog is read by column name', () => {
  assert.deepEqual(csvRows('a,"b, c","say ""hi"""\r\n1,2,3\n'), [
    ['a', 'b, c', 'say "hi"'],
    ['1', '2', '3'],
  ]);
  const text = [
    'time,latitude,longitude,depth,mag,magType,id,place',
    '2024-01-01T07:10:09.476Z,37.4945,137.2412,10,7.5,mww,us6000m0xl,"2024 Noto Peninsula, Japan Earthquake"',
    '2024-01-02T00:00:00.000Z,10,20,,5.0,mb,nodepth,"missing depth"',
    '2024-01-03T00:00:00.000Z,10,20,33,,mb,nomag,"missing magnitude"',
    '2024-01-04T00:00:00.000Z,-20.5,-178.1,580.2,5.1,mb,deep,',
  ].join('\n');
  const quakes = parseCatalog(text);
  assert.deepEqual(quakes.map((q) => q.id), ['us6000m0xl', 'deep']);
  assert.equal(quakes[0].place, '2024 Noto Peninsula, Japan Earthquake');
  assert.equal(quakes[0].time, Date.UTC(2024, 0, 1, 7, 10, 9, 476));
  assert.equal(quakes[1].depthKm, 580.2);
  assert.equal(quakes[1].place, '');
  assert.throws(() => parseCatalog('<html>Service unavailable</html>'));
});

test('only events inside the band are kept, and the CSV is safe to open in a spreadsheet', () => {
  const frame = sectionFrame({ lat: 0, lon: 0 }, { lat: 0, lon: 10 });
  const base = { time: Date.UTC(2020, 0, 1), depthKm: 100, mag: 5, place: '' };
  const kept = inSection(frame, [
    { ...base, id: 'in', lat: 1, lon: 5 },
    { ...base, id: 'too far to the side', lat: 2, lon: 5 },
    { ...base, id: 'before A', lat: 0, lon: -0.5 },
    { ...base, id: 'after B', lat: 0, lon: 10.5 },
    { ...base, id: '=HYPERLINK("x")', lat: -1, lon: 2, place: '-1 km' },
  ]);
  assert.deepEqual(kept.map((q) => q.id), ['in', '=HYPERLINK("x")']);
  const csv = sectionCsv(kept).split('\n');
  assert.equal(csv.length, 3);
  assert.match(csv[0], /^"time \(UTC\)","magnitude","depth \(km\)","distance from A \(km\)"/);
  // Nearest A first, and text that would run as a formula is quoted out.
  assert.match(csv[1], /^"2020-01-01T00:00:00Z","5.0","100.0","222","111",.*"'-1 km","'=HYPERLINK\(""x""\)"$/);
});

test('axis steps stay readable and the depth stretch is stated correctly', () => {
  assert.equal(distanceStep(300), 100);
  assert.equal(distanceStep(1500), 200);
  assert.equal(distanceStep(1900), 250);
  assert.equal(distanceStep(3000), 500);
  near(depthStretch(700, 350, 1400), 1, 1e-9, 'a 1,400 km line 700 px wide with 700 km in 350 px');
  near(depthStretch(700, 700, 1400), 2, 1e-9, 'twice as tall');
});

test('a line in a link is read back exactly, and anything else is refused', async () => {
  const { parseLine, lineParam, lineFits } = await import('../src/lib/quake-section.ts');
  const line = { from: { lat: 38.6, lon: 146 }, to: { lat: 44, lon: 129.5 } };
  assert.equal(lineParam(line.from, line.to), '38.6,146,44,129.5');
  assert.deepEqual(parseLine('38.6,146,44,129.5'), line);
  for (const bad of [null, '', '1,2,3', '1,2,3,x', '95,0,10,10', '0,190,10,10', '1,,3,4'])
    assert.equal(parseLine(bad), null, String(bad));
  assert.equal(lineFits(line.from, line.to), true);
  assert.equal(lineFits({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }), false, 'too short');
  assert.equal(lineFits({ lat: 0, lon: 0 }, { lat: 0, lon: 40 }), false, 'too long');
});
