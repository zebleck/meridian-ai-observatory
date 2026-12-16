import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode, X } from 'lucide-react';
import { useActiveChapter, useMeridian } from '../state/MeridianContext';

const LIVE_PAGES_URL = 'https://zebleck.github.io/meridian-ai-observatory/';
const GITHUB_REPO_URL = 'https://github.com/zebleck/meridian-ai-observatory';

const TAB_LABELS: Record<string, string> = {
  observatory: 'Overview',
  mechanisms: 'How It Works',
  disagreement: 'Why Experts Disagree',
  interventions: 'Policy Options',
  history: 'Track Record',
};

export const ShareQrModal: React.FC = () => {
  const { activeTab } = useActiveChapter();
  const { shareQrOpen, setShareQrOpen } = useMeridian();
  const [target, setTarget] = useState<'app' | 'repo'>('app');
  const [includeTab, setIncludeTab] = useState<boolean>(false);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Detect if running on a live hosted URL vs localhost
  const { baseAppUrl, isLocalhost } = useMemo(() => {
    if (typeof window === 'undefined') {
      return { baseAppUrl: LIVE_PAGES_URL, isLocalhost: false };
    }
    const host = window.location.hostname;
    const local =
      host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '';
    if (local) {
      return { baseAppUrl: LIVE_PAGES_URL, isLocalhost: true };
    }
    const cleanPath = window.location.pathname.endsWith('/')
      ? window.location.pathname
      : `${window.location.pathname}/`;
    return {
      baseAppUrl: `${window.location.origin}${cleanPath}`,
      isLocalhost: false,
    };
  }, []);

  const shareUrl = useMemo(() => {
    if (target === 'repo') return GITHUB_REPO_URL;
    if (includeTab && activeTab !== 'observatory') {
      return `${baseAppUrl}?tab=${activeTab}`;
    }
    return baseAppUrl;
  }, [target, includeTab, activeTab, baseAppUrl]);

  useEffect(() => {
    if (!shareQrOpen) return;
    let cancelled = false;
    QRCode.toString(shareUrl, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: {
        dark: '#16181D',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setQrSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [shareQrOpen, shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard environments
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  if (!shareQrOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16181D]/45 p-4 backdrop-blur-[2px]"
      onClick={() => setShareQrOpen(false)}
    >
      <div
        className="w-full max-w-[400px] overflow-hidden rounded-xl border border-[#DCD8CE] bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2DFD7] bg-[#FFFFFF] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-1.5 font-mono-sci text-[10px] font-semibold uppercase tracking-wider text-[#1B4D89]">
              <QrCode className="h-3.5 w-3.5" />
              <span>In-Person Share</span>
            </div>
            <h2 className="mt-0.5 font-serif-editorial text-[19px] font-semibold text-[#16181D]">
              Scan to Open MERIDIAN
            </h2>
          </div>
          <button
            onClick={() => setShareQrOpen(false)}
            className="rounded-md p-1 text-[#7B8190] hover:bg-[#F3F1EC] hover:text-[#16181D]"
            title="Close (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center px-5 py-5">
          {/* Destination Toggle */}
          <div className="grid w-full grid-cols-2 rounded-lg border border-[#E2DFD7] bg-[#F3F1EC] p-0.5 text-[12px] font-medium">
            <button
              onClick={() => setTarget('app')}
              className={`rounded-md py-1.5 transition-all ${
                target === 'app'
                  ? 'bg-[#FFFFFF] text-[#16181D] shadow-xs'
                  : 'text-[#525866] hover:text-[#16181D]'
              }`}
            >
              Live Web App
            </button>
            <button
              onClick={() => setTarget('repo')}
              className={`rounded-md py-1.5 transition-all ${
                target === 'repo'
                  ? 'bg-[#FFFFFF] text-[#16181D] shadow-xs'
                  : 'text-[#525866] hover:text-[#16181D]'
              }`}
            >
              GitHub Repository
            </button>
          </div>

          {/* Crisp High-Contrast QR Plate */}
          <div className="mt-4 rounded-xl border border-[#DCD8CE] bg-[#FFFFFF] p-3.5 shadow-[0_2px_10px_rgba(22,24,29,0.06)]">
            <div
              className="h-[228px] w-[228px] [&>svg]:h-full [&>svg]:w-full"
              aria-label={`QR code for ${shareUrl}`}
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          </div>

          {/* Optional Direct-to-Current-Tab Toggle */}
          {target === 'app' && activeTab !== 'observatory' && (
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11.5px] text-[#525866]">
              <input
                type="checkbox"
                checked={includeTab}
                onChange={(e) => setIncludeTab(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#CCC7BA] accent-[#1B4D89]"
              />
              <span>
                Open directly on <strong className="text-[#16181D]">{TAB_LABELS[activeTab]}</strong>
              </span>
            </label>
          )}

          {/* URL Bar + Copy + Open */}
          <div className="mt-4 flex w-full items-center gap-1.5 rounded-lg border border-[#DCD8CE] bg-[#FFFFFF] p-1.5">
            <div className="min-w-0 flex-1 truncate px-2 font-mono-sci text-[11px] text-[#353A44]">
              {shareUrl}
            </div>
            <button
              onClick={handleCopy}
              className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                copied
                  ? 'bg-[#0D7A6F] text-white'
                  : 'bg-[#16181D] text-white hover:bg-[#2B303A]'
              }`}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center justify-center rounded-md border border-[#DCD8CE] bg-[#FAF9F6] p-1.5 text-[#525866] hover:border-[#1B4D89] hover:text-[#1B4D89]"
              title="Open URL in new tab"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <p className="mt-3 text-center font-mono-sci text-[10px] text-[#7B8190]">
            {isLocalhost && target === 'app'
              ? 'Local preview detected — QR points to live GitHub Pages URL for mobile scanning.'
              : 'Shortcut: press [Q] anytime to display this QR code.'}
          </p>
        </div>
      </div>
    </div>
  );
};
