import React from 'react';
import type { RemovableData, SupplyCloset } from '../../types/clinical';
import { computeRemovableCdt } from '../../utils/noteGenerator';
import { getClinicShades } from '../../data/defaults';

interface RemovableBuilderProps {
  data: RemovableData;
  supplyCloset: SupplyCloset;
  onChange: (updater: (prev: RemovableData) => RemovableData) => void;
}

const VISIT_STEPS: { id: RemovableData['visitStep']; label: string }[] = [
  { id: 'visit1_prelim', label: '1. Prelim Imp.' },
  { id: 'visit2_final_imp', label: '2. Border Mold & Final' },
  { id: 'visit3_wax_tryin', label: '3. Wax Try-In' },
  { id: 'visit4_delivery', label: '4. Final Delivery' },
  { id: 'postop_adjustment', label: '5. Post-Op Adjust (D5410)' },
];

const SORE_SPOTS = [
  'Buccal flange',
  'Lingual mylohyoid ridge',
  'Hamular notch / post dam',
  'Labial/buccal frenum relief',
  'Occlusal high spot',
  'RPD clasp / rest pressure',
];

export const RemovableBuilder: React.FC<RemovableBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const cdt = computeRemovableCdt(data);
  const shadeOptions = getClinicShades(supplyCloset, data.tryInShade);

  const toggleSoreSpot = (spot: string) => {
    onChange((prev) => {
      const exists = prev.soreSpotLocations.includes(spot);
      return {
        ...prev,
        soreSpotLocations: exists
          ? prev.soreSpotLocations.filter((s) => s !== spot)
          : [...prev.soreSpotLocations, spot],
      };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {VISIT_STEPS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, visitStep: st.id }))}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                data.visitStep === st.id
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

      {/* Arch & Prosthesis Type (Mandatory) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-slate-800">
            Arch <span className="text-red-600">*</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(['Maxillary', 'Mandibular', 'Both'] as const).map((arch) => (
              <button
                key={arch}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, arch }))}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  data.arch === arch
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {arch}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-slate-800">
            Prosthesis Type <span className="text-red-600">*</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'Complete Denture',
                'Immediate Denture',
                'Cast-Metal RPD',
                'Flexible RPD',
              ] as const
            ).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, prosthesisType: type }))
                }
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  data.prosthesisType === type
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Step-Specific Controls */}
      {data.visitStep === 'visit1_prelim' && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
          <span className="block text-xs font-bold text-slate-800">
            Preliminary Impression / Scan Method (Lab: {supplyCloset.defaultLab})
          </span>
          <div className="flex flex-wrap gap-2">
            {(['Alginate', 'PVS', 'Digital Scan'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, prelimMethod: m }))
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  data.prelimMethod === m
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                {m === 'Digital Scan'
                  ? `Digital Scan (${supplyCloset.scanner})`
                  : m === 'PVS'
                    ? `PVS (${supplyCloset.prelimMatrix})`
                    : 'Alginate'}
              </button>
            ))}
          </div>
        </div>
      )}

      {data.visitStep === 'visit2_final_imp' && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
          <span className="block text-xs font-bold text-slate-800">
            Border Molding &amp; Final Wash Material
          </span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                'Light-body PVS',
                'Medium-body PVS',
                'Polysulfide / Zinc Oxide',
              ] as const
            ).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, washMaterial: w }))
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  data.washMaterial === w
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-600">
            Documents custom tray adjustment, physiological border molding, and final wash impression sent to {supplyCloset.defaultLab}.
          </p>
        </div>
      )}

      {data.visitStep === 'visit3_wax_tryin' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Verified Tooth Shade
              </label>
              <select
                value={data.tryInShade}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, tryInShade: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs font-mono font-semibold bg-white border border-slate-300 rounded-lg"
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
                Tooth Mold / Arrangement Note
              </label>
              <input
                type="text"
                value={data.tryInMold}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, tryInMold: e.target.value }))
                }
                placeholder="e.g. Portrait O34 / natural arrangement"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <label
            className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
              data.tryInEstheticsVerified
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <input
              type="checkbox"
              checked={data.tryInEstheticsVerified}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  tryInEstheticsVerified: e.target.checked,
                }))
              }
              className="rounded border-slate-300 text-emerald-700 mt-0.5"
            />
            <span>
              CRITICAL: Patient viewed wax try-in in mirror (and with companion if present) and explicitly approved shade, tooth arrangement, midline, and esthetics prior to lab processing. <span className="text-red-600">*</span>
            </span>
          </label>
        </div>
      )}

      {data.visitStep === 'visit4_delivery' && (
        <label
          className={`p-3 rounded-lg border flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
            data.deliveryChecksVerified
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <input
            type="checkbox"
            checked={data.deliveryChecksVerified}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                deliveryChecksVerified: e.target.checked,
              }))
            }
            className="rounded border-slate-300 text-emerald-700 mt-0.5"
          />
          <span>
            PIP paste intaglio fit checked, border extensions relieved, centric/balanced occlusion adjusted, insertion/removal practiced by patient, and home care instructions given. <span className="text-red-600">*</span>
          </span>
        </label>
      )}

      {data.visitStep === 'postop_adjustment' && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <span className="block text-xs font-bold text-slate-800">
            Sore Spot / Relief Location(s) (PIP / Indelible Transfer) <span className="text-red-600">*</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SORE_SPOTS.map((spot) => {
              const active = data.soreSpotLocations.includes(spot);
              return (
                <button
                  key={spot}
                  type="button"
                  onClick={() => toggleSoreSpot(spot)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    active
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {spot}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
