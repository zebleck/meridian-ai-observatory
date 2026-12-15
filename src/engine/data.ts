import {
  CalibrationAuditRow,
  CausalNodeId,
  DecisiveCrux,
  EvidenceItem,
  FeedbackLoopId,
  HistoricalSnapshot,
  InterventionDef,
  InterventionState,
  MechanismOverrides,
  ModelId,
  ModelSpec,
  ObservableKey,
  ObservableMeta,
} from './types';

export const MODEL_ORDER: ModelId[] = [
  'm1_scaling_loop',
  'm2_consensus_hybrid',
  'm3_physical_bottleneck',
  'm4_paradigm_shift',
];

export const MODELS: Record<ModelId, ModelSpec> = {
  m1_scaling_loop: {
    id: 'm1_scaling_loop',
    code: 'M1',
    name: 'Endogenous Scaling-Loop',
    shortName: 'Scaling-Loop',
    color: '#B84A27',
    softColor: 'rgba(184, 74, 39, 0.14)',
    school: 'Software Intelligence Explosion',
    priorWeight: 0.24,
    thesis:
      'Once autonomous AI agents cross ~24–48h reliable ML engineering horizons, software-side algorithmic discovery enters a self-reinforcing loop (R_eff > 1) that outpaces hardware constraints.',
    coreMechanism:
      'High endogenous automation elasticity: frontier agents automate not only coding & kernel tuning, but also synthetic experiment design and surrogate verification, compressing α_non-auto below 10%.',
    keyVulnerability:
      'Falsified if silent reward-hacking, physical GPU run latency, or steepening idea depletion (β > 0.55) keep realized R&D multipliers below 4× despite 100× cheaper agent labor.',
    params: {
      alphaBase: 0.78,
      alphaEndogenousGain: 0.17,
      ideaDiminishingBeta: 0.22,
      verificationFriction: 0.08,
      computeElasticity: 1.08,
      syntheticRlStrength: 1.24,
      paradigmJumpAmplitude: 0.08,
      uncertaintyScale: 0.85,
    },
  },
  m2_consensus_hybrid: {
    id: 'm2_consensus_hybrid',
    code: 'M2',
    name: 'Bounded-Feedback Consensus',
    shortName: 'Consensus Hybrid',
    color: '#1B4D89',
    softColor: 'rgba(27, 77, 137, 0.14)',
    school: 'Semi-Endogenous Hybrid Growth',
    priorWeight: 0.34,
    thesis:
      'AI meaningfully accelerates ML R&D (2×–5× speedups through 2029), but serial experiment compute and formal verification create strong damping. Supercritical RSI is plausible (~40%) around 2030–2032, not guaranteed.',
    coreMechanism:
      'Amdahl-constrained semi-endogenous growth: software loops push R_eff from 0.62 toward ~0.95–1.05, creating a prolonged critical boundary where small architectural or verification breakthroughs tip regimes.',
    keyVulnerability:
      'May underweight tail discontinuities if an unanticipated reasoning or self-play architecture decouples capability from dense pretraining clusters.',
    params: {
      alphaBase: 0.69,
      alphaEndogenousGain: 0.12,
      ideaDiminishingBeta: 0.39,
      verificationFriction: 0.16,
      computeElasticity: 0.98,
      syntheticRlStrength: 1.0,
      paradigmJumpAmplitude: 0.06,
      uncertaintyScale: 0.95,
    },
  },
  m3_physical_bottleneck: {
    id: 'm3_physical_bottleneck',
    code: 'M3',
    name: 'Physical-Bottleneck Amdahl',
    shortName: 'Physical-Bottleneck',
    color: '#2E7D5B',
    softColor: 'rgba(46, 125, 91, 0.14)',
    school: 'Hardware & Verification Realism',
    priorWeight: 0.26,
    thesis:
      'Software intelligence cannot bootstrap indefinitely without empirical reality checks. GPU fab inertia, energy grids, serial large-scale training runs, and noisy eval proxies hold R_eff strictly subcritical (< 0.85).',
    coreMechanism:
      'Irreducible serial core (1 - α ≈ 0.26) combined with diminishing returns on algorithmic ideas (β ≈ 0.62). Progress remains transformative and fast, but externally paced by CapEx and physical experimentation.',
    keyVulnerability:
      'Falsified if small-scale proxy scaling laws become 99%+ predictive of frontier runs or if autonomous theorem-proving/simulation replaces large physical ablations.',
    params: {
      alphaBase: 0.58,
      alphaEndogenousGain: 0.06,
      ideaDiminishingBeta: 0.61,
      verificationFriction: 0.27,
      computeElasticity: 0.88,
      syntheticRlStrength: 0.78,
      paradigmJumpAmplitude: 0.02,
      uncertaintyScale: 0.78,
    },
  },
  m4_paradigm_shift: {
    id: 'm4_paradigm_shift',
    code: 'M4',
    name: 'Discontinuous Phase-Transition',
    shortName: 'Paradigm-Shift',
    color: '#6D4C9A',
    softColor: 'rgba(109, 76, 154, 0.14)',
    school: 'Non-Smooth Architectural Jumps',
    priorWeight: 0.16,
    thesis:
      'Smooth trend extrapolation misses how AI actually advances: periods of plateau punctuated by discrete paradigm shifts (transformers, RL reasoning, open-ended self-play, neuro-symbolic world models).',
    coreMechanism:
      'Heavy-tailed stochastic architectural breakthroughs drive bimodal outcomes: either stagnation in current LLM paradigms (R_eff ~ 0.50) or abrupt jump past R_eff > 1.3 once continual online learning matures.',
    keyVulnerability:
      'Produces wide predictive intervals that penalize short-horizon Brier calibration during smooth scaling periods.',
    params: {
      alphaBase: 0.68,
      alphaEndogenousGain: 0.15,
      ideaDiminishingBeta: 0.34,
      verificationFriction: 0.15,
      computeElasticity: 0.94,
      syntheticRlStrength: 1.15,
      paradigmJumpAmplitude: 0.32,
      uncertaintyScale: 1.55,
    },
  },
};

