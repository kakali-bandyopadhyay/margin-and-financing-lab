import { z } from "zod";

const nullableNumber = z.number().nullable();
const nullableString = z.string().nullable();

export const runSummaryRowSchema = z.object({
  status: z.string(),
  objective_usd: z.number(),
  financing_usd: z.number(),
  margin_funding_usd: z.number(),
  total_margin_usd: z.number(),
  horizon_days: z.number(),
  ell_bps: z.number(),
  pass_through_bps: z.number(),
  seed: z.number(),
}).strict();
export const runSummarySchema = z.array(runSummaryRowSchema);
export type RunSummaryRow = z.infer<typeof runSummaryRowSchema>;

export const allocByPbRowSchema = z.object({
  pb_id: z.string(),
  gross_usd: z.number(),
  long_usd: z.number(),
  short_usd: z.number(),
  net_usd: z.number(),
  capacity_usd: z.number(),
  capacity_used_pct: z.number(),
  position_count: z.number(),
}).strict();
export const allocByPbSchema = z.array(allocByPbRowSchema);
export type AllocByPbRow = z.infer<typeof allocByPbRowSchema>;

export const marginByPbRowSchema = z.object({
  pb_id: z.string(),
  margin_usd: z.number(),
  counterparty_limit_usd: z.number(),
  headroom_usd: z.number(),
  used_pct: z.number(),
  share_total_pct: z.number(),
}).strict();
export const marginByPbSchema = z.array(marginByPbRowSchema);
export type MarginByPbRow = z.infer<typeof marginByPbRowSchema>;

export const marginByFamilyRowSchema = z.object({
  pb_id: z.string(),
  product_id: z.string(),
  liquidity_tier: z.string(),
  vol_bucket: z.string(),
  margin_usd: z.number(),
  gross_usd: z.number(),
  net_usd: z.number(),
  offset_ratio: z.number(),
  r: z.number(),
  phi: z.number(),
}).strict();
export const marginByFamilySchema = z.array(marginByFamilyRowSchema);
export type MarginByFamilyRow = z.infer<typeof marginByFamilyRowSchema>;

export const constraintRowSchema = z.object({
  block: z.string(),
  pb_id: z.string(),
  issuer_id: nullableString,
  limit_usd: z.number(),
  used_usd: z.number(),
  slack_usd: z.number(),
  binding: z.boolean(),
  dual_usd_per_usd: nullableNumber,
}).strict();
export const constraintsSchema = z.array(constraintRowSchema);
export type ConstraintRow = z.infer<typeof constraintRowSchema>;

export const calibBindingRowSchema = z.object({
  block: z.string(),
  pb_id: z.string(),
  issuer_id: nullableString,
  limit_phase1_usd: z.number(),
  used_phase1_usd: z.number(),
  slack_phase1_usd: z.number(),
  binding_phase1: z.boolean(),
  dual_phase1_usd_per_usd: nullableNumber,
  limit_calibrated_usd: z.number(),
  used_calibrated_usd: z.number(),
  slack_calibrated_usd: z.number(),
  binding_calibrated: z.boolean(),
  dual_calibrated_usd_per_usd: nullableNumber,
}).strict();
export const constraintsCalibSchema = z.array(calibBindingRowSchema);
export type CalibBindingRow = z.infer<typeof calibBindingRowSchema>;

export const pmChargeRowSchema = z.object({
  pm_id: z.string(),
  usage_usd: z.number(),
  solo_margin_usd: z.number(),
  share: z.number(),
  residual_usd: z.number(),
  attributed_margin_usd: z.number(),
  charge_usd: z.number(),
  sum_attributed_minus_M: nullableNumber,
}).strict();
export const pmChargesSchema = z.array(pmChargeRowSchema);
export type PmChargeRow = z.infer<typeof pmChargeRowSchema>;

export const pmExhibitRowSchema = z.object({
  pm_id: z.string(),
  usage_fixed_usd: z.number(),
  usage_resolve_usd: z.number(),
  delta_objective_usd: z.number(),
  financing_usd: z.number(),
  margin_funding_usd: z.number(),
  all_in_usd: z.number(),
  euler_usd: z.number(),
  euler_low_usd: z.number(),
  euler_high_usd: z.number(),
  attributed_margin_usd: z.number(),
}).strict();
export const pmExhibitsSchema = z.array(pmExhibitRowSchema);
export type PmExhibitRow = z.infer<typeof pmExhibitRowSchema>;

