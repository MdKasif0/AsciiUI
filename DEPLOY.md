# How asciiui.site is deployed

The site is a static export (`out/`). Cloudflare serves it with **Workers Static Assets**: no Worker script, just
`wrangler.jsonc`, plus `public/_headers` and `public/_redirects`, which the build copies into `out/`. Cloudflare's own
docs recommend Workers over Pages for new static sites.

The site has run on Cloudflare since 2026-12-29. Every push to `main` deploys itself (`.github/workflows/deploy.yml`), in
about two minutes. To deploy by hand, run `pnpm run deploy` (not `pnpm deploy`, which is a built-in pnpm command): it
runs `pnpm build && wrangler deploy`.

The move (steps 1 to 7) is done. The steps stay here as the record of how it is set up, and for setting it up again. Two
settings in them were not confirmed: two-factor sign-in (step 1) and the SSL mode **Full** (step 7). Still open: step 9,
turning off Netlify, the old host. Step 8 is optional.

What is set in Cloudflare's dashboard and not in this repository:

- `asciiui.site` is a custom domain of the `asciiui` Worker.
- A redirect rule sends `www.asciiui.site` to `asciiui.site`.
- **Always Use HTTPS** is on.
- The nameservers at Hostinger are Cloudflare's, so DNS records are edited in Cloudflare.

## 1. Create the Cloudflare account

1. Sign up at https://dash.cloudflare.com/sign-up. The Free plan is enough.
2. Turn on two-factor sign-in: **My Profile → Authentication**.

## 2. Add asciiui.site to Cloudflare

1. In the dashboard: **Add a domain** (or **Websites → Add a site**). Enter `asciiui.site` and choose the **Free** plan.
2. Cloudflare scans your DNS records from Hostinger. Look through the list:
   - Keep every **MX** and **TXT** record exactly as imported: they prove the site to Google and stop others sending
     email in its name.
   - The `asciiui.site` and `www` records that point at Netlify can stay for now. Set their cloud to **grey (DNS
     only)** so Netlify keeps serving the site unchanged while you switch.
3. Cloudflare then shows **two nameservers**, for example `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`. Copy
   both. Yours will have different names.

## 3. Point Hostinger at Cloudflare's nameservers

1. Sign in to Hostinger: **Domains → asciiui.site → DNS / Nameservers → Change nameservers**.
2. Choose **Use custom nameservers**. Replace Hostinger's with the two from step 2.3 and save.
3. Back in Cloudflare, click **Check nameservers**. The domain turns **Active** within minutes to a few hours (up to
   24h). Cloudflare emails you when it does.

Can you keep Hostinger's DNS and only add records? **Not for this setup.** Workers custom domains need the zone's
nameservers on Cloudflare. A CNAME-only setup works for Cloudflare Pages, not Workers. So change the nameservers.

## 4. First deploy from your machine

Run these in the project folder:

```bash
pnpm exec wrangler login
```

```bash
pnpm run deploy
```

`wrangler login` opens your browser to authorise Wrangler: sign in there. `pnpm run deploy` builds and uploads, then
prints the preview address: `https://asciiui.<your-subdomain>.workers.dev`.

Check it works:

```bash
curl -sI https://asciiui.<your-subdomain>.workers.dev/components/box-card/
```

## 5. Let GitHub deploy for you

Until both secrets below exist, the Deploy workflow skips itself on every push and says so, instead of failing.

1. **Create an API token.** Go to **My Profile → API Tokens → Create Token** and use the **Edit Cloudflare Workers**
   template. Under **Account Resources** pick your account; under **Zone Resources** pick `asciiui.site`. Create it and
   copy the token: Cloudflare shows it only once.
2. **Find your account ID.** It's under **Workers & Pages**, in the right-hand column (**Account ID**).
3. **Add both as repository secrets.** In GitHub: **MdKasif0/AsciiUI → Settings → Secrets and variables → Actions → New
   repository secret**:
   - `CLOUDFLARE_API_TOKEN`: the token from step 1
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID from step 2

   Never paste the token anywhere else, and never commit it.
