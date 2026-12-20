# Follow the Story

A two-player Christmas party game for a Sunday school, played in the browser. The room follows the Nativity story from Luke 1-2 and Matthew 1-2 across eleven story cards. Most cards are followed by a short minigame for two players (Gold and Blue), then a quiz asks "In the Bible, or not?" and a scoreboard closes the session. A second window, `host.html`, gives the hosts the script, the clock and the controls. It runs from plain ES modules with no build step. The full plan is about 46 minutes, and the game drops optional parts by itself to finish by a set end time.

## Requirements

- Chrome, for the game itself (WebHID Joy-Cons, speech and microphone need Chrome). Joy-Cons that Chrome already allowed take their seats again by themselves at startup and on reconnect.
- Node and npm, for the dev tools only (server, tests, lint, format, dead-code check).

## Play it

The game is published to GitHub Pages. Open the site address in Chrome for the projector, and the same address plus `host.html` in a second Chrome window for the hosts. See `docs/host-guide.md`. The host window has a collapsed "Setup and troubleshooting" panel (chime, music, microphone, Joy-Con connect and calibrate buttons, and a status row) and a line at the top that warns when the keys are in the wrong window.

## Run locally

1. `npm install` (once, for the dev tools).
2. `npm run serve`, or double-click `start.command` on a Mac.
3. Open http://localhost:8000 and http://localhost:8000/host.html. Add `?sound=off` to rehearse in silence.

## Checks

- `npm test` runs the unit tests (`node --test`).
- `npm run lint` runs oxlint.
- `npm run format:check` checks formatting (`npm run format` fixes it).
- `npm run quality` runs fallow for dead code and duplication.

## Layout

- `src/`: the session, story, quiz, pacing, views, sound and host keys.
- `src/games/`: one file per minigame, plus shared helpers and the factory in `index.js`.
- `src/art/`: pixel sprites, the palette and the story windows.
- `src/stage3d/`: the optional three.js stage for the story windows.
- `src/input/`: keyboard, Joy-Con, gamepad, microphone and speech input.
- `src/music/`: carol notation, the tunes and the player.
- `test/`: unit tests, mirroring `src/`.
- `docs/`: the host guide, progress log and research notes.
- `vendor/`: copied third-party code and fonts.
- `tools/`: `serve.py`, the local server.

## How to change things

- A story line or scripture: edit the beat in `src/story.js`.
- A quiz question: edit `src/quiz.js` (statement, `inTheBible`, explanation, reference).
- A game's explainer: edit its entry in `src/explainers.js`.
- A tune: edit `src/music/tunes.js` (`TUNES` and `MOMENT_TUNES`).
- A key: edit `src/host-keys.js` and the matching line in `src/help.js`.
- A new game:
  1. Create `src/games/<name>.js` returning `{ update, draw, winner, longestSeconds }`.
  2. Register it in `src/games/index.js`.
  3. Add its settings to a beat in `src/story.js`, and a numeric entry in `src/pacing.js` if it should scale with difficulty.
  4. Write its explainer in `src/explainers.js`.
  5. Add tests, and check `test/session-length.test.js`.

## URL flags

- `?sound=off`: no sound or music.
- `?stage=2d` or `?stage=3d`: flat or three.js story windows (3D is the default).
- `?webgl=off`: pretend WebGL is missing, so the flat windows are used.
- `?motion=calm`: no sway, glide or shake, as with the Mac's Reduce motion setting.
- `?room=fake`: a pretend room, so the shout meter fills without a microphone.
- `?endby=9:50`: finish by that time (the host window can set it too).
- `?clock=on`: show the pace clock on the projector.

Flags combine, for example `?sound=off&stage=2d`.

## Deploy to GitHub Pages

`.github/workflows/pages.yml` deploys on every push to `main` (or by hand from the Actions tab). It runs the tests, lint and the format check, then publishes the static files. Once, in the repository: Settings > Pages > Source: GitHub Actions. Pages serves HTTPS, which the microphone, WebHID and speech need.

The game shows NIV text, and a Pages site is public. Check Biblica's NIV permission terms before publishing, or keep the site private. See the end of `docs/host-guide.md`.

## Licenses

Vendored code and fonts keep their own licenses: see `vendor/README.md`.

## Running a session

See `docs/host-guide.md` for the person running the session.
