# margin-and-financing-lab

[![CI](https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/actions/workflows/ci.yml)

**Boundary.** This is a personal build on synthetic data. It is not a portfolio-margin model and is not calibrated to any prime broker, exchange or clearing house: the margin proxy uses stated rates, volatility buckets and a simple per-broker offset rule, so offsets are approximated. The internal charge policy is illustrative. Outputs describe how the model behaves under its stated assumptions; they are not predictions, not any firm's methodology, and the model is not validated. Any production use would need independent model validation and Treasury, Risk and Legal review.

## What it does
Allocates a synthetic multi-asset hedge-fund book across synthetic prime brokers at minimum financing-plus-margin-funding cost over a stated horizon, subject to capacity, counterparty and borrow limits, then attributes margin usage and an illustrative charge to portfolio managers.

## Status
Phase 1 complete: margin proxy (M1), allocation optimiser (M2), PM usage attribution and illustrative charge (M3), exhibits, and a DuckDB/HTML report. Model, tests and expected behaviour were pre-registered before any model code ([`prereg/PREREGISTRATION.md`](prereg/PREREGISTRATION.md)); eight logged deviations ([`prereg/DEVIATIONS.md`](prereg/DEVIATIONS.md)). Primary run (seed 42) reported in full in [`RESULTS.md`](RESULTS.md), outputs in [`reports/run_42/`](reports/run_42/). Phase 2a adds a static prime-broker stress projection (RESULTS §11); Phase 2b adds an illustrative calibration of margin rates to public-market proxies (RESULTS §12); a read-only console replays the committed results (see Console below). A synthetic-parameter recovery exercise and a MILP variant are not started. The model is not validated.

## Quickstart
```bash
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1   |   macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
python -m pytest -W error -q
python -m mfl.cli run --seed 42 --out reports/local   # writes reports/local/run_42/ (git-ignored); compare with the committed reports/run_42/
```

## Phase 2a – stress projection
The stress command writes the pre-registered scenario CSVs to `reports/stress_42/` and adds a summary and top-10 moves section to the existing run report. This is an illustrative static prime-broker margin and funding projection over 90 days: it is not calibrated and is not any firm's methodology. Cleared or exchange margin, path dependence and margin-call dynamics are out of scope. The additional funding requirement is an absolute increase against ST0 plus constraint slack, with no available-liquidity or buffer term; it is not a liquidity-coverage gap.

## Phase 2b – calibration
Phase 2b adds an illustrative calibration of the margin rates to public-market proxies: ES 97.5% over assumed margin periods of risk, point-in-time stressed-period weighting with a floor, one scaling factor per product type, and a walk-forward exceedance backtest (results in RESULTS.md §12). The proxies are illustrative, not matched to the instruments, and the exercise is not validated. Reproduction is conditional on re-fetched inputs matching the committed input digest. Authorship: the calibration core and its tests C1–C5 are author-written; the pipeline, fetch tooling, CLI, report and tests C6–C13 are AI-assisted under the author's spec, tests and review (DEVIATIONS D-12).

## Console
A read-only React/TypeScript console replays the committed seed-42 outputs – primary run, stress scenarios and calibration: constraint duals, PM attribution, stress and sensitivity comparisons, and the calibration backtest. Live: [kakali-bandyopadhyay.github.io/demos/mfl-console/](https://kakali-bandyopadhyay.github.io/demos/mfl-console/).

An export step (`scripts/export_ui_data.py`) copies allowlisted result files to `ui/public/data/` as JSON, with a manifest of source sha256, row counts and the export commit; the calibration level and delta columns are not exported. The browser validates every file with zod and runs no solver, backend or network call, so every number on the page comes from those files. The model is not validated.

![Console data flow](docs/diagrams/console_flow.svg)

Build locally (Node LTS): `cd ui`, `npm ci`, `npx vitest run`, `npm run build`. After a new committed run: `python scripts/export_ui_data.py` (`--check` reports sources without writing).

## Documents
- [`docs/MODEL_DOC.md`](docs/MODEL_DOC.md) – model documentation (purpose, methodology, limitations, validation status)
- [`docs/HAND_WORKED_EXAMPLE.md`](docs/HAND_WORKED_EXAMPLE.md) – the two cases the tests check to the cent
- [`RESULTS.md`](RESULTS.md) – primary run, E1–E5 confirmed / not confirmed
- [`S1_GUIDE.md`](S1_GUIDE.md) – step-by-step build guide
- [`data/SOURCES.md`](data/SOURCES.md) – data provenance
