import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, WifiOff } from 'lucide-react';

export const InstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  useEffect(() => {
    // Check if already in standalone PWA mode
    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    setIsStandalone(isStandaloneMode);

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    // Capture Android / Chrome beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show prompt if user hasn't dismissed it this session
      if (!sessionStorage.getItem('ayurscan_install_dismissed')) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Online / Offline listeners
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Show iOS manual hint if on iOS and not standalone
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
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    sessionStorage.setItem('ayurscan_install_dismissed', 'true');
  };

  return (
    <>
      {/* Offline banner */}
      {isOffline && (
        <div className="bg-amber-600 text-white text-[11px] font-semibold py-1.5 px-3 text-center flex items-center justify-center gap-1.5">
          <WifiOff size={14} />
          <span>You are offline. Food catalog and cached calculations remain accessible!</span>
        </div>
      )}

      {/* Install App Banner (Only if not already installed as standalone) */}
      {showPrompt && !isStandalone && (
        <div className="bg-[#1B3830] text-[#FAF6F0] px-3.5 py-2.5 shadow-md flex items-center justify-between border-b border-[#FAF6F0]/10 text-xs">
          <div className="flex items-center gap-2.5 mr-2">
            <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] p-1 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#D96B27" />
                <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#2F5D50" />
              </svg>
            </div>
            <div>
              <strong className="font-bold text-white block">Install AyurScan App</strong>
              {isIOS ? (
                <span className="text-[10px] text-white/80 flex items-center gap-1">
                  Tap <Share size={11} className="text-[#D96B27]" /> then &ldquo;Add to Home Screen&rdquo;
                </span>
              ) : (
                <span className="text-[10px] text-white/80">
                  Fast offline access & full-screen camera scanning
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isIOS && deferredPrompt && (
              <button
                onClick={handleInstallClick}
                className="px-2.5 py-1 bg-[#D96B27] hover:bg-[#C25A1D] text-white font-bold text-[11px] rounded-lg shadow-xs flex items-center gap-1 active:scale-95 transition-all"
              >
                <Download size={13} />
                <span>Install</span>
              </button>
            )}
            <button
              onClick={handleDismiss}
              className="p-1 text-white/60 hover:text-white rounded-lg transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
