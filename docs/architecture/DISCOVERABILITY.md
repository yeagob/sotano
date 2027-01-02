# Discoverability: search, social previews and crawlers

How THE ROOTS is found and described outside the game: search engines, social networks, and AI
assistants and their crawlers. The game is a canvas, so everything a crawler can read lives in
the static HTML and in a few files in `public/`. Keep the facts in sync when the game's name,
address, language list or description changes.

## The canonical address

`https://theroots.localplayer.dev/` is the canonical public game URL. Keep the metadata in
`index.html`, `public/sitemap.xml`, `public/robots.txt` and `public/llms.txt` aligned.

## What lives where

| File | Read by | What it does |
|---|---|---|
| `index.html` `<head>` | search engines, social networks, AI crawlers | Title, description, keywords, robots directive, canonical link, `hreflang` for English and Spanish, Open Graph and X/Twitter card tags, JSON-LD (`VideoGame` and `WebSite`) |
| `index.html` `<noscript>` | crawlers without JavaScript, players with scripts off | A short English description of the game and a link to the repository |
| `public/social-card-umbral.jpg` | social networks, link previews | 1200 × 630 JPEG (Umbral art fitted without cropping the logo or tagline). Used by `og:image` and `twitter:image` |
| `public/robots.txt` | all crawlers | Everything allowed, the AI crawlers named explicitly, and the sitemap address |
| `public/sitemap.xml` | search engines | The one page, its Spanish alternate and its image |
| `public/llms.txt` | AI assistants and agents ([llmstxt.org](https://llmstxt.org)) | Summary, keywords and links to the play page and the documentation on GitHub |
| `src/i18n/dom.ts` | players and browsers | Sets `document.title` and the description meta from `seo.title` and `seo.description` in the active language |

For press, store copy and community listings, start with the [bilingual press kit](../press/README.md).
`public/llms.txt` points to this spoiler-free material separately from the design docs.

## Languages

English is the source. `?lang=es` (or the browser's language, or the saved choice) selects
Spanish; the tab title and description then follow it. The static HTML stays English, which is
what crawlers that do not run scripts read. The `hreflang` links tell search engines that
`/?lang=es` is the Spanish version of the page.

## Rules when you change the game

- The name, the description and the keywords describe the game the way the README does. Keep
  `index.html` (`<head>`, `<noscript>`, the JSON-LD), `src/i18n/locales/en.ts` and `es.ts`
  (`seo.title`, `seo.description`), `public/llms.txt` and this file in step.
- Comparisons with other games (Minecraft, The Binding of Isaac, Noita, Undertale) are descriptive, in plain
  text. Do not use their logos or artwork.
- The `<noscript>` text is English only on purpose: it is shown only where scripts are off,
  and the game needs scripts to run. Everything the game shows is translated (`sotano-i18n`).
- If the cover art changes, regenerate the 1200 × 630 active card from the [key-art master](../art/BRANDING.md),
  use a new filename to avoid stale preview caches, and keep metadata, JSON-LD and sitemap aligned.

## Image weight

Every image in `public/` ships compressed by `node scripts/shrink-images.mjs [originals-dir]`
(ffmpeg, no npm dependency). Its first run copies each original out of the repository, by default
into `../Sotano-assets-original`, and never overwrites a copy already there; every run encodes from
that copy, so it never compresses twice. WebP is re-encoded at quality 72, JPEG at ffmpeg's
`-q:v 4`, PNG is reduced to its 256 best colours with error diffusion. A file is replaced only when
the result is smaller, and no image changes its size in pixels, so `og:image` keeps its
1200 × 630. Working capture originals are not committed; the approved key-art master is intentionally
versioned under `docs/art/img/branding/`, outside the deployed assets. After adding or recapturing an image, copy its new
original into the originals folder first (delete the old copy there), then run the script.

The audio (`public/**/*.mp3`, 156 files, 3.6 MB) is already 32 kbps mono at 24 kHz; it is not
touched by the script.
- Keep the description under about 160 characters, so search results do not cut it.
- Run `npm run typecheck && npm test` before committing: the i18n tests cover the new keys.

## Checking it

- `curl -s https://theroots.localplayer.dev/ | head -60`: the head is there without
  JavaScript.
- Search engines: Google Search Console (add the property, submit `sitemap.xml`) and Bing
  Webmaster Tools. Rich results: Google's Rich Results Test on the page.
- Social: the Open Graph debugger of Facebook and LinkedIn's post inspector, and the card
  validator of X, on the page address.
