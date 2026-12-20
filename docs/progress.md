# Progress

Finished work only, newest last. Each entry says what was done and how it was checked.

## 2026-12-17

### Research

- Prior art, Joy-Con browser support and biblical accuracy researched and written up in `docs/research/`.
- Checked: links and licenses fetched by the research agents; items they could not confirm are marked in each document.

### Tooling

- `oxlint`, `oxfmt` and `fallow` installed as dev dependencies with `npm run lint`, `format`, `format:check`, `quality`, `test` and `serve`.
- Checked: every script runs; `fallow --fail-on-issues` exits 0.

### Game shell

- Screen flow in `src/session.js`: title, story slide, how-to card, countdown, duel, result, quiz, finale.
- Keyboard input for two players, host keys, sounds, story path, shared sky of earned stars, session clock.
- Checked: unit tests for the session flow, step building and keyboard input; every screen viewed in Chrome with no console errors.

### Minigames

- (Superseded: replaced by the eight real minigames below; these four old mechanics, race, rock the baby, quick-draw and follow the star, were deleted.) Five mechanics, one file each in `src/games/`: hold still, quick-draw (with optional decoys), race (duel or cooperative), rock the baby, follow the star.
- A round where nobody scores earns no star.
- Checked: unit tests per game for each way to win, ties, timeouts and no change after a result; each game played in Chrome on the keyboard.

### Story and quiz

- Eight beats from Luke 1-2 and Matthew 1-2 with NIV lines copied from Bible Gateway, and an eight-question "In the Bible, or not?" quiz.
- Checked: both files load; quotations were fetched, not typed from memory.

### Accuracy review

- An independent reviewer compared every on-screen quotation with the NIV text and checked the narration and quiz against Matthew 1-2 and Luke 1-2.
- Result: all nine quotations and all eight quiz answers were correct. Four narration wordings were changed (Mary's description, Simeon's age, the angels, the three-gifts explanation).

### Joy-Con input

- Joy-Cons read through WebHID with the vendored `joy-con-webhid` library: any button is the action, tilt steers, shaking gives energy. Keyboard and Joy-Con input are combined, so either works at any time.
- Host keys added: minus connects a Joy-Con, backtick shows a live input readout.
- Checked: unit tests for the motion maths and input combining; the game loads and plays on the keyboard with the Joy-Con code present. Not checked: real Joy-Cons.

### Host guide and polish

- One-page run sheet in `docs/host-guide.md`.
- Night backdrop and player labels on every duel, scene art on how-to cards.
- Checked: all screens viewed in Chrome; 48 tests, lint, format and fallow pass.

### Session length and judged ties

- (Superseded: the plan is now about 44.8 minutes.) Each card has a planned time; the clock shows elapsed time next to the time the host should have reached, and turns amber when behind. The plan totals 40.8 minutes.
- The hold-still game no longer awards a tie automatically: it asks the host to judge, and key 3 awards both players.
- Checked: `test/session-length.test.js` proves the plan fits in 45 minutes, that every story slide and quiz statement can be read aloud in its planned time, and that every duel fits even at its longest. Tie prompt and key 3 viewed in Chrome.

### Full playthrough and input fix

- Key taps shorter than one frame were being missed, so quick-draw could ignore a press. Keyboard and Joy-Con presses are now latched until the next read.
- NIV copyright notice set to the exact wording from Bible Gateway's Copyright tab; quoting limits confirmed on Biblica's terms page.
- (Superseded: the 40.8-minute budget is now about 44.8.) Checked: a scripted run in Chrome played every step in order with all seven duels reaching a real result, 8 stars earned, all 8 path stops lit, the quiz and finale shown, and no console errors. Machine time for the whole flow was 2 minutes 10 seconds, so the session length is set by reading and discussion, which the pace clock budgeted at 40.8 minutes. 53 tests, lint, format and fallow pass.

### Joy-Con calibration

- Tilt axis, tilt direction and acceleration units are no longer assumed: the host presses `[` with the controllers held level and `]` with them tilted right, and steering and shake are measured against those two captures.
- Controller report handling moved to `src/input/joycon-slot.js`.
- Checked: unit tests feed simulated controller reports in the library's own shape, in raw units and on an axis the old code did not expect, and confirm steering reaches -1 and 1, stillness reads 0 energy, shaking reads above 0.9, short presses are caught, and the other half's undefined buttons are ignored. No Joy-Con is paired with this Mac, so nothing was checked on real controllers.

### Independent code review

- A reviewer read all of `src/` looking for crashes, stranded states, wrong outcomes and layout problems. It found no way to crash or strand the session, and six defects, all fixed:
  - Going back to a finished duel deleted its star; results are now kept and only replay clears one.
  - Hold-still counted a steady tilt as movement; only shaking and button presses count now.
  - Both players flinching at once earned two stars; it now earns none.
  - Story text overlapped the star on the longest cards; type sizes were reduced.
  - Keys could stay "held" after the window lost focus; they are released on blur.
  - Mashing or shaking during the countdown carried into the round; inputs are cleared at "go".
- Also: travelers stay fully on screen in follow-the-star, and the last race says it is a team game.
- Checked: new unit tests for each behavior fix; every card measured in Chrome to sit below the star and above the path; 61 tests, lint, format and fallow pass.

### Visual and sound polish

- One always-on night sky with twinkling stars, hills and horizon glow behind both cards and play fields; a silhouette scene for each beat (Nazareth, a sleeping town, Bethlehem, the stable, the fields, the house, the desert).
- Display serif titles, pull-quote scripture, card entrances, a weighted countdown, a ray-and-sparkle burst on wins in the winner's color, earned stars flying into the sky, path stops lighting with a chime.
- Play fields: ring timer, rounded meters, lane tints, mangers, a labelled "soft / just right / too hard" gauge, captions for flinches and early presses.
- Softer synthesized sounds, with cues for a lit stop, a quiz reveal and the finale.
- The guide star is still a plain star. Story and quiz text were not touched.
- Checked: every card type and all five games viewed in play in Chrome with no console errors; all 41 card states measured clear of the star and the path; about 119 frames a second; 73 tests, lint, format and fallow pass. Not checked: sound by ear, reduced-motion mode, full screen on the projector.

