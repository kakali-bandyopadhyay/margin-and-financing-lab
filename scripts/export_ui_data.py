"""Export the committed seed-42 reports as static UI JSON data."""

from __future__ import annotations

import argparse
import csv
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys
from typing import Any, Mapping, Sequence


REPO_ROOT = Path(__file__).resolve().parents[1]
STRING_COLUMNS = {
    "scenario", "status", "block", "pb_id", "issuer_id", "pm_id",
    "product_id", "product_type", "proxy", "side", "zone",
    "liquidity_tier", "vol_bucket", "b_t", "terminated_pb",
    "cost_window_start", "stress_window_end",
}
DUAL_COLUMNS = (
    "dual_usd_per_usd",
    "dual_phase1_usd_per_usd",
    "dual_calibrated_usd_per_usd",
)
DUAL_TOLERANCE = 1e-9

# This explicit allowlist is intentional. Do not replace it with a reports glob.
SOURCES: dict[str, tuple[str, tuple[str, ...]]] = {
    "run_summary": (
        "reports/run_42/results/run_summary.csv",
        ("status", "objective_usd", "financing_usd", "margin_funding_usd",
         "total_margin_usd", "horizon_days", "ell_bps", "pass_through_bps", "seed"),
    ),
    "alloc_by_pb": (
        "reports/run_42/tables/10_allocation_by_pb.csv",
        ("pb_id", "gross_usd", "long_usd", "short_usd", "net_usd",
         "capacity_usd", "capacity_used_pct", "position_count"),
    ),
    "margin_by_pb": (
        "reports/run_42/tables/20_margin_by_pb.csv",
        ("pb_id", "margin_usd", "counterparty_limit_usd", "headroom_usd",
         "used_pct", "share_total_pct"),
    ),
    "margin_by_family": (
        "reports/run_42/tables/21_margin_by_family.csv",
        ("pb_id", "product_id", "liquidity_tier", "vol_bucket", "margin_usd",
         "gross_usd", "net_usd", "offset_ratio", "r", "phi"),
    ),
    "constraints": (
        "reports/run_42/tables/30_constraints.csv",
        ("block", "pb_id", "issuer_id", "limit_usd", "used_usd", "slack_usd",
         "binding", "dual_usd_per_usd"),
    ),
    "constraints_calib": (
        "reports/calib_42/calib_binding.csv",
        ("block", "pb_id", "issuer_id", "limit_phase1_usd", "used_phase1_usd",
         "slack_phase1_usd", "binding_phase1", "dual_phase1_usd_per_usd",
         "limit_calibrated_usd", "used_calibrated_usd", "slack_calibrated_usd",
         "binding_calibrated", "dual_calibrated_usd_per_usd"),
    ),
    "pm_charges": (
        "reports/run_42/tables/40_pm_usage_charge.csv",
        ("pm_id", "usage_usd", "solo_margin_usd", "share", "residual_usd",
         "attributed_margin_usd", "charge_usd", "sum_attributed_minus_M"),
    ),
    "pm_exhibits": (
        "reports/run_42/tables/41_pm_exhibits.csv",
        ("pm_id", "usage_fixed_usd", "usage_resolve_usd", "delta_objective_usd",
         "financing_usd", "margin_funding_usd", "all_in_usd", "euler_usd",
         "euler_low_usd", "euler_high_usd", "attributed_margin_usd"),
    ),
    "sensitivity": (
        "reports/run_42/tables/50_sensitivity.csv",
        ("scenario", "status", "objective_usd", "financing_usd", "margin_funding_usd",
         "total_margin_usd", "total_charge_usd", "delta_objective_usd",
         "delta_margin_usd", "delta_charge_usd", "objective_change_pct"),
    ),
    "stress_summary": (
        "reports/stress_42/stress_summary.csv",
        ("scenario", "cost_window_start", "total_margin_usd", "delta_margin_usd",
         "financing_cost_usd", "delta_financing_cost_usd", "margin_funding_cost_usd",
         "delta_margin_funding_cost_usd", "status", "slack_capacity_usd",
         "slack_counterparty_usd", "slack_borrow_usd", "total_slack_usd",
         "additional_funding_requirement_usd", "terminated_pb", "notice_days",
         "nav_trigger_pct", "notional_to_move_usd"),
    ),
    "stress_margin_by_pb": (
        "reports/stress_42/stress_margin_by_pb.csv",
        ("scenario", "pb_id", "margin_usd", "gross_usd", "capacity_usd", "utilisation_pct"),
    ),
    "calib_targets": (
        "reports/calib_42/calibration_targets.csv",
        ("product_type", "proxy", "h", "n_recent", "ES_recent_long", "ES_recent_short",
         "ES_recent", "ES_stress", "stress_window_end", "floor_binding", "T", "b_t", "R_t", "k_t"),
    ),
    "backtest": (
        "reports/calib_42/backtest.csv",
        ("product_type", "side", "apc", "n", "exceedances", "rate", "kupiec_lr",
         "kupiec_p", "zone"),
    ),
    "calib_pm_charges": (
        "reports/calib_42/calib_pm_charges.csv",
        ("pm_id", "charge_phase1", "charge_calibrated", "delta", "rank_phase1",
         "rank_calibrated", "rank_change", "attributed_margin_calibrated_usd"),
    ),
    "calib_status": (
        "reports/calib_42/calib_summary.csv",
        ("status", "total_margin_usd", "delta_total_margin_usd", "financing_cost_usd",
         "delta_financing_cost_usd", "margin_funding_cost_usd",
         "delta_margin_funding_cost_usd", "slack_capacity_usd",
         "slack_counterparty_usd", "slack_borrow_usd", "total_slack_usd"),
    ),
    "run_meta": ("reports/run_42/run_meta.json", ()),
}


