# gamenightly-site

The public website for **jogu app** (the character and wordmark are Jogu, pronounced JOE-goo), formerly GameNightly: the homepage, Privacy Policy, Terms of Service and logo. The repo and app URL still use the old name for now.

Brand source of truth: the Jogu brand book (claude.ai artifact) and `JOGU_BRAND_GUIDELINES.md` (v2, Dec 2026) in Drive. Google needs these pages to verify the OAuth consent screen for the bot's Google Calendar access (see [ryanhockstad/gamenight](https://github.com/ryanhockstad/gamenight) issues #2–#6).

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
- `styles.css`: Jogu brand tokens (colors, Schibsted Grotesk + Share Tech Mono), the wordmark lockup with its CRT split, buttons, status dots, and the legal-page styles.
- `home.css`: homepage only. Live now: a centered cover (lockup, "Discord bot to coordinate grouping up in game.", one "Add to Discord" button) and the why section ("Jobs, kids, time zones. Still time to game."). How it works and the product cards are still in `index.html` but carry `hidden`; remove it to bring a section back. The "Add to Discord" buttons open the bot's Discord install link in a new tab.
- `jogu.js`: draws Jogu from the brand book's construction rules (eyes on a sphere at ±26°, cos foreshortening, straight lid cuts, no mouth) and runs his moods: `open`, `hi`, `looking`, `checking`, `joined`, `locked`, `nudge`, `sleepy`, `uhoh`, `focus`. Mark up `<div data-jogu="hi">` and add `data-ground` (contact ellipse), `data-track` (eyes follow the pointer) or `data-loop` (repeat the mood's motion). Reduce motion turns off squish, blinking and eye travel; mood changes cross-fade.
- `home.js`: the cover entrance (the wordmark powers on like a CRT with the red/blue split swinging wide, then Jogu blips online; the CSS is in `home.css`), the hero Jogu (eyes follow the pointer), and `data-excite` on the "Add to Discord" buttons, which makes a Jogu hop with happy eyes while you hover or focus the button (`data-excite="closer-jogu"` picks the closing Jogu; empty means the hero one), the crew card story (off the page for now) and the pinned "How it works" stage. Every other Jogu on the page carries `data-loop`, so its mood's motion repeats on its own.
- `assets/logo.svg`: the master app icon (Jogu, Open, on Basement). `favicon.svg` is a copy. `logo-120.png` (Google consent screen) and `logo-512.png` (Discord app icon / social / apple-touch-icon) are exported from it.
- `assets/jogu-*.svg`: static Jogu fallbacks shown before `jogu.js` runs. `assets/jogu_og_web_v1.png`: the social share card (named per the brand book's `jogu_asset_surface_v#` rule). Jogu geometry is copied from the brand book; final vectors are due from an illustrator.

**Cache busting:** every page loads its CSS and JS with `?v=YYYYMMDD` (for example `home.css?v=20261208`). GitHub Pages lets browsers cache files for 10 minutes, so after changing a CSS or JS file, bump that number in `index.html`, `privacy.html` and `terms.html`, or visitors can get the new page with the old styles.

## Brand rules worth remembering

- The wordmark is always lowercase `jogu`. Under 24px Jogu drops the face and becomes a plain lime dot (that's why the header uses `.jogu-dot`).
- CRT split only on the wordmark and the "Locked." moment. Never on Jogu or body text.
- Flat everywhere. The Gunmetal panel (`--gunmetal-panel`) is the only gradient. Only Jogu squishes; UI slides and fades.
- Links are Chrome text with a Cat5 Blue underline, because blue text alone is under 4.5:1 on Basement.
- Status is fill + ring + dash + hue: `.dot-in`, `.dot-maybe`, `.dot-none`, `.dot-out`.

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

- Rename the Google OAuth consent screen app to jogu app and upload the new `logo-120.png`, so it matches the homepage.
- The web app (`gamenightly.aaglidd.workers.dev`) and Discord bot still use the old look; the "How it works" copy now describes a lime heat map, so update the app to match.
- Google usually wants the homepage on a domain you own and verify in Search Console. The site is on `jogugameapp.com` (see *Custom domain*); verify that domain in Search Console before submitting for verification.
- These policies were drafted from the code as of 2026-10-06. They aren't legal advice; have them reviewed before launch.
