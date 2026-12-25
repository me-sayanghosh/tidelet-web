// The picture behind the small desktop: the cover of "Low Sun", come to life.
import { brush, pace } from "./brush.js";
import { calm, lighten } from "./motion.js";

const DRAW = `
precision highp float;
uniform vec2 room;
uniform float now, line;

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(grain(i), grain(i + vec2(1., 0.)), f.x), mix(grain(i + vec2(0., 1.)), grain(i + 1.), f.x), f.y);
}
float billow(vec2 p) {
  return .53 * soft(p) + .27 * soft(p * 2.1 + 7.3) + .13 * soft(p * 4.3 + 3.1) + .07 * soft(p * 8.7);
}
vec3 air(vec2 p, float wide, vec2 sun) {
  float t = clamp((p.y - line) / (1. - line), 0., 1.);
  vec3 c = mix(vec3(1., .62, .41), vec3(.80, .33, .42), smoothstep(0., .42, t));
  c = mix(c, vec3(.19, .13, .35), smoothstep(.3, 1., t));
  float far = length((p - sun) * vec2(wide, 1.));
  c += vec3(.42, .24, .08) * exp(-5. * far);
  // Long clouds, lit from below.
  vec2 q = vec2((p.x - .5) * wide * 1.5 + now * .006, t * 6.5);
  float body = billow(q + .5 * billow(q * 1.6));
  float thick = smoothstep(.5, .74, body) * smoothstep(.04, .3, t) * .75;
  float lit = smoothstep(.0, .3, billow(q + vec2(0., .5)) - body + .16);
  return mix(c, mix(vec3(.42, .19, .40), vec3(1., .58, .46), lit * (1. - .7 * t)), thick);
}
void main() {
  vec2 p = gl_FragCoord.xy / room;
  float wide = room.x / room.y, one = 1.4 / room.y;
  vec2 sun = vec2(wide > 1. ? .625 : .62, line + .035);
  float size = wide > 1. ? .085 : .07;
  vec3 c;
  if (p.y > line) {
    c = air(p, wide, sun);
    float far = length((p - sun) * vec2(wide, 1.));
    c = mix(c, vec3(1., .95, .83), smoothstep(size + one, size - one, far));
  } else {
    float d = (line - p.y) / line;
    float z = 1. / (d + .045);
    vec2 q = vec2((p.x - sun.x) * wide * z * 1.5, z * 3.2);
    float swell = soft(q * vec2(1., 2.4) + vec2(now * .16, now * .5)) + .6 * soft(q * vec2(2.7, 6.) - vec2(now * .3, -now * .8));
    swell /= 1.6;
    // The water gives back the air above it, bent by the swell.
    vec3 back = air(vec2(p.x, line + d * .5 + (swell - .5) * .16), wide, vec2(9.));
    c = mix(back * vec3(.86, .74, .84), vec3(.13, .09, .27), smoothstep(-.1, 1.05, d) * .86);
    c += (swell - .5) * .16 * (1. - .6 * d);
    float off = abs(p.x - sun.x) * wide;
    float path = exp(-pow(off / (.06 + .17 * d), 2.));
    float glint = smoothstep(.5, .66, swell + path * .16);
    c = mix(c, vec3(1., .80, .58), path * glint * (1. - .55 * d));
  }
  // A small boat on its way home.
  vec2 at = vec2(fract(wide > 1. ? .562 + now * .0007 : .50 + now * .0007) * 1.2 - .1, line - .012 + .0015 * sin(now * .9));
  vec2 b = (p - at) * vec2(wide, 1.) / .03;
  float e = one / .03;
  float hull = smoothstep(e, -e, max(abs(b.x) - (1. + .5 * b.y), abs(b.y - .02) - .2));
  float sail = smoothstep(e, -e, max(max(-b.x + .06, b.x - .85 * (1. - (b.y - .3) / 1.7)), max(.3 - b.y, b.y - 2.)));
  float jib = smoothstep(e, -e, max(max(b.x + .06, -b.x - .6 * (1. - (b.y - .3) / 1.3)), max(.3 - b.y, b.y - 1.6)));
  c = mix(c, vec3(.17, .09, .24), max(hull, max(sail, jib)));
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

/** More dots than this are not seen on water, only paid for. */
const MOST = 560000;

/** Draws it on `canvas` while that is in view. Without a graphics card there is a plain dusk. */
export async function sea(canvas, signal) {
  const it = await brush(canvas, DRAW, ["room", "now", "line"]);
  if (!it || signal.aborted) return;
  const { gl, to } = it;
  let [seen, still] = [false, calm.matches];
  const paint = (t) => {
    const { w: wide, h: high } = size;
    if (!wide || !high) return;
    const dense = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(MOST / (wide * high))) * going.part;
    const [w, h] = [Math.ceil(wide * dense), Math.ceil(high * dense)];
    if (canvas.width !== w || canvas.height !== h) {
      [canvas.width, canvas.height] = [w, h];
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(to.room, w, h);
    // On a phone the windows are lower, and so is less of the sky.
    gl.uniform1f(to.line, w > h ? 0.44 : 0.78);
    gl.uniform1f(to.now, calm.matches ? 20 : 20 + t / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const size = { w: canvas.clientWidth, h: canvas.clientHeight };
  // Water is slow, so some twenty-five pictures a second are plenty.
  const going = pace((t) => {
    if (!seen) return undefined;
    paint(t);
    return still ? undefined : 26;
  }, () => ((still = true), lighten()));
  const soon = () => seen && going.soon();
  const sight = new IntersectionObserver((all) => ((seen = all.at(-1).isIntersecting), soon()));
  sight.observe(canvas);
  const sized = new ResizeObserver(() => {
    Object.assign(size, { w: canvas.clientWidth, h: canvas.clientHeight });
    if (seen) paint(performance.now());
  });
  sized.observe(canvas);
  document.addEventListener("visibilitychange", soon, { signal });
  canvas.addEventListener("webglcontextlost", () => ((seen = false), canvas.classList.remove("on")), { signal });
  signal.addEventListener("abort", () => {
    seen = false;
    going.stop();
    sight.disconnect();
    sized.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  });
  paint(performance.now());
  canvas.classList.add("on");
}
