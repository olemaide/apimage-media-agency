# White-Label Deployment Guide

This app is built to be reused by any video/media agency. Each agency runs its
**own deployment** with its own Appwrite project and keys; everything
customer-facing (branding, texts, legal pages, payments, AI generation) is
configured visually in **Admin → Settings** — no code changes needed.

## Architecture at a glance

| Piece | Where it lives |
|---|---|
| Non-secret config (branding, content, feature flags, payment config, upload limits) | Appwrite collection `app_settings` (client-readable, server-writable) |
| Secrets (APImage key, Digistore24 key/passphrase, Stripe keys, internal secret) | Appwrite collection `app_secrets` (server-only — no client permissions) |
| Infrastructure IDs (project, database, collections, buckets) | Environment variables (`.env.local` / hosting env) |

Settings are stored per-tenant (`tenantId`, default `"default"`), so a future
hosted multi-tenant version can reuse the same schema unchanged.

## Setting up a new agency instance

1. **Clone & install**
   ```bash
   git clone <repo> my-agency && cd my-agency && npm install
   ```

2. **Create an Appwrite project** at [cloud.appwrite.io](https://cloud.appwrite.io)
   (any region). Create an API key with Databases, Storage, Teams and Users scopes.

3. **Provision** — either:
   - **In-app wizard (recommended):** set the three core env vars below, run
     `npm run dev`, log in as an admin, open **Admin → Settings → Appwrite
     Setup**, paste the endpoint/project/API key and click *Run setup*. The
     wizard creates every collection/bucket/team, prints a provisioning
     report, generates a ready-to-paste `.env` template, and shows a
     checklist of the manual steps (OAuth, IPN, webhooks, platforms).
   - **Scripts:** `node --env-file=.env.local scripts/setup-appwrite.mjs`
     followed by `node --env-file=.env.local scripts/setup-settings.mjs`.

4. **Environment** — minimum to boot:
   ```bash
   NEXT_PUBLIC_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
   NEXT_PUBLIC_APPWRITE_PROJECT_ID=<project id>
   APPWRITE_API_KEY=<server api key>
   ```
   plus the collection/bucket/team IDs from the wizard's `.env` template.
   `NEXT_PUBLIC_SITE_URL` should be set in production (webhooks + checkout
   redirects depend on it).

5. **Make yourself admin** — sign up in the app, then add your user to the
   `Admins` team in the Appwrite Console (Auth → Teams).

6. **Configure everything else visually** in **Admin → Settings**:
   - **Branding** — site name, tagline, logo/icon/favicon upload, brand colors, radius.
   - **Content** — homepage section texts (hero, about, services, portfolio, FAQ,
     footer/contact) and the Terms / Privacy / Imprint legal pages. Empty
     fields keep the built-in defaults.
   - **Payments** — choose **Digistore24 or Stripe**; set product/price,
     voucher, checkout language, API keys and webhook secrets.
   - **AI Auto-Generation** — paste your APImage API key (`sk_…`), test the
     connection, enable auto-generation, and choose **auto-deliver** or
     **admin approval**. Upload limits switch automatically (default:
     4 photos ≤ 2 MB each + 1 mp4 ≤ 12 MB).
   - **Auth** — toggle the Google sign-in button.

## Payment webhooks

- **Digistore24**: deploy `functions/digistore24-webhook` as an Appwrite
  Function (`appwrite deploy function`) and set its variables
  (`APPWRITE_API_KEY`, DB/collection IDs, `DIGISTORE24_IPN_PASSPHRASE`, and —
  for auto-generation — `SITE_URL` + `INTERNAL_API_SECRET`). Point the
  Digistore24 IPN at the function URL.
- **Stripe**: add a webhook endpoint in the Stripe dashboard for
  `checkout.session.completed` (optionally `charge.refunded`) pointing at
  `https://your-domain.com/api/webhooks/stripe`, and save the signing secret
  in Admin → Settings → Payments.

## APImage result delivery

Generated videos arrive via the `/api/webhooks/apimage` webhook when
`NEXT_PUBLIC_SITE_URL` and an APImage webhook secret are configured. Without a
public URL (e.g. local dev), use the **Check progress** button on the admin
order page or the poll action — results are fetched on demand.

## Security notes

- Secrets are stored in `app_secrets`, which has **no client permissions** —
  only the server API key can read it. The admin UI never displays stored
  secret values (masked status only).
- Env vars act as fallbacks for all secrets (`DIGISTORE24_API_KEY`,
  `STRIPE_SECRET_KEY`, `APIMAGE_API_KEY`, `INTERNAL_API_SECRET`, …) if you
  prefer keeping them in the hosting environment.
- Never commit `.env.local`. Rotate any keys that were ever committed.
