import React, { useState } from 'react';
import {
  Syringe,
  Wind,
  Pill,
  ShieldOff,
  Plus,
  Check,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  Trash2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  ANESTHETIC_CATALOG,
  CARPULE_AMOUNTS,
  DECLINED_TX_OPTIONS,
  RX_INDICATIONS,
} from '../data/defaults';
import type {
  AdditionalAnestheticEntry,
  AnestheticKey,
  ClinicSettings,
  CompromisedTxState,
  InjectionRoute,
  LocalAnesthesiaState,
  NitrousOxideState,
  OperatorySession,
  SmartRxState,
} from '../types/clinical';
import {
  calculateAnesthesiaMetrics,
  deriveQuadrantsFromSession,
  deterministicRxMatch,
  evaluateAnesthesiaSafety,
  getAdditionalAnesthetics,
  isControlledRxPreset,
  PMP_COUNSELING_TEXT,
} from '../utils/noteGenerator';
import { detectPhiTypes, redactPhiText } from '../utils/phiGuard';
import { InjectionRoutesPicker, QuadrantCrossPicker } from './QuadrantCrossPicker';

interface GlobalBlocksPanelProps {
  session: OperatorySession;
  settings: ClinicSettings;
  onChangeAnesthesia: (updater: (prev: LocalAnesthesiaState) => LocalAnesthesiaState) => void;
  onChangeNitrous: (updater: (prev: NitrousOxideState) => NitrousOxideState) => void;
  onChangeSmartRx: (updater: (prev: SmartRxState) => SmartRxState) => void;
  onChangeCompromisedTx: (updater: (prev: CompromisedTxState) => CompromisedTxState) => void;
}

const ANESTHETIC_KEYS: AnestheticKey[] = [
  '4% Septocaine 1:100k',
  '2% Lidocaine 1:100k',
  '3% Carbocaine Plain',
  '0.5% Marcaine 1:200k',
];

