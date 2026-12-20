# Follow the Story: Host Guide

Run sheet for one session of 35 to 45 minutes. Keep this page open or printed.

## Before the session

- [ ] Plug in the laptop.
- [ ] Open Terminal. Go to the project folder.
- [ ] Type `npm run serve` and press Return. Leave this window open.
- [ ] Open Google Chrome. Go to http://localhost:8000
- [ ] Internet is not needed to play. It is only used by the "Everyone say" speech listening (see "How each round runs").
- [ ] If the screen looks wrong after an update (for example a tiny picture in the corner), press Cmd+Shift+R in Chrome to reload fully.
- [ ] Check the Mac's setting System Settings > Accessibility > Display > Reduce motion is OFF. When it is on, the game deliberately shows still pictures (no animation, no glide) and can look broken. To rehearse that calm mode on purpose, open the page with `?motion=calm`.
- [ ] Press the equals key (=) for full screen. If that does nothing, use Chrome's own full screen: View > Enter Full Screen.
- [ ] Ten minutes early, press P for the Pre-flight check (see below).
- [ ] Test once: press Space, check the clock appears, check both player keys work.
- [ ] When Chrome asks to use the microphone (as soon as the game opens), click Allow.
- [ ] Pick two players for each game (see the game table). Aim for everyone to play about twice.
- [ ] Set out jingle bells for the infant.
- [ ] Turn the sound on.

### Pre-flight check

Press P to open a one-screen check of every input: keyboard, Joy-Cons, other controllers, microphone, speech listening, sound and full screen. Each line shows OK, CHECK or MISSING and says in plain words what to do. Open it ten minutes before the children arrive. The game keeps running underneath, and the host keys (minus, `[`, `]`, `=`) still work, so connect and calibrate while you watch it. Inside it, press M to ask Chrome for the microphone, T to play a test chime and B to buzz each connected controller. The last line says READY or NOT READY. Press P again to close it.

### Rehearsal

