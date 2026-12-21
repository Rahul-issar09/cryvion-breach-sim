const assert = require("node:assert/strict");
const { validateSummary, filterEvents, compareOutcomes, severityDistribution } = require("../dashboard/app.js");
const valid = {schema_version: 1, source_label: "Synthetic", runs: [{run_id: "sample", alert_count: 0, techniques: {observed_ids: []}, timeline: [], control_outcomes: null}]};
assert.equal(validateSummary(valid), valid);
for (const value of [null, {}, {...valid, schema_version: 2}, {...valid, runs: [{...valid.runs[0], alert_count: 1}]}]) {
  assert.throws(() => validateSummary(value));
}
console.log("Dashboard summary validation passed");

const events = [{severity: 5, rule_id: "100112", technique_ids: ["T1110"]}, {severity: 4, rule_id: "<img>", technique_ids: []}];
assert.equal(filterEvents(events, {severity: "5", rule: "100112", technique: "T1110"}).length, 1);
assert.equal(filterEvents(events, {severity: "", rule: "<img>", technique: "T1110"}).length, 0);
assert.equal(filterEvents(events, {severity: "", rule: "", technique: ""}).length, 2);

assert.throws(() => validateSummary({...valid, runs: [{...valid.runs[0], alert_count: 1, timeline: [null]}]}));
const markup = "<img src=x onerror=alert(1)>";
assert.equal(validateSummary({...valid, source_label: markup}).source_label, markup);

const outcome = {scenario: "hardened", planned_count: 1, blocked_fraction: 1, counts: {blocked: 1, allowed: 0, inconclusive: 0, untested: 0}, objectives: [{objective: "one", outcome: "blocked", evidence_id: "sample", independent: true}]};
assert.equal(validateSummary({...valid, runs: [{...valid.runs[0], control_outcomes: outcome}]}).runs[0].control_outcomes, outcome);
assert.throws(() => validateSummary({...valid, runs: [{...valid.runs[0], control_outcomes: {...outcome, objectives: [{...outcome.objectives[0], evidence_id: ""}]}}]}));

const compared = compareOutcomes({control_outcomes: outcome}, {control_outcomes: {...outcome, objectives: [{objective: "other", outcome: "untested", evidence_id: "", independent: false}]}});
assert.equal(compared.length, 2);
assert.equal(compared[0].baseline.evidence_id, "sample");
assert.equal(compared[0].hardened, null);
assert.equal(compareOutcomes(null, null).length, 0);

const distribution = severityDistribution([{severity: 4}, {severity: 4}, {severity: 10}]);
assert.equal(distribution[4], 2);
assert.equal(distribution[10], 1);
assert.equal(severityDistribution([]).reduce((a, b) => a + b, 0), 0);

assert.throws(() => validateSummary({...valid, runs: [valid.runs[0], valid.runs[0]]}));
assert.throws(() => validateSummary({...valid, runs: [{...valid.runs[0], techniques: {observed_ids: ["T1110"]}}]}));
assert.throws(() => validateSummary({...valid, runs: [{...valid.runs[0], control_outcomes: {...outcome, objectives: [{...outcome.objectives[0], evidence_id: "   "}]}}]}));
