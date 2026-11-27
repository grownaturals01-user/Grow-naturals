import React, { useState } from 'react';
import { LandscapingProject } from '../../types/landscaping';
import { PnlExportService } from '../../utils/pnlExportService';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import {
  X,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Layers,
  HardHat,
  Receipt,
  FileText,
  Building,
} from 'lucide-react';

interface PnLExportModalProps {
  projects: LandscapingProject[];
  defaultProjectId?: string;
  currency: string;
  onClose: () => void;
}

export const PnLExportModal: React.FC<PnLExportModalProps> = ({
  projects,
  defaultProjectId,
  currency,
  onClose,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    defaultProjectId || projects[0]?.id || ''
  );
  const [exportMode, setExportMode] = useState<'single' | 'portfolio'>('single');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const selectedProject = projects.find(p => p.id === selectedProjectId) || projects[0];
  const selectedProjectFin = selectedProject ? calculateProjectFinancials(selectedProject) : null;

  const handleExport = () => {
    if (exportMode === 'single' && selectedProject) {
      PnlExportService.exportProjectPnLToCsv(selectedProject, currency);
      setDownloadSuccess(`Exported ${selectedProject.code} P&L and daily expense ledger!`);
    } else {
      PnlExportService.exportPortfolioPnLToCsv(projects, currency);
      setDownloadSuccess(`Exported portfolio P&L matrix for ${projects.length} projects!`);
    }

    setTimeout(() => {
      setDownloadSuccess(null);
    }, 3500);
  };

  return (
    <AdaptiveModalShell
      isOpen={true}
      onClose={onClose}
      title="Export P&L Report"
      subtitle="CSV spreadsheet for accounting and project auditing"
      icon={<FileSpreadsheet className="w-5 h-5 text-[#143D2B]" />}
      defaultMode="popup"
      popupWidth="max-w-3xl"
      sidebarWidth="w-full sm:w-[680px] max-w-[95vw]"
      bodyClassName="p-6 space-y-5"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 rounded-full font-semibold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={projects.length === 0}
            onClick={handleExport}
            className="py-2.5 px-6 rounded-full font-bold text-xs sm:text-sm bg-black text-white hover:bg-[#1E1E1E] transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-[#A7E3BF]" />
            <span>Download CSV</span>
          </button>
        </div>
      }
    >
          {/* Export Scope Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-700">Choose Report Scope</label>
            <div className="grid grid-cols-2 gap-2 bg-[#F7F3EC] border border-[#EFE9DF] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setExportMode('single')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  exportMode === 'single'
                    ? 'bg-black text-white shadow-xs'
                    : 'text-[#5C6661] hover:text-[#1E2522]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Single Project</span>
              </button>

              <button
                type="button"
                onClick={() => setExportMode('portfolio')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  exportMode === 'portfolio'
                    ? 'bg-black text-white shadow-xs'
                    : 'text-[#5C6661] hover:text-[#1E2522]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Portfolio Matrix</span>
              </button>
            </div>
          </div>

          {/* Project Dropdown if Single Mode */}
          {exportMode === 'single' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 block">Select Landscaping Project</label>
              <HeaderStyleDropdown
                label="Project"
                icon={<Building className="w-3.5 h-3.5" />}
                title="Select Project"
                value={selectedProjectId}
                onChange={val => setSelectedProjectId(val)}
                options={projects.map(p => ({
                  value: p.id,
                  label: `${p.code} · ${p.title}`,
                  description: `Client: ${p.step1Enquiry.clientName}`,
                }))}
                className="w-full"
                buttonClassName="w-full justify-between"
              />

              {/* Selected Project Quick Snapshot */}
              {selectedProject && selectedProjectFin && (
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 mt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs border-b border-neutral-200 pb-2">
                    <div>
                      <span className="font-bold text-neutral-900">{selectedProject.title}</span>
                      <span className="text-neutral-500 text-[11px] block">
                        Client: {selectedProject.step1Enquiry.clientName} · {selectedProject.step1Enquiry.city}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-neutral-200 text-neutral-700">
                      {selectedProject.currentStage.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[10px] text-neutral-500 block">Contract Value:</span>
                      <span className="font-bold text-neutral-900 tabular-nums">
                        {formatCurrency(selectedProjectFin.totalContractValue, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-500 block">Actual Expenses:</span>
                      <span className="font-bold text-neutral-900 tabular-nums">
                        {formatCurrency(selectedProjectFin.totalExpenses, currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-500 block">Realized Profit:</span>
                      <span className="font-bold text-emerald-800 tabular-nums">
                        {formatCurrency(selectedProjectFin.realizedProfit, currency)} ({selectedProjectFin.realizedMarginPercent}%)
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-neutral-500 pt-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                    <span>
                      Includes {(selectedProject.step5DailyOperations || []).length} recorded daily expense logs & worker muster rolls
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Included Data Checklist */}
          <div className="border border-neutral-200 rounded-xl p-3 bg-neutral-50/70 text-xs space-y-2">
            <span className="font-bold text-neutral-800 block text-[11px] uppercase tracking-wider">
              Included In Exported Report
            </span>
            <div className="grid grid-cols-2 gap-2 text-neutral-600 text-[11px]">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Executive P&L Summary</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Labour & Supervisor Wages</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Cash Inflow & Receivables</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Site Refreshments & Fuel Log</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Materials & Plants Logged</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel UTF-8 Compatible (BOM)</span>
              </div>
            </div>
          </div>

          {/* Download feedback alert */}
          {downloadSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="font-semibold">{downloadSuccess}</span>
            </div>
          )}
    </AdaptiveModalShell>
  );
};
