import { IDLE_INPUT } from "./joycon-slot.js";
import { createMashMeter } from "./mash.js";
import { createRumblePlayer } from "./rumble-player.js";

const PLAYER_COUNT = 2;
const STICK_DEAD_ZONE = 0.3;
const STICK_X_AXIS = 0;
const DPAD_LEFT_BUTTON = 14;
const DPAD_RIGHT_BUTTON = 15;
const RUMBLE_EFFECT = "dual-rumble";
const WEAK_MOTOR_SHARE = 0.5;
const ignoreRefusal = () => {};

function anyButtonDown(pad) {
  return pad.buttons.some((button) => button.pressed);
}

function actionButtonDown(pad) {
  const steeringButtons = [DPAD_LEFT_BUTTON, DPAD_RIGHT_BUTTON];
  return pad.buttons.some((button, index) => button.pressed && !steeringButtons.includes(index));
}

function steeringOf(pad) {
  const stick = pad.axes[STICK_X_AXIS] ?? 0;
  if (Math.abs(stick) > STICK_DEAD_ZONE) return Math.sign(stick);
  const dpad = (index) => Number(pad.buttons[index]?.pressed ?? false);
  return dpad(DPAD_RIGHT_BUTTON) - dpad(DPAD_LEFT_BUTTON);
}

export function createGamepadInput(
  listGamepads = () => navigator.getGamepads?.() ?? [],
  rumbleTiming = {},
  skipPad = () => false,
) {
  const seats = Array.from({ length: PLAYER_COUNT }, () => ({
    padIndex: null,
    wasDown: false,
    mash: createMashMeter(),
  }));

  const seatedPadIndexes = () => seats.map((seat) => seat.padIndex);

  function releaseSeatsOfMissingPads(pads) {
    const present = new Set(pads.map((pad) => pad.index));
    seats.forEach((seat) => {
      if (!present.has(seat.padIndex)) seat.padIndex = null;
    });
  }

  function seatPadsThatPressAButton(pads) {
    pads
      .filter((pad) => anyButtonDown(pad) && !seatedPadIndexes().includes(pad.index))
      .forEach((pad) => {
        const freeSeat = seats.find((seat) => seat.padIndex === null);
        if (freeSeat) freeSeat.padIndex = pad.index;
      });
  }

  function readSeat(seat, pads, dt) {
    const pad = pads.find((candidate) => candidate.index === seat.padIndex);
    if (!pad) return IDLE_INPUT;
    const down = anyButtonDown(pad);
    const fresh = down && !seat.wasDown;
    if (fresh) seat.mash.tap();
    seat.wasDown = down;
    return {
      pressed: down,
      action: actionButtonDown(pad),
      swing: fresh && actionButtonDown(pad),
      x: steeringOf(pad),
      energy: seat.mash.read(dt),
    };
  }

  function read(dt) {
    const pads = [...listGamepads()].filter((pad) => pad && !skipPad(pad));
    releaseSeatsOfMissingPads(pads);
    seatPadsThatPressAButton(pads);
    return seats.map((seat) => readSeat(seat, pads, dt));
  }

  function sendPulse(player, { durationMs, strength }) {
    const padIndex = seats[player]?.padIndex;
    if (padIndex === null || padIndex === undefined) return;
    const pad = [...listGamepads()].find((candidate) => candidate?.index === padIndex);
    const effect = {
      duration: durationMs,
      strongMagnitude: strength,
      weakMagnitude: strength * WEAK_MOTOR_SHARE,
    };
    pad?.vibrationActuator?.playEffect?.(RUMBLE_EFFECT, effect)?.catch?.(ignoreRefusal);
  }

  return {
    read,
    rumble: createRumblePlayer(sendPulse, rumbleTiming),
    settle: () => seats.forEach((seat) => seat.mash.settle()),
    status: () => seats.map((seat) => (seat.padIndex === null ? "none" : "connected")),
  };
}
