"""Create a stable timeline without conflating different runs."""
from .validation import validate_dataset


def normalize_timeline(data):
    validate_dataset(data)
    by_key = {}
    for alert in data["alerts"]:
        key = (alert["run_id"], alert["event_id"])
        if key in by_key and by_key[key] != alert:
            raise ValueError("Conflicting duplicate event")
        by_key[key] = alert.copy()
    return sorted(by_key.values(), key=lambda a: (a["timestamp"], a["run_id"], a["event_id"]))
