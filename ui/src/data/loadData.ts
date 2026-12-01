import type { ZodType } from "zod";
import {
  allocByPbSchema,
  backtestSchema,
  calibPmChargesSchema,
  calibStatusSchema,
  calibTargetsSchema,
  constraintsCalibSchema,
  constraintsSchema,
  manifestSchema,
  marginByFamilySchema,
  marginByPbSchema,
  pmChargesSchema,
  pmExhibitsSchema,
  runMetaSchema,
  runSummarySchema,
  sensitivitySchema,
  stressMarginByPbSchema,
  stressSummarySchema,
  type AllocByPbRow,
  type BacktestRow,
  type CalibBindingRow,
  type CalibPmChargeRow,
  type CalibStatusRow,
  type CalibTargetRow,
  type ConstraintRow,
  type Manifest,
  type MarginByFamilyRow,
  type MarginByPbRow,
  type PmChargeRow,
  type PmExhibitRow,
  type RunMeta,
  type RunSummaryRow,
  type SensitivityRow,
  type StressMarginByPbRow,
  type StressSummaryRow,
} from "./schemas";

export class DataLoadError extends Error {
  constructor(
    public readonly file: string,
    public readonly path: string,
    message: string,
  ) {
    super(message);
    this.name = "DataLoadError";
  }
}

export interface AppData {
  run_summary: RunSummaryRow[];
  alloc_by_pb: AllocByPbRow[];
  margin_by_pb: MarginByPbRow[];
  margin_by_family: MarginByFamilyRow[];
  constraints: ConstraintRow[];
  constraints_calib: CalibBindingRow[];
  pm_charges: PmChargeRow[];
  pm_exhibits: PmExhibitRow[];
  sensitivity: SensitivityRow[];
  stress_summary: StressSummaryRow[];
  stress_margin_by_pb: StressMarginByPbRow[];
  calib_targets: CalibTargetRow[];
  backtest: BacktestRow[];
  calib_pm_charges: CalibPmChargeRow[];
  calib_status: CalibStatusRow[];
  run_meta: RunMeta;
  manifest: Manifest;
}

const schemas = {
  run_summary: runSummarySchema,
  alloc_by_pb: allocByPbSchema,
  margin_by_pb: marginByPbSchema,
  margin_by_family: marginByFamilySchema,
  constraints: constraintsSchema,
  constraints_calib: constraintsCalibSchema,
  pm_charges: pmChargesSchema,
  pm_exhibits: pmExhibitsSchema,
  sensitivity: sensitivitySchema,
  stress_summary: stressSummarySchema,
  stress_margin_by_pb: stressMarginByPbSchema,
  calib_targets: calibTargetsSchema,
  backtest: backtestSchema,
  calib_pm_charges: calibPmChargesSchema,
  calib_status: calibStatusSchema,
  run_meta: runMetaSchema,
  manifest: manifestSchema,
} satisfies Record<keyof AppData | "manifest", ZodType>;

function formatIssuePath(file: string, path: PropertyKey[]): string {
  return path.reduce<string>((current, part) => {
    if (typeof part === "number") return `${current}[${part}]`;
    return `${current}.${String(part)}`;
  }, file);
}

async function fetchFile<K extends keyof AppData>(file: K): Promise<AppData[K]> {
  const schema = schemas[file] as unknown as ZodType<AppData[K]>;
  let payload: unknown;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}data/${file}.json`);
    if (!response.ok) {
      throw new DataLoadError(file, "", `request failed with HTTP ${response.status}`);
    }
    try {
      payload = await response.json();
    } catch (error) {
      throw new DataLoadError(
        file,
        "",
        `invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  } catch (error) {
    if (error instanceof DataLoadError) throw error;
    throw new DataLoadError(
      file,
      "",
      `request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new DataLoadError(
      file,
      firstIssue ? formatIssuePath(file, firstIssue.path) : file,
      firstIssue?.message ?? "Invalid data",
    );
  }
  return parsed.data;
}

export async function loadData(): Promise<AppData> {
  const names = Object.keys(schemas) as (keyof typeof schemas)[];
  const entries = await Promise.all(names.map(async (file) => [file, await fetchFile(file)] as const));
  return Object.fromEntries(entries) as unknown as AppData;
}