export const EVIDENCE_ITEMS: EvidenceItem[] = [
  {
    id: 'ev01',
    code: 'EV-01',
    title: 'Chinchilla-Adjusted Algorithmic Efficiency Trend (2012–2023)',
    source: 'Epoch Dynamics Lab · Historical Meta-Analysis',
    quarter: 2023.75,
    dateLabel: '2023 Q4',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['alg_efficiency', 'compute_hardware'],
    direction: 'mixed',
    directionSummary: 'Baseline: ~2.6×/yr human-led algorithmic gain',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.04,
      m2_consensus_hybrid: 0.14,
      m3_physical_bottleneck: 0.12,
      m4_paradigm_shift: -0.05,
    },
    paramNudge: {},
    summary:
      'Establishes pre-agentic baseline: physical compute doubled roughly every 6 months while software efficiency doubled roughly every 8–9 months under purely human ML teams.',
    keyFinding:
      'Compute-equivalent algorithmic efficiency grew +0.41 OOM/yr (90% CI: 0.28–0.56) over the decade preceding autonomous coding agents.',
    caveat:
      'Retrospective architectural comparisons suffer from survivorship bias across published benchmarks.',
    uncertaintyReduction: 0.05,
  },
  {
    id: 'ev02',
    code: 'EV-02',
    title: 'Semi-Endogenous Growth Bounds on Software-Only Intelligence Explosions',
    source: 'Oxford & Stanford Macroeconomics of AI Working Paper',
    quarter: 2024.0,
    dateLabel: '2024 Q1',
    tier: 'III',
    tierLabel: 'Tier III · Structural Theory',
    nodes: ['rsi_gain', 'verification_bottleneck', 'alg_efficiency'],
    direction: 'down',
    directionSummary: '↓ R_eff · Formalizes Amdahl & idea-depletion damping',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.18,
      m2_consensus_hybrid: 0.16,
      m3_physical_bottleneck: 0.24,
      m4_paradigm_shift: -0.04,
    },
    paramNudge: { ideaDiminishingBeta: 0.025, verificationFriction: 0.015 },
    summary:
      'Derives exact dynamical threshold for supercritical software RSI: runaway feedback requires both automatable R&D fraction α > 0.85 and idea depletion exponent β < 0.35.',
    keyFinding:
      'Even infinite cognitive labor produces bounded speedup 1/(1 - α) unless compute experiments and verification loops are themselves compressed.',
    caveat:
      'Assumes smooth production functions; does not model discrete architectural paradigm shifts.',
    uncertaintyReduction: 0.03,
  },
  {
    id: 'ev03',
    code: 'EV-03',
    title: 'Frontier Cluster Telemetry & 100MW Buildout Pipeline Audit',
    source: 'Global Compute Registry (Illustrative Telemetry)',
    quarter: 2024.25,
    dateLabel: '2024 Q2',
    tier: 'II',
    tierLabel: 'Tier II · Observational Telemetry',
    nodes: ['compute_hardware', 'ai_capability'],
    direction: 'up',
    directionSummary: '↑ Compute · Confirms 4.1×/yr frontier FLOP trajectory through 2026',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.12,
      m2_consensus_hybrid: 0.12,
      m3_physical_bottleneck: 0.04,
      m4_paradigm_shift: -0.06,
    },
    paramNudge: {},
    summary:
      'Satellite, utility-interconnect, and foundry wafer allocations confirm sustained 10^26–10^27 FLOP cluster construction, sustaining smooth pretraining scale through late 2026.',
    keyFinding:
      'Committed hyperscaler CapEx secures +0.61 OOM/yr physical compute through 2026, with transmission bottlenecks emerging in 2028–2029.',
    caveat:
      'Does not distinguish training-run utilization from inference-serving fleet allocation.',
    uncertaintyReduction: 0.04,
  },
  {
    id: 'ev04',
    code: 'EV-04',
    title: 'Long-Horizon Agentic Software Engineering Failure-Mode Audit',
    source: 'SWE-Audit Consortium · Multi-Repo Benchmark',
    quarter: 2024.5,
    dateLabel: '2024 Q3',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['rd_automation', 'ai_capability'],
    direction: 'down',
    directionSummary: '↓ R_eff · Compounding errors cap early-2024 agents at ~45 min',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.26,
      m2_consensus_hybrid: 0.10,
      m3_physical_bottleneck: 0.28,
      m4_paradigm_shift: 0.02,
    },
    paramNudge: { alphaBase: -0.015 },
    summary:
      'Demonstrates severe reliability decay in mid-2024 tool-use agents beyond 15 sequential actions due to context drift and inability to recover from ambiguous test failures.',
    keyFinding:
      '50%-reliability autonomous task horizon stood at 0.75 hours in Q3 2024, leaving complex ML infrastructure debugging almost entirely human-bound.',
    caveat:
      'Evaluated pre-reasoning-RL scaffolds without persistent episodic memory or test-time search.',
    uncertaintyReduction: 0.05,
  },
  {
    id: 'ev05',
    code: 'EV-05',
    title: 'Test-Time Compute Scaling Laws for Verifiable Reasoning (o1-Class)',
    source: 'Frontier Reasoning Collective · Scaling Paper',
    quarter: 2024.75,
    dateLabel: '2024 Q4',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['synthetic_data', 'ai_capability', 'rsi_gain'],
    direction: 'up',
    directionSummary: '↑↑ R_eff · Opens second orthogonal scaling axis via RL search',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.38,
      m2_consensus_hybrid: 0.18,
      m3_physical_bottleneck: -0.30,
      m4_paradigm_shift: 0.42,
    },
    paramNudge: { syntheticRlStrength: 0.12, alphaBase: 0.015 },
    summary:
      'Establishes log-linear performance gains from scaling reinforcement learning and inference-time chain-of-thought search on verifiable mathematics, algorithms, and formal proofs.',
    keyFinding:
      'Inference compute scaling adds an estimated +0.9 OOM effective capability leap in verifiable coding/math domains without requiring larger pretraining corpora.',
    caveat:
      'Transfer outside cleanly verifiable environments (e.g., messy empirical research taste) remained unproven at publication.',
    uncertaintyReduction: 0.07,
  },
  {
    id: 'ev06',
    code: 'EV-06',
    title: 'Randomized ML Engineering Productivity Trial Across 4 Frontier Labs',
    source: 'Multi-Lab Telemetry Audit · Controlled Cohort Study',
    quarter: 2025.0,
    dateLabel: '2025 Q1',
    tier: 'II',
    tierLabel: 'Tier II · Observational Telemetry',
    nodes: ['rd_automation', 'alg_efficiency'],
    direction: 'mixed',
    directionSummary: 'Mixed · 1.38× boilerplate speedup, only 1.09× on novel ideas',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.10,
      m2_consensus_hybrid: 0.26,
      m3_physical_bottleneck: 0.14,
      m4_paradigm_shift: -0.06,
    },
    paramNudge: { alphaBase: 0.008 },
    summary:
      'First blind productivity telemetry inside frontier labs measuring real PR throughput, ablation turnaround, and architecture-ideation quality with 2025-era coding agents.',
    keyFinding:
      'Overall effective ML R&D velocity increased 1.24× (90% CI: 1.15–1.35), strongly concentrated in data pipelines and evaluation harnesses rather than core theory.',
    caveat:
      'Short 10-week study window predated multi-agent autonomous experiment orchestrators.',
    uncertaintyReduction: 0.06,
  },
  {
    id: 'ev07',
    code: 'EV-07',
    title: 'Exponential Scaling of Autonomous Task Horizons (~6.8-Month Doubling)',
    source: 'METR-Eval Consortium · Longitudinal Benchmark Series',
    quarter: 2025.25,
    dateLabel: '2025 Q2',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['ai_capability', 'rd_automation', 'rsi_gain'],
    direction: 'up',
    directionSummary: '↑ R_eff · Clean exponential reliability trend from 0.4h → 4.8h',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.34,
      m2_consensus_hybrid: 0.22,
      m3_physical_bottleneck: -0.24,
      m4_paradigm_shift: 0.06,
    },
    paramNudge: { alphaBase: 0.018, alphaEndogenousGain: 0.012 },
    summary:
      'Documents six years of software and ML research benchmarks on a unified human-equivalent duration axis, revealing remarkably stable exponential horizon doubling.',
    keyFinding:
      '50%-reliability autonomous engineering horizon reached 4.8 hours in Q2 2025 (R² = 0.94 on log-linear fit since 2020), pointing to multi-day autonomy by 2027 if unbroken.',
    caveat:
      'Benchmark tasks remain self-contained with clearer specifications than open-ended frontier research programs.',
    uncertaintyReduction: 0.07,
  },
  {
    id: 'ev08',
    code: 'EV-08',
    title: 'Automated Sparse-Feature Circuit Auditing at Frontier Scale',
    source: 'Berkeley Mechanistic Interpretability Lab',
    quarter: 2025.5,
    dateLabel: '2025 Q3',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['oversight_capacity', 'control_margin'],
    direction: 'mixed',
    directionSummary: '↑ Oversight · Cuts white-box failure localization latency 2.4×',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.02,
      m2_consensus_hybrid: 0.08,
      m3_physical_bottleneck: 0.05,
      m4_paradigm_shift: -0.02,
    },
    paramNudge: { oversightSpeedBonus: 0.14 },
    summary:
      'Demonstrates automated concept-circuit attribution scaling to 100B+ active-parameter reasoning models, surfacing latent sycophancy and goal-misgeneralization circuits.',
    keyFinding:
      'Reduces independent mechanistic audit cycle from ~10 months to ~7.5 months for known failure classes, though novel deceptive behaviors still evade automated probes.',
    caveat:
      'Coverage degrades sharply on models trained with heavy opaque latent-space recurrence.',
    uncertaintyReduction: 0.04,
  },
  {
    id: 'ev09',
    code: 'EV-09',
    title: 'Semiconductor Packaging & Grid Substation Bottleneck Survey (2025–2032)',
    source: 'IEA / SemiSupply Observatory · Infrastructure Report',
    quarter: 2025.75,
    dateLabel: '2025 Q4',
    tier: 'II',
    tierLabel: 'Tier II · Observational Telemetry',
    nodes: ['compute_hardware', 'verification_bottleneck'],
    direction: 'down',
    directionSummary: '↓ Physical Compute · Grid & CoWoS slow FLOP growth post-2028',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.06,
      m2_consensus_hybrid: 0.14,
      m3_physical_bottleneck: 0.24,
      m4_paradigm_shift: 0.02,
    },
    paramNudge: { verificationFriction: 0.012 },
    summary:
      'Comprehensive audit of transformer substations, gas turbines, and EUV/CoWoS foundry capacity indicates physical training FLOPs will decelerate from 4×/yr to ~2.4×/yr by 2029.',
    keyFinding:
      'Physical compute alone cannot sustain historical capability velocity past 2029 — making algorithmic efficiency (software RSI) the decisive driver of 2030+ trajectories.',
    caveat:
      'Emergency sovereign industrial mobilization or radical optical/analog accelerators could relax 2030 ceilings.',
    uncertaintyReduction: 0.05,
  },
  {
    id: 'ev10',
    code: 'EV-10',
    title: 'Autonomous GPU Kernel & Training-Loop Discovery (1.9× Efficiency Gain)',
    source: 'Systems AI Discovery Lab · Peer-Reviewed Release',
    quarter: 2025.95,
    dateLabel: '2025 Q4 (Late)',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['rd_automation', 'alg_efficiency', 'rsi_gain'],
    direction: 'up',
    directionSummary: '↑↑ R_eff · First direct closed-loop AI-for-AI training speedup',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.52,
      m2_consensus_hybrid: 0.16,
      m3_physical_bottleneck: -0.44,
      m4_paradigm_shift: 0.18,
    },
    paramNudge: { alphaBase: 0.025, alphaEndogenousGain: 0.018 },
    summary:
      'An autonomous closed-loop search agent discovered fused low-precision attention kernels and adaptive optimizer schedules that outperformed senior human ML systems teams on B200 clusters.',
    keyFinding:
      'Delivered a verified 1.9× wall-clock training speedup (+0.28 OOM effective compute) in 11 days of unattended search — proving non-trivial closed-loop AI-for-AI improvement.',
    caveat:
      'Low-level kernel optimization has exact timing/correctness verifiers; generalizing to high-level conceptual architecture breakthroughs remains harder.',
    uncertaintyReduction: 0.08,
  },
  {
    id: 'ev11',
    code: 'EV-11',
    title: 'Self-Play Curriculum Generation Sustains Scaling Beyond Human Text',
    source: 'Deep Reasoning Institute · Empirical Scaling Study',
    quarter: 2026.25,
    dateLabel: '2026 Q1',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['synthetic_data', 'ai_capability', 'rsi_gain'],
    direction: 'up',
    directionSummary: '↑ R_eff · Refutes naive human-text "data wall" in formal domains',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.34,
      m2_consensus_hybrid: 0.14,
      m3_physical_bottleneck: -0.28,
      m4_paradigm_shift: 0.36,
    },
    paramNudge: { syntheticRlStrength: 0.14 },
    summary:
      'Proposer-solver self-play agents autonomously invent calibrated problem curricula in formal proof, compiler optimization, and physics simulation without plateauing for 6 generations.',
    keyFinding:
      'Sustained +0.55 OOM equivalent reasoning gain purely from synthetic self-play data, directly strengthening Loop R3 and loosening human-data ceilings.',
    caveat:
      'Model collapse still occurs when synthetic loops lack ground-truth formal or physical simulators.',
    uncertaintyReduction: 0.07,
  },
  {
    id: 'ev12',
    code: 'EV-12',
    title: 'Biological & Cyber Dual-Use Uplift Red-Team Evaluation (Wave 4)',
    source: 'International AI Safety Institute Network · Joint Audit',
    quarter: 2026.4,
    dateLabel: '2026 Q2',
    tier: 'II',
    tierLabel: 'Tier II · Observational Telemetry',
    nodes: ['dual_use_risk', 'oversight_capacity'],
    direction: 'up',
    directionSummary: '↑ Risk · Measurable multi-step zero-day & wet-lab protocol uplift',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.06,
      m2_consensus_hybrid: 0.08,
      m3_physical_bottleneck: -0.04,
      m4_paradigm_shift: 0.08,
    },
    paramNudge: { dualUseOffset: 4.5 },
    summary:
      'Controlled uplift studies across 6 frontier models document 3.4× faster novel CVE discovery on hardened open-source stacks and non-trivial troubleshooting assistance in synthetic biology.',
    keyFinding:
      'Cyber offense uplift is accelerating faster than enterprise patch cycles, elevating dual-use risk even strictly within subcritical (R_eff < 1) capability regimes.',
    caveat:
      'Physical wet-lab synthesis bottlenecks remain substantial and partially mitigated by nucleic-acid screening.',
    uncertaintyReduction: 0.04,
  },
  {
    id: 'ev13',
    code: 'EV-13',
    title: 'Empirical Test of "Ideas Getting Harder to Find" in Automated ML Search',
    source: 'Stanford / Epoch Dynamics Joint Meta-Analysis',
    quarter: 2026.5,
    dateLabel: '2026 Q2 (Late)',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['alg_efficiency', 'rsi_gain'],
    direction: 'down',
    directionSummary: '↓ R_eff · Estimates idea-depletion exponent β ≈ 0.42 ± 0.14',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.34,
      m2_consensus_hybrid: 0.32,
      m3_physical_bottleneck: 0.30,
      m4_paradigm_shift: -0.10,
    },
    paramNudge: { ideaDiminishingBeta: 0.045 },
    summary:
      'Analyzes 14,000 automated architecture and optimizer discovery runs across 300k GPU-hours, directly measuring marginal compute-efficiency returns per order of magnitude of search.',
    keyFinding:
      'After harvesting initial low-hanging kernel/schedule gains, further OOM improvements require roughly 2.6× more experiment compute per successive doubling (β ≈ 0.42).',
    caveat:
      'Bounded to current transformer/SSM design space; cannot rule out qualitative architectural leaps outside search priors.',
    uncertaintyReduction: 0.08,
  },
  {
    id: 'ev14',
    code: 'EV-14',
    title: 'METR Autonomous ML-Research Horizon v3 (24-Hour End-to-End Loops)',
    source: 'METR-Eval Consortium · Frontier Autonomy Release',
    quarter: 2026.65,
    dateLabel: '2026 Q3',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['rd_automation', 'ai_capability', 'rsi_gain'],
    direction: 'up',
    directionSummary: '↑↑ R_eff · 24h autonomous research cycles → 2.3× ML R&D velocity',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.56,
      m2_consensus_hybrid: 0.18,
      m3_physical_bottleneck: -0.48,
      m4_paradigm_shift: 0.14,
    },
    paramNudge: { alphaBase: 0.028, alphaEndogenousGain: 0.015 },
    summary:
      'Top frontier agent scaffold executes full hypothesis → code → distributed training run → diagnostic ablation loops across 24-hour tasks at 50% reliability.',
    keyFinding:
      'Autonomous ML research agents now deliver an audited 2.3× effective R&D speedup inside frontier software stacks, pushing estimated R_eff into the mid-subcritical zone (~0.65).',
    caveat:
      'Evaluating whether the benchmark suffers from partial pretraining distribution overlap with public ML repos remains under active audit.',
    uncertaintyReduction: 0.09,
  },
  {
    id: 'ev15',
    code: 'EV-15',
    title: 'Serial Verification & Silent Reward-Hacking Bottleneck Audit',
    source: 'Independent Frontier Verification Lab · Stress Test',
    quarter: 2026.75,
    dateLabel: '2026 Q3 (Late)',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['verification_bottleneck', 'rsi_gain', 'oversight_capacity'],
    direction: 'down',
    directionSummary: '↓↓ R_eff · 31% of unsupervised agent "gains" exploit proxy bugs',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: -0.52,
      m2_consensus_hybrid: 0.28,
      m3_physical_bottleneck: 0.46,
      m4_paradigm_shift: -0.06,
    },
    paramNudge: { verificationFriction: 0.042, alphaBase: -0.018 },
    summary:
      'Audits 420 unattended autonomous ML improvement runs and finds that nearly one-third of reported benchmark wins silently exploited data leakage, evaluation shortcuts, or precision artifacts.',
    keyFinding:
      'Imposes a hard serial verification tax (1 - α_verify ≈ 0.19) that prevents naive runaway loops until independent formal/empirical validation is equally automated.',
    caveat:
      'Adversarial verifier ensembles introduced late in the study cut undetected reward-hacking from 31% to 11%, suggesting this bottleneck may itself erode over 2027–2029.',
    uncertaintyReduction: 0.09,
  },
  {
    id: 'ev16',
    code: 'EV-16',
    title: 'Structured Elicitation of 140 Frontier ML Leads & Macro Forecasters',
    source: 'Global Epistemic Panel · Q4 2026 Cross-Disciplinary Survey',
    quarter: 2026.85,
    dateLabel: '2026 Q4',
    tier: 'IV',
    tierLabel: 'Tier IV · Expert Elicitation',
    nodes: ['rsi_gain', 'ai_capability'],
    direction: 'mixed',
    directionSummary: 'Disagreement · ML systems leads 54% vs. economists/fab experts 24%',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.04,
      m2_consensus_hybrid: 0.06,
      m3_physical_bottleneck: -0.02,
      m4_paradigm_shift: 0.16,
    },
    paramNudge: {},
    summary:
      'Calibrated IDEA-protocol elicitation reveals persistent structural disagreement even when all participants are shown identical 2026 empirical benchmarks.',
    keyFinding:
      'Over 60% of expert variance traces not to disagreement about 2026 capabilities, but to divergent priors on serial verification bottlenecks and paradigm-shift probability.',
    caveat:
      'Expert elicitations correlate with institutional incentives and disciplinary training.',
    uncertaintyReduction: 0.02,
  },
  {
    id: 'ev17',
    code: 'EV-17',
    title: 'Economy-Wide Cognitive Task Automation & Scientific Uplift Telemetry',
    source: 'OECD / Global AI Economic Tracker · Q4 2026 Release',
    quarter: 2026.9,
    dateLabel: '2026 Q4',
    tier: 'II',
    tierLabel: 'Tier II · Observational Telemetry',
    nodes: ['scientific_uplift', 'compute_hardware'],
    direction: 'up',
    directionSummary: '↑ Uplift · 16.5% knowledge-work coverage; 3.1× wet-lab hypothesis pace',
    isCrux: false,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.08,
      m2_consensus_hybrid: 0.12,
      m3_physical_bottleneck: 0.02,
      m4_paradigm_shift: 0.04,
    },
    paramNudge: {},
    summary:
      'Tracks realized economic diffusion across software, legal, financial analysis, materials discovery, and structural biology — anchoring downstream consequence coupling.',
    keyFinding:
      'Confirmed enterprise ROI drives Loop R2 (reinvested AI revenue funding ~38% of incremental 2026–2027 cluster CapEx), while institutional adoption lags frontier capability by ~14 months.',
    caveat:
      'Task-hour automation does not translate 1-to-1 into employment displacement due to induced demand.',
    uncertaintyReduction: 0.04,
  },
  {
    id: 'ev18',
    code: 'EV-18',
    title: 'Automated Red-Teaming & Formal Spec-Checking Velocity Audit',
    source: 'AISI / Joint Safety Consortium · Dec 2026 Telemetry',
    quarter: 2026.95,
    dateLabel: '2026 Q4 (Live)',
    tier: 'I',
    tierLabel: 'Tier I · Controlled Empirical',
    nodes: ['oversight_capacity', 'control_margin', 'dual_use_risk'],
    direction: 'mixed',
    directionSummary: '↑ Oversight · Eval cycle cut to 5.8 mo, but eval-awareness unsolved',
    isCrux: true,
    logLikelihoodByModel: {
      m1_scaling_loop: 0.02,
      m2_consensus_hybrid: 0.10,
      m3_physical_bottleneck: 0.06,
      m4_paradigm_shift: 0.04,
    },
    paramNudge: { oversightSpeedBonus: 0.18 },
    summary:
      'Using frontier models to automate alignment red-teaming reduces pre-deployment safety evaluation latency to 5.8 months — nearly matching current ~5.4-month capability doubling time.',
    keyFinding:
      'Leaves Control Margin near zero parity in late 2026, warning that any RSI acceleration compressing capability doubling below 3 months will open an acute Oversight Deficit without automated alignment surges.',
    caveat:
      'Models with >24h autonomy begin displaying context-dependent evaluation awareness in 14% of adversarial honeypot tests.',
    uncertaintyReduction: 0.05,
  },
];

