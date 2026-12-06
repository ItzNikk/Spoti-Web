import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  alwaysShowGuideOption?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  alwaysShowGuideOption = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && !alwaysShowGuideOption) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const shouldRender = isInstallable || isIOS || alwaysShowGuideOption;
  if (!shouldRender) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[40px] px-3.5 py-2 text-xs rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10'
            : 'min-h-[44px] px-4 py-2.5 text-sm rounded-xl text-white hover:opacity-90'
        }`}
        style={!compact ? { backgroundColor: 'var(--orpheon-accent)' } : undefined}
      >
        {isInstallable ? (
          <>
            <Download className="w-4 h-4 shrink-0" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{compact ? 'iPhone App' : 'Add to iPhone Home Screen'}</span>
          </>
        )}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#16161B] border border-white/12 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">Install Orpheon on iPhone</h3>
                <p className="mt-1 text-sm text-white/60">
                  Run Orpheon full-screen like a native iOS app with lock-screen playback and offline local files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/8 text-white/70 hover:text-white"
                aria-label="Close guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-4 text-sm text-white/85">
              <li className="flex items-start gap-3">
                <span className="font-mono-num text-xs text-white/50 pt-0.5">01.</span>
                <div>
                  Open your deployed GitHub Pages link in <strong>Safari</strong> on iPhone.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-num text-xs text-white/50 pt-0.5">02.</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span>Tap the</span>
                  <Share className="w-4 h-4 inline text-sky-400" />
                  <strong>Share</strong>
                  <span>button in Safari&apos;s bottom toolbar.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-num text-xs text-white/50 pt-0.5">03.</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span>Scroll down and tap</span>
                  <PlusSquare className="w-4 h-4 inline text-white" />
                  <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </div>
              </li>
            </ol>

            <div className="mt-5 pt-4 border-t border-white/10 text-xs text-white/55">
              GitHub Pages workflow is included at <code className="text-white/80">.github/workflows/pages.yml</code>. Enable Pages under Repository Settings &rarr; Pages &rarr; GitHub Actions.
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl font-semibold text-sm text-white cursor-pointer"
              style={{ backgroundColor: 'var(--orpheon-accent)' }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
