import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  FlaskConical,
  GitBranch,
  History,
  Layers,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MODEL_ORDER, MODELS, OBSERVABLES, OBSERVABLE_LIST } from '../engine/data';
import { computeEvidenceKnockoutDelta, formatQuarterLabel } from '../engine/simulation';
import { ObservableKey } from '../engine/types';
import { useMeridian } from '../state/MeridianContext';
import { RegimePhaseDial } from '../viz/RegimePhaseDial';
import { TrajectoryChart } from '../viz/TrajectoryChart';

const HERO_LENSES: Array<{ key: ObservableKey; label: string; hint: string }> = [
  { key: 'rEff', label: 'Self-Improvement Loop', hint: 'R_eff' },
  { key: 'controlMargin', label: 'Safety vs. Speed', hint: 'Δ_ctrl' },
  { key: 'autonomyHorizonHours', label: 'Autonomy Horizon', hint: 'hours' },
  { key: 'scientificUplift', label: 'Scientific Uplift', hint: '× pace' },
  { key: 'dualUseRisk', label: 'Dual-Use Risk', hint: '0–100' },
];

export const ObservatoryView: React.FC = () => {
  const {
    epistemicQuarter,
    compareQuarter,
    setCompareQuarter,
    setTimeMachineOpen,
    baselineResult,
    activeResult,
    compareResult,
    hasActiveInterventions,
    selectedObservable,
    setSelectedObservable,
    evidenceWeights,
    toggleEvidenceKnockout,
    interventions,
    updateIntervention,
    mechanisms,
    customModelWeights,
    setActiveTab,
    inspectEvidenceItem,
    inspectNodeEvidence,
    technicalMode,
  } = useMeridian();

  // Default to CLEAN consensus fan on first glance; user can layer 4 models in 1 click
  const [showModels, setShowModels] = useState(false);
  const [showBands, setShowBands] = useState(true);
  const [showAllTelemetry, setShowAllTelemetry] = useState(false);

  const curMeta = OBSERVABLES[selectedObservable];
  const curRow = useMemo(() => {
    const idx = activeResult.ensembleMedian.findIndex((p) => p.year >= epistemicQuarter - 0.05);
    return activeResult.ensembleMedian[Math.max(0, idx === -1 ? 19 : idx)];
  }, [activeResult, epistemicQuarter]);

  const idx2030 = activeResult.ensembleMedian.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const row2030Act = activeResult.ensembleMedian[idx2030] ?? activeResult.ensembleMedian[35];

  // Live leave-one-out impact for the two headline opposing studies (EV-15 & EV-14)
  const simConfig = useMemo(
    () => ({
      epistemicQuarter,
      evidenceWeights,
      interventions,
      mechanisms,
      customModelWeights,
    }),
    [epistemicQuarter, evidenceWeights, interventions, mechanisms, customModelWeights]
  );

  const ev15Delta = useMemo(
    () => computeEvidenceKnockoutDelta('ev15', simConfig, activeResult),
    [simConfig, activeResult]
  );
  const ev14Delta = useMemo(
    () => computeEvidenceKnockoutDelta('ev14', simConfig, activeResult),
    [simConfig, activeResult]
  );

  const p30Pct = activeResult.probRsiBy2030.p50 * 100;
  const p30BasePct = baselineResult.probRsiBy2030.p50 * 100;
  const p35Pct = activeResult.probRsiBy2035 * 100;
  const rEffCur = activeResult.currentREff.p50;
  const ctrl29 = activeResult.controlMargin2029;
  const ctrlBase29 = baselineResult.controlMargin2029;

  const isEv15KO = (evidenceWeights.ev15 ?? 1) < 0.05;
  const isEv14KO = (evidenceWeights.ev14 ?? 1) < 0.05;
  const isAlignOn = interventions.automated_alignment_surge.enabled;
  const isEvalGateOn = interventions.eval_gated_thresholds.enabled;

  const isOtherMetric = !HERO_LENSES.some((l) => l.key === selectedObservable);

  return (
    <div className="space-y-6">
      {/* 1. CLEAN SCIENTIFIC HERO & 3-SECOND ANSWER CARDS */}
      <section className="space-y-4">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 font-mono-sci text-[11px] text-[#7B8190]">
            <span className="font-semibold uppercase tracking-wider text-[#1B4D89]">
              Central Question · AI Self-Improvement
            </span>
            <span>·</span>
            <span>Summary as of {formatQuarterLabel(epistemicQuarter)}</span>
            {hasActiveInterventions && (
              <span className="rounded-full bg-[#0D7A6F]/12 px-2 py-0.5 text-[10.5px] font-semibold text-[#0D7A6F]">
                Policy Simulation Active
              </span>
            )}
          </div>

          <h1 className="mt-2 font-serif-editorial text-[26px] font-medium leading-[1.25] tracking-[-0.01em] text-[#16181D] md:text-[31px]">
            Is AI entering a self-reinforcing loop of improving itself?
          </h1>

          <p className="mt-2 text-[14.5px] leading-relaxed text-[#474D59]">
            <strong className="font-semibold text-[#16181D]">Not yet — but it is getting closer.</strong>{' '}
            Top AI tools already help researchers build AI about{' '}
            <span className="font-mono-sci font-semibold text-[#16181D]">
              {curRow.aiRdMultiplier.toFixed(1)}× faster
            </span>
            , yet slow real-world testing and an audit showing 31% of unattended AI gains were hidden shortcuts{' '}
            <button
              onClick={() => inspectEvidenceItem('ev15')}
              className="rounded border border-[#DCD8CE] bg-[#FFFFFF] px-1.5 py-0.2 font-mono-sci text-[11.5px] font-semibold text-[#1B4D89] hover:border-[#1B4D89]"
            >
              EV-15
            </button>{' '}
            still keep progress from running away. Combining four competing scientific views gives a{' '}
            <strong className={hasActiveInterventions ? 'text-[#0D7A6F]' : 'text-[#1B4D89]'}>
              {p30Pct.toFixed(0)}% chance
            </strong>{' '}
            of crossing the self-sustaining threshold before 2030.
          </p>
        </div>

        {/* 3 Clean Scannable Answer Cards (Plain English + Exact Formal Quantities) */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {/* Card 1: Where we are now */}
          <button
            onClick={() => setSelectedObservable('rEff')}
            className={`group rounded-xl border bg-[#FFFFFF] p-4 text-left transition-all ${
              selectedObservable === 'rEff'
                ? 'border-[#1B4D89]/45 shadow-[0_2px_10px_rgba(27,77,137,0.07)]'
                : 'border-[#E2DFD7] hover:border-[#CCC7BA]'
            }`}
          >
            <div className="flex items-center justify-between text-[11.5px] font-medium text-[#525866]">
              <span>1. Where we are today</span>
              <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                {technicalMode ? 'Loop Gain R_eff' : 'Momentum'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-sci text-[28px] font-semibold leading-none text-[#1B4D89]">
                {rEffCur.toFixed(2)}
              </span>
              <span className="font-mono-sci text-[12px] text-[#7B8190]">
                / 1.00 tipping point
              </span>
            </div>
            <div className="mt-1.5 text-[12.5px] font-semibold text-[#16181D]">
              {rEffCur >= 1.0
                ? technicalMode
                  ? 'Supercritical Recursive Loop'
                  : 'Self-Sustaining Loop'
                : rEffCur >= 0.5
                  ? technicalMode
                    ? 'Assisted R&D (Subcritical)'
                    : 'AI Assists Research (Still Bounded)'
                  : 'Human-Led Progress'}
            </div>
            <p className="mt-1 text-[12px] leading-snug text-[#525866]">
              AI speeds up AI research, but real-world limits still hold it back (likely range:{' '}
              <span className="font-mono-sci">
                {activeResult.currentREff.p10.toFixed(2)}–{activeResult.currentREff.p90.toFixed(2)}
              </span>
              ).
            </p>
          </button>

          {/* Card 2: Future Outlook & Disagreement */}
          <button
            onClick={() => setActiveTab('disagreement')}
            className="group rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 text-left transition-all hover:border-[#1B4D89]/50 hover:shadow-[0_2px_10px_rgba(22,24,29,0.05)]"
          >
            <div className="flex items-center justify-between text-[11.5px] font-medium text-[#525866]">
              <span>2. Snowball chance by 2030</span>
              <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                {technicalMode ? 'P(R_eff ≥ 1.0)' : '4-view average'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`font-mono-sci text-[28px] font-semibold leading-none ${
                  hasActiveInterventions ? 'text-[#0D7A6F]' : 'text-[#16181D]'
                }`}
              >
                {p30Pct.toFixed(0)}%
              </span>
              {hasActiveInterventions && Math.abs(p30Pct - p30BasePct) >= 0.5 ? (
                <span className="rounded bg-[#0D7A6F]/12 px-1.5 py-0.5 font-mono-sci text-[11px] font-semibold text-[#0D7A6F]">
                  {p30Pct - p30BasePct > 0 ? '+' : ''}
                  {(p30Pct - p30BasePct).toFixed(0)} pts vs baseline
                </span>
              ) : (
                <span className="font-mono-sci text-[12px] text-[#7B8190]">
                  ({p35Pct.toFixed(0)}% by 2035)
                </span>
              )}
            </div>
            <div className="mt-1.5 text-[12.5px] font-semibold text-[#16181D]">
              Experts Strongly Disagree
            </div>
            <p className="mt-1 text-[12px] leading-snug text-[#525866]">
              Competing views range from{' '}
              <span className="font-mono-sci font-semibold text-[#2E7D5B]">
                {(activeResult.modelRuns.m3_physical_bottleneck.probRsiBy2030 * 100).toFixed(0)}%
              </span>{' '}
              to{' '}
              <span className="font-mono-sci font-semibold text-[#B84A27]">
                {(activeResult.modelRuns.m1_scaling_loop.probRsiBy2030 * 100).toFixed(0)}%
              </span>
              . <span className="font-medium text-[#1B4D89] group-hover:underline">See why →</span>
            </p>
          </button>

          {/* Card 3: Core Downstream Consequence */}
          <button
            onClick={() => setSelectedObservable('controlMargin')}
            className={`group rounded-xl border bg-[#FFFFFF] p-4 text-left transition-all ${
              selectedObservable === 'controlMargin'
                ? 'border-[#0D7A6F]/55 shadow-[0_2px_10px_rgba(13,122,111,0.08)]'
                : 'border-[#E2DFD7] hover:border-[#CCC7BA]'
            }`}
          >
            <div className="flex items-center justify-between text-[11.5px] font-medium text-[#525866]">
              <span>3. Can safety keep up? (2029)</span>
              <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                {technicalMode ? 'Margin Δ_ctrl' : 'Safety vs. speed'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`font-mono-sci text-[28px] font-semibold leading-none ${
                  ctrl29 < -0.15
                    ? 'text-[#C23B2B]'
                    : ctrl29 >= 0.05
                      ? 'text-[#0D7A6F]'
                      : 'text-[#B86B11]'
                }`}
              >
                {technicalMode
                  ? ctrl29 >= 0
                    ? `+${ctrl29.toFixed(2)}`
                    : ctrl29.toFixed(2)
                  : ctrl29 < -0.15
                    ? 'Falling Behind'
                    : ctrl29 >= 0.05
                      ? 'Keeping Pace'
                      : 'Barely Even'}
              </span>
              {hasActiveInterventions && Math.abs(ctrl29 - ctrlBase29) >= 0.05 && (
                <span className="rounded bg-[#0D7A6F]/12 px-1.5 py-0.5 font-mono-sci text-[11px] font-semibold text-[#0D7A6F]">
                  {ctrl29 - ctrlBase29 > 0 ? '+' : ''}
                  {(ctrl29 - ctrlBase29).toFixed(2)}
                </span>
              )}
            </div>
            <div
              className={`mt-1.5 text-[12.5px] font-semibold ${
                ctrl29 < -0.15
                  ? 'text-[#C23B2B]'
                  : ctrl29 >= 0.05
                    ? 'text-[#0D7A6F]'
                    : 'text-[#B86B11]'
              }`}
            >
              {ctrl29 < -0.15
                ? 'AI Speed Outpaces Safety Audits'
                : ctrl29 >= 0.05
                  ? 'Safety Audits Finish Ahead of Doubling'
                  : 'Safety & Speed Roughly Tied'}
            </div>
            <p className="mt-1 text-[12px] leading-snug text-[#525866]">
              AI doubles every{' '}
              <span className="font-mono-sci font-medium text-[#16181D]">
                {activeResult.capDoublingMonths2029.toFixed(1)} mo
              </span>{' '}
              while thorough safety checks take{' '}
              <span className="font-mono-sci font-medium text-[#16181D]">
                {activeResult.verifyCycleMonths2029.toFixed(1)} mo
              </span>
              .
            </p>
          </button>
        </div>
      </section>

      {/* 2. FOCAL POINT: ONE COMMANDING TRAJECTORY CHART + ONE INTERACTIVE STRESS-TEST PANEL */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT 8 COLS: Clean, Uncluttered Interactive Trajectory Canvas */}
        <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_4px_rgba(22,24,29,0.03)] sm:p-5 lg:col-span-8">
          {/* Lens Picker (5 plain-English buttons + More dropdown for all 10) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] pb-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {HERO_LENSES.map((lens) => {
                const active = selectedObservable === lens.key;
                return (
                  <button
                    key={lens.key}
                    onClick={() => setSelectedObservable(lens.key)}
                    className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                      active
                        ? 'bg-[#16181D] text-white'
                        : 'bg-[#F5F3EE] text-[#525866] hover:bg-[#EAE6DC] hover:text-[#16181D]'
                    }`}
                  >
                    {lens.label}
                  </button>
                );
              })}

              <select
                value={isOtherMetric ? selectedObservable : ''}
                onChange={(e) => {
                  if (e.target.value) setSelectedObservable(e.target.value as ObservableKey);
                }}
                aria-label="Additional technical observables"
                className={`rounded-md border px-2 py-1.5 text-[12px] font-medium focus:outline-none ${
                  isOtherMetric
                    ? 'border-[#16181D] bg-[#16181D] text-white'
                    : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866]'
                }`}
              >
                <option value="" disabled>
                  More…
                </option>
                {OBSERVABLE_LIST.filter((k) => !HERO_LENSES.some((l) => l.key === k)).map((k) => (
                  <option key={k} value={k} className="bg-white text-[#16181D]">
                    {OBSERVABLES[k].shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Clean Opt-In Layer Toggles */}
            <div className="flex items-center gap-1.5 text-[11.5px]">
              <button
                onClick={() => setShowModels((v) => !v)}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                  showModels
                    ? 'border-[#1B4D89] bg-[#1B4D89]/10 text-[#1B4D89]'
                    : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#525866] hover:border-[#1B4D89]/50 hover:text-[#16181D]'
                }`}
                title="Overlay all 4 competing theoretical models (M1–M4)"
              >
                {showModels ? 'Hide 4 Models' : '+ Compare 4 Models'}
              </button>
              <button
                onClick={() => setShowBands((v) => !v)}
                className={`hidden rounded-md border px-2 py-1 font-medium transition-colors sm:inline-flex ${
                  showBands
                    ? 'border-[#DCD8CE] bg-[#F5F3EE] text-[#353A44]'
                    : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#7B8190]'
                }`}
                title="Toggle 50% and 80% uncertainty range shading"
              >
                Uncertainty
              </button>
            </div>
          </div>

          {/* Metric Header + Plain-English Meaning + Trace Provenance */}
          <div className="mt-3.5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#16181D]">
                {technicalMode ? curMeta.techLabel : curMeta.label}
              </h2>
              <p className="mt-0.5 max-w-2xl text-[12.5px] leading-relaxed text-[#525866]">
                {curMeta.description}
              </p>
            </div>
            <button
              onClick={() => inspectNodeEvidence(curMeta.linkedNode)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-2.5 py-1 text-[11.5px] font-medium text-[#1B4D89] hover:border-[#1B4D89]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>See Studies</span>
            </button>
          </div>

          {/* Main Interactive SVG Trajectory */}
          <div className="mt-2">
            <TrajectoryChart
              observable={selectedObservable}
              baseline={baselineResult}
              active={activeResult}
              compare={compareResult}
              hasCounterfactual={hasActiveInterventions}
              showModels={showModels}
              showBands={showBands}
              technicalMode={technicalMode}
              height={355}
            />
          </div>

          {/* Minimal, Clean Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE6] pt-2.5 text-[11px] text-[#525866]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5">
                <span className="h-[2.5px] w-4 bg-[#16181D]" />
                Observed (2022–2026)
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className={`h-[2.5px] w-4 ${
                    hasActiveInterventions ? 'bg-[#0D7A6F]' : 'bg-[#1B4D89]'
                  }`}
                />
                {hasActiveInterventions ? 'With Your Policy' : 'Consensus Median'}
              </span>
              {showBands && (
                <span className="flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-4 rounded-xs ${
                      hasActiveInterventions ? 'bg-[#0D7A6F]/25' : 'bg-[#1B4D89]/25'
                    }`}
                  />
                  50% &amp; 80% Uncertainty Range
                </span>
              )}
              {showModels &&
                MODEL_ORDER.map((mId) => (
                  <span key={mId} className="flex items-center gap-1 font-mono-sci text-[10.5px]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: MODELS[mId].color }}
                    />
                    {MODELS[mId].shortName}
                  </span>
                ))}
            </div>
            <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
              Hover chart to inspect exact quantiles
            </span>
          </div>
        </div>

        {/* RIGHT 4 COLS: ONE Focused Interactive "Try Stress-Testing the Model" Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_4px_rgba(22,24,29,0.03)] sm:p-5 lg:col-span-4">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-1.5 font-mono-sci text-[10.5px] font-semibold uppercase tracking-wider text-[#1B4D89]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Interactive Model Sandbox</span>
              </div>
              <h2 className="mt-1 text-[16px] font-semibold text-[#16181D]">
                Test What Changes the Forecast
              </h2>
              <p className="mt-0.5 text-[12.5px] leading-snug text-[#525866]">
                Every number on this page runs a live coupled model. Flip any assumption below to watch the forecast respond in real time.
              </p>
            </div>

            {/* Experiment 1: Knockout Evidence */}
            <div className="space-y-2 rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E5108]">
                  A. Challenge Key Evidence
                </span>
                <button
                  onClick={() => inspectEvidenceItem('ev15')}
                  className="font-mono-sci text-[10.5px] text-[#1B4D89] hover:underline"
                >
                  All 18 studies →
                </button>
              </div>

              {/* Study 1: EV-15 */}
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#E6E2D9] bg-[#FFFFFF] p-2.5">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-[#16181D]">
                    Ignore 31% Shortcut Audit
                  </div>
                  <div className="font-mono-sci text-[10.5px] text-[#525866]">
                    EV-15 · Shifts 2030 odds{' '}
                    <span className="font-semibold text-[#C23B2B]">
                      {ev15Delta.deltaProb2030pp >= 0 ? '+' : ''}
                      {ev15Delta.deltaProb2030pp.toFixed(0)} pts
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => toggleEvidenceKnockout('ev15')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 font-mono-sci text-[10.5px] font-semibold transition-colors ${
                    isEv15KO
                      ? 'border-[#C23B2B] bg-[#C23B2B] text-white'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#353A44] hover:border-[#C23B2B] hover:text-[#C23B2B]'
                  }`}
                >
                  {isEv15KO ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  <span>{isEv15KO ? 'Restore' : 'Exclude'}</span>
                </button>
              </div>

              {/* Study 2: EV-14 */}
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#E6E2D9] bg-[#FFFFFF] p-2.5">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-[#16181D]">
                    Ignore 24h Autonomous Loops
                  </div>
                  <div className="font-mono-sci text-[10.5px] text-[#525866]">
                    EV-14 · Shifts 2030 odds{' '}
                    <span className="font-semibold text-[#2E7D5B]">
                      {ev14Delta.deltaProb2030pp >= 0 ? '+' : ''}
                      {ev14Delta.deltaProb2030pp.toFixed(0)} pts
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => toggleEvidenceKnockout('ev14')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 font-mono-sci text-[10.5px] font-semibold transition-colors ${
                    isEv14KO
                      ? 'border-[#C23B2B] bg-[#C23B2B] text-white'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#353A44] hover:border-[#C23B2B] hover:text-[#C23B2B]'
                  }`}
                >
                  {isEv14KO ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  <span>{isEv14KO ? 'Restore' : 'Exclude'}</span>
                </button>
              </div>
            </div>

            {/* Experiment 2: Simulate a Policy Response */}
            <div className="space-y-2 rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0D7A6F]">
                  B. Test a Policy Response
                </span>
                <button
                  onClick={() => setActiveTab('interventions')}
                  className="font-mono-sci text-[10.5px] text-[#0D7A6F] hover:underline"
                >
                  All 7 Policies →
                </button>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[#E6E2D9] bg-[#FFFFFF] p-2.5 hover:border-[#0D7A6F]/50">
                <div>
                  <div className="text-[12px] font-semibold text-[#16181D]">
                    Automated Safety &amp; Testing Surge
                  </div>
                  <div className="text-[11px] text-[#525866]">
                    Use AI power to speed up safety audits alongside capability
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isAlignOn}
                  onChange={() => {
                    updateIntervention('automated_alignment_surge', {
                      enabled: !isAlignOn,
                      intensity: 85,
                    });
                    if (!isAlignOn) setSelectedObservable('controlMargin');
                  }}
                  className="h-4 w-4 shrink-0 accent-[#0D7A6F]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-[#E6E2D9] bg-[#FFFFFF] p-2.5 hover:border-[#0D7A6F]/50">
                <div>
                  <div className="text-[12px] font-semibold text-[#16181D]">
                    Safety-Gated Pause Triggers
                  </div>
                  <div className="text-[11px] text-[#525866]">
                    Pause training if momentum nears runaway before safety catches up
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isEvalGateOn}
                  onChange={() => {
                    updateIntervention('eval_gated_thresholds', {
                      enabled: !isEvalGateOn,
                      intensity: 80,
                    });
                  }}
                  className="h-4 w-4 shrink-0 accent-[#0D7A6F]"
                />
              </label>
            </div>

            {/* Experiment 3: Time Machine */}
            <div className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4D89]">
                C. Inspect Past Understanding
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => setCompareQuarter(compareQuarter === 2024.75 ? null : 2024.75)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                    compareQuarter === 2024.75
                      ? 'border-[#B86B11] bg-[#FDF7EC] text-[#8E5108]'
                      : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#353A44] hover:border-[#1B4D89]'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{compareQuarter === 2024.75 ? 'Hide 2024 Ghost' : 'Compare vs 2024'}</span>
                </button>
                <button
                  onClick={() => setTimeMachineOpen(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#FFFFFF] px-2.5 py-1.5 text-[11.5px] font-medium text-[#353A44] hover:border-[#1B4D89] hover:text-[#1B4D89]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Open Time Machine</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROGRESSIVE DISCLOSURE: EXPANDABLE EMPIRICAL DETAILS & PHASE SPECTRUM */}
      <section className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <button
          onClick={() => setShowAllTelemetry((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-[#FAF9F6]"
        >
          <div>
            <h2 className="text-[14px] font-semibold text-[#16181D]">
              Today’s Real-World Measurements &amp; Tipping-Point Gauge
            </h2>
            <p className="text-[12px] text-[#525866]">
              See all 6 baseline numbers (solo work horizon, software efficiency, electricity demand, misuse risk) and where each of the four views sits relative to the 1.0 tipping point.
            </p>
          </div>
          <span className="ml-4 inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-2.5 py-1 font-mono-sci text-[11px] font-medium text-[#525866]">
            {showAllTelemetry ? (
              <>
                <span>Collapse</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>Expand Details</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </span>
        </button>

        {showAllTelemetry && (
          <div className="space-y-4 border-t border-[#ECE9E1] px-5 py-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: 'Autonomy Horizon',
                  now:
                    curRow.autonomyHorizonHours >= 48
                      ? `${(curRow.autonomyHorizonHours / 24).toFixed(1)}d`
                      : `${curRow.autonomyHorizonHours.toFixed(1)} hrs`,
                  p30:
                    row2030Act.autonomyHorizonHours >= 48
                      ? `${(row2030Act.autonomyHorizonHours / 24).toFixed(0)}d`
                      : `${row2030Act.autonomyHorizonHours.toFixed(0)}h`,
                  obs: 'autonomyHorizonHours' as ObservableKey,
                },
                {
                  label: 'ML R&D Speedup',
                  now: `${curRow.aiRdMultiplier.toFixed(2)}×`,
                  p30: `${row2030Act.aiRdMultiplier.toFixed(1)}×`,
                  obs: 'aiRdMultiplier' as ObservableKey,
                },
                {
                  label: 'Alg. Efficiency',
                  now: `+${curRow.algEfficiencyOOM.toFixed(2)} OOM`,
                  p30: `+${row2030Act.algEfficiencyOOM.toFixed(1)}`,
                  obs: 'algEfficiencyOOM' as ObservableKey,
                },
                {
                  label: 'Science Uplift (2032)',
                  now: `${curRow.scientificUplift.toFixed(1)}×`,
                  p30: `${activeResult.scientificUplift2032.toFixed(1)}×`,
                  obs: 'scientificUplift' as ObservableKey,
                },
                {
                  label: 'Dual-Use Risk (2030)',
                  now: `${curRow.dualUseRisk.toFixed(0)}/100`,
                  p30: `${activeResult.dualUseRisk2030.toFixed(0)}/100`,
                  obs: 'dualUseRisk' as ObservableKey,
                },
                {
                  label: 'AI Power Demand',
                  now: `${curRow.powerDemandGW.toFixed(1)} GW`,
                  p30: `${row2030Act.powerDemandGW.toFixed(0)} GW`,
                  obs: 'powerDemandGW' as ObservableKey,
                },
              ].map((t) => (
                <button
                  key={t.label}
                  onClick={() => setSelectedObservable(t.obs)}
                  className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-3 text-left transition-colors hover:border-[#1B4D89]/45"
                >
                  <div className="text-[11px] font-medium text-[#7B8190]">{t.label}</div>
                  <div className="mt-1 font-mono-sci text-[16px] font-semibold text-[#16181D]">
                    {t.now}
                  </div>
                  <div className="mt-0.5 font-mono-sci text-[10.5px] text-[#525866]">
                    2030 proj: <strong>{t.p30}</strong>
                  </div>
                </button>
              ))}
            </div>

            <RegimePhaseDial
              baseline={baselineResult}
              active={activeResult}
              hasCounterfactual={hasActiveInterventions}
              technicalMode={technicalMode}
            />
          </div>
        )}
      </section>

      {/* 4. GUIDED DEEP-DIVE PORTALS (Clear Curated Next Steps) */}
      <section>
        <h2 className="mb-2.5 font-mono-sci text-[11px] font-semibold uppercase tracking-wider text-[#7B8190]">
          Go Deeper Into the Model
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              tab: 'mechanisms' as const,
              icon: GitBranch,
              accent: '#1B4D89',
              title: 'How It Works',
              question: 'See how the self-improvement loop actually works — and what real-world limits slow it down.',
            },
            {
              tab: 'disagreement' as const,
              icon: Scale,
              accent: '#B84A27',
              title: 'Why Experts Disagree',
              question: 'Compare all 4 competing views and the 5 real-world tests that would settle the debate.',
            },
            {
              tab: 'interventions' as const,
              icon: FlaskConical,
              accent: '#0D7A6F',
              title: 'Policy Options',
              question: 'Test 7 technical and governance choices, their honest costs, and what happens if rivals cheat.',
            },
            {
              tab: 'history' as const,
              icon: History,
              accent: '#6D4C9A',
              title: 'Track Record',
              question: 'See how consensus changed since 2023 — including candidly where this model was wrong.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                onClick={() => setActiveTab(card.tab)}
                className="group flex flex-col justify-between rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 text-left transition-all hover:border-[#1B4D89]/50 hover:shadow-[0_2px_10px_rgba(22,24,29,0.05)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${card.accent}14`, color: card.accent }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#9EA4B0] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1B4D89]" />
                  </div>
                  <h3 className="mt-3 text-[14px] font-semibold text-[#16181D]">{card.title}</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#525866]">{card.question}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
