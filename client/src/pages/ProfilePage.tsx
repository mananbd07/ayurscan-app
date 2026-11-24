import React, { useState, useEffect } from 'react';
import {
  User,
  Sparkles,
  MapPin,
  Award,
  ShieldCheck,
  AlertCircle,
  LogIn,
  LogOut,
  UserPlus,
  Target
} from 'lucide-react';
import type { UserRecord, AvatarStateRecord, AuthMeResponse } from '../types';
import { getAuthMe, login, signup, logout } from '../lib/api';
import { PrakritiQuiz } from '../components/PrakritiQuiz';

export const ProfilePage: React.FC = () => {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [avatar, setAvatar] = useState<AvatarStateRecord | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Auth form modal state
  const [authMode, setAuthMode] = useState<'login' | 'signup' | null>(null);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [city, setCity] = useState<string>('Jaipur');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  // Quiz Modal State
  const [showQuiz, setShowQuiz] = useState<boolean>(false);

  const fetchProfile = async () => {
    try {
      const res = await getAuthMe();
      setIsAuthenticated(res.authenticated);
      setUser(res.user);
      setAvatar(res.avatar_state);
    } catch (err) {
      console.warn('Profile fetch error:', err);
    } finally {
      setLoading(false);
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
      fetchProfile();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const prakritiPrimary = user?.prakriti_primary || 'balanced';
  const vataScore = user?.vata_score ?? 33;
  const pittaScore = user?.pitta_score ?? 33;
  const kaphaScore = user?.kapha_score ?? 34;

  return (
    <div className="space-y-4 pb-28 pt-2">
      {/* Account / User Header Card */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#2F5D50] to-[#80B89D] text-white flex items-center justify-center text-lg font-bold shadow-xs">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AY'}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold text-[#1B3830]">
                  {user?.name || 'AyurScan Guest'}
                </h2>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                    isAuthenticated
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-[#FAF6F0] text-[#2F5D50] border-[#2F5D50]/20'
                  }`}
                >
                  {isAuthenticated ? 'Member' : 'Guest'}
                </span>
              </div>
              <p className="text-xs text-[#1B3830]/60 flex items-center gap-1 mt-0.5">
                <MapPin size={12} className="text-[#D96B27]" />
                <span>{user?.city || 'Jaipur, Rajasthan'}</span>
              </p>
            </div>
          </div>

          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="p-2 text-xs text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center gap-1 font-semibold"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#2F5D50] bg-[#FAF6F0] hover:bg-[#E7EFEA] rounded-xl border border-[#2F5D50]/20"
              >
                Log In
              </button>
              <button
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                }}
                className="px-2.5 py-1.5 text-xs font-bold text-white bg-[#2F5D50] hover:bg-[#1B3830] rounded-xl shadow-xs"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

        {/* Nutritional Target & Baseline Grid */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1B3830]/5 text-xs">
          <div className="bg-[#FAF6F0] p-2.5 rounded-2xl flex items-center gap-2">
            <Target size={16} className="text-[#2F5D50]" />
            <div>
              <span className="text-[10px] text-[#1B3830]/60 block">Daily Target</span>
              <strong className="text-xs text-[#1B3830]">
                {user?.daily_calorie_target || 2000} kcal
              </strong>
            </div>
          </div>

          <div className="bg-[#FAF6F0] p-2.5 rounded-2xl flex items-center gap-2">
            <Sparkles size={16} className="text-[#D96B27]" />
            <div>
              <span className="text-[10px] text-[#1B3830]/60 block">Vitality (Ojas)</span>
              <strong className="text-xs text-[#D96B27]">
                {avatar?.ojas_score ?? 72}/100
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Prakriti Constitution Card */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-[#D96B27]" />
            <h3 className="font-bold text-sm text-[#1B3830]">Your Ayurvedic Prakriti</h3>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#E7EFEA] text-[#2F5D50] capitalize">
            {prakritiPrimary} Dominant
          </span>
        </div>

        {/* Dosha Progress Bars */}
        <div className="space-y-2 text-xs">
          <div>
            <div className="flex justify-between font-semibold mb-0.5 text-[11px]">
              <span className="text-[#6B5B95]">Vata (Air & Space)</span>
              <span>{vataScore}%</span>
            </div>
            <div className="w-full bg-[#FAF6F0] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#6B5B95] h-full rounded-full transition-all duration-500"
                style={{ width: `${vataScore}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold mb-0.5 text-[11px]">
              <span className="text-[#D96B27]">Pitta (Fire & Water)</span>
              <span>{pittaScore}%</span>
            </div>
            <div className="w-full bg-[#FAF6F0] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#D96B27] h-full rounded-full transition-all duration-500"
                style={{ width: `${pittaScore}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold mb-0.5 text-[11px]">
              <span className="text-[#2F5D50]">Kapha (Earth & Water)</span>
              <span>{kaphaScore}%</span>
            </div>
            <div className="w-full bg-[#FAF6F0] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#2F5D50] h-full rounded-full transition-all duration-500"
                style={{ width: `${kaphaScore}%` }}
              />
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowQuiz(true)}
          className="w-full py-2.5 bg-[#FAF6F0] hover:bg-[#E7EFEA] text-[#2F5D50] text-xs font-bold rounded-xl border border-[#2F5D50]/20 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Sparkles size={14} />
          <span>Retake 60-Sec Prakriti Assessment</span>
        </button>
      </div>

      {/* Ayurvedic Wellness & Medical Disclaimer */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 space-y-2">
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
        <p>Holistic Indian Food & Body Energy Guide</p>
      </div>

      {/* Auth Modal (Login / Signup) */}
      {authMode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full p-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#1B3830]">
                {authMode === 'signup' ? 'Create AyurScan Account' : 'Welcome Back to AyurScan'}
              </h3>
              <button
                onClick={() => setAuthMode(null)}
                className="text-gray-500 hover:text-black text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 bg-white rounded-xl border border-[#1B3830]/15 focus:outline-none focus:border-[#2F5D50]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 bg-white rounded-xl border border-[#1B3830]/15 focus:outline-none focus:border-[#2F5D50]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-2.5 bg-white rounded-xl border border-[#1B3830]/15 focus:outline-none focus:border-[#2F5D50]"
                />
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                    City (for seasonal Ritucharya)
                  </label>
                  <input
                    type="text"
                    placeholder="Jaipur, Delhi, Bengaluru..."
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-2.5 bg-white rounded-xl border border-[#1B3830]/15 focus:outline-none focus:border-[#2F5D50]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 bg-[#2F5D50] hover:bg-[#1B3830] text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-98"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authMode === 'signup'
                  ? 'Sign Up & Save Meals'
                  : 'Log In'}
              </button>

              <div className="text-center pt-1 text-[11px] text-[#1B3830]/70">
                {authMode === 'signup' ? (
                  <span>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="font-bold text-[#2F5D50] hover:underline"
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
                      className="font-bold text-[#2F5D50] hover:underline"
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

      {/* Prakriti Quiz Modal */}
      {showQuiz && (
        <PrakritiQuiz
          onClose={() => setShowQuiz(false)}
          onQuizComplete={(res) => {
            setUser(res.user);
            setAvatar(res.avatar_state);
          }}
        />
      )}
    </div>
  );
};
