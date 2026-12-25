// The island at the top: the menu of the site, and a stand-in for the app that
// each part of the page can play on. The real one is in src/island.js.
import { Spring, rubber } from "./spring.js";
import { bends, lens } from "./lens.js";
import { calm, lean, long, pane } from "./motion.js";
import { SONGS, lineAt, player } from "./player.js";
import { inkOn } from "./sky.js";

const root = document.querySelector("#isle");
const $ = (what, on = root) => on.querySelector(what);
const all = (what, on = root) => [...on.querySelectorAll(what)];
const card = (name) => $(`[data-card="${name}"]`);

export const events = new EventTarget();
const tell = (what, detail) => events.dispatchEvent(new CustomEvent(what, { detail }));

/** In the order they are swiped through. */
const DECK = ["menu", "music", "ai", "focus", "todo"];
const GAP = 8;
/** How high `.inside` is: more than any card. */
const DEEP = 560;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const say = (text) => (document.querySelector("#said").textContent = text);

/* What is on it. The visitor comes first, then news, then the page. */
const on = { visitor: null, news: null, scene: null };
const view = () => on.visitor ?? on.news ?? on.scene;
const deckCard = () => on.visitor ?? (on.news ? null : on.scene);

/* Where all of it is, and where it goes. */
const s = Object.fromEntries(["w", "h", "x", "y", "wide", "tall", "slip", "side", "getX", "getY", "getBig", "menuX", "menuY", "menuBig"].map((n) => [n, new Spring()]));
/** On a phone it floats at the bottom, under the thumb. Its bar stays there, and
    the cards rise out of it. phone.css asks the same. */
const laid = matchMedia("(max-height: 500px) and (orientation: landscape)");
const thumb = matchMedia(`(max-width: 700px) and (orientation: portrait), ${laid.media}`);
export const low = () => thumb.matches;
const coarse = matchMedia("(pointer: coarse)");
const pillHeight = () => (low() ? 50 : coarse.matches ? 42 : 36.67);
const broad = () => laid.matches ? Math.min(352, pane.wide / 2) : Math.min(460, pane.wide - 16);
let [haze, asked, last, shown] = [0, 0, 0, undefined];
let grab = null;
let [over, dragged, invited, timer, newsTimer] = [false, false, false, 0, 0];
/** Whether it stands in the corner, since the real app is in its place. */
let aside = false;
const parts = Object.fromEntries(["hull", "shell", "skin", "rim", "light", "inside", "moving", "get", "to-menu", "bar", "shut"].map((n) => [n, $(`.${n}`)]));

function size(v) {
  if (v === null) return [aside ? pillHeight() : low() ? 212 : 204, pillHeight()];
  const it = card(v);
  if (v === "news") return [Math.min(Number(it.dataset.wide), broad()), it.offsetHeight];
  const bar = low() ? pillHeight() + 6 : 0;
  return [broad(), (v === "ai" ? $(".page.on", it) : it).offsetHeight + bar];
}

