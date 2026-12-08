import React from 'react';
import type { SupplyCloset, SurgicalGraftingData } from '../../types/clinical';
import { ToothSelector } from '../ToothSelector';
import { computeSurgicalCdt } from '../../utils/noteGenerator';
import { getSupplyOptions } from '../../data/defaults';

interface SurgicalGraftingBuilderProps {
  data: SurgicalGraftingData;
  supplyCloset: SupplyCloset;
  onChange: (
    updater: (prev: SurgicalGraftingData) => SurgicalGraftingData
  ) => void;
}

const NON_RESTORABILITY_DIAGNOSES: SurgicalGraftingData['diagnosis'][] = [
  'Non-restorable subgingival caries',
  'Vertical root fracture',
  'Severe periodontal bone loss / mobility',
  'Pericoronal pathology / impaction',
  'Failed endodontic therapy',
];

const SURGICAL_CRITERIA = [
  'Full-thickness mucoperiosteal flap elevated',
  'Buccal/interradicular bone removal/troughing w/ surgical handpiece & sterile irrigation',
  'Tooth/root sectioning performed',
];

export const SurgicalGraftingBuilder: React.FC<SurgicalGraftingBuilderProps> = ({
  data,
  supplyCloset,
  onChange,
}) => {
  const cdtList = computeSurgicalCdt(data);
  const activeGraft = data.boneGraftUsed || supplyCloset.boneGraft;
  const activeMembrane = data.membraneUsed || supplyCloset.membrane;
  const activeSuture = data.sutureUsed || supplyCloset.suture;
  const graftOptions = getSupplyOptions(supplyCloset, 'boneGraft', [], activeGraft);
  const membraneOptions = getSupplyOptions(supplyCloset, 'membrane', [], activeMembrane);
  const sutureOptions = getSupplyOptions(supplyCloset, 'suture', [], activeSuture);
  const hasUpperPosterior = data.teeth.some(
    (t) => (t >= 1 && t <= 5) || (t >= 12 && t <= 16)
  );
  const hasLowerPosterior = data.teeth.some(
    (t) => (t >= 17 && t <= 21) || (t >= 28 && t <= 32)
  );

  const parqRiskSummary = [
    'root tip fracture, dry socket, bleeding, infection, adjacent restoration trauma',
    hasUpperPosterior ? 'sinus communication/perforation' : '',
    hasLowerPosterior ? 'IAN/lingual nerve paresthesia' : '',
  ]
    .filter(Boolean)
    .join('; ');

  const toggleCriteria = (item: string) => {
    onChange((prev) => {
      const exists = prev.surgicalCriteria.includes(item);
      return {
        ...prev,
        surgicalCriteria: exists
          ? prev.surgicalCriteria.filter((c) => c !== item)
          : [...prev.surgicalCriteria, item],
      };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">
          Triggered CDT Code(s):
        </span>
        <div className="flex flex-wrap gap-1.5">
          {cdtList.map((c) => (
            <span
              key={c.code}
              className="px-2.5 py-1 text-xs font-mono font-bold bg-teal-50 border border-teal-200 text-teal-800 rounded-md"
            >
              {c.code}
            </span>
          ))}
        </div>
      </div>

      {/* Multi-Tooth Extraction Selector */}
      <ToothSelector
        selectedTeeth={data.teeth}
        onChangeTeeth={(teeth) => onChange((prev) => ({ ...prev, teeth }))}
        multiSelect
        label="Extraction Tooth / Site(s)"
      />

      {/* Diagnosis / Non-Restorability */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <span className="block text-xs font-bold text-slate-800">
          Diagnosis / Non-Restorability <span className="text-red-600">*</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {NON_RESTORABILITY_DIAGNOSES.map((diag) => (
            <button
              key={diag}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, diagnosis: diag }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                data.diagnosis === diag
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {diag}
            </button>
          ))}
        </div>
      </div>

      {/* Arch-Adaptive Surgical PARQ */}
      <label className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
        <input
          type="checkbox"
          checked={data.parqReviewed}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, parqReviewed: e.target.checked }))
          }
          className="rounded border-slate-300 text-teal-700 mt-0.5"
        />
        <span>
          <strong className="text-slate-900">Surgical PARQ Consent Reviewed:</strong>{' '}
          {parqRiskSummary}.
        </span>
      </label>

      {/* Extraction Type */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <span className="block text-xs font-bold text-slate-800">
          Extraction Type <span className="text-red-600">*</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              'Simple Elevation & Forceps (D7140)',
              'Surgical Extraction (D7210)',
            ] as const
          ).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, extractionType: type }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                data.extractionType === type
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Conditional D7210 Audit Criteria */}
        {data.extractionType === 'Surgical Extraction (D7210)' && (
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg space-y-2">
            <span className="block text-xs font-bold text-teal-950">
              D7210 Insurance Audit Criteria (Select &gt;= 1) <span className="text-red-600">*</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SURGICAL_CRITERIA.map((crit) => {
                const active = data.surgicalCriteria.includes(crit);
                return (
                  <button
                    key={crit}
                    type="button"
                    onClick={() => toggleCriteria(crit)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-teal-300 text-teal-950 hover:bg-teal-100'
                    }`}
                  >
                    {crit}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Conditional Socket Preservation Graft */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-xs font-bold text-slate-900">
            + Socket Preservation Bone Graft (D7953)
          </span>
          <input
            type="checkbox"
            checked={data.boneGraftEnabled}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                boneGraftEnabled: e.target.checked,
              }))
            }
            className="rounded border-slate-300 text-teal-700"
          />
        </label>

        {data.boneGraftEnabled && (
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.curettageVerified}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    curettageVerified: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-teal-700"
              />
              <span>
                Socket debrided, curettage &amp; granulation tissue removal verified
              </span>
            </label>

            {graftOptions.length > 1 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Bone Graft Material
                </label>
                <select
                  value={activeGraft}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, boneGraftUsed: e.target.value }))
                  }
                  className="w-full sm:w-80 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
                >
                  {graftOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {activeGraft} Volume <span className="text-red-600">*</span>:
              </span>
              {(['0.25cc', '0.5cc', '1.0cc'] as const).map((vol) => (
                <button
                  key={vol}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, graftAmountCc: vol }))
                  }
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md border cursor-pointer ${
                    data.graftAmountCc === vol
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {vol}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.membraneEnabled}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      membraneEnabled: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-teal-700"
                />
                <span>
                  + Resorbable Membrane ({activeMembrane}) · D4266
                </span>
              </label>

              {data.membraneEnabled && membraneOptions.length > 1 && (
                <select
                  value={activeMembrane}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, membraneUsed: e.target.value }))
                  }
                  className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md"
                >
                  {membraneOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">
                  Suture Count ({activeSuture})
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={data.sutureCount}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, sutureCount: e.target.value }))
                    }
                    placeholder="e.g. 2"
                    className="w-20 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                  />
                  {sutureOptions.length > 1 && (
                    <select
                      value={activeSuture}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, sutureUsed: e.target.value }))
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
                    >
                      {sutureOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Suture Technique
                </span>
                <div className="flex gap-1.5">
                  {(['Figure-8', 'Interrupted', 'Cruciate'] as const).map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, sutureTechnique: tech }))
                      }
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                        data.sutureTechnique === tech
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-300 text-slate-700'
                      }`}
                    >
                      {tech}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mandatory Hemostasis & Dismissal Check */}
      <label
        className={`p-3 rounded-lg border flex items-center gap-2.5 text-xs font-semibold cursor-pointer ${
          data.hemostasisDismissalChecked
            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <input
          type="checkbox"
          checked={data.hemostasisDismissalChecked}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              hemostasisDismissalChecked: e.target.checked,
            }))
          }
          className="rounded border-slate-300 text-emerald-700"
        />
        <span>
          Primary hemostasis confirmed prior to dismissal; bite gauze + verbal/written post-op surgical instructions provided. <span className="text-red-600">*</span>
        </span>
      </label>
    </div>
  );
};
