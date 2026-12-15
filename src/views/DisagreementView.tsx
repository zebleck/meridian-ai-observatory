import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Scale,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { DECISIVE_CRUXES, MODEL_ORDER, MODELS, OBSERVABLES } from '../engine/data';
import { ModelId, ObservableKey } from '../engine/types';
import { useMeridian } from '../state/MeridianContext';

const WEIGHT_PRESETS: Array<{
  id: string;
  label: string;
  techLabel: string;
  desc: string;
  weights: Record<ModelId, number> | null;
}> = [
  {
    id: 'bayesian',
    label: 'Evidence-Weighted',
    techLabel: 'Empirical Bayesian',
    desc: 'Weights set automatically by how well each view fits studies so far',
    weights: null,
  },
  {
    id: 'scaling',
    label: 'Software Snowball Lens',
    techLabel: 'Software-Takeoff Prior',
    desc: 'Higher weight on fast software self-improvement',
    weights: {
      m1_scaling_loop: 0.55,
      m2_consensus_hybrid: 0.22,
      m3_physical_bottleneck: 0.05,
      m4_paradigm_shift: 0.18,
    },
  },
  {
    id: 'hardware',
    label: 'Real-World Limits Lens',
    techLabel: 'Physical-Bottleneck Prior',
    desc: 'Higher weight on chip, power, and testing bottlenecks',
    weights: {
      m1_scaling_loop: 0.06,
      m2_consensus_hybrid: 0.34,
      m3_physical_bottleneck: 0.52,
      m4_paradigm_shift: 0.08,
    },
  },
  {
    id: 'bimodal',
    label: 'Sudden Leaps Lens',
    techLabel: 'Paradigm-Shift Focus',
    desc: 'Higher weight on unpredictable architectural breakthroughs',
    weights: {
      m1_scaling_loop: 0.18,
      m2_consensus_hybrid: 0.22,
      m3_physical_bottleneck: 0.12,
      m4_paradigm_shift: 0.48,
    },
  },
];

