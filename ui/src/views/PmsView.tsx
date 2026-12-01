import type { AppData } from "../data/loadData";
import { pct1, usdM } from "../data/format";

export default function PmsView({
  data,
}: {
  data: Pick<AppData, "pm_charges" | "pm_exhibits">;
}) {
  const exhibits = new Map(data.pm_exhibits.map((row) => [row.pm_id, row]));
  const participants = data.pm_charges.filter((row) => row.pm_id !== "TOTAL");
  const total = data.pm_charges.find((row) => row.pm_id === "TOTAL");

  return (
    <section aria-labelledby="pms-title">
      <h2 id="pms-title">PMs</h2>
      <p className="table-caption">
        Illustrative charge from fixed-allocation leave-one-out usage; Euler range shown as a check, not as the charge (RESULTS §§5–6).
      </p>
      <div className="table-scroll">
        <table aria-label="PM attribution">
          <thead>
            <tr>
              <th scope="col">PM</th>
              <th scope="col" className="num">Usage</th>
              <th scope="col" className="num">Attributed margin</th>
              <th scope="col" className="num">Share</th>
              <th scope="col" className="num">Illustrative charge</th>
              <th scope="col" className="num">Euler</th>
              <th scope="col" className="num">Euler range (low – high)</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((row) => {
              const exhibit = exhibits.get(row.pm_id);
              return (
                <tr key={row.pm_id}>
                  <th scope="row">{row.pm_id}</th>
                  <td className="num">{usdM(row.usage_usd)}</td>
                  <td className="num">{usdM(row.attributed_margin_usd)}</td>
                  <td className="num">{pct1(row.share * 100)}</td>
                  <td className="num">{usdM(row.charge_usd)}</td>
                  <td className="num">{usdM(exhibit?.euler_usd)}</td>
                  <td className="num">
                    {exhibit ? `${usdM(exhibit.euler_low_usd)} – ${usdM(exhibit.euler_high_usd)}` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {total && (
            <tfoot>
              <tr>
                <th scope="row">TOTAL</th>
                <td className="num">{usdM(total.usage_usd)}</td>
                <td className="num">{usdM(total.attributed_margin_usd)}</td>
                <td className="num">{pct1(total.share * 100)}</td>
                <td className="num">{usdM(total.charge_usd)}</td>
                <td className="num">—</td>
                <td className="num">—</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
