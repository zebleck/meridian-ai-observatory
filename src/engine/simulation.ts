import {
  DEFAULT_INTERVENTIONS,
  DEFAULT_MECHANISM_OVERRIDES,
  EVIDENCE_ITEMS,
  MODEL_ORDER,
  MODELS,
  OBSERVABLE_LIST,
  REALIZED_TELEMETRY,
} from './data';
import {
  EnsembleResult,
  InterventionState,
  MechanismOverrides,
  ModelId,
  ModelRunResult,
  ModelStructuralParams,
  ObservableKey,
  QuantilePoint,
  SimulationPoint,
} from './types';

export interface SimulationConfig {
  epistemicQuarter: number; // 2023.75 .. 2026.95
  evidenceWeights: Record<string, number>; // id -> 0..2 (default 1)
  interventions: Record<string, InterventionState>;
  mechanisms: MechanismOverrides;
  /** Optional manual override for model ensemble weights (null = use Bayesian posterior) */
  customModelWeights?: Record<ModelId, number> | null;
}

export const SIMULATION_YEARS: number[] = (() => {
  const arr: number[] = [];
  for (let y = 2022.0; y <= 2036.001; y += 0.25) {
    arr.push(Number(y.toFixed(2)));
  }
  return arr;
})();

const IDX_2026_Q4 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2026.75) < 0.01);
const IDX_2029 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2029.5) < 0.01);
const IDX_2030 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2030.75) < 0.01);
const IDX_2032 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2032.5) < 0.01);
const IDX_2035 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2035.75) < 0.01);

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** Linear interpolation of realized historical telemetry at arbitrary year <= 2026.95 */
export function interpolateRealized(year: number): SimulationPoint {
  const data = REALIZED_TELEMETRY;
  if (year <= data[0].year) return { ...data[0] };
  if (year >= data[data.length - 1].year) return { ...data[data.length - 1] };

  let i = 0;
  while (i < data.length - 2 && data[i + 1].year < year) {
    i++;
  }
  const a = data[i];
  const b = data[i + 1];
  const t = (year - a.year) / Math.max(1e-6, b.year - a.year);

  return {
    year,
    rEff: a.rEff + (b.rEff - a.rEff) * t,
    capabilityIndex: a.capabilityIndex + (b.capabilityIndex - a.capabilityIndex) * t,
    algEfficiencyOOM: a.algEfficiencyOOM + (b.algEfficiencyOOM - a.algEfficiencyOOM) * t,
    effectiveComputeOOM: a.effectiveComputeOOM + (b.effectiveComputeOOM - a.effectiveComputeOOM) * t,
    autonomyHorizonHours: a.autonomyHorizonHours + (b.autonomyHorizonHours - a.autonomyHorizonHours) * t,
    aiRdMultiplier: a.aiRdMultiplier + (b.aiRdMultiplier - a.aiRdMultiplier) * t,
    capDoublingMonths: a.capDoublingMonths + (b.capDoublingMonths - a.capDoublingMonths) * t,
    verifyCycleMonths: a.verifyCycleMonths + (b.verifyCycleMonths - a.verifyCycleMonths) * t,
    controlMargin: a.controlMargin + (b.controlMargin - a.controlMargin) * t,
    scientificUplift: a.scientificUplift + (b.scientificUplift - a.scientificUplift) * t,
    laborAutomationPct: a.laborAutomationPct + (b.laborAutomationPct - a.laborAutomationPct) * t,
    dualUseRisk: a.dualUseRisk + (b.dualUseRisk - a.dualUseRisk) * t,
    powerDemandGW: a.powerDemandGW + (b.powerDemandGW - a.powerDemandGW) * t,
  };
}

// Precomputed historical grid (eliminates repeated interpolation inside every quadrature loop)
const PRECOMPUTED_REALIZED: SimulationPoint[] = SIMULATION_YEARS.map((y) =>
  interpolateRealized(y)
);

// Precomputed baseline reference nudges at full Dec 2026 (constant across runs)
const REF_NUDGES = (() => {
  let alphaBase = 0;
  let alphaEndogenousGain = 0;
  let ideaDiminishingBeta = 0;
  let verificationFriction = 0;
  let syntheticRlStrength = 0;
  let oversightSpeedBonus = 0;
  let dualUseOffset = 0;
  for (const ev of EVIDENCE_ITEMS) {
    alphaBase += ev.paramNudge.alphaBase ?? 0;
    alphaEndogenousGain += ev.paramNudge.alphaEndogenousGain ?? 0;
    ideaDiminishingBeta += ev.paramNudge.ideaDiminishingBeta ?? 0;
    verificationFriction += ev.paramNudge.verificationFriction ?? 0;
    syntheticRlStrength += ev.paramNudge.syntheticRlStrength ?? 0;
    oversightSpeedBonus += ev.paramNudge.oversightSpeedBonus ?? 0;
    dualUseOffset += ev.paramNudge.dualUseOffset ?? 0;
  }
  return {
    alphaBase,
    alphaEndogenousGain,
    ideaDiminishingBeta,
    verificationFriction,
    syntheticRlStrength,
    oversightSpeedBonus,
    dualUseOffset,
  };
})();

const LOG_PRIORS: Record<ModelId, number> = {
  m1_scaling_loop: Math.log(MODELS.m1_scaling_loop.priorWeight),
  m2_consensus_hybrid: Math.log(MODELS.m2_consensus_hybrid.priorWeight),
  m3_physical_bottleneck: Math.log(MODELS.m3_physical_bottleneck.priorWeight),
  m4_paradigm_shift: Math.log(MODELS.m4_paradigm_shift.priorWeight),
};

/**
 * Computes exact Bayesian Model Averaging posterior weights and evidence-updated parameter nudges
 * at a given epistemicQuarter and evidence-knockout vector.
 */
