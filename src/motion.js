// Scrolling and time: what starts when a part of the page comes by.

export const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** Whether to go easy on this device: src/early.js guesses, and slow pictures tell. */
export const lean = () => document.documentElement.classList.contains("lean");
export const lighten = () => document.documentElement.classList.add("lean");

/** Turns any curve into one that CSS takes. */
const curve = (f, steps = 40) => `linear(${Array.from({ length: steps + 1 }, (_, i) => f(i / steps).toFixed(4)).join(", ")})`;
export const settle = curve((t) => 1 - (1 - t) ** 5);
export const glide = curve((t) => 1 - (1 - t) ** 4);
/** Goes a little too far, and comes back. */
export const over = (by) => curve((t) => 1 + (by + 1) * (t - 1) ** 3 + by * (t - 1) ** 2);

/** Brings `parts` in, one after the other, from the frame `from`. */
export function bring(parts, from, { long, apart = 0, ease }) {
  [...parts].forEach((part, i) => {
    part.style.willChange = "transform, opacity";
    const a = part.animate([from, { transform: "none", opacity: 1, filter: "none" }], { duration: long * 1000, delay: i * apart * 1000, easing: ease, fill: "backwards" });
    a.finished.then(() => (part.style.willChange = ""), () => {});
  });
}

/** Cuts a heading into words, each in a window of its own. */
export function words(heading) {
  const spans = [];
  const cut = heading.textContent.trim().split(/\s+/).flatMap((word, i) => {
    const [window, span] = [document.createElement("span"), document.createElement("span")];
    window.className = "word";
    span.textContent = word;
    window.append(span);
    spans.push(span);
    return i ? [" ", window] : [window];
  });
  heading.replaceChildren(...cut);
  return spans;
}

/* To be asked how high it is, or how far it has been scrolled, makes a browser lay
   the page out first. So it is asked once, and again when that has changed. */
const measured = () => ({ wide: document.documentElement.clientWidth, high: innerHeight, at: scrollY });
export const pane = measured();
const look = () => Object.assign(pane, measured());
addEventListener("resize", look, { passive: true });
addEventListener("scroll", () => (pane.at = scrollY), { passive: true, capture: true });

/* Where the parts of the page are is measured once, until one of them grows. */
const spots = new WeakMap();
let [age, tall] = [0, 0];
const grown = () => ([age, tall] = [age + 1, 0]);
if (typeof ResizeObserver !== "undefined") new ResizeObserver(grown).observe(document.body);
/** How far the page can be scrolled. */
export const long = () => Math.max(0, (tall ||= document.documentElement.scrollHeight) - pane.high);
/** Where `part` is in the window now, without asking the page to lay itself out. */
export function spot(part) {
  let s = spots.get(part);
  if (s?.age !== age) {
    const box = part.getBoundingClientRect();
    s = { age, top: box.top + scrollY, height: box.height };
    spots.set(part, s);
  }
  const top = s.top - pane.at;
  return { top, bottom: top + s.height, height: s.height };
}

/** What moves for ever in `parts` rests while they are out of the window. */
export function rests(parts, signal) {
  const sight = new IntersectionObserver((all) => all.forEach(({ target, isIntersecting }) => target.classList.toggle("away", !isIntersecting)), { rootMargin: "60px" });
  for (const part of parts) sight.observe(part);
  signal.addEventListener("abort", () => sight.disconnect());
}

/** All that has to know at once where the page has been scrolled to. */
const followers = new Set();
export const moved = () => followers.forEach((f) => f());

/** One listener for all that follows the scrolling. Gone when `signal` says so. */
export function follow(signal) {
  // Another page may be here, somewhere else.
  grown();
  look();
  const all = new Set();
  let [asked, at] = [0, -1];
  const run = () => {
    cancelAnimationFrame(asked);
    [asked, at] = [0, pane.at];
    for (const f of all) f();
  };
  const soon = () => (asked ||= requestAnimationFrame(run));
  followers.add(run);
  addEventListener("scroll", () => pane.at !== at && soon(), { passive: true, signal });
  addEventListener("resize", soon, { signal });
  signal.addEventListener("abort", () => (cancelAnimationFrame(asked), followers.delete(run), all.clear()));
  const on = (f) => (all.add(f), f(), () => all.delete(f));
  return {
    on,
    /** Once, when the top of `part` is above `line` of the window. */
    reach(part, line, then) {
      const off = on(() => {
        if (spot(part).top > pane.high * line) return;
        queueMicrotask(() => off());
        then();
      });
    },
    /** Each time the `line` of the window goes into `part`, or out of it. */
    inside(part, line, then) {
      let was = false;
      on(() => {
        const [box, y] = [spot(part), pane.high * line];
        const is = box.top <= y && box.bottom > y;
        if (is !== was) then((was = is));
      });
    },
  };
}
