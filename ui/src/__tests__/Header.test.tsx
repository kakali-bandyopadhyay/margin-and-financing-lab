import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroHeader } from "../App";

describe("HeroHeader", () => {
  it("renders the portfolio link, exact title, and four hero links in order", () => {
    render(<HeroHeader />);
    const header = screen.getByRole("banner");

    expect(within(header).getByRole("link", { name: "← Portfolio" })).toHaveAttribute("href", "/?track=quant");
    expect(within(header).getByRole("heading", { level: 1 })).toHaveTextContent(
      "Which limits bind, who carries the margin, and what changes under stress?",
    );

    const heroLinks = within(header).getAllByRole("link").slice(1);
    expect(heroLinks.map((link) => link.textContent?.trim().replace(/\s+/g, " "))).toEqual([
      "Read the case study",
      "Model document",
      "Results",
      "Code",
    ]);
    expect(heroLinks.map((link) => link.getAttribute("href"))).toEqual([
      "/case-studies/margin-and-financing-lab.html",
      "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/docs/MODEL_DOC.md",
      "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab/blob/main/RESULTS.md",
      "https://github.com/kakali-bandyopadhyay/margin-and-financing-lab",
    ]);
    expect(heroLinks[0]).toHaveClass("primary");
  });
});
