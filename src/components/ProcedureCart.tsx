import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Layers,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  PROCEDURE_CATEGORIES,
  createProcedureCartItem,
} from '../data/defaults';
import type {
  CrownBridgeProcedureData,
  DeliveriesGuardsData,
  DirectRestorativeData,
  EndodonticsData,
  ExamsData,
  ImplantsData,
  ProcedureCartItem,
  ProcedureCategoryId,
  RemovableData,
  ScaffoldProcedureData,
  SupplyCloset,
  SurgicalGraftingData,
  WhiteningData,
} from '../types/clinical';
import { formatSurfacesForTooth } from '../utils/noteGenerator';
import { CrownBridgeBuilder } from './CrownBridgeBuilder';
import { DirectRestorativeBuilder } from './procedures/DirectRestorativeBuilder';
import { EndodonticsBuilder } from './procedures/EndodonticsBuilder';
import { SurgicalGraftingBuilder } from './procedures/SurgicalGraftingBuilder';
import { ImplantsBuilder } from './procedures/ImplantsBuilder';
import { RemovableBuilder } from './procedures/RemovableBuilder';
import { DeliveriesGuardsBuilder } from './procedures/DeliveriesGuardsBuilder';
import { WhiteningBuilder } from './procedures/WhiteningBuilder';
import { ExamsBuilder } from './procedures/ExamsBuilder';
import { ToothSelector } from './ToothSelector';

interface ProcedureCartProps {
  procedures: ProcedureCartItem[];
  supplyCloset: SupplyCloset;
  baselineChiefComplaint?: string;
  onOpenGuidedDraft?: () => void;
  onChangeProcedures: (updater: (prev: ProcedureCartItem[]) => ProcedureCartItem[]) => void;
}

const ONE_OFF_PRESETS: { title: string; cdt: string; placeholderHint: string }[] = [
  { title: 'Dry Socket Dressing', cdt: 'D9930', placeholderHint: 'Socket irrigated w/ warm saline/CHX; Alvogyl / eugenol dressing packed...' },
  { title: 'Occlusal Adjustment', cdt: 'D9951', placeholderHint: 'Articulating paper verified heavy premature contact on...' },
  { title: 'Incision & Drainage', cdt: 'D7510', placeholderHint: 'Fluctuant buccal swelling incised; purulent exudate drained...' },
  { title: 'Palliative Emergency', cdt: 'D9110', placeholderHint: 'Sharp edge smoothed / temporary sedative IRM dressing placed...' },
  { title: 'Frenectomy', cdt: 'D7961', placeholderHint: 'Laser/scalpel release of restrictive frenum; hemostasis achieved...' },
  { title: 'Biopsy / Lesion Eval', cdt: 'D7286', placeholderHint: 'Location, dimensions (mm), border, excisional/incisional specimen sent...' },
  { title: 'Trauma Splint', cdt: 'D7270', placeholderHint: 'Teeth repositioned; flexible wire-composite splint bonded...' },
];

function getSupplyHintForCategory(category: ProcedureCategoryId, closet: SupplyCloset): string {
  switch (category) {
    case 'direct_restorative':
      return `Defaults: ${closet.composite} · ${closet.flowable} · ${closet.matrixSystem}`;
    case 'endodontics':
      return `Defaults: ${closet.rubberDam} · ${closet.rotarySystem} · ${closet.irrigants} · ${closet.sealer}`;
    case 'surgical_grafting':
      return `Defaults: ${closet.boneGraft} · ${closet.membrane} · ${closet.suture}`;
    case 'implants':
      return `Defaults: ${closet.implantSystem} · ${closet.boneGraft} · ${closet.suture}`;
    case 'removable':
      return `Defaults: ${closet.prelimMatrix} · ${closet.defaultLab}`;
    case 'deliveries_guards':
      return `Defaults: ${closet.scanner} · ${closet.finalCement} · ${closet.defaultLab}`;
    case 'whitening':
      return `Defaults: ${closet.whiteningSystems}`;
    case 'exams':
      return 'Diagnostic exam findings, radiographic review & treatment recommendations';
    case 'custom_other':
      return 'One-off or unlisted visit — enter procedure name, site, & chairside notes; click "Polish & Grade w/ AI" on the right to synthesize a polished chart note.';
    default:
      return '';
  }
}

