import React from 'react';
import type { ImplantsData, SupplyCloset } from '../../types/clinical';
import { ToothSelector } from '../ToothSelector';
import { computeImplantsCdt } from '../../utils/noteGenerator';
import { getClinicShades, getSupplyOptions } from '../../data/defaults';

interface ImplantsBuilderProps {
  data: ImplantsData;
  supplyCloset: SupplyCloset;
  onChange: (updater: (prev: ImplantsData) => ImplantsData) => void;
}

export const ImplantsBuilder: React.FC<ImplantsBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const cdt = computeImplantsCdt(data);
  const activeImplantSystem = data.implantSystemUsed || supplyCloset.implantSystem;
  const implantSystems = getSupplyOptions(
    supplyCloset,
    'implantSystem',
    [],
    activeImplantSystem
  );
  const shadeOptions = getClinicShades(supplyCloset, data.shade);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'stage1_placement', label: 'Stage 1: Placement (D6010)' },
              { id: 'stage2_uncover', label: 'Stage 2: Uncover (D6011)' },
              { id: 'scanbody_impression', label: 'Scanbody Imp.' },
              { id: 'implant_crown_delivery', label: 'Crown Delivery' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, stage: st.id }))}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                data.stage === st.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <span className="px-2.5 py-1 text-xs font-mono font-bold bg-teal-50 border border-teal-200 text-teal-800 rounded-md">
          {cdt.code}
        </span>
      </div>

      {/* Site Selector */}
      <ToothSelector
        selectedTeeth={data.teeth}
        onChangeTeeth={(teeth) => onChange((prev) => ({ ...prev, teeth }))}
        label="Implant Site #"
      />

      {data.stage === 'stage1_placement' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.cbctVerified}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, cbctVerified: e.target.checked }))
              }
              className="rounded border-slate-300 text-teal-700"
            />
            <span>CBCT &amp; Prosthetic Planning Verified <span className="text-red-600">*</span></span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-slate-700">
                Guide <span className="text-red-600">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['Surgical Guide Used', 'Freehand'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, guideType: g }))}
                    className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                      data.guideType === g
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-slate-700">
                Flap Design <span className="text-red-600">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['Full-thickness Flap', 'Tissue Punch'] as const).map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, flapType: fl }))}
                    className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                      data.flapType === fl
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {fl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-slate-700">
                Closure <span className="text-red-600">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['Cover Screw', 'Healing Abutment'] as const).map((cl) => (
                  <button
                    key={cl}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, closureType: cl }))
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer ${
                      data.closureType === cl
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {cl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {implantSystems.length > 1 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Implant System
              </label>
              <select
                value={activeImplantSystem}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    implantSystemUsed: e.target.value,
                  }))
                }
                className="w-full sm:w-72 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
              >
                {implantSystems.map((sys) => (
                  <option key={sys} value={sys}>
                    {sys}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeImplantSystem} — Diameter x Length <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={data.diameterLength}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, diameterLength: e.target.value }))
                }
                placeholder="e.g. 4.3 x 10mm"
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Primary Stability Insertion Torque (Ncm) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={data.insertionTorqueNcm}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    insertionTorqueNcm: e.target.value,
                  }))
                }
                placeholder="e.g. 35 Ncm"
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.postOpPaVerified}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  postOpPaVerified: e.target.checked,
                }))
              }
              className="rounded border-slate-300 text-teal-700"
            />
            <span>Post-op PA radiograph verified fixture position &amp; clearance <span className="text-red-600">*</span></span>
          </label>
        </div>
      )}

      {data.stage === 'stage2_uncover' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Healing Abutment Collar / Height Placed <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={data.healingAbutmentSize}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  healingAbutmentSize: e.target.value,
                }))
              }
              placeholder="e.g. 4.5mm diameter x 4mm cuff height"
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <p className="text-xs text-slate-600">
            Documents tissue exposure, {activeImplantSystem} healing abutment hand-tightening, and gingival cuff contour check.
          </p>
        </div>
      )}

      {data.stage === 'scanbody_impression' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Scanner
              </span>
              <span className="text-xs font-bold text-slate-900">
                {supplyCloset.scanner}
              </span>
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
                className="px-2.5 py-1 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-md"
              >
                {shadeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label
            className={`p-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold cursor-pointer ${
              data.scanbodyPaVerified
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <input
              type="checkbox"
              checked={data.scanbodyPaVerified}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  scanbodyPaVerified: e.target.checked,
                }))
              }
              className="rounded border-slate-300 text-emerald-700"
            />
            <span>
              Scanbody seated &amp; verification PA confirmed complete seating; healing abutment replaced <span className="text-red-600">*</span>
            </span>
          </label>
        </div>
      )}

      {data.stage === 'implant_crown_delivery' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-800">
              Retention Type <span className="text-red-600">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {(['Screw-retained (D6058/D6065)', 'Cement-retained'] as const).map(
                (ret) => (
                  <button
                    key={ret}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, retentionType: ret }))
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      data.retentionType === ret
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {ret}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-800">
              Final Abutment / Crown Torque (Ncm) <span className="text-red-600">*</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['20', '25', '30', '35'] as const).map((tq) => (
                <button
                  key={tq}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, finalTorqueNcm: tq }))
                  }
                  className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg border tabular-nums cursor-pointer ${
                    data.finalTorqueNcm === tq
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {tq} Ncm
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.seatingPaVerified}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    seatingPaVerified: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-teal-700"
              />
              <span>Seating PA radiograph verified passive seat &amp; proximal contacts <span className="text-red-600">*</span></span>
            </label>

            {data.retentionType === 'Screw-retained (D6058/D6065)' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.screwAccessSealed}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      screwAccessSealed: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-teal-700"
                />
                <span>Screw access sealed with PTFE tape + {supplyCloset.composite}</span>
              </label>
            )}

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.occlusionVerified}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    occlusionVerified: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-teal-700"
              />
              <span>Light centric &amp; zero lateral interference occlusion verified <span className="text-red-600">*</span></span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
