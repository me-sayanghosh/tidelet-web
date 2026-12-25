// The sky behind it all. Five moments of a day, and every one in between, are
// drawn on the graphics card at half size, and as a plain gradient without one.
import { brush, pace } from "./brush.js";
import { calm, lighten, pane } from "./motion.js";

const rgb = (hex) => [16, 8, 0].map((by) => ((parseInt(hex, 16) >> by) & 255) / 255);
const moment = (high, middle, low, cloud, light, at, clouds, stars, halo) => ({
  high: rgb(high), middle: rgb(middle), low: rgb(low), cloud: rgb(cloud), light: rgb(light), at, clouds, stars, halo,
});
const DAY = [
  moment("58b0ff", "a4d6ff", "edf3ee", "ffffff", "fff5da", [0.8, 0.66], 0.85, 0, 0.6), // morning
  moment("409eff", "7fc6ff", "cfeaff", "ffffff", "ffffff", [0.62, 1.02], 0.72, 0, 0.5), // noon
  moment("151740", "4a2562", "8b3230", "82394f", "ff9c5e", [0.78, -0.03], 0.76, 0.25, 0.27), // dusk
  moment("03061a", "091234", "15255b", "1b2b5d", "dee7ff", [0.86, 0.8], 0.42, 1, 0.12), // night
  moment("88bef0", "ffd9b6", "ffb888", "fff0e2", "fff3d6", [0.5, 0.04], 0.76, 0, 0.74), // sunrise
];

/** On a phone the sun and the moon keep to the corner, clear of the words. */
const [DAWN, NOON, MOON] = [[0.93, 0.9], [0.93, 0.97], [0.88, 0.94]];

export function skyAt(time, narrow = false) {
  const x = Math.min(1, Math.max(0, time)) * (DAY.length - 1);
  const i = Math.min(DAY.length - 2, Math.floor(x));
  const mix = (a, b) => (Array.isArray(a) ? a.map((v, k) => mix(v, b[k])) : a + (b - a) * (x - i));
  const sky = Object.fromEntries(Object.keys(DAY[0]).map((k) => [k, mix(DAY[i][k], DAY[i + 1][k])]));
  if (narrow && i < 2) sky.at = i ? mix(NOON, [NOON[0], DAY[2].at[1]]) : mix(DAWN, NOON);
  const moon = narrow ? MOON : DAY[3].at;
  if (i === 3) sky.at = mix(moon, DAY[4].at);
  if (i === 2) {
    // The sun goes down before the moon comes up, on the other side.
    const up = Math.max(0, (x - i - 0.6) / 0.4);
    sky.at = x - i < 0.6 ? [narrow ? NOON[0] : DAY[2].at[0], DAY[2].at[1] - (x - i) * 0.4] : [moon[0], -0.27 + (moon[1] + 0.27) * up * (2 - up)];
  }
  return sky;
}

/** Dark words by day, light words by night: whichever is easier to read. */
export function inkOn([r, g, b]) {
  const line = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b) > 0.2 ? "dark" : "light";
}

const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;

const DRAW = `
precision highp float;
uniform vec2 room, at, look;
uniform vec3 high, middle, low, cloud, light;
uniform float now, clouds, stars, halo, dense;

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  float a = mix(grain(i), grain(i + vec2(1., 0.)), f.x);
  float b = mix(grain(i + vec2(0., 1.)), grain(i + 1.), f.x);
  return mix(a, b, f.y);
}
float billow(vec2 p) {
  float sum = 0., much = .5;
  for (int i = 0; i < 5; i++) {
    sum += much * soft(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 11.7;
    much *= .5;
  }
  return sum;
}
void main() {
  vec2 p = gl_FragCoord.xy / room;
  float wide = room.x / room.y;
  vec3 c = mix(low, middle, smoothstep(0., .45, p.y));
  c = mix(c, high, smoothstep(.45, 1., p.y));

  float far = length((p - at) * vec2(wide, 1.));
  float size = .046 * clamp(wide, .6, 1.);
  c = mix(c, light, halo * .8 * exp(-3.2 * far));
  c = mix(c, mix(vec3(1.), light, .45), smoothstep(size + .0025, size - .0025, far));

  if (stars > .01) {
    vec2 g = (gl_FragCoord.xy / dense + look * 6.) / 46.;
    float r = grain(floor(g) + 17.);
    vec2 spot = .1 + .8 * vec2(grain(floor(g) + 4.7), grain(floor(g) + 9.3));
    float d = length(g - floor(g) - spot) * 46.;
    float wink = .7 + .3 * sin(now * (.6 + 2. * r) + 40. * r);
    c += stars * step(.45, r) * smoothstep(1.5, .2, d) * wink * (.25 + .75 * r) * smoothstep(0., .5, p.y);
  }

  // Clouds lie on a ceiling, so they are smaller the further away they are.
  vec2 q = vec2((p.x - .5) * wide, 1.) * 1.9 / (p.y + .22) + now * vec2(.012, .004) + look * .03 + vec2(3.1, 7.7);
  float body = billow(q + .55 * billow(q * 1.7 - now * .008));
  float thick = clouds * smoothstep(.47, .74, body) * smoothstep(.02, .3, p.y) * (1. - .8 * smoothstep(.6, .98, p.y));
  float shade = smoothstep(.42, .9, billow(q + .16 * normalize(at - p + .001)));
  c = mix(c, mix(cloud, mix(cloud, middle, .35), shade * .7), thick);

  // A little noise, or the gradient would show steps.
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy + fract(now) * 61.) - .5) / 255., 1.);
}`;
const NAMES = ["room", "at", "look", "high", "middle", "low", "cloud", "light", "now", "clouds", "stars", "halo", "dense"];

