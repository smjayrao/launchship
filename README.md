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

## Forms / backend

The old VPS handled form submissions server-side. That logic is stubbed at
`POST /api/contact` in `src/index.js`. Wire it to an email API (Resend,
SendGrid, etc.) or storage (D1/KV), and set secrets with:

```bash
npx wrangler secret put RESEND_API_KEY
```

Make sure the form's `action`/`method` in the HTML points at `/api/contact`.

## Pointing the domain at Cloudflare (cutover)

1. Deploy the Worker (`npm run deploy`).
2. Add `launchship.com` as a zone in Cloudflare and update the registrar's
   nameservers (if not already on Cloudflare).
3. Uncomment the `routes` block in `wrangler.jsonc` and redeploy to bind the
   custom domain to this Worker.
4. Verify, then decommission the Hostinger VPS.
