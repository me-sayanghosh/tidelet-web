#!/bin/sh
# Publishes the site to Cloudflare Pages, at https://tidelet.pages.dev.
# Only what a visitor needs is uploaded. Sign in once with `npx wrangler login`.
set -eu
cd "$(dirname "$0")/.."
npm test
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
# Without 404.html, Cloudflare would answer every unknown address with the home page.
cp -R index.html 404.html _redirects _headers styles.css island.css site.webmanifest robots.txt sitemap.xml assets src \
  features ai themes guide download changelog privacy "$out/"
find "$out" -name .DS_Store -delete
npx --yes wrangler@4 pages deploy "$out" --project-name tidelet --branch main
