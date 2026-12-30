"""Run the saved ensemble against generated probes only. Load trusted local files only."""

from pathlib import Path
import joblib, json, numpy as np
from scipy.special import softmax

root = Path(__file__).resolve().parent.parent / "artifacts"
bundle = joblib.load(root / "simulation.joblib")
x = np.random.default_rng(50).normal(size=(100, 16))
x[:10, :5] = np.nan
features = np.hstack(
    [np.log(m.predict_proba(x).clip(1e-7)) for m in bundle["base"].values()]
)
name = bundle["selected"]
p = (
    bundle["stack"].predict_proba(features)
    if name == "Stack"
    else bundle["base"][name].predict_proba(x)
)
p = softmax(np.log(p.clip(1e-8)) / bundle["temp"], axis=1)
assert p.shape == (100, 3) and np.isfinite(p).all() and np.allclose(p.sum(axis=1), 1)
report = json.loads((root / "benchmark.json").read_text())
assert name == report["selected"]
for row in report["models"].values():
    for split, n in [("test", 5000), ("shift", 4000), ("validation", 3000)]:
        assert np.sum(row[split]["matrix"]) == n
print("Passed model reload, probability and report checks")
