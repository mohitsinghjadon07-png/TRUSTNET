import csv
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("detector", ROOT / "public/python/detector.py")
DETECTOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(DETECTOR)

class DetectorTests(unittest.TestCase):
    def test_sample_dataset_produces_suspicious_findings(self):
        with (ROOT / "public/sample-logins.csv").open(newline="", encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
        result = json.loads(DETECTOR.analyze_events(json.dumps({"events": rows})))
        self.assertEqual(result["summary"]["total"], 13)
        self.assertEqual(result["summary"]["failed"], 9)
        self.assertEqual(result["summary"]["invalid_rows"], 0)
        self.assertGreater(result["summary"]["suspicious"], 0)
        self.assertGreater(result["summary"]["critical"], 0)
        self.assertTrue(any("Repeated failed logins" in reason for finding in result["findings"] for reason in finding["reasons"]))

    def test_invalid_rows_are_skipped(self):
        rows = [
            {"username": "x", "source_ip": "1.2.3.4", "timestamp": "not-a-date", "success": "false"},
            {"username": "x", "source_ip": "1.2.3.4", "timestamp": "2026-11-30T12:00:00Z", "success": "maybe"},
        ]
        result = json.loads(DETECTOR.analyze_events(json.dumps({"events": rows})))
        self.assertEqual(result["summary"]["total"], 0)
        self.assertEqual(result["summary"]["invalid_rows"], 2)

if __name__ == "__main__":
    unittest.main()
