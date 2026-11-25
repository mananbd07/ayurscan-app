import React, { useState } from 'react';
import { Sparkles, ArrowRight, CheckCircle2, RotateCcw, X } from 'lucide-react';
import type { AuthMeResponse } from '../types';
import { submitPrakritiQuiz } from '../lib/api';
import { useToast } from './Toast';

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
  const toast = useToast();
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
      const kScore = Math.max(0, 100 - (vScore + pScore));
      setResults({ vata: vScore, pitta: pScore, kapha: kScore });
      setCompleted(true);
    }
  };

  const handleSavePrakriti = async () => {
    setIsSubmitting(true);
    try {
      const res = await submitPrakritiQuiz({ answers });
      onQuizComplete(res);
      toast.success('Prakriti saved — Avatar & Food Engine calibrated!');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      toast.warning(`Could not save Prakriti: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentQ = QUESTIONS[currentStep];

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#E6DFD3] animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#17332A] to-[#11261F] text-[#F6F1E9] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#C85A28]" />
            <h3 className="font-serif-editorial font-semibold text-base">
              60-Second Prakriti Assessment
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {!completed ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#5E7467] font-semibold mb-1.5 tabular-nums">
                  <span>Question {currentStep + 1} of {QUESTIONS.length}</span>
                  <span>{Math.round(((currentStep + 1) / QUESTIONS.length) * 100)}%</span>
                </div>
                <div className="flex gap-1 mb-1.5">
                  {QUESTIONS.map((q, idx) => (
                    <span
                      key={q.id}
                      className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                        idx <= currentStep ? 'bg-[#17332A]' : 'bg-[#E6DFD3]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div
                key={currentQ.id}
                className="bg-white p-5 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-3 animate-fade-slide-up"
              >
                <h4 className="font-serif-editorial font-semibold text-base text-[#17332A]">
                  {currentQ.title}
                </h4>
                <div className="space-y-2">
                  {currentQ.options.map((opt) => {
                    const isSelected = answers[currentStep] === opt.dosha;
                    return (
                      <button
                        key={opt.dosha}
                        type="button"
                        onClick={() => handleSelectOption(opt.dosha)}
                        className={`w-full p-3.5 rounded-2xl text-left text-xs transition-all flex items-start gap-2.5 border active:scale-[0.99] ${
                          isSelected
                            ? 'bg-[#EDF4F0] border-[#17332A] text-[#17332A] font-semibold shadow-xs'
                            : 'bg-[#F6F1E9] border-[#E6DFD3]/70 text-[#17332A]/85 hover:bg-white'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full border border-[#17332A] flex items-center justify-center mt-0.5 shrink-0">
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#17332A]" />}
                        </span>
                        <span className="leading-relaxed">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {currentStep > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="text-xs text-[#5E7467] hover:text-[#17332A] font-semibold active:scale-95"
                >
                  ← Previous Question
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4 animate-fade-slide-up">
              <div className="bg-white p-5 rounded-[24px] border border-[#E6DFD3] shadow-xs text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#EDF4F0] text-[#17332A] flex items-center justify-center mx-auto">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 className="font-serif-editorial text-xl font-semibold text-[#17332A]">
                    Your Constitution Identified
                  </h4>
                  <p className="text-xs text-[#5E7467] mt-0.5">
                    Based on classical Charaka Samhita metabolic &amp; physiological markers
                  </p>
                </div>

                {results && (
                  <div className="space-y-3 text-xs text-left pt-2">
                    <div>
                      <div className="flex justify-between font-bold mb-1 tabular-nums">
                        <span className="text-[#1F6E7A]">Vata (Air &amp; Space)</span>
                        <span>{results.vata}%</span>
                      </div>
                      <div className="w-full bg-[#F6F1E9] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#2B7A8B] to-[#1F6E7A] h-full rounded-full transition-all duration-500"
                          style={{ width: `${results.vata}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1 tabular-nums">
                        <span className="text-[#C85A28]">Pitta (Fire &amp; Water)</span>
                        <span>{results.pitta}%</span>
                      </div>
                      <div className="w-full bg-[#F6F1E9] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#B88326] to-[#C85A28] h-full rounded-full transition-all duration-500"
                          style={{ width: `${results.pitta}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-bold mb-1 tabular-nums">
                        <span className="text-[#17332A]">Kapha (Earth &amp; Water)</span>
                        <span>{results.kapha}%</span>
                      </div>
                      <div className="w-full bg-[#F6F1E9] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#5E7467] to-[#17332A] h-full rounded-full transition-all duration-500"
                          style={{ width: `${results.kapha}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSavePrakriti}
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-[#17332A] hover:bg-[#234a3e] text-[#F6F1E9] font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  {isSubmitting ? (
                    <span>Saving Constitution...</span>
                  ) : (
                    <>
                      <span>Apply Prakriti to Avatar &amp; Food Engine</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCompleted(false);
                    setCurrentStep(0);
                    setAnswers([]);
                  }}
                  className="w-full py-2 text-xs text-[#5E7467] hover:text-[#17332A] font-semibold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>Retake Assessment</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
