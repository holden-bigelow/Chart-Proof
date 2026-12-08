import React from 'react';
import { Crown } from 'lucide-react';
import type { CrownBridgeProcedureData, SupplyCloset } from '../types/clinical';
import { ToothSelector } from './ToothSelector';
import { getClinicShades, getSupplyOptions, STRUCTURAL_JUSTIFICATIONS } from '../data/defaults';

interface CrownBridgeBuilderProps {
  data: CrownBridgeProcedureData;
  supplyCloset: SupplyCloset;
  onChange: (updater: (prev: CrownBridgeProcedureData) => CrownBridgeProcedureData) => void;
}

export const CrownBridgeBuilder: React.FC<CrownBridgeBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const shadeOptions = getClinicShades(supplyCloset, data.shade);
  const crownMaterials = getSupplyOptions(
    supplyCloset,
    'defaultCrownMaterial',
    [
      'Monolithic Zirconia',
      'e.max Lithium Disilicate',
      'Porcelain Fused to Metal (PFM)',
      'Full Cast Gold',
    ],
    data.crownMaterial
  );
  const labOptions = getSupplyOptions(supplyCloset, 'defaultLab', [], data.labName);
  const activeCore = data.coreMaterialUsed || supplyCloset.coreMaterial;
  const activeBond = data.bondingAgentUsed || supplyCloset.bondingAgent;
  const activeCement = data.cementUsed || supplyCloset.finalCement;
  const coreOptions = getSupplyOptions(supplyCloset, 'coreMaterial', [], activeCore);
  const bondOptions = getSupplyOptions(supplyCloset, 'bondingAgent', [], activeBond);
  const cementOptions = getSupplyOptions(supplyCloset, 'finalCement', [], activeCement);

  return (
    <div className="space-y-4">
      {/* Subtype & CDT Selection */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'crown_prep', label: 'Crown Prep' },
              { id: 'crown_delivery', label: 'Crown Delivery' },
              { id: 'bridge_prep', label: 'Bridge Prep' },
            ] as const
          ).map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  subtype: sub.id,
                  cdtCode:
                    sub.id === 'bridge_prep'
                      ? 'D6240/D6740'
                      : prev.cdtCode === 'D6240/D6740'
                        ? 'D2740'
                        : prev.cdtCode,
                }))
              }
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                data.subtype === sub.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>

        {data.subtype !== 'bridge_prep' && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600">CDT:</span>
            {(['D2740', 'D2750', 'D2790'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, cdtCode: code }))}
                className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                  data.cdtCode === code
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Universal Tooth Selector */}
      <ToothSelector
        selectedTeeth={data.teeth}
        onChangeTeeth={(teeth) => onChange((prev) => ({ ...prev, teeth }))}
      />

      {/* Multi-Tooth Crown Per-Tooth Diagnosis, Caries Depth & Shade */}
      {data.teeth.length > 1 && data.subtype !== 'crown_delivery' && (
        <div className="space-y-2 pt-2 border-t border-[#EFECE4]">
          <span className="block text-xs font-bold text-[#1C2421]">
            Per-Tooth Crown Diagnosis, Caries Depth &amp; Shade ({data.teeth.length} Teeth)
          </span>
          <div className="space-y-2">
            {data.teeth.map((t) => {
              const key = String(t);
              const entry = data.perToothDetails?.[key];
              const updateCrownTooth = (
                patch: Partial<{
                  justification: string;
                  cariesDepth: '' | 'Moderate Dentin' | 'Deep Dentin (Near Pulp)';
                  shade: string;
                }>
              ) =>
                onChange((prev) => ({
                  ...prev,
                  perToothDetails: {
                    ...(prev.perToothDetails ?? {}),
                    [key]: {
                      toothId: t,
                      justification:
                        prev.perToothDetails?.[key]?.justification ??
                        prev.structuralJustifications[0] ??
                        STRUCTURAL_JUSTIFICATIONS[0],
                      cariesDepth:
                        prev.perToothDetails?.[key]?.cariesDepth ?? 'Moderate Dentin',
                      shade: prev.perToothDetails?.[key]?.shade ?? prev.shade,
                      ...patch,
                    },
                  },
                }));

              return (
                <div
                  key={t}
                  className="p-3 rounded-xl bg-[#FCFBF8] border border-[#E5DFD3] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <div className="sm:col-span-2">
                    <span className="inline-flex px-2.5 py-1 rounded-md bg-[#1E4D42] text-[#F8F6F1] font-mono text-xs font-bold">
                      #{t}
                    </span>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                      Diagnosis / Justification
                    </label>
                    <select
                      value={
                        entry?.justification ??
                        data.structuralJustifications[0] ??
                        STRUCTURAL_JUSTIFICATIONS[0]
                      }
                      onChange={(e) => updateCrownTooth({ justification: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                    >
                      {STRUCTURAL_JUSTIFICATIONS.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                      Caries Depth
                    </label>
                    <select
                      value={entry?.cariesDepth ?? 'Moderate Dentin'}
                      onChange={(e) =>
                        updateCrownTooth({
                          cariesDepth: e.target.value as
                            | 'Moderate Dentin'
                            | 'Deep Dentin (Near Pulp)',
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                    >
                      <option value="Moderate Dentin">Moderate Dentin</option>
                      <option value="Deep Dentin (Near Pulp)">Deep Dentin (Near Pulp)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                      Shade
                    </label>
                    <select
                      value={entry?.shade ?? data.shade}
                      onChange={(e) => updateCrownTooth({ shade: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                    >
                      {shadeOptions.map((sh) => (
                        <option key={sh} value={sh}>
                          {sh}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pre-Op Radiograph Type */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700">
            Pre-Op Radiographs Reviewed:
          </span>
          <div className="flex items-center gap-1.5">
            {(['PA & BW', 'PA only', 'FMX / CBCT'] as const).map((rad) => (
              <button
                key={rad}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, radiographType: rad }))}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  data.radiographType === rad
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {rad}
              </button>
            ))}
          </div>
        </div>

        {data.subtype !== 'crown_delivery' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">
              Confirmation:
            </span>
            <button
              type="button"
              aria-pressed={Boolean(data.bwCariesConfirmed)}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  bwCariesConfirmed: !prev.bwCariesConfirmed,
                }))
              }
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                data.bwCariesConfirmed
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              X-rays Reviewed
            </button>
            <button
              type="button"
              aria-pressed={Boolean(data.clinicallyConfirmed)}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  clinicallyConfirmed: !prev.clinicallyConfirmed,
                }))
              }
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                data.clinicallyConfirmed
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Clinically confirmed
            </button>
          </div>
        )}
      </div>

      {data.subtype !== 'crown_delivery' && (
        <>

          {/* Conditional Core Buildup (D2950) & Pulp Cap (D3110/D3120) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            {/* Core Buildup */}
            <div
              className={`p-3.5 rounded-lg border space-y-2.5 ${
                data.coreBuildupEnabled
                  ? 'bg-teal-50 border-teal-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-slate-900">
                  Core Buildup (D2950)
                </span>
                <input
                  type="checkbox"
                  checked={data.coreBuildupEnabled}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      coreBuildupEnabled: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
              </label>
              {data.coreBuildupEnabled ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <select
                      value={activeBond}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          bondingAgentUsed: e.target.value,
                        }))
                      }
                      className="px-2 py-1 text-[11px] font-semibold bg-white border border-teal-300 rounded-md text-slate-900"
                    >
                      {bondOptions.map((b) => (
                        <option key={b} value={b}>
                          Bond: {b}
                        </option>
                      ))}
                    </select>
                    <select
                      value={activeCore}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          coreMaterialUsed: e.target.value,
                        }))
                      }
                      className="px-2 py-1 text-[11px] font-semibold bg-white border border-teal-300 rounded-md text-slate-900"
                    >
                      {coreOptions.map((c) => (
                        <option key={c} value={c}>
                          Core: {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={data.coreBuildupIndication}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        coreBuildupIndication: e.target.value,
                      }))
                    }
                    placeholder="D2950 clinical indication..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-teal-300 rounded-md text-slate-900"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Toggle ON if &gt;50% coronal loss requires D2950 core retention.
                </p>
              )}
            </div>

            {/* Deep Caries Pulp Cap */}
            <div
              className={`p-3.5 rounded-lg border space-y-2.5 ${
                data.pulpCapEnabled
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-slate-900">
                  Deep Caries Pulp Cap (D3110/D3120)
                </span>
                <input
                  type="checkbox"
                  checked={data.pulpCapEnabled}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      pulpCapEnabled: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                />
              </label>
              {data.pulpCapEnabled ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['Indirect Pulp Cap (D3120)', 'Direct Pulp Cap (D3110)'] as const
                    ).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, pulpCapType: type }))
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                          data.pulpCapType === type
                            ? 'bg-amber-700 border-amber-700 text-white'
                            : 'bg-white border-amber-300 text-amber-900'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-900">
                    Liner: <strong>{supplyCloset.pulpLiner}</strong> · Guarded pulpal prognosis &amp; endo risk disclosed.
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Toggle ON if deep excavation near pulp requires {supplyCloset.pulpLiner}.
                </p>
              )}
            </div>
          </div>

          {/* Margin, Impression, Material, Shade & Lab */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Margin Design
              </span>
              <select
                value={data.marginDesign}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    marginDesign: e.target.value as CrownBridgeProcedureData['marginDesign'],
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="Chamfer">Chamfer</option>
                <option value="Shoulder">Shoulder</option>
                <option value="Feather / Knife-edge">Feather / Knife-edge</option>
              </select>
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Impression / Scan
              </span>
              <select
                value={data.impressionMethod}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    impressionMethod: e.target.value as CrownBridgeProcedureData['impressionMethod'],
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="Digital Scan">Digital Scan ({supplyCloset.scanner})</option>
                <option value="PVS Impression">PVS ({supplyCloset.prelimMatrix})</option>
              </select>
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Final Crown Material
              </span>
              <select
                value={data.crownMaterial}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, crownMaterial: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                {crownMaterials.map((mat) => (
                  <option key={mat} value={mat}>
                    {mat === supplyCloset.defaultCrownMaterial ? `${mat} (Default)` : mat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Shade &amp; Lab
              </span>
              <div className="flex gap-1.5">
                <select
                  value={data.shade}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, shade: e.target.value }))
                  }
                  className="w-20 px-2 py-1.5 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
                >
                  {shadeOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {labOptions.length > 1 ? (
                  <select
                    value={data.labName}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, labName: e.target.value }))
                    }
                    className="flex-1 min-w-0 px-2 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
                  >
                    {labOptions.map((lab) => (
                      <option key={lab} value={lab}>
                        {lab}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={data.labName}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, labName: e.target.value }))
                    }
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Clinical Options (Quick Toggles) */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  retractionUsed: !prev.retractionUsed,
                }))
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                data.retractionUsed
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Retraction ({supplyCloset.hemostaticRetraction})
            </button>

            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  provisionalPlaced: !prev.provisionalPlaced,
                }))
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                data.provisionalPlaced
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Provisional ({supplyCloset.tempMaterial} + {supplyCloset.tempCement})
            </button>
          </div>
        </>
      )}

      {data.subtype === 'crown_delivery' && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Crown className="w-4 h-4 text-teal-700" />
            <span>
              Delivery Protocol Synced with Supply Closet ({supplyCloset.finalCement})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Material
              </span>
              <select
                value={data.crownMaterial}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, crownMaterial: e.target.value }))
                }
                className="w-full px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded"
              >
                {crownMaterials.map((mat) => (
                  <option key={mat} value={mat}>
                    {mat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Final Cement
              </span>
              <select
                value={activeCement}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, cementUsed: e.target.value }))
                }
                className="w-full px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded"
              >
                {cementOptions.map((cem) => (
                  <option key={cem} value={cem}>
                    {cem}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Verified Shade
              </span>
              <select
                value={data.shade}
                onChange={(e) => onChange((prev) => ({ ...prev, shade: e.target.value }))}
                className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              >
                {shadeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
