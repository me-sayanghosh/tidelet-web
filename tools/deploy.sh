#!/bin/sh
# Publishes the site to Cloudflare Pages, at https://tidelet.pages.dev.
# Only what a visitor needs is uploaded. Sign in once with `npx wrangler login`.
# With --dry it only writes what it would publish to the folder dist.
set -eu
cd "$(dirname "$0")/.."
if [ "${1:-}" = --dry ]; then
  out=dist
  rm -rf dist
  mkdir dist
else
  npm test
  out=$(mktemp -d)
  trap 'rm -rf "$out"' EXIT
fi
# Without 404.html, Cloudflare would answer every unknown address with the home page.
cp -R index.html 404.html _redirects _headers styles.css island.css phone.css site.webmanifest robots.txt sitemap.xml assets src \
  features ai themes guide download changelog privacy "$out/"
find "$out" -name .DS_Store -delete
node tools/pack.js "$out"
[ "$out" = dist ] || npx --yes wrangler@4 pages deploy "$out" --project-name tidelet --branch main
