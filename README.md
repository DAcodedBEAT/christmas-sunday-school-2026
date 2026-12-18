# Follow the Story

A two-player Christmas party game for a Sunday school, played in the browser. The room follows the Nativity story from Luke 1-2 and Matthew 1-2 across eleven story cards. Each card is followed by a short minigame for two players (Gold and Blue), then a quiz asks "In the Bible, or not?" and a scoreboard closes the session. It runs from plain ES modules with no build step. The session is made to fit inside 45 minutes.

## Requirements

- Chrome, for the game itself (WebHID Joy-Cons, speech and microphone need Chrome).
- Node and npm, for the dev tools only (server, tests, lint, format, dead-code check).

## Run locally

1. `npm install` (once).
2. `npm run serve`.
3. Open http://localhost:8000. Add `?sound=off` to rehearse in silence.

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

Flags combine, for example `?sound=off&stage=2d`.

## Deploy to GitHub Pages

The game is static files with no build step, and `.nojekyll` is already in place. In the repository, open Settings > Pages and deploy from the branch root. Pages serves HTTPS, which the microphone, WebHID and speech need.

## Licenses

Vendored code and fonts keep their own licenses: see `vendor/README.md`.

## Running a session

See `docs/host-guide.md` for the person running the session.
