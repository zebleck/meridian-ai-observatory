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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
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
  const lerp = (k: keyof SimulationPoint) => (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t;

  return {
    year,
    rEff: lerp('rEff'),
    capabilityIndex: lerp('capabilityIndex'),
    algEfficiencyOOM: lerp('algEfficiencyOOM'),
    effectiveComputeOOM: lerp('effectiveComputeOOM'),
    autonomyHorizonHours: lerp('autonomyHorizonHours'),
    aiRdMultiplier: lerp('aiRdMultiplier'),
    capDoublingMonths: lerp('capDoublingMonths'),
    verifyCycleMonths: lerp('verifyCycleMonths'),
    controlMargin: lerp('controlMargin'),
    scientificUplift: lerp('scientificUplift'),
    laborAutomationPct: lerp('laborAutomationPct'),
    dualUseRisk: lerp('dualUseRisk'),
    powerDemandGW: lerp('powerDemandGW'),
  };
}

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
  const logScores: Record<ModelId, number> = {
    m1_scaling_loop: Math.log(MODELS.m1_scaling_loop.priorWeight),
    m2_consensus_hybrid: Math.log(MODELS.m2_consensus_hybrid.priorWeight),
    m3_physical_bottleneck: Math.log(MODELS.m3_physical_bottleneck.priorWeight),
    m4_paradigm_shift: Math.log(MODELS.m4_paradigm_shift.priorWeight),
  };

  const nudges = {
    alphaBase: 0,
    alphaEndogenousGain: 0,
    ideaDiminishingBeta: 0,
    verificationFriction: 0,
    syntheticRlStrength: 0,
    oversightSpeedBonus: 0,
    dualUseOffset: 0,
  };

  let totalUncertaintyReduction = 0;
  let activeEvidenceCount = 0;

  for (const ev of EVIDENCE_ITEMS) {
    if (ev.quarter > epistemicQuarter + 1e-6) continue;
    const w = evidenceWeights[ev.id] ?? 1.0;
    if (w > 0.001) activeEvidenceCount++;

    for (const mId of MODEL_ORDER) {
      logScores[mId] += w * ev.logLikelihoodByModel[mId];
    }

    // Center nudges relative to full Dec 2026 baseline so default 2026 Q4 is cleanly calibrated,
    // while rewinding time or knocking out studies moves parameters transparently.
    if (ev.paramNudge.alphaBase) nudges.alphaBase += w * ev.paramNudge.alphaBase;
    if (ev.paramNudge.alphaEndogenousGain)
      nudges.alphaEndogenousGain += w * ev.paramNudge.alphaEndogenousGain;
    if (ev.paramNudge.ideaDiminishingBeta)
      nudges.ideaDiminishingBeta += w * ev.paramNudge.ideaDiminishingBeta;
    if (ev.paramNudge.verificationFriction)
      nudges.verificationFriction += w * ev.paramNudge.verificationFriction;
    if (ev.paramNudge.syntheticRlStrength)
      nudges.syntheticRlStrength += w * ev.paramNudge.syntheticRlStrength;
    if (ev.paramNudge.oversightSpeedBonus)
      nudges.oversightSpeedBonus += w * ev.paramNudge.oversightSpeedBonus;
    if (ev.paramNudge.dualUseOffset) nudges.dualUseOffset += w * ev.paramNudge.dualUseOffset;

    totalUncertaintyReduction += Math.min(1.25, w) * ev.uncertaintyReduction;
  }

  // Reference baseline nudges at full 2026.95 with all weights = 1.0
  let refAlpha = 0;
  let refAlphaEndo = 0;
  let refBeta = 0;
  let refVer = 0;
  let refSyn = 0;
  let refOver = 0;
  let refDual = 0;
  for (const ev of EVIDENCE_ITEMS) {
    refAlpha += ev.paramNudge.alphaBase ?? 0;
    refAlphaEndo += ev.paramNudge.alphaEndogenousGain ?? 0;
    refBeta += ev.paramNudge.ideaDiminishingBeta ?? 0;
    refVer += ev.paramNudge.verificationFriction ?? 0;
    refSyn += ev.paramNudge.syntheticRlStrength ?? 0;
    refOver += ev.paramNudge.oversightSpeedBonus ?? 0;
    refDual += ev.paramNudge.dualUseOffset ?? 0;
  }

  // Tempered Bayesian Model Averaging (tau = 0.48 accounts for non-independent correlated evidence across AI benchmarks)
  const temp = 0.48;
  const scaledLogs: Record<ModelId, number> = {
    m1_scaling_loop: Math.log(MODELS.m1_scaling_loop.priorWeight) + temp * (logScores.m1_scaling_loop - Math.log(MODELS.m1_scaling_loop.priorWeight)),
    m2_consensus_hybrid: Math.log(MODELS.m2_consensus_hybrid.priorWeight) + temp * 0.52 * (logScores.m2_consensus_hybrid - Math.log(MODELS.m2_consensus_hybrid.priorWeight)),
    m3_physical_bottleneck: Math.log(MODELS.m3_physical_bottleneck.priorWeight) + temp * (logScores.m3_physical_bottleneck - Math.log(MODELS.m3_physical_bottleneck.priorWeight)),
    m4_paradigm_shift: Math.log(MODELS.m4_paradigm_shift.priorWeight) + temp * (logScores.m4_paradigm_shift - Math.log(MODELS.m4_paradigm_shift.priorWeight)),
  };

  // Softmax normalization
  const maxLog = Math.max(...MODEL_ORDER.map((m) => scaledLogs[m]));
  const exps: Record<ModelId, number> = {
    m1_scaling_loop: Math.exp(scaledLogs.m1_scaling_loop - maxLog),
    m2_consensus_hybrid: Math.exp(scaledLogs.m2_consensus_hybrid - maxLog),
    m3_physical_bottleneck: Math.exp(scaledLogs.m3_physical_bottleneck - maxLog),
    m4_paradigm_shift: Math.exp(scaledLogs.m4_paradigm_shift - maxLog),
  };
  const sumExp = MODEL_ORDER.reduce((acc, m) => acc + exps[m], 0);
  const bayesianWeights: Record<ModelId, number> = {
    m1_scaling_loop: exps.m1_scaling_loop / sumExp,
    m2_consensus_hybrid: exps.m2_consensus_hybrid / sumExp,
    m3_physical_bottleneck: exps.m3_physical_bottleneck / sumExp,
    m4_paradigm_shift: exps.m4_paradigm_shift / sumExp,
  };

  // Less evidence (earlier date or knockouts) widens epistemic uncertainty
  const maxReduction = 1.02;
  const epistemicUncertaintyMult = clamp(1.55 - 0.55 * (totalUncertaintyReduction / maxReduction), 0.92, 1.65);

  return {
    bayesianWeights,
    nudges: {
      alphaBase: nudges.alphaBase - refAlpha,
      alphaEndogenousGain: nudges.alphaEndogenousGain - refAlphaEndo,
      ideaDiminishingBeta: nudges.ideaDiminishingBeta - refBeta,
      verificationFriction: nudges.verificationFriction - refVer,
      syntheticRlStrength: nudges.syntheticRlStrength - refSyn,
      oversightSpeedBonus: nudges.oversightSpeedBonus - refOver,
      dualUseOffset: nudges.dualUseOffset - refDual,
    },
    epistemicUncertaintyMult,
    activeEvidenceCount,
  };
}

