# Evidence and claim inventory

This inventory separates configured detection rules and declared controls from
recorded outcomes. No sanitized run evidence is tracked in this repository.
A rule mapping or configuration alone does not establish that an event occurred,
that an alert fired, or that a control blocked an objective.

## Detection claim

The [project README](../../README.md) claims six detected ATT&CK techniques.
The [custom rules](../../detection/wazuh/rules/local_rules.xml) explicitly name
four distinct techniques; built-in rules may cover others, but no sanitized
alerts are available here to confirm the claim. The six rows below are slots for
observations, not a reconstruction of the claimed set.

| Technique / claim | Source | Observation | Status | Limitation |
|---|---|---|---|---|
| T1190 | [Rule 100110](../../detection/wazuh/rules/local_rules.xml) | Explicit rule mapping | Pending alert evidence | Mapping is not an observed alert. |
| T1059 | [Rule 100111](../../detection/wazuh/rules/local_rules.xml) | Explicit rule mapping | Pending alert evidence | Mapping is not an observed alert. |
| T1110 | [Rules 100112 and 100113](../../detection/wazuh/rules/local_rules.xml) | Repeated explicit mapping | Pending alert evidence | Two rules do not establish two techniques. |
| T1505 | [Rule 100114](../../detection/wazuh/rules/local_rules.xml) | Explicit rule mapping | Pending alert evidence | Mapping is not an observed alert. |
| Claimed technique 5 | [README claim](../../README.md) | Identity not established by tracked alerts | Pending | Do not infer an ID. |
| Claimed technique 6 | [README claim](../../README.md) | Identity not established by tracked alerts | Pending | Do not infer an ID. |

## Prevention claim

The README claims eight of eight damaging objectives were blocked. The tracked
README does not enumerate all eight as independently evidenced outcomes. These
slots do not assert that the listed examples were the actual eight objectives.
A downstream stage that was never reached is untested, not independently blocked.

| Claim / example | Source | Observation | Status | Limitation |
|---|---|---|---|---|
| SQL injection | [README](../../README.md) | Blocked outcome claimed | Pending | No sanitized baseline and hardened test records. |
| Command injection | [README](../../README.md) | Blocked outcome claimed | Pending | No sanitized baseline and hardened test records. |
| Data exfiltration | [README](../../README.md) | Blocked outcome claimed | Pending | No independent downstream test record. |
| Lateral movement | [README](../../README.md) | Blocked outcome claimed | Pending | No independent downstream test record. |
| Container breakout | [README](../../README.md) | Socket absent claimed | Pending | Configuration is not a recorded outcome. |
| Objective slot 6 | [README](../../README.md) | Not identified | Pending | No independently documented outcome. |
| Objective slot 7 | [README](../../README.md) | Not identified | Pending | No independently documented outcome. |
| Objective slot 8 | [README](../../README.md) | Not identified | Pending | No independently documented outcome. |

Before promoting a claim, supply sanitized evidence with a run ID, UTC time,
relevant rule or control, evidence reference and recorded outcome. Keep raw
captures, credentials and private identifiers out of this repository.

## Custom Wazuh rule mappings

These are explicit mappings in [local_rules.xml](../../detection/wazuh/rules/local_rules.xml),
not evidence that the rules fired. Rule 100100 is the decoded-event base rule;
100115 supplies login context without an explicit technique ID. T1110 appears
in two rules but counts once when considering distinct configured IDs.

| Rule ID | Description | Explicit ATT&CK technique | Source |
|---|---|---|---|
| 100100 | CryvionPortal security event (base) | None | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100110 | SQL injection attempt | T1190 | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100111 | OS command injection / RCE | T1059 | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100112 | Failed login | T1110 | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100113 | Repeated failed logins | T1110 | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100114 | File upload / possible web shell | T1505 | [XML](../../detection/wazuh/rules/local_rules.xml) |
| 100115 | Successful login (context) | None | [XML](../../detection/wazuh/rules/local_rules.xml) |

## Control validation matrix

Evidence cells are pending until sanitized, independently exercised tests are
available. Outcomes below are **untested**, not inferred from configuration.
The final three objectives remain unidentified; no complete denominator can be
verified from the tracked material.

| Objective | Declared hardened control | Baseline evidence | Hardened evidence | Outcome |
|---|---|---|---|---|
| SQL injection | WAF in front of app | Pending | Pending | Untested |
| Command injection | WAF in front of app | Pending | Pending | Untested |
| Data exfiltration | WAF and segmented networks | Pending | Pending | Untested |
| Lateral movement | Separate management network; SSH password authentication disabled | Pending | Pending | Untested |
| Container breakout | App restrictions and no declared host Docker socket mount | Pending | Pending | Untested |
| Objective 6 | Not identified | Pending | Pending | Untested |
| Objective 7 | Not identified | Pending | Pending | Untested |
| Objective 8 | Not identified | Pending | Pending | Untested |

Control declarations: [hardened Compose configuration](../../docker-compose.hardened.yml)
and [internal service Dockerfile](../../internal-svc/Dockerfile.hardened).
An upstream block or unreachable downstream stage is not an independent test of
that downstream objective. Record blocked, allowed or inconclusive only when
supported by a test of the specific objective in the relevant run.

## Offline synthetic data export

Run from the repository root with Python 3:

```bash
python -m unittest discover -s tests -v
python -m cryvion_data.export tests/fixtures/synthetic_alerts.json summary.json
```

The fixture is illustrative and contains no observed lab evidence. The command
accepts only explicitly supplied sanitized alert JSON; it does not inspect raw
captures or run the lab. The sample produces two runs with two and one unique
alerts, respectively. The synthetic fixture also supplies illustrative, independently labeled outcome
records; missing planned outcomes remain untested. Do not commit private
inputs or generated summaries.

## Offline validation and dashboard

From the repository root, run:

```bash
python -m unittest discover -s tests -v
node tests/dashboard.test.js
node tests/dashboard_dom.test.js
python tools/check_evidence.py
python -m cryvion_data.export tests/fixtures/synthetic_alerts.json summary.json
```

The evidence checker prints `Evidence links and custom rule references passed`
when its checked local paths and fixture rule IDs are valid. It checks relative paths and Markdown heading fragments, not external sites. Open
[the dashboard](../../dashboard/index.html) locally and select `summary.json`.
The sample has two baseline alerts and one hardened alert after deduplication;
all are synthetic. The filterable timeline and overview require no server.
The dashboard compares selected baseline and hardened outcomes and displays
evidence IDs. Browser accessibility,
mobile behavior and screenshots have not yet been verified.

The root offline validation workflow runs the test and reference checks without running
the lab. A successful workflow was observed for commit `2155e58`; check the
current commit's Actions run separately. The nested DevSecOps workflow is not
activated by this workflow.

See the [input and summary schema](../schema/README.md) for fields, validation,
evidence references and compatibility. The dashboard uses only local assets and
a file picker. Select an investigation run; use technique or severity controls
to filter its timeline, and choose baseline and hardened runs for comparison.
The browser-based visual, keyboard and mobile review remains pending.
