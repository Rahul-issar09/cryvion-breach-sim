"""Summarize independently evidenced control outcomes for a planned run."""


def summarize_outcomes(objectives, records):
    planned = set(objectives)
    if len(planned) != len(objectives) or not planned:
        raise ValueError("A nonempty set of unique objectives is required")
    results = {}
    for record in records:
        if set(record) != {"objective", "outcome", "evidence_id", "independent"}:
            raise ValueError("Invalid outcome record")
        objective = record["objective"]
        if objective not in planned or objective in results:
            raise ValueError("Unknown or repeated objective")
        if record["outcome"] not in {"blocked", "allowed", "inconclusive", "untested"} or type(record["independent"]) is not bool:
            raise ValueError("Invalid outcome record")
        if record["outcome"] in {"blocked", "allowed"} and (not record["independent"] or not isinstance(record["evidence_id"], str) or not record["evidence_id"].strip()):
            raise ValueError("Verified outcomes require independent evidence")
        results[objective] = record["outcome"]
    counts = {outcome: 0 for outcome in ("blocked", "allowed", "inconclusive", "untested")}
    for objective in planned:
        counts[results.get(objective, "untested")] += 1
    return {"counts": counts, "planned_count": len(planned), "blocked_fraction": counts["blocked"] / len(planned)}