export const sensitivityRowSchema = z.object({
  scenario: z.string(),
  status: z.string(),
  objective_usd: nullableNumber,
  financing_usd: nullableNumber,
  margin_funding_usd: nullableNumber,
  total_margin_usd: nullableNumber,
  total_charge_usd: nullableNumber,
  delta_objective_usd: nullableNumber,
  delta_margin_usd: nullableNumber,
  delta_charge_usd: nullableNumber,
  objective_change_pct: z.number(),
}).strict();
export const sensitivitySchema = z.array(sensitivityRowSchema);
export type SensitivityRow = z.infer<typeof sensitivityRowSchema>;

export const stressSummaryRowSchema = z.object({
  scenario: z.string(),
  cost_window_start: z.string(),
  total_margin_usd: z.number(),
  delta_margin_usd: z.number(),
  financing_cost_usd: nullableNumber,
  delta_financing_cost_usd: nullableNumber,
  margin_funding_cost_usd: nullableNumber,
  delta_margin_funding_cost_usd: nullableNumber,
  status: z.string(),
  slack_capacity_usd: z.number(),
  slack_counterparty_usd: z.number(),
  slack_borrow_usd: z.number(),
  total_slack_usd: z.number(),
  additional_funding_requirement_usd: z.number(),
  terminated_pb: nullableString,
  notice_days: nullableNumber,
  nav_trigger_pct: nullableNumber,
  notional_to_move_usd: nullableNumber,
}).strict();
export const stressSummarySchema = z.array(stressSummaryRowSchema);
export type StressSummaryRow = z.infer<typeof stressSummaryRowSchema>;

export const stressMarginByPbRowSchema = z.object({
  scenario: z.string(),
  pb_id: z.string(),
  margin_usd: z.number(),
  gross_usd: z.number(),
  capacity_usd: z.number(),
  utilisation_pct: z.number(),
}).strict();
export const stressMarginByPbSchema = z.array(stressMarginByPbRowSchema);
export type StressMarginByPbRow = z.infer<typeof stressMarginByPbRowSchema>;

export const calibTargetRowSchema = z.object({
  product_type: z.string(),
  proxy: z.string(),
  h: z.number(),
  n_recent: z.number(),
  ES_recent_long: z.number(),
  ES_recent_short: z.number(),
  ES_recent: z.number(),
  ES_stress: z.number(),
  stress_window_end: z.string(),
  floor_binding: z.boolean(),
  T: z.number(),
  b_t: z.string(),
  R_t: z.number(),
  k_t: z.number(),
}).strict();
export const calibTargetsSchema = z.array(calibTargetRowSchema);
export type CalibTargetRow = z.infer<typeof calibTargetRowSchema>;

export const backtestRowSchema = z.object({
  product_type: z.string(),
  side: z.string(),
  apc: z.boolean(),
  n: z.number(),
  exceedances: z.number(),
  rate: z.number(),
  kupiec_lr: z.number(),
  kupiec_p: z.number(),
  zone: z.string(),
}).strict();
export const backtestSchema = z.array(backtestRowSchema);
export type BacktestRow = z.infer<typeof backtestRowSchema>;

export const calibPmChargeRowSchema = z.object({
  pm_id: z.string(),
  charge_phase1: z.number(),
  charge_calibrated: z.number(),
  delta: z.number(),
  rank_phase1: z.number(),
  rank_calibrated: z.number(),
  rank_change: z.number(),
  attributed_margin_calibrated_usd: z.number(),
}).strict();
export const calibPmChargesSchema = z.array(calibPmChargeRowSchema);
export type CalibPmChargeRow = z.infer<typeof calibPmChargeRowSchema>;

export const calibStatusRowSchema = z.object({
  status: z.string(),
  slack_capacity_usd: z.number(),
  slack_counterparty_usd: z.number(),
  slack_borrow_usd: z.number(),
  total_slack_usd: z.number(),
}).strict();
export const calibStatusSchema = z.array(calibStatusRowSchema);
export type CalibStatusRow = z.infer<typeof calibStatusRowSchema>;

export const runMetaSchema = z.object({
  duckdb_version: z.string(),
  git_head: z.string(),
  python_version: z.string(),
  timestamp_utc: z.string(),
}).strict();
export type RunMeta = z.infer<typeof runMetaSchema>;

export const manifestFileSchema = z.object({
  source: z.string(),
  sha256: z.string(),
  rows: z.number().int().nullable(),
}).strict();
export const manifestSchema = z.object({
  export_git_head: z.string(),
  exported_at_utc: z.string(),
  files: z.record(z.string(), manifestFileSchema),
}).strict();
export type Manifest = z.infer<typeof manifestSchema>;
