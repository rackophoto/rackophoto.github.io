#!/usr/bin/env node
/**
 * RACKOPHOTO build script
 * ─────────────────────────────────────────────────────────────
 * Reads   content/site.json + content/projects/*.json  (edited in Pages CMS)
 *         media/**                                      (photos uploaded in Pages CMS)
 *         src/**                                        (page templates, CSS, JS)
 * Writes  _site/   — the finished static website that GitHub Pages serves.
 *
 * Photos are resized into several widths and converted to AVIF + WebP (+ a JPEG
 * fallback). Processed images are cached in .cache/images so unchanged photos
 * are never re-encoded.
 *
 * You never need to run this yourself: GitHub Actions runs it on every change.
 * Local use:   npm install && npm run build      (then: npm run serve)
 *
 * Environment variables (all optional):
 *   SITE_URL   absolute site address, e.g. https://rackophoto.com (sharing previews, sitemap)
 *   BASE_PATH  path prefix when served from a sub-folder, e.g. /rackophoto (only used by 404.html)
 *   PREVIEW=1  write links as ".../index.html" (for viewing the build without a web server)
 */
import fs from "node:fs/promises";
import fss from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, process.env.OUT_DIR || "_site");
const CACHE = path.join(ROOT, ".cache", "images");
const PREVIEW = process.env.PREVIEW === "1";
const WIDTHS = [480, 960, 1600, 2400];
const FALLBACK_W = 1600;

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("⚠ sharp not installed — images will be copied without optimisation.");
}

