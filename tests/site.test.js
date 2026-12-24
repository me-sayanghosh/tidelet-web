import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { look } from "../src/island.js";
import { systemOf } from "../src/system.js";
import { shore } from "../src/water.js";

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8");
const PAGES = ["index.html", "privacy/index.html", "404.html"];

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

test("each system gets its own download, and a phone none", () => {
  assert.equal(systemOf({ platform: "Win32" }), "windows");
  assert.equal(systemOf({ platform: "MacIntel" }), "mac");
  assert.equal(systemOf({ platform: "MacIntel", touch: 5 }), "", "an iPad");
  assert.equal(systemOf({ platform: "Linux x86_64" }), "linux");
  assert.equal(systemOf({ platform: "Linux armv8l", userAgent: "Mozilla/5.0 (Linux; Android 16)" }), "");
  assert.equal(systemOf({}), "");
});

test("the shore goes around the island, and never through it", () => {
  const box = { x: 100, y: 50, w: 400, h: 200 };
  for (const [by, wander] of [[330, 70], [11, 2.5]]) {
    for (const [x, y] of shore(box, by, wander)) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      // The corners of the island are round, so there it may come a little closer.
      const inside = x > box.x + 5 && x < box.x + box.w - 5 && y > box.y + 5 && y < box.y + box.h - 5;
      assert.ok(!inside, `${x}, ${y} at ${by}`);
    }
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
  assert.ok(asked.length > 25);
  for (const what of new Set([...asked, 10, 12, 18, 40])) {
    const before = look(it, 0).turn + look(it, 1).turn;
    it.play(what);
    run(1);
    const s = look(it, 0);
    assert.ok(s.turn + look(it, 1).turn > before, `${what} does nothing`);
    assert.ok(s.x + s.solid.x >= 0 && s.x + s.solid.x + s.solid.w <= 1200, `${what} pushes it out`);
  }
  assert.ok(look(it, 1).shown, "the settings are open");
});
