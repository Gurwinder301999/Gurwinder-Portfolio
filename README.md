<!-- This Website is made by GURWINDER SINGH. -->

# Gurwinder Singh — Portfolio

Personal portfolio for **Gurwinder Singh, IT Support Engineer & Developer** (Janakpuri East,
New Delhi). Every detail on the site — experience, education, skills, the twelve project
case studies and contact information — comes from the resume PDF in `assets/`.

No frameworks, no build step, no dependencies, no tracking, no cookies.

## Run it locally

```bash
python -m http.server 8123      # → http://localhost:8123
```

or `npm start` (which shells out to `npx serve`). Any static server works; opening
`index.html` straight off disk will not, because browsers block the frame requests on
`file://`.

## Security

```bash
npm run check          # dependency-free security + crawlability assertions; exits non-zero on failure
```

### What this site is exposed to

It is a **static site**: no server-side code, no database, no authentication, no file
uploads, no user input stored anywhere. There is no application to compromise and no
attack surface for traditional malware, so "malware protection" here means hardening
what does exist, not running an antivirus.

The genuine risks for a site like this are: a script injected into the markup running
in a visitor's browser, the page being framed for clickjacking, a secret committed to
git, and a third-party host being compromised. Those are what the controls below cover.

### Controls in place

| Control | Where | What it stops |
|---|---|---|
| Content-Security-Policy | `vercel.json` | Any injected script. `script-src 'self'`, no `unsafe-inline`, no `unsafe-eval` |
| `X-Frame-Options` + `frame-ancestors 'none'` | `vercel.json` | Clickjacking |
| `X-Content-Type-Options: nosniff` | `vercel.json` | MIME confusion |
| `Referrer-Policy` | `vercel.json` | Leaking the URL to third parties |
| `Permissions-Policy` | `vercel.json` | Camera, mic, geolocation, payment |
| `Cross-Origin-Opener-Policy` / `-Resource-Policy` | `vercel.json` | Cross-origin tab takeover, asset embedding |
| HSTS (2 years, preload) | `vercel.json` | Downgrade to plain HTTP |
| `rel="noopener"` on every `target="_blank"` | `index.html` | The opened page reaching back via `window.opener` |

The CSP is deliberately strict and was verified in headless Chrome against the real
header set: the sweep, radial reveal, counters, quote slider, canvas background and the
self-hosted fonts all still work, and an injected inline script is refused. `style-src`
carries `'unsafe-inline'` because the reveal and sweep effects write `element.style`
at runtime; `script-src` does not need it, since there is no inline script and the
`application/ld+json` block is data the browser never executes.

### What `vercel.json` does *not* cover

**GitHub Pages ignores it.** Pages supports neither `vercel.json` nor `.htaccess`, so
the `gurwinder301999.github.io` deployment sends no CSP at all. Vercel is the
hardened host; giving Pages the same headers needs a proxy in front (Cloudflare or
similar). Treat the Vercel URL as canonical for that reason.

### Adding anything third-party

A new external script, font, or analytics tag will be **blocked by the CSP** until
`vercel.json` is updated to allow it. That is the policy working, not a bug. Before
adding a third party, ask whether the site needs it: each one is a supply-chain risk,
and `privacy.html` states exactly what is loaded.

If you do add one, re-run `npm run check`. It asserts that no third-party host is
contacted at all — the fonts are local as of the mobile pass — and that no analytics or
tag manager is present, so the privacy policy stays true.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The single page: hero, about, skills, portfolio, highlights, how-it-works, services, contact |
| `privacy.html`, `terms.html` | Privacy policy and terms of use (plain-English, no trackers — see below) |
| `assets/favicon*`, `assets/apple-touch-icon.png` | The GS monogram icon set: 512 px, 32 px, a four-frame `.ico` and a 180 px opaque touch icon |
| `css/styles.css` | Design tokens + every component. Sections are numbered in comments |
| `js/background.js` | Scroll-scrubbed background: 240 frames mapped to whole-page scroll progress, with a frame-rate-independent lerp |
| `js/main.js` | Sticky header, scroll spy, reveal-on-scroll, stat counters, portfolio filters, notes slider, radial-reveal buttons, name colour sweep, contact form |
| `js/animations.js` | Lightweight visual phrase rotator and optional motion effects; no jQuery/plugin dependency, reduced-motion aware |
| `vercel.json` | Security headers and cache policy for the Vercel deployment |
| `robots.txt`, `sitemap.xml` | Crawler access rules and canonical page index |
| `.well-known/security.txt` | Security disclosure contact and expiry |
| `scripts/security-check.js` | Dependency-free security, metadata, link and crawlability assertions |
| `frames-webp/` | 240 WebP animation frames (~6.6 MB), preferred when supported |
| `frames/` | 240 JPEG fallback frames (~35 MB) for browsers without WebP support |
| `assets/` | Resume PDF and custom favicon master + browser-size PNG/ICO assets |
| `docs/` | `prompts.md` — the hero design brief written as a build prompt and as an image prompt, plus the concept mockup |

