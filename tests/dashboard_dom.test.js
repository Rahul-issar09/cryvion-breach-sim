"use strict";
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this._value = ""; this._text = ""; this.files = []; this.selectedIndex = 0; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(""); }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren() { this.children = []; this._text = ""; this.selectedIndex = 0; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  get options() { return this.children; }
  get value() { return this.tag === "select" ? (this.children[this.selectedIndex]?.value || "") : this._value; }
  set value(value) { this._value = value; if (this.tag === "select") this.selectedIndex = this.children.findIndex(child => child.value === value); }
  async fire(name) { if (this.listeners[name]) await this.listeners[name](); }
}
const ids = ["summary", "status", "overview", "timeline", "timeline-status", "filters", "active-run", "coverage", "severity-chart", "incident-summary", "baseline-run", "hardened-run", "comparison", "comparison-status", "severity", "rule", "technique"];
const elements = Object.fromEntries(ids.map(id => [id, new Element(id.endsWith("-run") ? "select" : "div")]));
Object.assign(elements.filters, {severity: elements.severity, rule: elements.rule, technique: elements.technique});
global.document = {getElementById: id => elements[id], createElement: tag => new Element(tag)};
require("../dashboard/app.js");

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cryvion-smoke-"));
  try {
    const output = path.join(dir, "summary.json");
    execFileSync("python", ["-m", "cryvion_data.export", "tests/fixtures/synthetic_alerts.json", output]);
    const data = JSON.parse(fs.readFileSync(output, "utf8"));
    data.source_label = "<img src=x onerror=alert(1)>";
    elements.summary.files = [{text: async () => JSON.stringify(data)}];
    await elements.summary.fire("change");
    assert.equal(elements.status.textContent, data.source_label);
    assert.match(elements.overview.textContent, /Planned: 3/);
    assert.match(elements.comparison.textContent, /sample-evidence-03/);
    assert.match(elements.timelineStatus?.textContent || elements["timeline-status"].textContent, /2 matching/);
    await elements["severity-chart"].children[0].fire("click");
    assert.match(elements["timeline-status"].textContent, /1 matching/);
    elements.severity.value = "";
    elements.rule.value = "";
    elements.technique.value = "";
    await elements.filters.fire("reset");
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.match(elements["timeline-status"].textContent, /2 matching/);
    elements["active-run"].value = "sample-hardened";
    await elements["active-run"].fire("change");
    assert.match(elements.overview.textContent, /sample-hardened/);
    elements.summary.files = [{text: async () => JSON.stringify({schema_version: 1, source_label: "Synthetic empty", runs: []})}];
    await elements.summary.fire("change");
    assert.match(elements.status.textContent, /no runs/);
    assert.equal(elements.overview.children.length, 0);
    elements.summary.files = [{text: async () => "{"}];
    await elements.summary.fire("change");
    assert.match(elements.status.textContent, /Unable to read/);
    assert.equal(elements.overview.children.length, 0);
    assert.equal(elements.comparison.children.length, 0);
    console.log("Dashboard rendering and state checks passed");
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
})().catch(error => { console.error(error); process.exitCode = 1; });
