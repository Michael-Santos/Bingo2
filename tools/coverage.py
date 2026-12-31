"""Report line and branch counts independently in the GitHub job summary."""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

app = sys.argv[1]
if app == "backend":
    minimum = 70
    root = ET.parse("backend/build/reports/kover/report.xml")
    metrics = {}
    for name in ("LINE", "BRANCH"):
        counter = root.find(f"./counter[@type='{name}']")
        covered = int(counter.get("covered"))
        metrics[name] = covered, covered + int(counter.get("missed"))
elif app == "frontend":
    minimum = 60
    report = Path("frontend/coverage/bingo2/coverage-summary.json")
    summary = json.loads(report.read_text())["total"]
    metrics = {
        key: (summary[name]["covered"], summary[name]["total"])
        for key, name in [("LINE", "lines"), ("BRANCH", "branches")]
    }
else:
    raise ValueError(app)

print(f"### {app.title()} coverage")
for metric, (covered, total) in metrics.items():
    percentage = f"{covered / total:.1%}" if total else "N/A"
    print(f"- {metric.title()} coverage {percentage} ({covered}/{total})")
lines, total = metrics["LINE"]
if not total or lines * 100 < minimum * total:
    sys.exit(f"Line coverage below {minimum}%")