/** Sends everything to where it belongs now. */
function settle() {
  const v = view();
  const [w, h] = size(v);
  const flush = root.dataset.flush === "true";
  const [pill, ears] = [pillHeight(), flush ? 9 : 0];
  s.w.send(w);
  s.h.send(h);
  s.y.send(flush ? 0 : low() ? -10 : 8);
  // The two round buttons go beside it, or below where there is no room.
  const room = pane.wide;
  const beside = low() || room >= w + 2 * (pill + GAP + ears) + 8;
  // In the corner there is room for both only on a wide screen.
  const alone = aside && v === null && room < 700;
  const end = room / 2 - (room < 700 ? 8 : 16);
  // On a phone the bar and the button beside it are in the middle together.
  const both = v === null ? pill + GAP + ears : 0;
  // On one that lies on its side they are at the right, and the words at the left.
  const pair = laid.matches ? room / 2 - 12 - w / 2 - both : low() ? -both / 2 : 0;
  s.side.send(aside ? Math.max(0, end - w / 2 - (alone || !beside ? 0 : GAP + ears + pill)) : pair);
  // The menu has a link of its own to the download.
  const spare = alone || (low() ? v !== null : v === "menu" && !beside);
  s.getBig.send(spare ? 0 : 1);
  parts.get.inert = spare;
  const deck = v !== null && v !== "news";
  const menu = deck && v !== "menu" && !low();
  const drop = low() ? -pill - (flush ? 6 : 0) : flush ? 6 : 0;
  s.getX.send(beside ? w / 2 + GAP + ears : menu ? GAP / 2 : -pill / 2);
  s.menuX.send(beside ? -w / 2 - GAP - ears - pill : -GAP / 2 - pill);
  for (const y of [s.getY, s.menuY]) y.send(beside ? drop : h + GAP);
  s.menuBig.send(menu ? 1 : 0);
  const back = parts["to-menu"];
  back.style.pointerEvents = menu ? "" : "none";
  back.tabIndex = menu ? 0 : -1;
  const { bar } = parts;
  // At the bottom, the bar stays under a card, with a cross to close it.
  const stays = low() && deck;
  bar.classList.toggle("on", v === null || stays);
  bar.inert = v !== null && !stays;
  parts.shut.classList.toggle("on", stays);
  parts.shut.inert = !stays;
  root.dataset.by = on.visitor === null ? "" : "visitor";

  if (v !== shown) {
    const before = shown;
    shown = v;
    for (const c of all(".card")) {
      c.classList.toggle("on", c.dataset.card === v);
      c.inert = c.dataset.card !== v;
    }
    bar.setAttribute("aria-expanded", String(v === "menu"));
    root.dataset.view = v ?? "";
    if (v !== "music") sing(false, false);
    if (before !== undefined) tell("view", v);
    beatSoon();
  }
  root.classList.toggle("aside", aside && v === null);
  soon();
}
/** Makes way for the real app, or comes back to the middle. */
export function stepAside(yes) {
  if (aside === yes) return;
  aside = yes;
  settle();
}

function soon() {
  if (asked) return;
  last = 0;
  asked = requestAnimationFrame(tick);
}
function tick(t) {
  asked = 0;
  const by = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
  last = t;
  let busy = false;
  for (const one of Object.values(s)) {
    if (calm.matches) one.set(one.to);
    one.step(by);
    busy ||= !one.still;
  }
  if (!grab && haze > 0) haze = Math.max(0, haze - 40 * by);
  place();
  if (busy || haze > 0) asked = requestAnimationFrame(tick);
  else grind();
}

/* At rest the glass gets a lens of just its size; on the way it is only blurred.
   It is ground when there is nothing else to do, and not at all on a lean device. */
const ground = new Map();
let grinding = 0;
function grind() {
  if (!bends || grinding) return;
  grinding = requestIdleCallback(() => ((grinding = 0), asked || grab || polish()), { timeout: 600 });
}
function polish() {
  if (lean() || look.behind !== PLAIN || wearing.flush) return;
  const pill = pillHeight();
  const [w, h] = [Math.round(s.w.to), Math.round(s.h.to)];
  const name = `lens-${w}-${h}`;
  if (!ground.has(name)) {
    // A few sizes are kept; there are only so many cards.
    lens(name, w, h, Math.min(h / 2, look.round), view() !== null ? { rim: 26, much: 46, blur: 20 } : { rim: 16, much: 30, blur: 5 });
    ground.set(name, true);
  }
  if (!ground.has("lens-round")) {
    lens("lens-round", pill, pill, pill / 2, { rim: 15, much: 26, blur: 5 });
    ground.set("lens-round", true);
  }
  root.style.setProperty("--lens", `url(#${name})`);
  root.classList.add("ground-glass");
}

/** Corners as they are cut in the Draft look, `inset` further in. A slash cuts only two of them. */
function cut(w, h, r, inset = 0, shift = 0) {
  const c = inset ? r - inset * (2 - Math.SQRT2) : r;
  const o = look.corner === "slash" ? 0 : c;
  const [l, t, right, b] = [inset, inset, w - inset, h - inset];
  const points = [[l + c, t], [right - o, t], [right, t + o], [right, b - c], [right - c, b], [l + o, b], [l, b - o], [l, t + c], [l + c, t]];
  return points.map(([x, y]) => `${x + shift}px ${y}px`).join(", ");
}

