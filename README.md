# gamenightly-site

The public website for **jogu app** (the character and wordmark are Jogu, pronounced JOE-goo), formerly GameNightly: the homepage, Privacy Policy, Terms of Service and logo. The repo, Pages URL and app URL still use the old name for now.

Brand source of truth: the Jogu brand book (claude.ai artifact) and `JOGU_BRAND_GUIDELINES.md` (v2, Dec 2026) in Drive. Google needs these to verify the OAuth consent screen for the bot's Google Calendar access (see [ryanhockstad/gamenight](https://github.com/ryanhockstad/gamenight) issues #2–#6).

Live: https://aaglidden.github.io/gamenightly-site/

| Page | URL |
|---|---|
| Homepage | https://aaglidden.github.io/gamenightly-site/ |
| Privacy Policy | https://aaglidden.github.io/gamenightly-site/privacy.html |
| Terms of Service | https://aaglidden.github.io/gamenightly-site/terms.html |
| Logo for the consent screen (120×120 PNG) | `assets/logo-120.png` |

## Files

- `index.html`, `privacy.html`, `terms.html`: plain HTML with no build step. The privacy and terms pages share one header and footer, so a nav change has to be made in both.
- `styles.css`: Jogu brand tokens (colors, Schibsted Grotesk + Share Tech Mono), the wordmark lockup with its CRT split, buttons, status dots, and the legal-page styles.
- `home.css`: homepage only. Sections: cover lockup + live crew card, why ("Jobs, kids, time zones. Still time to game."), how it works (pinned scroll), product cards, and the closing "Group up" CTA.
- `jogu.js`: draws Jogu from the brand book's construction rules (eyes on a sphere at ±26°, cos foreshortening, straight lid cuts, no mouth) and runs his moods: `open`, `hi`, `looking`, `checking`, `joined`, `locked`, `nudge`, `sleepy`, `uhoh`, `focus`. Mark up `<div data-jogu="hi">` and add `data-ground` (contact ellipse), `data-track` (eyes follow the pointer) or `data-loop` (repeat the mood's motion). Reduce motion turns off squish, blinking and eye travel; mood changes cross-fade.
- `home.js`: plays the crew card story (push → joined → nudge → locked, or "Can't" → uh-oh), the pinned "How it works" stage, and Jogu reactions: `data-enter="mood"` plays a mood when a Jogu scrolls into view; `data-cue="mood"` on a card or button changes a Jogu's mood on hover or focus (`data-cue-for` names the Jogu by id, otherwise the one inside is used).
- `assets/logo.svg`: the master app icon (Jogu, Open, on Basement). `favicon.svg` is a copy. `logo-120.png` (Google consent screen) and `logo-512.png` (Discord app icon / social / apple-touch-icon) are exported from it.
- `assets/jogu-*.svg`: static Jogu fallbacks shown before `jogu.js` runs. `assets/jogu_og_web_v1.png`: the social share card (named per the brand book's `jogu_asset_surface_v#` rule). Jogu geometry is copied from the brand book; final vectors are due from an illustrator.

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

Then open http://localhost:8000.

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

- Rename the Google OAuth consent screen app to Jogu and upload the new `logo-120.png`, so it matches the homepage.
- The web app (`gamenightly.aaglidd.workers.dev`) and Discord bot still use the old look; the "How it works" copy now describes a lime heat map, so update the app to match.
- Fill in `[CONTACT EMAIL — TODO]` (all three pages) and `[STATE — TODO]` (terms).
- Google usually wants the homepage on a domain you own and verify in Search Console. Plan to buy one (e.g. `gamenightly.app`) and point Pages at it before submitting for verification.
- These policies were drafted from the code as of 2026-10-06. They aren't legal advice; have them reviewed before launch.
