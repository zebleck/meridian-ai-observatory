import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  History,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CALIBRATION_AUDIT_ROWS,
  EVIDENCE_ITEMS,
  MODEL_ORDER,
  MODELS,
} from '../engine/data';
import { formatQuarterLabel } from '../engine/simulation';
import { useMeridian } from '../state/MeridianContext';

export const HistoryView: React.FC = () => {
  const {
    epistemicQuarter,
    setEpistemicQuarter,
    beliefHistory,
    evidenceWeights,
    toggleEvidenceKnockout,
    inspectEvidenceItem,
    reweightedCount,
    resetEvidenceWeights,
    technicalMode,
    setTimeMachineOpen,
    setInspectorOpen,
  } = useMeridian();

  const [showFullLedger, setShowFullLedger] = useState(false);

  // Calibration reliability curve data (illustrative empirical audit across 68 resolved sub-forecasts 2023-2026)
  const reliabilityPoints = useMemo(
    () => [
      { pred: 0.1, obs: 0.12, n: 9 },
      { pred: 0.25, obs: 0.28, n: 12 },
      { pred: 0.4, obs: 0.44, n: 11 },
      { pred: 0.55, obs: 0.52, n: 13 },
      { pred: 0.7, obs: 0.67, n: 12 },
      { pred: 0.85, obs: 0.82, n: 11 },
    ],
    []
  );

  // Geometry for Belief Evolution Chart (top: P(RSI<=2030), bottom: stacked model weights)
  const w = 780;
  const hTop = 215;
  const hBot = 135;
  const pL = 48;
  const pR = 24;
  const iW = w - pL - pR;

  const xByIdx = (idx: number) =>
    pL + (idx / Math.max(1, beliefHistory.length - 1)) * iW;
  const yProb = (prob: number) => 22 + (1 - prob) * (hTop - 48);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px] uppercase tracking-wider text-[#1B4D89]">
              <History className="h-3.5 w-3.5" />
              <span>
                {technicalMode
                  ? 'Epistemic Evolution, Hindsight Calibration & Evidence Ledger'
                  : 'Track Record · How Understanding Changed & Where We Missed'}
              </span>
            </div>
            <h1 className="mt-1 font-serif-editorial text-[22px] font-medium text-[#16181D]">
              How Consensus Evolved Since 2023 — and Where This Model Got It Wrong
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#525866]">
              Click any date on the timeline to rewind the entire model to what scientists knew back then. Exclude any study in the table below to see how history shifts without it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {reweightedCount > 0 && (
              <button
                onClick={resetEvidenceWeights}
                className="rounded-md border border-[#B86B11]/35 bg-[#FDF7EC] px-3 py-1.5 font-mono-sci text-[11px] font-semibold text-[#8E5108]"
              >
                Reset {reweightedCount} Study Edits
              </button>
            )}
            <button
              onClick={() => setTimeMachineOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B4D89]/35 bg-[#1B4D89]/8 px-3 py-1.5 text-[12px] font-medium text-[#1B4D89] hover:bg-[#1B4D89]/15"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Open Time Machine</span>
            </button>
            <div className="rounded-lg border border-[#E2DFD7] bg-[#FAF9F6] px-3 py-1.5 font-mono-sci text-[11px]">
              <span className="text-[#7B8190]">Viewing: </span>
              <strong className="text-[#1B4D89]">{formatQuarterLabel(epistemicQuarter)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Top Row: Belief Evolution + Model Weight River (8 cols) & Calibration Reliability Plot (4 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)] xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] pb-2.5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#16181D]">
                {technicalMode
                  ? 'Consensus Belief Trajectory & Bayesian Model-Weight River'
                  : 'How 2030 Runaway Odds & Expert View Shares Shifted Over Time'}
              </h2>
              <p className="text-[11.5px] text-[#7B8190]">
                Top: 2030 runaway probability over time · Bottom: how each competing view gained or lost weight as new studies arrived
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono-sci text-[10px]">
              {MODEL_ORDER.map((mId) => (
                <span key={mId} className="flex items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: MODELS[mId].color }}
                  />
                  {MODELS[mId].code}
                </span>
              ))}
            </div>
          </div>

          {/* Top Panel: P(RSI <= 2030) Evolution */}
          <svg viewBox={`0 0 ${w} ${hTop}`} className="mt-2 w-full">
            {[0, 0.25, 0.5, 0.75, 1.0].map((v) => (
              <g key={v}>
                <line x1={pL} x2={pL + iW} y1={yProb(v)} y2={yProb(v)} stroke="#EFECE5" />
                <text
                  x={pL - 8}
                  y={yProb(v) + 3.5}
                  textAnchor="end"
                  className="fill-[#7B8190] font-mono-sci text-[9.5px]"
                >
                  {(v * 100).toFixed(0)}%
                </text>
              </g>
            ))}

            {/* Cross-model range fan */}
            <path
              d={
                `M ${beliefHistory.map((pt, i) => `${xByIdx(i).toFixed(1)},${yProb(pt.probRsi2030High).toFixed(1)}`).join(' L ')} ` +
                `L ${[...beliefHistory]
                  .reverse()
                  .map((pt, ri) => {
                    const i = beliefHistory.length - 1 - ri;
                    return `${xByIdx(i).toFixed(1)},${yProb(pt.probRsi2030Low).toFixed(1)}`;
                  })
                  .join(' L ')} Z`
              }
              fill="#1B4D89"
              fillOpacity={0.1}
            />

            {/* Main Posterior Curve */}
            <path
              d={beliefHistory
                .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xByIdx(i).toFixed(1)},${yProb(pt.probRsi2030).toFixed(1)}`)
                .join(' ')}
              fill="none"
              stroke="#1B4D89"
              strokeWidth={2.5}
            />

            {/* Clickable Milestone Nodes */}
            {beliefHistory.map((pt, i) => {
              const x = xByIdx(i);
              const y = yProb(pt.probRsi2030);
              const isSelected = Math.abs(pt.quarter - epistemicQuarter) < 0.02;
              const isPeak = i === 7; // 2026 Q3 24h loops
              const isDrop = i === 8; // 2026 Q3+ reward hack
              return (
                <g
                  key={pt.quarter}
                  onClick={() => setEpistemicQuarter(pt.quarter)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <line
                      x1={x}
                      x2={x}
                      y1={16}
                      y2={hTop - 20}
                      stroke="#B86B11"
                      strokeWidth={1.3}
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 4.2}
                    fill={isSelected ? '#B86B11' : isPeak ? '#C23B2B' : isDrop ? '#2E7D5B' : '#1B4D89'}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    className={`font-mono-sci text-[9.5px] font-semibold ${
                      isSelected ? 'fill-[#8E5108]' : 'fill-[#16181D]'
                    }`}
                  >
                    {(pt.probRsi2030 * 100).toFixed(0)}%
                  </text>
                  {(i === 2 || i === 4 || i === 7 || i === 8) && (
                    <text
                      x={x}
                      y={y + (isDrop ? 16 : 15)}
                      textAnchor="middle"
                      className="fill-[#525866] font-mono-sci text-[8px]"
                    >
                      {i === 2
                        ? 'o1 RL'
                        : i === 4
                          ? 'GPU Kernel'
                          : i === 7
                            ? '24h Loops'
                            : '31% Hack'}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Bottom Panel: Stacked Bayesian Model Weight River */}
          <svg viewBox={`0 0 ${w} ${hBot}`} className="mt-1 w-full">
            {(() => {
              const topY = 8;
              const botY = hBot - 26;
              const span = botY - topY;
              const yW = (frac: number) => botY - frac * span;

              // Build stacked cumulative bands for M3 (bottom), M2, M4, M1 (top)
              const stackOrder: Array<typeof MODEL_ORDER[number]> = [
                'm3_physical_bottleneck',
                'm2_consensus_hybrid',
                'm4_paradigm_shift',
                'm1_scaling_loop',
              ];

              return (
                <g>
                  {stackOrder.map((mId, sIdx) => {
                    const topPts = beliefHistory.map((pt, i) => {
                      const cumHigh = stackOrder
                        .slice(0, sIdx + 1)
                        .reduce((acc, k) => acc + pt.weights[k], 0);
                      return `${xByIdx(i).toFixed(1)},${yW(cumHigh).toFixed(1)}`;
                    });
                    const botPts = [...beliefHistory].reverse().map((pt, ri) => {
                      const i = beliefHistory.length - 1 - ri;
                      const cumLow = stackOrder
                        .slice(0, sIdx)
                        .reduce((acc, k) => acc + pt.weights[k], 0);
                      return `${xByIdx(i).toFixed(1)},${yW(cumLow).toFixed(1)}`;
                    });
                    const d = `M ${topPts.join(' L ')} L ${botPts.join(' L ')} Z`;
                    return (
                      <path
                        key={mId}
                        d={d}
                        fill={MODELS[mId].color}
                        fillOpacity={0.78}
                        stroke="#FFFFFF"
                        strokeWidth={0.8}
                      />
                    );
                  })}

                  {/* X Milestone Labels */}
                  {beliefHistory.map((pt, i) => {
                    const x = xByIdx(i);
                    const isSelected = Math.abs(pt.quarter - epistemicQuarter) < 0.02;
                    return (
                      <g
                        key={pt.quarter}
                        onClick={() => setEpistemicQuarter(pt.quarter)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <line x1={x} x2={x} y1={topY} y2={botY} stroke="#FFFFFF" strokeWidth={2} />
                        )}
                        <text
                          x={x}
                          y={hBot - 8}
                          textAnchor="middle"
                          className={`font-mono-sci text-[8.5px] ${
                            isSelected ? 'fill-[#8E5108] font-semibold' : 'fill-[#525866]'
                          }`}
                        >
                          {pt.label.replace(' · LIVE', '')}
                        </text>
                      </g>
                    );
                  })}

                  <text x={pL - 8} y={topY + 8} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[9px]">
                    100%
                  </text>
                  <text x={pL - 8} y={botY} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[9px]">
                    0%
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>

        {/* Right 4 Cols: Empirical Forecast Calibration Reliability Curve */}
        <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)] xl:col-span-4">
          <div className="border-b border-[#ECE9E1] pb-2.5">
            <h2 className="text-[14px] font-semibold text-[#16181D]">
              {technicalMode
                ? 'Hindsight Calibration Audit (2023–2026)'
                : 'How Accurate Were Past Forecasts? (2023–2026)'}
            </h2>
            <p className="text-[11.5px] text-[#7B8190]">
              68 past predictions graded against what actually happened (closer to the dashed line = better calibrated)
            </p>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 font-mono-sci">
            <div className="rounded-lg bg-[#FAF9F6] p-2">
              <div className="text-[9.5px] uppercase text-[#7B8190]">
                {technicalMode ? 'Brier Score' : 'Accuracy Score'}
              </div>
              <div className="text-[16px] font-semibold text-[#1B4D89]">0.142</div>
              <div className="text-[9.5px] text-[#2E7D5B]">vs 0.268 baseline</div>
            </div>
            <div className="rounded-lg bg-[#FAF9F6] p-2">
              <div className="text-[9.5px] uppercase text-[#7B8190]">90% Range Hit</div>
              <div className="text-[16px] font-semibold text-[#16181D]">83.8%</div>
              <div className="text-[9.5px] text-[#B86B11]">Slightly narrow</div>
            </div>
            <div className="rounded-lg bg-[#FAF9F6] p-2">
              <div className="text-[9.5px] uppercase text-[#7B8190]">Upgrades</div>
              <div className="text-[16px] font-semibold text-[#16181D]">4</div>
              <div className="text-[9.5px] text-[#7B8190]">v2.0 → v4.18</div>
            </div>
          </div>

          {/* Reliability SVG */}
          <svg viewBox="0 0 320 225" className="mt-3 w-full">
            {(() => {
              const pL2 = 40;
              const pR2 = 18;
              const pT2 = 14;
              const pB2 = 34;
              const sW = 320 - pL2 - pR2;
              const sH = 225 - pT2 - pB2;
              const sx = (v: number) => pL2 + v * sW;
              const sy = (v: number) => pT2 + sH - v * sH;

              return (
                <g>
                  {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                    <g key={v}>
                      <line x1={pL2} x2={pL2 + sW} y1={sy(v)} y2={sy(v)} stroke="#EFECE5" />
                      <line x1={sx(v)} x2={sx(v)} y1={pT2} y2={pT2 + sH} stroke="#F5F3EE" />
                      <text x={pL2 - 6} y={sy(v) + 3} textAnchor="end" className="fill-[#7B8190] font-mono-sci text-[9px]">
                        {(v * 100).toFixed(0)}%
                      </text>
                      <text x={sx(v)} y={pT2 + sH + 14} textAnchor="middle" className="fill-[#7B8190] font-mono-sci text-[9px]">
                        {(v * 100).toFixed(0)}%
                      </text>
                    </g>
                  ))}

                  {/* Perfect calibration diagonal */}
                  <line
                    x1={sx(0)}
                    y1={sy(0)}
                    x2={sx(1)}
                    y2={sy(1)}
                    stroke="#9EA4B0"
                    strokeDasharray="4 3"
                    strokeWidth={1.3}
                  />
                  <text
                    x={sx(0.97)}
                    y={sy(0.92)}
                    textAnchor="end"
                    className="fill-[#7B8190] font-mono-sci text-[8.5px]"
                  >
                    Perfect Calibration
                  </text>

                  {/* Observed Reliability Line */}
                  <path
                    d={reliabilityPoints
                      .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.pred).toFixed(1)},${sy(p.obs).toFixed(1)}`)
                      .join(' ')}
                    fill="none"
                    stroke="#1B4D89"
                    strokeWidth={2.2}
                  />
                  {reliabilityPoints.map((p) => (
                    <circle
                      key={p.pred}
                      cx={sx(p.pred)}
                      cy={sy(p.obs)}
                      r={4.2}
                      fill="#1B4D89"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  ))}

                  <line x1={pL2} x2={pL2 + sW} y1={pT2 + sH} y2={pT2 + sH} stroke="#CCC7BA" />
                  <line x1={pL2} x2={pL2} y1={pT2} y2={pT2 + sH} stroke="#CCC7BA" />
                  <text x={pL2 + sW / 2} y={220} textAnchor="middle" className="fill-[#525866] font-mono-sci text-[9px]">
                    Predicted Probability Bin
                  </text>
                  <text
                    transform={`translate(12, ${pT2 + sH / 2}) rotate(-90)`}
                    textAnchor="middle"
                    className="fill-[#525866] font-mono-sci text-[9px]"
                  >
                    Observed Frequency
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Candid Post-Mortem Table: "Where the Model Was Right — and Where It Missed" */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <h2 className="text-[14.5px] font-semibold text-[#16181D]">
          Where Past Predictions Succeeded — and Where They Missed
        </h2>
        <p className="mt-0.5 text-[12px] text-[#525866]">
          Every major miss is recorded openly alongside the exact fix made to the model rather than quietly rewritten in hindsight.
        </p>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#E2DFD7] font-mono-sci text-[10px] uppercase text-[#7B8190]">
                <th className="py-2 pr-3">Issued → Target</th>
                <th className="px-2 py-2">Observable</th>
                <th className="px-2 py-2">Predicted (90% CI)</th>
                <th className="px-2 py-2">Realized</th>
                <th className="px-2 py-2">Audit</th>
                <th className="py-2 pl-2">Structural Post-Mortem &amp; Model Upgrade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE6]">
              {CALIBRATION_AUDIT_ROWS.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF9F6]">
                  <td className="whitespace-nowrap py-2.5 pr-3 font-mono-sci text-[11px] text-[#525866]">
                    {row.forecastDate} → {row.targetDate}
                  </td>
                  <td className="px-2 py-2.5 font-medium text-[#16181D]">{row.metric}</td>
                  <td className="whitespace-nowrap px-2 py-2.5 font-mono-sci text-[11px]">
                    <div className="font-semibold text-[#16181D]">{row.predictedP50}</div>
                    <div className="text-[10px] text-[#7B8190]">[{row.predictedCI90}]</div>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 font-mono-sci text-[11.5px] font-semibold text-[#1B4D89]">
                    {row.realized}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-sci text-[10px] font-semibold ${
                        row.status === 'calibrated'
                          ? 'bg-[#2E7D5B]/12 text-[#2E7D5B]'
                          : row.status === 'underestimated'
                            ? 'bg-[#C23B2B]/12 text-[#C23B2B]'
                            : 'bg-[#B86B11]/15 text-[#8E5108]'
                      }`}
                    >
                      {row.status === 'calibrated' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : row.status === 'underestimated' ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {row.brierOrError}
                    </span>
                  </td>
                  <td className="py-2.5 pl-2 text-[11.5px] leading-snug text-[#525866]">
                    {row.postMortem}{' '}
                    <button
                      onClick={() => inspectEvidenceItem(row.linkedEvidenceId)}
                      className="font-mono-sci text-[10.5px] font-semibold text-[#1B4D89] hover:underline"
                    >
                      [{row.linkedEvidenceId.toUpperCase().replace('EV', 'EV-')}]
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Full Evidence & Likelihood Ledger */}
      <div className="rounded-xl border border-[#E2DFD7] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(22,24,29,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#16181D]">
              {technicalMode
                ? 'Complete Chronological Evidence & Likelihood Ledger (EV-01 – EV-18)'
                : 'All 18 Studies Behind This Model (2023–2026)'}
            </h2>
            <p className="text-[11.5px] text-[#7B8190]">
              {technicalMode
                ? 'Exact log-likelihood updates across M1–M4. Exclude any study to recompute history and live posteriors.'
                : 'Inspect every study, rewind to its publication date, or exclude it to test the forecast without it.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setInspectorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-2.5 py-1.5 text-[11.5px] font-medium text-[#1B4D89] hover:border-[#1B4D89]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Open Studies Drawer</span>
            </button>
            <button
              onClick={() => setShowFullLedger((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#FFFFFF] px-3 py-1.5 font-mono-sci text-[11px] font-medium text-[#353A44] hover:border-[#1B4D89]/50"
            >
              {showFullLedger ? (
                <>
                  <span>Hide Table</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Expand 18-Study Table</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {showFullLedger && (
          <div className="overflow-x-auto border-t border-[#ECE9E1] px-4 pb-4 pt-2">
          <table className="w-full text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-[#E2DFD7] font-mono-sci text-[10px] uppercase text-[#7B8190]">
                <th className="py-2 pr-2">Code / Date</th>
                <th className="px-2 py-2">Study &amp; Main Takeaway</th>
                <th className="px-2 py-2">Quality</th>
                {technicalMode ? (
                  <>
                    <th className="px-2 py-2">M1 ΔL</th>
                    <th className="px-2 py-2">M2 ΔL</th>
                    <th className="px-2 py-2">M3 ΔL</th>
                    <th className="px-2 py-2">M4 ΔL</th>
                  </>
                ) : (
                  <th className="px-2 py-2">Which View It Strengthened</th>
                )}
                <th className="py-2 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE6]">
              {[...EVIDENCE_ITEMS].reverse().map((ev) => {
                const isFuture = ev.quarter > epistemicQuarter + 1e-6;
                const isKO = (evidenceWeights[ev.id] ?? 1) < 0.05;
                const fmtL = (v: number) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2));
                const colorL = (v: number) =>
                  v >= 0.2
                    ? 'text-[#2E7D5B] font-semibold'
                    : v <= -0.2
                      ? 'text-[#C23B2B] font-semibold'
                      : 'text-[#525866]';

                // Find strongest model favored by this study for Plain Language column
                const topModelId = MODEL_ORDER.reduce((best, m) =>
                  ev.logLikelihoodByModel[m] > ev.logLikelihoodByModel[best] ? m : best
                );
                const topModel = MODELS[topModelId];

                return (
                  <tr
                    key={ev.id}
                    className={`${
                      isFuture
                        ? 'opacity-40 bg-[#FAF9F6]'
                        : isKO
                          ? 'bg-[#FDF5F4]/70 opacity-75'
                          : 'hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <td className="whitespace-nowrap py-2 pr-2 font-mono-sci text-[10.5px]">
                      <span className="rounded bg-[#16181D] px-1.5 py-0.5 font-semibold text-white">
                        {ev.code}
                      </span>
                      <span className="ml-1.5 text-[#7B8190]">{ev.dateLabel}</span>
                    </td>
                    <td className="px-2 py-2">
                      <button
                        onClick={() => inspectEvidenceItem(ev.id)}
                        className={`text-left font-medium hover:text-[#1B4D89] ${
                          isKO ? 'line-through text-[#7B8190]' : 'text-[#16181D]'
                        }`}
                      >
                        {ev.title}
                        {ev.isCrux && (
                          <span className="ml-1.5 rounded bg-[#B86B11]/15 px-1 py-0.2 font-mono-sci text-[9px] font-semibold text-[#8E5108]">
                            KEY STUDY
                          </span>
                        )}
                      </button>
                      <div className="text-[10.5px] text-[#7B8190]">{ev.directionSummary}</div>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono-sci text-[10.5px] text-[#525866]">
                      Tier {ev.tier}
                    </td>
                    {technicalMode ? (
                      <>
                        <td className={`px-2 py-2 font-mono-sci text-[11px] ${colorL(ev.logLikelihoodByModel.m1_scaling_loop)}`}>
                          {fmtL(ev.logLikelihoodByModel.m1_scaling_loop)}
                        </td>
                        <td className={`px-2 py-2 font-mono-sci text-[11px] ${colorL(ev.logLikelihoodByModel.m2_consensus_hybrid)}`}>
                          {fmtL(ev.logLikelihoodByModel.m2_consensus_hybrid)}
                        </td>
                        <td className={`px-2 py-2 font-mono-sci text-[11px] ${colorL(ev.logLikelihoodByModel.m3_physical_bottleneck)}`}>
                          {fmtL(ev.logLikelihoodByModel.m3_physical_bottleneck)}
                        </td>
                        <td className={`px-2 py-2 font-mono-sci text-[11px] ${colorL(ev.logLikelihoodByModel.m4_paradigm_shift)}`}>
                          {fmtL(ev.logLikelihoodByModel.m4_paradigm_shift)}
                        </td>
                      </>
                    ) : (
                      <td className="whitespace-nowrap px-2 py-2 text-[11px]">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium"
                          style={{
                            backgroundColor: topModel.softColor,
                            color: topModel.color,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: topModel.color }}
                          />
                          {topModel.shortName}
                        </span>
                      </td>
                    )}
                    <td className="whitespace-nowrap py-2 pl-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setEpistemicQuarter(ev.quarter)}
                          className="rounded border border-[#DCD8CE] bg-[#FFFFFF] p-1 text-[#525866] hover:border-[#1B4D89] hover:text-[#1B4D89]"
                          title={`Rewind model to ${ev.dateLabel}`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => toggleEvidenceKnockout(ev.id)}
                          disabled={isFuture}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono-sci text-[10px] font-semibold disabled:opacity-40 ${
                            isKO
                              ? 'border-[#C23B2B] bg-[#C23B2B] text-white'
                              : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#525866] hover:border-[#C23B2B]/50 hover:text-[#C23B2B]'
                          }`}
                        >
                          {isKO ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          <span>{isKO ? 'Restore' : technicalMode ? 'KO' : 'Exclude'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
};
