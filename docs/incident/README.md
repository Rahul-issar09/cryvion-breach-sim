# Cryvion incident report: synthetic walkthrough

A [reviewed PDF copy](Cryvion-Incident-Report.pdf) is also available.

**Illustrative only:** This report describes the repository's sample records, not
an observed incident or a measured control result. All timestamps and identifiers
below are synthetic. No raw captures or real incident evidence were used.

## Executive summary

A fictional baseline run contains two unique alert records. A separate fictional
hardened run contains one contextual alert. These records demonstrate how the
portfolio can present a timeline and compare illustrative control observations;
they do not prove an intrusion or prevention.

## Lab scope and asset aliases

The project describes a containerized web tier, data store, internal host and
monitoring. This walkthrough uses only the synthetic fixture; it identifies no
real assets, addresses, users or infrastructure.

## UTC timeline and detection evidence

The evidence references below are event IDs in
[the synthetic fixture](../../tests/fixtures/synthetic_alerts.json), qualified by
run ID. A repeated copy of the first event is suppressed in the export.

| UTC time (synthetic) | Run and evidence ID | Illustrative detection |
|---|---|---|
| 2026-01-01 12:00:00Z | sample-baseline / event-01 | Rule 100110, T1190 |
| 2026-01-01 12:00:00Z | sample-hardened / event-01 | Rule 100115, no technique ID |
| 2026-01-01 12:01:00Z | sample-baseline / event-02 | Rule 100112, T1110 |

The [custom rule inventory](../evidence/README.md#custom-wazuh-rule-mappings)
shows configured mappings, not proof that an alert was observed.

## Indicators

The sample event IDs are synthetic references, not indicators of compromise.
No real indicators are published.

## Root cause

Not established. The sample does not contain evidence supporting an incident
root cause.

## Controls

The repository declares a WAF, network segmentation and container restrictions.
The [control matrix](../evidence/README.md#control-validation-matrix) records
that independently evidenced baseline and hardened outcomes remain unavailable.

### Illustrative control observations

These sample references exist only as labels in the synthetic fixture. They are
not real test artifacts or independently verified lab results.

| Planned objective | Synthetic baseline | Synthetic hardened |
|---|---|---|
| SQL injection | Allowed / sample-evidence-01 | Blocked / sample-evidence-03 |
| Lateral movement | Inconclusive / sample-evidence-02 | Untested / no evidence |
| Data exfiltration | Untested / no evidence | Untested / no evidence |

The sample intentionally leaves observations incomplete. Do not interpret these
fictional statuses as a measured baseline or control success rate.

## Revalidation

No actual revalidation is recorded. Each planned objective requires an independent
baseline and hardened test with sanitized evidence before an outcome is claimed.
An unreachable downstream stage is not independently blocked.

## Limitations

The fixture cannot establish observed technique coverage, detection latency,
false-positive rates, prevention success or an actual incident. The expected
technique set and complete set of eight claimed objectives are not established.

## Lessons

Keep rule configuration distinct from alert evidence, preserve run context and
record each control outcome independently. Share only reviewed, sanitized data.
