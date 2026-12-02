import { describe, expect, it } from "vitest";
import { int, pct1, sig4, usdM } from "../format";

describe("format helpers", () => {
  it("shows an em dash for nullable values", () => {
    expect(usdM(null)).toBe("—");
    expect(sig4(undefined)).toBe("—");
    expect(pct1(null)).toBe("—");
    expect(int(undefined)).toBe("—");
  });

  it("does not show negative zero in million-dollar values", () => {
    expect(usdM(-2.98e-8)).toBe("$0.0m");
  });

  it("places a true minus before the currency for negative million-dollar values", () => {
    expect(usdM(-104_300_000)).toBe("−$104.3m");
    expect(usdM(0)).toBe("$0.0m");
    expect(usdM(null)).toBe("—");
  });

  it("formats four significant figures", () => {
    expect(sig4(0.00036505775)).toBe("0.0003651");
  });
});
