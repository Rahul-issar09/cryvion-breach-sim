import unittest
from cryvion_data.outcomes import summarize_outcomes


class OutcomeTests(unittest.TestCase):
    def test_missing_objective_is_untested_and_cannot_count_as_blocked(self):
        result = summarize_outcomes(["one", "two"], [{"objective": "one", "outcome": "blocked", "evidence_id": "sample-1", "independent": True}])
        self.assertEqual(result["counts"]["untested"], 1)
        self.assertEqual(result["blocked_fraction"], 0.5)

    def test_block_requires_independent_evidence(self):
        for evidence, independent in [("", True), ("sample", False)]:
            with self.subTest(evidence=evidence, independent=independent), self.assertRaises(ValueError):
                summarize_outcomes(["one"], [{"objective": "one", "outcome": "blocked", "evidence_id": evidence, "independent": independent}])

    def test_duplicate_and_unknown_objectives_rejected(self):
        record = {"objective": "one", "outcome": "untested", "evidence_id": "", "independent": False}
        with self.assertRaises(ValueError):
            summarize_outcomes(["one"], [record, record])
        with self.assertRaises(ValueError):
            summarize_outcomes(["other"], [record])


if __name__ == "__main__":
    unittest.main()
