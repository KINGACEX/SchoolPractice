import test from "node:test";
import assert from "node:assert/strict";
import { validateImportedQuestionBank } from "../src/lib/question-bank.ts";

const question = (overrides = {}) => ({
  id: "q1", subject: "Physics", topic: "Motion", round: "Fundamentals",
  level: "Foundation", prompt: "Define speed.", answer: "Distance travelled per unit time.",
  explanation: "Speed is distance divided by time.", source: "Test", ...overrides
});
const ids = ["existing"];
let next = 0;
const makeId = () => "generated-" + (++next);

test("accepts a valid question and trims text", () => {
  const result = validateImportedQuestionBank([question({ topic: " Motion " })], [], makeId);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.questions[0].topic, "Motion");
});

test("rejects a non-array and an empty array", () => {
  assert.equal(validateImportedQuestionBank({}, [], makeId).ok, false);
  assert.equal(validateImportedQuestionBank([], [], makeId).ok, false);
});

test("rejects malformed questions rather than importing partial data", () => {
  const result = validateImportedQuestionBank([question(), { subject: "Other" }], [], makeId);
  assert.equal(result.ok, false);
});

test("rejects unsupported round, level and subject values", () => {
  assert.equal(validateImportedQuestionBank([question({ subject: "Other" })], [], makeId).ok, false);
  assert.equal(validateImportedQuestionBank([question({ round: "Unknown" })], [], makeId).ok, false);
  assert.equal(validateImportedQuestionBank([question({ level: "Expert" })], [], makeId).ok, false);
});

test("requires usable options and riddle clues", () => {
  assert.equal(validateImportedQuestionBank([question({ options: ["A"] })], [], makeId).ok, false);
  assert.equal(validateImportedQuestionBank([question({ round: "Riddles" })], [], makeId).ok, false);
  assert.equal(validateImportedQuestionBank([question({ round: "Riddles", clues: ["Clue 1", "Clue 2"] })], [], makeId).ok, true);
});

test("replaces missing or colliding IDs", () => {
  const result = validateImportedQuestionBank([question(), question({ id: "existing" }), question()], ids, makeId);
  assert.equal(result.ok, true);
  if (result.ok) {
    const generated = result.questions.map(q => q.id);
    assert.equal(new Set(generated).size, 3);
    assert.ok(generated.every(id => id !== "existing"));
  }
});

test("rejects excessively large imports", () => {
  const result = validateImportedQuestionBank(Array.from({ length: 5001 }, () => question()), [], makeId);
  assert.equal(result.ok, false);
});
