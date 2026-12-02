import { useMemo, useState } from "react";
import { sig4, usdM } from "../data/format";
import type { CalibBindingRow, ConstraintRow } from "../data/schemas";

type SortDirection = "asc" | "desc";

const DUAL_HEADER = "Dual (cost saved per +$1 of limit, local)";

function rowKey(row: Pick<ConstraintRow, "block" | "pb_id" | "issuer_id">): string {
  return `${row.block}|${row.pb_id}|${row.issuer_id ?? ""}`;
}

function compareDuals(
  a: number | null,
  b: number | null,
  direction: SortDirection,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return direction === "desc" ? b - a : a - b;
}

export default function ConstraintTable({
  rows,
  calibRows,
}: {
  rows: ConstraintRow[];
  calibRows: CalibBindingRow[] | null;
}) {
  const [blockFilter, setBlockFilter] = useState("all");
  const [bindingOnly, setBindingOnly] = useState(true);
  const [showCalibrated, setShowCalibrated] = useState(false);
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const blockOptions = [...new Set(rows.map((row) => row.block))];

  const calibratedByKey = useMemo(() => {
    const byKey = new Map<string, CalibBindingRow>();
    for (const row of calibRows ?? []) byKey.set(rowKey(row), row);
    return byKey;
  }, [calibRows]);

  const displayedRows = useMemo(() => {
    let filtered = rows;
    if (blockFilter !== "all") {
      filtered = filtered.filter((row) => row.block === blockFilter);
    }
    if (bindingOnly) {
      filtered = filtered.filter((row) => row.binding === true);
    }
    return [...filtered].sort((a, b) =>
      compareDuals(a.dual_usd_per_usd, b.dual_usd_per_usd, sortDirection),
    );
  }, [rows, blockFilter, bindingOnly, sortDirection]);

  const calibratedVisible = calibRows !== null && showCalibrated;

  return (
    <>
      <div className="table-controls">
        <label htmlFor="constraint-block">Block</label>
        <select
          id="constraint-block"
          value={blockFilter}
          onChange={(event) => setBlockFilter(event.target.value)}
        >
          <option value="all">All</option>
          {blockOptions.map((block) => (
            <option key={block} value={block}>
              {block}
            </option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={bindingOnly}
            onChange={(event) => setBindingOnly(event.target.checked)}
          />
          Binding only
        </label>
        {calibRows !== null && (
          <label>
            <input
              type="checkbox"
              checked={showCalibrated}
              onChange={(event) => setShowCalibrated(event.target.checked)}
            />
            Show calibrated
          </label>
        )}
      </div>

      <p className="table-caption">
        Dual = local reduction in the 90-day cost objective if this limit were relaxed by $1, at
        the optimum (shown ≥ 0). Diagnostic sensitivity only: when the solution is degenerate,
        duals may not be unique (MODEL_DOC).
      </p>

      <div className="table-scroll">
        <table aria-label="Constraints">
          <thead>
            <tr>
              <th scope="col">Block</th>
              <th scope="col">PB</th>
              <th scope="col">Issuer</th>
              <th scope="col" className="num">Limit</th>
              <th scope="col" className="num">Used</th>
              <th scope="col" className="num">Slack</th>
              <th
                scope="col"
                className="num"
                aria-sort={sortDirection === "desc" ? "descending" : "ascending"}
              >
                <button
                  type="button"
                  className="sort-button"
                  onClick={() =>
                    setSortDirection((current) => (current === "desc" ? "asc" : "desc"))
                  }
                >
                  {DUAL_HEADER}
                </button>
              </th>
              {calibratedVisible && (
                <>
                  <th scope="col">Calibrated binding</th>
                  <th scope="col" className="num">Calibrated dual</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {displayedRows.map((row) => {
              const key = rowKey(row);
              const calibrated = calibratedByKey.get(key);
              return (
                <tr key={key} className={row.binding ? "line-amber" : undefined}>
                  <th scope="row">{row.block}</th>
                  <td>{row.pb_id}</td>
                  <td>{row.issuer_id ?? "—"}</td>
                  <td className="num">{usdM(row.limit_usd)}</td>
                  <td className="num">{usdM(row.used_usd)}</td>
                  <td className="num">{usdM(row.slack_usd)}</td>
                  <td className="num">{sig4(row.dual_usd_per_usd)}</td>
                  {calibratedVisible && (
                    <>
                      <td>{calibrated ? (calibrated.binding_calibrated ? "Yes" : "No") : "—"}</td>
                      <td className="num">
                        {calibrated ? sig4(calibrated.dual_calibrated_usd_per_usd) : "—"}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
