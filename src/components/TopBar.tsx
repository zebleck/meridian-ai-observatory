import React from 'react';
import {
  Activity,
  BookOpen,
  Clock,
  FlaskConical,
  GitBranch,
  History,
  Info,
  QrCode,
  Scale,
  Sigma,
} from 'lucide-react';
import { formatQuarterLabel } from '../engine/simulation';
import { WorkspaceTab } from '../engine/types';
import { useActiveChapter, useMeridian } from '../state/MeridianContext';

const TABS: Array<{
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'observatory', label: 'Overview', shortLabel: 'Overview', icon: Activity },
  { id: 'mechanisms', label: 'How It Works', shortLabel: 'How', icon: GitBranch },
  { id: 'disagreement', label: 'Why Experts Disagree', shortLabel: 'Debate', icon: Scale },
  { id: 'interventions', label: 'Policy Options', shortLabel: 'Policy', icon: FlaskConical },
  { id: 'history', label: 'Track Record', shortLabel: 'History', icon: History },
];

export const TopBar: React.FC = () => {
  const { activeTab, jumpToSection } = useActiveChapter();
  const {
    inspectorOpen,
    setInspectorOpen,
    setMethodologyOpen,
    shareQrOpen,
    setShareQrOpen,
    timeMachineOpen,
    setTimeMachineOpen,
    technicalMode,
    setTechnicalMode,
    epistemicQuarter,
    activeInterventionCount,
    reweightedCount,
    activeResult,
    hasActiveInterventions,
  } = useMeridian();

  const isRewound = epistemicQuarter < 2026.94;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2DFD7] bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4">
        {/* Left: Calm Brand Identity */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => jumpToSection('observatory')}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
            title="Scroll to top — MERIDIAN"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#16181D]/15 bg-[#FFFFFF] shadow-[0_1px_2px_rgba(22,24,29,0.06)] transition-colors group-hover:border-[#1B4D89]/40">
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
              <span className="font-mono-sci text-[13.5px] font-semibold tracking-[0.14em] text-[#16181D]">
                MERIDIAN
              </span>
              <div className="hidden text-[10.5px] text-[#7B8190] xl:block">
                Living Model of AI Progress
              </div>
            </div>
          </button>

          <button
            onClick={() => setMethodologyOpen(true)}
            className="hidden items-center gap-1 rounded-full border border-[#B86B11]/30 bg-[#B86B11]/[0.07] px-2 py-0.5 font-mono-sci text-[10px] font-medium text-[#8E5108] transition-colors hover:bg-[#B86B11]/15 2xl:inline-flex"
            title="About this prototype and its illustrative scientific dataset"
          >
            <Info className="h-3 w-3" />
            <span>Illustrative Data</span>
          </button>
        </div>

        {/* Center: Scroll-Spy Chapter Jump Navigation (desktop) */}
        <nav
          aria-label="Chapters"
          className="hidden items-center rounded-lg border border-[#E2DFD7] bg-[#F3F1EC] p-0.5 md:flex"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => jumpToSection(tab.id)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-all lg:px-3 lg:text-[12.5px] ${
                  active
                    ? 'bg-[#FFFFFF] text-[#16181D] shadow-[0_1px_2px_rgba(22,24,29,0.08)]'
                    : 'text-[#525866] hover:text-[#16181D]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#1B4D89]' : 'text-[#7B8190]'}`} />
                <span className="whitespace-nowrap">{tab.label}</span>
                {tab.id === 'interventions' && activeInterventionCount > 0 && (
                  <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D7A6F] px-1 font-mono-sci text-[9.5px] font-semibold text-white">
                    {activeInterventionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Utility Controls (Technical Notation Toggle, Time, QR, Evidence) */}
        <div className="flex items-center gap-1.5">
          {/* Plain Language vs Technical Notation Toggle */}
          <button
            onClick={() => setTechnicalMode(!technicalMode)}
            className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11.5px] font-medium transition-all ${
              technicalMode
                ? 'border-[#1B4D89] bg-[#1B4D89]/12 text-[#1B4D89]'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:border-[#1B4D89]/50 hover:text-[#16181D]'
            }`}
            title={
              technicalMode
                ? 'Technical notation ON — click to return to Plain Language (shortcut: T)'
                : 'Switch on formal scientific notation & equations (shortcut: T)'
            }
          >
            <Sigma className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{technicalMode ? 'Technical' : 'Math'}</span>
          </button>

          <button
            onClick={() => setTimeMachineOpen(!timeMachineOpen)}
            className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11.5px] font-medium transition-all ${
              isRewound
                ? 'border-[#B86B11]/50 bg-[#FDF7EC] text-[#8E5108]'
                : timeMachineOpen
                  ? 'border-[#1B4D89] bg-[#1B4D89]/10 text-[#1B4D89]'
                  : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#525866] hover:border-[#1B4D89]/50 hover:text-[#16181D]'
            }`}
            title="Rewind or replay how understanding evolved (2023–2026)"
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="hidden font-mono-sci text-[11px] xl:inline">
              {isRewound ? formatQuarterLabel(epistemicQuarter) : 'Dec 2026'}
            </span>
          </button>

          <button
            onClick={() => setShareQrOpen(!shareQrOpen)}
            className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11.5px] font-medium transition-all ${
              shareQrOpen
                ? 'border-[#16181D] bg-[#16181D] text-white shadow-sm'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/50 hover:text-[#1B4D89]'
            }`}
            title="Show scannable QR code to share in person (shortcut: Q)"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">QR</span>
          </button>

          <button
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className={`relative flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
              inspectorOpen
                ? 'border-[#1B4D89] bg-[#1B4D89] text-white shadow-sm'
                : 'border-[#DCD8CE] bg-[#FFFFFF] text-[#16181D] hover:border-[#1B4D89]/50 hover:text-[#1B4D89]'
            }`}
            title="Inspect the 18 underlying studies & test removing any of them (shortcut: E)"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Studies</span>
            {reweightedCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B86B11] px-1 font-mono-sci text-[9.5px] font-semibold text-white">
                {reweightedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Navigation Bar */}
      <nav
        aria-label="Mobile chapters"
        className="grid grid-cols-5 gap-1 border-t border-[#ECE9E1] bg-[#F5F3EE] px-2 py-1.5 md:hidden"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => jumpToSection(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[10.5px] font-medium transition-colors ${
                active ? 'bg-[#FFFFFF] text-[#16181D] shadow-xs' : 'text-[#525866]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#1B4D89]' : 'text-[#7B8190]'}`} />
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Whisper-Quiet Live Model Ticker (only when user scrolled past Chapter 1) */}
      {activeTab !== 'observatory' && (
        <div className="hidden border-t border-[#ECE9E1] bg-[#FAF9F6]/90 px-4 py-1 md:block">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between text-[11px]">
            <span className="font-mono-sci text-[10px] uppercase tracking-wider text-[#7B8190]">
              Live Model Status · Updates as you explore
            </span>
            <div className="flex items-center gap-5 font-mono-sci">
              <span>
                <span className="text-[#7B8190]">Today: </span>
                <strong className="text-[#1B4D89]">{activeResult.currentREff.p50.toFixed(2)}</strong>
                <span className="text-[#7B8190]"> / 1.00</span>
              </span>
              <span>
                <span className="text-[#7B8190]">2030 Snowball Odds: </span>
                <strong className={hasActiveInterventions ? 'text-[#0D7A6F]' : 'text-[#16181D]'}>
                  {(activeResult.probRsiBy2030.p50 * 100).toFixed(0)}%
                </strong>
              </span>
              <span>
                <span className="text-[#7B8190]">2029 Safety: </span>
                <strong
                  className={
                    activeResult.controlMargin2029 < -0.15
                      ? 'text-[#C23B2B]'
                      : activeResult.controlMargin2029 >= 0.05
                        ? 'text-[#0D7A6F]'
                        : 'text-[#B86B11]'
                  }
                >
                  {activeResult.controlMargin2029 < -0.15
                    ? 'Falling Behind'
                    : activeResult.controlMargin2029 >= 0.05
                      ? 'Keeping Pace'
                      : 'Barely Even'}
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
