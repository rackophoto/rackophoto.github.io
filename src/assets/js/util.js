// Shared helpers ----------------------------------------------------------

const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content ?? "";

export const BASE = meta("rp-base");
export const PREVIEW = meta("rp-preview") === "1";

export const DATA = (() => {
  try {
    return JSON.parse(document.getElementById("rp-data")?.textContent || "{}");
  } catch {
    return {};
  }
})();

/** Build a link relative to the current page (works on a custom domain and in a sub-folder). */
export function url(p = "") {
  let out = BASE + p;
  if (PREVIEW && (p === "" || p.endsWith("/"))) out += "index.html";
  return out || "./";
}
export const projectUrl = (slug) => url(`work/${slug}/`);

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
export const isMobile = () => window.matchMedia("(max-width: 719px)").matches;

export const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const pad2 = (n) => String(n).padStart(2, "0");

export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

const imgPath = (img, w, ext) => `${BASE}img/${img.id}-${w}.${ext}`;

export function srcset(img, ext) {
  return img.ws.map((w) => `${imgPath(img, w, ext)} ${w}w`).join(", ");
}

/** Best single URL for a target pixel width (used by the viewer). */
export function bestSrc(img, px) {
  if (!img.ws?.length) return imgPath(img, img.fw, img.fx);
  const ext = supportsAvif ? "avif" : "webp";
  const w = img.ws.find((x) => x >= px) || img.ws[img.ws.length - 1];
  return imgPath(img, w, ext);
}

let supportsAvif = false;
(() => {
  const i = new Image();
  i.onload = () => (supportsAvif = i.width > 0);
  i.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=";
})();

/**
 * <picture> markup for a photo record from the build script.
 * sizes: CSS sizes attribute. opts.eager for above-the-fold images.
 */
export function picture(img, sizes, { eager = false, alt = "", priority = false } = {}) {
  const altText = esc(img.alt || alt);
  const fallback = imgPath(img, img.fw, img.fx);
  const sources = (img.f || []).map((ext) => `<source type="image/${ext}" srcset="${srcset(img, ext)}" sizes="${sizes}">`).join("");
  return `<picture>${sources}<img src="${fallback}" alt="${altText}" width="${img.w}" height="${img.h}" style="--ar:${img.w}/${img.h};background:${img.c}" loading="${eager ? "eager" : "lazy"}" decoding="async"${priority ? ' fetchpriority="high"' : ""}></picture>`;
}

/** Fade images in once decoded (prevents half-painted photos). */
export function watchImages(root = document) {
  root.querySelectorAll(".ph img:not(.is-loaded)").forEach((img) => {
    const done = () => img.classList.add("is-loaded");
    if (img.complete && img.naturalWidth) done();
    else {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }
  });
}

export const ratio = (img) => img.w / img.h;
export const orient = (img) => (ratio(img) > 1.08 ? "L" : ratio(img) < 0.92 ? "P" : "S");

export function projectLine(p) {
  return [p.artist, [p.venue, p.location].filter(Boolean).join(", "), p.date].filter(Boolean);
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** deterministic pseudo-random from a string (for per-project variation) */
export function hash(str = "") {
  let x = 2166136261;
  for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619);
  return (x >>> 0);
}
