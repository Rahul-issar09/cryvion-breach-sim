# Sanitized data and summary schemas

Both input and output use `schema_version: 1`. Use only intentionally sanitized
records. The exporter rejects unexpected input fields and reports a generic error;
that validation does not certify that free-text labels are safe to publish.
Never include raw logs, secrets, personal information or private identifiers.

## Input dataset

The top-level object requires `schema_version`, `source_label` (1–120 characters)
and an `alerts` array. The optional `control_runs` array adds control outcomes.
The [synthetic fixture](../../tests/fixtures/synthetic_alerts.json) is a complete
example; its identifiers, times and outcomes are invented for demonstration.

Each alert requires `run_id`, `event_id`, UTC `timestamp` in
`YYYY-MM-DDTHH:MM:SSZ` form, `rule_id`, integer `severity` from 0 to 15 and
`source_type`. Optional `technique_ids` is an array of ATT&CK IDs. Identifiers
use letters, digits, underscore, period or hyphen, up to 80 characters. An
identical run/event pair is deduplicated; conflicting duplicates are rejected.

Each control run requires `run_id`, `scenario` (`baseline` or `hardened`), a
nonempty array of unique planned `objectives`, and a `records` array. Each record
has `objective`, `outcome` (`blocked`, `allowed`, `inconclusive`, `untested`),
`evidence_id` and boolean `independent`. Blocked and allowed require a nonempty
sanitized evidence ID and `independent: true`. Other statuses may have an empty
evidence ID. Each objective can appear at most once in a run. Missing planned
records become untested; an unplanned objective is rejected. A control run can
exist without alerts. A downstream stage not independently exercised is untested.

## Output summary

The exporter emits a source label and sorted runs. Each run contains its ID,
unique `alert_count`, sorted `timeline`, `techniques`, and `control_outcomes`.
Technique IDs observed in alert records are distinct from configured or expected
IDs; the denominator is unavailable when no expected set is supplied.

`control_outcomes` is `null` for legacy datasets without a control run. Otherwise
it includes the scenario, planned count, outcome counts, blocked fraction over
all planned objectives, and sorted objective records with evidence IDs. A
missing planned observation remains in the denominator as untested. The fraction
is not evidence of real prevention when the source is synthetic. The dashboard
accepts the prior null form and displays absent comparison sides as unavailable.

Evidence IDs are references supplied by the dataset, not a verification that
supporting material exists. Review the underlying sanitized evidence separately.