export const GlobalBlocksPanel: React.FC<GlobalBlocksPanelProps> = ({
  session,
  settings,
  onChangeAnesthesia,
  onChangeNitrous,
  onChangeSmartRx,
  onChangeCompromisedTx,
}) => {
  const [rxLoading, setRxLoading] = useState(false);
  const [showPmpPrompt, setShowPmpPrompt] = useState(false);
  const [expandedExtraIds, setExpandedExtraIds] = useState<Record<string, boolean>>({});
  const [collapsedBlocks, setCollapsedBlocks] = useState<
    Record<'anesthesia' | 'nitrous' | 'rx' | 'refusal', boolean>
  >({
    anesthesia: false,
    nitrous: false,
    rx: false,
    refusal: false,
  });
  const toggleCollapseBlock = (key: 'anesthesia' | 'nitrous' | 'rx' | 'refusal') => {
    setCollapsedBlocks((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const { anesthesia, nitrous, smartRx, compromisedTx, baseline } = session;
  const metrics = calculateAnesthesiaMetrics(session);
  const anesthesiaAlerts = evaluateAnesthesiaSafety(session);
  const pcnAllergy = baseline.alerts.penicillinAllergy;
  const hasControlledSelected = smartRx.selectedPresetIds.some((id) => {
    const preset = settings.rxLibrary.find((r) => r.id === id);
    return preset ? isControlledRxPreset(preset) : false;
  });
  const smartRxPhi = Array.from(
    new Set([
      ...detectPhiTypes(smartRx.customIndication),
      ...detectPhiTypes(smartRx.shorthandInput),
    ])
  );
  const declinedPhi = detectPhiTypes(compromisedTx.customDeclinedText);

  const derivedQuads = deriveQuadrantsFromSession(session);
  const additionalList = getAdditionalAnesthetics(anesthesia);

  const toggleSide = (side: string) => {
    onChangeAnesthesia((prev) => {
      const current = prev.sides ?? [];
      const exists = current.includes(side);
      return {
        ...prev,
        sides: exists ? current.filter((s) => s !== side) : [...current, side],
      };
    });
  };

  const toggleRoute = (route: InjectionRoute) => {
    onChangeAnesthesia((prev) => {
      const exists = prev.routes.includes(route);
      return {
        ...prev,
        routes: exists
          ? prev.routes.filter((r) => r !== route)
          : [...prev.routes, route],
      };
    });
  };

  const addRoutesToPrimary = (routesToAdd: InjectionRoute[]) => {
    onChangeAnesthesia((prev) => ({
      ...prev,
      routes: Array.from(new Set([...prev.routes, ...routesToAdd])),
    }));
  };

  const patchAdditionalAnesthetic = (
    entryId: string,
    updater: (entry: AdditionalAnestheticEntry) => AdditionalAnestheticEntry
  ) => {
    onChangeAnesthesia((prev) => {
      const current = getAdditionalAnesthetics(prev);
      const nextList = current.map((item) =>
        item.id === entryId ? updater(item) : item
      );
      return {
        ...prev,
        additionalAnesthetics: nextList,
        secondaryEnabled: false,
      };
    });
  };

  const handleAddAnotherAnesthetic = () => {
    const newId = `anes-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    onChangeAnesthesia((prev) => {
      const current = getAdditionalAnesthetics(prev);
      const seedSides =
        (prev.sides ?? []).length > 0 ? [...(prev.sides ?? [])] : [...derivedQuads];
      const upperOnly =
        seedSides.some((s) => s === 'UR' || s === 'UL' || s === 'Upper') &&
        !seedSides.some((s) => s === 'LR' || s === 'LL' || s === 'Lower');
      const nextEntry: AdditionalAnestheticEntry = {
        id: newId,
        anesthetic:
          current.length === 0
            ? prev.primaryAnesthetic === '2% Lidocaine 1:100k'
              ? '4% Septocaine 1:100k'
              : '2% Lidocaine 1:100k'
            : settings.supplyCloset.defaultAnesthetic,
        carpules: 1,
        sides: seedSides,
        routes: [upperOnly ? 'Buccal Infil' : 'IANB'],
      };
      return {
        ...prev,
        additionalAnesthetics: [...current, nextEntry],
        secondaryEnabled: false,
      };
    });
    setExpandedExtraIds((prev) => ({ ...prev, [newId]: true }));
  };

  const handleRemoveAdditionalAnesthetic = (entryId: string) => {
    onChangeAnesthesia((prev) => {
      const current = getAdditionalAnesthetics(prev);
      return {
        ...prev,
        additionalAnesthetics: current.filter((item) => item.id !== entryId),
        secondaryEnabled: false,
      };
    });
  };

  const maybePromptForPmp = (presetIds: string[]) => {
    const includesControlled = presetIds.some((pid) => {
      const preset = settings.rxLibrary.find((r) => r.id === pid);
      return preset ? isControlledRxPreset(preset) : false;
    });
    if (includesControlled && smartRx.pmpChecked !== 'yes') {
      setShowPmpPrompt(true);
    }
  };

  const toggleRxPreset = (id: string, isPcnClass: boolean) => {
    if (pcnAllergy && isPcnClass) return;
    const isCurrentlySelected = smartRx.selectedPresetIds.includes(id);
    const clickedPreset = settings.rxLibrary.find((r) => r.id === id);
    const willBeControlled =
      !isCurrentlySelected && clickedPreset ? isControlledRxPreset(clickedPreset) : false;

    onChangeSmartRx((prev) => {
      const exists = prev.selectedPresetIds.includes(id);
      const nextIds = exists
        ? prev.selectedPresetIds.filter((item) => item !== id)
        : [...prev.selectedPresetIds, id];
      const stillHasControlled = nextIds.some((pid) => {
        const p = settings.rxLibrary.find((r) => r.id === pid);
        return p ? isControlledRxPreset(p) : false;
      });
      return {
        ...prev,
        selectedPresetIds: nextIds,
        pmpChecked: stillHasControlled ? prev.pmpChecked : '',
      };
    });

    if (willBeControlled && smartRx.pmpChecked !== 'yes') {
      setShowPmpPrompt(true);
    }
  };

  const handleInstantRxMatch = () => {
    const result = deterministicRxMatch(
      smartRx.shorthandInput,
      settings.rxLibrary,
      pcnAllergy
    );
    if (result.matchedIds.length === 0) {
      onChangeSmartRx((prev) => ({
        ...prev,
        aiNotice: 'No direct keyword match found. Try Gemini AI Match or tap preset medications above.',
      }));
      return;
    }
    onChangeSmartRx((prev) => ({
      ...prev,
      selectedPresetIds: Array.from(
        new Set([...prev.selectedPresetIds, ...result.matchedIds])
      ),
      indication: result.suggestedIndication || prev.indication,
      aiNotice: result.notice || `Matched ${result.matchedIds.length} office Rx protocol(s).`,
    }));
    maybePromptForPmp(result.matchedIds);
  };

  const handleGeminiRxMatch = async () => {
    if (!smartRx.shorthandInput.trim()) return;
    setRxLoading(true);
    try {
      const res = await fetch('/api/gemini/rx-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shorthand: smartRx.shorthandInput,
          rxLibrary: settings.rxLibrary,
          pcnAllergy,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Fallback smoothly to deterministic matcher while surfacing the server notice
        const fallback = deterministicRxMatch(
          smartRx.shorthandInput,
          settings.rxLibrary,
          pcnAllergy
        );
        onChangeSmartRx((prev) => ({
          ...prev,
          selectedPresetIds: Array.from(
            new Set([...prev.selectedPresetIds, ...fallback.matchedIds])
          ),
          indication: fallback.suggestedIndication || prev.indication,
          aiNotice: `${data.error || 'Gemini unavailable'} — Applied instant office keyword match instead.`,
        }));
        maybePromptForPmp(fallback.matchedIds);
        return;
      }

      const validIds: string[] = Array.isArray(data.matchedIds)
        ? data.matchedIds.filter((id: string) => {
            const preset = settings.rxLibrary.find((r) => r.id === id);
            return preset && !(pcnAllergy && preset.isPenicillinClass);
          })
        : [];

      onChangeSmartRx((prev) => ({
        ...prev,
        selectedPresetIds: Array.from(
          new Set([...prev.selectedPresetIds, ...validIds])
        ),
        indication: data.suggestedIndication || prev.indication,
        aiNotice:
          data.clinicalNote ||
          `AI matched ${validIds.length} office Rx protocol(s).`,
      }));
      maybePromptForPmp(validIds);
    } catch {
      const fallback = deterministicRxMatch(
        smartRx.shorthandInput,
        settings.rxLibrary,
        pcnAllergy
      );
      onChangeSmartRx((prev) => ({
        ...prev,
        selectedPresetIds: Array.from(
          new Set([...prev.selectedPresetIds, ...fallback.matchedIds])
        ),
        aiNotice: 'Network error contacting AI endpoint; applied instant office keyword match.',
      }));
      maybePromptForPmp(fallback.matchedIds);
    } finally {
      setRxLoading(false);
    }
  };

  const toggleDeclinedItem = (item: string) => {
    onChangeCompromisedTx((prev) => {
      const exists = prev.declinedItems.includes(item);
      return {
        ...prev,
        declinedItems: exists
          ? prev.declinedItems.filter((i) => i !== item)
          : [...prev.declinedItems, item],
      };
    });
  };

  return (
    <section className="space-y-3">
      {/* Add-On Sections Toggle Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-700 mr-1">
          3. Add-On Sections:
        </span>

        <button
          type="button"
          onClick={() =>
            onChangeAnesthesia((prev) => {
              const turningOn = !prev.enabled;
              return {
                ...prev,
                enabled: turningOn,
                declinedAnesthesia: false,
                sides:
                  turningOn && (prev.sides ?? []).length === 0 && derivedQuads.length > 0
                    ? derivedQuads
                    : prev.sides,
              };
            })
          }
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
            anesthesia.enabled || anesthesia.declinedAnesthesia
              ? 'bg-teal-700 border-teal-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {(anesthesia.enabled || anesthesia.declinedAnesthesia) ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Syringe className="w-3.5 h-3.5" />
          )}
          <span>
            {anesthesia.declinedAnesthesia
              ? 'Local Anesthesia (Pt Declined)'
              : 'Local Anesthesia'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeNitrous((prev) => ({ ...prev, enabled: !prev.enabled }))
          }
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
            nitrous.enabled
              ? 'bg-teal-700 border-teal-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {nitrous.enabled ? <Check className="w-3.5 h-3.5" /> : <Wind className="w-3.5 h-3.5" />}
          <span>Nitrous Oxide (D9230)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeSmartRx((prev) => ({ ...prev, enabled: !prev.enabled }))
          }
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
            smartRx.enabled
              ? 'bg-teal-700 border-teal-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {smartRx.enabled ? <Check className="w-3.5 h-3.5" /> : <Pill className="w-3.5 h-3.5" />}
          <span>Prescriptions (Rx)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeCompromisedTx((prev) => ({ ...prev, enabled: !prev.enabled }))
          }
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer ${
            compromisedTx.enabled
              ? 'bg-amber-600 border-amber-600 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {compromisedTx.enabled ? <Check className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
          <span>Declined Tx / Risks</span>
        </button>
      </div>

      {/* 1. Local Anesthesia Card */}
      {(anesthesia.enabled || anesthesia.declinedAnesthesia) && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => toggleCollapseBlock('anesthesia')}
                aria-expanded={!collapsedBlocks.anesthesia}
                className="flex items-center gap-2 text-left cursor-pointer group"
              >
                {collapsedBlocks.anesthesia ? (
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
                )}
                <Syringe className="w-4 h-4 text-teal-700 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                  Local Anesthesia &amp; Pharmacology Calculator
                </h3>
              </button>

              {!collapsedBlocks.anesthesia && (
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(anesthesia.declinedAnesthesia)}
                    onChange={(e) =>
                      onChangeAnesthesia((prev) => ({
                        ...prev,
                        enabled: true,
                        declinedAnesthesia: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Pt Declined Anesthesia</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!anesthesia.declinedAnesthesia && (
                <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                  Total: {metrics.totalCarpules} carp ({metrics.totalMl} mL) · {metrics.totalMg} mg anesthetic · {metrics.totalEpiMg} mg ({metrics.totalEpiMcg} mcg) epi
                </div>
              )}
              <button
                type="button"
                onClick={() => toggleCollapseBlock('anesthesia')}
                className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer shrink-0"
              >
                {collapsedBlocks.anesthesia ? 'Expand' : 'Collapse'}
              </button>
            </div>
          </div>

          {!collapsedBlocks.anesthesia && (anesthesia.declinedAnesthesia ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
              Documented in note: Patient declined local anesthesia for today&apos;s appointment; intraoperative sensitivity risks reviewed and patient elected to proceed without anesthetic.
            </div>
          ) : (
            <>
              {anesthesiaAlerts.length > 0 && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-amber-50 border border-amber-300 space-y-1 text-xs text-amber-950"
                >
                  {anesthesiaAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span className="font-semibold">{alert.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Compact Topical + Primary Local Anesthetic Row */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="primary-anesthetic-select"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Anesthetic #1
                    </label>
                    <select
                      id="primary-anesthetic-select"
                      value={anesthesia.primaryAnesthetic}
                      onChange={(e) =>
                        onChangeAnesthesia((prev) => ({
                          ...prev,
                          primaryAnesthetic: e.target.value as AnestheticKey,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {ANESTHETIC_KEYS.map((key) => (
                        <option key={key} value={key}>
                          {key}
                          {key === settings.supplyCloset.defaultAnesthetic
                            ? ' (Clinic Default)'
                            : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={anesthesia.topicalUsed}
                      onChange={(e) =>
                        onChangeAnesthesia((prev) => ({
                          ...prev,
                          topicalUsed: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Topical: {settings.supplyCloset.topicalAnesthetic}</span>
                  </label>
                </div>

                {/* Carpule Stepper */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 mr-1">Carpules (1.7mL):</span>
                  {CARPULE_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() =>
                        onChangeAnesthesia((prev) => ({ ...prev, primaryCarpules: amt }))
                      }
                      className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md border tabular-nums transition-colors cursor-pointer ${
                        anesthesia.primaryCarpules === amt
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-teal-50'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
                  <span className="text-xs font-mono text-slate-500 ml-2 tabular-nums">
                    = {metrics.primaryMg} mg ({metrics.primaryEpiMg} mg / {metrics.primaryEpiMcg} mcg epi)
                  </span>
                </div>

                {/* Side / Quadrant 2x2 Cross + Arch-Smart Injection Route(s) */}
                <div className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-5">
                    <QuadrantCrossPicker
                      sides={anesthesia.sides ?? []}
                      suggestedQuads={derivedQuads}
                      onToggleSide={toggleSide}
                      onSetSides={(nextSides) =>
                        onChangeAnesthesia((prev) => ({ ...prev, sides: nextSides }))
                      }
                    />
                  </div>
                  <div className="md:col-span-7">
                    <InjectionRoutesPicker
                      sides={anesthesia.sides ?? []}
                      suggestedQuads={derivedQuads}
                      routes={anesthesia.routes}
                      onToggleRoute={toggleRoute}
                      onAddRoutes={addRoutesToPrimary}
                    />
                  </div>
                </div>
              </div>

              {/* Additional Anesthetics (Compact rows: #2, #3, #4...) */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                {additionalList.map((entry, idx) => {
                  const extraMetric = metrics.additionalMetrics.find((m) => m.id === entry.id);
                  const isExpanded = Boolean(expandedExtraIds[entry.id]);
                  const summaryLabel = [
                    ...(entry.sides ?? []),
                    ...(entry.routes ?? []),
                  ].join(' · ') || 'Select site / route';

                  return (
                    <div
                      key={entry.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                            #{idx + 2}
                          </span>
                          <select
                            aria-label={`Additional Anesthetic #${idx + 2}`}
                            value={entry.anesthetic}
                            onChange={(e) =>
                              patchAdditionalAnesthetic(entry.id, (cur) => ({
                                ...cur,
                                anesthetic: e.target.value as AnestheticKey,
                              }))
                            }
                            className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900"
                          >
                            {ANESTHETIC_KEYS.map((key) => (
                              <option key={key} value={key}>
                                {key}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label={`Additional Anesthetic #${idx + 2} Carpules`}
                            value={entry.carpules}
                            onChange={(e) =>
                              patchAdditionalAnesthetic(entry.id, (cur) => ({
                                ...cur,
                                carpules: Number(e.target.value),
                              }))
                            }
                            className="px-2 py-1 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-md text-slate-900 tabular-nums"
                          >
                            {CARPULE_AMOUNTS.map((amt) => (
                              <option key={amt} value={amt}>
                                {amt} carp
                              </option>
                            ))}
                          </select>
                          {extraMetric && (
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums whitespace-nowrap">
                              {extraMetric.mg}mg ({extraMetric.epiMcg}mcg epi)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedExtraIds((prev) => ({
                                ...prev,
                                [entry.id]: !prev[entry.id],
                              }))
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md cursor-pointer max-w-[200px] truncate"
                            title="Edit side and injection route"
                          >
                            {isExpanded ? 'Hide Site/Route' : summaryLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAdditionalAnesthetic(entry.id)}
                            title="Remove anesthetic"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-2.5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                          <div className="md:col-span-5">
                            <QuadrantCrossPicker
                              compact
                              sides={entry.sides ?? []}
                              suggestedQuads={derivedQuads}
                              onToggleSide={(side) =>
                                patchAdditionalAnesthetic(entry.id, (cur) => ({
                                  ...cur,
                                  sides: cur.sides.includes(side)
                                    ? cur.sides.filter((s) => s !== side)
                                    : [...cur.sides, side],
                                }))
                              }
                              onSetSides={(nextSides) =>
                                patchAdditionalAnesthetic(entry.id, (cur) => ({
                                  ...cur,
                                  sides: nextSides,
                                }))
                              }
                            />
                          </div>

                          <div className="md:col-span-7">
                            <InjectionRoutesPicker
                              compact
                              sides={entry.sides ?? []}
                              suggestedQuads={derivedQuads}
                              routes={entry.routes ?? []}
                              onToggleRoute={(route) =>
                                patchAdditionalAnesthetic(entry.id, (cur) => ({
                                  ...cur,
                                  routes: cur.routes.includes(route)
                                    ? cur.routes.filter((r) => r !== route)
                                    : [...cur.routes, route],
                                }))
                              }
                              onAddRoutes={(routesToAdd) =>
                                patchAdditionalAnesthetic(entry.id, (cur) => ({
                                  ...cur,
                                  routes: Array.from(new Set([...cur.routes, ...routesToAdd])),
                                }))
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={handleAddAnotherAnesthetic}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {additionalList.length === 0
                      ? 'Add Additional Anesthetic (e.g., IANB Lido + Buccal Septo)'
                      : `Add Another Anesthetic (#${additionalList.length + 2})`}
                  </span>
                </button>
              </div>
            </>
          ))}
        </div>
      )}

      {/* 2. Nitrous Oxide (D9230) */}
      {nitrous.enabled && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => toggleCollapseBlock('nitrous')}
              aria-expanded={!collapsedBlocks.nitrous}
              className="flex items-center gap-2 text-left cursor-pointer group"
            >
              {collapsedBlocks.nitrous ? (
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
              )}
              <Wind className="w-4 h-4 text-teal-700 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                Nitrous Oxide / Oxygen Analgesia (D9230)
              </h3>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold text-teal-800">
                {collapsedBlocks.nitrous
                  ? `${nitrous.maxPercent} · ${nitrous.durationMins || '30'}m`
                  : 'Auto-adds D9230'}
              </span>
              <button
                type="button"
                onClick={() => toggleCollapseBlock('nitrous')}
                className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
              >
                {collapsedBlocks.nitrous ? 'Expand' : 'Collapse'}
              </button>
            </div>
          </div>

          {!collapsedBlocks.nitrous && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="n2o-flow"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Total Flow (L/min)
              </label>
              <input
                id="n2o-flow"
                type="text"
                value={nitrous.totalFlowLMin}
                onChange={(e) =>
                  onChangeNitrous((prev) => ({
                    ...prev,
                    totalFlowLMin: e.target.value,
                  }))
                }
                placeholder="5-6"
                className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">
                Max % N2O Titrated
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['30%', '35%', '40%', '45%', '50%'] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() =>
                      onChangeNitrous((prev) => ({ ...prev, maxPercent: pct }))
                    }
                    className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                      nitrous.maxPercent === pct
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pct}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="n2o-duration"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Duration (mins)
              </label>
              <input
                id="n2o-duration"
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={nitrous.durationMins}
                onChange={(e) =>
                  onChangeNitrous((prev) => ({
                    ...prev,
                    durationMins: e.target.value.replace(/\D/g, '').slice(0, 3),
                  }))
                }
                placeholder="30"
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>
          )}

        </div>
      )}

      {/* 3. Prescriptions (Rx) */}
      {smartRx.enabled && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => toggleCollapseBlock('rx')}
              aria-expanded={!collapsedBlocks.rx}
              className="flex items-center gap-2 text-left cursor-pointer group"
            >
              {collapsedBlocks.rx ? (
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
              )}
              <Pill className="w-4 h-4 text-teal-700 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                Prescriptions (Rx)
              </h3>
              {collapsedBlocks.rx && smartRx.selectedPresetIds.length > 0 && (
                <span className="text-xs text-slate-500 font-medium">
                  · {smartRx.selectedPresetIds.length} selected
                </span>
              )}
            </button>
            <div className="flex items-center gap-2">
              {pcnAllergy && (
                <span className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-md">
                  PCN Allergy Hard Lockout Active — Beta-Lactams Disabled
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleCollapseBlock('rx')}
                className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
              >
                {collapsedBlocks.rx ? 'Expand' : 'Collapse'}
              </button>
            </div>
          </div>

          {!collapsedBlocks.rx && (
          <>

          {/* Preset Medication Buttons */}
          <div className="flex flex-wrap gap-2">
            {settings.rxLibrary.map((rx) => {
              const lockedOut = pcnAllergy && rx.isPenicillinClass;
              const selected = smartRx.selectedPresetIds.includes(rx.id);
              const highlightAlt = pcnAllergy && rx.isPcnAlternative;

              return (
                <button
                  key={rx.id}
                  type="button"
                  disabled={lockedOut}
                  onClick={() => toggleRxPreset(rx.id, rx.isPenicillinClass)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 ${
                    lockedOut
                      ? 'bg-red-50 border-red-200 text-red-400 line-through cursor-not-allowed'
                      : selected
                        ? 'bg-teal-700 border-teal-700 text-white cursor-pointer'
                        : highlightAlt
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 hover:bg-emerald-100 cursor-pointer'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                  <span>{rx.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Clinical Indication */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-600">
              Clinical Indication
            </span>
            <div className="flex flex-wrap gap-1.5">
              {RX_INDICATIONS.map((ind) => (
                <button
                  key={ind}
                  type="button"
                  onClick={() =>
                    onChangeSmartRx((prev) => ({
                      ...prev,
                      indication: ind,
                      customIndication: '',
                    }))
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    smartRx.indication === ind && !smartRx.customIndication
                      ? 'bg-teal-50 border-teal-600 text-teal-900'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {ind}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={smartRx.customIndication}
              onChange={(e) =>
                onChangeSmartRx((prev) => ({
                  ...prev,
                  customIndication: e.target.value,
                }))
              }
              placeholder="Or type custom clinical indication..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Quick Rx Lookup Box */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
            <label
              htmlFor="ai-rx-shorthand"
              className="block text-xs font-semibold text-slate-700"
            >
              Quick Rx Lookup (e.g., &ldquo;amox and motrin&rdquo; or &ldquo;zpak + peridex for post-op&rdquo;)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="ai-rx-shorthand"
                type="text"
                value={smartRx.shorthandInput}
                onChange={(e) =>
                  onChangeSmartRx((prev) => ({
                    ...prev,
                    shorthandInput: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleInstantRxMatch();
                  }
                }}
                placeholder="Type shorthand Rx..."
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={handleInstantRxMatch}
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Instant Match
              </button>
              <button
                type="button"
                disabled={rxLoading || !smartRx.shorthandInput.trim()}
                onClick={handleGeminiRxMatch}
                className="px-3 py-1.5 text-xs font-semibold bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {rxLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI Parse (Gemini)</span>
              </button>
            </div>
            {smartRx.aiNotice && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span>{smartRx.aiNotice}</span>
              </p>
            )}
          </div>

          {smartRxPhi.length > 0 && (
            <div
              role="alert"
              className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-red-900"
            >
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>
                  Zero-PHI Alert: Possible {smartRxPhi.join(', ')} detected in Rx text.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSmartRx((prev) => ({
                    ...prev,
                    customIndication: redactPhiText(prev.customIndication),
                    shorthandInput: redactPhiText(prev.shorthandInput),
                  }))
                }
                className="px-2 py-0.5 text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white rounded flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Scrub PHI</span>
              </button>
            </div>
          )}

          {/* Selected Rx Summary */}
          {smartRx.selectedPresetIds.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {smartRx.selectedPresetIds.map((id) => {
                const rx = settings.rxLibrary.find((r) => r.id === id);
                if (!rx) return null;
                return (
                  <div
                    key={rx.id}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 space-y-1"
                  >
                    <div className="font-semibold flex flex-wrap items-center gap-2">
                      <span>
                        {rx.medication} · Disp: {rx.disp} · Sig: {rx.sig}
                      </span>
                      {isControlledRxPreset(rx) && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-amber-100 text-amber-900 border border-amber-300 rounded">
                          Controlled / PMP
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PMP Verification Box for Controlled Substances */}
          {hasControlledSelected && (
            <div
              className={`p-3.5 rounded-lg border space-y-2.5 ${
                smartRx.pmpChecked === 'yes'
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-300'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      smartRx.pmpChecked === 'yes' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-900">
                    Controlled Substance — Was the PMP Checked?
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSmartRx((prev) => ({ ...prev, pmpChecked: 'yes' }))
                    }
                    className={`px-3 py-1 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                      smartRx.pmpChecked === 'yes'
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    Yes — PMP Checked
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSmartRx((prev) => ({ ...prev, pmpChecked: 'no' }))
                    }
                    className={`px-3 py-1 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                      smartRx.pmpChecked === 'no'
                        ? 'bg-amber-700 border-amber-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-amber-100'
                    }`}
                  >
                    No / Not Yet
                  </button>
                </div>
              </div>
              {smartRx.pmpChecked === 'yes' ? (
                <p className="text-[11px] text-emerald-900 leading-relaxed bg-white/70 border border-emerald-200 rounded p-2">
                  {PMP_COUNSELING_TEXT}
                </p>
              ) : (
                <p className="text-[11px] text-amber-900">
                  Select &ldquo;Yes — PMP Checked&rdquo; once the state Prescription Monitoring Program has been checked and addiction / OTC-first / DEA disposal counseling is reviewed.
                </p>
              )}
            </div>
          )}
          </>
          )}
        </div>
      )}

      {/* PMP Verification Pop-Up Modal */}
      {showPmpPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pmp-modal-title"
        >
          <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="pmp-modal-title"
                  className="text-sm font-bold text-slate-900"
                >
                  Was the PMP Checked?
                </h3>
                <p className="text-xs text-slate-600">
                  You selected a controlled substance pain medication. Confirm whether the Prescription Monitoring Program (PMP) was checked and opioid counseling was completed.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Added to clinical note if &ldquo;Yes&rdquo;:
              </span>
              <p className="text-xs text-slate-800 leading-relaxed">
                {PMP_COUNSELING_TEXT}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onChangeSmartRx((prev) => ({ ...prev, pmpChecked: 'no' }));
                  setShowPmpPrompt(false);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                No / Not Yet
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSmartRx((prev) => ({ ...prev, pmpChecked: 'yes' }));
                  setShowPmpPrompt(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Yes — PMP Checked &amp; Counseled</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Informed Refusal / Declined Ideal Treatment */}
      {compromisedTx.enabled && (
        <div className="bg-white border border-amber-300 rounded-xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleCollapseBlock('refusal')}
                aria-expanded={!collapsedBlocks.refusal}
                className="flex items-center gap-2 text-left cursor-pointer group"
              >
                {collapsedBlocks.refusal ? (
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-700 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-amber-700 shrink-0" />
                )}
                <ShieldOff className="w-4 h-4 text-amber-700 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800">
                  Informed Refusal (Declined Ideal Treatment)
                </h3>
                {collapsedBlocks.refusal && compromisedTx.declinedItems.length > 0 && (
                  <span className="text-xs text-amber-900 font-medium">
                    · {compromisedTx.declinedItems.length} item(s)
                  </span>
                )}
              </button>
              {!collapsedBlocks.refusal && (
                <p className="text-[11px] text-slate-500 pl-6">
                  Use when a patient refuses recommended ideal treatment (e.g., declines a crown and opts for a large filling, or declines a bone graft after extraction).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleCollapseBlock('refusal')}
              className="px-2 py-1 text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-md cursor-pointer shrink-0"
            >
              {collapsedBlocks.refusal ? 'Expand' : 'Collapse'}
            </button>
          </div>
          {!collapsedBlocks.refusal && (
          <>
          <div className="flex flex-wrap gap-2">
            {DECLINED_TX_OPTIONS.map((opt) => {
              const selected = compromisedTx.declinedItems.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleDeclinedItem(opt)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-600 border-amber-600 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={compromisedTx.customDeclinedText}
            onChange={(e) =>
              onChangeCompromisedTx((prev) => ({
                ...prev,
                customDeclinedText: e.target.value,
              }))
            }
            placeholder="Custom declined procedure or informed refusal specifics..."
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {declinedPhi.length > 0 && (
            <div
              role="alert"
              className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-red-900"
            >
              <div className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>
                  Zero-PHI Alert: Possible {declinedPhi.join(', ')} detected.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeCompromisedTx((prev) => ({
                    ...prev,
                    customDeclinedText: redactPhiText(prev.customDeclinedText),
                  }))
                }
                className="px-2 py-0.5 text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white rounded flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Scrub PHI</span>
              </button>
            </div>
          )}
          </>
          )}
        </div>
      )}
    </section>
  );
};
