"""Separate observed techniques from configured rule mappings."""


def technique_coverage(events, configured_ids=None, expected_ids=None):
    observed = sorted({technique for event in events for technique in event.get("technique_ids", [])})
    configured = None if configured_ids is None else sorted(set(configured_ids))
    expected = None if expected_ids is None else sorted(set(expected_ids))
    return {
        "observed_ids": observed,
        "observed_count": len(observed),
        "configured_ids": configured,
        "expected_ids": expected,
        "coverage_fraction": (len(set(observed) & set(expected)) / len(expected)) if expected else None,
    }
