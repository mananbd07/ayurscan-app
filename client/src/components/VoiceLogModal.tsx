import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Sparkles, X, ArrowRight, Volume2 } from 'lucide-react';
import type { ScanFoodResponse } from '../types';
import { logVoiceMeal } from '../lib/api';
import { useToast } from './Toast';

interface VoiceLogModalProps {
  onClose: () => void;
  onVoiceScanComplete: (res: ScanFoodResponse) => void;
}

export const VoiceLogModal: React.FC<VoiceLogModalProps> = ({
  onClose,
  onVoiceScanComplete
}) => {
  const toast = useToast();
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
      recognition.lang = 'en-IN';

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
        if (event.error !== 'no-speech') {
          setRecognitionError(`Microphone notice: ${event.error}. You can also type below.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch {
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
      toast.warning(`Voice parse failed: ${msg}`);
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
    <div
      className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full p-5 space-y-4 shadow-2xl border border-[#E6DFD3] animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 size={18} className="text-[#C85A28]" />
            <h3 className="font-serif-editorial font-semibold text-base text-[#17332A]">
              Hinglish &amp; English Voice Logger
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice logger"
            className="w-8 h-8 rounded-full bg-white text-[#5E7467] hover:text-[#17332A] flex items-center justify-center border border-[#E6DFD3] active:scale-95"
          >
            <X size={15} />
          </button>
        </div>

        <div className="bg-white p-5 rounded-[24px] border border-[#E6DFD3] shadow-xs text-center space-y-3">
          {speechSupported ? (
            <div className="relative inline-block">
              {isListening && (
                <div className="absolute inset-0 rounded-full bg-[#C85A28] animate-ping opacity-35 scale-125" />
              )}
              <button
                type="button"
                onClick={toggleListening}
                className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all shadow-md relative z-10 active:scale-95 ${
                  isListening ? 'bg-[#C85A28]' : 'bg-[#17332A] hover:bg-[#234a3e]'
                }`}
              >
                {isListening ? <MicOff size={26} /> : <Mic size={26} />}
              </button>
            </div>
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#FDF6E7] text-[#9E6E1B] flex items-center justify-center mx-auto">
              <MicOff size={24} />
            </div>
          )}

          <div>
            <h4 className="text-xs font-bold text-[#17332A]">
              {isListening ? 'Listening in Hindi & English...' : 'Tap Mic to Speak Meal'}
            </h4>
            <p className="text-[11px] text-[#5E7467] mt-0.5">
              e.g. &ldquo;do aloo paratha makkhan ke saath aur ek cup masala chai&rdquo;
            </p>
          </div>

          {recognitionError && (
            <p className="text-[11px] text-[#9E6E1B] bg-[#FDF6E7] p-2 rounded-xl border border-[#B88326]/30">
              {recognitionError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-[#17332A]">
            Spoken or Typed Meal (Editable)
          </label>
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Speak above or type your Indian dishes here..."
            className="w-full p-3 bg-white rounded-2xl border border-[#E6DFD3] text-xs text-[#17332A] focus:outline-none focus:border-[#17332A]"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5E7467] block">
            1-Tap Hinglish Samples
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sampleChips.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTranscript(chip);
                  handleProcessTranscript(chip);
                }}
                className="text-[11px] bg-white hover:bg-[#EDF4F0] text-[#17332A] font-medium px-2.5 py-1.5 rounded-full border border-[#E6DFD3] text-left active:scale-[0.98]"
              >
                &ldquo;{chip}&rdquo;
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleProcessTranscript()}
          disabled={isSubmitting || !transcript.trim()}
          className="w-full py-3.5 bg-[#17332A] hover:bg-[#234a3e] disabled:bg-gray-300 text-[#F6F1E9] font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          {isSubmitting ? (
            <span>Parsing Hinglish Meal...</span>
          ) : (
            <>
              <Sparkles size={14} className="text-[#C85A28]" />
              <span>Parse &amp; Open Meal Analyzer</span>
              <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
