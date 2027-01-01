// This website is made by Gurwinder Singh
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = process.argv[2] || path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const html = read("index.html");
const css = read(path.join("css", "styles.css"));
const mainJs = read(path.join("js", "main.js"));
const bgJs = read(path.join("js", "background.js"));
const animationsJs = read(path.join("js", "animations.js"));
const vercel = read("vercel.json");
const gitignore = read(".gitignore");
const robots = read("robots.txt");
const sitemap = read("sitemap.xml");
const securityTxt = read(path.join(".well-known", "security.txt"));
const pages = {
  "index.html": html,
  "privacy.html": read("privacy.html"),
  "terms.html": read("terms.html"),
};

let failures = 0;
let checks = 0;

const check = (label, ok, detail) => {
  checks += 1;
  if (ok) {
    console.log("  ok    " + label);
  } else {
    failures += 1;
    console.log("  FAIL  " + label + (detail ? "  ->  " + detail : ""));
  }
};

const section = (name) => console.log("\n" + name);

function trackedSet() {
  try {
    const out = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" });
    return new Set(out.split("\n").map((s) => s.trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

const allJs = mainJs + "\n" + bgJs + "\n" + animationsJs;
const allHtml = Object.values(pages).join("\n");

section("script execution surface");

check("no eval or new Function", !/\beval\s*\(|new\s+Function\s*\(/.test(allJs));
check("no document.write", !/document\.write\s*\(/.test(allJs));
check("no innerHTML or outerHTML sinks", !/\.(innerHTML|outerHTML)\s*=/.test(allJs),
  "use cloneNode or textContent instead");
check("no insertAdjacentHTML", !/insertAdjacentHTML/.test(allJs));
check("no inline on* handlers in markup", !/\son[a-z]+\s*=\s*["']/.test(allHtml));
check("no javascript: URLs", !/href\s*=\s*["']javascript:/i.test(allHtml));

section("CSP compatibility");

const inlineScripts = [...allHtml.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
  .map((m) => ({ attrs: m[1], body: m[2] }))
  .filter((s) => !/type\s*=\s*["']application\/ld\+json["']/i.test(s.attrs));
check("no executable inline script", inlineScripts.length === 0,
  inlineScripts.map((s) => s.attrs.trim()).join(" "));
check("the only inline block is JSON-LD",
  [...allHtml.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)]
    .every((m) => /type\s*=\s*["']application\/ld\+json["']/i.test(m[1])));
check("no inline style blocks", !/<style[\s>]/i.test(allHtml));
check("stylesheet is an external file", /<link[^>]+stylesheet[^>]+href="css\/styles\.css(\?[^"]*)?"/.test(html));
check("CSP no longer allows a font CDN",
  /font-src 'self';/.test(vercel) && !/fonts\.(googleapis|gstatic)\.com/.test(vercel));
check("CSP sets object-src and frame-src to none",
  /object-src 'none'/.test(vercel) && /frame-src 'none'/.test(vercel));
check("CSP sets frame-ancestors none (clickjacking)", /frame-ancestors 'none'/.test(vercel));
check("CSP has no unsafe-eval", !/unsafe-eval/.test(vercel));
check("CSP script-src is self only", /script-src 'self';/.test(vercel));

section("headers");

check("vercel.json is valid JSON", (() => {
  try { JSON.parse(vercel); return true; } catch { return false; }
})());

for (const header of [
  "Content-Security-Policy",
  "X-Content-Type-Options",
  "X-Frame-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Strict-Transport-Security",
  "Cross-Origin-Opener-Policy",
]) {
  check("sends " + header, vercel.includes('"' + header + '"'));
}
check("HSTS max-age is a year or more", /max-age=(?!0)\d{7,}/.test(vercel));
check("nosniff is set", /"X-Content-Type-Options",\s*"value":\s*"nosniff"/.test(vercel));
check("frames are cached immutably", /31536000/.test(vercel));


section("links");

const blankLinks = [...html.matchAll(/<a[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
check("every target=_blank has rel=noopener",
  blankLinks.every((a) => /rel="[^"]*noopener/.test(a)),
  blankLinks.filter((a) => !/noopener/.test(a)).join(" "));
check("no rel=opener left behind", !/rel="[^"]*\bopener\b(?![\w-])/.test(allHtml));
check("no placeholder LinkedIn slug is published",
  !/linkedin\.com\/in\/[^"']*undefined/.test(allHtml),
  "the gurwinder-undefined slug 404s");

const SLUG_RE = /linkedin\.com\/in\/([A-Za-z0-9-]+)/g;
const siteSlugs = new Set([...html.matchAll(SLUG_RE)].map((m) => m[1]));
check("exactly one LinkedIn slug on the site", siteSlugs.size === 1,
  [...siteSlugs].join(", "));
check("every LinkedIn href matches the displayed slug",
  [...html.matchAll(/href="https?:\/\/(?:www\.)?linkedin\.com\/in\/([^"]+)"/g)]
    .every((m) => siteSlugs.has(m[1])));

section("secrets and payloads");

const SECRET = [
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /gho_[A-Za-z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /sk-[A-Za-z0-9]{20,}/,
  /AIza[0-9A-Za-z_-]{35}/,
  /eyJhbGciOi/,
];

const shipped = Object.entries(pages).concat([
  ["css/styles.css", css],
  ["js/main.js", mainJs],
  ["js/background.js", bgJs],
  ["js/animations.js", animationsJs],
  ["vercel.json", vercel],
  [".gitignore", gitignore],
  ["robots.txt", robots],
  ["sitemap.xml", sitemap],
  [".well-known/security.txt", securityTxt],
]);
const leaked = shipped.filter(([, body]) => SECRET.some((re) => re.test(body))).map(([f]) => f);
check("no credentials in shipped files", leaked.length === 0, leaked.join(", "));

const tracked = trackedSet();
check("source video is not tracked", !tracked.has("gemini_generated_video_69d22341.mp4"));
check("scratch 01.jpg is not tracked", !tracked.has("01.jpg"));
check(".gitignore blocks mp4", /\.mp4/.test(gitignore));
check(".gitignore blocks 01.jpg", /01\.jpg/.test(gitignore));
check("real site files are still tracked",
  tracked.has("css/styles.css") && tracked.has("assets/Gurwinder-Singh-Resume.pdf"));

section("third parties");

const external = [...html.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
const hosts = [...new Set(external.map((u) => {
  try { return new URL(u).host; } catch { return u; }
}))];
const allowed = new Set([
  "gurwinder-portfolio.vercel.app",
  "www.linkedin.com",
]);
const unexpected = hosts.filter((h) => !allowed.has(h));
check("only expected external hosts", unexpected.length === 0, unexpected.join(", "));
const markupOnly = [html]
  .map((body) => body.replace(/<!--[\s\S]*?-->/g, "").replace(/>([^<]+)</g, "> <"))
  .join("\n");
check("no analytics or tag managers",
  !/googletagmanager|google-analytics|gtag\(|hotjar|clarity\.ms|mixpanel/i.test(markupOnly));
check("no third-party script tag", !/<script[^>]+src="https?:/i.test(html));
check("no service worker registration", !/navigator\.serviceWorker/.test(allJs));

section("assets");

const assetRefs = [...new Set([...allHtml.matchAll(/src="(assets\/[^"]+)"/g)].map((m) => m[1]))];
const missingAssets = assetRefs.filter((p) => !fs.existsSync(path.join(ROOT, p)));
check("every referenced asset exists on disk", assetRefs.length > 0 && missingAssets.length === 0,
  missingAssets.join(", "));
const previews = [...html.matchAll(/<img class="panel__preview"[^>]*>/g)].map((m) => m[0]);
check("every panel preview has descriptive alt text",
  previews.length > 0 && previews.every((tag) => {
    const alt = (tag.match(/alt="([^"]*)"/) || [])[1] || "";
    return alt.trim().length >= 15;
  }),
  previews.filter((tag) => ((tag.match(/alt="([^"]*)"/) || [])[1] || "").trim().length < 15).join(", "));

section("icons");

const pngInfo = (file) => {
  const buf = fs.readFileSync(path.join(ROOT, file));
  if (buf.slice(1, 4).toString() !== "PNG") return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), colorType: buf[25] };
};
const large = pngInfo("assets/favicon.png");
check("the installable icon is 512 px", large && large.w === 512 && large.h === 512);
check("the apple touch icon is fully opaque", (() => {
  const i = pngInfo("assets/apple-touch-icon.png"); return i && i.colorType === 2;
})());
check("favicon.ico carries more than one frame, including 16 and 32 px", (() => {
  const buf = fs.readFileSync(path.join(ROOT, "assets/favicon.ico"));
  const count = buf.readUInt16LE(4);
  const sizes = [];
  for (let i = 0; i < count; i++) sizes.push(buf[6 + i * 16]);
  return count >= 3 && sizes.includes(16) && sizes.includes(32);
})());
const iconVersions = Object.values(pages).map((body) =>
  ["assets/favicon-32.png", "assets/favicon.ico", "assets/apple-touch-icon.png"]
    .map((f) => (body.match(new RegExp(f.replace(/\./g, "\\.") + "\\?v=(\\d+)")) || [])[1])
    .join(","));
check("every page links the same icon set at the same version",
  iconVersions.length === 3 && new Set(iconVersions).size === 1 && !iconVersions[0].includes("undefined"),
  iconVersions.join(" | "));

section("crawlability and discovery");

check("robots.txt allows public pages and points to the sitemap",
  /^User-agent:\s*\*\s*$/m.test(robots) && /^Allow:\s*\/$/m.test(robots) &&
  robots.includes("Sitemap: https://gurwinder-portfolio.vercel.app/sitemap.xml"));
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check("sitemap is validly structured and lists canonical pages",
  sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') &&
  sitemapUrls.includes("https://gurwinder-portfolio.vercel.app/") &&
  sitemapUrls.includes("https://gurwinder-portfolio.vercel.app/privacy.html") &&
  sitemapUrls.includes("https://gurwinder-portfolio.vercel.app/terms.html"));
check("all sitemap paths resolve to shipped HTML",
  sitemapUrls.length > 0 && sitemapUrls.every((url) => {
    try {
      const pathname = new URL(url).pathname;
      const file = pathname.endsWith("/") ? "index.html" : pathname.slice(1);
      return fs.existsSync(path.join(ROOT, file));
    } catch { return false; }
  }));
const securityExpiry = securityTxt.match(/^Expires:\s*(.+)$/m);
check("security.txt has a contact, canonical URL and future expiry",
  /^Contact:\s*mailto:/m.test(securityTxt) &&
  securityTxt.includes("Canonical: https://gurwinder-portfolio.vercel.app/.well-known/security.txt") &&
  !!securityExpiry && Number.isFinite(Date.parse(securityExpiry[1])) &&
  Date.parse(securityExpiry[1]) > Date.now());
check("no unresolved hosting-provider placeholder remains",
  !/(?:&lt;|<)HOSTING PROVIDER(?:&gt;|>)/i.test(pages["privacy.html"]));

const localRefs = Object.entries(pages).flatMap(([file, body]) =>
  [...body.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => ({ file, ref: m[1] }))
).filter(({ ref }) => !/^(?:#|https?:|mailto:|tel:|data:|javascript:)/i.test(ref));
const missingLocal = localRefs.filter(({ file, ref }) => {
  const pathname = decodeURIComponent(ref.split(/[?#]/)[0]);
  if (!pathname) return false;
  const target = path.join(ROOT, path.dirname(file), pathname);
  return !fs.existsSync(target);
});
check("all local HTML asset and page links resolve", missingLocal.length === 0,
  missingLocal.map(({ file, ref }) => file + " → " + ref).join(", "));

section("metadata");
for (const [file, body] of Object.entries(pages)) {
  check(file + " declares language, viewport, description and canonical URL",
    /<html[^>]+lang="[a-z-]+"/i.test(body) &&
    /<meta[^>]+name="viewport"/i.test(body) &&
    /<meta[^>]+name="description"/i.test(body) &&
    /<link[^>]+rel="canonical"[^>]+href="https:\/\/gurwinder-portfolio\.vercel\.app\//i.test(body));
}
check("home page has Open Graph and Twitter share metadata",
  /property="og:title"/.test(html) && /property="og:description"/.test(html) &&
  /property="og:image"/.test(html) && /name="twitter:card"/.test(html));
check("all published HTML documents have titles and no noindex directive",
  Object.values(pages).every((body) => /<title>[^<]+<\/title>/i.test(body) &&
    !/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(body)));
check("all HTML pages use the custom favicon and touch icon",
  Object.values(pages).every((body) => /href="assets\/favicon-32\.png(\?[^"]*)?"/.test(body) &&
    /href="assets\/apple-touch-icon\.png(\?[^"]*)?"/.test(body)));
const faviconPng = fs.readFileSync(path.join(ROOT, "assets", "favicon-32.png"));
const touchPng = fs.readFileSync(path.join(ROOT, "assets", "apple-touch-icon.png"));
const faviconIco = fs.readFileSync(path.join(ROOT, "assets", "favicon.ico"));
check("favicon PNGs and ICO have valid signatures and standard dimensions",
  faviconPng.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    faviconPng.readUInt32BE(16) === 32 && faviconPng.readUInt32BE(20) === 32 &&
    touchPng.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    touchPng.readUInt32BE(16) === 180 && touchPng.readUInt32BE(20) === 180 &&
    faviconIco.readUInt16LE(0) === 0 && faviconIco.readUInt16LE(2) === 1);

section("motion and accessibility");
check("hero phrase rotator is disabled for reduced-motion users",
  /if \(!el \|\| reduceMotion\) return;/.test(animationsJs));
check("rotating phrase is hidden from AT in favor of stable fallback text",
  /accessible\.className = "sr-only"/.test(animationsJs) &&
  /visual\.setAttribute\("aria-hidden", "true"\)/.test(animationsJs));
check("phrase rotation pauses while the document is hidden",
  /addEventListener\("visibilitychange"/.test(animationsJs) &&
  /clearTimeout\(holdTimer\)/.test(animationsJs));
check("hero phrase transition uses opacity and transform only",
  /transition: opacity 240ms var\(--ease\), transform 240ms var\(--ease\)/.test(css));

section("web fonts");

const fontFaces = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]);
check("the page has no Google font request",
  !/fonts\.(googleapis|gstatic)\.com/.test(html) &&
  !/fonts\.(googleapis|gstatic)\.com/.test(pages["privacy.html"]) &&
  !/fonts\.(googleapis|gstatic)\.com/.test(pages["terms.html"]));
check("styles.css declares the five local faces", fontFaces.length === 5,
  "found " + fontFaces.length);
check("every face points at a file that exists and is woff2", fontFaces.every((face) => {
  const m = face.match(/url\("([^"]+)"\)/);
  if (!m) return false;
  const rel = path.join("css", m[1]);
  return m[1].endsWith(".woff2") && fs.existsSync(path.join(ROOT, rel));
}));
check("every declared face swaps rather than blocking text",
  fontFaces.every((face) => /font-display:\s*swap/.test(face)));
check("the display face is preloaded for the hero",
  /<link rel="preload" as="font"[^>]+anton-400\.woff2[^>]*crossorigin/.test(html));
check("fonts are cached immutably", /\/assets\/fonts\/\(\.\*\)/.test(vercel));

section("responsive and touch");

const mobileCss = read(path.join("css", "mobile-fix.css"));
const autoFitCss = read(path.join("css", "auto-fit.css"));

check("viewport covers the notch and the on-screen keyboard",
  /<meta name="viewport"[^>]*width=device-width/.test(html) &&
  /viewport-fit=cover/.test(html) &&
  /interactive-widget=resizes-content/.test(html));
check("the responsive layers are linked",
  /href="css\/mobile-fix\.css(\?[^"]*)?"/.test(html) &&
  /href="css\/auto-fit\.css(\?[^"]*)?"/.test(html));
check("full-height blocks fall back from svh to vh",
  !/100vh/.test(css) || /100svh/.test(css));
check("safe-area insets are honoured",
  /env\(safe-area-inset-bottom\)/.test(mobileCss) &&
  /env\(safe-area-inset-left\)/.test(mobileCss));
check("touch devices get 44px targets",
  /\(pointer: coarse\)[\s\S]*?min-height:\s*44px/.test(mobileCss));
check("touch keyboards cannot zoom the form fields",
  /\.field input[^{]*\{[^}]*font-size:\s*16px/.test(mobileCss));
check("the filter strip scrolls instead of overflowing on small screens",
  /\.filters\s*\{[^}]*overflow-x:\s*auto/.test(mobileCss));
check("project cards never wrap to three columns on a tablet",
  /\.projects\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/.test(mobileCss));
check("the phone background is a still frame, not the 240-frame scrub",
  /STILL_ONLY/.test(bgJs) && /pointer: coarse/.test(bgJs));
check("the mobile dock breakpoint matches the stylesheet",
  /\(max-width: 820px\)/.test(mobileCss) && /\(max-width: 820px\)/.test(mainJs));
check("scroll reveals fire on any intersection, not a visible ratio",
  /rootMargin: "0px 0px -6% 0px", threshold: 0 \}/.test(mainJs) &&
  /threshold: 0, rootMargin/.test(animationsJs));
check("a reveal is never left hidden after load",
  /getBoundingClientRect/.test(mainJs) && /classList\.contains\("is-visible"\)/.test(mainJs));
check("content stays visible without JavaScript", /@media \(scripting: none\)/.test(css));
check("the hero glow cannot widen the page", /\.hero\s*\{[^}]*position:\s*relative/.test(css));

section("resume");

const pdfPath = path.join(ROOT, "assets", "Gurwinder-Singh-Resume.pdf");
const hasPdf = fs.existsSync(pdfPath) && fs.readFileSync(pdfPath).slice(0, 5).toString() === "%PDF-";
check("resume PDF exists and starts with %PDF-", hasPdf);

const DATA = path.resolve(ROOT, "..", "..", "Portfoleo", "src", "data", "portfolio.ts");
const BUILT = path.resolve(ROOT, "..", "..", "Portfoleo", "public", "Gurwinder-Singh-Resume.pdf");

if (fs.existsSync(DATA) && siteSlugs.size === 1) {
  const slug = [...siteSlugs][0];
  const data = fs.readFileSync(DATA, "utf8");

  check("resume data source declares the same slug",
    data.includes("linkedin: 'https://www.linkedin.com/in/" + slug + "'"),
    "profile.linkedin in portfolio.ts does not match the site");
  check("resume data source has no placeholder slug",
    !data.includes("gurwinder-undefined-583937437"));

  if (fs.existsSync(BUILT) && hasPdf) {
    const same = fs.readFileSync(BUILT).equals(fs.readFileSync(pdfPath));
    check("assets/ PDF matches a build of that data, byte for byte", same,
      "rerun build_resume.mjs --pdf and copy the result into assets/");
  } else {
    check("the built PDF is available to compare against", false,
      "run node scripts/build_resume.mjs --pdf in the Portfoleo project");
  }
} else if (!fs.existsSync(DATA)) {
  console.log("  skip  resume data source not found at " + DATA);
}

console.log("\n" + (failures ? failures + " FAILED of " + checks : "all " + checks + " checks passed"));
process.exit(failures ? 1 : 0);
