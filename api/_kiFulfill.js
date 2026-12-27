// api/_kiFulfill.js
// Fulfils a paid Nine Star Ki report: builds the PDF and emails it.
// Called from the Stripe webhook (api/ki-webhook.js).
//
// Idempotent: Stripe retries webhooks and can deliver the same event twice,
// so each checkout session id is claimed in Redis before anything is sent.
// A failure releases the claim and throws, so Stripe retries the delivery.

const { Redis } = require('@upstash/redis');
const { Resend } = require('resend');
const { renderReport, kiNumber, calcNote } = require('./_kiReport');
const { renderDeepDive } = require('./_kiDeepDive');

const FROM = 'ORACELIS <readings@oracelis.app>';
const PROCESSING_TTL = 10 * 60;            // a crashed attempt can be retried after 10 minutes
const SENT_TTL = 90 * 24 * 60 * 60;        // remember delivered sessions for 90 days

const deps = {
  redis() {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    return url && token ? new Redis({ url, token }) : null;
  },
  async send(payload) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    return resend.emails.send(payload);
  },
  render: renderReport,
  renderDeep: renderDeepDive,
};

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function emailHtml(name, typeName, n, fy, deep) {
  const hi = name ? `Hi ${esc(name.split(' ')[0])},` : 'Hello,';
  return `<div style="background:#0a0a12;padding:32px 16px;font-family:Georgia,serif;">
<div style="max-width:560px;margin:0 auto;background:#12121f;border:1px solid #2d1b4e;border-radius:12px;padding:32px;color:#e8e4f0;">
<p style="letter-spacing:.3em;color:#d4a574;margin:0 0 20px;font-size:14px;">ORACELIS</p>
<h1 style="font-size:24px;margin:0 0 16px;color:#e8e4f0;">${deep ? 'Your Nine Star Ki Deep Dive is ready' : 'Your Nine Star Ki report is ready'}</h1>
<p style="line-height:1.6;">${hi}</p>
<p style="line-height:1.6;">${deep ? `Your Deep Dive is attached as a PDF. Your Ki number is <strong style="color:#d4a574;">${n}, ${esc(typeName)}</strong>, and the guide includes your month and behavior stars, your nine-year map from ${fy}, your ${fy} forecast, a month-by-month plan, and a 30-day practice.` : `Your personal report is attached as a PDF. Your Ki number is <strong style="color:#d4a574;">${n}, ${esc(typeName)}</strong>, and the report includes your ${fy} forecast and a month-by-month guide.`}</p>
<p style="line-height:1.6;">Read it with a cup of tea, and use the worksheet at the end. If anything looks wrong, such as a mistyped birth date, just reply to this email and we will fix it.</p>
<p style="line-height:1.6;color:#a8a4b8;font-size:13px;">This report is traditional symbolism offered for reflection and entertainment, not medical, financial, or psychological advice.</p>
</div></div>`;
}

async function fulfillKiSession(session) {
  const md = (session && session.metadata) || {};
  if (md.product !== 'ki_report') return { skipped: 'not a ki report' };
  if (session.payment_status !== 'paid') return { skipped: 'not paid' };

  const email = (session.customer_details && session.customer_details.email) || session.customer_email;
  if (!email) throw new Error('ki fulfil: no email on session ' + session.id);

  const y = parseInt(md.y, 10); const m = parseInt(md.m, 10); const d = parseInt(md.d, 10);
  const fy = parseInt(md.fy, 10) || 2027;
  if (!(y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) throw new Error('ki fulfil: bad birth date on session ' + session.id);
  const name = String(md.name || '').slice(0, 60);
  const deep = md.tier === 'deep';

  const redis = deps.redis();
  const key = 'ki:sent:' + session.id;
  if (redis) {
    const claimed = await redis.set(key, 'processing', { nx: true, ex: PROCESSING_TTL });
    if (!claimed) return { duplicate: true };
  } else {
    console.warn('ki fulfil: Redis not configured, duplicate protection is off');
  }

  try {
    const { k } = kiNumber(y, m, d);
    const typeName = require('./_ki-data.json').types[String(k)].name;
    const args = { n: k, name, birth: { y, m, d }, fy, note: calcNote({ y, m, d }) };
    const pdf = await (deep ? deps.renderDeep(args) : deps.render(args));
    const { error } = await deps.send({
      from: FROM,
      to: email,
      replyTo: process.env.CONTACT_EMAIL || 'support@oracelis.app',
      subject: deep ? `Your Nine Star Ki Deep Dive: ${k} ${typeName}` : `Your Nine Star Ki report: ${k} ${typeName}`,
      html: emailHtml(name, typeName, k, fy, deep),
      text: `Your Nine Star Ki ${deep ? 'Deep Dive' : 'report'} is attached. Your Ki number is ${k}, ${typeName}. Reply to this email if anything looks wrong.`,
      attachments: [{ filename: `Nine-Star-Ki-${k}-${typeName.replace(/\s+/g, '-')}-${deep ? 'Deep-Dive' : 'Report'}.pdf`, content: pdf }],
    });
    if (error) throw new Error('resend: ' + JSON.stringify(error));
    if (redis) await redis.set(key, 'sent', { ex: SENT_TTL });
    return { sent: true, k, tier: deep ? 'deep' : 'standard' };
  } catch (e) {
    if (redis) { try { await redis.del(key); } catch (_) { /* ignore */ } }
    throw e;
  }
}

module.exports = { fulfillKiSession, deps };
