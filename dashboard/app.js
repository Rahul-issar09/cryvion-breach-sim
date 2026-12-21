"use strict";

function validateOutcomes(value) {
  if (value === null) return;
  if (!value || typeof value !== "object" || !["baseline", "hardened"].includes(value.scenario) ||
      !Array.isArray(value.objectives) || value.objectives.length === 0 ||
      !value.counts || value.planned_count !== value.objectives.length) throw new Error("Invalid outcomes");
  const counts = {blocked: 0, allowed: 0, inconclusive: 0, untested: 0};
  const seen = new Set();
  for (const entry of value.objectives) {
    if (!entry || typeof entry.objective !== "string" || !entry.objective || seen.has(entry.objective) ||
        !Object.hasOwn(counts, entry.outcome) || typeof entry.evidence_id !== "string" ||
        typeof entry.independent !== "boolean" ||
        (["blocked", "allowed"].includes(entry.outcome) && (!entry.evidence_id || !entry.independent))) throw new Error("Invalid outcomes");
    seen.add(entry.objective);
    counts[entry.outcome]++;
  }
  if (Object.keys(counts).some(key => value.counts[key] !== counts[key]) ||
      value.blocked_fraction !== counts.blocked / value.planned_count) throw new Error("Invalid outcomes");
}

function validateSummary(data) {
  if (!data || typeof data !== "object" || data.schema_version !== 1 ||
      typeof data.source_label !== "string" || !Array.isArray(data.runs)) throw new Error("Invalid summary");
  for (const run of data.runs) {
    if (!run || typeof run.run_id !== "string" || !Number.isInteger(run.alert_count) ||
        run.alert_count < 0 || !run.techniques || !Array.isArray(run.techniques.observed_ids) ||
        !run.techniques.observed_ids.every(id => typeof id === "string") || !Array.isArray(run.timeline) ||
        run.timeline.length !== run.alert_count) throw new Error("Invalid summary");
    validateOutcomes(run.control_outcomes);
    for (const event of run.timeline) {
      if (!event || typeof event !== "object" || event.run_id !== run.run_id ||
          typeof event.event_id !== "string" || typeof event.timestamp !== "string" ||
          typeof event.rule_id !== "string" || !Number.isInteger(event.severity) ||
          event.severity < 0 || event.severity > 15 ||
          (event.technique_ids !== undefined && (!Array.isArray(event.technique_ids) ||
            !event.technique_ids.every(id => typeof id === "string")))) throw new Error("Invalid summary");
    }
  }
  return data;
}

function filterEvents(events, filters) {
  return events.filter(event =>
    (filters.severity === "" || String(event.severity) === filters.severity) &&
    (!filters.rule || event.rule_id === filters.rule) &&
    (!filters.technique || (event.technique_ids || []).includes(filters.technique)));
}
function compareOutcomes(baseline, hardened) {
  const left = new Map((baseline?.control_outcomes?.objectives || []).map(entry => [entry.objective, entry]));
  const right = new Map((hardened?.control_outcomes?.objectives || []).map(entry => [entry.objective, entry]));
  return [...new Set([...left.keys(), ...right.keys()])].sort().map(objective => ({
    objective, baseline: left.get(objective) || null, hardened: right.get(objective) || null
  }));
}
if (typeof module !== "undefined") module.exports = { validateSummary, filterEvents, compareOutcomes };
if (typeof document !== "undefined") {
  const input = document.getElementById("summary");
  const status = document.getElementById("status");
  const overview = document.getElementById("overview");
  const timeline = document.getElementById("timeline");
  const timelineStatus = document.getElementById("timeline-status");
  const filters = document.getElementById("filters");
  const baselineSelect = document.getElementById("baseline-run");
  const hardenedSelect = document.getElementById("hardened-run");
  const comparison = document.getElementById("comparison");
  const comparisonStatus = document.getElementById("comparison-status");
  let runs = [];
  let events = [];
  let requestId = 0;
  const line = (parent, tag, value) => {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
  };
  function renderComparison() {
    comparison.replaceChildren();
    const baseline = runs.find(run => run.run_id === baselineSelect.value);
    const hardened = runs.find(run => run.run_id === hardenedSelect.value);
    const rows = compareOutcomes(baseline, hardened);
    comparisonStatus.textContent = baseline && hardened ? "Comparing selected runs." : "Select both scenarios; missing observations remain unavailable.";
    for (const row of rows) {
      const tr = document.createElement("tr");
      line(tr, "th", row.objective);
      for (const entry of [row.baseline, row.hardened]) {
        line(tr, "td", entry ? entry.outcome + " / " + (entry.evidence_id || "no evidence reference") : "Not planned or unavailable");
      }
      comparison.appendChild(tr);
    }
  }
  function populateComparison() {
    for (const [select, scenario] of [[baselineSelect, "baseline"], [hardenedSelect, "hardened"]]) {
      select.replaceChildren();
      const placeholder = document.createElement("option");
      placeholder.value = ""; placeholder.textContent = "Select " + scenario + " run"; select.appendChild(placeholder);
      for (const run of runs.filter(run => run.control_outcomes?.scenario === scenario)) {
        const option = document.createElement("option");
        option.value = run.run_id; option.textContent = run.run_id; select.appendChild(option);
      }
      if (select.options.length === 2) select.selectedIndex = 1;
    }
    renderComparison();
  }
  baselineSelect.addEventListener("change", renderComparison);
  hardenedSelect.addEventListener("change", renderComparison);
  function renderTimeline() {
    timeline.replaceChildren();
    const found = filterEvents(events, {severity: filters.severity.value, rule: filters.rule.value, technique: filters.technique.value});
    timelineStatus.textContent = found.length ? found.length + " matching events" : "No matching events.";
    for (const event of found) {
      const card = document.createElement("article");
      line(card, "h3", event.timestamp + " - " + event.run_id);
      line(card, "p", "Event: " + event.event_id + "; rule: " + event.rule_id + "; severity: " + event.severity);
      line(card, "p", "Techniques: " + ((event.technique_ids || []).join(", ") || "none"));
      timeline.appendChild(card);
    }
  }
  filters.addEventListener("input", renderTimeline);
  filters.addEventListener("reset", () => setTimeout(renderTimeline, 0));
  input.addEventListener("change", async () => {
    const currentRequest = ++requestId;
    overview.replaceChildren();
    timeline.replaceChildren();
    events = [];
    runs = [];
    populateComparison();
    timelineStatus.textContent = "Loading...";
    status.textContent = "Loading...";
    try {
      if (!input.files.length) throw new Error("No file");
      const data = validateSummary(JSON.parse(await input.files[0].text()));
      if (currentRequest !== requestId) return;
      status.textContent = data.source_label + (data.runs.length ? "" : " - no runs");
      runs = data.runs;
      populateComparison();
      events = data.runs.flatMap(run => run.timeline);
      renderTimeline();
      for (const run of data.runs) {
        const card = document.createElement("article");
        line(card, "h2", run.run_id);
        line(card, "p", "Alerts: " + run.alert_count);
        line(card, "p", "Observed techniques: " + (run.techniques.observed_ids.join(", ") || "none"));
        line(card, "p", run.control_outcomes ? "Control outcomes: " + run.control_outcomes.scenario : "Control outcomes: unavailable");
        overview.appendChild(card);
      }
    } catch (_) {
      if (currentRequest !== requestId) return;
      overview.replaceChildren();
      timeline.replaceChildren();
      events = [];
      runs = [];
      populateComparison();
      timelineStatus.textContent = "No timeline available.";
      status.textContent = "Unable to read summary. Check the file and schema version.";
    }
  });
}
