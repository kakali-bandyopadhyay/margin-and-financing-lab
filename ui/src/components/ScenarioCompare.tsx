import { useState } from "react";
import { pct1, usdM } from "../data/format";
import type {
  SensitivityRow,
  StressMarginByPbRow,
  StressSummaryRow,
} from "../data/schemas";

const AFR_LABEL = "Additional funding requirement";
const AFR_CAPTION =
  "Registered formula: Δ margin + capacity, counterparty and borrow slack. Not a cash amount and not a liquidity-coverage gap (counterparty slack is already in total margin; no available-liquidity term) – RESULTS §11.";

type Metric = {
  label: string;
  chosen: number | null;
  base: number | null;
};

type DeltaDisplay = {
  value: string;
  delta: string;
  deltaPct: string;
  direction: string;
};

function signedUsd(value: number): string {
  if (value === 0) return usdM(0);
  return `${value > 0 ? "+" : "−"}${usdM(Math.abs(value))}`;
}

function signedPct(value: number): string {
  if (value === 0) return pct1(0);
  return `${value > 0 ? "+" : "−"}${pct1(Math.abs(value))}`;
}

function describeDelta(chosen: number | null, base: number | null): DeltaDisplay {
  const value = usdM(chosen);
  if (chosen == null || base == null) {
    return { value, delta: "—", deltaPct: "—", direction: "—" };
  }

  const delta = chosen - base;
  const direction = delta > 0 ? "higher" : delta < 0 ? "lower" : "no change";
  const ratio = base === 0 ? null : (delta / Math.abs(base)) * 100;

  return {
    value,
    delta: signedUsd(delta),
    deltaPct: ratio == null || !Number.isFinite(ratio) ? "—" : signedPct(ratio),
    direction,
  };
}

function UsageBar({ value }: { value: number | null | undefined }) {
  if (value == null) return <>—</>;
  const width = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <span className="usage-cell">
      <span>{pct1(value)}</span>
      <span className="bar" style={{ width: `${width}%` }} aria-hidden="true" />
    </span>
  );
}