let look = { round: 42, corner: "round", pen: 1, behind: "" };
let thick = "";
let rowed = "";
function place() {
  const [w, h] = [Math.max(0, s.w.at + s.wide.at), Math.max(0, s.h.at + s.tall.at)];
  const r = Math.min(h / 2, look.round);
  const { shell } = parts;
  const x = s.x.at + s.side.at;
  const resting = s.w.still && s.h.still && !s.wide.at && !s.tall.at && !s.wide.to && !s.tall.to;
  if (!resting) root.classList.remove("ground-glass");
  const under = low();
  // From the bottom it grows upwards.
  parts.hull.style.transform = `translate(${x}px, ${s.y.at - (under ? h : 0)}px)`;
  parts.bar.style.width = under ? `${w}px` : "";
  const row = under ? `translate(${-s.slip.at}px, ${h - pillHeight()}px)` : "";
  if (row !== rowed) parts.bar.style.transform = parts.shut.style.transform = rowed = row;
  [shell.style.width, shell.style.height, shell.style.transform] = [`${w}px`, `${h}px`, `translateX(${-w / 2}px)`];
  shell.style.setProperty("--r", `${r}px`);
  // The larger it is, the thicker its glass.
  const now = (7 + 13 * Math.min(1, Math.max(0, h - 42) / 110)).toFixed(1);
  if (look.behind === PLAIN && now !== thick) parts.skin.style.setProperty("--haze", `${(thick = now)}px`);
  const side = (broad() - w) / 2;
  const [skin, rim, inside] = [parts.skin.style, parts.rim.style, parts.inside.style];
  if (look.corner !== "round") {
    const c = r * (2 - Math.SQRT2);
    skin.clipPath = `polygon(${cut(w, h, c)})`;
    rim.clipPath = `polygon(evenodd, ${cut(w, h, c)}, ${cut(w, h, c, look.pen)})`;
    inside.clipPath = `polygon(${cut(w, h, c, 0, side)})`;
  } else {
    const flush = root.dataset.flush === "true";
    const [top, foot] = [flush && !under ? 0 : r, flush && under ? 0 : r];
    skin.clipPath = rim.clipPath = "";
    inside.clipPath = `inset(0 ${side}px ${DEEP - h}px round ${top}px ${top}px ${foot}px ${foot}px)`;
  }
  const moving = parts.moving.style;
  moving.filter = haze > 0.1 && !lean() ? `blur(${haze}px)` : "";
  moving.transform = Math.abs(s.slip.at) > 0.1 ? `translateX(${s.slip.at}px)` : "";
  const out = s.wide.at / 2;
  const get = Math.max(0, s.getBig.at);
  parts.get.style.transform = `translate(${s.getX.at + x + out}px, ${s.getY.at + s.y.at}px) scale(${get})`;
  parts.get.style.visibility = get < 0.05 ? "hidden" : "";
  const big = Math.max(0, s.menuBig.at);
  const back = parts["to-menu"].style;
  back.transform = `translate(${s.menuX.at + x - out}px, ${s.menuY.at + s.y.at}px) scale(${big})`;
  back.visibility = big < 0.05 ? "hidden" : "";
}

/* What others may ask of it. */
export function open(name = "menu") {
  clearTimeout(newsTimer);
  [on.visitor, on.news] = [name, null];
  settle();
}
export function close() {
  if (on.visitor) on.visitor = null;
  else if (on.news) on.news = null;
  else on.scene = null;
  settle();
}
function shut() {
  on.visitor = on.news = on.scene = null;
  settle();
}
/** The card that goes with the part of the page in view, if any. */
export function scene(name) {
  if (on.scene === name) return;
  // Nothing is taken from under a pointer.
  if (over && on.scene && !on.visitor) on.visitor = on.scene;
  on.scene = name;
  settle();
}
export const sceneNow = () => on.scene;

/**
 * A few seconds of news: a title, a note, a sign with its hue, and at the end a
 * time or a button. Slim news is one line. Nothing comes over a card in use.
 */
export function news({ title, note = "", sign, hue = "var(--accent)", end = "", button = "", slim = false, wide = slim ? 280 : 360, stay = 3600 }) {
  say([title, note].filter(Boolean).join(". "));
  if (on.visitor) return;
  on.news = "news";
  const it = card("news");
  it.classList.toggle("slim", slim);
  it.dataset.wide = wide;
  it.style.setProperty("--wide", `${Math.min(wide, broad())}px`);
  it.style.setProperty("--hue", hue);
  $(".sign", it).replaceChildren(icon(sign, slim ? 19 : 25));
  $(".say b", it).textContent = title;
  $(".say small", it).textContent = note;
  const more = $(".more", it);
  more.textContent = end;
  if (button) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: button });
    b.onclick = () => close();
    more.replaceChildren(b);
  }
  settle();
  clearTimeout(newsTimer);
  newsTimer = setTimeout(() => ((on.news = null), settle()), stay);
}

