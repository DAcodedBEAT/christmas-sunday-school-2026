import { preflightReport } from "./preflight.js";
import { createPreflightView } from "./preflight-view.js";
import { soundIsOff } from "./silent.js";
import { withBrowserModifier } from "./host-keys.js";

export function createPreflightCheck({ target, doc, joyCons, gamepads, room, playChime }) {
  const view = createPreflightView(doc);
  let open = false;
  let keysSeen = new Set();
  let soundTestPlayed = false;
  let rumbleTested = false;

  const whenOpen = (action) => () => open && action();

  function toggle() {
    open = !open;
    keysSeen = new Set();
    view.setOpen(open);
  }

  function playTestChime() {
    playChime();
    soundTestPlayed = true;
  }

  function buzzEveryController() {
    [0, 1].forEach((player) => {
      joyCons.rumble(player, "buzzTest");
      gamepads.rumble(player, "buzzTest");
    });
    rumbleTested = true;
  }

  const keyActions = {
    KeyP: toggle,
    KeyM: whenOpen(room.start),
    KeyT: whenOpen(playTestChime),
    KeyB: whenOpen(buzzEveryController),
  };

  function handleKey(event) {
    if (open) keysSeen.add(event.code);
    keyActions[event.code]?.();
  }

  target.addEventListener("keydown", (event) => {
    if (!event.repeat && !withBrowserModifier(event)) handleKey(event);
  });

  function update(inputs, heard, shout) {
    if (!open) return;
    const facts = {
      keysSeen,
      joyCons: joyCons.status(),
      gamepads: gamepads.status(),
      microphoneListening: heard.microphoneOn,
      speechAvailable: heard.speechAvailable,
      soundTestPlayed,
      rumbleTested,
      soundOff: soundIsOff(),
      fullScreen: Boolean(doc.fullscreenElement),
    };
    view.show(preflightReport(facts), { keysSeen, inputs, loudness: shout.loudness });
  }

  return { update, isOpen: () => open };
}
