import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, GROOVES } from "../src/music/arrangement.js";
import { isNoteName, lineBeats, parseLine, pitchToHertz } from "../src/music/notation.js";
import { DRUM_NAMES } from "../src/music/player.js";
import { TUNES } from "../src/music/tunes.js";

const games = TUNES.map((tune) => arrange(tune, "game"));
const pickupBeats = (tune) => parseLine(tune.bass)[0].beats % tune.beatsPerBar;
const downbeatHits = (tune, pickup) => {
  const hits = [];
  let beat = 0;
  for (const hit of parseLine(tune.drums)) {
    if (beat % tune.beatsPerBar === pickup) hits.push(hit.pitch);
    beat += hit.beats;
  }
  return hits;
};

test("the story arrangement is the carol as written, with no drums", () => {
  for (const tune of TUNES) {
    const story = arrange(tune, "story");
    assert.equal(story.drums, undefined, tune.id);
    assert.equal(story.bass, tune.bass, tune.id);
    assert.equal(story.beatsPerMinute, tune.beatsPerMinute, tune.id);
  }
});

test("the game arrangement keeps the melody note for note", () => {
  games.forEach((game, index) => assert.equal(game.melody, TUNES[index].melody, game.id));
});

test("the game arrangement is faster than the story arrangement", () => {
  games.forEach((game, index) =>
    assert.ok(game.beatsPerMinute > TUNES[index].beatsPerMinute, game.id),
  );
});

test("the bouncy bass and the drums last exactly as long as the melody", () => {
  for (const game of games) {
    assert.equal(lineBeats(game.bass), lineBeats(game.melody), game.id);
    assert.equal(lineBeats(game.drums), lineBeats(game.melody), game.id);
  }
});

test("the bouncy bass uses only valid notes and moves more than the written bass", () => {
  games.forEach((game, index) => {
    const notes = parseLine(game.bass);
    assert.ok(
      notes.every((note) => isNoteName(note.pitch)),
      game.id,
    );
    assert.ok(notes.length > 2 * parseLine(TUNES[index].bass).length, game.id);
  });
});

test("the bouncy bass starts each written bass note on its root", () => {
  for (const tune of TUNES) {
    const written = parseLine(tune.bass);
    const bouncy = parseLine(arrange(tune, "game").bass);
    let beat = 0;
    let step = 0;
    for (const root of written) {
      assert.equal(
        pitchToHertz(bouncy[step].pitch),
        pitchToHertz(root.pitch),
        `${tune.id} beat ${beat}`,
      );
      beat += root.beats;
      step += root.beats / bouncy[step].beats;
    }
  }
});

test("every drum hit is a drum the player can play", () => {
  for (const game of games) {
    for (const hit of parseLine(game.drums)) {
      assert.ok(DRUM_NAMES.includes(hit.pitch), `${game.id}: ${hit.pitch}`);
    }
  }
});

test("the kick lands on the first beat of every bar, after any pickup", () => {
  games.forEach((game, index) => {
    const hits = downbeatHits(game, pickupBeats(TUNES[index]));
    const patternBars = lineBeats(GROOVES[game.groove].drums) / game.beatsPerBar;
    assert.ok(Number.isInteger(patternBars), game.id);
    assert.ok(
      hits.every((hit, bar) => bar % patternBars !== 0 || hit === "kick"),
      game.id,
    );
  });
});

test("every groove swings within the beat or not at all", () => {
  for (const [name, groove] of Object.entries(GROOVES)) {
    assert.ok(groove.swing === undefined || (groove.swing > 0.5 && groove.swing < 0.75), name);
  }
});