/** A copy of an icon that the page has for this. */
export function icon(name, wide) {
  const it = document.querySelector("#signs").content.querySelector(`[data-sign="${name}"]`).cloneNode(true);
  for (const side of ["width", "height"]) it.setAttribute(side, wide);
  return it;
}

/** Which page of the AI card: usage, ask, which or done. */
export function ai(page, text) {
  for (const p of all(".page", card("ai"))) {
    p.classList.toggle("on", p.classList.contains(page));
    p.inert = !p.classList.contains(page);
  }
  if (page === "done") {
    const p = $(".done p");
    p.textContent = text ?? (p.dataset.text ??= p.textContent);
  }
  if (page === "ask" && view() === "ai") say("Claude Code wants to run npm run deploy. Allow or deny it on the island.");
  settle();
}

/** A tug from the side, that comes to nothing. */
export function nudge(way = 1) {
  if (calm.matches || grab) return;
  s.x.send(0, way * -900, 0.6);
  s.wide.send(0, 700, 0.6);
  soon();
}
function swipe(way) {
  const now = deckCard();
  const next = now && DECK[DECK.indexOf(now) + way];
  if (!next) return nudge(way);
  on.visitor = next;
  if (!calm.matches) {
    s.slip.set(way * 54);
    s.slip.send(0);
  }
  settle();
}

/* How it looks. */
// "glass" is of this site alone: clear by day, dark by night. The others are of the app.
const KEEP = "worn";
export const PLAIN = "glass";
// These have a picture for a body, and are of this site alone too.
const PICTURES = ["courier", "fox", "wanderer", "christmas"];
let wearing = { look: PLAIN, weather: "", flush: false, own: {} };
let chosen = false;
let borrowed = null;
export const worn = () => wearing;

function wear(next) {
  wearing = { ...wearing, ...next };
  // A colour of one's own is a body, which glass and pictures have no room for.
  root.dataset.look = wearing.own["--top"] && [PLAIN, ...PICTURES].includes(wearing.look) ? "ink" : wearing.look;
  root.dataset.weather = wearing.weather;
  root.dataset.flush = String(wearing.flush);
  for (const name of ["--top", "--bottom", "--accent", "--round", "--corner"]) {
    if (wearing.own[name] === undefined) root.style.removeProperty(name);
    else root.style.setProperty(name, wearing.own[name]);
  }
  // On a body of the visitor's own, words are as dark or as light as it takes.
  const body = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(wearing.own["--top"] ?? "");
  const pale = body && inkOn(body.slice(1).map((v) => Number.parseInt(v, 16) / 255)) === "dark";
  for (const [name, value] of [["--on", pale ? "24 22 28" : "255 255 255"], ["--pure", pale ? "42%" : "100%"]]) {
    if (body) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  const css = getComputedStyle(root);
  look = { round: Number.parseFloat(css.getPropertyValue("--round")), corner: css.getPropertyValue("--corner").trim(), pen: Number.parseFloat(css.getPropertyValue("--pen")), behind: root.dataset.look };
  if (look.behind !== PLAIN || wearing.flush) root.classList.remove("ground-glass");
  root.dataset.corner = look.corner;
  settle();
  tell("look", wearing);
}
/** Puts on what the visitor picked, and remembers it. */
export function dress(next) {
  [chosen, borrowed] = [true, null];
  wear(next);
  try {
    localStorage.setItem(KEEP, JSON.stringify(wearing));
  } catch {
    // Then it lasts until the page is closed.
  }
}
/** Lends it a look for a while, unless the visitor has picked one. */
export function lend(name) {
  if (chosen) return;
  if (name) {
    borrowed ??= wearing;
    wear({ look: name, weather: "", own: {} });
  } else if (borrowed) {
    const before = borrowed;
    borrowed = null;
    wear(before);
  }
}

/* Music */
let [sungTitle, sungLine, atSecond, seeking] = ["", -2, "", false];
let [beat, beatAt, reading, scrolling] = [0, 0, 0, 0];
const singing = () => card("music").classList.contains("singing");

function pop(it) {
  it.classList.remove("fresh");
  void it.offsetWidth;
  it.classList.add("fresh");
}
function toLine(at, now = false) {
  const box = $(".lyrics");
  const line = box.children[Math.max(0, at)];
  cancelAnimationFrame(scrolling);
  if (!line) return;
  const to = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, line.offsetTop + 7 - box.clientHeight * 0.3));
  if (now || calm.matches) return (box.scrollTop = to);
  const [from, began] = [box.scrollTop, performance.now()];
  const step = (t) => {
    const p = Math.min(1, Math.max(0, (t - began) / 520));
    box.scrollTop = from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
    if (p < 1) scrolling = requestAnimationFrame(step);
  };
  scrolling = requestAnimationFrame(step);
}
function backToSong() {
  clearTimeout(reading);
  reading = 0;
  $(".lyrics").classList.remove("reading");
  toLine(sungLine);
}
/** All the words of the song, or only the two lines that count. */
export function sing(yes, again = true) {
  const it = card("music");
  if (singing() === yes) return;
  it.style.setProperty("--tall", `${laid.matches ? innerHeight - 90 : Math.min(480, Math.max(300, innerHeight - (low() ? 150 : 90)))}px`);
  it.classList.toggle("singing", yes);
  $(".words-on").setAttribute("aria-pressed", String(yes));
  sungLine = -2;
  if (again) settle();
  beatSoon();
}

