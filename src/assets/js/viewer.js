// Full-screen photograph viewer ---------------------------------------------
// The thumbnail lifts out of the page and expands (FLIP), then the high-res file
// fades in on top. Close: X, Escape, click outside, swipe down, browser Back.
// Navigate: arrow keys, buttons, click on photo, swipe left / right.
import { bestSrc, pad2, reducedMotion, isMobile, esc } from "./util.js";

const root = document.querySelector("[data-viewer]");
const $ = (s) => root?.querySelector(s);

let items = [];
let index = 0;
let opener = null;      // element to return focus to
let getOrigin = null;   // (i) => element showing photo i on the page
let current = null;     // current .viewer__img wrapper
let hiddenOrigin = null;
let isOpen = false;
let pushed = false;
let busy = false;

const DUR = () => (reducedMotion() ? 0 : 900);

function frameRect(img) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const m = isMobile();
  const box = m
    ? { x: 0, y: 64, w: vw, h: vh - 64 - 210 }
    : { x: Math.max(96, vw * 0.075), y: 70, w: vw - 2 * Math.max(96, vw * 0.075), h: vh - 70 - 170 };
  const r = img.w / img.h;
  let w = box.w, hgt = w / r;
  if (hgt > box.h) { hgt = box.h; w = hgt * r; }
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - hgt) / 2, w, h: hgt };
}

function makeFrame(item, startSrc) {
  const rect = frameRect(item.img);
  const el = document.createElement("div");
  el.className = "viewer__img";
  el.dataset.cursor = items.length > 1 ? "NEXT" : "";
  Object.assign(el.style, { left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px", background: item.img.c });
  const lo = new Image();
  lo.alt = "";
  lo.src = startSrc || bestSrc(item.img, 480);
  lo.draggable = false;
  const hi = new Image();
  hi.className = "hi";
  hi.alt = item.alt || "";
  hi.draggable = false;
  hi.decoding = "async";
  hi.onload = () => hi.classList.add("is-loaded");
  hi.src = bestSrc(item.img, rect.w * Math.min(window.devicePixelRatio || 1, 2));
  el.append(lo, hi);
  el._rect = rect;
  return el;
}

function updateInfo() {
  const it = items[index];
  $("[data-v-index]").textContent = pad2(index + 1);
  $("[data-v-total]").textContent = pad2(items.length);
  $("[data-v-title]").textContent = it.title || "";
  $("[data-v-meta]").textContent = (it.meta || []).join("  ·  ");
  $("[data-v-caption]").textContent = it.caption || "";
  const link = $("[data-v-link]");
  if (it.link) { link.href = it.link; link.hidden = false; } else link.hidden = true;
  $("[data-v-prev]").disabled = items.length < 2;
  $("[data-v-next]").disabled = items.length < 2;
  $("[data-v-live]").textContent = `Photo ${index + 1} of ${items.length}${it.title ? ", " + it.title : ""}`;
  // preload neighbours
  [index + 1, index - 1].forEach((i) => {
    const n = items[(i + items.length) % items.length];
    if (n) new Image().src = bestSrc(n.img, frameRect(n.img).w * Math.min(window.devicePixelRatio || 1, 2));
  });
}

function originEl(i) {
  const el = getOrigin?.(i);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight || r.width < 2) return null;
  return el;
}

function flipFrom(el, fromRect) {
  const to = el._rect;
  const sx = fromRect.width / to.w;
  const sy = fromRect.height / to.h;
  el.style.transition = "none";
  el.style.transform = `translate(${fromRect.left - to.x}px, ${fromRect.top - to.y}px) scale(${sx}, ${sy})`;
  el.getBoundingClientRect();
  el.style.transition = `transform ${DUR()}ms cubic-bezier(0.7, 0, 0.15, 1)`;
  el.style.transform = "none";
}

export function openViewer(list, i, opts = {}) {
  if (!root || !list.length) return;
  items = list;
  index = i;
  getOrigin = opts.getOrigin || null;
  opener = document.activeElement;
  isOpen = true;
  root.hidden = false;
  document.documentElement.classList.add("viewer-lock");
  updateInfo();

  const src = originEl(index);
  const thumb = src?.querySelector("img");
  current = makeFrame(items[index], thumb?.currentSrc || thumb?.src);
  $("[data-v-stage]").append(current);

  if (src && DUR()) {
    flipFrom(current, (thumb || src).getBoundingClientRect());
    hiddenOrigin = src;
    src.style.visibility = "hidden";
  } else if (DUR()) {
    current.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.7,.1,1)" });
  }
  requestAnimationFrame(() => root.classList.add("is-open"));
  setTimeout(() => root.classList.add("is-settled"), DUR() * 0.6);
  setTimeout(() => $("[data-v-close]").focus({ preventScroll: true }), 50);

  if (!pushed) {
    history.pushState({ rpViewer: true }, "");
    pushed = true;
  }
}

