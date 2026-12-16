// api/_kiReport.js
// Personalized Nine Star Ki report (PDF) for the paid report product.
// Pure functions plus a pdfkit renderer. No network access.
//
// The main Ki number depends on birth year only (11 minus the digit root of
// the Ki year; January 1 to Feb 3 belongs to the previous year). Gender does
// not change it.

const PDFDocument = require('pdfkit');
const DATA = require('./_ki-data.json');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function digitSum(n) { return String(n).split('').reduce((a, b) => a + Number(b), 0); }
function reduce9(n) { while (n > 9) n = digitSum(n); return n; }

function kiNumber(y, m, d) {
  const early = m < 2 || (m === 2 && d < 4);
  const eff = early ? y - 1 : y;
  const s = reduce9(digitSum(eff));
  return { k: reduce9(11 - s), eff, early, s };
}

function yearCenter(yr) { return reduce9(11 - reduce9(digitSum(yr))); }

function monthCenters(yr) {
  const c = yearCenter(yr);
  const start = [1, 4, 7].includes(c) ? 8 : ([2, 5, 8].includes(c) ? 2 : 5);
  return Array.from({ length: 12 }, (_, i) => ((((start - 1 - i) % 9) + 9) % 9) + 1);
}

function personalStar(person, center) {
  const k = (((person - 5) % 9) + 9) % 9;
  return ((center - 1 + k) % 9) + 1;
}

function relationKey(personEl, yearEl) {
  if (personEl === yearEl) return 'same';
  if (DATA.generates[yearEl] === personEl) return 'supports';
  if (DATA.generates[personEl] === yearEl) return 'drains';
  if (DATA.controls[yearEl] === personEl) return 'pressure';
  return 'mastery';
}

function typeName(n) { return DATA.types[String(n)].name; }
function namesOf(nums) { return nums.map((n) => `${n} ${typeName(n)}`).join(', '); }

function compat(n) {
  const el = DATA.types[String(n)].element;
  const feeds = Object.keys(DATA.generates).find((k) => DATA.generates[k] === el);
  const youFeed = DATA.generates[el];
  const pressures = Object.keys(DATA.controls).find((k) => DATA.controls[k] === el);
  const youSteer = DATA.controls[el];
  const kin = DATA.numbersByElement[el].filter((x) => x !== n);
  const rows = [
    ['Feeds your energy', DATA.numbersByElement[feeds], `${feeds} types support ${el.toLowerCase()}. Time with them often feels restoring.`],
    ['You feed them', DATA.numbersByElement[youFeed], `You tend to give energy to ${youFeed.toLowerCase()} types. Natural, but watch for imbalance.`],
    ['Friction and growth', DATA.numbersByElement[pressures], `${pressures} types challenge ${el.toLowerCase()}. Spark and stretch, with patience required.`],
    ['You steer', DATA.numbersByElement[youSteer], `You often take the lead with ${youSteer.toLowerCase()} types. Be careful not to dominate.`],
  ];
  if (kin.length) rows.push(['Kindred', kin, `Same element (${el.toLowerCase()}), so you understand each other quickly.`]);
  return rows;
}

function calcNote(birth) {
  const { k, eff, early, s } = kiNumber(birth.y, birth.m, birth.d);
  return `Birth year used: ${eff}${early ? ' (born before Feb 4, so the previous year applies)' : ''}. Digits reduce to ${s}. 11 minus ${s} gives ${11 - s}${11 - s > 9 ? `, which counts as ${k}` : ''}. Gender does not change the main number.`;
}

// ---------------------------------------------------------------- renderer
const C = { bg: '#fbf8f2', dark: '#0a0a12', ink: '#25222e', head: '#14122a', gold: '#b98a4e', goldLight: '#d4a574', brown: '#7a4f1b', rule: '#e4dccd', box: '#f3ecde', mute: '#5d5a6b' };

