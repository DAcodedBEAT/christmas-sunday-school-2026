# Parked idea: camera games (EyeToy style)

Status: parked, not started. Written 2026-12-18 from a conversation about what could make the session more entertaining. Come back to it after the first live session.

## The idea

EyeToy's whole idea was that your body is the controller: the camera shows the players on screen and they swat, wipe and freeze in front of virtual objects. The Mac's webcam can do this in the browser with plain frame differencing (compare each frame with the previous one), with no libraries and no network.

Why it suits this group:

- The whole room plays at once. There is no controller limit and no Joy-Con pairing.
- Spectators become players. Teens, first graders and teachers move together, and a child on a lap can wave too.
- It is a fallback. If the controllers misbehave on the day, these rounds need nothing else.

## Candidate rounds

| Round                         | EyeToy idea           | Story tie-in | How it plays                                                                                                                                        |
| ----------------------------- | --------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Statues at night, auto-judged | Stillness detection   | Luke 2:8-9   | Same round as the existing host-judged bonus, but the camera flags movement during the light, separately for the left, middle and right of the room |
| Sweep the stable              | Wipe the window       | Luke 2:7     | Wipe dust and straw off the manger with your hands to reveal the baby; good for first graders                                                       |
| Catch the gifts               | Swat the objects      | Matthew 2:11 | Gold, frankincense and myrrh fall; swat them into the chest                                                                                         |
| Light the star                | Collective waving     | Matthew 2:9  | The whole room waves; the sky lights star by star as the room's motion fills a meter (about 25 seconds, an interlude)                               |
| Hurry to Bethlehem            | Run and jump in place | Luke 2:16    | Running in place moves the shepherds; jumping clears rocks                                                                                          |
| Gather the flock              | Hot-spot herding      | Luke 2:8     | Wave over sheep to shoo them into the fold                                                                                                          |

## Recommended first slice

Build one small camera-motion engine, then use it for two optional bonus rounds only:

1. Statues at night with automatic judging. The existing host-judged mode stays as the fallback.
2. Light the star, a whole-room wave interlude.

Both would be skippable like the existing bonus round and dropped automatically when the session is running late. The camera would be asked for only when the host opens a round that needs it.

## Technical approach

- `navigator.mediaDevices.getUserMedia({ video })`. This works on `localhost` and on HTTPS (GitHub Pages), as the microphone does.
- Downscale each frame to about 64 by 36, convert to grayscale, mirror it, and compare it with the previous frame. The motion energy is the sum of absolute differences above a noise threshold.
- Split the frame into zones (left, middle, right, or Gold half and Blue half) and report a motion level per zone, from 0 to 1, in the same shape the input layer already uses (`energy`).
- Optional: a short calibration screen that shows a mirrored silhouette and the zones lighting up, with "I can see you" once motion registers.
- Keep it as a new input source alongside keyboard, Joy-Con and gamepad (`src/input/camera.js`, a pure motion module with tests, and a thin camera capture file), combined by `combineInputs`.
- No machine-learning model: it avoids vendoring model files and keeps the offline, no-dependency rule. Pose tracking (for example a hands-and-body model) would allow richer games but needs vendored model weights and is a separate decision.
- A pre-flight row ("Camera") and a help-screen note, in the same style as the microphone row.

## Risks and constraints

- Privacy. A camera pointed at children in a church room is sensitive. Video would stay on the laptop, never be recorded, stored or sent anywhere, and be shown only as a mirrored silhouette with an on-screen camera indicator that stays visible while the camera is on. Check that the church leaders and parents are comfortable before using it, and say so in the host guide. Chrome also shows its own recording indicator.
- Lighting. Projector flicker, a dark room and changing screen brightness can look like motion. Mitigations: a noise floor measured during calibration, ignoring global brightness change, and a manual sensitivity key.
- Camera position. The laptop camera must face the players, so the laptop sits at the front of the room facing the audience. Check that this is possible with the projector setup.
- Distance. Children may stand two to three metres away; a 64 by 36 comparison copes, but fine gestures will not register.
- It cannot be verified without a real camera and a real room, so it needs a rehearsal.

## Done means

- Unit tests for the motion maths with synthetic frames: still, global brightness change, motion in one zone, and noise.
- A pre-flight "Camera" row, and a clear fallback to the host-judged round when there is no camera or permission is denied.
- A rehearsal in the real room under the projector with a few people, with the thresholds adjusted from what the live readout shows.
- Host guide updated, including the privacy note.

## Open decisions for the owner

- Is a camera in the room acceptable for this group?
- Should the first slice be only Statues at night, or Statues plus Light the star?
- Is a pose-tracking model worth vendoring later?

## Related parked ideas

These came from the same conversation and are also not started:

- Cheer power-up: the room's volume fills a "Glory" meter during a duel and gives both players a small boost.
- Glory chorus (Luke 2:13-14): a 20-second whole-room shout that fills the sky with angels, using the existing shout meter.
- Hurry to Bethlehem (Luke 2:16), shake-or-tap version: two players run in place and the host calls "kneel" or a decoy word.
- Go and tell (Luke 2:17-20), as a finale: two teams relay through short slices of earlier games. Fun but costs about three minutes and is the riskiest to build and rehearse.
- A "mystery stretch" in which one game per session is a double-stars round, and a comeback card for whoever is behind.
