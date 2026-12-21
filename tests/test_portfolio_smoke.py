"""Offline smoke test for the synthetic portfolio path."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class PortfolioSmokeTests(unittest.TestCase):
    def test_fixture_export_and_public_assets(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "summary.json"
            subprocess.run([sys.executable, "-m", "cryvion_data.export",
                            str(root / "tests/fixtures/synthetic_alerts.json"), str(output)],
                           cwd=root, check=True)
            summary = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(summary["schema_version"], 1)
            self.assertIn("Synthetic", summary["source_label"])
            self.assertEqual(sum(run["alert_count"] for run in summary["runs"]), 3)
            for asset in ("dashboard/index.html", "dashboard/app.js", "dashboard/style.css",
                          "docs/evidence/README.md", "docs/incident/README.md"):
                self.assertTrue((root / asset).is_file(), asset)


if __name__ == "__main__":
    unittest.main()