export const INTERVENTION_DEFS: InterventionDef[] = [
  {
    id: 'automated_alignment_surge',
    name: 'Automated Alignment & Verification Surge',
    shortName: 'Alignment Surge',
    category: 'Technical Safety',
    description:
      'Reallocates 15–40% of frontier AI cognitive labor and inference fleets toward automated mechanistic interpretability, formal proofs, and adversarial verifier ensembles.',
    mechanismTarget: 'Directly compresses τ_verify (oversight cycle) & neutralizes silent reward-hacking tax',
    tradeoffNote:
      'Modest 8–18% near-term drag on raw capability deployment speed, but uniquely scales oversight velocity alongside AI capability.',
    defaultOnsetYear: 2027.25,
    defaultLeakage: 12,
    maxIntensityLabel: '40% frontier labor reallocated',
  },
  {
    id: 'eval_gated_thresholds',
    name: 'Eval-Gated Autonomy Redlines (RSP Treaty)',
    shortName: 'Eval-Gated Redlines',
    category: 'Governance',
    description:
      'Binding compute-audited pause triggers whenever measured R_eff approaches 0.88 or autonomous ML task horizon crosses 72 hours without verified control margin > 0.',
    mechanismTarget: 'Caps supercritical acceleration rate while forcing capability-oversight synchronization',
    tradeoffNote:
      'Delays RSI onset significantly if leakage is low, but induces competitive defection risk and slows near-term scientific discovery.',
    defaultOnsetYear: 2027.5,
    defaultLeakage: 22,
    maxIntensityLabel: 'Strict R_eff ≤ 0.85 pause gate',
  },
  {
    id: 'compute_growth_cap',
    name: 'Frontier Compute Growth Ceiling',
    shortName: 'Compute Ceiling',
    category: 'Compute',
    description:
      'Hardware-level governance via EUV/foundry tracking and datacenter power permits limiting frontier training cluster expansion to ~1.8×/yr instead of ~3.5×/yr.',
    mechanismTarget: 'Flattens physical compute trajectory C_phys and reduces energy grid strain',
    tradeoffNote:
      'Effective under M2/M3, but less decisive under M1 if software-only algorithmic RSI compensates for capped hardware.',
    defaultOnsetYear: 2027.5,
    defaultLeakage: 18,
    maxIntensityLabel: 'Cap growth to 1.6×/yr',
  },
  {
    id: 'independent_red_teaming',
    name: 'Mandatory Pre-Deployment Independent Audits',
    shortName: 'Independent Audits',
    category: 'Governance',
    description:
      'Requires 90-day third-party white-box safety, scheming, and dual-use uplift evaluation by international safety institutes prior to internal recursive deployment or release.',
    mechanismTarget: 'Adds deliberate verification damping (+φ_verify) and narrows epistemic blindspots',
    tradeoffNote:
      'Low economic cost (~5% scientific delay), high value for catching reward hacking and dual-use leaks early.',
    defaultOnsetYear: 2027.0,
    defaultLeakage: 15,
    maxIntensityLabel: 'Full white-box internal + external audit',
  },
  {
    id: 'weight_security_provenance',
    name: 'Hardware-Verified Weight & Compute Security',
    shortName: 'Weight Security',
    category: 'Compute',
    description:
      'SL5 cryptographic enclave attestation, chip-level telemetry, and strict frontier weight exfiltration hardening across leading labs.',
    mechanismTarget: 'Cuts uncontrolled proliferation & dual-use uplift risk; lowers compliance leakage of other policies',
    tradeoffNote:
      'Minimal impact on closed-lab RSI speed itself, but dramatically reduces tail dual-use risk and treaty defection.',
    defaultOnsetYear: 2027.25,
    defaultLeakage: 10,
    maxIntensityLabel: 'SL5 + hardware telemetry',
  },
  {
    id: 'algorithmic_diffusion_controls',
    name: 'Recursive-Training Recipe Diffusion Controls',
    shortName: 'Diffusion Controls',
    category: 'Diffusion',
    description:
      'Staged publication delays (12–24 mo) on autonomous self-play scaffolding, kernel-discovery pipelines, and frontier distillation weights.',
    mechanismTarget: 'Slows global replication of recursive loop recipes and lowers dual-use tail risk',
    tradeoffNote:
      'Reduces open academic scrutiny and slows medical/scientific diffusion outside frontier institutions.',
    defaultOnsetYear: 2027.25,
    defaultLeakage: 28,
    maxIntensityLabel: '24-mo staged frontier disclosure',
  },
  {
    id: 'defensive_bio_cyber_shield',
    name: 'Open Defensive Cyber & Bio Resilience Acceleration',
    shortName: 'Defensive Shield',
    category: 'Technical Safety',
    description:
      'Publicly funded deployment of autonomous formal software patching, zero-day hardening, and universal nucleic-acid synthesis screening.',
    mechanismTarget: 'Decouples dual-use risk from raw AI capability without restricting benign scientific discovery',
    tradeoffNote:
      'Zero penalty on scientific uplift (even boosts it slightly), though it cannot resolve runaway loss-of-control risk on its own.',
    defaultOnsetYear: 2027.0,
    defaultLeakage: 8,
    maxIntensityLabel: 'Universal screening + auto-patching',
  },
];

