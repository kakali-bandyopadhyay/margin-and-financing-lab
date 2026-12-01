import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AppData } from "../../data/loadData";
import PmsView from "../PmsView";

describe("PmsView", () => {
  it("places the TOTAL row in the table footer", () => {
    const data: Pick<AppData, "pm_charges" | "pm_exhibits"> = {
      pm_charges: [
        {
          pm_id: "PM01",
          usage_usd: 100,
          solo_margin_usd: 120,
          share: 0.5,
          residual_usd: 20,
          attributed_margin_usd: 100,
          charge_usd: 25,
          sum_attributed_minus_M: null,
        },
        {
          pm_id: "TOTAL",
          usage_usd: 100,
          solo_margin_usd: 120,
          share: 1,
          residual_usd: 20,
          attributed_margin_usd: 100,
          charge_usd: 25,
          sum_attributed_minus_M: 0,
        },
      ],
      pm_exhibits: [{
        pm_id: "PM01",
        usage_fixed_usd: 100,
        usage_resolve_usd: 100,
        delta_objective_usd: 25,
        financing_usd: 20,
        margin_funding_usd: 5,
        all_in_usd: 25,
        euler_usd: 100,
        euler_low_usd: 90,
        euler_high_usd: 110,
        attributed_margin_usd: 100,
      }],
    };

    render(<PmsView data={data} />);
    const table = screen.getByRole("table", { name: "PM attribution" });
    expect(table.querySelector("tfoot th")?.textContent).toBe("TOTAL");
    expect(table.querySelector("tbody tr")?.textContent).toContain("PM01");
  });
});
