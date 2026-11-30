# ORACELIS

Personalized spiritual readings platform with secure payment processing.

## Quick Start (Local Testing)

```bash
# Just open index.html in browser
open index.html

# Or use a local server with the API routes available
npx vercel dev
```

## Vercel Deployment

### 1. Deploy to Vercel

- `vercel` from the project root, or connect your GitHub repo in the Vercel dashboard
- Build settings come from `vercel.json` (no build step required)

### 2. Add Environment Variables

In the Vercel dashboard → Project Settings → Environment Variables:

```
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_PRICE_TIER1=price_xxx     # $29 product price ID
STRIPE_PRICE_TIER2=price_xxx     # $49 product price ID
STRIPE_PRICE_UPGRADE=price_xxx   # $20 upgrade price ID
TOKEN_SECRET=your-random-secret-key-min-32-chars
RESEND_API_KEY=re_xxx            # required — sends the reading email
RESEND_AUDIENCE_ID=c942e291-cf04-4e64-abb0-aaa66d7bcf59   # "ORACELIS Readings" audience — set in Vercel as of Sep 2026; without it, emails are sent but contacts are NOT saved to any Resend Audience
CONTACT_EMAIL=support@oracelis.app  # optional — where the contact form's notification email goes; defaults to support@oracelis.app if unset
```

`TOKEN_SECRET` is required in every environment. If it's missing, `/api/verify-payment` and `/api/verify-token` now refuse to issue or verify tokens rather than falling back to a default value — that fallback used to be a way to forge free access to paid tiers, so treat a "Server misconfigured" error there as a sign this variable isn't set.

### 3. Create Stripe Products

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/products)
2. Create three products:
   - **Insight Overview** - $29 one-time
   - **Complete Reading** - $49 one-time
   - **Upgrade to Complete** - $20 one-time
3. Copy each Price ID to your env variables

### 4. Update Google Analytics

Replace `G-XXXXXXXXXX` with your GA4 Measurement ID in **both** `index.html` and `reading.html` — the reading page now loads the same GA snippet as the landing page (it didn't before, so every paywall/purchase `gtag` event was silently no-op'ing past the landing page), so both copies of the placeholder need to match your real ID or funnel data will still be incomplete.

---

## File Structure

```
oracelis/
├── index.html              # Landing page
├── reading.html            # Reading display (paginated)
├── vercel.json             # Vercel config + security headers
├── package.json            # Dependencies
├── css/
│   ├── styles.css          # Main styles (landing page + shared)
│   └── reading.css         # Reading page styles
├── js/
│   ├── main.js             # Landing page logic
│   ├── readingPaginated.js # Reading navigation, tier gating, soft-preview teaser
│   ├── nodeTemplates.js    # Reading content (variant 1) + variant loader
│   ├── readings/           # Variants 2-3 per sign, loaded on demand
│   ├── nodes.js            # Node lookup table (generated) + birth-date validation
│   ├── stripe.js           # Payment integration
│   └── analytics.js        # GA4 tracking
└── api/
    ├── _token.js               # Shared token encode/decode (AES-256-GCM); not a route (underscore-prefixed)
    ├── _rateLimit.js           # Shared in-memory per-IP rate limiter; not a route (underscore-prefixed)
    ├── create-reading-token.js # Issues a free-tier access token (no payment involved) so the reading URL carries a token instead of raw name/dob/email
    ├── create-checkout.js      # Creates Stripe session
    ├── verify-payment.js       # Verifies payment, issues access token
    ├── verify-token.js         # Validates access token
    ├── send-reading.js         # Emails the reading via Resend, adds to Resend Audience
    └── contact.js              # Contact form handler — sends a notification via Resend to CONTACT_EMAIL (defaults to support@oracelis.app)
```

## How It Works

1. User enters name + birth date
2. `/api/create-reading-token` issues a signed, encrypted `tier: 'free'` access token for this reading — so the URL that opens is `reading.html?token=...` rather than `reading.html?name=...&dob=...&email=...`. If that call fails for any reason, the client falls back to the old raw-param URL rather than blocking the reading.
3. Free pages shown: Core Theme in full, then a shortened preview of the next free page with a "Continue Reading" prompt
4. User hits paywall → sees tier options
5. Clicks upgrade → Stripe Checkout
6. Payment success → `/api/verify-payment` verifies with Stripe, issues an access token
7. Reading page verifies the token via `/api/verify-token` → unlocks paid content
8. The reading is also emailed via Resend at every tier (free included); if `RESEND_AUDIENCE_ID` is set, the email is also added to that Resend Audience for follow-up marketing

## Reading selection (North Node lookup)

