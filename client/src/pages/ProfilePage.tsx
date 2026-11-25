import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  MapPin,
  Award,
  ShieldCheck,
  AlertCircle,
  LogOut,
  Target,
  SlidersHorizontal,
  Wind,
  Flame,
  Droplets
} from 'lucide-react';
import type { UserRecord, AvatarStateRecord, AuthMeResponse } from '../types';
import { getAuthMe, login, signup, logout, submitPrakritiQuiz } from '../lib/api';
import { PrakritiQuiz } from '../components/PrakritiQuiz';
import { ProfileCardsSkeleton } from '../components/Skeletons';
import { useToast } from '../components/Toast';

interface ProfilePageProps {
  onAuthChange?: (user: UserRecord | null, avatar: AvatarStateRecord | null) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ onAuthChange }) => {
  const toast = useToast();
  const [loadingProfile, setLoadingProfile] = useState<boolean>(true);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [avatar, setAvatar] = useState<AvatarStateRecord | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const [authMode, setAuthMode] = useState<'login' | 'signup' | null>(null);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [city, setCity] = useState<string>('Jaipur');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  const [prefCity, setPrefCity] = useState<string>('Jaipur');
  const [prefCalories, setPrefCalories] = useState<number>(2000);
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);
  const [showQuiz, setShowQuiz] = useState<boolean>(false);

  const fetchProfile = async () => {
    try {
      const res = await getAuthMe();
      setIsAuthenticated(res.authenticated);
      setUser(res.user);
      setAvatar(res.avatar_state);
      if (res.user) {
        setPrefCity(res.user.city || 'Jaipur');
        setPrefCalories(res.user.daily_calorie_target || 2000);
      }
      if (onAuthChange) onAuthChange(res.user, res.avatar_state);
    } catch (err) {
      console.warn('Profile fetch error:', err);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    try {
      let res: AuthMeResponse;
      if (authMode === 'signup') {
        res = await signup({ name, email, password, city });
      } else {
        res = await login({ email, password });
      }

      setIsAuthenticated(res.authenticated);
      setUser(res.user);
      setAvatar(res.avatar_state);
      if (res.user) {
        setPrefCity(res.user.city || 'Jaipur');
        setPrefCalories(res.user.daily_calorie_target || 2000);
      }
      if (onAuthChange) onAuthChange(res.user, res.avatar_state);
      toast.success(
        authMode === 'signup'
          ? 'Welcome to AyurScan — account synced!'
          : 'Signed in cleanly!'
      );
      setAuthMode(null);
      setEmail('');
      setPassword('');
      setName('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setAuthError(msg);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (!confirm('Are you sure you want to log out?')) return;
    try {
      await logout();
      setIsAuthenticated(false);
      setUser(null);
      toast.info('Logged out to guest session.');
      fetchProfile();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const primary = user?.prakriti_primary && user.prakriti_primary !== 'balanced'
        ? user.prakriti_primary
        : 'pitta';
      const res = await submitPrakritiQuiz({
        answers: [primary as 'vata' | 'pitta' | 'kapha'],
        daily_calorie_target: prefCalories,
        city: prefCity
      });
      setUser(res.user);
      setAvatar(res.avatar_state);
      if (onAuthChange) onAuthChange(res.user, res.avatar_state);
      toast.success(`Saved targets (${prefCity}, ${prefCalories} kcal)!`);
    } catch (err) {
      console.warn('Preferences update failed:', err);
      toast.warning('Failed to save targets. Please try again.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const prakritiPrimary = user?.prakriti_primary || 'balanced';
  const vataScore = user?.vata_score ?? 33;
  const pittaScore = user?.pitta_score ?? 33;
  const kaphaScore = user?.kapha_score ?? 34;

  const elementalDoshas = [
    {
      key: 'vata',
      name: 'Vata · Air & Ether',
      desc: 'Movement, nervous rhythm, lightness & variable digestion',
      score: vataScore,
      gradient: 'from-[#38919E] to-[#1F6E7A]',
      badgeCls: 'bg-[#EAF4F6] text-[#1F6E7A] border-[#1F6E7A]/25',
      Icon: Wind
    },
    {
      key: 'pitta',
      name: 'Pitta · Fire & Water',
      desc: 'Metabolic Agni heat, enzymatic transformation & focus',
      score: pittaScore,
      gradient: 'from-[#B88326] to-[#C85A28]',
      badgeCls: 'bg-[#FCF0EB] text-[#C85A28] border-[#C85A28]/25',
      Icon: Flame
    },
    {
      key: 'kapha',
      name: 'Kapha · Earth & Water',
      desc: 'Structure, Ojas immunity, hydration & steady endurance',
      score: kaphaScore,
      gradient: 'from-[#5E7467] to-[#17332A]',
      badgeCls: 'bg-[#EDF4F0] text-[#17332A] border-[#2F5D50]/25',
      Icon: Droplets
    }
  ];

  return (
    <div className="space-y-6 pb-28 lg:pb-10 animate-fade-slide-up">
      {/* Editorial Header */}
      <div className="pt-1">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#5E7467]">
          Personal Constitution &amp; Preferences
        </span>
        <h2 className="font-serif-editorial text-3xl font-semibold text-[#17332A] mt-0.5">
          Prakriti &amp; Account
        </h2>
      </div>

      {loadingProfile ? (
        <ProfileCardsSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Account & Elemental Constitution Cards */}
          <div className="lg:col-span-5 space-y-5">
            {/* Account Card */}
            <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] space-y-4">
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center lg:items-stretch xl:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#17332A] text-[#F6F1E9] flex items-center justify-center font-serif-editorial text-xl font-semibold shadow-sm shrink-0">
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AY'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif-editorial text-lg font-semibold text-[#17332A] leading-tight">
                        {user?.name || 'AyurScan Guest'}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                          isAuthenticated
                            ? 'bg-[#EDF4F0] text-[#17332A] border-[#5E7467]/30'
                            : 'bg-[#F6F1E9] text-[#5E7467] border-[#E6DFD3]'
                        }`}
                      >
                        {isAuthenticated ? 'Member' : 'Guest'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5E7467] flex items-center gap-1 mt-0.5">
                      <MapPin size={12} className="text-[#C85A28]" />
                      <span>{user?.city || 'Jaipur, Rajasthan'}</span>
                    </p>
                  </div>
                </div>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="self-start sm:self-auto px-3 py-1.5 text-xs text-[#C85A28] hover:bg-[#FCF0EB] rounded-full flex items-center gap-1 font-semibold active:scale-95 shrink-0"
                  >
                    <LogOut size={15} />
                    <span>Logout</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setAuthError(null);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#17332A] bg-[#F6F1E9] hover:bg-[#ECE5D8] rounded-full border border-[#E6DFD3] active:scale-95 whitespace-nowrap"
                    >
                      Log In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signup');
                        setAuthError(null);
                      }}
                      className="px-3.5 py-1.5 text-xs font-bold text-[#F6F1E9] bg-[#17332A] hover:bg-[#234a3e] rounded-full shadow-xs active:scale-95 whitespace-nowrap"
                    >
                      Sign Up
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E6DFD3]/70 text-xs">
                <div className="bg-[#F6F1E9] p-3 rounded-2xl flex items-center gap-2.5">
                  <Target size={16} className="text-[#17332A]" />
                  <div>
                    <span className="text-[10px] text-[#5E7467] block font-medium">Daily Target</span>
                    <strong className="text-sm font-bold text-[#17332A] tabular-nums">
                      {user?.daily_calorie_target || 2000} kcal
                    </strong>
                  </div>
                </div>

                <div className="bg-[#F6F1E9] p-3 rounded-2xl flex items-center gap-2.5">
                  <Sparkles size={16} className="text-[#C85A28]" />
                  <div>
                    <span className="text-[10px] text-[#5E7467] block font-medium">Ojas Vitality</span>
                    <strong className="text-sm font-bold text-[#C85A28] tabular-nums">
                      {avatar?.ojas_score ?? 72}/100
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Elemental Prakriti Constitution Cards */}
            <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award size={18} className="text-[#C85A28]" />
                  <h3 className="font-serif-editorial text-lg font-semibold text-[#17332A]">
                    Elemental Constitution
                  </h3>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EDF4F0] text-[#17332A] capitalize border border-[#5E7467]/25">
                  {prakritiPrimary}
                </span>
              </div>

              <div className="space-y-2.5">
                {elementalDoshas.map((d) => {
                  const Icon = d.Icon;
                  return (
                    <div
                      key={d.key}
                      className="bg-[#F6F1E9] p-3 rounded-2xl border border-[#E6DFD3]/75 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${d.badgeCls}`}>
                            <Icon size={14} />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#17332A] block">
                              {d.name}
                            </span>
                            <span className="text-[10px] text-[#5E7467] block leading-snug">
                              {d.desc}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#17332A] tabular-nums shrink-0">
                          {d.score}%
                        </span>
                      </div>
                      <div className="w-full bg-white h-2 rounded-full overflow-hidden border border-[#E6DFD3]/60">
                        <div
                          className={`bg-gradient-to-r ${d.gradient} h-full rounded-full transition-all duration-500`}
                          style={{ width: `${d.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Quiz Launcher, Preferences & Disclaimer */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-gradient-to-br from-[#17332A] to-[#0F221C] text-[#F6F1E9] rounded-[28px] p-6 shadow-lg space-y-4 relative overflow-hidden">
              <div className="absolute -right-12 -bottom-12 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />
              <div className="space-y-1.5 relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C85A28]">
                  Charaka Samhita Assessment
                </span>
                <h3 className="font-serif-editorial text-2xl font-semibold text-[#F6F1E9]">
                  Personalize Your Dosha Engine
                </h3>
                <p className="text-xs text-[#F6F1E9]/80 leading-relaxed max-w-lg">
                  Answer 8 rapid physiological questions to calibrate your food alignment scores, Agni guidance, and Avatar thermal responsiveness.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuiz(true)}
                className="relative z-10 px-5 py-3 bg-[#F6F1E9] hover:bg-white text-[#17332A] font-bold text-xs rounded-full shadow-md inline-flex items-center gap-2 active:scale-[0.98]"
              >
                <Sparkles size={15} className="text-[#C85A28]" />
                <span>Start 60-Second Prakriti Quiz</span>
              </button>
            </div>

            <form
              onSubmit={handleSavePrefs}
              className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] space-y-4"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-[#5E7467]" />
                <h3 className="font-serif-editorial text-lg font-semibold text-[#17332A]">
                  Regional &amp; Calorie Targets
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                    Indian City (Ritucharya Weather)
                  </label>
                  <input
                    type="text"
                    value={prefCity}
                    onChange={(e) => setPrefCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F1E9] rounded-full border border-[#E6DFD3] text-[#17332A] focus:outline-none focus:border-[#17332A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                    Daily Calorie Target (kcal)
                  </label>
                  <input
                    type="number"
                    min={1200}
                    max={4500}
                    step={50}
                    value={prefCalories}
                    onChange={(e) => setPrefCalories(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#F6F1E9] rounded-full border border-[#E6DFD3] text-[#17332A] focus:outline-none focus:border-[#17332A] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPrefs}
                className="px-5 py-2.5 bg-[#17332A] hover:bg-[#234a3e] text-[#F6F1E9] font-bold text-xs rounded-full shadow-xs active:scale-[0.98]"
              >
                {savingPrefs ? 'Saving...' : 'Update Targets'}
              </button>
            </form>

            <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#17332A]">
                <ShieldCheck size={16} className="text-[#17332A]" />
                <span>Ayurvedic Wellness &amp; Medical Disclaimer</span>
              </div>
              <p className="text-xs text-[#5E7467] leading-relaxed">
                AyurScan provides educational nutritional guidance rooted in classical Ayurvedic texts (Charaka Samhita, Ashtanga Hridaya) and ICMR-NIN Indian nutritional databases.
              </p>
              <div className="bg-[#F6F1E9] p-3 rounded-2xl border border-[#E6DFD3] text-[11px] text-[#17332A]/80 flex items-start gap-2 leading-relaxed">
                <AlertCircle size={15} className="text-[#C85A28] shrink-0 mt-0.5" />
                <span>
                  This application does not provide medical diagnoses, treatment, or clinical prescriptions. Always consult a certified Ayurvedic Vaidya or physician for medical conditions.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authMode && (
        <div
          className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setAuthMode(null)}
        >
          <div
            className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E6DFD3] animate-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-xl font-semibold text-[#17332A]">
                {authMode === 'signup' ? 'Create AyurScan Account' : 'Welcome Back'}
              </h3>
              <button
                type="button"
                onClick={() => setAuthMode(null)}
                className="text-[#5E7467] hover:text-[#17332A] text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-2xl bg-[#FCF0EB] text-[#9E4218] text-xs border border-[#C85A28]/30">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-3 bg-white rounded-2xl border border-[#E6DFD3] focus:outline-none focus:border-[#17332A]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-white rounded-2xl border border-[#E6DFD3] focus:outline-none focus:border-[#17332A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3 bg-white rounded-2xl border border-[#E6DFD3] focus:outline-none focus:border-[#17332A]"
                />
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#17332A] mb-1">
                    City (for Ritucharya weather)
                  </label>
                  <input
                    type="text"
                    placeholder="Jaipur, Delhi, Bengaluru..."
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-3 bg-white rounded-2xl border border-[#E6DFD3] focus:outline-none focus:border-[#17332A]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3.5 bg-[#17332A] hover:bg-[#234a3e] text-[#F6F1E9] font-bold text-xs rounded-full shadow-md active:scale-[0.98]"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authMode === 'signup'
                  ? 'Sign Up & Sync Meals'
                  : 'Log In'}
              </button>

              <div className="text-center pt-1 text-[11px] text-[#5E7467]">
                {authMode === 'signup' ? (
                  <span>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="font-bold text-[#17332A] hover:underline"
                    >
                      Log In
                    </button>
                  </span>
                ) : (
                  <span>
                    New to AyurScan?{' '}
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className="font-bold text-[#17332A] hover:underline"
                    >
                      Sign Up
                    </button>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {showQuiz && (
        <PrakritiQuiz
          onClose={() => setShowQuiz(false)}
          onQuizComplete={(res) => {
            setUser(res.user);
            setAvatar(res.avatar_state);
            if (onAuthChange) onAuthChange(res.user, res.avatar_state);
          }}
        />
      )}
    </div>
  );
};
