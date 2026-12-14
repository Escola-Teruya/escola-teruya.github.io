import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateSiteData } from "./lib/schema.mjs";
import { renderRobots, renderSite, renderSitemap } from "./lib/render.mjs";
import { absoluteBase, basePathOf } from "./lib/utils.mjs";

const root = process.cwd();
const dist = path.join(root, "dist");
const siteUrl = process.env.SITE_URL || "https://escolateruya.github.io";

const baseAbs = absoluteBase(siteUrl);
const basePath = basePathOf(siteUrl);
const ctx = { baseAbs, basePath };

const data = JSON.parse(fs.readFileSync(path.join(root, "data/site.json"), "utf8"));
validateSiteData(data, root);

if (!/^escolateruya$/i.test(new URL(baseAbs).hostname.split(".")[0]) && new URL(baseAbs).hostname !== "localhost") {
  throw new Error(
    `SITE_URL deve apontar para a organização escolateruya (recebido: ${baseAbs}).`
  );
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// Copy static assets verbatim.
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else if (entry.isFile()) fs.copyFileSync(src, dest);
  }
}
copyDir(path.join(root, "assets"), path.join(dist, "assets"));

const pages = renderSite(data, ctx);
for (const page of pages) {
  const target = path.join(dist, page.path);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, page.html, "utf8");
}

fs.writeFileSync(path.join(dist, "sitemap.xml"), renderSitemap(data, ctx), "utf8");
fs.writeFileSync(path.join(dist, "robots.txt"), renderRobots(ctx), "utf8");
fs.writeFileSync(path.join(dist, ".nojekyll"), "", "utf8");

console.log(
  `Build concluído: ${pages.length} páginas, ${data.courses.length} cursos, base ${baseAbs}/`
);
