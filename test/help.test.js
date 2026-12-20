import assert from "node:assert/strict";
import { test } from "node:test";
import { documentedCodes } from "../src/help.js";
import {
  DEBUG_PANEL_KEYS,
  HOST_KEYS,
  SHIFTED_HOST_KEYS,
  clickAdvances,
  hostActionFor,
  listenToHost,
} from "../src/host-keys.js";

const PLAYER_CODES = ["KeyA", "KeyW", "KeyD", "KeyJ", "KeyI", "KeyL"];

test("every host key is on the help screen", () => {
  const documented = documentedCodes();
  const codes = [...Object.keys(HOST_KEYS), ...Object.keys(SHIFTED_HOST_KEYS)];
  const missing = codes.filter((code) => !documented.has(code));
  assert.deepEqual(missing, []);
});

test("no host key takes a player's key", () => {
  assert.deepEqual(
    Object.keys(HOST_KEYS).filter((code) => PLAYER_CODES.includes(code)),
    [],
  );
});

test("presenter remotes and Enter move on and back like the arrows", () => {
  const actions = ["PageDown", "Enter", "PageUp"].map((code) =>
    hostActionFor(code, { debugOpen: false }),
  );
  assert.deepEqual(actions, ["advance", "advance", "back"]);
});

test("while the debug panel is open its keys belong to the panel", () => {
  DEBUG_PANEL_KEYS.forEach((code) => assert.equal(hostActionFor(code, { debugOpen: true }), null));
  assert.equal(hostActionFor("Space", { debugOpen: true }), "advance");
  assert.equal(hostActionFor("Digit0", { debugOpen: true }), "skip");
});

test("a click moves on from cards but never interrupts a game or an open overlay", () => {
  const closed = { overlayOpen: false };
  ["telling", "shout", "howTo", "result", "ask", "reveal", null].forEach((phase) =>
    assert.equal(clickAdvances(phase, closed), true, phase),
  );
  ["countdown", "playing", "round"].forEach((phase) =>
    assert.equal(clickAdvances(phase, closed), false),
  );
  assert.equal(clickAdvances("roundOver", closed), true);
  assert.equal(clickAdvances("telling", { overlayOpen: true }), false);
});

function keyEvent(code) {
  return Object.assign(new Event("keydown", { cancelable: true }), { code });
}

function hostOnPage({ panelTakesEnter }) {
  const page = new EventTarget();
  let panelOpen = true;
  if (panelTakesEnter)
    page.addEventListener("keydown", (event) => {
      event.preventDefault();
      panelOpen = false;
    });
  const frame = new EventTarget();
  const advances = [];
  listenToHost({
    target: page,
    frame,
    actions: { advance: () => advances.push("advance") },
    debugOpen: () => panelOpen,
    overlayOpen: () => false,
    phase: () => "telling",
    after: () => {},
  });
  return { page, frame, advances };
}

test("Enter that the debug panel used to jump does not also move the story on", () => {
  const { page, advances } = hostOnPage({ panelTakesEnter: true });
  page.dispatchEvent(keyEvent("Enter"));
  assert.deepEqual(advances, []);
});

test("a click on the frame moves on from a card", () => {
  const { frame, advances } = hostOnPage({ panelTakesEnter: false });
  frame.dispatchEvent(Object.assign(new Event("click"), { button: 0 }));
  assert.deepEqual(advances, ["advance"]);
});

test("browser shortcuts with Cmd, Ctrl or Alt are left to the browser", () => {
  const page = new EventTarget();
  const done = [];
  const action = (name) => () => done.push(name);
  listenToHost({
    target: page,
    frame: new EventTarget(),
    actions: {
      advance: action("advance"),
      awardGold: action("awardGold"),
      toggleWindowDepth: action("depth"),
    },
    debugOpen: () => false,
    overlayOpen: () => false,
    phase: () => "telling",
    after: () => {},
  });
  const press = (code, held) => {
    const event = Object.assign(new Event("keydown", { cancelable: true }), { code, ...held });
    page.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const browserShortcuts = [{ metaKey: true }, { ctrlKey: true }, { altKey: true }];
  browserShortcuts.forEach((held) => assert.equal(press("Digit1", held), false));
  assert.deepEqual(done, []);
  assert.equal(press("KeyV", { shiftKey: true }), true);
  assert.equal(press("Digit1", {}), true);
  assert.deepEqual(done, ["depth", "awardGold"]);
});

test("browser shortcuts with Cmd, Ctrl or Alt never count as overlay or host keys", async () => {
  const { withBrowserModifier } = await import("../src/host-keys.js");
  assert.equal(withBrowserModifier({ metaKey: true }), true);
  assert.equal(withBrowserModifier({ ctrlKey: true }), true);
  assert.equal(withBrowserModifier({ altKey: true }), true);
  assert.equal(withBrowserModifier({ shiftKey: true }), false);
  assert.equal(withBrowserModifier({}), false);
});

test("number-row host keys are ignored mid-game unless Shift is held", () => {
  const keys = ["Digit1", "Digit2", "Digit3", "Digit9", "Digit0"];
  ["countdown", "playing", "round"].forEach((phase) => {
    keys.forEach((code) => {
      assert.equal(hostActionFor(code, { debugOpen: false, phase }), null, `${code} ${phase}`);
      assert.ok(hostActionFor(code, { debugOpen: false, phase, shiftKey: true }), code);
    });
  });
  keys.forEach((code) => assert.ok(hostActionFor(code, { debugOpen: false, phase: "result" })));
  assert.equal(hostActionFor("Space", { debugOpen: false, phase: "playing" }), "advance");
});

test("the number row cannot award or skip while kids read the how-to card", async () => {
  const { hostActionFor } = await import("../src/host-keys.js");
  for (const phase of ["howTo", "stuck", "playing"]) {
    assert.equal(hostActionFor("Digit2", { debugOpen: false, phase }), null, phase);
    assert.equal(hostActionFor("Digit0", { debugOpen: false, phase }), null, phase);
  }
  assert.equal(hostActionFor("Digit2", { debugOpen: false, phase: "result" }), "awardBlue");
  assert.equal(
    hostActionFor("Digit2", { debugOpen: false, phase: "howTo", shiftKey: true }),
    "awardBlue",
  );
});
