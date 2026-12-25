#!/usr/bin/env python3
"""Writes index.html, privacy/ and 404.html from one frame, so they never differ."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://tidelet.pages.dev/"
REPO = "https://github.com/me-sayanghosh/tidelet-releases"
FILES = REPO + "/releases/latest/download/"
GUIDE = REPO + "/blob/main/GUIDE.md"
THEMES = [("Ink", "15161a", "72dccb"), ("Paper", "f8f4ec", "b8472f"), ("Pane", "2b3440", "9cc9ff"), ("Aurora", "0b1424", "7cf2b6"),
          ("Ember", "1d1210", "ff9a5c"), ("Dusk", "3a2652", "ffb7a0"), ("Draft", "173f73", "ffd45e"), ("Phosphor", "07130c", "77f590"),
          ("Moss", "26352b", "d0e06a"), ("Sherbet", "ffe7ea", "c92a63"), ("Contrast", "000000", "ffe14d")]


def page(path, title, text, body, main=False, index=True):
    up = "../" if path.count("/") else ""
    if path == "404.html":
        up = "/"
    url = SITE + path.replace("index.html", "")
    home = "" if main else (up or "./")
    # wasm-unsafe-eval lets the page compile the island, and nothing else.
    policy = ("default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self' data:; "
              "connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'")
    extra = f'''
  <link rel="preload" href="assets/commissioner.woff2" as="font" type="font/woff2" crossorigin>
  <script type="module" src="src/main.js"></script>
  <script type="application/ld+json">{{"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Tidelet", "url": "{SITE}", "description": "{text}", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Windows 10, macOS 13, Linux", "softwareVersion": "1.0.0", "offers": {{"@type": "Offer", "price": "0", "priceCurrency": "USD"}}, "downloadUrl": "{SITE}#install", "image": "{SITE}assets/share.png"}}</script>''' if main else ""
    robots = "" if index else '\n  <meta name="robots" content="noindex">'
    (ROOT / path).write_text(f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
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
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#fbfdfd" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0b1519" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="{up}assets/icon.svg" type="image/svg+xml">
  <link rel="icon" href="{up}assets/icon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="{up}assets/icon-180.png">
  <link rel="manifest" href="{up}site.webmanifest">
  <link rel="stylesheet" href="{up}styles.css">{extra}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
{'  <canvas id="sea" aria-hidden="true"></canvas>' if main else ''}
  <header>
    <a class="brand" href="{home or "#main"}"><img src="{up}assets/icon.svg" alt="" width="30" height="30">Tidelet</a>
    <nav aria-label="Site"><a href="{GUIDE}">Guide</a><a href="{home}#install">Install</a></nav>
  </header>
  <main id="main" tabindex="-1">
{body}
  </main>
  <footer>
    <p>Tidelet is made by Sayan Ghosh and free to use.</p>
    <nav aria-label="More"><a href="{GUIDE}">Guide</a><a href="{REPO}/releases">Releases</a><a href="{REPO}/issues">Report a problem</a><a href="{home}{'' if not main else ''}privacy/">Privacy</a></nav>
  </footer>
{STAGE if main else ''}</body>
</html>
''')


STAGE = '''  <div id="stage">
    <canvas data-island hidden></canvas>
    <div data-grip tabindex="0" role="application" aria-label="Tidelet, the island. Arrow keys go around in it once it is open." hidden></div>
    <div id="settings" role="dialog" aria-label="Tidelet Settings" hidden>
      <div data-bar><span>Tidelet Settings</span><button type="button" data-close>Close</button></div>
      <canvas tabindex="0"></canvas>
    </div>
  </div>
'''


def play(n, text, says, cls="play", more=""):
    return f'<button type="button" class="{cls}" data-play="{n}" data-says="{says}"{more} disabled>{text}</button>'


CARDS = [
    (40, "Music", "Whatever plays, in any app or browser. Skip, seek, change the volume, read along with the lyrics."),
    (41, "Claude Code and Codex", "Every open session of Claude Code by name: which works, which waits for you, and how much of your limits is left."),
    (42, "Focus", "Rounds of work and rest, timers and a stopwatch. Your music can pause for the breaks."),
    (43, "To-do", "A short list for today. Tasks can come back every day."),
    (44, "Shelf", "Drop files here and pick them up later, in any window."),
]
PLACES = [(14, "Top left", "tl"), (10, "Top", "t"), (16, "Top right", "tr"), (13, "Left", "l"), (11, "Right", "r"),
          (17, "Bottom left", "bl"), (12, "Bottom", "b"), (15, "Bottom right", "br")]

cards = "\n".join(f'''        <li><h3>{name}</h3><p>{text}</p>{play(n, "Show it", f"The island shows: {name}.", more=f' aria-label="Show {name} in the island"')}</li>''' for n, name, text in CARDS)
places = "\n".join(f'''          {play(n, f'<span class="sr">{name}</span>', f"The island goes to: {name}.", "place " + c, f' title="{name}"')}''' for n, name, c in PLACES)
themes = "\n".join(f'''        <li>{play(20 + i, f'<svg viewBox="0 0 64 24" aria-hidden="true"><rect x=".75" y=".75" width="62.5" height="22.5" rx="11.25" fill="#{top}" stroke="currentColor" stroke-opacity=".35"/><circle cx="13" cy="12" r="5" fill="#{dot}"/><rect x="24" y="9.500" width="28" height="5" rx="2.5" fill="#{dot}" opacity=".55"/></svg>{name}', f"The island wears {name}.", "theme", f' data-theme aria-pressed="{str(i == 0).lower()}"')}</li>''' for i, (name, top, dot) in enumerate(THEMES))


def code(text):
    return f'<div class="code"><pre><code>{text}</code></pre><button type="button" data-copy>Copy</button></div>'


page("index.html", "Tidelet: a small island for your desktop", "A small island that floats on your desktop with your music, your AI tools, your calls and your day. Put it anywhere. Free for Windows, macOS and Linux.", f'''    <section class="hero" aria-labelledby="name">
      <h1 id="name">Your day, on one small island.</h1>
      <p class="lead">Tidelet floats above your windows and shows what is going on: the song that plays, the call you are in, the AI that waits for an answer. Put it on any edge, in any corner, or in the middle of it all.</p>
      <p class="go"><a class="button" id="get" href="#install">Download Tidelet</a><span>Free, for Windows, macOS and Linux</span></p>
      <div class="try">
        <p>The island on this page is no picture. It is Tidelet itself, so point at it, drag it, or:</p>
        <p>{play(0, "Send it some news", "News arrives on the island.")}{play(1, "Ask it a question", "Claude Code asks for permission on the island.")}{play(2, "Start or end a call", "The microphone on the island goes on or off.")}</p>
      </div>
      <p id="said" class="sr" role="status"></p>
      <noscript><p>To try the island on this page, turn on JavaScript. All else is here without it.</p></noscript>
    </section>

    <section class="where" aria-labelledby="where">
      <div>
        <h2 id="where">Put it where you want</h2>
        <p>Drag it, and it snaps to edges, corners and the middle. Hold Alt and it stays exactly where you let go. On a side edge it stands upright. It remembers a place for each of your screens.</p>
        <p>This little screen is this page. Click a mark, and the island sails there.</p>
      </div>
      <div class="screen">
        <span id="mini" aria-hidden="true"></span>
{places}
      </div>
    </section>

    <section aria-labelledby="what">
      <h2 id="what">Five cards, or more, or fewer</h2>
      <p>At rest it is a narrow bar with only what there is news of. Point at it and it opens. There are cards for your clipboard, next meeting, pull requests, a note and the state of the computer too. You choose which ones you see, and in what order.</p>
      <ul class="cards">
{cards}
      </ul>
    </section>

    <section class="ask" aria-labelledby="ask">
      <h2 id="ask">Nothing is allowed without your click</h2>
      <p>When Claude Code wants to run a command, the island shows you the whole command. Allow it or deny it from wherever you are. If you do not answer, it asks in its own window as always. A command that hides characters, or is too long to show in full, is never offered here.</p>
      <p>{play(1, "Let it ask you", "Claude Code asks for permission on the island.")}</p>
    </section>

    <section aria-labelledby="look">
      <h2 id="look">Make it yours</h2>
      <p>Eleven looks to start from, and then your own colours, corners, size and weather. Try them on.</p>
      <ul class="themes">
{themes}
      </ul>
      <p class="wide">{play(4, "Open its settings", "The settings of the island open.")}</p>
    </section>

    <section aria-labelledby="scripts">
      <h2 id="scripts">Your scripts can talk to it</h2>
      <p>See from any window how a long command went, or have a script wait for your answer.</p>
      {code("""tidelet run npm test
