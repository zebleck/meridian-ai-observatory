export type WorkspaceTab =
  | 'observatory'
  | 'mechanisms'
  | 'disagreement'
  | 'interventions'
  | 'history';

export type ModelId =
  | 'm1_scaling_loop'
  | 'm2_consensus_hybrid'
  | 'm3_physical_bottleneck'
  | 'm4_paradigm_shift';

export type ObservableKey =
  | 'rEff'
  | 'capabilityIndex'
  | 'algEfficiencyOOM'
  | 'autonomyHorizonHours'
  | 'aiRdMultiplier'
  | 'controlMargin'
  | 'scientificUplift'
  | 'laborAutomationPct'
  | 'dualUseRisk'
  | 'powerDemandGW';

export type CausalNodeId =
  | 'compute_hardware'
  | 'synthetic_data'
  | 'ai_capability'
  | 'rd_automation'
  | 'verification_bottleneck'
  | 'alg_efficiency'
  | 'rsi_gain'
  | 'oversight_capacity'
  | 'control_margin'
  | 'scientific_uplift'
  | 'dual_use_risk';

export type FeedbackLoopId =
  | 'R1_rsi_software'
  | 'R2_capex_revenue'
  | 'R3_synthetic_rl'
  | 'B1_idea_depletion'
  | 'B2_serial_verification'
  | 'B3_oversight_governance';

export type EvidenceTier = 'I' | 'II' | 'III' | 'IV';

export interface ModelStructuralParams {
  /** Base fraction of ML R&D automatable by software agents (0.45 - 0.92) */
  alphaBase: number;
  /** Endogenous expansion of automatable fraction as capability grows */
  alphaEndogenousGain: number;
  /** Idea depletion / diminishing returns exponent beta (0.12 - 0.78) */
  ideaDiminishingBeta: number;
  /** Serial physical experiment & silent-error verification friction (0.04 - 0.36) */
  verificationFriction: number;
  /** Compute-to-capability elasticity */
  computeElasticity: number;
  /** Synthetic RL / test-time scaling contribution strength */
  syntheticRlStrength: number;
  /** Discontinuous paradigm-jump amplitude (mostly M4) */
  paradigmJumpAmplitude: number;
  /** Intrinsic structural uncertainty dispersion multiplier */
  uncertaintyScale: number;
}

export interface ModelSpec {
  id: ModelId;
  code: string;
  name: string;
  techName: string;
  shortName: string;
  color: string;
  softColor: string;
  school: string;
  techSchool: string;
  priorWeight: number;
  thesis: string;
  coreMechanism: string;
  keyVulnerability: string;
  params: ModelStructuralParams;
}

export interface EvidenceParamNudge {
  alphaBase?: number;
  alphaEndogenousGain?: number;
  ideaDiminishingBeta?: number;
  verificationFriction?: number;
  syntheticRlStrength?: number;
  oversightSpeedBonus?: number;
  dualUseOffset?: number;
}

export interface EvidenceItem {
  id: string;
  code: string;
  title: string;
  source: string;
  quarter: number; // e.g., 2024.75 = Q4 2024
  dateLabel: string;
  tier: EvidenceTier;
  tierLabel: string;
  nodes: CausalNodeId[];
  direction: 'up' | 'down' | 'mixed';
  directionSummary: string;
  isCrux: boolean;
  /** Log-likelihood update to each model family when evidence weight = 1 */
  logLikelihoodByModel: Record<ModelId, number>;
  /** Direct Bayesian parameter shift when evidence weight = 1 */
  paramNudge: EvidenceParamNudge;
  summary: string;
  keyFinding: string;
  caveat: string;
  /** Epistemic uncertainty reduction contributed by this empirical record */
  uncertaintyReduction: number;
}

export type InterventionCategory =
  | 'Governance'
  | 'Technical Safety'
  | 'Compute'
  | 'Diffusion';

export interface InterventionDef {
  id: string;
  name: string;
  shortName: string;
  category: InterventionCategory;
  description: string;
  mechanismTarget: string;
  tradeoffNote: string;
  defaultOnsetYear: number;
  defaultLeakage: number; // 0..0.45 fraction of global labs bypassing/leaking
  maxIntensityLabel: string;
}