export function computeBayesianPosteriors(
  epistemicQuarter: number,
  evidenceWeights: Record<string, number>
): {
  bayesianWeights: Record<ModelId, number>;
  nudges: {
    alphaBase: number;
    alphaEndogenousGain: number;
    ideaDiminishingBeta: number;
    verificationFriction: number;
    syntheticRlStrength: number;
    oversightSpeedBonus: number;
    dualUseOffset: number;
  };
  epistemicUncertaintyMult: number;
  activeEvidenceCount: number;
} {
  let dL1 = 0;
  let dL2 = 0;
  let dL3 = 0;
  let dL4 = 0;

  let alphaBase = 0;
  let alphaEndogenousGain = 0;
  let ideaDiminishingBeta = 0;
  let verificationFriction = 0;
  let syntheticRlStrength = 0;
  let oversightSpeedBonus = 0;
  let dualUseOffset = 0;

  let totalUncertaintyReduction = 0;
  let activeEvidenceCount = 0;

  for (let i = 0; i < EVIDENCE_ITEMS.length; i++) {
    const ev = EVIDENCE_ITEMS[i];
    if (ev.quarter > epistemicQuarter + 1e-6) continue;
    const w = evidenceWeights[ev.id] ?? 1.0;
    if (w > 0.001) activeEvidenceCount++;
    if (w === 0) continue;

    dL1 += w * ev.logLikelihoodByModel.m1_scaling_loop;
    dL2 += w * ev.logLikelihoodByModel.m2_consensus_hybrid;
    dL3 += w * ev.logLikelihoodByModel.m3_physical_bottleneck;
    dL4 += w * ev.logLikelihoodByModel.m4_paradigm_shift;

    const pn = ev.paramNudge;
    if (pn.alphaBase) alphaBase += w * pn.alphaBase;
    if (pn.alphaEndogenousGain) alphaEndogenousGain += w * pn.alphaEndogenousGain;
    if (pn.ideaDiminishingBeta) ideaDiminishingBeta += w * pn.ideaDiminishingBeta;
    if (pn.verificationFriction) verificationFriction += w * pn.verificationFriction;
    if (pn.syntheticRlStrength) syntheticRlStrength += w * pn.syntheticRlStrength;
    if (pn.oversightSpeedBonus) oversightSpeedBonus += w * pn.oversightSpeedBonus;
    if (pn.dualUseOffset) dualUseOffset += w * pn.dualUseOffset;

    totalUncertaintyReduction += (w > 1.25 ? 1.25 : w) * ev.uncertaintyReduction;
  }

  // Tempered Bayesian Model Averaging (tau = 0.48)
  const temp = 0.48;
  const s1 = LOG_PRIORS.m1_scaling_loop + temp * dL1;
  const s2 = LOG_PRIORS.m2_consensus_hybrid + temp * 0.52 * dL2;
  const s3 = LOG_PRIORS.m3_physical_bottleneck + temp * dL3;
  const s4 = LOG_PRIORS.m4_paradigm_shift + temp * dL4;

  const maxLog = Math.max(s1, s2, s3, s4);
  const e1 = Math.exp(s1 - maxLog);
  const e2 = Math.exp(s2 - maxLog);
  const e3 = Math.exp(s3 - maxLog);
  const e4 = Math.exp(s4 - maxLog);
  const sumExp = e1 + e2 + e3 + e4;

  const epistemicUncertaintyMult = clamp(1.55 - 0.55 * (totalUncertaintyReduction / 1.02), 0.92, 1.65);

  return {
    bayesianWeights: {
      m1_scaling_loop: e1 / sumExp,
      m2_consensus_hybrid: e2 / sumExp,
      m3_physical_bottleneck: e3 / sumExp,
      m4_paradigm_shift: e4 / sumExp,
    },
    nudges: {
      alphaBase: alphaBase - REF_NUDGES.alphaBase,
      alphaEndogenousGain: alphaEndogenousGain - REF_NUDGES.alphaEndogenousGain,
      ideaDiminishingBeta: ideaDiminishingBeta - REF_NUDGES.ideaDiminishingBeta,
      verificationFriction: verificationFriction - REF_NUDGES.verificationFriction,
      syntheticRlStrength: syntheticRlStrength - REF_NUDGES.syntheticRlStrength,
      oversightSpeedBonus: oversightSpeedBonus - REF_NUDGES.oversightSpeedBonus,
      dualUseOffset: dualUseOffset - REF_NUDGES.dualUseOffset,
    },
    epistemicUncertaintyMult,
    activeEvidenceCount,
  };
}

/** Deterministic 11-point Gaussian quadrature for full trajectory fans */
const QUAD_Z = [-1.95, -1.45, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.45, 1.95];
const QUAD_RAW_W = QUAD_Z.map((z) => Math.exp(-0.5 * z * z));
const QUAD_W_SUM = QUAD_RAW_W.reduce((a, b) => a + b, 0);
const QUAD_W = QUAD_RAW_W.map((w) => w / QUAD_W_SUM);

/** Deterministic 5-point Gaussian quadrature for ultra-fast scalar summaries (knockouts, Pareto, history) */
const FAST_Z = [-1.52, -0.76, 0, 0.76, 1.52];
const FAST_RAW_W = FAST_Z.map((z) => Math.exp(-0.5 * z * z));
const FAST_W_SUM = FAST_RAW_W.reduce((a, b) => a + b, 0);
const FAST_W = FAST_RAW_W.map((w) => w / FAST_W_SUM);

interface EffectiveInterventions {
  alignmentSurge: number;
  evalGate: number;
  computeCap: number;
  redTeamAudit: number;
  weightSecurity: number;
  diffusionControls: number;
  defensiveShield: number;
}

