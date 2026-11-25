import React from 'react';
import { X, Download, Share2, Sparkles } from 'lucide-react';
import type { AvatarStateRecord, UserRecord } from '../types';
import { getBasePath } from '../lib/api';
import { useToast } from './Toast';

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
  const toast = useToast();
  const userName = user?.name || 'Ayurvedic Explorer';
  const prakriti = user?.prakriti_primary || 'balanced';
  const ojas = avatar?.ojas_score ?? 75;
  const streak = avatar?.healthy_streak_days ?? 0;
  const aura = avatar?.thermal_aura || 'balanced';

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 750;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, 750);
    grad.addColorStop(0, '#17332A');
    grad.addColorStop(1, '#0F221C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 750);

    ctx.strokeStyle = '#C85A28';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 560, 710);

    ctx.fillStyle = '#C85A28';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AYURSCAN · AYURVEDIC BODY & FOOD GUIDE', 300, 70);

    ctx.fillStyle = '#F6F1E9';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(userName, 300, 122);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(190, 144, 220, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#F6F1E9';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${prakriti.toUpperCase()} PRAKRITI`, 300, 165);

    ctx.beginPath();
    ctx.arc(300, 290, 82, 0, Math.PI * 2);
    ctx.fillStyle = aura === 'hot' ? '#C85A28' : aura === 'cool' ? '#1F6E7A' : '#5E7467';
    ctx.fill();

    ctx.font = '62px sans-serif';
    ctx.fillText(aura === 'hot' ? '🔥' : aura === 'cool' ? '❄️' : '🧘‍♂️', 300, 312);

    ctx.fillStyle = '#F6F1E9';
    ctx.beginPath();
    ctx.roundRect(60, 410, 480, 165, 22);
    ctx.fill();

    ctx.fillStyle = '#17332A';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Weekly Ayurvedic Vitality', 90, 450);

    ctx.font = '15px sans-serif';
    ctx.fillText(`Ojas Vitality Score: ${ojas} / 100`, 90, 488);
    ctx.fillText(`Thermal Aura: ${aura.toUpperCase()}`, 90, 518);
    ctx.fillText(`Balanced Streak: ${streak} Days`, 90, 548);

    ctx.fillStyle = '#F6F1E9';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('mananbidawatka.xyz/ayurscan', 300, 645);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(246, 241, 233, 0.7)';
    ctx.fillText('ICMR-NIN Nutrition · Classical Dravyaguna · Viruddha Ahara Guard', 300, 670);

    const link = document.createElement('a');
    link.download = `ayurscan-${userName.toLowerCase().replace(/\s+/g, '-')}-card.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast.success('Vitality card downloaded as PNG!');
  };

  const handleShare = async () => {
    const base = getBasePath();
    const shareUrl = base.startsWith('http')
      ? `${base}/`
      : `${window.location.origin}${base}/`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `My Ayurvedic Vitality Card — ${userName}`,
          text: `My Ojas Vitality score is ${ojas}/100 (${prakriti} Prakriti) on AyurScan!`,
          url: shareUrl
        });
        toast.success('Vitality card shared!');
      } catch {
        // user dismissed share sheet
      }
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      toast.info('Share link copied & downloading card PNG!');
      handleDownload();
    } else {
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-md w-full p-5 space-y-4 shadow-2xl border border-[#E6DFD3] animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#17332A]">
            <Sparkles size={16} className="text-[#C85A28]" />
            <span className="font-serif-editorial text-base">Shareable Vitality Card</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card"
            className="w-8 h-8 rounded-full bg-white text-[#5E7467] hover:text-[#17332A] flex items-center justify-center border border-[#E6DFD3] active:scale-95"
          >
            <X size={15} />
          </button>
        </div>

        <div className="bg-gradient-to-b from-[#17332A] to-[#0F221C] text-[#F6F1E9] rounded-[24px] p-5 shadow-lg space-y-4 text-center border border-[#C85A28]/40">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#C85A28] uppercase">
              AyurScan · Weekly Vitality
            </span>
            <h3 className="font-serif-editorial text-2xl font-semibold text-[#F6F1E9] mt-0.5">
              {userName}
            </h3>
            <span className="inline-block mt-1 text-[11px] font-semibold px-3 py-0.5 rounded-full bg-white/10 text-[#F6F1E9] capitalize">
              {prakriti} Constitution
            </span>
          </div>

          <div className="w-20 h-20 rounded-full bg-white/10 mx-auto flex items-center justify-center text-3xl shadow-inner border border-white/15">
            {aura === 'hot' ? '🔥' : aura === 'cool' ? '❄️' : '🧘‍♂️'}
          </div>

          <div className="bg-[#F6F1E9] text-[#17332A] p-3.5 rounded-2xl text-left space-y-1.5 text-xs">
            <div className="flex justify-between tabular-nums">
              <span className="text-[#5E7467]">Vitality (Ojas)</span>
              <strong className="font-bold">{ojas} / 100</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5E7467]">Thermal Aura</span>
              <strong className="capitalize">{aura}</strong>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#5E7467]">Balanced Streak</span>
              <strong>{streak} Days</strong>
            </div>
          </div>

          <p className="text-[10px] text-[#F6F1E9]/65">
            Balanced Ahara · Zero Viruddha Clashes · mananbidawatka.xyz/ayurscan
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <button
            type="button"
            onClick={handleDownload}
            className="py-3 bg-white hover:bg-[#FAF7F2] text-[#17332A] border border-[#E6DFD3] font-bold rounded-full flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="py-3 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold rounded-full shadow-md flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <Share2 size={15} />
            <span>Share Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
