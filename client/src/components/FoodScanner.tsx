import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Sparkles, AlertCircle, RefreshCw, Eye, Tag } from 'lucide-react';
import type { ScanMode, ScanFoodResponse } from '../types';
import { scanFoodImage } from '../lib/api';

interface FoodScannerProps {
  onScanComplete: (result: ScanFoodResponse) => void;
}

export const FoodScanner: React.FC<FoodScannerProps> = ({ onScanComplete }) => {
  const [scanMode, setScanMode] = useState<ScanMode>('plate');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStatusText, setScanStatusText] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera when unmounting
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError('Camera access unavailable. Use Upload or Quick Sample Scan.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Compress image on canvas (max width 1024px, JPEG 0.8)
  const compressImage = (
    imageSource: HTMLImageElement | HTMLVideoElement,
    width: number,
    height: number
  ): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const maxDim = 1024;
      let targetW = width;
      let targetH = height;

      if (targetW > maxDim || targetH > maxDim) {
        if (targetW > targetH) {
          targetH = Math.round((targetH * maxDim) / targetW);
          targetW = maxDim;
        } else {
          targetW = Math.round((targetW * maxDim) / targetH);
          targetH = maxDim;
        }
      }

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));

      ctx.drawImage(imageSource, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Compression failed'));
        },
        'image/jpeg',
        0.82
      );
    });
  };

  // Process captured/uploaded blob
  const processImageBlob = async (blob: Blob, hint?: string) => {
    setIsScanning(true);
    setScanStatusText(
      scanMode === 'label'
        ? 'Reading Packaged Food Label & Additives...'
        : 'Detecting Indian Dishes, Rotis & Gravies...'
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
      alert(`Scan failed: ${msg}`);
    } finally {
      setIsScanning(false);
      setScanStatusText('');
    }
  };

  // Capture frame from active camera
  const captureFrame = async () => {
    if (!videoRef.current) return;
    try {
      const video = videoRef.current;
      const blob = await compressImage(video, video.videoWidth || 640, video.videoHeight || 480);
      await processImageBlob(blob);
    } catch (err) {
      console.error('Frame capture error:', err);
    }
  };

  // Handle file input
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await img.decode();
      const blob = await compressImage(img, img.width, img.height);
      URL.revokeObjectURL(img.src);
      await processImageBlob(blob);
    } catch (err) {
      console.error('File load error:', err);
      // Fallback: send raw file
      await processImageBlob(file);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // One-tap quick sample test (generates a valid canvas meal image)
  const handleQuickSampleScan = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw stylized Indian Thali on canvas
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, 400, 400);

    // Thali plate rim
    ctx.beginPath();
    ctx.arc(200, 200, 180, 0, Math.PI * 2);
    ctx.fillStyle = '#E5E0D8';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#D96B27';
    ctx.stroke();

    // Roti bowl (cream)
    ctx.beginPath();
    ctx.arc(140, 140, 50, 0, Math.PI * 2);
    ctx.fillStyle = '#E8C587';
    ctx.fill();

    // Dal bowl (yellow)
    ctx.beginPath();
    ctx.arc(260, 140, 45, 0, Math.PI * 2);
    ctx.fillStyle = '#E8B923';
    ctx.fill();

    // Curd bowl (white)
    ctx.beginPath();
    ctx.arc(200, 260, 45, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    canvas.toBlob(async (blob) => {
      if (blob) {
        await processImageBlob(
          blob,
          scanMode === 'label' ? 'instant noodles' : 'thali with roti dal and curd'
        );
      }
    }, 'image/jpeg');
  };

  return (
    <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-sm space-y-3.5">
      {/* Mode Switcher Tabs */}
      <div className="grid grid-cols-2 gap-1.5 bg-[#FAF6F0] p-1 rounded-2xl border border-[#1B3830]/10">
        <button
          onClick={() => setScanMode('plate')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            scanMode === 'plate'
              ? 'bg-[#2F5D50] text-[#FAF6F0] shadow-sm'
              : 'text-[#1B3830]/70 hover:text-[#1B3830]'
          }`}
        >
          <Eye size={15} />
          <span>Scan Indian Meal</span>
        </button>

        <button
          onClick={() => setScanMode('label')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            scanMode === 'label'
              ? 'bg-[#D96B27] text-white shadow-sm'
              : 'text-[#1B3830]/70 hover:text-[#1B3830]'
          }`}
        >
          <Tag size={15} />
          <span>Packaged Label</span>
        </button>
      </div>

      {/* Viewfinder / Capture Box */}
      <div className="relative rounded-2xl overflow-hidden bg-neutral-900 aspect-4/3 flex items-center justify-center border-2 border-dashed border-[#2F5D50]/40">
        {isCameraActive ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {/* Viewfinder overlay corners */}
            <div className="absolute inset-4 pointer-events-none flex flex-col justify-between">
              <div className="flex justify-between">
                <span className="w-6 h-6 border-t-2 border-l-2 border-[#D96B27] rounded-tl" />
                <span className="w-6 h-6 border-t-2 border-r-2 border-[#D96B27] rounded-tr" />
              </div>
              <div className="flex justify-between">
                <span className="w-6 h-6 border-b-2 border-l-2 border-[#D96B27] rounded-bl" />
                <span className="w-6 h-6 border-b-2 border-r-2 border-[#D96B27] rounded-br" />
              </div>
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-[#FAF6F0] space-y-2">
            <div className="w-14 h-14 rounded-full bg-white/10 text-[#D96B27] mx-auto flex items-center justify-center backdrop-blur-xs">
              <Camera size={28} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                {scanMode === 'plate' ? 'Ready to Scan Indian Meal' : 'Ready to Scan Food Label'}
              </h4>
              <p className="text-[11px] text-white/70 max-w-xs mt-0.5">
                {scanMode === 'plate'
                  ? 'Point camera at your Thali, Rotis, Dals, or Sabzi'
                  : 'Scan nutritional panel & ingredient list on snacks'}
              </p>
            </div>
          </div>
        )}

        {/* Scanning Overlay Spinner */}
        {isScanning && (
          <div className="absolute inset-0 bg-[#2F5D50]/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white z-20">
            <div className="w-10 h-10 border-3 border-white border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-xs font-bold">{scanStatusText}</p>
            <p className="text-[10px] text-white/80 mt-1">
              Matching deterministic ICMR-NIN & Ayurvedic Dravyaguna properties...
            </p>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900 text-[11px] flex items-center gap-1.5 border border-amber-200">
          <AlertCircle size={14} className="shrink-0 text-amber-700" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Main Action Buttons */}
      <div className="space-y-2">
        {isCameraActive ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={captureFrame}
              disabled={isScanning}
              className="py-3 px-4 bg-[#2F5D50] hover:bg-[#1B3830] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Camera size={16} />
              <span>Capture & Scan</span>
            </button>
            <button
              onClick={stopCamera}
              className="py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl transition-colors"
            >
              Close Camera
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={startCamera}
              className="py-3 px-4 bg-[#2F5D50] hover:bg-[#1B3830] text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Camera size={16} />
              <span>Open Camera</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="py-3 px-4 bg-[#FAF6F0] hover:bg-[#E7EFEA] text-[#2F5D50] border border-[#2F5D50]/30 font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-98 transition-all"
            >
              <Upload size={16} />
              <span>Upload Photo</span>
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Quick Sample Scan Button (PC / Demo friendly) */}
        <button
          onClick={handleQuickSampleScan}
          disabled={isScanning}
          className="w-full py-2 px-3 bg-[#FAF6F0] hover:bg-[#FDF0ED] text-[#D96B27] border border-[#D96B27]/30 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
        >
          <Sparkles size={14} />
          <span>Quick 1-Tap Sample {scanMode === 'plate' ? 'Thali Scan' : 'Noodles Label Scan'}</span>
        </button>
      </div>
    </div>
  );
};