## Things worth knowing before you edit

This section used to live in comments inside the code. The code is now comment-free, so
everything that used to be documented in-file is collected here instead.

### `js/background.js` — scroll-scrubbed background

240 JPGs (`frames/frame_000000.jpg` … `frame_000239.jpg`) are drawn on a fixed,
full-viewport canvas. Scroll progress over the *whole page* maps to a frame index, and a
time-based lerp keeps playback smooth even though the source frames are only 30 fps.

Tuning lives at the top of the file:

| Setting | Default | Effect |
|---|---|---|
| `SMOOTHING` | `0.12` | 0–1, lower = smoother/slower catch-up |
| `NEARBY_RADIUS` | `12` | frames kept hot around the playhead |
| `MAX_CONCURRENT` | `6` | parallel image downloads |
| `LOADER_MAX_WAIT` | `2200` | ms before the preloader gives up and hides |

The loader is deliberately non-blocking: it never stops the page from being read.

### Background video opacity

The video's strength is one knob: `--bg-video-opacity` in the `:root` block of
`css/styles.css` (currently `0.62`). Three layers stack behind the content:

| Layer | Value | Purpose |
|---|---|---|
| `#frame-canvas` | `opacity: var(--bg-video-opacity)` | how much of the video shows through |
| `filter` on the canvas | `saturate(0.85) contrast(1.05) brightness(0.78)` | tames bright frames |
| `.bg-scrim` | `0.90` top, `0.58` / `0.66` middle, `0.94` bottom | keeps the header, footer and body copy readable |

Raising the knob without darkening the scrim is what makes the video brighter, but it also
eats into text contrast. Measured against the brightest pixels in the real frames, the hero
lead text (`#a8a8a8`) sits at **5.06:1** — above the 4.5:1 WCAG AA threshold. If you push
the knob much past `0.7`, darken the scrim's middle stops at the same time, or raise the
hero text colours.

### `js/main.js` — what each block does

1. Sticky header · 2. Mobile navigation · 3. Scroll progress + sticky state ·
4. Active nav link (position-based scroll spy) · 5. Reveal on scroll ·
6. Animated stat counters (supports decimals via `data-decimals`) ·
7. Portfolio filtering · 8. "How it works" slider ·
9. Contact form · 10. Dynamic footer year ·
11. Radial reveal on buttons · 12. Name colour sweep (portrait)

Two of those are ports of React/framer-motion components into vanilla JS, kept
dependency-free:

- **Radial reveal** — a clipped copy of each button's own content sits on top, and a
  circle growing from the pointer uncovers it. `useAnimate()` + `stagger()` became a
  small rAF tween (0.45s easeInOut) driving `clip-path`. Two custom properties,
  `--btn-reveal-bg` / `--btn-reveal-fg`, control the reveal colour per variant. Faces are
  only built when the device reports `(hover: hover)`; on touch they are skipped and the
  CSS hides them too.
- **Name colour sweep** — the portrait name is split into per-character spans; each
  character starts in the wave colour and settles into its own colour, staggered.
  Tunable on the element: `data-sweep-wave` (start colour), `data-sweep-stagger`
  (seconds between characters), `data-sweep-duration`, `data-sweep-y` (start offset in
  `em`) and `data-sweep-spread` (% of characters in the coloured band). Fires once via
  `IntersectionObserver`, and is skipped under `prefers-reduced-motion`.

