import React, { useState } from 'react';
import { Sparkles, ArrowRight, CheckCircle2, RotateCcw, X } from 'lucide-react';
import type { PrakritiType, AuthMeResponse } from '../types';
import { submitPrakritiQuiz } from '../lib/api';

interface PrakritiQuizProps {
  onClose: () => void;
  onQuizComplete: (res: AuthMeResponse) => void;
}

const QUESTIONS = [
  {
    id: 1,
    title: '1. Digestion & Appetite (Agni)',
    options: [
      { dosha: 'vata' as const, text: 'Irregular appetite, prone to bloating, dry constipation or gas.' },
      { dosha: 'pitta' as const, text: 'Sharp intense hunger; irritability or acidity if meals are delayed.' },
      { dosha: 'kapha' as const, text: 'Slow, steady appetite; can easily skip meals, heavy digestion.' }
    ]
  },
  {
    id: 2,
    title: '2. Weather & Temperature Tolerance',
    options: [
      { dosha: 'vata' as const, text: 'Sensitive to cold winds; cold hands and feet, craves sunlight.' },
      { dosha: 'pitta' as const, text: 'Averse to summer heat; perspires quickly, craves cool rooms.' },
      { dosha: 'kapha' as const, text: 'Dislikes damp rainy cold; comfortable in warm, dry weather.' }
    ]
  },
  {
    id: 3,
    title: '3. Physical Frame & Weight',
    options: [
      { dosha: 'vata' as const, text: 'Slender, thin bones, difficulty gaining weight, prominent joints.' },
      { dosha: 'pitta' as const, text: 'Medium athletic build, good muscle tone, stable moderate weight.' },
      { dosha: 'kapha' as const, text: 'Solid, broad shoulders, sturdy bones, gains weight easily.' }
    ]
  },
  {
    id: 4,
    title: '4. Sleep Pattern',
    options: [
      { dosha: 'vata' as const, text: 'Light or restless sleeper, easily awakened by tiny noises.' },
      { dosha: 'pitta' as const, text: 'Moderate 6-7h sound sleep, wake up energized and warm.' },
      { dosha: 'kapha' as const, text: 'Deep, heavy 8-9h sleep, slow and groggy to wake up in mornings.' }
    ]
  },
  {
    id: 5,
    title: '5. Skin & Hair Nature',
    options: [
      { dosha: 'vata' as const, text: 'Dry, rough, thin skin; dry, frizzy or curly hair.' },
      { dosha: 'pitta' as const, text: 'Warm, soft, flushed skin; prone to acne/rashes, early graying/thinning.' },
      { dosha: 'kapha' as const, text: 'Thick, cool, unctuous/oily skin; lustrous, wavy, thick dark hair.' }
    ]
  },
  {
    id: 6,
    title: '6. Mental Pace & Thinking',
    options: [
      { dosha: 'vata' as const, text: 'Quick thinker, creative, enthusiastic, mind jumps between ideas.' },
      { dosha: 'pitta' as const, text: 'Sharp, analytical, goal-driven, precise, organized decision maker.' },
      { dosha: 'kapha' as const, text: 'Calm, patient, thoughtful, excellent long-term memory.' }
    ]
  },
  {
    id: 7,
    title: '7. Reaction to Stress',
    options: [
      { dosha: 'vata' as const, text: 'Anxiety, worry, overthinking, nervous exhaustion.' },
      { dosha: 'pitta' as const, text: 'Impatience, irritability, sharp temper, frustration.' },
      { dosha: 'kapha' as const, text: 'Emotional withdrawal, procrastination, stubborn resistance.' }
    ]
  },
  {
    id: 8,
    title: '8. Natural Food Preferences',
    options: [
      { dosha: 'vata' as const, text: 'Warm, unctuous meals, hot soups, khichdi with ghee, sweet & salty.' },
      { dosha: 'pitta' as const, text: 'Cooling drinks, sweet fruits, salads, mild spices, hates fiery hot chilies.' },
      { dosha: 'kapha' as const, text: 'Pungent, spicy curries, dry roasted snacks, hot black coffee.' }
    ]
  }
];

