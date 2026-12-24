# Tidelet website

The page for [Tidelet](https://github.com/me-sayanghosh/tidelet-releases), at https://tidelet.pages.dev.
Plain HTML, CSS and JavaScript, with nothing to install. The island on it is the app itself, compiled for the web.

```sh
npm start       # http://127.0.0.1:4173
npm run pages   # writes the pages again, after a change to tools/pages.py
npm test        # pages, links within the site, downloads, water, and the island with every button
npm run links   # asks for every address outside that the pages point to
npm run deploy  # tests, then publishes to Cloudflare Pages
```

Pushing to GitHub does not publish anything.

| | |
|---|---|
| `tools/pages.py` | all words and the frame of `index.html`, `privacy/` and `404.html` |
| `styles.css` | a sea chart, by day and by night |
| `src/water.js` | the shallow water that follows the island |
| `src/island.js` | the window system of the island: pointer, keys, and its two windows |
| `src/main.js` | the buttons, and where the island starts |
| `assets/island.wasm` | the app. Written by `scripts/web.sh` in its own repository |
| `assets/commissioner.woff2` | the typeface, under the SIL Open Font License |

The download links always lead to the newest release, so a new version needs no change here, other than
`softwareVersion` in `tools/pages.py`.

The security policy of the pages blocks inline styles and scripts. Set styles from script or in `styles.css`.