### The resume PDF is generated — do not hand-edit it

`assets/Gurwinder-Singh-Resume.pdf` is produced by `scripts/build-resume.py`. The script
holds the same summary, skills, experience, 14 projects, education and contact details that
`index.html` publishes, so edit the script and rebuild rather than touching the PDF:

```bash
python3 -m venv /tmp/pdfenv
/tmp/pdfenv/bin/pip install reportlab segno
/tmp/pdfenv/bin/python scripts/build-resume.py
```

- Three A4 pages: charcoal name band with the name, role and contact line (text only — there
  is deliberately no photograph in the PDF), caramel section rules, and a live-portfolio card
  with a QR code on the closing page. The QR and the footer URL both use
  `gurwinder-portfolio.vercel.app`, so they must match the live site.
- Sections follow the site: summary and headline numbers, technical skills, professional
  experience, services, education and training, all 14 projects (each with the same
  "How it works" note the site shows), then the portfolio card.
- The PDF header is text only by request; there is no photograph in it. The old
  `assets/resume-portrait.jpg` crop was removed (it is still in git history if it is ever
  wanted back) — re-adding a photo means drawing it in `header_first()` again.
- Wording is copy-edited for grammar and one serial-comma style throughout; the site's own
  copy is edited separately, so expect small differences between the two.
- `DejaVu Sans` is used when the system has it; otherwise the build falls back to Helvetica.
- When the site changes — experience, a new project, the skills list — update the matching
  constants at the top of `scripts/build-resume.py` in the same commit and rebuild.

### Editing content

- **Swapping a project thumbnail:** drop an `<img class="project__img" src="assets/project-1.jpg" alt="" />`
  in place of the gradient thumb block.
- **Resume buttons** point at `assets/Gurwinder-Singh-Resume.pdf` from four places: the
  hero, the Services panel, the Portfolio footer and the contact note. It is deliberately
  *not* in the site footer.
- **Adding a skill or tool without duplicating.** `Skills & Expertise` lists capabilities;
  `Systems & Tools` lists the products behind them. Nothing should appear in both columns.
  These two lists are hand-maintained in `index.html`; the same skills are declared a third
  time in `portfolio.ts` for the PDF. Change all three together or the site and the printed
  resume will drift.
- **Contact form:** `data-endpoint=""` means it opens the visitor's mail app pre-filled to
  `data-mailto`. Set `data-endpoint="https://…"` to POST real submissions instead. If you
  do, update `privacy.html` section 1.
- The privacy policy names Vercel and GitHub Pages and does not guess their log-retention
  periods; those depend on each provider's current operational policy. Terms section 9
  specifies India / courts of New Delhi.

### Privacy claims must stay true

The site sets no cookies, loads no analytics and makes **no third-party requests**: the
two typefaces are served from `assets/fonts/` instead of Google's CDN. If you add a
tracker or connect the form to a backend, add a consent banner and update `privacy.html`
first — otherwise the policy becomes untrue.

### Verification limits

`npm run check` covers source-level security, metadata, local links and crawlability;
it does not prove the deployed DNS, TLS, response headers, exposed ports, reputation,
or Lighthouse scores. Those are live-host checks and can change after deploy. Use
Web-Check against the deployed Vercel URL to verify them after publishing. This session
could fetch the live page, but could not run Web-Check's authenticated/API-backed full
scan, so no live security grade or Lighthouse score is claimed.

The LinkedIn slug that used to read `gurwinder-undefined-583937437` has been replaced
with `linkedin.com/in/gurwinder07`; `npm run check` fails if a placeholder reappears.

## Browser support

Modern evergreen browsers. Uses `clip-path`, Web Animations, `IntersectionObserver`,
`ResizeObserver`-free layout, and CSS custom properties. Respects
`prefers-reduced-motion`. Touch devices get simplified hover behaviour and no radial
reveal on buttons.

## Phones, tablets and wide screens

One layout, five bands. `css/styles.css` holds the desktop design,
`css/mobile-fix.css` is the responsive layer, `css/auto-fit.css` the fluid
type/width layer, and `css/coco-theme.css` the flat theme — it loads last, so its
`!important` rules win any argument.