export default function ScenarioCompare({
  stress,
  sensitivity,
  stressByPb,
}: {
  stress: StressSummaryRow[];
  sensitivity: SensitivityRow[];
  stressByPb: StressMarginByPbRow[];
}) {
  const [selection, setSelection] = useState("stress:ST1a");

  const separator = selection.indexOf(":");
  const kind = selection.slice(0, separator);
  const name = selection.slice(separator + 1);
  const isStress = kind === "stress";

  const stressBase = stress.find((row) => row.scenario === "ST0");
  const sensitivityBase = sensitivity.find((row) => row.scenario === "base");
  const chosenStress = isStress ? stress.find((row) => row.scenario === name) : undefined;
  const chosenSensitivity = !isStress
    ? sensitivity.find((row) => row.scenario === name)
    : undefined;

  const metrics: Metric[] = isStress
    ? [
        {
          label: "Total margin",
          chosen: chosenStress?.total_margin_usd ?? null,
          base: stressBase?.total_margin_usd ?? null,
        },
        {
          label: "Financing cost",
          chosen: chosenStress?.financing_cost_usd ?? null,
          base: stressBase?.financing_cost_usd ?? null,
        },
        {
          label: "Margin funding cost",
          chosen: chosenStress?.margin_funding_cost_usd ?? null,
          base: stressBase?.margin_funding_cost_usd ?? null,
        },
        {
          label: "Total slack",
          chosen: chosenStress?.total_slack_usd ?? null,
          base: stressBase?.total_slack_usd ?? null,
        },
        {
          label: AFR_LABEL,
          chosen: chosenStress?.additional_funding_requirement_usd ?? null,
          base: stressBase?.additional_funding_requirement_usd ?? null,
        },
      ]
    : [
        {
          label: "Total margin",
          chosen: chosenSensitivity?.total_margin_usd ?? null,
          base: sensitivityBase?.total_margin_usd ?? null,
        },
        {
          label: "Financing cost",
          chosen: chosenSensitivity?.financing_usd ?? null,
          base: sensitivityBase?.financing_usd ?? null,
        },
        {
          label: "Margin funding cost",
          chosen: chosenSensitivity?.margin_funding_usd ?? null,
          base: sensitivityBase?.margin_funding_usd ?? null,
        },
        { label: "Total slack", chosen: null, base: null },
        { label: AFR_LABEL, chosen: null, base: null },
      ];

  const stressByPbBase = new Map(
    stressByPb
      .filter((row) => row.scenario === "ST0")
      .map((row) => [row.pb_id, row]),
  );
  const stressByPbChosen = new Map(
    stressByPb
      .filter((row) => row.scenario === chosenStress?.scenario)
      .map((row) => [row.pb_id, row]),
  );
  const pbIds = [...new Set([...stressByPbBase.keys(), ...stressByPbChosen.keys()])];

  return (
    <div>
      <div className="table-controls">
        <label htmlFor="scenario-picker">Scenario</label>
        <select
          id="scenario-picker"
          value={selection}
          onChange={(event) => setSelection(event.target.value)}
        >
          <optgroup label="Stress">
            {stress
              .filter((row) => row.scenario !== "ST0")
              .map((row) => (
                <option key={row.scenario} value={`stress:${row.scenario}`}>
                  {row.scenario}
                </option>
              ))}
          </optgroup>
          <optgroup label="Sensitivity">
            {sensitivity
              .filter((row) => row.scenario !== "base")
              .map((row) => (
                <option key={row.scenario} value={`sens:${row.scenario}`}>
                  {row.scenario}
                </option>
              ))}
          </optgroup>
        </select>
      </div>

      {isStress && chosenStress && stressBase && (
        <p className="view-note scenario-context">
          {"Cost window start: "}
          {chosenStress.scenario}{" "}
          <span className="nowrap">{chosenStress.cost_window_start}</span>
          {" · ST0 "}
          <span className="nowrap">{stressBase.cost_window_start}</span>
          {` · Status: ${chosenStress.status}`}
        </p>
      )}

      {isStress &&
        chosenStress &&
        stressBase &&
        chosenStress.cost_window_start !== stressBase.cost_window_start && (
          <p className="line-amber note-line">
            {`Different 90-day windows: ${chosenStress.scenario} costs from ${chosenStress.cost_window_start}, base from ${stressBase.cost_window_start}. Cost deltas are not like-for-like over the same calendar period (RESULTS §11 timing note).`}
          </p>
        )}

      {isStress && chosenStress?.terminated_pb != null && (
        <p className="line-red note-line">
          {`${chosenStress.terminated_pb} withdrawn – ${chosenStress.notice_days ?? "—"}-day notice; evaluated at its termination date`}
        </p>
      )}

      <div className="table-scroll">
        <table aria-label="Scenario comparison">
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col" className="num">Chosen</th>
              <th scope="col" className="num">Base</th>
              <th scope="col" className="num">Δ</th>
              <th scope="col" className="num">Δ%</th>
              <th scope="col">Direction</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric) => {
              const display = describeDelta(metric.chosen, metric.base);
              return (
                <tr key={metric.label}>
                  <th scope="row">{metric.label}</th>
                  <td className="num">{display.value}</td>
                  <td className="num">{usdM(metric.base)}</td>
                  <td className="num">{display.delta}</td>
                  <td className="num">{display.deltaPct}</td>
                  <td>{display.direction}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="table-caption afr-caption">{AFR_CAPTION}</p>

      {isStress && chosenStress && (
        <>
          <h3 className="compare-subhead">Per-PB margin and utilisation</h3>
          <div className="table-scroll">
            <table aria-label="Per-PB margin and utilisation">
              <thead>
                <tr>
                  <th scope="col">PB</th>
                  <th scope="col" className="num">ST0 margin</th>
                  <th scope="col" className="num">{chosenStress.scenario} margin</th>
                  <th scope="col" className="num">ST0 utilisation</th>
                  <th scope="col" className="num">{chosenStress.scenario} utilisation</th>
                </tr>
              </thead>
              <tbody>
                {pbIds.map((pbId) => {
                  const base = stressByPbBase.get(pbId);
                  const chosen = stressByPbChosen.get(pbId);
                  return (
                    <tr key={pbId}>
                      <th scope="row">{pbId}</th>
                      <td className="num">{usdM(base?.margin_usd)}</td>
                      <td className="num">{usdM(chosen?.margin_usd)}</td>
                      <td className="num"><UsageBar value={base?.utilisation_pct} /></td>
                      <td className="num"><UsageBar value={chosen?.utilisation_pct} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
