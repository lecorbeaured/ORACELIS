// api/_kiDeepDive.js
// Premium "Deep Dive" Nine Star Ki report (about 13 pages), one written guide per number 1-9.
// Content lives in api/_ki-deep-data.json (built from scripts/deep-content/*.js by scripts/build-deep-data.js).
// Reuses the standard report's star math so the forecast and month table always agree.

const PDFDocument = require('pdfkit');
const K = require('./_kiReport');
const DATA = require('./_ki-data.json');
const { kiStars, relate } = require('./_kiStars');
const STARS = require('./_ki-stars-data.json');

const DEEP = require('./_ki-deep-data.json');
const { yearCenter, monthCenters, personalStar, MONTHS } = K;
const typeName = (n) => DATA.types[String(n)].name;

// ------------------------------------------------------------------ renderer
const C = { bg: '#fbf8f2', dark: '#0a0a12', ink: '#25222e', head: '#14122a', gold: '#b98a4e', goldLight: '#d4a574', brown: '#7a4f1b', rule: '#e4dccd', box: '#f3ecde', mute: '#5d5a6b' };

function relationKey(personEl, yearEl) {
  if (personEl === yearEl) return 'same';
  if (DATA.generates[yearEl] === personEl) return 'supports';
  if (DATA.generates[personEl] === yearEl) return 'drains';
  if (DATA.controls[yearEl] === personEl) return 'pressure';
  return 'mastery';
}

