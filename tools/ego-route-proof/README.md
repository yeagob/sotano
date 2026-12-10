# The Ego route smoke proofs

Run `npm run dev -- --host 127.0.0.1 --port 4210`, then run each proof in
sequence. Set `CHROMIUM_PATH=/path/to/chromium` if Playwright's browser is not installed.

- `node tools/ego-route-proof/proof.mjs`: uses an isolated fixture for the nine
  alliance statuses and starts the approach on the final cavern ledge. It
  waits for the real cave arrival, uses keyboard to contact the moving face,
  selects five options and resumes from the local script and cursor. After the
  remaining choices it resumes the final-platform checkpoint, waits grounded
  facing the Sun without completing Unity, recovers two backward falls
  without losing health, and makes a native running jump to the Sun. It checks
  that no guardian victories or gifts were created. Optional `EGO_PROOF_IMAGE`
  and `EGO_PLATFORM_IMAGE` change the local image destinations.
- `node tools/ego-route-proof/scratch-proof.mjs`: taps the test bench link on a
  mobile-emulated game with a seeded real checkpoint, verifies the scratch tab
  opens no IndexedDB database, moves by touch, exits, and compares the real
  checkpoint byte-for-byte in its readback. The entrance is exposed only in
  local development and Vercel Preview builds.

These are isolated browser fixtures, not a fully played nine-boss run, actual
mobile hardware benchmarks, or provider calls. No deployment takes place.
