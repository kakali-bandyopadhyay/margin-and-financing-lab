import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { SensitivityRow, StressSummaryRow } from "../../data/schemas";
import ScenarioCompare from "../ScenarioCompare";

afterEach(cleanup);

function makeStress(overrides: Partial<StressSummaryRow> = {}): StressSummaryRow {
  return {
    scenario: "ST0",
    cost_window_start: "2026-10-30",
    total_margin_usd: 100e6,
    delta_margin_usd: 0,
    financing_cost_usd: 100e6,
    delta_financing_cost_usd: 0,
    margin_funding_cost_usd: 100e6,
    delta_margin_funding_cost_usd: 0,
    status: "optimal",
    slack_capacity_usd: 0,
    slack_counterparty_usd: 0,
    slack_borrow_usd: 0,
    total_slack_usd: 0,
    additional_funding_requirement_usd: 0,
    terminated_pb: null,
    notice_days: null,
    nav_trigger_pct: null,
    notional_to_move_usd: null,
    ...overrides,
  };
}

function makeSens(overrides: Partial<SensitivityRow> = {}): SensitivityRow {
  return {
    scenario: "base",
    status: "optimal",
    objective_usd: 20e6,
    financing_usd: 100e6,
    margin_funding_usd: 100e6,
    total_margin_usd: 100e6,
    total_charge_usd: 100e6,
    delta_objective_usd: 0,
    delta_margin_usd: 0,
    delta_charge_usd: 0,
    objective_change_pct: 0,
    ...overrides,
  };
}

describe("ScenarioCompare", () => {
  it("shows signed deltas and handles zero and null bases (T3)", () => {
    const first = render(
      <ScenarioCompare
        stress={[
          makeStress({ scenario: "ST0", total_margin_usd: 100e6, financing_cost_usd: 100e6, margin_funding_cost_usd: 100e6 }),
          makeStress({ scenario: "ST1a", total_margin_usd: 90e6, financing_cost_usd: 90e6, margin_funding_cost_usd: 90e6 }),
        ]}
        sensitivity={[]}
        stressByPb={[]}
      />,
    );

    let marginRow = screen.getByRole("row", { name: /Total margin/ });
    expect(within(marginRow).getByText("−$10.0m")).toBeInTheDocument();
    expect(within(marginRow).getByText("lower")).toBeInTheDocument();
    expect(first.container.querySelector(".saving, .green")).toBeNull();
    expect(first.container.textContent).not.toMatch(/saving/i);
    first.unmount();

    const second = render(
      <ScenarioCompare
        stress={[
          makeStress({ scenario: "ST0", total_margin_usd: 0, financing_cost_usd: 0, margin_funding_cost_usd: 0 }),
          makeStress({ scenario: "ST1a", total_margin_usd: 50e6, financing_cost_usd: 50e6, margin_funding_cost_usd: 50e6 }),
        ]}
        sensitivity={[]}
        stressByPb={[]}
      />,
    );

    marginRow = screen.getByRole("row", { name: /Total margin/ });
    expect(within(marginRow).getByText("+$50.0m")).toBeInTheDocument();
    expect(within(marginRow).getByText("—")).toBeInTheDocument();
    second.unmount();

    const third = render(
      <ScenarioCompare
        stress={[
          makeStress({ scenario: "ST0" }),
          makeStress({ scenario: "ST1a", financing_cost_usd: null }),
        ]}
        sensitivity={[]}
        stressByPb={[]}
      />,
    );

    const financingRow = screen.getByRole("row", { name: /Financing cost/ });
    expect(within(financingRow).getAllByText("—")).toHaveLength(4);
    expect(third.container.textContent).not.toMatch(/NaN|Infinity|∞/);
  });

  it("shows withdrawal and window lines, then hides them and the bars for sensitivity (T4)", async () => {
    const stress = [
      makeStress({ scenario: "ST0" }),
      makeStress({
        scenario: "ST1a",
        cost_window_start: "2027-03-05",
        terminated_pb: "PB_C",
        notice_days: 5,
      }),
      makeStress({ scenario: "ST1b" }),
    ];
    const sensitivity = [
      makeSens({ scenario: "base" }),
      makeSens({ scenario: "ell_300", financing_usd: 120e6 }),
    ];

    const { container } = render(
      <ScenarioCompare stress={stress} sensitivity={sensitivity} stressByPb={[]} />,
    );

    const contextLine = container.querySelector(".scenario-context");
    expect(contextLine).toHaveTextContent("Cost window start: ST1a 2027-03-05 · ST0 2026-10-30");
    const redLine = container.querySelector(".line-red");
    expect(redLine).not.toBeNull();
    expect(redLine).toHaveTextContent("PB_C");
    expect(redLine).toHaveTextContent("5-day");
    expect(screen.getByText(/Different 90-day windows/)).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Per-PB margin and utilisation" })).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Scenario"), "stress:ST1b");
    expect(container.querySelector(".line-red")).toBeNull();
    expect(screen.queryByText(/Different 90-day windows/)).toBeNull();

    await userEvent.selectOptions(screen.getByLabelText("Scenario"), "sens:ell_300");
    const slackRow = screen.getByRole("row", { name: /Total slack/ });
    expect(within(slackRow).getAllByText("—")).toHaveLength(5);
    const fundingRow = screen.getByRole("row", { name: /Additional funding requirement/ });
    expect(within(fundingRow).getAllByText("—")).toHaveLength(5);
    expect(screen.queryByRole("table", { name: "Per-PB margin and utilisation" })).toBeNull();
    expect(container.querySelector(".bar")).toBeNull();
  });
});
