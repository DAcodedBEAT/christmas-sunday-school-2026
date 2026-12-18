import { IDLE_INPUT } from "./joycon-slot.js";
import { createMashMeter } from "./mash.js";

const PLAYER_COUNT = 2;
const STICK_DEAD_ZONE = 0.3;
const STICK_X_AXIS = 0;
const DPAD_LEFT_BUTTON = 14;
const DPAD_RIGHT_BUTTON = 15;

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

export function createGamepadInput(listGamepads = () => navigator.getGamepads?.() ?? []) {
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
    if (down && !seat.wasDown) seat.mash.tap();
    seat.wasDown = down;
    return {
      pressed: down,
      action: actionButtonDown(pad),
      x: steeringOf(pad),
      energy: seat.mash.read(dt),
    };
  }

  function read(dt) {
    const pads = [...listGamepads()].filter(Boolean);
    releaseSeatsOfMissingPads(pads);
    seatPadsThatPressAButton(pads);
    return seats.map((seat) => readSeat(seat, pads, dt));
  }

  return {
    read,
    settle: () => seats.forEach((seat) => seat.mash.settle()),
    status: () => seats.map((seat) => (seat.padIndex === null ? "none" : "connected")),
  };
}