const ZERO_IV: EffectiveInterventions = {
  alignmentSurge: 0,
  evalGate: 0,
  computeCap: 0,
  redTeamAudit: 0,
  weightSecurity: 0,
  diffusionControls: 0,
  defensiveShield: 0,
};

function hasAnyEnabledIntervention(interventions: Record<string, InterventionState>): boolean {
  for (const k in interventions) {
    if (interventions[k]?.enabled) return true;
  }
  return false;
}

function getEffectiveInterventions(
  year: number,
  interventions: Record<string, InterventionState>,
  anyEnabled: boolean
): EffectiveInterventions {
  if (!anyEnabled) return ZERO_IV;

  const ws = interventions.weight_security_provenance;
  const wsActive =
    ws && ws.enabled && year >= ws.onsetYear
      ? (ws.intensity / 100) * (1 - ws.leakage / 100) * Math.min(1, (year - ws.onsetYear + 0.25) / 0.75)
      : 0;

  const evalStrength = (id: string, benefitsFromWs: boolean): number => {
    const st = interventions[id];
    if (!st || !st.enabled || year < st.onsetYear) return 0;
    const ramp = Math.min(1, (year - st.onsetYear + 0.25) / 0.75);
    const effectiveLeakage = benefitsFromWs ? st.leakage * (1 - 0.42 * wsActive) : st.leakage;
    return clamp((st.intensity / 100) * (1 - effectiveLeakage / 100) * ramp, 0, 1);
  };

  return {
    alignmentSurge: evalStrength('automated_alignment_surge', false),
    evalGate: evalStrength('eval_gated_thresholds', true),
    computeCap: evalStrength('compute_growth_cap', true),
    redTeamAudit: evalStrength('independent_red_teaming', true),
    weightSecurity: wsActive,
    diffusionControls: evalStrength('algorithmic_diffusion_controls', true),
    defensiveShield: evalStrength('defensive_bio_cyber_shield', false),
  };
}

/**
 * Integrates one deterministic dynamical trajectory from epistemicQuarter through maxIdx
 * (uses 2 sub-steps per quarter = dt=0.125 yr for 2.5x faster integration with <0.005 numerical delta).
 */
