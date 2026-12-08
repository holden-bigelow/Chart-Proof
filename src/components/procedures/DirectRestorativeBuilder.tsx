import React from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import type {
  CompositeMaterialEntry,
  DirectRestorativeData,
  DirectRestorativeToothEntry,
  MatrixSystemOption,
  SupplyCloset,
  SurfaceCode,
} from '../../types/clinical';
import { ToothSelector } from '../ToothSelector';
import {
  computeDirectRestorativeCdt,
  computeSingleToothRestorativeCdt,
  formatSurfaceForTooth,
  formatSurfacesForTooth,
} from '../../utils/noteGenerator';
import {
  getClinicShades,
  getSupplyOptions,
  MATRIX_SYSTEM_OPTIONS,
} from '../../data/defaults';

interface DirectRestorativeBuilderProps {
  data: DirectRestorativeData;
  supplyCloset: SupplyCloset;
  onChange: (
    updater: (prev: DirectRestorativeData) => DirectRestorativeData
  ) => void;
}

const SURFACES: SurfaceCode[] = ['M', 'O', 'I', 'D', 'B/F', 'L'];
const DIAGNOSES: DirectRestorativeData['diagnosis'][] = [
  'Primary Caries',
  'Recurrent Caries',
  'Fractured Restoration',
  'Fractured Cusp/Incisal Edge',
  'Non-carious Cervical Lesion / Abfraction',
];