function beatSoon() {
  beat ||= requestAnimationFrame(onBeat);
}
function onBeat(t) {
  beat = 0;
  const { song } = player;
  if (t - beatAt < 29 && sungTitle === song.title) return beatSoon();
  beatAt = t;
  const [it, time] = [card("music"), player.time];
  if (sungTitle !== song.title) {
    const first = !sungTitle;
    [sungTitle, sungLine] = [song.title, -2];
    root.style.setProperty("--song", song.colour);
    $(".song b").textContent = song.title;
    $(".song span").textContent = song.artist;
    for (const cover of all(".sleeve svg")) cover.classList.toggle("on", cover.dataset.sleeve === song.sleeve);
    $(".lyrics").replaceChildren(...song.lines.map((l) => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: l.text });
      b.dataset.at = l.at;
      return b;
    }));
    if (!first) [".song", ".sleeve"].forEach((w) => pop($(w)));
  }
  const open = view() === "music";
  if (open) {
    const bar = $(".seek input");
    if (!seeking) {
      bar.value = time / song.length;
      bar.style.setProperty("--v", `${(time / song.length) * 100}%`);
    }
    if (atSecond !== song.title + clock(time)) {
      atSecond = song.title + clock(time);
      bar.setAttribute("aria-valuetext", `${clock(time)} of ${clock(song.length)}`);
      $(".seek span").textContent = clock(time);
      $(".seek span:last-child").textContent = `-${clock(song.length - time)}`;
    }
    const line = lineAt(song, time + 0.15);
    if (line !== sungLine) {
      const jump = sungLine === -2;
      sungLine = line;
      $(".verse .now").textContent = song.lines[line]?.text ?? "• • •";
      $(".verse .next").textContent = song.lines[line + 1]?.text ?? "";
      pop($(".verse"));
      [...$(".lyrics").children].forEach((b, i) => {
        b.classList.toggle("now", i === line);
        b.style.setProperty("--far", line < 0 ? i : Math.abs(i - line));
      });
      if (!reading) toLine(line, jump);
      tell("line", song.lines[line]?.text ?? song.title);
    }
  }
  const levels = player.levels();
  for (const bars of all(".bars")) [...bars.children].forEach((b, i) => b.style.setProperty("--v", (0.12 + 0.88 * levels[i]).toFixed(3)));
  if (player.playing && (open || view() === null)) beatSoon();
}

function music() {
  const it = card("music");
  player.addEventListener("change", () => {
    const loud = player.playing && player.heard;
    it.classList.toggle("going", loud);
    $('[data-do="play"]', it).setAttribute("aria-label", loud ? "Pause" : "Play with sound");
    const v = $(".volume input");
    v.value = player.volume;
    v.style.setProperty("--v", `${player.volume * 100}%`);
    atTheEnd();
    beatSoon();
  });
  $('[data-do="play"]', it).onclick = () => player.toggle();
  $('[data-do="previous"]', it).onclick = () => player.skip(-1);
  $('[data-do="next"]', it).onclick = () => player.skip(1);
  $(".words-on").onclick = () => sing(!singing());
  const bar = $(".seek input");
  bar.oninput = () => ((seeking = true), bar.style.setProperty("--v", `${bar.value * 100}%`));
  bar.onchange = () => ((seeking = false), player.seek(bar.value * player.song.length));
  $(".volume input").oninput = (e) => player.setVolume(Number(e.target.value));
  const box = $(".lyrics");
  for (const what of ["wheel", "touchmove"]) {
    box.addEventListener(what, () => {
      cancelAnimationFrame(scrolling);
      clearTimeout(reading);
      box.classList.add("reading");
      reading = setTimeout(backToSong, 3000);
    }, { passive: true });
  }
  box.onclick = (e) => {
    if (!e.target.dataset.at) return;
    player.seek(Number(e.target.dataset.at));
    backToSong();
  };
  player.setVolume(player.volume);
}

