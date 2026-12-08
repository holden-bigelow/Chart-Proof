import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { ClinicSettings, DrQueueItem } from '../types/clinical';
import { formatAssistantSignature } from '../utils/noteGenerator';
import { detectPhiTypes } from '../utils/phiGuard';

export interface DoctorAuditGap {
  id: string;
  pillar: 'diagnostics' | 'consent' | 'procedure' | 'postOp';
  severity: 'critical' | 'recommended' | 'polish';
  title: string;
  whyItMatters: string;
  question: string;
  quickPicks: string[];
  allowMulti: boolean;
}

export interface DoctorAuditResult {
  defensibilityScore: number;
  verdictSummary: string;
  pillarScores: {
    diagnostics: number;
    consent: number;
    procedure: number;
    postOp: number;
  };
  gaps: DoctorAuditGap[];
  consistencyWarnings: string[];
  alreadyStrong: string[];
}

interface DoctorReviewWorkspaceProps {
  queueItem: DrQueueItem;
  settings: ClinicSettings;
  isDoctorAdmin: boolean;
  onRequestDoctorUnlock: () => void;
  onUpdateQueueNote: (newNote: string) => void;
  onUpdateAuditScore: (score: number, critique: string) => void;
  onToggleQueueFinalized: () => void;
  onEditInBuilder: () => void;
}

const STYLE_LABELS = [
  'Crisp Operative Narrative',
  'Structured Charting Flow',
  'Medicolegal Precision',
  'Chairside Conversational Pro',
  'Executive Clinical Summary',
];

