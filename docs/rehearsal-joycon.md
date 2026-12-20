# Joy-Con rehearsal checklist (10 minutes)

Nothing about the motion thresholds has been tested on real hardware. The constants in `src/input/motion.js` are modeled from physics (a hard shake at 4-6 Hz has a jerk of 50-100 g/s). Run this once with the real Joy-Cons, using `?sound=off`. The backtick key opens the input readout.

1. Press `-` for each Joy-Con, then `[` (hold level) and `]` (tilt right). Both should say "calibrated" in the readout (motion calibrated) and "Joy-Con ready" in the host window's Setup and troubleshooting panel. The panel's Connect a Joy-Con, Hold level and Tilted right buttons do the same as `-`, `[` and `]`. The Chrome list shows Joy-Cons only. `]` is ignored until the Joy-Con is really tilted, so tilt it well past level first.
2. Reload the game. The Joy-Cons already granted should take their seats again on their own, in the order they connect (first is Gold). If a seat stays on the keyboard, press `-` again and redo `[` and `]` for that Joy-Con only. Calibration is always lost on a reload, so redo `[` and `]` for every Joy-Con. Permissions granted on localhost do not carry to the GitHub Pages https address: press `-` once there.
3. Hold it still for 20 seconds. Shake energy should read 0. If it does not, raise `STILLNESS_NOISE_G_PER_SECOND` (now 2).
4. Do a gentle wave, a hard shake and a flick, 10 times each. A hard shake should reach energy 1 and a gentle wave should not. If a hard shake does not reach 1, lower `FULL_SHAKE_G_PER_SECOND` (now 40).
5. Shake for 3 seconds, then flick once from calm. The flick should count as a swing and the shake should fire nothing. Tune `SWING_G_PER_SECOND` (now 60, between a hard-shake peak and a flick peak) and `SWING_TIMES_THE_SHAKE_PEAK` (now 1.8).
6. Check steering: tilt right gives about +1, tilt left about -1, rest gives 0.
7. In Stay calm, hold still for 10 seconds. The idle pause should appear, and a still hand should not be punished.
8. In the `P` pre-flight screen press `B`: each Joy-Con should buzz.
9. Switch one Joy-Con off mid-game (or walk it out of range): its player should read as held still, not as stuck input. When it reconnects it should take its seat again by itself, needing `[` and `]` again.
10. A controller button press always counts as a flick, so a child who cannot flick can still play.

Research notes: values come through the vendored library in g (0.000244 g per count, range plus or minus 8 g, about one report every 15 ms). The gyroscope is available in degrees per second and could separate a flick from a shake better, but it is not used yet.
