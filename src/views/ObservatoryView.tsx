import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  FlaskConical,
  GitBranch,
  Layers,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EVIDENCE_ITEMS, MODEL_ORDER, MODELS, OBSERVABLES } from '../engine/data';
import { computeEvidenceKnockoutDelta, formatQuarterLabel } from '../engine/simulation';
import { ObservableKey } from '../engine/types';
import { useMeridian } from '../state/MeridianContext';
import { RegimePhaseDial } from '../viz/RegimePhaseDial';
import { TrajectoryChart } from '../viz/TrajectoryChart';

const PRIMARY_OBSERVABLES: ObservableKey[] = [
  'rEff',
  'controlMargin',
  'capabilityIndex',
  'autonomyHorizonHours',
  'aiRdMultiplier',
  'scientificUplift',
  'dualUseRisk',
];

const SECONDARY_OBSERVABLES: ObservableKey[] = [
  'algEfficiencyOOM',
  'laborAutomationPct',
  'powerDemandGW',
];

export const ObservatoryView: React.FC = () => {
  const {
    epistemicQuarter,
    compareQuarter,
    setCompareQuarter,
    baselineResult,
    activeResult,
    compareResult,
    hasActiveInterventions,
    selectedObservable,
    setSelectedObservable,
    evidenceWeights,
    toggleEvidenceKnockout,
    interventions,
    mechanisms,
    customModelWeights,
    setActiveTab,
    inspectEvidenceItem,
    inspectNodeEvidence,
    applyInterventionPreset,
  } = useMeridian();

  const [showModels, setShowModels] = useState(true);
  const [showBands, setShowBands] = useState(true);

  const curMeta = OBSERVABLES[selectedObservable];
  const curRow = useMemo(() => {
    const idx = activeResult.ensembleMedian.findIndex((p) => p.year >= epistemicQuarter - 0.05);
    return activeResult.ensembleMedian[Math.max(0, idx === -1 ? 19 : idx)];
  }, [activeResult, epistemicQuarter]);

  const idx2030 = activeResult.ensembleMedian.findIndex((p) => Math.abs(p.year - 2030.75) < 0.01);
  const row2030Act = activeResult.ensembleMedian[idx2030] ?? activeResult.ensembleMedian[35];
  const row2030Base = baselineResult.ensembleMedian[idx2030] ?? baselineResult.ensembleMedian[35];

  // Top 3 load-bearing empirical studies for instant knockout stress-testing
  const topCruxStudies = useMemo(() => {
    const config = {
      epistemicQuarter,
      evidenceWeights,
      interventions,
      mechanisms,
      customModelWeights,
    };
    return EVIDENCE_ITEMS.filter((e) => e.quarter <= epistemicQuarter + 1e-6 && e.isCrux)
      .map((ev) => ({
        ev,
        delta: computeEvidenceKnockoutDelta(ev.id, config, activeResult),
      }))
      .sort((a, b) => Math.abs(b.delta.deltaProb2030pp) - Math.abs(a.delta.deltaProb2030pp))
      .slice(0, 3);
  }, [epistemicQuarter, evidenceWeights, interventions, mechanisms, customModelWeights, activeResult]);

  const p30Pct = (activeResult.probRsiBy2030.p50 * 100).toFixed(0);
  const p35Pct = (activeResult.probRsiBy2035 * 100).toFixed(0);

  return (
    <div className="space-y-5">
      {/* Dynamic Scientific Synthesis Banner */}
      <section className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] px-5 py-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#7B8190]">
              <span className="font-semibold text-[#1B4D89]">
                Living Consensus Synthesis · {formatQuarterLabel(epistemicQuarter)}
              </span>
              <span>·</span>
              <span>Central Case: Recursive AI Self-Improvement</span>
              {hasActiveInterventions && (
                <span className="rounded bg-[#0D7A6F]/12 px-1.5 py-0.5 font-semibold text-[#0D7A6F]">
                  Counterfactual Policy Overlay Active
                </span>
              )}
            </div>

            <h1 className="mt-1.5 font-serif-editorial text-[21px] font-medium leading-[1.35] text-[#16181D] md:text-[23px]">
              Frontier AI currently operates in a{' '}
              <span className="underline decoration-[#1B4D89]/40 decoration-2 underline-offset-4">
                {activeResult.currentREff.p50 >= 1.0
                  ? 'supercritical recursive regime'
                  : activeResult.currentREff.p50 >= 0.55
                    ? 'subcritical assisted-R&D regime'
                    : 'human-paced scaling regime'}
              </span>{' '}
              (<span className="font-mono-sci text-[19px]">R_eff = {activeResult.currentREff.p50.toFixed(2)}</span>),
              with a{' '}
              <strong className={hasActiveInterventions ? 'text-[#0D7A6F]' : 'text-[#1B4D89]'}>
                {p30Pct}%
              </strong>{' '}
              posterior probability of supercritical recursive self-improvement by 2030 ({p35Pct}% by 2035).
            </h1>

            <p className="mt-2 text-[13px] leading-relaxed text-[#525866]">
              Ensemble uncertainty remains wide across competing paradigms (
              <span className="font-mono-sci text-[12px] font-medium text-[#B84A27]">
                M1: {(activeResult.modelRuns.m1_scaling_loop.probRsiBy2030 * 100).toFixed(0)}%
              </span>{' '}
              vs.{' '}
              <span className="font-mono-sci text-[12px] font-medium text-[#2E7D5B]">
                M3: {(activeResult.modelRuns.m3_physical_bottleneck.probRsiBy2030 * 100).toFixed(0)}%
              </span>
              ), governed primarily by whether 24-hour autonomous research loops{' '}
              <button
                onClick={() => inspectEvidenceItem('ev14')}
                className="inline-flex items-center rounded border border-[#DCD8CE] bg-[#FAF9F6] px-1.5 py-0.2 font-mono-sci text-[11px] font-semibold text-[#1B4D89] hover:border-[#1B4D89]"
              >
                EV-14
              </button>{' '}
              can overcome the 31% silent verification &amp; reward-hacking tax{' '}
              <button
                onClick={() => inspectEvidenceItem('ev15')}
                className="inline-flex items-center rounded border border-[#DCD8CE] bg-[#FAF9F6] px-1.5 py-0.2 font-mono-sci text-[11px] font-semibold text-[#1B4D89] hover:border-[#1B4D89]"
              >
                EV-15
              </button>{' '}
              and idea depletion{' '}
              <button
                onClick={() => inspectEvidenceItem('ev13')}
                className="inline-flex items-center rounded border border-[#DCD8CE] bg-[#FAF9F6] px-1.5 py-0.2 font-mono-sci text-[11px] font-semibold text-[#1B4D89] hover:border-[#1B4D89]"
              >
                EV-13
              </button>
              .
            </p>
          </div>

          {/* Quick Action Strip */}
          <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
            <button
              onClick={() => setActiveTab('mechanisms')}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-1.5 text-[12px] font-medium text-[#16181D] transition-colors hover:border-[#1B4D89] hover:text-[#1B4D89]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Dissect Feedback Loop</span>
              <ArrowRight className="h-3 w-3" />
            </button>
            <button
              onClick={() => {
                if (!hasActiveInterventions) applyInterventionPreset('alignment_first');
                setActiveTab('interventions');
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0D7A6F]/35 bg-[#0D7A6F]/10 px-3 py-1.5 text-[12px] font-medium text-[#0D7A6F] transition-colors hover:bg-[#0D7A6F]/18"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {hasActiveInterventions ? 'Edit Active Interventions' : 'Simulate Alignment Surge'}
              </span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </section>

      {/* Main 12-Column Observatory Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT 8 COLS: Interactive Trajectory Horizon + Phase Space */}
        <div className="space-y-4 lg:col-span-8">
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            {/* Observable Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] pb-3">
              <div className="flex flex-wrap items-center gap-1">
                {PRIMARY_OBSERVABLES.map((key) => {
                  const m = OBSERVABLES[key];
                  const active = selectedObservable === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedObservable(key)}
                      className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                        active
                          ? 'bg-[#16181D] text-white'
                          : 'bg-[#F5F3EE] text-[#525866] hover:bg-[#EAE6DC] hover:text-[#16181D]'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  );
                })}
                <select
                  value={SECONDARY_OBSERVABLES.includes(selectedObservable) ? selectedObservable : ''}
                  onChange={(e) => {
                    if (e.target.value) setSelectedObservable(e.target.value as ObservableKey);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11.5px] font-medium focus:outline-none ${
                    SECONDARY_OBSERVABLES.includes(selectedObservable)
                      ? 'border-[#16181D] bg-[#16181D] text-white'
                      : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866]'
                  }`}
                >
                  <option value="" disabled>
                    More metrics…
                  </option>
                  {SECONDARY_OBSERVABLES.map((k) => (
                    <option key={k} value={k} className="bg-white text-[#16181D]">
                      {OBSERVABLES[k].shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              {/* Layer Toggles */}
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  onClick={() => setShowModels((v) => !v)}
                  className={`rounded border px-2 py-0.5 font-medium transition-colors ${
                    showModels
                      ? 'border-[#1B4D89]/40 bg-[#1B4D89]/10 text-[#1B4D89]'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#7B8190]'
                  }`}
                >
                  4 Models
                </button>
                <button
                  onClick={() => setShowBands((v) => !v)}
                  className={`rounded border px-2 py-0.5 font-medium transition-colors ${
                    showBands
                      ? 'border-[#1B4D89]/40 bg-[#1B4D89]/10 text-[#1B4D89]'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#7B8190]'
                  }`}
                >
                  CI Fans
                </button>
                <button
                  onClick={() => setCompareQuarter(compareQuarter === 2024.75 ? null : 2024.75)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium transition-colors ${
                    compareQuarter !== null
                      ? 'border-[#B86B11]/45 bg-[#FDF7EC] text-[#8E5108]'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#7B8190]'
                  }`}
                  title="Overlay humanity's Q4 2024 forecast as a ghost curve"
                >
                  <Layers className="h-3 w-3" />
                  <span>vs 2024</span>
                </button>
              </div>
            </div>

            {/* Selected Observable Description + Trace Provenance Link */}
            <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[14.5px] font-semibold text-[#16181D]">{curMeta.label}</h2>
                  <span className="font-mono-sci text-[11px] text-[#7B8190]">({curMeta.unit})</span>
                </div>
                <p className="mt-0.5 max-w-2xl text-[12px] text-[#525866]">{curMeta.description}</p>
              </div>
              <button
                onClick={() => inspectNodeEvidence(curMeta.linkedNode)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#1B4D89] hover:border-[#1B4D89]"
              >
                <BookOpen className="h-3 w-3" />
                <span>Trace Evidence</span>
              </button>
            </div>

            {/* SVG Scientific Trajectory Plot */}
            <div className="mt-2">
              <TrajectoryChart
                observable={selectedObservable}
                baseline={baselineResult}
                active={activeResult}
                compare={compareResult}
                hasCounterfactual={hasActiveInterventions}
                showModels={showModels}
                showBands={showBands}
                height={365}
              />
            </div>

            {/* Chart Footer Legend */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE6] pt-2.5 text-[10.5px] text-[#525866]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-[2.5px] w-4 bg-[#16181D]" />
                  Observed Telemetry
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={`h-[2.5px] w-4 ${
                      hasActiveInterventions ? 'bg-[#0D7A6F]' : 'bg-[#1B4D89]'
                    }`}
                  />
                  {hasActiveInterventions ? 'Counterfactual Median' : 'Ensemble Median (p50)'}
                </span>
                {showBands && (
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-4 rounded-xs ${
                        hasActiveInterventions ? 'bg-[#0D7A6F]/25' : 'bg-[#1B4D89]/25'
                      }`}
                    />
                    50% IQR &amp; 80% CI
                  </span>
                )}
                {showModels &&
                  MODEL_ORDER.map((mId) => (
                    <span key={mId} className="flex items-center gap-1 font-mono-sci">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: MODELS[mId].color }}
                      />
                      {MODELS[mId].code} ({(activeResult.modelWeights[mId] * 100).toFixed(0)}%)
                    </span>
                  ))}
              </div>
              <button
                onClick={() => setActiveTab('disagreement')}
                className="inline-flex items-center gap-1 font-medium text-[#1B4D89] hover:underline"
              >
                <Scale className="h-3 w-3" />
                <span>Why models diverge →</span>
              </button>
            </div>
          </div>

          {/* Criticality Phase Space Spectrum */}
          <RegimePhaseDial
            baseline={baselineResult}
            active={activeResult}
            hasCounterfactual={hasActiveInterventions}
          />
        </div>

        {/* RIGHT 4 COLS: State Anchors, Consequence Matrix, Live Knockout Cruxes */}
        <div className="space-y-4 lg:col-span-4">
          {/* 1. Current Empirical State Anchors */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[12.5px] font-semibold uppercase tracking-wider text-[#525866]">
                Current State Telemetry
              </h2>
              <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                {formatQuarterLabel(epistemicQuarter)}
              </span>
            </div>

            <div className="mt-2.5 divide-y divide-[#F0EDE6]">
              {[
                {
                  label: 'Autonomous Task Horizon (50%)',
                  value:
                    curRow.autonomyHorizonHours >= 48
                      ? `${(curRow.autonomyHorizonHours / 24).toFixed(1)} days`
                      : `${curRow.autonomyHorizonHours.toFixed(1)} hrs`,
                  proj30:
                    row2030Act.autonomyHorizonHours >= 48
                      ? `${(row2030Act.autonomyHorizonHours / 24).toFixed(0)}d`
                      : `${row2030Act.autonomyHorizonHours.toFixed(0)}h`,
                  obs: 'autonomyHorizonHours' as ObservableKey,
                },
                {
                  label: 'Effective ML R&D Speedup',
                  value: `${curRow.aiRdMultiplier.toFixed(2)}×`,
                  proj30: `${row2030Act.aiRdMultiplier.toFixed(1)}×`,
                  obs: 'aiRdMultiplier' as ObservableKey,
                },
                {
                  label: 'Cumulative Alg. Efficiency',
                  value: `+${curRow.algEfficiencyOOM.toFixed(2)} OOM`,
                  proj30: `+${row2030Act.algEfficiencyOOM.toFixed(1)}`,
                  obs: 'algEfficiencyOOM' as ObservableKey,
                },
                {
                  label: 'Capability Doubling (τ_cap)',
                  value: `${curRow.capDoublingMonths.toFixed(1)} mo`,
                  proj30: `${row2030Act.capDoublingMonths.toFixed(1)} mo`,
                  obs: 'capabilityIndex' as ObservableKey,
                },
                {
                  label: 'Independent Eval Latency (τ_ver)',
                  value: `${curRow.verifyCycleMonths.toFixed(1)} mo`,
                  proj30: `${row2030Act.verifyCycleMonths.toFixed(1)} mo`,
                  obs: 'controlMargin' as ObservableKey,
                },
                {
                  label: 'Global Frontier Power Demand',
                  value: `${curRow.powerDemandGW.toFixed(1)} GW`,
                  proj30: `${row2030Act.powerDemandGW.toFixed(0)} GW`,
                  obs: 'powerDemandGW' as ObservableKey,
                },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => setSelectedObservable(item.obs)}
                  className={`flex w-full items-center justify-between py-2 text-left transition-colors hover:bg-[#FAF9F6] ${
                    selectedObservable === item.obs ? 'bg-[#1B4D89]/[0.04] px-1.5 -mx-1.5 rounded' : ''
                  }`}
                >
                  <span className="text-[12px] text-[#353A44]">{item.label}</span>
                  <div className="flex items-baseline gap-2 font-mono-sci">
                    <span className="text-[12.5px] font-semibold text-[#16181D]">{item.value}</span>
                    <span className="text-[10px] text-[#7B8190]">→ {item.proj30}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Downstream Consequences Horizon (2029–2032) */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-[#525866]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#1B4D89]" />
                <span>Consequence Horizon</span>
              </h2>
              <button
                onClick={() => setActiveTab('interventions')}
                className="font-mono-sci text-[10.5px] font-medium text-[#0D7A6F] hover:underline"
              >
                Policy Lab →
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {/* Control Margin */}
              <button
                onClick={() => setSelectedObservable('controlMargin')}
                className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-2.5 text-left transition-colors hover:border-[#1B4D89]/40"
              >
                <div className="text-[10.5px] font-medium text-[#7B8190]">Control Margin (2029)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className={`font-mono-sci text-[17px] font-semibold ${
                      activeResult.controlMargin2029 < -0.15
                        ? 'text-[#C23B2B]'
                        : activeResult.controlMargin2029 > 0.1
                          ? 'text-[#0D7A6F]'
                          : 'text-[#B86B11]'
                    }`}
                  >
                    {activeResult.controlMargin2029 >= 0 ? '+' : ''}
                    {activeResult.controlMargin2029.toFixed(2)}
                  </span>
                  {hasActiveInterventions && (
                    <span className="font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                      ({activeResult.controlMargin2029 - baselineResult.controlMargin2029 >= 0 ? '+' : ''}
                      {(activeResult.controlMargin2029 - baselineResult.controlMargin2029).toFixed(2)})
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#525866]">
                  {activeResult.controlMargin2029 < -0.15
                    ? 'Oversight Deficit'
                    : activeResult.controlMargin2029 > 0.1
                      ? 'Verification Surplus'
                      : 'Near Parity'}
                </div>
              </button>

              {/* Scientific Discovery */}
              <button
                onClick={() => setSelectedObservable('scientificUplift')}
                className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-2.5 text-left transition-colors hover:border-[#1B4D89]/40"
              >
                <div className="text-[10.5px] font-medium text-[#7B8190]">Science Uplift (2032)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono-sci text-[17px] font-semibold text-[#1B4D89]">
                    {activeResult.scientificUplift2032.toFixed(1)}×
                  </span>
                  {hasActiveInterventions && (
                    <span className="font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                      ({activeResult.scientificUplift2032 - baselineResult.scientificUplift2032 >= 0 ? '+' : ''}
                      {(activeResult.scientificUplift2032 - baselineResult.scientificUplift2032).toFixed(1)}×)
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#525866]">vs. 2022 discovery pace</div>
              </button>

              {/* Dual-Use Risk */}
              <button
                onClick={() => setSelectedObservable('dualUseRisk')}
                className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-2.5 text-left transition-colors hover:border-[#1B4D89]/40"
              >
                <div className="text-[10.5px] font-medium text-[#7B8190]">Dual-Use Risk (2030)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className={`font-mono-sci text-[17px] font-semibold ${
                      activeResult.dualUseRisk2030 >= 60
                        ? 'text-[#C23B2B]'
                        : activeResult.dualUseRisk2030 >= 45
                          ? 'text-[#B86B11]'
                          : 'text-[#2E7D5B]'
                    }`}
                  >
                    {activeResult.dualUseRisk2030.toFixed(0)}
                    <span className="text-[11px] font-normal text-[#7B8190]">/100</span>
                  </span>
                  {hasActiveInterventions && (
                    <span className="font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                      ({(activeResult.dualUseRisk2030 - baselineResult.dualUseRisk2030).toFixed(0)})
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#525866]">Bio &amp; cyber net of defense</div>
              </button>

              {/* Labor Automation */}
              <button
                onClick={() => setSelectedObservable('laborAutomationPct')}
                className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] p-2.5 text-left transition-colors hover:border-[#1B4D89]/40"
              >
                <div className="text-[10.5px] font-medium text-[#7B8190]">Cognitive Auto (2030)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono-sci text-[17px] font-semibold text-[#16181D]">
                    {row2030Act.laborAutomationPct.toFixed(0)}%
                  </span>
                  {hasActiveInterventions &&
                    Math.abs(row2030Act.laborAutomationPct - row2030Base.laborAutomationPct) >= 0.5 && (
                      <span className="font-mono-sci text-[10px] font-semibold text-[#0D7A6F]">
                        ({(row2030Act.laborAutomationPct - row2030Base.laborAutomationPct).toFixed(0)}pp)
                      </span>
                    )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#525866]">Knowledge task-hours</div>
              </button>
            </div>
          </div>

          {/* 3. Live Epistemic Stress-Test (Top Load-Bearing Evidence Knockouts) */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-[#525866]">
                <Sparkles className="h-3.5 w-3.5 text-[#B86B11]" />
                <span>Load-Bearing Evidence (Live Knockout)</span>
              </h2>
            </div>
            <p className="mt-1 text-[11.5px] text-[#7B8190]">
              Exclude any single study below to test whether the RSI forecast survives without it.
            </p>

            <div className="mt-2.5 space-y-2">
              {topCruxStudies.map(({ ev, delta }) => {
                const isKO = (evidenceWeights[ev.id] ?? 1) < 0.05;
                return (
                  <div
                    key={ev.id}
                    className={`rounded-lg border p-2.5 transition-colors ${
                      isKO
                        ? 'border-[#C23B2B]/35 bg-[#FDF5F4]'
                        : 'border-[#ECE9E1] bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => inspectEvidenceItem(ev.id)}
                        className="text-left group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-[#16181D] px-1.5 py-0.2 font-mono-sci text-[9.5px] font-semibold text-white">
                            {ev.code}
                          </span>
                          <span className="font-mono-sci text-[10px] text-[#7B8190]">
                            {ev.dateLabel}
                          </span>
                        </div>
                        <div
                          className={`mt-1 text-[12px] font-semibold leading-snug group-hover:text-[#1B4D89] ${
                            isKO ? 'line-through text-[#7B8190]' : 'text-[#16181D]'
                          }`}
                        >
                          {ev.title}
                        </div>
                      </button>

                      <button
                        onClick={() => toggleEvidenceKnockout(ev.id)}
                        className={`shrink-0 inline-flex items-center gap-1 rounded border px-2 py-1 font-mono-sci text-[10px] font-semibold transition-colors ${
                          isKO
                            ? 'border-[#C23B2B] bg-[#C23B2B] text-white'
                            : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:border-[#C23B2B]/50 hover:text-[#C23B2B]'
                        }`}
                      >
                        {isKO ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        <span>{isKO ? 'Restore' : 'KO'}</span>
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono-sci text-[10.5px]">
                      <span className="text-[#7B8190]">
                        {isKO ? 'Excluded shift:' : 'Knockout shift on P(RSI≤2030):'}
                      </span>
                      <span
                        className={`font-semibold ${
                          delta.deltaProb2030pp > 0 ? 'text-[#C23B2B]' : 'text-[#2E7D5B]'
                        }`}
                      >
                        {delta.deltaProb2030pp > 0 ? '+' : ''}
                        {delta.deltaProb2030pp.toFixed(1)} pp
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
