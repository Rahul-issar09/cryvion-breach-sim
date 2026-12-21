import json
import tempfile
import unittest
from pathlib import Path
from tools.check_evidence import check_links, unknown_rules


class EvidenceCheckTests(unittest.TestCase):
    def test_relative_links(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "exists.txt").write_text("ok")
            doc = root / "README.md"
            doc.write_text("[ok](exists.txt) [bad](missing.txt) [external](https://example.com)")
            self.assertEqual(check_links(doc), ["missing.txt"])

    def test_unknown_rules(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            rules = root / "rules.xml"
            rules.write_text('<group><rule id="100110"/></group>')
            fixture = root / "alerts.json"
            fixture.write_text(json.dumps({"alerts": [{"rule_id": "100110"}, {"rule_id": "999"}]}))
            self.assertEqual(unknown_rules(fixture, rules), ["999"])


if __name__ == "__main__":
    unittest.main()
