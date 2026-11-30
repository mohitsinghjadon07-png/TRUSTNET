import json
from datetime import datetime, timezone
from collections import defaultdict

def _parse_time(value):
    if not value:
        return None
    try:
        text = str(value).strip().replace("Z", "+00:00")
        parsed = datetime.fromisoformat(text)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except Exception:
        return None

def _parse_success(value):
    normalized = str(value).strip().lower()
    if normalized in ("true", "1", "yes", "success", "succeeded"):
        return True
    if normalized in ("false", "0", "no", "failed", "failure"):
        return False
    return None

def analyze_events(payload_json):
    """Analyze sanitized login events and return explainable per-event findings."""
    payload = json.loads(payload_json)
    events = payload.get("events", [])
    expected_start = int(payload.get("expected_start", 6))
    expected_end = int(payload.get("expected_end", 22))
    threshold = int(payload.get("failed_threshold", 5))

    normalized = []
    invalid = 0
    for index, raw in enumerate(events):
        username = str(raw.get("username", "")).strip()
        ip = str(raw.get("source_ip", "")).strip()
        timestamp = _parse_time(raw.get("timestamp"))
        success = _parse_success(raw.get("success"))
        if not username or not ip or timestamp is None or success is None:
            invalid += 1
            continue
        normalized.append({
            "id": str(raw.get("id", index + 1)),
            "timestamp": timestamp,
            "timestamp_text": str(raw.get("timestamp", "")),
            "username": username,
            "username_key": username.casefold(),
            "source_ip": ip,
            "success": success,
            "country": str(raw.get("country", "")).strip(),
            "device_id": str(raw.get("device_id", "")).strip(),
            "user_agent": str(raw.get("user_agent", "")).strip(),
            "original": raw
        })

    normalized.sort(key=lambda item: item["timestamp"])
    by_user = defaultdict(list)
    by_ip = defaultdict(list)
    for event in normalized:
        by_user[event["username_key"]].append(event)
        by_ip[event["source_ip"].casefold()].append(event)

    findings = []
    results = []
    for event in normalized:
        reasons = []
        score = 0
        history = [item for item in by_user[event["username_key"]] if item["timestamp"] < event["timestamp"]]

        # Brute-force pattern: threshold failures from same user/IP within ten minutes.
        recent_failures = [
            item for item in by_user[event["username_key"]]
            if item["source_ip"].casefold() == event["source_ip"].casefold()
            and not item["success"]
            and 0 <= (event["timestamp"] - item["timestamp"]).total_seconds() <= 600
        ]
        if not event["success"] and len(recent_failures) >= threshold:
            score += 55
            reasons.append("Repeated failed logins from the same account and IP within 10 minutes")

        if event["success"] and len(recent_failures) >= threshold:
            score += 35
            reasons.append("Successful login followed repeated failures from the same account and IP")

        known_ips = {item["source_ip"] for item in history}
        if history and event["source_ip"] not in known_ips:
            score += 15
            reasons.append("Source IP is new for this account in the supplied log history")

        known_devices = {item["device_id"] for item in history if item["device_id"]}
        if event["device_id"] and known_devices and event["device_id"] not in known_devices:
            score += 15
            reasons.append("Device is new for this account in the supplied log history")

        known_countries = {item["country"].upper() for item in history if item["country"]}
        if event["country"] and known_countries and event["country"].upper() not in known_countries:
            score += 20
            reasons.append("Country label is new for this account in the supplied log history")

        hour = event["timestamp"].hour
        if hour < expected_start or hour >= expected_end:
            score += 10
            reasons.append("Login occurred outside the configured expected-hour window")

        distinct_users = {item["username_key"] for item in by_ip[event["source_ip"].casefold()]}
        if len(distinct_users) >= 3:
            score += 20
            reasons.append("One source IP is associated with multiple distinct accounts")

        score = min(score, 100)
        severity = "CRITICAL" if score >= 75 else "HIGH" if score >= 50 else "MEDIUM" if score >= 25 else "LOW"
        result = {
            "id": event["id"],
            "timestamp": event["timestamp_text"],
            "username": event["username"],
            "source_ip": event["source_ip"],
            "success": event["success"],
            "country": event["country"] or "Unknown",
            "device_id": event["device_id"] or "Unknown",
            "user_agent": event["user_agent"] or "Unknown",
            "score": score,
            "severity": severity,
            "reasons": reasons
        }
        results.append(result)
        if reasons:
            findings.append({
                "id": event["id"],
                "username": event["username"],
                "source_ip": event["source_ip"],
                "score": score,
                "severity": severity,
                "reasons": reasons,
                "timestamp": event["timestamp_text"]
            })

    total = len(results)
    suspicious = sum(1 for item in results if item["score"] >= 25)
    failed = sum(1 for item in results if not item["success"])
    critical = sum(1 for item in results if item["severity"] == "CRITICAL")
    return json.dumps({
        "events": results,
        "findings": sorted(findings, key=lambda item: item["score"], reverse=True),
        "summary": {
            "total": total,
            "suspicious": suspicious,
            "failed": failed,
            "critical": critical,
            "success_rate": round(((total - failed) / total) * 100, 1) if total else 0,
            "invalid_rows": invalid
        }
    })
