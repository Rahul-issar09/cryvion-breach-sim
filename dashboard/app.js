"use strict";

function validateSummary(data) {
  if (!data || typeof data !== "object" || data.schema_version !== 1 ||
      typeof data.source_label !== "string" || !Array.isArray(data.runs)) throw new Error("Invalid summary");
  for (const run of data.runs) {
    if (!run || typeof run.run_id !== "string" || !Number.isInteger(run.alert_count) ||
        run.alert_count < 0 || !run.techniques || !Array.isArray(run.techniques.observed_ids) ||
        !run.techniques.observed_ids.every(id => typeof id === "string") || !Array.isArray(run.timeline) ||
        run.timeline.length !== run.alert_count || run.control_outcomes !== null) throw new Error("Invalid summary");
  }
  return data;
}

if (typeof module !== "undefined") module.exports = { validateSummary };
if (typeof document !== "undefined") {
  const input = document.getElementById("summary");
  const status = document.getElementById("status");
  const overview = document.getElementById("overview");
  const line = (parent, tag, value) => {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
  };
  input.addEventListener("change", async () => {
    overview.replaceChildren();
    status.textContent = "Loading...";
    try {
      if (!input.files.length) throw new Error("No file");
      const data = validateSummary(JSON.parse(await input.files[0].text()));
      status.textContent = data.source_label + (data.runs.length ? "" : " ? no runs");
      for (const run of data.runs) {
        const card = document.createElement("article");
        line(card, "h2", run.run_id);
        line(card, "p", "Alerts: " + run.alert_count);
        line(card, "p", "Observed techniques: " + (run.techniques.observed_ids.join(", ") || "none"));
        line(card, "p", "Control outcomes: unavailable");
        overview.appendChild(card);
      }
    } catch (_) {
      overview.replaceChildren();
      status.textContent = "Unable to read summary. Check the file and schema version.";
    }
  });
}