function getProcedureCardSummary(proc: ProcedureCartItem): string {
  if (proc.category === 'crown_bridge' && proc.crownBridge) {
    const cb = proc.crownBridge;
    const teeth = cb.teeth.length > 0 ? cb.teeth.map((t) => `#${t}`).join(', ') : 'No tooth #';
    return `${teeth} · ${cb.cdtCode} · ${cb.crownMaterial} (${cb.shade})`;
  }
  if (proc.category === 'direct_restorative' && proc.directRestorative) {
    const dr = proc.directRestorative;
    const allIds = [
      ...dr.teeth.map((t) => String(t)),
      ...dr.primaryTeeth.map((p) => p.toUpperCase()),
    ];
    if (allIds.length === 0) return 'No tooth #';
    if (allIds.length > 1) {
      return allIds
        .map((tid) => {
          const tSurfs = dr.perToothDetails?.[tid]?.surfaces?.length
            ? dr.perToothDetails[tid].surfaces
            : dr.surfaces;
          const s = tSurfs.length > 0 ? formatSurfacesForTooth(tSurfs, tid) : 'Surfaces?';
          return `#${tid} ${s}`;
        })
        .join(', ');
    }
    const surf =
      dr.surfaces.length > 0 ? formatSurfacesForTooth(dr.surfaces, allIds[0]) : 'Surfaces?';
    return `#${allIds[0]} (${surf})${dr.diagnosis ? ` · ${dr.diagnosis}` : ''}`;
  }
  if (proc.category === 'endodontics' && proc.endodontics) {
    const e = proc.endodontics;
    const teeth = e.teeth.length > 0 ? e.teeth.map((t) => `#${t}`).join(', ') : 'No tooth #';
    return `${teeth}${e.pulpalDiagnosis ? ` · ${e.pulpalDiagnosis}` : ''}`;
  }
  if (proc.category === 'surgical_grafting' && proc.surgicalGrafting) {
    const s = proc.surgicalGrafting;
    const teeth = s.teeth.length > 0 ? s.teeth.map((t) => `#${t}`).join(', ') : 'No site #';
    return `${teeth}${s.boneGraftEnabled ? ' · +Socket Graft' : ''}`;
  }
  if (proc.category === 'implants' && proc.implants) {
    const imp = proc.implants;
    const teeth = imp.teeth.length > 0 ? imp.teeth.map((t) => `#${t}`).join(', ') : 'No site #';
    return `${teeth} · ${imp.stage.replace(/_/g, ' ')}`;
  }
  if (proc.category === 'removable' && proc.removable) {
    const rem = proc.removable;
    return [rem.arch, rem.prosthesisType, rem.visitStep.replace(/_/g, ' ')].filter(Boolean).join(' · ');
  }
  if (proc.category === 'deliveries_guards' && proc.deliveriesGuards) {
    const dg = proc.deliveriesGuards;
    if (dg.subtype === 'crown_bridge_delivery') {
      const teeth = dg.teeth.length > 0 ? dg.teeth.map((t) => `#${t}`).join(', ') : 'No tooth #';
      return `${teeth} · Final Crown/Bridge`;
    }
    return [dg.guardArch, dg.guardType].filter(Boolean).join(' · ') || 'Guard / Retainer';
  }
  if (proc.category === 'whitening' && proc.whitening) {
    return proc.whitening.systemBrand || 'Whitening';
  }
  if (proc.category === 'exams' && proc.exams) {
    const ex = proc.exams;
    const site =
      ex.teeth.length > 0
        ? ex.teeth.map((t) => `#${t}`).join(', ')
        : ex.regionNote.trim() || 'Full Mouth';
    return `${site} · ${ex.subtype.replace(/_/g, ' ').toUpperCase()}`;
  }
  if (proc.scaffold) {
    const site =
      proc.scaffold.teeth.length > 0
        ? proc.scaffold.teeth.map((t) => `#${t}`).join(', ')
        : proc.scaffold.archOrRegion.trim();
    return [site, proc.scaffold.suggestedCode].filter(Boolean).join(' · ') || 'Custom Case';
  }
  return '';
}