// ───────────────────────── helpers ─────────────────────────
const log = (...a) => console.log("·", ...a);
const readJSON = async (p, fallback) => {
  try {
    return JSON.parse(await fs.readFile(p, "utf8"));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Could not read ${path.relative(ROOT, p)}: ${e.message}`);
  }
};
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const slugify = (s = "") =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "project";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
function formatDate(v) {
  if (!v) return { label: "", iso: "", year: "" };
  const m = String(v).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return { label: String(v), iso: "", year: "" };
  const [, y, mo, d] = m;
  const label = d ? `${d} ${MONTHS[+mo - 1]} ${y}` : `${MONTHS[+mo - 1]} ${y}`;
  return { label, iso: `${y}-${mo}${d ? "-" + d : ""}`, year: y };
}
async function copyDir(from, to, filter = () => true) {
  await fs.mkdir(to, { recursive: true });
  for (const e of await fs.readdir(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (!filter(a, e)) continue;
    if (e.isDirectory()) await copyDir(a, b, filter);
    else await fs.copyFile(a, b);
  }
}

// Minimal JPEG/PNG/WebP size reader for the no-sharp fallback.
function readSize(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return { w: 1600, h: 1067 };
}

// ───────────────────────── images ─────────────────────────
const imageJobs = new Map(); // repo path -> promise<img record>

function resolveMedia(p) {
  if (!p) return null;
  const clean = decodeURI(String(p)).replace(/^\/+/, "");
  const full = path.join(ROOT, clean);
  if (!full.startsWith(ROOT) || !fss.existsSync(full)) {
    console.warn(`⚠ Image not found, skipped: ${p}`);
    return null;
  }
  return full;
}

async function processImage(full) {
  const buf = await fs.readFile(full);
  const id = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 12);
  const metaPath = path.join(CACHE, `${id}.json`);
  let meta = await readJSON(metaPath, null);
  const engine = sharp ? "sharp" : "copy";
  if (!meta || meta.engine !== engine) {
    await fs.mkdir(CACHE, { recursive: true });
    if (sharp) {
      const base = sharp(buf, { failOn: "none" }).rotate(); // auto-orient, strips EXIF/GPS on output
      const { info } = await base.clone().toBuffer({ resolveWithObject: true });
      const w = info.width, h = info.height;
      const widths = [...new Set(WIDTHS.filter((x) => x < w).concat(Math.min(w, WIDTHS.at(-1))))].sort((a, b) => a - b);
      const stats = await base.clone().resize(32).stats();
      const c = stats.dominant;
      const color = "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 0.55).toString(16).padStart(2, "0")).join("");
      for (const ww of widths) {
        const r = base.clone().resize({ width: ww, withoutEnlargement: true });
        await r.clone().avif({ quality: 50, effort: 2 }).toFile(path.join(CACHE, `${id}-${ww}.avif`));
        await r.clone().webp({ quality: 80 }).toFile(path.join(CACHE, `${id}-${ww}.webp`));
      }
      const fw = Math.min(FALLBACK_W, w);
      await base.clone().resize({ width: fw }).jpeg({ quality: 82, mozjpeg: true, progressive: true }).toFile(path.join(CACHE, `${id}-${fw}.jpg`));
      meta = { engine, id, w, h, widths, fw, color, formats: ["avif", "webp"] };
    } else {
      const { w, h } = readSize(buf);
      const ext = path.extname(full).toLowerCase().replace("jpeg", "jpg");
      await fs.copyFile(full, path.join(CACHE, `${id}-${w}${ext}`));
      meta = { engine, id, w, h, widths: [], fw: w, fext: ext.slice(1), color: "#141414", formats: [] };
    }
    await fs.writeFile(metaPath, JSON.stringify(meta));
  }
  return meta;
}

async function image(p, extra = {}) {
  const full = resolveMedia(p);
  if (!full) return null;
  if (!imageJobs.has(full)) imageJobs.set(full, processImage(full));
  const m = await imageJobs.get(full);
  // compact record consumed by the front-end (see src/assets/js/util.js → picture())
  return { id: m.id, w: m.w, h: m.h, c: m.color, ws: m.widths, fw: m.fw, fx: m.fext || "jpg", f: m.formats, ...extra };
}

// ───────────────────────── content ─────────────────────────
const site = await readJSON(path.join(ROOT, "content/site.json"));
const projectDir = path.join(ROOT, "content/projects");
const projectFiles = fss.existsSync(projectDir) ? (await fs.readdir(projectDir)).filter((f) => f.endsWith(".json")) : [];

const rawProjects = [];
for (const f of projectFiles) {
  const p = await readJSON(path.join(projectDir, f), null);
  if (!p) { console.warn(`⚠ Skipping invalid file content/projects/${f}`); continue; }
  if (p.published === false) continue;
  p._file = f;
  rawProjects.push(p);
}

// slugs
const used = new Set();
for (const p of rawProjects) {
  let s = slugify(p.slug || p.title || p._file.replace(/\.json$/, ""));
  let n = 2;
  while (used.has(s)) s = `${slugify(p.slug || p.title)}-${n++}`;
  used.add(s);
  p._slug = s;
}

// sort: explicit order first, then newest date
rawProjects.sort((a, b) => {
  const ao = Number.isFinite(+a.order) && a.order !== "" && a.order !== null ? +a.order : Infinity;
  const bo = Number.isFinite(+b.order) && b.order !== "" && b.order !== null ? +b.order : Infinity;
  if (ao !== bo) return ao - bo;
  return String(b.date || "").localeCompare(String(a.date || ""));
});

const projects = [];
for (const p of rawProjects) {
  const d = formatDate(p.date);
  const photos = [];
  for (const [i, ph] of (p.photos || []).entries()) {
    const src = typeof ph === "string" ? ph : ph?.image;
    const img = await image(src, {
      alt: (ph?.alt || "").trim(),
      cap: (ph?.caption || "").trim(),
      size: ph?.size || "auto",
      feat: !!ph?.featured,
      src,
    });
    if (img) photos.push(img);
  }
  let cover = p.cover ? await image(p.cover) : null;
  if (!cover && photos[0]) cover = photos[0];
  if (!photos.length && !cover) console.warn(`⚠ Project "${p.title}" has no photos.`);
  const coverIndex = Math.max(0, photos.findIndex((ph) => cover && ph.id === cover.id));
  projects.push({
    slug: p._slug,
    title: p.title || "Untitled",
    artist: p.artist || "",
    venue: p.venue || "",
    location: p.location || "",
    date: d.label,
    iso: d.iso,
    year: d.year,
    desc: p.description || "",
    camera: p.camera || "",
    layout: p.layout || "auto",
    demo: !!p.demo,
    cover,
    coverIndex,
    photos: photos.map(({ src, ...rest }) => rest),
  });
}

const featured = [];
projects.forEach((p, pi) => p.photos.forEach((ph, i) => ph.feat && featured.push({ ...ph, p: pi, i })));
if (!featured.length) projects.forEach((p, pi) => p.photos[0] && featured.push({ ...p.photos[0], p: pi, i: 0 }));

const portrait = site.portrait ? await image(site.portrait, { alt: `Portrait of ${site.name || ""}`.trim() }) : null;

// ───────────────────────── output ─────────────────────────
await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });
await copyDir(path.join(SRC, "assets"), path.join(OUT, "assets"));
for (const f of ["favicon.svg", "robots.txt"]) if (fss.existsSync(path.join(SRC, f))) await fs.copyFile(path.join(SRC, f), path.join(OUT, f));
await fs.writeFile(path.join(OUT, ".nojekyll"), "");
// re-copy image derivatives (OUT was wiped after jobs may have run)
for (const job of imageJobs.values()) {
  const m = await job;
  const files = [...m.widths.flatMap((ww) => m.formats.map((f) => `${m.id}-${ww}.${f}`)), `${m.id}-${m.fw}.${m.fext || "jpg"}`];
  await fs.mkdir(path.join(OUT, "img"), { recursive: true });
  for (const f of files) await fs.copyFile(path.join(CACHE, f), path.join(OUT, "img", f));
}

const siteUrl = (process.env.SITE_URL || site.siteUrl || "").replace(/\/+$/, "");
const basePath = (process.env.BASE_PATH || "").replace(/\/+$/, "");

// Social sharing image (1200×630)
let ogFile = "";
const ogSource = site.socialImage ? resolveMedia(site.socialImage) : null;
const ogFeat = featured[0] && projects[featured[0].p]?.photos[featured[0].i];
if (sharp && (ogSource || ogFeat)) {
  const input = ogSource || path.join(CACHE, `${ogFeat.id}-${ogFeat.fw}.jpg`);
  if (fss.existsSync(input)) {
    await sharp(input).rotate().resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality: 82 }).toFile(path.join(OUT, "og.jpg"));
    ogFile = "og.jpg";
  }
}

const partials = {
  head: await fs.readFile(path.join(SRC, "partials/head.html"), "utf8"),
  header: await fs.readFile(path.join(SRC, "partials/header.html"), "utf8"),
  shell: await fs.readFile(path.join(SRC, "partials/shell-end.html"), "utf8"),
};

function render(tpl, { route, base, title, desc, page, data, main, noindex }) {
  const u = (p) => {
    let out = base + p;
    if (PREVIEW && (p === "" || p.endsWith("/"))) out += "index.html";
    return out || "./";
  };
  const canonical = siteUrl ? siteUrl + basePath + "/" + route : "";
  const fullTitle = title ? `${title} — ${site.siteTitle || "RACKOPHOTO"}` : `${site.siteTitle || "RACKOPHOTO"} — ${site.tagline || "Photography"}`;
  const ogImage = ogFile && siteUrl ? `${siteUrl}${basePath}/${ogFile}` : "";
  const vars = {
    TITLE: esc(fullTitle),
    DESC: esc(desc || site.seoDescription || ""),
    CANONICAL: canonical ? `<link rel="canonical" href="${esc(canonical)}">\n  <meta property="og:url" content="${esc(canonical)}">` : "",
    OG_IMAGE: ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <meta name="twitter:image" content="${esc(ogImage)}">` : "",
    ROBOTS: noindex ? `<meta name="robots" content="noindex">` : "",
    BASE: base,
    PAGE: page,
    PREVIEW: PREVIEW ? "1" : "0",
    DATA: JSON.stringify(data).replace(/</g, "\\u003c"),
    SITE_TITLE: esc(site.siteTitle || "RACKOPHOTO"),
    MAIN: main,
    DEMO: site.demoMode ? `<p class="demo-flag mono" role="note">Demo content — replace in the CMS</p>` : "",
  };
  let html = tpl
    .replace("{{HEAD}}", partials.head)
    .replace("{{HEADER}}", partials.header)
    .replace("{{SHELL_END}}", partials.shell);
  html = html.replace(/\{\{u:([^}]*)\}\}/g, (_, p) => u(p));
  html = html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  return html;
}

