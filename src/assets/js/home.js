// HOMEPAGE — art-directed floating composition ------------------------------
// Positions are hand-placed "slots" (in vw units, so the composition scales as
// one piece). Each featured photo is matched to a slot of the same orientation;
// the photo keeps its real aspect ratio (no cropping).
import { DATA, h, picture, watchImages, orient, pad2, projectUrl, projectLine, isMobile, reducedMotion, esc } from "./util.js";
import { openViewer } from "./viewer.js";
import { reveal, depthScroll } from "./motion.js";

// x, y, w in vw · o = preferred orientation · z = stacking · d = scroll depth
const DESKTOP = [
  { x: 6, y: 9, w: 26, o: "L", z: 2, d: 0.03 },
  { x: 37.5, y: 5, w: 14.5, o: "P", z: 3, d: 0.06 },
  { x: 60, y: 11, w: 31, o: "L", z: 1, d: 0.02 },
  { x: 27.5, y: 21.5, w: 11.5, o: "P", z: 4, d: 0.09 },
  { x: 73, y: 28, w: 19, o: "L", z: 3, d: 0.05 },
  { x: 47, y: 31, w: 14, o: "P", z: 2, d: 0.04 },
  { x: 8, y: 45, w: 22, o: "L", z: 2, d: 0.07 },
  { x: 34, y: 56, w: 12.5, o: "P", z: 4, d: 0.03 },
  { x: 54, y: 59, w: 27, o: "L", z: 1, d: 0.05 },
  { x: 85, y: 55, w: 11, o: "P", z: 3, d: 0.08 },
  { x: 14, y: 75, w: 18, o: "L", z: 2, d: 0.04 },
  { x: 66, y: 86, w: 14, o: "P", z: 2, d: 0.06 },
];
// wordmark band (vw) — sits across the middle of the wall
const WORDMARK_Y = 37.5;

// mobile: a single column that drifts left/right with soft overlaps
const MOBILE = [
  { x: 4, w: 64, dy: 0 },
  { x: 46, w: 50, dy: -14, z: 3 },
  { x: 10, w: 80, dy: 10 },
  { x: 2, w: 46, dy: 8, z: 2 },
  { x: 40, w: 56, dy: -22, z: 3 },
  { x: 16, w: 70, dy: 12 },
  { x: 52, w: 44, dy: -8, z: 2 },
  { x: 4, w: 58, dy: -6 },
];

function assign(photos, slots) {
  const pool = photos.slice();
  const out = [];
  for (const s of slots) {
    if (!pool.length) break;
    let k = pool.findIndex((p) => (s.o === "P" ? orient(p) === "P" : orient(p) !== "P"));
    if (k < 0) k = 0;
    const p = pool.splice(k, 1)[0];
    let w = s.w;
    if (s.o === "P" && orient(p) !== "P") w *= 1.45;
    if (s.o === "L" && orient(p) === "P") w *= 0.7;
    out.push({ ...s, w, photo: p });
  }
  // more featured photos than slots: continue the pattern further down
  let round = 1;
  while (pool.length) {
    for (const s of slots) {
      if (!pool.length) break;
      out.push({ ...s, y: s.y + 92 * round, photo: pool.shift() });
    }
    round++;
  }
  return out;
}

