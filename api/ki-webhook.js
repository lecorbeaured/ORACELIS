// api/ki-webhook.js
// Stripe webhook: when a Ki report checkout completes, generate the PDF and email it.
//
// Setup (once):
//   1. Create the endpoint (test mode first), then copy the signing secret it returns:
//        curl https://api.stripe.com/v1/webhook_endpoints -u "$STRIPE_SECRET_KEY:" \
//          -d url=https://oracelis.app/api/ki-webhook \
//          -d "enabled_events[]=checkout.session.completed"
//   2. In Vercel, set STRIPE_WEBHOOK_SECRET to that whsec_... value.
//
// Env: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY, UPSTASH_REDIS_REST_URL/TOKEN

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { fulfillKiSession } = require('./_kiFulfill');

// Read the request stream FIRST and never touch req.body beforehand: on Vercel, req.body is a lazy
// getter that parses (and consumes) the stream the moment it is accessed, which would break the
// signature check. Only fall back to req.body when the stream is not readable (e.g. test mocks).
function rawBody(req) {
  return new Promise((resolve, reject) => {
    if (typeof req.on === 'function' && !req.readableEnded) {
      const chunks = [];
      req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
      return;
    }
    if (Buffer.isBuffer(req.body)) return resolve(req.body);
    if (typeof req.body === 'string') return resolve(Buffer.from(req.body));
    return reject(new Error('body was already consumed, raw bytes are needed'));
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('ki-webhook: STRIPE_WEBHOOK_SECRET is not configured');
    return res.status(500).json({ error: 'Not configured' });
  }

  let event;
  try {
    const body = await rawBody(req);
    event = stripe.webhooks.constructEvent(body, req.headers['stripe-signature'], secret);
  } catch (e) {
    console.error('ki-webhook: signature check failed', e.message);
    return res.status(400).json({ error: 'Invalid signature' });
  }

  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') {
    return res.status(200).json({ received: true });
  }

  try {
    const result = await fulfillKiSession(event.data.object);
    return res.status(200).json({ received: true, ...result });
  } catch (e) {
    // 500 makes Stripe retry the delivery
    console.error('ki-webhook: fulfilment failed', e);
    return res.status(500).json({ error: 'Fulfilment failed' });
  }
};

// Stripe signs the exact raw bytes, so Vercel must not parse the body first.
module.exports.config = { api: { bodyParser: false } };
