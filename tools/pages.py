#!/usr/bin/env python3
"""Writes every page of the site from one frame, so they never differ."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://tidelet.pages.dev/"
REPO = "https://github.com/me-sayanghosh/tidelet-releases"
FILES = REPO + "/releases/latest/download/"
GUIDE = REPO + "/blob/main/GUIDE.md"
VERSION = "1.2.0"
DATE = "25 December 2026"

# Drawn on 24 by 24: what is filled, then what is a line, and how thick that is.
ICONS = {
    "tidelet": ("M8.5 5.2h7a3.3 3.3 0 0 1 0 6.6h-7a3.3 3.3 0 0 1 0-6.6Z", "M7.4 15.2h9.2M9.6 18.2h4.8", 1.7),
    "cards": ("M8.600 4.400h9.200a2.400 2.400 0 0 1 2.400 2.400v6.800a2.400 2.400 0 0 1-2.400 2.400H8.600a2.400 2.400 0 0 1-2.400-2.400V6.800a2.400 2.400 0 0 1 2.400-2.400Z", "M3.600 9.400v7.200a3 3 0 0 0 3 3h9.400", 1.9),
    "prompt": ("", "m5 7 5 5-5 5M12.800 17.400H19", 2.4),
    "drop": ("M12 3.200c3.600 4.300 6 7.300 6 10.600a6 6 0 0 1-12 0c0-3.300 2.400-6.300 6-10.600Z", "", 0),
    "book": ("", "M12 6.600C10 5.200 7.400 4.800 4.200 5v12.600c3.200-.2 5.800.2 7.800 1.600 2-1.400 4.600-1.800 7.800-1.600V5c-3.200-.2-5.800.2-7.800 1.600Zm0 0v12.600", 1.8),
    "down": ("", "M12 4.600v10M7.600 10.400l4.400 4.400 4.400-4.400M6 19.200h12", 2.3),
    "menu": ("", "M6 9h12M6 15h12", 2.3),
    "note": ("M9.200 17.200a2.600 2.300 0 1 1-5.200 0 2.600 2.300 0 0 1 5.200 0ZM19 15a2.600 2.300 0 1 1-5.200 0 2.600 2.300 0 0 1 5.200 0Z", "M9.200 17.200V6.400L19 4.200V15", 1.8),
    "gauge": ("M12 12.400a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400Z", "M5.600 18.400a8.600 8.600 0 1 1 12.800 0M13 13l3.200-4", 1.9),
    "timer": ("", "M12 6.200a7.200 7.200 0 1 1 0 14.400 7.200 7.200 0 0 1 0-14.400ZM12 9.800v3.800l2.400 1.500M9.800 3.200h4.400", 1.9),
    "list": ("", "m4.200 7 1.600 1.600L8.600 5.600M4.200 16l1.600 1.600 2.800-3M12.400 7.200H20M12.400 16.400H20", 2),
    "words": ("M8 9.200h2.800v2.900c0 1.500-.8 2.500-2.300 2.700v-1.300c.6-.2.9-.6.9-1.200H8Zm5.200 0H16v2.900c0 1.500-.8 2.500-2.300 2.700v-1.300c.6-.2.9-.6.9-1.200h-1.400Z", "M5.800 4.600h12.400a2.200 2.200 0 0 1 2.200 2.200v8.600a2.200 2.200 0 0 1-2.200 2.200H12l-4.200 3v-3h-2a2.200 2.200 0 0 1-2.200-2.200V6.800a2.200 2.200 0 0 1 2.200-2.200Z", 1.8),
    "next": ("M3.200 6.300c0-.8.8-1.200 1.500-.8l7 5V6.300c0-.8.8-1.200 1.500-.8l7.600 5.600c.6.5.6 1.300 0 1.800l-7.600 5.600c-.7.4-1.500 0-1.500-.8v-4.200l-7 5c-.7.4-1.500 0-1.500-.8Z", "", 0),
    "play": ("M7 5.600c0-1.200 1.300-1.900 2.300-1.300l10 6.300c1 .6 1 2.100 0 2.700l-10 6.300C8.300 20.300 7 19.600 7 18.400Z", "", 0),
    "pause": ("M7.600 4h1.300A1.600 1.600 0 0 1 10.500 5.600v12.800A1.600 1.600 0 0 1 8.900 20H7.600A1.600 1.600 0 0 1 6 18.400V5.600A1.600 1.600 0 0 1 7.600 4Zm7.500 0h1.300A1.600 1.600 0 0 1 18 5.600v12.800a1.600 1.600 0 0 1-1.600 1.600h-1.300a1.600 1.600 0 0 1-1.600-1.600V5.600A1.600 1.600 0 0 1 15.100 4Z", "", 0),
    "quiet": ("M3 9.600h3.200l4.400-3.800v12.400l-4.400-3.800H3Z", "M14.200 9.400c1.200 1.500 1.200 3.700 0 5.200", 1.8),
    "loud": ("M3 9.600h3.200l4.400-3.800v12.400l-4.400-3.800H3Z", "M14.200 9.400c1.200 1.500 1.200 3.700 0 5.200M17.200 6.800c2.700 3 2.700 7.400 0 10.400", 1.8),
    "fold": ("", "m6 9.400 6 6 6-6", 2.5),
    "stop": ("", "m7 7 10 10M17 7 7 17", 2.6),
    "cross": ("", "m7 7 10 10M17 7 7 17", 2.6),
    "check": ("", "m5.400 12.800 4.500 4.400 8.700-10", 2.6),
    "alert": ("M12 16.400a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Z", "M12 5.200v8", 2.6),
    "mic": ("M12 3.200a3 3 0 0 1 3 3v5.400a3 3 0 0 1-6 0V6.200a3 3 0 0 1 3-3Z", "M5.800 11.400a6.200 6.200 0 0 0 12.400 0M12 17.800v3", 1.9),
    "calendar": ("M7.600 12.200h3.400v3.400H7.600Z", "M6 5.600h12a1.800 1.800 0 0 1 1.800 1.800v10.800A1.800 1.800 0 0 1 18 20H6a1.800 1.800 0 0 1-1.800-1.800V7.400A1.800 1.800 0 0 1 6 5.600ZM4.400 9.400h15.200M8.200 3.600v3.200M15.800 3.600v3.200", 1.8),
    "branch": ("", "M7 8.400v7.200M7 8.400a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800ZM7 20.400a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800ZM17 20.400a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800ZM17 15.600V9.800A3.200 3.200 0 0 0 13.800 6.600h-1.600", 1.9),
    "send": ("M20.600 3.400 14.300 20.200c-.2.500-.9.500-1.100 0l-2.500-6.400a1 1 0 0 0-.5-.5L3.800 10.800c-.5-.2-.5-.9 0-1.100Z", "", 0),
    "shelf": ("M7 5.400h4.200v8.400H7ZM13 8.200h4v5.600h-4Z", "M4 17.200h16", 2.2),
    "copy": ("", "M9.400 8.400h8.200A1.600 1.600 0 0 1 19.200 10v8.600a1.600 1.600 0 0 1-1.600 1.600H9.400a1.600 1.600 0 0 1-1.600-1.600V10a1.600 1.600 0 0 1 1.600-1.600ZM5 15V5.400A1.600 1.600 0 0 1 6.600 3.800H15", 1.8),
    "move": ("", "M12 3.600v16.800M3.600 12h16.800M9.600 6 12 3.600 14.400 6M9.600 18l2.400 2.400 2.400-2.400M6 9.600 3.600 12 6 14.400M18 9.600l2.400 2.400-2.400 2.400", 1.9),
    "eye": ("M12 9.400a2.600 2.600 0 1 1 0 5.200 2.600 2.600 0 0 1 0-5.200Z", "M3 12c2.200-4 5.200-6 9-6s6.800 2 9 6c-2.200 4-5.200 6-9 6s-6.800-2-9-6Z", 1.8),
    "keys": ("", "M5 6.400h14a1.800 1.800 0 0 1 1.800 1.800v7.600a1.800 1.800 0 0 1-1.800 1.800H5a1.800 1.800 0 0 1-1.800-1.800V8.200A1.800 1.800 0 0 1 5 6.400ZM7 10h.01M10.300 10h.01M13.700 10h.01M17 10h.01M8.600 14h6.800", 1.9),
    "screen": ("", "M5 4.600h14a1.800 1.800 0 0 1 1.800 1.800v8.200a1.800 1.800 0 0 1-1.800 1.800H5a1.800 1.800 0 0 1-1.800-1.800V6.400A1.800 1.800 0 0 1 5 4.600ZM8.600 20h6.800", 1.9),
}
LOOKS = ["Ink", "Paper", "Pane", "Aurora", "Ember", "Dusk", "Draft", "Phosphor", "Moss", "Sherbet", "Contrast"]


def icon(name, wide=24, more=""):
    full, line, pen = ICONS[name]
    trim = lambda d: re.sub(r"(\.\d*?)0+(?=\D|$)", lambda m: m[1] if m[1] != "." else "", d)
    parts = (f'<path d="{trim(full)}" fill="currentColor"/>' if full else "") + (f'<path d="{trim(line)}" stroke="currentColor" stroke-width="{pen}"/>' if line else "")
    return f'<svg viewBox="0 0 24 24" width="{wide}" height="{wide}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"{more}>{parts}</svg>'


BARS = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'
SIGNS = "".join(icon(n, 24, f' data-sign="{n}"') for n in ["mic", "calendar", "timer", "branch", "send", "prompt", "check", "cross", "alert", "down"])
FLIES = "<i></i>" * 7

# The covers of the songs, as the demo of the app draws them.
SLEEVES = {
    "sun": '<defs><linearGradient id="{id}a" x2="0" y2="1"><stop stop-color="#3a2a5c"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient><linearGradient id="{id}b" x2="0" y2="1"><stop stop-color="#c4576a"/><stop offset="1" stop-color="#2b1f4d"/></linearGradient></defs><path fill="url(#{id}a)" d="M0 0h60v38H0z"/><circle cx="30" cy="34" r="10" fill="#fff0d0"/><path fill="url(#{id}b)" d="M0 37h60v23H0z"/><path stroke="#ffdcb0" stroke-width="1.400" stroke-linecap="round" opacity=".75" d="M19 41h22M22 45h16M25 49h10M27 53h6"/>',
    "ferry": '<defs><linearGradient id="{id}a" x2="0" y2="1"><stop stop-color="#071a3a"/><stop offset="1" stop-color="#1f5f8f"/></linearGradient><linearGradient id="{id}b" x2="0" y2="1"><stop stop-color="#123b63"/><stop offset="1" stop-color="#050d1e"/></linearGradient></defs><path fill="url(#{id}a)" d="M0 0h60v39H0z"/><circle cx="44" cy="14" r="5" fill="#e8f3ff"/><path fill="url(#{id}b)" d="M0 38h60v22H0z"/><path fill="#0a1730" d="M14 32h28l-3 7H17zM20 26h15v6H20z"/><path fill="#ffd98a" d="M22 28h2v2h-2zM25.500 28h2v2h-2zM29 28h2v2h-2zM32.500 28h2v2h-2z"/><path stroke="#e8f3ff" stroke-width="1.200" stroke-linecap="round" opacity=".5" d="M39 42h10M41 46h6M42.500 50h3"/>',
    "boats": '<defs><linearGradient id="{id}a" x2="0" y2="1"><stop stop-color="#bfe8d9"/><stop offset="1" stop-color="#3f9f93"/></linearGradient></defs><path fill="url(#{id}a)" d="M0 0h60v60H0z"/><path fill="#fff" d="M10 26h20q-1 5-5 5H15q-4 0-5-5zM19 16q8 1 8 9h-8z"/><path fill="#ffd45e" d="M33 39h16q-1 4-4 4h-8q-3 0-4-4zM40 31q6 1 6 7h-6z"/><path fill="#ff8f7a" d="M11 47h12q-.5 3-3 3h-6q-2.500 0-3-3zM16 41q5 1 5 5h-5z"/>',
}


def sleeve(name, spot, more=""):
    return f'<svg viewBox="0 0 60 60" aria-hidden="true"{more}>{SLEEVES[name].replace("{id}", spot)}</svg>'


def dial(used, what, says, high=False):
    return (f'<span class="dial{" high" if high else ""}" role="img" aria-label="{says}: {used}% used"><svg class="dial-ring" viewBox="0 0 46 46" width="46" height="46" aria-hidden="true">'
            f'<circle cx="23" cy="23" r="20"/><circle class="full u{used}" cx="23" cy="23" r="20" pathLength="100"/></svg><em>{used}%</em><small>{what}</small></span>')


def do(what, says, inside, cls=""):
    return f'<button type="button" data-do="{what}" aria-label="{says}"{f""" class="{cls}" """.rstrip() if cls else ""}>{inside}</button>'


MENU = [("/", "Home", "Start here", "tidelet"), ("/features/", "Features", "Everything on it", "cards"), ("/ai/", "AI", "Limits and questions", "prompt"),
        ("/themes/", "Themes", "Dress the island", "drop"), ("/guide/", "Guide", "Hands and keys", "book"), ("/download/", "Download", "Get it afloat", "down")]
menu = "".join(f'<li><a href="{to}" draggable="false">{icon(i, 24)}<span><b>{name}</b><small>{what}</small></span></a></li>' for to, name, what, i in MENU)
tray = "".join(f'<button type="button" data-go="{to}" aria-label="{name}" title="{name}">{icon(i, 22)}</button>' for to, name, i in [("music", "Music", "note"), ("ai", "AI tools", "gauge"), ("focus", "Focus timer", "timer"), ("todo", "To-do", "list")])
tasks = "".join(f'<li><button type="button" role="checkbox" aria-checked="{done}"><span class="tick">{icon("check", 13)}</span><span class="task">{text}</span></button></li>' for text, done in [("Water the plants", "true"), ("Send the invoice", "false"), ("Book the ferry", "false")])
DOWN = icon("down", 20)

ISLE = f'''  <header id="isle" data-look="glass">
    <a class="bubble get" href="/download/" aria-label="Download Tidelet" title="Download">{DOWN}</a>
    <button class="bubble to-menu" type="button" aria-label="Menu" title="Menu" tabindex="-1">{icon("menu", 20)}</button>
    <div class="hull">
      <div class="shell" aria-hidden="true"><div class="skin"><span class="ground"></span><span class="weather">{FLIES}</span><i class="light"></i><i class="rim"></i></div><i class="fillet a"></i><i class="fillet b"></i></div>
      <div class="inside"><div class="moving">
        <button class="bar" type="button" aria-expanded="false" aria-controls="menu">{icon("tidelet", 20)}<span class="here">Tidelet</span><span class="sr">, open the menu</span><span class="end" aria-hidden="true"><svg class="dial-ring read on" viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8.5"/><circle class="full" cx="12" cy="12" r="8.5" pathLength="100"/></svg>{BARS}<span class="left"></span></span></button>
        <button class="shut" type="button" aria-label="Close the card" inert>{icon("fold", 24)}</button>
        <nav class="card" id="menu" data-card="menu" aria-label="Main"><i class="marker"></i><ul>{menu}</ul><div class="tray"><span>Cards to try</span>{tray}</div></nav>
        <section class="card" data-card="music" aria-label="Music">
          <div class="sleeve">{"".join(sleeve(n, "isle-" + n, f' data-sleeve="{n}"') for n in SLEEVES)}</div>
          <div class="song"><b></b><span></span></div>
          <button class="words-on" type="button" aria-label="Show all lyrics" aria-pressed="false">{icon("words", 19)}</button>{BARS}
          <div class="lyrics" tabindex="-1"></div>
          <div class="deck">
            <div class="seek"><span>0:00</span><input type="range" min="0" max="1" step="0.001" value="0" aria-label="Position in the song"><span>-0:00</span></div>
            <div class="keys">{do("previous", "Previous song", icon("next", 30))}{do("play", "Play with sound", icon("play", 40) + icon("pause", 40), "two")}{do("next", "Next song", icon("next", 30))}</div>
          </div>
          <div class="volume">{icon("quiet", 22)}<input type="range" min="0" max="1" step="0.01" value="0.7" aria-label="Volume">{icon("loud", 24)}</div>
          <div class="verse" aria-hidden="true"><p class="now"></p><p class="next"></p></div>
        </section>
        <section class="card" data-card="ai" aria-label="AI tools">
          <div class="page usage on">
            <div class="tool"><b>Claude Code</b><span class="busy">Working · sailboat</span><small>Resets in 1 h 54 min</small>{dial(42, "5 hours", "5-hour limit")}{dial(18, "Week", "Weekly limit")}</div>
            <div class="tool"><b>Codex</b><span>Done · shop-api</span><small>Resets in 3 h 10 min</small>{dial(71, "5 hours", "5-hour limit", True)}{dial(35, "Week", "Weekly limit")}</div>
          </div>
          <div class="page which">
            <div class="from"><span class="sign wait">{icon("alert", 21)}</span><b>Claude Code in sailboat</b><span class="wait">Has a question</span></div>
            <p>Which colour should the sail be?</p><div class="pair"><button type="button" data-pick>Blue</button><button type="button" data-pick>Green</button></div>
          </div>
          <div class="page ask">
            <div class="from"><span class="sign wait">{icon("alert", 21)}</span><b>Claude Code in shop-api</b><span class="wait">Run this command?</span></div>
            <code>npm run deploy:staging</code><div class="pair"><button type="button" data-answer="deny">Deny</button><button type="button" data-answer="allow" class="yes">Allow</button></div>
          </div>
          <div class="page done">
            <div class="from"><span class="sign good">{icon("check", 25)}</span><b>Claude Code in shop-api</b><span class="good">Done</span></div>
            <p>All 48 tests pass and it is live on staging. The retry now backs off, so a slow server is not asked again at once.</p>
          </div>
        </section>
        <section class="card" data-card="focus" aria-label="Focus timer"><span class="mode">Focus</span><time class="clock">25:00</time>{do("run", "Start", icon("play", 24) + icon("pause", 24), "two")}{do("skip", "Skip to the rest", icon("next", 24))}{do("stop", "Stop", icon("stop", 22))}</section>
        <section class="card" data-card="todo" aria-label="To-do"><div class="todo-head">Today<span></span></div><ul>{tasks}</ul></section>
        <div class="card" data-card="news" data-wide="360"><span class="sign"></span><span class="say"><b></b><small></small></span><span class="more"></span></div>
      </div></div>
    </div>
  </header>
  <p class="sr" role="status" id="said"></p>
  <template id="signs">{SIGNS}</template>
'''

FOOTER = f'''  <footer class="foot">
    <div class="cols">
      <div><h2>Tidelet {VERSION}</h2><p class="fine">A small island for Windows, Mac and Linux.<br>Free to use, with no account.</p></div>
      <nav aria-label="Pages"><h2>Pages</h2><ul><li><a href="/features/">Features</a></li><li><a href="/ai/">AI</a></li><li><a href="/themes/">Themes</a></li><li><a href="/guide/">Guide</a></li><li><a href="/download/">Download</a></li></ul></nav>
      <nav aria-label="About Tidelet"><h2>About</h2><ul><li><a href="/changelog/">Changelog</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="{REPO}">Releases on GitHub</a></li><li><a href="{REPO}/issues">Report a problem</a></li></ul></nav>
      <nav class="wide" aria-label="Install"><h2>Install</h2><ul><li><a href="/download/#windows">Windows<small>10 or 11, 64-bit</small></a></li><li><a href="/download/#mac">macOS<small>13 or later, Apple silicon and Intel</small></a></li><li><a href="/download/#linux">Linux<small>deb, rpm and tar.gz</small></a></li></ul></nav>
    </div>
    <p class="legal fine">Tidelet is made by Sayan Ghosh. Anthropic, OpenAI, GitHub, Microsoft and Apple have no part in it. Claude Code, Codex, GitHub, Windows and macOS are names of their owners. The songs, sessions and messages on this site are examples.</p>
  </footer>
'''


def modules(*names):
    """The scripts that these ones need, themselves included, in the order they are met."""
    met = []
    for name in names:
        if name not in met:
            met.append(name)
            met += [n for n in modules(*re.findall(r'^import .* from "\./([\w-]+\.js)";$', (ROOT / "src" / name).read_text(), re.M)) if n not in met]
    return list(dict.fromkeys(met))


def page(path, name, time, title, text, body, index=True):
    url = SITE + path.replace("index.html", "")
    # wasm-unsafe-eval lets the page compile the island, and nothing else.
    policy = ("default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self' data:; "
              "connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'")
    home = path == "index.html"
    ink = "light" if 0.4 < time < 0.9 else "dark"
    extra = f'''
  <script type="application/ld+json">{{"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Tidelet", "url": "{SITE}", "description": "{text}", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Windows 10, macOS 13, Linux", "softwareVersion": "{VERSION}", "offers": {{"@type": "Offer", "price": "0", "priceCurrency": "USD"}}, "downloadUrl": "{SITE}download/", "image": "{SITE}assets/share.png"}}</script>''' if home else ""
    # A browser finds a script only once it has read the one before. Here are all at once.
    own = [script for mark, script in (('class="hero"', "story.js"), ('class="desk"', "real.js"), ('class="dials"', "studio.js")) if mark in body]
    scripts = "".join(f'\n  <link rel="modulepreload" href="/src/{n}">' for n in modules("main.js", *own)[1:])
    robots = "" if index else '\n  <meta name="robots" content="noindex">'
    to = ROOT / path
    to.parent.mkdir(exist_ok=True)
    to.write_text(f'''<!doctype html>
<html lang="en" data-ink="{ink}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="{policy}">
  <title>{title}</title>
  <meta name="description" content="{text}">{robots}
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Tidelet">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{text}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{SITE}assets/share.png">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="520">
  <meta property="og:image:alt" content="Tidelet: a small dark island with music and a question from Claude Code">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="{"#02051a" if ink == "light" else "#58b0ff"}">
  <link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/icon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icon-180.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/island.css">
  <link rel="stylesheet" href="/phone.css">
  <script src="/src/early.js"></script>
  <script type="module" src="/src/main.js"></script>{scripts}{extra}
</head>
<body data-name="{name}" data-time="{time}">
  <a class="skip" href="#main">Skip to the content</a>
  <div id="sky" aria-hidden="true"><canvas></canvas></div>
{ISLE}  <main id="main" tabindex="-1">
{body}
  </main>
{FOOTER}</body>
</html>
''')


def play(n, text, says, cls="button quiet small", more=""):
    return f'<button type="button" class="{cls}" data-play="{n}" data-says="{says}"{more} disabled>{text}</button>'


def shows(what, text, cls="button"):
    return f'<button class="{cls}" type="button" data-show="{what}">{text}</button>'


def send(cls="button"):
    """Tidelet is not for phones, so a phone hands the address on to a computer."""
    return f'<button class="{cls} on-hand" type="button" data-send>{icon("send", 20)}Send it to my computer</button>'


def jump(*places):
    """A way around a long page, for phones."""
    return '<nav class="jump" aria-label="On this page"><ul>' + "".join(f'<li><a href="#{to}">{name}</a></li>' for to, name in places) + "</ul></nav>"


def command(text, wide=False):
    return f'<div class="command"><code>{text}</code><button type="button" class="button" data-copy>Copy</button></div>'


PLACES = [(14, "Top left", "tl"), (10, "Top", "t"), (16, "Top right", "tr"), (13, "Left", "l"), (11, "Right", "r"),
          (17, "Bottom left", "bl"), (12, "Bottom", "b"), (15, "Bottom right", "br")]
places = "".join(play(n, f'<span class="sr">{name}</span>', f"The island goes to: {name}.", c, f' title="{name}"') for n, name, c in PLACES)
spots = "".join(f'<i class="{c}"></i>' for _, _, c in PLACES)


def key(name, text, way):
    """A button of the dock under the real island."""
    return f'<button type="button" {way} disabled>{icon(name, 24)}<span>{text}</span></button>'


makes = "".join(key(i, t, f'data-make="{w}"' + more) for w, i, t, more in [("tests", "check", "Tests pass", ""), ("ask", "prompt", "Claude asks", ""), ("call", "mic", "A call", ' aria-pressed="false"')])
opens = "".join(key(i, t, f'data-play="{n}" data-says="The island shows: {t}."') for n, i, t in [(40, "note", "Music"), (41, "gauge", "AI tools"), (42, "timer", "Focus"), (43, "list", "To-do"), (44, "shelf", "Shelf")])
TRIES = [("point", "Point at the island"), ("side", "Drag it to a side"), ("answer", "Answer when Claude asks"), ("alt", "Drop it anywhere, with Alt")]
tries = "".join(f'<li data-try="{w}">{icon("check", 18)}<span class="sr"></span>{t}</li>' for w, t in TRIES)
CHIPS = [("call", "mic", "A call"), ("meeting", "calendar", "A meeting"), ("timer", "timer", "A timer"), ("pull", "branch", "A pull request"), ("script", "send", "A script"), ("run", "prompt", "Run the tests")]
chips = "".join(f'<button type="button" data-show="{w}">{icon(i, 44)}<span>{t}</span></button>' for w, i, t in CHIPS)
swatches = "".join(f'<button type="button" data-wear="{n.lower()}" data-play="{20 + i}" data-look="{n.lower()}" aria-pressed="false"><i></i><span>{n}</span></button>' for i, n in enumerate(LOOKS))
FOUR = [("courier", "", "Courier", "Loud yellow, with all four corners cut."), ("fox", "", "Fox Mask", "Red ink, and only two corners cut."),
        ("wanderer", "", "Wanderer", "Deep green, and a light about to go off."), ("christmas", "snow", "Christmas", "Three trees in the snow, under a string of lights.")]
four = "".join(f'''
        <button type="button" data-wear="{look}" data-sky="{sky}" data-look="{look}" data-weather="{sky}" aria-pressed="false"><span class="lift"><span class="outline"><span class="pane"><span class="scenery">{"" if sky else f'<img src="/assets/looks/{look}.webp" alt="" width="1380" height="750" loading="lazy" decoding="async">'}<i class="ground"></i><i class="weather">{FLIES}</i></span><span class="playing" aria-hidden="true">{sleeve("sun", "four-" + look, ' class="sleeve-art"')}<span><b>Low Sun</b><small>Harbour Lights</small></span><i class="at"></i><span class="keyrow">{icon("next")}{icon("pause")}{icon("next")}</span></span></span></span></span><span class="called"><b>{name}</b><span>{text}</span></span></button>''' for look, sky, name, text in FOUR)


def four_looks(more=""):
    return f'''<section class="four"{more}>
      <header><p class="since">New on this site</p><h2>Four with a character.</h2><p>Each has a picture or scenery of its own, and its own outline and corners. Pick one, and the island of this page puts it on.</p></header>
      <div class="shelf" role="group" aria-label="Looks with a character">{four}
      </div>
      <p class="fine">Drawn for the island on this site. The app comes with eleven looks of its own.</p>
    </section>'''


page("index.html", "Tidelet", 0, "Tidelet: a small island for Windows, Mac and Linux", "A small island that floats on your desktop with your music, your AI tools, your calls and your day. Put it anywhere. Free for Windows, macOS and Linux.", f'''    <div class="shutters" aria-hidden="true"><i></i><i></i></div>
    <section class="hero" data-time="0">
      <h1><span class="name"><span>T</span>idelet</span> <span class="what">A small island for Windows, Mac and&nbsp;Linux</span></h1>
      <div class="start">
        <p>Your music, your AI tools, your calls and your day, on one small bar that floats above it all, wherever you put it. The menu of this page moves like the real one. Try it.</p>
        <div class="row">{send()}<a class="button on-desk" href="/download/">Download Tidelet</a><a class="button quiet" href="/features/">See what it does</a><a class="badge" href="{REPO}/releases"><img src="/assets/icon.svg" alt="" width="34" height="34"><span><small>Version {VERSION}</small><b>Free, 2 to 6 MB</b></span></a></div>
      </div>
    </section>

    <section class="scene" id="music" data-time="0.2" data-scene="music"><div class="stage">
      <p class="sung" aria-hidden="true"><span>Low </span><span>Sun </span></p>
      <h2>Sing along with it.</h2>
      <div class="tell">
        <p>Whatever plays, in any app or browser, shows up by itself. Skip, seek and change the volume from the island. Turn the lyrics on, and click a line to jump there.</p>
        <div class="row"><button class="button" type="button" id="hear">Play this one</button><button class="button quiet" type="button" id="all-words">Show all lyrics</button></div>
      </div>
    </div></section>

    <section class="scene" id="ai" data-time="0.23" data-scene="ai"><div class="stage">
      <pre class="terminal" id="term" tabindex="0" aria-label="A Claude Code session, as an example"><b>&gt; Back off when a retry fails, then deploy to staging</b>
• Changed 2 files
✓ 48 tests pass
• Wants to run: npm run deploy:staging</pre>
      <h2>Nothing runs without your click.</h2>
      <div class="tell">
        <p>When Claude Code wants to run a command, the island shows you all of it. Allow it or deny it from wherever you are.<span class="wide"> If you do not answer, it asks in its own window as always. When it is done, its last reply is there to read.</span></p>
        <p><a href="/ai/">For Claude Code, Codex, Antigravity, Copilot and Cursor</a></p>
      </div>
    </div></section>

    <section class="scene" id="alerts" data-time="0.26" data-scene=""><div class="stage">
      <div class="chips">{chips}</div>
      <h2>A word, then quiet again.</h2>
      <div class="tell">
        <p>Your microphone is in use. A meeting is near. The tests have passed. The island says so for a few seconds, and is a narrow bar again. Press one to see it.</p>
        <p class="wide">Your own scripts can use it too, with one line: <code>tidelet push "Backup done"</code></p>
      </div>
    </div></section>

    <section class="scene" id="pull" data-time="0.29" data-scene="focus"><div class="stage">
      <svg class="line" aria-hidden="true"><path/></svg>
      <h2>Tug it. It tugs back.</h2>
      <div class="tell"><p>Drag this island sideways: it stretches like taffy, lets go, and brings the next card along. <span class="wide">A push upwards shuts it. </span>The waterline feels every tug, and you can pluck it yourself.</p></div>
    </div></section>

    <section class="scene" id="look" data-time="0.5" data-scene="music" data-small="focus"><div class="stage">
      <div class="swatches" role="group" aria-label="Looks">{swatches}</div>
      <h2>Dress it for the evening.</h2>
      <div class="tell">
        <p>Eleven looks to start from, and then your own colours, corners, size and weather. Let it float, or set it flush against the edge.<span class="wide"> This site remembers your choice.</span></p>
        <p>The accent can follow <a href="/themes/">the cover of what plays</a>.</p>
        <div class="row"><button class="button" type="button" data-flush-it aria-pressed="false">Set it flush</button><a class="button quiet" href="/themes/">Open the studio</a></div>
      </div>
    </div></section>

    {four_looks(' id="character" data-time="0.62"')}

    <section class="real" id="real" data-time="0.68">
      <header><h2>This one is the app.</h2><p>No picture and no copy: Tidelet itself, compiled for this page. Only the desktop around it is made up, so nothing here can break. Press what you like.</p></header>
      <div class="desk">
        <canvas id="sea" aria-hidden="true"></canvas>
        <div id="stage">
          <div class="spots" aria-hidden="true">{spots}</div>
          <div class="win shell-api"><div class="win-bar">{icon("prompt", 16)}<span>shop-api</span></div><div class="log" role="log" tabindex="0" aria-label="A terminal with Claude Code at work, as an example"><p class="you">Back off when a retry fails, then deploy to staging</p><p class="does">Read src/retry.js</p><p class="does">Changed 2 files</p></div></div>
          <div class="win note"><div class="win-bar"><span>Try it on the island</span></div><ul>{tries}</ul><p class="then">That is all of it. <a href="/download/">Get the real one</a></p></div>
          <div class="win call" hidden><div class="win-bar">{icon("mic", 16)}<span>Morning call</span></div><div class="who"><span><b>M</b>Mira</span><span><b>J</b>Jonas</span><span><b>Y</b>You</span></div><button type="button" data-make="call" disabled>Leave</button></div>
          <canvas data-island hidden></canvas>
          <div data-grip tabindex="0" role="application" aria-label="Tidelet, the app. Enter opens it, and the arrow keys go around in it." hidden></div>
          <div id="settings" role="dialog" aria-label="Tidelet Settings" hidden><div data-bar><span>Tidelet Settings</span><button type="button" data-close>Close</button></div><canvas tabindex="0"></canvas></div>
          <p class="waits">The app is on its way</p>
        </div>
        <div class="dock">
          <div role="group" aria-labelledby="dock-a"><h3 id="dock-a">Make something happen</h3><div class="tools">{makes}</div></div>
          <div role="group" aria-labelledby="dock-b"><h3 id="dock-b">Open a card</h3><div class="tools">{opens}</div></div>
          <div role="group" aria-labelledby="dock-c"><h3 id="dock-c">Send it somewhere</h3><div class="map">{places}<i class="pin" aria-hidden="true"></i></div></div>
          <div class="wide" role="group" aria-labelledby="dock-d"><h3 id="dock-d">Make it yours</h3><div class="tools">{key("cards", "Settings", 'data-play="4" data-says="The settings of the island open."')}</div></div>
        </div>
      </div>
    </section>

    <section class="scene night" id="light" data-time="0.75" data-scene=""><canvas id="stars" aria-hidden="true"></canvas><div class="stage">
      <h2>Thirty lights in a very big sky.</h2>
      <div class="tell">
        <p>This sky is the memory of an 8 GB computer, with a star for every megabyte. Tidelet on a Mac takes 19 to 35 of them, the bright ones. On Linux it is 6 to 15, so half go dark again.</p>
        <p>There is no browser hidden in it, only Rust. While nothing happens it takes 0.0 % of the processor, and the download is 2 to 6 MB.</p>
        <p>It has no account and no tracking. <a href="/privacy/">Read what goes online</a>, and when.</p>
      </div>
    </div></section>

    <section class="news" id="new" data-time="1"><h2>New in {VERSION}</h2><div>
      <ul><li>On a MacBook it lives in the notch, and comes out on both sides when something goes on.</li><li>Antigravity, Copilot and Cursor join Claude Code and Codex, and your computer stays awake while they work.</li><li>A new look in black glass, with water that rises while your AI tools are busy.</li></ul>
      <a class="button quiet" href="/changelog/">See all of it</a>
    </div></section>

    <section class="last" id="install" data-time="1"><h2>Set it afloat.</h2><div class="start">
      <p>It takes less time to install than to read this page. Drag it to where you like it, and it remembers that place on each of your screens.</p>
      <div class="row">{send()}<a class="button on-desk" href="/download/">Download Tidelet {VERSION}</a><a class="button quiet" href="/guide/">Read the guide</a></div>
      <p class="fine">Free, for <a href="/download/#windows">Windows 10 and 11</a>, <a href="/download/#mac">macOS 13 or later</a> and <a href="/download/#linux">Linux with X11 or Wayland</a>. The programs are not signed yet, so expect a warning the first time.</p>
    </div></section>''')


# ---------------------------------------------------------------- Features
GROUPS = [
    ("Music", "Whatever plays, in any app or browser. No account needed.", [
        ("note", "The song that plays", "Cover, title and a bar to seek in, with the volume of the computer. It shows up by itself.", "music"),
        ("words", "Lyrics", "Two lines at the bottom, or the whole song. Click a line to jump there. Off until you turn them on.", "lyrics"),
        ("list", "Every player", "With several at once, click the one you want, or choose a favourite in the settings.", "")]),
    ("News", "A few seconds each, then a narrow bar again.", [
        ("mic", "Calls", "While an app uses your microphone, the bar shows it and for how long. A click mutes it, and so does Ctrl+Alt+M.", "call"),
        ("calendar", "Next meeting", "Some minutes before, with a Join button if the invitation has a link. It reads the private address of your calendar.", "meeting"),
        ("branch", "Pull requests", "Yours on GitHub, with their checks. It asks through GitHub's own tool, so it never sees your sign-in.", "pull"),
        ("quiet", "Quiet hours", "Only what cannot wait is told: a question, a meeting, a timer. One line sums up the rest afterwards.", ""),
        ("prompt", "Commands and scripts", "Put <code>tidelet run</code> before a command, and the island says how it went.", "run")]),
    ("Your day", "For what you would otherwise keep in your head.", [
        ("timer", "Focus and timers", "Rounds of work and rest with lengths you choose, timers and a stopwatch. Your music can pause for the breaks.", "focus"),
        ("list", "To-do", "A short list for today. Tasks can come back every day.", "todo"),
        ("shelf", "Shelf", "Drag files onto the island and pick them up later, in any window. It never moves or copies them.", ""),
        ("copy", "Clipboard", "The last 40 texts you copied, in memory only. What a password manager marks as secret is skipped. Off until you turn it on.", "")]),
    ("AI tools", "Which one works, which one waits for you.", [
        ("prompt", "Five of them", "Claude Code, Codex, Antigravity, GitHub Copilot and Cursor on one card, each in a colour of its own.", ""),
        ("gauge", "Limits", "How much of your Claude Code and Codex limits is used, and when they start again.", "usage"),
        ("alert", "Permission", "The whole command, on the island. Nothing is allowed without your click, except what you always allow.", "ask"),
        ("check", "Replies", "When a session is done, its last reply is there to read. A click on a session brings its window to the front.", "done"),
        ("eye", "Keep awake", "Your computer does not fall asleep while one of them works, and may a minute after. Off until you turn it on.", "")]),
    ("Its place", "Where it is out of your way is up to you.", [
        ("move", "Anywhere", "Any edge, any corner, the middle, or with Alt exactly where you let go. It remembers a place for each screen.", ""),
        ("eye", "Out of sight", "It can hide over full screen apps, or always until you call it. News still shows.", ""),
        ("screen", "Out of screenshots", "Leave the island out when you share your screen, on Windows and macOS.", ""),
        ("keys", "By keyboard and by ear", "Every part works from the keyboard and with VoiceOver, Narrator, NVDA and Orca. Everything can be up to 160 % as large.", "")]),
]


def group(name, text, items):
    rows = "".join(f'<li>{icon(i, 34)}<div><h3>{t}</h3><p>{p}</p></div>{shows(s, f"""Show me<span class="sr">: {t}</span>""", "button quiet show") if s else ""}</li>' for i, t, p, s in items)
    return f'<section class="group" id="{name.lower().replace(" ", "-")}"><div><h2>{name}</h2><p>{text}</p></div><ul>{rows}</ul></section>'


def table(head, rows, cls=""):
    cells = "".join(f'<tr><th scope="row">{r[0]}</th>' + "".join(f'<td{f""" data-of="{head[i]}" """.rstrip() if head and len(r) > 2 else ""}>{c}</td>' for i, c in enumerate(r[1:], 1)) + "</tr>" for r in rows)
    top = "<thead><tr>" + "".join(f'<th scope="col">{h or """<span class="sr">What</span>"""}</th>' for h in head) + "</tr></thead>" if head else ""
    return f'<table class="sheet-table{cls}">{top}<tbody>{cells}</tbody></table>'


def compare(name, head, rows, cls=""):
    """A table that a phone shows one column of, whichever is picked."""
    picks = "".join(f'<label><input type="radio" name="{name}"{" checked" if not i else ""}><span>{h}</span></label>' for i, h in enumerate(head[1:]))
    return f'<div class="compare"><fieldset class="modes"><legend class="sr">Show</legend>{picks}</fieldset>{table(head, rows, cls)}</div>'


def inner(title, text, body, more=""):
    return f'''    <div class="inner">
      <header><h1>{title}</h1><p>{text}</p>{more}</header>
      {body}
    </div>'''


page("features/index.html", "Features", 0.25, "Features: music, calls, AI tools and your day | Tidelet", "Everything Tidelet shows on its small island: music and lyrics, calls, meetings, pull requests, focus, files, and what your AI tools are up to.", inner(
    "All of it, on one bar", "Every button here sets off the real thing in miniature, on the island. The names and numbers it shows are made up.",
    "\n      ".join(group(*g) for g in GROUPS) + f'''
      <section id="systems"><h2>One island, three systems</h2>{compare("system", ["", "Windows", "macOS", "Linux"], [
          ("Music, lyrics, timers, to-do, shelf", "Yes", "Yes", "Yes"), ("AI tools, keep awake, quiet hours", "Yes", "Yes", "Yes"), ("Mute a call", "Yes", "Yes", "Yes"),
          ("See-through looks", "Clear, without blur", "With blur", "Clear. X11 needs a compositor"), ("Shortcuts from any app", "Yes", "Yes", "On X11. On Wayland you bind them yourself"),
          ("Out of screenshots", "If you like", "If you like", "Not possible"), ("Around the camera", "No camera notch", "Yes", "No camera notch")])}</section>
      <section>{send()}<a class="button on-desk" href="/download/">Get it for yours</a></section>''',
    jump(*[(g[0].lower().replace(" ", "-"), g[0]) for g in GROUPS], ("systems", "Systems"))))

# ---------------------------------------------------------------- AI
page("ai/index.html", "AI", 0.75, "Claude Code, Codex, Copilot and more on your island | Tidelet", "See which session of Claude Code, Codex, Antigravity, Copilot or Cursor waits for you, and answer permission requests from a small island.", inner(
    "Know who waits", "Claude Code, Codex, Antigravity, GitHub Copilot and Cursor work in windows you cannot see. The island shows which session works, what it is doing, and which one waits for you.",
    f'''<section class="split"><h2>Limits, before you hit them</h2><div><p>For Claude Code and Codex, the card shows how much of the 5-hour and the weekly limit is used, and when each one starts again. Every open session of Claude Code is listed by name: at work, waiting for you, or done. That list needs no connecting.</p><p>Codex can be followed too, by reading the logs it keeps on your computer. Turn it on under <b>AI tools</b>.</p></div></section>
      <section class="split"><h2>The whole command, or none</h2><div><p>When a tool asks for permission, you see all of what it wants to run. Allow it or deny it from wherever you are.</p><p>Nothing is allowed without your click, except what you always allow: one command, to the letter, for one tool in one folder. The settings list all of them, with a way back. If you do not answer in time, it asks in its own window as always. A command that hides characters, or is too long to show in full, is never offered here.</p><p>{shows("ask", "Let it ask you")}</p></div></section>
      <section class="split"><h2>Questions, with buttons</h2><div><p>When Claude Code gives you choices, they are buttons on the island. One click, and it goes on.</p><p>{shows("which", "Ask me something", "button quiet")}</p></div></section>
      <section class="split"><h2>Replies stay with you</h2><div><p>When a session is done, its last reply is there to read. Replies and questions go from the tool to the island on your own computer. They stay in memory and are never saved.</p><p>Click a session, and the window it runs in comes to the front.</p></div></section>
      <section class="split"><h2>Awake while they work</h2><div><p>When a computer falls asleep, the AI tools on it stop. <b>Keep awake</b> prevents that while one of them works, and lets the computer sleep again a minute after the last one is done. The screen goes dark as usual, and it minds the battery.</p><p>It is off until you turn it on. Closing the lid still sends a laptop to sleep.</p></div></section>
      <section class="split" id="connect"><h2>It asks before it connects</h2><div><p>Click <b>Connect</b> on the AI card, or run the command below. It shows what it would add to the settings of that tool, does nothing until you agree, and keeps a copy of the file beside it. The others are called <code>codex</code>, <code>antigravity</code>, <code>copilot</code> and <code>cursor</code>.</p>{command("tidelet connect claude")}<p>This takes all of it out again:</p>{command("tidelet disconnect claude")}</div></section>
      <section id="side-by-side"><h2>Side by side</h2>{compare("tool", ["", "Claude Code", "Codex", "Antigravity", "Copilot", "Cursor"], [("Works, or is done", "Yes", "Yes", "Yes", "Yes", "Yes"), ("Permission on the island", "Yes", "Yes", "If you turn it on", "If you turn it on", "Only to deny, if you turn it on"), ("Questions", "On the island", "In its own window", "In its own window", "In its own window", "In its own window"), ("Always allow", "Yes", "No", "Yes", "Yes", "If it says where the command runs"), ("Last reply", "Yes", "Yes", "No", "No", "Yes"), ("Limits", "Yes", "Yes", "No", "No", "No"), ("Without connecting", "The list of sessions", "Its sessions and limits, from its logs", "Nothing", "Nothing", "Nothing")], " five")}<p class="fine">Cursor is called Grok Build since the end of 2026. <a href="{GUIDE}#ai-tools">The guide</a> says more about each of them.</p></section>
      <section><h2>Any command, two words more</h2><div class="halves"><pre class="terminal still" tabindex="0" aria-label="A test run, as an example"><b>$ tidelet run npm test</b>
142 tests, 0 failed
<i>✓ The island says: npm test passed, 0:04</i></pre><div><p>Put <code>tidelet run</code> before whatever takes a while. Its output and exit code stay as they were, and the island tells you how it ended.</p><p>Or let a script wait for your click. It ends with 0 for yes, 1 for no and 3 for no answer, so it never goes on by itself.</p>{command('tidelet ask "Deploy to production?" &amp;&amp; ./deploy.sh')}<p>{shows("run", "Run the tests")}</p></div></div></section>''',
    f'<div class="row">{shows("usage", "Show the limits")}{shows("ask", "Ask for permission", "button quiet")}{shows("which", "Ask a question", "button quiet")}{shows("done", "Show a reply", "button quiet")}</div>'))

# ---------------------------------------------------------------- Themes
presets = "".join(f'<button type="button" data-wear="{n.lower()}" data-look="{n.lower()}" aria-pressed="false"><span>{n}</span></button>' for n in LOOKS)
page("themes/index.html", "Themes", 0.5, "Themes, colours and weather | Tidelet", "Eleven looks for Tidelet, and a studio to try your own colours, corners and weather on the island of this page.", inner(
    "Dress the island", "Try looks of the app on the island of this page. Your choice is kept while you wander around this site.",
    f'''<section class="studio"><div class="presets" role="group" aria-label="Looks">{presets}</div>
        <form class="dials"><label><span>Body</span><input type="color" name="fill" value="#15161a"></label><label><span>Accent</span><input type="color" name="accent" value="#72dccb"></label>
          <label><span>Corners</span><input type="range" name="corner" min="8" max="42" value="42"><output>42 px</output></label><label><span>Cut the corners</span><input type="checkbox" name="edge"></label>
          <label><span>Weather</span><select name="weather"><option value="">None</option><option value="snow">Snow</option><option value="rain">Rain</option><option value="fireflies">Fireflies</option></select></label>
          <div class="row"><button class="button" type="button" data-flush-it aria-pressed="false">Set it flush</button>{shows("music", "Open a card", "button quiet")}<button class="button quiet" type="button" id="anew">Back to Ink</button></div>
          <p class="fine">Weather shows behind an open card. The app has more: Graphite, the black glass it comes in, the outline, the size of everything, and how solid it is.</p></form></section>
      {four_looks()}
      <section class="camera"><div><h2>Around the camera</h2><p>On a Mac with a notch, Tidelet is one with the camera: black, and out of sight until something goes on. Then it comes out on both sides, and cards open below it. If you would rather have all of it below, that is one switch.</p>
        <fieldset class="modes"><legend class="sr">What the picture shows</legend><label><input type="radio" name="camera" id="cam-rest" checked><span>With music</span></label><label><input type="radio" name="camera" id="cam-open"><span>Open</span></label><label><input type="radio" name="camera" id="cam-below"><span>Below it</span></label></fieldset></div>
        <div class="mac" aria-hidden="true"><span class="strip"><i></i><i></i><i></i><i></i></span><span class="round"><span class="ends">{sleeve("sun", "cam")}{BARS}</span><span class="opened"><b>Low Sun</b><small>Harbour Lights</small><i class="at"></i></span></span><span class="lens"></span></div></section>
      <section class="notes"><div><h3>Always readable</h3><p>Words turn dark on a light body and light on a dark one. Whatever colour you pick, the app keeps enough contrast to read it.</p></div><div><h3>From the cover</h3><p>The accent can follow the cover of what plays, so each song brings its own colour.</p></div><div><h3>Yours to share</h3><p>A look is a small file with colours and sizes only, so one from a stranger can do no harm.</p>{command("tidelet look > mine.toml")}</div></section>'''))

# ---------------------------------------------------------------- Guide
keys = lambda caps, what: '<li><span class="caps">' + "".join(f"<kbd>{c}</kbd>" for c in caps) + f"</span><span>{what}</span></li>"
lessons = "".join(f'<li><h3><a href="{to}">{name}</a></h3><p>{what}</p></li>' for to, name, what in [
    ("/ai/#connect", "Connect your AI tools", "See who waits, and answer from the island."), ("/download/#windows", "Windows warning", "How to get past the blue window, once."),
    ("/download/#mac", "macOS warning", "The one switch in System Settings that lets it in."), ("/download/#linux", "Install on Linux", "The deb, the rpm, or the tar.gz without root."),
    ("/themes/", "Make it yours", "Colours, corners and weather, to try right here.")])
page("guide/index.html", "Guide", 0, "Guide: hands, keys and questions | Tidelet", "How to use Tidelet: point, swipe, drag and keys, what to do when something is off, and answers to common questions.", inner(
    "Point. Swipe. Put it anywhere.", "You know nearly everything now. For the remainder, read on, and try it out on the island of this page.",
    f'''<section id="hands"><h2>With your hands</h2>{table([], [("Point at it", "Open it. Move away to close it"), ("Swipe or scroll sideways, or click a tab", "Go to another card"), ("Drag it", "Put it somewhere else. It snaps to edges, corners and the middle"),
          ("Hold Alt while you drag", "It stays exactly where you let go"), ("Drag files onto it", "Keep them on the shelf"), ("Click the gear, or right-click", "Settings and the quick menu")], " large")}</section>
      <section id="keyboard"><h2>With the keyboard</h2><ul class="keys-list">{keys(["Ctrl", "Alt", "T"], "Open or close the island, from any app")}{keys(["Ctrl", "Alt", "M"], "Mute or unmute your microphone, in the app")}{keys(["Esc"], "Close it")}</ul><p class="fine"><span class="on-desk">You can try the first and the last right here. </span>Mac keyboards say Control and Option for Ctrl and Alt. In a card, the arrow keys and Tab go around, and Ctrl with left or right goes to the next one. You can pick other keys under Shortcuts.</p></section>
      <section id="tutorials"><h2>Tutorials</h2><ul class="lessons">{lessons}</ul></section>
      <section class="split" id="scripts"><h2>From scripts</h2><div>{command("tidelet run npm test")}{command('tidelet push "Backup done" --detail "4.2 GB" --tone good')}{command("tidelet push Uploading --id up --progress 40")}{command('tidelet ask "Which one?" --option Blue --option Green')}{command("tidelet timer 10m Pasta")}{command("tidelet quiet 45m")}{command("tidelet shelve report.pdf")}<p><code>tidelet help</code> has the whole list. On a Mac, <a href="{GUIDE}#macos">link it once</a> to use it in a terminal.</p></div></section>
      <section id="questions"><h2>Questions</h2><div class="asked">
        <details name="questions"><summary><h3>It is gone. Where is it?</h3></summary><p>Press the shortcut, or open Tidelet once more: the one that runs shows itself. It hides over full screen apps.</p></details>
        <details name="questions"><summary><h3>Why does my system warn me?</h3></summary><p>The programs are not signed by Microsoft or Apple, which costs money every year. The <a href="/download/">download page</a> says what to click.</p></details>
        <details name="questions"><summary><h3>A shortcut does nothing</h3></summary><p>Another app may have it. Shortcuts in the settings says so, and lets you pick other keys. On Linux with Wayland, bind <code>tidelet open</code> to a key in the settings of your desktop.</p></details>
        <details name="questions"><summary><h3>Music does not show up on Linux</h3></summary><p>The player needs to support MPRIS, as nearly all do. In a container such as Flatpak it may need permission.</p></details>
        <details name="questions"><summary><h3>A question of an AI tool does not show up</h3></summary><p>Only sessions that start after connecting can be answered from the island. In Codex, also type <code>/hooks</code> once and trust Tidelet.</p></details>
        <details name="questions"><summary><h3>How do I update it?</h3></summary><p>Install the newer version over the old one. Your settings stay. It can tell you once a day when there is one, and never installs anything by itself.</p></details>
      </div></section>
      <section><div class="row"><a class="button" href="{GUIDE}">Read the whole guide</a><a class="button quiet" href="{REPO}/issues">Report a problem</a></div></section>''',
    jump(("questions", "Questions"), ("hands", "Hands"), ("keyboard", "Keys"), ("scripts", "Scripts"), ("tutorials", "Tutorials"))))

# ---------------------------------------------------------------- Download
get = lambda file, text, says: f'<a class="button" href="{FILES}{file}" data-download="{says}">{text}</a>'
facts = lambda rows: "<dl>" + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in rows) + "</dl>"
steps = lambda which, rows: f'<ol class="steps" data-for="{which}">' + "".join(f"<li><h3>{a}</h3><p>{b}</p></li>" for a, b in rows) + "</ol>"
page("download/index.html", "Download", 1, f"Download Tidelet {VERSION} for Windows, Mac and Linux", "Download Tidelet for Windows 10 and 11, macOS 13 or later and Linux. Free, 2 to 6 MB, with no account, and with everything you should know first.", f'''    <div class="inner">
      <header class="get"><div class="title"><h1>Download Tidelet</h1><p>A small island that floats on your desktop, on Windows, Mac and Linux. You will find its size, its needs and its quirks on this page.</p><div class="on-hand hand-over"><p>It runs on a computer. Send yourself this page, and open it there.</p>{send()}</div></div>
        <div class="file"><fieldset class="pick"><legend class="sr">Your system</legend><label id="windows"><input type="radio" name="os" id="os-windows"><span>Windows</span></label><label id="mac"><input type="radio" name="os" id="os-mac" checked><span>macOS</span></label><label id="linux"><input type="radio" name="os" id="os-linux"><span>Linux</span></label></fieldset>
          <div data-for="windows">{facts([("Version", f"{VERSION}, {DATE}"), ("File", "Tidelet-setup.exe, 2.4 MB"), ("Runs on", "Windows 10 or 11, 64-bit"), ("Rights", "No administrator needed"), ("Price", "Free")])}{get("Tidelet-setup.exe", "Download for Windows", "Next: open the file")}<a class="button quiet" href="{FILES}Tidelet-windows.zip">Zip without an installer</a><p>Windows may say that it protected your PC, because the program is not signed. Click <b>More info</b>, then <b>Run anyway</b>.</p></div>
          <div data-for="mac">{facts([("Version", f"{VERSION}, {DATE}"), ("File", "Tidelet.dmg, 6.1 MB"), ("Runs on", "macOS 13 or later, Apple silicon or Intel"), ("Memory", "19 to 35 MB, and 4 MB for the helper that hears what plays"), ("Price", "Free")])}{get("Tidelet.dmg", "Download for Mac", "Next: drag it onto Applications")}<p>The first time, macOS will refuse, as Apple has not seen this app. Open <b>System Settings</b>, <b>Privacy &amp; Security</b>, and click <b>Open Anyway</b>.</p></div>
          <div data-for="linux">{facts([("Version", f"{VERSION}, {DATE}"), ("File", "tidelet-amd64.deb, 2.9 MB"), ("Runs on", "glibc 2.31 or later, X11 and Wayland"), ("Memory", "6 to 15 MB"), ("Price", "Free")])}{get("tidelet-amd64.deb", "Download the deb", "Next: install it with apt")}<a class="button quiet" href="{FILES}tidelet-x86_64.rpm">Download the rpm</a><p>For all others there is a <a href="{FILES}tidelet-linux-x86_64.tar.gz">tar.gz</a> that needs no root. On ARM: <a href="{FILES}tidelet-arm64.deb">deb</a>, <a href="{FILES}tidelet-aarch64.rpm">rpm</a>, <a href="{FILES}tidelet-linux-aarch64.tar.gz">tar.gz</a>.</p></div>
        </div></header>
      <section><h2>Good to know first</h2><div class="notes"><div><h3>It is new</h3><p>The first version came out in December 2026. Tidelet was tried on a Mac, on virtual Linux desktops, and on Windows under Wine and on GitHub's machines, but not yet on many real ones. <a href="{REPO}/issues">Tell me</a> if something is off.</p></div><div><h3>It asks first</h3><p>It changes nothing in the settings of your AI tools until you click Connect and have seen what it would add. <a href="/ai/">How it connects</a></p></div><div><h3>It keeps to itself</h3><p>There is no account. Lyrics, calendar, pull requests and the update check use the network, and each is off until you turn it on. <a href="/privacy/">What goes online</a></p></div></div></section>
      <section><h2>Then, three steps</h2>
        {steps("windows", [("Open it", "Open Tidelet-setup.exe. It installs for you alone and needs no administrator."), ("Let it run", "If Windows says it protected your PC, click <b>More info</b>, then <b>Run anyway</b>."), ("Place it", "Point at the island to open it, and drag it to where you like it.")])}
        {steps("mac", [("Drag it", "Open Tidelet.dmg, drag Tidelet onto Applications, and open it there."), ("Let it run", "Open <b>System Settings</b>, <b>Privacy &amp; Security</b>, scroll down and click <b>Open Anyway</b>."), ("Place it", "Point at the island to open it, and drag it to where you like it.")])}
        {steps("linux", [("Install it", "Use the commands below, or open the file with the software app of your system."), ("Start it", "Find Tidelet among your apps, and open it."), ("Place it", "Point at the island to open it, and drag it to where you like it.")])}
      </section>
      <section class="split" data-for="linux"><h2>From a terminal</h2><div><p>For Debian, Ubuntu and Mint:</p>{command(f"curl -LO {FILES}tidelet-amd64.deb")}{command("sudo apt install ./tidelet-amd64.deb")}<p>For Fedora and openSUSE:</p>{command("sudo dnf install ./tidelet-x86_64.rpm")}</div></section>
      <section><h2>Know what it touches</h2><p class="lead">You can look at all of this before and after you install it.</p><ul class="lessons pairs">
        <li><h3>What goes online</h3><p>Lyrics, your calendar, pull requests and the update check, each only once you turn it on. The list says what is asked, and what is sent.</p><p><a href="/privacy/">See the list</a></p></li>
        <li><h3>Its lines in your AI tools</h3><p>A few entries in the settings of each tool you connect, after you have seen them, with a copy of the file beside it. One command takes them out.</p><p><a href="/ai/#connect">See how it connects</a></p></li>
        <li><h3>Where its files are</h3><p>One folder with your settings in plain text, and one that can be thrown away, on each system.</p><p><a href="{GUIDE}#where-its-files-are">See the folders</a></p></li>
        <li><h3>How to be rid of it</h3><p>Uninstall it like any other app. Your settings stay in their folder until you delete them.</p><p><a href="{GUIDE}#update-and-remove">See the steps</a></p></li></ul></section>
      <section class="split" data-for="windows"><h2>When Windows says no</h2><div><p>Expect that once. Microsoft knows programs by a signature that costs money every year, and Tidelet has none. The warning says nothing about what is in the file.</p><p>Click <b>More info</b>, and a second button appears: <b>Run anyway</b>. In doubt, compare the checksum below before you do.</p></div></section>
      <section class="split" data-for="mac"><h2>When macOS says no</h2><div><p>Expect that once. Apple only vouches for apps whose makers pay a yearly fee, and this one is made without it. The message says nothing about what is in the file.</p><p>In <b>System Settings</b>, go to <b>Privacy &amp; Security</b> and scroll down to <b>Open Anyway</b>. In doubt, compare the checksum below before you do.</p></div></section>
      <section class="split" data-for="linux"><h2>What Linux keeps for itself</h2><div><p>On Wayland no app may take a shortcut from all the others, so bind <code>tidelet open</code> to a key in the settings of your desktop. On X11 the see-through looks need a compositor.</p><p>The island cannot be left out of screenshots there.</p></div></section>
      <section class="split"><h2>Check your download</h2><div><p>Each release has a file <a href="{FILES}SHA256SUMS">SHA256SUMS</a>. With it beside your download:</p>{command("shasum -a 256 --ignore-missing -c SHA256SUMS")}<p>On Windows, compare it with what this says:</p>{command("certutil -hashfile Tidelet-setup.exe SHA256")}</div></section>
    </div>''')

# ---------------------------------------------------------------- Changelog
page("changelog/index.html", "Changelog", 0.5, "Changelog: what is new in Tidelet", "What changed in each version of Tidelet, newest first, with what is good to know before you install it.", inner(
    "What is new, and when", "Newest first. The files are on GitHub, with their checksums.",
    f'''<section class="release" id="v{VERSION}"><div><h2>{VERSION}</h2><p>{DATE}<br><a href="{REPO}/releases/tag/v{VERSION}">On GitHub</a></p></div><div class="prose"><h3>New</h3><p>All your AI tools, a home in the notch, and a new look.</p>
        <ul><li><b>At home in the notch.</b> On a MacBook the island is one with the camera: black, and out of sight until something goes on. Then it says what, on both sides. News and questions unfold below.</li>
        <li><b>A new look.</b> Black glass, with what belongs together on a pane of its own. On a Mac what is behind it shines through, blurred. If you never chose a theme you get it by itself; the one from before is called Ink.</li>
        <li><b>New settings</b>, larger and in the same glass, with a Home page that shows the island as it is right now.</li>
        <li><b>Antigravity, GitHub Copilot and Cursor.</b> See their sessions. If you want, approve what Antigravity and Copilot do from the island, and stop what Cursor is about to do.</li>
        <li><b>Answer Codex.</b> Its permission requests wait for your click like those of Claude Code.</li>
        <li><b>Keep awake.</b> Your computer does not fall asleep while an AI tool works, and may sleep a minute after it is done. It is off until you turn it on.</li>
        <li><b>Always allow.</b> Keeps one command, to the letter, for one tool in one folder.</li>
        <li><b>Go to a session.</b> A click on it brings the window it runs in to the front. The card says which command it runs, or which file it is at.</li>
        <li><b>The tide.</b> Water rises in the resting island while AI tools work, turns amber when one needs you, and ebbs away when all are done.</li>
        <li><b>A colour for each AI tool</b>, or colours of your choice, or none.</li>
        <li><b>Quiet hours.</b> By the clock, while you focus, or for an hour. Only what cannot wait is told, and one line sums up the rest.</li>
        <li><b>Sounds</b>, off until you turn them on, and silent while it is quiet or in a call.</li></ul>
        <h3>Changed</h3><ul><li>The accent no longer follows the album cover by itself. Turn that on under Look.</li>
        <li>The settings open on the screen the island is on, and in front of other windows.</li>
        <li>The switch that keeps the last reply off the card now holds for Codex too.</li></ul>
        <h3>Install</h3>{table(["System", "Download", "Then"], [("Windows 10 or 11", f'<a href="{FILES}Tidelet-setup.exe"><code>Tidelet-setup.exe</code></a>', "Open it. It needs no administrator."), ("macOS 13 or later", f'<a href="{FILES}Tidelet.dmg"><code>Tidelet.dmg</code></a>', "Open it, drag Tidelet onto Applications, and open it there."), ("Debian, Ubuntu, Mint", f'<a href="{FILES}tidelet-amd64.deb"><code>tidelet-amd64.deb</code></a>', "Install it with apt."), ("Fedora, openSUSE", f'<a href="{FILES}tidelet-x86_64.rpm"><code>tidelet-x86_64.rpm</code></a>', "Install it with dnf."), ("Any other Linux", f'<a href="{FILES}tidelet-linux-x86_64.tar.gz"><code>tidelet-linux-x86_64.tar.gz</code></a>', "Unpack it and run <code>install.sh</code>. It needs no root.")])}
        <h3>Good to know</h3><ul><li>The programs are not signed by Apple or Microsoft, so both warn the first time. The <a href="/download/">download page</a> says what to click.</li><li>macOS was tried on a Mac, Linux on virtual desktops with X11 and Wayland, and Windows under Wine and on GitHub's own Windows machines, but not yet on many real ones.</li></ul></div></section>
      <section class="release" id="v1.1.0"><div><h2>1.1.0</h2><p>25 December 2026<br><a href="{REPO}/releases/tag/v1.1.0">On GitHub</a></p></div><div class="prose"><h3>New</h3><p>What using it with the real Claude Code, on real computers, taught.</p>
        <ul><li><b>All your sessions.</b> The AI card lists every open session of Claude Code by its name, also those from before Tidelet started, and without connecting anything. <code>tidelet sessions</code> prints the list.</li>
        <li><b>The right card first.</b> With no music, but an AI tool at work, the island opens on the AI card.</li>
        <li><b>Lighter.</b> A session at work costs less than half as much processor time to show, and following Codex costs none while nothing happens.</li>
        <li><b>Your own folder.</b> Works with Claude Code when its settings are in a folder of your choice.</li></ul>
        <h3>Better</h3><ul><li>A session that you interrupt with Escape no longer looks as if it waited for you. One whose terminal was closed leaves at once, along with its questions.</li>
        <li>A Codex session that was ended by force no longer looks busy for hours.</li>
        <li>The meeting card no longer calls you free while your calendar is still being read, or did not answer. Large calendars get the time they need.</li>
        <li>On Windows, a text you copy is no longer missed when the app you copied it from is slow to let go of it.</li>
        <li>On Windows, dragging files onto the island shows the right pointer in every app. Only files can be dropped, and it says so while you carry something else.</li>
        <li>On Windows, updating while Tidelet runs, and removing it, no longer leave an old file behind when the computer is slow.</li>
        <li>On Linux, VLC shows up once and not twice, and older versions of Spotify have their covers and can be wound.</li></ul></div></section>
      <section class="release" id="v1.0.0"><div><h2>1.0.0</h2><p>25 December 2026<br><a href="{REPO}/releases/tag/v1.0.0">On GitHub</a></p></div><div class="prose"><h3>New</h3><p>The first version.</p>
        <ul><li><b>Put it anywhere.</b> Drag it to any edge or corner, or hold Alt and leave it anywhere at all. It remembers its place on each screen, and stands upright on a side edge.</li>
        <li><b>Music</b> from any app or browser, with controls, volume, seeking and, if you want them, lyrics.</li>
        <li><b>AI tools.</b> See what Claude Code and Codex are up to and how much of your limits is used. Answer questions and permission requests from the island.</li>
        <li><b>Calls.</b> Shows that your microphone is in use and for how long, and mutes it.</li>
        <li><b>Your day.</b> Focus rounds, timers, to-dos, a note, your next meeting with a Join button, and pull requests.</li>
        <li><b>At hand.</b> A shelf for files you drag in and out, and what you copied last.</li>
        <li><b>For scripts.</b> <code>tidelet run</code>, <code>tidelet push</code> and <code>tidelet ask</code>.</li>
        <li><b>Your look.</b> Eleven themes, your own colours, corners, size and weather.</li>
        <li><b>For everyone.</b> Works with screen readers and the keyboard alone, and follows the contrast and reduced motion of your system.</li></ul></div></section>''',
    jump(*[("v" + v, v) for v in (VERSION, "1.1.0", "1.0.0")])))

# ---------------------------------------------------------------- Privacy
page("privacy/index.html", "Privacy", 0.75, "Privacy: Tidelet", "What the Tidelet app and this website do with your information, which is next to nothing.", inner(
    "It stays with you", "Tidelet has no accounts, no ads and no tracking. The app never sends anything about you to its maker.",
    f'''<section class="split"><h2>The app</h2><div class="prose"><p>What it shows stays on your computer. Copied texts, replies of AI tools, their questions and what they run are kept in memory and never saved. Your settings, to-do list, note, the list of files on the shelf and the commands you always allow are saved in your own user folder, and you can delete them at any time. To name your open sessions of Claude Code, it reads the list that Claude Code keeps on your computer, and you can turn that off. The <a href="{GUIDE}#where-its-files-are">guide says where they are</a>.</p><p>It asks your system whether an app uses the microphone. It never listens itself.</p></div></section>
      <section><h2>When it uses the network</h2>{table(["What", "Asks", "Sends"], [("Lyrics", "lrclib.net", "Title, artist, album and length of the song"), ("Next meeting", "The calendar address you gave", "Nothing else"), ("Pull requests", "GitHub, through your own <code>gh</code> tool", "What that tool sends"), ("Update check", "GitHub, once a day", "The version of Tidelet")])}<p class="fine">Each of these is off until you turn it on. The cover of a song may be loaded from the address that the player gives. As with any connection, those who are asked see your IP address.</p></section>
      <section class="split"><h2>This website</h2><div class="prose"><p>It sets no cookies, counts no visits and loads nothing from anyone else. The island on the first page runs in your browser and sends nothing. The look you pick for the island of this site is kept in your browser, and nowhere else.</p><p>Cloudflare hosts this site and GitHub the downloads, and both see your IP address, as any host does. See the <a href="https://www.cloudflare.com/privacypolicy/">policy of Cloudflare</a> and that <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">of GitHub</a>.</p></div></section>
      <section class="split"><h2>Questions</h2><div class="prose"><p>Please <a href="{REPO}/issues">open an issue</a>. It is public, so leave out what is private.</p><p>Last changed on {DATE}.</p></div></section>'''))

page("404.html", "Nothing here", 0.75, "Nothing here: Tidelet", "There is no page at this address, only water. The island is on the first page.", inner(
    "Only water here", "There is no page at this address.", '<section><a class="button" href="/">Go to the island</a></section>'), index=False)
