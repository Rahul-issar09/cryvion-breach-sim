"""Summarize independently evidenced control outcomes for one planned run."""
import re

IDENTIFIER = re.compile(r"[A-Za-z0-9_.-]{1,80}\Z")
OUTCOMES = ("blocked", "allowed", "inconclusive", "untested")


def summarize_outcomes(objectives, records):
    if (not isinstance(objectives, list) or not objectives or
            any(not isinstance(item, str) or not IDENTIFIER.fullmatch(item) for item in objectives) or
            len(set(objectives)) != len(objectives) or not isinstance(records, list)):
        raise ValueError("Invalid planned objectives")
    planned = set(objectives)
    results = {}
    for record in records:
        if not isinstance(record, dict) or set(record) != {"objective", "outcome", "evidence_id", "independent"}:
            raise ValueError("Invalid outcome record")
        objective, outcome = record["objective"], record["outcome"]
        evidence, independent = record["evidence_id"], record["independent"]
        if (not isinstance(objective, str) or objective not in planned or objective in results or
                not isinstance(outcome, str) or outcome not in OUTCOMES or type(independent) is not bool or
                not isinstance(evidence, str) or (evidence and not IDENTIFIER.fullmatch(evidence))):
            raise ValueError("Invalid outcome record")
        if outcome in {"blocked", "allowed"} and (not independent or not evidence):
            raise ValueError("Verified outcomes require independent evidence")
        results[objective] = dict(record)
    counts = {outcome: 0 for outcome in OUTCOMES}
    entries = []
    for objective in sorted(planned):
        record = results.get(objective, {"objective": objective, "outcome": "untested", "evidence_id": "", "independent": False})
        counts[record["outcome"]] += 1
        entries.append(record)
    return {"counts": counts, "planned_count": len(planned),
            "blocked_fraction": counts["blocked"] / len(planned), "objectives": entries}
