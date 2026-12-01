import type { AppData } from "../data/loadData";
import { int, pct1, usdM } from "../data/format";

function UsageBar({ value }: { value: number }) {
  const width = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <span className="usage-cell">
      <span>{pct1(value)}</span>
      <span className="bar" style={{ width: `${width}%` }} aria-hidden="true" />
    </span>
  );
}

export default function OverviewView({
  data,
}: {
  data: Pick<AppData, "run_summary" | "alloc_by_pb" | "margin_by_pb">;
}) {
  const summary = data.run_summary[0];
  const marginByPb = new Map(data.margin_by_pb.map((row) => [row.pb_id, row]));

  return (
    <section aria-labelledby="overview-title">
      <h2 id="overview-title">Overview</h2>
      <div className="metric-grid">
        <article className="metric-card"><h3>Objective</h3><p>{usdM(summary?.objective_usd)}</p></article>
        <article className="metric-card"><h3>Financing cost</h3><p>{usdM(summary?.financing_usd)}</p></article>
        <article className="metric-card"><h3>Margin funding cost</h3><p>{usdM(summary?.margin_funding_usd)}</p></article>
        <article className="metric-card"><h3>Total margin</h3><p>{usdM(summary?.total_margin_usd)}</p></article>
        <article className="metric-card"><h3>Horizon</h3><p>{summary ? `${int(summary.horizon_days)} days` : "—"}</p></article>
        <article className="metric-card"><h3>Status</h3><p>{summary?.status ?? "—"}</p></article>
      </div>

      <div className="table-scroll">
        <table aria-label="Allocation and margin by prime broker">
          <thead>
            <tr>
              <th scope="col">PB</th>
              <th scope="col" className="num">Gross</th>
              <th scope="col" className="num">Long</th>
              <th scope="col" className="num">Short</th>
              <th scope="col" className="num">Net</th>
              <th scope="col" className="num">Capacity</th>
              <th scope="col" className="num">Capacity used</th>
              <th scope="col" className="num">Margin</th>
              <th scope="col" className="num">Counterparty limit</th>
              <th scope="col" className="num">Headroom</th>
              <th scope="col" className="num">Limit used</th>
              <th scope="col" className="num">Share of total margin</th>
            </tr>
          </thead>
          <tbody>
            {data.alloc_by_pb.map((allocation) => {
              const margin = marginByPb.get(allocation.pb_id);
              return (
                <tr key={allocation.pb_id}>
                  <th scope="row">{allocation.pb_id}</th>
                  <td className="num">{usdM(allocation.gross_usd)}</td>
                  <td className="num">{usdM(allocation.long_usd)}</td>
                  <td className="num">{usdM(allocation.short_usd)}</td>
                  <td className="num">{usdM(allocation.net_usd)}</td>
                  <td className="num">{usdM(allocation.capacity_usd)}</td>
                  <td className="num"><UsageBar value={allocation.capacity_used_pct} /></td>
                  <td className="num">{usdM(margin?.margin_usd)}</td>
                  <td className="num">{usdM(margin?.counterparty_limit_usd)}</td>
                  <td className="num">{usdM(margin?.headroom_usd)}</td>
                  <td className="num">{margin ? <UsageBar value={margin.used_pct} /> : "—"}</td>
                  <td className="num">{pct1(margin?.share_total_pct)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="view-note">Synthetic book and broker terms; figures replay the committed seed-42 run.</p>
    </section>
  );
}
