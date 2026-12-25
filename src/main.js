// Starts what every page has, once, and what a page has of its own each time it
// is shown. Going to another page changes its words; the sky and the island stay.
import { glideTo, halt, startGlide } from "./glide.js";
import { atPage, howFar, low, startIsle } from "./isle.js";
import { calm, follow, pane, rests, spot } from "./motion.js";
import { marks, startShow } from "./show.js";
import { letSink, startSky, turnTo } from "./sky.js";
import { systemOf } from "./system.js";

const $ = (what) => document.querySelector(what);
const system = systemOf({ userAgent: navigator.userAgent, platform: navigator.userAgentData?.platform || navigator.platform, touch: navigator.maxTouchPoints });
let gone = new AbortController();

/** What only some pages have comes with them. Each is started with the page. */
const PARTS = {
  ".hero": () => import("./story.js").then((it) => it.startStory),
  ".desk": () => import("./real.js").then((it) => it.real),
  ".dials": () => import("./studio.js").then((it) => it.studio),
};
const needs = (page) => Promise.all(Object.keys(PARTS).filter((what) => page.querySelector(what)).map((what) => PARTS[what]()));

/** On the first page the hour goes with the scrolling: each part has its own. */
function hours(scroll) {
  const parts = [...document.querySelectorAll("main > [data-time]")];
  scroll.on(() => {
    let time = Number(parts[0].dataset.time);
    for (const part of parts.slice(1)) {
      const x = Math.min(1, Math.max(0, 1.5 - (2 * spot(part).top) / pane.high));
      time += (Number(part.dataset.time) - time) * x * x * (3 - 2 * x);
    }
    turnTo(time);
  });
}

function begin(first, parts) {
  gone.abort();
  gone = new AbortController();
  const { signal } = gone;
  const scroll = follow(signal);
  const home = !!$(".hero");
  atPage();
  scroll.on(howFar);
  letSink(!home);
  if (home) hours(scroll);
  else turnTo(Number(document.body.dataset.time), first);
  for (const start of parts) start(scroll, signal);
  if (system && $(`#os-${system}`)) $(`#os-${system}`).checked = true;
  if ($(".pick") && location.hash) {
    const asked = $(`#os-${location.hash.slice(1)}`);
    if (asked) asked.checked = true;
  }
  rests(document.querySelectorAll(".shelf, .desk"), signal);
  marks();
}

startSky(Number(document.body.dataset.time));
startIsle();
startShow();
startGlide();
// Without them the page still has its words, its sky and its island.
needs(document).catch(() => []).then((parts) => going || begin(true, parts));

/* Going on without a new page, where the browser can. */
const pages = new Map();
const fetched = (path) => {
  if (!pages.has(path)) {
    pages.set(path, fetch(path).then((r) => {
      if (!r.ok || !r.headers.get("content-type")?.includes("html")) throw new Error(`${path}: ${r.status}`);
      return r.text();
    }));
    pages.get(path).catch(() => pages.delete(path));
  }
  return pages.get(path);
};
const ours = (a) => a && a.origin === location.origin && !a.target && !a.hasAttribute("download") && !/\.\w+$/.test(a.pathname);

let going = 0;
async function go(url, { back = false, y = 0 } = {}) {
  const mine = ++going;
  let [next, parts] = [null, []];
  try {
    next = new DOMParser().parseFromString(await fetched(url.pathname), "text/html");
    if (!next.querySelector("main")) throw new Error("no page");
    parts = await needs(next);
  } catch {
    return location.assign(url);
  }
  if (mine !== going) return;
  if (!back) {
    history.replaceState({ y: scrollY }, "");
    history.pushState({ y: 0 }, "", url);
  }
  const swap = () => {
    halt();
    gone.abort();
    for (const part of ["main", "footer"]) $(part).replaceWith(document.adoptNode(next.querySelector(part)));
    document.title = next.title;
    for (const what of ['meta[name="description"]', 'link[rel="canonical"]']) $(what).replaceWith(document.adoptNode(next.querySelector(what)));
    Object.assign(document.body.dataset, next.body.dataset);
    document.documentElement.classList.remove("first");
    const to = url.hash && document.getElementById(url.hash.slice(1));
    if (to) to.scrollIntoView();
    else scrollTo(0, y);
    begin(false, parts);
  };
  if (document.startViewTransition && !calm.matches) {
    const { classList } = document.documentElement;
    classList.add("turning");
    const turn = document.startViewTransition(swap);
    // A window that changes its size meanwhile ends the turning early. The page is there all the same.
    turn.ready.catch(() => {});
    turn.finished.catch(() => {}).finally(() => mine === going && classList.remove("turning"));
    await turn.updateCallbackDone;
  } else swap();
  // Those who cannot see it change are told, and Tab goes on from its top.
  $("main").focus({ preventScroll: true });
  $("#said").textContent = document.title;
}
history.scrollRestoration = "manual";
if (history.state?.y) scrollTo(0, history.state.y);
let kept = 0;
addEventListener("scroll", () => {
  clearTimeout(kept);
  kept = setTimeout(() => history.replaceState({ y: scrollY }, ""), 150);
}, { passive: true });

document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !ours(a)) return;
  if (a.pathname === location.pathname) {
    const there = a.hash && document.getElementById(a.hash.slice(1));
    if (there ? a.matches(".skip") : a.closest("#isle") === null) return;
    e.preventDefault();
    if (there) history.pushState({ y: scrollY }, "", a.hash);
    // The island hangs over the top, so there is room left for it.
    return glideTo(there ? there.getBoundingClientRect().top + scrollY - (low() ? 28 : 110) : 0);
  }
  e.preventDefault();
  clearTimeout(kept);
  go(new URL(a.href));
});
// It is there before the click.
document.addEventListener("pointerover", (e) => {
  const a = e.target.closest?.("a[href]");
  if (ours(a) && a.pathname !== location.pathname) fetched(a.pathname).catch(() => {});
}, { passive: true });
let path = location.pathname;
addEventListener("popstate", (e) => {
  if (location.pathname === path) return e.state && scrollTo(0, e.state.y ?? 0);
  go(new URL(location.href), { back: true, y: e.state?.y ?? 0 });
});
new MutationObserver(() => (path = location.pathname)).observe($("title"), { childList: true });
