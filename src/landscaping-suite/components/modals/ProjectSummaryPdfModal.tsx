import React, { useState } from 'react';
import { LandscapingProject } from '../../types/landscaping';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { PdfProjectSummaryService } from '../../services/pdfProjectSummaryService';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  X,
  Printer,
  Download,
  FileText,
  Building2,
  Phone,
  MapPin,
  Calendar,
  Layers,
  Coins,
  CheckCircle2,
  TrendingUp,
  Receipt,
  User,
  ShieldCheck,
} from 'lucide-react';

interface ProjectSummaryPdfModalProps {
  project: LandscapingProject;
  allProjects?: LandscapingProject[];
  currency?: string;
  onClose: () => void;
}

const STAGE_TITLES: Record<string, string> = {
  enquiry: 'Step 1: Customer Enquiry & Requirements',
  site_visit: 'Step 2: Site Survey & Soil Assessment',
  quotation: 'Step 3: Commercial Quotation (BOQ)',
  advance_planning: 'Step 4: Advance Mobilization & Crew',
  daily_operations: 'Step 5: Daily Site Operations (WIP)',
  extra_work: 'Step 6: Extra Work & Part Payments',
  settlement: 'Step 7: Project Handover & Settlement',
};

export const ProjectSummaryPdfModal: React.FC<ProjectSummaryPdfModalProps> = ({
  project,
  allProjects = [],
  currency = '₹',
  onClose,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(project.id);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [includeDailyLogs, setIncludeDailyLogs] = useState(true);
  const [includeMilestones, setIncludeMilestones] = useState(true);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const activeProj = allProjects.find(p => p.id === selectedProjectId) || project;
  const fin = calculateProjectFinancials(activeProj);
  const client = activeProj.step1Enquiry;
  const site = activeProj.step2SiteVisit;
  const quote = activeProj.step3Quotation;
  const plan = activeProj.step4Planning;
  const extra = activeProj.step6ExtraWork;
  const settlement = activeProj.step7Settlement;
  const milestones = (activeProj as any).milestones || plan?.milestones || [];
  const dailyLogs = activeProj.step5DailyOperations || [];
  const measurements = site?.measurements;

  // Stage progress %
  const stagesOrder = ['enquiry', 'site_visit', 'quotation', 'advance_planning', 'daily_operations', 'extra_work', 'settlement'];
  const currentStageIndex = stagesOrder.indexOf(activeProj.currentStage);
  const progressPercent = Math.min(100, Math.round(((currentStageIndex + 1) / stagesOrder.length) * 100));

  const handleDownloadPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      await PdfProjectSummaryService.downloadProjectSummaryPdf(activeProj, currency, {
        includeDailyLogs,
        includeMilestones,
      });
      setDownloadSuccess(`Downloaded ${activeProj.code} Summary PDF!`);
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (e) {
      console.error('Failed to generate PDF:', e);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPortfolioPdf = async () => {
    if (allProjects.length === 0) return;
    try {
      setIsGeneratingPdf(true);
      await PdfProjectSummaryService.downloadPortfolioSummaryPdf(allProjects, currency);
      setDownloadSuccess(`Downloaded portfolio summary PDF for ${allProjects.length} projects!`);
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (e) {
      console.error('Failed to generate portfolio PDF:', e);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdaptiveModalShell
      isOpen={true}
      onClose={onClose}
      title="Project Status & Financial Summary"
      subtitle="Exportable executive audit report respecting no-print and print-only layouts"
      badge={
        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]">
          {activeProj.code}
        </span>
      }
      icon={<FileText className="w-5 h-5 text-[#143D2B]" />}
      headerExtras={
        <div className="flex items-center gap-2 flex-wrap no-print">
          {allProjects.length > 1 && (
            <div className="shrink-0 mr-1">
              <HeaderStyleDropdown
                label="Site"
                icon={<Building2 className="w-3.5 h-3.5" />}
                title="Switch Project"
                value={selectedProjectId}
                onChange={val => setSelectedProjectId(val)}
                options={allProjects.map(p => ({
                  value: p.id,
                  label: `${p.code}: ${p.title}`,
                }))}
                size="sm"
              />
            </div>
          )}

          {/* Native Print / Save to PDF */}
          <button
            type="button"
            onClick={handlePrint}
            title="Print or Save as PDF using browser engine (respects no-print / print-only)"
            className="h-8 px-3.5 rounded-full bg-white border border-[#EAE5DC] hover:bg-[#F7F3EC] text-[#1E2522] font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#5C6661]" />
            <span className="hidden sm:inline">Print / Save PDF</span>
          </button>

          {/* Direct PDF Download */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            title="Download formatted vector PDF file"
            className="h-8 px-3.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>{isGeneratingPdf ? 'Generating...' : 'Download PDF'}</span>
          </button>

          {/* Portfolio PDF button if multi projects */}
          {allProjects.length > 1 && (
            <button
              type="button"
              onClick={handleDownloadPortfolioPdf}
              title="Export all projects in portfolio"
              className="h-8 px-3 rounded-full bg-[#E9F2FC] hover:bg-[#D6E6F9] border border-[#D6E6F9] text-[#184B8C] font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Portfolio PDF</span>
            </button>
          )}
        </div>
      }
      defaultMode="popup"
      extendPopupWidth="max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px]"
      extendSidebarWidth="w-full sm:w-[860px] lg:w-[1000px] xl:w-[1140px] max-w-[96vw]"
      bodyClassName="flex flex-col flex-1"
    >
      {/* Toast Notification (no-print) */}
      {downloadSuccess && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2 flex items-center gap-2 text-xs font-bold text-emerald-800 no-print animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{downloadSuccess}</span>
        </div>
      )}

          {/* Toast Notification (no-print) */}
          {downloadSuccess && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2 flex items-center gap-2 text-xs font-bold text-emerald-800 no-print animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{downloadSuccess}</span>
            </div>
          )}

          {/* ============================================================= */}
          {/* 2. DOCUMENT PAPER CONTENT (SCROLLABLE & PRINTABLE) */}
          {/* ============================================================= */}
          <div className="p-4 sm:p-6 lg:p-8 overflow-y-auto flex-1 space-y-6 bg-white text-neutral-900">

            {/* ------------------------------------------------------------- */}
            {/* PRINT-ONLY OFFICIAL LETTERHEAD BANNER */}
            {/* ------------------------------------------------------------- */}
            <div className="print-only mb-6 border-b-2 border-emerald-900 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <img
                      src={BRAND_LOGO_PATH}
                      alt={BRAND_LOGO_ALT}
                      className="h-10 w-auto object-contain"
                    />
                    <div className="border-l border-neutral-300 pl-3">
                      <p className="text-[10px] font-bold text-emerald-950 uppercase tracking-widest">
                        Official Project Status & Executive Financial Audit
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right text-[10px] text-neutral-600 font-mono">
                  <div className="font-bold text-neutral-900">REF: {activeProj.code}</div>
                  <div>Report Date: {new Date().toLocaleDateString('en-GB')}</div>
                  <div className="text-emerald-800 font-bold">CONFIDENTIAL SITE AUDIT</div>
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* PROJECT HEADER & STATUS HERO */}
            {/* ------------------------------------------------------------- */}
            <div className="bg-[#FAF8F4] border border-[#EAE5DC] rounded-[24px] p-4 sm:p-5 print-break-inside-avoid">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-black text-[#6B4E1B] px-2.5 py-0.5 rounded-full bg-[#FCF3E1] border border-[#F3E5C8]">
                      {activeProj.code}
                    </span>
                    <span className="text-xs font-bold text-[#185437] bg-[#E2F2E8] px-2.5 py-0.5 rounded-full border border-[#CBE4D4]">
                      {STAGE_TITLES[activeProj.currentStage] || activeProj.currentStage}
                    </span>
                    <span className="text-xs font-bold text-[#5C6661] tabular-nums">
                      {progressPercent}% Complete
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#1E2522] tracking-tight">
                    {activeProj.title}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-[#5C6661] flex-wrap pt-1">
                    <span className="flex items-center gap-1 font-bold text-[#1E2522]">
                      <User className="w-3.5 h-3.5 text-[#6B726E]" />
                      <span>{client?.clientName || 'N/A'}</span>
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#6B726E]" />
                      <span>{client?.phone || 'No phone'}</span>
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#6B726E]" />
                      <span>{client?.siteAddress || client?.city || 'Bangalore'}</span>
                    </span>
                  </div>
                </div>

                <div className="text-left md:text-right shrink-0 bg-white p-3 rounded-2xl border border-[#EAE5DC]">
                  <div className="text-[11px] text-[#6B726E] font-semibold uppercase tracking-wider">
                    Site Supervisor
                  </div>
                  <div className="text-sm font-bold text-[#1E2522] flex items-center md:justify-end gap-1.5 mt-0.5">
                    <User className="w-4 h-4 text-[#143D2B]" />
                    <span>{plan?.supervisorName || 'Lead Unassigned'}</span>
                  </div>
                  <div className="text-[11px] text-[#6B726E] mt-1 font-mono">
                    Converted: {activeProj.convertedDate || activeProj.createdAt.split('T')[0]}
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-4 pt-3 border-t border-[#EAE5DC]">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5C6661] mb-1.5">
                  <span>Lifecycle Milestone Progress</span>
                  <span className="font-mono text-[#143D2B] font-bold tabular-nums">{progressPercent}%</span>
                </div>
                <div className="w-full bg-[#EFE9DF] rounded-full h-2.5 overflow-hidden">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className="bg-[#143D2B] h-full rounded-full transition-all"
                  />
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* EXECUTIVE FINANCIAL KPI TILES (5 Key Indicators) */}
            {/* ------------------------------------------------------------- */}
            <div className="print-break-inside-avoid">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  <span>Executive Financial Overview</span>
                </h3>
                <span className="text-xs text-neutral-500 font-mono">Currency: {currency}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {/* 1. Total Contract Value */}
                <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-2xl p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#6B4E1B]">Total Contract Value</div>
                  <div className="text-lg sm:text-xl font-black font-mono text-[#1E1A14] tabular-nums">
                    {formatCurrency(fin.totalContractValue, currency)}
                  </div>
                  <div className="text-[10px] text-[#6B4E1B]/80">
                    Quote: {formatCurrency(fin.baseQuotationTotal, currency)}
                  </div>
                </div>

                {/* 2. Total Collected */}
                <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-2xl p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#184B8C]">Payments Collected</div>
                  <div className="text-lg sm:text-xl font-black font-mono text-[#102438] tabular-nums">
                    {formatCurrency(fin.totalCollected, currency)}
                  </div>
                  <div className="text-[10px] text-[#184B8C]/80">
                    {fin.collectionProgressPercent}% collected
                  </div>
                </div>

                {/* 3. Total Site Costs */}
                <div className="bg-[#FCECE2] border border-[#F5D8C6] rounded-2xl p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#7A3B1E]">Total Site Expenses</div>
                  <div className="text-lg sm:text-xl font-black font-mono text-[#2B150C] tabular-nums">
                    {formatCurrency(fin.totalExpenses, currency)}
                  </div>
                  <div className="text-[10px] text-[#7A3B1E]/80">
                    Labor & material costs
                  </div>
                </div>

                {/* 4. Realized Net Profit */}
                <div className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-2xl p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#185437]">Realized Net Profit</div>
                  <div className="text-lg sm:text-xl font-black font-mono text-[#123825] tabular-nums">
                    {formatCurrency(fin.realizedProfit, currency)}
                  </div>
                  <div className="text-[10px] font-bold text-[#185437]">
                    {Math.round(fin.realizedMarginPercent)}% realized margin
                  </div>
                </div>

                {/* 5. Outstanding Balance */}
                <div className="bg-[#EFEBFB] border border-[#DFD8F7] rounded-2xl p-3.5 space-y-1 col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-bold text-[#42307D]">Outstanding Balance</div>
                  <div className="text-lg sm:text-xl font-black font-mono text-[#1E143B] tabular-nums">
                    {formatCurrency(fin.outstandingReceivable, currency)}
                  </div>
                  <div className="text-[10px] text-[#42307D]/80">
                    {fin.outstandingReceivable > 0 ? 'Pending collection' : 'Fully Settled'}
                  </div>
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* CASH INFLOWS VS SITE OUTFLOWS TABLE */}
            {/* ------------------------------------------------------------- */}
            <div className="print-break-inside-avoid space-y-2">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1E2522] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#143D2B]" />
                <span>Reconciled Inflows & Site Outflows Ledger</span>
              </h3>

              <div className="border border-[#EAE5DC] rounded-2xl overflow-x-auto no-scrollbar print:overflow-visible shadow-2xs">
                <table className="w-full min-w-[580px] print:min-w-0 text-xs text-left">
                  <thead className="bg-black text-white font-bold text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">Client Inflow Category</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount</th>
                      <th className="py-2.5 px-3">Site Outflow / Cost Category</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 bg-white">
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-2 px-3 text-neutral-700">Base Contract Quotation (BOQ)</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.baseQuotationTotal, currency)}
                      </td>
                      <td className="py-2 px-3 text-neutral-700">Daily Labour Wages (Skilled & Helpers)</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.expenseBreakdown?.totalLabourCost || 0, currency)}
                      </td>
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-2 px-3 text-neutral-700">Approved Variations / Extra Works</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.approvedExtraWorkTotal, currency)}
                      </td>
                      <td className="py-2 px-3 text-neutral-700">Site Supervisor Salary Share</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.expenseBreakdown?.supervisorSalaryTotal || 0, currency)}
                      </td>
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-2 px-3 text-neutral-700">50% Advance Mobilization Received</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.advanceReceived, currency)}
                      </td>
                      <td className="py-2 px-3 text-neutral-700">Site Materials & Flora Delivered</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.expenseBreakdown?.materialsUsedTotal || 0, currency)}
                      </td>
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-2 px-3 text-neutral-700">Mid-Progress Part Payments Received</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.partPaymentsTotal, currency)}
                      </td>
                      <td className="py-2 px-3 text-neutral-700">Site Micro-Expenses (Tea/Fuel/Tempo)</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.expenseBreakdown?.totalDailySiteExpenses || 0, currency)}
                      </td>
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-2 px-3 text-neutral-700">Final Handover Settlement Received</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-900">
                        {formatCurrency(fin.settlementPaymentReceived, currency)}
                      </td>
                      <td className="py-2 px-3 text-neutral-700 font-bold">Total Accrued Site Costs</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-rose-800">
                        {formatCurrency(fin.totalExpenses, currency)}
                      </td>
                    </tr>
                    <tr className="bg-[#FAF8F4] font-bold border-t border-[#EAE5DC]">
                      <td className="py-2.5 px-3 text-[#143D2B] uppercase text-[11px]">
                        Total Cash Inflow Received
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#185437] text-sm tabular-nums">
                        {formatCurrency(fin.totalCollected, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-[#7D263A] uppercase text-[11px]">
                        Outstanding Client Due
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-rose-800 text-sm">
                        {formatCurrency(fin.outstandingReceivable, currency)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* 7-STEP OPERATIONAL STATUS BREAKDOWN */}
            {/* ------------------------------------------------------------- */}
            <div className="print-break-inside-avoid space-y-2">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>7-Step Workflow Lifecycle Progress Audit</span>
              </h3>

              <div className="border border-[#EAE5DC] rounded-2xl overflow-hidden shadow-2xs divide-y divide-[#F1EDE5] text-xs">
                {/* Step 1 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] font-black flex items-center justify-center text-xs shrink-0">
                      1
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Customer Enquiry & Requirements</div>
                      <div className="text-[#5C6661] text-[11px]">
                        Client: {client?.clientName || 'N/A'} · Site: {client?.siteAddress || client?.city || 'Bangalore'} · City: {client?.city || 'Bangalore'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#185437] bg-[#E2F2E8] px-2.5 py-0.5 rounded-full border border-[#CBE4D4] self-start sm:self-center">
                    {activeProj.completedStages.includes('enquiry') ? 'Completed' : 'Logged'}
                  </span>
                </div>

                {/* Step 2 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#E9F2FC] border border-[#D6E6F9] text-[#184B8C] font-black flex items-center justify-center text-xs shrink-0">
                      2
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Site Survey & Agronomy Parameters</div>
                      <div className="text-[#5C6661] text-[11px]">
                        Plot: {measurements?.totalPlotAreaSqFt || 0} sq ft · Lawn: {measurements?.lawnAreaSqFt || 0} sq ft · Soil: {measurements?.soilType || 'Loam'} · Sun: {measurements?.sunlightExposure || 'Direct'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#5C6661] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC] self-start sm:self-center">
                    {activeProj.completedStages.includes('site_visit') ? 'Completed' : 'Inspected'}
                  </span>
                </div>

                {/* Step 3 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#EFEBFB] border border-[#DFD8F7] text-[#42307D] font-black flex items-center justify-center text-xs shrink-0">
                      3
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Commercial BOQ Quotation</div>
                      <div className="text-[#5C6661] text-[11px]">
                        BOQ Items: {quote?.items?.length || 0} items · Quote Total: {formatCurrency(fin.baseQuotationTotal, currency)} (Tax: {quote?.taxPercent || 0}%)
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#185437] bg-[#E2F2E8] px-2.5 py-0.5 rounded-full border border-[#CBE4D4] self-start sm:self-center">
                    {activeProj.isConvertedToProject ? 'Client Approved' : 'Draft / Quoted'}
                  </span>
                </div>

                {/* Step 4 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#E9F2FC] border border-[#D6E6F9] text-[#184B8C] font-black flex items-center justify-center text-xs shrink-0">
                      4
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Advance Mobilization & Supervisor Assigned</div>
                      <div className="text-[#5C6661] text-[11px]">
                        Advance: {formatCurrency(fin.advanceReceived, currency)} ({plan?.advanceRequiredPercent || 50}%) · Lead: {plan?.supervisorName || 'Unassigned'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#185437] bg-[#E2F2E8] px-2.5 py-0.5 rounded-full border border-[#CBE4D4] self-start sm:self-center">
                    Mobilized
                  </span>
                </div>

                {/* Step 5 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#E2F2E8] border border-[#CBE4D4] text-[#185437] font-black flex items-center justify-center text-xs shrink-0">
                      5
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Daily Site Operations & Labor Muster</div>
                      <div className="text-[#5C6661] text-[11px]">
                        {dailyLogs.length} workdays logged · Wages Paid: {formatCurrency(fin.expenseBreakdown?.totalLabourCost || 0, currency)} · Materials Delivered: {formatCurrency(fin.expenseBreakdown?.materialsUsedTotal || 0, currency)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#185437] bg-[#E2F2E8] px-2.5 py-0.5 rounded-full border border-[#CBE4D4] self-start sm:self-center">
                    {dailyLogs.length > 0 ? `${dailyLogs.length} Site Logs` : 'Work in progress'}
                  </span>
                </div>

                {/* Step 6 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#FCECE2] border border-[#F5D8C6] text-[#7A3B1E] font-black flex items-center justify-center text-xs shrink-0">
                      6
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Extra Work Variations & Part Payments</div>
                      <div className="text-[#5C6661] text-[11px]">
                        Variations: {extra?.extraWorks?.length || 0} orders ({formatCurrency(fin.approvedExtraWorkTotal, currency)}) · Part Payments: {formatCurrency(fin.partPaymentsTotal, currency)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#5C6661] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC] self-start sm:self-center">
                    {(extra?.extraWorks?.length || 0) > 0 ? 'Variations Logged' : 'No Variations'}
                  </span>
                </div>

                {/* Step 7 */}
                <div className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#FAE8EC] border border-[#F2D1D9] text-[#7D263A] font-black flex items-center justify-center text-xs shrink-0">
                      7
                    </span>
                    <div>
                      <div className="font-bold text-[#1E2522]">Handover Settlement & Warranty Terms</div>
                      <div className="text-neutral-500 text-[11px]">
                        {settlement?.isCompleted
                          ? `Certificate: ${settlement.completionCertificateNumber} · Warranty: ${settlement.warrantyPeriodMonths || 3} Months`
                          : `Handover pending · Remaining balance: ${formatCurrency(fin.outstandingReceivable, currency)}`}
                      </div>
                    </div>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border self-start sm:self-center ${
                    settlement?.isCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>
                    {settlement?.isCompleted ? 'Handed Over & Closed' : 'In Execution'}
                  </span>
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* PROJECT MILESTONES (if any) */}
            {/* ------------------------------------------------------------- */}
            {milestones.length > 0 && includeMilestones && (
              <div className="print-break-inside-avoid space-y-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-700" />
                  <span>Key Project Milestones & Delivery Schedule</span>
                </h3>

                <div className="border border-[#EAE5DC] rounded-2xl overflow-x-auto no-scrollbar print:overflow-visible shadow-2xs">
                  <table className="w-full min-w-[540px] print:min-w-0 text-xs text-left">
                    <thead className="bg-[#FAF8F4] text-[#1E2522] font-bold border-b border-[#EAE5DC]">
                      <tr>
                        <th className="py-2 px-3">Milestone</th>
                        <th className="py-2 px-3 whitespace-nowrap">Phase</th>
                        <th className="py-2 px-3 whitespace-nowrap">Target Deadline</th>
                        <th className="py-2 px-3 whitespace-nowrap">Progress</th>
                        <th className="py-2 px-3 whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 bg-white">
                      {milestones.map((m: any, idx: number) => (
                        <tr key={idx} className="hover:bg-neutral-50/50">
                          <td className="py-2 px-3 font-semibold text-neutral-900">{m.title}</td>
                          <td className="py-2 px-3 text-neutral-500">{m.phase || 'Execution'}</td>
                          <td className="py-2 px-3 font-mono text-neutral-600">{m.targetEndDate || 'N/A'}</td>
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-neutral-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  style={{ width: `${m.progressPercent || 0}%` }}
                                  className="bg-emerald-700 h-full rounded-full"
                                />
                              </div>
                              <span className="font-mono text-[11px] text-neutral-600">{m.progressPercent || 0}%</span>
                            </div>
                          </td>
                          <td className="py-2 px-3">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-800">
                              {m.status || 'Pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* RECENT DAILY SITE LOGS (Last 5) */}
            {/* ------------------------------------------------------------- */}
            {dailyLogs.length > 0 && includeDailyLogs && (
              <div className="print-break-inside-avoid space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                    <Coins className="w-4 h-4 text-emerald-700" />
                    <span>Recent Site Logs & Field Muster (Showing last {Math.min(dailyLogs.length, 5)})</span>
                  </h3>
                  <span className="text-xs text-neutral-500 font-mono">{dailyLogs.length} total logs</span>
                </div>

                <div className="border border-[#EAE5DC] rounded-2xl overflow-x-auto no-scrollbar print:overflow-visible shadow-2xs">
                  <table className="w-full min-w-[640px] print:min-w-0 text-xs text-left">
                    <thead className="bg-[#FAF8F4] text-[#1E2522] font-bold border-b border-[#EAE5DC]">
                      <tr>
                        <th className="py-2 px-3 whitespace-nowrap">Date</th>
                        <th className="py-2 px-3">Work Summary</th>
                        <th className="py-2 px-3 whitespace-nowrap">Crew Deployed</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">Labour Wages</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">Site Expenses</th>
                        <th className="py-2 px-3 text-right whitespace-nowrap">Day Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 bg-white">
                      {[...dailyLogs].reverse().slice(0, 5).map((log, idx) => {
                        const workers = log.workers || { skilledWorkersCount: 0, skilledDailyWageRate: 0, unskilledWorkersCount: 0, unskilledDailyWageRate: 0, contractLabourAmount: 0 };
                        const laborCost = (workers.skilledWorkersCount * workers.skilledDailyWageRate) + (workers.unskilledWorkersCount * workers.unskilledDailyWageRate) + (workers.contractLabourAmount || 0);
                        const microCost = (log.expenses || []).reduce((acc: number, e: any) => acc + (Number(e.amount) || 0), 0);
                        const matCost = (log.materialsUsed || []).reduce((acc: number, m: any) => acc + (Number(m.approxValue) || 0), 0);
                        const dayTotal = laborCost + microCost + matCost + (Number(log.supervisorSalaryAllocation) || 0);

                        return (
                          <tr key={idx} className="hover:bg-neutral-50/50">
                            <td className="py-2 px-3 font-mono font-medium text-neutral-600 whitespace-nowrap">
                              {log.date}
                            </td>
                            <td className="py-2 px-3 text-neutral-800 max-w-xs truncate">
                              {log.workSummary || 'Site landscaping work'}
                            </td>
                            <td className="py-2 px-3 text-neutral-600">
                              {workers.skilledWorkersCount} skilled, {workers.unskilledWorkersCount} helper
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-neutral-800">
                              {formatCurrency(laborCost, currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-neutral-800">
                              {formatCurrency(microCost + matCost, currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-neutral-900">
                              {formatCurrency(dayTotal, currency)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* PRINT-ONLY LEGAL AUDIT CERTIFICATE & SIGNATURE BLOCKS */}
            {/* ------------------------------------------------------------- */}
            <div className="print-only mt-8 pt-6 border-t-2 border-dashed border-neutral-300 print-break-inside-avoid">
              <div className="bg-[#FAF8F4] p-4 rounded-xl border border-[#EAE5DC] mb-6">
                <div className="text-[10px] font-bold text-[#143D2B] uppercase tracking-wider mb-1">
                  OFFICIAL AUDIT DECLARATION
                </div>
                <p className="text-[9px] text-[#5C6661] leading-relaxed">
                  We certify that this report constitutes the official operational progress, living flora establishment record, and reconciled financial ledger for Project <strong>{activeProj.code}</strong>. All labor wages and material entries correspond to verified muster logs.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-8 pt-4">
                <div className="text-center space-y-12">
                  <div className="border-b border-neutral-400 pb-1" />
                  <div className="text-[10px] font-bold text-neutral-900">Site Supervisor</div>
                  <div className="text-[8px] text-neutral-500">Muster & Labor Verification</div>
                </div>

                <div className="text-center space-y-12">
                  <div className="border-b border-neutral-400 pb-1" />
                  <div className="text-[10px] font-bold text-neutral-900">Managing Landscape Architect</div>
                  <div className="text-[8px] text-neutral-500">TerraFlow Contracting OS</div>
                </div>

                <div className="text-center space-y-12">
                  <div className="border-b border-neutral-400 pb-1" />
                  <div className="text-[10px] font-bold text-neutral-900">Client Sign-off</div>
                  <div className="text-[8px] text-neutral-500">{client?.clientName || 'Authorized Signatory'}</div>
                </div>
              </div>

              <div className="text-center text-[8px] text-neutral-400 pt-8 font-mono">
                TerraFlow Landscaping OS · Verified Cryptographic Audit Report #{activeProj.code} · Date: {new Date().toISOString()}
              </div>
            </div>

            {/* Screen View Quick Action Footer (no-print) */}
            <div className="pt-4 border-t border-[#EAE5DC] flex items-center justify-between flex-wrap gap-3 no-print">
              <div className="text-xs text-[#6B726E]">
                Print preview respects <code className="bg-[#FAF8F4] px-1.5 py-0.5 rounded text-[#1E2522] border border-[#EAE5DC] font-mono">.no-print</code> and <code className="bg-[#FAF8F4] px-1.5 py-0.5 rounded text-[#1E2522] border border-[#EAE5DC] font-mono">.print-only</code> styles.
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] rounded-full flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#5C6661]" />
                  <span>Print Document</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#A7E3BF]" />
                  <span>Download .PDF File</span>
                </button>
              </div>
            </div>
          </div>
    </AdaptiveModalShell>
  );
};
