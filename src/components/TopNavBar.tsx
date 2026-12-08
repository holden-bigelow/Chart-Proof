import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  Package,
  ClipboardList,
  FileEdit,
  LogOut,
  Cloud,
  CloudOff,
} from 'lucide-react';
import type { ActiveTab, AssistantProfile } from '../types/clinical';

interface TopNavBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  loggedInAssistant: AssistantProfile | null;
  drQueueCount: number;
  isDoctorAdmin: boolean;
  onToggleDoctorAdmin: () => void;
  onOpenSupplyCloset: () => void;
  onLockClinic: () => void;
  cloudUserEmail?: string | null;
  cloudSyncing?: boolean;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  activeTab,
  onSelectTab,
  loggedInAssistant,
  drQueueCount,
  isDoctorAdmin,
  onToggleDoctorAdmin,
  onOpenSupplyCloset,
  onLockClinic,
  cloudUserEmail,
  cloudSyncing,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#F8F6F1]/90 backdrop-blur-md border-b border-[#E5DFD3]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Editorial Studio Wordmark + Active User */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg bg-[#1E4D42] text-[#F8F6F1] flex items-center justify-center font-display text-base font-semibold shadow-xs"
            >
              C
            </span>
            <div className="leading-none">
              <span className="font-display text-lg font-semibold tracking-tight text-[#1C2421] whitespace-nowrap block">
                ChartProof
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#5A635E] font-semibold hidden sm:block mt-0.5">
                Dental Studio
              </span>
            </div>
          </div>
          {loggedInAssistant && !isDoctorAdmin && (
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-[#EFECE4] border border-[#E5DFD3] text-xs font-semibold text-[#1C2421] whitespace-nowrap">
              {loggedInAssistant.name}{' '}
              <span className="ml-1 font-mono text-[#5A635E] font-normal">
                {loggedInAssistant.number}
              </span>
            </span>
          )}
        </div>

        {/* Zone 2: Clean 2-Tab Workspace Navigation */}
        <nav
          aria-label="Clinical Workspaces"
          className="flex items-center gap-1 p-1 bg-[#EFECE4] border border-[#E5DFD3] rounded-full overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => onSelectTab('builder')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'builder'
                ? 'bg-white text-[#1C2421] shadow-xs'
                : 'text-[#5A635E] hover:text-[#1C2421]'
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Assistant Chart</span>
          </button>

          {isDoctorAdmin && (
            <button
              type="button"
              onClick={() => onSelectTab('Dr. Queue')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 tabular-nums ${
                activeTab === 'Dr. Queue'
                  ? 'bg-[#1E4D42] text-[#F8F6F1] shadow-xs'
                  : 'text-[#1E4D42] hover:bg-[#ECF3F0]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Dr Review ({drQueueCount})</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Cloud Sync, Admin, Supply & Switch User Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Cloud Sync Auth Control */}
          <div className="relative">
            {cloudUserEmail ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowAccountMenu((v) => !v)}
                  title={`Cloud synced as ${cloudUserEmail}`}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">
                    {cloudSyncing ? 'Syncing...' : 'Cloud Synced'}
                  </span>
                </button>
                {showAccountMenu && (
                  <div className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50 space-y-2.5">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Google Clinic Account
                      </div>
                      <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                        {cloudUserEmail}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Supplies, Rx Favorites, Templates &amp; Dr Review sync automatically across clinic computers.
                      </p>
                    </div>
                    {onSignOutGoogle && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowAccountMenu(false);
                          onSignOutGoogle();
                        }}
                        className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        Sign Out of Google Sync
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              onSignInGoogle && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={cloudSyncing}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CloudOff className="w-3.5 h-3.5 text-slate-500" />
                  <span>{cloudSyncing ? 'Connecting...' : 'Cloud Sync'}</span>
                </button>
              )
            )}
          </div>

          {isDoctorAdmin && (
            <button
              type="button"
              onClick={onOpenSupplyCloset}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <Package className="w-3.5 h-3.5 text-teal-700" />
              <span>Clinic Settings &amp; Supplies</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDoctorAdmin}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              isDoctorAdmin
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-300 text-slate-700 hover:border-teal-500 hover:bg-teal-50 hover:text-teal-900'
            }`}
          >
            {isDoctorAdmin ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Doctor Mode</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Doctor PIN</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLockClinic}
            title="Switch User / Lock"
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch User</span>
          </button>
        </div>
      </div>
    </header>
  );
};