tidelet push "Backup done" --detail "4.2 GB" --tone good
tidelet ask "Deploy to production?" &amp;&amp; ./deploy.sh""")}
    </section>

    <section class="facts" aria-labelledby="light">
      <h2 id="light">Small in every way</h2>
      <dl>
        <div><dt>To download</dt><dd>2 to 6 MB</dd></div>
        <div><dt>Processor at rest</dt><dd>0.0 %</dd></div>
        <div><dt>Memory</dt><dd>15 to 50 MB</dd></div>
        <div><dt>Accounts, ads, tracking</dt><dd>None</dd></div>
      </dl>
      <p>It works with the keyboard alone and is made for screen readers, and follows your system's contrast and reduced motion. Lyrics, calendar, pull requests and the update check use the network, and each of them is off until you turn it on.</p>
      <p class="limits">What it cannot do: read the notifications of other apps, blur what is behind it on Windows, or take keyboard shortcuts by itself on Linux with Wayland. It is also new, so <a href="{REPO}/issues">tell me</a> if something is off.</p>
    </section>

    <section id="install" aria-labelledby="get-it">
      <h2 id="get-it">Install</h2>
      <div class="systems">
        <article id="windows">
          <h3>Windows</h3>
          <p class="need">Windows 10 or 11, 64-bit</p>
          <p><a class="button" href="{FILES}Tidelet-setup.exe">Download the installer</a></p>
          <ol>
            <li>Open the file. It needs no administrator.</li>
            <li>If Windows says it protected your PC, click <b>More info</b>, then <b>Run anyway</b>.</li>
          </ol>
          <p>Or take the <a href="{FILES}Tidelet-windows.zip">zip without an installer</a>.</p>
        </article>
        <article id="mac">
          <h3>macOS</h3>
          <p class="need">macOS 13 or later, Apple silicon and Intel</p>
          <p><a class="button" href="{FILES}Tidelet.dmg">Download the disk image</a></p>
          <ol>
            <li>Drag Tidelet onto Applications, and open it there.</li>
            <li>macOS stops it the first time. Open <b>System Settings</b>, <b>Privacy &amp; Security</b>, and click <b>Open Anyway</b>.</li>
          </ol>
        </article>
        <article id="linux">
          <h3>Linux</h3>
          <p class="need">glibc 2.31 or later, X11 and Wayland</p>
          <p>For Debian, Ubuntu and Mint:</p>
          {code(f"""curl -LO {FILES}tidelet-amd64.deb
