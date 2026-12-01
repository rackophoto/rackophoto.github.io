// PROJECT — a full photo series laid out editorially --------------------------
// The layout is generated from the photos' real aspect ratios and the project's
// "layout style" (set in the CMS), so each series gets its own rhythm.
import { DATA, h, picture, watchImages, orient, pad2, projectUrl, url, projectLine, hash, esc } from "./util.js";
import { openViewer } from "./viewer.js";
import { reveal } from "./motion.js";

/* Grid is 12 columns on desktop. Each rule returns [{col, span, mt, cls}] for a
   group of 1 or 2 photos. mt = vertical offset (vw) for asymmetric pairs. */
const STYLES = {
  cinematic: {
    L: (k) => (k % 3 === 0 ? { full: true } : { col: k % 2 ? 1 : 3, span: 10 }),
    S: (k) => ({ col: k % 2 ? 2 : 6, span: 6 }),
    P1: (k) => ({ col: k % 2 ? 2 : 6, span: 5 }),
    PP: (k) => [{ col: 1, span: 6 }, { col: 7, span: 6, mt: 0 }],
  },
  editorial: {
    L: (k) => ({ col: k % 2 ? 5 : 1, span: 8 }),
    S: (k) => ({ col: k % 2 ? 2 : 7, span: 5 }),
    P1: (k) => ({ col: k % 2 ? 9 : 2, span: 4, note: true }),
    PP: (k) => (k % 2 ? [{ col: 7, span: 5 }, { col: 2, span: 4, mt: 14 }] : [{ col: 2, span: 4 }, { col: 7, span: 5, mt: 12 }]),
  },
  sequence: {
    L: (k) => ({ col: [3, 5, 2][k % 3], span: 7 }),
    S: (k) => ({ col: k % 2 ? 4 : 6, span: 4 }),
    P1: (k) => ({ col: [5, 8, 3][k % 3], span: 3 }),
    PP: () => [{ col: 3, span: 3 }, { col: 8, span: 3, mt: 8 }],
  },
};

function plan(photos, styleName) {
  const S = STYLES[styleName];
  const rows = [];
  let k = 0;
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const o = orient(p);
    if (p.size === "full") { rows.push([{ i, full: true }]); continue; }
    if (p.size === "large") { rows.push([{ i, col: o === "P" ? 4 : 2, span: o === "P" ? 6 : 10 }]); continue; }
    if (p.size === "small") { rows.push([{ i, col: k % 2 ? 8 : 3, span: o === "P" ? 3 : 4 }]); k++; continue; }
    const next = photos[i + 1];
    if (o === "P" && next && orient(next) === "P" && (!next.size || next.size === "auto")) {
      rows.push(S.PP(k).map((r, j) => ({ ...r, i: i + j })));
      i++;
    } else if (o === "P") rows.push([{ ...S.P1(k), i }]);
    else if (o === "S") rows.push([{ ...S.S(k), i }]);
    else rows.push([{ ...S.L(k), i }]);
    k++;
  }
  return rows;
}

