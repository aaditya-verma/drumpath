# DrumPath — architecture

Static site on GitHub Pages (repo `aaditya-verma/drumpath`, live at https://aaditya-verma.github.io/drumpath/).
No build step: `index.html` loads plain scripts in order; all share one global scope. Bump the `?v=` query on every
script/style tag when files change so tablets pick up the new version.

| File | Owns |
|---|---|
| `index.html` | Page shell: header (back, brand, kit chip, search, theme), rail, bottom bar, More sheet, practice overlay |
| `src/css/app.css` | Design tokens (light/dark), pad colours `--p-*`, fonts, all component styles |
| `lessons/lib.js` | Pattern helpers (`X`, `rep`, `withFill`, `B8`, `B8_16`), `DP_LESSONS` |
| `lessons/L0-2.js`, `lessons/L3.js` | Lesson data, one file per level band |
| `src/js/00-version.js` | Build version (`APP.v`, `APP.commit`, `APP.date`) shown at the bottom of Settings and in Search (v35) |
| `src/js/01-data.js` | Pads (`VOICES`, `LANES`), default MIDI map + articulations, levels, strands, `LATER` index |
| `src/js/02-state.js` | Saved state (`localStorage` `drumpath.v1`, Claude account sync when framed), helpers |
| `src/js/03-midi.js` | Web MIDI, articulation (open hi-hat / rim, CC 4 fallback), kit-check log, velocity check, test mode |
| `src/js/04-engine.js` | Audio click + synth, `buildRun` (meters, clicks, swing, graces), `hit` matching, scoring (`finish`), note-lane canvas |
| `lib/clock.0.1.0.js` | **Shared sound clock (S1, v38, RULES C11)**, used by DrumPath and Fourway: when is a sound heard (`SoundClock.heard`), what is heard now (`pos`), system time for drawing incl. this device's picture delay (`see`, `drumpath.picdelay`); follows the audio clock's leading edge and the reported delay during the whole run. Also the Sync check (`syncStair`, `syncCheck`). Nothing else reads `currentTime` or `outputLatency` to place a picture. A run follows it through `runFollow()` (notes, hits and extras move together, so scored offsets never change) |
| `src/js/05-shell.js` | Theme (`TH`), icons, navigation + back stack (`go`, `back`, `VP`), More sheet, sheets, search, `render` |
| `src/js/06-charts-agg.js` | SVG charts (bars, lines, ring, sparkline, hit strip), periods (weeks Sun–Sat), run/pad aggregation |
| `src/js/07-home.js` | Home (hero, stats, coach notes, recent runs), Practise (today's plan) |
| `src/js/08-lessons.js` | Skill map → level → strand → lesson (tempo ladder, by-pad table, exercises, runs) |
| `src/js/09-progress.js` | Progress: timeline drill-down, calendar, pads & limbs, records; run detail; pad trend sheet |
| `src/js/10-compare.js` | Compare: crosstab (rows × columns × measure × period), cell → runs → run detail |
| `lessons/songs.js` | `SONG_CATALOG`: 62 songs from `curriculum/songs-catalog.md` §5 (id, title, artist, genre, BPM, sure?, meter, core tags, support tags) |
| `src/js/11a-songs-model.js` | Song model: save-state fill/migration, per-skill score, stretch target, readiness, strand roll-up, next step, daily history, play log, library totals, biggest unlocks, `songTests()` |
| `src/js/11-songs.js` | Songs screens: library (All / genre / artist / level / Ready now, filters, sort), song page, tap tempo, add/edit, Song × Lesson matrix |
| `src/js/12-kit-settings.js` | Kit drawing (live lights, tap to learn), latency/velocity/kit check, Settings |
| `src/js/16-notation.js` | Staff notation (Theory T1, D-028): own SVG renderer from the pattern format (drum key, beams, rests, tuplets, meters, count line, sticking), Grid / Notation / Both toggle (`state.set.nview`), playhead + note colours during a run, tap-a-note explanations, `validateNotation()`, `notationTests()` |
| `src/js/21-atkit.js` | P2 at the kit, hands-free (D-040): kit remote (learned pad shortcuts, `state.remote`), start on your first hit (tap-in / first hit, per device), at-the-kit view (`html.atkit`, per device), `p2Tests()` |
| `src/js/22-timefeel.js` | P3 time feel (D-041): gap-click ladder (`TF_GAP`, kit + screen-pads ladders in `state.time`), tempo-drift test (`tfDriftCurve`, own SVG chart), pocket/consistency (`tfPocket`, per pad and note position; last 30 days), Time feel page (`go('time')`), Today items (`k:'time'`), `p3Tests()` |
| `src/js/23-reflect.js` | P4 reflection (D-042): weekly review per Sun–Sat week (`rfWeek`: stats, best improvement, weak spot, next week's focus), Sunday card on Home, Reflection page (`go('reflect')`), share-as-image (own canvas), pain notes → coach rule D5 on Today, badges (`RF_BADGES`, earned ones kept in `state.reflect`), `p4Tests()` |
| `src/js/24-guide.js` | G1 Guide (D-044): tour player (spotlight + bubble, Look / Do it / Go steps, Back · Next · Steps, resume, Android Back = previous step, pauses during runs and sheets, kit remote: high tom Next · rim Back · kick + pedal close), the one route helper `guideGo()` every cross-page step uses, "?" page help (`gdHelp`), How it works sheets + Show me, More › Guide hub (`go('guide')`), hints pill (off by default), What's new, `state.guide` (`gdFill` / `gdMerge`), `gdTests()`, `gdWalkAll()`, `gdSweep()` |
| `src/js/25-game.js` | Game tab (v37, `go('game')`): list, best runs and suggested drill read from the game's `fourway.*` storage; opens `game/?play=<id>`; `#game` brings you back to this tab |
| `src/guide/tours.js`, `src/guide/how.js` | Guide data: tours 1–5, 10, 11 + What's new (`GD_TOURS`, `GD_NEW`), page help map (`GD_PAGES`), How it works pages with live numbers (`GD_HOW`); `GD_CHECKED` = the app version they were checked against (RULES C10) |
| `game/` | **Fourway (Q0)**, a separate page at `/game/`: independence drills + demo songs on four limb lanes. `js/data.js` patterns, `js/sound.js` audio + clock, `js/kit.js` Web MIDI + report (reads DrumPath's `state.map`, `art`, `lat`; never writes them), `js/view.js` picture, `js/play.js` run, limb report, panels. Own settings under `fourway.*` in localStorage. Bump its own `?v=` in `game/index.html` |
| `src/js/99-events.js` | Event delegation, dialogs, backup import/export, boot |

## Data per run (`state.sessions[]`)
`{ts, id, ex, bpm, score, on, n, ext, miss, avg, dyn?, dur, pads:{lane:[notes,on,missed,extra,avgOffset,dyn%]}, hits:[[laneIdx,offsetMs,vel],…]}`.
`hits` kept for the latest 600 runs. Runs before 10 Nov 2026 have no `pads`/`hits`.

## Testing
`?test=1` adds Simulate on the practice screen and a lesson-data check on Lessons. Headless checks used:
perfect / wrong-dynamics / wrong-sound / no-grace simulations for every Level 3 exercise; perfect runs for Levels 0–2;
screenshots of every view in light and dark at 1280×800, 800×1280 and 400×860.

## Headless checks (v35–v36, `tools/headless/`)
Serve the repo (`python3 -m http.server 8135`), then `node tools/headless/<check>.mjs http://localhost:8135` (Playwright + Chrome):
- `suites.mjs` — every in-app test suite under `?test=1`, and that nothing simulated is left in memory afterwards.
- `rollback.mjs` — the 15 Nov 2026 storage rollback (stale tab + failed pre-write check); `--expect-bug` against v34 reproduces it.
- `resim.mjs <url> out.json [compare.json]` — Levels 0–4, every exercise × 6 modes through the real engine, seeded; compare two builds run for run.
- `guide.mjs` — G1: every tour step's page + target and the bubble (on screen, off the pads, off its target, C8-clean) on all 13 sizes, fresh and seeded (`SEED=backup.json` loads a real backup in memory), normal and at-the-kit view, + 125 % on tablet sizes; then the in-app guide tests.
- `layout.mjs` — RULES C8: the in-app layout sweep on 13 sizes, fresh and seeded, normal and at-the-kit view, + 125 % on tablet sizes.
- `sync.mjs <url> [filter]` — **RULES C11, run on every build**: what is drawn against the exact start of each sound, DrumPath + Fourway: normal runs, 180 ms delay (at once, late, wrong again), pause, freeze, 90 s, notation, Hear it, recording, picture delay, Sync check. Targets ±10 ms. v37 fails it.
- `game.mjs` — Fourway: a fake Nitro through the real MIDI handler (delay, pull, half-open hats, double messages, DrumPath's record unchanged) + layout on the 13 C8 sizes, + 125 % on tablet sizes.
