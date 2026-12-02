// Copies the screens the apps use from the Rehohub website repo (second-landing-page) into web/.
// Run it after the website changes:  npm run sync -- ../second-landing-page
// Only the front end is copied (pages, styles, scripts, images). The server code (api/, database/) stays on
// rehohub.com; the apps call it there.
import { cpSync, existsSync, rmSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const site = resolve(process.argv[2] || "../second-landing-page");
if (!existsSync(join(site, "assets/js/rh-auth.js"))) {
  console.error(`Not the Rehohub website folder: ${site}\nUsage: npm run sync -- <path to second-landing-page>`);
  process.exit(1);
}
const out = resolve("web");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const take = ["account", "products", "assets", "terms.html", "privacy.html"];
// The tour videos (assets/media, about 70 MB) stay on the website: the apps stream them from rehohub.com.
const skip = /\/assets\/media(\/|$)/;
for (const item of take) {
  cpSync(join(site, item), join(out, item), { recursive: true, filter: (src) => !skip.test(src.replace(/\\/g, "/")) });
}
console.log(`Copied ${take.join(", ")} from ${site} into web/`);
