#!/usr/bin/env node
// Sanity checks for js/nodes.js. Run with `npm test`.
//  1. The table is contiguous and runs the zodiac backward one sign at a time
//     (a dropped or duplicated sign - the old table's bug - fails here).
//  2. Interior rows last about 18 months (the node takes ~18.6 years / 12).
//  3. Known anchors, and that bad input returns null instead of a guess.
const assert = require('assert');
const { nodeTransits, calculateNodes, isValidBirthDate, oppositeSign, READING_VARIANTS, normalizeVariant, readerKey, nextVariant } = require('../js/nodes.js');

const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const day = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log('ok   ' + name); } catch (e) { failures++; console.log('FAIL ' + name + '\n     ' + e.message); }
};

check('rows are contiguous with no gaps or overlaps', () => {
  for (let i = 1; i < nodeTransits.length; i++) {
    assert.strictEqual(day(nodeTransits[i][0]) - day(nodeTransits[i - 1][1]), 1,
      `gap/overlap between ${nodeTransits[i - 1][1]} and ${nodeTransits[i][0]}`);
  }
});

check('each row moves back exactly one sign (no skipped or repeated sign)', () => {
  for (let i = 1; i < nodeTransits.length; i++) {
    const prev = SIGNS.indexOf(nodeTransits[i - 1][2]);
    const cur = SIGNS.indexOf(nodeTransits[i][2]);
    assert.ok(cur >= 0 && prev >= 0, `unknown sign in row ${i}`);
    assert.strictEqual(cur, (prev + 11) % 12, `${nodeTransits[i - 1][2]} -> ${nodeTransits[i][2]} at ${nodeTransits[i][0]}`);
  }
});

check('interior rows last 15-21 months (a 6-month row means a bad table)', () => {
  for (let i = 1; i < nodeTransits.length - 1; i++) {
    const days = day(nodeTransits[i][1]) - day(nodeTransits[i][0]) + 1;
    assert.ok(days >= 450 && days <= 640, `${nodeTransits[i][0]}..${nodeTransits[i][1]} is ${days} days`);
  }
});

check('known anchors (true node, published ingress dates)', () => {
  const cases = {
    '2000-01-01': 'leo', '2020-05-05': 'cancer', '2020-05-06': 'gemini', '2020-06-01': 'gemini',
    '2022-06-01': 'taurus', '2024-06-01': 'aries', '2025-01-10': 'aries', '2025-01-12': 'pisces',
    '2025-06-01': 'pisces', '2026-09-01': 'aquarius', '1990-03-15': 'aquarius', '1985-07-04': 'taurus'
  };
  for (const [dob, sign] of Object.entries(cases)) {
    assert.strictEqual(calculateNodes(dob).northNode, sign, dob);
  }
});

check('south node is the opposite sign', () => {
  const n = calculateNodes('2025-06-01');
  assert.strictEqual(n.southNode, oppositeSign[n.northNode]);
  assert.strictEqual(n.southNodeDisplay, 'Virgo');
});

check('invalid or out-of-range input returns null, never a default sign', () => {
  const today = '2026-11-30';
  for (const bad of [undefined, null, '', 'abc', '2000-13-01', '2001-02-29', '2000-1-1', '1939-12-31', '2999-01-01', 20000101]) {
    assert.strictEqual(calculateNodes(bad), null, String(bad));
  }
  assert.strictEqual(isValidBirthDate('2027-01-01', today), false, 'future date');
  assert.strictEqual(isValidBirthDate('2026-11-30', today), true, 'today');
  assert.strictEqual(isValidBirthDate('2000-02-29', today), true, 'leap day');
  assert.strictEqual(isValidBirthDate('1940-01-01', today), true, 'range start');
});

check('reading templates are keyed by South node (theme matches North node path)', () => {
  const vm = require('vm');
  const fs = require('fs');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(require('path').join(__dirname, '../js/nodeTemplates.js'), 'utf8') + ';this.getNodeReading = getNodeReading;', ctx);
  // [birth date, expected North Node, expected title of the reading served]
  const cases = [
    ['2015-06-01', 'libra', "The Collaborator's Path"],     // N Libra: South Aries, learns partnership
    ['2025-06-01', 'pisces', "The Mystic's Path"],          // N Pisces: South Virgo, learns faith
    ['2000-01-01', 'leo', "The Creator's Path"],             // N Leo: South Aquarius, from the head to the heart
  ];
  for (const [dob, north, title] of cases) {
    const n = calculateNodes(dob);
    assert.strictEqual(n.northNode, north, dob);
    assert.strictEqual(ctx.getNodeReading(n.southNode).title, title, dob);
  }
  for (const sign of Object.keys(oppositeSign)) {
    const r = ctx.getNodeReading(sign);
    assert.ok(r && r.pages.length > 0, 'no reading for ' + sign);
  }
  // no silent fallback to another sign for an unknown key
  const origError = console.error; console.error = () => {};
  try { assert.strictEqual(ctx.getNodeReading('ophiuchus'), null); assert.strictEqual(ctx.getNodeReading(undefined), null); }
  finally { console.error = origError; }
});