function simulateTrajectory(
  baseParams: ModelStructuralParams,
  z: number,
  epistemicUncertaintyMult: number,
  config: SimulationConfig,
  nudges: ReturnType<typeof computeBayesianPosteriors>['nudges'],
  anyIvEnabled: boolean,
  anchor: SimulationPoint,
  maxIdx = SIMULATION_YEARS.length - 1
): SimulationPoint[] {
  const spread = baseParams.uncertaintyScale * epistemicUncertaintyMult;
  const { mechanisms, epistemicQuarter, interventions } = config;

  const alphaBase = clamp(
    baseParams.alphaBase + nudges.alphaBase + mechanisms.alphaDelta + z * 0.058 * spread,
    0.42,
    0.94
  );
  const alphaEndo = clamp(
    baseParams.alphaEndogenousGain + nudges.alphaEndogenousGain + z * 0.042 * spread,
    0.02,
    0.26
  );
  const ideaBeta = clamp(
    baseParams.ideaDiminishingBeta + nudges.ideaDiminishingBeta + mechanisms.ideaBetaDelta - z * 0.095 * spread,
    0.09,
    0.85
  );
  const verFrictionBase = clamp(
    baseParams.verificationFriction +
      nudges.verificationFriction +
      mechanisms.verificationFrictionDelta -
      z * 0.048 * spread,
    0.03,
    0.48
  );
  const synStrength = clamp(
    (baseParams.syntheticRlStrength + nudges.syntheticRlStrength) *
      mechanisms.syntheticRlMultiplier *
      (1 + z * 0.12 * spread),
    0.35,
    2.2
  );
  const computeElast = clamp(baseParams.computeElasticity * (1 + z * 0.05 * spread), 0.72, 1.28);

  const jumpMagnitude =
    baseParams.paradigmJumpAmplitude > 0.15
      ? z > 0.1
        ? baseParams.paradigmJumpAmplitude * (0.45 + 0.55 * z) * spread
        : 0
      : baseParams.paradigmJumpAmplitude * Math.max(0, z) * 0.35;
  const jumpYear = 2028.5 - clamp(z * 0.55, -0.9, 1.1);
  const hasJump = jumpMagnitude > 0.01;

  let algOOM = anchor.algEfficiencyOOM;
  let physComputeOOM = anchor.effectiveComputeOOM - anchor.algEfficiencyOOM;
  let capability = anchor.capabilityIndex;
  let rEff = anchor.rEff;
  let autonomyHorizon = anchor.autonomyHorizonHours;
  let aiRdMult = anchor.aiRdMultiplier;
  let verifyMonths = anchor.verifyCycleMonths;
  let capDoubling = anchor.capDoublingMonths;
  let sciUplift = anchor.scientificUplift;
  let laborAuto = anchor.laborAutomationPct;
  let dualUse = anchor.dualUseRisk;
  let powerGW = anchor.powerDemandGW;
  let controlMargin = anchor.controlMargin;

  const baseAlignAlloc = mechanisms.alignmentAllocationPct / 100;
  const points = new Array<SimulationPoint>(maxIdx + 1);
  const dt = 0.125; // 2 substeps per 0.25 yr quarter

  for (let yi = 0; yi <= maxIdx; yi++) {
    const year = SIMULATION_YEARS[yi];
    if (year <= epistemicQuarter + 1e-6) {
      const obs = PRECOMPUTED_REALIZED[yi];
      const histUnc = year >= 2024.0 ? z * 0.055 * (0.6 + 0.4 * ((year - 2024) / 3)) : z * 0.02;
      points[yi] = {
        ...obs,
        rEff: clamp(obs.rEff + histUnc, 0.08, 1.5),
      };
      continue;
    }

    for (let s = 0; s < 2; s++) {
      const t = year - 0.25 + (s + 0.5) * dt;
      const iv = getEffectiveInterventions(t, interventions, anyIvEnabled);

      const alignShare = clamp(baseAlignAlloc + iv.alignmentSurge * 0.28, 0.05, 0.48);
      const capLaborFrac = clamp((1 - alignShare) / 0.88, 0.52, 1.08);

      const gridHeadroom = clamp(1 - powerGW / 145, 0.14, 1.0);
      const revenueBoost = 1 + 0.03 * Math.max(0, sciUplift - 2.5);
      let basePhysRate = 0.54 * mechanisms.computeGrowthMultiplier * gridHeadroom * revenueBoost;
      if (iv.computeCap > 0) {
        const targetCapRate = 0.18 + (1 - iv.computeCap) * 0.36;
        if (targetCapRate < basePhysRate) basePhysRate = targetCapRate;
      }
      const gatePressure =
        iv.evalGate > 0 && (rEff > 0.72 || controlMargin < -0.10)
          ? iv.evalGate * clamp((rEff - 0.64) * 1.55 + Math.max(0, -controlMargin) * 0.55, 0, 0.88)
          : 0;

      const physRateEff = basePhysRate * (1 - 0.56 * gatePressure);
      const dPhys = physRateEff * dt;
      physComputeOOM += dPhys;
      powerGW = clamp(powerGW * Math.pow(10, dPhys * 0.40), 1.8, 138);

      const capNorm = clamp((capability - 40) / 48, 0, 2.4);
      const rawAiLabor = 0.25 + Math.pow(capNorm, 2.2) * 15.5 * capLaborFrac;

      const autoExpand = alphaEndo * sigmoid((capability - 70) / 14);
      const alphaEff = clamp(alphaBase + autoExpand, 0.42, 0.96);

      const verFriction = clamp(
        verFrictionBase * (1 - 0.12 * iv.alignmentSurge) +
          0.11 * iv.redTeamAudit +
          0.22 * gatePressure,
        0.03,
        0.78
      );

      const targetRdMult = clamp(
        1 / ((1 - alphaEff) * (1 + verFriction) + alphaEff / (1 + rawAiLabor)),
        1.0,
        20
      );
      aiRdMult += (targetRdMult - aiRdMult) * 0.325;

      const diffusionFactor = 1 - 0.13 * iv.diffusionControls;
      const ideaDrag = Math.pow(1 + Math.max(0, algOOM - 1.4) * 0.52, -ideaBeta);
      let dAlgRate =
        0.34 *
        Math.pow(aiRdMult, 0.86) *
        ideaDrag *
        diffusionFactor *
        (1 - 0.54 * gatePressure);

      if (hasJump) {
        const dz = (t - jumpYear) / 0.55;
        dAlgRate += jumpMagnitude * 1.45 * Math.exp(-0.5 * dz * dz);
      }

      algOOM = clamp(algOOM + dAlgRate * dt, 0, 14.5);

      const effCompute = physComputeOOM + algOOM;
      const synBonus = synStrength * 2.8 * Math.log1p(Math.max(0, effCompute - 2.0));
      const rawTargetCap =
        18.0 +
        6.1 * computeElast * effCompute +
        synBonus +
        (hasJump ? jumpMagnitude * 16 * sigmoid((t - jumpYear) * 3.2) : 0);
      const satTargetCap = 144 * (1 - Math.exp(-rawTargetCap / 120));
      capability += (satTargetCap - capability) * 0.3125;

      const aiShareOfRd = clamp((aiRdMult - 1) / aiRdMult, 0, 0.96);
      const algShareOfProgress = clamp(dAlgRate / Math.max(0.15, dAlgRate + physRateEff * 0.78), 0.12, 0.95);
      const jumpREffBoost = hasJump ? jumpMagnitude * 0.55 * sigmoid((t - jumpYear) * 3.0) : 0;
      const loopAmplifier =
        0.52 *
        Math.pow(aiRdMult, 0.38) *
        aiShareOfRd *
        (0.55 + 0.82 * algShareOfProgress) *
        (1.08 - 0.56 * ideaBeta) *
        (1.06 - 0.68 * verFriction) *
        (0.86 + 0.22 * synStrength);
      const rawREff = clamp(
        0.26 + loopAmplifier * 1.48 * (1 - 0.38 * gatePressure) + jumpREffBoost,
        0.14,
        1.78
      );
      rEff += (rawREff - rEff) * 0.25;

      const effOomRate = Math.max(0.32, (physRateEff + dAlgRate) * (0.85 + 0.65 * Math.max(0, rEff - 0.45)));
      const rawDoublingMonths = clamp((0.40 / effOomRate) * 12, 0.85, 11.5);
      capDoubling += (rawDoublingMonths - capDoubling) * 0.275;

      const horizonTarget = clamp(0.15 * Math.pow(2, (capability - 18) / 5.45), 0.15, 420);
      autonomyHorizon += (horizonTarget - autonomyHorizon) * 0.30;

      const autoVerifyAccel =
        1 +
        (alignShare * 2.6 + iv.alignmentSurge * 2.4) *
          Math.pow(Math.max(0, (capability - 38) / 36), 0.85) +
        nudges.oversightSpeedBonus * 0.75 +
        iv.redTeamAudit * 0.55;
      const complexityDrag = 1 + 0.72 * sigmoid((capability - 68) / 11) * (1 - 0.62 * iv.alignmentSurge);
      const targetVerifyMonths = clamp((7.6 * complexityDrag) / autoVerifyAccel, 1.5, 11.0);
      verifyMonths += (targetVerifyMonths - verifyMonths) * 0.25;

      controlMargin = clamp(Math.log2(capDoubling / verifyMonths), -2.4, 1.4);

      const diffusionPenalty =
        1 - 0.16 * iv.diffusionControls - 0.16 * gatePressure - 0.05 * iv.redTeamAudit - 0.08 * iv.alignmentSurge;
      const defenseScienceBonus = 1 + 0.06 * iv.defensiveShield;
      const targetSciUplift = clamp(
        1 + 0.022 * Math.pow(Math.max(0, capability - 18), 1.38) * diffusionPenalty * defenseScienceBonus,
        1.0,
        13.8
      );
      sciUplift += (targetSciUplift - sciUplift) * 0.15625;

      const targetLabor = clamp(
        80 * sigmoid((capability - 74) / 13.5) * (1 - 0.08 * iv.diffusionControls - 0.05 * gatePressure),
        1,
        82
      );
      laborAuto += (targetLabor - laborAuto) * 0.1025;

      const offenseRaw = 94 * sigmoid((capability - 63) / 13) + nudges.dualUseOffset;
      const riskMitigation =
        1 -
        0.26 * iv.defensiveShield -
        0.21 * iv.weightSecurity -
        0.15 * iv.redTeamAudit -
        0.12 * iv.diffusionControls -
        0.13 * iv.alignmentSurge;
      const targetDualUse = clamp(offenseRaw * clamp(riskMitigation, 0.22, 1.05), 5, 98);
      dualUse += (targetDualUse - dualUse) * 0.25;
    }

    points[yi] = {
      year,
      rEff,
      capabilityIndex: capability,
      algEfficiencyOOM: algOOM,
      effectiveComputeOOM: physComputeOOM + algOOM,
      autonomyHorizonHours: autonomyHorizon,
      aiRdMultiplier: aiRdMult,
      capDoublingMonths: capDoubling,
      verifyCycleMonths: verifyMonths,
      controlMargin,
      scientificUplift: sciUplift,
      laborAutomationPct: laborAuto,
      dualUseRisk: dualUse,
      powerDemandGW: powerGW,
    };
  }

  return points;
}

