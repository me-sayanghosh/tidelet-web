// The real Tidelet, compiled for the web, over a desktop that is an element of
// the page. The page is its window system: it hands in the pointer, and draws
// the two windows where they are told to be.

const KEYS = ["Enter", "Escape", "Tab", " ", "Backspace", "Delete", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
const [ISLAND, SETTINGS] = [0, 1];
const [MOVED, DOWN, UP, LEFT] = [0, 1, 2, 3];

/** How large everything is: on a phone an open card still has to fit. */
export const sizeOn = (stage) => (stage.clientWidth < 600 ? Math.min(0.85, (stage.clientWidth - 16) / 400) : 1);

/** What `about` tells of a window, in its order. */
export const look = (it, win) => {
  const [shown, turn, x, y, w, h, across, down, data, sx, sy, sw, sh, open] = Array.from({ length: 14 }, (_, i) => it.about(win, i));
  return { shown: !!shown, turn, x, y, w, h, across, down, data, solid: { x: sx, y: sy, w: sw, h: sh }, open: !!open };
};

/**
 * What the notice at the foot of the open card says, by the colour of its sign:
 * true for a green one, false for a red one, null for neither.
 */
export function verdict(it, s, scale = 1) {
  // A card this low has no room for a notice.
  if (s.solid.h / scale < 215) return null;
  const pixels = new Uint8ClampedArray(it.memory.buffer, s.data, s.across * s.down * 4);
  const by = s.across / s.w;
  /** How much greener than red it is there. */
  const green = (x, y) => {
    const at = (Math.round(y * by) * s.across + Math.round(x * by)) * 4;
    return pixels[at + 1] - pixels[at];
  };
  // Some looks are pink all over, so it is held against the card beside it.
  const card = green(s.solid.x + s.solid.w * 0.8, s.solid.y + s.solid.h - 29 * scale);
  let [good, bad] = [0, 0];
  for (let y = s.solid.y + s.solid.h - 48 * scale; y < s.solid.y + s.solid.h - 10 * scale; y++) {
    for (let x = s.solid.x + 10 * scale; x < s.solid.x + 48 * scale; x++) {
      const more = green(x, y) - card;
      if (more > 20) good++;
      if (more < -30) bad++;
    }
  }
  // Only the red sign has anything redder than its card, in every look.
  if (bad > 4) return false;
  return good > 4 ? true : null;
}

export async function load(from) {
  const answer = fetch(from);
  try {
    return (await WebAssembly.instantiateStreaming(answer, {})).instance.exports;
  } catch {
    // Some servers do not say that it is wasm.
    const bytes = await (await fetch(from)).arrayBuffer();
    return (await WebAssembly.instantiate(bytes, {})).instance.exports;
  }
}

/**
 * Puts the island on `stage`. `frame` holds the settings window: an element
 * with a canvas, a bar to move it by and a button to close it. `moved` is told
 * where the island is each time that changes. It rests for good at `signal`.
 */
export function run(it, stage, frame, moved = () => {}, signal = undefined) {
  const canvas = stage.querySelector("[data-island]");
  const grip = stage.querySelector("[data-grip]");
  const page = frame.querySelector("canvas");
  const dense = () => Math.min(window.devicePixelRatio || 1, 2);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const began = performance.now();
  const now = () => (performance.now() - began) / 1000;
  const room = () => [stage.clientWidth, stage.clientHeight, dense()];

  // The clock in the island is that of the visitor.
  const wall = Date.now() / 1000 - new Date().getTimezoneOffset() * 60;
  it.start(...room(), wall, sizeOn(stage), calm.matches);

  const drawn = [-1, -1];
  let [timer, waiting, awake] = [0, 0, true];

  const paint = (win, on, s) => {
    if (drawn[win] === s.turn) return;
    drawn[win] = s.turn;
    if (on.width !== s.across || on.height !== s.down) [on.width, on.height] = [s.across, s.down];
    if (!s.across || !s.down) return;
    const pixels = new Uint8ClampedArray(it.memory.buffer, s.data, s.across * s.down * 4);
    on.getContext("2d").putImageData(new ImageData(pixels, s.across, s.down), 0, 0);
  };

  const place = (e, x, y, w, h) => {
    e.style.transform = `translate(${x}px, ${y}px)`;
    [e.style.width, e.style.height] = [`${w}px`, `${h}px`];
  };

  const draw = () => {
    const s = look(it, ISLAND);
    canvas.hidden = grip.hidden = !s.shown;
    if (s.shown) {
      paint(ISLAND, canvas, s);
      place(canvas, s.x, s.y, s.w, s.h);
      place(grip, s.x + s.solid.x, s.y + s.solid.y, s.solid.w, s.solid.h);
      grip.dataset.open = s.open;
      moved({ x: s.x + s.solid.x, y: s.y + s.solid.y, w: s.solid.w, h: s.solid.h }, s);
    }
    const p = look(it, SETTINGS);
    if (frame.hidden === p.shown) {
      frame.hidden = !p.shown;
      if (p.shown) centre(p);
    }
    if (p.shown) {
      paint(SETTINGS, page, p);
      [page.style.width, page.style.height] = [`${p.w * fit(p)}px`, `${p.h * fit(p)}px`];
    }
    const long = it.link();
    if (long) {
      const text = new TextDecoder().decode(new Uint8Array(it.memory.buffer, it.text_at(), long));
      window.open(text, "_blank", "noopener");
    }
  };

  const tick = () => {
    [timer, waiting] = [0, 0];
    if (!awake) return;
    const wait = it.frame(now());
    draw();
    if (wait <= 0) waiting = requestAnimationFrame(tick);
    else timer = setTimeout(() => (waiting = requestAnimationFrame(tick)), wait * 1000);
  };
  const soon = () => {
    clearTimeout(timer);
    if (!waiting) waiting = requestAnimationFrame(tick);
  };

  const wake = (on) => {
    awake = on;
    if (on) soon();
  };

  // The settings window is moved by its bar, like any other.
  let spot = { x: 0, y: 0 };
  const put = (x, y) => {
    const [w, h] = [stage.clientWidth, stage.clientHeight];
    spot = { x: Math.min(Math.max(x, 60 - frame.offsetWidth), w - 60), y: Math.min(Math.max(y, 0), h - 40) };
    frame.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
  };
  // On a small screen the window is a small picture of itself.
  const fit = (p) => Math.min(1, (stage.clientWidth - 24) / p.w, (stage.clientHeight - 60) / p.h);
  const centre = (p) => put((stage.clientWidth - p.w * fit(p)) / 2, Math.max((stage.clientHeight - p.h * fit(p) - 36) / 2, 0));
  const bar = frame.querySelector("[data-bar]");
  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const from = { x: e.clientX - spot.x, y: e.clientY - spot.y };
    const move = (m) => put(m.clientX - from.x, m.clientY - from.y);
    bar.setPointerCapture(e.pointerId);
    bar.addEventListener("pointermove", move);
    bar.addEventListener("lostpointercapture", () => bar.removeEventListener("pointermove", move), { once: true });
  });
  frame.querySelector("[data-close]").addEventListener("click", () => (it.closed(), soon()));

  const held = (e) => (e.ctrlKey || e.metaKey ? 1 : 0) | (e.altKey ? 2 : 0) | (e.shiftKey ? 4 : 0);
  const tell = (win, what, e) => {
    const box = stage.getBoundingClientRect();
    const [sx, sy] = [e.clientX - box.left - stage.clientLeft, e.clientY - box.top - stage.clientTop];
    let [x, y] = [sx, sy];
    if (win === ISLAND) {
      const s = look(it, ISLAND);
      [x, y] = [sx - s.x, sy - s.y];
    } else {
      const own = page.getBoundingClientRect();
      const by = look(it, SETTINGS).w / own.width;
      [x, y] = [(e.clientX - own.left) * by, (e.clientY - own.top) * by];
    }
    it.pointer(what, win, x, y, sx, sy, e.button === 2, held(e));
    soon();
  };

  for (const [win, on] of [[ISLAND, grip], [SETTINGS, page]]) {
    on.addEventListener("pointermove", (e) => tell(win, MOVED, e));
    on.addEventListener("pointerdown", (e) => {
      on.setPointerCapture(e.pointerId);
      // Only the keyboard needs to see where it is.
      on.focus({ preventScroll: true, focusVisible: false });
      tell(win, MOVED, e);
      tell(win, DOWN, e);
    });
    on.addEventListener("pointerup", (e) => {
      tell(win, UP, e);
      // A finger that is lifted points at nothing.
      if (e.pointerType === "touch") tell(win, LEFT, e);
    });
    on.addEventListener("pointercancel", (e) => (tell(win, UP, e), tell(win, LEFT, e)));
    on.addEventListener("pointerleave", (e) => on.hasPointerCapture(e.pointerId) || tell(win, LEFT, e));
    on.addEventListener("contextmenu", (e) => e.preventDefault());
    on.addEventListener(
      "wheel",
      (e) => {
        // Over the bar, the wheel still scrolls the page.
        if (win === ISLAND && !look(it, ISLAND).open) return;
        e.preventDefault();
        const line = e.deltaMode === 1 ? 16 : 1;
        it.wheel(win, -e.deltaX * line, -e.deltaY * line, e.deltaMode === 0 && Math.abs(e.deltaX) + Math.abs(e.deltaY) < 80);
        soon();
      },
      { passive: false },
    );
    on.addEventListener("keydown", (e) => {
      // Tab goes on through the page, so nobody is caught in here.
      if (e.key === "Tab" || e.metaKey) return;
      const code = KEYS.indexOf(e.key);
      const letter = e.key.length === 1;
      if (code < 0 && !letter) return;
      e.preventDefault();
      if (code >= 0 || e.ctrlKey) it.key(win, code >= 0 ? code : e.key.toLowerCase().codePointAt(0), held(e));
      if (letter && !e.ctrlKey) {
        const text = new TextEncoder().encode(e.key);
        const at = it.room(text.length);
        new Uint8Array(it.memory.buffer, at, text.length).set(text);
        it.typed(win);
      }
      soon();
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (e.target === grip || !look(it, ISLAND).open || e.target.closest("[data-play], [data-make]")) return;
    it.blurred();
    soon();
  }, { signal });
  let seen = true;
  document.addEventListener("visibilitychange", () => wake(seen && !document.hidden), { signal });
  const sight = new IntersectionObserver((all) => wake((seen = all.at(-1).isIntersecting) && !document.hidden));
  sight.observe(stage);
  const sized = new ResizeObserver(() => (it.resize(...room()), soon()));
  sized.observe(stage);
  signal?.addEventListener("abort", () => (wake(false), sight.disconnect(), sized.disconnect()));
  soon();

  return {
    /** See `play` in the app: news, a question, a call, open, settings, places, themes, cards. */
    play: (what) => (it.play(what), soon()),
    close: () => (it.blurred(), soon()),
    state: () => look(it, ISLAND),
  };
}