check('returning readers rotate: all variants shown before any repeat, never the same twice in a row', () => {
  // simulate one reader requesting many readings, recording each shown variant
  for (const seed of [0, 0.3, 0.6, 0.99]) {
    const shown = {};
    let t = 1000;
    let last = null;
    const order = [];
    for (let i = 0; i < READING_VARIANTS * 3; i++) {
      const v = nextVariant(shown, () => seed);
      assert.ok(Number.isInteger(v) && v >= 1 && v <= READING_VARIANTS, 'out of range: ' + v);
      assert.notStrictEqual(v, last, `repeat of variant ${v} at request ${i + 1}`);
      shown[v] = (t += 1000);
      last = v;
      order.push(v);
    }
    // each window of READING_VARIANTS requests contains every variant exactly once
    for (let w = 0; w < 3; w++) {
      const win = order.slice(w * READING_VARIANTS, (w + 1) * READING_VARIANTS).sort().join();
      assert.strictEqual(win, Array.from({ length: READING_VARIANTS }, (_, i) => i + 1).join(), `window ${w}: ${order}`);
    }
  }
});

check('first reading for a new reader is spread across variants', () => {
  const counts = {};
  for (let i = 0; i < 3000; i++) {
    const v = nextVariant({}, Math.random);
    counts[v] = (counts[v] || 0) + 1;
  }
  for (let v = 1; v <= READING_VARIANTS; v++) assert.ok(counts[v] > 3000 / READING_VARIANTS * 0.8, JSON.stringify(counts));
  assert.ok([1, 2, 3].includes(nextVariant(undefined)), 'handles missing history');
  assert.ok([1, 2, 3].includes(nextVariant(null, () => 0.999999)), 'handles rand near 1');
});

check('normalizeVariant: bad, missing or legacy values mean variant 1', () => {
  for (const bad of [undefined, null, '', 'abc', 0, -1, 4, 99, 1.5, NaN, {}, []]) {
    assert.strictEqual(normalizeVariant(bad), 1, String(bad));
  }
  assert.strictEqual(normalizeVariant('2'), 2);
  assert.strictEqual(normalizeVariant(3), 3);
});

check('readerKey ignores case/space in the name and does not contain the raw data', () => {
  assert.strictEqual(readerKey(' ADA ', '2000-01-01'), readerKey('ada', '2000-01-01'));
  assert.notStrictEqual(readerKey('ada', '2000-01-01'), readerKey('ada', '2000-01-02'));
  assert.ok(!/ada|2000/i.test(readerKey('ada', '2000-01-01')));
});

check('every sign has every variant: same structure, real length, distinct text', () => {
  const vm = require('vm');
  const fs = require('fs');
  const path = require('path');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/nodeTemplates.js'), 'utf8') + ';this.nodeReadings = nodeReadings; this.nodeVariants = nodeVariants; this.getNodeReading = getNodeReading;', ctx);
  const words = (t) => t.split(/\s+/).filter(Boolean).length;
  const problems = [];
  for (const sign of Object.keys(oppositeSign)) {
    for (let v = 2; v <= READING_VARIANTS; v++) {
      const file = path.join(__dirname, '../js/readings/' + sign + '-v' + v + '.js');
      if (!fs.existsSync(file)) { problems.push('missing ' + sign + '-v' + v); continue; }
      vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
    }
    const base = ctx.getNodeReading(sign, 1);
    for (let v = 2; v <= READING_VARIANTS; v++) {
      const r = ctx.nodeVariants[sign] && ctx.nodeVariants[sign][v];
      const id = sign + '-v' + v;
      if (!r) { if (fs.existsSync(path.join(__dirname, '../js/readings/' + id + '.js'))) problems.push(id + ' did not register'); continue; }
      if (r.length !== base.pages.length) { problems.push(id + ' has ' + r.length + ' pages'); continue; }
      r.forEach((p, i) => {
        if (p.title !== base.pages[i].title || p.tier !== base.pages[i].tier) problems.push(`${id} page ${i + 1} title/tier differs from v1`);
        if (words(p.content) < 190) problems.push(`${id} page ${i + 1} too short (${words(p.content)} words)`);
        if (/[`]|\$\{/.test(p.content)) problems.push(`${id} page ${i + 1} has backtick or template syntax`);
        if (p.content === base.pages[i].content) problems.push(`${id} page ${i + 1} identical to v1`);
      });
      if (!r[0].content.includes('{NAME}') || !r[r.length - 1].content.includes('{NAME}')) problems.push(id + ' missing {NAME}');
      if (words(r.map((p) => p.content).join(' ')) < 1800) problems.push(id + ' total under 1800 words');
      for (let w = v + 1; w <= READING_VARIANTS; w++) {
        const o = ctx.nodeVariants[sign] && ctx.nodeVariants[sign][w];
        if (o && o[0].content === r[0].content) problems.push(`${id} and v${w} share page 1`);
      }
    }
  }
  assert.strictEqual(problems.length, 0, problems.length + ' problem(s):\n     ' + problems.slice(0, 12).join('\n     ') + (problems.length > 12 ? '\n     ...' : ''));
});

process.exit(failures ? 1 : 0);
