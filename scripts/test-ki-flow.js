// Offline tests for the Ki report sale: checkout, webhook, fulfilment, PDF.
// Run: node scripts/test-ki-flow.js   (no network, no real keys)
const assert = require('assert');
const { Readable } = require('stream');
process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_testsecret';
delete process.env.UPSTASH_REDIS_REST_URL;

// ---- stub the Stripe SDK for checkout (capture the session args)
const realStripe = require('stripe');
let lastSessionArgs = null;
const stripeStub = Object.assign(function () {
  return { checkout: { sessions: { create: async (a) => { lastSessionArgs = a; return { url: 'https://checkout.stripe.com/c/pay/test' }; } } }, webhooks: realStripe('sk_test_dummy').webhooks };
}, realStripe);
require.cache[require.resolve('stripe')].exports = stripeStub;

const checkout = require('../api/ki-checkout');
const webhook = require('../api/ki-webhook');
const fulfil = require('../api/_kiFulfill');

function mockRes() { const r = { code: 200, body: null, headers: {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; }, send(b) { r.body = b; return r; }, setHeader(k, v) { r.headers[k] = v; } }; return r; }
function mockReq(body, extra = {}) { return Object.assign({ method: 'POST', headers: {}, body, socket: { remoteAddress: '1.1.1.1' } }, extra); }

// fake redis with SET NX semantics
function fakeRedis() { const m = new Map(); return { m, async set(k, v, o) { if (o && o.nx && m.has(k)) return null; m.set(k, v); return 'OK'; }, async del(k) { m.delete(k); } }; }

