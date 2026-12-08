import React, { useState } from 'react';
import { ShieldCheck, ArrowRight, KeyRound, Cloud, CloudOff } from 'lucide-react';
import type { AssistantProfile } from '../types/clinical';

interface ClinicAccessGateProps {
  expectedDoctorPin: string;
  assistants: AssistantProfile[];
  onUnlockAssistant: (assistantId: string) => void;
  onUnlockDoctor: () => void;
  cloudUserEmail?: string | null;
  cloudSyncing?: boolean;
  cloudError?: string | null;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
}

export const ClinicAccessGate: React.FC<ClinicAccessGateProps> = ({
  expectedDoctorPin,
  assistants,
  onUnlockAssistant,
  onUnlockDoctor,
  cloudUserEmail,
  cloudSyncing,
  cloudError,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const attemptLogin = (candidate: string) => {
    const trimmed = candidate.trim();
    if (trimmed.length < 4) {
      setError('Enter your 4-digit staff login code or Doctor PIN.');
      return;
    }

    if (trimmed === expectedDoctorPin) {
      setError('');
      onUnlockDoctor();
      return;
    }

    const matchedAssistant = assistants.find((ast) => ast.pin === trimmed);
    if (matchedAssistant) {
      setError('');
      onUnlockAssistant(matchedAssistant.id);
      return;
    }

    setError('Unrecognized 4-digit code. Check with your doctor or admin.');
  };

  const handleCodeChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setCode(digits);
    if (error) setError('');

    if (digits.length === 4) {
      if (digits === expectedDoctorPin) {
        onUnlockDoctor();
        return;
      }
      const matched = assistants.find((ast) => ast.pin === digits);
      if (matched) {
        onUnlockAssistant(matched.id);
        return;
      }
      setError('Unrecognized 4-digit code. Try again.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    attemptLogin(code);
  };

  const usingDefaultCodes =
    expectedDoctorPin === '1234' &&
    assistants.some((a) => ['1001', '1002', '1003', '1004'].includes(a.pin));

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
      <div className="w-full max-w-md studio-card rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#1E4D42] text-[#F8F6F1] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1C2421] tracking-tight">
              ChartProof
            </h1>
            <p className="text-xs text-[#5A635E]">Quick 4-Digit Code Sign-In</p>
          </div>
        </div>

        <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-800">Zero-PHI Architecture:</strong>{' '}
          Never enter patient names, DOB, phone numbers, or chart IDs.
        </div>

        {/* Multi-Computer Cloud Sync Strip */}
        <div className="mb-5 p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
          {cloudUserEmail ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-emerald-800">
                    {cloudSyncing ? 'Syncing Clinic Cloud...' : 'Clinic Cloud Synced'}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    {cloudUserEmail}
                  </div>
                </div>
              </div>
              {onSignOutGoogle && (
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded border border-slate-300 bg-white cursor-pointer shrink-0"
                >
                  Sign Out
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CloudOff className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-700">
                  Multi-Computer Cloud Sync (Supplies &amp; Dr Review)
                </span>
              </div>
              {onSignInGoogle && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={cloudSyncing}
                  className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {cloudSyncing
                    ? 'Connecting to Google...'
                    : 'Sign in with Google to Sync Clinic'}
                </button>
              )}
            </div>
          )}
          {cloudError && (
            <p className="text-[11px] font-medium text-red-600" role="alert">
              {cloudError}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="quick-code-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Staff Login Code or Doctor PIN
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="quick-code-input"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="4-digit code"
                className="w-full pl-10 pr-4 py-3 text-center text-lg font-mono tracking-[0.55em] bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 placeholder:text-sm placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 tabular-nums"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Signs in automatically on your 4th digit and opens your workspace.
            </p>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {usingDefaultCodes && !cloudUserEmail && (
          <p className="mt-5 text-xs text-slate-400 text-center">
            First-time setup codes — Assistants: <span className="font-mono text-slate-600">1001–1004</span> · Doctor:{' '}
            <span className="font-mono text-slate-600">1234</span> (change in Settings)
          </p>
        )}
      </div>
    </div>
  );
};
