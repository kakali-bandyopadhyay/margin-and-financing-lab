import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadData } from "../loadData";

const emptyDatasets: Record<string, unknown> = {
  run_summary: [],
  alloc_by_pb: [],
  margin_by_pb: [],
  margin_by_family: [],
  constraints: [],
  constraints_calib: [],
  pm_charges: [],
  pm_exhibits: [],
  sensitivity: [],
  stress_summary: [],
  stress_margin_by_pb: [],
  calib_targets: [],
  backtest: [],
  calib_pm_charges: [],
  calib_status: [],
  run_meta: {
    duckdb_version: "2.0.0",
    git_head: "b7afa0c",
    python_version: "3.14.7",
    timestamp_utc: "2026-11-18T16:18:39.333699+00:00",
  },
  manifest: {
    export_git_head: "b7afa0c",
    exported_at_utc: "2026-12-01T00:00:00Z",
    files: {},
  },
};

function mockFetch(datasets: Record<string, unknown>): void {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const request = String(input);
    const file = Object.keys(datasets).find((name) => request.endsWith(`/data/${name}.json`));
    if (!file) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => datasets[file] };
  }));
}

describe("loadData", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads and validates all committed data files", async () => {
    mockFetch(emptyDatasets);
    const data = await loadData();
    expect(data.run_summary).toEqual([]);
    expect(data.run_meta.git_head).toBe("b7afa0c");
    expect(data.manifest.files).toEqual({});
  });

  it("reports the file and joined zod path for an invalid field", async () => {
    mockFetch({
      ...emptyDatasets,
      run_summary: [{
        status: "optimal",
        objective_usd: "not a number",
        financing_usd: 1,
        margin_funding_usd: 1,
        total_margin_usd: 1,
        horizon_days: 90,
        ell_bps: 100,
        pass_through_bps: 100,
        seed: 42,
      }],
    });
    await expect(loadData()).rejects.toMatchObject({
      name: "DataLoadError",
      file: "run_summary",
      path: "run_summary[0].objective_usd",
    });
  });
});
