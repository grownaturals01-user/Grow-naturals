import React, { useRef, useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Check,
  AlertTriangle,
  FileJson,
  FileSpreadsheet,
  Tag,
  Gem,
  Sliders,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { DynamicCategoriesView } from './DynamicCategoriesView';
import { GoldLoanSchemesView } from './GoldLoanSchemesView';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export const SettingsView: React.FC = () => {
  const { exportDataJSON, exportAllDataExcel, importDataJSON, resetToDemoData } = useFinance();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'backup' | 'categories' | 'schemes'>('backup');

  const handleExportAllExcel = () => {
    const res = exportAllDataExcel();
    setImportStatus(
      `Exported ${res.filename} (${res.attendanceCount} attendance, ${res.expenseCount} expenses, ${res.inventoryCount} inventory items).`
    );
    setTimeout(() => setImportStatus(null), 5000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importDataJSON(content);
      if (success) {
        setImportStatus('Data successfully restored from backup!');
      } else {
        setImportStatus('Invalid JSON backup file.');
      }
      setTimeout(() => setImportStatus(null), 4000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className={`${SECTION_CARD} !space-y-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1e1e24]">
              System Configuration &amp; Settings
            </h1>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Manage dynamic categories, bank gold loan schemes, local privacy policies, and JSON ledger backups
            </p>
          </div>
        </div>

        {/* Settings Navigation Tabs */}
        <div className="flex p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-xs font-bold self-start sm:self-auto overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveSettingsTab('backup')}
            className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSettingsTab === 'backup'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Data Backup</span>
          </button>
          <button
            onClick={() => setActiveSettingsTab('categories')}
            className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSettingsTab === 'categories'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Dynamic Categories</span>
          </button>
          <button
            onClick={() => setActiveSettingsTab('schemes')}
            className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSettingsTab === 'schemes'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            <Gem className="w-3.5 h-3.5" />
            <span>Gold Schemes</span>
          </button>
        </div>
      </div>

      {activeSettingsTab === 'categories' && <DynamicCategoriesView />}
      {activeSettingsTab === 'schemes' && <GoldLoanSchemesView />}

      {activeSettingsTab === 'backup' && (
        <div className="space-y-5">
          {/* Security Guarantee Box in soft pastel cream style */}
          <div className={`${PASTEL_KPI_THEMES.cream.card} p-5 rounded-[26px] flex items-start gap-4`}>
            <div className={`w-10 h-10 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center shrink-0`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className={`font-extrabold text-sm ${PASTEL_KPI_THEMES.cream.title}`}>
                Zero-Credential Security &amp; Local Privacy Guarantee
              </h3>
              <p className={`text-xs leading-relaxed ${PASTEL_KPI_THEMES.cream.sub}`}>
                As mandated by your system architecture: <strong>No bank passwords, PINs, or OTPs are ever requested or stored.</strong> All records (accounts, transactions, gold collaterals, and schedules) are stored safely on your device with complete exportability.
              </p>
            </div>
          </div>

          {/* Backup and Restore Cards */}
          <div className={SECTION_CARD}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Export All Data Excel Card */}
              <div className={`${SUB_CARD} space-y-4 flex flex-col justify-between`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-[#1e1e24]">Export All Data (Excel)</h3>
                      <p className="text-xs text-[#6b655e]">Multi-tab operational workbook</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#57534e]">
                    Generate a consolidated <strong>.xlsx</strong> spreadsheet with dedicated tabs for <strong>Attendance</strong>, <strong>Expenses</strong>, and <strong>Inventory Levels</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportAllExcel}
                  className="w-full py-2.5 px-4 rounded-full bg-[#1d5235] hover:bg-[#163f28] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Export All Data (.xlsx)
                </button>
              </div>

              {/* Export Card */}
              <div className={`${SUB_CARD} space-y-4 flex flex-col justify-between`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-[#1e1e24]">Export JSON Backup</h3>
                      <p className="text-xs text-[#6b655e]">Download complete ledger</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#57534e]">
                    Save a full snapshot of your bank accounts, gold items, schemes, dynamic categories, transactions and recurring schedules.
                  </p>
                </div>
                <button
                  onClick={exportDataJSON}
                  className={`${DARK_CTA_PILL} w-full py-2.5 flex items-center justify-center gap-2`}
                >
                  <Download className="w-4 h-4 text-[#fbf3e1]" />
                  Download Backup (.json)
                </button>
              </div>

              {/* Import Card */}
              <div className={`${SUB_CARD} space-y-4 flex flex-col justify-between`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-[#1e1e24]">Restore from Backup</h3>
                      <p className="text-xs text-[#6b655e]">Upload a JSON backup file</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#57534e]">
                    Restore your entire personal finance records from an existing backup file.
                  </p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json,application/json"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`${NEUTRAL_PILL_BTN} w-full py-2.5 bg-white text-[#1e1e24] font-bold flex items-center justify-center gap-2`}
                >
                  <Upload className="w-4 h-4" />
                  Select File to Restore
                </button>
              </div>
            </div>
          </div>

          {importStatus && (
            <div className={`${PASTEL_KPI_THEMES.mint.card} p-3.5 rounded-[20px] text-xs font-bold flex items-center gap-2 ${PASTEL_KPI_THEMES.mint.title}`}>
              <Check className="w-4 h-4" />
              <span>{importStatus}</span>
            </div>
          )}

          {/* Reset System Danger Box */}
          <div className="bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.rose.iconCircle} flex items-center justify-center shrink-0`}>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h3 className="font-extrabold text-sm text-[#1e1e24]">
                  Factory Demo Reset
                </h3>
                <p className="text-xs text-[#6b655e]">
                  Clear local storage cache and reload default demo data (4 sample loans, bank accounts, categories).
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Reset all records to factory default values?')) {
                  resetToDemoData();
                }
              }}
              className="py-2 px-4 bg-[#fdecef] hover:bg-[#fbe0e5] border border-[#f6cad3] text-[#881d38] rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
