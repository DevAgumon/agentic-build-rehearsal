import test from "node:test";
import assert from "node:assert/strict";

import { buildProposal, getOriginalPlan, SCENARIOS } from "./app.js";

test("every scenario returns a five-day proposal", () => {
  for (const scenario of SCENARIOS) {
    const proposal = buildProposal(scenario.id);
    assert.equal(proposal.plan.length, 5);
    assert.ok(proposal.plan.some((item) => item.changed));
  }
});

test("proposal generation does not mutate the original plan", () => {
  const before = getOriginalPlan();
  buildProposal("missed");
  assert.deepEqual(getOriginalPlan(), before);
});

test("unknown scenarios fail clearly", () => {
  assert.throws(() => buildProposal("unknown"), /Unknown scenario/);
});