- Try the whole session silently, for example during a meeting: run `npm run serve`, then open `http://localhost:8000/?sound=off`. Every sound and the music are off.
- To hear the sound and the carols, open the page without `?sound=off`.
- If the screen looks wrong, press Cmd+Shift+R to reload fully.
- Add `?stage=2d` to use the flat story windows, or `?stage=3d` to use the 3D windows (the default).
- Add `?webgl=off` to pretend the computer cannot draw 3D, so the flat windows are used.
- Add `?room=fake` to pretend the room shouted, so the shout meter fills without a microphone.
- The 3D windows switch themselves off if the computer is too slow, and Shift+V turns them on or off at any time.
- In rehearsal, press the backtick key (`) to see the room level, and shout the room line to check the meter fills.

## Host window on the laptop (optional)

With the game on the projector, open `http://localhost:8000/host.html` in a second Chrome window on the laptop screen. It shows a clock card with the current time and the time left (until the end-by time, or out of 45 minutes), the current and next card, the time against the plan, stars, controller and microphone status, and for story and quiz cards what to read or the answer. Buttons: Back, Next, Skip card, Gold wins, Blue wins, Both win, Replay round, Music on/off, Restart (asks twice), and a list to jump to any card. It talks to the game window through the browser, so both windows must be in the same Chrome profile on the same address (`localhost:8000`). The keys below still work in the game window. Closing the host window changes nothing in the game.

## New touches

- Story map: at the start of each story stop a small map of the Holy Land peeks over the window for about 7 seconds. Gold dots show the road travelled, a star marks where we are and a ring marks the next stop.
- Winner's star: after a win, a star flies from the winner's lane up to the earned-stars row.
- Room boost: while Road, Leap for joy or Go and tell is running, each time the room's cheer bar fills, the player who is behind gets a 3-second speed-up and "Room boost!" shows. The leader never gets one.
- Comeback: a player two or more stars behind before Gifts on the road sees "Double stars for ..." on its card, and earns two stars if they win it. It adds no time.
- More light motes drift in the story window as stars are earned.

## Keys

Host keys (for you):

| Key                    | What it does                                                                                                                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space or Right arrow   | Next screen. A story card has 2 or 3 screens (telling, Bible reading, sometimes a side note), then Space cues the room. A game card has 2 screens, then Space starts the countdown. Quiz card: show the answer. |
| PageDown or Enter      | Next step, like Space. Most presenter remotes send PageDown.                                                                                                                                                    |
| Click                  | Next step, like Space, on story, game, result and quiz cards. Clicks do nothing during the countdown, a game or the bonus round.                                                                                |
| Space in countdown     | Start the game at once, without waiting for 3-2-1.                                                                                                                                                              |
| Space on a paused game | If neither player does anything for 10 seconds, or nothing moves forward for 15, the game pauses and shows how to play. Space carries on.                                                                       |
| Left arrow or PageUp   | Back one card.                                                                                                                                                                                                  |
| 1                      | Gold wins this game (you decide).                                                                                                                                                                               |
| 2                      | Blue wins this game (you decide).                                                                                                                                                                               |
| 3                      | Both players win this game (you decide).                                                                                                                                                                        |
| 9                      | Replay this game from the start.                                                                                                                                                                                |
| 0                      | Skip to the next card. Works on any card, including story cards.                                                                                                                                                |
| =                      | Full screen on or off.                                                                                                                                                                                          |
| - (minus)              | Connect one Joy-Con. Press once per controller.                                                                                                                                                                 |
| [ then ]               | Calibrate Joy-Cons: `[` while held level, `]` while tilted right.                                                                                                                                               |
| P                      | Pre-flight check on or off. Inside it: M asks for the microphone, T plays a test chime.                                                                                                                         |
| B in pre-flight        | Buzz every connected controller once, to check rumble. Each controller should buzz.                                                                                                                             |
| ` (backtick)           | Show or hide the live readout: controllers, and the room level, microphone and speech. For testing.                                                                                                             |
| \\ (backslash)         | Music on or off.                                                                                                                                                                                                |
| H                      | Help screen on or off: every key, and what to do if something goes wrong.                                                                                                                                       |
| Shift+V                | 3D windows on or off. Switch them off if the story windows look wrong or the screen is slow.                                                                                                                    |
| Shift+D                | Debug panel on or off (needs Shift, because D is a player key). Inside it, see "If you get stuck".                                                                                                              |

Player keys (for the two players):

| Player | Left | Right | Action (press, or tap fast to shake) |
| ------ | ---- | ----- | ------------------------------------ |
| Gold   | A    | D     | W                                    |
| Blue   | J    | L     | I                                    |

For shaking games, tapping any of the player's three keys counts.

## Joy-Cons (optional)

The keyboard always works. Joy-Cons add shaking and tilting.

1. Pair each Joy-Con with the Mac first: hold the small sync button on its rail until the lights run, then choose it in System Settings > Bluetooth. Pair one at a time.
2. In the game, press the minus key (-). Chrome shows a list. Choose the Joy-Con and click Connect.
3. The first Joy-Con connected is Gold. Press minus again for the second; it is Blue.
4. Press the backtick key (`) to see the live readout.
5. Calibrate. Both players hold their Joy-Con flat and still: press `[`. Then both tilt to the right, as far as feels comfortable: press `]`. The readout shows "calibrated" for each player.
6. Check the readout: tilting right makes "steer" go up to 1, tilting left down to -1; holding still gives "energy" 0; shaking pushes it toward 1.
7. Each player holds one Joy-Con sideways. Any button is the action button. Calibrate again if a player changes how they hold it.

After the session, re-attach the Joy-Cons to the Switch to pair them with it again.

Joy-Con support has not been tested on real controllers yet. Try it before Sunday. If it does not work, use the keyboard.

## If the Joy-Cons will not connect

Work down this list. Each step needs nothing from the one above it.

1. **Motion did not connect (the minus key shows no Joy-Con, or the readout never says "motion connected").** Leave it. Have each player press any button on their Joy-Con. If the readout shows "buttons connected", play that way: tap fast instead of shaking, use the stick instead of tilting.
2. **Any other controller.** A Switch Pro, Xbox or PlayStation controller plugged in or paired works the same way: press any button to join. First to press is Gold, second is Blue.
3. **No controller works.** Use the keyboard: Gold A, W, D and Blue J, I, L. Everything in the session works on the keyboard.
4. **Stay calm without motion.** Buttons and keys cannot feel a wobble, so the card says "Hands off!". Any press counts as moving. If nobody moves, both win the round, so ask the players to keep still and judge by eye if you like (press 1, 2 or 3).