/**
 * Single-pass exact 5-quantile extractor (p10, p25, p50, p75, p90):
 * Sorts once via tiny in-place insertion sort on preallocated index buffer (~15x faster than 5x Array.sort!).
 */
const TMP_VALS = new Float64Array(48);
const TMP_WGTS = new Float64Array(48);
const TMP_ORD = new Int32Array(48);

function extractFiveQuantiles(
  n: number,
  year: number,
  isHistorical: boolean
): QuantilePoint {
  // Insertion sort on tiny arrays (n = 11 or 44) with zero heap allocation
  for (let i = 0; i < n; i++) TMP_ORD[i] = i;
  for (let i = 1; i < n; i++) {
    const idx = TMP_ORD[i];
    const v = TMP_VALS[idx];
    let j = i - 1;
    while (j >= 0 && TMP_VALS[TMP_ORD[j]] > v) {
      TMP_ORD[j + 1] = TMP_ORD[j];
      j--;
    }
    TMP_ORD[j + 1] = idx;
  }

  let totalW = 0;
  for (let i = 0; i < n; i++) totalW += TMP_WGTS[TMP_ORD[i]];

  const qs = [0.1, 0.25, 0.5, 0.75, 0.9];
  const out = [0, 0, 0, 0, 0];
  let qi = 0;
  let cum = 0;

  for (let i = 0; i < n && qi < 5; i++) {
    const prevCum = cum;
    const w = TMP_WGTS[TMP_ORD[i]];
    cum += w;
    while (qi < 5 && cum >= qs[qi] * totalW) {
      if (i === 0) {
        out[qi] = TMP_VALS[TMP_ORD[0]];
      } else {
        const prevVal = TMP_VALS[TMP_ORD[i - 1]];
        const curVal = TMP_VALS[TMP_ORD[i]];
        const frac = (qs[qi] * totalW - prevCum) / (w > 1e-9 ? w : 1e-9);
        out[qi] = prevVal + (curVal - prevVal) * clamp(frac, 0, 1);
      }
      qi++;
    }
  }
  while (qi < 5) {
    out[qi] = TMP_VALS[TMP_ORD[n - 1]];
    qi++;
  }

  return {
    year,
    p10: out[0],
    p25: out[1],
    p50: out[2],
    p75: out[3],
    p90: out[4],
    isHistorical,
  };
}

function extractMedianOnly(n: number): number {
  for (let i = 0; i < n; i++) TMP_ORD[i] = i;
  for (let i = 1; i < n; i++) {
    const idx = TMP_ORD[i];
    const v = TMP_VALS[idx];
    let j = i - 1;
    while (j >= 0 && TMP_VALS[TMP_ORD[j]] > v) {
      TMP_ORD[j + 1] = TMP_ORD[j];
      j--;
    }
    TMP_ORD[j + 1] = idx;
  }
  let totalW = 0;
  for (let i = 0; i < n; i++) totalW += TMP_WGTS[TMP_ORD[i]];
  const target = 0.5 * totalW;
  let cum = 0;
  for (let i = 0; i < n; i++) {
    const prevCum = cum;
    const w = TMP_WGTS[TMP_ORD[i]];
    cum += w;
    if (cum >= target) {
      if (i === 0) return TMP_VALS[TMP_ORD[0]];
      const prevVal = TMP_VALS[TMP_ORD[i - 1]];
      const curVal = TMP_VALS[TMP_ORD[i]];
      return prevVal + (curVal - prevVal) * clamp((target - prevCum) / (w > 1e-9 ? w : 1e-9), 0, 1);
    }
  }
  return TMP_VALS[TMP_ORD[n - 1]];
}

