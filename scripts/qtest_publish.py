#!/usr/bin/env python3
"""Publish a JUnit XML file to qTest Manager as automated test logs.

Each JUnit <testcase> becomes one qTest test log, posted in one batch to
POST /api/v3/projects/{id}/auto-test-logs. qTest matches test cases on the
"Automation Content" field, set here to "<classname>#<name>"; tests with no
matching test case are created under --module.

Configuration (environment):
  QTEST_URL         e.g. https://sademo.qtestnet.com
  QTEST_PROJECT_ID  e.g. 158502
  QTEST_API_TOKEN   qTest API token, with or without the "Bearer " prefix.
                    When empty or unset, the script prints a notice and exits 0.

Standard library only, so it runs on both the Linux and Windows agents.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

# qTest's default automation status mapping: PASS -> Passed, FAIL -> Failed, SKIP -> Unexecuted.
STATUS = {"passed": "PASS", "failed": "FAIL", "skipped": "SKIP"}
NOTE_LIMIT = 4000


def parse_time(value):
    if not value:
        return None
    value = value.strip().replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.astimezone()
    return parsed.astimezone(timezone.utc)


def iso(moment):
    return moment.strftime("%Y-%m-%dT%H:%M:%S.") + f"{moment.microsecond // 1000:03d}Z"


def read_junit(path):
    root = ET.parse(path).getroot()
    suites = [root] if root.tag == "testsuite" else root.iter("testsuite")
    results = []
    fallback_start = datetime.now(timezone.utc)
    for suite in suites:
        clock = parse_time(suite.get("timestamp")) or fallback_start
        for case in suite.findall("testcase"):
            duration = float(case.get("time") or 0)
            start, clock = clock, clock + timedelta(seconds=duration)
            status, note = "passed", ""
            for tag in ("failure", "error"):
                node = case.find(tag)
                if node is not None:
                    status = "failed"
                    note = "\n".join(filter(None, [node.get("message"), node.text])).strip()
                    break
            else:
                node = case.find("skipped")
                if node is not None:
                    status, note = "skipped", (node.get("message") or "Skipped").strip()
            results.append({
                "classname": case.get("classname") or suite.get("name") or "",
                "name": case.get("name") or "",
                "status": status,
                "start": start,
                "end": clock,
                "note": note,
            })
    return results


class QTest:
    def __init__(self, base_url, project_id, token):
        self.base = f"{base_url.rstrip('/')}/api/v3/projects"
        self.project_id = project_id
        self.auth = token if token.lower().startswith("bearer ") else f"Bearer {token}"

    def call(self, method, path, body=None):
        data = json.dumps(body).encode("utf-8") if body is not None else None
        request = urllib.request.Request(
            self.base + path, data=data, method=method,
            headers={"Authorization": self.auth, "Content-Type": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=60) as response:
            text = response.read().decode("utf-8")
            return response.status, json.loads(text) if text else None


def build_payload(results, args):
    logs = []
    for result in results:
        note_parts = []
        if args.build_url:
            label = f"Azure Pipelines build {args.build_number}" if args.build_number else "Azure Pipelines build"
            note_parts.append(f"{label}: {args.build_url}")
        if result["note"]:
            note_parts.append(result["note"])
        log = {
            "name": result["name"],
            "status": STATUS[result["status"]],
            "automation_content": f"{result['classname']}#{result['name']}",
            "exe_start_date": iso(result["start"]),
            "exe_end_date": iso(result["end"]),
            "note": "\n\n".join(note_parts)[:NOTE_LIMIT],
            "attachments": [],
            "module_names": [args.module],
        }
        if args.build_number:
            log["build_number"] = args.build_number
        if args.build_url:
            log["build_url"] = args.build_url
        logs.append(log)
    payload = {"test_logs": logs, "skipCreatingAutomationModule": True}
    if args.test_cycle:
        payload["test_cycle"] = int(args.test_cycle)
    return payload


def wait_for_job(client, job_id, timeout):
    deadline = time.time() + timeout
    state = "UNKNOWN"
    while time.time() < deadline:
        _, job = client.call("GET", f"/queue-processing/{job_id}")
        state = (job or {}).get("state", "UNKNOWN")
        if state not in ("IN_WAITING", "IN_PROCESSING", "PENDING"):
            return state, job
        time.sleep(3)
    return state, None


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--junit", required=True, help="JUnit XML file to publish")
    parser.add_argument("--test-cycle", help="qTest test cycle ID that receives the test runs")
    parser.add_argument("--module", default="Automation", help="Top-level qTest module for test cases qTest has to create")
    parser.add_argument("--build-number", default=os.environ.get("BUILD_BUILDNUMBER", ""))
    parser.add_argument("--build-url", default="")
    parser.add_argument("--wait", type=int, default=120, help="Seconds to wait for qTest to process the batch")
    parser.add_argument("--dry-run", action="store_true", help="Print the payload instead of posting it")
    args = parser.parse_args()

    token = os.environ.get("QTEST_API_TOKEN", "").strip()
    if token.startswith("$("):
        token = ""
    if not token and not args.dry_run:
        print("QTEST_API_TOKEN is not set; skipping qTest publish.")
        return 0

    if not os.path.isfile(args.junit):
        print(f"##vso[task.logissue type=warning]JUnit file not found, nothing to publish to qTest: {args.junit}")
        return 0

    results = read_junit(args.junit)
    counts = {key: sum(r["status"] == key for r in results) for key in STATUS}
    print(f"Parsed {len(results)} test(s) from {args.junit}: {counts}")
    if not results:
        return 0

    payload = build_payload(results, args)
    if args.dry_run:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
        return 0

    base_url = os.environ.get("QTEST_URL", "").strip()
    project_id = os.environ.get("QTEST_PROJECT_ID", "").strip()
    if not base_url or not project_id:
        print("##vso[task.logissue type=error]QTEST_URL and QTEST_PROJECT_ID must be set.")
        return 1

    client = QTest(base_url, project_id, token)
    try:
        status, job = client.call("POST", f"/{project_id}/auto-test-logs?type=automation", payload)
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:500]
        print(f"##vso[task.logissue type=error]qTest auto-test-logs returned HTTP {error.code}: {detail}")
        return 1
    except urllib.error.URLError as error:
        print(f"##vso[task.logissue type=error]Could not reach qTest: {error.reason}")
        return 1

    job_id = (job or {}).get("id")
    print(f"qTest accepted the batch (HTTP {status}), job {job_id}")
    if not job_id or args.wait <= 0:
        return 0

    state, job = wait_for_job(client, job_id, args.wait)
    print(f"qTest job {job_id} finished with state {state}")
    if state != "SUCCESS":
        print(f"##vso[task.logissue type=error]qTest job {job_id} ended in state {state}: {json.dumps(job)[:500]}")
        return 1
    content = job.get("content")
    if isinstance(content, str):
        try:
            content = json.loads(content)
        except ValueError:
            pass
    runs = content if isinstance(content, list) else (content or {}).get("testRuns") or []
    for run in runs if isinstance(runs, list) else []:
        if isinstance(run, dict):
            print(f"  {run.get('pid') or run.get('id')}: {run.get('name')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
