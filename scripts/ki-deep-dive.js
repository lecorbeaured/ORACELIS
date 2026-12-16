// CLI: node scripts/ki-deep-dive.js [year] [month] [day] [name] [out.pdf]
const fs = require('fs');
const path = require('path');
const { kiNumber, calcNote } = require('../api/_kiReport');
const { renderDeepDive } = require('../api/_kiDeepDive');
const [y = 1983, m = 5, d = 12, name = 'Mollah', out = path.join(__dirname, '..', 'sample-deep-dive.pdf')] = process.argv.slice(2);
const birth = { y: +y, m: +m, d: +d };
const { k } = kiNumber(birth.y, birth.m, birth.d);
renderDeepDive({ n: k, name, birth, fy: 2027, note: calcNote(birth) }).then((buf) => { fs.writeFileSync(out, buf); console.log('wrote', out, 'type', k, buf.length, 'bytes'); }).catch((e) => { console.error(e); process.exit(1); });
