"""Export deterministic summaries from explicitly supplied sanitized JSON."""
import argparse
import json
from pathlib import Path

from .coverage import technique_coverage
from .timeline import normalize_timeline


def build_summary(data):
    events = normalize_timeline(data)
    runs = []
    for run_id in sorted({event["run_id"] for event in events}):
        timeline = [event for event in events if event["run_id"] == run_id]
        runs.append({"run_id": run_id, "alert_count": len(timeline),
                     "techniques": technique_coverage(timeline), "timeline": timeline,
                     "control_outcomes": None})
    return {"schema_version": 1, "source_label": data["source_label"], "runs": runs}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Explicitly sanitized JSON input")
    parser.add_argument("output", type=Path, help="Summary JSON output")
    args = parser.parse_args()
    try:
        if args.input.resolve() == args.output.resolve():
            raise ValueError("Input and output must differ")
        data = json.loads(args.input.read_text(encoding="utf-8"))
        summary = build_summary(data)
        args.output.write_text(json.dumps(summary, indent=2, sort_keys=True, ensure_ascii=False) + "\n", encoding="utf-8")
    except (ValueError, OSError, UnicodeError):
        parser.exit(1, "Unable to process sanitized input or write output.\n")


if __name__ == "__main__":
    main()
