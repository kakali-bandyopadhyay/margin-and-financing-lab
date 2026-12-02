import ScenarioCompare from "../components/ScenarioCompare";
import type { AppData } from "../data/loadData";

export default function ScenariosView({
  data,
}: {
  data: Pick<AppData, "stress_summary" | "sensitivity" | "stress_margin_by_pb">;
}) {
  return (
    <section aria-labelledby="scenarios-title">
      <h2 id="scenarios-title">Scenarios</h2>
      <ScenarioCompare
        stress={data.stress_summary}
        sensitivity={data.sensitivity}
        stressByPb={data.stress_margin_by_pb}
      />
    </section>
  );
}
