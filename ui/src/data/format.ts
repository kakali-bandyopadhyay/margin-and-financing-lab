type NullableNumber = number | null | undefined;

export function usdM(value: NullableNumber): string {
  if (value == null) return "—";
  const valueInMillions = Number((value / 1_000_000).toFixed(1));
  const rounded = valueInMillions === 0 ? 0 : valueInMillions;
  const sign = rounded < 0 ? "−" : "";
  return `${sign}$${Math.abs(rounded).toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}m`;
}

export function sig4(value: NullableNumber): string {
  if (value == null) return "—";
  return Number(value.toPrecision(4)).toString();
}

export function pct1(value: NullableNumber): string {
  if (value == null) return "—";
  return `${value.toFixed(1)}%`;
}

export function int(value: NullableNumber): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
