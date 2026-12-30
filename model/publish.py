"""Publish a validated, aggregate simulation report only."""

from pathlib import Path
import subprocess, sys

root = Path(__file__).resolve().parent
subprocess.run([sys.executable, str(root / "src/check.py")], check=True)
target = root.parent / "frontend/benchmark.json"
temp = target.with_suffix(".tmp")
temp.write_bytes((root / "artifacts/benchmark.json").read_bytes())
temp.replace(target)
