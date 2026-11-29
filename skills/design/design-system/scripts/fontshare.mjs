#!/usr/bin/env node
// Fontshare helper: list fonts, print a CSS link, or write self-contained @font-face CSS.
//
//   node fontshare.mjs list [--category Sans|Serif|Display|Slab|Script|Handwritten] [--tag Websites] [--json]
//   node fontshare.mjs css satoshi@400,700 gambetta@400i
//   node fontshare.mjs embed satoshi@400,700 gambetta@400i --out fonts.css
//
// "list" prints one font per line: slug, name, category, weights, x-height ratio, tags, license.
// "css" prints one Fontshare stylesheet URL per family, each for its own <link> tag.
// "embed" downloads the woff2 files and writes @font-face rules with base64 data URIs, for
// pages that may not load stylesheets or fonts from other hosts.
// Uses the public API at api.fontshare.com (no key). Needs Node 18 or newer (global fetch).

import fs from "node:fs";

const API = "https://api.fontshare.com/v2";
const [cmd, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
const has = (name) => rest.includes(`--${name}`);
const specs = rest.filter((a, i) => !a.startsWith("--") && !(i > 0 && rest[i - 1].startsWith("--") && rest[i - 1] !== "--json"));

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

// The API honours only the first f[] in a request (checked 2026-11-29), so ask for one family at a time.
function cssUrl(spec) {
  return `${API}/css?f[]=${spec.toLowerCase().replace(/[^a-z0-9@,i-]/g, "")}&display=swap`;
}

async function list() {
  const fonts = [];
  for (let offset = 0; ; offset += 100) {
    const page = await getJson(`${API}/fonts?offset=${offset}&limit=100`);
    fonts.push(...page.fonts);
    if (!page.has_more || !page.fonts.length) break;
  }
  const cat = opt("category")?.toLowerCase();
  const tag = opt("tag")?.toLowerCase();
  const rows = fonts
    .filter((f) => !cat || f.category.toLowerCase().includes(cat))
    .filter((f) => !tag || f.font_tags.some((t) => t.name.toLowerCase().includes(tag)))
    .map((f) => {
      const upright = f.styles.filter((s) => !s.is_italic && !s.is_variable);
      const weights = [...new Set(upright.map((s) => s.weight.number))].sort((a, b) => a - b);
      const italics = f.styles.some((s) => s.is_italic);
      const m = (f.styles.find((s) => s.weight.number === 400 && !s.is_italic) ?? f.styles[0])?.properties ?? {};
      const xh = m.x_height && m.cap_height ? +(m.x_height / m.cap_height).toFixed(2) : null;
      return {
        slug: f.slug,
        name: f.name,
        category: f.category,
        weights,
        italics,
        variable: f.styles.some((s) => s.is_variable),
        xHeightToCap: xh,
        tags: f.font_tags.map((t) => t.name),
        license: f.license_type,
      };
    });
  if (has("json")) {
    console.log(JSON.stringify(rows, null, 1));
    return;
  }
  for (const r of rows) {
    console.log(
      `${r.slug}\t${r.name}\t${r.category}\tw${r.weights.join(",")}${r.italics ? " +italic" : ""}${r.variable ? " +variable" : ""}\tx/cap ${r.xHeightToCap ?? "?"}\t${r.tags.join(", ")}\t${r.license}`,
    );
  }
  console.error(`${rows.length} of ${fonts.length} fonts`);
}

async function embed() {
  if (!specs.length) throw new Error("embed needs at least one slug@weights, e.g. satoshi@400,700");
  const out = opt("out");
  if (!out) throw new Error("embed needs --out <file.css>");
  let css = "";
  for (const s of specs) {
    const part = await getText(cssUrl(s));
    if (!part.includes("@font-face")) throw new Error(`no fonts for "${s}" at ${cssUrl(s)}; check the slug with "list"`);
    css += part;
  }
  const urls = [...new Set([...css.matchAll(/url\('([^']+\.woff2)'\)/g)].map((m) => m[1]))];
  for (const u of urls) {
    const abs = u.startsWith("//") ? `https:${u}` : u;
    const res = await fetch(abs);
    if (!res.ok) throw new Error(`${abs}: HTTP ${res.status}`);
    const b64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    css = css.split(`url('${u}') format('woff2')`).join(`url(data:font/woff2;base64,${b64}) format('woff2')`);
  }
  // Keep only the inlined woff2 source in each src list.
  css = css.replace(/src:\s*(url\(data:font\/woff2;base64,[^)]+\) format\('woff2'\))[^;]*;/g, "src: $1;");
  fs.writeFileSync(out, css);
  console.log(JSON.stringify({ out, files: urls.length, bytes: Buffer.byteLength(css) }));
}

try {
  if (cmd === "list") await list();
  else if (cmd === "css") {
    if (!specs.length) throw new Error("css needs at least one slug@weights, e.g. satoshi@400,700");
    for (const s of specs) console.log(cssUrl(s));
  } else if (cmd === "embed") await embed();
  else {
    console.error("usage: fontshare.mjs list [--category C] [--tag T] [--json] | css <slug@w,...>... | embed <slug@w,...>... --out file.css");
    process.exit(2);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