def normalize_lf(data: bytes) -> bytes:
    """Return git-blob-equivalent bytes for text with Windows line endings."""
    return data.replace(b"\r\n", b"\n")


def parse_cell(column: str, cell: str, *, source: str, row_number: int) -> Any:
    if cell == "":
        return None
    if column in STRING_COLUMNS:
        return cell
    if cell == "True":
        return True
    if cell == "False":
        return False
    if re.fullmatch(r"-?\d+", cell):
        return int(cell)
    try:
        value = float(cell)
    except ValueError:
        raise ValueError(
            f"{source}: cannot parse column {column!r}, row {row_number}: {cell!r}"
        ) from None
    if not math.isfinite(value):
        raise ValueError(
            f"{source}: non-finite value in column {column!r}, row {row_number}: {cell!r}"
        )
    return value


def check_dual_sign(rows: Sequence[Mapping[str, Any]], source: str = "<memory>") -> None:
    """Reject materially negative LP duals while tolerating solver noise."""
    violations: list[str] = []
    for row_number, row in enumerate(rows, start=2):
        for column in DUAL_COLUMNS:
            value = row.get(column)
            if value is not None and float(value) < -DUAL_TOLERANCE:
                violations.append(
                    f"{source}: negative dual in column {column!r}, row {row_number}: "
                    f"{value!r}; offending row={dict(row)!r}"
                )
    if violations:
        raise ValueError("\n".join(violations))


def _read_csv(name: str, source: str, expected_header: tuple[str, ...]) -> tuple[list[dict[str, Any]], list[str], bytes]:
    source_path = REPO_ROOT / source
    raw = source_path.read_bytes()
    with source_path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        header = reader.fieldnames
        if header is None:
            raise ValueError(f"{source}: missing CSV header")
        expected = list(expected_header)
        if header != expected:
            raise ValueError(f"{source}: header mismatch; expected {expected!r}, got {header!r}")
        rows: list[dict[str, Any]] = []
        for row_number, raw_row in enumerate(reader, start=2):
            parsed: dict[str, Any] = {}
            for column in header:
                cell = raw_row.get(column)
                if cell is None:
                    raise ValueError(f"{source}: malformed row {row_number}: missing {column!r}")
                parsed[column] = parse_cell(column, cell, source=source, row_number=row_number)
            rows.append(parsed)
    if name == "constraints":
        check_dual_sign(rows, source)
    elif name == "constraints_calib":
        check_dual_sign(rows, source)
    return rows, header, raw


