// Validates scripts/stars-content.js and writes api/_ki-stars-data.json.
const fs = require('fs');
const path = require('path');
const C = require('./stars-content');
const errs = [];
const need = (c, m) => { if (!c) errs.push(m); };
for (let n = 1; n <= 9; n++) {
  const a = C.character[n], b = C.energetic[n];
  need(a && a.inner && a.needs && a.stress, `character ${n} incomplete`);
  need(b && b.outer && b.misread && b.tip, `energetic ${n} incomplete`);
}
['same', 'feeds', 'fed', 'controls', 'controlled'].forEach((k) => { need(C.blend[k], `blend.${k}`); need(C.mask[k], `mask.${k}`); });
const text = JSON.stringify(C);
need(!/[\u2014\u2013]/.test(text), 'contains an em or en dash');
need(!/undefined|\[object/.test(text), 'placeholder text');
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(__dirname, '..', 'api', '_ki-stars-data.json'), JSON.stringify(C));
console.log('ok: wrote api/_ki-stars-data.json', text.length, 'bytes');
