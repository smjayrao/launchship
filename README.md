# launchship.com — Cloudflare Workers

Static site for **launchship.com**, served from **Cloudflare Workers Static
Assets**, migrated off the Hostinger VPS.

- Static files live in [`public/`](./public) and are served directly from
  Cloudflare's edge.
- [`src/index.js`](./src/index.js) is the Worker that handles non-static routes
  (e.g. `/api/contact` — your form/backend logic).
- Config is in [`wrangler.jsonc`](./wrangler.jsonc).

## Prerequisites

```bash
npm install
```

## Recovering the existing content (one-time)

The old site content only existed on the Hostinger VPS. We recover the
**front-end** by mirroring the live site into `public/`:

```bash
npm run crawl            # mirrors https://launchship.com/ into public/
```

> ⚠️ **Network policy:** the default Claude Code web sandbox blocks outbound
> traffic to `launchship.com` (`host_not_allowed`). To run the crawl, create or
> edit a web environment with a network policy that **allows `launchship.com`**
> (or run the script locally). See
> https://code.claude.com/docs/en/claude-code-on-the-web for how environments
> and network policies work.

A crawl recovers HTML/CSS/JS/images only. **Server-side form handling does NOT
come across** — re-implement it in `src/index.js` (see below).

## Local development

```bash
npm run dev              # wrangler dev — serves public/ + the Worker locally
```

Copy `.dev.vars.example` to `.dev.vars` and fill in any secrets for local runs.

## Deploying

```bash
npx wrangler login       # first time only
npm run deploy
```

## Forms / backend (D1)

The old VPS appended form submissions to a local text file. Here they're stored
in a **Cloudflare D1** database instead.

- Database: `launchship` (id `b441b22c-3446-4b68-9630-3a9178515638`), bound as
  `env.DB` in `wrangler.jsonc`.
- Schema: [`migrations/0001_init.sql`](./migrations/0001_init.sql) — table
  `contact_submissions`. The full form payload is saved as JSON in `payload`,
  with best-effort `name`/`email`/`message` columns.
- Handler: `POST /api/contact` in `src/index.js`. Point the form's
  `action="/api/contact" method="post"` at it. Plain HTML posts get redirected
  to `/thank-you.html`; `fetch`/JSON callers get `{ "ok": true }`.

The production table was already created. To (re)apply the schema or run it
against a fresh/local DB:

```bash
npm run db:migrate          # apply migrations to the remote D1
npm run db:migrate:local    # apply to the local dev DB
npm run db:submissions      # peek at the latest 50 submissions
```

## Pointing the domain at Cloudflare (cutover)

1. Deploy the Worker (`npm run deploy`).
2. Add `launchship.com` as a zone in Cloudflare and update the registrar's
   nameservers (if not already on Cloudflare).
3. Uncomment the `routes` block in `wrangler.jsonc` and redeploy to bind the
   custom domain to this Worker.
4. Verify, then decommission the Hostinger VPS.
