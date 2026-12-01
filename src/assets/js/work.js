// WORK — project overview ---------------------------------------------------
import { DATA, h, picture, watchImages, orient, pad2, projectUrl, esc } from "./util.js";
import { reveal, depthScroll } from "./motion.js";

const VARIANTS = ["a", "b", "c", "d"];

function splitTitle(t) {
  // break long titles into 2 lines at the most balanced space / dash
  const words = t.split(/\s+/);
  if (words.length < 2 || t.length < 12) return [t];
  let best = 1, bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (d < bestDiff) { bestDiff = d; best = i; }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

export function initWork() {
  const list = document.querySelector("[data-work-list]");
  if (!list) return;
  const { projects = [] } = DATA;
  const total = projects.length;

  document.querySelector("[data-work-count]").textContent = `Index — ${pad2(total)} project${total === 1 ? "" : "s"}`;

  const index = document.querySelector("[data-work-index]");
  index.innerHTML = projects
    .map((p, i) => `<li><a href="#p-${esc(p.slug)}" data-cursor="GO"><span class="wi-n">${pad2(i + 1)}</span><span class="wi-t">${esc(p.title)}</span><span>${esc(p.year || (p.date || "").slice(-4))}</span></a></li>`)
    .join("");

  if (!total) {
    list.innerHTML = `<p class="mono label" style="padding:0 var(--pad)">No projects yet — add one in the CMS.</p>`;
    return;
  }

  const depthEls = [];
  projects.forEach((p, i) => {
    const v = VARIANTS[i % VARIANTS.length];
    const href = projectUrl(p.slug);
    const cover = p.cover;
    const portrait = cover && orient(cover) === "P";
    const lines = splitTitle(p.title);
    const coverSizes = v === "c" ? "(max-width:719px) 100vw, 80vw" : portrait ? "(max-width:719px) 85vw, 40vw" : "(max-width:719px) 100vw, 65vw";
    const art = h(`
      <article class="wp wp--${v} ${portrait ? "is-portrait" : ""}" id="p-${esc(p.slug)}" aria-labelledby="t-${esc(p.slug)}">
        <a class="wp__media wp__cover" href="${href}" data-cursor="VIEW" tabindex="-1" aria-hidden="true">
          ${cover ? `<div class="ph reveal-img">${picture(cover, coverSizes, { eager: i === 0, alt: "" })}</div>` : ""}
        </a>
        <h2 class="wp__title display reveal" id="t-${esc(p.slug)}"><a href="${href}" data-cursor="VIEW">${lines.map((l) => `<span>${esc(l)}</span>`).join("")}</a></h2>
        <div class="wp__meta mono reveal">
          <span class="wp__num">${pad2(i + 1)} / ${pad2(total)}</span>
          ${p.demo ? `<span class="wp__demo">Demo project</span>` : ""}
          ${p.artist ? `<span><b>${esc(p.artist)}</b></span>` : ""}
          ${p.venue || p.location ? `<span>${esc([p.venue, p.location].filter(Boolean).join(", "))}</span>` : ""}
          ${p.date ? `<span>${esc(p.date)}</span>` : ""}
          <span>${pad2(p.n)} frames</span>
          <a class="wp__cta" href="${href}" data-cursor="VIEW">View project <i aria-hidden="true">→</i></a>
        </div>
        ${p.extra?.length ? `<div class="wp__extra" aria-hidden="true">${p.extra.map((x) => `<div class="ph reveal-img" data-delay="250">${picture(x, "(max-width:719px) 0px, 22vw", { alt: "" })}</div>`).join("")}</div>` : ""}
      </article>`);
    list.append(art);
    const extra = art.querySelector(".wp__extra");
    if (extra) { extra.dataset.depth = 0.05; depthEls.push(extra); }
  });

  // smooth scroll for the index links
  index.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    const t = document.querySelector(a.getAttribute("href"));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: "smooth", block: "start" }); history.replaceState(null, "", a.getAttribute("href")); }
  });

  watchImages(list);
  reveal(document);
  if (window.matchMedia("(min-width: 720px)").matches) depthScroll(depthEls);
}
