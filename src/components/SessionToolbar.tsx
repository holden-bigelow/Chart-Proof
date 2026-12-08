import React, { useState } from 'react';
import {
  RotateCcw,
  UserCheck,
  Stethoscope,
  ArrowLeft,
  AlertTriangle,
  Plus,
  X,
  Zap,
  BookmarkPlus,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { DEFAULT_VISIT_MACROS } from '../data/defaults';
import type {
  AssistantProfile,
  ClinicSettings,
  OperatorySession,
  PatientDraftSlot,
  ProcedureCartItem,
  VisitMacro,
} from '../types/clinical';
import { summarizeSessionShortLabel } from '../utils/noteGenerator';

function hasChartedProcedureData(proc?: ProcedureCartItem): boolean {
  if (!proc) return false;
  if (proc.crownBridge) {
    return (
      proc.crownBridge.teeth.length > 0 ||
      proc.crownBridge.structuralJustifications.length > 0 ||
      proc.crownBridge.coreBuildupEnabled ||
      proc.crownBridge.pulpCapEnabled
    );
  }
  if (proc.directRestorative) {
    return (
      proc.directRestorative.teeth.length > 0 ||
      proc.directRestorative.primaryTeeth.length > 0 ||
      proc.directRestorative.surfaces.length > 0 ||
      Boolean(proc.directRestorative.diagnosis)
    );
  }
  if (proc.endodontics) {
    return (
      proc.endodontics.teeth.length > 0 ||
      Boolean(proc.endodontics.pulpalDiagnosis) ||
      Boolean(proc.endodontics.apicalDiagnosis) ||
      proc.endodontics.canals.some((c) => Boolean(c.workingLengthMm.trim()))
    );
  }
  if (proc.surgicalGrafting) {
    return (
      proc.surgicalGrafting.teeth.length > 0 ||
      Boolean(proc.surgicalGrafting.diagnosis) ||
      Boolean(proc.surgicalGrafting.extractionType)
    );
  }
  if (proc.implants) {
    return (
      proc.implants.teeth.length > 0 ||
      Boolean(proc.implants.diameterLength.trim()) ||
      Boolean(proc.implants.healingAbutmentSize.trim())
    );
  }
  if (proc.removable) {
    return Boolean(proc.removable.arch || proc.removable.prosthesisType);
  }
  if (proc.deliveriesGuards) {
    return (
      proc.deliveriesGuards.teeth.length > 0 ||
      Boolean(proc.deliveriesGuards.guardArch || proc.deliveriesGuards.guardType)
    );
  }
  if (proc.whitening) {
    return Boolean(
      proc.whitening.preOpShade ||
        proc.whitening.postOpShade ||
        proc.whitening.tissueAndConsentVerified
    );
  }
  if (proc.exams) {
    return (
      proc.exams.teeth.length > 0 ||
      Boolean(proc.exams.regionNote.trim()) ||
      proc.exams.chiefComplaints.length > 0 ||
      Boolean(proc.exams.hpiNotes.trim())
    );
  }
  if (proc.scaffold) {
    return (
      proc.scaffold.teeth.length > 0 ||
      Boolean(proc.scaffold.archOrRegion.trim()) ||
      Boolean(proc.scaffold.summaryNotes.trim())
    );
  }
  return false;
}

interface SessionToolbarProps {
  session: OperatorySession;
  settings: ClinicSettings;
  isEditingQueueItem: boolean;
  isDoctorAdmin: boolean;
  patientSlots?: PatientDraftSlot[];
  activeSlotId?: string;
  onSelectSlot?: (slotId: string) => void;
  onAddPatientSlot?: () => void;
  onClosePatientSlot?: (slotId: string) => void;
  onApplyMacro?: (macro: VisitMacro) => void;
  onSaveCurrentAsMacro?: (name: string) => void;
  onDeleteCustomMacro?: (macroId: string) => void;
  onChangeProvider: (provider: string) => void;
  onSelectAssistant: (assistant: AssistantProfile) => void;
  onChangeRoomLabel: (room: string) => void;
  onOpenGuidedDraft?: () => void;
  onSaveAndReturnToQueue: () => void;
  onCancelQueueEdit: () => void;
  onResetPage: () => void;
}

export const SessionToolbar: React.FC<SessionToolbarProps> = ({
  session,
  settings,
  isEditingQueueItem,
  isDoctorAdmin,
  patientSlots = [],
  activeSlotId,
  onSelectSlot,
  onAddPatientSlot,
  onClosePatientSlot,
  onApplyMacro,
  onSaveCurrentAsMacro,
  onDeleteCustomMacro,
  onChangeProvider,
  onSelectAssistant,
  onChangeRoomLabel,
  onOpenGuidedDraft,
  onSaveAndReturnToQueue,
  onCancelQueueEdit,
  onResetPage,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [pendingMacro, setPendingMacro] = useState<VisitMacro | null>(null);
  const [showSaveMacro, setShowSaveMacro] = useState(false);
  const [macroNameDraft, setMacroNameDraft] = useState('');

  const selectedAssistantInList = settings.assistants.some(
    (a) => a.id === session.assistantId
  );
  const macros =
    settings.visitMacros && settings.visitMacros.length > 0
      ? settings.visitMacros
      : DEFAULT_VISIT_MACROS;

  const handleSaveMacroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = macroNameDraft.trim();
    if (!cleaned || !onSaveCurrentAsMacro) return;
    onSaveCurrentAsMacro(cleaned);
    setMacroNameDraft('');
    setShowSaveMacro(false);
  };

  return (
    <div className="space-y-2">
      {isEditingQueueItem && (
        <div className="bg-teal-700 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold">
            Editing chart from Dr Review — changes sync back when saved.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancelQueueEdit}
              className="px-3 py-1 text-xs font-semibold bg-teal-800 hover:bg-teal-900 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSaveAndReturnToQueue}
              className="px-3.5 py-1 text-xs font-bold bg-white text-teal-900 hover:bg-teal-50 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Save &amp; Return to Dr Review</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Single Chart Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Top Row: Patient Draft Slots + Templates / Free-Text / Clear */}
        <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {!isEditingQueueItem && patientSlots.length > 0 && onSelectSlot ? (
              <>
                {patientSlots.map((slot) => {
                  const isActive = slot.slotId === activeSlotId;
                  const shortLabel = summarizeSessionShortLabel(slot.session);
                  return (
                    <div
                      key={slot.slotId}
                      className={`inline-flex items-center rounded-lg border transition-colors ${
                        isActive
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSlot(slot.slotId)}
                        className="px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums"
                      >
                        <span>{slot.slotLabel}</span>
                        <span
                          className={`text-[11px] font-normal max-w-[140px] truncate ${
                            isActive ? 'text-teal-100' : 'text-slate-500'
                          }`}
                        >
                          · {shortLabel}
                        </span>
                      </button>
                      {patientSlots.length > 1 && onClosePatientSlot && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClosePatientSlot(slot.slotId);
                          }}
                          title={`Close ${slot.slotLabel}`}
                          aria-label={`Close ${slot.slotLabel}`}
                          className={`pr-2 pl-0.5 py-1 cursor-pointer ${
                            isActive
                              ? 'text-teal-200 hover:text-white'
                              : 'text-slate-400 hover:text-red-600'
                          }`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {onAddPatientSlot && patientSlots.length < 6 && (
                  <button
                    type="button"
                    onClick={onAddPatientSlot}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-700 hover:text-teal-900 hover:bg-teal-50 border border-dashed border-teal-300 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Pt</span>
                  </button>
                )}
              </>
            ) : (
              <span className="text-xs font-bold text-slate-800">
                Chart Staff &amp; Room
              </span>
            )}
          </div>

          {/* Right Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onApplyMacro && (
              <button
                type="button"
                onClick={() => setShowTemplates((v) => !v)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  showTemplates
                    ? 'bg-teal-50 border-teal-300 text-teal-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-teal-700" />
                <span>Templates ({macros.length})</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showTemplates ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            {!isEditingQueueItem && onOpenGuidedDraft && (
              <button
                type="button"
                onClick={onOpenGuidedDraft}
                title="Write or paste a free-text note draft"
                className="px-2.5 py-1.5 text-xs font-semibold bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-900 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Free-Text Draft</span>
              </button>
            )}

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Pt</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
                <span className="text-xs font-semibold text-red-800 whitespace-nowrap">
                  Reset Pt?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetPage();
                    setConfirmReset(false);
                  }}
                  className="px-2 py-0.5 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Second Integrated Row: Provider, Assistant, Room (Zero-PHI) */}
        <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <label
                htmlFor="provider-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Provider
              </label>
              <select
                id="provider-select"
                value={session.provider}
                onChange={(e) => onChangeProvider(e.target.value)}
                className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {!settings.providers.includes(session.provider) && session.provider && (
                  <option value={session.provider}>{session.provider}</option>
                )}
                {settings.providers.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden sm:block w-px h-4 bg-slate-200" aria-hidden="true" />

            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <label
                htmlFor="assistant-note-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Assistant
              </label>
              <select
                id="assistant-note-select"
                value={selectedAssistantInList ? session.assistantId : '__custom__'}
                onChange={(e) => {
                  const chosen = settings.assistants.find((a) => a.id === e.target.value);
                  if (chosen) onSelectAssistant(chosen);
                }}
                className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {!selectedAssistantInList && (
                  <option value="__custom__">
                    {session.assistantName} ({session.assistantNumber})
                  </option>
                )}
                {settings.assistants.map((ast) => (
                  <option key={ast.id} value={ast.id}>
                    {ast.name} ({ast.number})
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden sm:block w-px h-4 bg-slate-200" aria-hidden="true" />

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="chair-room"
                className="text-xs font-medium text-slate-500 whitespace-nowrap"
              >
                Room
              </label>
              <select
                id="chair-room"
                value={session.operatoryId}
                onChange={(e) => onChangeRoomLabel(e.target.value)}
                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-700"
              >
                <option value="Chairside">None</option>
                <option value="Op 1">Op 1</option>
                <option value="Op 2">Op 2</option>
                <option value="Op 3">Op 3</option>
                <option value="Op 4">Op 4</option>
              </select>
            </div>
          </div>

          <span className="text-[11px] text-slate-400 hidden md:inline">
            Zero-PHI mode — omit names, DOB &amp; chart IDs
          </span>
        </div>

        {/* Collapsible 1-Tap Visit Templates Drawer */}
        {showTemplates && onApplyMacro && (
          <div className="px-3.5 py-2.5 border-t border-slate-200 bg-teal-50/40 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 mr-1 whitespace-nowrap">
                1-Tap Templates:
              </span>
              {macros.map((macro) => (
                <div
                  key={macro.id}
                  className="inline-flex items-center rounded-md border border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50 transition-colors"
                >
                  <button
                    type="button"
                    title={macro.description}
                    onClick={() => {
                      if (hasChartedProcedureData(session.procedures[0])) {
                        setPendingMacro(macro);
                      } else {
                        setPendingMacro(null);
                        onApplyMacro(macro);
                        setShowTemplates(false);
                      }
                    }}
                    className="px-2.5 py-1 text-[11px] font-semibold text-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    {macro.name}
                  </button>
                  {macro.isCustom && isDoctorAdmin && onDeleteCustomMacro && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomMacro(macro.id)}
                      title={`Delete template "${macro.name}"`}
                      className="pr-1.5 py-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {onSaveCurrentAsMacro && session.procedures.length > 0 && (
              showSaveMacro ? (
                <form
                  onSubmit={handleSaveMacroSubmit}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={macroNameDraft}
                    onChange={(e) => setMacroNameDraft(e.target.value)}
                    placeholder="Template name (e.g. Buildup + Crown)"
                    className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md w-52 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={!macroNameDraft.trim()}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSaveMacro(false);
                      setMacroNameDraft('');
                    }}
                    className="px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSaveMacro(true)}
                  className="px-2.5 py-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900 hover:bg-teal-100/70 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Current as Template</span>
                </button>
              )
            )}
          </div>
        )}
      </div>

      {pendingMacro && onApplyMacro && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Apply template <strong>{pendingMacro.name}</strong>? This replaces the current patient&apos;s procedure and anesthesia defaults (keeps vitals).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onApplyMacro(pendingMacro);
                setPendingMacro(null);
                setShowTemplates(false);
              }}
              className="px-3 py-1 font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-lg cursor-pointer whitespace-nowrap"
            >
              Apply Template
            </button>
            <button
              type="button"
              onClick={() => setPendingMacro(null)}
              className="px-2.5 py-1 font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
