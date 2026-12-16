import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Eye,
  EyeOff,
  Filter,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CAUSAL_NODES, EVIDENCE_ITEMS } from '../engine/data';
import { computeEvidenceKnockoutDelta, runFastSummary } from '../engine/simulation';
import { useMeridian } from '../state/MeridianContext';

export const EvidenceInspector: React.FC = () => {
  const {
    inspectorOpen,
    setInspectorOpen,
    inspectorFilterNode,
    setInspectorFilterNode,
    focusedEvidenceId,
    setFocusedEvidenceId,
    epistemicQuarter,
    setEpistemicQuarter,
    evidenceWeights,
    setEvidenceWeight,
    toggleEvidenceKnockout,
    resetEvidenceWeights,
    interventions,
    mechanisms,
    customModelWeights,
    activeResult,
    reweightedCount,
    jumpToSection,
    setSelectedNodeId,
    technicalMode,
  } = useMeridian();

  const [query, setQuery] = useState('');
  const [cruxOnly, setCruxOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const deferredEvidenceWeights = useDeferredValue(evidenceWeights);
  const deferredInterventions = useDeferredValue(interventions);
  const deferredMechanisms = useDeferredValue(mechanisms);
  const deferredCustomWeights = useDeferredValue(customModelWeights);

  const deferredConfig = useMemo(
    () => ({
      epistemicQuarter,
      evidenceWeights: deferredEvidenceWeights,
      interventions: deferredInterventions,
      mechanisms: deferredMechanisms,
      customModelWeights: deferredCustomWeights,
    }),
    [
      epistemicQuarter,
      deferredEvidenceWeights,
      deferredInterventions,
      deferredMechanisms,
      deferredCustomWeights,
    ]
  );

  const visibleEvidence = useMemo(() => {
    return EVIDENCE_ITEMS.filter((ev) => {
      if (ev.quarter > epistemicQuarter + 1e-6) return false;
      if (inspectorFilterNode && !ev.nodes.includes(inspectorFilterNode)) return false;
      if (cruxOnly && !ev.isCrux) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          ev.title.toLowerCase().includes(q) ||
          ev.code.toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q) ||
          ev.keyFinding.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => b.quarter - a.quarter);
  }, [epistemicQuarter, inspectorFilterNode, cruxOnly, query]);

  const futureHiddenCount = useMemo(
    () => EVIDENCE_ITEMS.filter((ev) => ev.quarter > epistemicQuarter + 1e-6).length,
    [epistemicQuarter]
  );

  const knockoutDeltas = useMemo(() => {
    if (!inspectorOpen) return {};
    // Compute baseline summary ONCE and reuse across all 18 studies (~6ms total vs ~2,170ms before!)
    const curSummary = runFastSummary(deferredConfig, false);
    const map: Record<string, ReturnType<typeof computeEvidenceKnockoutDelta>> = {};
    for (const ev of visibleEvidence) {
      map[ev.id] = computeEvidenceKnockoutDelta(ev.id, deferredConfig, curSummary);
    }
    return map;
  }, [inspectorOpen, visibleEvidence, deferredConfig]);

  if (!inspectorOpen) return null;

  const filterNodeDef = inspectorFilterNode
    ? CAUSAL_NODES.find((n) => n.id === inspectorFilterNode)
    : null;

  return (
    <>
      {/* Mobile-only soft backdrop for tapping outside to dismiss */}
      <div
        className="fixed inset-0 top-[97px] z-30 bg-[#16181D]/20 md:hidden"
        onClick={() => setInspectorOpen(false)}
      />
      <aside
        aria-label="Evidence Lineage and Knockout Inspector"
        className="fixed bottom-0 right-0 top-[97px] z-40 flex w-full max-w-[430px] flex-col border-l border-[#D5D0C5] bg-[#FAF9F6] shadow-[-12px_0_36px_rgba(22,24,29,0.14)] md:top-14"
      >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#E2DFD7] bg-[#FFFFFF] px-4 py-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif-editorial text-[17px] font-semibold text-[#16181D]">
              {technicalMode ? 'Evidence Lineage & Knockout' : 'Underlying Studies & Evidence'}
            </h2>
            <span className="rounded bg-[#F3F1EC] px-1.5 py-0.5 font-mono-sci text-[10px] font-semibold text-[#525866]">
              {visibleEvidence.length} studies
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[#525866]">
            Skeptical of a study? Switch it off or lower its weight to see if the overall forecast still holds up without it.
          </p>
        </div>
        <button
          onClick={() => setInspectorOpen(false)}
          className="rounded-md p-1 text-[#7B8190] hover:bg-[#F3F1EC] hover:text-[#16181D]"
          title="Close inspector (E)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Filters & Controls */}
      <div className="space-y-2 border-b border-[#E2DFD7] bg-[#F5F3EE] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B8190]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search studies, benchmarks, EV-14..."
              className="w-full rounded-md border border-[#DCD8CE] bg-[#FFFFFF] py-1.5 pl-8 pr-3 text-[12px] text-[#16181D] placeholder:text-[#7B8190] focus:border-[#1B4D89] focus:outline-none"
            />
          </div>
          <button
            onClick={() => setCruxOnly((v) => !v)}
            className={`flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
              cruxOnly
                ? 'border-[#B86B11] bg-[#B86B11]/12 text-[#8E5108]'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:text-[#16181D]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>Cruxes</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterNodeDef ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#1B4D89]/30 bg-[#1B4D89]/10 px-2 py-0.5 font-medium text-[#1B4D89]">
                <Filter className="h-3 w-3" />
                <span>{filterNodeDef.shortLabel}</span>
                <button
                  onClick={() => setInspectorFilterNode(null)}
                  className="ml-0.5 hover:text-[#16181D]"
                  title="Clear node filter"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : (
              <span className="text-[#7B8190]">Showing all causal nodes</span>
            )}
          </div>

          {reweightedCount > 0 && (
            <button
              onClick={resetEvidenceWeights}
              className="inline-flex items-center gap-1 font-mono-sci text-[10.5px] font-medium text-[#8E5108] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset {reweightedCount} modified
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Evidence Cards */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {futureHiddenCount > 0 && (
          <div className="flex items-center justify-between rounded-md border border-[#B86B11]/30 bg-[#FDF7EC] px-3 py-2 text-[11.5px] text-[#8E5108]">
            <span>
              <strong>{futureHiddenCount}</strong> later studies hidden at current epistemic date.
            </span>
            <button
              onClick={() => setEpistemicQuarter(2026.95)}
              className="font-mono-sci text-[10.5px] font-semibold underline"
            >
              Jump Live
            </button>
          </div>
        )}

        {visibleEvidence.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D5D0C5] p-6 text-center text-[12.5px] text-[#7B8190]">
            No evidence records match this filter at the selected epistemic date.
          </div>
        ) : (
          visibleEvidence.map((ev) => {
            const weight = evidenceWeights[ev.id] ?? 1.0;
            const isKnockedOut = weight < 0.05;
            const isFocused = focusedEvidenceId === ev.id;
            const isExpanded = expandedId === ev.id || isFocused;
            const delta = knockoutDeltas[ev.id];

            return (
              <div
                key={ev.id}
                className={`rounded-lg border transition-all ${
                  isKnockedOut
                    ? 'border-[#C23B2B]/35 bg-[#FDF5F4]/80 opacity-85'
                    : isFocused
                      ? 'border-[#1B4D89] bg-[#FFFFFF] ring-2 ring-[#1B4D89]/15'
                      : 'border-[#E2DFD7] bg-[#FFFFFF] hover:border-[#CCC7BA]'
                }`}
              >
                <div className="p-3">
                  {/* Top metadata row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#16181D] px-1.5 py-0.5 font-mono-sci text-[10px] font-semibold text-white">
                        {ev.code}
                      </span>
                      <span className="font-mono-sci text-[10.5px] text-[#7B8190]">
                        {ev.dateLabel}
                      </span>
                      <span className="rounded border border-[#E2DFD7] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-sci text-[9.5px] font-medium text-[#525866]">
                        Tier {ev.tier}
                      </span>
                      {ev.isCrux && (
                        <span className="rounded bg-[#B86B11]/12 px-1.5 py-0.5 font-mono-sci text-[9.5px] font-semibold text-[#8E5108]">
                          CRUX
                        </span>
                      )}
                    </div>

                    {/* Knockout toggle button */}
                    <button
                      onClick={() => toggleEvidenceKnockout(ev.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-sci text-[10.5px] font-semibold transition-colors ${
                        isKnockedOut
                          ? 'border-[#C23B2B]/40 bg-[#C23B2B] text-white hover:bg-[#A43123]'
                          : 'border-[#DCD8CE] bg-[#FAF9F6] text-[#525866] hover:border-[#C23B2B]/50 hover:text-[#C23B2B]'
                      }`}
                      title={
                        isKnockedOut
                          ? 'Restore this study to the Bayesian model'
                          : 'Knock out (exclude) this study to test sensitivity'
                      }
                    >
                      {isKnockedOut ? (
                        <>
                          <EyeOff className="h-3 w-3" />
                          <span>EXCLUDED</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" />
                          <span>{technicalMode ? 'Knock Out' : 'Exclude'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Title & source */}
                  <button
                    onClick={() => {
                      setExpandedId(isExpanded ? null : ev.id);
                      if (isFocused) setFocusedEvidenceId(null);
                    }}
                    className="mt-1.5 block w-full text-left"
                  >
                    <h3
                      className={`text-[13px] font-semibold leading-snug ${
                        isKnockedOut ? 'line-through text-[#7B8190]' : 'text-[#16181D]'
                      }`}
                    >
                      {ev.title}
                    </h3>
                    <div className="mt-0.5 text-[11px] text-[#7B8190]">{ev.source}</div>
                  </button>

                  {/* Direction + Leave-one-out sensitivity strip */}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F5F3EE] px-2.5 py-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#16181D]">
                      {ev.direction === 'up' ? (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#C23B2B]" />
                      ) : ev.direction === 'down' ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-[#2E7D5B]" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#B86B11]" />
                      )}
                      <span>{ev.directionSummary}</span>
                    </span>
                  </div>

                  {delta && Math.abs(delta.deltaProb2030pp) >= 0.3 && (
                    <div className="mt-1.5 flex items-center justify-between font-mono-sci text-[10.5px]">
                      <span className="text-[#7B8190]">
                        {isKnockedOut
                          ? 'Effect of excluding this study:'
                          : technicalMode
                            ? 'If knocked out → P(RSI≤2030):'
                            : 'If excluded → 2030 odds shift:'}
                      </span>
                      <span
                        className={`font-semibold ${
                          delta.deltaProb2030pp > 0 ? 'text-[#C23B2B]' : 'text-[#2E7D5B]'
                        }`}
                      >
                        {delta.deltaProb2030pp > 0 ? '+' : ''}
                        {delta.deltaProb2030pp.toFixed(1)} {technicalMode ? 'pp' : 'pts'}
                        {technicalMode && (
                          <span className="ml-1.5 font-normal text-[#7B8190]">
                            (M1 {delta.deltaM1Weightpp > 0 ? '+' : ''}
                            {delta.deltaM1Weightpp.toFixed(1)}pp)
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Credibility Weight Slider */}
                  <div className="mt-2 flex items-center gap-2.5">
                    <span className="w-24 text-[10.5px] font-medium text-[#7B8190]">
                      {technicalMode ? 'Epistemic wt:' : 'Trust weight:'}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      step={10}
                      value={Math.round(weight * 100)}
                      onChange={(e) => setEvidenceWeight(ev.id, Number(e.target.value) / 100)}
                      className="sci-slider sci-slider-amber flex-1"
                    />
                    <span
                      className={`w-10 text-right font-mono-sci text-[11px] font-semibold ${
                        Math.abs(weight - 1) > 0.05 ? 'text-[#B86B11]' : 'text-[#525866]'
                      }`}
                    >
                      {Math.round(weight * 100)}%
                    </span>
                  </div>

                  {/* Expanded Scientific Details */}
                  {isExpanded && (
                    <div className="mt-2.5 space-y-2 border-t border-[#ECE9E1] pt-2.5 text-[11.5px] leading-relaxed">
                      <p className="text-[#16181D]">
                        <span className="font-semibold text-[#1B4D89]">Key Finding: </span>
                        {ev.keyFinding}
                      </p>
                      <p className="text-[#525866]">
                        <span className="font-semibold text-[#8E5108]">Caveat / Critique: </span>
                        {ev.caveat}
                      </p>

                      {/* Linked nodes + Rewind button */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1">
                          {ev.nodes.map((nid) => {
                            const nd = CAUSAL_NODES.find((n) => n.id === nid);
                            return (
                              <button
                                key={nid}
                                onClick={() => {
                                  setSelectedNodeId(nid);
                                  jumpToSection('mechanisms');
                                }}
                                className="rounded border border-[#DCD8CE] bg-[#FAF9F6] px-1.5 py-0.5 font-mono-sci text-[10px] text-[#525866] hover:border-[#1B4D89] hover:text-[#1B4D89]"
                                title="Inspect this variable in the Causal Mechanisms view"
                              >
                                {nd?.shortLabel ?? nid} →
                              </button>
                            );
                          })}
                        </div>
                        <button
                          onClick={() => setEpistemicQuarter(ev.quarter)}
                          className="inline-flex items-center gap-1 font-mono-sci text-[10.5px] font-medium text-[#1B4D89] hover:underline"
                        >
                          <Clock className="h-3 w-3" />
                          <span>Rewind to {ev.dateLabel}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
    </>
  );
};
