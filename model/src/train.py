"""Independent synthetic research benchmark. No health data accepted."""

import os

for key in ["OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"]:
    os.environ[key] = "2"
from pathlib import Path
import numpy as np, json, sklearn, joblib
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import ExtraTreesClassifier, HistGradientBoostingClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import log_loss, f1_score, confusion_matrix, recall_score
from sklearn.inspection import permutation_importance
from scipy.optimize import minimize_scalar
from scipy.special import softmax

root = Path(__file__).resolve().parent.parent / "artifacts"
rng = np.random.default_rng(127)


# Each simulated identity belongs to exactly one partition, two visits per identity.
def cohort(count, shift=0):
    z = rng.normal(size=(count, 16)).repeat(2, axis=0) + rng.normal(
        0, 0.5, (2 * count, 16)
    )
    z[:, 0] += shift
    a, b, c, d, e, f, g, h = z.T[:8]
    score = (
        1.1 * a
        + 0.6 * b
        + 0.6 * c * d
        + 1.6 * (e > 1)
        + 0.85 * np.abs(f)
        + 0.45 * g
        - 0.4 * h
        + rng.normal(0, 0.85, len(a))
    )
    y = np.digitize(score, [0.2, 3.1])
    z[rng.random(z.shape) < 0.055 + shift * 0.13] = np.nan
    return z, y


X, y = cohort(8000)
V, v = cohort(2000)
C, c = cohort(1500)
T, t = cohort(2500)
S, s = cohort(2000, 0.6)


def pipe(model):
    return make_pipeline(SimpleImputer(add_indicator=True), StandardScaler(), model)


models = {
    "Linear": pipe(LogisticRegression(max_iter=500)),
    "Extra trees": pipe(
        ExtraTreesClassifier(
            n_estimators=180,
            min_samples_leaf=6,
            max_depth=15,
            n_jobs=2,
            random_state=17,
        )
    ),
    "Boosting": pipe(
        HistGradientBoostingClassifier(
            max_iter=170, learning_rate=0.085, l2_regularization=2, random_state=17
        )
    ),
    "Neural net": pipe(
        MLPClassifier((96, 48, 24), early_stopping=True, random_state=17, max_iter=100)
    ),
}
for m in models.values():
    m.fit(X, y)


def features(x):
    return np.hstack(
        [np.log(np.maximum(m.predict_proba(x), 1e-7)) for m in models.values()]
    )


stack = LogisticRegression(max_iter=500).fit(features(V), v)


def predict(name, x):
    return (
        stack.predict_proba(features(x))
        if name == "Stack"
        else models[name].predict_proba(x)
    )


def scale(p, temp):
    return softmax(np.log(p.clip(1e-8)) / temp, axis=1)


def metrics(p, y):
    labels = p.argmax(1)
    return dict(
        loss=round(log_loss(y, p), 4),
        macroF1=round(f1_score(y, labels, average="macro"), 4),
        recall=recall_score(y, labels, average=None).round(4).tolist(),
        matrix=confusion_matrix(y, labels).tolist(),
        brier=round(np.mean(np.sum((p - np.eye(3)[y]) ** 2, axis=1)), 4),
    )


report = dict(
    samples=32000,
    seed=127,
    version=sklearn.__version__,
    classes=["Green", "Yellow", "Red"],
    models={},
)
for name in [*models, "Stack"]:
    p = predict(name, C)
    temp = minimize_scalar(
        lambda k: log_loss(c, scale(p, k)), bounds=(0.2, 4), method="bounded"
    ).x
    report["models"][name] = dict(
        temp=temp,
        validation=metrics(scale(p, temp), c),
        test=metrics(scale(predict(name, T), temp), t),
        shift=metrics(scale(predict(name, S), temp), s),
    )
winner = min(report["models"], key=lambda n: report["models"][n]["validation"]["loss"])
report["selected"] = winner
report["weights"] = stack.coef_.round(4).tolist()
report["boostingPermutation"] = (
    permutation_importance(
        models["Boosting"], C, c, n_repeats=3, scoring="neg_log_loss", random_state=1
    )
    .importances_mean.round(4)
    .tolist()
)
bundle = dict(
    base=models, stack=stack, selected=winner, temp=report["models"][winner]["temp"]
)
joblib.dump(bundle, root / "simulation.joblib", compress=3)
(root / "benchmark.json").write_text(json.dumps(report, indent=2))
print(winner, report["models"][winner])
