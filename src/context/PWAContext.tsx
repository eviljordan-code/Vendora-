import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __vendoraDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type BrowserKind =
  | 'chrome'
  | 'edge'
  | 'samsung'
  | 'opera'
  | 'firefox'
  | 'safari'
  | 'other';

const DISMISS_KEY = 'vendora_pwa_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function checkIsEmbedded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function detectEnvironment(): {
  isIOS: boolean;
  isIOSSafari: boolean;
  isAndroid: boolean;
  browserKind: BrowserKind;
  isEmbedded: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      isIOS: false,
      isIOSSafari: false,
      isAndroid: false,
      browserKind: 'other',
      isEmbedded: false,
    };
  }

  const ua = window.navigator.userAgent;
  const isIOSDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isEmbedded = checkIsEmbedded();

  if (isIOSDevice) {
    const isOtherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua);
    const isIOSSafari = /Safari/.test(ua) && !isOtherIOSBrowser;
    const browserKind: BrowserKind = /EdgiOS/.test(ua)
      ? 'edge'
      : /FxiOS/.test(ua)
      ? 'firefox'
      : /CriOS/.test(ua)
      ? 'chrome'
      : /OPiOS/.test(ua)
      ? 'opera'
      : isIOSSafari
      ? 'safari'
      : 'other';

    return {
      isIOS: true,
      isIOSSafari,
      isAndroid: false,
      browserKind,
      isEmbedded,
    };
  }

  let browserKind: BrowserKind = 'other';
  if (/SamsungBrowser/i.test(ua)) {
    browserKind = 'samsung';
  } else if (/EdgA?|Edg\//i.test(ua)) {
    browserKind = 'edge';
  } else if (/OPR\/|Opera/i.test(ua)) {
    browserKind = 'opera';
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browserKind = 'firefox';
  } else if (/Chrome|Chromium/i.test(ua)) {
    browserKind = 'chrome';
  } else if (/Safari/i.test(ua)) {
    browserKind = 'safari';
  }

  return {
    isIOS: false,
    isIOSSafari: false,
    isAndroid,
    browserKind,
    isEmbedded,
  };
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = parseInt(raw, 10);
    if (Number.isNaN(ts)) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

interface PWAContextType {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isIOSSafari: boolean;
  isAndroid: boolean;
  browserKind: BrowserKind;
  isEmbedded: boolean;
  canShowInstallAction: boolean;
  shouldShowBanner: boolean;
  installGuideOpen: boolean;
  isPrompting: boolean;
  installApp: () => Promise<boolean>;
  triggerInstall: () => Promise<boolean>;
  dismissPrompt: () => void;
  openInstallGuide: () => void;
  closeInstallGuide: () => void;
}

const PWAContext = createContext<PWAContextType | undefined>(undefined);

export const PWAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined' && window.__vendoraDeferredInstallPrompt) {
      return window.__vendoraDeferredInstallPrompt;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [env] = useState(() => detectEnvironment());
  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedRecently());
  const [bannerReady, setBannerReady] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => {
      const standalone = checkIsStandalone();
      setIsInstalled(standalone);
      if (standalone) {
        setDeferredPrompt(null);
        window.__vendoraDeferredInstallPrompt = null;
        setInstallGuideOpen(false);
      }
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleDisplayChange);
    }

    // Check installed related web apps where browser supports it
    const navWithRelated = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ platform: string; url?: string; id?: string }>>;
    };
    if (typeof navWithRelated.getInstalledRelatedApps === 'function') {
      navWithRelated
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setIsInstalled(true);
            setInstallGuideOpen(false);
          }
        })
        .catch(() => null);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const bipEvent = e as BeforeInstallPromptEvent;
      window.__vendoraDeferredInstallPrompt = bipEvent;
      setDeferredPrompt(bipEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      window.__vendoraDeferredInstallPrompt = null;
      setInstallGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Polite delay so visitors see the homepage before the non-intrusive banner slides in
    const timer = window.setTimeout(() => {
      setBannerReady(true);
    }, 2200);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', handleDisplayChange);
      }
    };
  }, []);

  const dismissPrompt = useCallback(() => {
    setDismissed(true);
    setInstallGuideOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const installApp = useCallback(async (): Promise<boolean> => {
    const promptEvent = deferredPrompt || window.__vendoraDeferredInstallPrompt;
    if (!promptEvent) return false;

    setIsPrompting(true);
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // Deferred prompt can only be used once per browser spec
      window.__vendoraDeferredInstallPrompt = null;
      setDeferredPrompt(null);

      if (outcome === 'accepted') {
        setIsInstalled(true);
        setInstallGuideOpen(false);
        return true;
      }

      // User declined the native prompt -> respect their choice and do not fake success
      dismissPrompt();
      return false;
    } catch {
      return false;
    } finally {
      setIsPrompting(false);
    }
  }, [deferredPrompt, dismissPrompt]);

  const openInstallGuide = useCallback(() => {
    setInstallGuideOpen(true);
  }, []);

  const closeInstallGuide = useCallback(() => {
    setInstallGuideOpen(false);
  }, []);

  const triggerInstall = useCallback(async (): Promise<boolean> => {
    if (isInstalled) return false;

    const promptEvent = deferredPrompt || window.__vendoraDeferredInstallPrompt;
    if (promptEvent) {
      return installApp();
    }

    // No native beforeinstallprompt event available yet (iOS Safari, embedded preview, Firefox, Desktop Safari, etc.)
    setInstallGuideOpen(true);
    return false;
  }, [deferredPrompt, installApp, isInstalled]);

  const isInstallable = !isInstalled && Boolean(deferredPrompt);
  // Keep Install App visible in the navigation menu for all non-installed users across Android, iOS, and Desktop
  const canShowInstallAction = !isInstalled;
  const shouldShowBanner = bannerReady && !dismissed && !isInstalled;

  return (
    <PWAContext.Provider
      value={{
        isInstallable,
        isInstalled,
        isIOS: env.isIOS,
        isIOSSafari: env.isIOSSafari,
        isAndroid: env.isAndroid,
        browserKind: env.browserKind,
        isEmbedded: env.isEmbedded,
        canShowInstallAction,
        shouldShowBanner,
        installGuideOpen,
        isPrompting,
        installApp,
        triggerInstall,
        dismissPrompt,
        openInstallGuide,
        closeInstallGuide,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
};

export function usePWA() {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    throw new Error('usePWA must be used within a PWAProvider');
  }
  return ctx;
}
