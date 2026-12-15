import React from 'react';
import {
  Activity,
  BookOpen,
  FlaskConical,
  GitBranch,
  History,
  Info,
  QrCode,
  RotateCcw,
  Scale,
  SlidersHorizontal,
} from 'lucide-react';
import { useMeridian } from '../state/MeridianContext';
import { WorkspaceTab } from '../engine/types';

const TABS: Array<{
  id: WorkspaceTab;
  keyHint: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'observatory', keyHint: '1', label: 'Observatory', icon: Activity },
  { id: 'mechanisms', keyHint: '2', label: 'Mechanisms', icon: GitBranch },
  { id: 'disagreement', keyHint: '3', label: 'Disagreement', icon: Scale },
  { id: 'interventions', keyHint: '4', label: 'Interventions', icon: FlaskConical },
  { id: 'history', keyHint: '5', label: 'Epistemic History', icon: History },
];

export const TopBar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    inspectorOpen,
    setInspectorOpen,
    setMethodologyOpen,
    shareQrOpen,
    setShareQrOpen,
    activeInterventionCount,
    resetInterventions,
    reweightedCount,
    knockedOutCount,
    resetEvidenceWeights,
    hasMechanismPerturbations,
    resetMechanisms,
    customModelWeights,
    setCustomModelWeights,
  } = useMeridian();

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1640px] items-center justify-between gap-3 px-4">
        {/* Left: Brand & Illustrative Data Colophon */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('observatory')}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
            title="MERIDIAN — Living Scientific Model of AI Development & Consequence"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#16181D]/15 bg-[#FFFFFF] shadow-[0_1px_2px_rgba(22,24,29,0.06)] transition-colors group-hover:border-[#1B4D89]/40">
              <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none">
                <circle cx="14" cy="14" r="10.5" stroke="#16181D" strokeWidth="1.25" strokeOpacity="0.25" />
                <ellipse cx="14" cy="14" rx="5.2" ry="10.5" stroke="#1B4D89" strokeWidth="1.4" />
                <line x1="3.5" y1="14" x2="24.5" y2="14" stroke="#16181D" strokeWidth="1.1" strokeOpacity="0.35" />
                <path
                  d="M6.5 19.2 C 10.5 17.5, 14 13.5, 20.8 7.6"
                  stroke="#C23B2B"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <circle cx="20.8" cy="7.6" r="2.1" fill="#C23B2B" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-mono-sci text-[13px] font-semibold tracking-[0.14em] text-[#16181D]">
                  MERIDIAN
                </span>
                <span className="hidden text-[11px] font-medium text-[#7B8190] xl:inline">
                  Living AI Dynamics Model · v4.18
                </span>
              </div>
              <div className="hidden text-[10px] text-[#7B8190] sm:block">
                Recursive Self-Improvement &amp; Consequence Observatory
              </div>
            </div>
          </button>

          <button
            onClick={() => setMethodologyOpen(true)}
            className="hidden items-center gap-1.5 rounded-full border border-[#B86B11]/35 bg-[#B86B11]/[0.07] px-2.5 py-0.5 text-[10.5px] font-medium text-[#8E5108] transition-colors hover:bg-[#B86B11]/15 lg:inline-flex"
            title="Inspect model methodology and illustrative dataset documentation"
          >
            <Info className="h-3 w-3" />
            <span className="font-mono-sci uppercase tracking-wider">Illustrative Data</span>
          </button>
        </div>

        {/* Center: Primary 5-Mode Navigation */}
        <nav
          aria-label="Analytical workbenches"
          className="flex items-center rounded-lg border border-[#E2DFD7] bg-[#F3F1EC] p-0.5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-all md:px-3 ${
                  active
                    ? 'bg-[#FFFFFF] text-[#16181D] shadow-[0_1px_2px_rgba(22,24,29,0.08)]'
                    : 'text-[#525866] hover:text-[#16181D]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? 'text-[#1B4D89]' : 'text-[#7B8190]'
                  }`}
                />
                <span className="hidden sm:inline">{tab.label}</span>
                <span
                  className={`hidden font-mono-sci text-[9.5px] lg:inline ${
                    active ? 'text-[#1B4D89]/70' : 'text-[#7B8190]/60'
                  }`}
                >
                  {tab.keyHint}
                </span>
                {tab.id === 'interventions' && activeInterventionCount > 0 && (
                  <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D7A6F] px-1 font-mono-sci text-[9.5px] font-semibold text-white">
                    {activeInterventionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Active Perturbation Chips + Evidence Inspector Toggle */}
        <div className="flex items-center gap-2">
          {activeInterventionCount > 0 && (
            <button
              onClick={resetInterventions}
              className="hidden items-center gap-1 rounded-md border border-[#0D7A6F]/30 bg-[#0D7A6F]/10 px-2 py-1 font-mono-sci text-[10.5px] font-medium text-[#0D7A6F] transition-colors hover:bg-[#0D7A6F]/15 xl:inline-flex"
              title="Reset all active policy interventions"
            >
              <span>{activeInterventionCount} Counterfactual</span>
              <RotateCcw className="h-3 w-3" />
            </button>
          )}

          {reweightedCount > 0 && (
            <button
              onClick={resetEvidenceWeights}
              className="hidden items-center gap-1 rounded-md border border-[#B86B11]/35 bg-[#B86B11]/10 px-2 py-1 font-mono-sci text-[10.5px] font-medium text-[#8E5108] transition-colors hover:bg-[#B86B11]/15 xl:inline-flex"
              title="Restore all evidence weights to 100%"
            >
              <span>
                {knockedOutCount > 0
                  ? `${knockedOutCount} KO`
                  : `${reweightedCount} Reweighted`}
              </span>
              <RotateCcw className="h-3 w-3" />
            </button>
          )}

          {(hasMechanismPerturbations || customModelWeights !== null) && (
            <button
              onClick={() => {
                resetMechanisms();
                setCustomModelWeights(null);
              }}
              className="hidden items-center gap-1 rounded-md border border-[#1B4D89]/30 bg-[#1B4D89]/10 px-2 py-1 font-mono-sci text-[10.5px] font-medium text-[#1B4D89] transition-colors hover:bg-[#1B4D89]/15 xl:inline-flex"
              title="Reset custom mechanism or model-weight overrides"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Custom Params</span>
              <RotateCcw className="h-3 w-3" />
            </button>
          )}

          <button
            onClick={() => setShareQrOpen(!shareQrOpen)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-all ${
              shareQrOpen
                ? 'border-[#16181D] bg-[#16181D] text-white shadow-sm'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/50 hover:text-[#1B4D89]'
            }`}
            title="Show scannable QR code to share in person (shortcut: Q)"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span className="hidden md:inline">QR</span>
          </button>

          <button
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-all ${
              inspectorOpen
                ? 'border-[#1B4D89] bg-[#1B4D89] text-white shadow-sm'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/50 hover:text-[#1B4D89]'
            }`}
            title="Open live Evidence Lineage & Knockout Inspector (shortcut: E)"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Evidence</span>
            <span
              className={`rounded px-1 font-mono-sci text-[10px] ${
                inspectorOpen
                  ? 'bg-white/20 text-white'
                  : 'bg-[#F3F1EC] text-[#525866]'
              }`}
            >
              E
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
