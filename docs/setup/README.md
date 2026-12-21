# Offline setup and troubleshooting

This path uses the supplied synthetic fixture. It requires Python 3 and Node.js;
it does not require Docker, network access, credentials or the lab. Run commands
from the repository root.

```bash
python -m unittest discover -s tests -v
node tests/dashboard.test.js
node tests/dashboard_dom.test.js
python tools/check_evidence.py
python -m cryvion_data.export tests/fixtures/synthetic_alerts.json summary.json
```

Open [the dashboard](../../dashboard/index.html) in a local browser and choose
`summary.json`. Its source label identifies the sample as synthetic. Select an
investigation run, use severity and technique buttons or timeline inputs to
filter, and use Reset filters to clear them. Select a baseline and a hardened run
in the comparison table to inspect per-objective outcome and evidence IDs.
Keep generated summaries containing private data out of version control.

## Troubleshooting

- **Cannot read summary:** select the exported summary, not the input fixture.
  Check its schema version and regenerate it using the command above. Corrupt or
  inconsistent files clear the dashboard rather than leaving stale values.
- **No matching events:** clear filters and select the intended run. The sample
  includes a hardened run with one contextual alert and no technique ID.
- **Comparison unavailable:** select both scenario runs. Missing control records
  are untested; an absent run or unplanned objective is unavailable, not blocked.
- **Export rejected:** follow the [schema guide](../schema/README.md); blocked and
  allowed records require an independent evidence ID. Inputs and outputs must be
  different paths. The error intentionally does not print rejected content.
- **Python or Node unavailable:** install them through the relevant official
  distribution and retry. The Python processing code uses the standard library.
- **Browser restrictions:** use a browser that can open the local dashboard under
  your organization's policy. Do not bypass browser security restrictions.

See the [evidence inventory](../evidence/README.md) for limitations and validation
commands. Automated DOM tests use a simulation and do not certify browser layout,
keyboard behavior, screen-reader support or mobile accessibility.