export const DisagreementView: React.FC = () => {
  const {
    activeResult,
    customModelWeights,
    setCustomModelWeights,
    inspectEvidenceItem,
    updateMechanisms,
    resetMechanisms,
    jumpToSection,
    technicalMode,
  } = useMeridian();

  const [showAllCruxes, setShowAllCruxes] = useState(false);

  const [selectedModels, setSelectedModels] = useState<ModelId[]>([
    'm1_scaling_loop',
    'm2_consensus_hybrid',
    'm3_physical_bottleneck',
    'm4_paradigm_shift',
  ]);
  const [obsKey, setObsKey] = useState<ObservableKey>('rEff');

  const toggleModelVisibility = (id: ModelId) => {
    setSelectedModels((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((m) => m !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleWeightSlider = (mId: ModelId, rawPct: number) => {
    const base = customModelWeights ?? activeResult.modelWeights;
    const next: Record<ModelId, number> = { ...base, [mId]: Math.max(0.01, rawPct / 100) };
    const sum = MODEL_ORDER.reduce((a, k) => a + next[k], 0);
    for (const k of MODEL_ORDER) next[k] = next[k] / sum;
    setCustomModelWeights(next);
  };

  const meta = OBSERVABLES[obsKey];
  const [yMin, yMax] = meta.domain;

  const chartW = 680;
  const chartH = 300;
  const pad = { top: 20, right: 20, bottom: 32, left: 52 };
  const innerW = chartW - pad.left - pad.right;
  const innerH = chartH - pad.top - pad.bottom;

  const xScale = (yr: number) => pad.left + ((yr - 2024) / (2036 - 2024)) * innerW;
  const yScale = (val: number) => {
    const c = Math.max(yMin, Math.min(yMax, val));
    return pad.top + innerH - ((c - yMin) / (yMax - yMin)) * innerH;
  };

  const densityCurves = useMemo(() => {
    const idx2030 = activeResult.ensembleQuantiles.rEff.findIndex(
      (p) => Math.abs(p.year - 2030.75) < 0.01
    );
    const xs: number[] = [];
    for (let v = 0.1; v <= 1.85; v += 0.035) xs.push(v);

    const perModel: Record<ModelId, Array<{ x: number; y: number }>> = {} as Record<
      ModelId,
      Array<{ x: number; y: number }>
    >;
    let maxY = 0.01;

    for (const mId of MODEL_ORDER) {
      const q = activeResult.modelRuns[mId].quantiles.rEff[idx2030];
      const mu = q.p50;
      const sigma = Math.max(0.075, (q.p90 - q.p10) / 2.56);
      const pts = xs.map((x) => {
        const g =
          mId === 'm4_paradigm_shift'
            ? 0.55 * Math.exp(-0.5 * Math.pow((x - (mu - 0.16)) / (sigma * 0.72), 2)) +
              0.45 * Math.exp(-0.5 * Math.pow((x - (mu + 0.34)) / (sigma * 0.85), 2))
            : Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
        const val = (g / (sigma * Math.sqrt(2 * Math.PI))) * activeResult.modelWeights[mId];
        if (val > maxY) maxY = val;
        return { x, y: val };
      });
      perModel[mId] = pts;
    }

    const ensemble = xs.map((x, i) => {
      const y = MODEL_ORDER.reduce((acc, m) => acc + perModel[m][i].y, 0);
      if (y > maxY) maxY = y;
      return { x, y };
    });

    return { perModel, ensemble, maxY };
  }, [activeResult]);

  const idx2030 = activeResult.ensembleQuantiles.rEff.findIndex(
    (p) => Math.abs(p.year - 2030.75) < 0.01
  );

  return (
    <div className="space-y-5">
      {/* Header + Perspective Presets */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#1B4D89]">
              <Scale className="h-3.5 w-3.5" />
              <span>
                {technicalMode
                  ? 'Model Divergence & Structural Crux Decomposition'
                  : 'Why Experts Disagree · Four Serious Competing Views'}
              </span>
              <span className="rounded bg-[#B86B11]/12 px-1.5 py-0.5 font-semibold text-[#8E5108]">
                Disagreement: {activeResult.disagreementIndex.toFixed(0)}/100
              </span>
            </div>
            <h1 className="mt-1 font-serif-editorial text-[22px] font-medium text-[#16181D]">
              Why Smart Scientists Looking at the Same Data Reach Different Conclusions
            </h1>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#525866]">
              All four views below agree on what AI can do today — they disagree on whether real-world limits will hold back future software loops. Adjust the sliders to test your own skepticism, or scroll down to the five real-world tests that would settle the debate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {WEIGHT_PRESETS.map((p) => {
              const isSelected =
                (p.weights === null && customModelWeights === null) ||
                (p.weights !== null &&
                  customModelWeights !== null &&
                  Math.abs(p.weights.m1_scaling_loop - customModelWeights.m1_scaling_loop) < 0.02 &&
                  Math.abs(p.weights.m3_physical_bottleneck - customModelWeights.m3_physical_bottleneck) <
                    0.02);
              return (
                <button
                  key={p.id}
                  onClick={() => setCustomModelWeights(p.weights)}
                  className={`rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#16181D] bg-[#16181D] text-white'
                      : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#353A44] hover:border-[#1B4D89]/50'
                  }`}
                  title={p.desc}
                >
                  <div className="text-[11px] font-semibold">
                    {technicalMode ? p.techLabel : p.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Competing Views Cards */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
        {MODEL_ORDER.map((mId) => {
          const spec = MODELS[mId];
          const run = activeResult.modelRuns[mId];
          const isVisible = selectedModels.includes(mId);
          return (
            <div
              key={mId}
              className={`flex flex-col justify-between rounded-xl border bg-[#FFFFFF] p-4 transition-all ${
                isVisible
                  ? 'border-[#DCD8CE] shadow-[0_1px_3px_rgba(22,24,29,0.04)]'
                  : 'border-[#ECE9E1] opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => toggleModelVisibility(mId)}
                    className="flex items-start gap-2 text-left"
                    title="Click to show or hide this view on the chart below"
                  >
                    <span
                      className="mt-0.5 rounded px-1.5 py-0.5 font-mono-sci text-[10.5px] font-semibold text-white"
                      style={{ backgroundColor: spec.color }}
                    >
                      {spec.code}
                    </span>
                    <div>
                      <h2 className="text-[13.5px] font-semibold leading-snug text-[#16181D]">
                        {technicalMode ? spec.techName : spec.name}
                      </h2>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#7B8190]">
                        {technicalMode ? spec.techSchool : spec.school}
                      </div>
                    </div>
                  </button>
                  <span
                    className="font-mono-sci text-[14px] font-semibold"
                    style={{ color: spec.color }}
                  >
                    {(run.weight * 100).toFixed(0)}%
                  </span>
                </div>

                {/* Key Quantitative Predictions */}
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg bg-[#FAF9F6] p-2 font-mono-sci text-[10.5px]">
                  <div>
                    <div className="text-[9px] uppercase text-[#7B8190]">
                      {technicalMode ? 'P(RSI≤30)' : '2030 Odds'}
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#16181D]">
                      {(run.probRsiBy2030 * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-[#7B8190]">
                      {technicalMode ? '2030 R_eff' : '2030 Score'}
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#16181D]">
                      {run.rEff2030.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-[#7B8190]">
                      {technicalMode ? 'Crosses 1.0' : 'Tipping Yr'}
                    </div>
                    <div className="text-[12px] font-semibold text-[#16181D]">
                      {run.medianRsiCrossingYear ? run.medianRsiCrossingYear.toFixed(1) : 'After 2036'}
                    </div>
                  </div>
                </div>

                <p className="mt-2.5 text-[12px] leading-relaxed text-[#353A44]">{spec.thesis}</p>
                <p className="mt-2 border-t border-[#F0EDE6] pt-2 text-[11.5px] leading-relaxed text-[#525866]">
                  <strong className="text-[#16181D]">
                    {technicalMode ? 'Falsified if: ' : 'What would prove this wrong: '}
                  </strong>
                  {spec.keyVulnerability}
                </p>
              </div>

              {/* Weight Slider */}
              <div className="mt-3 border-t border-[#ECE9E1] pt-2.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="flex items-center gap-1 text-[#7B8190]">
                    <Sliders className="h-3 w-3" />
                    <span>
                      {customModelWeights
                        ? 'Your custom share'
                        : technicalMode
                          ? 'Bayesian Weight'
                          : 'Evidence-based share'}
                    </span>
                  </span>
                  <span className="font-mono-sci font-semibold text-[#525866]">
                    {(run.weight * 100).toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={85}
                  step={1}
                  value={Math.round(run.weight * 100)}
                  onChange={(e) => handleWeightSlider(mId, Number(e.target.value))}
                  className="sci-slider mt-1 w-full"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Divergence Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] pb-2.5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#16181D]">
                Where the Four Views Split Apart (2024–2036)
              </h2>
              <p className="text-[11.5px] text-[#7B8190]">
                Bold lines show each view’s central path; shaded bands show its internal uncertainty
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {(['rEff', 'controlMargin', 'capabilityIndex', 'aiRdMultiplier'] as ObservableKey[]).map(
                (k) => (
                  <button
                    key={k}
                    onClick={() => setObsKey(k)}
                    className={`rounded px-2 py-1 text-[10.5px] font-medium ${
                      obsKey === k
                        ? 'bg-[#16181D] text-white'
                        : 'bg-[#F5F3EE] text-[#525866] hover:text-[#16181D]'
                    }`}
                  >
                    {OBSERVABLES[k].shortLabel}
                  </button>
                )
              )}
            </div>
          </div>

          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-2 w-full">
            {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
              const v = yMin + (yMax - yMin) * f;
              const y = yScale(v);
              return (
                <g key={i}>
                  <line x1={pad.left} x2={pad.left + innerW} y1={y} y2={y} stroke="#EFECE5" />
                  <text x={pad.left - 8} y={y + 3.5} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[9.5px]">
                    {meta.format(v)}
                  </text>
                </g>
              );
            })}

            {[2024, 2026, 2028, 2030, 2032, 2034, 2036].map((yr) => (
              <g key={yr}>
                <line x1={xScale(yr)} x2={xScale(yr)} y1={pad.top} y2={pad.top + innerH} stroke="#F5F3EE" />
                <text x={xScale(yr)} y={chartH - 10} textAnchor="middle" className="fill-[#525866] font-mono-sci text-[10px]">
                  {yr}
                </text>
              </g>
            ))}

            {meta.threshold && (() => {
              const threshText = technicalMode ? meta.threshold.techLabel : meta.threshold.label;
              return (
                <g>
                  <line
                    x1={pad.left}
                    x2={pad.left + innerW}
                    y1={yScale(meta.threshold.value)}
                    y2={yScale(meta.threshold.value)}
                    stroke={meta.threshold.color}
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <rect
                    x={pad.left + 6}
                    y={yScale(meta.threshold.value) - 16}
                    width={threshText.length * 5.6 + 10}
                    height={14}
                    rx={3}
                    fill="#FFFFFF"
                    fillOpacity={0.88}
                  />
                  <text
                    x={pad.left + 11}
                    y={yScale(meta.threshold.value) - 5.5}
                    textAnchor="start"
                    fill={meta.threshold.color}
                    className="font-mono-sci text-[9px] font-semibold"
                  >
                    {threshText}
                  </text>
                </g>
              );
            })()}

            {(() => {
              const items = selectedModels.map((mId) => {
                const spec = MODELS[mId];
                const series = activeResult.modelRuns[mId].quantiles[obsKey].filter(
                  (p) => p.year >= 2024
                );
                const end = series[series.length - 1];
                return { mId, spec, series, end, labelY: end ? yScale(end.p50) - 4 : 0 };
              });
              const sorted = [...items].sort((a, b) => a.labelY - b.labelY);
              for (let i = 1; i < sorted.length; i++) {
                if (sorted[i].labelY - sorted[i - 1].labelY < 13) {
                  sorted[i].labelY = sorted[i - 1].labelY + 13;
                }
              }
              return items.map(({ mId, spec, series, end, labelY }) => {
                const fut = series.filter((p) => p.year >= activeResult.epistemicQuarter - 0.25);
                const upper = fut.map((p) => `${xScale(p.year).toFixed(1)},${yScale(p.p75).toFixed(1)}`);
                const lower = [...fut]
                  .reverse()
                  .map((p) => `${xScale(p.year).toFixed(1)},${yScale(p.p25).toFixed(1)}`);
                const bandD = fut.length > 1 ? `M${upper.join(' L')} L${lower.join(' L')} Z` : '';
                const lineD = series
                  .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.year).toFixed(1)},${yScale(p.p50).toFixed(1)}`)
                  .join(' ');
                return (
                  <g key={mId}>
                    {bandD && <path d={bandD} fill={spec.color} fillOpacity={0.11} />}
                    <path
                      d={lineD}
                      fill="none"
                      stroke={spec.color}
                      strokeWidth={2.2}
                      strokeDasharray={mId === 'm4_paradigm_shift' ? '5 3' : undefined}
                    />
                    {end && (
                      <text
                        x={xScale(end.year) - 4}
                        y={Math.max(pad.top + 11, Math.min(pad.top + innerH - 4, labelY))}
                        textAnchor="end"
                        fill={spec.color}
                        className="font-mono-sci text-[9.5px] font-semibold"
                      >
                        {spec.code} ({meta.format(end.p50)})
                      </text>
                    )}
                  </g>
                );
              });
            })()}

            <line x1={pad.left} x2={pad.left + innerW} y1={pad.top + innerH} y2={pad.top + innerH} stroke="#CCC7BA" />
            <line x1={pad.left} x2={pad.left} y1={pad.top} y2={pad.top + innerH} stroke="#CCC7BA" />
          </svg>
        </div>

        {/* Right 5 Cols: Combined 2030 Outcome Spread */}
        <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)] lg:col-span-5">
          <div className="flex items-start justify-between gap-2 border-b border-[#ECE9E1] pb-2.5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#16181D]">
                {technicalMode
                  ? '2030 R_eff Posterior Density Mixture'
                  : 'Range of Possible 2030 Outcomes'}
              </h2>
              <p className="text-[11.5px] text-[#7B8190]">
                Higher peaks mean more likely outcomes. Notice the split across the 1.0 tipping point.
              </p>
            </div>
            {customModelWeights && (
              <button
                onClick={() => setCustomModelWeights(null)}
                className="inline-flex items-center gap-1 rounded border border-[#1B4D89]/35 bg-[#1B4D89]/10 px-2 py-0.5 font-mono-sci text-[10px] font-semibold text-[#1B4D89]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          <svg viewBox="0 0 460 275" className="mt-3 w-full">
            {(() => {
              const w = 460;
              const h = 275;
              const pL = 24;
              const pR = 20;
              const pT = 20;
              const pB = 34;
              const iW = w - pL - pR;
              const iH = h - pT - pB;
              const dx = (v: number) => pL + ((v - 0.1) / (1.85 - 0.1)) * iW;
              const dy = (v: number) => pT + iH - (v / (densityCurves.maxY * 1.08)) * iH;

              const ensArea =
                `M ${dx(0.1).toFixed(1)},${(pT + iH).toFixed(1)} ` +
                densityCurves.ensemble
                  .map((pt) => `L ${dx(pt.x).toFixed(1)},${dy(pt.y).toFixed(1)}`)
                  .join(' ') +
                ` L ${dx(1.85).toFixed(1)},${(pT + iH).toFixed(1)} Z`;

              const ensLine = densityCurves.ensemble
                .map((pt, i) => `${i === 0 ? 'M' : 'L'}${dx(pt.x).toFixed(1)},${dy(pt.y).toFixed(1)}`)
                .join(' ');

              return (
                <g>
                  <rect
                    x={dx(1.0)}
                    y={pT}
                    width={pL + iW - dx(1.0)}
                    height={iH}
                    fill="#C23B2B"
                    fillOpacity={0.055}
                  />
                  <line
                    x1={dx(1.0)}
                    x2={dx(1.0)}
                    y1={pT}
                    y2={pT + iH}
                    stroke="#C23B2B"
                    strokeDasharray="4 3"
                    strokeWidth={1.3}
                  />
                  <text
                    x={dx(1.0) + 5}
                    y={pT + 12}
                    className="fill-[#C23B2B] font-mono-sci text-[9.5px] font-semibold"
                  >
                    Runaway ≥ 1.0 ({(activeResult.probRsiBy2030.p50 * 100).toFixed(0)}% chance)
                  </text>

                  <path d={ensArea} fill="#1B4D89" fillOpacity={0.08} />

                  {MODEL_ORDER.map((mId) => {
                    const spec = MODELS[mId];
                    const pts = densityCurves.perModel[mId];
                    const d = pts
                      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${dx(pt.x).toFixed(1)},${dy(pt.y).toFixed(1)}`)
                      .join(' ');
                    return (
                      <path
                        key={mId}
                        d={d}
                        fill="none"
                        stroke={spec.color}
                        strokeWidth={1.8}
                        strokeOpacity={selectedModels.includes(mId) ? 0.9 : 0.25}
                      />
                    );
                  })}

                  <path d={ensLine} fill="none" stroke="#16181D" strokeWidth={2.2} />

                  <line x1={pL} x2={pL + iW} y1={pT + iH} y2={pT + iH} stroke="#CCC7BA" />
                  {[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75].map((tick) => (
                    <g key={tick}>
                      <line x1={dx(tick)} x2={dx(tick)} y1={pT + iH} y2={pT + iH + 4} stroke="#999" />
                      <text
                        x={dx(tick)}
                        y={pT + iH + 17}
                        textAnchor="middle"
                        className="fill-[#525866] font-mono-sci text-[9.5px]"
                      >
                        {tick.toFixed(2)}
                      </text>
                    </g>
                  ))}
                  <text
                    x={pL + iW / 2}
                    y={h - 2}
                    textAnchor="middle"
                    className="fill-[#7B8190] font-mono-sci text-[9.5px]"
                  >
                    {technicalMode
                      ? 'Projected 2030 Loop Gain R_eff'
                      : 'Projected 2030 Self-Improvement Momentum (1.0 = Tipping Point)'}
                  </text>
                </g>
              );
            })()}
          </svg>

          <div className="mt-1 flex items-center justify-between border-t border-[#F0EDE6] pt-2 font-mono-sci text-[10.5px] text-[#525866]">
            <span>
              Central estimate: {activeResult.ensembleQuantiles.rEff[idx2030]?.p50.toFixed(2)}
            </span>
            <span>
              Likely range: {activeResult.ensembleQuantiles.rEff[idx2030]?.p10.toFixed(2)}–
              {activeResult.ensembleQuantiles.rEff[idx2030]?.p90.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* 5 Real-World Questions That Settle the Debate */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-5 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div>
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-[#16181D]">
            <Sparkles className="h-4 w-4 text-[#B86B11]" />
            <span>
              {technicalMode
                ? 'Disagreement Variance Attribution & Decisive Experiments'
                : 'What Drives the Disagreement — and Which 5 Real-World Tests Would Settle It'}
            </span>
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#525866]">
            Nearly two-thirds of the gap between optimistic and skeptical models comes down to just two testable real-world questions.
          </p>
        </div>

        {/* Stacked Share Bar */}
        <div className="mt-4">
          <div className="flex h-7 w-full overflow-hidden rounded-lg border border-[#DCD8CE]">
            {DECISIVE_CRUXES.map((c, idx) => {
              const colors = ['#1B4D89', '#B84A27', '#6D4C9A', '#2E7D5B', '#0D7A6F'];
              return (
                <div
                  key={c.id}
                  style={{ width: `${c.varianceSharePct}%`, backgroundColor: colors[idx] }}
                  className="flex items-center justify-center overflow-hidden px-1 font-mono-sci text-[10.5px] font-semibold text-white"
                  title={`${c.title}: ${c.varianceSharePct}% of total disagreement`}
                >
                  {c.varianceSharePct >= 11 ? `${c.varianceSharePct}%` : ''}
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#525866]">
            {DECISIVE_CRUXES.map((c, idx) => {
              const colors = ['#1B4D89', '#B84A27', '#6D4C9A', '#2E7D5B', '#0D7A6F'];
              return (
                <span key={c.id} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: colors[idx] }} />
                  <span>
                    {c.parameterName}{' '}
                    <strong className="font-mono-sci text-[#16181D]">{c.varianceSharePct}%</strong>
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Top 2 Decisive Questions visible immediately (63% of all disagreement); remaining 3 expandable */}
        <div className="mt-4 space-y-3">
          {(showAllCruxes ? DECISIVE_CRUXES : DECISIVE_CRUXES.slice(0, 2)).map((crux, idx) => (
            <div
              key={crux.id}
              className="rounded-lg border border-[#E8E4DC] bg-[#FAF9F6] p-3.5 transition-colors hover:border-[#CCC7BA]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#16181D] px-1.5 py-0.5 font-mono-sci text-[10px] font-semibold text-white">
                      QUESTION #{idx + 1} · {crux.varianceSharePct}% OF DEBATE
                    </span>
                    <h3 className="text-[14px] font-semibold text-[#16181D]">{crux.title}</h3>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#353A44]">
                    {crux.question}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {crux.linkedEvidenceIds.map((evId) => (
                    <button
                      key={evId}
                      onClick={() => inspectEvidenceItem(evId)}
                      className="inline-flex items-center gap-1 rounded border border-[#DCD8CE] bg-[#FFFFFF] px-2 py-0.5 font-mono-sci text-[10.5px] font-semibold text-[#1B4D89] hover:border-[#1B4D89]"
                    >
                      <BookOpen className="h-3 w-3" />
                      {evId.toUpperCase().replace('EV', 'EV-')}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      resetMechanisms();
                      if (crux.id === 'crux_serial_verification') {
                        updateMechanisms({ verificationFrictionDelta: -0.1, alphaDelta: 0.1 });
                      } else if (crux.id === 'crux_idea_depletion') {
                        updateMechanisms({ ideaBetaDelta: -0.18 });
                      } else if (crux.id === 'crux_general_selfplay') {
                        updateMechanisms({ syntheticRlMultiplier: 1.55 });
                      } else if (crux.id === 'crux_oversight_scaling') {
                        updateMechanisms({ alignmentAllocationPct: 34 });
                      } else {
                        updateMechanisms({ alphaDelta: 0.08, syntheticRlMultiplier: 1.35 });
                      }
                      jumpToSection('mechanisms');
                    }}
                    className="rounded border border-[#1B4D89]/35 bg-[#1B4D89]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4D89] hover:bg-[#1B4D89]/18"
                  >
                    Simulate "Yes" →
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-[#EAE6DC] pt-2.5 text-[11.5px] md:grid-cols-3">
                <div>
                  <span className="font-mono-sci text-[10px] font-semibold uppercase text-[#7B8190]">
                    Upcoming Test ({crux.timeframe})
                  </span>
                  <div className="mt-0.5 text-[#16181D]">{crux.resolvingExperiment}</div>
                </div>
                <div>
                  <span className="font-mono-sci text-[10px] font-semibold uppercase text-[#B84A27]">
                    If Answer Is YES ({MODELS[crux.favoredByTrue].shortName} ↑)
                  </span>
                  <div className="mt-0.5 text-[#353A44]">{crux.ifTrueShift}</div>
                </div>
                <div>
                  <span className="font-mono-sci text-[10px] font-semibold uppercase text-[#2E7D5B]">
                    If Answer Is NO ({MODELS[crux.favoredByFalse].shortName} ↑)
                  </span>
                  <div className="mt-0.5 text-[#353A44]">{crux.ifFalseShift}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3.5 flex justify-center">
          <button
            onClick={() => setShowAllCruxes((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-1.5 text-[12px] font-medium text-[#353A44] transition-colors hover:border-[#1B4D89]/50 hover:text-[#1B4D89]"
          >
            {showAllCruxes ? (
              <>
                <span>Show top 2 decisive questions</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>Show remaining 3 questions (self-practice, continual learning, safety tests)</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
