import { spriteElement } from "./art/raster.js";
import { element } from "./overlay.js";
import { PLAYER_COLORS, PLAYER_NAMES } from "./stage.js";

const TIP_WORDS = "Try yours: your name lights up";
const SLOT_SECONDS = 2.4;
const PLAYER_KEYS = [
  ["A", "W", "D"],
  ["J", "I", "L"],
];
const CONTROL_SPRITES = {
  motion: ["joyConGold", "joyConBlue"],
  buttons: ["controllerGold", "controllerBlue"],
};
// What the player does, in the words that fit what they hold.
const CAPTIONS = {
  motion: { still: "Hold still", tilt: "Tilt", shake: "Shake", flick: "Flick up" },
  buttons: { still: "Hands off", tilt: "Stick", shake: "Tap fast", flick: "Press" },
  keys: { still: "Hands off", tilt: "Left, right", shake: "Tap fast", flick: "Middle key" },
};

function heldControl(mode, player) {
  if (mode !== "keys") return spriteElement(CONTROL_SPRITES[mode][player], "demo-control");
  const caps = element("span", "keycaps demo-keys");
  caps.append(...PLAYER_KEYS[player].map((letter) => element("span", "keycap", letter)));
  return caps;
}

function frame(action, index, count, { sprite }, controlModes) {
  const slot = element("div", `demo-frame slots-${count}`);
  slot.dataset.action = action;
  slot.style.setProperty("--i", index);
  const hands = element("div", "demo-hands");
  controlModes.forEach((mode, player) => {
    const hand = element("div", "demo-hand");
    hand.dataset.player = player;
    hand.style.setProperty("--player", PLAYER_COLORS[player]);
    hand.append(heldControl(mode, player), element("span", "demo-name", PLAYER_NAMES[player]));
    hands.append(hand);
  });
  const caption = [...new Set(controlModes)].map((mode) => CAPTIONS[mode][action]).join(" / ");
  const scene = element("div", "demo-scene");
  scene.append(spriteElement(sprite, "demo-preview"));
  slot.append(
    scene,
    hands,
    element("p", "demo-caption", caption),
    element("p", "demo-tip", TIP_WORDS),
  );
  return slot;
}

// One frame per action, shown in turn by CSS alone, so nothing needs cleaning up.
export function demoPanel(explainer, controlModes) {
  const actions = explainer.demo ?? [];
  if (actions.length === 0) return [];
  const panel = element("section", "demo");
  panel.style.setProperty("--slot", `${SLOT_SECONDS}s`);
  panel.style.setProperty("--count", actions.length);
  panel.append(
    ...actions.map((action, index) =>
      frame(action, index, actions.length, explainer, controlModes),
    ),
  );
  return [panel];
}

const LIVE_SECONDS = 1.2;
const STRONG_STEER = 0.5;
const doingSomething = ({ pressed, action, swing, x }) =>
  pressed || action || swing || Math.abs(x) >= STRONG_STEER;

// Lights a player's controller on the how-to card when their input registers.
export function createInputCheck({
  hands = () => document.querySelectorAll(".demo-hand"),
  now = () => performance.now() / 1000,
} = {}) {
  const wasDoing = [false, false];
  const liveUntil = [0, 0];
  const show = () =>
    hands().forEach((hand) =>
      hand.classList.toggle("live", now() < liveUntil[Number(hand.dataset.player)]),
    );
  function flash(player) {
    liveUntil[player] = now() + LIVE_SECONDS;
    show();
  }
  function update(inputs, onHit) {
    inputs.forEach((input, player) => {
      const doing = doingSomething(input);
      if (doing) liveUntil[player] = now() + LIVE_SECONDS;
      if (doing && !wasDoing[player]) onHit(player);
      wasDoing[player] = doing;
    });
    show();
  }
  return { update, flash };
}
