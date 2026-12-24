# RULES — apply in every change

- Never break saved progress: only add state fields, fill missing ones on load, keep lesson ids.
- Every new pattern feature is opt-in; old exercises must score exactly as before.
- Before shipping lesson data: `?test=1` lesson check shows no issues; simulate perfect and faulty runs.
- Bump `?v=` on changed script/style tags; tell the owner to refresh (or re-add the home-screen app).
- Pad colours come from `--p-*` tokens; never hard-code colours in views or the canvas (use `TH`).
- No song audio or lyrics in the app; songs are titles + lesson tags, played along to the owner's own audio.
- Weeks run Sunday to Saturday.
- RULES C10 (v36): a build step that changes behaviour updates the matching How it works page(s) and tour step(s) (`src/guide/`) in the same step, bumps `GD_CHECKED`, and writes that version's What's new (2–4 bullets, `GD_NEW`). Tours reach other pages only through `guideGo()`.
- RULES C11 (v38): anything that moves, lights up or counts with a sound uses the shared sound clock (`lib/clock.0.1.0.js`). Every build runs `tools/headless/sync.mjs` (±10 ms). After a change to sound, movement or timing the owner repeats the device check.