The birth date maps to a North Node sign via `nodeTransits` in `js/nodes.js` (true node, tropical zodiac, UTC days, 1940-01-01 to 2040-12-31). That table is generated, not hand-edited:

```bash
python3 scripts/gen_node_transits.py 1940-01-01 2040-12-31   # prints the table rows
npm test                                                      # scripts/check_nodes.js
```

- An ingress date is the first day the true node reaches the new sign. It can differ by a few days from other published tables, and it dips back across the boundary for a few weeks at some ingresses.
- `calculateNodes()` returns `null` for an invalid, out-of-range or future date. It never falls back to a default sign. `/api/create-reading-token` and `/api/create-checkout` reject such dates with a 400, and the landing form checks them client-side.
- `nodeReadings` in `js/nodeTemplates.js` is keyed by the user's **South** node sign (the strength they already have). Each title names the North Node path they are growing toward. Look readings up with `getNodeReading(nodes.southNode, version)`.
- **Variants:** each sign has `READING_VARIANTS` (3) written readings. Variant 1 lives in `js/nodeTemplates.js`; variants 2 and 3 live in `js/readings/<sign>-v<N>.js` (24 files, each calling `registerReading`) and are fetched on demand.
- **Which variant a reader gets:** chosen once, when a reading is created (`openReading` in `js/main.js`), by `nextVariant()` in `js/nodes.js`. It picks the variant this device showed that reader longest ago (never-shown first), so someone who comes back and requests a new reading gets a different text, and sees all three before any repeat. The device remembers this in `localStorage` (`oracelis_variant_history`), keyed by a one-way hash of lower-cased name + birth date, so no raw name or date is stored there. The chosen `variant` then travels with the reading: it is in the encrypted token, Stripe checkout metadata, the `?variant=` fallback URL and the emailed unlock link, so a saved link or email always reopens the same text. Anything without a variant (old tokens/links from before variants existed) means variant 1, which is what those readers saw. If `localStorage` is empty, blocked or on another device, the pick is random. If a variant file fails to load, the page shows an error rather than a different reading.
- To add or change variants, keep the 8 pages and their titles/tiers identical to variant 1 (free ×2, tier1 ×4, tier2 ×2), use no backticks or `${` in the text, and run `npm test`.
- `npm test` checks that the table is contiguous, steps back one sign at a time and has ~18-month rows, then checks anchor dates and the template pairing.

## Security

- Payments verified server-side via Stripe API
- Access tokens are AES-256-GCM encrypted and authenticated (`api/_token.js`); `TOKEN_SECRET` must be set or token endpoints refuse to run. The GCM auth tag rejects any tampered token the same way the old HMAC signature did, and now the payload (name/DOB/email) is unreadable to anyone without `TOKEN_SECRET` — a leaked reading URL no longer exposes that data. Tokens issued before this change (2-part HMAC-signed-but-plaintext format) are still honored until they expire, so already-sent purchase emails keep working.
- Tokens expire after 48 hours
- No client-side tier manipulation possible
- Free-tier readings are also opened via a token (`/api/create-reading-token`) rather than raw name/DOB/email query params, so a free reading's URL doesn't expose that data in browser history or if the link is forwarded/screenshotted — the same protection paid tiers already had. (This does mean a free reading link now expires after 48 hours too, matching paid links, where it previously never expired.)
- `api/_rateLimit.js` adds a per-IP, in-memory rate limit to every API route (contact form: 5/hour, send-reading: 10/hour, create-checkout: 20/hour, create-reading-token: 20/hour, verify-payment: 30/hour, verify-token: 60/hour) as a backstop behind the client-side checks, which anyone can bypass by clearing localStorage or calling the endpoint directly. This is best-effort, not a distributed limit — it resets on cold start and isn't shared across concurrent Vercel instances, so it stops casual/scripted abuse from one source but won't hold up under a coordinated attack. Swap in a shared store like Upstash Redis behind the same `rateLimit()` signature if you need airtight protection.
- All user-supplied text (first name, and the reading content sent to `/api/send-reading`) is HTML-escaped before being placed into a page or email, so it can't be used to inject markup or scripts

## Tier Structure

| Tier | Price | Content |
|------|-------|---------|
| Free | $0 | Core Theme (full) + a shortened preview of "What You're Likely Experiencing Right Now" |
| Tier 1 | $29 | + Life Lessons, Strengths, Challenges, Daily Practices |
| Tier 2 | $49 | + Success Code, Alignment Guide |
| Upgrade | $20 | Tier 1 → Tier 2 (for existing $29 buyers) |

---

Built with ❤️ by EBSS Web Studio
