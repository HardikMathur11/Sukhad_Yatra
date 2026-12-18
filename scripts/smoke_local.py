#!/usr/bin/env python3
"""End-to-end local smoke test for Fog Mode API on port 4000."""
import json
import os
import sys
import urllib.request

BASE = os.environ.get("FOG_API_URL", "http://localhost:4000").rstrip("/")


def req(method: str, path: str, body: dict | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    r = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=10) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def main():
    code, health = req("GET", "/health")
    assert code == 200 and health.get("ok") is True, f"Health failed: {health}"

    code, created = req(
        "POST",
        "/trips",
        {
            "trainA": "12002",
            "trainB": "12011",
            "station": "NDLS",
            "dest": "CDG",
            "date": "2026-12-18",
            "aArrMin": 450,
            "bDepMin": 505,
            "transferMin": 15,
            "email": "smoke@example.com",
        },
    )
    assert code == 201, f"Create trip failed: {created}"
    trip_id = created["trip_id"]
    token = created["share_token"]

    code, sim = req("POST", "/admin/simulate", {"trip_id": trip_id, "scenario": "MISSED_55"})
    assert code == 200 and sim["scenario"] == "MISSED_55"

    code, poll = req("POST", "/admin/poll", {})
    assert code == 200 and poll["polled"] >= 1

    code, status = req("GET", f"/trips/{trip_id}/status")
    assert code == 200 and status["state"] == "MISSED", f"Expected MISSED, got {status}"
    assert status["slack_min"] == -15, f"Expected slack -15, got {status['slack_min']}"

    code, planb = req("GET", f"/trips/{trip_id}/planb")
    assert code == 200 and "alternatives" in planb

    code, share = req("GET", f"/share/{token}")
    assert code == 200 and "email" not in share, "Email leaked in share response!"

    code, alerts = req("GET", f"/alerts?trip_id={trip_id}")
    assert code == 200 and len(alerts["alerts"]) >= 1

    print("SMOKE_LOCAL PASSED:", trip_id, status["state"], f"slack={status['slack_min']}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("SMOKE_LOCAL FAILED:", exc)
        sys.exit(1)
