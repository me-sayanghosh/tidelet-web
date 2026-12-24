import { load, run } from "./island.js";
import { DOWNLOADS, systemOf } from "./system.js";
import { water } from "./water.js";

const $ = (what) => document.querySelector(what);
const all = (what) => document.querySelectorAll(what);

const system = systemOf({ userAgent: navigator.userAgent, platform: navigator.userAgentData?.platform || navigator.platform, touch: navigator.maxTouchPoints });
if (system) {
  const [says, to] = DOWNLOADS[system];
  const main = $("#get");
  [main.textContent, main.href] = [says, to];
  $(`#${system}`)?.classList.add("yours");
}

const stage = $("#stage");
const mini = $("#mini");
const sea = water($("#sea"));
const small = matchMedia("(max-width: 700px)");

const moved = (box) => {
  sea(box);
  // The little screen in "Put it where you want" shows where it is.
  const [w, h] = [stage.clientWidth, stage.clientHeight];
  const s = mini.style;
  mini.parentElement.style.aspectRatio = Math.max(w / h, 0.8);
  [s.left, s.top] = [`${(box.x / w) * 100}%`, `${(box.y / h) * 100}%`];
  [s.width, s.height] = [`${(box.w / w) * 100}%`, `${(box.h / h) * 100}%`];
};

// Until it is here, there is only a low bank in the water.
const first = () => {
  const [w, h] = [stage.clientWidth, stage.clientHeight];
  moved(small.matches ? { x: w / 2 - 60, y: h - 30, w: 120, h: 16 } : { x: w * 0.77 - 60, y: h * 0.42 - 8, w: 120, h: 16 });
};
first();

try {
  const it = await load("assets/island.wasm");
  const island = run(it, stage, $("#settings"), moved);
  const [TOP, BOTTOM, BESIDE, MUSIC] = [10, 12, 18, 40];
  if (small.matches) {
    // At the top of a phone it would lie on the name of the page.
    island.play(BOTTOM);
  } else {
    // It starts beside the first words, and makes way when the page is read on.
    // Whoever puts it somewhere has it stay there.
    let [free, beside] = [true, false];
    const follow = () => {
      const now = scrollY < innerHeight * 0.35;
      if (!free || now === beside) return;
      beside = now;
      island.close();
      island.play(now ? BESIDE : TOP);
    };
    follow();
    if (beside) island.play(MUSIC);
    addEventListener("scroll", follow, { passive: true });
    const stay = () => (free = false);
    $("[data-grip]").addEventListener("pointerdown", stay);
    for (const b of all(".place")) b.addEventListener("click", stay);
  }
  for (const b of all("[data-play]")) {
    b.addEventListener("click", () => {
      island.play(Number(b.dataset.play));
      if (b.dataset.says) $("#said").textContent = b.dataset.says;
      if (b.matches("[data-theme]")) for (const other of all("[data-theme]")) other.setAttribute("aria-pressed", String(other === b));
    });
    b.disabled = false;
  }
  document.documentElement.classList.add("afloat");
} catch (e) {
  // Without it, the page still says all there is to say.
  document.documentElement.classList.add("aground");
  console.warn("The island could not be started:", e);
}

for (const b of all("[data-copy]")) {
  b.addEventListener("click", async () => {
    const text = b.parentElement.querySelector("code").textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      b.textContent = "Copied";
    } catch {
      b.textContent = "Select it and copy";
    }
    setTimeout(() => (b.textContent = "Copy"), 1800);
  });
}
