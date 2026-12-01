import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "../App";

describe("Footer", () => {
  it("renders the exact footer copy and links", () => {
    render(
      <Footer
        data={{
          run_meta: {
            duckdb_version: "2.0.0",
            git_head: "9b79274",
            python_version: "3.14.7",
            timestamp_utc: "2026-11-18T16:18:39.333699+00:00",
          },
          manifest: {
            export_git_head: "b7afa0c",
            exported_at_utc: "2026-12-01T00:00:00Z",
            files: {},
          },
        }}
      />,
    );
    expect(screen.getByText(
      "Synthetic book and broker terms · public market series used only to calibrate rate levels · replayed from committed outputs · not validated",
    )).toBeInTheDocument();
    expect(screen.getByText("Run produced at 9b79274")).toBeInTheDocument();
    expect(screen.getByText("Exported at b7afa0c, 2026-12-01")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Results" })).toHaveAttribute(
      "href",
      "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/RESULTS.md",
    );
    expect(screen.getByRole("link", { name: "Model documentation" })).toHaveAttribute(
      "href",
      "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/docs/MODEL_DOC.md",
    );
  });
});
