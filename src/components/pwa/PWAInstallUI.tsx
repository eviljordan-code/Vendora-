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
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { usePWA } from '../../context/PWAContext';
import { useNavigation } from '../../context/NavigationContext';
import { VendoraIcon } from '../common/VendoraLogo';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components/ui/dialog';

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

  return (
    <AnimatePresence>
      {shouldShowBanner && isHomepage && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40"
          role="region"
          aria-label="Install Vendora"
        >
          <Card className="p-4 sm:p-5 shadow-xl border-[#E5E4DF]">
            <div className="flex items-start gap-3.5">
              <VendoraIcon sizeClass="w-11 h-11" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#141519] tracking-tight">
                    Install Vendora
                  </h3>
                  <button
                    type="button"
                    onClick={dismissPrompt}
                    className="text-[#8E929E] hover:text-[#141519] p-1 rounded-lg"
                    aria-label="Dismiss install banner"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#575B66] mt-1 leading-relaxed">
                  Add Vendora to your home screen for fast access and a standalone app experience.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={dismissPrompt}>
                Not Now
              </Button>
              <Button
                type="button"
                variant="emerald"
                size="sm"
                disabled={isPrompting}
                onClick={triggerInstall}
              >
                {isIOS ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>
                  {isPrompting
                    ? 'Opening...'
                    : isInstallable
                    ? 'Install'
                    : isIOS
                    ? 'Add to Home Screen'
                    : 'Install'}
                </span>
              </Button>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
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

  const handleCopyUrl = async () => {
    try {
      const targetUrl = typeof window !== 'undefined' ? window.location.origin : '';
      if (targetUrl && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl);
        setCopiedLink(true);
        toast.success('Marketplace link copied');
        window.setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // Clipboard blocked in current context
    }
  };

  return (
    <Dialog open={installGuideOpen} onOpenChange={(open) => !open && closeInstallGuide()}>
      <DialogContent className="max-w-md p-6">
        <DialogHeader className="pr-8">
          <div className="flex items-center gap-3">
            <VendoraIcon sizeClass="w-11 h-11" />
            <div>
              <DialogTitle>
                {isIOS ? 'Install Vendora on iPhone & iPad' : 'Install Vendora App'}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {isIOS
                  ? 'Add Vendora to your home screen via Safari'
                  : isAndroid
                  ? 'Add Vendora to your Android home screen'
                  : 'Install Vendora as a standalone desktop app'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isEmbedded && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2.5 leading-relaxed">
            <div className="flex items-start gap-2">
              <ExternalLink className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                You are currently viewing Vendora inside an embedded preview window. Browsers only allow app installation when opened directly in a normal browser tab.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Button asChild size="sm">
                <a
                  href={typeof window !== 'undefined' ? window.location.origin : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Browser Tab</span>
                </a>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleCopyUrl}>
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0B6B50]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {isIOS ? (
          <div className="space-y-4">
            <p className="text-xs text-[#575B66] leading-relaxed bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-3">
              Apple iOS does not show a one-tap install popup. Follow these steps in Safari:
            </p>

            {!isIOSSafari && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
                <ExternalLink className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Open Vendora in <strong>Safari</strong> on iOS to enable{' '}
                  <strong>Add to Home Screen</strong>.
                </span>
              </div>
            )}

            <ol className="space-y-3 text-xs sm:text-sm text-[#141519]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Open <strong>Vendora</strong> directly in <strong>Safari</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Tap the <strong>Share</strong> button
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F2F1ED] border border-[#E5E4DF]">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  in Safari.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Select <strong>Add to Home Screen</strong>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F2F1ED] border border-[#E5E4DF]">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  4
                </span>
                <span className="pt-0.5">
                  Tap <strong>Add</strong> in the top corner to confirm.
                </span>
              </li>
            </ol>
          </div>
        ) : isAndroid ? (
          <div className="space-y-4">
            <p className="text-xs text-[#575B66] leading-relaxed bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-3">
              {isInstallable
                ? 'Your browser is ready to install Vendora. Tap Install Now below.'
                : 'Install Vendora directly from your Android browser menu:'}
            </p>
            <ol className="space-y-3 text-xs sm:text-sm text-[#141519]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Open Vendora in <strong>Chrome</strong>, <strong>Edge</strong>, or{' '}
                  <strong>Samsung Internet</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Tap the browser menu
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F2F1ED] border border-[#E5E4DF]">
                    <MoreVertical className="w-3.5 h-3.5" />
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="pt-0.5">
                  Select <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                </span>
              </li>
            </ol>
          </div>
        ) : browserKind === 'safari' ? (
          <div className="space-y-4">
            <p className="text-xs text-[#575B66] leading-relaxed bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-3">
              On macOS Safari, add Vendora directly to your Dock:
            </p>
            <ol className="space-y-3 text-xs sm:text-sm text-[#141519]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5">
                  Click <strong>File</strong> in the Safari menu bar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5">
                  Select <strong>Add to Dock…</strong> and click <strong>Add</strong>.
                </span>
              </li>
            </ol>
          </div>
        ) : browserKind === 'firefox' ? (
          <div className="space-y-4">
            <p className="text-xs text-[#575B66] leading-relaxed bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-3">
              Desktop Firefox does not support installing web apps natively. Open{' '}
              <strong>Vendora</strong> in Chrome, Edge, or macOS Safari to install.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#575B66] leading-relaxed bg-[#F8F8F6] border border-[#E5E4DF] rounded-xl p-3">
              {isInstallable
                ? 'Your browser is ready to install Vendora. Click Install Now below.'
                : 'Install Vendora directly from your desktop browser:'}
            </p>
            <ol className="space-y-3 text-xs sm:text-sm text-[#141519]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="pt-0.5 flex flex-wrap items-center gap-1.5">
                  Click the <strong>Install</strong> icon
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F2F1ED] border border-[#E5E4DF]">
                    <Monitor className="w-3.5 h-3.5" />
                  </span>
                  in your address bar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="pt-0.5">
                  Or open the browser menu → <strong>Apps</strong> → <strong>Install Vendora</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E4DF]">
          <Button type="button" variant="ghost" onClick={dismissPrompt}>
            Not Now
          </Button>
          {isInstallable ? (
            <Button type="button" variant="emerald" disabled={isPrompting} onClick={installApp}>
              <Download className="w-4 h-4" />
              <span>{isPrompting ? 'Opening...' : 'Install Now'}</span>
            </Button>
          ) : (
            <Button type="button" onClick={closeInstallGuide}>
              Got It
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const IOSInstallModal = PWAInstallModal;