export const DoctorReviewWorkspace: React.FC<DoctorReviewWorkspaceProps> = ({
  queueItem,
  settings,
  isDoctorAdmin,
  onRequestDoctorUnlock,
  onUpdateQueueNote,
  onUpdateAuditScore,
  onToggleQueueFinalized,
  onEditInBuilder,
}) => {
  const [noteDraft, setNoteDraft] = useState(queueItem.fullNote);
  const [audit, setAudit] = useState<DoctorAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [hasDoctorRevised, setHasDoctorRevised] = useState(false);

  const [gapAnswers, setGapAnswers] = useState<Record<string, string[]>>({});
  const [customGapInputs, setCustomGapInputs] = useState<Record<string, string>>({});
  const [doctorAddendum, setDoctorAddendum] = useState('');

  const [isCompiling, setIsCompiling] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [styleIndex, setStyleIndex] = useState(0);
  const [activeStyleName, setActiveStyleName] = useState<string | null>(null);
  const [remainingWarnings, setRemainingWarnings] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isFinalized = queueItem.status === 'finalized';
  const hasAutoAuditedRef = useRef<string | null>(null);
  const activeChartIdRef = useRef<string>(queueItem.id);

  // Sync local draft when switching queued charts
  useEffect(() => {
    activeChartIdRef.current = queueItem.id;
    setNoteDraft(queueItem.fullNote);
    setGapAnswers({});
    setCustomGapInputs({});
    setDoctorAddendum('');
    setAudit(null);
    setAuditError(null);
    setCompileError(null);
    setRemainingWarnings([]);
    setActiveStyleName(null);
    setHasDoctorRevised(false);
  }, [queueItem.id]);

  const phiFindings = useMemo(
    () =>
      detectPhiTypes(
        [noteDraft, doctorAddendum, ...Object.values(customGapInputs)].join('\n')
      ),
    [noteDraft, doctorAddendum, customGapInputs]
  );

  const runDoctorAudit = async (targetNote: string, doctorRevised = hasDoctorRevised) => {
    const requestChartId = queueItem.id;
    setIsAuditing(true);
    setAuditError(null);
    try {
      const resp = await fetch('/api/gemini/doctor-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteText: targetNote,
          // Once the Doctor edits or compiles the note, audit ONLY the Doctor's current note so it never argues with older assistant clicks!
          sessionSnapshot: doctorRevised ? null : queueItem.sessionSnapshot,
          provider: queueItem.provider,
        }),
      });
      const data = await resp.json();
      if (activeChartIdRef.current !== requestChartId) return;
      if (!resp.ok) {
        throw new Error(data?.error || 'Medico-legal audit failed.');
      }
      setAudit(data as DoctorAuditResult);
      onUpdateAuditScore(data.defensibilityScore, data.verdictSummary);
    } catch (err) {
      if (activeChartIdRef.current !== requestChartId) return;
      setAuditError(
        err instanceof Error ? err.message : 'Unable to reach Gemini Medico-Legal Auditor.'
      );
    } finally {
      if (activeChartIdRef.current === requestChartId) {
        setIsAuditing(false);
      }
    }
  };

  // Auto-run the Hole Finder once when opening a pending chart (skip finalized charts to save quota)
  useEffect(() => {
    if (isFinalized) return;
    if (hasAutoAuditedRef.current === queueItem.id) return;
    hasAutoAuditedRef.current = queueItem.id;
    void runDoctorAudit(queueItem.fullNote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueItem.id, isFinalized]);

  const toggleQuickPick = (gap: DoctorAuditGap, pick: string) => {
    if (isFinalized) return;
    setGapAnswers((prev) => {
      const existing = prev[gap.id] ?? [];
      if (gap.allowMulti) {
        const next = existing.includes(pick)
          ? existing.filter((p) => p !== pick)
          : [...existing, pick];
        return { ...prev, [gap.id]: next };
      }
      return {
        ...prev,
        [gap.id]: existing[0] === pick ? [] : [pick],
      };
    });
  };

  const resolvedGapsPayload = useMemo(() => {
    if (!audit) return [];
    return audit.gaps
      .map((gap) => {
        const picks = gapAnswers[gap.id] ?? [];
        const custom = (customGapInputs[gap.id] ?? '').trim();
        const combined = [...picks, ...(custom ? [custom] : [])].join('; ');
        if (!combined) return null;
        return {
          title: gap.title,
          question: gap.question,
          answer: combined,
        };
      })
      .filter((x): x is { title: string; question: string; answer: string } => x !== null);
  }, [audit, gapAnswers, customGapInputs]);

  const handleCompileNarrative = async (overrideStyleIndex?: number) => {
    if (isFinalized) return;
    const nextStyle =
      typeof overrideStyleIndex === 'number' ? overrideStyleIndex : styleIndex;
    setIsCompiling(true);
    setCompileError(null);
    try {
      const resp = await fetch('/api/gemini/doctor-compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteText: noteDraft,
          sessionSnapshot: hasDoctorRevised ? null : queueItem.sessionSnapshot,
          resolvedGaps: resolvedGapsPayload,
          doctorAddendum: doctorAddendum.trim(),
          styleIndex: nextStyle,
          provider: queueItem.provider,
          assistantSignature: formatAssistantSignature(
            queueItem.assistantName,
            queueItem.assistantNumber
          ),
          operatoryId: queueItem.operatoryId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Narrative compilation failed.');
      }
      const nextNote = String(data.compiledNote || '').trim();
      if (nextNote) {
        setNoteDraft(nextNote);
        setHasDoctorRevised(true);
        onUpdateQueueNote(nextNote);
        setActiveStyleName(data.styleName || STYLE_LABELS[nextStyle]);
        setRemainingWarnings(Array.isArray(data.remainingWarnings) ? data.remainingWarnings : []);
        setGapAnswers({});
        setCustomGapInputs({});
        setDoctorAddendum('');
        // Automatically re-audit ONLY the Doctor's newly compiled note (never comparing against stale assistant clicks)
        void runDoctorAudit(nextNote, true);
      }
    } catch (err) {
      setCompileError(
        err instanceof Error ? err.message : 'Unable to compile clinical narrative.'
      );
    } finally {
      setIsCompiling(false);
    }
  };

  const handleVaryPhrasing = () => {
    const next = (styleIndex + 1) % STYLE_LABELS.length;
    setStyleIndex(next);
    void handleCompileNarrative(next);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const score = audit?.defensibilityScore ?? queueItem.aiAudit?.score ?? null;
  const scoreTone =
    score === null
      ? 'text-[#5A635E] bg-[#F2EFE8] border-[#E5DFD3]'
      : score >= 88
        ? 'text-[#1E4D42] bg-[#ECF3F0] border-[#C5DDD3]'
        : score >= 70
          ? 'text-[#A65614] bg-[#FDF6EC] border-[#F2D8B1]'
          : 'text-[#9B2C2C] bg-[#FDF2F2] border-[#F0CACA]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT 7 COLS: Editorial Clinical Chart Sheet */}
      <section className="lg:col-span-7 clinical-sheet rounded-2xl overflow-hidden flex flex-col">
        {/* Sheet Header */}
        <div className="px-6 py-4 border-b border-[#E5DFD3] bg-[#FCFBF8] flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-medium text-[#1C2421] leading-tight">
                {queueItem.label}
              </h2>
              {isFinalized && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECF3F0] text-[#1E4D42] border border-[#C5DDD3]">
                  <CheckCircle2 className="w-3 h-3" />
                  Finalized
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5A635E]">
              <span className="font-medium text-[#1C2421]">{queueItem.provider}</span>
              <span>·</span>
              <span>
                Ast: {formatAssistantSignature(queueItem.assistantName, queueItem.assistantNumber)}
              </span>
              {queueItem.operatoryId && (
                <>
                  <span>·</span>
                  <span>{queueItem.operatoryId}</span>
                </>
              )}
              {queueItem.cdtCodes.length > 0 && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[11px] font-semibold text-[#1E4D42]">
                    {queueItem.cdtCodes.join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>

        </div>

        {/* PHI Guardrail Banner */}
        {phiFindings.length > 0 && (
          <div className="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-[#FDF2F2] border border-[#F0CACA] text-xs text-[#9B2C2C] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              <strong>Zero-PHI Guardrail:</strong> Potential patient identifier detected (
              {phiFindings.join(', ')}). Remove before copying or running AI.
            </span>
          </div>
        )}

        {/* Style & Remaining Warnings Ribbon */}
        {(activeStyleName || remainingWarnings.length > 0) && (
          <div className="mx-6 mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            {activeStyleName && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECF3F0] text-[#1E4D42] font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                Style: {activeStyleName}
              </span>
            )}
            {remainingWarnings.length > 0 && (
              <span className="text-[#A65614] font-medium">
                Note check: {remainingWarnings.join(' · ')}
              </span>
            )}
          </div>
        )}

        {/* Note Paper Body */}
        <div className="p-6 flex-1">
          <textarea
            value={noteDraft}
            readOnly={isFinalized}
            onChange={(e) => {
              setNoteDraft(e.target.value);
              setHasDoctorRevised(true);
              onUpdateQueueNote(e.target.value);
            }}
            rows={20}
            spellCheck
            className="w-full min-h-[440px] bg-transparent text-[14px] leading-[1.7] text-[#1C2421] font-sans focus:outline-none resize-y"
            placeholder="Clinical progress note..."
          />
        </div>

        {/* Sticky Sheet Action Bar */}
        <div className="px-6 py-3.5 border-t border-[#E5DFD3] bg-[#FCFBF8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {!isFinalized && (
              <button
                type="button"
                disabled={isCompiling || phiFindings.length > 0}
                onClick={handleVaryPhrasing}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#1E4D42]" />
                <span>{isCompiling ? 'Synthesizing...' : 'Vary Phrasing'}</span>
              </button>
            )}

            {!isFinalized && (
              <button
                type="button"
                onClick={onEditInBuilder}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#5A635E] hover:text-[#1C2421] hover:bg-[#EFECE4] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Assistant Clicks</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('note', noteDraft)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1E4D42] hover:bg-[#163B32] text-[#F8F6F1] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedKey === 'note' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied for PMS</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy for PMS</span>
                </>
              )}
            </button>

            {isDoctorAdmin ? (
              <button
                type="button"
                onClick={onToggleQueueFinalized}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isFinalized
                    ? 'bg-white border-[#D4CCBC] text-[#5A635E] hover:text-[#1C2421]'
                    : 'bg-[#ECF3F0] border-[#C5DDD3] text-[#1E4D42] hover:bg-[#DCECE5]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isFinalized ? 'Reopen' : 'Mark Done'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequestDoctorUnlock}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#D4CCBC] text-[#5A635E] hover:text-[#1C2421] flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock Dr Sign-Off</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* RIGHT 5 COLS: Medico-Legal "Hole Finder" Sidebar */}
      <aside className="lg:col-span-5 space-y-4">
        {/* Defensibility Score & 4-Pillar Rubric Card */}
        <div className="studio-card rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A635E]">
                Medico-Legal Hole Finder
              </div>
              <p className="text-xs text-[#5A635E] mt-1 leading-relaxed">
                {isAuditing
                  ? 'Auditing structured clicks & chart against 100-point board rubric...'
                  : audit?.verdictSummary ||
                    'Run the audit to surface any clinical, consent, or insurance gaps.'}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <div
                className={`px-3 py-1.5 rounded-xl border font-mono text-base font-semibold tabular-nums ${scoreTone}`}
              >
                {score !== null ? `${score}/100` : '--'}
              </div>
              <button
                type="button"
                disabled={isAuditing || phiFindings.length > 0}
                onClick={() => void runDoctorAudit(noteDraft)}
                className="text-[11px] font-semibold text-[#1E4D42] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isAuditing ? 'animate-spin' : ''}`} />
                <span>{isAuditing ? 'Auditing...' : 'Re-Audit'}</span>
              </button>
            </div>
          </div>

          {audit?.pillarScores && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2.5 pt-2.5 border-t border-[#EFECE4]">
              {[
                { label: 'Diagnostics', val: audit.pillarScores.diagnostics, max: 25 },
                { label: 'Consent', val: audit.pillarScores.consent, max: 20 },
                { label: 'Procedure', val: audit.pillarScores.procedure, max: 35 },
                { label: 'Post-Op', val: audit.pillarScores.postOp, max: 20 },
              ].map((p) => {
                const pct = Math.min(100, Math.round((p.val / p.max) * 100));
                return (
                  <div key={p.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#5A635E]">
                      <span>{p.label}</span>
                      <span className="font-mono tabular-nums text-[#1C2421]">
                        {p.val}/{p.max}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EFECE4] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 85
                            ? 'bg-[#1E4D42]'
                            : pct >= 60
                              ? 'bg-[#C47B2B]'
                              : 'bg-[#9B2C2C]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {auditError && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#F0CACA] text-xs text-[#9B2C2C]">
              {auditError}
            </div>
          )}
        </div>

        {/* Radiology / Exam vs. TxPlan Consistency Warnings */}
        {audit && audit.consistencyWarnings.length > 0 && (
          <div className="rounded-2xl p-4 bg-[#FDF2F2] border border-[#F0CACA] space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#9B2C2C]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Radiology / Exam Consistency Alert</span>
            </div>
            <ul className="list-disc pl-5 text-xs text-[#7F1D1D] space-y-1">
              {audit.consistencyWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Actionable 1-Click Gap Cards */}
        {audit && audit.gaps.length > 0 && !isFinalized && (
          <div className="space-y-3">
            {audit.gaps.map((gap) => {
              const selectedPicks = gapAnswers[gap.id] ?? [];
              const customVal = customGapInputs[gap.id] ?? '';
              const isAnswered = selectedPicks.length > 0 || customVal.trim().length > 0;
              const sevStyle =
                gap.severity === 'critical'
                  ? 'bg-[#FDF2F2] text-[#9B2C2C] border-[#F0CACA]'
                  : gap.severity === 'recommended'
                    ? 'bg-[#FDF6EC] text-[#A65614] border-[#F2D8B1]'
                    : 'bg-[#F2EFE8] text-[#5A635E] border-[#E5DFD3]';

              return (
                <div
                  key={gap.id}
                  className={`studio-card rounded-2xl p-4 space-y-2.5 transition-all ${
                    isAnswered ? 'ring-1 ring-[#1E4D42]/40 bg-[#FAFDFB]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${sevStyle}`}
                        >
                          {gap.severity}
                        </span>
                        <h3 className="text-xs font-bold text-[#1C2421]">{gap.title}</h3>
                      </div>
                      <p className="text-xs text-[#1C2421] font-medium pt-0.5">{gap.question}</p>
                      <p className="text-[11px] text-[#5A635E] leading-snug">{gap.whyItMatters}</p>
                    </div>
                    {isAnswered && (
                      <CheckCircle2 className="w-4 h-4 text-[#1E4D42] shrink-0 mt-0.5" />
                    )}
                  </div>

                  {/* 1-Click Quick-Pick Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {gap.quickPicks.map((pick) => {
                      const active = selectedPicks.includes(pick);
                      return (
                        <button
                          key={pick}
                          type="button"
                          onClick={() => toggleQuickPick(gap, pick)}
                          className={`text-left px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-all cursor-pointer leading-snug ${
                            active
                              ? 'bg-[#1E4D42] text-[#F8F6F1] border-[#1E4D42] shadow-xs'
                              : 'bg-[#F8F6F1] text-[#1C2421] border-[#E5DFD3] hover:border-[#1E4D42]/50 hover:bg-[#ECF3F0]'
                          }`}
                        >
                          {pick}
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional 1-line custom override */}
                  <input
                    type="text"
                    value={customVal}
                    onChange={(e) =>
                      setCustomGapInputs((prev) => ({ ...prev, [gap.id]: e.target.value }))
                    }
                    placeholder="Or type a quick custom note (optional)..."
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-[#F8F6F1] border border-[#E5DFD3] text-[#1C2421] placeholder:text-[#8B928D] focus:outline-none focus:border-[#1E4D42]"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Watertight Empty-Gaps State */}
        {audit && audit.gaps.length === 0 && !isAuditing && (
          <div className="studio-card rounded-2xl p-5 flex items-start gap-3 bg-[#FAFDFB] border-[#C5DDD3]">
            <ShieldCheck className="w-5 h-5 text-[#1E4D42] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-[#1E4D42]">Watertight Chart</div>
              <p className="text-xs text-[#5A635E] mt-0.5">
                No missing medico-legal or clinical elements detected. Ready to copy to your PMS.
              </p>
            </div>
          </div>
        )}

        {/* Doctor Addendum + Synthesize Narrative CTA */}
        {!isFinalized && (
          <div className="studio-card rounded-2xl p-4 space-y-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5A635E]">
                Quick Doctor Addendum (Optional)
              </span>
              <textarea
                value={doctorAddendum}
                onChange={(e) => setDoctorAddendum(e.target.value)}
                rows={2}
                placeholder="Any extra clinical nuance to weave in (e.g., 'deep distal box, placed TheraCal liner, discussed possible RCT')..."
                className="mt-1.5 w-full px-3 py-2 text-xs rounded-xl bg-[#F8F6F1] border border-[#E5DFD3] text-[#1C2421] placeholder:text-[#8B928D] focus:outline-none focus:border-[#1E4D42] resize-none"
              />
            </label>

            {compileError && (
              <div className="p-2.5 rounded-xl bg-[#FDF2F2] border border-[#F0CACA] text-xs text-[#9B2C2C]">
                {compileError}
              </div>
            )}

            <button
              type="button"
              disabled={isCompiling || phiFindings.length > 0}
              onClick={() => void handleCompileNarrative()}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#1E4D42] hover:bg-[#163B32] text-[#F8F6F1] transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isCompiling
                  ? 'Writing Seasoned-Dentist Narrative...'
                  : resolvedGapsPayload.length > 0
                    ? `Weave ${resolvedGapsPayload.length} Fix${resolvedGapsPayload.length === 1 ? '' : 'es'} into Watertight Note`
                    : 'Polish into Seasoned-Dentist Narrative'}
              </span>
            </button>
          </div>
        )}

        {/* Already Strong Pillars */}
        {audit && audit.alreadyStrong.length > 0 && (
          <div className="studio-card rounded-2xl p-4 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5A635E]">
              Already Documented
            </div>
            <div className="flex flex-wrap gap-1.5">
              {audit.alreadyStrong.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#ECF3F0] text-[#1E4D42]"
                >
                  <Check className="w-3 h-3" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
