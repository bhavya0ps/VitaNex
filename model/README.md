# Relay research benchmark

The input generator makes artificial numbers, with no patient measurements, medical thresholds or hospital sources. A noisy nonlinear function assigns three fictional labels. The generator and the evaluated data come from the same simulation family. The result demonstrates engineering behaviour only.

## Reproduce with Python 3.12

From the project root create a virtual environment and activate it, then run

    python -m pip install -r model/requirements.txt
    python model/src/check.py
    python model/src/train.py
    python model/src/check.py

The check script loads the included joblib file. Load only trusted model files. Training replaces model/artifacts/simulation.joblib and model/artifacts/benchmark.json. Do not run training inside a web request. Changes in numerical libraries and thread schedules can change the last digits.

## Training design

Each synthetic identity has two visits. Separate generated cohorts keep identities apart across the five main partitions. The MLP's internal early stopping uses rows within training only.

| Partition | Visits | Use |
| --- | ---: | --- |
| Fit | 16000 | Four base learners |
| Stack | 4000 | Multinomial logistic regression on 12 log probabilities |
| Calibration and selection | 3000 | Fit temperature per candidate and choose lowest log loss |
| Test | 5000 | Held out from selection |
| Shift | 4000 | Shift feature zero and increase missingness from 5.5% to 13.3% |

The four pipelines fit median imputation with missingness indicators and standardization on the first cohort only. Candidates include multinomial logistic regression, Extra Trees, histogram gradient boosting and a 96/48/24 neural network. Selection and calibration share one cohort, so only use test and shift for reporting. Inspect per-class recall, multiclass Brier score, confusion matrices, log loss and macro F1 in model/artifacts/benchmark.json. Boosting permutation importance uses the calibration cohort, and describes the booster only. No clinical interpretation applies.

A real study needs a governed data source, timing definitions for predictors and reference outcomes, clinician adjudication, missingness and leakage review, independent hospital and temporal holdouts, subgroup uncertainty estimates, calibration monitoring, prospective silent evaluation, clinical approval and rollback. No automatic prioritization hook is present.

After retraining run `python model/publish.py` from the project root to update the static dashboard. Training alone leaves the web application unchanged.
