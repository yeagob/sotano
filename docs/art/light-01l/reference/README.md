# Frozen study · before #1259

Source checkout [3d49443](https://github.com/yeagob/sotano/tree/3d49443f6273f22276c9f73b35bc83f906d8ab19), 0.6.1-dev. Preserve the study as submitted, including the original eye-side defect. Never import these files from the running game. All fixes belong in the live model and the separate viewer.

## Retrieval and integrity

The owner retained the **seven original files** as separate files at the root of their private ChatGPT Library. An authorized session can search each exact filename below, save all seven into a new empty directory and run `sha256sum -c /absolute/path/to/this/reference/SHA256SUMS` in that directory. [Checksums](SHA256SUMS) pin the originals even if similar names later exist. [Contents](CONTENTS.tsv) pins each file inside the original ZIP. No public uploads, private file identifiers or expiring links are needed.

| Library root file | Contents and repository copy |
|---|---|
| [01-Direcciones.png](01-Direcciones.png) | Current models, Prism, Carved and Nocturnal Core, three subjects |
| [02-Prisma.png](02-Prisma.png) | Four directed poses per subject |
| [03-Sala.png](03-Sala.png) | Live sandbox comparison and distant staging |
| 04-Movimiento.mp4 | Original silent 1280 × 720 H.264 clip, 450 frames at 30 fps, 15 seconds. Library only, [generator](lab/movie.mjs) |
| 05-Visor-3D.html | Original standalone WebGL viewer with all five options. Library only, [builder](lab/offline.mjs) |
| [06-Conclusion.md](06-Conclusion.md) | Original Spanish decision note, unedited |
| 07-Laboratorio.zip | Original full package in Library. Includes [sculpts](lab/sculpt.js), [light selection and batching](lab/actor.js), [materials](lab/surface.js), [motes](lab/motes.js), [studio](lab/studio.js), [sandbox](lab/room.js), [layout](panels.cjs), [near](shots/bench.json) and [far](extra/bench-far.json) measurements, [states](shots/live.json), all raw tests and supplementary studies. Its source and JSON are mirrored here. |

## Replay

Use a clean separate checkout of the pinned revision. Copy the frozen lab directory to its root, beside package.json. Follow the [original commands](lab/README.md) there. Copy panels.cjs one level above that checkout to rebuild the plates. Use the ZIP for original PNGs and QA evidence. Regeneration may vary by browser, fonts, encoder and hardware. Only the stored bytes match the manifest by definition. The poster reference is the owner's private 250 × 140 image(6).png, upper-left figure, “THE ROOTS 0.5.4 BETA”. It is separate from the seven outputs.