export interface InterventionState {
  id: string;
  enabled: boolean;
  intensity: number; // 0..100
  onsetYear: number; // 2027..2031
  leakage: number; // 0..45 (%)
}

export interface MechanismOverrides {
  /** Additive deltas relative to evidence-calibrated baseline */
  alphaDelta: number; // -0.20 .. +0.20
  ideaBetaDelta: number; // -0.25 .. +0.25
  verificationFrictionDelta: number; // -0.15 .. +0.20
  computeGrowthMultiplier: number; // 0.5 .. 1.5
  syntheticRlMultiplier: number; // 0.4 .. 1.8
  alignmentAllocationPct: number; // 5 .. 45 (baseline 12%)
}

export interface SimulationPoint {
  year: number;
  rEff: number;
  capabilityIndex: number;
  algEfficiencyOOM: number;
  effectiveComputeOOM: number;
  autonomyHorizonHours: number;
  aiRdMultiplier: number;
  capDoublingMonths: number;
  verifyCycleMonths: number;
  controlMargin: number;
  scientificUplift: number;
  laborAutomationPct: number;
  dualUseRisk: number;
  powerDemandGW: number;
}

export interface QuantilePoint {
  year: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  isHistorical: boolean;
}

export interface ModelRunResult {
  modelId: ModelId;
  weight: number;
  medianTrajectory: SimulationPoint[];
  quantiles: Record<ObservableKey, QuantilePoint[]>;
  probRsiBy2030: number;
  probRsiBy2035: number;
  medianRsiCrossingYear: number | null; // null if not crossed by 2036
  rEff2026Q4: number;
  rEff2030: number;
  controlMargin2029: number;
  scientificUplift2032: number;
  dualUseRisk2030: number;
}

export interface EnsembleResult {
  epistemicQuarter: number;
  modelWeights: Record<ModelId, number>;
  modelRuns: Record<ModelId, ModelRunResult>;
  ensembleQuantiles: Record<ObservableKey, QuantilePoint[]>;
  ensembleMedian: SimulationPoint[];
  currentREff: { p10: number; p50: number; p90: number };
  probRsiBy2030: { p10: number; p50: number; p90: number };
  probRsiBy2035: number;
  medianRsiCrossingYear: number | null;
  currentCapDoublingMonths: number;
  capDoublingMonths2029: number;
  verifyCycleMonths2029: number;
  controlMargin2029: number;
  scientificUplift2032: number;
  laborAutomation2030: number;
  dualUseRisk2030: number;
  disagreementIndex: number; // 0..100 normalized cross-model spread
  activeEvidenceCount: number;
}

export interface ObservableMeta {
  key: ObservableKey;
  label: string;
  techLabel: string;
  shortLabel: string;
  unit: string;
  techUnit: string;
  description: string;
  domain: [number, number];
  threshold?: { value: number; label: string; techLabel: string; color: string };
  format: (v: number) => string;
  higherIsRiskier?: boolean;
  linkedNode: CausalNodeId;
}

export interface DecisiveCrux {
  id: string;
  title: string;
  question: string;
  parameterName: string;
  varianceSharePct: number;
  resolvingExperiment: string;
  timeframe: string;
  ifTrueShift: string;
  ifFalseShift: string;
  linkedEvidenceIds: string[];
  linkedNode: CausalNodeId;
  favoredByTrue: ModelId;
  favoredByFalse: ModelId;
}

export interface HistoricalSnapshot {
  quarter: number;
  label: string;
  headlineEvent: string;
  evidenceId?: string;
}

export interface CalibrationAuditRow {
  id: string;
  forecastDate: string;
  targetDate: string;
  metric: string;
  predictedP50: string;
  predictedCI90: string;
  realized: string;
  status: 'calibrated' | 'underestimated' | 'overestimated';
  brierOrError: string;
  postMortem: string;
  linkedEvidenceId: string;
}