/* Focus: 25 minutes of work, 5 of rest. */
const round = { left: 1500, until: 0, rest: false, timer: 0 };
function focusNow() {
  const it = card("focus");
  const left = round.until ? Math.max(0, Math.ceil((round.until - Date.now()) / 1000)) : round.left;
  it.classList.toggle("going", !!round.until);
  $(".mode").textContent = round.rest ? "Rest" : "Focus";
  $(".clock").textContent = $(".left").textContent = clock(left);
  $('[data-do="run"]').setAttribute("aria-label", round.until ? "Pause" : "Start");
  $('[data-do="skip"]').setAttribute("aria-label", round.rest ? "Skip to work" : "Skip to the rest");
  atTheEnd();
  if (round.until && !left) {
    nextRound();
    news({ title: round.rest ? "Time to rest" : "Back to work", note: round.rest ? "5 minutes" : "25 minutes", sign: "timer" });
  }
}
function nextRound() {
  round.rest = !round.rest;
  round.left = round.rest ? 300 : 1500;
  round.until = Date.now() + round.left * 1000;
  clearInterval(round.timer);
  round.timer = setInterval(focusNow, 500);
  focusNow();
}
function focus() {
  $('[data-do="run"]').onclick = () => {
    clearInterval(round.timer);
    if (round.until) [round.left, round.until] = [Math.max(1, Math.ceil((round.until - Date.now()) / 1000)), 0];
    else {
      round.until = Date.now() + round.left * 1000;
      round.timer = setInterval(focusNow, 500);
    }
    focusNow();
  };
  $('[data-do="skip"]').onclick = nextRound;
  $('[data-do="stop"]').onclick = () => {
    clearInterval(round.timer);
    Object.assign(round, { left: 1500, until: 0, rest: false });
    focusNow();
  };
  focusNow();
}

/** The end of the bar: a timer that runs, a song that is heard, or how far one has read. */
function atTheEnd() {
  const what = round.until ? "left" : player.playing && player.heard ? "bars" : "read";
  for (const e of $(".end").children) e.classList.toggle("on", e.classList.contains(what));
}

function todo() {
  const count = () => ($(".todo-head span").textContent = `${all('[data-card="todo"] [aria-checked="false"]').length} left`);
  for (const b of all('[data-card="todo"] li button')) b.onclick = () => (b.setAttribute("aria-checked", String(b.getAttribute("aria-checked") !== "true")), count());
  count();
}