export const PrakritiQuiz: React.FC<PrakritiQuizProps> = ({ onClose, onQuizComplete }) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [answers, setAnswers] = useState<('vata' | 'pitta' | 'kapha')[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [completed, setCompleted] = useState<boolean>(false);
  const [results, setResults] = useState<{ vata: number; pitta: number; kapha: number } | null>(null);

  const handleSelectOption = (dosha: 'vata' | 'pitta' | 'kapha') => {
    const updated = [...answers];
    updated[currentStep] = dosha;
    setAnswers(updated);

    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Calculate breakdown
      let v = 0;
      let p = 0;
      let k = 0;
      for (const a of updated) {
        if (a === 'vata') v++;
        else if (a === 'pitta') p++;
        else if (a === 'kapha') k++;
      }
      const total = v + p + k || 1;
      const vScore = Math.round((v / total) * 100);
      const pScore = Math.round((p / total) * 100);
      const kScore = 100 - (vScore + pScore);
      setResults({ vata: vScore, pitta: pScore, kapha: kScore });
      setCompleted(true);
    }
  };

  const handleSavePrakriti = async () => {
    setIsSubmitting(true);
    try {
      const res = await submitPrakritiQuiz({ answers });
      onQuizComplete(res);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      alert(`Could not save Prakriti: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentQ = QUESTIONS[currentStep];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
      <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="px-4 py-3 bg-[#2F5D50] text-[#FAF6F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#D96B27]" />
            <h3 className="font-bold text-sm">60-Second Classical Prakriti Assessment</h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-4 overflow-y-auto space-y-4">
          {!completed ? (
            <div className="space-y-4">
              {/* Progress bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-[#1B3830]/70 mb-1">
                  <span>Question {currentStep + 1} of {QUESTIONS.length}</span>
                  <span>{Math.round(((currentStep + 1) / QUESTIONS.length) * 100)}%</span>
                </div>
                <div className="w-full bg-[#1B3830]/10 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#2F5D50] h-full transition-all duration-300 rounded-full"
                    style={{ width: `${((currentStep + 1) / QUESTIONS.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question Box */}
              <div className="bg-white p-4 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-3">
                <h4 className="font-bold text-sm text-[#1B3830]">{currentQ.title}</h4>
                <div className="space-y-2">
                  {currentQ.options.map((opt) => {
                    const isSelected = answers[currentStep] === opt.dosha;
                    return (
                      <button
                        key={opt.dosha}
                        onClick={() => handleSelectOption(opt.dosha)}
                        className={`w-full p-3 rounded-xl text-left text-xs transition-all flex items-start gap-2.5 border ${
                          isSelected
                            ? 'bg-[#E7EFEA] border-[#2F5D50] text-[#1B3830] font-semibold'
                            : 'bg-[#FAF6F0] border-transparent text-[#1B3830]/80 hover:bg-white'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full border border-[#2F5D50] flex items-center justify-center mt-0.5 shrink-0">
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#2F5D50]" />}
                        </span>
                        <span className="leading-snug">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Back / Navigation */}
              {currentStep > 0 && (
                <button
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="text-xs text-[#1B3830]/60 hover:text-[#1B3830] font-semibold"
                >
                  ← Previous Question
                </button>
              )}
            </div>
          ) : (
            /* Results View */
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="bg-white p-4 rounded-2xl border border-[#1B3830]/10 shadow-xs text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#E7EFEA] text-[#2F5D50] flex items-center justify-center mx-auto">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-[#1B3830]">
                    Your Constitution Identified
                  </h4>
                  <p className="text-xs text-[#1B3830]/70 mt-0.5">
                    Based on classical Charaka Samhita physical and metabolic traits
                  </p>
                </div>

                {/* Dosha Breakdown Bars */}
                {results && (
                  <div className="space-y-2 text-xs text-left pt-2">
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#6B5B95]">Vata (Air & Ether)</span>
                        <span>{results.vata}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#6B5B95] h-full rounded-full"
                          style={{ width: `${results.vata}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#D96B27]">Pitta (Fire & Water)</span>
                        <span>{results.pitta}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#D96B27] h-full rounded-full"
                          style={{ width: `${results.pitta}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#2F5D50]">Kapha (Earth & Water)</span>
                        <span>{results.kapha}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#2F5D50] h-full rounded-full"
                          style={{ width: `${results.kapha}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  onClick={handleSavePrakriti}
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-[#2F5D50] hover:bg-[#1B3830] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all"
                >
                  {isSubmitting ? (
                    <span>Saving to Profile...</span>
                  ) : (
                    <>
                      <span>Apply Prakriti to Avatar & Meal Engine</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setCompleted(false);
                    setCurrentStep(0);
                    setAnswers([]);
                  }}
                  className="w-full py-2.5 text-xs text-[#1B3830]/70 hover:text-[#1B3830] font-semibold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>Retake Quiz</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
