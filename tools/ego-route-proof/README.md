# The Ego route smoke proof

Run `npm run dev -- --host 127.0.0.1 --port 4210`, then
`CHROMIUM_PATH=/path/to/chromium node tools/ego-route-proof/proof.mjs`.
Without `CHROMIUM_PATH` it uses the usual Playwright-installed Chromium. Optional
`EGO_PROOF_IMAGE` changes the screenshot location.

This fixture injects the nine alliance statuses and skips the collapse only after
a real checkpoint. It places the player at the last ledge, then actually jumps
with keyboard, selects five dialogue answers, rebuilds from the cached local
script and cursor, completes the ten answers, and verifies the shared ending
started without granting guardian wins or gifts. This is not a full playthrough
or a substitute for a physical mobile run. No provider request or deployment
takes place.
