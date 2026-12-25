import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { look, sizeOn, verdict } from "../src/island.js";
import { systemOf } from "../src/system.js";
import { Spring, rubber } from "../src/spring.js";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const PAGES = ["index.html", "features/index.html", "ai/index.html", "themes/index.html", "guide/index.html", "download/index.html", "changelog/index.html", "privacy/index.html", "404.html"];

test("the pages are what tools/pages.py writes", () => {
  const before = PAGES.map(read);
  execFileSync("python3", [at("tools/pages.py").pathname.replaceAll("%20", " ")]);
  assert.deepEqual(PAGES.map(read), before);
});

test("every page has what search engines and readers need, and all it links to here exists", () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.equal(html.match(/<h1[ >]/g).length, 1, page);
    assert.ok(html.match(/<meta name="description" content="(.{40,170})">/), page);
    assert.ok(!/ style="| onclick=/.test(html), `${page}: the policy would block it`);
    for (const [, to] of html.matchAll(/(?:href|src)="([^":]+)"/g)) {
      const [path, id] = to.split("#");
      const file = new URL(path || "", path.startsWith("/") ? at("") : at(page));
      const full = path.startsWith("/") ? at(path.slice(1)) : file;
      const real = full.href.endsWith("/") ? new URL("index.html", full) : path ? full : at(page);
      assert.ok(existsSync(real), `${page}: ${to}`);
      if (id) assert.ok(readFileSync(real, "utf8").includes(`id="${id}"`), `${page}: ${to}`);
    }
  }
});

test("the sitemap, the deploy script and the pages name the same places", () => {
  const map = read("sitemap.xml");
  const deploy = read("tools/deploy.sh");
  for (const page of PAGES.filter((p) => p !== "404.html")) {
    const path = page.replace("index.html", "");
    assert.ok(map.includes(`<loc>https://tidelet.pages.dev/${path}</loc>`), page);
    if (path) assert.ok(new RegExp(`\\b${path.slice(0, -1)}\\b`).test(deploy), `${page} is not published`);
    assert.ok(!new RegExp(`^/${path.slice(0, -1) || "$"}/?\\s`, "m").test(read("_redirects")), `${page} is sent elsewhere`);
  }
});

