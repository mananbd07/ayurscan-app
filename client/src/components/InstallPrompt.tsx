import React, { useState, useEffect } from 'react';
import {
  Download,
  X,
  Share,
  WifiOff,
  Smartphone,
  PlusSquare,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Camera,
  Mic,
  Globe
} from 'lucide-react';
import { getBasePath, isCapacitorNative } from '../lib/api';

interface InstallPromptProps {
  isOpen?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

type ModalTab = 'android' | 'ios' | 'stores';

export const InstallPrompt: React.FC<InstallPromptProps> = ({
  isOpen = false,
  onOpen,
  onClose
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showBanner, setShowBanner] = useState<boolean>(false);
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('android');
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [apkAvailable, setApkAvailable] = useState<boolean>(false);
  const [checkingApk, setCheckingApk] = useState<boolean>(false);

  const isNative = isCapacitorNative();
  const modalOpen = isOpen || internalOpen;

  const closeModal = () => {
    setInternalOpen(false);
    onClose?.();
  };

  const openModal = () => {
    if (onOpen) {
      onOpen();
    } else {
      setInternalOpen(true);
    }
  };

  const apkUrl = `${getBasePath().replace(/\/$/, '')}/downloads/ayurscan-latest.apk`;

  useEffect(() => {
    const standaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standaloneMode);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(iosDevice);
    if (iosDevice) {
      setActiveTab('ios');
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!sessionStorage.getItem('ayurscan_install_dismissed')) {
        setShowBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (
      iosDevice &&
      !standaloneMode &&
      !isNative &&
      !sessionStorage.getItem('ayurscan_install_dismissed')
    ) {
      setShowBanner(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isNative]);

  useEffect(() => {
    if (!modalOpen || isNative) return;
    const controller = new AbortController();
    let cancelled = false;
    setCheckingApk(true);

    fetch(apkUrl, { method: 'HEAD', signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        setApkAvailable(res.ok && !ct.includes('text/html'));
      })
      .catch(() => {
        if (!cancelled) setApkAvailable(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingApk(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [modalOpen, apkUrl, isNative]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowBanner(false);
      setIsStandalone(true);
      closeModal();
    }
    setDeferredPrompt(null);
  };

  const handleDismissBanner = () => {
    setShowBanner(false);
    sessionStorage.setItem('ayurscan_install_dismissed', 'true');
  };

  return (
    <>
      {isOffline && (
        <div className="bg-[#C85A28] text-white text-xs font-semibold py-2 px-4 text-center flex items-center justify-center gap-2">
          <WifiOff size={14} />
          <span>You are offline. Cached foods and Ayurvedic calculations remain available.</span>
        </div>
      )}

      {showBanner && !isStandalone && !isNative && (
        <div className="bg-[#17332A] text-[#F6F1E9] px-4 py-2.5 border-b border-white/10 text-xs">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#F6F1E9] p-1 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#C85A28" />
                  <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#17332A" />
                </svg>
              </div>
              <div>
                <strong className="font-bold text-white block">Install AyurScan App</strong>
                {isIOS ? (
                  <span className="text-[11px] text-white/80 flex items-center gap-1">
                    Tap <Share size={11} className="text-[#C85A28]" /> then &ldquo;Add to Home Screen&rdquo;
                  </span>
                ) : (
                  <span className="text-[11px] text-white/80">
                    Offline food encyclopedia &amp; full-screen camera scanner
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isIOS && deferredPrompt ? (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="px-3 py-1.5 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold text-[11px] rounded-full shadow-xs flex items-center gap-1 active:scale-95 transition-all"
                >
                  <Download size={13} />
                  <span>Install</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openModal}
                  className="px-3 py-1.5 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold text-[11px] rounded-full shadow-xs flex items-center gap-1 active:scale-95 transition-all"
                >
                  <Smartphone size={13} />
                  <span>Guide</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Dismiss install banner"
                className="p-1 text-white/60 hover:text-white rounded-lg transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="get-app-modal-title"
        >
          <div
            className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-[#E6DFD3] max-h-[90vh] overflow-y-auto animate-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#17332A] p-2 flex items-center justify-center shadow-sm shrink-0">
                  <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#C85A28" />
                    <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#F6F1E9" opacity="0.92" />
                    <path d="M 277 230 C 352 150 437 190 422 300 C 407 350 312 340 267 270 Z" fill="#F6F1E9" opacity="0.92" />
                  </svg>
                </div>
                <div>
                  <h2
                    id="get-app-modal-title"
                    className="font-serif-editorial text-xl font-semibold text-[#17332A] leading-tight"
                  >
                    Install &amp; Download AyurScan
                  </h2>
                  <p className="text-xs text-[#5E7467] mt-0.5">
                    Pocket Ayurvedic meal scanner, Prakriti coach &amp; offline food guide
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close app download modal"
                className="p-2 rounded-full bg-white border border-[#E6DFD3] text-[#5E7467] hover:text-[#17332A] transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* 3 Platform Tabs */}
            <div className="grid grid-cols-3 gap-1.5 bg-white/80 p-1 rounded-2xl border border-[#E6DFD3]">
              <button
                type="button"
                onClick={() => setActiveTab('android')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'android'
                    ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                    : 'text-[#5E7467] hover:text-[#17332A]'
                }`}
              >
                <Smartphone size={13} />
                <span>Android</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ios')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'ios'
                    ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                    : 'text-[#5E7467] hover:text-[#17332A]'
                }`}
              >
                <Share size={13} />
                <span>iPhone / iPad</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stores')}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'stores'
                    ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                    : 'text-[#5E7467] hover:text-[#17332A]'
                }`}
              >
                <ShieldCheck size={13} />
                <span>App Stores</span>
              </button>
            </div>

            {/* Tab 1: Android (1-Tap PWA Install or Direct APK) */}
            {activeTab === 'android' && (
              <div className="space-y-3">
                <div className="bg-white rounded-2xl border border-[#E6DFD3] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#17332A]">
                      Instant Chrome App (PWA)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Available Now
                    </span>
                  </div>

                  {isNative || isStandalone ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-xl border border-emerald-200">
                      <CheckCircle2 size={16} />
                      <span>AyurScan is already running in full-screen app mode!</span>
                    </div>
                  ) : deferredPrompt ? (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="w-full py-3 px-4 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                    >
                      <Download size={15} />
                      <span>1-Tap Install AyurScan on Home Screen</span>
                    </button>
                  ) : (
                    <ol className="space-y-2 text-xs text-[#17332A]">
                      <li className="flex items-start gap-2.5 bg-[#F6F1E9] p-2.5 rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#17332A] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          1
                        </span>
                        <span>
                          Open this page in <strong>Chrome or Edge</strong> and tap the{' '}
                          <strong>⋮ Menu</strong> button at top-right.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5 bg-[#F6F1E9] p-2.5 rounded-xl">
                        <span className="w-5 h-5 rounded-full bg-[#C85A28] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          2
                        </span>
                        <span>
                          Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>)
                          to launch full-screen with camera &amp; offline access.
                        </span>
                      </li>
                    </ol>
                  )}
                </div>

                {/* Direct Android APK Section */}
                <div className="bg-white rounded-2xl border border-[#E6DFD3] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#17332A]">
                      Direct Android APK Package
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F6F1E9] text-[#5E7467] border border-[#E6DFD3]">
                      {checkingApk ? 'Checking...' : apkAvailable ? 'APK Ready' : 'Capacitor Build'}
                    </span>
                  </div>

                  {apkAvailable ? (
                    <a
                      href={apkUrl}
                      download="ayurscan-latest.apk"
                      className="w-full py-2.5 px-4 bg-[#17332A] hover:bg-[#22473b] text-white font-bold text-xs rounded-full flex items-center justify-center gap-2 transition-all"
                    >
                      <Download size={14} />
                      <span>Download Direct APK (ayurscan-latest.apk)</span>
                    </a>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[#5E7467]">
                      The native Capacitor Android project (<code className="text-[#17332A] font-semibold">in.ayurscan.app</code>) is scaffolded and synced cleanly. Use <strong>Instant Chrome App</strong> above today — a signed direct <code className="text-[#17332A] font-semibold">.apk</code> appears here once compiled with Android SDK.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: iPhone / iPad (iOS) */}
            {activeTab === 'ios' && (
              <div className="bg-white rounded-2xl border border-[#E6DFD3] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#17332A]">
                    2-Step iOS Safari Install
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Works on iOS &amp; iPadOS
                  </span>
                </div>

                <div className="space-y-2.5 text-xs text-[#17332A]">
                  <div className="flex items-center gap-3 bg-[#F6F1E9] p-3 rounded-xl border border-[#E6DFD3]/70">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#E6DFD3] flex items-center justify-center text-[#C85A28] shrink-0">
                      <Share size={18} />
                    </div>
                    <div>
                      <p className="font-bold">1. Tap the Share button in Safari</p>
                      <p className="text-[11px] text-[#5E7467] mt-0.5">
                        Located on the bottom bar on iPhone or top-right toolbar on iPad.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-[#F6F1E9] p-3 rounded-xl border border-[#E6DFD3]/70">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#E6DFD3] flex items-center justify-center text-[#17332A] shrink-0">
                      <PlusSquare size={18} />
                    </div>
                    <div>
                      <p className="font-bold">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
                      <p className="text-[11px] text-[#5E7467] mt-0.5">
                        Scroll down the share sheet, select Add to Home Screen, then tap <strong>Add</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Play Store & App Store Roadmap */}
            {activeTab === 'stores' && (
              <div className="bg-white rounded-2xl border border-[#E6DFD3] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#17332A]">
                    Play Store &amp; App Store Readiness
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-[#C85A28] border border-amber-200 inline-flex items-center gap-1">
                    <Sparkles size={10} /> Native Bridge Ready
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 bg-[#F6F1E9] p-2.5 rounded-xl">
                    <span className="flex items-center gap-2 font-semibold text-[#17332A]">
                      <Camera size={14} className="text-[#C85A28]" />
                      <span>Android Camera &amp; Mic Manifest</span>
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Synced
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#F6F1E9] p-2.5 rounded-xl">
                    <span className="flex items-center gap-2 font-semibold text-[#17332A]">
                      <Globe size={14} className="text-[#C85A28]" />
                      <span>Cloudflare Edge &amp; Native CORS</span>
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Live
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#F6F1E9] p-2.5 rounded-xl">
                    <span className="flex items-center gap-2 font-semibold text-[#17332A]">
                      <Mic size={14} className="text-[#C85A28]" />
                      <span>Google Play &amp; Apple App Store</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#5E7467] bg-white px-2 py-0.5 rounded-full border border-[#E6DFD3]">
                      Store Prep
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#5E7467] leading-relaxed">
                  Built with Capacitor 8 (<code className="text-[#17332A] font-semibold">in.ayurscan.app</code>) for seamless Google Play (.aab) and Apple TestFlight distribution without rewriting the UI.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