def _inferred_types(rows: Sequence[Mapping[str, Any]], header: Sequence[str]) -> dict[str, str]:
    types: dict[str, str] = {}
    for column in header:
        seen = {type(row[column]).__name__ for row in rows if row[column] is not None}
        if not seen:
            types[column] = "null"
        elif len(seen) == 1:
            types[column] = next(iter(seen))
        else:
            types[column] = " | ".join(sorted(seen))
    return types


def load_sources(*, report: bool = False) -> tuple[dict[str, list[dict[str, Any]]], dict[str, dict[str, Any]]]:
    datasets: dict[str, list[dict[str, Any]]] = {}
    metadata: dict[str, dict[str, Any]] = {}
    for name, (source, header) in SOURCES.items():
        if name == "run_meta":
            raw = (REPO_ROOT / source).read_bytes()
            normalized = normalize_lf(raw)
            try:
                parsed_meta = json.loads(normalized.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                raise ValueError(f"{source}: invalid UTF-8 JSON: {exc}") from None
            if not isinstance(parsed_meta, dict):
                raise ValueError(f"{source}: expected a JSON object")
            datasets[name] = []
            metadata[name] = {"source": source, "sha256": hashlib.sha256(normalized).hexdigest(), "rows": None, "raw": normalized}
            if report:
                print(f"{source}: header=<JSON object>; rows=null; inferred types=object (copied as-is)")
            continue

        rows, actual_header, raw = _read_csv(name, source, header)
        if name == "calib_status":
            output_columns = (
                "status", "slack_capacity_usd", "slack_counterparty_usd",
                "slack_borrow_usd", "total_slack_usd",
            )
            datasets[name] = [
                {column: row[column] for column in output_columns}
                for row in rows
            ]
        else:
            datasets[name] = rows
        normalized = normalize_lf(raw)
        metadata[name] = {
            "source": source,
            "sha256": hashlib.sha256(normalized).hexdigest(),
            "rows": len(rows),
            "raw": normalized,
        }
        if report:
            inferred = _inferred_types(rows, actual_header)
            type_summary = ", ".join(f"{column}={inferred[column]}" for column in actual_header)
            print(f"{source}: header={','.join(actual_header)}; rows={len(rows)}; types: {type_summary}")
    return datasets, metadata


def _check_committed_sources() -> None:
    for source, _header in SOURCES.values():
        result = subprocess.run(
            ["git", "status", "--porcelain", "--", source],
            cwd=REPO_ROOT,
            check=True,
            capture_output=True,
            text=True,
        )
        if result.stdout.strip():
            raise ValueError(
                f"{source}: exported JSON must equal committed outputs; source has working-tree changes"
            )


def _json_bytes(value: Any) -> bytes:
    text = json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2)
    return (text + "\n").encode("utf-8")


def export(out_dir: Path) -> None:
    _check_committed_sources()
    datasets, metadata = load_sources()
    out_dir.mkdir(parents=True, exist_ok=True)

    for name in SOURCES:
        output_path = out_dir / f"{name}.json"
        if name == "run_meta":
            output_path.write_bytes(metadata[name]["raw"])
        else:
            output_path.write_bytes(_json_bytes(datasets[name]))

    head = subprocess.run(
        ["git", "rev-parse", "--short", "HEAD"],
        cwd=REPO_ROOT,
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    manifest = {
        "export_git_head": head,
        "exported_at_utc": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "files": {
            name: {
                "source": metadata[name]["source"],
                "sha256": metadata[name]["sha256"],
                "rows": metadata[name]["rows"],
            }
            for name in SOURCES
        },
    }
    (out_dir / "manifest.json").write_bytes(_json_bytes(manifest))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Export committed seed-42 reports for the UI")
    parser.add_argument("--check", action="store_true", help="validate and report sources without writing files")
    parser.add_argument("--out", type=Path, help="output directory (default: ui/public/data)")
    args = parser.parse_args(argv)
    try:
        if args.check:
            if args.out is not None:
                parser.error("--out cannot be used with --check")
            load_sources(report=True)
        else:
            out_dir = args.out or (REPO_ROOT / "ui" / "public" / "data")
            if not out_dir.is_absolute():
                out_dir = Path.cwd() / out_dir
            export(out_dir)
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        print(f"export failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
