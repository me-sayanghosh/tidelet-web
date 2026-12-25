// Makes the copy of the site in a folder light to load: node tools/pack.js <folder>
// Scripts and styles are joined and shrunk, and named after what is in them. So a
// browser may keep them for good, and a new version has a new name.
// The site itself is never touched, and runs without this.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const out = resolve(process.argv[2] ?? "");
if (!process.argv[2] || existsSync(join(out, ".git"))) throw new Error("Name a folder with a copy of the site, not the site.");
const at = (path) => join(out, path);
const read = (path) => readFileSync(at(path), "utf8");
/** Changes something that has to be there, or the pages would be broken without a word. */
const change = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`Not found: ${from}`);
  return text.replace(from, () => to);
};
// The publisher brings esbuild along, so there is nothing else to fetch.
const esbuild = (...args) => execFileSync("npx", ["--yes", "--prefer-offline", "-p", "wrangler@4", "--", "esbuild", ...args, "--minify", "--log-level=warning"], { cwd: out, stdio: ["ignore", "inherit", "inherit"] });

mkdirSync(at("packed"));
const hash = createHash("sha256").update(readFileSync(at("assets/island.wasm"))).digest("hex").slice(0, 8);
renameSync(at("assets/island.wasm"), at(`packed/island-${hash}.wasm`));
writeFileSync(at("src/real.js"), change(read("src/real.js"), "/assets/island.wasm", `/packed/island-${hash}.wasm`));
writeFileSync(at("all.css"), '@import "./styles.css";\n@import "./island.css";\n@import "./phone.css";\n');

const names = ["--outdir=packed", "--entry-names=[name]-[hash]", "--chunk-names=[name]-[hash]"];
esbuild("src/main.js", "--bundle", "--splitting", "--format=esm", ...names, "--metafile=main.json");
esbuild("src/early.js", "all.css", "--bundle", "--external:/assets/*", ...names, "--metafile=rest.json");

const made = { ...JSON.parse(read("main.json")).outputs, ...JSON.parse(read("rest.json")).outputs };
const from = (source) => Object.keys(made).find((name) => made[name].entryPoint === source);
/** What `name` needs before it can start. */
const needs = (name) => made[name].imports.filter((i) => i.kind === "import-statement").flatMap((i) => [i.path, ...needs(i.path)]);
const [main, early, css] = ["src/main.js", "src/early.js", "all.css"].map(from);

for (const page of globSync(["*.html", "*/index.html"], { cwd: out })) {
  let html = read(page);
  const own = ["story", "real", "studio"].filter((n) => html.includes(`modulepreload" href="/src/${n}.js"`)).map((n) => from(`src/${n}.js`));
  const first = [...new Set([...needs(main), ...own, ...own.flatMap(needs)])].filter((n) => n !== main);
  html = html.replace(/\n  <link rel="modulepreload"[^>]*>/g, "");
  html = change(html, '<link rel="stylesheet" href="/styles.css">\n  <link rel="stylesheet" href="/island.css">\n  <link rel="stylesheet" href="/phone.css">', `<link rel="stylesheet" href="/${css}">`);
  html = change(html, '"/src/early.js"', `"/${early}"`);
  html = change(html, '<script type="module" src="/src/main.js"></script>', [`<script type="module" src="/${main}"></script>`, ...first.map((n) => `<link rel="modulepreload" href="/${n}">`)].join("\n  "));
  if (/["(]\/?(src\/|styles\.css|island\.css|phone\.css)/.test(html)) throw new Error(`${page} still asks for what is not published`);
  writeFileSync(at(page), html);
}
for (const what of ["src", "styles.css", "island.css", "phone.css", "all.css", "main.json", "rest.json"]) rmSync(at(what), { recursive: true });
for (const name of Object.keys(made).sort()) console.log(String(made[name].bytes).padStart(7), basename(name));