You can mix: one player on a Joy-Con and one on the keyboard is fine. Each player's chip on the game card shows what they hold.

## How each round runs

The story card:

1. A teen or teacher reads the place, the narration and the scripture aloud. The arched window on the left is the picture for this part of the story.
2. Press Space. This cues the room. The card shows "Everyone say" with the room line and a volume meter.
3. The room says the line together. The meter fills when the room is loud enough, or when Chrome hears a key word of the line. A "We heard you!" message shows.
4. The story then moves on by itself after about a second.
5. To move on at once, press Space again. This works any time, so you are never stuck waiting.

The microphone:

- Chrome asks to use the microphone once, as soon as the game opens. Click Allow.
- If the microphone is blocked or missing, the card says so on screen and the meter stays empty. Press Space again to move on; nothing else changes. To fix it, press P, then M, and click Allow.
- Loudness is measured on the laptop and goes nowhere.
- Speech recognition sends audio to Google's speech service. It does this only while the meter is live (after you cue the room, until it fills or you move on). It needs Chrome and internet. Without it, the room's loudness alone fills the meter.
- The meter was tuned by reasoning, not in a real room. Check it in rehearsal with the backtick readout (room level, microphone, speech, "line heard").

The game card (before each game):

1. It shows the game's name, its difficulty (Easy, Medium or Tricky) and what the game suits ("best for").
2. "From the story" is a short retelling with its Bible reference. Read it aloud.
3. Three numbered steps say how to play and win. They are worded for the controls each player is holding.
4. One chip per player shows Joy-Con, Controller or keys, and updates if a controller connects.

Running a round:

1. Pick two players. Sit them at the Gold and Blue keys or controllers.
2. Read the game card aloud.
3. When both are ready, press Space. A 3-2-1 countdown starts.
4. The game runs. The first winner gets a star in their color. If both win together, both get a star. If the game ends with no winner, the screen says "So close!" and you can press 9 to try again.
5. Press Space to go on. The star is added to the earned stars on screen, and the stop on the path lights.

## The eleven story cards (eight have games)

Story order. Pair similar ages for the duels (two first graders, or two teens, or two adults).

| #   | Beat                          | Game                 | Bible ref        | How it plays                                                                    | How it is won                                                    | Level  | Best for                                 | Secs | Pair                                |
| --- | ----------------------------- | -------------------- | ---------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ | ---------------------------------------- | ---- | ----------------------------------- |
| 1   | An angel visits Mary          | Stay calm            | Luke 1:28-30     | Hold still for three rounds while the room distracts                            | Win the most rounds; moving loses the round                      | Easy   | anyone, a good first game                | 42   | Similar ages                        |
| 2   | Joseph's dream                | Remember the message | Matthew 1:20, 24 | Watch the angel's lamp, heart, house; repeat in order                           | Remember the most messages (four rounds, longer each)            | Medium | a good memory                            | 52   | Similar ages                        |
| 3   | The road to Bethlehem         | The long road        | Luke 2:1-5       | Shake or tap to walk; jump rocks and streams; wait a moment after landing       | First to Bethlehem; else the farther walker                      | Medium | lots of energy                           | 55   | Similar ages                        |
| 4   | Jesus is born                 | Rock the baby        | Luke 2:7         | Rock in time with the lullaby; hush noisy animals (hushing none stirs the baby) | The sleepiest baby; too rough wakes it                           | Tricky | a steady hand; younger players often win | 45   | First graders                       |
| 5   | Shepherds and the angels      | Night watch          | Luke 2:8-9       | Walk to straying sheep and send them to the fold                                | Most sheep in the fold; be still when the sky lights (3 seconds) | Medium | quick feet and calm hands                | 50   | Similar ages                        |
| 6   | Simeon and Anna at the temple | Two doves            | Luke 2:22-28     | Watch families cross the gate; press for baby + 2 doves                         | Most points; a wrong press makes you wait about a second         | Medium | sharp eyes                               | 57   | Similar ages                        |
| 7   | The wise men follow the star  | Gifts on the road    | Matthew 2:9-11   | Lean against the tilt to balance three gifts on a camel                         | First to the house with all gifts; else the farther              | Tricky | a steady hand and good balance           | 55   | Similar ages                        |
| 8   | Escape to Egypt and home      | Lamp and donkey      | Matthew 2:13-14  | One keeps the lamp lit, one guides the donkey; swap                             | Co-operative: both win by reaching Egypt before dawn             | Medium | two players who work well together       | 57   | First grader with a teen, as a team |

