"""Check local Markdown links and synthetic alert references to custom rules."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
LINK = re.compile(r"\[[^\]]+\]\(([^)]+)\)")


def heading_anchors(path):
    anchors = set()
    counts = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        match = re.match(r"^#{1,6}\s+(.+?)\s*#*\s*$", line)
        if not match:
            continue
        heading = re.sub(r"[^\w\s-]", "", match.group(1).lower())
        slug = re.sub(r"\s", "-", heading)
        count = counts.get(slug, 0)
        counts[slug] = count + 1
        anchors.add(slug if count == 0 else f"{slug}-{count}")
    return anchors


def check_links(path):
    missing = []
    for target in LINK.findall(path.read_text(encoding="utf-8-sig")):
        if "://" in target or target.startswith("mailto:"):
            continue
        location, _, fragment = target.partition("#")
        destination = path.parent / unquote(location) if location else path
        if not destination.exists():
            missing.append(target)
        elif fragment and destination.suffix.lower() == ".md" and unquote(fragment) not in heading_anchors(destination):
            missing.append(target)
    return missing


def unknown_rules(fixture, rules):
    known = {rule.get("id") for rule in ET.parse(rules).getroot().findall("rule")}
    data = json.loads(fixture.read_text(encoding="utf-8-sig"))
    return sorted({alert["rule_id"] for alert in data["alerts"] if alert["rule_id"] not in known})


def main():
    errors = []
    for path in [ROOT / "README.md", ROOT / "docs/evidence/README.md", ROOT / "docs/incident/README.md", ROOT / "docs/schema/README.md", ROOT / "docs/setup/README.md"]:
        errors.extend(f"{path.relative_to(ROOT)}: missing {target}" for target in check_links(path))
    unknown = unknown_rules(ROOT / "tests/fixtures/synthetic_alerts.json", ROOT / "detection/wazuh/rules/local_rules.xml")
    errors.extend(f"Unknown custom rule: {rule}" for rule in unknown)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("Evidence links and custom rule references passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