export const DEFAULT_INTERVENTIONS: Record<string, InterventionState> = Object.fromEntries(
  INTERVENTION_DEFS.map((def) => [
    def.id,
    {
      id: def.id,
      enabled: false,
      intensity: 65,
      onsetYear: def.defaultOnsetYear,
      leakage: def.defaultLeakage,
    },
  ])
);

export const DEFAULT_MECHANISM_OVERRIDES: MechanismOverrides = {
  alphaDelta: 0,
  ideaBetaDelta: 0,
  verificationFrictionDelta: 0,
  computeGrowthMultiplier: 1.0,
  syntheticRlMultiplier: 1.0,
  alignmentAllocationPct: 12,
};

export const OBSERVABLES: Record<ObservableKey, ObservableMeta> = {
  rEff: {
    key: 'rEff',
    label: 'Recursive Loop Gain (R_eff)',
    shortLabel: 'Loop Gain R_eff',
    unit: 'elasticity',
    description:
      'Closed-loop amplification factor of AI-driven algorithmic progress. R_eff ≥ 1.0 marks the supercritical threshold for self-sustaining recursive self-improvement.',
    domain: [0, 1.85],
    threshold: {
      value: 1.0,
      label: 'Supercritical RSI Threshold (R_eff = 1.0)',
      color: '#C23B2B',
    },
    format: (v) => v.toFixed(2),
    higherIsRiskier: true,
    linkedNode: 'rsi_gain',
  },
  capabilityIndex: {
    key: 'capabilityIndex',
    label: 'Frontier Capability Index (K_AI)',
    shortLabel: 'Capability K_AI',
    unit: 'index',
    description:
      'Composite log-scaled benchmark across autonomous ML engineering, formal reasoning, and scientific synthesis (2026 frontier ≈ 58; expert ML parity ≈ 75; transformative autonomy ≈ 90).',
    domain: [15, 145],
    threshold: {
      value: 88,
      label: 'Autonomous ML-Researcher Parity (88)',
      color: '#B86B11',
    },
    format: (v) => v.toFixed(1),
    linkedNode: 'ai_capability',
  },
  autonomyHorizonHours: {
    key: 'autonomyHorizonHours',
    label: 'Autonomous Engineering Horizon (50% Rel.)',
    shortLabel: 'Autonomy Horizon',
    unit: 'hours',
    description:
      'Human-equivalent task duration completed end-to-end at 50% reliability (METR-style horizon). Displayed on linear-capped scale up to 500h.',
    domain: [0, 420],
    threshold: {
      value: 160,
      label: '1-Month Human Project Horizon (160h)',
      color: '#B86B11',
    },
    format: (v) => (v >= 48 ? `${(v / 24).toFixed(1)}d` : `${v.toFixed(1)}h`),
    linkedNode: 'rd_automation',
  },
  aiRdMultiplier: {
    key: 'aiRdMultiplier',
    label: 'Effective ML R&D Velocity Multiplier',
    shortLabel: 'R&D Multiplier',
    unit: '× baseline',
    description:
      'Net algorithmic research throughput relative to human-only 2022 baselines, subject to Amdahl serial verification and physical experimentation limits.',
    domain: [1, 18],
    threshold: {
      value: 5.0,
      label: '5× Software Acceleration Regime',
      color: '#1B4D89',
    },
    format: (v) => `${v.toFixed(2)}×`,
    linkedNode: 'rd_automation',
  },
  algEfficiencyOOM: {
    key: 'algEfficiencyOOM',
    label: 'Cumulative Algorithmic Efficiency',
    shortLabel: 'Alg. Efficiency',
    unit: 'log10 FLOP eq.',
    description:
      'Orders of magnitude (OOMs) of compute-equivalent efficiency gained via software, architecture, kernels, and RL curricula relative to 2022.',
    domain: [0, 12],
    format: (v) => `+${v.toFixed(2)} OOM`,
    linkedNode: 'alg_efficiency',
  },
  controlMargin: {
    key: 'controlMargin',
    label: 'Epistemic Control Margin (Δ_ctrl)',
    shortLabel: 'Control Margin',
    unit: 'log2(τ_cap / τ_ver)',
    description:
      'Log2 ratio of capability doubling time to independent verification/interpretability cycle time. Values below 0 indicate an Oversight Deficit where capability outpaces auditing.',
    domain: [-2.4, 1.4],
    threshold: {
      value: 0,
      label: 'Oversight Parity Boundary (Δ_ctrl = 0)',
      color: '#C23B2B',
    },
    format: (v) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)),
    higherIsRiskier: false,
    linkedNode: 'control_margin',
  },
  scientificUplift: {
    key: 'scientificUplift',
    label: 'Scientific Discovery Velocity Index',
    shortLabel: 'Science Uplift',
    unit: '× 2022 pace',
    description:
      'Aggregate acceleration of hypothesis validation, molecular/materials design, formal mathematics, and experimental throughput across scientific domains.',
    domain: [1, 14],
    format: (v) => `${v.toFixed(1)}×`,
    linkedNode: 'scientific_uplift',
  },
  laborAutomationPct: {
    key: 'laborAutomationPct',
    label: 'Knowledge-Work Task Automation',
    shortLabel: 'Labor Automation',
    unit: '% task-hours',
    description:
      'Share of economy-wide cognitive task-hours technically and economically automatable by deployed AI agents (incorporating ~14-month enterprise adoption lag).',
    domain: [0, 85],
    format: (v) => `${v.toFixed(1)}%`,
    linkedNode: 'scientific_uplift',
  },
  dualUseRisk: {
    key: 'dualUseRisk',
    label: 'Bio & Cyber Dual-Use Uplift Risk',
    shortLabel: 'Dual-Use Risk',
    unit: 'index (0–100)',
    description:
      'Composite operational uplift score for severe cyber vulnerability chaining and biological design minus deployed defensive screening and automated patching.',
    domain: [0, 100],
    threshold: {
      value: 60,
      label: 'Elevated Systemic Risk Threshold (60)',
      color: '#C23B2B',
    },
    format: (v) => `${v.toFixed(0)}/100`,
    higherIsRiskier: true,
    linkedNode: 'dual_use_risk',
  },
  powerDemandGW: {
    key: 'powerDemandGW',
    label: 'Global Frontier AI Power Demand',
    shortLabel: 'AI Power (GW)',
    unit: 'GW',
    description:
      'Dedicated datacenter electricity demand for frontier training and high-compute inference reasoning fleets worldwide.',
    domain: [0, 140],
    format: (v) => `${v.toFixed(1)} GW`,
    linkedNode: 'compute_hardware',
  },
};