4. **Check the workflow.** In **Actions → Deploy → Run workflow**, run it once on `main` and confirm it goes green.

## 6. Attach the domain to the Worker

Do this once the domain shows **Active** (step 3).

1. In Cloudflare **DNS → Records**, delete the `asciiui.site` record that points at Netlify. Cloudflare won't attach a
   domain that already has a record. Leave the `www` record.
2. Straight away, go to **Workers & Pages → asciiui → Settings → Domains & Routes → Add → Custom domain**. Enter
   `asciiui.site` and add it. Cloudflare creates the DNS record and the certificate itself. The site has no address in
   between, and some DNS services remember that for up to 30 minutes.
3. Send `www` to it. Don't add `www` as a custom domain: it would be a second copy of the site.
   - **Rules → Redirect Rules → Create**, with the **Redirect from WWW to root** template. Request URL
     `https://www.asciiui.site/*`, target URL `https://asciiui.site/${1}`, status 301.
   - **DNS → Records**: set the `www` record's cloud to **orange (Proxied)**. The rule only works through Cloudflare, and
     needs the record to exist, but nothing is fetched from where it points.

## 7. Check HTTPS

```bash
curl -sI https://asciiui.site/
```

```bash
curl -sI http://asciiui.site/
```

The first should return `HTTP/2 200` and `server: cloudflare`. The second should redirect to `https://`: if it doesn't, turn on **SSL/TLS →
Edge Certificates → Always Use HTTPS**.

Then, in **SSL/TLS → Overview**, set the mode to **Full**. Finally, check the headers on one asset, one JSON file and
one page:

```bash
curl -sI https://asciiui.site/r/medusa.json
```

```bash
curl -sI https://asciiui.site/components/box-card/
```

## 8. Turn on analytics (Umami)

Not in use: the site uses Google Analytics (`src/lib/google.ts`). Umami would run beside it for everyone, so
describe it on `/privacy` first; the build fails until you do.

1. Sign up at https://cloud.umami.is and add a website: name AsciiUI, domain `asciiui.site`.
   Pick the region (US or EU) you prefer; tell me which and I'll name it on `/privacy`.
2. Copy its website ID (Settings → the website → Website ID). It isn't a secret.
3. On GitHub: Settings → Secrets and variables → Actions → **Variables** → New variable,
   name `UMAMI_WEBSITE_ID`, value the ID. The next deploy loads the tracker. Locally, put
   `NEXT_PUBLIC_UMAMI_WEBSITE_ID=<id>` in `.env.local` (never committed) if you want it in
   `pnpm build`; it only counts on asciiui.site, never on localhost or workers.dev.
4. Check it: open https://asciiui.site, copy a prompt, and the copy_prompt event with its
   slug shows under Events in Umami within a minute.
5. `pnpm stats` needs API access, which the free Hobby plan doesn't include (Pro or a
   self-hosted Umami does). With it: put `UMAMI_API_KEY=<key>` in `.env.local` (and
   `UMAMI_API_URL=https://your-host/api` if self-hosted), run `pnpm stats` before a deploy
   and commit `src/data/popularity.json`. Until then the site simply shows no
   "Most copied" order and no "Popular" tags.

## 9. When to turn Netlify off

It's safe to delete the Netlify site once **all** of these are true:

- `https://asciiui.site` has been served by Cloudflare for a few days (since 2026-12-29). In the response headers,
  `server: cloudflare` appears and `x-nf-request-id` doesn't.
- The Deploy workflow has shipped at least one change on its own.
- In GitHub **Settings → Branches → main**, the required status check is now `Visual tests`. Today it's Netlify's
  `netlify/asciiui/deploy-preview`. Once Netlify is gone that check never reports again, so no pull request could be
  merged.

Pull requests then lose Netlify's preview links. `Visual tests` on each pull request checks the pages instead.

Before deleting it, edit the `www` record in Cloudflare to point at `asciiui.site` instead of `asciiui.netlify.app`, so it
never points at a name someone else could take. Keep it **Proxied**; the redirect works the same.
