const assert = require("node:assert/strict");
const { validateSummary } = require("../dashboard/app.js");
const valid = {schema_version: 1, source_label: "Synthetic", runs: [{run_id: "sample", alert_count: 0, techniques: {observed_ids: []}, timeline: [], control_outcomes: null}]};
assert.equal(validateSummary(valid), valid);
for (const value of [null, {}, {...valid, schema_version: 2}, {...valid, runs: [{...valid.runs[0], alert_count: 1}]}]) {
  assert.throws(() => validateSummary(value));
}
console.log("Dashboard summary validation passed");
