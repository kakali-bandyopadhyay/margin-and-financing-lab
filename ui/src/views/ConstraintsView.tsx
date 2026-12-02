import ConstraintTable from "../components/ConstraintTable";
import type { AppData } from "../data/loadData";

export default function ConstraintsView({
  data,
}: {
  data: Pick<AppData, "constraints" | "constraints_calib">;
}) {
  return (
    <section aria-labelledby="constraints-title">
      <h2 id="constraints-title">Constraints</h2>
      <ConstraintTable rows={data.constraints} calibRows={data.constraints_calib} />
    </section>
  );
}