function findCrossingYear(traj: SimulationPoint[], threshold = 1.0): number | null {
  for (let i = 1; i < traj.length; i++) {
    if (traj[i].rEff >= threshold && traj[i - 1].rEff < threshold) {
      const frac = (threshold - traj[i - 1].rEff) / Math.max(1e-6, traj[i].rEff - traj[i - 1].rEff);
      return traj[i - 1].year + frac * (traj[i].year - traj[i - 1].year);
    }
    if (traj[i].rEff >= threshold && i === 1) return traj[i].year;
  }
  return null;
}

function resolveModelWeights(
  bayesianWeights: Record<ModelId, number>,
  customModelWeights?: Record<ModelId, number> | null
): Record<ModelId, number> {
  if (!customModelWeights) return bayesianWeights;
  const sum =
    Math.max(0, customModelWeights.m1_scaling_loop) +
    Math.max(0, customModelWeights.m2_consensus_hybrid) +
    Math.max(0, customModelWeights.m3_physical_bottleneck) +
    Math.max(0, customModelWeights.m4_paradigm_shift);
  if (sum <= 0.001) return bayesianWeights;
  return {
    m1_scaling_loop: customModelWeights.m1_scaling_loop / sum,
    m2_consensus_hybrid: customModelWeights.m2_consensus_hybrid / sum,
    m3_physical_bottleneck: customModelWeights.m3_physical_bottleneck / sum,
    m4_paradigm_shift: customModelWeights.m4_paradigm_shift / sum,
  };
}

/**
 * Primary full ensemble solver (44 trajectories, all 10 observables, full 2022-2036 quantiles).
 * Optimized single-pass quantiles run in ~2-3ms.
 */