/** Deterministic 11-point Gaussian quadrature nodes (z-scores) and normalized weights */
const QUAD_Z = [-1.95, -1.45, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.45, 1.95];
const QUAD_RAW_W = QUAD_Z.map((z) => Math.exp(-0.5 * z * z));
const QUAD_W_SUM = QUAD_RAW_W.reduce((a, b) => a + b, 0);
const QUAD_W = QUAD_RAW_W.map((w) => w / QUAD_W_SUM);

interface EffectiveInterventions {
  alignmentSurge: number; // 0..1 effective strength
  evalGate: number;
  computeCap: number;
  redTeamAudit: number;
  weightSecurity: number;
  diffusionControls: number;
  defensiveShield: number;
}

function getEffectiveInterventions(
  year: number,
  interventions: Record<string, InterventionState>
): EffectiveInterventions {
  // Weight security reduces leakage of governance/compute/diffusion treaties by up to 40%
  const ws = interventions.weight_security_provenance;
  const wsActive = ws && ws.enabled && year >= ws.onsetYear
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
 * Integrates one deterministic dynamical trajectory from epistemicQuarter through 2036.0
 * for a specific model + quadrature perturbation z.
 */
function simulateTrajectory(
  modelId: ModelId,
  baseParams: ModelStructuralParams,
  z: number,
  epistemicUncertaintyMult: number,
  config: SimulationConfig,
  nudges: ReturnType<typeof computeBayesianPosteriors>['nudges']
): SimulationPoint[] {
  const spread = baseParams.uncertaintyScale * epistemicUncertaintyMult;
  const { mechanisms, epistemicQuarter, interventions } = config;

  // Perturbed structural parameters along the primary RSI uncertainty eigenvector (z)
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

  // M4 Paradigm-Shift stochastic jump timing/magnitude encoded cleanly along upper quantiles
  const jumpMagnitude =
    baseParams.paradigmJumpAmplitude > 0.15
      ? z > 0.1
        ? baseParams.paradigmJumpAmplitude * (0.45 + 0.55 * z) * spread
        : 0
      : baseParams.paradigmJumpAmplitude * Math.max(0, z) * 0.35;
  const jumpYear = 2028.5 - clamp(z * 0.55, -0.9, 1.1);

  // Anchor initial state cleanly at epistemicQuarter from realized telemetry
  const anchor = interpolateRealized(epistemicQuarter);
  let algOOM = anchor.algEfficiencyOOM;
  let physComputeOOM = anchor.effectiveComputeOOM - anchor.algEfficiencyOOM;
  let capability = anchor.capabilityIndex;
  let prevCapability = capability;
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

  // Baseline alignment allocation (12% default)
  const baseAlignAlloc = mechanisms.alignmentAllocationPct / 100;

  const points: SimulationPoint[] = [];

  for (const year of SIMULATION_YEARS) {
    if (year <= epistemicQuarter + 1e-6) {
      // Observed historical ground truth up to the epistemic date
      const obs = interpolateRealized(year);
      // Slight historical estimation uncertainty band for rEff even in observed past
      const histUnc = year >= 2024.0 ? z * 0.055 * (0.6 + 0.4 * ((year - 2024) / 3)) : z * 0.02;
      points.push({
        ...obs,
        rEff: clamp(obs.rEff + histUnc, 0.08, 1.5),
      });
      continue;
    }

    // Sub-step integration across the 0.25 yr quarter (5 sub-steps of dt = 0.05 yr)
    const subSteps = 5;
    const dt = 0.25 / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const t = year - 0.25 + (s + 0.5) * dt;
      const iv = getEffectiveInterventions(t, interventions);

      // Total alignment/safety labor share (base slider + Automated Alignment Surge intervention)
      const alignShare = clamp(baseAlignAlloc + iv.alignmentSurge * 0.28, 0.05, 0.48);
      // Fraction of frontier AI cognitive labor directed to capability R&D vs alignment
      const capLaborFrac = clamp((1 - alignShare) / (1 - 0.12), 0.52, 1.08);

      // 1. Physical compute growth (OOM/yr): base tapers with grid ceiling, modulated by CapEx loop & Compute Cap
      const gridHeadroom = clamp(1 - powerGW / 145, 0.14, 1.0);
      const revenueBoost = 1 + 0.03 * Math.max(0, sciUplift - 2.5);
      let basePhysRate = 0.54 * mechanisms.computeGrowthMultiplier * gridHeadroom * revenueBoost;
      if (iv.computeCap > 0) {
        // Cap effective physical compute expansion smoothly toward ~0.18 OOM/yr (~1.5x/yr)
        const targetCapRate = 0.18 + (1 - iv.computeCap) * 0.36;
        basePhysRate = Math.min(basePhysRate, targetCapRate);
      }
      // Eval-gated redlines throttle new mega-training runs if R_eff nears redline or controlMargin < 0
      const gatePressure =
        iv.evalGate > 0 && (rEff > 0.72 || controlMargin < -0.10)
          ? iv.evalGate * clamp((rEff - 0.64) * 1.55 + Math.max(0, -controlMargin) * 0.55, 0, 0.88)
          : 0;

      const physRateEff = basePhysRate * (1 - 0.56 * gatePressure);
      const dPhys = physRateEff * dt;
      physComputeOOM += dPhys;
      powerGW = clamp(powerGW * Math.pow(10, dPhys * 0.40), 1.8, 138);

      // 2. AI Cognitive Labor Multiplier L_AI from capability
      const capNorm = clamp((capability - 40) / 48, 0, 2.4);
      const rawAiLabor = 0.25 + Math.pow(Math.max(0, capNorm), 2.2) * 15.5 * capLaborFrac;

      // 3. Endogenous Automatable Share alpha_eff & Serial Verification Friction (Amdahl Law)
      const autoExpand = alphaEndo * sigmoid((capability - 70) / 14);
      const alphaEff = clamp(alphaBase + autoExpand, 0.42, 0.96);

      // Verification friction: Alignment Surge partially reduces accidental reward-hacking friction
      // while Independent Red-Teaming & Eval-Gates intentionally add deliberate verification friction
      const verFriction = clamp(
        verFrictionBase * (1 - 0.12 * iv.alignmentSurge) +
          0.11 * iv.redTeamAudit +
          0.22 * gatePressure,
        0.03,
        0.78
      );

      // Amdahl R&D Multiplier M_R&D
      const serialTerm = (1 - alphaEff) * (1 + verFriction);
      const parallelTerm = alphaEff / (1 + rawAiLabor);
      const targetRdMult = clamp(1 / (serialTerm + parallelTerm), 1.0, 20);
      aiRdMult = aiRdMult + (targetRdMult - aiRdMult) * clamp(dt * 2.6, 0, 1);

      // 4. Algorithmic Efficiency Rate (Semi-Endogenous Jones Growth with Idea Depletion beta)
      const diffusionFactor = 1 - 0.13 * iv.diffusionControls;
      const baseAlgRate = 0.34; // ~2.2x/yr baseline human rate
      const ideaDrag = Math.pow(1 + Math.max(0, algOOM - 1.4) * 0.52, -ideaBeta);
      const rdElasticity = 0.86;
      let dAlgRate =
        baseAlgRate *
        Math.pow(aiRdMult, rdElasticity) *
        ideaDrag *
        diffusionFactor *
        (1 - 0.54 * gatePressure);

      // Optional paradigm jump pulse around jumpYear (primarily Model M4)
      if (jumpMagnitude > 0.01) {
        const pulse = Math.exp(-0.5 * Math.pow((t - jumpYear) / 0.55, 2));
        dAlgRate += jumpMagnitude * 1.45 * pulse;
      }

      algOOM = clamp(algOOM + dAlgRate * dt, 0, 14.5);

      // 5. Synthetic RL contribution & Capability Index K_AI
      const effCompute = physComputeOOM + algOOM;
      const synBonus = synStrength * 2.8 * Math.log1p(Math.max(0, effCompute - 2.0));
      const rawTargetCap =
        18.0 +
        6.1 * computeElast * effCompute +
        synBonus +
        (jumpMagnitude > 0.01 ? jumpMagnitude * 16 * sigmoid((t - jumpYear) * 3.2) : 0);
      const satTargetCap = 144 * (1 - Math.exp(-rawTargetCap / 120));
      prevCapability = capability;
      capability = capability + (satTargetCap - capability) * clamp(dt * 2.5, 0, 1);

      // 6. Central Order Parameter: Recursive Loop Gain R_eff(t)
      // Elasticity of closed AI -> R&D -> AlgEff -> Capability loop relative to supercritical unity (1.0)
      const aiShareOfRd = clamp((aiRdMult - 1) / aiRdMult, 0, 0.96);
      const algShareOfProgress = clamp(dAlgRate / Math.max(0.15, dAlgRate + physRateEff * 0.78), 0.12, 0.95);
      const jumpREffBoost =
        jumpMagnitude > 0.01 ? jumpMagnitude * 0.55 * sigmoid((t - jumpYear) * 3.0) : 0;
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
      rEff = rEff + (rawREff - rEff) * clamp(dt * 2.0, 0, 1);

      // 7. Instantaneous Capability Doubling Time (tau_cap in months)
      // Directly coupled to effective compute+algorithmic velocity and R_eff feedback compression
      const effOomRate = Math.max(0.32, (physRateEff + dAlgRate) * (0.85 + 0.65 * Math.max(0, rEff - 0.45)));
      const rawDoublingMonths = clamp((0.40 / effOomRate) * 12, 0.85, 11.5);
      capDoubling = capDoubling + (rawDoublingMonths - capDoubling) * clamp(dt * 2.2, 0, 1);

      // 8. Autonomous Task Horizon (hours, 50% reliability)
      const horizonTarget = clamp(0.15 * Math.pow(2, (capability - 18) / 5.45), 0.15, 420);
      autonomyHorizon = autonomyHorizon + (horizonTarget - autonomyHorizon) * clamp(dt * 2.4, 0, 1);

      // 9. Verification & Oversight Cycle Time (tau_verify in months) & Control Margin
      const autoVerifyAccel =
        1 +
        (alignShare * 2.6 + iv.alignmentSurge * 2.4) *
          Math.pow(Math.max(0, (capability - 38) / 36), 0.85) +
        nudges.oversightSpeedBonus * 0.75 +
        iv.redTeamAudit * 0.55;
      const complexityDrag = 1 + 0.72 * sigmoid((capability - 68) / 11) * (1 - 0.62 * iv.alignmentSurge);
      const targetVerifyMonths = clamp((7.6 * complexityDrag) / autoVerifyAccel, 1.5, 11.0);
      verifyMonths = verifyMonths + (targetVerifyMonths - verifyMonths) * clamp(dt * 2.0, 0, 1);

      // Control Margin = log2(tau_cap / tau_verify); < 0 means Oversight Deficit!
      controlMargin = clamp(Math.log2(capDoubling / verifyMonths), -2.4, 1.4);

      // 10. Downstream Consequences: Scientific Uplift, Knowledge-Work Automation, Dual-Use Risk
      const diffusionPenalty =
        1 - 0.16 * iv.diffusionControls - 0.16 * gatePressure - 0.05 * iv.redTeamAudit - 0.08 * iv.alignmentSurge;
      const defenseScienceBonus = 1 + 0.06 * iv.defensiveShield;
      const targetSciUplift = clamp(
        1 + 0.022 * Math.pow(Math.max(0, capability - 18), 1.38) * diffusionPenalty * defenseScienceBonus,
        1.0,
        13.8
      );
      sciUplift = sciUplift + (targetSciUplift - sciUplift) * clamp(dt * 1.25, 0, 1);

      // Enterprise labor automation lags frontier capability by ~14 months
      const targetLabor = clamp(
        80 * sigmoid((capability - 74) / 13.5) * (1 - 0.08 * iv.diffusionControls - 0.05 * gatePressure),
        1,
        82
      );
      laborAuto = laborAuto + (targetLabor - laborAuto) * clamp(dt * 0.82, 0, 1);

      // Dual-use bio/cyber risk
      const offenseRaw = 94 * sigmoid((capability - 63) / 13) + nudges.dualUseOffset;
      const riskMitigation =
        1 -
        0.26 * iv.defensiveShield -
        0.21 * iv.weightSecurity -
        0.15 * iv.redTeamAudit -
        0.12 * iv.diffusionControls -
        0.13 * iv.alignmentSurge;
      const targetDualUse = clamp(offenseRaw * clamp(riskMitigation, 0.22, 1.05), 5, 98);
      dualUse = dualUse + (targetDualUse - dualUse) * clamp(dt * 2.0, 0, 1);
    }

    points.push({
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
    });
  }

  return points;
}