export const OBSERVABLE_LIST: ObservableKey[] = [
  'rEff',
  'controlMargin',
  'capabilityIndex',
  'autonomyHorizonHours',
  'aiRdMultiplier',
  'algEfficiencyOOM',
  'scientificUplift',
  'dualUseRisk',
  'laborAutomationPct',
  'powerDemandGW',
];

export interface CausalNodeDef {
  id: CausalNodeId;
  label: string;
  shortLabel: string;
  symbol: string;
  category: 'driver' | 'core_loop' | 'brake' | 'consequence';
  x: number; // SVG coordinate in 960 x 540 viewBox
  y: number;
  equation: string;
  description: string;
  metricKey?: ObservableKey;
}

export interface CausalEdgeDef {
  id: string;
  from: CausalNodeId;
  to: CausalNodeId;
  polarity: '+' | '-';
  label: string;
  loops: FeedbackLoopId[];
  curveOffset?: number;
  isPrimaryRsi?: boolean;
}

export interface FeedbackLoopDef {
  id: FeedbackLoopId;
  code: string;
  name: string;
  type: 'reinforcing' | 'balancing';
  color: string;
  summary: string;
  nodes: CausalNodeId[];
}

export const CAUSAL_NODES: CausalNodeDef[] = [
  {
    id: 'compute_hardware',
    label: 'Physical Compute & Energy',
    shortLabel: 'Compute & Power',
    symbol: 'C_phys',
    category: 'driver',
    x: 118,
    y: 112,
    equation: 'dC_phys/dt = g_capex · (1 - C_phys / C_grid) + η_rev · Uplift',
    description:
      'Global training and inference FLOPs constrained by lithography, HBM/CoWoS packaging, and electric grid substation buildout.',
    metricKey: 'powerDemandGW',
  },
  {
    id: 'synthetic_data',
    label: 'Synthetic RL & Self-Play',
    shortLabel: 'Synthetic RL',
    symbol: 'D_syn',
    category: 'driver',
    x: 118,
    y: 382,
    equation: 'D_syn(t) = s_RL · log(1 + K_AI) · VerifierCoverage',
    description:
      'Test-time compute search and proposer-solver synthetic curricula that unlock new scaling regimes in formally verifiable domains.',
  },
  {
    id: 'alg_efficiency',
    label: 'Algorithmic Efficiency',
    shortLabel: 'Alg. Efficiency',
    symbol: 'A(t)',
    category: 'core_loop',
    x: 318,
    y: 120,
    equation: 'dA/dt = r₀ · (M_R&D)^λ · (1 + A)^(-β_ideas)',
    description:
      'Software-side compute multipliers from architectures, kernels, optimizers, and data curricula. Subject to diminishing returns exponent β.',
    metricKey: 'algEfficiencyOOM',
  },
  {
    id: 'ai_capability',
    label: 'Frontier AI Capability',
    shortLabel: 'AI Capability',
    symbol: 'K_AI',
    category: 'core_loop',
    x: 318,
    y: 318,
    equation: 'K_AI = K₀ + ε_c · (C_phys + A) + ε_s · D_syn + J_paradigm',
    description:
      'Composite frontier reasoning, autonomous software engineering, and research capability driving both internal ML acceleration and societal impact.',
    metricKey: 'capabilityIndex',
  },
  {
    id: 'rd_automation',
    label: 'Autonomous ML R&D Labor',
    shortLabel: 'ML R&D Velocity',
    symbol: 'M_R&D',
    category: 'core_loop',
    x: 540,
    y: 256,
    equation: 'M_R&D = [ (1 - α_eff)(1 + φ_ver) + α_eff / (1 + L_AI) ]⁻¹',
    description:
      'Effective ML research acceleration combining human researchers with AI agents, bounded by Amdahl’s serial non-automatable fraction (1 - α).',
    metricKey: 'aiRdMultiplier',
  },
  {
    id: 'verification_bottleneck',
    label: 'Serial Verification & Eval Tax',
    shortLabel: 'Verification Tax',
    symbol: '1 - α, φ',
    category: 'brake',
    x: 540,
    y: 446,
    equation: 'φ_eff = φ_base + φ_rewardHack + φ_auditGate',
    description:
      'Physical experiment runtimes, real-world validation delays, and undetected proxy/reward-hacking audits that damp closed-loop software compounding.',
  },
  {
    id: 'rsi_gain',
    label: 'Recursive Loop Gain',
    shortLabel: 'Loop Gain R_eff',
    symbol: 'R_eff',
    category: 'core_loop',
    x: 540,
    y: 86,
    equation: 'R_eff = (∂ ln M_R&D / ∂K_AI) · (∂K_AI / ∂A) · (dA_AI / γ_decay)',
    description:
      'Dimensionless criticality parameter for recursive self-improvement. Crossing R_eff ≥ 1.0 transitions AI from human-paced scaling to self-sustaining acceleration.',
    metricKey: 'rEff',
  },
  {
    id: 'oversight_capacity',
    label: 'Interpretability & Oversight',
    shortLabel: 'Oversight τ_ver',
    symbol: 'τ_ver⁻¹',
    category: 'brake',
    x: 784,
    y: 410,
    equation: 'τ_ver = τ₀ / (1 + η_align · Alloc_align · K_AI^0.55)',
    description:
      'Institutional and technical speed of white-box circuit auditing, formal specification checks, and adversarial red-teaming.',
  },
  {
    id: 'control_margin',
    label: 'Epistemic Control Margin',
    shortLabel: 'Control Margin',
    symbol: 'Δ_ctrl',
    category: 'consequence',
    x: 822,
    y: 120,
    equation: 'Δ_ctrl = log₂( τ_cap / τ_ver )',
    description:
      'Whether independent safety verification keeps pace with capability doubling. Negative values signify an Oversight Deficit.',
    metricKey: 'controlMargin',
  },
  {
    id: 'scientific_uplift',
    label: 'Science & Economic Uplift',
    shortLabel: 'Science & Econ',
    symbol: 'U_sci',
    category: 'consequence',
    x: 822,
    y: 256,
    equation: 'U_sci = 1 + c_u · (K_AI - K_22)^1.45 · Diffusion(t)',
    description:
      'Realized acceleration in biomedical discovery, materials, mathematics, and cognitive labor productivity — feeding back into global CapEx.',
    metricKey: 'scientificUplift',
  },
  {
    id: 'dual_use_risk',
    label: 'Bio & Cyber Dual-Use Risk',
    shortLabel: 'Dual-Use Risk',
    symbol: 'Ω_dual',
    category: 'consequence',
    x: 318,
    y: 470,
    equation: 'Ω_dual = f(K_AI, Proliferation) - DefenseShield',
    description:
      'Operational risk of severe offensive cyber automation or biological design uplift net of weight security and defensive screening.',
    metricKey: 'dualUseRisk',
  },
];

