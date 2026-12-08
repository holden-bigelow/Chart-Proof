import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { PatientBaselineState } from '../types/clinical';
import { detectPhiTypes, redactPhiText } from '../utils/phiGuard';

interface PatientBaselineCardProps {
  baseline: PatientBaselineState;
  presentsFor: string;
  defaultPresentsFor: string;
  onChangePresentsFor: (val: string) => void;
  onChangeBaseline: (updater: (prev: PatientBaselineState) => PatientBaselineState) => void;
}

const cleanDigits = (raw: string) => raw.replace(/\D/g, '').slice(0, 3);

const QUICK_CHIEF_COMPLAINTS = [
  'Asymptomatic / Scheduled Tx',
  'Toothache / Spontaneous Pain',
  'Cold / Sweet Sensitivity',
  'Pain on Biting',
  'Broken Tooth / Lost Filling',
  'Loose Crown',
  'Swelling / Gum Boil',
] as const;

export const PatientBaselineCard: React.FC<PatientBaselineCardProps> = ({
  baseline,
  presentsFor,
  defaultPresentsFor,
  onChangePresentsFor,
  onChangeBaseline,
}) => {
  const [editingPresentsFor, setEditingPresentsFor] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const chiefComplaintText = baseline.chiefComplaint ?? '';

  const phiMatches = Array.from(
    new Set([
      ...detectPhiTypes(presentsFor),
      ...detectPhiTypes(chiefComplaintText),
      ...detectPhiTypes(baseline.medHxNote),
    ])
  );

  const hasCustomPresentsFor = presentsFor.trim().length > 0;

  const activeChiefComplaintParts = chiefComplaintText
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  const toggleQuickChiefComplaint = (label: string) => {
    onChangeBaseline((prev) => {
      const current = (prev.chiefComplaint ?? '').trim();
      const parts = current
        ? current
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean)
        : [];
      const exists = parts.some((p) => p.toLowerCase() === label.toLowerCase());
      const nextParts = exists
        ? parts.filter((p) => p.toLowerCase() !== label.toLowerCase())
        : [...parts, label];
      return {
        ...prev,
        chiefComplaint: nextParts.join(', '),
      };
    });
  };

  const activeAlerts: string[] = [];
  if (baseline.alerts.penicillinAllergy) activeAlerts.push('PCN Allergy');
  if (baseline.alerts.anticoagulants) activeAlerts.push('Anticoagulants');
  if (baseline.alerts.bisphosphonates) activeAlerts.push('Bisphosphonates');
  if (baseline.alerts.preMedTaken) activeAlerts.push('Pre-Med');

  const vitalsSummary = baseline.bpNotRequired
    ? 'BP deferred'
    : baseline.systolic && baseline.diastolic
      ? `BP ${baseline.systolic}/${baseline.diastolic}${baseline.heartRate ? ` · HR ${baseline.heartRate}` : ''}`
      : 'Vitals pending';

  return (
    <section className="studio-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
          )}
          <HeartPulse className="w-4 h-4 text-[#1E4D42] shrink-0" />
          <h2 className="font-display text-base font-medium text-[#1C2421] group-hover:text-[#1E4D42]">
            1. Patient Baseline, Med Alerts &amp; Vitals
          </h2>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 min-w-0">
          {!collapsed && !editingPresentsFor && (
            <>
              {hasCustomPresentsFor ? (
                <span className="px-2 py-0.5 bg-teal-50 border border-teal-200 rounded text-[11px] text-teal-900 truncate max-w-[230px]" title={presentsFor}>
                  Header: {presentsFor}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => setEditingPresentsFor(true)}
                className="text-[11px] font-medium text-slate-500 hover:text-teal-800 cursor-pointer shrink-0"
              >
                {hasCustomPresentsFor ? 'Edit Header' : 'Custom Visit Header'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer shrink-0"
          >
            {collapsed ? 'Expand' : 'Collapse'}
          </button>
        </div>
      </div>

      {collapsed && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1 border-t border-slate-100">
          <span className="px-2 py-0.5 bg-slate-100 rounded font-mono text-[11px] text-slate-800">
            {vitalsSummary}
          </span>
          <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px] text-slate-700">
            {baseline.medHxChanged ? 'Med Hx Updated' : 'No Med Hx Changes'}
          </span>
          {chiefComplaintText.trim() && (
            <span className="px-2 py-0.5 bg-teal-50 border border-teal-200 rounded text-[11px] text-teal-900 truncate max-w-[300px]">
              CC: {chiefComplaintText.trim()}
            </span>
          )}
          {activeAlerts.map((alert) => (
            <span
              key={alert}
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                alert === 'PCN Allergy'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {alert}
            </span>
          ))}
        </div>
      )}

      {!collapsed && (
        <>

      {editingPresentsFor && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center gap-2">
          <label
            htmlFor="patient-presents-for"
            className="text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            Custom Visit Header:
          </label>
          <input
            id="patient-presents-for"
            type="text"
            autoFocus
            value={presentsFor}
            onChange={(e) => onChangePresentsFor(e.target.value)}
            placeholder={`Default: ${defaultPresentsFor}`}
            className="flex-1 px-3 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            {hasCustomPresentsFor && (
              <button
                type="button"
                onClick={() => {
                  onChangePresentsFor('');
                  setEditingPresentsFor(false);
                }}
                className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Use Auto
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingPresentsFor(false)}
              className="px-2.5 py-1 text-xs font-semibold bg-teal-700 text-white rounded-md hover:bg-teal-800 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {phiMatches.length > 0 && (
        <div
          role="alert"
          className="px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-red-900"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            <span>
              <strong>Zero-PHI Alert:</strong> Possible {phiMatches.join(', ')} detected. Remove patient identifiers before saving or sending to AI.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (presentsFor) onChangePresentsFor(redactPhiText(presentsFor));
              if (baseline.chiefComplaint || baseline.medHxNote) {
                onChangeBaseline((prev) => ({
                  ...prev,
                  chiefComplaint: prev.chiefComplaint ? redactPhiText(prev.chiefComplaint) : prev.chiefComplaint,
                  medHxNote: prev.medHxNote ? redactPhiText(prev.medHxNote) : prev.medHxNote,
                }));
              }
            }}
            className="px-2.5 py-1 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-md flex items-center gap-1 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Scrub PHI</span>
          </button>
        </div>
      )}

      {/* Chief Complaint (CC) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="patient-chief-complaint"
            className="text-xs font-semibold text-slate-700"
          >
            Chief Complaint (CC) / Reason for Visit
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              Entered once here — automatically used across the entire note
            </span>
            {chiefComplaintText.trim().length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onChangeBaseline((prev) => ({ ...prev, chiefComplaint: '' }))
                }
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <input
          id="patient-chief-complaint"
          type="text"
          value={chiefComplaintText}
          onChange={(e) =>
            onChangeBaseline((prev) => ({ ...prev, chiefComplaint: e.target.value }))
          }
          placeholder="e.g., Cold sensitivity #19 for 3 days, broken cusp #14, or asymptomatic for scheduled crown"
          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CHIEF_COMPLAINTS.map((chip) => {
            const isSelected = activeChiefComplaintParts.some(
              (p) => p.toLowerCase() === chip.toLowerCase()
            );
            return (
              <button
                key={chip}
                type="button"
                onClick={() => toggleQuickChiefComplaint(chip)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      {/* Medical Hx + Vitals Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          <span className="block text-xs font-semibold text-slate-600">
            Medical History Status
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeBaseline((prev) => ({ ...prev, medHxChanged: false }))
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                !baseline.medHxChanged
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              No Med Hx Changes
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBaseline((prev) => ({ ...prev, medHxChanged: true }))
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                baseline.medHxChanged
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Med Hx Updated
            </button>
          </div>
          {baseline.medHxChanged && (
            <input
              type="text"
              value={baseline.medHxNote}
              onChange={(e) =>
                onChangeBaseline((prev) => ({ ...prev, medHxNote: e.target.value }))
              }
              placeholder="Brief non-PHI update (e.g., started Eliquis 5mg BID; NKDA)"
              className="w-full px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          )}
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">
              Pre-Op Vitals (BP &amp; HR)
            </span>
            <div className="flex items-center gap-1.5">
              {!baseline.bpNotRequired && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeBaseline((prev) => ({
                      ...prev,
                      bpRecheckEnabled: !prev.bpRecheckEnabled,
                    }))
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    baseline.bpRecheckEnabled
                      ? 'bg-teal-50 border-teal-600 text-teal-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {baseline.bpRecheckEnabled ? 'BP Recheck (ON)' : '+ Recheck BP'}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onChangeBaseline((prev) => ({
                    ...prev,
                    bpNotRequired: !prev.bpNotRequired,
                  }))
                }
                className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  baseline.bpNotRequired
                    ? 'bg-teal-50 border-teal-600 text-teal-900'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                No BP Needed / Consult Only
              </button>
            </div>
          </div>

          {!baseline.bpNotRequired && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="bp-sys" className="text-xs font-semibold text-slate-600">
                    BP
                  </label>
                  <input
                    id="bp-sys"
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    aria-label="Systolic BP"
                    value={baseline.systolic}
                    onChange={(e) =>
                      onChangeBaseline((prev) => ({
                        ...prev,
                        systolic: cleanDigits(e.target.value),
                      }))
                    }
                    placeholder="120"
                    className="w-16 px-2 py-1 text-center text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <span className="text-sm font-mono text-slate-400">/</span>
                  <input
                    id="bp-dia"
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    aria-label="Diastolic BP"
                    value={baseline.diastolic}
                    onChange={(e) =>
                      onChangeBaseline((prev) => ({
                        ...prev,
                        diastolic: cleanDigits(e.target.value),
                      }))
                    }
                    placeholder="78"
                    className="w-16 px-2 py-1 text-center text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <span className="text-xs text-slate-500">mmHg</span>
                </div>

                <div className="hidden sm:block w-px h-5 bg-slate-200" aria-hidden="true" />

                <div className="flex items-center gap-1.5">
                  <label htmlFor="hr-bpm" className="text-xs font-semibold text-slate-600">
                    HR
                  </label>
                  <input
                    id="hr-bpm"
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    aria-label="Heart Rate"
                    value={baseline.heartRate}
                    onChange={(e) =>
                      onChangeBaseline((prev) => ({
                        ...prev,
                        heartRate: cleanDigits(e.target.value),
                      }))
                    }
                    placeholder="72"
                    className="w-16 px-2 py-1 text-center text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <span className="text-xs text-slate-500">bpm</span>
                </div>
              </div>

              {/* Second Box: Pop-up BP Recheck Recording */}
              {baseline.bpRecheckEnabled && (
                <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-teal-950">
                      Recheck Vitals (Post-Rest Repeat BP)
                    </span>
                    {(() => {
                      const rSys = Number(baseline.recheckSystolic ?? '');
                      const rDia = Number(baseline.recheckDiastolic ?? '');
                      const hasBoth =
                        Boolean(baseline.recheckSystolic?.trim()) &&
                        Boolean(baseline.recheckDiastolic?.trim()) &&
                        !Number.isNaN(rSys) &&
                        !Number.isNaN(rDia);
                      if (!hasBoth) return null;
                      if (rSys > 180 || rDia > 109) {
                        return (
                          <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                            &gt;180/109: MD Consult / Urgent Eval Recommended
                          </span>
                        );
                      }
                      if (rSys >= 160 || rDia >= 100) {
                        return (
                          <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                            Confirmed &ge;160/100: Defer Elective / Monitor q10-15m Emergency
                          </span>
                        );
                      }
                      return (
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          Lowered &lt;160/100
                        </span>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label htmlFor="bp-recheck-sys" className="block text-[11px] font-medium text-teal-900 mb-1">
                        Recheck Systolic
                      </label>
                      <input
                        id="bp-recheck-sys"
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={baseline.recheckSystolic ?? ''}
                        onChange={(e) =>
                          onChangeBaseline((prev) => ({
                            ...prev,
                            recheckSystolic: cleanDigits(e.target.value),
                          }))
                        }
                        placeholder="136"
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-teal-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="bp-recheck-dia" className="block text-[11px] font-medium text-teal-900 mb-1">
                        Recheck Diastolic
                      </label>
                      <input
                        id="bp-recheck-dia"
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={baseline.recheckDiastolic ?? ''}
                        onChange={(e) =>
                          onChangeBaseline((prev) => ({
                            ...prev,
                            recheckDiastolic: cleanDigits(e.target.value),
                          }))
                        }
                        placeholder="82"
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-teal-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="hr-recheck-bpm" className="block text-[11px] font-medium text-teal-900 mb-1">
                        Recheck HR (opt)
                      </label>
                      <input
                        id="hr-recheck-bpm"
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={baseline.recheckHeartRate ?? ''}
                        onChange={(e) =>
                          onChangeBaseline((prev) => ({
                            ...prev,
                            recheckHeartRate: cleanDigits(e.target.value),
                          }))
                        }
                        placeholder="70"
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-teal-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ADA >=160/100 Prompt when not yet rechecked */}
      {!baseline.bpNotRequired &&
        ((Number(baseline.systolic) >= 160 && !Number.isNaN(Number(baseline.systolic))) ||
          (Number(baseline.diastolic) >= 100 && !Number.isNaN(Number(baseline.diastolic)))) &&
        !baseline.bpRecheckEnabled && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950">
                <strong className="font-bold">
                  ADA Hypertension Threshold (&ge;160/100 mmHg):
                </strong>{' '}
                Repeat BP measurement recommended. If confirmed &ge;160/100, defer elective care for MD consult (or monitor q10–15 min for emergency care; urgent MD referral if &gt;180/109).
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeBaseline((prev) => ({ ...prev, bpRecheckEnabled: true }))
              }
              className="px-3 py-1.5 text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white rounded-lg cursor-pointer shrink-0"
            >
              Record Repeat BP
            </button>
          </div>
        )}

      {/* High-Risk Medical Alert Flags */}
      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
          <span>High-Risk Medical Alert Flags</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onChangeBaseline((prev) => ({
                ...prev,
                alerts: {
                  ...prev.alerts,
                  penicillinAllergy: !prev.alerts.penicillinAllergy,
                },
              }))
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              baseline.alerts.penicillinAllergy
                ? 'bg-red-600 border-red-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Penicillin / Amox Allergy
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeBaseline((prev) => ({
                ...prev,
                alerts: {
                  ...prev.alerts,
                  anticoagulants: !prev.alerts.anticoagulants,
                },
              }))
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              baseline.alerts.anticoagulants
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Anticoagulants / Blood Thinners
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeBaseline((prev) => ({
                ...prev,
                alerts: {
                  ...prev.alerts,
                  bisphosphonates: !prev.alerts.bisphosphonates,
                },
              }))
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              baseline.alerts.bisphosphonates
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Bisphosphonates / Prolia
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeBaseline((prev) => ({
                ...prev,
                alerts: {
                  ...prev.alerts,
                  preMedTaken: !prev.alerts.preMedTaken,
                },
                ...(prev.alerts.preMedTaken ? { preMedDispensedInOffice: false } : {}),
              }))
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              baseline.alerts.preMedTaken && !baseline.preMedDispensedInOffice
                ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
            }`}
          >
            Pre-Med Taken
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeBaseline((prev) => {
                const nextDispensed = !prev.preMedDispensedInOffice;
                return {
                  ...prev,
                  alerts: {
                    ...prev.alerts,
                    preMedTaken: nextDispensed ? true : prev.alerts.preMedTaken,
                  },
                  preMedDispensedInOffice: nextDispensed,
                };
              })
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              baseline.preMedDispensedInOffice
                ? 'bg-[#1E4D42] border-[#1E4D42] text-white shadow-xs'
                : 'bg-[#ECF3F0] border-[#C5DDD3] text-[#1E4D42] hover:bg-[#DCECE5]'
            }`}
          >
            {baseline.preMedDispensedInOffice ? '✓ Pre-Med Dispensed In-Office' : '+ Dispensed Pre-Med In-Office'}
          </button>
        </div>

        {/* Pre-Med Quick Selector */}
        {baseline.alerts.preMedTaken && (
          <div className="p-3 bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#5A635E] mr-1">Regimen:</span>
              {(
                [
                  'Amoxicillin 2g PO 1hr prior',
                  'Azithromycin 500mg PO 1hr prior',
                ] as const
              ).map((reg) => {
                const disabled =
                  baseline.alerts.penicillinAllergy && reg.startsWith('Amoxicillin');
                return (
                  <button
                    key={reg}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChangeBaseline((prev) => ({ ...prev, preMedRegimen: reg }))
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                      disabled
                        ? 'bg-[#FDF2F2] border-[#F0CACA] text-[#9B2C2C]/60 line-through cursor-not-allowed'
                        : baseline.preMedRegimen === reg
                          ? 'bg-[#1E4D42] border-[#1E4D42] text-white cursor-pointer'
                          : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8] cursor-pointer'
                    }`}
                  >
                    {reg}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#5A635E] mr-1">Indication:</span>
              {(['Prosthetic Joint', 'Cardiac'] as const).map((ind) => (
                <button
                  key={ind}
                  type="button"
                  onClick={() =>
                    onChangeBaseline((prev) => ({ ...prev, preMedIndication: ind }))
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    baseline.preMedIndication === ind
                      ? 'bg-[#ECF3F0] border-[#1E4D42] text-[#1E4D42]'
                      : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                  }`}
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* X-rays Taken Today */}
      <div className="pt-2.5 border-t border-[#EFECE4] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1C2421]">
            X-rays Taken Today
          </span>
          {(baseline.xraysTakenToday?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() =>
                onChangeBaseline((prev) => ({
                  ...prev,
                  xraysTakenToday: [],
                  xraysNote: '',
                }))
              }
              className="text-[11px] font-medium text-[#5A635E] hover:text-[#1C2421] cursor-pointer"
            >
              Clear X-rays
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              'PA (D0220)',
              'BW (D0270)',
              '4 BWX (D0274)',
              'FMX (D0210)',
              'Pano (D0330)',
              'CBCT (D0367)',
            ] as const
          ).map((xray) => {
            const active = (baseline.xraysTakenToday ?? []).includes(xray);
            return (
              <button
                key={xray}
                type="button"
                onClick={() =>
                  onChangeBaseline((prev) => {
                    const current = prev.xraysTakenToday ?? [];
                    const next = current.includes(xray)
                      ? current.filter((x) => x !== xray)
                      : [...current, xray];
                    return { ...prev, xraysTakenToday: next };
                  })
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                    : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                }`}
              >
                {xray}
              </button>
            );
          })}
        </div>
        {(baseline.xraysTakenToday?.length ?? 0) > 0 && (
          <input
            type="text"
            value={baseline.xraysNote ?? ''}
            onChange={(e) =>
              onChangeBaseline((prev) => ({ ...prev, xraysNote: e.target.value }))
            }
            placeholder="Optional tooth/site or quick note (e.g., #14 PA — no PARL, #19 BW)..."
            className="w-full px-3 py-1.5 text-xs bg-[#F8F6F1] border border-[#E5DFD3] rounded-xl text-[#1C2421] placeholder:text-[#8B928D] focus:outline-none focus:border-[#1E4D42]"
          />
        )}
      </div>
        </>
      )}
    </section>
  );
};
