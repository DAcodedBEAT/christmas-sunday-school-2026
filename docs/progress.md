# Progress

Finished work only, newest last. Each entry says what was done and how it was checked.

## 2026-12-17

### Research

- Prior art, Joy-Con browser support and biblical accuracy researched and written up in `docs/research/`.
- Checked: links and licences fetched by the research agents; items they could not confirm are marked in each document.

### Tooling

- `oxlint`, `oxfmt` and `fallow` installed as dev dependencies with `npm run lint`, `format`, `format:check`, `quality`, `test` and `serve`.
- Checked: every script runs; `fallow --fail-on-issues` exits 0.

### Game shell

- Screen flow in `src/session.js`: title, story slide, how-to card, countdown, duel, result, quiz, finale.
- Keyboard input for two players, host keys, sounds, story path, shared sky of earned stars, session clock.
- Checked: unit tests for the session flow, step building and keyboard input; every screen viewed in Chrome with no console errors.

### Minigames

- Five mechanics, one file each in `src/games/`: hold still, quick-draw (with optional decoys), race (duel or cooperative), rock the baby, follow the star.
- A round where nobody scores earns no star.
- Checked: unit tests per game for each way to win, ties, timeouts and no change after a result; each game played in Chrome on the keyboard.

### Story and quiz

- Eight beats from Luke 1-2 and Matthew 1-2 with NIV lines copied from Bible Gateway, and an eight-question "In the Bible, or not?" quiz.
- Checked: both files load; quotations were fetched, not typed from memory.
