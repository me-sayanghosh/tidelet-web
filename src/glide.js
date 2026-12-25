// Scrolling that glides. A notch of a mouse wheel is a jump of a hundred pixels,
// and all that follows the scrolling would jump along; here it is a push. A
// finger on glass or on a pad is smooth as it is, and stays nearly as it was.
import { calm, moved } from "./motion.js";

/** How fast the page follows: a wheel is softened, a pad only evened out. */
const [WHEEL, PAD] = [17, 60];
const long = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
const within = (y) => Math.min(long(), Math.max(0, y));

let [at, mid, to, sent] = [0, 0, 0, 0];
let [pull, asked, last, late, wheeled] = [WHEEL, 0, 0, 0, 0];
let trip = null;
let tired = false;

export function halt() {
  cancelAnimationFrame(asked);
  [asked, last, trip] = [0, 0, null];
}
function put(y) {
  scrollTo({ top: y, behavior: "instant" });
  sent = scrollY;
  // What follows the scrolling moves in this very picture, not in the next.
  moved();
}
function tick(t) {
  asked = 0;
  // Somebody else has moved the page: it is theirs.
  if (Math.abs(scrollY - sent) > 2) return halt();
  const by = last ? (t - last) / 1000 : 1 / 60;
  last = t;
  if (trip) {
    trip.began ??= t;
    const p = Math.min(1, (t - trip.began) / trip.long);
    put(trip.from + (trip.to - trip.from) * (p < 0.5 ? 8 * p ** 4 : 1 - (2 - 2 * p) ** 4 / 2));
    if (p === 1) return halt();
  } else {
    // Where the browser cannot keep up, its own scrolling is the better one.
    late = by > 0.05 ? late + 1 : Math.max(0, late - 0.2);
    if (late > 10) tired = true;
    // It follows what follows the wheel, so it starts as softly as it stops.
    const near = 1 - Math.exp(-pull * Math.min(by, 0.05));
    mid += (to - mid) * near;
    at += (mid - at) * near;
    if (Math.abs(to - at) < 0.35) at = to;
    put(at);
    if (at === to) return halt();
  }
  asked = requestAnimationFrame(tick);
}
function push(by, how) {
  if (!asked || trip) {
    halt();
    at = mid = to = sent = scrollY;
  }
  pull = how;
  to = within(to + by);
  if (to !== at) asked ||= requestAnimationFrame(tick);
}

/** Goes to `y` in one soft move, the longer the further. */
export function glideTo(y) {
  halt();
  const goal = within(y);
  if (calm.matches || document.hidden) return scrollTo({ top: goal, behavior: "instant" });
  sent = scrollY;
  trip = { from: scrollY, to: goal, long: Math.min(1500, 420 + Math.abs(goal - scrollY) * 0.14) };
  asked = requestAnimationFrame(tick);
}

/** Whether something under the pointer has scrolling of its own left that way. */
function own(from, way) {
  for (let e = from; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    if (e.scrollHeight <= e.clientHeight + 1) continue;
    if (!/auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    if (way > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 1 : e.scrollTop > 0) return true;
  }
  return false;
}

/** A pad sends many small whole steps, a wheel few and large or uneven ones. */
export const isPad = ({ deltaMode, deltaY }, gap) => deltaMode === 0 && ((Number.isInteger(deltaY) && Math.abs(deltaY) < 60) || (gap < 24 && Math.abs(deltaY) < 30));

const KEYS = { ArrowDown: 90, ArrowUp: -90, PageDown: 0.86, PageUp: -0.86, " ": 0.86, Home: -Infinity, End: Infinity };

export function startGlide() {
  addEventListener("wheel", (e) => {
    if (e.defaultPrevented || tired || calm.matches || e.ctrlKey || e.metaKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (own(e.target, e.deltaY)) return;
    e.preventDefault();
    const gap = e.timeStamp - wheeled;
    wheeled = e.timeStamp;
    push(e.deltaY * [1, 33, innerHeight * 0.86][e.deltaMode], isPad(e, gap) ? PAD : WHEEL);
  }, { passive: false });
  addEventListener("keydown", (e) => {
    const by = KEYS[e.key];
    if (by === undefined || e.defaultPrevented || calm.matches || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input, textarea, select, button, [tabindex='0'], #isle") || own(e.target, by)) return;
    e.preventDefault();
    if (!Number.isFinite(by)) return glideTo(by < 0 ? 0 : long());
    push((Math.abs(by) < 1 ? by * innerHeight : by) * (e.key === " " && e.shiftKey ? -1 : 1), WHEEL);
  });
  // A hand on the page holds it.
  for (const what of ["pointerdown", "touchstart"]) addEventListener(what, halt, { passive: true });
}
