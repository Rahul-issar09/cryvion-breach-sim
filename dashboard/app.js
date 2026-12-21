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
if (typeof module !== "undefined") module.exports = { validateSummary, filterEvents };
if (typeof document !== "undefined") {
  const input = document.getElementById("summary");
  const status = document.getElementById("status");
  const overview = document.getElementById("overview");
  const timeline = document.getElementById("timeline");
  const timelineStatus = document.getElementById("timeline-status");
  const filters = document.getElementById("filters");
  let events = [];
  let requestId = 0;
  const line = (parent, tag, value) => {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
  };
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
    timelineStatus.textContent = "Loading...";
    status.textContent = "Loading...";
    try {
      if (!input.files.length) throw new Error("No file");
      const data = validateSummary(JSON.parse(await input.files[0].text()));
      if (currentRequest !== requestId) return;
      status.textContent = data.source_label + (data.runs.length ? "" : " - no runs");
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
      timelineStatus.textContent = "No timeline available.";
      status.textContent = "Unable to read summary. Check the file and schema version.";
    }
  });
}
