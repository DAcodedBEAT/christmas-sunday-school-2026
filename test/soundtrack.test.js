import assert from "node:assert/strict";
import { test } from "node:test";
import { MOMENT_TUNES } from "../src/music/tunes.js";
import { arrangementFor, createSoundtrack } from "../src/soundtrack.js";

function recordingPlayer() {
  const calls = [];
  return {
    calls,
    play: (tune, style) => calls.push(["play", tune, style]),
    setLevel: (level) => calls.push(["level", level]),
    toggleMuted: () => calls.push(["mute"]),
  };
}

test("each story beat plays its own carol, quietly while people read", () => {
  const player = recordingPlayer();
  const soundtrack = createSoundtrack({ player, canPlay: () => true });
  soundtrack.follow({ step: { kind: "story", beat: { id: "magi" } }, phase: null });
  assert.deepEqual(player.calls, [
    ["play", MOMENT_TUNES.magi.tune, "story"],
    ["level", "reading"],
  ]);
});

test("the music comes up during a duel and drops again for the result", () => {
  const player = recordingPlayer();
  const soundtrack = createSoundtrack({ player, canPlay: () => true });
  const duel = { kind: "duel", beat: { id: "journey" } };
  soundtrack.follow({ step: duel, phase: "playing" });
  soundtrack.follow({ step: duel, phase: "result" });
  assert.deepEqual(
    player.calls.filter(([call]) => call === "level"),
    [
      ["level", "playing"],
      ["level", "reading"],
    ],
  );
});

test("title, quiz and finale have their own tunes", () => {
  const player = recordingPlayer();
  const soundtrack = createSoundtrack({ player, canPlay: () => true });
  ["title", "quiz", "finale"].forEach((kind) => soundtrack.follow({ step: { kind }, phase: null }));
  assert.deepEqual(
    player.calls.filter(([call]) => call === "play").map(([, tune]) => tune),
    [MOMENT_TUNES.title.tune, MOMENT_TUNES.quiz.tune, MOMENT_TUNES.finale.tune],
  );
});

test("nothing plays before the browser allows sound", () => {
  const player = recordingPlayer();
  createSoundtrack({ player, canPlay: () => false }).follow({
    step: { kind: "title" },
    phase: null,
  });
  assert.deepEqual(player.calls, []);
});

test("story cards, how-to cards, results and the finale get the gentle arrangement", () => {
  const duel = { kind: "duel", beat: { id: "journey" } };
  assert.equal(arrangementFor({ step: { kind: "story" }, phase: "telling" }), "story");
  assert.equal(arrangementFor({ step: duel, phase: "howTo" }), "story");
  assert.equal(arrangementFor({ step: duel, phase: "result" }), "story");
  assert.equal(arrangementFor({ step: { kind: "finale" }, phase: null }), "story");
});

test("games, the bonus round, the quiz, the scoreboard and the title get the beat", () => {
  const duel = { kind: "duel", beat: { id: "journey" } };
  ["countdown", "playing", "stuck"].forEach((phase) =>
    assert.equal(arrangementFor({ step: duel, phase }), "game", phase),
  );
  assert.equal(arrangementFor({ step: { kind: "bonus" }, phase: "round" }), "game");
  ["title", "quiz", "scoreboard"].forEach((kind) =>
    assert.equal(arrangementFor({ step: { kind }, phase: null }), "game", kind),
  );
});

test("the beat starts with the countdown and gives way to the gentle carol at the result", () => {
  const player = recordingPlayer();
  const soundtrack = createSoundtrack({ player, canPlay: () => true });
  const duel = { kind: "duel", beat: { id: "journey" } };
  ["howTo", "countdown", "playing", "result"].forEach((phase) =>
    soundtrack.follow({ step: duel, phase }),
  );
  assert.deepEqual(
    player.calls.filter(([call]) => call === "play").map(([, , style]) => style),
    ["story", "game", "game", "story"],
  );
});
