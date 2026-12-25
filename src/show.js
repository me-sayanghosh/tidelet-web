// What the buttons of the pages play on the island at the top.
import * as isle from "./isle.js";
import { calm } from "./motion.js";
import { player } from "./player.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** `tidelet run npm test`, in four seconds. */
async function run(signal) {
  const base = { title: "npm test", sign: "prompt", wide: 460, stay: 5000 };
  for (let s = 0; s < 4; s++) {
    if (signal.aborted) return;
    isle.news({ ...base, note: "Running · shop-api", end: `0:0${s}` });
    await wait(700);
  }
  if (!signal.aborted) isle.news({ ...base, title: "npm test passed", note: "142 tests · shop-api", sign: "check", hue: "var(--good)", end: "0:04", stay: 3600 });
}

/** Hands the address of the download on: with what the phone has for that, or copied. */
async function send() {
  const url = `${location.origin}/download/`;
  try {
    if (navigator.share) return await navigator.share({ title: "Tidelet", text: "Tidelet, a small island for Windows, Mac and Linux", url });
  } catch (e) {
    // Thought better of it.
    if (e.name === "AbortError") return;
  }
  navigator.clipboard.writeText(url).then(
    () => isle.news({ title: "Address copied", note: "Open it on your computer", sign: "check", hue: "var(--good)" }),
    () => isle.news({ title: "Type this over there", note: `${location.host}/download`, sign: "send", stay: 9000 }),
  );
}

const NEWS = {
  call: { title: "Microphone in use", note: "2 min. Click to mute", sign: "mic", hue: "var(--wait)", button: "Mute", wide: 400 },
  meeting: { title: "Design review", note: "Starts in 5 minutes", sign: "calendar", button: "Join", wide: 400 },
  timer: { title: "Tea is ready", note: "Timer, 4 minutes", sign: "timer" },
  pull: { title: "All checks passed", note: "sailboat #128", sign: "branch", hue: "var(--good)", wide: 460 },
  script: { title: "Backup done", note: "4.2 GB", sign: "send", hue: "var(--good)" },
};

let current = null;
/** Plays one of them. What was playing stops. */
export function show(what) {
  current?.abort();
  current = new AbortController();
  if (NEWS[what]) isle.news(NEWS[what]);
  else if (what === "run") run(current.signal);
  else if (what === "music" || what === "lyrics") {
    if (!player.playing) player.play();
    isle.open("music");
    if (what === "lyrics") isle.sing(true);
  } else if (["usage", "ask", "which", "done"].includes(what)) {
    isle.ai(what);
    isle.open("ai");
  } else isle.open(what);
}

export function startShow() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-show]");
    if (b) show(b.dataset.show);
    const look = e.target.closest("button[data-wear]");
    if (look) isle.dress({ look: look.dataset.wear, weather: look.dataset.sky ?? "", own: {} });
    const flush = e.target.closest("[data-flush-it]");
    if (flush) isle.dress({ flush: !isle.worn().flush });
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const text = copy.closest(".command, .copies").querySelector("code").textContent.trim();
      navigator.clipboard.writeText(text).then(
        () => isle.news({ title: "Copied", note: text.slice(0, 40), sign: "check", hue: "var(--good)" }),
        () => isle.news({ title: "Could not copy", note: "Select the text instead", sign: "cross", hue: "var(--bad)" }),
      );
    }
    if (e.target.closest("[data-send]")) send();
    const get = e.target.closest("[data-download]");
    if (get) isle.news({ title: "Downloading Tidelet", note: get.dataset.download, sign: "down", wide: 460, stay: 6000 });
  });
  // On the pages without the story of the first one, an answer has its own end.
  isle.events.addEventListener("answer", (e) => document.querySelector("#term") || isle.ai(e.detail ? "done" : "usage"));
  isle.events.addEventListener("look", marks);
}

/** Shows which look is worn, on every page that has them. */
export function marks() {
  const { look, weather, flush, own } = isle.worn();
  const plain = !Object.keys(own).length;
  for (const b of document.querySelectorAll("button[data-wear]")) b.setAttribute("aria-pressed", String(plain && b.dataset.wear === look && (b.dataset.sky ?? "") === (b.dataset.sky ? weather : "")));
  // On a phone the looks are in a row that goes sideways: the one it wears is in sight.
  const row = document.querySelector(".swatches");
  const worn = row && row.scrollWidth > row.clientWidth && row.querySelector('[aria-pressed="true"]');
  if (worn) row.scrollTo({ left: worn.offsetLeft - (row.clientWidth - worn.offsetWidth) / 2, behavior: calm.matches ? "instant" : "smooth" });
  for (const b of document.querySelectorAll("[data-flush-it]")) {
    b.textContent = flush ? "Let it float" : "Set it flush";
    b.setAttribute("aria-pressed", String(flush));
  }
}