export const ProcedureCart: React.FC<ProcedureCartProps> = ({
  procedures,
  supplyCloset,
  baselineChiefComplaint = '',
  onOpenGuidedDraft,
  onChangeProcedures,
}) => {
  const [pickerLocation, setPickerLocation] = useState<'top' | 'bottom' | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const handleAddProcedure = (
    category: ProcedureCategoryId,
    examSubtype?: ExamsData['subtype']
  ) => {
    const newItem = createProcedureCartItem(category, supplyCloset);
    if (examSubtype && newItem.exams) {
      newItem.exams = { ...newItem.exams, subtype: examSubtype };
    }
    onChangeProcedures((prev) => [...prev, newItem]);
    setPickerLocation(null);
  };

  const toggleCollapseProcedure = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allCollapsed =
    procedures.length > 0 && procedures.every((p) => Boolean(collapsedIds[p.id]));

  const toggleCollapseAll = () => {
    const nextValue = !allCollapsed;
    const nextMap: Record<string, boolean> = {};
    procedures.forEach((p) => {
      nextMap[p.id] = nextValue;
    });
    setCollapsedIds(nextMap);
  };

  const renderCategoryPicker = () => (
    <div className="bg-white border-2 border-teal-400 rounded-xl p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-slate-900">
            Select Procedure to Add
          </span>
          <span className="ml-2 text-xs text-slate-500">
            Stack multiple procedures in the same appointment
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPickerLocation(null)}
          className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          aria-label="Close procedure picker"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {PROCEDURE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleAddProcedure(cat.id)}
            className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
              cat.id === 'custom_other'
                ? 'bg-amber-50/70 border-amber-300 hover:bg-amber-100/70'
                : 'bg-teal-50/50 border-teal-200 hover:border-teal-500 hover:bg-teal-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-bold text-slate-900">{cat.title}</span>
              {cat.defaultCdt && (
                <span className="text-[11px] font-mono text-teal-800 font-semibold">
                  {cat.defaultCdt}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 leading-snug">{cat.subtitle}</p>
          </button>
        ))}
      </div>
    </div>
  );

  const removeProcedure = (id: string) => {
    onChangeProcedures((prev) => prev.filter((p) => p.id !== id));
  };

  const moveProcedure = (index: number, direction: -1 | 1) => {
    onChangeProcedures((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const updateCrownBridge = (
    id: string,
    updater: (prev: CrownBridgeProcedureData) => CrownBridgeProcedureData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.crownBridge
          ? { ...item, crownBridge: updater(item.crownBridge) }
          : item
      )
    );
  };

  const updateDirectRestorative = (
    id: string,
    updater: (prev: DirectRestorativeData) => DirectRestorativeData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.directRestorative
          ? { ...item, directRestorative: updater(item.directRestorative) }
          : item
      )
    );
  };

  const updateEndodontics = (
    id: string,
    updater: (prev: EndodonticsData) => EndodonticsData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.endodontics
          ? { ...item, endodontics: updater(item.endodontics) }
          : item
      )
    );
  };

  const updateSurgicalGrafting = (
    id: string,
    updater: (prev: SurgicalGraftingData) => SurgicalGraftingData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.surgicalGrafting
          ? { ...item, surgicalGrafting: updater(item.surgicalGrafting) }
          : item
      )
    );
  };

  const updateImplants = (
    id: string,
    updater: (prev: ImplantsData) => ImplantsData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.implants
          ? { ...item, implants: updater(item.implants) }
          : item
      )
    );
  };

  const updateRemovable = (
    id: string,
    updater: (prev: RemovableData) => RemovableData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.removable
          ? { ...item, removable: updater(item.removable) }
          : item
      )
    );
  };

  const updateDeliveriesGuards = (
    id: string,
    updater: (prev: DeliveriesGuardsData) => DeliveriesGuardsData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.deliveriesGuards
          ? { ...item, deliveriesGuards: updater(item.deliveriesGuards) }
          : item
      )
    );
  };

  const updateWhitening = (
    id: string,
    updater: (prev: WhiteningData) => WhiteningData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.whitening
          ? { ...item, whitening: updater(item.whitening) }
          : item
      )
    );
  };

  const updateExams = (
    id: string,
    updater: (prev: ExamsData) => ExamsData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.exams
          ? { ...item, exams: updater(item.exams) }
          : item
      )
    );
  };

  const updateScaffold = (
    id: string,
    updater: (prev: ScaffoldProcedureData) => ScaffoldProcedureData
  ) => {
    onChangeProcedures((prev) =>
      prev.map((item) =>
        item.id === id && item.scaffold
          ? { ...item, scaffold: updater(item.scaffold) }
          : item
      )
    );
  };

  return (
    <section className="space-y-4">
      {procedures.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Clinical Procedure ({procedures.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleCollapseAll}
              className="px-2.5 py-1.5 text-xs font-semibold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              {allCollapsed ? 'Expand All' : 'Collapse All'}
            </button>
            <button
              type="button"
              onClick={() =>
                setPickerLocation((prev) => (prev === 'top' ? null : 'top'))
              }
              className="px-3 py-1.5 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {pickerLocation === 'top' ? 'Close Procedure List' : 'Add Procedure'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 10 Clinic Procedure Categories Picker (Top Placement) */}
      {pickerLocation === 'top' && renderCategoryPicker()}

      {/* Start a New Note Launcher Screen (Clean High-Contrast Warm Clinical Studio Cards) */}
      {procedures.length === 0 && (
        <div className="studio-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#1E4D42] shrink-0" />
                <h2 className="font-display text-lg font-semibold text-[#1C2421]">
                  Start a New Note
                </h2>
              </div>
              <p className="text-xs text-[#5A635E]">
                Pick the visit or procedure type below — only the relevant clinical fields will open.
              </p>
            </div>
            {onOpenGuidedDraft && (
              <button
                type="button"
                onClick={onOpenGuidedDraft}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#ECF3F0] hover:bg-[#DCECE5] border border-[#C5DDD3] text-[#1E4D42] rounded-xl transition-colors cursor-pointer shrink-0"
              >
                Or Type Free-Text Draft &rarr;
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                {
                  key: 'routine_exam',
                  id: 'exams',
                  examSubtype: 'periodic_d0120',
                  title: 'Periodic / Comp Exam',
                  cdt: 'D0120 / D0150',
                  subtitle: 'Standalone Dr. periodic exam or new patient comp',
                },
                {
                  key: 'direct_restorative',
                  id: 'direct_restorative',
                  title: 'Composite Filling',
                  cdt: 'D2391–D2394',
                  subtitle: 'Single or multi-tooth fillings, smart B/F & shades',
                },
                {
                  key: 'crown_bridge',
                  id: 'crown_bridge',
                  title: 'Crown & Bridge Prep',
                  cdt: 'D2740 / D2950',
                  subtitle: 'Prep, buildup, scan, shade & provisional',
                },
                {
                  key: 'limited',
                  id: 'exams',
                  examSubtype: 'limited_d0140',
                  title: 'Limited / Emergency',
                  cdt: 'D0140',
                  subtitle: 'Toothache, broken tooth, swelling, vitality tests',
                },
                {
                  key: 'deliveries_guards',
                  id: 'deliveries_guards',
                  title: 'Crown Seat / Guard',
                  cdt: 'D2740 / D9944',
                  subtitle: 'Final crown cementation or occlusal guard',
                },
                {
                  key: 'surgical_grafting',
                  id: 'surgical_grafting',
                  title: 'Extraction & Graft',
                  cdt: 'D7140 / D7953',
                  subtitle: 'Simple/surgical extraction & socket graft',
                },
                {
                  key: 'endodontics',
                  id: 'endodontics',
                  title: 'Endodontics (RCT)',
                  cdt: 'D3310–D3330',
                  subtitle: 'Root canal therapy, pulpal debridement',
                },
                {
                  key: 'implants',
                  id: 'implants',
                  title: 'Implant Visit',
                  cdt: 'D6010 / D6065',
                  subtitle: 'Placement, uncovery, scanbody, or crown',
                },
                {
                  key: 'removable',
                  id: 'removable',
                  title: 'Denture / Partial',
                  cdt: 'D5110–D5422',
                  subtitle: 'Impressions, wax try-in, delivery, adjust',
                },
                {
                  key: 'whitening',
                  id: 'whitening',
                  title: 'Whitening',
                  cdt: 'D9972 / D9975',
                  subtitle: 'In-office bleaching or take-home kit',
                },
                {
                  key: 'custom_other',
                  id: 'custom_other',
                  title: '+ Custom / One-Off',
                  cdt: 'D9110 / Any',
                  subtitle: 'Dry socket, I&D, occlusal adj., or anything else',
                },
              ] as {
                key: string;
                id: ProcedureCategoryId;
                examSubtype?: ExamsData['subtype'];
                title: string;
                cdt: string;
                subtitle: string;
              }[]
            ).map((card) => (
              <button
                key={card.key}
                type="button"
                onClick={() => handleAddProcedure(card.id, card.examSubtype)}
                className="p-3.5 rounded-xl bg-white border border-[#E5DFD3] hover:border-[#1E4D42] hover:bg-[#FAFBF9] text-left transition-all cursor-pointer shadow-2xs space-y-1"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-[#1C2421] leading-snug">
                    {card.title}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-[#1E4D42] shrink-0">
                    {card.cdt}
                  </span>
                </div>
                <p className="text-xs text-[#5A635E] leading-relaxed">{card.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stacked Procedure Cards */}
      {procedures.map((proc, index) => {
        const meta = PROCEDURE_CATEGORIES.find((c) => c.id === proc.category)!;
        const displayTitle =
          proc.scaffold?.customTitle?.trim() || meta?.title || 'Procedure';
        const isCollapsed = Boolean(collapsedIds[proc.id]);
        const summaryLine = getProcedureCardSummary(proc);
        return (
          <div
            key={proc.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            {/* Card Header */}
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => toggleCollapseProcedure(proc.id)}
                aria-expanded={!isCollapsed}
                className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer group"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-teal-700 shrink-0" />
                )}
                <span className="font-mono text-xs font-bold text-teal-800 shrink-0">
                  0{index + 1}.
                </span>
                <span className="text-sm font-bold text-slate-900 group-hover:text-teal-800 shrink-0">
                  {displayTitle}
                </span>
                {summaryLine && (
                  <span className="text-xs text-slate-500 font-medium truncate">
                    · {summaryLine}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleCollapseProcedure(proc.id)}
                  className="px-2 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded cursor-pointer mr-1"
                >
                  {isCollapsed ? 'Expand' : 'Collapse'}
                </button>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveProcedure(index, -1)}
                  title="Move up"
                  className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === procedures.length - 1}
                  onClick={() => moveProcedure(index, 1)}
                  title="Move down"
                  className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeProcedure(proc.id)}
                  title="Remove procedure"
                  className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Card Body */}
            {!isCollapsed && (
            <div className="p-5">
              {proc.category === 'crown_bridge' && proc.crownBridge ? (
                <CrownBridgeBuilder
                  data={proc.crownBridge}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateCrownBridge(proc.id, updater)}
                />
              ) : proc.category === 'direct_restorative' && proc.directRestorative ? (
                <DirectRestorativeBuilder
                  data={proc.directRestorative}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateDirectRestorative(proc.id, updater)}
                />
              ) : proc.category === 'endodontics' && proc.endodontics ? (
                <EndodonticsBuilder
                  data={proc.endodontics}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateEndodontics(proc.id, updater)}
                />
              ) : proc.category === 'surgical_grafting' && proc.surgicalGrafting ? (
                <SurgicalGraftingBuilder
                  data={proc.surgicalGrafting}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateSurgicalGrafting(proc.id, updater)}
                />
              ) : proc.category === 'implants' && proc.implants ? (
                <ImplantsBuilder
                  data={proc.implants}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateImplants(proc.id, updater)}
                />
              ) : proc.category === 'removable' && proc.removable ? (
                <RemovableBuilder
                  data={proc.removable}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateRemovable(proc.id, updater)}
                />
              ) : proc.category === 'deliveries_guards' && proc.deliveriesGuards ? (
                <DeliveriesGuardsBuilder
                  data={proc.deliveriesGuards}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateDeliveriesGuards(proc.id, updater)}
                />
              ) : proc.category === 'whitening' && proc.whitening ? (
                <WhiteningBuilder
                  data={proc.whitening}
                  supplyCloset={supplyCloset}
                  onChange={(updater) => updateWhitening(proc.id, updater)}
                />
              ) : proc.category === 'exams' && proc.exams ? (
                <ExamsBuilder
                  data={proc.exams}
                  baselineChiefComplaint={baselineChiefComplaint}
                  onChange={(updater) => updateExams(proc.id, updater)}
                />
              ) : proc.scaffold ? (
                <div className="space-y-4">
                  <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-lg text-xs text-teal-950">
                    <span>{getSupplyHintForCategory(proc.category, supplyCloset)}</span>
                  </div>

                  {/* Quick One-Off Presets */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-slate-600">
                      Quick One-Off Case Presets
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ONE_OFF_PRESETS.map((preset) => {
                        const active = proc.scaffold?.customTitle === preset.title;
                        return (
                          <button
                            key={preset.title}
                            type="button"
                            onClick={() =>
                              updateScaffold(proc.id, (prev) => ({
                                ...prev,
                                customTitle: preset.title,
                                suggestedCode: preset.cdt,
                              }))
                            }
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-teal-700 border-teal-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-teal-500 hover:bg-teal-50'
                            }`}
                          >
                            {preset.title} ({preset.cdt})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Procedure / Visit Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={proc.scaffold.customTitle ?? ''}
                        onChange={(e) =>
                          updateScaffold(proc.id, (prev) => ({
                            ...prev,
                            customTitle: e.target.value,
                          }))
                        }
                        placeholder="e.g., Dry Socket Dressing, Alveoloplasty, Suture Removal..."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        CDT Code (Optional)
                      </label>
                      <input
                        type="text"
                        value={proc.scaffold.suggestedCode}
                        onChange={(e) =>
                          updateScaffold(proc.id, (prev) => ({
                            ...prev,
                            suggestedCode: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="e.g., D9930"
                        className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>

                  <ToothSelector
                    selectedTeeth={proc.scaffold.teeth}
                    onChangeTeeth={(teeth) =>
                      updateScaffold(proc.id, (prev) => ({ ...prev, teeth }))
                    }
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Or Arch / Anatomical Region (if not tooth-specific)
                    </label>
                    <input
                      type="text"
                      value={proc.scaffold.archOrRegion}
                      onChange={(e) =>
                        updateScaffold(proc.id, (prev) => ({
                          ...prev,
                          archOrRegion: e.target.value,
                        }))
                      }
                      placeholder="e.g., Maxillary Labial Frenum / LR Vestibule / Full Mouth"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Chairside Findings, Technique &amp; Materials
                    </label>
                    <textarea
                      rows={3}
                      value={proc.scaffold.summaryNotes}
                      onChange={(e) =>
                        updateScaffold(proc.id, (prev) => ({
                          ...prev,
                          summaryNotes: e.target.value,
                        }))
                      }
                      placeholder={
                        ONE_OFF_PRESETS.find(
                          (p) => p.title === proc.scaffold?.customTitle
                        )?.placeholderHint ||
                        'Describe clinical findings, diagnosis/indication, materials used, hemostasis/occlusion, and post-op advice...'
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>
              ) : null}
            </div>
            )}
          </div>
        );
      })}

      {/* Bottom Add / Stack Another Procedure Action Bar */}
      {procedures.length > 0 && (
        <div className="space-y-3">
          <div className="bg-teal-50/70 border border-dashed border-teal-400 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPickerLocation((prev) => (prev === 'bottom' ? null : 'bottom'))
                }
                className="px-3.5 py-1.5 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {pickerLocation === 'bottom'
                    ? 'Close Procedure List'
                    : 'Add Another Procedure (All 10)'}
                </span>
              </button>
              <span className="text-[11px] font-medium text-teal-900 hidden sm:inline ml-1">
                or quick-stack:
              </span>
              {(
                [
                  { id: 'direct_restorative', label: '+ Filling' },
                  { id: 'crown_bridge', label: '+ Crown' },
                  { id: 'exams', label: '+ Exam' },
                  { id: 'custom_other', label: '+ One-Off' },
                ] as { id: ProcedureCategoryId; label: string }[]
              ).map((quick) => (
                <button
                  key={quick.id}
                  type="button"
                  onClick={() => handleAddProcedure(quick.id)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-white hover:bg-teal-100 border border-teal-300 text-teal-900 rounded-lg transition-colors cursor-pointer"
                >
                  {quick.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleCollapseAll}
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
            >
              {allCollapsed ? 'Expand Procedures' : 'Collapse Procedures'}
            </button>
          </div>

          {pickerLocation === 'bottom' && renderCategoryPicker()}
        </div>
      )}
    </section>
  );
};