### Sound, reduced motion and full screen

- Checked in Chrome: after a key press the audio context is running and tones are scheduled (12 by the end of the first duel); with reduced motion forced on, a duel plays, awards its star and moves on with no errors.
- Full screen: the key reaches the game and the request is made, but Chrome refuses it for automated key presses, so it was not seen working. A refusal is now silent, and the host guide gives Chrome's own full screen as a fallback.

### Measured session length

- Every slide was read aloud by the Mac's speech synthesis at 140 words a minute and timed: all the reading in the session takes 6.6 minutes. All seven duels with their countdowns take about 2.2 minutes (from the scripted playthrough).
- Adding allowances for people (2.5 minutes of rules at the start, readers 50% slower than the synthetic voice, 30 seconds of talk per story, 50 seconds to pick players per game, 15 seconds of cheering, 20 seconds of hands-up and 12 seconds of discussion per quiz statement, 4 minutes to wrap up) gives 33.0 minutes, which leaves 12 minutes of slack inside 45.
- A real-time unattended run in Chrome was tried and abandoned: Chrome throttles a tab nobody is looking at, so duels stalled. That affects only unattended automation, not a session in front of people.
- Not checked: a run with the real group.

### 45-minute limit enforced

- When the host advances into the quiz, the game drops as many quiz statements as needed for the closing card and wrap-up to fit inside 45 minutes. Story slides and games are never dropped.
- Checked: unit tests for on-time, slightly late and very late sessions, and for the session flow honoring the rule.

### Sound signal

- Checked: a sound cue's tone, rendered offline in Chrome with the same envelope the game uses, peaks at 0.156 of full scale and stays above a quiet threshold for about a quarter of a second, so the cues are short chimes at a moderate level.
- Not checked: live audio output and full screen. The automated game tab runs in the background of the owner's Chrome window, where Chrome does not advance the audio clock, and full screen needs a real key press.

### Controller fallback and GitHub Pages

- A second controller path that needs no pairing dialog or motion: any controller Chrome sees (a Joy-Con, Switch Pro, Xbox or PlayStation pad) joins when a button is pressed; tapping gives energy and the stick or direction buttons steer. Keyboard, motion Joy-Cons and button controllers are combined, so players can mix.
- The host guide lists the fallback order for the day.
- `.nojekyll` added; all paths are relative, so the folder can be served from GitHub Pages as it is.
- Checked: unit tests with simulated controllers for seating, steering, tapping and unplugging. Not checked: a real controller.

### Chiptune carols

