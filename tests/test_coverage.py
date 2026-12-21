import unittest
from cryvion_data.coverage import technique_coverage


class CoverageTests(unittest.TestCase):
    def test_observed_unique_and_separate_from_configured(self):
        events = [{"technique_ids": ["T1110", "T1110"]}, {}, {"technique_ids": ["T1190"]}]
        result = technique_coverage(events, ["T1110", "T1505", "T1110"])
        self.assertEqual(result["observed_ids"], ["T1110", "T1190"])
        self.assertEqual(result["configured_ids"], ["T1110", "T1505"])
        self.assertIsNone(result["coverage_fraction"])

    def test_expected_denominator_and_empty_set(self):
        self.assertEqual(technique_coverage([{"technique_ids": ["T1110", "T9999"]}], expected_ids=["T1110", "T1190"])["coverage_fraction"], 0.5)
        self.assertIsNone(technique_coverage([], expected_ids=[])["coverage_fraction"])


if __name__ == "__main__":
    unittest.main()