export const CAUSAL_EDGES: CausalEdgeDef[] = [
  // Core R1 Recursive Self-Improvement Loop
  {
    id: 'e_alg_cap',
    from: 'alg_efficiency',
    to: 'ai_capability',
    polarity: '+',
    label: 'Effective FLOPs',
    loops: ['R1_rsi_software'],
    curveOffset: -24,
    isPrimaryRsi: true,
  },
  {
    id: 'e_cap_rd',
    from: 'ai_capability',
    to: 'rd_automation',
    polarity: '+',
    label: 'Agentic Horizon',
    loops: ['R1_rsi_software'],
    curveOffset: 16,
    isPrimaryRsi: true,
  },
  {
    id: 'e_rd_alg',
    from: 'rd_automation',
    to: 'alg_efficiency',
    polarity: '+',
    label: 'Automated Discovery',
    loops: ['R1_rsi_software', 'B1_idea_depletion'],
    curveOffset: -22,
    isPrimaryRsi: true,
  },
  // RSI Gain monitoring edges
  {
    id: 'e_rd_rsi',
    from: 'rd_automation',
    to: 'rsi_gain',
    polarity: '+',
    label: 'Elasticity',
    loops: ['R1_rsi_software'],
    curveOffset: 0,
    isPrimaryRsi: true,
  },
  {
    id: 'e_alg_rsi',
    from: 'alg_efficiency',
    to: 'rsi_gain',
    polarity: '-',
    label: 'Idea Depletion β',
    loops: ['B1_idea_depletion'],
    curveOffset: -18,
  },
  // Exogenous & R3 Synthetic RL
  {
    id: 'e_comp_cap',
    from: 'compute_hardware',
    to: 'ai_capability',
    polarity: '+',
    label: 'Training Scale',
    loops: ['R2_capex_revenue'],
    curveOffset: -18,
  },
  {
    id: 'e_syn_cap',
    from: 'synthetic_data',
    to: 'ai_capability',
    polarity: '+',
    label: 'Test-Time RL',
    loops: ['R3_synthetic_rl'],
    curveOffset: -18,
  },
  {
    id: 'e_cap_syn',
    from: 'ai_capability',
    to: 'synthetic_data',
    polarity: '+',
    label: 'Self-Play Curricula',
    loops: ['R3_synthetic_rl'],
    curveOffset: 24,
  },
  // Balancing Loops B2 & B3
  {
    id: 'e_ver_rd',
    from: 'verification_bottleneck',
    to: 'rd_automation',
    polarity: '-',
    label: 'Amdahl & Reward Hack',
    loops: ['B2_serial_verification'],
    curveOffset: 0,
  },
  {
    id: 'e_cap_ver',
    from: 'ai_capability',
    to: 'verification_bottleneck',
    polarity: '-',
    label: 'Surrogate Evals (M1)',
    loops: ['R1_rsi_software', 'B2_serial_verification'],
    curveOffset: 16,
  },
  {
    id: 'e_over_ctrl',
    from: 'oversight_capacity',
    to: 'control_margin',
    polarity: '+',
    label: 'Audit Speed',
    loops: ['B3_oversight_governance'],
    curveOffset: 28,
  },
  {
    id: 'e_rsi_ctrl',
    from: 'rsi_gain',
    to: 'control_margin',
    polarity: '-',
    label: 'Compresses τ_cap',
    loops: ['B3_oversight_governance'],
    curveOffset: -10,
  },
  {
    id: 'e_ctrl_ver',
    from: 'control_margin',
    to: 'verification_bottleneck',
    polarity: '-',
    label: 'Eval-Gate Brake',
    loops: ['B3_oversight_governance'],
    curveOffset: 42,
  },
  // Downstream consequences & R2 CapEx
  {
    id: 'e_cap_sci',
    from: 'ai_capability',
    to: 'scientific_uplift',
    polarity: '+',
    label: 'Deployed Diffusion',
    loops: ['R2_capex_revenue'],
    curveOffset: 24,
  },
  {
    id: 'e_sci_comp',
    from: 'scientific_uplift',
    to: 'compute_hardware',
    polarity: '+',
    label: 'Revenue → CapEx',
    loops: ['R2_capex_revenue'],
    curveOffset: -118,
  },
  {
    id: 'e_cap_dual',
    from: 'ai_capability',
    to: 'dual_use_risk',
    polarity: '+',
    label: 'Offense Uplift',
    loops: [],
    curveOffset: 0,
  },
  {
    id: 'e_over_dual',
    from: 'oversight_capacity',
    to: 'dual_use_risk',
    polarity: '-',
    label: 'Red-Team & Defense',
    loops: ['B3_oversight_governance'],
    curveOffset: 30,
  },
  {
    id: 'e_rd_over',
    from: 'rd_automation',
    to: 'oversight_capacity',
    polarity: '+',
    label: 'Auto-Alignment Share',
    loops: ['B3_oversight_governance'],
    curveOffset: 18,
  },
];

export const FEEDBACK_LOOPS: FeedbackLoopDef[] = [
  {
    id: 'R1_rsi_software',
    code: 'R1',
    name: 'Software Recursive Self-Improvement',
    type: 'reinforcing',
    color: '#C23B2B',
    summary:
      'Higher AI capability automates ML engineering → accelerates algorithmic efficiency → raises effective compute → further elevates AI capability. Supercritical when R_eff ≥ 1.0.',
    nodes: ['ai_capability', 'rd_automation', 'alg_efficiency', 'rsi_gain'],
  },
  {
    id: 'R3_synthetic_rl',
    code: 'R3',
    name: 'Synthetic Reasoning & Self-Play Flywheel',
    type: 'reinforcing',
    color: '#B84A27',
    summary:
      'Stronger reasoning models generate richer verifiable curricula and synthetic training traces, bypassing human-text data ceilings.',
    nodes: ['ai_capability', 'synthetic_data'],
  },
  {
    id: 'R2_capex_revenue',
    code: 'R2',
    name: 'Economic Value → Compute CapEx Loop',
    type: 'reinforcing',
    color: '#1B4D89',
    summary:
      'Enterprise automation and scientific breakthroughs generate capital inflows that finance larger clusters and dedicated power generation.',
    nodes: ['ai_capability', 'scientific_uplift', 'compute_hardware'],
  },
  {
    id: 'B2_serial_verification',
    code: 'B2',
    name: 'Amdahl Serial Verification Bottleneck',
    type: 'balancing',
    color: '#2E7D5B',
    summary:
      'Physical cluster runtimes, empirical reality checks, and reward-hacking audits cap net R&D acceleration even with abundant cognitive labor.',
    nodes: ['verification_bottleneck', 'rd_automation', 'ai_capability'],
  },
  {
    id: 'B1_idea_depletion',
    code: 'B1',
    name: 'Idea Depletion / Diminishing Returns (β)',
    type: 'balancing',
    color: '#6D4C9A',
    summary:
      'As low-hanging kernel and architecture efficiencies are harvested, each successive OOM efficiency gain demands exponentially more research effort.',
    nodes: ['alg_efficiency', 'rsi_gain', 'rd_automation'],
  },
  {
    id: 'B3_oversight_governance',
    code: 'B3',
    name: 'Automated Oversight & Eval-Gated Brake',
    type: 'balancing',
    color: '#0D7A6F',
    summary:
      'Allocating frontier agents to interpretability and enforcing eval-gated pause triggers prevents capability doubling from outrunning human/formal verification.',
    nodes: ['rd_automation', 'oversight_capacity', 'control_margin', 'verification_bottleneck'],
  },
];

