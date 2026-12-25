# Tidelet website

The page for [Tidelet](https://github.com/me-sayanghosh/tidelet-releases), at https://tidelet.pages.dev.
Plain HTML, CSS and JavaScript, with nothing to install. The island at the top is drawn by the page, and is its menu.
The one further down is the app itself, compiled for the web.

```sh
npm start       # http://127.0.0.1:4173
npm run pages   # writes the pages again, after a change to tools/pages.py
npm test        # pages, links within the site, downloads, and the island with every button
npm run links   # asks for every address outside that the pages point to
npm run build   # writes what would be published to the folder dist
npm run deploy  # tests, packs, then publishes to Cloudflare Pages
```

Pushing to GitHub does not publish anything.

| | |
|---|---|
| `tools/pages.py` | all words, icons and the frame of every page |
| `styles.css` | the pages |
| `island.css` | the island: its cards, looks and weather |
| `phone.css` | the pages and the island on a phone, upright and on its side |
| `src/main.js` | the start, and going to another page without a new load |
| `src/brush.js` | a program for the graphics card, for the sky and the sea |
| `src/sky.js` | the sky, whose hour follows the scrolling |
| `src/isle.js` | the island at the top: springs, dragging, cards, and the glass it is made of until somebody picks a look |
| `src/lens.js` | the bending at the rim of that glass, where the browser can do it |
| `src/glide.js` | smooth scrolling with a wheel and with keys |
| `src/story.js` | what moves on the first page as it is scrolled |
| `src/stars.js` | the constellation |
| `src/show.js` | the buttons that play something on the island |
| `src/player.js` | the example songs, made as they play |
| `src/studio.js` | the colours and corners on the page of themes |
| `src/spring.js`, `src/motion.js` | what the others move things with |
| `src/early.js` | what has to be known before the page is drawn, and which devices to go easy on: those are `.lean` |
| `src/real.js`, `src/island.js` | the real app: what the dock makes it do, and its windows |
| `src/desk.js`, `src/sea.js` | the desktop under it: a terminal, a note, a call, and the sea behind them |
| `tools/pack.js` | joins, shrinks and names the scripts and styles of what is published. The files here stay as they are |
| `docs/performance-plan.md` | what made the site heavy, and what was done about it |
| `assets/island.wasm` | the app. Written by `scripts/web.sh` in its own repository |
| `assets/looks`, `art` | the four looks with a character, which this site alone has: what is shown, and the drawings it is made from. After a change to a drawing, save it as WebP at 1380 by 750 |
| `assets/inter.woff2` | the typeface, under the SIL Open Font License |

The download links always lead to the newest release, so a new version needs no change here, other than
`VERSION` and `DATE` in `tools/pages.py`.

The security policy of the pages blocks inline styles and scripts. Set styles from script or in `styles.css`.