Notes:

- Stay calm: the game does not hear the room. Each round the movement it allows gets smaller. For fun you can tell the room to whisper, then cheer, to try to make the players wobble.
- Two doves is the temple beat. It used to have no game.
- Lamp and donkey is co-operative. Both players win or lose together. "Dawn came" means no star, so press 9 to try again.
- Times are the longest a game can run. Adaptive difficulty changes them a little.
- The infant does not play. The infant can shake jingle bells during the room lines.
- When picking players, check who has not played yet and choose them next.

## Bonus round: Statues at night

After Night watch, before the temple story, there is one bonus round for the whole room. Nobody uses a controller or a key, so it works in any setup. Its card shows "Whole room, no controllers" instead of a difficulty. It ties in with Luke 2:8-9 and 2:15-16: the shepherds kept watch at night, were terrified when the glory of the Lord shone around them, and then hurried off to find Mary, Joseph and the baby.

How to run it:

1. Read the card aloud. Stand at the far side of the room: you are Bethlehem. Everyone else lines up at the other side.
2. Press Space to start. The round lasts 55 seconds. There is no countdown.
3. When the screen is dark and says "Tiptoe...", everyone tiptoes toward you.
4. The sky brightens in steps for a moment, then the light floods the screen with "FREEZE!" and a soft chime. Everyone freezes like a statue.
5. Anyone you see moving in the light goes back to the start. The dark gets shorter as the round goes on.
6. The first person to reach you wins. Say who. The game keeps no score for this round: there is no star and it is not on the scoreboard.
7. The screen ends with "Well done, shepherds!". Press Space to go on.

To skip it, press 0 or Space at any time. It is planned at 130 seconds: the card, about 20 seconds to line up, the 55-second round and about 20 seconds back to seats. When the session is running late, the game drops the bonus round by itself (after the extra games, before any quiz statement or story-only card). The path stays on the shepherds' stop during the round.

## Two extra games (optional)

Two short games for two players sit beside the eight main games. Each is planned at 100 seconds: about 35 seconds of play, plus picking players, the how-to card and the countdown. They use the same shake and flick the children know from The long road, so each card adds one new idea. They run like any other game: a star for the winner, a shared star on a tie, 9 to play again, 0 to skip.

| After                              | Game         | Bible ref        | How it plays                                                                 | How it is won                                                        | Level  | Secs |
| ---------------------------------- | ------------ | ---------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------ | ---- |
| Mary visits Elizabeth (story card) | Leap for joy | Luke 1:41-44     | Shake or tap to fill the joy meter; flick or press when the heart glows      | First to fill the meter and leap three times; else the most joy      | Easy   | 35   |
| Statues at night                   | Go and tell  | Luke 2:17-18, 20 | Shake or tap to run along a Bethlehem street; flick or press at each doorway | Most lit windows when both reach the end of the street or time is up | Medium | 35   |

- Leap for joy: the glow comes every three seconds and lasts a little over one second. A leap outside the glow does not count and costs nothing. The player behind fills a little faster.
- Go and tell: a window stays lit once it is lit. A door that is passed cannot be tried again. The player behind runs a little faster and can reach a door from a little farther away.
- They are optional. The game drops them by itself when the remaining plan will not fit, and it gives them up before it drops the bonus round, a quiz statement or a story-only card. With a 9:15 start and `?endby=9:50` both are dropped; with a 9:00 start on plan both are played.
- A dropped or skipped extra game does not appear on the scoreboard and counts for nothing. In the debug picker they are listed as "Extra game".
- The path stays on the same stop during an extra game, and the carol of that story card keeps playing.

## Scoreboard