(async () => {
  let n = 0; const ok = (name) => { n++; console.log('ok', name); };

  // ---- checkout
  let r = mockRes(); await checkout(mockReq({ year: 1983, month: 6, day: 10, email: 'a@b.com', name: 'Alex <b>Rivera' }), r);
  assert.strictEqual(r.code, 200); assert.ok(r.body.url.startsWith('https://checkout.stripe.com'));
  assert.strictEqual(lastSessionArgs.line_items[0].price_data.unit_amount, 2600);
  assert.strictEqual(lastSessionArgs.metadata.product, 'ki_report');
  assert.strictEqual(lastSessionArgs.metadata.y, '1983'); assert.strictEqual(lastSessionArgs.metadata.name, 'Alex bRivera');
  assert.strictEqual(lastSessionArgs.customer_email, 'a@b.com');
  assert.ok(lastSessionArgs.success_url.includes('/nine-star-ki/thanks/?tier=standard&sid={CHECKOUT_SESSION_ID}'));
  ok('checkout creates a $26 session with metadata');

  process.env.STRIPE_PRICE_KI_REPORT = 'price_test_abc';
  r = mockRes(); await checkout(mockReq({ year: 1990, month: 3, day: 3, email: 'c@d.com' }), r);
  assert.strictEqual(lastSessionArgs.line_items[0].price, 'price_test_abc'); assert.strictEqual(lastSessionArgs.line_items[0].price_data, undefined);
  delete process.env.STRIPE_PRICE_KI_REPORT; ok('checkout uses the catalog price id when set');

  r = mockRes(); await checkout(mockReq({ year: 1983, month: 2, day: 31, email: 'a@b.com' }), r); assert.strictEqual(r.code, 400); ok('checkout rejects impossible date');
  r = mockRes(); await checkout(mockReq({ year: 1983, month: 6, day: 10, email: 'nope' }), r); assert.strictEqual(r.code, 400); ok('checkout rejects bad email');
  r = mockRes(); await checkout({ method: 'GET', headers: {}, socket: {} }, r); assert.strictEqual(r.code, 405); ok('checkout rejects GET');

  // ---- fulfilment
  const redis = fakeRedis(); const sent = [];
  fulfil.deps.redis = () => redis;
  fulfil.deps.send = async (p) => { sent.push(p); return { data: { id: 'x' }, error: null }; };
  const session = { id: 'cs_test_1', payment_status: 'paid', customer_details: { email: 'buyer@example.com' }, metadata: { product: 'ki_report', y: '1983', m: '6', d: '10', fy: '2027', name: 'Sample Reader' } };

  let out = await fulfil.fulfillKiSession(session);
  assert.strictEqual(out.sent, true); assert.strictEqual(out.k, 8); assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].to, 'buyer@example.com'); assert.ok(sent[0].subject.includes('8 White Mountain'));
  assert.strictEqual(sent[0].attachments[0].content.slice(0, 4).toString(), '%PDF'); assert.ok(sent[0].attachments[0].content.length > 8000);
  ok('fulfilment emails an 8 White Mountain PDF');

  out = await fulfil.fulfillKiSession(session); assert.strictEqual(out.duplicate, true); assert.strictEqual(sent.length, 1); ok('duplicate delivery sends nothing');
  out = await fulfil.fulfillKiSession({ ...session, id: 'cs_2', payment_status: 'unpaid' }); assert.ok(out.skipped); ok('unpaid session skipped');
  out = await fulfil.fulfillKiSession({ ...session, id: 'cs_3', metadata: { product: 'other' } }); assert.ok(out.skipped); ok('other products skipped');

  // January birthday uses the previous Ki year (1983 Jan 10 -> 1982 -> 9), same for any gender
  out = await fulfil.fulfillKiSession({ ...session, id: 'cs_4', metadata: { ...session.metadata, m: '1', d: '10' } }); assert.strictEqual(out.k, 9); ok('Jan 10 1983 is type 9');

  // email failure releases the claim, then retry succeeds
  let fail = true; fulfil.deps.send = async (p) => (fail ? { data: null, error: { message: 'boom' } } : (sent.push(p), { data: {}, error: null }));
  const s5 = { ...session, id: 'cs_5' };
  await assert.rejects(() => fulfil.fulfillKiSession(s5)); assert.ok(!redis.m.has('ki:sent:cs_5'));
  fail = false; out = await fulfil.fulfillKiSession(s5); assert.strictEqual(out.sent, true); ok('failed send is retryable');

  // ---- webhook (real Stripe signature verification)
  const Stripe = realStripe('sk_test_dummy');
  const evt = { id: 'evt_1', object: 'event', type: 'checkout.session.completed', data: { object: { ...session, id: 'cs_web_1' } } };
  const payload = JSON.stringify(evt);
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
  const mk = (body, sig) => { const q = Readable.from([Buffer.from(body)]); q.method = 'POST'; q.headers = { 'stripe-signature': sig }; return q; };
  const before = sent.length;
  r = mockRes(); await webhook(mk(payload, header), r); assert.strictEqual(r.code, 200); assert.strictEqual(r.body.sent, true); assert.strictEqual(sent.length, before + 1); ok('webhook with valid signature delivers');
  r = mockRes(); await webhook(mk(payload, 't=1,v1=bad'), r); assert.strictEqual(r.code, 400); ok('webhook rejects bad signature');
  r = mockRes(); await webhook(mk(payload.replace('1983', '1984'), header), r); assert.strictEqual(r.code, 400); ok('webhook rejects tampered body');
  const other = JSON.stringify({ ...evt, id: 'evt_2', type: 'charge.succeeded' });
  r = mockRes(); await webhook(mk(other, Stripe.webhooks.generateTestHeaderString({ payload: other, secret: process.env.STRIPE_WEBHOOK_SECRET })), r); assert.strictEqual(r.code, 200); ok('webhook ignores other events');
  fulfil.deps.send = async () => ({ data: null, error: { message: 'down' } });
  const evt3 = JSON.stringify({ ...evt, id: 'evt_3', data: { object: { ...session, id: 'cs_web_3' } } });
  r = mockRes(); await webhook(mk(evt3, Stripe.webhooks.generateTestHeaderString({ payload: evt3, secret: process.env.STRIPE_WEBHOOK_SECRET })), r); assert.strictEqual(r.code, 500); ok('webhook returns 500 on failed send so Stripe retries');

  // ---- $35 Deep Dive tier
  r = mockRes(); await checkout(mockReq({ year: 1983, month: 6, day: 10, email: 'a@b.com', tier: 'deep' }), r);
  assert.strictEqual(r.code, 200); assert.strictEqual(lastSessionArgs.line_items[0].price_data.unit_amount, 3500); assert.strictEqual(lastSessionArgs.metadata.tier, 'deep');
  assert.ok(lastSessionArgs.line_items[0].price_data.product_data.name.includes('Deep Dive')); ok('deep checkout creates a $35 session tagged tier=deep');
  process.env.STRIPE_PRICE_KI_DEEP = 'price_deep_abc';
  r = mockRes(); await checkout(mockReq({ year: 1990, month: 3, day: 3, email: 'c@d.com', tier: 'deep' }), r);
  assert.strictEqual(lastSessionArgs.line_items[0].price, 'price_deep_abc'); assert.strictEqual(lastSessionArgs.line_items[0].price_data, undefined);
  r = mockRes(); await checkout(mockReq({ year: 1990, month: 3, day: 3, email: 'c@d.com' }), r);
  assert.strictEqual(lastSessionArgs.line_items[0].price_data.unit_amount, 2600); assert.strictEqual(lastSessionArgs.metadata.tier, 'standard');
  r = mockRes(); await checkout(mockReq({ year: 1990, month: 3, day: 3, email: 'c@d.com', tier: 'bogus' }), r);
  assert.strictEqual(lastSessionArgs.metadata.tier, 'standard'); assert.strictEqual(lastSessionArgs.line_items[0].price_data.unit_amount, 2600);
  delete process.env.STRIPE_PRICE_KI_DEEP; ok('deep uses its own price id; standard and unknown tiers stay $26');

  fulfil.deps.send = async (p) => { sent.push(p); return { data: { id: 'x' }, error: null }; };
  const kiYears = {}; for (let y = 1950; y < 1970; y++) { const k = require('../api/_kiReport').kiNumber(y, 6, 15).k; if (!kiYears[k]) kiYears[k] = y; }
  for (let k = 1; k <= 9; k++) {
    const before2 = sent.length;
    const o = await fulfil.fulfillKiSession({ id: 'cs_deep_' + k, payment_status: 'paid', customer_details: { email: 'deep@example.com' }, metadata: { product: 'ki_report', tier: 'deep', y: String(kiYears[k]), m: '6', d: '15', fy: '2027', name: 'Deep Reader' } });
    assert.strictEqual(o.sent, true); assert.strictEqual(o.k, k); assert.strictEqual(o.tier, 'deep');
    const mail = sent[before2]; const buf = mail.attachments[0].content;
    assert.ok(mail.subject.includes('Deep Dive')); assert.ok(/Deep-Dive\.pdf$/.test(mail.attachments[0].filename)); assert.strictEqual(buf.slice(0, 4).toString(), '%PDF'); assert.ok(buf.length > 20000);
    assert.ok((buf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length >= 12);
  }
  ok('deep fulfilment emails a 13 page PDF for every number 1 to 9');
  out = await fulfil.fulfillKiSession({ ...session, id: 'cs_std_after' }); assert.strictEqual(out.tier, 'standard'); assert.ok(!sent[sent.length - 1].subject.includes('Deep Dive')); ok('standard report is unchanged by the new tier');

  {
    const kiSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'nine-star-ki', 'ki.js'), 'utf8');
    assert.ok(!/function\(ev\)\s*\{/.test(kiSrc), 'a handler parameter named ev would shadow the GA helper ev()');
    ok('ki.js has no handler parameter shadowing the GA helper ev()');
  }


  // ---- month star and behavior star
  {
    const server = require('../api/_kiStars');
    const client = require('../nine-star-ki/ki.js');
    const { personalStar } = require('../api/_kiReport');
    // four worked examples published with an independent calculator (year.month.behavior)
    [[1986, 3, 15, '5.1.9'], [1972, 8, 15, '1.2.4'], [2000, 1, 10, '1.6.9'], [1995, 11, 9, '5.2.8']].forEach(([y, m, d, want]) => {
      const t = server.kiStars(y, m, d); assert.strictEqual([t.p, t.c, t.e].join('.'), want, `${y}-${m}-${d}`);
    });
    ok('month and behavior stars match four published worked examples');
    // browser copy equals server copy on every date 1900 to 2100, and the maths holds together
    let days = 0;
    for (let y = 1900; y <= 2100; y++) {
      const prev = {};
      for (let m = 1; m <= 12; m++) {
        for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
          const a = server.kiStars(y, m, d), b = client.kiStars(y, m, d);
          assert.deepStrictEqual(b, a, `client and server differ on ${y}-${m}-${d}`);
          assert.ok(a.p >= 1 && a.p <= 9 && a.c >= 1 && a.c <= 9 && a.e >= 1 && a.e <= 9);
          // the behavior star is the home square of wherever the year star lands in the month chart
          assert.strictEqual(personalStar(a.e, a.c), a.p, `behavior star definition on ${y}-${m}-${d}`);
          days++;
        }
      }
    }
    assert.strictEqual(days, 73414);
    ok('browser and server star maths agree on every date from 1900 to 2100');
    // month stars step down by one each solar month, including across the year boundary
    const { monthIndex } = server;
    for (let y = 1901; y <= 2099; y++) {
      const seq = [[2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7], [1, 6]].map(([m, d]) => server.kiStars(m === 1 ? y + 1 : y, m, d).c);
      for (let i = 1; i < 12; i++) assert.strictEqual(seq[i], ((seq[i - 1] - 2 + 9) % 9) + 1, `month step ${i} in ${y}`);
      const nextFeb = server.kiStars(y + 1, 2, 4).c; assert.strictEqual(nextFeb, ((seq[11] - 2 + 9) % 9) + 1, `Jan to Feb across ${y}`);
    }
    assert.strictEqual(monthIndex(1, 5), 10); assert.strictEqual(monthIndex(1, 6), 11); assert.strictEqual(monthIndex(2, 3), 11); assert.strictEqual(monthIndex(2, 4), 0);
    ok('month stars descend one per solar month, continuing across the year boundary');
    const fs2 = require('fs'), path2 = require('path');
    const stars = require('../api/_ki-stars-data.json');
    for (let n = 1; n <= 9; n++) assert.ok(stars.character[n].inner && stars.character[n].needs && stars.character[n].stress && stars.energetic[n].outer && stars.energetic[n].misread && stars.energetic[n].tip);
    const kiSrc2 = fs2.readFileSync(path2.join(__dirname, '..', 'nine-star-ki', 'ki.js'), 'utf8');
    assert.ok(kiSrc2.includes('/api/subscribe') && kiSrc2.includes('ki_stars_unlock') && kiSrc2.includes('ki_stars_unlocked'));
    assert.ok(!/[\u2014\u2013]/.test(kiSrc2), 'ki.js contains a dash');
    ok('star copy is complete and the email unlock is wired in ki.js');
  }

  console.log(`\n${n} checks passed`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
