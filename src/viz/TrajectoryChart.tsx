import React, { useMemo, useRef, useState } from 'react';
import { MODEL_ORDER, MODELS, OBSERVABLES, REALIZED_TELEMETRY } from '../engine/data';
import { formatQuarterLabel } from '../engine/simulation';
import { EnsembleResult, ObservableKey, QuantilePoint } from '../engine/types';

interface TrajectoryChartProps {
  observable: ObservableKey;
  baseline: EnsembleResult;
  active: EnsembleResult;
  compare?: EnsembleResult | null;
  hasCounterfactual: boolean;
  showModels: boolean;
  showBands: boolean;
  technicalMode?: boolean;
  height?: number;
}

export const TrajectoryChart: React.FC<TrajectoryChartProps> = React.memo(({
  observable,
  baseline,
  active,
  compare = null,
  hasCounterfactual,
  showModels,
  showBands,
  technicalMode = false,
  height = 370,
}) => {
  const meta = OBSERVABLES[observable];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 820;
  const pad = { top: 24, right: 24, bottom: 38, left: 56 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const minYear = 2022.0;
  const maxYear = 2036.0;
  const [yMin, yMax] = meta.domain;

  const xScale = (year: number) =>
    pad.left + ((year - minYear) / (maxYear - minYear)) * innerW;
  const yScale = (val: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return pad.top + innerH - ((clamped - yMin) / (yMax - yMin)) * innerH;
  };

  const baseSeries = baseline.ensembleQuantiles[observable];
  const actSeries = active.ensembleQuantiles[observable];
  const compSeries = compare ? compare.ensembleQuantiles[observable] : null;
  const epistemicQuarter = active.epistemicQuarter;
  const isHistoricalRewind = epistemicQuarter < 2026.94;

  const linePath = (pts: Array<{ x: number; y: number }>) =>
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

  const areaPath = (series: QuantilePoint[], lowKey: 'p10' | 'p25', highKey: 'p90' | 'p75') => {
    const forecastOnly = series.filter((pt) => pt.year >= epistemicQuarter - 0.25);
    if (forecastOnly.length < 2) return '';
    const upper = forecastOnly.map((pt) => `${xScale(pt.year).toFixed(1)},${yScale(pt[highKey]).toFixed(1)}`);
    const lower = [...forecastOnly]
      .reverse()
      .map((pt) => `${xScale(pt.year).toFixed(1)},${yScale(pt[lowKey]).toFixed(1)}`);
    return `M${upper.join(' L')} L${lower.join(' L')} Z`;
  };

  // Shaded delta polygon between baseline p50 and counterfactual p50
  const counterfactualDeltaArea = useMemo(() => {
    if (!hasCounterfactual) return '';
    const futBase = baseSeries.filter((p) => p.year >= epistemicQuarter - 0.01);
    const futAct = actSeries.filter((p) => p.year >= epistemicQuarter - 0.01);
    if (futBase.length < 2) return '';
    const top = futBase.map((p) => `${xScale(p.year).toFixed(1)},${yScale(p.p50).toFixed(1)}`);
    const bot = [...futAct]
      .reverse()
      .map((p) => `${xScale(p.year).toFixed(1)},${yScale(p.p50).toFixed(1)}`);
    return `M${top.join(' L')} L${bot.join(' L')} Z`;
  }, [hasCounterfactual, baseSeries, actSeries, epistemicQuarter, yMin, yMax]);

  const yTicks = useMemo(() => {
    const count = 5;
    const arr: number[] = [];
    for (let i = 0; i <= count; i++) {
      arr.push(yMin + ((yMax - yMin) * i) / count);
    }
    return arr;
  }, [yMin, yMax]);

  const xTicks = [2022, 2024, 2026, 2028, 2030, 2032, 2034, 2036];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const yearEst = minYear + ((relX - pad.left) / innerW) * (maxYear - minYear);
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < actSeries.length; i++) {
      const d = Math.abs(actSeries[i].year - yearEst);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setHoverIdx(best);
  };

  const hoverPt = hoverIdx !== null ? actSeries[hoverIdx] : null;
  const hoverBasePt = hoverIdx !== null ? baseSeries[hoverIdx] : null;
  const hoverCompPt = hoverIdx !== null && compSeries ? compSeries[hoverIdx] : null;
  const hoverX = hoverPt ? xScale(hoverPt.year) : 0;

  // Split historical vs forecast lines cleanly
  const histLinePts = actSeries
    .filter((p) => p.year <= epistemicQuarter + 0.05)
    .map((p) => ({ x: xScale(p.year), y: yScale(p.p50) }));
  const futActLinePts = actSeries
    .filter((p) => p.year >= epistemicQuarter - 0.25)
    .map((p) => ({ x: xScale(p.year), y: yScale(p.p50) }));
  const futBaseLinePts = baseSeries
    .filter((p) => p.year >= epistemicQuarter - 0.25)
    .map((p) => ({ x: xScale(p.year), y: yScale(p.p50) }));

  // Realized ground-truth overlay when user rewinds epistemic time before 2026.95
  const realizedHindsightPts = useMemo(() => {
    if (!isHistoricalRewind) return [];
    return REALIZED_TELEMETRY.filter((r) => r.year >= epistemicQuarter - 0.15).map((r) => ({
      x: xScale(r.year),
      y: yScale(r[observable]),
    }));
  }, [isHistoricalRewind, epistemicQuarter, observable, yMin, yMax]);

  const epistemicX = xScale(epistemicQuarter);

  return (
    <div className="relative w-full select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <clipPath id={`plot-clip-${observable}`}>
            <rect x={pad.left} y={pad.top} width={innerW} height={innerH} />
          </clipPath>
        </defs>

        {/* Subtle background distinction between observed past & forecast horizon */}
        <rect
          x={pad.left}
          y={pad.top}
          width={Math.max(0, epistemicX - pad.left)}
          height={innerH}
          fill="#F6F4EF"
        />
        <rect
          x={epistemicX}
          y={pad.top}
          width={Math.max(0, pad.left + innerW - epistemicX)}
          height={innerH}
          fill="#FFFFFF"
        />

        {/* Subtle region captions inside canvas for immediate 1-second parsing */}
        {epistemicX - pad.left > 90 && (
          <text
            x={pad.left + 10}
            y={pad.top + 14}
            className="fill-[#7B8190] font-mono-sci text-[9px] font-medium uppercase tracking-wider"
          >
            Observed History
          </text>
        )}
        {pad.left + innerW - epistemicX > 150 && (
          <text
            x={epistemicX + 10}
            y={pad.top + 14}
            textAnchor="start"
            className={`font-mono-sci text-[9px] font-medium uppercase tracking-wider ${
              hasCounterfactual ? 'fill-[#0D7A6F]' : 'fill-[#1B4D89]/75'
            }`}
          >
            {hasCounterfactual ? 'Counterfactual Forecast' : 'Forecast · 80% Uncertainty Band'}
          </text>
        )}

        {/* Regime Danger Zone Shading */}
        {meta.threshold && observable === 'rEff' && (
          <rect
            x={pad.left}
            y={pad.top}
            width={innerW}
            height={Math.max(0, yScale(meta.threshold.value) - pad.top)}
            fill="#C23B2B"
            fillOpacity={0.055}
            clipPath={`url(#plot-clip-${observable})`}
          />
        )}
        {meta.threshold && observable === 'controlMargin' && (
          <rect
            x={pad.left}
            y={yScale(0)}
            width={innerW}
            height={Math.max(0, pad.top + innerH - yScale(0))}
            fill="#C23B2B"
            fillOpacity={0.055}
            clipPath={`url(#plot-clip-${observable})`}
          />
        )}
        {meta.threshold && observable === 'dualUseRisk' && (
          <rect
            x={pad.left}
            y={pad.top}
            width={innerW}
            height={Math.max(0, yScale(meta.threshold.value) - pad.top)}
            fill="#C23B2B"
            fillOpacity={0.05}
            clipPath={`url(#plot-clip-${observable})`}
          />
        )}

        {/* Horizontal gridlines & Y-axis labels */}
        {yTicks.map((tick, i) => {
          const y = yScale(tick);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={pad.left + innerW}
                y1={y}
                y2={y}
                stroke="#E8E4DC"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#7B8190] font-mono-sci text-[10px]"
              >
                {meta.format(tick)}
              </text>
            </g>
          );
        })}

        {/* Vertical year gridlines & X-axis labels */}
        {xTicks.map((yr) => {
          const x = xScale(yr);
          return (
            <g key={yr}>
              <line
                x1={x}
                x2={x}
                y1={pad.top}
                y2={pad.top + innerH}
                stroke="#EFECE5"
                strokeWidth={1}
              />
              <text
                x={x}
                y={height - 12}
                textAnchor="middle"
                className="fill-[#525866] font-mono-sci text-[10.5px]"
              >
                {yr}
              </text>
            </g>
          );
        })}

        {/* Threshold horizontal reference line */}
        {meta.threshold && (() => {
          const threshText = technicalMode ? meta.threshold.techLabel : meta.threshold.label;
          return (
            <g clipPath={`url(#plot-clip-${observable})`}>
              <line
                x1={pad.left}
                x2={pad.left + innerW}
                y1={yScale(meta.threshold.value)}
                y2={yScale(meta.threshold.value)}
                stroke={meta.threshold.color}
                strokeWidth={1.3}
                strokeDasharray="5 4"
                strokeOpacity={0.85}
              />
              <rect
                x={pad.left + 6}
                y={yScale(meta.threshold.value) - 18}
                width={threshText.length * 6.0 + 12}
                height={15}
                rx={3}
                fill="#FFFFFF"
                fillOpacity={0.88}
              />
              <text
                x={pad.left + 12}
                y={yScale(meta.threshold.value) - 7}
                textAnchor="start"
                fill={meta.threshold.color}
                className="font-mono-sci text-[10px] font-semibold"
              >
                {threshText}
              </text>
            </g>
          );
        })()}

        {/* Plot Data Layer */}
        <g clipPath={`url(#plot-clip-${observable})`}>
          {/* Ghost historical belief comparison */}
          {compSeries && (
            <>
              <path
                d={areaPath(compSeries, 'p25', 'p75')}
                fill="#B86B11"
                fillOpacity={0.07}
              />
              <path
                d={linePath(
                  compSeries
                    .filter((p) => p.year >= (compare?.epistemicQuarter ?? 2024))
                    .map((p) => ({ x: xScale(p.year), y: yScale(p.p50) }))
                )}
                fill="none"
                stroke="#B86B11"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
            </>
          )}

          {/* Uncertainty Fan Bands (p10-p90 outer, p25-p75 inner) */}
          {showBands && (
            <>
              <path
                d={areaPath(actSeries, 'p10', 'p90')}
                fill={hasCounterfactual ? '#0D7A6F' : '#1B4D89'}
                fillOpacity={0.1}
              />
              <path
                d={areaPath(actSeries, 'p25', 'p75')}
                fill={hasCounterfactual ? '#0D7A6F' : '#1B4D89'}
                fillOpacity={0.16}
              />
            </>
          )}

          {/* Counterfactual delta ribbon */}
          {hasCounterfactual && counterfactualDeltaArea && (
            <path d={counterfactualDeltaArea} fill="#0D7A6F" fillOpacity={0.14} />
          )}

          {/* Individual Competing Model Curves (M1-M4) with de-collided end labels */}
          {showModels &&
            (() => {
              const items = MODEL_ORDER.map((mId) => {
                const mSpec = MODELS[mId];
                const mSeries = active.modelRuns[mId].quantiles[observable];
                const pts = mSeries
                  .filter((p) => p.year >= epistemicQuarter - 0.25)
                  .map((p) => ({ x: xScale(p.year), y: yScale(p.p50) }));
                const last = pts[pts.length - 1];
                return { mId, mSpec, pts, lastY: last ? last.y : 0, labelY: last ? last.y - 4 : 0 };
              });
              // De-collide close labels vertically (min 12px separation)
              const sorted = [...items].sort((a, b) => a.labelY - b.labelY);
              for (let i = 1; i < sorted.length; i++) {
                if (sorted[i].labelY - sorted[i - 1].labelY < 12) {
                  sorted[i].labelY = sorted[i - 1].labelY + 12;
                }
              }
              return items.map(({ mId, mSpec, pts, labelY }) => {
                const last = pts[pts.length - 1];
                return (
                  <g key={mId}>
                    <path
                      d={linePath(pts)}
                      fill="none"
                      stroke={mSpec.color}
                      strokeWidth={1.65}
                      strokeOpacity={0.82}
                      strokeDasharray={mId === 'm4_paradigm_shift' ? '5 3' : undefined}
                    />
                    {last && (
                      <text
                        x={Math.min(pad.left + innerW - 2, last.x - 4)}
                        y={Math.max(pad.top + 11, Math.min(pad.top + innerH - 4, labelY))}
                        textAnchor="end"
                        fill={mSpec.color}
                        className="font-mono-sci text-[9.5px] font-semibold"
                      >
                        {mSpec.code}
                      </text>
                    )}
                  </g>
                );
              });
            })()}

          {/* Baseline reference dashed line when counterfactual active */}
          {hasCounterfactual && (
            <path
              d={linePath(futBaseLinePts)}
              fill="none"
              stroke="#1B4D89"
              strokeWidth={1.85}
              strokeDasharray="5 4"
              strokeOpacity={0.75}
            />
          )}

          {/* Realized Ground-Truth Hindsight Overlay (only when epistemic time rewound) */}
          {isHistoricalRewind && realizedHindsightPts.length >= 2 && (
            <g>
              <path
                d={linePath(realizedHindsightPts)}
                fill="none"
                stroke="#16181D"
                strokeWidth={2.2}
                strokeDasharray="2 3"
              />
              {(() => {
                const end = realizedHindsightPts[realizedHindsightPts.length - 1];
                return (
                  <g>
                    <circle cx={end.x} cy={end.y} r={3.5} fill="#16181D" />
                    <text
                      x={end.x + 6}
                      y={end.y + 3}
                      className="fill-[#16181D] font-mono-sci text-[9.5px] font-semibold"
                    >
                      Realized 2026
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Observed Historical Curve (up to epistemicQuarter) */}
          <path
            d={linePath(histLinePts)}
            fill="none"
            stroke="#16181D"
            strokeWidth={2.3}
            strokeLinecap="round"
          />

          {/* Primary Active Ensemble Median Curve (p50) */}
          <path
            d={linePath(futActLinePts)}
            fill="none"
            stroke={hasCounterfactual ? '#0D7A6F' : '#1B4D89'}
            strokeWidth={2.7}
            strokeLinecap="round"
          />
        </g>

        {/* Epistemic Cutoff Vertical Line */}
        <line
          x1={epistemicX}
          x2={epistemicX}
          y1={pad.top}
          y2={pad.top + innerH}
          stroke={isHistoricalRewind ? '#B86B11' : '#16181D'}
          strokeWidth={1.25}
          strokeDasharray="3 3"
          strokeOpacity={0.7}
        />
        <g transform={`translate(${epistemicX}, ${pad.top - 6})`}>
          <text
            textAnchor="middle"
            className={`font-mono-sci text-[9.5px] font-semibold uppercase tracking-wider ${
              isHistoricalRewind ? 'fill-[#8E5108]' : 'fill-[#16181D]'
            }`}
          >
            {isHistoricalRewind
              ? `As Known ${formatQuarterLabel(epistemicQuarter)}`
              : 'Dec 2026 · Present'}
          </text>
        </g>

        {/* Outer Axis Frame (Bottom & Left crisp hairlines) */}
        <line
          x1={pad.left}
          x2={pad.left + innerW}
          y1={pad.top + innerH}
          y2={pad.top + innerH}
          stroke="#CCC7BA"
          strokeWidth={1}
        />
        <line
          x1={pad.left}
          x2={pad.left}
          y1={pad.top}
          y2={pad.top + innerH}
          stroke="#CCC7BA"
          strokeWidth={1}
        />

        {/* Interactive Hover Crosshair */}
        {hoverPt && (
          <g>
            <line
              x1={hoverX}
              x2={hoverX}
              y1={pad.top}
              y2={pad.top + innerH}
              stroke="#16181D"
              strokeWidth={1}
              strokeOpacity={0.45}
            />
            {showBands && !hoverPt.isHistorical && (
              <line
                x1={hoverX}
                x2={hoverX}
                y1={yScale(hoverPt.p90)}
                y2={yScale(hoverPt.p10)}
                stroke={hasCounterfactual ? '#0D7A6F' : '#1B4D89'}
                strokeWidth={3}
                strokeOpacity={0.35}
                strokeLinecap="round"
              />
            )}
            {hasCounterfactual && hoverBasePt && !hoverPt.isHistorical && (
              <circle
                cx={hoverX}
                cy={yScale(hoverBasePt.p50)}
                r={3.5}
                fill="#FFFFFF"
                stroke="#1B4D89"
                strokeWidth={2}
              />
            )}
            <circle
              cx={hoverX}
              cy={yScale(hoverPt.p50)}
              r={4.5}
              fill={
                hoverPt.isHistorical
                  ? '#16181D'
                  : hasCounterfactual
                    ? '#0D7A6F'
                    : '#1B4D89'
              }
              stroke="#FFFFFF"
              strokeWidth={1.8}
            />
          </g>
        )}
      </svg>

      {/* Precision Floating Tooltip */}
      {hoverPt && hoverIdx !== null && (
        <div
          className="pointer-events-none absolute top-7 z-20 w-[238px] rounded-lg border border-[#DCD8CE] bg-[#FFFFFF]/96 p-3 shadow-[0_8px_24px_rgba(22,24,29,0.12)] backdrop-blur-sm"
          style={{
            left: hoverX > width * 0.62 ? undefined : `${Math.min(68, (hoverX / width) * 100 + 2)}%`,
            right: hoverX > width * 0.62 ? `${Math.min(68, ((width - hoverX) / width) * 100 + 2)}%` : undefined,
          }}
        >
          <div className="flex items-center justify-between border-b border-[#ECE9E1] pb-1.5">
            <span className="font-mono-sci text-[11.5px] font-semibold text-[#16181D]">
              {Math.floor(hoverPt.year)} Q{Math.round((hoverPt.year % 1) * 4) + 1}
            </span>
            <span className="rounded bg-[#F3F1EC] px-1.5 py-0.5 font-mono-sci text-[9.5px] font-medium uppercase text-[#525866]">
              {hoverPt.isHistorical ? 'Observed' : hasCounterfactual ? 'Counterfactual' : 'Forecast'}
            </span>
          </div>

          <div className="mt-2 space-y-1 font-mono-sci text-[11px]">
            <div className="flex items-baseline justify-between">
              <span className="text-[#525866]">
                {hasCounterfactual
                  ? technicalMode
                    ? 'Counterfactual p50'
                    : 'With policy'
                  : technicalMode
                    ? 'Consensus p50'
                    : 'Central estimate'}
              </span>
              <span
                className={`text-[13px] font-semibold ${
                  hasCounterfactual ? 'text-[#0D7A6F]' : 'text-[#1B4D89]'
                }`}
              >
                {meta.format(hoverPt.p50)}
              </span>
            </div>

            {!hoverPt.isHistorical && (
              <div className="flex items-baseline justify-between text-[10.5px] text-[#7B8190]">
                <span>{technicalMode ? '80% CI (p10–p90)' : 'Likely range (80%)'}</span>
                <span>
                  {meta.format(hoverPt.p10)} – {meta.format(hoverPt.p90)}
                </span>
              </div>
            )}

            {hasCounterfactual && hoverBasePt && !hoverPt.isHistorical && (
              <div className="flex items-baseline justify-between border-t border-[#F0EDE6] pt-1 text-[10.5px]">
                <span className="text-[#525866]">
                  {technicalMode ? 'Baseline p50' : 'Without policy'}
                </span>
                <span className="text-[#1B4D89]">
                  {meta.format(hoverBasePt.p50)}{' '}
                  <strong className="text-[#0D7A6F]">
                    ({hoverPt.p50 - hoverBasePt.p50 >= 0 ? '+' : ''}
                    {(hoverPt.p50 - hoverBasePt.p50).toFixed(2)})
                  </strong>
                </span>
              </div>
            )}

            {hoverCompPt && !hoverPt.isHistorical && (
              <div className="flex items-baseline justify-between text-[10.5px] text-[#8E5108]">
                <span>Ghost ({formatQuarterLabel(compare!.epistemicQuarter)})</span>
                <span>{meta.format(hoverCompPt.p50)}</span>
              </div>
            )}

            {showModels && !hoverPt.isHistorical && (
              <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-[#ECE9E1] pt-1.5 text-[10px]">
                {MODEL_ORDER.map((mId) => {
                  const m = MODELS[mId];
                  const val = active.modelRuns[mId].quantiles[observable][hoverIdx].p50;
                  return (
                    <div key={mId} className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[#525866]">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: m.color }}
                        />
                        {m.code}
                      </span>
                      <span className="font-medium text-[#16181D]">{meta.format(val)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
