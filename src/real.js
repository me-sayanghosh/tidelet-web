// The app itself, compiled for the web, on the small desktop of the first page.
import { load, run } from "./island.js";
import { water } from "./water.js";

export function real(scroll, signal) {
  const desk = document.querySelector(".desk");
  const [stage, frame] = [desk.querySelector("#stage"), desk.querySelector("#settings")];
  const sea = water(desk.querySelector("#sea"), signal);
  // Until it is here, there is only a low bank in the water.
  sea({ x: desk.clientWidth / 2 - 60, y: 24, w: 120, h: 16 });

  // It is as large as all the rest of the page, so it comes when it is near.
  scroll.reach(desk, 2, async () => {
    try {
      const it = await load("/assets/island.wasm");
      if (signal.aborted) return;
      const app = run(it, stage, frame, sea, signal);
      for (const b of document.querySelectorAll("[data-play]")) {
        b.addEventListener("click", () => {
          app.play(Number(b.dataset.play));
          if (b.dataset.says) document.querySelector("#said").textContent = b.dataset.says;
        }, { signal });
        b.disabled = false;
      }
      desk.classList.add("afloat");
      if (innerWidth > 700) app.play(40);
    } catch (e) {
      // Without it, the page still says all there is to say.
      document.querySelector(".real").classList.add("aground");
      desk.querySelector(".waits").textContent = "The app could not start in this browser. The download will.";
      console.warn("The island could not be started:", e);
    }
  });
}
