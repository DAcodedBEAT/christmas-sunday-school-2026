import assert from "node:assert/strict";
import test from "node:test";
import { beats, finale } from "../src/story.js";
import { buildSteps } from "../src/steps.js";
import { questions } from "../src/quiz.js";
import { hostScript, readingSeconds, scriptFor } from "../src/host-script.js";
import { COLLECT, asides } from "../src/host-asides.js";
import { trivia } from "../src/host-trivia.js";

const readingText = (id) => hostScript.beats[id].readAloud.map((part) => part.text).join(" ");

test("every story beat has a script with an NIV reading", () => {
  for (const beat of beats) {
    assert.ok(hostScript.beats[beat.id].readAloud.length > 0, beat.id);
  }
});

test("the reading contains the NIV line shown on the story card", () => {
  for (const beat of beats.filter((each) => each.scripture.text)) {
    assert.ok(readingText(beat.id).includes(beat.scripture.text), beat.id);
  }
  assert.ok(readingText("finale").includes(finale.scripture.text));
});

test("every kind of step has something to say", () => {
  const steps = buildSteps({ beats, questions });
  for (const step of steps) {
    assert.ok(scriptFor(step).length > 0, step.kind);
  }
});

test("every story beat and the finale have trivia with answers and references", () => {
  for (const id of [...beats.map((beat) => beat.id), "finale"]) {
    const { questions, fun } = trivia[id];
    assert.ok(questions.length >= 2 && fun, id);
    for (const each of questions) assert.ok(each.answer && each.reference && each.forWho, id);
  }
});

test("every story beat and the finale have an asides entry", () => {
  for (const id of [...beats.map((beat) => beat.id), "finale"]) {
    assert.ok(Array.isArray(asides[id]?.btw) && Array.isArray(asides[id]?.say), id);
  }
});

test("the title and finale scripts include the collect", () => {
  const steps = buildSteps({ beats, questions });
  for (const kind of ["title", "finale"]) {
    const sections = scriptFor(steps.find((step) => step.kind === kind));
    assert.ok(
      sections.some((section) => section.lines?.includes(COLLECT)),
      kind,
    );
  }
});

test("reading time exists for story steps only and the core reading is no longer than all of it", () => {
  const steps = buildSteps({ beats, questions });
  for (const step of steps) {
    const reading = readingSeconds(step, 70);
    if (step.kind !== "story") {
      assert.equal(reading, null, step.kind);
      continue;
    }
    assert.ok(reading.core > 0 && reading.core <= reading.all, step.beat.id);
    assert.equal(reading.plannedSeconds, 70);
  }
});

test("a game with a host tip shows it in the host script", () => {
  const steps = buildSteps({ beats, questions });
  const tipped = steps.filter((step) => step.game?.hostTip);
  assert.ok(tipped.length >= 4);
  for (const step of tipped) {
    assert.ok(
      scriptFor(step).some((section) => section.lines.includes(step.game.hostTip)),
      step.game.name,
    );
  }
});