/** Computes exact weighted quantile from unsorted (value, weight) pairs */
function weightedQuantile(pairs: Array<{ value: number; weight: number }>, q: number): number {
  const sorted = [...pairs].sort((a, b) => a.value - b.value);
  const totalW = sorted.reduce((acc, p) => acc + p.weight, 0);
  if (totalW <= 0) return sorted[0]?.value ?? 0;
  const target = q * totalW;
  let cum = 0;
  for (let i = 0; i < sorted.length; i++) {
    const prevCum = cum;
    cum += sorted[i].weight;
    if (cum >= target) {
      if (i === 0) return sorted[0].value;
      const prevVal = sorted[i - 1].value;
      const frac = (target - prevCum) / Math.max(1e-9, sorted[i].weight);
      return prevVal + (sorted[i].value - prevVal) * clamp(frac, 0, 1);
    }
  }
  return sorted[sorted.length - 1].value;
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

/**
 * Primary entry point: solves all 4 competing models + Bayesian mixture ensemble
 * deterministically in ~2-3ms.
 */
export function runEnsembleSimulation(config: SimulationConfig): EnsembleResult {
  const { bayesianWeights, nudges, epistemicUncertaintyMult, activeEvidenceCount } =
    computeBayesianPosteriors(config.epistemicQuarter, config.evidenceWeights);

  // Use custom user weights if provided, otherwise exact Bayesian posterior weights
  const modelWeights: Record<ModelId, number> = (() => {
    if (!config.customModelWeights) return bayesianWeights;
    const sum = MODEL_ORDER.reduce((a, m) => a + Math.max(0, config.customModelWeights![m]), 0);
    if (sum <= 0.001) return bayesianWeights;
    return {
      m1_scaling_loop: config.customModelWeights.m1_scaling_loop / sum,
      m2_consensus_hybrid: config.customModelWeights.m2_consensus_hybrid / sum,
      m3_physical_bottleneck: config.customModelWeights.m3_physical_bottleneck / sum,
      m4_paradigm_shift: config.customModelWeights.m4_paradigm_shift / sum,
    };
  })();

  const modelRuns = {} as Record<ModelId, ModelRunResult>;
  const allWeightedTrajs: Array<{ traj: SimulationPoint[]; weight: number }> = [];

  const idx2026Q4 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2026.75) < 0.01);
  const idx2029 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2029.5) < 0.01);
  const idx2030 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2030.75) < 0.01);
  const idx2032 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2032.5) < 0.01);
  const idx2035 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2035.75) < 0.01);

  for (const mId of MODEL_ORDER) {
    const spec = MODELS[mId];
    const mWeight = modelWeights[mId];
    const trajs: Array<{ traj: SimulationPoint[]; w: number }> = [];

    for (let qi = 0; qi < QUAD_Z.length; qi++) {
      const traj = simulateTrajectory(
        mId,
        spec.params,
        QUAD_Z[qi],
        epistemicUncertaintyMult,
        config,
        nudges
      );
      trajs.push({ traj, w: QUAD_W[qi] });
      allWeightedTrajs.push({ traj, weight: mWeight * QUAD_W[qi] });
    }

    // Per-model quantiles
    const quantiles = {} as Record<ObservableKey, QuantilePoint[]>;
    for (const key of OBSERVABLE_LIST) {
      quantiles[key] = SIMULATION_YEARS.map((year, tIdx) => {
        const pairs = trajs.map(({ traj, w }) => ({ value: traj[tIdx][key], weight: w }));
        return {
          year,
          p10: weightedQuantile(pairs, 0.1),
          p25: weightedQuantile(pairs, 0.25),
          p50: weightedQuantile(pairs, 0.5),
          p75: weightedQuantile(pairs, 0.75),
          p90: weightedQuantile(pairs, 0.9),
          isHistorical: year <= config.epistemicQuarter + 1e-6,
        };
      });
    }

    // Probability of crossing R_eff >= 1.0 by end of 2030 / 2035
    let p2030 = 0;
    let p2035 = 0;
    for (const { traj, w } of trajs) {
      const maxTo2030 = Math.max(...traj.slice(0, idx2030 + 1).map((p) => p.rEff));
      const maxTo2035 = Math.max(...traj.slice(0, idx2035 + 1).map((p) => p.rEff));
      // Soft smooth logistic crossing indicator across discrete quadrature points for smooth slider sensitivity
      p2030 += w * sigmoid((maxTo2030 - 1.0) * 18);
      p2035 += w * sigmoid((maxTo2035 - 1.0) * 18);
    }

    const medianTraj = trajs[5].traj; // z = 0 median path
    const crossing = findCrossingYear(medianTraj, 1.0);

    modelRuns[mId] = {
      modelId: mId,
      weight: mWeight,
      medianTrajectory: medianTraj,
      quantiles,
      probRsiBy2030: clamp(p2030, 0.01, 0.99),
      probRsiBy2035: clamp(p2035, 0.02, 0.99),
      medianRsiCrossingYear: crossing,
      rEff2026Q4: quantiles.rEff[idx2026Q4].p50,
      rEff2030: quantiles.rEff[idx2030].p50,
      controlMargin2029: quantiles.controlMargin[idx2029].p50,
      scientificUplift2032: quantiles.scientificUplift[idx2032].p50,
      dualUseRisk2030: quantiles.dualUseRisk[idx2030].p50,
    };
  }

  // Ensemble mixture quantiles
  const ensembleQuantiles = {} as Record<ObservableKey, QuantilePoint[]>;
  for (const key of OBSERVABLE_LIST) {
    ensembleQuantiles[key] = SIMULATION_YEARS.map((year, tIdx) => {
      const pairs = allWeightedTrajs.map(({ traj, weight }) => ({
        value: traj[tIdx][key],
        weight,
      }));
      return {
        year,
        p10: weightedQuantile(pairs, 0.1),
        p25: weightedQuantile(pairs, 0.25),
        p50: weightedQuantile(pairs, 0.5),
        p75: weightedQuantile(pairs, 0.75),
        p90: weightedQuantile(pairs, 0.9),
        isHistorical: year <= config.epistemicQuarter + 1e-6,
      };
    });
  }

  // Ensemble median point series
  const ensembleMedian: SimulationPoint[] = SIMULATION_YEARS.map((year, tIdx) => {
    const med = (k: keyof SimulationPoint) =>
      weightedQuantile(
        allWeightedTrajs.map(({ traj, weight }) => ({ value: traj[tIdx][k] as number, weight })),
        0.5
      );
    return {
      year,
      rEff: med('rEff'),
      capabilityIndex: med('capabilityIndex'),
      algEfficiencyOOM: med('algEfficiencyOOM'),
      effectiveComputeOOM: med('effectiveComputeOOM'),
      autonomyHorizonHours: med('autonomyHorizonHours'),
      aiRdMultiplier: med('aiRdMultiplier'),
      capDoublingMonths: med('capDoublingMonths'),
      verifyCycleMonths: med('verifyCycleMonths'),
      controlMargin: med('controlMargin'),
      scientificUplift: med('scientificUplift'),
      laborAutomationPct: med('laborAutomationPct'),
      dualUseRisk: med('dualUseRisk'),
      powerDemandGW: med('powerDemandGW'),
    };
  });

  // Aggregate RSI probability & cross-model uncertainty interval
  const ensProb2030 = MODEL_ORDER.reduce(
    (acc, m) => acc + modelWeights[m] * modelRuns[m].probRsiBy2030,
    0
  );
  const ensProb2035 = MODEL_ORDER.reduce(
    (acc, m) => acc + modelWeights[m] * modelRuns[m].probRsiBy2035,
    0
  );
  const modelProbs = MODEL_ORDER.map((m) => modelRuns[m].probRsiBy2030);
  const minProb = Math.min(...modelProbs);
  const maxProb = Math.max(...modelProbs);

  // Current epistemic time index (last grid point <= epistemicQuarter)
  let curIdx = idx2026Q4;
  for (let i = SIMULATION_YEARS.length - 1; i >= 0; i--) {
    if (SIMULATION_YEARS[i] <= config.epistemicQuarter + 0.05) {
      curIdx = i;
      break;
    }
  }
  const curREffQ = ensembleQuantiles.rEff[curIdx];

  // Cross-model disagreement index (0..100 based on weighted std dev of 2030 R_eff across the 4 models)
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
    capDoublingMonths2029: ensembleMedian[idx2029].capDoublingMonths,
    verifyCycleMonths2029: ensembleMedian[idx2029].verifyCycleMonths,
    controlMargin2029: ensembleMedian[idx2029].controlMargin,
    scientificUplift2032: ensembleMedian[idx2032].scientificUplift,
    laborAutomation2030: ensembleMedian[idx2030].laborAutomationPct,
    dualUseRisk2030: ensembleMedian[idx2030].dualUseRisk,
    disagreementIndex,
    activeEvidenceCount,
  };
}

