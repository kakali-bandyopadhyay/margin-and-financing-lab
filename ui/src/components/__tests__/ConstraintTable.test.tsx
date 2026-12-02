import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { ConstraintRow } from "../../data/schemas";
import ConstraintTable from "../ConstraintTable";

afterEach(cleanup);

function makeRow(overrides: Partial<ConstraintRow> = {}): ConstraintRow {
  return {
    block: "capacity",
    pb_id: "PB_A",
    issuer_id: "ISS001",
    limit_usd: 1_000_000,
    used_usd: 500_000,
    slack_usd: 500_000,
    binding: false,
    dual_usd_per_usd: 0,
    ...overrides,
  };
}

describe("ConstraintTable", () => {
  it("filters to binding rows and back (T1)", async () => {
    const rows = [
      makeRow({ binding: true, dual_usd_per_usd: 0.02 }),
      makeRow({ binding: true, issuer_id: "ISS002", dual_usd_per_usd: 0.01 }),
      makeRow({ binding: false, issuer_id: "ISS003" }),
      makeRow({ binding: false, issuer_id: "ISS004" }),
      makeRow({ binding: false, issuer_id: "ISS005" }),
    ];

    render(<ConstraintTable rows={rows} calibRows={null} />);
    const table = screen.getByRole("table", { name: "Constraints" });
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);

    await userEvent.click(screen.getByLabelText("Binding only"));
    expect(table.querySelectorAll("tbody tr")).toHaveLength(5);
  });

  it("sorts duals descending and renders a null issuer as an em dash (T2)", () => {
    const rows = [
      makeRow({ binding: true, dual_usd_per_usd: 0, issuer_id: "ISS001" }),
      makeRow({ binding: true, dual_usd_per_usd: 0.0004, issuer_id: "ISS002" }),
      makeRow({ binding: true, issuer_id: null, dual_usd_per_usd: null }),
    ];

    render(<ConstraintTable rows={rows} calibRows={null} />);
    const table = screen.getByRole("table", { name: "Constraints" });
    const bodyRows = table.querySelectorAll("tbody tr");

    expect(bodyRows[0]).toHaveTextContent("0.0004");
    expect(table).toHaveTextContent("—");
  });
});
