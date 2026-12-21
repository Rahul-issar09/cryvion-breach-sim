import copy
import json
import unittest
from pathlib import Path

from cryvion_data.timeline import normalize_timeline


class TimelineTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path("tests/fixtures/synthetic_alerts.json").read_text(encoding="utf-8"))

    def test_sorts_and_deduplicates_without_merging_runs(self):
        events = normalize_timeline(self.data)
        self.assertEqual([(a["run_id"], a["event_id"]) for a in events], [
            ("sample-baseline", "event-01"), ("sample-hardened", "event-01"),
            ("sample-baseline", "event-02")])
        reversed_data = copy.deepcopy(self.data)
        reversed_data["alerts"].reverse()
        self.assertEqual(events, normalize_timeline(reversed_data))

    def test_conflicting_duplicate_is_rejected(self):
        self.data["alerts"][2]["severity"] = 1
        with self.assertRaisesRegex(ValueError, "Conflicting duplicate"):
            normalize_timeline(self.data)


if __name__ == "__main__":
    unittest.main()
