# Lumivex payment & security notes

This document describes what is implemented, how to verify it, and the **remaining risks**. No website is
unhackable; this system applies sensible best practice and is only as secure as its configuration and operation.

## Payment rules enforced by the code
| Rule | Where enforced |
|---|---|
| Amounts, currency and ownership are checked against Paystack's own response before anything is marked paid | `lib/payments/evaluate.ts`, `lib/payments/apply.ts` |
| Only one code path can mark payments/invoices/milestones paid | `verifyAndApply` |
| One successful payment per invoice; audit log and receipts are append-only | DB unique index + triggers in `0002_payments.sql` |
| Webhook signature (HMAC-SHA512, raw body), replay/duplicate protection, re-verification | `app/api/webhooks/paystack/route.ts` |
| No commencement before verified 70%; 20% invoice only after admin approval; 10% invoice only after the 20% is paid; delivery only after 100% verified | `lib/payments/guards.ts` + `actions/admin/delivery.ts` |
| Deliverables downloadable only by the owner after authorised delivery and full verified payment | `app/api/deliverables/[id]/route.ts` |
| Clients only ever load rows where `client_id = their id`; foreign ids return 404 | all `/account/*` pages, receipts, deliverables |
| Admins cannot mark paid. Exceptional actions (void unpaid invoice, approve refund) are Super Admin only with a mandatory reason and a permanent audit entry | `actions/admin/cases.ts` |
| Refund approval cannot be done by the person who requested it | `decideCase` |

## Authentication
scrypt password hashing (Better Auth default), 12-char minimum, expiring single-use reset and verification links,
database-backed rate limits on sign-in, reset, change-password and 2FA verification, HttpOnly/Secure/SameSite=Lax cookies,
8-hour sessions, optional TOTP two-factor for any account. **Set `ADMIN_REQUIRE_MFA=true` in Vercel after every
administrator has enabled 2FA** (Admin → Security) to make it mandatory. Do not set it before, or you will lock yourself out.

Email verification confirms control of an email address. It is **not** identity (KYC) verification.
Phone OTP is not implemented.

## Deployment checklist
1. Vercel env: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_EMAIL`, Cloudinary vars. Never commit them.
2. Use `sk_test_…` until the full flow below passes; then switch to `sk_live_…` and redeploy.
3. Paystack dashboard → Settings → API: webhook URL `https://<your-domain>/api/webhooks/paystack` (test and live separately).
4. Verify your sending domain in Resend.
5. Enable 2FA for every admin, then set `ADMIN_REQUIRE_MFA=true`.
6. Neon: enable backups/point-in-time restore on your plan and **test a restore** to a branch.
7. Rotate any secret that has ever appeared in chat or Git history.
8. Run `npm audit` periodically and update dependencies.
9. Legal pages and the quotation terms template must be reviewed by a qualified person.

## Test plan (Paystack test mode, test cards only)
Successful 70% · failed card · cancelled checkout · duplicate webhook delivery · forged webhook (expect 401) ·
other client's invoice/project/receipt URLs (expect 404) · accept quote without verified email (expect refusal) ·
approve 20% before deposit (expect refusal) · authorise delivery with unpaid balance (expect refusal) ·
full three-stage run · refund request → approval by a different Super Admin → record Paystack refund reference.
Automated tests in `tests/` cover our rules with a **mocked** Paystack; they do not replace the real test-mode run.

## Known limitations / remaining risks
- CSP still allows inline scripts (required by Next.js hydration without a nonce setup).
- Deliverables are stored as links; a shared public link bypasses the payment gate. Use private/expiring links.
- Rate limiting is per IP and per route using the database; a distributed attacker can still cause load. Consider Vercel Firewall/WAF.
- Refunds are executed manually in the Paystack dashboard; the app records them but does not call Paystack's refund API.
- Voiding an invoice cancels the project; a replacement needs a new quotation.
- Webhook/receipt/payment flows are verified against a mock, not yet against live Paystack.
- No automated security monitoring/alerting beyond emails to `CONTACT_EMAIL` and Vercel logs; no suspicious-login alerting yet.
- Neon connection strings that appeared in chat/Git history must be rotated.