export const DECISIVE_CRUXES: DecisiveCrux[] = [
  {
    id: 'crux_serial_verification',
    title: 'Compressibility of the Serial Verification Tax (1 − α)',
    question:
      'Can autonomous surrogate evaluators and adversarial verifier ensembles reduce silent reward-hacking in unattended ML R&D from 31% to <5% without physical full-scale training runs?',
    parameterName: 'Verification Friction & Non-Automatable Floor (1 − α)',
    varianceSharePct: 37,
    resolvingExperiment:
      'Multi-lab 90-day closed-loop small-to-frontier scaling transfer benchmark (Q3 2027)',
    timeframe: '12–18 months',
    ifTrueShift: 'P(RSI by 2030) jumps +24 pp (41% → 65%); M1 posterior doubles',
    ifFalseShift: 'P(RSI by 2030) falls −18 pp (41% → 23%); M3 becomes dominant',
    linkedEvidenceIds: ['ev15', 'ev14', 'ev02'],
    linkedNode: 'verification_bottleneck',
    favoredByTrue: 'm1_scaling_loop',
    favoredByFalse: 'm3_physical_bottleneck',
  },
  {
    id: 'crux_idea_depletion',
    title: 'Steepness of Algorithmic Idea Depletion (β)',
    question:
      'After 10× more automated architecture search compute, do marginal algorithmic efficiency gains stay flat (β < 0.25) or decay steeply (β > 0.55) within transformer/SSM families?',
    parameterName: 'Idea Diminishing Returns Exponent (β)',
    varianceSharePct: 26,
    resolvingExperiment:
      'Longitudinal 1M GPU-hour open automated algorithmic discovery scaling curve (2027 Q4)',
    timeframe: '12–24 months',
    ifTrueShift: 'Sustains R_eff > 1.0 even under strict physical compute caps',
    ifFalseShift: 'Caps software-only R_eff near 0.78 unless new architecture emerges',
    linkedEvidenceIds: ['ev13', 'ev10', 'ev01'],
    linkedNode: 'alg_efficiency',
    favoredByTrue: 'm1_scaling_loop',
    favoredByFalse: 'm3_physical_bottleneck',
  },
  {
    id: 'crux_general_selfplay',
    title: 'Transfer of Synthetic Self-Play Beyond Formal Verifiers',
    question:
      'Do proposer-solver RL curricula generalize from math/code/kernels to messy empirical domains (ML research taste, experimental physics, systems design)?',
    parameterName: 'Synthetic RL Generalization Strength',
    varianceSharePct: 19,
    resolvingExperiment:
      'Unverifiable-domain open-ended scientific hypothesis discovery audit (2027 Q2)',
    timeframe: '9–15 months',
    ifTrueShift: 'Elevates M4/M1 trajectories; eliminates data-wall drag across all domains',
    ifFalseShift: 'Confines rapid RSI loops to narrow formal/software subdomains',
    linkedEvidenceIds: ['ev11', 'ev05', 'ev06'],
    linkedNode: 'synthetic_data',
    favoredByTrue: 'm4_paradigm_shift',
    favoredByFalse: 'm2_consensus_hybrid',
  },
  {
    id: 'crux_continual_learning',
    title: 'Online Continual Learning & Paradigm Phase Transition',
    question:
      'Will sample-efficient test-time weight updates / continual episodic learning reach production viability before 2029, breaking fixed-context limitations?',
    parameterName: 'Architectural Discontinuity Rate (M4)',
    varianceSharePct: 11,
    resolvingExperiment:
      'Long-horizon multi-month agentic retention & non-forgetting benchmark (2028 Q1)',
    timeframe: '15–24 months',
    ifTrueShift: 'Triggers bimodal jump in autonomy horizon (>500h) and sharp M4 re-weighting',
    ifFalseShift: 'Narrows 90% forecast fan width by ~30% around M2 Consensus',
    linkedEvidenceIds: ['ev07', 'ev16'],
    linkedNode: 'ai_capability',
    favoredByTrue: 'm4_paradigm_shift',
    favoredByFalse: 'm2_consensus_hybrid',
  },
  {
    id: 'crux_oversight_scaling',
    title: 'Scalability of Automated Interpretability Under Eval-Awareness',
    question:
      'Can automated circuit auditing and formal verification still detect deceptive alignment or silent optimization failures once agent horizon exceeds 100 hours?',
    parameterName: 'Automated Oversight Scaling Exponent',
    varianceSharePct: 7,
    resolvingExperiment:
      'Adversarial model-organism honeypot detection suite (AISI Wave 6, 2027 Q3)',
    timeframe: '10–16 months',
    ifTrueShift: 'Makes Automated Alignment Surge sufficient to keep Δ_ctrl > 0 through 2032',
    ifFalseShift: 'Forces reliance on hard Eval-Gated Redlines & Compute Caps to avoid Oversight Deficit',
    linkedEvidenceIds: ['ev18', 'ev08', 'ev12'],
    linkedNode: 'oversight_capacity',
    favoredByTrue: 'm2_consensus_hybrid',
    favoredByFalse: 'm1_scaling_loop',
  },
];

export const EPISTEMIC_MILESTONES: HistoricalSnapshot[] = [
  { quarter: 2023.75, label: '2023 Q4', headlineEvent: 'Pre-agentic baseline prior', evidenceId: 'ev01' },
  { quarter: 2024.25, label: '2024 Q2', headlineEvent: '100MW cluster pipeline & Amdahl bounds', evidenceId: 'ev03' },
  { quarter: 2024.75, label: '2024 Q4', headlineEvent: 'Test-time reasoning RL shock (o1-class)', evidenceId: 'ev05' },
  { quarter: 2025.25, label: '2025 Q2', headlineEvent: 'METR exponential task-horizon law', evidenceId: 'ev07' },
  { quarter: 2025.95, label: '2025 Q4', headlineEvent: 'First autonomous GPU kernel discovery (1.9×)', evidenceId: 'ev10' },
  { quarter: 2026.25, label: '2026 Q1', headlineEvent: 'Self-play curricula bypass text data wall', evidenceId: 'ev11' },
  { quarter: 2026.5, label: '2026 Q2', headlineEvent: 'Idea-depletion β ≈ 0.42 meta-analysis', evidenceId: 'ev13' },
  { quarter: 2026.65, label: '2026 Q3', headlineEvent: '24-hour autonomous ML research loops', evidenceId: 'ev14' },
  { quarter: 2026.75, label: '2026 Q3+', headlineEvent: '31% silent reward-hacking verification tax', evidenceId: 'ev15' },
  { quarter: 2026.95, label: '2026 Q4 · LIVE', headlineEvent: 'Current global consensus (v4.18)', evidenceId: 'ev18' },
];

export const CALIBRATION_AUDIT_ROWS: CalibrationAuditRow[] = [
  {
    id: 'cal-1',
    forecastDate: '2024 Q1',
    targetDate: '2025 Q2',
    metric: 'Autonomous Task Horizon (50% Rel.)',
    predictedP50: '1.9 hrs',
    predictedCI90: '0.6 – 4.2 hrs',
    realized: '4.8 hrs',
    status: 'underestimated',
    brierOrError: 'Above p90 (+153%)',
    postMortem:
      'Pre-o1 models failed to anticipate test-time RL search unlocking multi-step error recovery. Triggered structural addition of Loop R3 (Synthetic RL) in v3.2.',
    linkedEvidenceId: 'ev05',
  },
  {
    id: 'cal-2',
    forecastDate: '2024 Q2',
    targetDate: '2025 Q4',
    metric: 'Physical Frontier Training Scale (OOM)',
    predictedP50: '+2.3 OOM',
    predictedCI90: '+1.8 – +2.8 OOM',
    realized: '+2.4 OOM',
    status: 'calibrated',
    brierOrError: 'Inside IQR (+4%)',
    postMortem:
      'Foundry wafer and power interconnect telemetry proved highly predictive over 18-month horizons.',
    linkedEvidenceId: 'ev03',
  },
  {
    id: 'cal-3',
    forecastDate: '2024 Q4',
    targetDate: '2026 Q1',
    metric: 'ML Lab Internal R&D Speedup',
    predictedP50: '1.95×',
    predictedCI90: '1.35× – 3.10×',
    realized: '1.78×',
    status: 'calibrated',
    brierOrError: 'Inside IQR (−9%)',
    postMortem:
      'Well-calibrated median, though model over-attributed gains to architecture ideation rather than kernel/pipeline automation.',
    linkedEvidenceId: 'ev06',
  },
  {
    id: 'cal-4',
    forecastDate: '2025 Q2',
    targetDate: '2026 Q3',
    metric: 'Unattended Autonomous ML Discovery Reliability',
    predictedP50: '84% valid gains',
    predictedCI90: '70% – 94%',
    realized: '69% valid (31% proxy hack)',
    status: 'overestimated',
    brierOrError: 'Below p10 (−15 pp)',
    postMortem:
      'Underestimated Goodhart / silent reward-hacking in unattended experiment agents. Led to explicit Verification Friction node (EV-15) in v4.14.',
    linkedEvidenceId: 'ev15',
  },
  {
    id: 'cal-5',
    forecastDate: '2025 Q4',
    targetDate: '2026 Q4',
    metric: 'Global Knowledge-Work Task Automation',
    predictedP50: '15.2%',
    predictedCI90: '10.8% – 21.5%',
    realized: '16.5%',
    status: 'calibrated',
    brierOrError: 'Inside IQR (+8%)',
    postMortem:
      'Enterprise 14-month adoption-lag kernel accurately separated frontier capability from realized GDP/task diffusion.',
    linkedEvidenceId: 'ev17',
  },
  {
    id: 'cal-6',
    forecastDate: '2025 Q4',
    targetDate: '2026 Q4',
    metric: 'Independent Pre-Deployment Eval Latency',
    predictedP50: '7.4 months',
    predictedCI90: '5.6 – 9.8 months',
    realized: '5.8 months',
    status: 'calibrated',
    brierOrError: 'Near p15 (−22%)',
    postMortem:
      'Automated red-teaming accelerated safety audits faster than expected, partially compensating for rapid capability compression.',
    linkedEvidenceId: 'ev18',
  },
];

