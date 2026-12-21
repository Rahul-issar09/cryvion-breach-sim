import copy
import json
import unittest
from pathlib import Path
from cryvion_data.export import build_summary


class OutcomeIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path("tests/fixtures/synthetic_alerts.json").read_text(encoding="utf-8"))

    def test_preserves_independent_evidence_and_missing_objectives(self):
        runs = build_summary(self.data)["runs"]
        baseline, hardened = (run["control_outcomes"] for run in runs)
        self.assertEqual(baseline["scenario"], "baseline")
        self.assertEqual(baseline["counts"], {"blocked": 0, "allowed": 1, "inconclusive": 1, "untested": 1})
        self.assertEqual(hardened["counts"]["untested"], 2)
        self.assertEqual(hardened["blocked_fraction"], 1 / 3)
        self.assertEqual(hardened["objectives"][-1]["evidence_id"], "sample-evidence-03")

    def test_control_only_run_and_legacy_data(self):
        self.data["alerts"] = []
        self.assertEqual(len(build_summary(self.data)["runs"]), 2)
        del self.data["control_runs"]
        self.assertEqual(build_summary(self.data)["runs"], [])

    def test_rejects_missing_evidence_and_unexpected_fields(self):
        for mutate in (lambda r: r.update(evidence_id=""), lambda r: r.update(independent=False),
                       lambda r: r.update(raw_payload="private-marker")):
            data = copy.deepcopy(self.data)
            mutate(data["control_runs"][0]["records"][0])
            with self.assertRaisesRegex(ValueError, "^Invalid sanitized dataset$"):
                build_summary(data)

    def test_duplicate_runs_and_objectives_are_rejected(self):
        self.data["control_runs"].append(copy.deepcopy(self.data["control_runs"][0]))
        with self.assertRaises(ValueError):
            build_summary(self.data)


if __name__ == "__main__":
    unittest.main()
