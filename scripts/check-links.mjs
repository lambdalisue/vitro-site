// Checks that every internal link in dist/ leads to a page that exists, and its
// #fragment to an id on that page. Run after `npm run build`.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const all = (html, pattern) => [...html.matchAll(pattern)].map(([, value]) => value.replaceAll("&amp;", "&"));

const pages = new Map(
  readdirSync(dist, { recursive: true })
    .filter((file) => file.endsWith(".html"))
    .map((file) => {
      const html = readFileSync(join(dist, file), "utf8").replace(/<script\b.*?<\/script>/gs, "");
      const links = all(html, /<a\b[^>]*?\shref="([^"]*)"/g);
      return [`/${file}`, { links, ids: new Set(all(html, /\sid="([^"]*)"/g)) }];
    }),
);

const broken = [];
for (const [page, { links }] of pages)
  for (const href of links) {
    if (/^([a-z]+:|\/\/)/i.test(href)) continue;
    const url = new URL(href, `https://site${page}`);
    const path = decodeURIComponent(url.pathname);
    const file = extname(path) ? path : posix.join(path, "index.html");
    const fragment = decodeURIComponent(url.hash.slice(1));
    if (!existsSync(join(dist, file))) broken.push(`${page}: ${href} (no page)`);
    else if (fragment && pages.has(file) && !pages.get(file).ids.has(fragment))
      broken.push(`${page}: ${href} (no #${fragment})`);
  }

console.log(broken.length ? broken.join("\n") : `${pages.size} pages, no broken link`);
process.exitCode = broken.length ? 1 : 0;