function restoreOrigin() {
  if (hiddenOrigin) hiddenOrigin.style.visibility = "";
  hiddenOrigin = null;
}

export function closeViewer({ fromPop = false } = {}) {
  if (!isOpen) return;
  isOpen = false;
  if (pushed && !fromPop) history.back();
  pushed = false;
  root.classList.remove("is-settled");

  const el = current;
  const src = originEl(index);
  const finish = () => {
    root.hidden = true;
    root.classList.remove("is-open");
    $("[data-v-stage]").innerHTML = "";
    restoreOrigin();
    document.documentElement.classList.remove("viewer-lock");
    const back = (src && src.querySelector("button, a")) || opener;
    back?.focus?.({ preventScroll: true });
  };
  if (!DUR()) return finish();

  root.classList.remove("is-open"); // backdrop fades
  if (src && el) {
    // swap the hidden origin to the current photo's tile
    restoreOrigin();
    hiddenOrigin = src;
    src.style.visibility = "hidden";
    const r = (src.querySelector("img") || src).getBoundingClientRect();
    const to = el._rect;
    el.style.transition = `transform 800ms cubic-bezier(0.7, 0, 0.15, 1)`;
    el.style.transform = `translate(${r.left - to.x}px, ${r.top - to.y}px) scale(${r.width / to.w}, ${r.height / to.h})`;
    setTimeout(finish, 800);
  } else {
    el?.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.97)" }], { duration: 500, fill: "forwards", easing: "ease" });
    setTimeout(finish, 520);
  }
}

function go(dir) {
  if (!isOpen || busy || items.length < 2) return;
  busy = true;
  index = (index + dir + items.length) % items.length;
  const old = current;
  current = makeFrame(items[index]);
  $("[data-v-stage]").append(current);
  updateInfo();
  restoreOrigin();
  const d = DUR() ? 750 : 0;
  const shift = Math.min(80, window.innerWidth * 0.06) * dir;
  if (d) {
    old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-shift}px)` }], { duration: d * 0.8, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
    current.animate([{ opacity: 0, transform: `translateX(${shift}px)` }, { opacity: 1, transform: "none" }], { duration: d, easing: "cubic-bezier(.2,.7,.1,1)" });
  }
  setTimeout(() => { old.remove(); busy = false; }, d * 0.8);
}

function relayout() {
  if (!isOpen || !current) return;
  const r = frameRect(items[index].img);
  current._rect = r;
  Object.assign(current.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px", transform: "none", transition: "none" });
}

// ---- wiring ---------------------------------------------------------------
if (root) {
  $("[data-v-close]").addEventListener("click", () => closeViewer());
  $("[data-v-prev]").addEventListener("click", () => go(-1));
  $("[data-v-next]").addEventListener("click", () => go(1));
  $("[data-v-link]").addEventListener("click", () => {
    // leaving to the project: drop the history entry silently
    pushed = false;
  });

  root.addEventListener("click", (e) => {
    if (e.target.closest(".viewer__info, .viewer__nav, .viewer__close")) return;
    if (e.target.closest(".viewer__img")) { if (!dragMoved) go(1); return; }
    if (!dragMoved) closeViewer();
  });

  document.addEventListener("keydown", (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") { e.preventDefault(); closeViewer(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    else if (e.key === "Tab") {
      // keep focus inside the dialog
      const f = [...root.querySelectorAll("button:not([disabled]), a[href]:not([hidden])")].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener("popstate", () => { if (isOpen) { pushed = false; closeViewer({ fromPop: true }); } });
  window.addEventListener("resize", relayout);

  // touch: swipe left / right to navigate, down to close
  let sx = 0, sy = 0, dragging = false, dragMoved = false;
  const stage = $("[data-v-stage]");
  root.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || e.target.closest(".viewer__info, .viewer__nav, .viewer__close")) { dragMoved = false; return; }
    dragging = true; dragMoved = false; sx = e.clientX; sy = e.clientY;
  });
  root.addEventListener("pointermove", (e) => {
    if (!dragging || !current) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 8) dragMoved = true;
    current.style.transition = "none";
    current.style.transform = Math.abs(dx) > Math.abs(dy) ? `translateX(${dx * 0.6}px)` : `translateY(${Math.max(0, dy) * 0.6}px)`;
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (current) { current.style.transition = "transform .5s cubic-bezier(.2,.7,.1,1)"; current.style.transform = "none"; }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx)) closeViewer();
    setTimeout(() => (dragMoved = false), 50);
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);
  stage.style.touchAction = "none";
}

export const viewerAvailable = () => !!root;
export { esc };
