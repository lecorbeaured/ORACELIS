// api/verify-payment.js
// Verifies Stripe payment and redirects with an access token (encrypted+
// authenticated; see _token.js)

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { Resend } = require('resend');
const { encodeToken, TOKEN_SECRET } = require('./_token');
const { rateLimit } = require('./_rateLimit');
const { cancelFollowupPitch } = require('./_followup');
const { normalizeVariant } = require('../js/nodes.js');

const resend = new Resend(process.env.RESEND_API_KEY);

module.exports = async (req, res) => {
  // Fail closed: never fall back to a known/default secret. If this isn't
  // configured, refuse to issue tokens instead of minting ones anyone could forge.
  if (!TOKEN_SECRET) {
    console.error('TOKEN_SECRET is not configured — refusing to issue access tokens');
    return res.status(500).send('Server misconfigured: missing TOKEN_SECRET');
  }

  // Each real purchase hits this once via the Stripe redirect; a generous
  // cap here just blunts someone scripting session_id guesses.
  const rl = await rateLimit(req, { windowMs: 60 * 60 * 1000, max: 30, keyPrefix: 'verify-payment' });
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).send('Too many requests, please try again shortly.');
  }

  const sessionId = req.query.session_id;

  if (!sessionId) {
    return res.status(400).send('Missing session_id');
  }

  try {
    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Verify payment was successful
    if (session.payment_status !== 'paid') {
      return res.status(400).send('Payment not completed');
    }

    // Get user data from metadata
    const { tier, name, dob, email, variant } = session.metadata;

    // Generate access token
    const token = encodeToken({
      tier,
      name,
      dob,
      email,
      // Sessions created before variants existed have none -> variant 1.
      variant: normalizeVariant(variant),
      sessionId
    });

    // Get base URL
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : process.env.SITE_URL || 'http://localhost:3000';

    // They just bought: cancel the scheduled Day 7 pitch so buyers never
    // get pitched something they already own. Never throws; no-op unless
    // Upstash is configured.
    await cancelFollowupPitch({ email });

    // Redirect to reading page with token
    // Append the verified payment amount so the reading page can fire a
    // one-time Meta Pixel Purchase event. currency comes from Stripe;
    // both are stripped from the URL after firing so refreshes and
    // shared links never re-fire.
    const purchaseParams = `&purchased=${session.amount_total}&currency=${String(session.currency || 'usd').toUpperCase()}`;
    return res.redirect(302, `${baseUrl}/reading.html?token=${token}${purchaseParams}`);

  } catch (error) {
    console.error('Verification error:', error);
    return res.status(500).send('Failed to verify payment');
  }
};
