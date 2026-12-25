// Asks for every address the pages point to: npm run links [https://tidelet.pages.dev]
import { readFile } from "node:fs/promises";

const site = process.argv[2];
const found = new Set();
for (const page of ["index.html", "features/index.html", "ai/index.html", "themes/index.html", "guide/index.html", "download/index.html", "changelog/index.html", "privacy/index.html", "404.html"]) {
  const text = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
  for (const [, to] of text.matchAll(/(?:href|src|content)="(https:\/\/[^"]+)"/g)) found.add(to.replace(/#.*/, ""));
  if (site) for (const [, to] of text.matchAll(/(?:href|src)="([^"#:]+)"/g)) found.add(new URL(to, new URL(page.replace("index.html", ""), site + "/")).href);
}
let bad = 0;
await Promise.all(
  [...found].filter((to) => site || !to.startsWith("https://tidelet.pages.dev")).map(async (to) => {
    const answer = await fetch(to, { method: "HEAD" }).catch((e) => ({ status: e.message }));
    if (answer.status !== 200) bad++;
    console.log(answer.status, to);
  }),
);
process.exitCode = bad ? 1 : 0;
