// Merges scripts/deep-content/1..9.js into api/_ki-deep-data.json and validates the shape of each.
const fs = require('fs');
const path = require('path');
const base = require('../api/_ki-data.json');
const out = {};
const errs = [];
const need = (cond, msg) => { if (!cond) errs.push(msg); };
for (let n = 1; n <= 9; n++) {
  const D = require(`./deep-content/${n}.js`);
  const t = `type ${n}`;
  need(Array.isArray(D.intro) && D.intro.length === 2, `${t}: intro needs 2 paragraphs`);
  need(Array.isArray(D.symbols) && D.symbols.length === 4, `${t}: symbols needs 4 rows`);
  need(Array.isArray(D.layers) && D.layers.length === 4, `${t}: layers needs 4 rows`);
  need(Array.isArray(D.patterns) && D.patterns.length === 3 && D.patterns.every((p) => p.length === 3 && p.every(Boolean)), `${t}: patterns needs 3 triples`);
  need(D.work && D.work.style && D.work.fits.length === 5 && D.work.pitfalls.length === 3 && D.work.rules.length === 3, `${t}: work shape`);
  need(D.money && D.money.pattern && D.money.risk && D.money.habits.length === 4 && D.money.review.length === 3, `${t}: money shape`);
  need(D.love && D.love.how && D.love.needs.length === 4 && D.love.conflict && D.love.tips.length === 3, `${t}: love shape`);
  need(D.love && D.love.mix && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((k) => typeof D.love.mix[k] === 'string' && D.love.mix[k].length > 40), `${t}: love.mix needs 9 notes`);
  need(D.rhythm && D.rhythm.intro && D.rhythm.daily.length === 4 && D.rhythm.seasons, `${t}: rhythm shape`);
  need(D.turning && D.turning.signs.length === 4 && D.turning.steps.length === 5 && D.turning.steps.every((s) => s.length === 2), `${t}: turning shape`);
  need(D.starAction && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((k) => typeof D.starAction[k] === 'string' && D.starAction[k].length > 20), `${t}: starAction needs 9`);
  need(Array.isArray(D.plan) && D.plan.length === 4, `${t}: plan needs 4 weeks`);
  need(Array.isArray(D.reflect) && D.reflect.length === 6, `${t}: reflect needs 6`);
  const text = JSON.stringify(D);
  need(!/[—–]/.test(text), `${t}: contains an em or en dash`);
  need(!/undefined|\[object/.test(text), `${t}: placeholder text`);
  need(base.types[String(n)], `${t}: missing in base data`);
  out[n] = D;
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(__dirname, '..', 'api', '_ki-deep-data.json'), JSON.stringify(out));
console.log('ok: wrote api/_ki-deep-data.json', Object.keys(out).length, 'types', JSON.stringify(out).length, 'bytes');
