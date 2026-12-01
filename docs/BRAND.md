# Chainoodle brand system

**Status:** working name, pending trademark and domain checks. Everything public-facing comes
from one file, `chain/brand.json`, so a rename is one edit and two commands.

| | |
|---|---|
| Name | Chainoodle |
| Logo | `chainoodle.` — lowercase, the two o's drawn as interlocking links (bubblegum and lemon), mint full stop |
| Primary tagline | Think. Link. Repeat. |
| Secondary tagline | 30 seconds. 5 answers. 1 perfect chain. |
| Full-chain moment | "Perfect chain!" (was "CHAIN REACTION!") |

## Identity
- **Idea:** the chain *is* the brand. The logo's "oo" are two links hooked together; every
  answer in the game adds a link drawn by the same rule (each link passes over its neighbour
  at the top and under it at the bottom), and the share card and preview image use it too.
  That makes a screenshot or clip recognisable without the name.
- **Colour:** grape night `#1a0f3c` background; cream `#fff8ef` text; bubblegum `#ff5fa2`,
  lemon `#ffd21f` and mint `#36e3a0` for the logo; rarity colours common lavender, uncommon
  mint, rare sky `#45b8ff`, epic orchid `#c58bff`, legendary tangerine `#ff9a3c`, mythical
  lemon with a rainbow link. Rarity is never shown by colour alone: every link also has a
  label and an icon.
- **Type:** Fredoka (wide, 600–700) for the logo, headings, buttons and callouts; Nunito for
  reading text and all numbers (tabular figures, so timers and scores don't jitter). Both
  are SIL Open Font Licence and served with the game (`chain/fonts/`), so no Google Fonts
  request.
- **Voice:** sentence case, short, friendly. The brief's fixed messages are kept word for
  word ("No link. Try again.", "Already linked!").

## Files
| File | Made by |
|---|---|
| `chain/brand.json` | **edit this** |
| `chain/js/brand.js`, `chain/css/brand.css`, `chain/manifest.webmanifest` | `python3 tools/brand_build.py` |
| `chain/brand/wordmark.svg`, `wordmark-ink.svg` (for light backgrounds), `mark.svg`, `chain/icon.svg` | `python3 tools/brand_build.py` |
| `<!-- brand:… -->` blocks in `chain/index.html` (title, description, Open Graph and X card tags, icons, header logo, footer strap) | `python3 tools/brand_build.py` |
| `chain/og.png` (1200×630), `chain/icons/*.png` | `node tools/brand_render.mjs` (needs Chrome + Playwright) |

## Renaming
1. Edit `name`, `wordmark`, `linkLetters` (the positions of the two letters drawn as links —
   pick a double letter or two round letters), taglines, `hashtag`, `slug` and `siteUrl` in
   `chain/brand.json`.
2. `python3 tools/brand_build.py && node tools/brand_render.mjs`
3. `node --test tests/brand.test.mjs`, then check the home page, a result card and the
   preview image. Update the "old name" check in `tests/brand.test.mjs` if needed.
4. After moving to a domain, set `siteUrl`, rebuild, and re-scrape the preview in X's and
   Facebook's card validators (the `?v=` on `og.png` changes with every brand edit).

Not changed by a rename (internal only): `cr_*` database objects, `chain:*` local storage
keys, the `/chain/` folder.
