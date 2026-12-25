// The rim of the glass bends what is behind it, as thick glass does. Only
// browsers built on Chromium can do that to a backdrop; others see it blurred.

export const bends = typeof navigator !== "undefined" && !!navigator.userAgentData?.brands?.some((b) => b.brand === "Chromium");
const NS = "http://www.w3.org/2000/svg";
let shelf = null;

/**
 * How far a spot of the glass looks aside: `[x, y]` from -1 to 1, nothing in the
 * middle and the most at the very rim. `x` and `y` are counted from the centre.
 */
export function bendAt(x, y, w, h, r, rim) {
  const [qx, qy] = [Math.abs(x) - (w / 2 - r), Math.abs(y) - (h / 2 - r)];
  const [ox, oy] = [Math.max(qx, 0), Math.max(qy, 0)];
  const deep = r - (Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0));
  if (deep <= 0 || deep >= rim) return [0, 0];
  // The rim is a quarter of a circle, so it bends hardest where it is steepest.
  const much = 1 - Math.sqrt(1 - (1 - deep / rim) ** 2);
  const [nx, ny] = ox || oy ? [ox, oy] : qx > qy ? [1, 0] : [0, 1];
  const long = Math.hypot(nx, ny) || 1;
  return [(-Math.sign(x) * nx * much) / long, (-Math.sign(y) * ny * much) / long];
}

/** Makes the lens `id` for glass of this size, to be used as a backdrop. */
export function lens(id, w, h, r, { rim = Math.min(r, 14), much = 26, blur = 5 } = {}) {
  if (!shelf) {
    shelf = document.createElementNS(NS, "svg");
    for (const [k, v] of [["width", 0], ["height", 0], ["aria-hidden", "true"], ["class", "lenses"]]) shelf.setAttribute(k, v);
    document.body.append(shelf);
  }
  const [across, down] = [Math.round(w), Math.round(h)];
  const canvas = Object.assign(document.createElement("canvas"), { width: across, height: down });
  const on = canvas.getContext("2d");
  const map = on.createImageData(across, down);
  // Only the rim bends. All within it looks straight on, and that is most of it.
  new Uint32Array(map.data.buffer).fill(0xff808080);
  const edge = Math.ceil(Math.max(r, rim));
  for (let y = 0; y < down; y++) {
    const inner = y >= rim && y < down - rim;
    for (let x = 0; x < across; x++) {
      if (inner && x === edge && across - edge > x) x = across - edge;
      const at = (y * across + x) * 4;
      const [bx, by] = bendAt(x + 0.5 - across / 2, y + 0.5 - down / 2, across, down, r, rim);
      map.data.set([128 + bx * 127, 128 + by * 127, 128, 255], at);
    }
  }
  on.putImageData(map, 0, 0);
  const add = (name, all) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(all)) e.setAttribute(k, v);
    return e;
  };
  const filter = add("filter", { id, x: 0, y: 0, width: across, height: down, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" });
  filter.append(
    add("feImage", { href: canvas.toDataURL(), x: 0, y: 0, width: across, height: down, preserveAspectRatio: "none", result: "map" }),
    add("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "soft" }),
    add("feDisplacementMap", { in: "soft", in2: "map", scale: much * 2, xChannelSelector: "R", yChannelSelector: "G" }),
  );
  shelf.querySelector(`#${id}`)?.remove();
  shelf.append(filter);
}
