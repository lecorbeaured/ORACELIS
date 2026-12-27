// api/_kiStars.js
// The three Nine Star Ki stars for a birth date. Pure functions, no network.
//
//   principal (year star): 11 minus the digit root of the Ki year. The Ki year starts about Feb 4.
//   character (month star): the central star of the solar month you were born in.
//   energetic (behavior star): the home position, in that month's chart, of the square where
//     your principal star lands. Equivalent to wrap(27 - 2 * principal + monthIndex).
//
// Month starts are the same approximate dates the reports already use (see monthLabels in
// _ki-data.json). nine-star-ki/ki.js carries a copy of this math for the browser calculator,
// and scripts/test-ki-flow.js checks the two agree on every date from 1900 to 2100.

const { kiNumber, monthCenters } = require('./_kiReport');
const DATA = require('./_ki-data.json');

// Solar month starts as [month, day], in Ki order: Feb, Mar, ... Dec, Jan.
const CUTS = [[2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7], [1, 6]];

// 0 = the month starting about Feb 4 ... 11 = the month starting about Jan 6.
function monthIndex(m, d) {
  const v = m * 100 + d;
  if (v >= 1207) return 10;
  if (v >= 1107) return 9;
  if (v >= 1008) return 8;
  if (v >= 908) return 7;
  if (v >= 808) return 6;
  if (v >= 707) return 5;
  if (v >= 606) return 4;
  if (v >= 506) return 3;
  if (v >= 405) return 2;
  if (v >= 306) return 1;
  if (v >= 204) return 0;
  if (v >= 106) return 11;
  return 10; // Jan 1 to Jan 5 is still the December solar month of the previous Ki year
}

function mod9(n) { return ((n % 9) + 9) % 9; }

// True when the birthday is within a day of a solar month change, where the exact solar term can matter.
function nearCut(y, m, d) {
  const t = Date.UTC(y, m - 1, d);
  return CUTS.some(([cm, cd]) => Math.abs(t - Date.UTC(y, cm - 1, cd)) <= 86400000);
}

function kiStars(y, m, d) {
  const { k: p, eff, early } = kiNumber(y, m, d);
  const idx = monthIndex(m, d);
  const c = monthCenters(eff)[idx];
  const e = mod9(p - c + 4) + 1;
  return { p, c, e, eff, early, idx, near: nearCut(y, m, d) };
}

// How element a relates to element b: same, feeds (a generates b), fed (b generates a),
// controls (a controls b) or controlled (b controls a).
function relate(a, b) {
  if (a === b) return 'same';
  if (DATA.generates[a] === b) return 'feeds';
  if (DATA.generates[b] === a) return 'fed';
  if (DATA.controls[a] === b) return 'controls';
  return 'controlled';
}

module.exports = { kiStars, monthIndex, nearCut, relate, CUTS };
