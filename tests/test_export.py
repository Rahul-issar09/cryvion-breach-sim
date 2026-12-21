import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from cryvion_data.export import build_summary


class ExportTests(unittest.TestCase):
    def test_empty_dataset(self):
        self.assertEqual(build_summary({"schema_version": 1, "source_label": "Synthetic", "alerts": []})["runs"], [])

    def test_cli_is_deterministic_and_deduplicates(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "summary.json"
            command = [sys.executable, "-m", "cryvion_data.export", "tests/fixtures/synthetic_alerts.json", str(output)]
            subprocess.run(command, check=True)
            first = output.read_bytes()
            subprocess.run(command, check=True)
            self.assertEqual(first, output.read_bytes())
            data = json.loads(first)
            self.assertEqual([run["alert_count"] for run in data["runs"]], [2, 1])
            self.assertEqual(data["runs"][0]["control_outcomes"]["scenario"], "baseline")

    def test_invalid_input_does_not_echo_content(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "bad.json"
            source.write_text('{"secret-marker": true}', encoding="utf-8")
            result = subprocess.run([sys.executable, "-m", "cryvion_data.export", str(source), str(Path(directory) / "out.json")], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn("secret-marker", result.stderr)


if __name__ == "__main__":
    unittest.main()
