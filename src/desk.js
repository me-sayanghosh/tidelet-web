// The desktop under the real island: its windows, the terminal, and the note
// that ticks off what the visitor has tried.
import { calm } from "./motion.js";

const pause = (ms) => new Promise((r) => setTimeout(r, calm.matches ? Math.min(ms, 60) : ms));

/** Windows go where they are dragged by their bar, and the last one touched is on top. */
export function windows(room) {
  let top = 1;
  for (const win of room.querySelectorAll(".win")) {
    const spot = { x: 0, y: 0 };
    win.addEventListener("pointerdown", () => (win.style.zIndex = top = Math.min(top + 1, 400)));
    const bar = win.querySelector(".win-bar");
    bar.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      const [from, box, all] = [{ x: e.clientX - spot.x, y: e.clientY - spot.y }, win.getBoundingClientRect(), room.getBoundingClientRect()];
      const [left, up] = [box.left - spot.x, box.top - spot.y];
      const move = (m) => {
        spot.x = Math.min(Math.max(m.clientX - from.x, all.left + 80 - box.width - left), all.right - 80 - left);
        spot.y = Math.min(Math.max(m.clientY - from.y, all.top - up), all.bottom - 40 - up);
        win.style.translate = `${spot.x}px ${spot.y}px`;
      };
      bar.setPointerCapture(e.pointerId);
      win.classList.add("held");
      bar.addEventListener("pointermove", move);
      bar.addEventListener("lostpointercapture", () => (bar.removeEventListener("pointermove", move), win.classList.remove("held")), { once: true });
    });
  }
}

/** The terminal: `say` adds a line, and gives it back to be changed. */
export function terminal(log) {
  let waiting = null;
  const say = (kind, text) => {
    const line = document.createElement("p");
    line.className = kind;
    line.textContent = text;
    // A question that waits stays the last line.
    if (waiting) waiting.before(line);
    else log.append(line);
    while (log.children.length > 24) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
    return line;
  };
  const turn = (line, kind, text) => ([line.className, line.textContent] = [kind, text]);
  const over = () => {
    waiting?.remove();
    waiting = null;
  };
  const outcome = async (yes) => {
    over();
    if (yes === null) return say("low", "Answered. Going on.");
    if (!yes) return say("bad", "Not allowed. Nothing was run.");
    say("ok", "Allowed");
    const line = say("busy", "Deploying to staging");
    await pause(1500);
    turn(line, "ok", "Live on staging, 1.4 s");
  };
  return {
    say,
    outcome,
    async tests() {
      say("does", "npm test");
      const line = say("busy", "Running 142 tests");
      await pause(1300);
      turn(line, "ok", "142 tests passed, 9.4 s");
    },
    asks() {
      over();
      say("does", "npm run deploy -- --env staging");
      waiting = say("asks", "Waiting for you, up on the island");
    },
    /** The question comes back here, as in the app. */
    here() {
      over();
      waiting = say("asks", "Run it?");
      for (const [name, yes] of [["Yes", true], ["No", false]]) {
        const b = document.createElement("button");
        [b.type, b.textContent] = ["button", name];
        b.addEventListener("click", () => outcome(yes));
        waiting.append(b);
      }
      log.scrollTop = log.scrollHeight;
    },
  };
}

/** The note: `done` ticks one off. */
export function tries(note) {
  return (what) => {
    const line = note.querySelector(`[data-try="${what}"]`);
    if (!line || line.classList.contains("done")) return;
    line.classList.add("done");
    line.querySelector(".sr").textContent = "Done: ";
    if (!note.querySelector("li:not(.done)")) note.classList.add("all");
  };
}
