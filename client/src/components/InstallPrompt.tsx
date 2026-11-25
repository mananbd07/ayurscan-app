import React, { useState, useEffect } from 'react';
import { Download, X, Share, WifiOff } from 'lucide-react';

export const InstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  useEffect(() => {
    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(isStandaloneMode);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!sessionStorage.getItem('ayurscan_install_dismissed')) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (isIosDevice && !isStandaloneMode && !sessionStorage.getItem('ayurscan_install_dismissed')) {
      setShowPrompt(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShowPrompt(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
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

      {showPrompt && !isStandalone && (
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
              {!isIOS && deferredPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="px-3 py-1.5 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold text-[11px] rounded-full shadow-xs flex items-center gap-1 active:scale-95 transition-all"
                >
                  <Download size={13} />
                  <span>Install</span>
                </button>
              )}
              <button
                onClick={handleDismiss}
                aria-label="Dismiss install banner"
                className="p-1 text-white/60 hover:text-white rounded-lg transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