After the last quiz statement comes the scoreboard, before the closing card. It shows a medallion for each game in story order, colored by its result: gold, blue, half and half for a shared star, or plain for no star or a skipped game. An extra game that was not played has no medallion. Below are the stars per color ("Gold 4 stars, Blue 3 stars"), a line for the leading color ("Gold takes the night!", or a shared line on a tie), and the line for everyone: "Together you lit 7 stars and finished the whole story." Gold and Blue are seats, not people, so cheer for the colors and for the room. Press Space to go on to the closing card.

## Music

Each part of the story has its own carol, played as a quiet chiptune. It stays soft while people read and comes up during the countdown and the game. Press backslash (\\) to turn it off or on.

Each carol has two arrangements. Story cards, how-to cards, result cards and the closing card play it gently, as written, with no drums. The countdown, the games, the bonus round, the quiz, the scoreboard and the title play it faster with a drum beat and a bouncing bass. The carol starts again from the top when the arrangement changes. No key or setting changed.

| Part                         | Carol                        | Why it fits                     |
| ---------------------------- | ---------------------------- | ------------------------------- |
| Title                        | O Come, All Ye Faithful      | an invitation to come and see   |
| An angel visits Mary         | O Come, O Come, Emmanuel     | the promised child is announced |
| Joseph's dream               | O Come, O Come, Emmanuel     | the dream names him Immanuel    |
| The road to Bethlehem        | O Little Town of Bethlehem   | the road to Bethlehem           |
| Jesus is born                | Away in a Manger             | the baby laid in a manger       |
| Shepherds and the angels     | Angels We Have Heard on High | angels sing to the shepherds    |
| Simeon and Anna              | Silent Night                 | a quiet moment of wonder        |
| The wise men follow the star | We Three Kings               | the wise men follow the star    |
| Escape to Egypt              | God Rest Ye Merry, Gentlemen | kept safe on the night escape   |
| Quiz                         | Hark! The Herald Angels Sing | the angels' news retold         |
| Scoreboard                   | Joy to the World             | the whole room celebrates       |
| Closing                      | Joy to the World             | joy that the Saviour has come   |

All ten melodies are public domain and are played by the game itself; there are no recordings. Open the page with `?sound=off` to silence everything.

## Quiz

- Five statements. Each asks: is it in the Bible, or not?
- Read the statement aloud. Ask everyone to raise their hands if it is in the Bible.
- Press Space to show the answer. The card says "In the Bible", "The Bible doesn't say" (for traditions the text is silent about, such as three wise men or a donkey) or "The Bible says something different", with a short explanation and reference.
- Press Space again for the next statement.

## Timing

The timings below have not been tried with a real group.

The planned schedule on the pace clock is about 45 minutes with everything in it. The steps that are never dropped (title, eight story cards, five main games, scoreboard, closing) add up to about 27 minutes. Three lesser games (Remember the message, Two doves, Lamp and donkey) are dropped, after the extra games, the bonus round, the quiz statements and the story-only cards, when time is short:

| Part                          | Planned  | Realistic (modeled)                                            |
| ----------------------------- | -------- | -------------------------------------------------------------- |
| Title and rules (180 s)       | 3 min    | about 3 min of welcome, rules, a short song and prayer         |
| Eight story cards (70 s each) | 9.3 min  | 52 to 65 s: reading at 2 words a second, then the room line    |
| Three story-only cards (50 s) | 2.5 min  | 45 to 51 s, with the move line                                 |
| Eight games (130 s each)      | 17.3 min | 106 to 127 s: picking players, the card, 3-2-1, play, the star |
| Bonus round (130 s)           | 2.2 min  | about 130 s: the card, lining up, 55 s round, back to seats    |
| Two extra games (100 s each)  | 3.3 min  | about 90 s each                                                |
| Quiz (40 seconds a statement) | 3.3 min  | about 30 s: read, hands up, answer                             |
| Scoreboard                    | 0.5 min  | about 26 s                                                     |
| Closing (180 s)               | 3 min    | about 20 s of reading, then closing words, prayer and a song   |
| Total                         | 45 min   | about 40 min on a smooth day                                   |

The realistic column is a model, not a measurement: reading time is the card's words at 2 a second, and game time is from running each game with test players. A real room usually runs slower. Allow a fifth more on an ordinary day and two fifths more on a bad day (late arrivals, a replay, a dispute, a stuck controller).

To save time on the day:

- Choose the pairs for all games before class, so each game starts with "Gold is ..., Blue is ...". Picking on the spot costs about 10 seconds a game.
- Keep the welcome (with any opening song, collect and open prayer) to about 2 minutes 20 seconds and the closing (collect, open prayer, song, goodbye) to about 2 minutes 20 seconds. The cards are planned for that, not for a longer talk.

- The projector shows no clock, so the room is not confused by it. Watch the time and pace in the host window. To show the old corner clock ("0:23 · be here by 4:10") on the projector for rehearsal, add `clock=on` to the address.
- When you are late, the game drops the extra games first, then the bonus round, then quiz statements, then story-only cards, so the closing card still arrives inside 45 minutes. The scoreboard is never dropped. You can also skip the bonus round or any statement with 0. Skipping with 0 also drops any optional card after it that no longer fits.
- Read the story cards. If you are very late, you may skip a story-only card with the skip key.

## Adaptive difficulty

The game compares the clock with the plan and adjusts the next games. You do not need to do anything.

- Behind by 1 minute or more: the next games get easier. Behind by 3 minutes or more: easier still.
- Ahead by 2 minutes or more: the next games get a little harder. Ahead by 5 minutes or more: harder still.
- Each step changes a game's speed and length a little, up to two steps each way.
- While this is happening, "easier games" or "harder games" appears beside the clock.

## If something goes wrong

- "So close!" with no winner: nobody scored. Press 9 to try again.
- A player's keys do not respond: keyboard always works, so check they use the right keys (Gold A, W, D; Blue J, I, L). If still stuck, press 1 or 2 to award the game by hand.
- A dispute about who won: decide, then press 1 (Gold), 2 (Blue) or 3 (both). Or press 9 to replay the game.
- You skipped a game by mistake: press Left arrow to go back, then Space to play it again.
- You skipped a game on purpose (time, or a stuck game): press 0. The beat gets no star, but the path still lights.
- You went past a story card by mistake: press Left arrow to return to it.
- The screen is blank, or says "The game did not finish loading": press Cmd+Shift+R in Chrome. If it happens twice, press Control+C in the Terminal window, then run `npm run serve` again and reload.
- The screen looks wrong: press Cmd+Shift+R in Chrome to reload fully.
- Everything is still and nothing animates: the Mac's Reduce motion setting is on (see "Before the session").
- The windows look wrong or the screen is slow: press Shift+V to switch the 3D windows off.

### If you get stuck

- Press H for the help screen. It lists every key and what to do when something goes wrong. The game keeps running underneath. Press H again to close it.
- Press Shift+D for the debug panel. Inside it:
  - Up and Down arrows pick any card in the session; Enter jumps there. Stars already earned and the clock are kept.
  - Shift+L changes the games' difficulty: Auto (the normal pacing), Much easier, Easier, Standard, Harder, Much harder. It applies to the next game card.
  - R restarts from the title. Press R twice within 5 seconds; stars and clock reset.
  - C copies a report of what the game is doing, for whoever fixes it.
- If a game breaks, the screen says "That game hit a problem". If a game runs far past its time, it stops and says "Press 0 to skip or 9 to try again". Press 0 to skip it or 9 to try again.
- If "Everyone say" waits more than 20 seconds, "Space: move on" flashes in the corner.

### If the microphone does not work

