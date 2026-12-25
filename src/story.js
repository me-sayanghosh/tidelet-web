// The first page as it is scrolled: the hour in the sky, a card on the island
// for every scene, and what moves on each stage.
import * as isle from "./isle.js";
import { player } from "./player.js";
import { bring, calm, glide, lean, over, pane, settle, spot, words } from "./motion.js";
import { rubber } from "./spring.js";
import { stars } from "./stars.js";

const $ = (what) => document.querySelector(what);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The line that is sung, as large as the page. */
function sung(signal) {
  const box = $(".sung");
  let now = "";
  const set = (text) => {
    if (text === now) return;
    now = text;
    box.replaceChildren(...text.split(" ").map((w) => Object.assign(document.createElement("span"), { textContent: `${w} ` })));
    if (!calm.matches) bring(box.children, { transform: "translateY(60%)", opacity: 0, ...(lean() ? {} : { filter: "blur(10px)" }) }, { long: 0.5, apart: 0.07, ease: over(1.6) });
  };
  set(player.song.title);
  isle.events.addEventListener("line", (e) => set(e.detail), { signal });
  const hear = $("#hear");
  const label = () => (hear.textContent = player.playing && player.heard ? "Pause" : "Play this one");
  player.addEventListener("change", label, { signal });
  hear.onclick = () => player.toggle();
  $("#all-words").onclick = () => (isle.open("music"), isle.sing(true));
  label();
}

/** A session in a terminal, which stops to ask. Either place can answer. */
function terminal(box, signal) {
  let [turn, waiting, begun] = [0, false, false];
  const line = (text, cls = "") => {
    const l = Object.assign(document.createElement("div"), { textContent: text, className: cls });
    box.append(l);
    box.scrollTop = box.scrollHeight;
    return l;
  };
  const choose = (...options) => {
    line("").append(...options.map(([text, then]) => Object.assign(document.createElement("button"), { type: "button", textContent: text, onclick: then })));
    box.scrollTop = box.scrollHeight;
  };
  const TASK = "> Back off when a retry fails, then deploy to staging";
  const tell = async () => {
    const mine = ++turn;
    const gone = () => mine !== turn || signal.aborted;
    waiting = false;
    box.replaceChildren();
    isle.ai("usage");
    const typed = line("", "you");
    for (const c of TASK) {
      typed.textContent += c;
      if (!calm.matches) await wait(12);
      if (gone()) return;
    }
    for (const text of ["• Changed 2 files", "✓ 48 tests pass"]) {
      await wait(420);
      if (gone()) return;
      line(text, text[0] === "✓" ? "ok" : "");
    }
    await wait(450);
    if (gone()) return;
    line("• Wants to run: npm run deploy:staging", "asks");
    choose(["Allow", () => answer(true)], ["Deny", () => answer(false)]);
    waiting = true;
    isle.ai("ask");
  };
  async function answer(yes) {
    if (!waiting) return;
    waiting = false;
    const mine = turn;
    box.lastElementChild.remove();
    isle.ai("usage");
    if (yes) {
      line("• Allowed. Deploying…", "low");
      await wait(1300);
      if (mine !== turn || signal.aborted) return;
      line("✓ Live on staging", "ok");
      line("• Done. The retry now backs off.");
      isle.ai("done");
    } else line("• Denied. Nothing was run.", "low");
    choose(["Play it again", tell]);
  }
  isle.events.addEventListener("answer", (e) => answer(e.detail), { signal });
  box.replaceChildren();
  line(TASK, "you");
  return () => begun || ((begun = true), tell());
}

