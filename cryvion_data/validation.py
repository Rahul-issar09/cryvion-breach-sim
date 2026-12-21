"""Strict validation for sanitized alert datasets."""
import re
from datetime import datetime
from .outcomes import summarize_outcomes

FIELDS = {"run_id", "event_id", "timestamp", "rule_id", "technique_ids", "severity", "source_type"}
REQUIRED = FIELDS - {"technique_ids"}
IDENTIFIER = re.compile(r"[A-Za-z0-9_.-]{1,80}\Z")
TECHNIQUE = re.compile(r"T\d{4}(?:\.\d{3})?\Z")


def validate_dataset(data):
    """Return validated input or raise a generic error without exposing payloads."""
    try:
        if not isinstance(data, dict) or not {"schema_version", "source_label", "alerts"} <= data.keys() or not data.keys() <= {"schema_version", "source_label", "alerts", "control_runs"}:
            raise ValueError
        if type(data["schema_version"]) is not int or data["schema_version"] != 1:
            raise ValueError
        if not isinstance(data["source_label"], str) or not 1 <= len(data["source_label"]) <= 120:
            raise ValueError
        if not isinstance(data["alerts"], list):
            raise ValueError
        control_runs = data.get("control_runs", [])
        if not isinstance(control_runs, list):
            raise ValueError
        seen_runs = set()
        for run in control_runs:
            if not isinstance(run, dict) or set(run) != {"run_id", "scenario", "objectives", "records"}:
                raise ValueError
            if (not isinstance(run["run_id"], str) or not IDENTIFIER.fullmatch(run["run_id"]) or
                    run["run_id"] in seen_runs or run["scenario"] not in ("baseline", "hardened")):
                raise ValueError
            seen_runs.add(run["run_id"])
            summarize_outcomes(run["objectives"], run["records"])
        for alert in data["alerts"]:
            if not isinstance(alert, dict) or not REQUIRED <= alert.keys() or not alert.keys() <= FIELDS:
                raise ValueError
            for key in ("run_id", "event_id", "rule_id", "source_type"):
                if not isinstance(alert[key], str) or not IDENTIFIER.fullmatch(alert[key]):
                    raise ValueError
            stamp = alert["timestamp"]
            if not isinstance(stamp, str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", stamp):
                raise ValueError
            datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ")
            if type(alert["severity"]) is not int or not 0 <= alert["severity"] <= 15:
                raise ValueError
            techniques = alert.get("technique_ids", [])
            if not isinstance(techniques, list) or any(not isinstance(t, str) or not TECHNIQUE.fullmatch(t) for t in techniques):
                raise ValueError
    except (ValueError, TypeError, KeyError, OverflowError):
        raise ValueError("Invalid sanitized dataset") from None
    return data
