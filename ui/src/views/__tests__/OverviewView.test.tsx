import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AppData } from "../../data/loadData";
import OverviewView from "../OverviewView";

describe("OverviewView", () => {
  it("clamps a bar for a 101 percent limit use to 100 percent", () => {
    const data: Pick<AppData, "run_summary" | "alloc_by_pb" | "margin_by_pb"> = {
      run_summary: [{
        status: "optimal",
        objective_usd: 100,
        financing_usd: 40,
        margin_funding_usd: 60,
        total_margin_usd: 500,
        horizon_days: 90,
        ell_bps: 100,
        pass_through_bps: 100,
        seed: 42,
      }],
      alloc_by_pb: [{
        pb_id: "PB_A",
        gross_usd: 500,
        long_usd: 300,
        short_usd: 200,
        net_usd: 100,
        capacity_usd: 1_000,
        capacity_used_pct: 50,
        position_count: 2,
      }],
      margin_by_pb: [{
        pb_id: "PB_A",
        margin_usd: 500,
        counterparty_limit_usd: 500,
        headroom_usd: 0,
        used_pct: 101,
        share_total_pct: 100,
      }],
    };

    const { container } = render(<OverviewView data={data} />);
    const limitUsedBar = container.querySelectorAll(".bar")[1] as HTMLElement;
    expect(Number.parseFloat(limitUsedBar.style.width)).toBeLessThanOrEqual(100);
    expect(limitUsedBar.style.width).toBe("100%");
  });
});
