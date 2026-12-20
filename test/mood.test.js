import assert from "node:assert/strict";
import { test } from "node:test";
import { SPRITE_IDS } from "../src/art/pixels.js";
import { explainers } from "../src/explainers.js";
import { beats } from "../src/story.js";

const LEAD = "#17101f";
const MIN_CONTRAST = 3;

function luminance(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

test("every beat has a hex mood that stands out from the lead", () => {
  beats.forEach(({ id, mood }) => {
    assert.match(mood, /^#[0-9a-f]{6}$/i, `${id} mood`);
    assert.ok(contrast(mood, LEAD) >= MIN_CONTRAST, `${id} mood contrast`);
  });
});

test("every beat icon and every explainer hero is a real sprite", () => {
  beats.forEach(({ id, icon }) => assert.ok(SPRITE_IDS.includes(icon), `${id} icon`));
  Object.entries(explainers).forEach(([id, { sprite }]) =>
    assert.ok(SPRITE_IDS.includes(sprite), `${id} sprite`),
  );
});