export function initProject() {
  const host = document.querySelector("[data-project]");
  if (!host) return;
  const { project: p, index = 0, total = 1, next } = DATA;
  if (!p) return;

  let style = p.layout;
  if (!STYLES[style]) {
    const portraits = p.photos.filter((x) => orient(x) === "P").length / Math.max(1, p.photos.length);
    style = portraits > 0.55 ? "editorial" : ["cinematic", "editorial", "sequence"][hash(p.slug) % 3];
  }

  const lines = p.title.split(/\s*[—–]\s*|\s{2,}/).length > 1 ? p.title.split(/\s*([—–])\s*/).reduce((a, x) => (/[—–]/.test(x) ? a : [...a, x]), []) : [p.title];
  const meta = [
    ["Artist / event", p.artist],
    ["Venue", p.venue],
    ["Location", p.location],
    ["Date", p.date && `<time datetime="${esc(p.iso)}">${esc(p.date)}</time>`],
    ["Frames", pad2(p.photos.length)],
    ["Camera", p.camera],
  ].filter(([, v]) => v);

  host.innerHTML = `
    <header class="p-head">
      <a class="p-back mono" href="${url("work/")}" data-cursor="BACK"><i aria-hidden="true">←</i> All work</a>
      <p class="p-kicker mono reveal"><span class="acc">Project ${pad2(index + 1)} / ${pad2(total)}</span>${p.demo ? "<span>Demo project — placeholder images</span>" : ""}${p.year ? `<span>${esc(p.year)}</span>` : ""}</p>
      <h1 class="p-title display">${lines.map((l) => `<span class="line"><span>${esc(l)}</span></span>`).join("")}</h1>
      ${meta.length ? `<dl class="p-meta mono reveal">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${k === "Date" ? v : esc(v)}</dd></div>`).join("")}</dl>` : ""}
      ${p.desc ? `<p class="p-desc reveal">${esc(p.desc)}</p>` : ""}
    </header>
    <section class="seq" aria-label="Photographs"></section>
    <footer class="p-end"></footer>`;

  // title reveal
  const title = host.querySelector(".p-title");
  requestAnimationFrame(() => setTimeout(() => title.classList.add("is-in"), 120));

  // ---- photo sequence ---------------------------------------------------------
  const seq = host.querySelector(".seq");
  const rows = plan(p.photos, style);
  const figs = [];
  const sub = projectLine(p);
  const items = p.photos.map((ph, i) => ({
    img: ph,
    alt: ph.alt || `Photograph ${i + 1} of ${p.photos.length} — ${p.title}`,
    title: p.title,
    meta: sub,
    caption: ph.cap,
    link: null,
  }));
  let mob = 0;
  let gridRow = 1;
  rows.forEach((row) => {
    row.forEach((r, j) => {
      const ph = p.photos[r.i];
      const fig = h(`<figure class="seq__item reveal-img"></figure>`);
      if (r.full) fig.classList.add("full");
      else fig.style.gridColumn = `${r.col} / span ${r.span}`;
      if (r.mt) fig.style.marginTop = r.mt + "vw";
      fig.style.gridRow = String(gridRow);
      // mobile rhythm
      const o = orient(ph);
      fig.classList.add(o === "P" ? (mob++ % 2 ? "m-inset-r" : "m-inset-l") : ph.size === "small" ? "m-small" : "m-full");
      const sizes = r.full ? "100vw" : `(max-width:719px) 100vw, ${Math.round((r.span / 12) * 100)}vw`;
      fig.innerHTML = `
        <button class="ph-btn" type="button" data-cursor="OPEN" aria-label="Open photo ${r.i + 1} of ${p.photos.length}">
          <div class="ph">${picture(ph, sizes, { eager: r.i < 2, alt: items[r.i].alt })}</div>
        </button>
        <figcaption class="seq__cap mono"><b>${pad2(r.i + 1)}</b>${ph.cap ? `<span>${esc(ph.cap)}</span>` : ""}</figcaption>`;
      fig.querySelector("button").addEventListener("click", () => openViewer(items, r.i, { getOrigin: (i) => figs[i]?.querySelector(".ph") }));
      figs[r.i] = fig;
      seq.append(fig);
    });
    gridRow++;
  });

  // ---- end: next project -----------------------------------------------------
  const end = host.querySelector(".p-end");
  end.innerHTML = `
    ${next && next.slug !== p.slug ? `<a class="p-next reveal" href="${projectUrl(next.slug)}" data-cursor="NEXT"><span class="p-next__label mono">Next project →</span><span class="p-next__title display">${esc(next.title)}</span></a>` : "<span></span>"}
    <div class="p-end__side mono reveal">
      <a class="text-link" href="${url("work/")}" data-cursor="BACK">← All work</a>
      <a class="text-link" href="#main" data-cursor="UP">Back to top ↑</a>
    </div>`;
  end.querySelector('a[href="#main"]').addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  watchImages(host);
  reveal(document);
}

