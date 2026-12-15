import React, { useEffect } from 'react';
import { EpistemicRibbon } from './components/EpistemicRibbon';
import { EvidenceInspector } from './components/EvidenceInspector';
import { MethodologyModal } from './components/MethodologyModal';
import { ShareQrModal } from './components/ShareQrModal';
import { TopBar } from './components/TopBar';
import { WorkspaceTab } from './engine/types';
import { MeridianProvider, useMeridian } from './state/MeridianContext';
import { DisagreementView } from './views/DisagreementView';
import { HistoryView } from './views/HistoryView';
import { InterventionsView } from './views/InterventionsView';
import { MechanismsView } from './views/MechanismsView';
import { ObservatoryView } from './views/ObservatoryView';

const CHAPTER_ORDER: WorkspaceTab[] = [
  'observatory',
  'mechanisms',
  'disagreement',
  'interventions',
  'history',
];

const ChapterDivider: React.FC<{ num: string; label: string }> = ({ num, label }) => (
  <div className="mb-5 flex items-center gap-3">
    <span className="rounded-full border border-[#DCD8CE] bg-[#FFFFFF] px-2.5 py-0.5 font-mono-sci text-[10.5px] font-semibold tracking-wider text-[#1B4D89]">
      CHAPTER {num} / 05
    </span>
    <span className="font-mono-sci text-[11px] font-medium uppercase tracking-widest text-[#7B8190]">
      {label}
    </span>
    <div className="h-[1px] flex-1 bg-[#E2DFD7]" />
  </div>
);

const MeridianWorkspace: React.FC = () => {
  const { setActiveTab, inspectorOpen, setMethodologyOpen } = useMeridian();

  // Smooth scroll-spy: highlights whichever chapter is currently in focus in the sticky TopBar
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const offset = 150;
        let current: WorkspaceTab = 'observatory';
        for (const id of CHAPTER_ORDER) {
          const el = document.getElementById(`chapter-${id}`);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          if (top <= offset) {
            current = id;
          }
        }
        setActiveTab(current);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [setActiveTab]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#16181D]">
      <TopBar />
      <EpistemicRibbon />

      <main
        className={`mx-auto max-w-[1440px] space-y-16 px-4 py-7 transition-all duration-200 ${
          inspectorOpen ? 'lg:pr-[456px]' : ''
        }`}
      >
        {/* Chapter 01 · Overview / Bottom Line */}
        <section id="chapter-observatory" className="scroll-mt-24 md:scroll-mt-20">
          <ObservatoryView />
        </section>

        {/* Chapter 02 · How It Works */}
        <section id="chapter-mechanisms" className="scroll-mt-28 md:scroll-mt-24">
          <ChapterDivider num="02" label="How It Works" />
          <MechanismsView />
        </section>

        {/* Chapter 03 · Why Experts Disagree */}
        <section id="chapter-disagreement" className="scroll-mt-28 md:scroll-mt-24">
          <ChapterDivider num="03" label="Why Experts Disagree" />
          <DisagreementView />
        </section>

        {/* Chapter 04 · Policy Options */}
        <section id="chapter-interventions" className="scroll-mt-28 md:scroll-mt-24">
          <ChapterDivider num="04" label="Policy Options" />
          <InterventionsView />
        </section>

        {/* Chapter 05 · Track Record */}
        <section id="chapter-history" className="scroll-mt-28 md:scroll-mt-24">
          <ChapterDivider num="05" label="Track Record & Sources" />
          <HistoryView />
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DFD7] pt-5 pb-8 text-[11.5px] text-[#7B8190]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-sci font-semibold text-[#525866]">MERIDIAN v4.18</span>
            <span>·</span>
            <span>
              Interactive Scientific Prototype — All telemetry, studies, and forecasts are realistic illustrative data.
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono-sci text-[10.5px]">
            <span>[1–5] Jump Chapters · [T] Math · [E] Studies · [Q] QR</span>
            <button
              onClick={() => setMethodologyOpen(true)}
              className="text-[#1B4D89] hover:underline"
            >
              Methodology &amp; Data Notice
            </button>
          </div>
        </footer>
      </main>

      <EvidenceInspector />
      <MethodologyModal />
      <ShareQrModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MeridianProvider>
      <MeridianWorkspace />
    </MeridianProvider>
  );
};

export default App;
