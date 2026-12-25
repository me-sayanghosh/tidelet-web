// The water around the island, drawn as on a sea chart: the shallower it is,
// the bluer, then the flats that fall dry, then land. It follows the island.

const NEAR = [
  // [how far out, how much the coast wanders, colour]
  [330, 70, "--water-1"],
  [205, 46, "--water-2"],
  [112, 26, "--water-3"],
  [50, 12, "--water-4"],
  [21, 5, "--flat"],
  [11, 2.5, "--land"],
];

// Somewhere is always the same: the sea bed does not move with the island.
const bed = (x, y) =>
  (Math.sin(x * 0.0113 + y * 0.0031 + 1.3) + Math.sin(y * 0.0137 - x * 0.0052 + 4.1) + Math.sin((x + y) * 0.0071 + 2.2)) / 3;

/** Points around a box with round ends, `by` further out, as the bed has it. */
export function shore(box, by, wander) {
  const r = Math.min(box.w, box.h, 60) / 2;
  const [l, t, right, b] = [box.x + r, box.y + r, box.x + box.w - r, box.y + box.h - r];
  const corners = [[right, t, -90], [right, b, 0], [l, b, 90], [l, t, 180]];
  const points = [];
  const add = (x, y, a) => {
    const [nx, ny] = [Math.cos(a), Math.sin(a)];
    const out = r + by;
    const far = out + bed(x + nx * out, y + ny * out) * wander;
    points.push([x + nx * far, y + ny * far]);
  };
  corners.forEach(([x, y, from], i) => {
    for (let k = 0; k <= 10; k++) add(x, y, ((from + k * 9) * Math.PI) / 180);
    const [x2, y2] = corners[(i + 1) % 4];
    const steps = Math.floor(Math.hypot(x2 - x, y2 - y) / 28);
    for (let k = 1; k < steps; k++) add(x + ((x2 - x) * k) / steps, y + ((y2 - y) * k) / steps, ((from + 90) * Math.PI) / 180);
  });
  return points;
}

function smooth(on, points) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  on.beginPath();
  on.moveTo(...mid(points.at(-1), points[0]));
  points.forEach((p, i) => on.quadraticCurveTo(...p, ...mid(p, points[(i + 1) % points.length])));
  on.closePath();
}

/** Draws it on `canvas`, in the colours that are set there. */
export function water(canvas, signal) {
  const on = canvas.getContext("2d");
  let [box, last, colours] = [null, "", null];
  const read = () => {
    const css = getComputedStyle(canvas);
    colours = Object.fromEntries([...NEAR.map((n) => n[2]), "--contour"].map((n) => [n, css.getPropertyValue(n).trim()]));
  };
  const draw = () => {
    if (!box) return;
    if (!colours) read();
    const dense = Math.min(devicePixelRatio || 1, 2);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width !== Math.round(w * dense) || canvas.height !== Math.round(h * dense)) {
      [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
    }
    on.setTransform(dense, 0, 0, dense, 0, 0);
    on.clearRect(0, 0, w, h);
    on.lineWidth = 1;
    on.strokeStyle = colours["--contour"];
    const small = Math.min(1, w / 900);
    for (const [by, wander, colour] of NEAR) {
      const scale = by > 60 ? small : 1;
      smooth(on, shore(box, by * scale, wander * scale));
      on.fillStyle = colours[colour];
      on.fill();
      on.stroke();
    }
  };
  const sized = new ResizeObserver(draw);
  sized.observe(canvas);
  signal?.addEventListener("abort", () => sized.disconnect());
  return (next) => {
    const is = [next.x, next.y, next.w, next.h].map((n) => n.toFixed(1)).join();
    if (is === last) return;
    [last, box] = [is, next];
    draw();
  };
}
