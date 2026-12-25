// Scrolling and time: what starts when a part of the page comes by.

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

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

/** One listener for all that follows the scrolling. Gone when `signal` says so. */
export function follow(signal) {
  const all = new Set();
  let asked = 0;
  const run = () => {
    asked = 0;
    for (const f of all) f();
  };
  const soon = () => (asked ||= requestAnimationFrame(run));
  addEventListener("scroll", soon, { passive: true, signal });
  addEventListener("resize", soon, { signal });
  signal.addEventListener("abort", () => (cancelAnimationFrame(asked), all.clear()));
  const on = (f) => (all.add(f), f(), () => all.delete(f));
  return {
    on,
    /** Once, when the top of `part` is above `line` of the window. */
    reach(part, line, then) {
      const off = on(() => {
        if (part.getBoundingClientRect().top > innerHeight * line) return;
        queueMicrotask(() => off());
        then();
      });
    },
    /** Each time the `line` of the window goes into `part`, or out of it. */
    inside(part, line, then) {
      let was = false;
      on(() => {
        const [box, y] = [part.getBoundingClientRect(), innerHeight * line];
        const is = box.top <= y && box.bottom > y;
        if (is !== was) then((was = is));
      });
    },
  };
}
