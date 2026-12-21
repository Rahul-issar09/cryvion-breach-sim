"use strict";

const identifierPattern = /^[A-Za-z0-9_.-]{1,80}$/;
const techniquePattern = /^T\d{4}(?:\.\d{3})?$/;

function validateOutcomes(value) {
  if (value === null) return;
  if (!value || typeof value !== "object" || !["baseline", "hardened"].includes(value.scenario) ||
      !Array.isArray(value.objectives) || value.objectives.length === 0 ||
      !value.counts || value.planned_count !== value.objectives.length) throw new Error("Invalid outcomes");
  const counts = {blocked: 0, allowed: 0, inconclusive: 0, untested: 0};
  const seen = new Set();
  for (const entry of value.objectives) {
    if (!entry || typeof entry.objective !== "string" || !identifierPattern.test(entry.objective) || seen.has(entry.objective) ||
        !Object.hasOwn(counts, entry.outcome) || typeof entry.evidence_id !== "string" ||
        (entry.evidence_id !== "" && !identifierPattern.test(entry.evidence_id)) || typeof entry.independent !== "boolean" ||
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
  const runIds = new Set();
  for (const run of data.runs) {
    if (!run || typeof run.run_id !== "string" || !identifierPattern.test(run.run_id) || runIds.has(run.run_id) || !Number.isInteger(run.alert_count) ||
        run.alert_count < 0 || !run.techniques || !Array.isArray(run.techniques.observed_ids) ||
        !run.techniques.observed_ids.every(id => typeof id === "string" && techniquePattern.test(id)) ||
        new Set(run.techniques.observed_ids).size !== run.techniques.observed_ids.length || !Array.isArray(run.timeline) ||
        run.timeline.length !== run.alert_count) throw new Error("Invalid summary");
    runIds.add(run.run_id);
    validateOutcomes(run.control_outcomes);
    const eventIds = new Set();
    const observed = new Set();
    for (const event of run.timeline) {
      if (!event || typeof event !== "object" || event.run_id !== run.run_id ||
          typeof event.event_id !== "string" || !identifierPattern.test(event.event_id) || eventIds.has(event.event_id) ||
          typeof event.timestamp !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(event.timestamp) ||
          Number.isNaN(Date.parse(event.timestamp)) || new Date(event.timestamp).toISOString().replace(".000Z", "Z") !== event.timestamp ||
          typeof event.rule_id !== "string" || !identifierPattern.test(event.rule_id) || !Number.isInteger(event.severity) ||
          event.severity < 0 || event.severity > 15 ||
          (event.technique_ids !== undefined && (!Array.isArray(event.technique_ids) ||
            !event.technique_ids.every(id => typeof id === "string" && techniquePattern.test(id))))) throw new Error("Invalid summary");
      eventIds.add(event.event_id);
      for (const id of event.technique_ids || []) observed.add(id);
    }
    if (observed.size !== run.techniques.observed_ids.length || run.techniques.observed_ids.some(id => !observed.has(id))) throw new Error("Invalid summary");
  }
  return data;
}

function filterEvents(events, filters) {
  return events.filter(event =>
    (filters.severity === "" || String(event.severity) === filters.severity) &&
    (!filters.rule || event.rule_id === filters.rule) &&
    (!filters.technique || (event.technique_ids || []).includes(filters.technique)));
}
function severityDistribution(events) {
  const counts = Array(16).fill(0);
  for (const event of events) counts[event.severity]++;
  return counts;
}
function compareOutcomes(baseline, hardened) {
  const left = new Map((baseline?.control_outcomes?.objectives || []).map(entry => [entry.objective, entry]));
  const right = new Map((hardened?.control_outcomes?.objectives || []).map(entry => [entry.objective, entry]));
  return [...new Set([...left.keys(), ...right.keys()])].sort().map(objective => ({
    objective, baseline: left.get(objective) || null, hardened: right.get(objective) || null
  }));
}
if (typeof module !== "undefined") module.exports = { validateSummary, filterEvents, compareOutcomes, severityDistribution };
if (typeof document !== "undefined") {
  const input = document.getElementById("summary");
  const status = document.getElementById("status");
  const overview = document.getElementById("overview");
  const timeline = document.getElementById("timeline");
  const timelineStatus = document.getElementById("timeline-status");
  const filters = document.getElementById("filters");
  const activeSelect = document.getElementById("active-run");
  const coverage = document.getElementById("coverage");
  const severityChart = document.getElementById("severity-chart");
  const incidentSummary = document.getElementById("incident-summary");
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
  function renderActiveRun() {
    overview.replaceChildren(); severityChart.replaceChildren();
    const run = runs.find(item => item.run_id === activeSelect.value);
    if (!run) {
      events = []; coverage.textContent = "No run selected."; incidentSummary.textContent = "No run selected.";
      renderTimeline(); return;
    }
    events = run.timeline;
    const card = document.createElement("article");
    line(card, "h3", run.run_id);
    line(card, "p", "Alerts: " + run.alert_count);
    const outcome = run.control_outcomes;
    if (outcome) {
      line(card, "p", "Planned: " + outcome.planned_count + "; blocked: " + outcome.counts.blocked + "; allowed: " + outcome.counts.allowed + "; inconclusive: " + outcome.counts.inconclusive + "; untested: " + outcome.counts.untested);
    } else line(card, "p", "Control outcomes: unavailable");
    overview.appendChild(card);
    coverage.replaceChildren();
    line(coverage, "p", "Observed techniques: " + run.techniques.observed_ids.length + "; expected denominator: " + (run.techniques.expected_ids?.length || "unavailable") + ". Select a technique to filter the timeline.");
    for (const technique of run.techniques.observed_ids) {
      const button = document.createElement("button"); button.type = "button"; button.textContent = technique;
      button.addEventListener("click", () => { document.getElementById("technique").value = technique; renderTimeline(); });
      coverage.appendChild(button);
    }
    incidentSummary.textContent = run.alert_count + " unique alerts in " + run.run_id + ". Review timeline and evidence references below; a rule mapping alone does not prove an incident.";
    severityDistribution(events).forEach((count, severity) => {
      if (!count) return;
      const button = document.createElement("button"); button.type = "button";
      button.textContent = "Severity " + severity + ": " + count;
      const meter = document.createElement("progress"); meter.max = events.length; meter.value = count;
      meter.setAttribute("aria-label", "Severity " + severity + ": " + count + " of " + events.length + " alerts");
      button.appendChild(meter);
      button.addEventListener("click", () => { document.getElementById("severity").value = String(severity); renderTimeline(); });
      severityChart.appendChild(button);
    });
    if (!events.length) severityChart.textContent = "No alerts in this run.";
    renderTimeline();
  }
  function populateActiveRun() {
    activeSelect.replaceChildren();
    const empty = document.createElement("option"); empty.value = ""; empty.textContent = "Select a run"; activeSelect.appendChild(empty);
    for (const run of runs) { const option = document.createElement("option"); option.value = run.run_id; option.textContent = run.run_id; activeSelect.appendChild(option); }
    if (runs.length) activeSelect.selectedIndex = 1;
    renderActiveRun();
  }
  activeSelect.addEventListener("change", renderActiveRun);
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
    populateActiveRun();
    timelineStatus.textContent = "Loading...";
    status.textContent = "Loading...";
    try {
      if (!input.files.length) throw new Error("No file");
      const data = validateSummary(JSON.parse(await input.files[0].text()));
      if (currentRequest !== requestId) return;
      status.textContent = data.source_label + (data.runs.length ? "" : " - no runs");
      runs = data.runs;
      populateComparison();
      populateActiveRun();
    } catch (_) {
      if (currentRequest !== requestId) return;
      overview.replaceChildren();
      timeline.replaceChildren();
      events = [];
      runs = [];
      populateComparison();
      populateActiveRun();
      timelineStatus.textContent = "No timeline available.";
      status.textContent = "Unable to read summary. Check the file and schema version.";
    }
  });
}
