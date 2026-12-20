import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const RUNS = 1200;
const ACTIONS_PER_RUN = 160;
const MOVES_TO_REACH_THE_FINALE = 4000;
const PHASES = [
  null,
  "telling",
  "shout",
  "shouted",
  "howTo",
  "countdown",
  "playing",
  "stuck",
  "result",
  "round",
  "roundOver",
  "ask",
  "reveal",
];
const PHASES_SHOWN_ON_THE_PLAY_FIELD = ["countdown", "playing", "result", "round", "roundOver"];
const CONTROL_MODES = ["keys", "motion", "buttons"];

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function assertFinite(value, label) {
  assert.ok(Number.isFinite(value), `${label} is ${value}`);
}

function recordingContext() {
  const calls = { count: 0 };
  const special = {
    createImageData: (width = 1, height = 1) => ({
      width,
      height,
      data: new Uint8ClampedArray(Math.max(1, width * height * 4)),
    }),
    getImageData: (x, y, width = 1, height = 1) => special.createImageData(width, height),
    measureText: (text = "") => ({ width: String(text).length * 10 }),
    createPattern: () => ({ setTransform() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const properties = {};
  return new Proxy(properties, {
    get(target, name) {
      if (name === "calls") return calls;
      if (name in special) return special[name];
      if (name in target) return target[name];
      return () => {
        calls.count += 1;
      };
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
}

class FakeStyle {
  setProperty(name, value) {
    this[name] = String(value);
  }

  removeProperty(name) {
    delete this[name];
  }
}

class FakeElement {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.style = new FakeStyle();
    this.className = "";
    this.hidden = false;
    this.ownText = "";
    this.classList = {
      toggle: () => {},
      add: () => {},
      remove: () => {},
    };
  }

  get textContent() {
    return this.ownText + this.children.map((child) => child.textContent ?? child).join("");
  }

  set textContent(text) {
    this.ownText = String(text);
    this.children = [];
  }

  getContext() {
    return recordingContext();
  }

  append(...nodes) {
    nodes.forEach((node) => {
      assert.ok(node !== undefined && node !== null, "appended nothing");
      this.children.push(node);
    });
  }

  prepend(...nodes) {
    this.children.unshift(...nodes);
  }

  replaceChildren(...nodes) {
    this.ownText = "";
    this.children = [];
    this.append(...nodes);
  }

  querySelector(selector) {
    const className = selector.slice(1);
    for (const child of this.children) {
      if (!(child instanceof FakeElement)) continue;
      if (child.className.split(" ").includes(className)) return child;
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
}

function fakeRoot() {
  const byId = new Map();
  return {
    querySelector: (selector) => {
      if (!byId.has(selector)) byId.set(selector, new FakeElement("div"));
      return byId.get(selector);
    },
  };
}

let realRandom;
let hadDocument;
let modules;

before(async () => {
  realRandom = Math.random;
  hadDocument = "document" in globalThis;
  if (!hadDocument) globalThis.document = { createElement: (tag) => new FakeElement(tag) };
  const [session, steps, games, statues, pacing, scoring, story, quiz, paceClock, views] =
    await Promise.all([
      import("../src/session.js"),
      import("../src/steps.js"),
      import("../src/games/index.js"),
      import("../src/games/statues.js"),
      import("../src/pacing.js"),
      import("../src/scoring.js"),
      import("../src/story.js"),
      import("../src/quiz.js"),
      import("../src/pace-clock.js"),
      import("../src/views.js"),
    ]);
  modules = {
    ...session,
    ...steps,
    ...games,
    ...statues,
    ...pacing,
    ...scoring,
    ...story,
    ...quiz,
    ...paceClock,
    ...views,
  };
});

after(() => {
  Math.random = realRandom;
  if (!hadDocument) delete globalThis.document;
});

function randomInput(random) {
  const roll = random();
  if (roll < 0.35) return { pressed: false, action: false, swing: false, x: 0, energy: 0 };
  if (roll < 0.4) return { pressed: true, action: true, x: Number.NaN, energy: Number.NaN };
  if (roll < 0.45) return undefined;
  return {
    pressed: random() < 0.5,
    action: random() < 0.3,
    swing: random() < 0.2,
    x: random() * 2 - 1,
    energy: random() * 3,
  };
}

function randomDt(random) {
  const roll = random();
  if (roll < 0.03) return 0;
  if (roll < 0.04) return -0.03;
  if (roll < 0.05) return Number.NaN;
  if (roll < 0.1) return 1e-6;
  if (roll < 0.15) return 0.05;
  if (roll < 0.2) return 1 + random() * 300;
  return random() * 0.05;
}

function randomRoom(random) {
  if (random() < 0.02) return { level: Number.NaN, saidTheLine: false };
  return { level: random() < 0.1 ? random() * 50 : random(), saidTheLine: random() < 0.1 };
}

function randomLimit(random) {
  const roll = random();
  if (roll < 0.4) return 45 * 60;
  if (roll < 0.6) return 35 * 60 - 180;
  return random() * 50 * 60 - 10 * 60;
}

function startFuzzedSession(random) {
  const { BOTH, NONE } = modules;
  const steps = modules.buildSteps({ beats: modules.beats, questions: modules.questions });
  const level = Math.floor(random() * 7) - 3;
  const limit = randomLimit(random);
  let nowMs = 0;
  const cues = [];
  const errors = [];
  let session;
  const paceClock = modules.createPaceClock({
    steps,
    stepIndex: () => session.snapshot().stepIndex,
    clock: () => nowMs,
  });
  session = modules.createSession({
    steps,
    createGame: (game) => modules.createGame(modules.pacedGame(game, level)),
    createBonus: () => modules.createStatues({ onLight: () => {} }),
    reportGameError: (error) => errors.push(error),
    notify: (cue) => {
      cues.push(cue);
      paceClock.startAfterTitle();
    },
    chooseNextStep: (stepIndex) => {
      const elapsed = paceClock.secondsSinceSessionBegan();
      const target = modules.skippingOptionalStepsToFinishOnTime(steps, stepIndex, elapsed, limit);
      paceClock.movedOffPlan(stepIndex, target);
      return target;
    },
  });
  const passTime = (seconds) => {
    nowMs += seconds * 1000;
  };
  return { session, steps, errors, cues, passTime, BOTH, NONE };
}

const views = () => modules.createViews(fakeRoot());

function renderThroughViews(shown, now, steps) {
  const duelUnderWay = (now.game || now.problem) && !["howTo", "stuck"].includes(now.phase);
  if (duelUnderWay) {
    assert.ok(PHASES_SHOWN_ON_THE_PLAY_FIELD.includes(now.phase), `play field in ${now.phase}`);
    shown.showPlay(now);
  } else {
    shown.showCard(now.step, now.phase, {
      intro: modules.intro,
      finale: modules.finale,
      notice: modules.NIV_NOTICE,
      starCount: now.starOwners.length,
      beatResults: now.beatResults,
      controlModes: [CONTROL_MODES[now.stepIndex % 3], CONTROL_MODES[(now.stepIndex + 1) % 3]],
      roomListening: now.stepIndex % 2 === 0,
    });
  }
  shown.showRoomVolume(now.shout);
  shown.showCheer(now);
  shown.showShoutWait(now.shoutWaitedLong);
  shown.showEarnedStars(now.starOwners);
  shown.showPath(
    modules.beats,
    modules.litBeats(steps, modules.beats.length, now.stepIndex, now.phase === "result"),
    now.step.beatIndex,
  );
}

function drawLikeMain(now) {
  const nothingToDraw =
    !now.game || ["howTo", "stuck"].includes(now.phase) || now.problem === modules.CRASHED;
  if (nothingToDraw) return;
  const ctx = recordingContext();
  const decided = now.step.kind === "bonus" ? now.phase === "roundOver" : now.phase === "result";
  now.game.draw(ctx, { decided });
}

function checkInvariants(fuzzed, shown) {
  const { session, steps } = fuzzed;
  const now = session.snapshot();
  const duelCount = steps.filter((step) => step.kind === "duel").length;
  const validResults = [
    undefined,
    0,
    1,
    modules.BOTH,
    modules.NONE,
    modules.DOUBLE_GOLD,
    modules.DOUBLE_BLUE,
  ];
  assert.ok(PHASES.includes(now.phase), `unknown phase ${now.phase}`);
  assert.ok(Number.isInteger(now.stepIndex), `step index ${now.stepIndex}`);
  assert.ok(now.stepIndex >= 0 && now.stepIndex < steps.length, `step ${now.stepIndex}`);
  assert.equal(now.step, steps[now.stepIndex]);
  assertFinite(now.countdownShown, "countdownShown");
  assertFinite(now.shout.filled, "shout filled");
  assertFinite(now.shout.loudness, "shout loudness");
  assertFinite(now.cheer.filled, "cheer filled");
  assertFinite(now.cheer.loudness, "cheer loudness");
  assertFinite(now.cheer.count, "cheer count");
  if (now.step.kind !== "duel") assert.equal(now.result, undefined, `result on ${now.step.kind}`);
  if (now.phase === "result") assert.equal(now.step.kind, "duel");
  if (now.step.kind === "duel" && now.phase !== "result") assert.equal(now.result, undefined);
  assert.equal(now.beatResults.length, duelCount);
  now.beatResults.forEach((result) => assert.ok(validResults.includes(result), String(result)));
  const owners = now.beatResults.flatMap(modules.winnersOf).sort();
  assert.deepEqual([...now.starOwners].sort(), owners);
  renderThroughViews(shown, now, steps);
  drawLikeMain(now);
}

function reachTheFinale(fuzzed, random) {
  const { session, steps } = fuzzed;
  for (let move = 0; move < MOVES_TO_REACH_THE_FINALE; move += 1) {
    const now = session.snapshot();
    if (now.step.kind === "finale") return;
    if (["playing", "countdown", "round"].includes(now.phase)) {
      fuzzed.passTime(1);
      session.tick(1, [randomInput(random), randomInput(random)]);
    } else {
      session.advance();
    }
  }
  const stuckAt = session.snapshot();
  assert.fail(`no way forward from step ${stuckAt.stepIndex} of ${steps.length}: ${stuckAt.phase}`);
}

function playAFrame({ session, passTime }, random) {
  const dt = randomDt(random);
  passTime(dt * (random() < 0.1 ? 60 : 1));
  session.tick(dt, [randomInput(random), randomInput(random)], randomRoom(random));
}

function comeBackToAHiddenTab({ session, passTime }, random) {
  passTime(random() * 600);
  session.tick(randomDt(random), []);
}

const WEIGHTED_ACTIONS = [
  [55, playAFrame],
  [20, ({ session }) => session.advance()],
  [4, ({ session }) => session.skip()],
  [3, ({ session }) => session.back()],
  [
    2,
    ({ session, steps }, random) => session.jumpTo(Math.floor(random() * (steps.length + 6)) - 3),
  ],
  [1, ({ session }) => session.restart()],
  [3, ({ session }) => session.replay()],
  [4, ({ session, BOTH }, random) => session.awardByHand([0, 1, BOTH][Math.floor(random() * 3)])],
  [2, ({ session }) => session.failGame()],
  [6, comeBackToAHiddenTab],
];
const TOTAL_WEIGHT = WEIGHTED_ACTIONS.reduce((total, [weight]) => total + weight, 0);

function randomAction(fuzzed, random) {
  let roll = random() * TOTAL_WEIGHT;
  const [, action] = WEIGHTED_ACTIONS.find(([weight]) => (roll -= weight) < 0);
  action(fuzzed, random);
}

test("random host and player actions never break the session or the screen", () => {
  for (let run = 0; run < RUNS; run += 1) {
    const random = mulberry32(run + 1);
    Math.random = mulberry32(run + 1000003);
    const fuzzed = startFuzzedSession(random);
    const shown = views();
    try {
      checkInvariants(fuzzed, shown);
      const actions = Math.floor(random() * ACTIONS_PER_RUN);
      for (let action = 0; action < actions; action += 1) {
        randomAction(fuzzed, random);
        checkInvariants(fuzzed, shown);
      }
      reachTheFinale(fuzzed, random);
      checkInvariants(fuzzed, shown);
      assert.deepEqual(fuzzed.errors, []);
    } catch (error) {
      error.message = `run ${run}: ${error.message}`;
      throw error;
    }
  }
});

test("the stuck reminder always resumes play on advance", () => {
  Math.random = mulberry32(99);
  const fuzzed = startFuzzedSession(mulberry32(77));
  const { session, steps } = fuzzed;
  let reminded = 0;
  steps.forEach((step, index) => {
    if (step.kind !== "duel") return;
    session.jumpTo(index);
    session.advance();
    session.tick(3.5, []);
    for (let frame = 0; frame < 2000 && session.snapshot().phase === "playing"; frame += 1) {
      session.tick(0.05, []);
    }
    if (session.snapshot().phase !== "stuck") return;
    reminded += 1;
    session.advance();
    assert.equal(session.snapshot().phase, "playing");
  });
  assert.ok(reminded > 0);
});