/** A line from one side to the other, tied to the island. */
function string(svg, signal) {
  const path = svg.querySelector("path");
  let [box, at, by, speed, held, asked, last, from] = [svg.getBoundingClientRect(), 0.5, 0, 0, false, 0, 0, 0];
  const draw = () => {
    const [w, y] = [box.width, box.height / 2];
    const x = w * at;
    path.setAttribute("d", Math.abs(by) < 0.1 ? `M0 ${y}H${w}` : `M0 ${y}C${x * 0.6} ${y} ${x * 0.86} ${y + by} ${x} ${y + by}S${x + (w - x) * 0.4} ${y} ${w} ${y}`);
  };
  const tick = (t) => {
    asked = 0;
    let left = Math.min(0.03, (t - last) / 1000 || 0.016);
    last = t;
    if (!held) {
      for (; left > 0; left -= 0.004) {
        speed += (-900 * by - 4.2 * speed) * Math.min(left, 0.004);
        by += speed * Math.min(left, 0.004);
      }
      if (Math.abs(by) < 0.1 && Math.abs(speed) < 4) by = speed = 0;
    }
    draw();
    if (by || held) soon();
  };
  const soon = () => (asked ||= requestAnimationFrame(tick));
  const pluck = (push) => !calm.matches && (([at, by, speed] = [0.5, 1, push]), soon());
  const measure = () => ((box = svg.getBoundingClientRect()), draw());
  const spot = (e) => (at = Math.min(0.94, Math.max(0.06, (e.clientX - box.left) / box.width)));
  svg.addEventListener("pointerdown", (e) => {
    measure();
    [held, from] = [true, e.clientY];
    spot(e);
    svg.setPointerCapture(e.pointerId);
  }, { signal });
  svg.addEventListener("pointermove", (e) => {
    if (held) by = rubber(e.clientY - from, 190);
    else if (e.pointerType === "mouse" && !by && !calm.matches) {
      // The page may have been scrolled since it was last measured.
      box = svg.getBoundingClientRect();
      if (Math.abs(e.clientY - box.top - box.height / 2) >= 10) return;
      spot(e);
      [speed, by] = [Math.sign(e.movementY || 1) * 260, 0.2];
    } else return;
    soon();
  }, { signal });
  const let_go = () => {
    if (!held) return;
    held = false;
    if (Math.abs(by) > 20) isle.nudge(at > 0.5 ? 1 : -1);
    soon();
  };
  for (const what of ["pointerup", "pointercancel"]) svg.addEventListener(what, let_go, { signal });
  isle.events.addEventListener("step", () => pluck(900), { signal });
  isle.events.addEventListener("pull", () => pluck(300), { signal });
  addEventListener("resize", measure, { signal });
  measure();
}

/** Each heading comes up out of its own words, and each stage brings its things. */
function entrances(scroll) {
  for (const heading of document.querySelectorAll(".stage h2, .last h2, .real h2, .four h2")) {
    const section = heading.closest("section");
    if (spot(section).top < pane.high * -0.5) continue;
    const spans = words(heading);
    const low = "translateY(130%) rotate(4deg)";
    for (const s of spans) s.style.transform = low;
    scroll.reach(section, heading.closest(".stage, .last") ? 0.35 : 0.8, () => {
      for (const s of spans) s.style.transform = "";
      bring(spans, { transform: low }, { long: 0.9, apart: 0.07, ease: settle });
    });
  }
  const from = (parts, section, start, how) => {
    if (spot(section).top < pane.high * -0.5) return;
    for (const p of parts) p.style.opacity = 0;
    scroll.reach(section, 0.4, () => {
      for (const p of parts) p.style.opacity = "";
      bring(parts, start, how);
    });
  };
  const up = { transform: "translateY(90px)", opacity: 0 };
  from(document.querySelectorAll(".chips button"), $("#alerts"), up, { long: 0.7, apart: 0.06, ease: over(1.5) });
  from(document.querySelectorAll(".swatches button"), $("#look"), up, { long: 0.7, apart: 0.04, ease: over(1.5) });
  from([$("#term")], $("#ai"), { transform: "translateY(70px)", opacity: 0 }, { long: 0.8, ease: glide });
  const [hero, name] = [$(".hero"), $(".hero .name")];
  let was = -1;
  scroll.on(() => {
    const p = Math.min(1, Math.max(0, pane.at / spot(hero).height));
    if (p !== was) name.style.transform = (was = p) ? `translateY(${-26 * p}%)` : "";
  });
}

export function startStory(scroll, signal) {
  const narrow = matchMedia("(max-width: 860px), (max-height: 820px)");
  // On a small screen, a stage taller than the window sticks by its end.
  const tall = new ResizeObserver((all) => all.forEach(({ target }) => target.style.setProperty("--high", `${target.offsetHeight}px`)));
  document.querySelectorAll(".stage").forEach((s) => tall.observe(s));
  signal.addEventListener("abort", () => tall.disconnect());

  sung(signal);
  const begin = terminal($("#term"), signal);
  string($(".line"), signal);
  const sky = stars($("#stars"), signal);

  for (const part of document.querySelectorAll(".scene")) {
    scroll.inside(part, 0.45, (here) => {
      const card = (narrow.matches && part.dataset.small) || part.dataset.scene || null;
      if (here) {
        isle.scene(card);
        if (card === "music" && !player.playing) player.play();
        if (part.id === "ai") begin();
        if (part.id === "look") isle.lend("dusk");
        if (part.id === "pull") setTimeout(() => isle.nudge(1), 700);
      } else {
        // The next scene may have come first.
        if (card && isle.sceneNow() === card) isle.scene(null);
        if (part.id === "look") isle.lend(null);
        if (card === "music" && !player.heard) player.pause();
      }
    });
  }
  scroll.on(() => {
    const box = spot($(".night"));
    sky((pane.high - box.top) / (pane.high + box.height));
  });
  if (!calm.matches) document.fonts.ready.then(() => signal.aborted || entrances(scroll));
  signal.addEventListener("abort", () => {
    isle.lend(null);
    if (!player.heard) player.pause();
  });
}