/* Pointer, finger, wheel and keys. */
const FAR = 56;
const FAST = 520;
function hands() {
  const { hull, light } = parts;
  // Where the pointer was when the menu came to it by itself.
  let [sprung, here] = [null, { x: 0, y: 0 }];
  const enter = (e) => {
    if (e.pointerType !== "mouse") return;
    over = true;
    here = { x: e.clientX, y: e.clientY };
    invited = false;
    clearTimeout(timer);
    if (!view()) timer = setTimeout(() => ((sprung = { ...here, at: performance.now() }), open("menu")), 110);
  };
  const leave = (e) => {
    if (e.pointerType !== "mouse") return;
    over = false;
    clearTimeout(timer);
    if (!grab) s.x.send(0);
    soon();
    timer = setTimeout(() => !over && !grab && !invited && on.visitor && !root.matches(":has(:focus-visible)") && close(), 300);
  };
  for (const part of [hull, $(".to-menu"), $(".get")]) {
    part.addEventListener("pointerenter", (e) => (part === $(".get") && !on.visitor ? null : enter(e)));
    part.addEventListener("pointerleave", leave);
  }

  hull.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest("input, .lyrics")) return;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, side: null, dx: 0, dy: 0, vx: 0, vy: 0, at: performance.now() };
    dragged = false;
    // It gives a little under the finger.
    if (!calm.matches && !e.target.closest("a, .card button")) (s.wide.send(view() ? -8 : -10), s.tall.send(view() ? -5 : -2.5), soon());
  });
  addEventListener("pointermove", (e) => {
    here = { x: e.clientX, y: e.clientY };
    if (over && e.pointerType === "mouse") {
      const box = parts.shell.getBoundingClientRect();
      light.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top}px)`;
    }
    if (!grab) {
      // It leans a little towards the pointer.
      if (!over || e.pointerType !== "mouse" || calm.matches) return;
      const box = parts.shell.getBoundingClientRect();
      s.x.send(rubber(Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1)) * 6, 5));
      return soon();
    }
    if (e.pointerId !== grab.id) return;
    const [dx, dy, now] = [e.clientX - grab.x, e.clientY - grab.y, performance.now()];
    if (grab.side === null) {
      if (Math.hypot(dx, dy) < 5) return;
      grab.side = Math.abs(dx) >= Math.abs(dy);
      dragged = true;
      clearTimeout(timer);
      hull.setPointerCapture(e.pointerId);
      tell("pull");
    }
    const by = Math.min(0.1, Math.max(0.004, (now - grab.at) / 1000));
    const [x, y] = grab.side ? [dx, 0] : [0, dy];
    grab.vx = (grab.vx + (x - grab.dx) / by) / 2;
    grab.vy = (grab.vy + (y - grab.dy) / by) / 2;
    [grab.dx, grab.dy, grab.at] = [x, y, now];
    // It stretches the way it is pulled, and gives more where there is a card to come.
    const now_ = deckCard();
    const more = grab.side ? now_ !== null && DECK[DECK.indexOf(now_) + (x < 0 ? 1 : -1)] !== undefined : view() !== null;
    const shift = rubber(x, more ? 46 : 18);
    // Towards the edge it hangs from, and away from it.
    const push = low() ? y : -y;
    const up = rubber(Math.max(0, push), s.h.to * 0.45);
    const down = rubber(Math.max(0, -push), 16);
    s.x.set(shift);
    s.wide.set(Math.abs(shift) * 0.3 - up * 0.08);
    s.tall.set(down - up - Math.abs(shift) * 0.06);
    haze = more ? Math.min(1, Math.max(Math.abs(x), push, 0) / 80) * 8 : 0;
    soon();
  });
  const drop = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    if (performance.now() - g.at > 90) g.vx = g.vy = 0;
    const goes = (by, speed) => (Math.abs(by) >= FAR && speed * Math.sign(by) > -FAST) || (Math.abs(by) > 12 && speed * Math.sign(by) >= FAST);
    s.x.send(0, Math.max(-900, Math.min(900, g.vx * 0.3)), 0.6);
    s.wide.send(0);
    s.tall.send(0);
    if (dragged && e.type !== "pointercancel") {
      if (goes(g.dx, g.vx)) (swipe(g.dx < 0 ? 1 : -1), tell("step"));
      else if ((low() ? g.dy > 0 : g.dy < 0) && goes(g.dy, g.vy)) (shut(), tell("step"));
    }
    soon();
  };
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
  // A drag that ends on a link is not a click on it. Nor is a click that was
  // meant for the bar, when the menu has opened under the pointer meanwhile.
  root.addEventListener("click", (e) => {
    const meant = sprung && e.detail && performance.now() - sprung.at < 500 && Math.hypot(e.clientX - sprung.x, e.clientY - sprung.y) < 8;
    sprung = null;
    if (!dragged && !meant) return;
    dragged = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  hull.addEventListener("dragstart", (e) => e.preventDefault());

  // One light goes from link to link, instead of each having its own.
  const [menu, marker] = [card("menu"), $(".marker")];
  const mark = (a, now) => {
    marker.classList.toggle("on", !!a);
    if (!a) return;
    if (now) marker.classList.add("still");
    [marker.style.width, marker.style.height] = [`${a.offsetWidth}px`, `${a.offsetHeight}px`];
    const { offsetLeft: x, offsetTop: y } = a.parentElement;
    marker.style.transform = `translate(${x}px, ${y}px)`;
    if (now) (void marker.offsetWidth, marker.classList.remove("still"));
  };
  const home = () => $("[aria-current]", menu);
  for (const what of ["pointerover", "focusin"]) menu.addEventListener(what, (e) => mark(e.target.closest("a") ?? home()));
  menu.addEventListener("pointerleave", () => mark(home()));
  events.addEventListener("view", (e) => e.detail === "menu" && mark(home(), true));

  let [wheeled, quiet] = [0, 0];
  hull.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !deckCard()) return;
    e.preventDefault();
    const now = performance.now();
    if (now < quiet) return (quiet = Math.max(quiet, now + 150));
    wheeled = Math.sign(wheeled) === Math.sign(e.deltaX) ? wheeled + e.deltaX : e.deltaX;
    if (Math.abs(wheeled) < 60) return;
    swipe(Math.sign(wheeled));
    [wheeled, quiet] = [0, now + 450];
  }, { passive: false });

  document.addEventListener("pointerdown", (e) => on.visitor && !root.contains(e.target) && close());
}
function keys() {
  const bar = $(".bar");
  // From the keyboard, the first link is next.
  const toMenu = (byKey) => (open("menu"), byKey && $("#menu a").focus());
  bar.onclick = (e) => (view() === "menu" ? close() : toMenu(!e.detail));
  parts.shut.onclick = (e) => (shut(), e.detail || bar.focus());
  $(".to-menu").onclick = (e) => (clearTimeout(timer), toMenu(!e.detail));
  // Its card may be shorter than the menu, so the pointer is outside: it waits for it.
  for (const b of all("[data-go]")) b.onclick = (e) => ((invited = true), open(b.dataset.go), e.detail || $("button", card(b.dataset.go))?.focus());
  addEventListener("keydown", (e) => {
    const typing = e.target.closest?.("input, textarea, select");
    const within = root.contains(document.activeElement);
    if (e.key === "Escape" && view()) {
      shut();
      if (within) bar.focus();
    } else if (within && !typing && deckCard() && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      swipe(e.key === "ArrowRight" ? 1 : -1);
      $(":is(a, button)", card(deckCard())).focus();
    } else if (e.ctrlKey && e.altKey && e.code === "KeyT" && !typing) {
      e.preventDefault();
      view() ? close() : toMenu(true);
    }
  });
  root.addEventListener("focusout", (e) => e.relatedTarget && !root.contains(e.relatedTarget) && on.visitor && close());
  for (const b of all("[data-answer]")) b.onclick = () => tell("answer", b.dataset.answer === "allow");
  for (const b of all("[data-pick]")) b.onclick = () => {
    on.visitor = null;
    news({ title: "Answer sent", note: b.textContent, sign: "check", hue: "var(--good)" });
  };
}

/** Called for each page that is shown: its name goes on the bar. */
export function atPage() {
  for (const a of all("#menu a")) {
    if (a.pathname === location.pathname) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $(".here").textContent = document.body.dataset.name;
  // A song or a timer that was opened stays open.
  if (!["music", "focus"].includes(on.visitor)) on.visitor = null;
  [on.news, on.scene, over] = [null, null, false];
  settle();
}
const ring = $(".read .full");
let read = -1;
export function howFar() {
  const all = long();
  const now = all > 0 ? Math.round(Math.min(1, pane.at / all) * 200) / 2 : 0;
  // Half a hundredth is less than one can see on a ring this small.
  if (now !== read) ring.style.strokeDasharray = `${(read = now)} 200`;
}

export function startIsle() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP));
    if (kept?.look && document.querySelector("#signs")) [wearing, chosen] = [{ ...wearing, ...kept, own: { ...kept.own } }, true];
  } catch {
    // What was kept is not what it was: begin anew.
  }
  hands();
  keys();
  music();
  focus();
  todo();
  s.y.set(low() ? 70 : -70);
  wear({});
  for (const n of ["w", "h", "side", "getX", "getY", "getBig", "menuX", "menuY", "menuBig"]) s[n].set(s[n].to);
  addEventListener("resize", settle);
  // Turned on its side, a phone has it at the top again.
  thumb.addEventListener("change", () => ((rowed = ""), (parts.bar.style.transform = parts.shut.style.transform = ""), settle()));
  addEventListener("offline", () => news({ title: "You are offline", note: "This page still works", sign: "alert", hue: "var(--wait)" }));
  addEventListener("online", () => news({ title: "Back online", sign: "check", hue: "var(--good)", slim: true }));
  root.classList.add("ready");
  place();
  soon();
}
export { SONGS };
