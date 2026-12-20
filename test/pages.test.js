import assert from "node:assert/strict";
import { test } from "node:test";
import { pagesIn } from "../src/pages.js";
import { createSession } from "../src/session.js";

test("a story card has a page for the telling, the Bible reading and the extra note", () => {
  const withNote = { kind: "story", beat: { alsoInTheStory: { text: "a" } } };
  assert.equal(pagesIn(withNote, "telling"), 3);
  assert.equal(pagesIn({ kind: "story", beat: {} }, "telling"), 2);
  assert.equal(pagesIn(withNote, "shout"), 1);
});

test("a game has a page about the story and a page about how to play", () => {
  assert.equal(pagesIn({ kind: "duel" }, "howTo"), 2);
  assert.equal(pagesIn({ kind: "bonus" }, "howTo"), 2);
  assert.equal(pagesIn({ kind: "duel" }, "stuck"), 1);
  assert.equal(pagesIn({ kind: "quiz" }, "ask"), 1);
});

const steps = [
  { kind: "title" },
  { kind: "story", beat: {} },
  { kind: "duel", game: { type: "fake" } },
  { kind: "finale" },
];

function startedSession() {
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: () => {},
    pagesIn,
  });
  session.advance();
  return session;
}

test("Space turns the pages of a story card before it cues the room", () => {
  const session = startedSession();
  const seen = [];
  for (let turn = 0; turn < 2; turn += 1) {
    seen.push([session.snapshot().phase, session.snapshot().page, session.snapshot().pages]);
    session.advance();
  }
  assert.deepEqual(seen, [
    ["telling", 0, 2],
    ["telling", 1, 2],
  ]);
  assert.equal(session.snapshot().phase, "shout");
});

test("back turns a page first, and leaves the card only from its first page", () => {
  const session = startedSession();
  session.advance();
  session.back();
  assert.equal(session.snapshot().page, 0);
  session.back();
  assert.equal(session.snapshot().stepIndex, 0);
});

test("a game's how-to card shows its story page, then its play page, then counts down", () => {
  const session = startedSession();
  session.jumpTo(2);
  assert.deepEqual([session.snapshot().phase, session.snapshot().page], ["howTo", 0]);
  session.advance();
  assert.deepEqual([session.snapshot().phase, session.snapshot().page], ["howTo", 1]);
  session.advance();
  assert.equal(session.snapshot().phase, "countdown");
});

test("jumping to a card starts it on its first page", () => {
  const session = startedSession();
  session.advance();
  session.jumpTo(2);
  session.jumpTo(1);
  assert.equal(session.snapshot().page, 0);
});

test("back from the shout returns to the last screen of the telling", () => {
  const session = startedSession();
  session.advance();
  session.advance();
  assert.equal(session.snapshot().phase, "shout");
  session.back();
  assert.deepEqual([session.snapshot().phase, session.snapshot().page], ["telling", 1]);
});

test("back from a game in play returns to its how-to screen, and back from a card opens the earlier card on its last screen", () => {
  const session = startedSession();
  session.jumpTo(2);
  session.advance();
  session.advance();
  assert.equal(session.snapshot().phase, "countdown");
  session.back();
  assert.deepEqual([session.snapshot().phase, session.snapshot().page], ["howTo", 1]);
  session.back();
  session.back();
  assert.deepEqual(
    [session.snapshot().stepIndex, session.snapshot().phase, session.snapshot().page],
    [1, "telling", 1],
  );
});

test("back returns to the card the host came from, not one the game dropped", () => {
  const session = createSession({
    steps,
    createGame: () => null,
    notify: () => {},
    pagesIn,
    chooseNextStep: (index) => (index === 2 ? 3 : index),
  });
  session.jumpTo(1);
  session.skip();
  assert.equal(session.snapshot().stepIndex, 3);
  session.back();
  assert.equal(session.snapshot().stepIndex, 1);
});