const root = document.documentElement;
const SHARP = innerWidth < 700 ? 0.6 : 0.5;
let [aim, time, painted] = [0, 0, 0];
let [resting, sink, plain, dressed] = [false, 0, "", 0];
let paint = null;
const eye = { x: 0, y: 0, tx: 0, ty: 0 };

async function painter(canvas) {
  const it = await brush(canvas, DRAW, NAMES);
  if (!it) return null;
  const { gl, to } = it;
  return (sky, now) => {
    const dense = SHARP * going.part;
    const [w, h] = [Math.ceil(pane.wide * dense), Math.ceil(pane.high * dense)];
    if (canvas.width !== w || canvas.height !== h) {
      [canvas.width, canvas.height] = [w, h];
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(to.room, w, h);
    gl.uniform2f(to.at, sky.at[0], sky.at[1] + sink * (sky.stars > 0.5 ? 1 : sky.stars > 0.1 ? -0.5 : 0));
    gl.uniform2f(to.look, eye.x, eye.y);
    for (const n of ["high", "middle", "low", "cloud", "light"]) gl.uniform3f(to[n], ...sky[n]);
    for (const n of ["clouds", "stars", "halo"]) gl.uniform1f(to[n], sky[n]);
    gl.uniform1f(to.now, now);
    gl.uniform1f(to.dense, dense);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function wear(sky) {
  const ink = inkOn(sky.middle);
  const turned = root.dataset.ink !== ink;
  if (turned) root.dataset.ink = ink;
  // Under the drawing nobody sees these, so they follow in steps, not in every picture.
  if (!turned && plain && paint && Math.abs(time - dressed) < 0.03 && time !== aim) return;
  const top = css(sky.high);
  if (top === plain) return;
  [plain, dressed] = [top, time];
  root.style.background = css(sky.middle);
  if (!paint) document.querySelector("#sky").style.background = `linear-gradient(${top}, ${css(sky.middle)} 55%, ${css(sky.low)})`;
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", top);
}

/** Clouds are slow: at rest, fifteen pictures a second are plenty. It is thirty while
    the pointer moves, and sixty while the hour turns, however fast the screen is. */
const going = pace((t, gap) => {
  const by = Math.min(0.1, gap / 1000 || 0.016);
  const turning = Math.abs(aim - time) > 0.0005;
  time = turning && !calm.matches ? time + (aim - time) * (1 - Math.exp(-7 * by)) : aim;
  eye.x += (eye.tx - eye.x) * Math.min(1, 3 * by);
  eye.y += (eye.ty - eye.y) * Math.min(1, 3 * by);
  const due = t - painted > (turning ? 13 : 28);
  if (due) {
    painted = t;
    const sky = skyAt(time, pane.high > pane.wide ? pane.wide < 700 : pane.high < 500);
    wear(sky);
    paint?.(sky, calm.matches ? 40 : 40 + t / 1000);
  }
  if (turning) return 0;
  // It may stop only once the hour it stops at is drawn.
  if (calm.matches || resting) return due ? undefined : 20;
  return Math.hypot(eye.tx - eye.x, eye.ty - eye.y) > 0.004 ? 20 : 54;
}, () => ((resting = true), lighten()));
const soon = () => going.soon();

/** 0 is the morning, 0.5 dusk, 0.75 night and 1 the next sunrise. */
export function turnTo(next, now = false) {
  aim = next;
  if (now) time = next;
  soon();
}

/** On long pages the moon goes along with the scrolling. On the first it does not. */
let sinks = false;
export const letSink = (on) => ((sinks = on), (sink = on ? pane.at / pane.high : 0), soon());

export function startSky(first) {
  turnTo(first, true);
  const canvas = document.querySelector("#sky canvas");
  const begin = async () => {
    paint = await painter(canvas);
    painted = 0;
    canvas.classList.toggle("on", !!paint);
    soon();
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 200));
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    [paint, plain] = [null, ""];
    canvas.classList.remove("on");
    soon();
  });
  canvas.addEventListener("webglcontextrestored", begin);
  addEventListener("scroll", () => sinks && letSink(true), { passive: true });
  for (const [on, what] of [[window, "resize"], [document, "visibilitychange"]]) on.addEventListener(what, () => ((painted = 0), soon()));
  calm.addEventListener("change", soon);
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (e) => ([eye.tx, eye.ty] = [e.clientX / pane.wide - 0.5, 0.5 - e.clientY / pane.high]), { passive: true });
  }
}
