import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Eye,
  Tag,
  Mic,
  X
} from 'lucide-react';
import type { ScanMode, ScanFoodResponse } from '../types';
import { scanFoodImage } from '../lib/api';

interface FoodScannerProps {
  onScanComplete: (result: ScanFoodResponse) => void;
  onOpenVoice?: () => void;
  visionConfigured?: boolean;
}

export const FoodScanner: React.FC<FoodScannerProps> = ({
  onScanComplete,
  onOpenVoice,
  visionConfigured = true
}) => {
  const [scanMode, setScanMode] = useState<ScanMode>('plate');
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [currentDeviceIdx, setCurrentDeviceIdx] = useState<number>(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [shutterFlash, setShutterFlash] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStatusText, setScanStatusText] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopTracksOnly = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTracksOnly();
    };
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!cameraOpen || !activeStream || !videoEl) return;

    let cancelled = false;
    videoEl.srcObject = activeStream;

    const checkDimensions = () => {
      if (!cancelled && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        setCameraReady(true);
      }
    };

    const startPlayback = async () => {
      try {
        await videoEl.play();
        checkDimensions();
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        console.warn('Video playback warning:', err);
      }
    };

    startPlayback();
    videoEl.addEventListener('loadedmetadata', checkDimensions);
    videoEl.addEventListener('playing', checkDimensions);

    return () => {
      cancelled = true;
      videoEl.removeEventListener('loadedmetadata', checkDimensions);
      videoEl.removeEventListener('playing', checkDimensions);
    };
  }, [cameraOpen, activeStream]);

  const stopCamera = () => {
    stopTracksOnly();
    setActiveStream(null);
    setCameraReady(false);
    setCameraOpen(false);
  };

  const startCamera = async (explicitDeviceId?: string) => {
    setCameraError(null);
    setCameraReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera API unavailable in this browser. Upload a photo instead.');
      return;
    }

    stopTracksOnly();

    const primaryConstraints: MediaStreamConstraints = explicitDeviceId
      ? {
          video: {
            deviceId: { exact: explicitDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        }
      : {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        };

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia(primaryConstraints);
    } catch (primaryErr: unknown) {
      const errName = primaryErr instanceof Error ? primaryErr.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraError('Camera permission denied. Allow access in your browser or upload a photo.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch (fallbackErr: unknown) {
        const fbName = fallbackErr instanceof Error ? fallbackErr.name : '';
        if (fbName === 'NotAllowedError' || fbName === 'PermissionDeniedError') {
          setCameraError('Camera permission denied. Please enable camera access or upload a photo.');
        } else if (fbName === 'NotReadableError') {
          setCameraError('Camera is currently used by another app. Close it or upload a photo.');
        } else {
          setCameraError('No active camera detected. Use Upload Photo or Demo Thali below.');
        }
        return;
      }
    }

    if (!stream) return;
    streamRef.current = stream;
    setActiveStream(stream);
    setCameraOpen(true);

    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const cams = allDevices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cams);
      if (explicitDeviceId) {
        const idx = cams.findIndex((c) => c.deviceId === explicitDeviceId);
        if (idx >= 0) setCurrentDeviceIdx(idx);
      }
    } catch {
      // ignore enumeration errors
    }
  };

  const switchCamera = async () => {
    if (videoDevices.length <= 1) return;
    const nextIdx = (currentDeviceIdx + 1) % videoDevices.length;
    setCurrentDeviceIdx(nextIdx);
    await startCamera(videoDevices[nextIdx].deviceId);
  };

  const canvasToJpegBlob = async (canvas: HTMLCanvasElement): Promise<Blob> => {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
    );
    if (blob) return blob;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const res = await fetch(dataUrl);
    return res.blob();
  };

  const compressImage = async (
    imageSource: HTMLImageElement | HTMLVideoElement,
    width: number,
    height: number
  ): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    const maxWidth = 1024;
    let targetW = width;
    let targetH = height;

    if (targetW > maxWidth) {
      targetH = Math.round((targetH * maxWidth) / targetW);
      targetW = maxWidth;
    }

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');

    ctx.drawImage(imageSource, 0, 0, targetW, targetH);
    return canvasToJpegBlob(canvas);
  };

  const processImageBlob = async (blob: Blob, hint?: string) => {
    setIsScanning(true);
    setScanStatusText(
      scanMode === 'label'
        ? 'Analyzing packaged label & additives...'
        : 'Decoding meal with Gemini Vision...'
    );

    try {
      const formData = new FormData();
      formData.append('image', blob, 'scan.jpg');
      formData.append('scan_mode', scanMode);
      if (hint) formData.append('hint', hint);

      const res = await scanFoodImage(formData);
      onScanComplete(res);
      stopCamera();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Scan failed';
      setCameraError(`Scan error: ${msg}`);
    } finally {
      setIsScanning(false);
      setScanStatusText('');
    }
  };

  const captureFrame = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !cameraReady || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      return;
    }

    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);

    try {
      const blob = await compressImage(videoEl, videoEl.videoWidth, videoEl.videoHeight);
      await processImageBlob(blob);
    } catch (err) {
      console.error('Frame capture error:', err);
      setCameraError('Could not capture frame. Try Upload Photo instead.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);

    try {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.src = objUrl;
      await img.decode();
      const blob = await compressImage(img, img.width, img.height);
      URL.revokeObjectURL(objUrl);
      await processImageBlob(blob);
    } catch {
      await processImageBlob(file);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleQuickSampleScan = async () => {
    setCameraError(null);
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F6F1E9';
    ctx.fillRect(0, 0, 480, 480);

    ctx.beginPath();
    ctx.arc(240, 240, 200, 0, Math.PI * 2);
    ctx.fillStyle = '#EAE4D8';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#C85A28';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(170, 175, 58, 0, Math.PI * 2);
    ctx.fillStyle = '#E0B979';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(305, 175, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#DAA520';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(240, 305, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const blob = await canvasToJpegBlob(canvas);
    await processImageBlob(
      blob,
      scanMode === 'label' ? 'instant noodles' : 'thali with roti dal and curd'
    );
  };

  return (
    <div className="space-y-3">
      {/* Dark-Glass Obsidian-Forest Scanner Stage */}
      <div className="bg-gradient-to-b from-[#132620] to-[#0D1B17] text-[#F6F1E9] rounded-[28px] p-4 sm:p-5 border border-white/10 ring-1 ring-white/10 shadow-[0_20px_50px_rgba(13,27,23,0.28)] space-y-4">
        {/* Header Bar: Mode Switcher + Live Vision Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex-1 grid grid-cols-2 gap-1 bg-black/30 backdrop-blur-md p-1 rounded-full border border-white/10">
            <button
              type="button"
              onClick={() => setScanMode('plate')}
              className={`py-2 px-3 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                scanMode === 'plate'
                  ? 'bg-[#F6F1E9] text-[#17332A] shadow-sm'
                  : 'text-[#F6F1E9]/65 hover:text-white'
              }`}
            >
              <Eye size={14} />
              <span>Scan Indian Meal</span>
            </button>

            <button
              type="button"
              onClick={() => setScanMode('label')}
              className={`py-2 px-3 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                scanMode === 'label'
                  ? 'bg-[#C85A28] text-white shadow-sm'
                  : 'text-[#F6F1E9]/65 hover:text-white'
              }`}
            >
              <Tag size={14} />
              <span>Packaged Label</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                visionConfigured
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  : 'bg-amber-500/15 text-amber-200 border-amber-400/30'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  visionConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span>{visionConfigured ? 'Gemini 3.5 Flash Live' : 'Smart Fallback'}</span>
            </span>
          </div>
        </div>

        {/* Viewfinder Viewport */}
        <div className="relative rounded-2xl overflow-hidden bg-[#08120F] aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center border border-white/10 shadow-inner">
          {cameraOpen ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Subtle Rule-of-Thirds Grid Overlay */}
              <div className="absolute inset-0 pointer-events-none opacity-20 z-10">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
              </div>

              {/* Shutter Flash Effect */}
              {shutterFlash && (
                <div className="absolute inset-0 bg-white/85 z-30 pointer-events-none transition-opacity duration-150" />
              )}

              {/* Golden-Emerald Focus Brackets & Smooth Scan Sweep */}
              <div className="absolute inset-4 pointer-events-none flex flex-col justify-between z-10">
                <div className="flex justify-between">
                  <span className="w-7 h-7 border-t-2 border-l-2 border-emerald-400 rounded-tl-lg shadow-[0_0_8px_rgba(52,211,153,0.4)]" />
                  <span className="w-7 h-7 border-t-2 border-r-2 border-[#D4AF37] rounded-tr-lg shadow-[0_0_8px_rgba(212,175,55,0.4)]" />
                </div>

                {cameraReady && !isScanning && (
                  <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_#34D399] animate-scan-sweep" />
                )}

                <div className="flex justify-between">
                  <span className="w-7 h-7 border-b-2 border-l-2 border-[#D4AF37] rounded-bl-lg shadow-[0_0_8px_rgba(212,175,55,0.4)]" />
                  <span className="w-7 h-7 border-b-2 border-r-2 border-emerald-400 rounded-br-lg shadow-[0_0_8px_rgba(52,211,153,0.4)]" />
                </div>
              </div>

              {/* Top-Right Glass Controls (Switch Camera + Close) */}
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                {videoDevices.length > 1 && cameraReady && (
                  <button
                    type="button"
                    onClick={switchCamera}
                    title="Switch Camera"
                    aria-label="Switch Camera"
                    className="h-8 px-2.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold flex items-center gap-1 border border-white/15 hover:bg-black/75 active:scale-95"
                  >
                    <RefreshCw size={12} />
                    <span>Switch</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopCamera}
                  title="Close Camera"
                  aria-label="Close Camera"
                  className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center border border-white/15 hover:bg-black/80 active:scale-95"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Camera Initializing Indicator */}
              {!cameraReady && (
                <div className="absolute inset-0 bg-[#08120F]/90 flex flex-col items-center justify-center gap-2 z-20">
                  <div className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-medium text-white/85">Initializing live lens...</span>
                </div>
              )}

              {/* Tactile Double-Ring Shutter Capture Button inside Bottom Viewport */}
              {cameraReady && (
                <div className="absolute bottom-3.5 left-0 right-0 z-20 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFrame}
                    disabled={isScanning}
                    aria-label="Capture and analyze meal"
                    className="group flex items-center gap-2.5 bg-black/45 backdrop-blur-md border border-white/20 pl-2 pr-4 py-1.5 rounded-full hover:bg-black/65 active:scale-95 shadow-lg"
                  >
                    <span className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center p-0.5">
                      <span className="w-full h-full rounded-full bg-[#C85A28] group-hover:bg-[#df6731] transition-colors" />
                    </span>
                    <span className="text-xs font-bold text-white tracking-wide">
                      Capture Meal
                    </span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="p-6 text-center space-y-3.5 relative z-10 w-full">
              {/* Subtle ambient corner reticles on idle stage */}
              <div className="absolute inset-4 pointer-events-none opacity-35 flex flex-col justify-between">
                <div className="flex justify-between">
                  <span className="w-5 h-5 border-t border-l border-emerald-300 rounded-tl-md" />
                  <span className="w-5 h-5 border-t border-r border-[#D4AF37] rounded-tr-md" />
                </div>
                <div className="flex justify-between">
                  <span className="w-5 h-5 border-b border-l border-[#D4AF37] rounded-bl-md" />
                  <span className="w-5 h-5 border-b border-r border-emerald-300 rounded-br-md" />
                </div>
              </div>

              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#1A3B30] to-[#295547] border border-white/15 mx-auto flex items-center justify-center text-[#F6F1E9] shadow-[0_0_24px_rgba(52,211,153,0.14)]">
                <Camera size={28} strokeWidth={1.75} />
              </div>

              <div className="space-y-1">
                <h3 className="font-serif-editorial text-xl font-medium text-[#F6F1E9]">
                  {scanMode === 'plate'
                    ? 'Frame Your Indian Thali'
                    : 'Inspect Packaged Ingredients'}
                </h3>
                <p className="text-xs text-[#F6F1E9]/65 max-w-xs mx-auto leading-relaxed">
                  {scanMode === 'plate'
                    ? 'Instant recognition of fruits, rotis, dals, sabzis, Virya heat, and food clashes.'
                    : 'Spot palm oil, refined maida, excess sodium, and Sattvic swaps in seconds.'}
                </p>
              </div>

              {cameraError && (
                <div className="mt-2 p-2.5 rounded-xl bg-amber-950/75 border border-amber-400/30 text-amber-200 text-xs flex flex-col items-center gap-2 max-w-xs mx-auto">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle size={14} className="shrink-0 text-amber-400" />
                    <span className="text-[11px] leading-snug">{cameraError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 bg-amber-500 text-black font-bold text-[11px] rounded-full hover:bg-amber-400 active:scale-95"
                  >
                    Upload Photo Instead
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Scanning Loading Overlay */}
          {isScanning && (
            <div className="absolute inset-0 bg-[#0D1B17]/92 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center z-30">
              <div className="w-10 h-10 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm font-semibold text-white">{scanStatusText}</p>
              <p className="text-[11px] text-white/65 mt-1">
                Computing ICMR-NIN macros &amp; Ayurvedic Dravyaguna...
              </p>
            </div>
          )}
        </div>

        {/* Primary Action Bar */}
        <div className="flex items-center justify-center">
          {cameraOpen ? (
            <button
              type="button"
              onClick={captureFrame}
              disabled={!cameraReady || isScanning}
              className={`w-full py-3.5 px-5 rounded-full font-bold text-sm flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] ${
                cameraReady
                  ? 'bg-[#C85A28] hover:bg-[#b24d20] text-white shadow-[0_6px_20px_rgba(200,90,40,0.4)]'
                  : 'bg-white/10 text-white/50 cursor-not-allowed'
              }`}
            >
              <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-current" />
              </span>
              <span>{cameraReady ? 'Capture & Analyze Meal' : 'Starting camera...'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startCamera()}
              disabled={isScanning}
              className="w-full py-3.5 px-5 bg-[#F6F1E9] hover:bg-white text-[#17332A] font-bold text-sm rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Camera size={18} className="text-[#C85A28]" />
              <span>Open Camera Scanner</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Action Pills Directly Below */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isScanning}
          className="py-2.5 px-3 bg-white hover:bg-[#FAF7F2] text-[#17332A] border border-[#E6DFD3] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgb(23,51,42,0.03)] active:scale-[0.98]"
        >
          <Upload size={14} className="text-[#5E7467]" />
          <span className="truncate">Upload Photo</span>
        </button>

        {onOpenVoice && (
          <button
            type="button"
            onClick={onOpenVoice}
            disabled={isScanning}
            className="py-2.5 px-3 bg-white hover:bg-[#FAF7F2] text-[#17332A] border border-[#E6DFD3] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgb(23,51,42,0.03)] active:scale-[0.98]"
          >
            <Mic size={14} className="text-[#C85A28]" />
            <span className="truncate">Hinglish Voice</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleQuickSampleScan}
          disabled={isScanning}
          className={`py-2.5 px-3 bg-white hover:bg-[#FDF5F0] text-[#C85A28] border border-[#E6DFD3] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgb(23,51,42,0.03)] active:scale-[0.98] ${
            !onOpenVoice ? 'col-span-2' : ''
          }`}
        >
          <Sparkles size={14} />
          <span className="truncate">Demo Thali</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};
