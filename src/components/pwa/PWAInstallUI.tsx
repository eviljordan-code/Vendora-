import React, { useState } from 'react';
import {
  Download,
  Share,
  PlusSquare,
  X,
  Smartphone,
  ExternalLink,
  Monitor,
  MoreVertical,
  Copy,
  Check,
} from 'lucide-react';
import { usePWA } from '../../context/PWAContext';
import { useNavigation } from '../../context/NavigationContext';
import { VendoraIcon } from '../common/VendoraLogo';

export const PWAInstallBanner: React.FC = () => {
  const { currentPath } = useNavigation();
  const {
    isInstallable,
    isIOS,
    shouldShowBanner,
    isPrompting,
    triggerInstall,
    dismissPrompt,
  } = usePWA();

  const isHomepage = currentPath === '/' || currentPath === '';

  // Only show the optional banner on the homepage; never inside Admin or OAuth callback
  if (!shouldShowBanner || !isHomepage) {
    return null;
  }

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40 animate-in fade-in slide-in-from-bottom-4 duration-300"
      role="dialog"
      aria-label="Install Vendora"
    >
      <div className="bg-white border border-stone-200 rounded-2xl shadow-2xl p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <VendoraIcon sizeClass="w-11 h-11" />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-extrabold text-stone-900 tracking-tight">
                Install Vendora
              </h3>
              <button
                type="button"
                onClick={dismissPrompt}
                className="text-stone-400 hover:text-stone-700 p-0.5 rounded-lg cursor-pointer shrink-0"
                aria-label="Dismiss install banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Add Vendora to your home screen for quick access and a smooth app-like experience.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={dismissPrompt}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Not Now
          </button>

          <button
            type="button"
            disabled={isPrompting}
            onClick={triggerInstall}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 active:bg-black shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isIOS ? (
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>
              {isPrompting
                ? 'Opening...'
                : isInstallable
                ? 'Install'
                : isIOS
                ? 'Add to Home Screen'
                : 'Install'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const PWAInstallModal: React.FC = () => {
  const {
    installGuideOpen,
    isInstallable,
    isIOS,
    isIOSSafari,
    isAndroid,
    browserKind,
    isEmbedded,
    isPrompting,
    installApp,
    closeInstallGuide,
    dismissPrompt,
  } = usePWA();
  const [copiedLink, setCopiedLink] = useState(false);

  if (!installGuideOpen) return null;

  const handleCopyUrl = async () => {
    try {
      const targetUrl = typeof window !== 'undefined' ? window.location.origin : '';
      if (targetUrl && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // Clipboard blocked in current context
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-stone-200 p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-4 duration-200 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <VendoraIcon sizeClass="w-11 h-11" />
            <div>
              <h3 id="pwa-install-title" className="text-base font-extrabold text-stone-900">
                {isIOS ? 'Install Vendora on iPhone & iPad' : 'Install Vendora App'}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {isIOS
                  ? 'Add Vendora to your home screen via Safari'
                  : isAndroid
                  ? 'Add Vendora to your Android home screen'
                  : 'Install Vendora as a standalone desktop app'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeInstallGuide}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close instructions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Embedded iframe preview notice */}
        {isEmbedded && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2.5 leading-relaxed">
            <div className="flex items-start gap-2">
              <ExternalLink className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                You are currently viewing Vendora inside an embedded preview window. Browsers only allow app installation when opened directly in a normal browser tab.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href={typeof window !== 'undefined' ? window.location.origin : '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open in Browser Tab</span>
              </a>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-amber-300 text-stone-800 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-700" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* iOS Safari Flow */}
        {isIOS ? (
          <>
            <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-3">
              Apple iOS does not show a one-tap install popup. Follow these quick steps in Safari to install Vendora onto your Home Screen:
            </p>

            {!isIOSSafari && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
                <ExternalLink className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  You appear to be using a non-Safari browser on iOS. Open Vendora in <strong>Safari</strong> to enable <strong>Add to Home Screen</strong>.
                </span>
              </div>
            )}

            <ol className="space-y-3 text-xs sm:text-sm text-stone-800">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Open <strong>Vendora</strong> directly in <strong>Safari</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Tap the <strong>Share</strong> button
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  at the bottom or top toolbar of Safari.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Scroll down and tap <strong>Add to Home Screen</strong>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  4
                </span>
                <span className="pt-0.5">
                  Tap <strong>Add</strong> in the top-right corner to install Vendora.
                </span>
              </li>
            </ol>
          </>
        ) : isAndroid ? (
          /* Android fallback when beforeinstallprompt has not fired yet */
          <>
            <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-3">
              {isInstallable
                ? 'Your browser is ready to install Vendora. Tap Install Now below to launch the browser prompt.'
                : 'Your browser did not open the automatic install dialog yet. You can install Vendora directly from your browser menu:'}
            </p>

            <ol className="space-y-3 text-xs sm:text-sm text-stone-800">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Make sure Vendora is open in <strong>Chrome</strong>, <strong>Edge</strong>, or <strong>Samsung Internet</strong> (not an in-app browser).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Tap the browser menu button
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
                    <MoreVertical className="w-3.5 h-3.5" />
                  </span>
                  in the corner.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5">
                  Select <strong>Add to Home screen</strong> or <strong>Install app</strong>, then tap <strong>Install</strong> to confirm.
                </span>
              </li>
            </ol>
          </>
        ) : browserKind === 'safari' ? (
          /* Desktop Safari */
          <>
            <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-3">
              Safari does not support an automatic web install button. On macOS, you can add Vendora directly to your Dock:
            </p>

            <ol className="space-y-3 text-xs sm:text-sm text-stone-800">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Click <strong>File</strong> in the Safari menu bar at the top of your screen.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5">
                  Select <strong>Add to Dock…</strong>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5">
                  Click <strong>Add</strong> to launch Vendora in its own standalone window.
                </span>
              </li>
            </ol>
          </>
        ) : browserKind === 'firefox' ? (
          /* Desktop Firefox */
          <>
            <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-3">
              Desktop Firefox does not support installing web apps natively. To install Vendora as a standalone desktop app:
            </p>

            <ol className="space-y-3 text-xs sm:text-sm text-stone-800">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Open <strong>Vendora</strong> in <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, or <strong>Safari</strong> (macOS).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5">
                  Click the <strong>Install</strong> button in the browser address bar or inside this menu.
                </span>
              </li>
            </ol>
          </>
        ) : (
          /* Desktop Chrome / Edge / Brave / Opera fallback when beforeinstallprompt is unavailable */
          <>
            <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-3">
              {isInstallable
                ? 'Your browser is ready to install Vendora. Click Install Now below to open the browser confirmation prompt.'
                : 'If the automatic install dialog did not open, you can install Vendora directly from your desktop browser:'}
            </p>

            <ol className="space-y-3 text-xs sm:text-sm text-stone-800">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Look for the <strong>Install</strong> icon
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800">
                    <Monitor className="w-3.5 h-3.5" />
                  </span>
                  on the right side of the browser address bar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5">
                  Or click the browser menu (<strong>⋮</strong> / <strong>⋯</strong>) → <strong>Cast, save, and share</strong> (or <strong>Apps</strong>) → <strong>Install Vendora</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5">
                  Click <strong>Install</strong> to add Vendora to your desktop and apps menu.
                </span>
              </li>
            </ol>
          </>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
          <button
            type="button"
            onClick={dismissPrompt}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
          >
            Not Now
          </button>

          {isInstallable ? (
            <button
              type="button"
              disabled={isPrompting}
              onClick={installApp}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isPrompting ? 'Opening...' : 'Install Now'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={closeInstallGuide}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 cursor-pointer"
            >
              Got It
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const IOSInstallModal = PWAInstallModal;
