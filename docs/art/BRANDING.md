# The Roots key art: Umbral

**Umbral** is the official public cover and the source for platform headers, social and video
thumbnails, link cards and end cards. It is an illustration, not a gameplay screenshot.
Use the [approved PNG master](img/branding/the-roots-umbral-master.png) unchanged as the source.
It shows three square dungeon openings, a turquoise relic on a pale altar, a blue pool to the
left, and a small wall-mounted fire lamp to the right. No Play button belongs in the artwork.

| File / derivative | Use |
|---|---|
| `docs/art/img/branding/the-roots-umbral-master.png` | Exact approved master (1672 × 941 PNG); not part of the deployed web build |
| `public/the-roots-cover.jpg` | Optimized full frame for the repository cover and the existing promo renderer |
| `public/social-card-umbral.jpg` | 1200 × 630, whole composition fitted on a dark background, for Open Graph (including WhatsApp) and X |
| Platform headers and thumbnails | Export per platform from the master as required; keep produced campaign media outside the repository |

## Adapt it

- Preserve the stone title, square symbol, doorway and altar. Keep the tagline if it reads
  at the final size. For an extreme aspect ratio, reframe or pad rather than crop through
  the lettering, distort the artwork or draw a fake button.
- At compact thumbnail sizes, favor the logo and one strong dungeon landmark over extra
  copy. Review the export at actual mobile preview size and check the platform's safe area.
- For feature trailers, actual gameplay leads; Umbral can serve as the thumbnail or end card.
  Website and store previews should not imply that the illustrated scene is actual gameplay.
- A cover update changes the active [crawler assets and metadata](../architecture/DISCOVERABILITY.md),
  not the in-game title menu. Publication and account operations are separate from this repo.

## In-game art direction (work in progress)

The cover works because the heavy cubes have distinct narrow joints, light-catching edges and
broad wear, while each doorway gives the eye a different reason to explore. Use this as a visual
target for [#501](https://github.com/yeagob/sotano/issues/501) (stone blocks) and
[#502](https://github.com/yeagob/sotano/issues/502) (fire lamp and room dressing).
Compare the existing baked texture approach with a shader prototype before choosing a technique.
Keep the [Vessel Light guide](ART-GUIDE.md), block readability and mobile performance as the bar.
