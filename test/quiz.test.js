import assert from "node:assert/strict";
import { test } from "node:test";
import { questions } from "../src/quiz.js";

test("every question has a statement, an explanation and a reference", () => {
  for (const question of questions) {
    assert.ok(question.statement.length > 0);
    assert.ok(question.explanation.length > 0);
    assert.match(question.reference, /^(Matthew|Luke) \d+/);
  }
});

test("only a statement the Bible does not support can say the Bible says something different", () => {
  for (const question of questions.filter((each) => each.differs)) {
    assert.equal(question.inTheBible, false);
  }
});

test("the quiz tells apart what the Bible says, what it leaves out and what it contradicts", () => {
  assert.ok(questions.some((question) => question.inTheBible));
  assert.ok(questions.some((question) => !question.inTheBible && !question.differs));
  assert.ok(questions.some((question) => question.differs));
});
