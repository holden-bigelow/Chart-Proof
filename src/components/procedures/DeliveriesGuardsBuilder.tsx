import React from 'react';
import type { DeliveriesGuardsData, SupplyCloset } from '../../types/clinical';
import { ToothSelector } from '../ToothSelector';
import { computeDeliveriesGuardsCdt } from '../../utils/noteGenerator';
import { getClinicShades, getSupplyOptions } from '../../data/defaults';

interface DeliveriesGuardsBuilderProps {
  data: DeliveriesGuardsData;
  supplyCloset: SupplyCloset;
  onChange: (
    updater: (prev: DeliveriesGuardsData) => DeliveriesGuardsData
  ) => void;
}

export const DeliveriesGuardsBuilder: React.FC<DeliveriesGuardsBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const cdt = computeDeliveriesGuardsCdt(data);
  const materialOptions = getSupplyOptions(
    supplyCloset,
    'defaultCrownMaterial',
    [
      'Monolithic Zirconia',
      'e.max Lithium Disilicate',
      'PFM',
      'Full Cast Gold',
    ],
    data.restorationMaterial
  );
  const cementOptions = getSupplyOptions(
    supplyCloset,
    'finalCement',
    [],
    data.cementOverride
  );
  const shadeOptions = getClinicShades(supplyCloset, data.shade);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'crown_bridge_delivery', label: 'Crown / Bridge Delivery' },
              { id: 'occlusal_guard', label: 'Occlusal / Night Guard (D9944/D9945)' },
              { id: 'athletic_retainer', label: 'Athletic Guard / Retainer' },
            ] as const
          ).map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, subtype: sub.id }))}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                data.subtype === sub.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>

        <span className="px-2.5 py-1 text-xs font-mono font-bold bg-teal-50 border border-teal-200 text-teal-800 rounded-md">
          {cdt.code}
        </span>
      </div>

      {data.subtype === 'crown_bridge_delivery' ? (
        <div className="space-y-4">
          <ToothSelector
            selectedTeeth={data.teeth}
            onChangeTeeth={(teeth) => onChange((prev) => ({ ...prev, teeth }))}
            label="Delivered Restoration Tooth / Teeth"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Material
              </label>
              <select
                value={data.restorationMaterial}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    restorationMaterial: e.target.value,
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
              >
                {materialOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Verified Shade
              </label>
              <select
                value={data.shade}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, shade: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-lg"
              >
                {shadeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Cement (Supply Closet)
              </label>
              {cementOptions.length > 1 ? (
                <select
                  value={data.cementOverride || supplyCloset.finalCement}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      cementOverride: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                >
                  {cementOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={data.cementOverride}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      cementOverride: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              )}
            </div>
          </div>

          {/* Intaglio Protocol */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <span className="block text-xs font-bold text-slate-800">
              Intaglio Surface Protocol <span className="text-red-600">*</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'Ivoclean + Zirconia Primer',
                  'HF Etch + Silane (e.max)',
                  'Air-abraded / Alloy Primer',
                ] as const
              ).map((proto) => (
                <button
                  key={proto}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, intaglioProtocol: proto }))
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    data.intaglioProtocol === proto
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {proto}
                </button>
              ))}
            </div>
          </div>

          {/* Pre-Cement Margin & Esthetic Checks */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.preCementPaVerified}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      preCementPaVerified: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-teal-700"
                />
                <span>
                  Pre-cementation BW/PA radiograph verified closed margins <span className="text-red-600">*</span>
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.preCementClinicalOnly}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      preCementClinicalOnly: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-teal-700"
                />
                <span>Or clinically verified equigingival/supragingival</span>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.patientEstheticApproved}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    patientEstheticApproved: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-teal-700"
              />
              <span>Patient viewed in mirror &amp; approved shade/esthetics prior to cementation</span>
            </label>

            <label
              className={`p-3 rounded-lg border flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
                data.cementCleanupAttested
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <input
                type="checkbox"
                checked={data.cementCleanupAttested}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    cementCleanupAttested: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-emerald-700 mt-0.5"
              />
              <span>
                Tack-cured &amp; all excess cement removed from sulcus and interproximal contacts verified clear w/ knotted floss; Dr. verified centric/excursive occlusion. <span className="text-red-600">*</span>
              </span>
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-800">
                Arch <span className="text-red-600">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['Upper', 'Lower', 'Both'] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, guardArch: a }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      data.guardArch === a
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-800">
                Appliance Type <span className="text-red-600">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(data.subtype === 'occlusal_guard'
                  ? (['Hard Acrylic', 'Hard/Soft Dual Laminate'] as const)
                  : ([
                      'Essix / Vivera Retainer',
                      'Hawley Retainer',
                      'Athletic Mouthguard',
                    ] as const)
                ).map((gt) => (
                  <button
                    key={gt}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, guardType: gt }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      data.guardType === gt
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {gt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label
            className={`p-3 rounded-lg border flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
              data.guardVerified
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <input
              type="checkbox"
              checked={data.guardVerified}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, guardVerified: e.target.checked }))
              }
              className="rounded border-slate-300 text-emerald-700 mt-0.5"
            />
            <span>
              Retention &amp; comfort verified, bilateral posterior contacts &amp; anterior guidance adjusted, hygiene &amp; wear schedule reviewed (Lab: {supplyCloset.defaultLab}). <span className="text-red-600">*</span>
            </span>
          </label>
        </div>
      )}
    </div>
  );
};