function renderReport({ n, name, birth, fy, note }) {
  return new Promise((resolve, reject) => {
    const T = DATA.types[String(n)];
    const el = T.element;
    const center = yearCenter(fy);
    const ps = personalStar(n, center);
    const YS = DATA.yearStar[String(ps)];
    const rel = relationKey(el, YS.el);

    const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, info: { Title: `Nine Star Ki ${n} ${T.name} Report`, Author: 'ORACELIS' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const W = doc.page.width; const H = doc.page.height;
    const L = 56; const CW = W - 112; const BOTTOM = H - 64;
    let paintBg = false;
    doc.on('pageAdded', () => {
      if (!paintBg) return;
      doc.save().rect(0, 0, W, H).fill(C.bg).restore();
      doc.x = L; doc.y = 56;
    });

    const need = (h) => { if (doc.y + h > BOTTOM) doc.addPage(); };
    const newPage = () => { doc.addPage(); };

    const h2 = (t) => {
      need(80);
      doc.font('Times-Bold').fontSize(20).fillColor(C.head).text(t, L, doc.y, { width: CW });
      const y = doc.y + 3;
      doc.moveTo(L, y).lineTo(L + CW, y).lineWidth(1.2).strokeColor(C.gold).stroke();
      doc.y = y + 12; doc.x = L;
    };
    const h3 = (t) => { need(60); doc.moveDown(0.4); doc.font('Times-Bold').fontSize(12.5).fillColor(C.brown).text(t, L, doc.y, { width: CW }); doc.moveDown(0.25); };
    const p = (t, o = {}) => { doc.font(o.italic ? 'Times-Italic' : 'Times-Roman').fontSize(o.size || 11.5).fillColor(o.color || C.ink).text(t, L, doc.y, { width: CW, lineGap: 3, paragraphGap: 6 }); };
    const noteText = (t) => p(t, { size: 9.5, color: C.mute, italic: true });
    const bullets = (arr) => { arr.forEach((t) => { need(24); doc.font('Times-Roman').fontSize(11.5).fillColor(C.ink).text('•', L + 4, doc.y, { continued: false, lineBreak: false }); doc.text(t, L + 18, doc.y, { width: CW - 18, lineGap: 2 }); doc.moveDown(0.2); }); doc.x = L; doc.moveDown(0.3); };
    const box = (label, t) => {
      const w = CW - 20; doc.font('Times-Roman').fontSize(11);
      const h = doc.heightOfString(`${label} ${t}`, { width: w, lineGap: 3 }) + 14;
      need(h + 8);
      const y = doc.y;
      doc.rect(L, y, CW, h).fill(C.box); doc.rect(L, y, 3, h).fill(C.gold);
      doc.fillColor(C.ink).font('Times-Bold').fontSize(11).text(label + ' ', L + 14, y + 7, { width: w, continued: true, lineGap: 3 });
      doc.font('Times-Roman').text(t, { lineGap: 3 });
      doc.y = y + h + 8; doc.x = L;
    };
    const table = (rows, widths) => {
      rows.forEach((r) => {
        let rh = 0;
        r.forEach((c, i) => { const txt = typeof c === 'string' ? c : c.t; const bold = i === 0 || (typeof c !== 'string' && c.b); doc.font(bold ? 'Times-Bold' : 'Times-Roman').fontSize(typeof c === 'string' ? 11 : (c.s || 11)); rh = Math.max(rh, doc.heightOfString(txt, { width: widths[i] - 10, lineGap: 2 })); });
        rh += 10; need(rh);
        const y = doc.y; let x = L;
        r.forEach((c, i) => {
          const txt = typeof c === 'string' ? c : c.t; const bold = i === 0 || (typeof c !== 'string' && c.b);
          doc.font(bold ? 'Times-Bold' : 'Times-Roman').fontSize(typeof c === 'string' ? 11 : (c.s || 11)).fillColor(i === 0 ? C.brown : (typeof c !== 'string' && c.m ? C.mute : C.ink)).text(txt, x + 5, y + 5, { width: widths[i] - 10, lineGap: 2 });
          x += widths[i];
        });
        doc.moveTo(L, y + rh).lineTo(L + CW, y + rh).lineWidth(0.6).strokeColor(C.rule).stroke();
        doc.y = y + rh; doc.x = L;
      });
      doc.moveDown(0.6);
    };
    const twoCols = (t1, a1, t2, a2) => {
      doc.font('Times-Roman').fontSize(11.5);
      const cw = CW / 2 - 8;
      const hh = (arr) => arr.reduce((s, t) => s + doc.heightOfString(t, { width: cw - 14, lineGap: 2 }) + 3, 0) + 22;
      const h = Math.max(hh(a1), hh(a2)); need(h);
      const y = doc.y;
      [[t1, a1, L], [t2, a2, L + CW / 2 + 8]].forEach(([t, arr, x]) => {
        doc.font('Times-Bold').fontSize(12.5).fillColor(C.brown).text(t, x, y, { width: cw });
        let yy = doc.y + 3;
        arr.forEach((s) => { doc.font('Times-Roman').fontSize(11.5).fillColor(C.ink).text('•', x + 2, yy, { lineBreak: false }); doc.text(s, x + 14, yy, { width: cw - 14, lineGap: 2 }); yy = doc.y + 3; });
      });
      doc.y = y + h; doc.x = L;
    };
    const writeLines = (k) => { for (let i = 0; i < k; i++) { need(26); const y = doc.y + 18; doc.moveTo(L, y).lineTo(L + CW, y).lineWidth(0.6).strokeColor('#cfc6b4').stroke(); doc.y = y + 4; } doc.moveDown(0.3); };
    const bigNum = (num, title, tag) => {
      need(70); const y = doc.y;
      doc.font('Times-Roman').fontSize(46).fillColor(C.gold).text(String(num), L, y, { width: 56, align: 'center', lineBreak: false });
      doc.font('Times-Bold').fontSize(15).fillColor(C.head).text(title, L + 70, y + 8, { width: CW - 70 });
      doc.font('Times-Roman').fontSize(10.5).fillColor(C.brown).text(tag, L + 70, doc.y + 2, { width: CW - 70 });
      doc.y = y + 62; doc.x = L;
    };

    // ---- cover
    doc.rect(0, 0, W, H).fill(C.dark);
    doc.font('Times-Roman').fontSize(13).fillColor(C.goldLight).text('O R A C E L I S', 68, 84, { characterSpacing: 2 });
    doc.circle(W - 170, 270, 78).lineWidth(2.5).strokeColor(C.goldLight).stroke();
    doc.font('Times-Roman').fontSize(88).fillColor(C.goldLight).text(String(n), W - 248, 228, { width: 156, align: 'center', lineBreak: false });
    doc.font('Times-Bold').fontSize(34).fillColor('#e8e4f0').text(`Nine Star Ki ${n}: ${T.name}`, 68, 470, { width: W - 150, lineGap: 4 });
    doc.font('Times-Roman').fontSize(15).fillColor('#c9c5d6').text(`Your personal profile and ${fy} forecast`, 68, doc.y + 12, { width: W - 150 });
    const meta = [name ? `Prepared for ${name}` : 'Your personal report'];
    if (birth) meta.push(`Born ${MONTHS[birth.m - 1]} ${birth.d}, ${birth.y}`);
    meta.push(`Generated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' })}`);
    doc.font('Times-Roman').fontSize(11).fillColor('#a8a4b8').text(meta.join('\n'), 68, doc.y + 30, { lineGap: 5 });

    // ---- 1 glance + core
    paintBg = true; newPage();
    h2('1. Your number at a glance');
    bigNum(n, T.name, `${el}  |  ${T.tag}`);
    p(T.summary);
    table([['At your best', T.best], ['Under stress', T.stress]], [110, CW - 110]);
    box('How your number was found.', note);
    doc.moveDown(0.8);
    h2('Your core nature');
    T.core.forEach((t) => p(t));
    twoCols('Strengths', T.strengths, 'Challenges', T.challenges);
    h3('Your growth edge'); p(T.growth);

    // ---- 2 work money rhythm
    newPage(); h2('2. Work, money, and daily rhythm');
    p(T.work); h3('Fields that often fit'); bullets(T.careers);
    h3('Your money pattern'); p(T.money); h3('Money habits to build'); bullets(T.money_tips);
    h3('Daily rhythm and lifestyle'); p(T.life); bullets(T.rhythm);
    noteText('Food and lifestyle notes are traditional symbolism, not medical advice.');

    // ---- 3 love
    newPage(); h2('3. Love and relationships');
    p(T.love); h3('What you need'); bullets(T.love_needs);
    h3('How the numbers tend to mix');
    table(compat(n).map(([t, nums, why]) => [t, [namesOf(nums), why].join('\n')]), [120, CW - 120]);
    noteText('These are tendencies from the traditional element cycle. Any pairing can work with awareness and care.');

    // ---- 4 forecast
    newPage(); h2(`4. Your ${fy} forecast`);
    p(`In Nine Star Ki, each year has its own central star, and it shifts the energy of every number. In ${fy} the central star is ${center} ${typeName(center)}. For your number, the star that lands in your position is ${ps} ${typeName(ps)}.`);
    bigNum(ps, YS.title, YS.el);
    p(YS.summary);
    box(`How it meets your ${el.toLowerCase()} nature.`, DATA.relation[rel]);
    twoCols('Opportunities', YS.opp, 'Cautions', YS.caution);
    h3('Guidance for the year'); p(YS.advice);
    h3('Four areas to focus on');
    const A = DATA.areas[String(ps)];
    table([['Work', A[0]], ['Money', A[1]], ['Relationships', A[2]], ['Wellbeing', A[3]]], [110, CW - 110]);
    noteText('Forecasts follow traditional Nine Star Ki symbolism. Sources vary in detail. Use this as a reflection tool, not a prediction.');

    // ---- 5 monthly
    newPage(); h2('5. Month by month');
    p('Each month also has a central star, which changes the star that lands in your position. Months follow the solar calendar, so each starts a few days into the calendar month.');
    const mc = monthCenters(fy);
    table([[{ t: 'Month', b: true }, { t: 'Your star', b: true }, { t: 'Theme', b: true }]].concat(DATA.monthLabels.map(([lab, from], i) => {
      const st = personalStar(n, mc[i]);
      return [`${lab} ${i < 11 ? fy : fy + 1}\n${from}`, { t: `${st} ${typeName(st)}`, b: true }, DATA.monthNote[String(st)]];
    })), [110, 140, CW - 250]);
    noteText('Traditional symbolism. Sources vary, so treat this as a prompt for planning and reflection.');

    // ---- 6 worksheet + about
    newPage(); h2('6. Reflection worksheet');
    p('Take twenty minutes with these. Write the first honest answer, not the polished one.');
    T.reflect.forEach((q) => { need(80); doc.font('Times-Bold').fontSize(11.5).fillColor(C.ink).text(q, L, doc.y, { width: CW }); writeLines(3); });
    h3(`My three intentions for ${fy}`); writeLines(3);
    need(140); doc.moveDown(1); h2('About this report');
    p('Nine Star Ki (Kyusei Kigaku) is a traditional East Asian system that links birth year to one of nine numbers, each with an element and a set of themes. This report is offered for reflection and entertainment. It is not medical, financial, legal, or psychological advice, and it does not predict events.');
    p('Find your number any time at oracelis.app/nine-star-ki/ and explore the other eight types.');
    noteText(`© ${new Date().getFullYear()} ORACELIS. For personal use.`);
    doc.end();
  });
}

module.exports = { kiNumber, yearCenter, monthCenters, personalStar, calcNote, renderReport, MONTHS };
