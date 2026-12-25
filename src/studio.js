// The page of looks: the colours, corners and weather of the settings, worn by
// the island at the top.
import * as isle from "./isle.js";
import { pane, spot } from "./motion.js";
import { player } from "./player.js";

const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
/** Any colour that CSS knows, as six digits. */
function hex(colour) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = colour;
  probe.fillRect(0, 0, 1, 1);
  return `#${[...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function studio(scroll, signal) {
  const form = document.querySelector(".dials");
  const [fill, accent, corner, edge, weather] = ["fill", "accent", "corner", "edge", "weather"].map((n) => form.elements[n]);
  const read = () => {
    const css = getComputedStyle(document.querySelector("#isle"));
    fill.value = hex(css.getPropertyValue("--top"));
    accent.value = hex(css.getPropertyValue("--accent"));
    corner.value = Number.parseFloat(css.getPropertyValue("--round"));
    edge.checked = css.getPropertyValue("--corner").trim() !== "round";
    weather.value = isle.worn().weather;
    form.querySelector("output").textContent = `${corner.value} px`;
  };
  const own = (more) => isle.dress({ own: { ...isle.worn().own, ...more } });
  fill.oninput = () => own({ "--top": fill.value, "--bottom": fill.value });
  accent.oninput = () => own({ "--accent": accent.value });
  corner.oninput = () => own({ "--round": corner.value });
  edge.onchange = () => own({ "--corner": edge.checked ? "cut" : "round" });
  weather.onchange = () => isle.dress({ weather: weather.value });
  form.onsubmit = (e) => e.preventDefault();
  document.querySelector("#anew").onclick = () => isle.dress({ look: isle.PLAIN, weather: "", flush: false, own: {} });
  // A card stays open to show the look, until there are other things to see.
  const four = document.querySelector(".four");
  if (!player.playing) player.play();
  signal.addEventListener("abort", () => player.heard || player.pause());
  scroll.on(() => isle.scene(spot(four).bottom > pane.high * 0.45 ? (pane.wide < 860 ? "focus" : "music") : null));
  isle.events.addEventListener("look", read, { signal });
  read();
}
