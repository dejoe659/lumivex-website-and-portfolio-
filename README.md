# Lumivex Digital Solutions Ltd — website & admin CMS

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Neon PostgreSQL · Drizzle ORM · Better Auth · Cloudinary · Resend · Vercel.

## Local development

```bash
npm install
cp .env.example .env.local      # fill in the values (see below)
npm run db:migrate              # applies db/migrations to your Neon database (never drops anything)
npm run db:seed                 # optional, idempotent starter content
SUPERADMIN_EMAIL=you@example.com SUPERADMIN_NAME="Your Name" npm run admin:create   # prompts for a password
npm run dev                     # http://localhost:3000, admin at /admin
```

The public site renders without a database (empty states). The admin, forms and blog need `DATABASE_URL` and `BETTER_AUTH_SECRET`.

Checks: `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`.

## Environment variables

| Variable | Required | How to get it |
|---|---|---|
| `DATABASE_URL` | yes | Neon → Connection details → **pooled** connection string (host contains `-pooler`). Used by the app. |
| `DATABASE_URL_UNPOOLED` | recommended | Neon → same panel, **direct** string. Used by migrations and scripts. |
| `BETTER_AUTH_SECRET` | yes | `openssl rand -base64 32`. Keep it private. |
| `BETTER_AUTH_URL` | yes | `http://localhost:3000` locally; your production URL on Vercel. |
| `NEXT_PUBLIC_SITE_URL` | yes | Same as the public URL (used for canonical links, sitemap, emails). |
| `BETTER_AUTH_TRUSTED_ORIGINS` | optional | Comma-separated extra origins (e.g. `https://www.yourdomain.com`). |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | for uploads | Cloudinary dashboard → Programmable Media → API Keys. |
| `RESEND_API_KEY`, `EMAIL_FROM` | for email | resend.com → API Keys; verify a sending domain, then use e.g. `Lumivex <hello@yourdomain.com>`. |
| `CONTACT_EMAIL` | optional | Where notifications go. Defaults to the contact email in Settings. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | optional | GA4 → Admin → Data streams (`G-…`). Loads only after a visitor accepts cookies. |
| `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` | optional | Enables the Analytics dashboard. Create a Google Cloud service account, enable the *Google Analytics Data API*, add the account as Viewer on the GA4 property. |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_NAME` | setup only | Used by `npm run admin:create`. |

Without Resend, enquiries are still saved and flagged "email not configured". Without GA credentials, the dashboard shows a configuration message, never numbers.

## Deployment (Vercel)

1. Push to GitHub: `git init && git add . && git commit -m "Initial commit" && git remote add origin <url> && git push -u origin main`.
2. Create a Neon project; copy the pooled and direct connection strings.
3. In Vercel: **Add New → Project →** import the repo. Add every variable above (Production and Preview).
4. Run migrations once from your machine against the Neon database: `npm run db:migrate` (with `.env.local` pointing at it). Then `npm run db:seed` and `npm run admin:create`.
5. Deploy. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` to the final URL, and redeploy after adding a custom domain (Vercel → Domains; add the DNS records it shows). Add the domain to `BETTER_AUTH_TRUSTED_ORIGINS` if you also serve `www`.
6. Production checklist: log in at `/admin/login`; submit the contact and quote forms and confirm they appear in the admin; upload an image; create, publish and delete a test project and post; check `/sitemap.xml` and `/robots.txt`; confirm the cookie banner gates analytics.

## Before going live

- **Legal pages** (Admin → Legal pages) are starter drafts. Have a qualified professional review them, then tick "Reviewed".
- **Project statuses** are seeded as "In Development" placeholders. Set the true status, links, screenshots and case-study text for each project (Admin → Projects). Nothing is claimed to be live or completed until you say so.
- Upload the founder photo, logo and Open Graph image; add testimonials only when real and approved.

## Roles

Super Admin: everything incl. users and activity. Administrator: all content, inquiries, settings (no users). Editor: projects, blog, media. Permissions are enforced on the server for every page and action.

## Security notes

Sign-up is disabled; first admin is created by script. Login is rate-limited (5 / 5 min). Public forms use a honeypot, timing check, per-IP hourly limit (hashed IPs) and duplicate detection. Uploads are signed server-side, ≤ 5 MB, images only. Markdown is rendered without raw HTML. Security headers are set in `next.config.ts`.

## Client payments (Paystack)

Clients register, accept an admin-issued quotation, and pay in three stages: 70% deposit, 20% when the admin approves the
near-completion milestone, 10% before final handover. Nothing is ever charged automatically.

- Payments are initialised and verified **only on the server** with Paystack. A payment is marked paid only after Paystack
  confirms status, amount, currency, reference and ownership. See `lib/payments/` and `SECURITY.md`.
- Environment variables: `PAYSTACK_SECRET_KEY` (use `sk_test_…` first), optional `PAYSTACK_ALLOW_USD=true`,
  optional `ADMIN_REQUIRE_MFA=true` (set only after every admin enabled 2FA).
- Paystack webhook URL: `https://<your-domain>/api/webhooks/paystack`.
- Admin areas: Quotations, Client projects, Payments, Clients, Financial reports, Security (2FA).
- Tests: `npm test` (Paystack is mocked; run the real flow in Paystack test mode before going live).
