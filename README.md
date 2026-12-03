# gamenightly-site

The public website for **JOGU** (Joy Of Grouping Up), formerly GameNightly: the homepage, Privacy Policy, Terms of Service and logo. Google needs these to verify the OAuth consent screen for the bot's Google Calendar access (see [ryanhockstad/gamenight](https://github.com/ryanhockstad/gamenight) issues #2–#6).

Live: https://jogugameapp.com (GitHub Pages with a custom domain; the old `ryanhockstad.github.io/gamenightly-site/` address redirects here)

| Page | URL |
|---|---|
| Homepage | https://jogugameapp.com/ |
| Privacy Policy | https://jogugameapp.com/privacy.html |
| Terms of Service | https://jogugameapp.com/terms.html |
| Logo for the consent screen (120×120 PNG) | `assets/logo-120.png` |

## Custom domain

`CNAME` holds the domain; GitHub Pages reads it. DNS is in Cloudflare (`jogugameapp.com` zone), all **DNS only** (grey cloud) so GitHub can issue and renew the HTTPS certificate:

| Type | Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (four records) |
| AAAA | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` (four records) |
| CNAME | `www` | `ryanhockstad.github.io` (GitHub redirects `www` to the apex) |
| TXT | `_github-pages-challenge-ryanhockstad` | The code from GitHub → Settings → Pages → Verified domains (stops anyone else's repo from claiming the domain) |

`gamenight.jogugameapp.com` is separate: it's the bot's Google sign-in, served through a Cloudflare Tunnel (see ryanhockstad/gamenight).

## Files

- `index.html`, `privacy.html`, `terms.html`: plain HTML. The privacy and terms pages share one header and footer, so a nav change has to be made in both.
- `_config.yml`: site-wide settings (the contact email). GitHub Pages runs Jekyll, which fills them into the privacy and terms pages through `_includes/` (that's why those two pages start with an empty `---` front matter).
- `styles.css`: brand tokens copied from `Gamenightly/web/src/styles.css`, plus the legal-page styles.
- `home.css`: homepage only (hero, scroll-driven core features, product cards). The homepage has its own header and footer.
- `assets/logo.svg`: the master logo. `logo-120.png` (Google consent screen) and `logo-512.png` (Discord app icon / social) are exported from it.

## Keep in sync with the code

The privacy policy and the Google Calendar card on the homepage describe exactly what the bot does. When any of these change, update both:
- `SCOPES` in `src/oauth_server/src/oauth_server/google.py`
- what's stored in Redis (`storage.py`, `services/store.py`)
- retention: `SESSION_TTL_SECONDS` in `services/sessions.py` (14 days), and the web app's 30-day session expiry

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. This server doesn't run Jekyll, so the privacy and terms pages show the raw `{% include %}` tag where the contact email goes; the live site fills it in.

## Deploy

GitHub Pages serves `main` from the repo root. Pushing to `main` publishes the site within about a minute.

## Re-export the logo PNGs

```bash
for n in 120 512; do
  printf '<html><body style="margin:0;background:transparent"><img src="file://%s/assets/logo.svg" width="%s" height="%s" style="display:block"></body></html>' "$PWD" $n $n > /tmp/r$n.html
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --allow-file-access-from-files --window-size=$n,$n \
    --screenshot="$PWD/assets/logo-$n.png" "file:///tmp/r$n.html"
done
```

## Open TODOs

- Google usually wants the homepage on a domain you own and verify in Search Console. The site is on `jogugameapp.com` (see *Custom domain*); verify that domain in Search Console before submitting for verification.
- These policies were drafted from the code as of 2026-10-06. They aren't legal advice; have them reviewed before launch.
