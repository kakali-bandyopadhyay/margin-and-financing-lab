import type { AppData } from "../data/loadData";
import { int, pct1, sig4, usdM } from "../data/format";

const contextLines = [
  "Illustrative calibration to public-market proxies – not a matched risk calibration; not validated.",
  "Calibrated rates rescale synthetic Phase 1 levels, so total-margin levels are not compared; see k_t, T, the backtest and PM ranks.",
];
const lowPowerLine = "Low power: with about 175 non-overlapping windows, even zero exceedances gives Kupiec p ≈ 0.06, so a green zone does not show the target is right (RESULTS §12).";

export default function CalibrationView({
  data,
}: {
  data: Pick<AppData, "calib_targets" | "calib_status" | "calib_pm_charges" | "backtest">;
}) {
  const solve = data.calib_status[0];

  return (
    <section aria-labelledby="calibration-title">
      <h2 id="calibration-title">Calibration</h2>
      <p>{contextLines[0]}</p>
      <p>{contextLines[1]}</p>

      <div className="table-scroll">
        <table aria-label="Calibration targets">
          <caption>Calibration targets</caption>
          <thead>
            <tr>
              <th scope="col">Product type</th>
              <th scope="col">Proxy</th>
              <th scope="col" className="num">Horizon h</th>
              <th scope="col" className="num">T</th>
              <th scope="col" className="num">k_t</th>
              <th scope="col">Floor binding</th>
              <th scope="col">Stress window end</th>
            </tr>
          </thead>
          <tbody>
            {data.calib_targets.map((row) => (
              <tr key={row.product_type}>
                <th scope="row">{row.product_type}</th>
                <td>{row.proxy}</td>
                <td className="num">{int(row.h)}</td>
                <td className="num">{sig4(row.T)}</td>
                <td className="num">{sig4(row.k_t)}</td>
                <td>{row.floor_binding ? "Yes" : "No"}</td>
                <td>{row.stress_window_end}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="calibrated-solve-title">
        <h3 id="calibrated-solve-title">Calibrated solve</h3>
        <div className="metric-grid solve-grid">
          <article className="metric-card"><h4>Status</h4><p>{solve?.status ?? "—"}</p></article>
          <article className="metric-card"><h4>Capacity slack</h4><p>{usdM(solve?.slack_capacity_usd)}</p></article>
          <article className="metric-card"><h4>Counterparty slack</h4><p>{usdM(solve?.slack_counterparty_usd)}</p></article>
          <article className="metric-card"><h4>Borrow slack</h4><p>{usdM(solve?.slack_borrow_usd)}</p></article>
          <article className="metric-card"><h4>Total slack</h4><p>{usdM(solve?.total_slack_usd)}</p></article>
        </div>
      </section>

      <section aria-labelledby="calibrated-pm-title">
        <h3 id="calibrated-pm-title">PM charges and ranks</h3>
        <div className="table-scroll">
          <table aria-label="Calibrated PM charges">
            <thead>
              <tr>
                <th scope="col">PM</th>
                <th scope="col" className="num">Calibrated charge (calibrated case)</th>
                <th scope="col" className="num">Rank Phase 1</th>
                <th scope="col" className="num">Rank calibrated</th>
                <th scope="col" className="num">Rank change</th>
              </tr>
            </thead>
            <tbody>
              {data.calib_pm_charges.map((row) => (
                <tr key={row.pm_id}>
                  <th scope="row">{row.pm_id}</th>
                  <td className="num">{usdM(row.charge_calibrated)}</td>
                  <td className="num">{int(row.rank_phase1)}</td>
                  <td className="num">{int(row.rank_calibrated)}</td>
                  <td className="num">{int(row.rank_change)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="backtest-title">
        <h3 id="backtest-title">Backtest</h3>
        <p>{lowPowerLine}</p>
        <div className="table-scroll">
          <table aria-label="Calibration backtest">
            <thead>
              <tr>
                <th scope="col">Product type</th>
                <th scope="col">Side</th>
                <th scope="col">APC</th>
                <th scope="col" className="num">n</th>
                <th scope="col" className="num">Exceedances</th>
                <th scope="col" className="num">Rate</th>
                <th scope="col" className="num">Kupiec p</th>
                <th scope="col">Registered traffic-light zone (1% nominal)</th>
              </tr>
            </thead>
            <tbody>
              {data.backtest.map((row, index) => (
                <tr key={`${row.product_type}-${row.side}-${row.apc}-${index}`}>
                  <th scope="row">{row.product_type}</th>
                  <td>{row.side}</td>
                  <td>{row.apc ? "Yes" : "No"}</td>
                  <td className="num">{int(row.n)}</td>
                  <td className="num">{int(row.exceedances)}</td>
                  <td className="num">{pct1(row.rate * 100)}</td>
                  <td className="num">{sig4(row.kupiec_p)}</td>
                  <td><span className="badge-outline">{row.zone}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
