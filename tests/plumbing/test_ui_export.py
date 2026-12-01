from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

import pytest


REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts" / "export_ui_data.py"
SPEC = importlib.util.spec_from_file_location("export_ui_data", SCRIPT_PATH)
assert SPEC is not None and SPEC.loader is not None
export_ui_data = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(export_ui_data)

CSV_SOURCES = [
    (name, source, header)
    for name, (source, header) in export_ui_data.SOURCES.items()
    if name != "run_meta"
]


@pytest.mark.parametrize("name,source,expected_header", CSV_SOURCES)
def test_source_headers_are_exact(name: str, source: str, expected_header: tuple[str, ...]) -> None:
    del name
    path = REPO_ROOT / source
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == list(expected_header)


@pytest.mark.parametrize("name,source,expected_header", CSV_SOURCES)
def test_committed_json_matches_parsed_source(
    name: str, source: str, expected_header: tuple[str, ...]
) -> None:
    path = REPO_ROOT / source
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == list(expected_header)
        expected = [
            {
                column: export_ui_data.parse_cell(
                    column, row[column], source=source, row_number=row_number
                )
                for column in expected_header
            }
            for row_number, row in enumerate(reader, start=2)
        ]

    if name == "calib_status":
        allowed = (
            "status", "slack_capacity_usd", "slack_counterparty_usd",
            "slack_borrow_usd", "total_slack_usd",
        )
        expected = [{column: row[column] for column in allowed} for row in expected]

    with (REPO_ROOT / "ui" / "public" / "data" / f"{name}.json").open(
        "r", encoding="utf-8"
    ) as handle:
        actual = json.load(handle)
    assert len(actual) == len(expected)
    assert actual == expected


def test_calib_status_exports_only_allowlisted_fields() -> None:
    path = REPO_ROOT / "ui" / "public" / "data" / "calib_status.json"
    with path.open("r", encoding="utf-8") as handle:
        rows = json.load(handle)
    assert len(rows) == 1
    assert set(rows[0]) == {
        "status", "slack_capacity_usd", "slack_counterparty_usd",
        "slack_borrow_usd", "total_slack_usd",
    }
    assert not {
        "total_margin_usd", "delta_total_margin_usd", "financing_cost_usd",
        "delta_financing_cost_usd", "margin_funding_cost_usd",
        "delta_margin_funding_cost_usd",
    }.intersection(rows[0])


def test_manifest_hashes_rows_and_run_meta_bytes() -> None:
    data_dir = REPO_ROOT / "ui" / "public" / "data"
    with (data_dir / "manifest.json").open("r", encoding="utf-8") as handle:
        manifest = json.load(handle)
    assert len(manifest["files"]) == 16

    for name, (source, _header) in export_ui_data.SOURCES.items():
        source_path = REPO_ROOT / source
        source_bytes = export_ui_data.normalize_lf(source_path.read_bytes())
        entry = manifest["files"][name]
        assert entry["source"] == source
        assert entry["sha256"] == hashlib.sha256(source_bytes).hexdigest()
        if name == "run_meta":
            assert entry["rows"] is None
            assert (data_dir / "run_meta.json").read_bytes() == source_bytes
        else:
            with (data_dir / f"{name}.json").open("r", encoding="utf-8") as handle:
                rows = json.load(handle)
            assert entry["rows"] == len(rows)


def test_reexport_data_files_are_byte_identical(tmp_path: Path) -> None:
    subprocess.run(
        [sys.executable, str(SCRIPT_PATH), "--out", str(tmp_path)],
        cwd=REPO_ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    committed_dir = REPO_ROOT / "ui" / "public" / "data"
    for name in export_ui_data.SOURCES:
        filename = f"{name}.json"
        assert (tmp_path / filename).read_bytes() == (committed_dir / filename).read_bytes()


def test_dual_guard_rejects_material_negative_value_and_allows_solver_noise() -> None:
    with pytest.raises(ValueError, match="dual_usd_per_usd"):
        export_ui_data.check_dual_sign(
            [{"dual_usd_per_usd": -0.01}], "fixture.csv"
        )
    export_ui_data.check_dual_sign(
        [{"dual_usd_per_usd": -5e-10}], "fixture.csv"
    )