export const DirectRestorativeBuilder: React.FC<DirectRestorativeBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const cdt = computeDirectRestorativeCdt(data);
  const allToothIds = [
    ...data.teeth.map((t) => String(t)),
    ...data.primaryTeeth.map((p) => p.toUpperCase()),
  ];
  const isMultiTooth = allToothIds.length > 1;
  const singleToothId = allToothIds.length === 1 ? allToothIds[0] : undefined;

  const activeComposite = data.compositeUsed || supplyCloset.composite;
  const activeFlowable = data.flowableUsed || supplyCloset.flowable;
  const activeBond = data.bondingAgentUsed || supplyCloset.bondingAgent;
  const compositeOptions = getSupplyOptions(supplyCloset, 'composite', [], activeComposite);
  const flowableOptions = getSupplyOptions(supplyCloset, 'flowable', [], activeFlowable);
  const bondOptions = getSupplyOptions(supplyCloset, 'bondingAgent', [], activeBond);
  const shadeOptions = getClinicShades(supplyCloset, data.shade);

  const layers: CompositeMaterialEntry[] =
    data.compositeLayers && data.compositeLayers.length > 0
      ? data.compositeLayers
      : [
          {
            id: 'comp-1',
            composite: activeComposite,
            shade: data.shade || shadeOptions[0] || 'A2',
            layerNote: '',
          },
        ];

  const commitLayers = (nextLayers: CompositeMaterialEntry[]) => {
    onChange((prev) => ({
      ...prev,
      compositeLayers: nextLayers,
      compositeUsed: nextLayers[0]?.composite || supplyCloset.composite,
      shade: nextLayers[0]?.shade || prev.shade,
    }));
  };

  const handleAddCompositeLayer = () => {
    const nextIdx = layers.length;
    const nextComposite =
      compositeOptions[nextIdx] ?? compositeOptions[0] ?? supplyCloset.composite;
    const defaultShade = layers[layers.length - 1]?.shade || shadeOptions[0] || 'A2';
    commitLayers([
      ...layers,
      {
        id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        composite: nextComposite,
        shade: defaultShade,
        layerNote: '',
      },
    ]);
  };

  const handlePresetThreeComposites = () => {
    const baseShade = layers[0]?.shade || shadeOptions[0] || 'A2';
    const nextLayers: CompositeMaterialEntry[] = [0, 1, 2].map((idx) => ({
      id: `comp-${Date.now()}-${idx}`,
      composite:
        idx === 0
          ? layers[0]?.composite || supplyCloset.composite
          : compositeOptions[idx] ?? layers[0]?.composite ?? supplyCloset.composite,
      shade: baseShade,
      layerNote: '',
    }));
    commitLayers(nextLayers);
  };

  const handleUpdateLayer = (
    id: string,
    patch: Partial<CompositeMaterialEntry>
  ) => {
    commitLayers(
      layers.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry))
    );
  };

  const handleRemoveLayer = (id: string) => {
    if (layers.length <= 1) return;
    commitLayers(layers.filter((entry) => entry.id !== id));
  };

  const toggleSurface = (surf: SurfaceCode) => {
    onChange((prev) => {
      const exists = prev.surfaces.includes(surf);
      return {
        ...prev,
        surfaces: exists
          ? prev.surfaces.filter((s) => s !== surf)
          : [...prev.surfaces, surf],
      };
    });
  };

  const getToothEntry = (toothId: string): DirectRestorativeToothEntry => {
    const existing = data.perToothDetails?.[toothId];
    if (existing) return existing;
    return {
      toothId,
      surfaces: [],
      shade: data.shade || shadeOptions[0] || 'A2',
      composite: activeComposite,
      matrixSystem: data.matrixSystemUsed || 'None / Freehand',
      diagnosis: data.diagnosis || 'Primary Caries',
      cariesDepth: data.cariesDepth || 'Moderate Dentin',
      pulpCapChoice: data.pulpCapChoice || 'None',
    };
  };

  const handleTeethSelectionChange = (
    nextTeeth: number[],
    nextPrimaryTeeth: string[]
  ) => {
    onChange((prev) => {
      const prevIds = [
        ...prev.teeth.map((t) => String(t)),
        ...prev.primaryTeeth.map((p) => p.toUpperCase()),
      ];
      const nextIds = [
        ...nextTeeth.map((t) => String(t)),
        ...nextPrimaryTeeth.map((p) => p.toUpperCase()),
      ];
      const nextMap: Record<string, DirectRestorativeToothEntry> = {
        ...(prev.perToothDetails ?? {}),
      };

      if (prevIds.length === 1 && nextIds.length > 1) {
        const firstId = prevIds[0];
        if (!nextMap[firstId]) {
          nextMap[firstId] = {
            toothId: firstId,
            surfaces: [...prev.surfaces],
            shade: prev.shade || shadeOptions[0] || 'A2',
            composite: prev.compositeUsed || supplyCloset.composite,
            matrixSystem: prev.matrixSystemUsed || 'None / Freehand',
            diagnosis: prev.diagnosis || 'Primary Caries',
            cariesDepth: prev.cariesDepth || 'Moderate Dentin',
            pulpCapChoice: prev.pulpCapChoice || 'None',
          };
        }
      }

      if (nextIds.length > 1) {
        nextIds.forEach((tid) => {
          if (!nextMap[tid]) {
            nextMap[tid] = {
              toothId: tid,
              surfaces: [],
              shade: prev.shade || shadeOptions[0] || 'A2',
              composite: prev.compositeUsed || supplyCloset.composite,
              matrixSystem: 'None / Freehand',
              diagnosis: 'Primary Caries',
              cariesDepth: 'Moderate Dentin',
              pulpCapChoice: 'None',
            };
          }
        });
      }

      return {
        ...prev,
        teeth: nextTeeth,
        primaryTeeth: nextPrimaryTeeth,
        perToothDetails: nextIds.length > 1 ? nextMap : prev.perToothDetails,
      };
    });
  };

  const updateToothEntry = (
    toothId: string,
    updater: (prevEntry: DirectRestorativeToothEntry) => DirectRestorativeToothEntry
  ) => {
    onChange((prev) => {
      const currentMap = prev.perToothDetails ?? {};
      const baseEntry: DirectRestorativeToothEntry = currentMap[toothId] ?? {
        toothId,
        surfaces: [...prev.surfaces],
        shade: prev.shade || shadeOptions[0] || 'A2',
        composite: prev.compositeUsed || supplyCloset.composite,
        matrixSystem: prev.matrixSystemUsed || 'None / Freehand',
        diagnosis: prev.diagnosis || 'Primary Caries',
        cariesDepth: prev.cariesDepth || 'Moderate Dentin',
        pulpCapChoice: prev.pulpCapChoice || 'None',
      };
      return {
        ...prev,
        perToothDetails: {
          ...currentMap,
          [toothId]: updater(baseEntry),
        },
      };
    });
  };

  const activeMatrix: MatrixSystemOption =
    data.matrixSystemUsed ??
    (data.wedgeAndRingVerified ? 'Garrison Sectional' : 'None / Freehand');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#1C2421]">
          Auto-Computed CDT Code:
        </span>
        <span className="px-2.5 py-1 text-xs font-mono font-bold bg-[#ECF3F0] border border-[#C5DDD3] text-[#1E4D42] rounded-lg tabular-nums">
          {cdt.code} · {cdt.desc}
        </span>
      </div>

      {/* Tooth Selector (#1-32 or Primary A-T) — supports multi-tooth combined fillings */}
      <ToothSelector
        selectedTeeth={data.teeth}
        onChangeTeeth={(teeth) => handleTeethSelectionChange(teeth, data.primaryTeeth)}
        primaryTeeth={data.primaryTeeth}
        onChangePrimaryTeeth={(primaryTeeth) =>
          handleTeethSelectionChange(data.teeth, primaryTeeth)
        }
        label="Tooth Selector (Select 1 or multiple teeth to combine)"
      />

      {/* MULTI-TOOTH COMBINED BREAKDOWN vs SINGLE-TOOTH SURFACES */}
      {isMultiTooth ? (
        <div className="space-y-2.5 pt-2 border-t border-[#EFECE4]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1C2421]">
              Combined Multi-Tooth Fillings ({allToothIds.length} Teeth) — Individual Surfaces, Shade &amp; Matrix
            </span>
            <span className="text-[11px] text-[#5A635E]">
              Auto-labels B (posterior) vs F (anterior)
            </span>
          </div>

          <div className="space-y-2.5">
            {allToothIds.map((tid) => {
              const entry = getToothEntry(tid);
              const tCdt = computeSingleToothRestorativeCdt(tid, entry.surfaces.length);
              const tSurfLabel =
                entry.surfaces.length > 0
                  ? formatSurfacesForTooth(entry.surfaces, tid)
                  : 'Select surfaces';
              const rowShades = getClinicShades(supplyCloset, entry.shade);
              const rowComps = getSupplyOptions(
                supplyCloset,
                'composite',
                [],
                entry.composite || activeComposite
              );

              return (
                <div
                  key={tid}
                  className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E5DFD3] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#1E4D42] text-[#F8F6F1] font-mono text-xs font-bold">
                        #{tid}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#1C2421]">
                        {tSurfLabel}
                      </span>
                      <span className="text-[11px] font-mono text-[#1E4D42] bg-[#ECF3F0] px-2 py-0.5 rounded">
                        {tCdt.code}
                      </span>
                    </div>

                    {/* Per-tooth Surface Buttons (smart B vs F) */}
                    <div className="flex flex-wrap gap-1">
                      {SURFACES.map((s) => {
                        const active = entry.surfaces.includes(s);
                        const label = formatSurfaceForTooth(s, tid);
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() =>
                              updateToothEntry(tid, (prevEntry) => {
                                const exists = prevEntry.surfaces.includes(s);
                                return {
                                  ...prevEntry,
                                  surfaces: exists
                                    ? prevEntry.surfaces.filter((x) => x !== s)
                                    : [...prevEntry.surfaces, s],
                                };
                              })
                            }
                            className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                                : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Per-tooth Shade, Composite & Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Shade
                      </label>
                      <select
                        value={entry.shade}
                        onChange={(e) =>
                          updateToothEntry(tid, (prevEntry) => ({
                            ...prevEntry,
                            shade: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                      >
                        {rowShades.map((sh) => (
                          <option key={sh} value={sh}>
                            {sh}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-5">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Composite
                      </label>
                      <select
                        value={entry.composite || activeComposite}
                        onChange={(e) =>
                          updateToothEntry(tid, (prevEntry) => ({
                            ...prevEntry,
                            composite: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                      >
                        {rowComps.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Matrix (Optional)
                      </label>
                      <select
                        value={entry.matrixSystem || 'None / Freehand'}
                        onChange={(e) =>
                          updateToothEntry(tid, (prevEntry) => ({
                            ...prevEntry,
                            matrixSystem: e.target.value as MatrixSystemOption,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                      >
                        {MATRIX_SYSTEM_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Per-tooth Diagnosis & Caries Depth */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-6">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Diagnosis (Tooth #{tid})
                      </label>
                      <select
                        value={entry.diagnosis || data.diagnosis || 'Primary Caries'}
                        onChange={(e) =>
                          updateToothEntry(tid, (prevEntry) => ({
                            ...prevEntry,
                            diagnosis: e.target.value as DirectRestorativeData['diagnosis'],
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                      >
                        {DIAGNOSES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Caries Depth (Tooth #{tid})
                      </label>
                      <select
                        value={entry.cariesDepth || data.cariesDepth || 'Moderate Dentin'}
                        onChange={(e) =>
                          updateToothEntry(tid, (prevEntry) => ({
                            ...prevEntry,
                            cariesDepth: e.target.value as DirectRestorativeData['cariesDepth'],
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
                      >
                        <option value="Moderate Dentin">Moderate Dentin</option>
                        <option value="Deep Dentin (Near Pulp)">Deep Dentin (Near Pulp)</option>
                      </select>
                    </div>
                  </div>

                  {(entry.cariesDepth || data.cariesDepth) === 'Deep Dentin (Near Pulp)' && (
                    <div className="p-2.5 rounded-lg bg-[#FDF6EC] border border-[#F2D8B1] flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-[#7C3E0B]">
                        #{tid} Pulp Cap:
                      </span>
                      {(
                        [
                          'None',
                          'Indirect Pulp Cap — No Exposure',
                          'Direct Pulp Cap — Pinpoint Exposure (D3110)',
                        ] as const
                      ).map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() =>
                            updateToothEntry(tid, (prevEntry) => ({
                              ...prevEntry,
                              pulpCapChoice: cap,
                            }))
                          }
                          className={`px-2 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                            (entry.pulpCapChoice || 'None') === cap
                              ? 'bg-[#A65614] border-[#A65614] text-white'
                              : 'bg-white border-[#F2D8B1] text-[#7C3E0B]'
                          }`}
                        >
                          {cap}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Single-Tooth Surface Multi-Select (Smart B vs F) */
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1C2421]">
              Restored Surfaces <span className="text-[#9B2C2C]">*</span>
            </span>
            <span className="text-[11px] font-mono text-[#5A635E] tabular-nums">
              {data.surfaces.length > 0
                ? `${formatSurfacesForTooth(data.surfaces, singleToothId)} (${data.surfaces.length} surface${
                    data.surfaces.length > 1 ? 's' : ''
                  })`
                : 'Select surfaces'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SURFACES.map((s) => {
              const active = data.surfaces.includes(s);
              const label = formatSurfaceForTooth(s, singleToothId);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSurface(s)}
                  className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                      : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Diagnosis / Justification (Single-Tooth Only — multi-tooth has per-tooth Diagnosis & Depth above) */}
      {!isMultiTooth ? (
        <>
          <div className="space-y-2 pt-2 border-t border-[#EFECE4]">
            <span className="block text-xs font-bold text-[#1C2421]">
              Diagnosis / Clinical Justification <span className="text-[#9B2C2C]">*</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DIAGNOSES.map((diag) => {
                const active = data.diagnosis === diag;
                return (
                  <button
                    key={diag}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, diagnosis: diag }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                        : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                    }`}
                  >
                    {diag}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-[#5A635E] mr-1">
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
                className={`px-3 py-1 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  data.bwCariesConfirmed
                    ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                    : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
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
                className={`px-3 py-1 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  data.clinicallyConfirmed
                    ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                    : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                }`}
              >
                Clinically confirmed
              </button>
            </div>
          </div>

          {/* Caries Depth & Conditional Pulp Cap */}
          <div className="space-y-2.5 pt-2 border-t border-[#EFECE4]">
            <span className="block text-xs font-bold text-[#1C2421]">
              Caries Depth <span className="text-[#9B2C2C]">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {(['Moderate Dentin', 'Deep Dentin (Near Pulp)'] as const).map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      cariesDepth: depth,
                      pulpCapChoice:
                        depth === 'Moderate Dentin' ? 'None' : prev.pulpCapChoice,
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    data.cariesDepth === depth
                      ? depth.startsWith('Deep')
                        ? 'bg-[#A65614] border-[#A65614] text-white'
                        : 'bg-[#1E4D42] border-[#1E4D42] text-white'
                      : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                  }`}
                >
                  {depth}
                </button>
              ))}
            </div>

            {data.cariesDepth === 'Deep Dentin (Near Pulp)' && (
              <div className="p-3 bg-[#FDF6EC] border border-[#F2D8B1] rounded-xl space-y-2">
                <span className="block text-xs font-bold text-[#7C3E0B]">
                  Deep Excavation — Pulp Cap Protocol ({supplyCloset.disinfectant} +{' '}
                  {supplyCloset.pulpLiner}) <span className="text-[#9B2C2C]">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      'Indirect Pulp Cap — No Exposure',
                      'Direct Pulp Cap — Pinpoint Exposure (D3110)',
                    ] as const
                  ).map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, pulpCapChoice: cap }))
                      }
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                        data.pulpCapChoice === cap
                          ? 'bg-[#A65614] border-[#A65614] text-white'
                          : 'bg-white border-[#F2D8B1] text-[#7C3E0B] hover:bg-[#FAEBD7]'
                      }`}
                    >
                      {cap}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#7C3E0B]">
                  Guarded pulpal prognosis &amp; future RCT warning will be appended automatically.
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-[#5A635E] mr-1">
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
            className={`px-3 py-1 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              data.bwCariesConfirmed
                ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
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
            className={`px-3 py-1 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              data.clinicallyConfirmed
                ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
            }`}
          >
            Clinically confirmed
          </button>
        </div>
      )}

      {/* Matrix System Options (Optional — Never Forced) */}
      {!isMultiTooth && (
        <div className="space-y-2 pt-2 border-t border-[#EFECE4]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1C2421]">
              Matrix System <span className="text-[11px] font-normal text-[#5A635E]">(Optional)</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MATRIX_SYSTEM_OPTIONS.map((matrix) => {
              const active = activeMatrix === matrix;
              return (
                <button
                  key={matrix}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      matrixSystemUsed: matrix,
                      wedgeAndRingVerified: matrix !== 'None / Freehand',
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E4D42] border-[#1E4D42] text-white'
                      : 'bg-white border-[#D4CCBC] text-[#1C2421] hover:bg-[#F2EFE8]'
                  }`}
                >
                  {matrix}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Protocol & Supply Closet Materials */}
      <div className="p-4 bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#5A635E] leading-relaxed">
            <strong className="text-[#1C2421]">Office Protocol:</strong>{' '}
            {supplyCloset.isolation} ·{' '}
            <span className="font-semibold text-[#1E4D42]">Selective Enamel Etch</span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-[#5A635E] whitespace-nowrap">
              Bonding Agent:
            </label>
            <select
              value={activeBond}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, bondingAgentUsed: e.target.value }))
              }
              className="px-2.5 py-1 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
            >
              {bondOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Single-Tooth Multi-Composite + Shade Rows */}
        {!isMultiTooth && (
          <div className="space-y-2 pt-2 border-t border-[#EFECE4]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#1C2421]">
                  Composites &amp; Shades Used
                </span>
                {layers.length > 1 && (
                  <span className="text-[11px] font-mono font-semibold text-[#1E4D42] tabular-nums">
                    · {layers.length} composites
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {layers.length === 1 && (
                  <button
                    type="button"
                    onClick={handlePresetThreeComposites}
                    title="Expand to 3 composite & shade rows"
                    className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-[#F2EFE8] border border-[#D4CCBC] text-[#1C2421] rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Layers className="w-3 h-3 text-[#1E4D42]" />
                    <span>3 Composites</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddCompositeLayer}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-[#1E4D42] hover:bg-[#163B32] text-white rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Composite</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {layers.map((entry, idx) => {
                const rowCompositeOptions = getSupplyOptions(
                  supplyCloset,
                  'composite',
                  [],
                  entry.composite
                );
                const rowShadeOptions = getClinicShades(supplyCloset, entry.shade);
                return (
                  <div
                    key={entry.id}
                    className="p-2.5 bg-white border border-[#E5DFD3] rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className={layers.length > 1 ? 'sm:col-span-7' : 'sm:col-span-8'}>
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        {layers.length > 1 ? `Composite #${idx + 1}` : 'Composite'}
                      </label>
                      <select
                        value={entry.composite}
                        onChange={(e) =>
                          handleUpdateLayer(entry.id, { composite: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-[#F8F6F1] border border-[#D4CCBC] rounded-lg"
                      >
                        {rowCompositeOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-[#5A635E] mb-0.5">
                        Shade
                      </label>
                      <select
                        value={entry.shade}
                        onChange={(e) =>
                          handleUpdateLayer(entry.id, { shade: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-[#F8F6F1] border border-[#D4CCBC] rounded-lg"
                      >
                        {rowShadeOptions.map((sh) => (
                          <option key={sh} value={sh}>
                            {sh}
                          </option>
                        ))}
                      </select>
                    </div>

                    {layers.length > 1 && (
                      <div className="sm:col-span-1 flex justify-end pt-3 sm:pt-4">
                        <button
                          type="button"
                          onClick={() => handleRemoveLayer(entry.id)}
                          title={`Remove composite #${idx + 1}`}
                          className="p-1.5 text-[#8B928D] hover:text-[#9B2C2C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#1C2421] cursor-pointer">
            <input
              type="checkbox"
              checked={data.flowableLiner}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, flowableLiner: e.target.checked }))
              }
              className="rounded border-[#D4CCBC] text-[#1E4D42]"
            />
            <span>Flowable Liner</span>
          </label>

          {data.flowableLiner && (
            <select
              value={activeFlowable}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, flowableUsed: e.target.value }))
              }
              className="px-2.5 py-1 text-xs font-semibold bg-white border border-[#D4CCBC] rounded-lg"
            >
              {flowableOptions.map((fl) => (
                <option key={fl} value={fl}>
                  {fl}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Mandatory Contact & Occlusion Attestation */}
      <label
        className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold cursor-pointer transition-colors ${
          data.postOpVerified
            ? 'bg-[#ECF3F0] border-[#C5DDD3] text-[#1E4D42]'
            : 'bg-[#FDF6EC] border-[#F2D8B1] text-[#7C3E0B]'
        }`}
      >
        <input
          type="checkbox"
          checked={data.postOpVerified}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, postOpVerified: e.target.checked }))
          }
          className="rounded border-[#D4CCBC] text-[#1E4D42]"
        />
        <span>
          Interproximal contacts verified w/ floss; margins smooth; centric &amp; excursive occlusion checked/adjusted by Dr. <span className="text-[#9B2C2C]">*</span>
        </span>
      </label>
    </div>
  );
};