async function writePage(route, html) {
  const file = route === "404.html" ? path.join(OUT, "404.html") : path.join(OUT, route, "index.html");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, html);
}

const tpl = async (n) => fs.readFile(path.join(SRC, "pages", n), "utf8");
const siteData = {
  name: site.name || "",
  role: site.role || "",
  location: site.location || "",
  tagline: site.tagline || "",
  email: site.email || "",
  ig: site.instagramUrl || "",
  igHandle: site.instagramHandle || "",
  contact: site.contactText || "",
  bio: site.bio || "",
  demo: !!site.demoMode,
};
const pMeta = (p) => ({ slug: p.slug, title: p.title, artist: p.artist, venue: p.venue, location: p.location, date: p.date, iso: p.iso, year: p.year, demo: p.demo, n: p.photos.length });
const noscriptList = (base) =>
  `<noscript><ul class="noscript-list">${projects.map((p) => `<li><a href="${base}work/${p.slug}/">${esc(p.title)}</a></li>`).join("")}</ul></noscript>`;

// HOME
await writePage(
  "",
  render(await tpl("home.html"), {
    route: "", base: "", page: "home", title: "",
    data: { site: siteData, projects: projects.map(pMeta), featured },
    main: noscriptList(""),
  })
);

// WORK
await writePage(
  "work",
  render(await tpl("work.html"), {
    route: "work/", base: "../", page: "work", title: "Work",
    desc: `Photographic projects — ${projects.map((p) => p.title).slice(0, 6).join(", ")}.`,
    data: {
      site: siteData,
      projects: projects.map((p) => ({ ...pMeta(p), cover: p.cover, extra: p.photos.filter((ph) => !p.cover || ph.id !== p.cover.id).slice(0, 2) })),
    },
    main: noscriptList("../"),
  })
);