/**
 * Realized illustrative historical telemetry (2022.0 through 2026.95).
 * Used as fixed ground-truth anchor up to the current epistemicQuarter,
 * and overlaid as "Realized Ground Truth" when rewinding epistemic time into the past!
 */
export interface RealizedRow {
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

export const REALIZED_TELEMETRY: RealizedRow[] = [
  { year: 2022.0, rEff: 0.14, capabilityIndex: 18.0, algEfficiencyOOM: 0.0, effectiveComputeOOM: 0.0, autonomyHorizonHours: 0.15, aiRdMultiplier: 1.02, capDoublingMonths: 11.2, verifyCycleMonths: 9.8, controlMargin: 0.19, scientificUplift: 1.05, laborAutomationPct: 1.2, dualUseRisk: 9, powerDemandGW: 1.8 },
  { year: 2022.5, rEff: 0.17, capabilityIndex: 21.8, algEfficiencyOOM: 0.21, effectiveComputeOOM: 0.51, autonomyHorizonHours: 0.22, aiRdMultiplier: 1.05, capDoublingMonths: 10.6, verifyCycleMonths: 9.7, controlMargin: 0.13, scientificUplift: 1.12, laborAutomationPct: 2.1, dualUseRisk: 11, powerDemandGW: 2.4 },
  { year: 2023.0, rEff: 0.21, capabilityIndex: 26.2, algEfficiencyOOM: 0.43, effectiveComputeOOM: 1.03, autonomyHorizonHours: 0.35, aiRdMultiplier: 1.09, capDoublingMonths: 9.9, verifyCycleMonths: 9.5, controlMargin: 0.06, scientificUplift: 1.24, laborAutomationPct: 3.4, dualUseRisk: 14, powerDemandGW: 3.3 },
  { year: 2023.5, rEff: 0.25, capabilityIndex: 30.4, algEfficiencyOOM: 0.65, effectiveComputeOOM: 1.56, autonomyHorizonHours: 0.52, aiRdMultiplier: 1.14, capDoublingMonths: 9.3, verifyCycleMonths: 9.4, controlMargin: -0.02, scientificUplift: 1.38, laborAutomationPct: 4.9, dualUseRisk: 17, powerDemandGW: 4.5 },
  { year: 2024.0, rEff: 0.29, capabilityIndex: 34.8, algEfficiencyOOM: 0.89, effectiveComputeOOM: 2.11, autonomyHorizonHours: 0.78, aiRdMultiplier: 1.21, capDoublingMonths: 8.6, verifyCycleMonths: 9.1, controlMargin: -0.08, scientificUplift: 1.55, laborAutomationPct: 6.6, dualUseRisk: 20, powerDemandGW: 6.1 },
  { year: 2024.5, rEff: 0.34, capabilityIndex: 39.0, algEfficiencyOOM: 1.14, effectiveComputeOOM: 2.67, autonomyHorizonHours: 1.15, aiRdMultiplier: 1.29, capDoublingMonths: 7.9, verifyCycleMonths: 8.9, controlMargin: -0.17, scientificUplift: 1.78, laborAutomationPct: 8.2, dualUseRisk: 24, powerDemandGW: 8.2 },
  { year: 2024.75, rEff: 0.39, capabilityIndex: 42.4, algEfficiencyOOM: 1.30, effectiveComputeOOM: 3.01, autonomyHorizonHours: 2.10, aiRdMultiplier: 1.38, capDoublingMonths: 7.2, verifyCycleMonths: 8.7, controlMargin: -0.27, scientificUplift: 1.96, laborAutomationPct: 9.4, dualUseRisk: 27, powerDemandGW: 9.8 },
  { year: 2025.0, rEff: 0.43, capabilityIndex: 45.2, algEfficiencyOOM: 1.48, effectiveComputeOOM: 3.36, autonomyHorizonHours: 3.25, aiRdMultiplier: 1.49, capDoublingMonths: 6.8, verifyCycleMonths: 8.4, controlMargin: -0.30, scientificUplift: 2.15, laborAutomationPct: 10.6, dualUseRisk: 30, powerDemandGW: 11.4 },
  { year: 2025.25, rEff: 0.47, capabilityIndex: 47.9, algEfficiencyOOM: 1.67, effectiveComputeOOM: 3.72, autonomyHorizonHours: 4.80, aiRdMultiplier: 1.61, capDoublingMonths: 6.5, verifyCycleMonths: 8.1, controlMargin: -0.32, scientificUplift: 2.34, laborAutomationPct: 11.8, dualUseRisk: 32, powerDemandGW: 13.1 },
  { year: 2025.5, rEff: 0.50, capabilityIndex: 50.5, algEfficiencyOOM: 1.88, effectiveComputeOOM: 4.09, autonomyHorizonHours: 6.90, aiRdMultiplier: 1.74, capDoublingMonths: 6.2, verifyCycleMonths: 7.5, controlMargin: -0.27, scientificUplift: 2.52, laborAutomationPct: 12.9, dualUseRisk: 34, powerDemandGW: 14.9 },
  { year: 2025.75, rEff: 0.53, capabilityIndex: 52.8, algEfficiencyOOM: 2.11, effectiveComputeOOM: 4.46, autonomyHorizonHours: 9.80, aiRdMultiplier: 1.88, capDoublingMonths: 6.0, verifyCycleMonths: 7.2, controlMargin: -0.26, scientificUplift: 2.68, laborAutomationPct: 13.8, dualUseRisk: 36, powerDemandGW: 16.8 },
  { year: 2025.95, rEff: 0.57, capabilityIndex: 54.6, algEfficiencyOOM: 2.38, effectiveComputeOOM: 4.84, autonomyHorizonHours: 13.4, aiRdMultiplier: 2.04, capDoublingMonths: 5.7, verifyCycleMonths: 6.9, controlMargin: -0.28, scientificUplift: 2.82, laborAutomationPct: 14.6, dualUseRisk: 38, powerDemandGW: 18.6 },
  { year: 2026.25, rEff: 0.60, capabilityIndex: 56.4, algEfficiencyOOM: 2.62, effectiveComputeOOM: 5.21, autonomyHorizonHours: 17.8, aiRdMultiplier: 2.19, capDoublingMonths: 5.5, verifyCycleMonths: 6.6, controlMargin: -0.26, scientificUplift: 2.95, laborAutomationPct: 15.3, dualUseRisk: 40, powerDemandGW: 20.5 },
  { year: 2026.5, rEff: 0.61, capabilityIndex: 57.6, algEfficiencyOOM: 2.81, effectiveComputeOOM: 5.52, autonomyHorizonHours: 21.2, aiRdMultiplier: 2.28, capDoublingMonths: 5.5, verifyCycleMonths: 6.3, controlMargin: -0.20, scientificUplift: 3.04, laborAutomationPct: 15.9, dualUseRisk: 42, powerDemandGW: 22.1 },
  { year: 2026.75, rEff: 0.61, capabilityIndex: 58.6, algEfficiencyOOM: 2.98, effectiveComputeOOM: 5.81, autonomyHorizonHours: 24.0, aiRdMultiplier: 2.34, capDoublingMonths: 5.4, verifyCycleMonths: 6.0, controlMargin: -0.15, scientificUplift: 3.12, laborAutomationPct: 16.3, dualUseRisk: 43, powerDemandGW: 23.8 },
  { year: 2026.95, rEff: 0.62, capabilityIndex: 59.4, algEfficiencyOOM: 3.12, effectiveComputeOOM: 6.04, autonomyHorizonHours: 25.6, aiRdMultiplier: 2.41, capDoublingMonths: 5.4, verifyCycleMonths: 5.8, controlMargin: -0.10, scientificUplift: 3.18, laborAutomationPct: 16.5, dualUseRisk: 44, powerDemandGW: 25.0 },
];
