import copy
import json
import unittest
from pathlib import Path

from cryvion_data.validation import validate_dataset


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path("tests/fixtures/synthetic_alerts.json").read_text(encoding="utf-8"))

    def test_fixture_is_valid(self):
        self.assertIs(validate_dataset(self.data), self.data)

    def test_rejects_invalid_alerts_without_echoing_payload(self):
        for mutation in (
            lambda a: a.update(raw_payload="secret-marker"),
            lambda a: a.update(timestamp="2026-02-30T00:00:00Z"),
            lambda a: a.pop("event_id"),
            lambda a: a.update(severity=True),
            lambda a: a.update(technique_ids=["bad"]),
        ):
            with self.subTest(mutation=mutation):
                data = copy.deepcopy(self.data)
                mutation(data["alerts"][0])
                with self.assertRaisesRegex(ValueError, "^Invalid sanitized dataset$"):
                    validate_dataset(data)

    def test_rejects_wrong_version_and_non_record(self):
        self.data["schema_version"] = True
        with self.assertRaises(ValueError):
            validate_dataset(self.data)
        self.data["schema_version"] = 1
        self.data["alerts"] = ["not a record"]
        with self.assertRaises(ValueError):
            validate_dataset(self.data)


if __name__ == "__main__":
    unittest.main()