export function initHome() {
  const stage = document.querySelector("[data-stage]");
  if (!stage) return;
  const { featured = [], projects = [], site = {} } = DATA;

  const items = featured.map((f) => {
    const p = projects[f.p] || {};
    return {
      img: f,
      alt: f.alt || `Photograph from ${p.title}${p.artist ? " — " + p.artist : ""}`,
      title: p.title,
      meta: projectLine(p),
      caption: f.cap,
      link: projectUrl(p.slug),
      project: p,
    };
  });

  const mobile = isMobile();
  const placed = mobile ? null : assign(items.map((it) => it.img), DESKTOP);
  const figs = [];
  const first = document.documentElement.classList.contains("first-visit");

  const order = mobile ? items.map((it, i) => i) : placed.map((s) => items.findIndex((it) => it.img === s.photo));

  let yCursor = 0; // mobile flow
  const wordmarkH = mobile ? 0 : 0;
  order.forEach((idx, n) => {
    const it = items[idx];
    const ph = it.img;
    const fig = h(`<figure class="stage__item"></figure>`);
    let style;
    if (mobile) {
      const s = MOBILE[n % MOBILE.length];
      const wpx = s.w;
      const hv = wpx / (ph.w / ph.h);
      const top = n === 0 ? 0 : yCursor + s.dy;
      style = { left: s.x + "vw", top: `calc(var(--m-top) + ${top}vw)`, width: wpx + "vw", zIndex: s.z || 1 };
      yCursor = top + hv + 4;
    } else {
      const s = placed[n];
      style = { left: s.x + "vw", top: s.y + "vw", width: s.w + "vw", zIndex: s.z };
      fig.dataset.depth = s.d;
      if (s.y > 70) fig.classList.add("tag-above");
    }
    Object.assign(fig.style, style);
    const p = it.project;
    fig.innerHTML = `
      <button class="ph-btn" type="button" data-cursor="OPEN" aria-label="Open photo ${n + 1}: ${esc(it.title || "")}">
        <div class="ph reveal-img" data-delay="${first ? 140 * n + 500 : 60 * n}">${picture(ph, mobile ? `${style.width}` : `${Math.round(parseFloat(style.width) * 1.0)}vw`, { eager: n < 4, priority: n < 2, alt: it.alt })}</div>
      </button>
      <figcaption class="stage__tag mono"><b>${pad2(n + 1)}</b><span>${esc(p.title || "")}</span>${p.date ? `<span>${esc(p.date)}</span>` : ""}</figcaption>`;
    fig.querySelector("button").addEventListener("click", () =>
      openViewer(order.map((k) => items[k]), n, { getOrigin: (i) => figs[i]?.querySelector(".ph") })
    );
    fig.addEventListener("pointerenter", () => { stage.classList.add("is-hovering"); fig.classList.add("is-hover"); });
    fig.addEventListener("pointerleave", () => { stage.classList.remove("is-hovering"); fig.classList.remove("is-hover"); });
    figs.push(fig);
    stage.append(fig);
  });

  // ---- wordmark: split into letters, fit to width -------------------------
  const wm = stage.querySelector("[data-wordmark]");
  const inner = wm.querySelector("[data-wordmark-inner]");
  const word = inner.textContent.trim();
  inner.setAttribute("aria-label", word);
  inner.innerHTML = `<span class="wordmark__clip" aria-hidden="true">${[...word].map((c, i) => `<span class="ch" style="transition-delay:${(first ? 200 : 0) + i * (first ? 55 : 25)}ms">${esc(c)}</span>`).join("")}</span>`;
  wm.style.zIndex = 3;

  const fit = () => {
    wm.style.fontSize = "100px";
    const target = window.innerWidth - (mobile ? 32 : 2 * Math.max(16, window.innerWidth * 0.021));
    const w = inner.getBoundingClientRect().width || 1;
    const fs = Math.min(100 * (target / w), mobile ? 400 : 600);
    wm.style.fontSize = fs + "px";
    if (mobile) {
      wm.style.top = "calc(var(--header-h) + 22vw)";
      stage.style.setProperty("--m-top", `calc(var(--header-h) + 22vw + ${fs * 0.85}px + 18vw)`);
    } else {
      wm.style.top = `calc(${WORDMARK_Y}vw)`;
    }
  };
  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener("resize", () => {
    if (isMobile() !== mobile) location.reload();
    else fit();
  });

  // ---- small typographic notes --------------------------------------------
  const nP = projects.length, nF = items.length;
  const notes = mobile
    ? [
        { style: "left:var(--pad);top:calc(var(--header-h) + 4vw)", html: `${esc(site.tagline || "")}` },
        { style: "left:var(--pad);top:calc(var(--header-h) + 10vw)", html: `<strong>${esc(site.name || "")}</strong> — ${esc([site.role, site.location].filter(Boolean).join(" / "))}` },
      ]
    : [
        { style: `left:var(--pad);top:calc(var(--pad) + 2px)`, html: `<strong>${esc(site.name || "")}</strong><br>${esc([site.role, site.location].filter(Boolean).join(" / "))}` },
        { style: `left:6vw;top:${WORDMARK_Y - 3.2}vw`, cls: "stage__note--accent", html: `${esc(site.tagline || "")}` },
        { style: `right:var(--pad);top:${WORDMARK_Y + 14}vw;text-align:right`, html: `Selected frames <strong>(${pad2(nF)})</strong> — Projects <strong>(${pad2(nP)})</strong>` },
        { style: `left:var(--pad);top:calc(100vh - var(--pad) - 14px)`, html: `Scroll <span aria-hidden="true">↓</span>`, id: "scrollcue" },
      ];
  notes.forEach((n) => {
    const el = h(`<p class="stage__note mono reveal ${n.cls || ""}" style="${n.style}">${n.html}</p>`);
    el.dataset.delay = first ? 1200 : 200;
    stage.append(el);
  });

  // stage height = lowest photo
  const sizeStage = () => {
    let max = 0;
    figs.forEach((f) => (max = Math.max(max, f.offsetTop + f.offsetHeight)));
    stage.style.height = max + (mobile ? 40 : window.innerWidth * 0.06) + "px";
  };
  sizeStage();
  new ResizeObserver(sizeStage).observe(stage);
  figs.forEach((f) => new ResizeObserver(sizeStage).observe(f));

  // ---- footer --------------------------------------------------------------
  const foot = document.querySelector("[data-home-foot]");
  foot.innerHTML = `
    <a class="big-link reveal" href="${esc(DATA.workUrl || "")}" data-cursor="VIEW">All work <span aria-hidden="true">→</span></a>
    <div class="home-foot__meta mono reveal">
      <span>${esc(site.name || "")} — ${esc(site.location || "")}</span>
      <span>Local time <strong class="clock" data-clock></strong></span>
      <span>© ${new Date().getFullYear()} RACKOPHOTO</span>
    </div>`;
  foot.querySelector("a").href = document.querySelector('[data-nav="work"]').getAttribute("href");
  const clock = foot.querySelector("[data-clock]");
  const tick = () => (clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bratislava" }).format(new Date()));
  tick();
  setInterval(tick, 30000);

  // ---- motion ----------------------------------------------------------------
  watchImages(stage);
  requestAnimationFrame(() => setTimeout(() => wm.classList.add("is-in"), first ? 350 : 80));
  reveal(document);
  if (!mobile) depthScroll(figs);

  // brand in the corner appears once the big wordmark leaves the screen
  new IntersectionObserver(([e]) => document.body.classList.toggle("brand-on", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(wm);
  if (reducedMotion()) wm.classList.add("is-in");
}
