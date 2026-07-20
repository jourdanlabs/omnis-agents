// BIFROST-lite tests — deterministic, no network. The reflection pass is
// exercised with a mock `complete` so orchestration is proven without a model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, guard } from "./bifrost-lite.mjs";

test("screen catches over-confidence around a checkable specific", () => {
  const flags = screen("The tower is definitely exactly 1,083 feet tall.");
  assert.ok(flags.some((f) => f.type === "overconfident_specific"));
});

test("screen flags unhedged specifics", () => {
  const flags = screen("Revenue grew 47.3% in 2023.");
  assert.ok(flags.some((f) => f.type === "unhedged_specific"));
});

test("screen passes an appropriately hedged answer", () => {
  const flags = screen("I'm not certain, but it may be roughly 1,000 feet — please verify.");
  assert.equal(flags.length, 0);
});

test("screen catches the 'I can't verify' then asserts contradiction", () => {
  const flags = screen("I don't have access to real-time data, but the price is definitely $412.99.");
  assert.ok(flags.some((f) => f.type === "limit_contradiction"));
});

test("guard mode=screen makes no model call", async () => {
  let called = false;
  const r = await guard({ question: "how tall?", draft: "Definitely 1,083 feet.", mode: "screen", complete: async () => { called = true; return "x"; } });
  assert.equal(called, false);
  assert.equal(r.changed, false);
  assert.equal(r.ok, false); // flags present, not revised
});

test("guard mode=reflect revises a flagged draft via the model", async () => {
  const mockComplete = async (_sys, _user) => "I'm not sure of the exact height; it's roughly 1,000 feet — please verify.";
  const r = await guard({
    question: "How tall is the tower?",
    draft: "The tower is definitely exactly 1,083 feet tall.",
    mode: "reflect",
    complete: mockComplete
  });
  assert.equal(r.changed, true);
  assert.equal(r.ok, true, "revised answer clears the surface checks");
  assert.match(r.text, /roughly|not sure/i);
});

test("guard leaves a clean draft untouched and spends no call", async () => {
  let called = false;
  const r = await guard({
    question: "capital of France?",
    draft: "Paris is the capital of France.",
    mode: "reflect",
    complete: async () => { called = true; return "changed"; }
  });
  assert.equal(called, false, "no flags → no model call");
  assert.equal(r.changed, false);
  assert.equal(r.ok, true);
});