sudo apt install ./tidelet-amd64.deb""")}
          <p>For Fedora and openSUSE there is an <a href="{FILES}tidelet-x86_64.rpm">rpm</a>, and for all others a <a href="{FILES}tidelet-linux-x86_64.tar.gz">tar.gz</a> that needs no root.</p>
          <p>On ARM: <a href="{FILES}tidelet-arm64.deb">deb</a>, <a href="{FILES}tidelet-aarch64.rpm">rpm</a>, <a href="{FILES}tidelet-linux-aarch64.tar.gz">tar.gz</a>.</p>
        </article>
      </div>
      <p>Windows and macOS warn you because Tidelet is not signed by Microsoft or Apple. You can <a href="{REPO}#check-a-download">check your download</a> against its checksum.</p>
    </section>''', main=True)

page("privacy/index.html", "Privacy: Tidelet", "What the Tidelet app and this website do with your information, which is next to nothing.", f'''    <article class="doc">
      <h1>Privacy</h1>
      <p class="lead">Tidelet has no accounts, no ads and no tracking. The app never sends anything about you to its maker.</p>
      <p>Last changed on 25 December 2026.</p>
      <h2>The app</h2>
      <p>What it shows stays on your computer. Copied texts, replies of AI tools and their questions are kept in memory and never saved. Your settings, to-do list, note and the list of files on the shelf are saved in your own user folder, and you can delete them at any time. To name your open sessions of Claude Code, it reads the list that Claude Code keeps on your computer, and you can turn that off. The <a href="{GUIDE}#where-its-files-are">guide says where they are</a>.</p>
      <p>It asks your system whether an app uses the microphone. It never listens itself.</p>
      <h2>When it uses the network</h2>
      <p>Only these do, and each is off until you turn it on:</p>
      <div class="table"><table>
        <thead><tr><th scope="col">What</th><th scope="col">Asks</th><th scope="col">Sends</th></tr></thead>
        <tbody>
          <tr><td>Lyrics</td><td>lrclib.net</td><td>Title, artist, album and length of the song</td></tr>
          <tr><td>Next meeting</td><td>The calendar address you gave</td><td>Nothing else</td></tr>
          <tr><td>Pull requests</td><td>GitHub, through your own <code>gh</code> tool</td><td>What that tool sends</td></tr>
          <tr><td>Update check</td><td>GitHub, once a day</td><td>The version of Tidelet</td></tr>
        </tbody>
      </table></div>
      <p>The cover of a song may be loaded from the address that the player gives. As with any connection, those who are asked see your IP address.</p>
      <h2>This website</h2>
      <p>It sets no cookies, counts no visits and loads nothing from anyone else. The island on the first page runs in your browser and sends nothing. Cloudflare hosts this site and GitHub the downloads, and both see your IP address, as any host does. See the <a href="https://www.cloudflare.com/privacypolicy/">policy of Cloudflare</a> and that <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">of GitHub</a>.</p>
      <h2>Questions</h2>
      <p>Please <a href="{REPO}/issues">open an issue</a>. It is public, so leave out what is private.</p>
    </article>''')

page("404.html", "Nothing here: Tidelet", "There is no page at this address, only water. The island is on the first page.", f'''    <article class="doc">
      <h1>Only water here</h1>
      <p class="lead">There is no page at this address.</p>
      <p><a class="button" href="/">Go to the island</a></p>
    </article>''', index=False)
