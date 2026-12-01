import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AppData } from "../../data/loadData";
import CalibrationView from "../CalibrationView";

describe("CalibrationView", () => {
  it("shows the cautions, calibrated PM charges and ranks, and neutral backtest zones", () => {
    const data: Pick<AppData, "calib_targets" | "calib_status" | "calib_pm_charges" | "backtest"> = {
      calib_targets: [{
        product_type: "cash_equity",
        proxy: "SPY",
        h: 10,
        n_recent: 175,
        ES_recent_long: 0.08,
        ES_recent_short: 0.07,
        ES_recent: 0.08,
        ES_stress: 0.2,
        stress_window_end: "2020-03-23",
        floor_binding: false,
        T: 0.1143798401616799,
        b_t: "V2",
        R_t: 0.17,
        k_t: 0.5042181192605023,
      }],
      calib_status: [{
        status: "optimal",
        slack_capacity_usd: 0,
        slack_counterparty_usd: 0,
        slack_borrow_usd: 0,
        total_slack_usd: 0,
      }],
      calib_pm_charges: [{
        pm_id: "PM01",
        charge_phase1: 803_000_001,
        charge_calibrated: 1_234_567,
        delta: 803_000_002,
        rank_phase1: 2,
        rank_calibrated: 1,
        rank_change: -1,
        attributed_margin_calibrated_usd: 803_000_003,
      }],
      backtest: [{
        product_type: "cash_equity",
        side: "short",
        apc: false,
        n: 175,
        exceedances: 0,
        rate: 0,
        kupiec_lr: 3.5,
        kupiec_p: 0.06071967160932284,
        zone: "green",
      }],
    };

    const { container } = render(<CalibrationView data={data} />);
    expect(screen.getByText("Illustrative calibration to public-market proxies – not a matched risk calibration; not validated.")).toBeInTheDocument();
    expect(screen.getByText("Calibrated rates rescale synthetic Phase 1 levels, so total-margin levels are not compared; see k_t, T, the backtest and PM ranks.")).toBeInTheDocument();
    expect(screen.getByText("Low power: with about 175 non-overlapping windows, even zero exceedances gives Kupiec p ≈ 0.06, so a green zone does not show the target is right (RESULTS §12).")).toBeInTheDocument();

    const renderedText = container.textContent ?? "";
    expect(renderedText).not.toContain("total_margin");
    expect(renderedText).not.toContain("803");
    expect(renderedText).not.toMatch(/(?<!not )validated/i);

    const pmTable = screen.getByRole("table", { name: "Calibrated PM charges" });
    expect(pmTable).toHaveTextContent("Calibrated charge (calibrated case)");
    expect(pmTable).toHaveTextContent("$1.2m");
    expect(pmTable).toHaveTextContent("Rank Phase 1");
    expect(pmTable).toHaveTextContent("Rank calibrated");
    expect(pmTable).toHaveTextContent("Rank change");
    expect(pmTable.querySelector("tfoot")).toBeNull();
    expect(screen.getByText("green")).toHaveClass("badge-outline");
    expect(screen.getByRole("table", { name: "Calibration backtest" })).toHaveTextContent(
      "Registered traffic-light zone (1% nominal)",
    );
  });
});
