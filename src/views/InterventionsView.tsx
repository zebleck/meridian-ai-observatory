import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  DEFAULT_INTERVENTIONS,
  INTERVENTION_DEFS,
  MODEL_ORDER,
  MODELS,
  OBSERVABLES,
} from '../engine/data';
import { runFastSummary } from '../engine/simulation';
import { InterventionState, ObservableKey } from '../engine/types';
import { useMeridian } from '../state/MeridianContext';
import { TrajectoryChart } from '../viz/TrajectoryChart';

export const InterventionsView: React.FC = () => {
  const {
    epistemicQuarter,
    evidenceWeights,
    mechanisms,
    customModelWeights,
    interventions,
    updateIntervention,
    applyInterventionPreset,
    resetInterventions,
    baselineResult,
    activeResult,
    hasActiveInterventions,
    activeInterventionCount,
    technicalMode,
  } = useMeridian();

  const [chartObs, setChartObs] = useState<ObservableKey>('controlMargin');

  const deferredEvidenceWeights = useDeferredValue(evidenceWeights);
  const deferredMechanisms = useDeferredValue(mechanisms);
  const deferredCustomWeights = useDeferredValue(customModelWeights);

  // Compute reference strategy benchmarks via ultra-fast runFastSummary (~1.6ms total vs ~490ms before!)
  const paretoPoints = useMemo(() => {
    const buildPreset = (
      label: string,
      color: string,
      patchFn: (iv: Record<string, InterventionState>) => void
    ) => {
      const iv: Record<string, InterventionState> = JSON.parse(
        JSON.stringify(DEFAULT_INTERVENTIONS)
      );
      patchFn(iv);
      const r = runFastSummary(
        {
          epistemicQuarter,
          evidenceWeights: deferredEvidenceWeights,
          interventions: iv,
          mechanisms: deferredMechanisms,
          customModelWeights: deferredCustomWeights,
        },
        true
      );
      return {
        label,
        color,
        controlMargin: r.controlMargin2029,
        sciUplift: r.scientificUplift2032,
        dualUse: r.dualUseRisk2030,
        probRsi: r.probRsiBy2030 * 100,
      };
    };

    return [
      {
        label: 'Baseline (No Policy)',
        color: '#1B4D89',
        controlMargin: baselineResult.controlMargin2029,
        sciUplift: baselineResult.scientificUplift2032,
        dualUse: baselineResult.dualUseRisk2030,
        probRsi: baselineResult.probRsiBy2030.p50 * 100,
      },
      buildPreset('Alignment Surge Only', '#2E7D5B', (iv) => {
        iv.automated_alignment_surge.enabled = true;
        iv.automated_alignment_surge.intensity = 85;
      }),
      buildPreset('Eval-Gated Treaty', '#B86B11', (iv) => {
        iv.eval_gated_thresholds.enabled = true;
        iv.eval_gated_thresholds.intensity = 80;
        iv.compute_growth_cap.enabled = true;
        iv.compute_growth_cap.intensity = 75;
      }),
      buildPreset('Compute Cap Only', '#6D4C9A', (iv) => {
        iv.compute_growth_cap.enabled = true;
        iv.compute_growth_cap.intensity = 85;
      }),
      buildPreset('Defense-in-Depth', '#16181D', (iv) => {
        iv.automated_alignment_surge.enabled = true;
        iv.automated_alignment_surge.intensity = 80;
        iv.eval_gated_thresholds.enabled = true;
        iv.eval_gated_thresholds.intensity = 65;
        iv.independent_red_teaming.enabled = true;
        iv.independent_red_teaming.intensity = 80;
        iv.weight_security_provenance.enabled = true;
        iv.weight_security_provenance.intensity = 85;
        iv.defensive_bio_cyber_shield.enabled = true;
        iv.defensive_bio_cyber_shield.intensity = 85;
      }),
    ];
  }, [
    epistemicQuarter,
    deferredEvidenceWeights,
    deferredMechanisms,
    deferredCustomWeights,
    baselineResult,
  ]);

  const dP30 = (activeResult.probRsiBy2030.p50 - baselineResult.probRsiBy2030.p50) * 100;
  const dCtrl = activeResult.controlMargin2029 - baselineResult.controlMargin2029;
  const dSci = activeResult.scientificUplift2032 - baselineResult.scientificUplift2032;
  const dDual = activeResult.dualUseRisk2030 - baselineResult.dualUseRisk2030;

  return (
    <div className="space-y-5">
      {/* Header + Portfolio Presets + Live Net Delta Strip */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#0D7A6F]">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {technicalMode
                  ? 'Counterfactual Intervention & Policy Tradeoff Laboratory'
                  : 'Policy Options · Real-World Levers & Honest Tradeoffs'}
              </span>
            </div>
            <h1 className="mt-1 font-serif-editorial text-[22px] font-medium text-[#16181D]">
              What Can Governments &amp; Labs Actually Do — and What Does It Cost?
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#525866]">
              Combine technical safety and governance options below, adjust when they start and how many actors evade them, and test whether your plan holds up no matter which expert view is right.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => applyInterventionPreset('none')}
              className={`rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium ${
                !hasActiveInterventions
                  ? 'border-[#16181D] bg-[#16181D] text-white'
                  : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#525866] hover:text-[#16181D]'
              }`}
            >
              No New Policy
            </button>
            <button
              onClick={() => applyInterventionPreset('alignment_first')}
              className="rounded-md border border-[#0D7A6F]/35 bg-[#0D7A6F]/10 px-2.5 py-1.5 text-[11.5px] font-medium text-[#0D7A6F] hover:bg-[#0D7A6F]/18"
            >
              Safety Surge
            </button>
            <button
              onClick={() => applyInterventionPreset('treaty_brake')}
              className="rounded-md border border-[#B86B11]/35 bg-[#FDF7EC] px-2.5 py-1.5 text-[11.5px] font-medium text-[#8E5108] hover:bg-[#B86B11]/15"
            >
              Pause Treaty
            </button>
            <button
              onClick={() => applyInterventionPreset('comprehensive')}
              className="rounded-md border border-[#1B4D89]/35 bg-[#1B4D89]/10 px-2.5 py-1.5 text-[11.5px] font-medium text-[#1B4D89] hover:bg-[#1B4D89]/18"
            >
              Full Package
            </button>
            {hasActiveInterventions && (
              <button
                onClick={resetInterventions}
                className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#FFFFFF] px-2 py-1.5 font-mono-sci text-[11px] text-[#525866] hover:text-[#16181D]"
                title="Clear all interventions"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Live Counterfactual Delta Scorecard */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#ECE9E1] pt-3.5 md:grid-cols-4">
          {[
            {
              label: technicalMode ? 'P(RSI ≤ 2030)' : '2030 Runaway Odds',
              base: `${(baselineResult.probRsiBy2030.p50 * 100).toFixed(0)}%`,
              act: `${(activeResult.probRsiBy2030.p50 * 100).toFixed(0)}%`,
              delta: `${dP30 >= 0 ? '+' : ''}${dP30.toFixed(1)} pts`,
              good: dP30 <= -1,
            },
            {
              label: technicalMode ? 'Control Margin (2029)' : 'Safety vs. Speed (2029)',
              base: `${baselineResult.controlMargin2029 >= 0 ? '+' : ''}${baselineResult.controlMargin2029.toFixed(2)}`,
              act: `${activeResult.controlMargin2029 >= 0 ? '+' : ''}${activeResult.controlMargin2029.toFixed(2)}`,
              delta: `${dCtrl >= 0 ? '+' : ''}${dCtrl.toFixed(2)}`,
              good: dCtrl >= 0.08,
            },
            {
              label: 'Science Pace (2032)',
              base: `${baselineResult.scientificUplift2032.toFixed(2)}×`,
              act: `${activeResult.scientificUplift2032.toFixed(2)}×`,
              delta: `${dSci >= 0 ? '+' : ''}${dSci.toFixed(2)}×`,
              good: dSci >= -0.05,
            },
            {
              label: 'Cyber & Bio Risk (2030)',
              base: `${baselineResult.dualUseRisk2030.toFixed(0)}/100`,
              act: `${activeResult.dualUseRisk2030.toFixed(0)}/100`,
              delta: `${dDual >= 0 ? '+' : ''}${dDual.toFixed(1)}`,
              good: dDual <= -2,
            },
          ].map((m) => (
            <div key={m.label} className="rounded-lg border border-[#ECE9E1] bg-[#FAF9F6] px-3 py-2">
              <div className="text-[10.5px] font-medium uppercase tracking-wider text-[#7B8190]">
                {m.label}
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono-sci">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`text-[17px] font-semibold ${
                      hasActiveInterventions ? 'text-[#0D7A6F]' : 'text-[#16181D]'
                    }`}
                  >
                    {m.act}
                  </span>
                  {hasActiveInterventions && (
                    <span className="text-[10.5px] text-[#7B8190]">vs {m.base}</span>
                  )}
                </div>
                {hasActiveInterventions && (
                  <span
                    className={`rounded px-1.5 py-0.2 text-[10.5px] font-semibold ${
                      m.good
                        ? 'bg-[#0D7A6F]/12 text-[#0D7A6F]'
                        : 'bg-[#B86B11]/15 text-[#8E5108]'
                    }`}
                  >
                    {m.delta}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main 12-Col Layout: 5 Cols Intervention Controls + 7 Cols Multi-Objective Plots & Robustness Matrix */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left 5 Cols: 7 Realistic Intervention Cards */}
        <div className="space-y-2.5 xl:col-span-5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#525866]">
              <Sliders className="h-3.5 w-3.5 text-[#0D7A6F]" />
              <span>Intervention Portfolio ({activeInterventionCount} Active)</span>
            </h2>
            <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
              Weight Security reduces treaty leakage
            </span>
          </div>

          {INTERVENTION_DEFS.map((def) => {
            const st = interventions[def.id];
            return (
              <div
                key={def.id}
                className={`rounded-xl border p-3.5 transition-all ${
                  st.enabled
                    ? 'border-[#0D7A6F]/55 bg-[#FFFFFF] shadow-[0_1px_4px_rgba(13,122,111,0.08)]'
                    : 'border-[#E2DFD7] bg-[#FFFFFF]/80 hover:border-[#CCC7BA]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.2 font-mono-sci text-[9.5px] font-semibold uppercase ${
                          def.category === 'Technical Safety'
                            ? 'bg-[#0D7A6F]/12 text-[#0D7A6F]'
                            : def.category === 'Governance'
                              ? 'bg-[#1B4D89]/12 text-[#1B4D89]'
                              : def.category === 'Compute'
                                ? 'bg-[#6D4C9A]/12 text-[#6D4C9A]'
                                : 'bg-[#B86B11]/12 text-[#8E5108]'
                        }`}
                      >
                        {def.category}
                      </span>
                      <h3 className="text-[13px] font-semibold text-[#16181D]">{def.name}</h3>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#525866]">
                      {def.description}
                    </p>
                  </div>

                  {/* Clean toggle switch */}
                  <button
                    role="switch"
                    aria-checked={st.enabled}
                    onClick={() => updateIntervention(def.id, { enabled: !st.enabled })}
                    className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      st.enabled ? 'bg-[#0D7A6F]' : 'bg-[#D5D0C5]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        st.enabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>

                {/* Mechanism Target & Honest Tradeoff */}
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-[#7B8190]">
                  <span>
                    <strong className="text-[#353A44]">Mechanism:</strong> {def.mechanismTarget}
                  </span>
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#8E5108]">
                  <strong>Tradeoff:</strong> {def.tradeoffNote}
                </div>

                {/* Expanded Tuning Sliders when Enabled */}
                {st.enabled && (
                  <div className="mt-3 grid grid-cols-3 gap-3 border-t border-[#ECE9E1] pt-2.5">
                    <div>
                      <div className="flex justify-between font-mono-sci text-[10px]">
                        <span className="text-[#7B8190]">Strength</span>
                        <span className="font-semibold text-[#0D7A6F]">{st.intensity}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        step={5}
                        value={st.intensity}
                        onChange={(e) =>
                          updateIntervention(def.id, { intensity: Number(e.target.value) })
                        }
                        className="sci-slider sci-slider-teal mt-1 w-full"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-mono-sci text-[10px]">
                        <span className="text-[#7B8190]">Starts</span>
                        <span className="font-semibold text-[#16181D]">
                          {st.onsetYear.toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2027}
                        max={2031}
                        step={0.25}
                        value={st.onsetYear}
                        onChange={(e) =>
                          updateIntervention(def.id, { onsetYear: Number(e.target.value) })
                        }
                        className="sci-slider sci-slider-teal mt-1 w-full"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-mono-sci text-[10px]">
                        <span className="text-[#7B8190]">
                          {technicalMode ? 'Leakage' : 'Evasion'}
                        </span>
                        <span className="font-semibold text-[#B86B11]">{st.leakage}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={1}
                        value={st.leakage}
                        onChange={(e) =>
                          updateIntervention(def.id, { leakage: Number(e.target.value) })
                        }
                        className="sci-slider sci-slider-amber mt-1 w-full"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right 7 Cols: Counterfactual Trajectory + Pareto Tradeoff Space + Cross-Model Robustness Matrix */}
        <div className="space-y-4 xl:col-span-7">
          {/* 1. Counterfactual vs Baseline Trajectory */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] pb-2.5">
              <div>
                <h2 className="text-[14px] font-semibold text-[#16181D]">
                  {technicalMode
                    ? 'Counterfactual vs. Baseline Trajectory'
                    : 'With Your Policy vs. Doing Nothing'}
                </h2>
                <p className="text-[11px] text-[#7B8190]">
                  Dashed blue = current path without new policy · Solid green = with your active policies
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    'controlMargin',
                    'rEff',
                    'dualUseRisk',
                    'scientificUplift',
                    'powerDemandGW',
                  ] as ObservableKey[]
                ).map((k) => (
                  <button
                    key={k}
                    onClick={() => setChartObs(k)}
                    className={`rounded px-2 py-1 text-[10.5px] font-medium ${
                      chartObs === k
                        ? 'bg-[#0D7A6F] text-white'
                        : 'bg-[#F5F3EE] text-[#525866] hover:text-[#16181D]'
                    }`}
                  >
                    {OBSERVABLES[k].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2">
              <TrajectoryChart
                observable={chartObs}
                baseline={baselineResult}
                active={activeResult}
                hasCounterfactual={hasActiveInterventions}
                showModels={false}
                showBands={true}
                technicalMode={technicalMode}
                height={295}
              />
            </div>
          </div>

          {/* 2. Multi-Objective Pareto Tradeoff Frontier */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#16181D]">
                  {technicalMode
                    ? 'Multi-Objective Pareto Tradeoff Space (Safety Margin vs. Scientific Output)'
                    : 'Safety vs. Scientific Progress: The Real Tradeoff Map'}
                </h2>
                <p className="text-[11.5px] text-[#7B8190]">
                  Further right = safety audits keep ahead of AI speed · Higher up = faster medical &amp; scientific breakthroughs
                </p>
              </div>
            </div>

            <svg viewBox="0 0 640 245" className="mt-2 w-full">
              {(() => {
                const w = 640;
                const h = 245;
                const pL = 52;
                const pR = 26;
                const pT = 18;
                const pB = 36;
                const iW = w - pL - pR;
                const iH = h - pT - pB;

                const xMin = -1.2;
                const xMax = 1.5;
                const yMin = 4.6;
                const yMax = 7.4;

                const sx = (v: number) =>
                  pL + ((Math.max(xMin, Math.min(xMax, v)) - xMin) / (xMax - xMin)) * iW;
                const sy = (v: number) =>
                  pT + iH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * iH;

                const baseX = sx(baselineResult.controlMargin2029);
                const baseY = sy(baselineResult.scientificUplift2032);
                const actX = sx(activeResult.controlMargin2029);
                const actY = sy(activeResult.scientificUplift2032);

                return (
                  <g>
                    {/* Ideal Upper-Right Quadrant Highlight */}
                    <rect
                      x={sx(0)}
                      y={pT}
                      width={pL + iW - sx(0)}
                      height={iH}
                      fill="#0D7A6F"
                      fillOpacity={0.045}
                    />
                    <rect
                      x={pL}
                      y={pT}
                      width={sx(0) - pL}
                      height={iH}
                      fill="#C23B2B"
                      fillOpacity={0.04}
                    />

                    {/* Zero parity line */}
                    <line
                      x1={sx(0)}
                      x2={sx(0)}
                      y1={pT}
                      y2={pT + iH}
                      stroke="#C23B2B"
                      strokeDasharray="4 3"
                      strokeWidth={1.2}
                    />
                    <text x={sx(0) + 6} y={pT + 12} className="fill-[#0D7A6F] font-mono-sci text-[9px] font-semibold">
                      {technicalMode ? 'Control Surplus (Δ_ctrl > 0)' : 'Safety Keeping Pace (> 0)'}
                    </text>
                    <text
                      x={sx(0) - 6}
                      y={pT + 12}
                      textAnchor="end"
                      className="fill-[#C23B2B] font-mono-sci text-[9px] font-semibold"
                    >
                      {technicalMode ? 'Oversight Deficit' : 'Safety Falling Behind'}
                    </text>

                    {/* Gridlines */}
                    {[5.0, 5.5, 6.0, 6.5, 7.0].map((v) => (
                      <g key={v}>
                        <line x1={pL} x2={pL + iW} y1={sy(v)} y2={sy(v)} stroke="#EFECE5" />
                        <text
                          x={pL - 8}
                          y={sy(v) + 3}
                          textAnchor="end"
                          className="fill-[#7B8190] font-mono-sci text-[9.5px]"
                        >
                          {v.toFixed(1)}×
                        </text>
                      </g>
                    ))}
                    {[-1.0, -0.5, 0, 0.5, 1.0].map((v) => (
                      <g key={v}>
                        <line x1={sx(v)} x2={sx(v)} y1={pT} y2={pT + iH} stroke="#F5F3EE" />
                        <text
                          x={sx(v)}
                          y={pT + iH + 15}
                          textAnchor="middle"
                          className="fill-[#525866] font-mono-sci text-[9.5px]"
                        >
                          {v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)}
                        </text>
                      </g>
                    ))}

                    {/* Displacement vector from Baseline -> Active Portfolio */}
                    {hasActiveInterventions && (
                      <line
                        x1={baseX}
                        y1={baseY}
                        x2={actX}
                        y2={actY}
                        stroke="#0D7A6F"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Reference Strategy Points with non-overlapping clean offsets */}
                    {paretoPoints.map((pt, i) => {
                      const cx = sx(pt.controlMargin);
                      const cy = sy(pt.sciUplift);
                      const overlapsUser =
                        hasActiveInterventions && Math.hypot(cx - actX, cy - actY) < 16;
                      // Custom per-point label offsets to prevent any overlap
                      const offsets: Array<{ dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = [
                        { dx: 0, dy: -10, anchor: 'middle' }, // Baseline
                        { dx: -10, dy: 16, anchor: 'end' }, // Alignment Surge Only
                        { dx: 10, dy: 14, anchor: 'start' }, // Eval-Gated Treaty
                        { dx: -10, dy: 14, anchor: 'end' }, // Compute Cap Only
                        { dx: 0, dy: 18, anchor: 'middle' }, // Defense-in-Depth
                      ];
                      const off = offsets[i] ?? { dx: 8, dy: -8, anchor: 'start' as const };
                      return (
                        <g key={pt.label}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={5.2}
                            fill={pt.color}
                            fillOpacity={0.85}
                            stroke="#FFFFFF"
                            strokeWidth={1.5}
                          />
                          {!overlapsUser && (
                            <text
                              x={cx + off.dx}
                              y={cy + off.dy}
                              textAnchor={off.anchor}
                              fill={pt.color}
                              className="font-mono-sci text-[9.2px] font-semibold"
                            >
                              {pt.label}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* User's Active Custom Portfolio Marker */}
                    {hasActiveInterventions && (
                      <g>
                        <circle
                          cx={actX}
                          cy={actY}
                          r={11}
                          fill="#0D7A6F"
                          fillOpacity={0.18}
                        />
                        <circle
                          cx={actX}
                          cy={actY}
                          r={6.5}
                          fill="#0D7A6F"
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                        <text
                          x={actX}
                          y={actY - 14}
                          textAnchor="middle"
                          className="fill-[#0D7A6F] font-mono-sci text-[10px] font-semibold"
                        >
                          Your Portfolio
                        </text>
                      </g>
                    )}

                    {/* Axes */}
                    <line x1={pL} x2={pL + iW} y1={pT + iH} y2={pT + iH} stroke="#CCC7BA" />
                    <line x1={pL} x2={pL} y1={pT} y2={pT + iH} stroke="#CCC7BA" />
                    <text
                      x={pL + iW / 2}
                      y={h - 4}
                      textAnchor="middle"
                      className="fill-[#7B8190] font-mono-sci text-[9.5px]"
                    >
                      2029 Epistemic Control Margin (Δ_ctrl = log₂ τ_cap / τ_ver) → Safer
                    </text>
                    <text
                      transform={`translate(14, ${pT + iH / 2}) rotate(-90)`}
                      textAnchor="middle"
                      className="fill-[#7B8190] font-mono-sci text-[9.5px]"
                    >
                      2032 Sci. Uplift
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>

          {/* 3. Cross-Model Robustness Decision Matrix (Minimax Regret) */}
          <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-[#16181D]">
                  <ShieldCheck className="h-4 w-4 text-[#0D7A6F]" />
                  <span>
                    {technicalMode
                      ? 'Cross-Model Robustness Matrix (Minimax Decision Test)'
                      : 'Stress Test: Does Your Plan Work No Matter Which Expert Is Right?'}
                  </span>
                </h2>
                <p className="text-[11.5px] text-[#7B8190]">
                  Tests your active policy package separately against each of the four competing views.
                </p>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11.5px]">
                <thead>
                  <tr className="border-b border-[#E2DFD7] font-mono-sci text-[10px] uppercase text-[#7B8190]">
                    <th className="py-2 pr-2">If Reality Matches…</th>
                    <th className="px-2 py-2">{technicalMode ? 'P(RSI≤2030)' : '2030 Odds'}</th>
                    <th className="px-2 py-2">{technicalMode ? '2029 Δ_ctrl' : 'Safety Gap'}</th>
                    <th className="px-2 py-2">Misuse Risk</th>
                    <th className="px-2 py-2">Science 2032</th>
                    <th className="py-2 pl-2 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE6] font-mono-sci">
                  {MODEL_ORDER.map((mId) => {
                    const spec = MODELS[mId];
                    const baseRun = baselineResult.modelRuns[mId];
                    const actRun = activeResult.modelRuns[mId];
                    const safeCtrl = actRun.controlMargin2029 >= -0.05;
                    const safeDual = actRun.dualUseRisk2030 < 55;
                    const verdict =
                      safeCtrl && safeDual
                        ? 'Robust'
                        : actRun.controlMargin2029 >= -0.45
                          ? 'Marginal'
                          : 'Oversight Deficit';

                    return (
                      <tr key={mId} className="hover:bg-[#FAF9F6]">
                        <td className="py-2.5 pr-2 font-sans">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: spec.color }}
                            />
                            <span className="font-semibold text-[#16181D]">{spec.code}</span>
                            <span className="text-[#525866]">{spec.shortName}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2.5">
                          <span className="font-semibold text-[#16181D]">
                            {(actRun.probRsiBy2030 * 100).toFixed(0)}%
                          </span>
                          {hasActiveInterventions && (
                            <span className="ml-1 text-[10px] text-[#0D7A6F]">
                              ({((actRun.probRsiBy2030 - baseRun.probRsiBy2030) * 100).toFixed(0)})
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2.5">
                          <span
                            className={`font-semibold ${
                              actRun.controlMargin2029 < -0.15
                                ? 'text-[#C23B2B]'
                                : actRun.controlMargin2029 >= 0
                                  ? 'text-[#0D7A6F]'
                                  : 'text-[#B86B11]'
                            }`}
                          >
                            {actRun.controlMargin2029 >= 0 ? '+' : ''}
                            {actRun.controlMargin2029.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-2 py-2.5">
                          <span
                            className={
                              actRun.dualUseRisk2030 >= 60
                                ? 'font-semibold text-[#C23B2B]'
                                : 'text-[#16181D]'
                            }
                          >
                            {actRun.dualUseRisk2030.toFixed(0)}/100
                          </span>
                        </td>
                        <td className="px-2 py-2.5 text-[#16181D]">
                          {actRun.scientificUplift2032.toFixed(1)}×
                        </td>
                        <td className="py-2.5 pl-2 text-right font-sans">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                              verdict === 'Robust'
                                ? 'bg-[#0D7A6F]/12 text-[#0D7A6F]'
                                : verdict === 'Marginal'
                                  ? 'bg-[#B86B11]/15 text-[#8E5108]'
                                  : 'bg-[#C23B2B]/12 text-[#C23B2B]'
                            }`}
                          >
                            {verdict === 'Robust' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {verdict}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
