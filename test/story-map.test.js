import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTE } from "../src/art/palette.js";
import {
  BEAT_LOCATIONS,
  LOCATIONS,
  MAP_SIZE,
  mapPlan,
  starPixels,
  terrainPixels,
} from "../src/story-map.js";
import { beats } from "../src/story.js";

test("every beat maps to a known location inside the map", () => {
  beats.forEach(({ id }) => {
    const place = LOCATIONS[BEAT_LOCATIONS[id]];
    assert.ok(place, id);
    assert.ok(place.x >= 0 && place.x < MAP_SIZE.width, id);
    assert.ok(place.y >= 0 && place.y < MAP_SIZE.height, id);
  });
});

test("the map is drawn only in palette colors", () => {
  [terrainPixels(), starPixels()].forEach(({ cells }) =>
    assert.ok(cells.every((color) => color === null || color in PALETTE)),
  );
});

test("the marker is on the current place and the next stop is somewhere else", () => {
  beats.forEach(({ id }, index) => {
    const plan = mapPlan(beats, index);
    assert.equal(plan.current, LOCATIONS[BEAT_LOCATIONS[id]]);
    assert.equal(plan.label, plan.current.name);
    assert.notEqual(plan.next, plan.current);
  });
  assert.equal(mapPlan(beats, beats.length - 1).next, null);
});

test("the route behind the marker is lit and the route ahead is dim", () => {
  beats.forEach((_, index) => {
    const { dots, current } = mapPlan(beats, index);
    assert.equal(
      dots.some(({ travelled }) => travelled),
      index > 0 && dots.length > 0,
    );
    const marker = dots.find(({ x, y }) => x === current.x && y === current.y);
    assert.ok(marker, "the route passes through the current place");
    assert.equal(marker.travelled, index > 0);
  });
  const start = mapPlan(beats, 0);
  assert.ok(start.dots.every(({ travelled }) => !travelled));
  const end = mapPlan(beats, beats.length - 1);
  assert.ok(end.dots.every(({ travelled }) => travelled));
});

test("the lit part only grows as the story moves on", () => {
  const lit = beats.map(
    (_, index) => mapPlan(beats, index).dots.filter((dot) => dot.travelled).length,
  );
  lit.slice(1).forEach((count, index) => assert.ok(count >= lit[index]));
});