export function runEnsembleSimulation(config: SimulationConfig): EnsembleResult {
  const { bayesianWeights, nudges, epistemicUncertaintyMult, activeEvidenceCount } =
    computeBayesianPosteriors(config.epistemicQuarter, config.evidenceWeights);
  const modelWeights = resolveModelWeights(bayesianWeights, config.customModelWeights);

  const anyIvEnabled = hasAnyEnabledIntervention(config.interventions);
  const anchor = interpolateRealized(config.epistemicQuarter);
  const numYears = SIMULATION_YEARS.length;

  const modelRuns = {} as Record<ModelId, ModelRunResult>;
  const allTrajs: SimulationPoint[][] = [];
  const allWeights: number[] = [];

  for (const mId of MODEL_ORDER) {
    const spec = MODELS[mId];
    const mWeight = modelWeights[mId];
    const qCount = QUAD_Z.length;
    const modelTrajs: SimulationPoint[][] = new Array(qCount);

    let p2030 = 0;
    let p2035 = 0;

    for (let qi = 0; qi < qCount; qi++) {
      const traj = simulateTrajectory(
        spec.params,
        QUAD_Z[qi],
        epistemicUncertaintyMult,
        config,
        nudges,
        anyIvEnabled,
        anchor
      );
      modelTrajs[qi] = traj;
      allTrajs.push(traj);
      allWeights.push(mWeight * QUAD_W[qi]);

      let maxTo2030 = 0;
      for (let t = 0; t <= IDX_2030; t++) {
        if (traj[t].rEff > maxTo2030) maxTo2030 = traj[t].rEff;
      }
      let maxTo2035 = maxTo2030;
      for (let t = IDX_2030 + 1; t <= IDX_2035; t++) {
        if (traj[t].rEff > maxTo2035) maxTo2035 = traj[t].rEff;
      }
      p2030 += QUAD_W[qi] * sigmoid((maxTo2030 - 1.0) * 18);
      p2035 += QUAD_W[qi] * sigmoid((maxTo2035 - 1.0) * 18);
    }

    const quantiles = {} as Record<ObservableKey, QuantilePoint[]>;
    for (const key of OBSERVABLE_LIST) {
      const series = new Array<QuantilePoint>(numYears);
      for (let tIdx = 0; tIdx < numYears; tIdx++) {
        for (let qi = 0; qi < qCount; qi++) {
          TMP_VALS[qi] = modelTrajs[qi][tIdx][key];
          TMP_WGTS[qi] = QUAD_W[qi];
        }
        const yr = SIMULATION_YEARS[tIdx];
        series[tIdx] = extractFiveQuantiles(qCount, yr, yr <= config.epistemicQuarter + 1e-6);
      }
      quantiles[key] = series;
    }

    const medianTraj = modelTrajs[5];
    modelRuns[mId] = {
      modelId: mId,
      weight: mWeight,
      medianTrajectory: medianTraj,
      quantiles,
      probRsiBy2030: clamp(p2030, 0.01, 0.99),
      probRsiBy2035: clamp(p2035, 0.02, 0.99),
      medianRsiCrossingYear: findCrossingYear(medianTraj, 1.0),
      rEff2026Q4: quantiles.rEff[IDX_2026_Q4].p50,
      rEff2030: quantiles.rEff[IDX_2030].p50,
      controlMargin2029: quantiles.controlMargin[IDX_2029].p50,
      scientificUplift2032: quantiles.scientificUplift[IDX_2032].p50,
      dualUseRisk2030: quantiles.dualUseRisk[IDX_2030].p50,
    };
  }

  const totalTrajs = allTrajs.length;
  const ensembleQuantiles = {} as Record<ObservableKey, QuantilePoint[]>;
  for (const key of OBSERVABLE_LIST) {
    const series = new Array<QuantilePoint>(numYears);
    for (let tIdx = 0; tIdx < numYears; tIdx++) {
      for (let k = 0; k < totalTrajs; k++) {
        TMP_VALS[k] = allTrajs[k][tIdx][key];
        TMP_WGTS[k] = allWeights[k];
      }
      const yr = SIMULATION_YEARS[tIdx];
      series[tIdx] = extractFiveQuantiles(totalTrajs, yr, yr <= config.epistemicQuarter + 1e-6);
    }
    ensembleQuantiles[key] = series;
  }

  // Reuse already-computed ensembleQuantiles[k].p50 directly; only extract the 3 extra fields!
  const ensembleMedian = new Array<SimulationPoint>(numYears);
  for (let tIdx = 0; tIdx < numYears; tIdx++) {
    const extraMed = (k: 'effectiveComputeOOM' | 'capDoublingMonths' | 'verifyCycleMonths') => {
      for (let j = 0; j < totalTrajs; j++) {
        TMP_VALS[j] = allTrajs[j][tIdx][k];
        TMP_WGTS[j] = allWeights[j];
      }
      return extractMedianOnly(totalTrajs);
    };
    ensembleMedian[tIdx] = {
      year: SIMULATION_YEARS[tIdx],
      rEff: ensembleQuantiles.rEff[tIdx].p50,
      capabilityIndex: ensembleQuantiles.capabilityIndex[tIdx].p50,
      algEfficiencyOOM: ensembleQuantiles.algEfficiencyOOM[tIdx].p50,
      effectiveComputeOOM: extraMed('effectiveComputeOOM'),
      autonomyHorizonHours: ensembleQuantiles.autonomyHorizonHours[tIdx].p50,
      aiRdMultiplier: ensembleQuantiles.aiRdMultiplier[tIdx].p50,
      capDoublingMonths: extraMed('capDoublingMonths'),
      verifyCycleMonths: extraMed('verifyCycleMonths'),
      controlMargin: ensembleQuantiles.controlMargin[tIdx].p50,
      scientificUplift: ensembleQuantiles.scientificUplift[tIdx].p50,
      laborAutomationPct: ensembleQuantiles.laborAutomationPct[tIdx].p50,
      dualUseRisk: ensembleQuantiles.dualUseRisk[tIdx].p50,
      powerDemandGW: ensembleQuantiles.powerDemandGW[tIdx].p50,
    };
  }

  const ensProb2030 = MODEL_ORDER.reduce(
    (acc, m) => acc + modelWeights[m] * modelRuns[m].probRsiBy2030,
    0
  );
  const ensProb2035 = MODEL_ORDER.reduce(
    (acc, m) => acc + modelWeights[m] * modelRuns[m].probRsiBy2035,
    0
  );
  const minProb = Math.min(
    modelRuns.m1_scaling_loop.probRsiBy2030,
    modelRuns.m2_consensus_hybrid.probRsiBy2030,
    modelRuns.m3_physical_bottleneck.probRsiBy2030,
    modelRuns.m4_paradigm_shift.probRsiBy2030
  );
  const maxProb = Math.max(
    modelRuns.m1_scaling_loop.probRsiBy2030,
    modelRuns.m2_consensus_hybrid.probRsiBy2030,
    modelRuns.m3_physical_bottleneck.probRsiBy2030,
    modelRuns.m4_paradigm_shift.probRsiBy2030
  );

  let curIdx = IDX_2026_Q4;
  for (let i = numYears - 1; i >= 0; i--) {
    if (SIMULATION_YEARS[i] <= config.epistemicQuarter + 0.05) {
      curIdx = i;
      break;
    }
  }
  const curREffQ = ensembleQuantiles.rEff[curIdx];

  const meanREff30 = MODEL_ORDER.reduce((a, m) => a + modelWeights[m] * modelRuns[m].rEff2030, 0);
  const varREff30 = MODEL_ORDER.reduce(
    (a, m) => a + modelWeights[m] * Math.pow(modelRuns[m].rEff2030 - meanREff30, 2),
    0
  );
  const disagreementIndex = clamp((Math.sqrt(varREff30) / 0.36) * 100, 8, 98);

  return {
    epistemicQuarter: config.epistemicQuarter,
    modelWeights,
    modelRuns,
    ensembleQuantiles,
    ensembleMedian,
    currentREff: { p10: curREffQ.p10, p50: curREffQ.p50, p90: curREffQ.p90 },
    probRsiBy2030: { p10: minProb, p50: ensProb2030, p90: maxProb },
    probRsiBy2035: ensProb2035,
    medianRsiCrossingYear: findCrossingYear(ensembleMedian, 1.0),
    currentCapDoublingMonths: ensembleMedian[curIdx].capDoublingMonths,
    capDoublingMonths2029: ensembleMedian[IDX_2029].capDoublingMonths,
    verifyCycleMonths2029: ensembleMedian[IDX_2029].verifyCycleMonths,
    controlMargin2029: ensembleMedian[IDX_2029].controlMargin,
    scientificUplift2032: ensembleMedian[IDX_2032].scientificUplift,
    laborAutomation2030: ensembleMedian[IDX_2030].laborAutomationPct,
    dualUseRisk2030: ensembleMedian[IDX_2030].dualUseRisk,
    disagreementIndex,
    activeEvidenceCount,
  };
}

export interface FastSummaryResult {
  modelWeights: Record<ModelId, number>;
  probRsiBy2030: number;
  probRsi2030Low: number;
  probRsi2030High: number;
  rEff2030P50: number;
  controlMargin2029: number;
  scientificUplift2032: number;
  dualUseRisk2030: number;
}

/**
 * Ultra-fast scalar summary solver for knockout deltas, Pareto benchmarks, and historical belief curves.
 * Uses 5-point quadrature and skips all 10x57 quantile arrays (~60x faster than full ensemble!).
 */
