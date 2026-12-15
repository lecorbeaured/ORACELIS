// api/ki-checkout.js
// Creates a Stripe Checkout session for the personalized Nine Star Ki report.
// The price is set here with inline price_data, so no Stripe dashboard product is needed.
//
// Env: STRIPE_SECRET_KEY, SITE_URL (optional, default https://oracelis.app),
//      KI_REPORT_PRICE_CENTS (optional, default 2600)

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { rateLimit } = require('./_rateLimit');

const FORECAST_YEAR = 2027;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const rl = await rateLimit(req, { windowMs: 60 * 60 * 1000, max: 20, keyPrefix: 'ki-checkout' });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }

  const b = req.body || {};
  const y = parseInt(b.year, 10); const m = parseInt(b.month, 10); const d = parseInt(b.day, 10);
  const email = String(b.email || '').trim().toLowerCase();
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);

  if (!(y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate())) {
    return res.status(400).json({ error: 'Enter a valid birth date.' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  const base = (process.env.SITE_URL || 'https://oracelis.app').replace(/\/$/, '');
  const price = parseInt(process.env.KI_REPORT_PRICE_CENTS, 10) || 2600;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: price,
          product_data: {
            name: `Nine Star Ki Personal Report and ${FORECAST_YEAR} Forecast`,
            description: 'Personalized PDF report emailed after payment',
          },
        },
      }],
      metadata: { product: 'ki_report', y: String(y), m: String(m), d: String(d), fy: String(FORECAST_YEAR), name },
      custom_text: { submit: { message: 'Your report is generated and emailed within minutes of payment.' } },
      success_url: `${base}/nine-star-ki/thanks/`,
      cancel_url: `${base}/nine-star-ki/#report`,
    });
    return res.status(200).json({ url: session.url });
  } catch (e) {
    console.error('ki-checkout: failed', e);
    return res.status(500).json({ error: 'Could not start checkout. Please try again.' });
  }
};
