// Builds one app's screens into apps/<name>/www from web/ (the website's front end) and shared/.
//   npm run build -- suite        (or aipay, aimove, greenfed, airise, all)
// What it does to the website pages:
// - adds app-config.js (which app this is, and the server: https://rehohub.com/api/) and app-shell.js (phone
//   behaviour) to the top of every page, before the account client (assets/js/rh-auth.js) reads them;
// - removes the website-only "add to home screen" bits (manifest, service worker), which apps don't need;
// - points the tour videos at rehohub.com instead of bundling them;
// - a single-product app only gets its own product's screens (plus the account pages); links to the other
//   products open in the phone's browser on rehohub.com (app-shell.js).
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";

const CFG = JSON.parse(readFileSync("apps.json", "utf8"));
const which = process.argv[2] || "suite";
const names = which === "all" ? Object.keys(CFG.apps) : [which];
if (!existsSync("web/assets/js/rh-auth.js")) {
  console.error("web/ is empty. Run: npm run sync -- ../second-landing-page");
  process.exit(1);
}

const PRODUCT_FILES = {
  aipay: ["products/aipay.html"],
  aimove: ["products/aimove.html"],
  greenfed: ["products/greenfed.html"],
  airise: ["products/airise/"],
};

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

for (const name of names) {
  const app = CFG.apps[name];
  if (!app) {
    console.error(`Unknown app "${name}". Choose: ${Object.keys(CFG.apps).join(", ")}, all`);
    process.exit(1);
  }
  const out = join("apps", name, "www");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  // Which website files this app carries.
  const mine = app.products.flatMap((p) => PRODUCT_FILES[p]);
  const keep = (rel) => {
    rel = rel.replace(/\\/g, "/");
    if (!rel.startsWith("products/")) return true; // account pages, assets, terms, privacy
    return mine.some((m) => (m.endsWith("/") ? rel.startsWith(m) : rel === m));
  };
  for (const src of walk("web")) {
    const rel = relative("web", src);
    if (keep(rel)) cpSync(src, join(out, rel));
  }
  cpSync("shared/app-shell.js", join(out, "app-shell.js"));
  if (name === "suite") cpSync("shared/home.html", join(out, "home.html"));

  // Which app this is: read by app-shell.js and assets/js/rh-auth.js.
  const conf = {
    id: app.appId,
    name: app.name,
    api: CFG.api,
    site: CFG.site,
    start: app.start,
    products: app.products,
    allow: ["account/", "assets/", "terms.html", "privacy.html", "index.html", "home.html", ...mine],
  };
  writeFileSync(join(out, "app-config.js"), `window.RH_APP = ${JSON.stringify(conf, null, 2)};\n`);
  // The app opens index.html: send it to this app's start screen.
  writeFileSync(
    join(out, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${app.name}</title><script>location.replace(${JSON.stringify(app.start)});</script></head><body></body></html>\n`,
  );

  // Adjust every page.
  let pages = 0;
  for (const file of walk(out).filter((f) => f.endsWith(".html") && !f.endsWith(join(out, "index.html")))) {
    const pre = "../".repeat(relative(out, dirname(file)).split(/[\\/]/).filter(Boolean).length);
    let s = readFileSync(file, "utf8");
    s = s
      .replace(/\s*<link rel="manifest"[^>]*>/g, "")
      .replace(
        /\s*<meta name="(mobile-web-app-capable|apple-mobile-web-app-capable|apple-mobile-web-app-title)"[^>]*>/g,
        "",
      )
      .replace(/\s*<script src="[^"]*assets\/js\/rh-app\.js"[^>]*><\/script>/g, "")
      .replace(/(["'(])(?:\.\.\/)*assets\/media\//g, `$1${CFG.site}assets/media/`);
    const inject = `<script src="${pre}app-config.js"></script>\n    <script src="${pre}app-shell.js"></script>`;
    s = /<meta charset[^>]*>/i.test(s)
      ? s.replace(/(<meta charset[^>]*>)/i, `$1\n    ${inject}`)
      : s.replace(/<head>/i, `<head>\n    ${inject}`);
    writeFileSync(file, s);
    pages++;
  }
  // Scripts that name tour videos.
  for (const file of walk(join(out, "assets/js"))) {
    const s = readFileSync(file, "utf8");
    const t = s.replace(/(["'`(])(?:\.\.\/)*assets\/media\//g, `$1${CFG.site}assets/media/`);
    if (t !== s) writeFileSync(file, t);
  }
  console.log(`${app.name}: ${pages} screens in ${out}`);
}
