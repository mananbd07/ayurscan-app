import React, { useRef } from 'react';
import { X, Download, Share2, Sparkles, Flame, ShieldCheck } from 'lucide-react';
import type { AvatarStateRecord, UserRecord } from '../types';

interface ShareCardModalProps {
  user: UserRecord | null;
  avatar: AvatarStateRecord | null;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  user,
  avatar,
  onClose
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const userName = user?.name || 'Ayurvedic Explorer';
  const prakriti = user?.prakriti_primary || 'balanced';
  const ojas = avatar?.ojas_score ?? 75;
  const streak = avatar?.healthy_streak_days ?? 1;
  const aura = avatar?.thermal_aura || 'balanced';

  const handleDownload = () => {
    // Generate high-res image via canvas
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 750;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 750);
    grad.addColorStop(0, '#2F5D50');
    grad.addColorStop(1, '#1B3830');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 750);

    // Border
    ctx.strokeStyle = '#D96B27';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 560, 710);

    // Header Tagline
    ctx.fillStyle = '#D96B27';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AYURSCAN • AYURVEDIC AHARA INTELLIGENCE', 300, 70);

    // User Name
    ctx.fillStyle = '#FAF6F0';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(userName, 300, 120);

    // Prakriti Pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.roundRect(200, 140, 200, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#FAF6F0';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${prakriti.toUpperCase()} CONSTITUTION`, 300, 162);

    // Avatar Orb in Center
    ctx.beginPath();
    ctx.arc(300, 290, 80, 0, Math.PI * 2);
    ctx.fillStyle = aura === 'hot' ? '#D96B27' : aura === 'cool' ? '#2B7A8B' : '#80B89D';
    ctx.fill();

    ctx.font = '64px sans-serif';
    ctx.fillText(aura === 'hot' ? '🔥' : aura === 'cool' ? '❄️' : '🧘‍♂️', 300, 310);

    // Ojas Score Card
    ctx.fillStyle = '#FAF6F0';
    ctx.roundRect(60, 410, 480, 160, 20);
    ctx.fill();

    ctx.fillStyle = '#1B3830';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Weekly Ayurvedic Balance', 90, 450);

    ctx.font = '15px sans-serif';
    ctx.fillText(`Vitality (Ojas): ${ojas} / 100`, 90, 485);
    ctx.fillText(`Thermal Aura: ${aura.toUpperCase()}`, 90, 515);
    ctx.fillText(`Healthy Eating Streak: ${streak} Days`, 90, 545);

    // Footer
    ctx.fillStyle = '#FAF6F0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scanned & Balanced with AyurScan App', 300, 640);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(250, 246, 240, 0.7)';
    ctx.fillText('Pure Indian Nutrition • Zero Viruddha Ahara Clashes', 300, 665);

    // Download trigger
    const link = document.createElement('a');
    link.download = `ayurscan-${userName.toLowerCase().replace(/\s+/g, '-')}-card.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `My Ayurvedic Health Card — ${userName}`,
          text: `I have maintained an Ojas score of ${ojas}/100 and a ${streak}-day healthy eating streak with AyurScan!`,
          url: window.location.origin
        });
      } catch {
        // user cancelled
      }
    } else {
      handleDownload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex flex-col justify-end">
      <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2F5D50]">
            <Sparkles size={16} />
            <span>Shareable Health Card</span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white text-gray-500 hover:text-black flex items-center justify-center shadow-xs"
          >
            <X size={15} />
          </button>
        </div>

        {/* Visual Preview Card */}
        <div
          ref={cardRef}
          className="bg-gradient-to-b from-[#2F5D50] to-[#1B3830] text-[#FAF6F0] rounded-2xl p-5 shadow-lg space-y-4 text-center border-2 border-[#D96B27]/40 relative overflow-hidden"
        >
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#D96B27] uppercase">
              AyurScan • Weekly Vitality
            </span>
            <h3 className="text-xl font-extrabold text-[#FAF6F0] mt-0.5">{userName}</h3>
            <span className="inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-[#FAF6F0] capitalize">
              {prakriti} Constitution
            </span>
          </div>

          <div className="w-20 h-20 rounded-full bg-white/10 mx-auto flex items-center justify-center text-3xl shadow-inner border border-white/20">
            {aura === 'hot' ? '🔥' : aura === 'cool' ? '❄️' : '🧘‍♂️'}
          </div>

          <div className="bg-white text-[#1B3830] p-3 rounded-xl text-left space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-600">Vitality (Ojas):</span>
              <strong className="text-[#2F5D50]">{ojas}/100</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Thermal Aura:</span>
              <strong className="capitalize">{aura}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Healthy Streak:</span>
              <strong>{streak} Days</strong>
            </div>
          </div>

          <p className="text-[10px] text-white/70">
            Balanced Ahara • Zero Viruddha Food Clashes • ayurscan.app
          </p>
        </div>

        {/* Share & Download Buttons */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            onClick={handleDownload}
            className="py-3 bg-[#FAF6F0] hover:bg-[#E7EFEA] text-[#2F5D50] border border-[#2F5D50]/30 font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
          >
            <Download size={15} />
            <span>Download PNG</span>
          </button>
          <button
            onClick={handleShare}
            className="py-3 bg-[#D96B27] hover:bg-[#C25A1D] text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5"
          >
            <Share2 size={15} />
            <span>Share Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
