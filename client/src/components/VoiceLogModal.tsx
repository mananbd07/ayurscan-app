import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Sparkles, X, ArrowRight, Volume2 } from 'lucide-react';
import type { ScanFoodResponse } from '../types';
import { logVoiceMeal } from '../lib/api';

interface VoiceLogModalProps {
  onClose: () => void;
  onVoiceScanComplete: (res: ScanFoodResponse) => void;
}

export const VoiceLogModal: React.FC<VoiceLogModalProps> = ({
  onClose,
  onVoiceScanComplete
}) => {
  const [transcript, setTranscript] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-IN'; // Optimized for Indian English & Hinglish accent

      recognition.onstart = () => {
        setIsListening(true);
        setRecognitionError(null);
      };

      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error !== 'no-speech') {
          setRecognitionError(`Microphone notice: ${event.error}. You can also type below.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('SpeechRecognition init error:', err);
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setRecognitionError(null);
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn('Start listening failed:', err);
      }
    }
  };

  const handleProcessTranscript = async (textToProcess?: string) => {
    const text = (textToProcess || transcript).trim();
    if (!text) return;

    setIsSubmitting(true);
    try {
      const res = await logVoiceMeal({ transcript: text });
      onVoiceScanComplete(res);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Voice logging failed';
      alert(`Voice parse failed: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const sampleChips = [
    '2 roti, 1 katori moong dal, chaas',
    'do aloo paratha makkhan ke saath aur ek cup masala chai',
    '1 bowl curd rice and roasted makhana'
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex flex-col justify-end">
      <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 size={18} className="text-[#D96B27]" />
            <h3 className="font-bold text-sm text-[#1B3830]">
              Hinglish & English Voice Meal Logger
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white text-gray-500 hover:text-black flex items-center justify-center shadow-xs"
          >
            <X size={15} />
          </button>
        </div>

        {/* Listening / Microphone CTA */}
        <div className="bg-white p-5 rounded-2xl border border-[#1B3830]/10 shadow-xs text-center space-y-3">
          {speechSupported ? (
            <div className="relative inline-block">
              {isListening && (
                <div className="absolute inset-0 rounded-full bg-[#D96B27] animate-ping opacity-40 scale-125" />
              )}
              <button
                onClick={toggleListening}
                className={`w-18 h-18 rounded-full flex items-center justify-center text-white transition-all shadow-md relative z-10 active:scale-95 ${
                  isListening
                    ? 'bg-[#D96B27]'
                    : 'bg-[#2F5D50] hover:bg-[#1B3830]'
                }`}
              >
                {isListening ? <MicOff size={28} /> : <Mic size={28} />}
              </button>
            </div>
          ) : (
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
              <MicOff size={24} />
            </div>
          )}

          <div>
            <h4 className="text-xs font-bold text-[#1B3830]">
              {isListening ? 'Listening in Hindi & English...' : 'Tap Mic to Speak Meal'}
            </h4>
            <p className="text-[11px] text-[#1B3830]/65 mt-0.5">
              Say e.g. &ldquo;Do aloo paratha makkhan ke saath aur ek cup chai&rdquo;
            </p>
          </div>

          {recognitionError && (
            <p className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-200">
              {recognitionError}
            </p>
          )}
        </div>

        {/* Transcript Input / Edit Field */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-[#1B3830]/80">
            Detected Transcript (Editable):
          </label>
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Speak above or type your dishes here..."
            className="w-full p-2.5 bg-white rounded-xl border border-[#1B3830]/15 text-xs text-[#1B3830] focus:outline-none focus:border-[#2F5D50]"
          />
        </div>

        {/* Quick Example Chips */}
        <div className="space-y-1">
          <span className="text-[10px] font-semibold text-[#1B3830]/60 block">
            Or tap a popular Indian meal sample:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sampleChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setTranscript(chip);
                  handleProcessTranscript(chip);
                }}
                className="text-[10px] bg-white hover:bg-[#E7EFEA] text-[#2F5D50] font-medium px-2 py-1 rounded-lg border border-[#2F5D50]/20 text-left transition-colors"
              >
                &ldquo;{chip}&rdquo;
              </button>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={() => handleProcessTranscript()}
          disabled={isSubmitting || !transcript.trim()}
          className="w-full py-3 bg-[#2F5D50] hover:bg-[#1B3830] disabled:bg-gray-300 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all"
        >
          {isSubmitting ? (
            <span>Extracting Dishes & Portions...</span>
          ) : (
            <>
              <Sparkles size={14} />
              <span>Parse & Open Thali Analyzer</span>
              <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