test("what the scripts look for is on the page", () => {
  const home = read("index.html");
  for (const id of ["isle", "sky", "signs", "said", "menu", "music", "ai", "alerts", "pull", "look", "light", "stars", "term", "hear", "all-words", "stage", "sea", "settings"]) {
    assert.equal(home.split(`id="${id}"`).length, 2, id);
  }
  for (const page of PAGES) {
    const html = read(page);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${page} has an id twice`);
  }
  const shows = read("src/show.js");
  for (const page of PAGES) for (const [, what] of read(page).matchAll(/data-show="(\w+)"/g)) assert.ok(new RegExp(`\\b${what}\\b`).test(shows) || read(page).includes(`data-card="${what}"`), `${page}: ${what}`);
});

test("every page names the scripts it needs, and no others", () => {
  const met = (name, all = new Set()) => {
    if (all.has(name)) return all;
    all.add(name);
    for (const [, next] of read(`src/${name}`).matchAll(/^import .* from "\.\/([\w-]+\.js)";$/gm)) met(next, all);
    return all;
  };
  const parts = [...read("src/main.js").matchAll(/"(\.\w+)": \(\) => import\("\.\/([\w-]+\.js)"\)/g)];
  assert.equal(parts.length, 3);
  for (const page of PAGES) {
    const html = read(page);
    const all = met("main.js");
    for (const [, mark, name] of parts) if (html.includes(`class="${mark.slice(1)}"`)) met(name, all);
    all.delete("main.js");
    const named = [...html.matchAll(/<link rel="modulepreload" href="\/src\/([\w-]+\.js)">/g)].map((m) => m[1]);
    assert.deepEqual(named.sort(), [...all].sort(), page);
  }
});

test("a spring comes to rest where it is sent, and rubber never tears", () => {
  const s = new Spring();
  s.send(100, 420, 0.7);
  for (let i = 0; i < 240; i++) s.step(1 / 60);
  assert.ok(Math.abs(s.at - 100) < 0.5, String(s.at));
  assert.ok(rubber(1e6, 190) <= 190 && rubber(50, 190) < 50 && rubber(-50, 190) === -rubber(50, 190));
});

test("each system gets its own download, and a phone none", () => {
  assert.equal(systemOf({ platform: "Win32" }), "windows");
  assert.equal(systemOf({ platform: "MacIntel" }), "mac");
  assert.equal(systemOf({ platform: "MacIntel", touch: 5 }), "", "an iPad");
  assert.equal(systemOf({ platform: "Linux x86_64" }), "linux");
  assert.equal(systemOf({ platform: "Linux armv8l", userAgent: "Mozilla/5.0 (Linux; Android 16)" }), "");
  assert.equal(systemOf({}), "");
});

/** The app as the page runs it, with time that is ours. */
async function afloat(wide = 1200, size = 1) {
  const it = (await WebAssembly.instantiate(readFileSync(at("assets/island.wasm")), {})).instance.exports;
  it.start(wide, 600, 1, 1.798e9, size, false);
  let now = 0;
  const run = (seconds) => {
    for (const end = now + seconds; now < end; now += 1 / 30) it.frame(now);
  };
  const click = (x, y) => {
    const s = look(it, 0);
    const [px, py] = [s.solid.x + s.solid.w * x, s.solid.y + s.solid.h * y];
    for (const what of [0, 1, 2]) it.pointer(what, 0, px, py, s.x + px, s.y + py, false, 0);
  };
  run(1);
  return { it, run, click };
}

test("the desktop can tell what was answered on the island, in every look", async () => {
  for (const [wide, size, looks] of [[1200, 1, [20, 24, 29]], [280, 0.66, [21, 24]], [335, 0.8, Array.from({ length: 11 }, (_, i) => 20 + i)]]) {
    for (const worn of looks) {
      // Allow, Deny, and "Ask in the terminal".
      for (const [x, says] of [[0.88, true], [0.62, false], [0.15, null]]) {
        const { it, run, click } = await afloat(wide, size);
        it.play(worn);
        it.play(1);
        run(1);
        click(0.5, 0.5);
        run(1);
        // src/real.js knows the question by this height.
        assert.ok(Math.abs(look(it, 0).solid.h / size - 164) < 2, String(look(it, 0).solid.h));
        click(x, 0.8);
        run(0.5);
        const s = look(it, 0);
        assert.ok(s.solid.h / size > 195);
        assert.equal(verdict(it), says, `look ${worn} at ${x}, ${wide} wide`);
      }
    }
  }
});

test("an open card fits on a phone", async () => {
  for (const clientWidth of [280, 335, 390, 560]) {
    const { it, run } = await afloat(clientWidth, sizeOn({ clientWidth }));
    it.play(40);
    run(1);
    const s = look(it, 0);
    assert.ok(s.x + s.solid.x >= 0 && s.x + s.solid.x + s.solid.w <= clientWidth, String(clientWidth));
  }
});

test("the island starts, and every button of the page does something with it", async () => {
  const it = (await WebAssembly.instantiate(readFileSync(at("assets/island.wasm")), {})).instance.exports;
  it.start(1200, 800, 1, 1.798e9, 1, false);
  let now = 0;
  const run = (seconds) => {
    for (const end = now + seconds; now < end; now += 1 / 30) it.frame(now);
  };
  run(1);
  assert.ok(look(it, 0).shown);
  const asked = [...read("index.html").matchAll(/data-play="(\d+)"/g)].map((m) => Number(m[1]));
  const made = [...read("index.html").matchAll(/data-make="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(made)].sort(), ["ask", "call", "tests"]);
  assert.ok(asked.length > 24);
  for (const what of new Set([...asked, 0, 1, 2, 10, 12, 18, 40])) {
    const before = look(it, 0).turn + look(it, 1).turn;
    it.play(what);
    run(1);
    const s = look(it, 0);
    assert.ok(s.turn + look(it, 1).turn > before, `${what} does nothing`);
    assert.ok(s.x + s.solid.x >= 0 && s.x + s.solid.x + s.solid.w <= 1200, `${what} pushes it out`);
  }
  assert.ok(look(it, 1).shown, "the settings are open");
});

test("the styles and the script agree on what a phone is, and no page style touches the island by accident", () => {
  const [isle, phone] = [read("src/isle.js"), read("phone.css")];
  for (const size of ["(max-width: 700px) and (orientation: portrait)", "(max-height: 500px) and (orientation: landscape)"]) assert.ok(isle.includes(size) && phone.includes(size), size);
  const pages = read("styles.css");
  for (const [, name] of isle.matchAll(/root\.classList\.toggle\("([\w-]+)"/g)) assert.ok(!new RegExp(`\\.${name}\\b`).test(pages), `styles.css has a .${name} of its own`);
});

test("what a phone needs is on the pages: a way to send it on, and a column for each choice", () => {
  for (const page of ["index.html", "features/index.html", "download/index.html"]) assert.match(read(page), /<button class="button on-hand"[^>]* data-send/, page);
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /<link rel="stylesheet" href="\/phone\.css/, `${page} has no phone.css`);
    for (const [, table] of html.matchAll(/<div class="compare">(.*?)<\/table>/gs)) {
      const picks = table.match(/type="radio"/g).length;
      for (const [row] of table.split("<tbody>")[1].matchAll(/<tr>.*?<\/tr>/gs)) assert.equal(row.match(/<td/g).length, picks, page);
    }
  }
});