// PROJECTS
for (const [i, p] of projects.entries()) {
  const next = projects[(i + 1) % projects.length];
  const desc = [p.artist, [p.venue, p.location].filter(Boolean).join(", "), p.date].filter(Boolean).join(" · ") || p.desc;
  await writePage(
    `work/${p.slug}`,
    render(await tpl("project.html"), {
      route: `work/${p.slug}/`, base: "../../", page: "project", title: p.title,
      desc: desc ? `${p.title} — ${desc}` : p.title,
      data: { site: siteData, project: p, index: i, total: projects.length, next: projects.length > 1 ? { ...pMeta(next), cover: next.cover } : null },
      main: `<noscript><h1>${esc(p.title)}</h1>${p.photos.map((ph) => `<img src="../../img/${ph.id}-${ph.fw}.${ph.fx}" alt="${esc(ph.alt || p.title)}" width="${ph.w}" height="${ph.h}" style="max-width:100%;height:auto">`).join("")}</noscript>`,
    })
  );
}

// ABOUT / CONTACT
await writePage("about", render(await tpl("about.html"), { route: "about/", base: "../", page: "about", title: "About", data: { site: siteData, portrait }, main: "" }));
await writePage("contact", render(await tpl("contact.html"), { route: "contact/", base: "../", page: "contact", title: "Contact", data: { site: siteData }, main: "" }));

// 404 (served at any URL, so it needs an absolute base)
await writePage("404.html", render(await tpl("404.html"), { route: "404.html", base: (PREVIEW ? "./" : basePath + "/"), page: "notfound", title: "Not found", data: { site: siteData }, main: "", noindex: true }));

// sitemap
if (siteUrl) {
  const urls = ["", "work/", "about/", "contact/", ...projects.map((p) => `work/${p.slug}/`)];
  await fs.writeFile(
    path.join(OUT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(siteUrl + basePath + "/" + u)}</loc></url>`).join("\n")}\n</urlset>\n`
  );
}

log(`Built ${projects.length} projects, ${imageJobs.size} images, ${featured.length} homepage photos → ${path.relative(ROOT, OUT)}/`);
