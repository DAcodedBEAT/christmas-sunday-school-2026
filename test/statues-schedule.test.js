import assert from "node:assert/strict";
import { test } from "node:test";
import { seededRandom } from "../src/art/random.js";
import {
  DARK,
  DARK_SECONDS,
  LIGHT,
  LIGHT_SECONDS,
  WARNING,
  WARNING_SECONDS,
  nightSchedule,
  phaseIndexAt,
} from "../src/games/statues-schedule.js";

const ROUND_SECONDS = 55;
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const scheduleFor = (seed) => nightSchedule({ seconds: ROUND_SECONDS, random: seededRandom(seed) });
const lengthOf = ({ from, until }) => until - from;
const average = (values) => values.reduce((total, value) => total + value, 0) / values.length;
const EPSILON = 1e-9;

test("the same seed gives the same night", () => {
  assert.deepEqual(scheduleFor(3), scheduleFor(3));
  assert.notDeepEqual(scheduleFor(3), scheduleFor(4));
});

test("the night starts dark, and every light comes after a short warning", () => {
  for (const seed of SEEDS) {
    const schedule = scheduleFor(seed);
    assert.equal(schedule[0].kind, DARK);
    assert.equal(schedule[0].from, 0);
    schedule.forEach((phase, index) => {
      if (phase.kind !== LIGHT) return;
      assert.equal(schedule[index - 1].kind, WARNING);
      assert.ok(Math.abs(lengthOf(schedule[index - 1]) - WARNING_SECONDS) < EPSILON);
    });
  }
});

test("the phases follow on without gaps and cover the whole round", () => {
  for (const seed of SEEDS) {
    const schedule = scheduleFor(seed);
    schedule.slice(1).forEach((phase, index) => assert.equal(phase.from, schedule[index].until));
    assert.ok(schedule.at(-1).until >= ROUND_SECONDS);
  }
});

test("dark lasts 3.5 to 6.5 seconds and light 1.8 to 3 seconds", () => {
  for (const seed of SEEDS) {
    for (const phase of scheduleFor(seed)) {
      const range = { [DARK]: DARK_SECONDS, [LIGHT]: LIGHT_SECONDS }[phase.kind];
      if (!range) continue;
      assert.ok(lengthOf(phase) >= range.shortest - EPSILON, `${phase.kind} too short`);
      assert.ok(lengthOf(phase) <= range.longest + EPSILON, `${phase.kind} too long`);
    }
  }
});

test("the dark gets shorter as the round goes on", () => {
  const darks = SEEDS.flatMap((seed) => scheduleFor(seed).filter((phase) => phase.kind === DARK));
  const early = darks.filter((phase) => phase.from < ROUND_SECONDS / 3).map(lengthOf);
  const late = darks.filter((phase) => phase.from >= (2 * ROUND_SECONDS) / 3).map(lengthOf);
  assert.ok(average(late) < average(early), `${average(late)} against ${average(early)}`);
});

test("the phase at a moment is the one running then, and the last one after the end", () => {
  const schedule = scheduleFor(1);
  assert.equal(phaseIndexAt(schedule, 0), 0);
  assert.equal(phaseIndexAt(schedule, schedule[1].from), 1);
  assert.equal(phaseIndexAt(schedule, schedule[2].from + 0.01), 2);
  assert.equal(phaseIndexAt(schedule, 1000), schedule.length - 1);
});