- Space still works on every story card. If the meter does not fill, press Space to move on.
- Check Chrome's address bar. If the microphone is blocked, click the icon beside the address, choose Allow, and reload with Cmd+Shift+R.
- Press the backtick key (`) and read the Room line: "microphone" should say yes, and the level should jump when you clap.
- If the level moves but the meter does not fill, the room is not loud enough. Ask for a bigger shout, or press Space.
- If "speech" says no, the page is not in Chrome. Loudness still works.

## Publishing

- The folder runs unchanged from GitHub Pages: paths are relative and there is no build step.
- Open the page in Chrome. The microphone and Joy-Con features need it.
- The NIV quotations are within Biblica's stated limit of 500 verses. The copyright notice is shown on the title and closing cards.

- The three story-only cards show only the Bible reference. Read that passage aloud from an NIV Bible (Luke 1:11-13, Luke 1:46-49, Matthew 2:1-2). If it comes up, say "salvation means God rescues us".
- Joy-Con flicks need a real flick. If a player keeps jumping or waving by accident, raise `SWING_G_PER_SECOND` in `src/input/motion.js` after a rehearsal.

## Finishing by a set time

Sunday school may start at 9:00 or 9:15 and must end by 9:50. Open the game with the end time in the address, for example `http://localhost:8000/?endby=9:50`. The game then checks the wall clock whenever it moves to the next card, by Space or by 0. It aims to finish 3 minutes before the end time. If the remaining plan will not fit, it drops optional cards in this order: the two extra games (Leap for joy, Go and tell), the bonus round, the quiz statements, the story-only cards (Zechariah, Mary's visit, the wise men in Jerusalem), then the three lesser games (Remember the message, Two doves, Lamp and donkey). A card is kept when it fits together with every later card that is kept longer than it, so dropping is greedy: the card in front of you stays if it fits. The five main games (Stay calm, Road to Bethlehem, Rock the baby, Night watch, Gifts on the road), the scoreboard and the closing card are never dropped.

What to expect (modeled at the planned times, with `?endby=9:50`):

| Start | Day            | Games played | Also played                               |
| ----- | -------------- | ------------ | ----------------------------------------- |
| 9:15  | on plan        | 7 of 10      | 1 quiz statement, no bonus round          |
| 9:15  | a fifth slower | 5 of 10      | 1 quiz statement, no bonus round          |
| 9:00  | on plan        | 10 of 10     | the bonus round and all 5 quiz statements |
| 9:00  | a fifth slower | 10 of 10     | 1 quiz statement, no bonus round          |

At 9:15 only about 32 minutes remain after the 3-minute safety margin. The game spends them on the story and the five main games first, so keep the opening song to one verse and the prayers short. If you want a particular lesser game at 9:15, skip a story-only card or the quiz instead. Reading the whole host script aloud on every card runs well past the plan: read the Bible reading on the screen and use the rest only when you are ahead. Without `endby` the limit is 45 minutes from the first card.

Changing the end time during the session: the host window has a "When must we finish?" box at the top. Type a time in the box and press Set (or Enter). Press −5 min or +5 min to nudge it, or "No end time" to go back to the 45-minute limit. A time already past, or less than 2 minutes away, is ignored. The change takes effect at the next card, and the line under the box lists the cards the game will drop if you move on now. Use this when the class starts at 9:00 and you decide to go until 9:50, or when the start slips and the end must move.

- Joy-Con flicks are now detected as a sharp spike that stands out from steady shaking (`SWING_G_PER_SECOND` and `SWING_TIMES_THE_SHAKE_PEAK` in `src/input/motion.js`). Hard shaking used to fire flicks all the time. The values are modeled, not measured: check at rehearsal that shaking does not jump and a clear flick does. A controller button always counts as a flick.

- Last resort: if even with every optional card dropped the remaining plan cannot finish before the end time (a very slow room), the game skips the next main game (the story card is still told) until it fits. The closing card and scoreboard are never skipped. You can also press 0 to skip a game yourself.

## Host script (host window)

The host window shows a script for each card: what to say, the NIV passage to read aloud (verbatim from Bible Gateway, shown in gold; grey passages can be skipped when short on time), a question for older kids and adults, and an action for the little ones. Edit the wording in `src/host-script.js`. The NIV passages must stay verbatim.

Each card also has "By the way" notes (background worth knowing) and "Say it like" pronunciations for hard names, from `src/host-asides.js`. Story cards show a reading-time line: seconds for the core reading and for everything including the grey parts, against the planned time. The title card has an optional opening song, collect and open prayer; the closing card has a closing collect, open prayer and song. The collect is our own wording, so swap in your church's.

Trivia is optional and up to the hosts: skip it freely, and it is not in the session timing. Each story card has 2-3 trivia questions tagged Little ones, Older kids or Anyone (click one to reveal the answer), and one "just for fun" question with no points. The "Trivia points" tally on the host window (Gold and Blue, +1 and −1) is the host's own count. It never touches the game's stars. It is saved in the browser, and the Reset points button clears it. Questions live in `src/host-trivia.js`.

Host-window keys: Space or Right arrow for next, Left arrow for back, G for a Gold point and B for a Blue point (hold Shift to remove one).