- Ten public-domain carol melodies, transcribed from scores, with a simple bass, synthesized in the browser (square-wave melody, triangle-wave bass). No audio files and no lyrics.
- Each stage of the story plays a carol on its subject; the mapping and the reason for each are in the host guide. The music is quiet under reading and fuller during a game. Backslash turns it on or off.
- Left out: "Gabriel's Message", because no reliable score could be fetched; the annunciation uses "O Come, O Come, Emmanuel".
- Checked: unit tests for pitch, bar lengths, looping, the stage mapping and the level changes; in Chrome the finale schedules the opening notes of "Joy to the World" (D5, C#5, B4, A4, G4, F#4) and the audio clock advances. Not checked: how it sounds to a person, and note-for-note accuracy of every tune by ear.

### Visual design review

- A design critique of every screen, then fixes: emoji on play fields were drawing half-transparent and are now solid; lanes span the full width; the result banner no longer has a star crossing its words and its rays are quieter; earned stars stay in one row; the how-to card shows each player's keys in their color; "Everyone say" is a small cue before the room line; random sparkles and a doubled star beam were removed.
- Checked: all screens viewed in Chrome with no console errors; the tightest story cards measured clear of the path, and 14 earned stars measured clear of the guide star and the clock; 104 tests, lint, format and fallow pass.

## 2026-12-18

### Pixel stained-glass reskin

- The whole game was redrawn in one art direction: pixel art with stained-glass panes. One 320x180 pixel grid, a fixed palette (a lead color, a light color and 16 glass tones), flat panes divided by dark lead lines, no blur or gradients.
- 27 sprites stored as character grids replace every emoji; nine arched windows, one per story stop, are built procedurally and shown beside each story card. The Magi window shows a house, not the manger.
- Type: Jersey 10 for titles and labels, Atkinson Hyperlegible for narration and scripture, both SIL OFL and vendored with their licenses.
- The story path is a solid band with large labels and three distinct states for done, current and upcoming stops.
- (Superseded: three.js is now vendored and used for the 3D windows, see below.) three.js was tried as a low-poly world, then dropped because it did not match flat leaded panes.
- Checked: every card and all five games viewed in Chrome with no console errors; all cards measured clear of the path band (lowest content 82.9, band top 86.1, in hundredths of frame height); 132 tests, lint, format and fallow pass. Not checked: the projector, and reduced motion in the live page.

### Game explainers with a biblical tie-in

- The card before each game now has a "From the story" pane (a paraphrase of the passage with its verse reference and one line linking it to the game) and three numbered steps on how to play and win.
- Checked: tests that every game has an explainer with a Matthew or Luke reference and three short steps readable in about half a minute; all seven cards measured to fit. Not checked: the paraphrases against the NIV by an independent reader.

### Adaptive pacing

- (Superseded: the help after 15 seconds was removed because no shipped game needs it.) Each game starts easier or harder depending on how far the session is behind or ahead of its plan (two steps each way), and a race or rocking game that drags on gets help after 15 seconds. The host sees "easier games" or "harder games" beside the clock.
- Checked: tests that on-plan games are unchanged, that every game fits its time slot at every level, and the help behavior; forcing each direction in Chrome changed the game timers as expected.

### Declutter, difficulty ratings and control-aware cards

- Every view was simplified: the brick texture, shattered lane glass, full-screen dither on results and most sparkles were removed; the wall and lanes are flat tones; card frames and chips were reduced.
- Each game card shows a difficulty rating (Easy, Medium or Tricky, with pips) and who the game suits.
- The "How to play" steps are worded for what each player is holding: a Joy-Con, another controller, or the keyboard. Any of a player's keys counts as a button press.
- Game explainers were checked against the NIV by an independent reviewer and four wordings corrected.
- (Superseded: the fallow export issue is resolved.) Checked: views looked at in Chrome with no console errors; all cards measured clear of the path band; 157 tests, lint and format pass. Fallow reports one unused export (the microphone) until the shout meter is shown on screen.

### Room shout meter, controller chips and window animations

- "Everyone say" is now a volume meter. After the reading, the host presses Space to cue the room; a loud enough shout, or Chrome hearing a key word of the line, fills the meter and the story moves on by itself. Space again moves on without waiting. Speech recognition listens only while the meter is live. With no microphone the card behaves as before.
- The card before each game shows one chip per player for what they are holding (Joy-Con, controller or keys) and updates when a controller connects.
- Each story window plays a short scripted pixel animation once when its card appears, such as a "!" over Mary when the angel arrives, then settles.
- The controller readout also shows the live room level and whether the microphone and speech recognition are available.
- Checked: in Chrome with a pretend room (`?room=fake`), the meter filled, showed "We heard you!" and advanced by itself; all cards in all phases measured clear of the path band; 210 tests and lint pass. Not checked: a real microphone, real speech recognition, the loudness threshold in a real room, a real Joy-Con.

### Five real minigames

- The one-mechanic micro games for five beats were replaced by minigames of 45 to 60 seconds with build-up and skill:
  - Joseph's dream, "Remember the message": repeat the angel's growing sequence of symbols.
  - Road to Bethlehem, "The long road": side-scrolling walk with rocks and streams to jump across three stretches.
  - Jesus is born, "Rock the cradle": rock in time with a sway that changes tempo, and hush the stable animals.
  - Shepherds, "Night watch": bring straying sheep back to the fold, and be still when the sky fills with light.
  - Escape to Egypt, "Lamp and donkey": co-operative, one player keeps the lamp lit while the other guides the donkey along the lit path, swapping halfway; the only pressures are darkness and dawn.
- Each has its own explainer steps per control type, a difficulty rating and settings scaled by the adaptive pacing. The time plan was re-budgeted (story 90 s, game 150 s) and still fits 45 minutes.
- A survey of party-game mechanics informed the designs; the stillness, Magi balancing and two-doves games it suggested were built in the next entry.
- `npm run serve` now runs a no-cache server, so the browser never shows a stale page.
- Checked: 63 rule tests across the five games; each played in Chrome inside the real game with no console errors; 236 tests, lint, format and fallow pass. Not checked: real controllers, balance with real children.

### All eight beats have a real minigame

- Stay calm (the angel's visit): three rounds of holding still, each scored separately, while the room is allowed to whisper, then cheer.
- Gifts on the road (the Magi): balance gold, frankincense and myrrh on a camel through three stretches of road with bumps and wind, to a house.
- Two doves (Simeon and Anna at the temple, which had no game): press only for the family with a baby and two doves as groups pass the temple gate; decoys get closer to the real family as the game speeds up.
- With eight games the plan came to 46.7 minutes, so the duel slot is now 135 s (the longest game needs about 120 s with rules, countdown and cheering) and the closing slot 4.5 minutes. The plan is 44.2 minutes and a test enforces it.
- Checked: rule tests for each game (266 tests in all); Gifts on the road ran its full 55 seconds in the real game to a result; Two doves was seen mid-game in the real game. Not checked: Two doves to its final result in the real game, real controllers, balance with real children.

### Session length with eight games

- Every story slide and every game card was read aloud by the Mac's voice at 140 words a minute and timed. Each game's running time is its real longest length times 0.9.
- Allowances for people: 2.5 minutes of rules at the start, readers 50% slower than the voice, 30 seconds of talk per story, 25 seconds to pick players, a 3-second countdown, 15 seconds of cheering per game, 32 seconds per quiz statement and 4 minutes to wrap up.
- Result: about 38.7 minutes (stories 9.3, games 16.4, quiz 6.1, start and finish the rest), 6 minutes inside the 45 limit. The planned schedule shown on the pace clock is 44.2 minutes. Still not measured with a real group.

### Consistency and legibility pass on the eight games

- Sprite scale and labels were brought into line across the games: larger main actors, a shared set of drawing helpers for scaled sprites, headings, lane captions and score panes, and a shared scenery module for hills, rocks and progress strips.
- Specific fixes: the road has rounded hills, brook-shaped streams and rocks that show at night, with its progress strip moved up out of the path band; the cradle's sway marker is a lantern instead of a star; the Magi game has rounded hills and a star beside the house; Night watch has full-size fold sheep and a clearer headcloth; Two doves has a larger baby and Simeon in front; Lamp and donkey has a lit dawn; Remember the message shows a symbol in each answer slot.
- Added `?sound=off` to the page address, which silences every cue and the music, for testing without noise.
- Checked: each game viewed in at least two states; the road, Two doves and Night watch viewed again in the real game; 268 tests, lint, format and fallow pass. Not checked: reduced motion, real controllers, real children. Known weak: the road's travelers are still about half the lane height, because a larger group would need a new, taller sprite.

### Host guide and road travelers

- The host guide was rewritten for the eight games, the shout meter and its microphone permission, the controller chips, adaptive timing and silent rehearsal. Four stale statements were corrected (the old "too close to call" advice, the old help-after-15-seconds line, "no internet needed", and the tune count).
- The road's travelers are a new combined sprite about 70% of the lane height (was about 50%), with the jump lowered so the head clears the lane top.
- Checked: the road viewed in the real game walking and mid-jump with no console errors; 268 tests, lint, format and fallow pass.

### Final in-browser checks

- Two doves ran to its result in the real game (52 seconds, with a locked-out player, the right family, decoys and Simeon on screen); the road's stumble and jump states were seen with the larger travelers.
- Every card in the session was stepped through in the real game with no console errors; the lowest content on any card ended at 82.0% of the screen height against the path band at 86.1%.
- Not checked: Joy-Cons on real hardware, a real microphone and speech recognition, sound by ear, full screen on the projector, and a run with real children.

### Help, debug, overrides, pre-flight and sprite actors

- Pre-flight check (P): keyboard, Joy-Con and controller per player, microphone with a live level bar, speech recognition, sound test and full screen, with one verdict line. A silent rehearsal with `sound=off` still counts as ready.
- Help screen (H) with every key and plain "if something goes wrong" advice; debug panel (Shift+D) to jump to any card, pin the difficulty (Shift+L), see live state, restart behind a second press, and copy a report.
- More ways to move on: PageDown and Enter advance, PageUp goes back, a click advances on cards but never during a game, Space in the countdown starts the game, a stuck game ends itself shortly after its longest length, and an error inside a game shows a plain message and the session keeps running.
- Every figure in the nine story windows and the eight games is now its own small animated actor (bob, sway, hop with squash, nod, card-turn flip, entrances, walk, startle, dithered shadows), in whole pixels only; idle motion is 1 to 2 pixels, one step every 0.4 to 0.8 seconds.
- Checked: all gates (333 tests); help, debug and pre-flight screens in Chrome; the actor layer compared against the previous build in the same browser (39.9 ms against 39.5 ms per frame on the title, 39.9 against 38.5 on a story window; this test Chrome window is throttled to about 30 fps, so the comparison, not the absolute number, is the result). Not checked: reduced motion in the live page, the stuck-game timeout and an error thrown inside a game's update in the browser, a real clipboard copy, real controllers.

### 3D windows (pixel-grid 2.5D)

- The story windows, title and finale included, can be drawn by a three.js stage (`src/stage3d/`, three.js 0.170 vendored in `vendor/three/`): the glass is split into far sky, mid hills and near ground, each figure is its own card with its shadow, the wall and arch are the front layer, and the camera sways up to 3 pixels and glides along the wall between stops. Two light shafts fall from the star and a few dust motes drift.
- Everything is drawn at 320x180 with nearest-neighbor textures on whole pixels, and a final pass snaps every pixel to the palette, with Bayer dither where light falls between two colors. Reduced motion has no sway and no glide.
- It is the default. `?stage=2d` or Shift+V switches to the flat windows; the flat windows are also used, silently, when three.js or WebGL is missing (`?webgl=off` pretends so), when the WebGL context is lost, or when a default-on stage runs under 20 frames a second for 3 seconds while a window is shown. Games, cards, the path band and the HUD are unchanged.
- Checked in Chrome: at rest with the light off, all nine windows are pixel-identical to the flat ones (0 of 57,600 pixels differ); with shafts and motes 0.63% to 0.80% differ. Over 630 frames of glide and sway no pixel was off the palette, before or after the snapping pass. Frame time on a story card was 10.0 ms in 3D against 10.1 ms flat. 375 tests, lint, format and fallow pass.
- Not checked: the projector Mac's graphics, a real lost WebGL context, the slow-frame fallback in a real browser (tests only), reduced motion in the live page. One page load during testing came up blank and did not recur in six further loads.

### 3D windows: context loss and calm motion

- Follow-up to the 3D windows entry above, which describes the stage and its default.
- Forced WebGL context loss in Chrome: the flat windows took over immediately and the story continued with no errors.
- Reduced motion is checked live: `?motion=calm` (new) or the Mac's Reduce motion setting gives still windows (1 distinct frame over 4 seconds against 8 normally); the road game still plays. The host guide now warns that Reduce motion on the presenting Mac makes the game look static.
- Checked: eight page loads in a row all drew the window with no console errors; 379 tests, lint, format and fallow pass. Not checked: the projector GPU, the automatic slow-frame fallback in a browser.

### Unexplained blank page found and fixed

- Stress test: six copies of the game loading at once showed about 3 failures in 24 (a page with the card text missing and 93 files loaded instead of 96). Cause: Python's built-in web server queues only 5 pending connections, and a page requests about 96 files at once, so some requests were dropped. This very likely explains the blank loads seen earlier.
- Fix: `npm run serve` now runs `tools/serve.py`, a threaded server with a backlog of 256 (and no-cache headers). Same stress test: 18 of 18 pages loaded fully, each with 96 files.
- Safety net: if the game has not started within 8 seconds, the card says "The game did not finish loading. Press Cmd+Shift+R to reload" (checked with the main script removed; a normal load never shows it). GitHub Pages is not affected.
- The host guide covers what to do if the screen is blank. Checked: 379 tests, lint, format and fallow pass.

### Slow-frame fallback and the fixed server

- With the page deliberately overloaded in Chrome (70 ms of busy work per frame for 6 seconds) the default 3D windows switched to the flat windows by themselves, stayed flat when moving between cards, and the story continued with no console errors.
- The server on port 8000 was restarted on the patient `tools/serve.py` (backlog 256, no-cache headers), confirmed by its response headers.
- Still not checked: the projector GPU, real controllers, the microphone and speech recognition, sound by ear, and a run with real children.

### Adversarial review and fixes

- Six independent reviewers (spec compliance, runtime correctness, the eight minigames, performance, maintainability and documentation, security and deployment) traced and reproduced defects; the fixes were made with a test that fails without each one.
- Core fixes: speech recognition no longer restarts in a loop, restarts within a card after a quiet spell, pauses when the tab is hidden or an overlay is open, and ignores stale errors; the microphone can be retried and is released on page close; skipping a card no longer raises difficulty; a failing sound or view can no longer freeze the picture or blank the games; Cmd combinations are left to the browser; the music scheduler survives a hidden window; the 3D stage frees its resources and retries once after a slow spell; the dev server binds to localhost only; vendored licenses documented.
- Game fixes: the road needs a landing and a pause between jumps and has a gentler catch-up; hushing with nothing to hush stirs the baby; Remember the message uses a lamp instead of a star and shorter sequences at easier levels; fallen gifts cost real time and a held key can pick one up; Two doves late rounds and Night watch's last light were made fairer; shared helpers moved to `src/games/blend.js` and `src/games/inputs.js`.
- Game feel: each game reports its key moments; the loop plays a quiet cue, a stepped screen shake on the play area (none under calm motion) and a controller rumble (Joy-Con and standard gamepads). Rumble was tested only with fakes.
- Scoreboard ceremony before the closing card (stars per seat, crowning line, and always "Together you lit N stars"), and an optional "Statues at night" whole-room bonus round after Night watch; late sessions drop the bonus, then quiz statements. The plan is 44.8 minutes.
- Checked: 519 tests, lint, format and fallow pass; every card kind reached in the real game with no console errors. Not checked: rumble and sound by ear on real hardware.

### Cleanup pass

- The four old games (race, gentle, draw, steer), their tests, registry entries, rubber-banding help in `src/pacing.js`, the session's `adjustInputs` hook, `fillDithered` and four unused sprites were deleted. Shout and Joy-Con slot comments became constant names (`UNTUNED_...`). The quiz item about the angels now reads "The angels praised God and said, ..." and is in the Bible. A top-level `README.md` was added and the host guide lists every URL flag.
- Checked: tests, lint, format and fallow pass; every card stepped through in Chrome.

### "Everyone say" is on by default

- The shout phase used to start only if the microphone was already listening; when it was not (permission unanswered, denied or dismissed), Space silently skipped past the meter. Now Space on a story card always cues the room, the meter and speech check always run, and a missing microphone is shown on the card ("Microphone is off. Press P then M and click Allow, or press Space to move on") and on the title screen.
- The microphone is requested as soon as the page opens, so the prompt is answered before the session; every later host key press retries and wakes the audio context if it was suspended.
- Checked: denied microphone in a sandboxed frame (notice shown, Space moves on); pretend room (hint, meter fills, "We heard you!", moves to the game card); 492 tests, lint, format and fallow pass. Not checked: a real microphone and real speech recognition.

### Word-choice pass

- Replaced words that were sinister, unfamiliar or inaccurate in player-facing text: "Creep..." in the bonus round is now "Tiptoe..." (the shepherds "hurried"); "Flinch and you lose" is now "If you move, you lose"; "Rock the cradle" is now "Rock the baby" (Luke says manger); "Magi" in story, quiz and explainer text is now "wise men" (kids know it).
- The quiz verdict no longer says "Not in the Bible" for everything: it now says "In the Bible", "The Bible doesn't say" (for traditions the text is silent about, such as three wise men or a donkey) or "The Bible says something different" (the wise men did not find Jesus in the stable).
- A test fails if player-facing strings use words that sound sinister, babyish or unkind (creep, flinch and similar).
- Checked: 496 tests, lint, format and fallow pass; the longest card now ends at 84.1% of the screen height against the path band at 86.1%.

### Stuck-game reminder

- If neither player gives any input for 10 seconds during a duel, the game pauses and the how-to card comes back with "Let's try again! Here is how to play." Space carries on from where the game was. The pause does not count toward the game's time limit.
- It also pauses after 15 seconds of no progress, even if players are pressing: each game reports a `progress()` number (road and gifts: distance; Echo: rounds and correct entries; Rock the baby: seconds in time with the lullaby; Night watch: sheep brought home; Two doves: right families welcomed; Lamp and donkey: distance walked with the lamp lit and on the path).
- Stay calm is exempt, because doing nothing is how you play it. The bonus round is host-judged and is not paused.
- Checked: 4 new session tests (pauses when idle, input keeps it going, resumes on Space, Stay calm exempt); 502 tests, lint, format and fallow pass. A random-mashing bot never stalled road or gifts for more than about 2 seconds; it stalled Rock the baby, Night watch and Two doves longer than 15 seconds, which is the intended pause for random play. Not checked: in a browser, or with real Joy-Con tilt noise (a resting Joy-Con that drifts above 0.05 would never count as idle).

### Motion-first games

- New `swing` input: a Joy-Con flick, or a fresh button or action-key press. Keyboard and controller players make the same moves with a key.
- The long road: flick to jump; three clean jumps in a row give a speed boost; "Get ready... Jump!" cues before each obstacle.
- Gifts on the road: flick after a bump to brace, and to scoop a fallen gift; three good braces give a boost.
- Night watch: tilt to aim a crook and flick to hook a straying sheep; streaks lengthen the reach and later hook sheep on both sides.
- Two doves: wave with a flick; streak bonus, a golden family worth three, and a point for a player far behind.
- Rock the baby: perfect rocks build a combo with a "Sweet dreams!" bonus; hush with a flick.
- Lamp and donkey: flare with a flick; a shared "Team spirit" meter gives a "Together!" burst; the halfway swap is celebrated.
- Remember the message: the middle symbol is a flick; rounds in a row score double.
- Checked: 532 tests, lint, format and fallow pass; bot simulations ended every game within its time limit. Not checked: in a browser, or the flick threshold on real Joy-Cons (`SWING_G_PER_SECOND` in `src/input/motion.js`). Bots show a large skill gap in Two doves and Gifts on the road, and equal road bots finish level.

## More of the story in every slide

- Every story slide now has an "Also in the story" line: Elizabeth and Mary's song, Immanuel, the census, the shepherds' news and Mary treasuring it, naming Jesus and Anna, the wise men in Jerusalem and Herod's priests, and the return to Nazareth. It is plain narration with a reference, not shown as NIV.
- Two quiz statements added (Elizabeth, naming Jesus); each quiz slot is 40 s, so the 45-minute plan is unchanged.
- Verified: 532 tests, lint, format, fallow clean; slides checked on screen, including the longest.

## Three more story beats

- New story-only beats (60 s each, no game): Zechariah and Elizabeth (Luke 1), Mary visits Elizabeth and sings (Luke 1), and the wise men ask for the king in Jerusalem (Matthew 2). The path now has 11 stops with shorter place names.
- Their scripture card says "Read this part aloud from the Bible" with the NIV reference, because the NIV wording could not be copied verbatim from a source.
- Time kept at 44.8 minutes: story slides 80 s, title 160 s, quiz back to 8 statements.
- Verified: 532 tests, lint, format, fallow clean; first new slide and the 11-stop path checked on screen.

## Buffer time

- Planned session now 40.7 minutes (was 44.8) so a slow room has about four minutes in hand. Story slides 70 s (story-only beats 50 s), title 140 s, quiz down to 5 statements. Slide text trimmed to fit. The late-running logic still drops the bonus round and quiz first.

## Adversarial review fixes

- Four reviewers (fun for every age, games, accuracy, running it live). Fixed: swing threshold raised to 10 g/s (still unverified on hardware), easier Remember the message (starts at 2 symbols, slower), "before dawn" and "glory of the Lord" wording softened, Simeon room line now "Thank you, God!", Zechariah's silence explained, shorter read-aloud passages for the story-only cards, an innkeeper quiz statement, larger notice and side-line text, host guide timing table and card counts corrected.
- Not changed, noted for the host: the star appears outside Matthew 2 as the narrator's viewpoint by design; clicking advances cards (kept as a host convenience); Joy-Con dropout does not pause the game; the pace clock assumes the title takes 140 s.

## Keeping the little ones engaged

- Cheer bar: while two players duel, the room's loudness (microphone) fills a "Cheer!" bar at the top. Each fill is a cheer: both colors burst with sparkles and the count shows (x2). It gives everyone not playing a job. Needs the microphone; without it, the bar simply stays empty. How-to card now says "Everyone else: cheer for your color!".
- Story-only cards have an "Everyone do" action (zip your lips for 5 seconds, jump for joy, point to the star) so the room moves instead of only listening.
- Verified: 533 tests, lint, format, fallow clean; cheer bar and sparkles seen on screen with a pretend room.

## Polish pass on every game

- All eight duels: every good, big and missed moment now sparkles in that player's lane, at the place it happened (player color for good, ruby for a miss). Off in calm-motion mode. Events carry an optional `x`.
- The long road: the obstacle to jump glows while "Jump!" shows; a player far behind gets up from a stumble in 0.6 s instead of 1 s.
- Gifts on the road: when the load leans far, "Go left!" or "Go right!" and a large arrow show which way to tilt.
- Night watch: "Be still" shows at every light, not only the first.
- Two doves: "+1", "+3" shows beside the score after a welcome, so streak, golden and comeback points can be seen.
- Stay calm: between rounds each lane says "Steady!" or "Moved!".
- Rock the baby: the player's marker glows while in time with the lullaby.
- Remember the message: the heading says "Watch" (the message is shown, not spoken) and the middle button says "flick", matching the how-to card.
- Lamp and donkey: team boost and the halfway swap sparkle for both players; the low-oil hint says "Lamp is low: shake or tap!".
- Statues at night: Bethlehem stands on the horizon as the place to reach.
- `showCheer` in `src/views.js` was split in two because the quality check was failing on it before this pass.
- Assessment of further minigames is in `docs/ideas/more-games.md`: none before Sunday.
- Verified: 546 tests, lint, format and fallow pass. Seen on screen in a silent tab by drawing each game directly: the road glow, the gifts arrow, the Stay calm verdicts, the Two doves "+1" and the Statues town. Not checked: the sparkles during a live duel in the browser, the Rock the baby glow, the Night watch reminder on screen, or anything on real Joy-Cons or the projector.

## Carols with a beat

- Every carol now has two arrangements, chosen by the moment. Story: the carol as written, original tempo, held bass, no drums (story, how-to and result cards, the finale). Game: 20 to 50 percent faster, a drum track (kick, snare and hi-hat made from a sine sweep and filtered noise), a bass that bounces root, octave and fifth, and a shorter, accented lead (countdown, games, bonus round, quiz, scoreboard, title).
- Six grooves in `src/music/arrangement.js` (march, shuffle, twoStep, gallop, sway, lullaby); each tune names its `groove` and `gameBeatsPerMinute` in `src/music/tunes.js`. The march and shuffle kicks are syncopated; God Rest Ye Merry, Gentlemen swings. Drums and bass are generated from the written bass, so loops stay seamless and tunes with a pickup keep the kick on beat one. Melodies are untouched.
- The carol restarts from the top when the arrangement changes (for example at the countdown and at the result).
- Not done: in-key stingers and ducking the music under sound cues. The existing win, miss and countdown sounds are unchanged.
- Verified: 567 tests (new: transposing, swing, drum hits, arrangement data for all ten tunes, drum scheduling with a fake audio context, arrangement choice per moment, a mix bound far below clipping), lint, format and fallow pass.
- NOT heard by ear, and not run in a browser. Listen at rehearsal for:
  - drum loudness against the melody (`KICK` and `NOISE_DRUMS` volumes in `src/music/player.js`), and whether the kick is audible at all on the projector speakers;
  - game tempos (`gameBeatsPerMinute`), above all We Three Kings at 288 and Silent Night at 156;
  - whether the swing on God Rest Ye Merry, Gentlemen suits it (`swing` in the shuffle groove; remove it for straight time);
  - whether the bouncing bass fifth sounds wrong under any chord;
  - whether the title with a beat is welcome, or should be gentle (`KINDS_WITH_A_BEAT` in `src/soundtrack.js`);
  - the restart of the carol at the countdown and at the result card;
  - overall level: master levels are unchanged, but drums add energy.

## Two optional extra games

- A beat can now carry `extraGame`. `buildSteps` turns it into a duel step with `optional: true`, placed after the beat's story, game and bonus round. Every duel step now names its own `game` and `explainerId`, so the session, how-to card and debug picker no longer read `beat.game`.
- Leap for joy (`src/games/leap.js`, after Mary visits Elizabeth, Luke 1:41-44): shake to fill a joy meter, flick when the heart glows to leap. First to a full meter and three leaps wins; at 35 seconds the most joy and leaps wins. A leap outside the glow costs nothing, because hard shaking can set off a flick on a Joy-Con.
- Go and tell (`src/games/tell.js`, after the shepherds, Luke 2:17-18, 20): shake to run along a Bethlehem street of eight doors, flick at a door to light its windows. Lit windows stay lit; most lit wins; equal is shared. It ends when both reach the end or at 35 seconds.
- Catch-up: the player behind fills or runs up to 15 or 12 percent faster, and in Go and tell reaches a door from farther away.
- Planned at 100 seconds each. The full plan is now 44 minutes; the steps that are never dropped take 33.7 minutes.
- Skipping: `isOptional` covers extra games. A card is kept if the plan fits once the extra games still to come are left out, so extra games are given up before story-only cards, the bonus round or the quiz. On plan, a 9:15 start with `?endby=9:50` drops both; a 9:00 start plays both.
- Cards dropped for time no longer count as being ahead of the plan, so a short session does not make the games harder (`movedOffPlan` in `src/pace-clock.js`, called from `chooseNextStep` in `src/main.js`).
- Scoreboard: `gamesToShow` leaves out an optional game with no result; the grid takes its column count from the games shown. A beat's stop on the path lights without waiting for its extra game. The music keeps the parent beat's carol; no music file changed.
- The extra games are not scaled by adaptive difficulty.
- Verified: 622 tests, lint, format and fallow pass. New tests: both games with scripted players, feel events, robustness, step plan, skipping at 35 and 45 minutes, scoreboard with dropped games, session with an optional duel, debug picker labels, explainers.
- Seen in a silent browser tab (`?sound=off&room=fake`) with scripted key presses: both how-to cards, both games played to a result, the glow, the door cue, lit windows, the debug picker entries, and the scoreboard with one extra game played and one left out.
- Not checked: real Joy-Cons (above all whether hard shaking sets off flicks, which would light every door in Go and tell), the projector, a real first grader against a teen, and a live `?endby` run against the wall clock.

## Opus review fixes

- `?endby` now keeps a 3-minute safety margin (a 9:15 start with `endby=9:50` plans to finish by 9:47). The Opus review found it previously planned to end at exactly 9:50.
- Stay calm no longer rumbles the Joy-Cons at the start of a round; the Remember the message reset hint reads "Back to the middle" (so keyboard players are not told to tilt); Leap for joy only thuds on a missed glow once the meter is full.
- Known, not changed: in Go and tell a keyboard player tapping W can light every door, and hard Joy-Con shaking may fire flicks (tie risk; both extra games are dropped at a 9:15 start); the 0 key skips without the time check; the face test covers a fixed list of figures.

## Session timing model

- Modeled the whole session as a host would run it: read-aloud at 2 words a second over the real card text, about 8 seconds for each room line, about 20 seconds to pick and seat two players, the 3-2-1, each game's play time from runs with test players, about 12 seconds for the star, about 40 seconds for the room to line up for Statues and sit down again. A throwaway script; not committed.
- Plan changes in `src/steps.js`: title 140 to 120, duel 135 to 130 (modeled 106 to 127), bonus 70 to 130 (it was under-planned by a minute), closing 210 to 120. The closing now assumes about 90 seconds of closing words instead of 3 minutes: the one cut to the required plan, and no game or story beat was dropped. Required steps: 33.7 to 31.2 minutes, so with the 3-minute margin they fit a 9:15 start.
- Drop order when late is now extra games, bonus round, quiz statements, story-only cards (`KEPT_LONGEST_WHEN_LATE`). A card stays if it fits with the later cards that are kept longer than it.
- The 0 key now goes through the same time check as Space (`skip` in `src/session.js`); `skipOneCardByHand` in `src/main.js` records only the hand-skipped card on the pace clock, so the skew is not counted twice.
- Modeled ends with `?endby=9:50`: 9:15 start ends about 9:46 smooth, 9:48 with a fifth slip, 9:53 with two fifths slip (every optional card gone, the required steps alone overrun). 9:00 start: 9:38, 9:45, 9:47.
- Not changed: the shout wait, the 1.2-second pause after a good shout and the result banner (it waits for Space); none of them wastes time.

## Session fuzzing and end-by safety

- New `test/session-fuzz.test.js`: 1,200 seeded runs (mulberry32) drive the real step plan, real games, the Statues bonus and the real pace clock with random host keys (advance, skip, back, jump, restart, replay, award, fail), random inputs for both players, random room levels, tiny, zero, negative, NaN and very large frame times, and 45-minute or random end-by limits. After every action it checks the phase, step index, numbers, results, stars, renders the snapshot through `src/views.js` with a small fake DOM and draws the game on a recording canvas stub; at the end of each run, advancing must reach the closing card. About 1.5 seconds.
- Fixed: a negative or NaN frame time reached the games (Cradle crashed on a negative one), and a NaN room level stuck the shout and cheer meters at NaN. `tick` in `src/session.js` now treats both as 0.
- Fixed: restarting kept the cheer count from the run before.
- Fixed: an `?endby` time already past, or under 10 minutes away when the page loads (for example `endby=9:50` meant as 9:50 in the evening), made every remaining game a last-resort skip. It is now ignored and the plan is 45 minutes. The title card says what the end-by time does: "Finishing by 9:50: about 32 minutes", or "Ignoring endby=...".
- Known, not changed: the deadline is checked once, at page load; a host who waits on the title card until the deadline is close gets the late-running skips. Going back to a finished duel makes a fresh game for its result screen.

- Added an optional host window (`host.html`, `src/host-view.js`, `src/host-link.js`, `src/host-status.js`). The game window publishes its status twice a second over a BroadcastChannel and runs a fixed list of commands the host window sends. Verified with the game and host in two Chrome tabs: Next on the host moved the game to the first story card and the host showed its narration; unit tests cover command routing, ignored unknown and inherited names, and the status text.

- Added the story map (peeks 7 seconds per stop), the winner's star flight, the room boost (Road, Leap, Tell report per-player progress), the comeback double star on Gifts on the road (the last competitive required game; Lamp and donkey is shared so it cannot be the one) and star-driven light motes. Verified in Chrome: map peek and fade, the "Double stars for Blue!" line with Gold four stars ahead. Not verified in a browser: the star flight, the room boost end to end, the double-star row on the scoreboard.

## 2026-12-19: host script

The host window now shows a read-aloud script per card: host patter, NIV passages copied verbatim from Bible Gateway (optional parts marked), a question for older kids, an action for little ones. Verified: tests (a test checks each story card's NIV line sits inside its reading), lint, format, fallow, and the host window in Chrome.

## 2026-12-19: host asides, clock and opening and closing moments

The host window data now carries "By the way" notes and "Say it like" pronunciations for each card (`src/host-asides.js`), an optional opening song, collect and open prayer on the title card, and a closing collect, open prayer and song on the finale. Story steps report reading seconds (core and all) and the status carries the time left (`sessionSecondsLeft` in `src/deadline.js`). Title and closing are now planned at 140 s each, so the full plan is about 43.2 minutes and the never-dropped steps add up to 31.8 minutes. Verified: new tests for `sessionSecondsLeft`, asides coverage, the collect, reading seconds and the status fields; steps tests moved by the plan change; lint, format and fallow.

## 2026-12-19: end time can be changed from the host window

- Done: the host window has an end-by box (time field, plus or minus 5 minutes, no end time) that changes the game's deadline live. It also lists the cards that will be dropped if the host moves on now (`stepsDroppedFrom`). `createEndBy` in `src/deadline.js` holds the changeable end time; a time set by the host is never ignored for being close, only a URL time is.
- Verified: 698 tests, lint, format and fallow clean. In Chrome, setting a time 40 minutes ahead listed the extra games and the bonus round as dropped; the nudge and the clear button worked.
- Not checked: a real 9:50 countdown against the wall clock.

## 2026-12-19: story and how-to cards split into screens

- Done: a story card is now 3 or 4 screens (the telling, the Bible reading, "also in the story" when there is one, then the room line). A game's how-to card is 2 screens (its story and why, then how to play). Space turns the screen, and the left arrow turns back one screen before leaving the card. The game map no longer covers game cards. The host window says "screen 2 of 4". `src/pages.js` holds the screen counts; the session holds the current screen.
- Verified: 704 tests, lint, format and fallow clean; looked at each screen of one story card and one game card in Chrome.
- Not checked: the extra presses per card (about 3 per story card and 1 per game) against real pacing; the bonus round and the other 12 cards by eye.

## 2026-12-19: review fixes (time fit, back key, accuracy)

- Plan: title and closing are planned at 180 s each (song and prayers need the room). Three lesser games (Remember the message, Two doves, Lamp and donkey) are now droppable, after the extra games, bonus round, quiz and story-only cards, so a late 9:15 start loses them instead of the next game in line. Modeled at 9:15: 7 of 10 games on plan, 5 with a fifth slip.
- Screens: the "everyone say" screen is gone (its line is on the shout screen), so a story card is 2-3 screens. Back now returns from the shout to the telling, from a game in play to its how-to screen, and from a card to the card the host came from, opened on its last screen.
- End-time box: set with Set or Enter, not while typing; past times and times under 2 minutes away are ignored.
- Accuracy: no "stable" or "two doves" stated as scripture, Zechariah speaks when the baby is named, Mary "praised God", no age for Simeon. The title card no longer plays the drum-beat carol.
- Not checked: the host guide still has older numbers in the pacing prose in places; real reading times.

## 2026-12-19: visual pass

- Done: full NIV text on every story screen; each scene has its own color mood on the card frame, kicker, quote rule and path stop; stained-glass card frame with corner jewels; band-wipe between cards; how-to screens with a hero sprite, roundel step numbers and keycaps; path stops show a beat icon; boxed countdown replaced by large outlined digits, a green Go with a burst; winner ribbon with the losing lane dimmed; animated title with shooting stars; scoreboard crown delayed until the medallions land, with a gold/blue tug bar; quiz verdict stamp; shout meter gradient and sound arcs; finale snow over the window only. `?motion=calm` now reaches the CSS. Sparkles no longer cover card text; the shout hint no longer overlaps.
- Verified: 714 tests, lint, format and fallow clean; looked at the title, story, Bible reading, how-to and result screens in Chrome, and every card for text overflow.
- Not watched running: the Go flash, tie and no-winner ribbons, scoreboard reveal, finale snow and star flights.