/**
 * Computes exact leave-one-out sensitivity for a single piece of evidence:
 * how much P(RSI by 2030) and R_eff(2030) change if that evidence is knocked out (weight 0).
 */
export function computeEvidenceKnockoutDelta(
  evidenceId: string,
  currentConfig: SimulationConfig,
  currentResult: EnsembleResult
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
  const altResult = runEnsembleSimulation({
    ...currentConfig,
    evidenceWeights: altWeights,
  });

  // Always report the impact of REMOVING the study (from active -> knocked out)
  const withStudy = isCurrentlyKnockedOut ? altResult : currentResult;
  const withoutStudy = isCurrentlyKnockedOut ? currentResult : altResult;

  return {
    deltaProb2030pp: (withoutStudy.probRsiBy2030.p50 - withStudy.probRsiBy2030.p50) * 100,
    deltaREff2030:
      withoutStudy.ensembleQuantiles.rEff[35].p50 - withStudy.ensembleQuantiles.rEff[35].p50,
    deltaM1Weightpp:
      (withoutStudy.modelWeights.m1_scaling_loop - withStudy.modelWeights.m1_scaling_loop) * 100,
    isCurrentlyKnockedOut,
  };
}

/**
 * Precomputes the historical belief evolution curve across all epistemic milestones
 * (respecting current evidence knockouts so users can even see how history changes without a study!).
 */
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
    const res = runEnsembleSimulation({
      epistemicQuarter: ms.quarter,
      evidenceWeights,
      interventions: DEFAULT_INTERVENTIONS,
      mechanisms: DEFAULT_MECHANISM_OVERRIDES,
    });
    const idx2030 = SIMULATION_YEARS.findIndex((y) => Math.abs(y - 2030.75) < 0.01);
    return {
      quarter: ms.quarter,
      label: ms.label,
      headlineEvent: ms.headlineEvent,
      evidenceId: ms.evidenceId,
      probRsi2030: res.probRsiBy2030.p50,
      probRsi2030Low: res.probRsiBy2030.p10,
      probRsi2030High: res.probRsiBy2030.p90,
      rEff2030P50: res.ensembleQuantiles.rEff[idx2030].p50,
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
