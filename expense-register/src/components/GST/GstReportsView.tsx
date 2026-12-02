import React, { useState, useMemo } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Calculator,
  Calendar,
  Filter,
  Search,
  CheckCircle2,
  AlertCircle,
  Building2,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  TrendingUp,
  Layers,
  Sparkles,
  HelpCircle,
  ChevronDown,
  RefreshCw,
  Plus,
  X,
  Check,
  Percent,
  Receipt,
  FileCheck2,
  Info
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, GstDetails } from '../../types/finance';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  generateGstPdfReport,
  GstComputedSummary,
  GstReportFilterOptions,
} from '../../utils/gstPdfGenerator';
import { generateGstExcelReport } from '../../utils/gstExcelGenerator';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export const GstReportsView: React.FC = () => {
  const { transactions, accounts, addTransaction } = useFinance();

  // Filter States
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-10-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-11-30');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedRateFilter, setSelectedRateFilter] = useState<string>('all');

  // Business Profile Info (User friendly & customizable)
  const [businessName, setBusinessName] = useState<string>('Grow Naturals Private Limited');
  const [businessGstin, setBusinessGstin] = useState<string>('33AAACG1234F1Z9');
  const [stateCode, setStateCode] = useState<string>('33 - Tamil Nadu');
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);

  // Quick GST Interactive Calculator State
  const [calcBaseAmount, setCalcBaseAmount] = useState<string>('10000');
  const [calcRate, setCalcRate] = useState<number>(12);
  const [calcMode, setCalcMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [calcSupplyType, setCalcSupplyType] = useState<'intra' | 'inter'>('intra');

  // Add GST Invoice Modal State
  const [showAddGstModal, setShowAddGstModal] = useState<boolean>(false);
  const [newInvType, setNewInvType] = useState<'income' | 'expense'>('income');
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyGstin, setNewPartyGstin] = useState('');
  const [newInvNumber, setNewInvNumber] = useState('');
  const [newInvDate, setNewInvDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTaxableAmount, setNewTaxableAmount] = useState('25000');
  const [newGstRate, setNewGstRate] = useState<number>(12);
  const [newSupplyType, setNewSupplyType] = useState<'intra' | 'inter'>('intra');
  const [newHsnCode, setNewHsnCode] = useState('0602');
  const [newAccountId, setNewAccountId] = useState(accounts[0]?.id || 'acc_sbi');

  // Date filtering logic
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      // Period filter
      if (selectedPeriod === 'current_month') {
        const currentYearMonth = '2026-11';
        if (!t.date.startsWith(currentYearMonth)) return false;
      } else if (selectedPeriod === 'last_month') {
        const lastYearMonth = '2026-10';
        if (!t.date.startsWith(lastYearMonth)) return false;
      } else if (selectedPeriod === 'q3') {
        const month = t.date.split('-')[1];
        if (!['10', '11', '12'].includes(month)) return false;
      } else if (selectedPeriod === 'q2') {
        const month = t.date.split('-')[1];
        if (!['07', '08', '09'].includes(month)) return false;
      } else if (selectedPeriod === 'custom') {
        if (customStartDate && t.date < customStartDate) return false;
        if (customEndDate && t.date > customEndDate) return false;
      }

      // Type filter
      if (selectedTypeFilter === 'income' && t.type !== 'income') return false;
      if (selectedTypeFilter === 'expense' && t.type !== 'expense' && t.type !== 'loan_payment')
        return false;

      // Rate filter
      if (selectedRateFilter !== 'all') {
        const rate = t.gstDetails?.gstRate ?? (t.type === 'income' ? 0 : 12);
        if (rate !== Number(selectedRateFilter)) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const party = (t.gstDetails?.partyName || t.paidTo || '').toLowerCase();
        const inv = (t.gstDetails?.invoiceNumber || t.referenceNumber || '').toLowerCase();
        const desc = (t.description || '').toLowerCase();
        const gstin = (t.gstDetails?.gstin || '').toLowerCase();
        if (!party.includes(q) && !inv.includes(q) && !desc.includes(q) && !gstin.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [
    transactions,
    selectedPeriod,
    customStartDate,
    customEndDate,
    selectedTypeFilter,
    selectedRateFilter,
    searchQuery,
  ]);

  // Overall GST Computed Summary
  const gstSummary = useMemo<GstComputedSummary>(() => {
    let totalOutwardTaxable = 0;
    let totalOutputCgst = 0;
    let totalOutputSgst = 0;
    let totalOutputIgst = 0;

    let totalInwardTaxable = 0;
    let totalInputCgst = 0;
    let totalInputSgst = 0;
    let totalInputIgst = 0;

    const rateBuckets: Record<
      number,
      { outwardTaxable: number; outputTax: number; inwardTaxable: number; inputTax: number }
    > = {
      0: { outwardTaxable: 0, outputTax: 0, inwardTaxable: 0, inputTax: 0 },
      5: { outwardTaxable: 0, outputTax: 0, inwardTaxable: 0, inputTax: 0 },
      12: { outwardTaxable: 0, outputTax: 0, inwardTaxable: 0, inputTax: 0 },
      18: { outwardTaxable: 0, outputTax: 0, inwardTaxable: 0, inputTax: 0 },
      28: { outwardTaxable: 0, outputTax: 0, inwardTaxable: 0, inputTax: 0 },
    };

    const hsnBuckets: Record<
      string,
      { description: string; taxable: number; cgst: number; sgst: number; igst: number; totalTax: number }
    > = {
      '0602': { description: 'Live plants, saplings, rooted nursery cuttings', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '3101': { description: 'Organic bio-fertilizer & manure sacks', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '8424': { description: 'Drip irrigation misting pumps, nozzles & pipes', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '3808': { description: 'Bio-pesticides & plant protection formulations', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '9986': { description: 'Agricultural & nursery operational services', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '8701': { description: 'Farm tractors, tillers & mechanical spares', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
    };

    filteredTransactions.forEach((t) => {
      const isIncome = t.type === 'income';
      const gst = t.gstDetails;

      // Rate determination: Use explicit gstRate or smart industry fallback
      let rate = 12;
      if (gst && typeof gst.gstRate === 'number') {
        rate = gst.gstRate;
      } else if (isIncome) {
        // Nursery plant sales: mostly 0% or 12%
        rate = t.amount > 50000 ? 12 : 0;
      } else {
        // Purchases: Material/fertilizer 5%, equipment/drip 12%, tech/services 18%
        if (t.category.toLowerCase().includes('operat') || t.subcategory?.toLowerCase().includes('material')) rate = 5;
        else if (t.category.toLowerCase().includes('vehicle') || t.description.toLowerCase().includes('irrigation')) rate = 12;
        else if (t.category.toLowerCase().includes('personal') || t.category.toLowerCase().includes('shopping')) rate = 18;
      }

      // Taxable & Tax amounts
      let taxable = 0;
      let cgst = 0;
      let sgst = 0;
      let igst = 0;

      if (gst && gst.taxableAmount) {
        taxable = gst.taxableAmount;
        cgst = gst.cgstAmount;
        sgst = gst.sgstAmount;
        igst = gst.igstAmount;
      } else {
        // Backward-calculate taxable assuming gross bill amount
        taxable = Math.round(t.amount / (1 + rate / 100));
        const totalTax = t.amount - taxable;
        const isInterState = gst?.gstType === 'igst';
        if (isInterState) {
          igst = totalTax;
        } else {
          cgst = Math.round(totalTax / 2);
          sgst = totalTax - cgst;
        }
      }

      const totalTax = cgst + sgst + igst;

      if (isIncome) {
        totalOutwardTaxable += taxable;
        totalOutputCgst += cgst;
        totalOutputSgst += sgst;
        totalOutputIgst += igst;

        if (rateBuckets[rate]) {
          rateBuckets[rate].outwardTaxable += taxable;
          rateBuckets[rate].outputTax += totalTax;
        }
      } else {
        // Check ITC eligibility
        const isEligible = gst?.itcEligibility !== 'ineligible';
        if (isEligible) {
          totalInwardTaxable += taxable;
          totalInputCgst += cgst;
          totalInputSgst += sgst;
          totalInputIgst += igst;

          if (rateBuckets[rate]) {
            rateBuckets[rate].inwardTaxable += taxable;
            rateBuckets[rate].inputTax += totalTax;
          }
        }
      }

      // HSN mapping
      const hsn = gst?.hsnSacCode || (isIncome ? '0602' : '8424');
      if (!hsnBuckets[hsn]) {
        hsnBuckets[hsn] = {
          description: isIncome ? 'Agricultural Nursery Supplies' : 'Operational Farm Inputs',
          taxable: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalTax: 0,
        };
      }
      hsnBuckets[hsn].taxable += taxable;
      hsnBuckets[hsn].cgst += cgst;
      hsnBuckets[hsn].sgst += sgst;
      hsnBuckets[hsn].igst += igst;
      hsnBuckets[hsn].totalTax += totalTax;
    });

    const totalOutputTax = totalOutputCgst + totalOutputSgst + totalOutputIgst;
    const totalInputTaxCredit = totalInputCgst + totalInputSgst + totalInputIgst;

    const netCgstPayable = totalOutputCgst - totalInputCgst;
    const netSgstPayable = totalOutputSgst - totalInputSgst;
    const netIgstPayable = totalOutputIgst - totalInputIgst;
    const netTotalGstPayable = totalOutputTax - totalInputTaxCredit;

    const rateWiseBreakdown = Object.keys(rateBuckets)
      .map(Number)
      .sort((a, b) => a - b)
      .map((rate) => ({
        rate,
        outwardTaxable: rateBuckets[rate].outwardTaxable,
        outputTax: rateBuckets[rate].outputTax,
        inwardTaxable: rateBuckets[rate].inwardTaxable,
        inputTax: rateBuckets[rate].inputTax,
        netTax: rateBuckets[rate].outputTax - rateBuckets[rate].inputTax,
      }));

    const hsnSummary = Object.keys(hsnBuckets)
      .filter((code) => hsnBuckets[code].taxable > 0)
      .map((code) => ({
        hsn: code,
        description: hsnBuckets[code].description,
        taxable: hsnBuckets[code].taxable,
        cgst: hsnBuckets[code].cgst,
        sgst: hsnBuckets[code].sgst,
        igst: hsnBuckets[code].igst,
        totalTax: hsnBuckets[code].totalTax,
      }));

    return {
      totalOutwardTaxable,
      totalOutputCgst,
      totalOutputSgst,
      totalOutputIgst,
      totalOutputTax,

      totalInwardTaxable,
      totalInputCgst,
      totalInputSgst,
      totalInputIgst,
      totalInputTaxCredit,

      netCgstPayable,
      netSgstPayable,
      netIgstPayable,
      netTotalGstPayable,

      rateWiseBreakdown,
      hsnSummary,
    };
  }, [filteredTransactions]);

  // Period label for downloads & header
  const periodLabel = useMemo(() => {
    if (selectedPeriod === 'current_month') return 'November 2026 (Current Month)';
    if (selectedPeriod === 'last_month') return 'October 2026';
    if (selectedPeriod === 'q3') return 'Q3 FY 2026-27 (Oct - Dec)';
    if (selectedPeriod === 'q2') return 'Q2 FY 2026-27 (Jul - Sep)';
    if (selectedPeriod === 'custom') return `${customStartDate} to ${customEndDate}`;
    return 'Full Financial Year 2026-27';
  }, [selectedPeriod, customStartDate, customEndDate]);

  // Export PDF Handler
  const handleDownloadPdf = () => {
    const options: GstReportFilterOptions = {
      periodLabel,
      startDate: customStartDate,
      endDate: customEndDate,
      businessGstin,
      businessName,
      stateCode,
    };
    generateGstPdfReport(gstSummary, filteredTransactions, options);
  };

  // Export Excel Handler
  const handleDownloadExcel = () => {
    const options: GstReportFilterOptions = {
      periodLabel,
      startDate: customStartDate,
      endDate: customEndDate,
      businessGstin,
      businessName,
      stateCode,
    };
    generateGstExcelReport(gstSummary, filteredTransactions, options);
  };

  // Interactive Live Calculator Output
  const calcOutput = useMemo(() => {
    const rawVal = parseFloat(calcBaseAmount) || 0;
    if (rawVal <= 0) {
      return { base: 0, cgst: 0, sgst: 0, igst: 0, totalGst: 0, gross: 0 };
    }

    if (calcMode === 'exclusive') {
      const base = rawVal;
      const totalGst = (base * calcRate) / 100;
      const cgst = calcSupplyType === 'intra' ? totalGst / 2 : 0;
      const sgst = calcSupplyType === 'intra' ? totalGst / 2 : 0;
      const igst = calcSupplyType === 'inter' ? totalGst : 0;
      const gross = base + totalGst;
      return { base, cgst, sgst, igst, totalGst, gross };
    } else {
      // Inclusive
      const gross = rawVal;
      const base = gross / (1 + calcRate / 100);
      const totalGst = gross - base;
      const cgst = calcSupplyType === 'intra' ? totalGst / 2 : 0;
      const sgst = calcSupplyType === 'intra' ? totalGst / 2 : 0;
      const igst = calcSupplyType === 'inter' ? totalGst : 0;
      return { base, cgst, sgst, igst, totalGst, gross };
    }
  }, [calcBaseAmount, calcRate, calcMode, calcSupplyType]);

  // Create GST Invoice Form Submit
  const handleAddGstInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const base = parseFloat(newTaxableAmount) || 0;
    if (base <= 0 || !newPartyName.trim()) return;

    const totalTax = (base * newGstRate) / 100;
    const cgst = newSupplyType === 'intra' ? totalTax / 2 : 0;
    const sgst = newSupplyType === 'intra' ? totalTax / 2 : 0;
    const igst = newSupplyType === 'inter' ? totalTax : 0;
    const grossTotal = base + totalTax;

    const gstDetails: GstDetails = {
      gstRate: newGstRate,
      gstType: newSupplyType === 'intra' ? 'cgst_sgst' : 'igst',
      taxableAmount: base,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      totalTaxAmount: totalTax,
      invoiceNumber: newInvNumber.trim() || `INV-${Date.now().toString().slice(-6)}`,
      invoiceDate: newInvDate,
      partyName: newPartyName.trim(),
      gstin: newPartyGstin.trim() || undefined,
      placeOfSupply: newSupplyType === 'intra' ? '33-Tamil Nadu' : '29-Karnataka',
      hsnSacCode: newHsnCode,
      itcEligibility: newInvType === 'expense' ? 'eligible' : undefined,
    };

    addTransaction({
      date: newInvDate,
      type: newInvType,
      amount: grossTotal,
      accountId: newAccountId,
      category: newInvType === 'income' ? 'Business' : 'Operations',
      subcategory: newInvType === 'income' ? 'Client Invoices' : 'Material Costs',
      paidTo: newPartyName.trim(),
      description: `GST Invoice #${gstDetails.invoiceNumber} (${newGstRate}% GST)`,
      expenseNature: 'business',
      paymentMethod: 'gpay',
      gstDetails,
    });

    setShowAddGstModal(false);
    setNewPartyName('');
    setNewPartyGstin('');
    setNewInvNumber('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Export Actions */}
      <div className={`${SECTION_CARD} !space-y-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
        <div className="flex items-start sm:items-center gap-3.5">
          <div className={HEADER_ICON_BOX}>
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24] tracking-tight">
                GST Calculation &amp; Tax Audit Reports
              </h2>
              <span className={`${PASTEL_KPI_THEMES.mint.pill} px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1`}>
                <Sparkles className="w-3 h-3" />
                GSTR-1 &amp; GSTR-3B Ready
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Automated Outward Output Liability, Inward ITC Credit Ledger, Rate-Wise Slabs &amp; Net Tax
            </p>
          </div>
        </div>

        {/* Dynamic Download Buttons & Invoice Creator */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAddGstModal(true)}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5 font-bold text-[#1e1e24]`}
          >
            <Plus className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>Add GST Invoice</span>
          </button>

          {/* DOWNLOAD PDF REPORT BUTTON */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-3.5 py-1.5 rounded-full bg-[#fdecef] hover:bg-[#fbe0e5] border border-[#f6cad3] text-[#881d38] text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Download multi-page formatted GST calculation report in PDF"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download PDF Report</span>
          </button>

          {/* DOWNLOAD EXCEL REPORT BUTTON */}
          <button
            type="button"
            onClick={handleDownloadExcel}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
            title="Download multi-tab formatted Excel spreadsheet (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#c3e6cf]" />
            <span>Download Excel Report</span>
          </button>
        </div>
      </div>

      {/* 2. Business Entity Banner & Profile Configuration */}
      <div className="bg-white p-4 rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] flex items-center justify-center text-[#6b5122] shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-[#1e1e24] text-sm">{businessName}</span>
              <span className={`${PASTEL_KPI_THEMES.sky.pill} px-2.5 py-0.5 rounded-full font-mono font-bold text-[11px]`}>
                GSTIN: {businessGstin}
              </span>
              <span className={`${PASTEL_KPI_THEMES.cream.pill} px-2.5 py-0.5 rounded-full font-bold text-[10px]`}>
                {stateCode}
              </span>
            </div>
            <p className="text-[11px] text-[#6b655e] mt-0.5">
              Registered Business Entity for Agricultural Inputs, Nursery Produce &amp; Field Equipment
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsEditingProfile(!isEditingProfile)}
          className={`${NEUTRAL_PILL_BTN} self-start md:self-auto text-[#1e1e24] font-bold`}
        >
          {isEditingProfile ? 'Close Editor' : 'Edit GST Profile'}
        </button>
      </div>

      {/* Editable Business Profile Drawer */}
      {isEditingProfile && (
        <div className={`${SUB_CARD} space-y-3 animate-in fade-in duration-150`}>
          <div className="text-xs font-extrabold text-[#1e1e24]">Update Company GST Profile</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-bold text-[#6b655e] uppercase">Company Legal Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ebe4d8] bg-white text-xs font-medium outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-[#6b655e] uppercase">Business GSTIN (15 Digits)</label>
              <input
                type="text"
                value={businessGstin}
                onChange={(e) => setBusinessGstin(e.target.value.toUpperCase())}
                className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ebe4d8] bg-white text-xs font-mono font-bold outline-none uppercase"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-[#6b655e] uppercase">State Code &amp; Jurisdiction</label>
              <input
                type="text"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ebe4d8] bg-white text-xs font-medium outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              className={DARK_CTA_PILL}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* 3. Interactive Period Filter Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            <span className="text-[10px] font-bold text-[#6b655e] uppercase shrink-0 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Tax Period:</span>
            </span>

            {[
              { id: 'all', label: 'All Dates (FY 2026-27)' },
              { id: 'current_month', label: 'Current Month (Nov 2026)' },
              { id: 'last_month', label: 'Previous Month (Oct 2026)' },
              { id: 'q3', label: 'Q3 (Oct - Dec)' },
              { id: 'q2', label: 'Q2 (Jul - Sep)' },
              { id: 'custom', label: 'Custom Date Range' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPeriod(p.id)}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-all shrink-0 ${
                  selectedPeriod === p.id
                    ? 'bg-[#111115] text-white shadow-2xs'
                    : 'bg-[#faf7f2] text-[#4b4640] hover:bg-[#f2ece2] border border-[#ebe4d8]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className={`${PASTEL_KPI_THEMES.mint.pill} font-mono text-[11px] font-bold px-3 py-1 rounded-full shrink-0 self-start sm:self-auto`}>
            {filteredTransactions.length} vouchers in scope
          </div>
        </div>

        {/* Custom Range Inputs (if selected) */}
        {selectedPeriod === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#ebe4d8] text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2.5 py-1 rounded-xl border border-[#ebe4d8] bg-[#faf7f2] text-xs font-medium"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2.5 py-1 rounded-xl border border-[#ebe4d8] bg-[#faf7f2] text-xs font-medium"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. OVERALL EXECUTIVE GST CALCULATION CARDS (Minimal 3 Key Pillars) */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Outward Supplies (Output Tax Liability) */}
          <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <span className={`${PASTEL_KPI_THEMES.mint.pill} text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/80`}>
                GSTR-1
              </span>
            </div>

            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Output Tax (Sales)</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {formatRupee(gstSummary.totalOutputTax)}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                Tax collected on {formatRupee(gstSummary.totalOutwardTaxable)} turnover
              </div>
            </div>

            <div className={`pt-2 border-t ${PASTEL_KPI_THEMES.mint.divider} flex flex-wrap items-center justify-between gap-1.5 text-[11px]`}>
              <span className={PASTEL_KPI_THEMES.mint.sub}>CGST: <strong className={`${PASTEL_KPI_THEMES.mint.value} tabular-nums`}>{formatRupee(gstSummary.totalOutputCgst)}</strong></span>
              <span className={PASTEL_KPI_THEMES.mint.sub}>SGST: <strong className={`${PASTEL_KPI_THEMES.mint.value} tabular-nums`}>{formatRupee(gstSummary.totalOutputSgst)}</strong></span>
              <span className={PASTEL_KPI_THEMES.mint.sub}>IGST: <strong className={`${PASTEL_KPI_THEMES.mint.value} tabular-nums`}>{formatRupee(gstSummary.totalOutputIgst)}</strong></span>
            </div>
          </div>

          {/* Card 2: Inward Supplies (Input Tax Credit Available) */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <span className={`${PASTEL_KPI_THEMES.sky.pill} text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/80`}>
                GSTR-2B
              </span>
            </div>

            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.title}`}>Input Tax Credit (ITC)</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(gstSummary.totalInputTaxCredit)}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                Credit on {formatRupee(gstSummary.totalInwardTaxable)} purchases
              </div>
            </div>

            <div className={`pt-2 border-t ${PASTEL_KPI_THEMES.sky.divider} flex flex-wrap items-center justify-between gap-1.5 text-[11px]`}>
              <span className={PASTEL_KPI_THEMES.sky.sub}>CGST: <strong className={`${PASTEL_KPI_THEMES.sky.value} tabular-nums`}>{formatRupee(gstSummary.totalInputCgst)}</strong></span>
              <span className={PASTEL_KPI_THEMES.sky.sub}>SGST: <strong className={`${PASTEL_KPI_THEMES.sky.value} tabular-nums`}>{formatRupee(gstSummary.totalInputSgst)}</strong></span>
              <span className={PASTEL_KPI_THEMES.sky.sub}>IGST: <strong className={`${PASTEL_KPI_THEMES.sky.value} tabular-nums`}>{formatRupee(gstSummary.totalInputIgst)}</strong></span>
            </div>
          </div>

          {/* Card 3: Net GST Position (Cash Payable vs Credit Carry Forward) */}
          {(() => {
            const netTheme = gstSummary.netTotalGstPayable >= 0 ? PASTEL_KPI_THEMES.cream : PASTEL_KPI_THEMES.lavender;
            return (
              <div className={`${netTheme.card} rounded-[20px] p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full ${netTheme.iconCircle} flex items-center justify-center`}>
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <span className={`${netTheme.pill} text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/80`}>
                    GSTR-3B
                  </span>
                </div>

                <div>
                  <div className={`text-xs font-bold ${netTheme.title}`}>Net Tax Position</div>
                  <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${netTheme.value}`}>
                    {formatRupee(Math.abs(gstSummary.netTotalGstPayable))}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${netTheme.sub}`}>
                    {gstSummary.netTotalGstPayable >= 0
                      ? 'Cash payable via PMT-06 challan'
                      : 'ITC credit balance carried forward'}
                  </div>
                </div>

                <div className={`pt-2 border-t ${netTheme.divider} flex flex-wrap items-center justify-between gap-1.5 text-[11px]`}>
                  <span className={netTheme.sub}>Net CGST: <strong className={`${netTheme.value} tabular-nums`}>{formatRupee(gstSummary.netCgstPayable)}</strong></span>
                  <span className={netTheme.sub}>Net SGST: <strong className={`${netTheme.value} tabular-nums`}>{formatRupee(gstSummary.netSgstPayable)}</strong></span>
                  <span className={netTheme.sub}>Net IGST: <strong className={`${netTheme.value} tabular-nums`}>{formatRupee(gstSummary.netIgstPayable)}</strong></span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* 5. Two-Column Row: Interactive GST Calculator & Rate-Wise Slabs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive GST Calculator (User-Friendly Tool) */}
        <div className={`lg:col-span-5 ${SECTION_CARD}`}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
            <span className="text-sm font-extrabold text-[#1e1e24] flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center">
                <Calculator className="w-4 h-4" />
              </span>
              <span>Dynamic GST Calculator</span>
            </span>
            <span className={`${PASTEL_KPI_THEMES.cream.pill} px-2.5 py-0.5 rounded-full text-[10px] font-bold`}>Inclusive / Exclusive</span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Calculation Mode Toggle */}
            <div className="flex items-center gap-1 bg-[#f4efe8] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setCalcMode('exclusive')}
                className={`flex-1 py-1.5 rounded-lg font-bold text-center transition-all ${
                  calcMode === 'exclusive' ? 'bg-white text-[#1e1e24] shadow-xs' : 'text-[#78716c]'
                }`}
              >
                GST Exclusive (+ Add Tax)
              </button>
              <button
                type="button"
                onClick={() => setCalcMode('inclusive')}
                className={`flex-1 py-1.5 rounded-lg font-bold text-center transition-all ${
                  calcMode === 'inclusive' ? 'bg-white text-[#1e1e24] shadow-xs' : 'text-[#78716c]'
                }`}
              >
                GST Inclusive (Extract Tax)
              </button>
            </div>

            {/* Base Amount Input */}
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase">
                {calcMode === 'exclusive' ? 'Base Taxable Value (₹)' : 'Total Invoice Amount (₹)'}
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2 text-stone-400 font-bold">₹</span>
                <input
                  type="number"
                  value={calcBaseAmount}
                  onChange={(e) => setCalcBaseAmount(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                />
              </div>
            </div>

            {/* Rate Slabs Selection */}
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase">GST Tax Rate Slab</label>
              <div className="grid grid-cols-5 gap-1.5 mt-1">
                {[0, 5, 12, 18, 28].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setCalcRate(rate)}
                    className={`py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                      calcRate === rate
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-[#faf7f2] text-[#57534e] hover:bg-stone-100 border border-[#ece5db]'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </div>

            {/* Supply Type (Intra vs Inter) */}
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase">Supply Jurisdiction</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setCalcSupplyType('intra')}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold text-center border transition-all ${
                    calcSupplyType === 'intra'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-400 font-black'
                      : 'bg-[#faf7f2] text-[#78716c] border-[#ece5db]'
                  }`}
                >
                  Intra-State (CGST + SGST)
                </button>
                <button
                  type="button"
                  onClick={() => setCalcSupplyType('inter')}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold text-center border transition-all ${
                    calcSupplyType === 'inter'
                      ? 'bg-blue-50 text-blue-900 border-blue-400 font-black'
                      : 'bg-[#faf7f2] text-[#78716c] border-[#ece5db]'
                  }`}
                >
                  Inter-State (IGST 100%)
                </button>
              </div>
            </div>

            {/* Computed Calculation Display Box */}
            <div className="p-3.5 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2 mt-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#6b655e]">Net Taxable Value:</span>
                <span className="font-bold text-[#1e1e24]">{formatRupee(calcOutput.base)}</span>
              </div>

              {calcSupplyType === 'intra' ? (
                <>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#6b655e]">Central Tax (CGST {calcRate / 2}%):</span>
                    <span className="font-bold text-[#1e1e24]">{formatRupee(calcOutput.cgst)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#6b655e]">State Tax (SGST {calcRate / 2}%):</span>
                    <span className="font-bold text-[#1e1e24]">{formatRupee(calcOutput.sgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-xs">
                  <span className="text-[#6b655e]">Integrated Tax (IGST {calcRate}%):</span>
                  <span className="font-bold text-[#1d4870]">{formatRupee(calcOutput.igst)}</span>
                </div>
              )}

              <div className="flex justify-between text-xs font-bold text-[#1d5235] pt-1 border-t border-[#ebe4d8]">
                <span>Total GST Component:</span>
                <span>{formatRupee(calcOutput.totalGst)}</span>
              </div>

              <div className="flex justify-between text-sm font-black text-[#1e1e24] pt-1 border-t border-[#ebe4d8]">
                <span>Final Gross Bill Value:</span>
                <span className="text-[#1d5235]">{formatRupee(calcOutput.gross)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Rate-Wise Slabs Breakdown Table (GSTR-3B Format) */}
        <div className={`lg:col-span-7 ${SECTION_CARD}`}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
            <span className="text-sm font-extrabold text-[#1e1e24] flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </span>
              <span>Rate-Wise GST Slabs Computation (0%, 5%, 12%, 18%, 28%)</span>
            </span>
            <span className={`${PASTEL_KPI_THEMES.sky.pill} px-2.5 py-0.5 rounded-full text-[10px] font-bold`}>GSTR-3B Summary</span>
          </div>

          <div className="overflow-x-auto text-xs rounded-[20px] border border-[#ebe4d8] bg-[#fdfbf8] p-3">
            <table className="w-full min-w-[580px] text-left">
              <thead>
                <tr className="border-b border-[#ece5db] text-[10px] font-bold text-[#78716c] uppercase">
                  <th className="pb-2">Tax Slab</th>
                  <th className="pb-2 text-right">Outward Taxable</th>
                  <th className="pb-2 text-right">Output GST</th>
                  <th className="pb-2 text-right">Inward Taxable</th>
                  <th className="pb-2 text-right">Input ITC</th>
                  <th className="pb-2 text-right font-black">Net Position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4efe8]">
                {gstSummary.rateWiseBreakdown.map((row) => (
                  <tr key={row.rate} className="hover:bg-[#faf7f2]/60 transition-colors">
                    <td className="py-2.5 font-bold text-[#262422] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-600" />
                      <span>{row.rate}% Slab</span>
                    </td>
                    <td className="py-2.5 text-right font-medium text-[#44403c]">
                      {formatRupee(row.outwardTaxable)}
                    </td>
                    <td className="py-2.5 text-right font-bold text-[#991b1b]">
                      {formatRupee(row.outputTax)}
                    </td>
                    <td className="py-2.5 text-right font-medium text-[#44403c]">
                      {formatRupee(row.inwardTaxable)}
                    </td>
                    <td className="py-2.5 text-right font-bold text-[#166534]">
                      {formatRupee(row.inputTax)}
                    </td>
                    <td
                      className={`py-2.5 text-right font-black ${
                        row.netTax >= 0 ? 'text-amber-900' : 'text-emerald-800'
                      }`}
                    >
                      {formatRupee(row.netTax)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#ece5db] font-black text-xs text-[#1e1e24] bg-[#faf7f2]/80">
                  <td className="py-2.5 px-2">Total Computation</td>
                  <td className="py-2.5 text-right">{formatRupee(gstSummary.totalOutwardTaxable)}</td>
                  <td className="py-2.5 text-right text-[#991b1b]">
                    {formatRupee(gstSummary.totalOutputTax)}
                  </td>
                  <td className="py-2.5 text-right">{formatRupee(gstSummary.totalInwardTaxable)}</td>
                  <td className="py-2.5 text-right text-[#166534]">
                    {formatRupee(gstSummary.totalInputTaxCredit)}
                  </td>
                  <td className="py-2.5 text-right text-emerald-950 font-black">
                    {formatRupee(gstSummary.netTotalGstPayable)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="p-3 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] flex items-center justify-between text-[11px] text-[#6b655e]">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#9a7432]" />
              <span>0% covers fresh saplings; 5% covers manure; 12% covers drip equipment; 18% covers consultancy.</span>
            </span>
          </div>
        </div>
      </div>

      {/* 6. HSN / SAC Commodity Classification Summary */}
      <div className={SECTION_CARD}>
        <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
          <span className="text-sm font-extrabold text-[#1e1e24] flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82] flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </span>
            <span>HSN / SAC Code Summary (GSTR-1 Table 12 Compliance)</span>
          </span>
          <span className={`${PASTEL_KPI_THEMES.lavender.pill} px-2.5 py-0.5 rounded-full text-[10px] font-bold`}>Statutory Classification</span>
        </div>

        <div className="overflow-x-auto text-xs rounded-[20px] border border-[#ebe4d8] bg-[#fdfbf8] p-3">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-[#ebe4d8] text-[10px] font-bold text-[#6b655e] uppercase">
                <th className="pb-2">HSN / SAC</th>
                <th className="pb-2">Description</th>
                <th className="pb-2 text-right">Taxable Turnover</th>
                <th className="pb-2 text-right">CGST</th>
                <th className="pb-2 text-right">SGST</th>
                <th className="pb-2 text-right">IGST</th>
                <th className="pb-2 text-right font-black">Total Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe4d8]/60">
              {gstSummary.hsnSummary.map((h) => (
                <tr key={h.hsn} className="hover:bg-white transition-colors">
                  <td className="py-2 font-mono font-bold text-[#1e1e24]">{h.hsn}</td>
                  <td className="py-2 text-[#57534e]">{h.description}</td>
                  <td className="py-2 text-right font-medium">{formatRupee(h.taxable)}</td>
                  <td className="py-2 text-right">{formatRupee(h.cgst)}</td>
                  <td className="py-2 text-right">{formatRupee(h.sgst)}</td>
                  <td className="py-2 text-right">{formatRupee(h.igst)}</td>
                  <td className="py-2 text-right font-black text-[#1d5235]">{formatRupee(h.totalTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Comprehensive Itemized GST Transaction Register */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
              Itemized GST Audit Register &amp; Voucher Ledger
            </h3>
            <p className="text-[11px] text-[#6b655e]">
              Every invoice with party GSTIN, place of supply, taxable breakdown and ITC verification
            </p>
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-auto">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-stone-400" />
              <input
                type="text"
                placeholder="Search party, GSTIN, invoice..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-52 pl-7 pr-3 py-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium outline-none"
              />
            </div>

            {/* Type Filter */}
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value as any)}
              className="flex-1 sm:flex-none px-2.5 py-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422] outline-none cursor-pointer"
            >
              <option value="all">All Supplies (Sales + Purchases)</option>
              <option value="income">Outward (Sales Only)</option>
              <option value="expense">Inward (Purchases Only)</option>
            </select>

            {/* Rate Filter */}
            <select
              value={selectedRateFilter}
              onChange={(e) => setSelectedRateFilter(e.target.value)}
              className="flex-1 sm:flex-none px-2.5 py-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422] outline-none cursor-pointer"
            >
              <option value="all">All Rates</option>
              <option value="0">0% Slab</option>
              <option value="5">5% Slab</option>
              <option value="12">12% Slab</option>
              <option value="18">18% Slab</option>
              <option value="28">28% Slab</option>
            </select>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto text-xs rounded-[20px] border border-[#ebe4d8] bg-[#fdfbf8] p-3">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-[#ece5db] text-[10px] font-bold text-[#78716c] uppercase">
                <th className="pb-2">Date</th>
                <th className="pb-2">Invoice / Ref #</th>
                <th className="pb-2">Party Name &amp; GSTIN</th>
                <th className="pb-2">Supply Type</th>
                <th className="pb-2 text-center">Rate</th>
                <th className="pb-2 text-right">Taxable Val</th>
                <th className="pb-2 text-right">CGST</th>
                <th className="pb-2 text-right">SGST</th>
                <th className="pb-2 text-right">IGST</th>
                <th className="pb-2 text-right font-black">Gross Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f4efe8]">
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((t) => {
                  const isIncome = t.type === 'income';
                  const gst = t.gstDetails;
                  const invNo = gst?.invoiceNumber || t.referenceNumber || t.id.slice(0, 10);
                  const party = gst?.partyName || t.paidTo || (isIncome ? 'Direct Customer' : t.category);
                  const gstin = gst?.gstin || (isIncome ? 'B2C' : 'URP');
                  const rate = gst?.gstRate ?? (isIncome ? 0 : 12);
                  const taxable = gst?.taxableAmount ?? Math.round(t.amount / (1 + rate / 100));
                  const cgst = gst?.cgstAmount ?? Math.round((t.amount - taxable) / 2);
                  const sgst = gst?.sgstAmount ?? Math.round((t.amount - taxable) / 2);
                  const igst = gst?.igstAmount ?? 0;

                  return (
                    <tr key={t.id} className="hover:bg-[#faf7f2]/70 transition-colors">
                      <td className="py-2.5 font-medium text-[#44403c] whitespace-nowrap">{t.date}</td>
                      <td className="py-2.5 font-mono text-[11px] font-bold text-[#1e1e24] whitespace-nowrap">
                        {invNo}
                      </td>
                      <td className="py-2.5">
                        <div className="font-bold text-[#262422]">{party}</div>
                        <div className="font-mono text-[10px] text-[#78716c]">{gstin}</div>
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isIncome
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : 'bg-sky-100 text-sky-900 border border-sky-300'
                          }`}
                        >
                          {isIncome ? 'Outward (Sale)' : 'Inward (ITC)'}
                        </span>
                      </td>
                      <td className="py-2.5 text-center font-bold">{rate}%</td>
                      <td className="py-2.5 text-right font-medium">{formatRupee(taxable)}</td>
                      <td className="py-2.5 text-right text-stone-600">{formatRupee(cgst)}</td>
                      <td className="py-2.5 text-right text-stone-600">{formatRupee(sgst)}</td>
                      <td className="py-2.5 text-right text-stone-600">{formatRupee(igst)}</td>
                      <td className="py-2.5 text-right font-black text-[#1e1e24] whitespace-nowrap">
                        {formatRupee(t.amount)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-[#78716c]">
                    No transactions found for the selected GST period or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 8. ADD GST INVOICE MODAL */}
      {showAddGstModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-[26px] border border-[#ebe4d8] shadow-2xl p-5 sm:p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#1e1e24]">
                    Create New GST Invoice / Voucher
                  </h4>
                  <p className="text-[11px] text-[#6b655e]">
                    Record Outward Sale or Inward Purchase with automatic GST calculation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddGstModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full text-[#6b655e] hover:text-[#1e1e24] hover:bg-[#f2ece2] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddGstInvoice} className="space-y-3.5 text-xs">
              {/* Type: Sale vs Purchase */}
              <div className="flex items-center gap-1 bg-[#f4efe8] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setNewInvType('income')}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-center transition-all ${
                    newInvType === 'income' ? 'bg-white text-emerald-900 shadow-xs' : 'text-[#78716c]'
                  }`}
                >
                  Outward Sale (Invoice to Customer)
                </button>
                <button
                  type="button"
                  onClick={() => setNewInvType('expense')}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-center transition-all ${
                    newInvType === 'expense' ? 'bg-white text-sky-900 shadow-xs' : 'text-[#78716c]'
                  }`}
                >
                  Inward Purchase (Bill from Supplier)
                </button>
              </div>

              {/* Party Name & GSTIN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    {newInvType === 'income' ? 'Customer / Buyer Name *' : 'Supplier / Vendor Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Green Landscape Projects Ltd"
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Party GSTIN (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 33AAAAA1234A1Z5"
                    value={newPartyGstin}
                    onChange={(e) => setNewPartyGstin(e.target.value.toUpperCase())}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-mono uppercase outline-none"
                  />
                </div>
              </div>

              {/* Invoice Number & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Invoice / Bill Number</label>
                  <input
                    type="text"
                    placeholder="e.g. GN-2026-104"
                    value={newInvNumber}
                    onChange={(e) => setNewInvNumber(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Date</label>
                  <input
                    type="date"
                    value={newInvDate}
                    onChange={(e) => setNewInvDate(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs outline-none"
                  />
                </div>
              </div>

              {/* Taxable Amount & Rate */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Taxable Value (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newTaxableAmount}
                    onChange={(e) => setNewTaxableAmount(e.target.value)}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">GST Rate</label>
                  <select
                    value={newGstRate}
                    onChange={(e) => setNewGstRate(Number(e.target.value))}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5% Slab</option>
                    <option value={12}>12% Slab</option>
                    <option value={18}>18% Slab</option>
                    <option value={28}>28% Slab</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Supply Type</label>
                  <select
                    value={newSupplyType}
                    onChange={(e) => setNewSupplyType(e.target.value as any)}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="intra">Intra (CGST+SGST)</option>
                    <option value="inter">Inter (IGST)</option>
                  </select>
                </div>
              </div>

              {/* Auto Computed Summary Line */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-900 font-semibold">Taxable Amount:</span>
                  <span className="font-bold">{formatRupee(parseFloat(newTaxableAmount) || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-900 font-semibold">
                    GST ({newGstRate}% {newSupplyType === 'intra' ? 'CGST+SGST' : 'IGST'}):
                  </span>
                  <span className="font-bold">
                    {formatRupee(((parseFloat(newTaxableAmount) || 0) * newGstRate) / 100)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-black text-emerald-950 pt-1 border-t border-emerald-200">
                  <span>Gross Invoice Total:</span>
                  <span>
                    {formatRupee(
                      (parseFloat(newTaxableAmount) || 0) +
                        ((parseFloat(newTaxableAmount) || 0) * newGstRate) / 100
                    )}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f4efe8]">
                <button
                  type="button"
                  onClick={() => setShowAddGstModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#ece5db] text-xs font-bold text-[#78716c]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Invoice</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
