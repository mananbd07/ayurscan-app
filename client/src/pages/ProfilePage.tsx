import React from 'react';
import { User, Sparkles, MapPin, Award, ShieldCheck, HeartHandshake, AlertCircle } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  return (
    <div className="space-y-4 pb-24 pt-2">
      {/* User Header Profile Card */}
      <div className="bg-white rounded-2xl p-4 border border-[#1B3830]/10 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#2F5D50] to-[#80B89D] text-white flex items-center justify-center text-xl font-bold shadow-sm">
            AY
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#1B3830]">AyurScan Guest Explorer</h2>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF6F0] text-[#2F5D50] border border-[#2F5D50]/20">
                Guest
              </span>
            </div>
            <p className="text-xs text-[#1B3830]/60 flex items-center gap-1 mt-0.5">
              <MapPin size={12} className="text-[#D96B27]" />
              <span>Jaipur, Rajasthan (Default City)</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1B3830]/5 text-xs">
          <div className="bg-[#FAF6F0] p-2 rounded-xl">
            <span className="text-[10px] text-[#1B3830]/60 block font-medium">Daily Calorie Target</span>
            <strong className="text-xs text-[#2F5D50]">2,000 kcal</strong>
          </div>
          <div className="bg-[#FAF6F0] p-2 rounded-xl">
            <span className="text-[10px] text-[#1B3830]/60 block font-medium">Active Prakriti State</span>
            <strong className="text-xs text-[#D96B27]">Tridoshic Balanced</strong>
          </div>
        </div>
      </div>

      {/* Task 3 Account & Quiz Preview */}
      <div className="bg-[#FAF6F0] rounded-2xl p-4 border border-[#2F5D50]/20 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2F5D50]">
            <Sparkles size={15} />
            <span>Task 3 Module Preview</span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#2F5D50] text-white px-2 py-0.5 rounded-full">
            Coming in Task 3
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="bg-white p-3 rounded-xl border border-[#1B3830]/10 flex items-start gap-2.5">
            <Award size={18} className="text-[#D96B27] shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-[#1B3830]">18-Question Classical Prakriti Quiz</h4>
              <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
                Assess Vata, Pitta, and Kapha constitution (physical frame, skin temperature, digestion, stress response) with zero AI hallucinations.
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-[#1B3830]/10 flex items-start gap-2.5">
            <User size={18} className="text-[#2F5D50] shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-[#1B3830]">Cloudflare D1 Auth & Session Tokens</h4>
              <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
                Secure password hashing and anonymous-to-authenticated data migration.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Traditional Wellness Disclaimer (Crucial Requirement) */}
      <div className="bg-white rounded-2xl p-4 border border-[#1B3830]/10 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B3830]">
          <ShieldCheck size={16} className="text-[#2F5D50]" />
          <span>Ayurvedic Wellness & Medical Disclaimer</span>
        </div>
        <p className="text-[11px] text-[#1B3830]/75 leading-relaxed">
          AyurScan provides educational nutritional guidance rooted in classical Ayurvedic texts (Charaka Samhita, Ashtanga Hridaya) and ICMR-NIN nutritional databases.
        </p>
        <div className="bg-[#FAF6F0] p-2.5 rounded-xl border border-[#1B3830]/5 text-[10px] text-[#1B3830]/70 flex items-start gap-2 leading-relaxed">
          <AlertCircle size={14} className="text-[#D96B27] shrink-0 mt-0.5" />
          <span>
            This application does not provide medical diagnoses, treatment, or prescription for clinical diseases. Always consult a certified Ayurvedic Vaidya or physician for chronic health conditions.
          </span>
        </div>
      </div>

      {/* App Metadata */}
      <div className="text-center text-[11px] text-[#1B3830]/50 space-y-0.5">
        <p>AyurScan v1.0.0 (Cloudflare Workers + Hono + D1 + R2 + React PWA)</p>
        <p>Task 1 Foundation Shell</p>
      </div>
    </div>
  );
};