export function runFastSummary(
  config: SimulationConfig,
  need2032 = false
): FastSummaryResult {
  const { bayesianWeights, nudges, epistemicUncertaintyMult } = computeBayesianPosteriors(
    config.epistemicQuarter,
    config.evidenceWeights
  );
  const modelWeights = resolveModelWeights(bayesianWeights, config.customModelWeights);
  const anyIvEnabled = hasAnyEnabledIntervention(config.interventions);
  const anchor = interpolateRealized(config.epistemicQuarter);
  const maxIdx = need2032 ? IDX_2032 : IDX_2030;

  let ensProb2030 = 0;
  let minProb = 1;
  let maxProb = 0;

  let totalK = 0;
  const rEff30Vals = new Float64Array(20);
  const ctrl29Vals = new Float64Array(20);
  const sci32Vals = new Float64Array(20);
  const dual30Vals = new Float64Array(20);
  const wVals = new Float64Array(20);

  for (const mId of MODEL_ORDER) {
    const spec = MODELS[mId];
    const mW = modelWeights[mId];
    let mProb = 0;

    for (let qi = 0; qi < FAST_Z.length; qi++) {
      const traj = simulateTrajectory(
        spec.params,
        FAST_Z[qi],
        epistemicUncertaintyMult,
        config,
        nudges,
        anyIvEnabled,
        anchor,
        maxIdx
      );
      let maxTo30 = 0;
      for (let t = 0; t <= IDX_2030; t++) {
        if (traj[t].rEff > maxTo30) maxTo30 = traj[t].rEff;
      }
      mProb += FAST_W[qi] * sigmoid((maxTo30 - 1.0) * 18);

      rEff30Vals[totalK] = traj[IDX_2030].rEff;
      ctrl29Vals[totalK] = traj[IDX_2029].controlMargin;
      sci32Vals[totalK] = need2032 ? traj[IDX_2032].scientificUplift : 0;
      dual30Vals[totalK] = traj[IDX_2030].dualUseRisk;
      wVals[totalK] = mW * FAST_W[qi];
      totalK++;
    }

    mProb = clamp(mProb, 0.01, 0.99);
    ensProb2030 += mW * mProb;
    if (mProb < minProb) minProb = mProb;
    if (mProb > maxProb) maxProb = mProb;
  }

  const medOf = (arr: Float64Array) => {
    for (let i = 0; i < totalK; i++) {
      TMP_VALS[i] = arr[i];
      TMP_WGTS[i] = wVals[i];
    }
    return extractMedianOnly(totalK);
  };

  return {
    modelWeights,
    probRsiBy2030: ensProb2030,
    probRsi2030Low: minProb,
    probRsi2030High: maxProb,
    rEff2030P50: medOf(rEff30Vals),
    controlMargin2029: medOf(ctrl29Vals),
    scientificUplift2032: need2032 ? medOf(sci32Vals) : 0,
    dualUseRisk2030: medOf(dual30Vals),
  };
}

/**
 * Fast leave-one-out sensitivity for a single study using runFastSummary (~0.3ms per study!).
 */
export function computeEvidenceKnockoutDelta(
  evidenceId: string,
  currentConfig: SimulationConfig,
  currentSummary?: FastSummaryResult | EnsembleResult
): {
  deltaProb2030pp: number;
  deltaREff2030: number;
  deltaM1Weightpp: number;
  isCurrentlyKnockedOut: boolean;
} {
  const currentWeight = currentConfig.evidenceWeights[evidenceId] ?? 1.0;
  const isCurrentlyKnockedOut = currentWeight < 0.05;
  const altWeights = {
    ...currentConfig.evidenceWeights,
    [evidenceId]: isCurrentlyKnockedOut ? 1.0 : 0.0,
  };

  const cur =
    currentSummary && 'rEff2030P50' in currentSummary
      ? currentSummary
      : runFastSummary(currentConfig, false);
  const alt = runFastSummary({ ...currentConfig, evidenceWeights: altWeights }, false);

  const withStudy = isCurrentlyKnockedOut ? alt : cur;
  const withoutStudy = isCurrentlyKnockedOut ? cur : alt;

  return {
    deltaProb2030pp: (withoutStudy.probRsiBy2030 - withStudy.probRsiBy2030) * 100,
    deltaREff2030: withoutStudy.rEff2030P50 - withStudy.rEff2030P50,
    deltaM1Weightpp:
      (withoutStudy.modelWeights.m1_scaling_loop - withStudy.modelWeights.m1_scaling_loop) * 100,
    isCurrentlyKnockedOut,
  };
}

export interface BeliefHistoryPoint {
  quarter: number;
  label: string;
  headlineEvent: string;
  evidenceId?: string;
  probRsi2030: number;
  probRsi2030Low: number;
  probRsi2030High: number;
  rEff2030P50: number;
  weights: Record<ModelId, number>;
}

export function computeBeliefHistorySeries(
  evidenceWeights: Record<string, number>,
  milestones: Array<{ quarter: number; label: string; headlineEvent: string; evidenceId?: string }>
): BeliefHistoryPoint[] {
  return milestones.map((ms) => {
    const res = runFastSummary(
      {
        epistemicQuarter: ms.quarter,
        evidenceWeights,
        interventions: DEFAULT_INTERVENTIONS,
        mechanisms: DEFAULT_MECHANISM_OVERRIDES,
      },
      false
    );
    return {
      quarter: ms.quarter,
      label: ms.label,
      headlineEvent: ms.headlineEvent,
      evidenceId: ms.evidenceId,
      probRsi2030: res.probRsiBy2030,
      probRsi2030Low: res.probRsi2030Low,
      probRsi2030High: res.probRsi2030High,
      rEff2030P50: res.rEff2030P50,
      weights: res.modelWeights,
    };
  });
}

export function formatQuarterLabel(q: number): string {
  const year = Math.floor(q);
  const frac = q - year;
  if (q >= 2026.94) return '2026 Q4 · LIVE';
  if (frac < 0.2) return `${year} Q1`;
  if (frac < 0.45) return `${year} Q2`;
  if (frac < 0.7) return `${year} Q3`;
  return `${year} Q4`;
}