| Width | Layout |
| --- | --- |
| ≤ 600 px | one column: projects 1-up, stats 2-up, features and services stacked, centred hero, full-width CTAs |
| 601–820 px | stacked panels, projects 2-up, 56 px header with a slide-down menu, mobile dock at the bottom |
| 821–1000 px | desktop header, hero stacked (it splits at 981 px), projects 2-up |
| 1001–1080 px | hero side-by-side, projects 3-up |
| 1081 px + | full desktop grid; the container widens to 1240 px at 1440 px and 1340 px at 1800 px |

The about area is three panels, not two: **About Me** and **Skills & Expertise** share the
split, and **Experience & Education** spans the full width beneath them in three cards. That
is deliberate — experience used to sit inside the About panel, which made the About column
roughly 250 px taller than the Skills card and left a blank band beside the experience rows.
The side-by-side split now only starts at 1181 px; below that the two cards stack full width,
where two half-width cards would be too narrow for the feature text. Above 1181 px the
feature grid takes the leftover height (`flex: 1 1 auto`) so the two cards always finish on
the same line instead of ending in dead space.

Device behaviour worth knowing before changing anything:

- **Mobile dock** (Call / Email / Hire Me) appears at ≤ 820 px, hides near the footer
  and the contact section, and shares its breakpoint with `js/main.js` — `npm test`
  fails if the two drift apart. `.to-top` sits 88 px up so it never lands under it.
  The dock only exists on the home page, so the clearance it needs is scoped to
  `body.has-dock`; `privacy.html` and `terms.html` keep their normal footer
  padding instead of reserving space for a dock they do not have.
- **Touch targets** are 44 px minimum, form fields are 16 px (iOS will not zoom in on
  focus), and hover-only affordances — the thumbnail scale, link underlines — are
  switched off for `(hover: none)`.
- **Phones and tablets do not download the 240-frame scroll animation.**
  `js/background.js` draws the single frame that is already in the page
  (`frames/frame_000000.jpg`, the hero portrait) and stops; that is ~27 KB instead of
  ~6.6 MB. Desktop still scrubs the whole sequence. Reduced-motion visitors get the same
  still frame on touch devices — a static image is not motion — and no frames at all on
  desktop.
- **Pull-to-refresh works on phones.** `overscroll-behavior-y: none` was only needed to
  protect the scroll-scrub, so it is lifted at ≤ 820 px.
- **Notches and rounded corners**: `viewport-fit=cover` is set and the mobile gutters
  use `max(padding, env(safe-area-inset-*))`, so landscape text is never clipped.
- **Landscape phones** (≤ 500 px tall) shrink the portrait ring, hide the dock and drop
  the padding it needed.
- **Scroll reveals fire on any intersection.** The reveal observer used to wait for 12 % of
  an element to be visible, which is unreachable for the portfolio panel — fourteen stacked
  cards make it several thousand pixels tall, more than eight phone screens. On a 390 px
  phone the best possible ratio was about 0.119, so that panel never faded in and the whole
  portfolio stayed invisible: a hole between About and Highlights the height of the section,
  showing only the fixed background frame. The observer now uses `threshold: 0`, a one-off
  sweep after `load` catches anything already on screen, and `@media (scripting: none)`
  shows revealed content when scripts never run at all.
- **The hero glow cannot widen the page.** `.hero::before` is the amber radial glow, offset
  with `right: -8%`. `.hero` had `overflow: clip` but no `position`, so the absolutely
  positioned pseudo resolved against `.page` instead and escaped the clip — 115 px of
  horizontal scroll on any desktop, exactly 8 % of 1440. `.hero` now establishes the
  containing block, so the glow is clipped where it was meant to be and `scrollWidth`
  matches the viewport on every width tested (320 px to 2560 px).
- **The two legal pages get the same treatment.** They load `css/styles.css` plus
  `css/mobile-fix.css` and `js/main.js`, so tap targets, notches and the 16 px field
  rule apply there too; the flat theme stays home-page only by design.
- `npm test` includes a "responsive and touch" section that checks the viewport meta,
  the svh fallback, the touch rules, the filters strip, the tablet grid and the
  still-frame decision.