function renderDeepDive({ n, name, birth, fy, note }) {
  const D = DEEP[n];
  if (!D) throw new Error(`Deep dive not written for number ${n} yet`);
  return new Promise((resolve, reject) => {
    const T = DATA.types[String(n)];
    const el = T.element;
    const center = yearCenter(fy);
    const ps = personalStar(n, center);
    const YS = DATA.yearStar[String(ps)];
    const rel = relationKey(el, YS.el);

    const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, info: { Title: `Nine Star Ki ${n} ${T.name} Deep Dive`, Author: 'ORACELIS' } });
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
      need(110);
      if (doc.y > 70) doc.moveDown(0.8);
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
        r.forEach((c, i) => { const txt = typeof c === 'string' ? c : c.t; const bold = i === 0 || (typeof c !== 'string' && c.b); doc.font(bold ? 'Times-Bold' : 'Times-Roman').fontSize(11); rh = Math.max(rh, doc.heightOfString(txt, { width: widths[i] - 10, lineGap: 2 })); });
        rh += 10; need(rh);
        const y = doc.y; let x = L;
        r.forEach((c, i) => {
          const txt = typeof c === 'string' ? c : c.t; const bold = i === 0 || (typeof c !== 'string' && c.b);
          doc.font(bold ? 'Times-Bold' : 'Times-Roman').fontSize(11).fillColor(i === 0 ? C.brown : C.ink).text(txt, x + 5, y + 5, { width: widths[i] - 10, lineGap: 2 });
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
    doc.font('Times-Roman').fontSize(12).fillColor(C.goldLight).text('D E E P   D I V E', 68, 430, { characterSpacing: 2 });
    doc.font('Times-Bold').fontSize(34).fillColor('#e8e4f0').text(`Nine Star Ki ${n}: ${T.name}`, 68, 456, { width: W - 150, lineGap: 4 });
    doc.font('Times-Roman').fontSize(15).fillColor('#c9c5d6').text(`Your complete personal guide, with a nine-year map from ${fy}`, 68, doc.y + 12, { width: W - 150 });
    const meta = [name ? `Prepared for ${name}` : 'Your personal report'];
    if (birth) meta.push(`Born ${MONTHS[birth.m - 1]} ${birth.d}, ${birth.y}`);
    meta.push(`Generated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' })}`);
    doc.font('Times-Roman').fontSize(11).fillColor('#a8a4b8').text(meta.join('\n'), 68, doc.y + 30, { lineGap: 5 });

    // ---- contents + 1 glance
    paintBg = true; newPage();
    h2('Inside this guide');
    table([
      ['1', 'Your number in depth: symbolism and its two faces'],
      ['2', 'Your three stars: year, month, and behavior'],
      ['3', 'Your personality in layers, and three patterns to work with'],
      ['4', 'Work and career'],
      ['5', 'Money'],
      ['6', 'Love and relationships, with all nine pairings'],
      ['7', 'Daily rhythm and seasons'],
      ['8', 'The turning-point playbook'],
      ['9', `Your nine-year map, ${fy} to ${fy + 8}`],
      ['10', `Your ${fy} forecast, month by month`],
      ['11', 'A 30-day practice plan and reflection worksheet'],
    ], [40, CW - 40]);
    box('How your number was found.', note);
    newPage();
    h2(`1. ${T.name} in depth`);
    bigNum(n, T.name, `${el}  |  ${T.tag}`);
    D.intro.forEach((t) => p(t));
    h3('Symbols at a glance');
    table(D.symbols, [130, CW - 130]);
    twoCols('Strengths', T.strengths, 'Challenges', T.challenges);


    // ---- 2 three stars
    h2('2. Your three stars');
    const ST = kiStars(birth.y, birth.m, birth.d);
    const cEl = DATA.types[String(ST.c)].element;
    const eEl = DATA.types[String(ST.e)].element;
    const lab = DATA.monthLabels[ST.idx];
    p(`Nine Star Ki reads more than your birth year. Your year star is your core. Your month star describes your inner, instinctive self. Your behavior star describes how you tend to act and come across. Written as year, month, behavior, yours is ${ST.p}.${ST.c}.${ST.e}.`);
    table([
      [{ t: 'Star', b: true }, { t: 'Yours', b: true }, { t: 'What it describes', b: true }],
      ['Year star', `${n} ${T.name} (${el})`, 'Your core nature and long-term pattern.'],
      ['Month star', `${ST.c} ${typeName(ST.c)} (${cEl})`, 'Your inner life: feelings, instincts, and how you react in private.'],
      ['Behavior star', `${ST.e} ${typeName(ST.e)} (${eEl})`, 'Your outward style: how you act and the first impression you make.'],
    ], [100, 170, CW - 270]);
    h3(`Your month star: ${ST.c} ${typeName(ST.c)}`);
    p(STARS.character[ST.c].inner);
    box('What you need.', STARS.character[ST.c].needs);
    box('Under stress.', STARS.character[ST.c].stress);
    h3(`Your behavior star: ${ST.e} ${typeName(ST.e)}`);
    p(STARS.energetic[ST.e].outer);
    box('Often misread as.', STARS.energetic[ST.e].misread);
    box('Try this.', STARS.energetic[ST.e].tip);
    h3('How your three stars work together');
    p(STARS.blend[relate(cEl, el)]);
    p(STARS.mask[relate(eEl, el)]);
    const elems = [el, cEl, eEl];
    p(new Set(elems).size === 1 ? `All three of your stars are ${el.toLowerCase()}, so this element runs strongly through you. Lean on its strengths and watch its blind spots.` : `Your three stars carry these elements: ${elems.map((x) => x.toLowerCase()).join(', ')}. The mix is part of why two people with the same year number can feel so different.`);
    box('How these were found.', `Your birthday falls in the solar month that starts ${lab[1].replace('from ', '')}, which gives the month star. The behavior star is worked out from your year and month stars. ${ST.near ? 'Your birthday is within a day of a solar month change. If you were born close to the turn, check your exact birth time against a solar-term table, because your month star could be the neighboring one. ' : ''}Some schools use only the year and month stars, and the behavior star is a Western addition, so treat it as a lens for reflection.`);

    // ---- 3 layers
    h2('3. Your personality in layers');
    table(D.layers, [130, CW - 130]);
    h3('Three patterns to work with');
    D.patterns.forEach(([t, what, tryIt]) => {
      need(110);
      doc.font('Times-Bold').fontSize(12).fillColor(C.head).text(t, L, doc.y, { width: CW }); doc.moveDown(0.15);
      p(what);
      box('Try this.', tryIt);
    });

    // ---- 3 work
    h2('4. Work and career');
    p(D.work.style);
    h3('Fields that often fit'); bullets(D.work.fits);
    h3('Common pitfalls'); bullets(D.work.pitfalls);
    h3('Three working rules'); bullets(D.work.rules);

    // ---- 4 money
    h2('5. Money');
    p(D.money.pattern); p(D.money.risk);
    h3('Habits to build'); bullets(D.money.habits);
    h3('Yearly money review: three questions'); bullets(D.money.review);
    noteText('This is reflection based on traditional symbolism. It is not financial advice.');

    // ---- 5 love
    h2('6. Love and relationships');
    p(D.love.how);
    h3('What you need'); bullets(D.love.needs);
    h3('How you handle conflict'); p(D.love.conflict);
    h3('Habits that help'); bullets(D.love.tips);
    h3('How all nine numbers tend to pair with you');
    table(Object.keys(D.love.mix).map((k) => [`${k} ${typeName(k)}`, D.love.mix[k]]), [130, CW - 130]);
    noteText('These are tendencies from the traditional element cycle. Any pairing can work with awareness and care.');

    // ---- 6 rhythm
    h2('7. Daily rhythm and seasons');
    p(D.rhythm.intro, { italic: true, color: C.mute, size: 10.5 });
    bullets(D.rhythm.daily);
    box('Your season.', D.rhythm.seasons);

    // ---- 7 turning playbook
    h2('8. The turning-point playbook');
    p('Every number meets a turning point in its own way. These are the early signs and the steps that tend to fit yours, so you can act before a hard stretch arrives.');
    h3('Early signs'); bullets(D.turning.signs);
    h3('Five steps through a turn');
    table(D.turning.steps.map(([t, d], i) => [`${i + 1}. ${t}`, d]), [150, CW - 150]);

    // ---- 8 nine-year map
    newPage(); h2(`9. Your nine-year map, ${fy} to ${fy + 8}`);
    p('In this system, the same nine stars rotate through your position over a nine-year cycle. Knowing which star lands on you each year lets you plan: some years favor building, some favor rest, and one tends to bring the turn.');
    const rows = [[{ t: 'Year', b: true }, { t: 'Your star', b: true }, { t: 'What the year favors', b: true }]];
    let turnYear = null;
    for (let y = fy; y <= fy + 8; y++) {
      const star = personalStar(n, yearCenter(y));
      const ys = DATA.yearStar[String(star)];
      if (star === n) turnYear = y;
      rows.push([String(y), `${star} ${typeName(star)}`, `${ys.title}. ${ys.summary}`]);
    }
    table(rows, [60, 150, CW - 210]);
    if (turnYear) box('Your turning-point year.', `In this cycle, the star that matches your own number lands on you in ${turnYear}. Traditionally this is a year to return to your center, review your foundations, and start the next layer with clarity.`);
    else box('Reading the map.', 'Use the map for pacing. Put big builds in years that favor action, and use quieter years for review and consolidation.');
    noteText('Forecasts follow traditional Nine Star Ki symbolism. Sources vary in detail. Use this as a reflection tool, not a prediction.');

    // ---- 9 forecast
    newPage(); h2(`10. Your ${fy} forecast`);
    p(`In ${fy} the central star is ${center} ${typeName(center)}. For your number, the star that lands in your position is ${ps} ${typeName(ps)}.`);
    bigNum(ps, YS.title, YS.el);
    p(YS.summary);
    box(`How it meets your ${el.toLowerCase()} nature.`, DATA.relation[rel]);
    twoCols('Opportunities', YS.opp, 'Cautions', YS.caution);
    h3('Guidance for the year'); p(YS.advice);
    const A = DATA.areas[String(ps)];
    h3('Four areas to focus on');
    table([['Work', A[0]], ['Money', A[1]], ['Relationships', A[2]], ['Wellbeing', A[3]]], [110, CW - 110]);

    newPage(); h2(`Month by month, ${fy}`);
    p('Each month has its own central star. The right-hand column gives a practical action for your number in that month. Months follow the solar calendar, so each starts a few days into the calendar month.');
    const mc = monthCenters(fy);
    table([[{ t: 'Month', b: true }, { t: 'Your star', b: true }, { t: 'Suggested focus for you', b: true }]].concat(DATA.monthLabels.map(([lab, from], i) => {
      const st = personalStar(n, mc[i]);
      return [`${lab} ${i < 11 ? fy : fy + 1}\n${from}`, { t: `${st} ${typeName(st)}`, b: true }, D.starAction[st]];
    })), [110, 140, CW - 250]);

    // ---- 10 plan + worksheet
    newPage(); h2('11. A 30-day practice plan');
    table(D.plan, [110, CW - 110]);
    h2('Reflection worksheet');
    p('Take twenty minutes. Write the first honest answer, not the polished one.');
    D.reflect.forEach((q) => { need(80); doc.font('Times-Bold').fontSize(11.5).fillColor(C.ink).text(q, L, doc.y, { width: CW }); writeLines(3); });
    h3(`My three intentions for ${fy}`); writeLines(3);

    need(150); doc.moveDown(1); h2('About this report');
    p('Nine Star Ki (Kyusei Kigaku) is a traditional East Asian system that links birth year to one of nine numbers, each with an element and a set of themes. This report is offered for reflection and entertainment. It is not medical, financial, legal, or psychological advice, and it does not predict events.');
    p('Find your number any time at oracelis.app/nine-star-ki/ and explore the other eight types.');
    noteText(`© ${new Date().getFullYear()} ORACELIS. For personal use.`);
    doc.end();
  });
}

module.exports = { renderDeepDive };
