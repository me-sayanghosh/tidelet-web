// A program for the graphics card that fills a whole canvas.

/** Gives the context and where its `names` go, or null where it cannot be done. */
export async function brush(canvas, draw, names) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }"], [gl.FRAGMENT_SHADER, draw]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // Some drivers take long; the page goes on in the meantime.
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  while (aside && !gl.isContextLost() && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  return { gl, to: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) };
}

/**
 * Calls `picture` with the time whenever one is due. It gives back how many
 * milliseconds the next can wait, 0 for the very next frame, or nothing to stop.
 * In between, the page is left alone. `part` is how much of the density is left:
 * it goes down when pictures keep coming late, and at the end `weary` is called.
 */
export function pace(picture, weary = () => {}) {
  let [asked, timer, before, wanted, late] = [0, 0, 0, 0, 0];
  const it = { part: 1, soon, stop };
  function stop() {
    cancelAnimationFrame(asked);
    clearTimeout(timer);
    asked = timer = before = 0;
  }
  function soon(wait = 0) {
    if (document.hidden || asked) return;
    if (wait) return void (timer ||= setTimeout(() => ((timer = 0), soon()), wait));
    clearTimeout(timer);
    timer = 0;
    asked = requestAnimationFrame(tick);
  }
  function tick(t) {
    asked = 0;
    // After a pause, as in a tab that was away, being late says nothing.
    const gap = before ? t - before : 0;
    if (gap && gap < 500) late = gap > wanted + 45 ? late + 1 : Math.max(0, late - 0.5);
    if (late > 10) {
      late = 0;
      if (it.part > 0.5) it.part *= 0.75;
      else weary();
    }
    before = t;
    const wait = picture(t, gap);
    if (wait === undefined) before = 0;
    else soon((wanted = wait));
  }
  return it;
}
