// The app itself, compiled for the web, on the small desktop of the first page.
// What happens on the desktop shows on the island, and the other way round.
import { terminal, tries, windows } from "./desk.js";
import { load, run, sizeOn, verdict } from "./island.js";
import { stepAside } from "./isle.js";
import { calm, pane, spot } from "./motion.js";
import { sea } from "./sea.js";

const MARGIN = 8;
/** Waits until the page has not been scrolled for a moment, or `now` says it is high time. */
const still = (now) => new Promise((then) => {
  const look = (was) => (scrollY === was || now() ? then() : setTimeout(look, 140, scrollY));
  look(-1);
});

export function real(scroll, signal) {
  const desk = document.querySelector(".desk");
  const $ = (what) => desk.querySelector(what);
  const [stage, grip, frame, pin, spots] = ["#stage", "[data-grip]", "#settings", ".pin", ".spots"].map($);
  const [log, done] = [terminal($(".log")), tries($(".note"))];
  const said = document.querySelector("#said");
  let [it, app, last] = [null, null, null];
  // What the visitor is doing with the island.
  let [touched, held, rest, click] = [false, null, null, 1];
  let question = ""; // "", "asked", "seen" while its card is open, "going" once it closes

  scroll.reach(desk, 1.6, () => sea($("#sea"), signal));
  windows(stage);

  // Two islands on one spot is one too many: the menu makes room for the app.
  scroll.on(() => {
    const box = spot(desk);
    stepAside(box.top < 58 && box.bottom > 240);
  });
  signal.addEventListener("abort", () => stepAside(false));

  // Kept, as it is asked for in every picture.
  const size = { w: stage.clientWidth, h: stage.clientHeight };
  const sized = new ResizeObserver(() => Object.assign(size, { w: stage.clientWidth, h: stage.clientHeight }));
  sized.observe(stage);
  signal.addEventListener("abort", () => sized.disconnect());
  const small = () => size.w < 600;
  const scale = sizeOn(stage);

  /** The little screen in the dock shows where the island is. */
  const map = (box) => {
    const { w, h } = size;
    pin.style.left = `${((box.x + box.w / 2) / w) * 100}%`;
    pin.style.top = `${((box.y + box.h / 2) / h) * 100}%`;
    pin.style.width = `${Math.max(box.w / w, 0.05) * 100}%`;
    pin.style.height = `${Math.max(box.h / h, 0.1) * 100}%`;
  };

  /** While it is dragged, the places it would snap to show themselves. */
  const near = (box) => {
    const [x, y] = [box.x + box.w / 2, box.y + box.h / 2];
    let [best, far] = [null, 120];
    for (const spot of spots.children) {
      const away = Math.hypot(spot.offsetLeft + spot.offsetWidth / 2 - x, spot.offsetTop + spot.offsetHeight / 2 - y);
      if (away < far) [best, far] = [spot, away];
    }
    for (const spot of spots.children) spot.classList.toggle("near", spot === best);
  };

  /** The question is open while its card is, and that has a height of its own. */
  const watch = (s) => {
    const high = s.solid.h / scale;
    if (question === "seen" && !s.open) question = "asked";
    if (question === "asked" && s.open && Math.abs(high - 164) < 2) question = "seen";
    if (question !== "seen" || high < 195) return;
    question = "going";
    setTimeout(() => {
      question = "";
      if (signal.aborted) return;
      if (click < 0.45) return log.here();
      log.outcome(verdict(it, app.state(), scale));
      done("answer");
    }, 420);
  };

  const moved = (box, s) => {
    last = { box, s };
    map(box);
    watch(s);
    if (held?.far) near(box);
    if (s.open && touched) done("point");
  };

  grip.addEventListener("pointerdown", (e) => {
    held = { x: e.clientX, y: e.clientY, far: false, alt: false };
    if (last && !last.s.open) rest = [last.box.w, last.box.h].sort((a, b) => b - a);
  });
  grip.addEventListener("pointermove", (e) => {
    touched = true;
    if (!held || held.far || Math.hypot(e.clientX - held.x, e.clientY - held.y) < 14) return;
    held.far = true;
    const [long, thick] = rest ?? [259 * scale, 34 * scale];
    stage.style.setProperty("--long", `${long}px`);
    stage.style.setProperty("--thick", `${thick}px`);
    stage.classList.add("towed");
  });
  const drop = (e) => {
    const box = grip.getBoundingClientRect();
    if (e.type === "pointerup") click = (e.clientX - box.left) / box.width;
    const was = held;
    held = null;
    stage.classList.remove("towed");
    if (!was?.far) return;
    // It takes a moment to come to rest.
    setTimeout(() => {
      if (signal.aborted || held || !last) return;
      const { x, y, w, h } = last.box;
      const gap = Math.min(x, y, stage.clientWidth - x - w, stage.clientHeight - y - h);
      if (e.altKey && gap > MARGIN * 2) done("alt");
      if (Math.min(x, stage.clientWidth - x - w) < MARGIN * 2) done("side");
    }, 900);
  };
  grip.addEventListener("pointerup", drop);
  grip.addEventListener("pointercancel", drop);
  // This is there before the listeners of the app, which has no key to open it.
  grip.addEventListener("keydown", (e) => {
    [touched, click] = [true, 1];
    if (last?.s.open || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    app.play(3);
  });

  /* What the dock makes happen. */
  const call = $(".call");
  const makes = {
    async tests(b) {
      if (b) b.disabled = true;
      await log.tests();
      if (b) b.disabled = false;
      if (signal.aborted) return;
      app.play(0);
      said.textContent = "142 tests passed. The island says so.";
    },
    ask() {
      if (question) return last?.s.open || app.play(3);
      question = "asked";
      log.asks();
      app.play(1);
      said.textContent = "Claude Code asks for permission on the island.";
      // After two minutes the app gives the question back.
      const mine = (makes.turn = {});
      setTimeout(() => {
        if (signal.aborted || makes.turn !== mine || !question) return;
        question = "";
        log.here();
      }, 120500);
    },
    call() {
      const on = call.hidden;
      call.hidden = !on;
      const b = $('.dock [data-make="call"]');
      b.setAttribute("aria-pressed", String(on));
      b.querySelector("span").textContent = on ? "Hang up" : "A call";
      app.play(2);
      said.textContent = on ? "A call began. The island shows the microphone." : "The call is over.";
    },
  };
  const ready = () => {
    for (const b of document.querySelectorAll("[data-play]")) {
      b.addEventListener("click", () => {
        app.play(Number(b.dataset.play));
        if (b.dataset.says) said.textContent = b.dataset.says;
      }, { signal });
      b.disabled = false;
    }
    for (const b of desk.querySelectorAll("[data-make]")) {
      b.addEventListener("click", () => makes[b.dataset.make](b));
      b.disabled = false;
    }
    desk.classList.add("afloat");
  };

  /** Shows by itself what it does, once, until somebody takes over. */
  const show = async () => {
    let own = false;
    desk.addEventListener("pointerdown", () => (own = true), { once: true });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(700);
    if (own || signal.aborted) return;
    await makes.tests();
    await wait(4600);
    if (own || touched || signal.aborted || small()) return;
    app.play(40);
  };

  // It is far larger than all the rest of the page, so it comes when it is near, and
  // for those who save data only once they are there.
  scroll.reach(desk, navigator.connection?.saveData ? 0.8 : 3, async () => {
    try {
      it = await load("/assets/island.wasm");
      // Starting it takes a while, so it waits for a moment when nothing moves.
      await still(() => spot(desk).top < pane.high * 0.9);
      if (signal.aborted) return;
      app = run(it, stage, frame, moved, signal);
      ready();
      if (!calm.matches) scroll.reach(desk, 0.55, show);
    } catch (e) {
      // Without it, the page still says all there is to say.
      document.querySelector(".real").classList.add("aground");
      $(".waits").textContent = "The app could not start in this browser. The download will.";
      console.warn("The island could not be started:", e);
    }
  });
}
