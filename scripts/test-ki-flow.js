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
  assert.ok(lastSessionArgs.success_url.endsWith('/nine-star-ki/thanks/'));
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

  console.log(`\n${n} checks passed`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
