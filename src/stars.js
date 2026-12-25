// The memory of a computer as a sky: 8 GB, a star for each megabyte. The ones
// that are Tidelet leave their places and draw it.
import { calm } from "./motion.js";

const ALL = 8192;

/** The mark of the app, on a field of 100 by 100: the island, its light, and
    three lines on the water. */
const round = (cx, from) => [0, 1, 2, 3, 4].map((i) => ((from + i * 45) * Math.PI) / 180).map((a) => [cx + 10.35 * Math.cos(a), 36.85 + 10.35 * Math.sin(a)]);
const row = (y, l, r, n) => Array.from({ length: n }, (_, i) => [l + ((r - l) * i) / (n - 1), y]);
const HULL = [[41, 26.5], [59, 26.5], ...round(68.8, -90), [59, 47.2], [50, 47.2], [41, 47.2], ...round(31.2, 90), [50, 26.5]];
const PARTS = [HULL.slice(0, 15), [[68.8, 36.85]], row(58.6, 28.4, 71.6, 6), row(69.9, 35.9, 64.1, 4), row(81.2, 42.5, 57.5, 4)];
export const MARK = PARTS.flat();
/** Fifteen is what it needs on Linux with nothing open. */
const STAY = 2;

const part = (x, from, to) => Math.min(1, Math.max(0, (x - from) / (to - from)));

export function stars(canvas, signal) {
  const on = canvas.getContext("2d");
  let seed = 11;
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const sky = Array.from({ length: ALL }, () => [chance(), chance(), 0.35 + 0.65 * chance()]);
  let [read, asked] = [0, 0];

  // Eight thousand dots are too many to draw in every picture. They hang in a few
  // layers, the bright ones nearer, and only the layers move.
  const DEEP = 5;
  const layers = Array.from({ length: DEEP }, () => document.createElement("canvas"));
  let [made, hung] = ["", 0];
  const depth = (light) => Math.min(DEEP - 1, Math.floor(((light - 0.35) / 0.65) * DEEP));
  /** They take some fifty megabytes on a large screen, so they go when it is over. */
  const drop = () => {
    if (!made) return;
    made = "";
    for (const c of [...layers, canvas]) c.width = c.height = 0;
  };
  /** Hangs up the dots until there are `many`, and says whether all are there. */
  const hang = (many, w, low, dot, dense) => {
    const size = [w, low, dot, dense].join();
    if (made !== size) {
      made = size;
      hung = MARK.length;
      for (const l of layers) [l.width, l.height] = [Math.round(w * dense), Math.round(low * dense)];
    }
    const pens = layers.map((l) => l.getContext("2d"));
    for (const pen of pens) (pen.setTransform(dense, 0, 0, dense, 0, 0), (pen.fillStyle = "#c9d6ff"));
    // Coming back from below, all are missing at once. They come in a few pictures.
    const now = Math.min(many, hung + 1600);
    for (; hung < now; hung++) {
      const [x, y, light] = sky[hung];
      const pen = pens[depth(light)];
      pen.globalAlpha = light * (1 - 4.5 * Math.max(0, y - 0.8));
      pen.fillRect(x * w, y * low, dot, dot);
    }
    return hung >= many;
  };

  const heading = canvas.parentElement.querySelector("h2");
  const draw = () => {
    asked = 0;
    const p = calm.matches ? 0.55 : read;
    if (p <= 0.12 || p >= 1) return drop();
    const [w, h, dense] = [canvas.clientWidth, canvas.clientHeight, Math.min(2, devicePixelRatio || 1)];
    if (canvas.width !== Math.round(w * dense) || canvas.height !== Math.round(h * dense)) [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
    on.setTransform(dense, 0, 0, dense, 0, 0);
    on.clearRect(0, 0, w, h);
    // First they all come out, then the bright ones gather, and most go dark again.
    const out = part(p, 0.12, 0.32) * (1 - part(p, 0.88, 1));
    const near = part(p, 0.34, 0.51);
    const drawn = near * near * (3 - 2 * near);
    const rest = part(p, 0.57, 0.63);
    const [dot, low, drift] = [w < 700 ? 1.1 : 1.5, h * (h < 500 ? 0.9 : w < 860 ? 0.5 : 0.62), (p - 0.5) * 60];

    const came = part(p, 0.12, 0.32);
    if (came) {
      if (!hang(ALL * came, w, low, dot, Math.min(1.5, dense))) soon();
      // On the way back they do not come down one by one, but fade together.
      on.globalAlpha = (0.75 - 0.4 * drawn) * (1 - part(p, 0.88, 1)) * Math.min(1, (ALL * came) / hung);
      layers.forEach((l, i) => {
        const x = (((drift * (0.35 + (0.65 * (i + 0.5)) / DEEP)) % w) + w) % w;
        on.drawImage(l, x, 0, w, low);
        on.drawImage(l, x - w, 0, w, low);
      });
    }

    // On a phone the heading is below the mark, and may come close.
    // On one that lies on its side they are beside each other.
    const beside = h < 500 && w > h;
    const field = beside ? h * 0.86 : w < 700 ? Math.min(low, heading.offsetTop) : low;
    const size = Math.min(w * 0.62, field * (w < 700 && !beside ? 1.2 : 0.86));
    const at = (i) => {
      const [x, y] = sky[i];
      const [tx, ty] = [w * (beside ? 0.76 : 0.5) + (MARK[i][0] / 100 - 0.5) * size, field * 0.58 + (MARK[i][1] / 100 - 0.54) * size];
      return [x * w + (tx - x * w) * drawn, y * low + (ty - y * low) * drawn];
    };
    on.strokeStyle = "#72dccb";
    on.lineWidth = 1.2;
    on.globalAlpha = part(near, 0.6, 1) * 0.7 * out * (1 - 0.8 * rest);
    let first = 0;
    PARTS.forEach((points, n) => {
      on.beginPath();
      points.forEach((_, i) => on.lineTo(...at(first + i)));
      if (!n) on.closePath();
      on.stroke();
      first += points.length;
    });
    for (let i = 0; i < MARK.length; i++) {
      const [x, y] = at(i);
      const light = out * (i % STAY ? 1 - 0.82 * rest : 1);
      const r = dot * (1.2 + 1.3 * drawn) * (i === 15 ? 1 + drawn : 1);
      for (const [colour, alpha, wide] of [["#72dccb", 0.22, 3.4], ["#fff", 1, 1]]) {
        on.fillStyle = colour;
        on.globalAlpha = alpha * light;
        on.beginPath();
        on.arc(x, y, r * wide, 0, 7);
        on.fill();
      }
    }
    on.globalAlpha = 1;
  };
  const soon = () => (asked ||= requestAnimationFrame(draw));
  addEventListener("resize", soon, { signal });
  /** How much of the night has gone by, from 0 to 1. */
  return (next) => {
    const now = Math.min(1, Math.max(0, next));
    if (now === read) return;
    read = now;
    soon();
  };
}
