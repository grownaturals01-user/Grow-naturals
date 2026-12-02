import React, { useMemo } from 'react';
import {
  Percent,
  FileText,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Receipt,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee } from '../../utils/formatters';
import { generateGstPdfReport, GstComputedSummary } from '../../utils/gstPdfGenerator';
import { generateGstExcelReport } from '../../utils/gstExcelGenerator';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  MINT_PILL_BTN,
} from '../../utils/cardTheme';

export const GstQuickSummaryWidget: React.FC = () => {
  const { transactions, setActiveTab } = useFinance();

  // Quick GST Summary computation
  const summary = useMemo<GstComputedSummary>(() => {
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
      '0602': { description: 'Live plants, saplings, rooted cuttings', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '3101': { description: 'Organic manure & bio-fertilizer', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '8424': { description: 'Drip irrigation pumps & nozzles', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '3808': { description: 'Bio-pesticides & plant protection', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
      '9986': { description: 'Agricultural operations & services', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 },
    };

    transactions.forEach((t) => {
      const isIncome = t.type === 'income';
      const gst = t.gstDetails;

      let rate = 12;
      if (gst && typeof gst.gstRate === 'number') {
        rate = gst.gstRate;
      } else if (isIncome) {
        rate = t.amount > 50000 ? 12 : 0;
      } else {
        if (t.category.toLowerCase().includes('operat') || t.subcategory?.toLowerCase().includes('material')) rate = 5;
        else if (t.category.toLowerCase().includes('vehicle') || t.description.toLowerCase().includes('irrigation')) rate = 12;
        else if (t.category.toLowerCase().includes('personal') || t.category.toLowerCase().includes('shopping')) rate = 18;
      }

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
        taxable = Math.round(t.amount / (1 + rate / 100));
        const totalTax = t.amount - taxable;
        if (gst?.gstType === 'igst') {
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
        if (gst?.itcEligibility !== 'ineligible') {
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

      const hsn = gst?.hsnSacCode || (isIncome ? '0602' : '8424');
      if (hsnBuckets[hsn]) {
        hsnBuckets[hsn].taxable += taxable;
        hsnBuckets[hsn].cgst += cgst;
        hsnBuckets[hsn].sgst += sgst;
        hsnBuckets[hsn].igst += igst;
        hsnBuckets[hsn].totalTax += totalTax;
      }
    });

    const totalOutputTax = totalOutputCgst + totalOutputSgst + totalOutputIgst;
    const totalInputTaxCredit = totalInputCgst + totalInputSgst + totalInputIgst;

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
      netCgstPayable: totalOutputCgst - totalInputCgst,
      netSgstPayable: totalOutputSgst - totalInputSgst,
      netIgstPayable: totalOutputIgst - totalInputIgst,
      netTotalGstPayable: totalOutputTax - totalInputTaxCredit,
      rateWiseBreakdown: Object.keys(rateBuckets).map((r) => ({
        rate: Number(r),
        outwardTaxable: rateBuckets[Number(r)].outwardTaxable,
        outputTax: rateBuckets[Number(r)].outputTax,
        inwardTaxable: rateBuckets[Number(r)].inwardTaxable,
        inputTax: rateBuckets[Number(r)].inputTax,
        netTax: rateBuckets[Number(r)].outputTax - rateBuckets[Number(r)].inputTax,
      })),
      hsnSummary: Object.keys(hsnBuckets).map((h) => ({
        hsn: h,
        description: hsnBuckets[h].description,
        taxable: hsnBuckets[h].taxable,
        cgst: hsnBuckets[h].cgst,
        sgst: hsnBuckets[h].sgst,
        igst: hsnBuckets[h].igst,
        totalTax: hsnBuckets[h].totalTax,
      })),
    };
  }, [transactions]);

  const handleQuickDownloadPdf = () => {
    generateGstPdfReport(summary, transactions, {
      periodLabel: 'FY 2026-27 (Overall To-Date)',
      businessGstin: '33AAACG1234F1Z9',
      businessName: 'Grow Naturals Private Limited',
      stateCode: '33 - Tamil Nadu',
    });
  };

  const handleQuickDownloadExcel = () => {
    generateGstExcelReport(summary, transactions, {
      periodLabel: 'FY 2026-27 (Overall To-Date)',
      businessGstin: '33AAACG1234F1Z9',
      businessName: 'Grow Naturals Private Limited',
      stateCode: '33 - Tamil Nadu',
    });
  };

  const netTone =
    summary.netTotalGstPayable >= 0 ? PASTEL_KPI_THEMES.cream : PASTEL_KPI_THEMES.mint;

  return (
    <div className={SECTION_CARD}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-3.5">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Percent className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-[#1e1e24]">
                GST Calculation &amp; Tax Compliance Overview
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                GSTIN: 33AAACG1234F1Z9
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Real-time Output Tax vs Input Tax Credit (ITC) reconciliation for Grow Naturals
            </p>
          </div>
        </div>

        {/* Action Buttons: PDF, Excel, Open Suite */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleQuickDownloadPdf}
            className="px-3 py-1.5 rounded-full bg-[#fdecef] hover:bg-[#fbe0e5] text-[#881d38] border border-[#f6cad3] text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Download PDF GST calculation report"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Report</span>
          </button>

          <button
            type="button"
            onClick={handleQuickDownloadExcel}
            className={`${MINT_PILL_BTN} py-1.5 text-xs flex items-center gap-1.5`}
            title="Download multi-tab Excel GST workbook"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gst-report')}
            className={`${DARK_CTA_PILL} flex items-center gap-1`}
          >
            <span>Open GST Suite</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3 Quick Pastel Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
          </div>
          <div>
            <span className={`text-[11px] font-semibold block ${PASTEL_KPI_THEMES.mint.title}`}>
              Output Tax Liability (Sales)
            </span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>
              {formatRupee(summary.totalOutputTax)}
            </div>
            <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
              Turnover: {formatRupee(summary.totalOutwardTaxable)}
            </div>
          </div>
        </div>

        <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
          </div>
          <div>
            <span className={`text-[11px] font-semibold block ${PASTEL_KPI_THEMES.sky.title}`}>
              Input Tax Credit (Purchases)
            </span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>
              {formatRupee(summary.totalInputTaxCredit)}
            </div>
            <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
              Purchases: {formatRupee(summary.totalInwardTaxable)}
            </div>
          </div>
        </div>

        <div className={`${netTone.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${netTone.iconCircle}`}>
              <Receipt className="w-3.5 h-3.5" />
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 ${netTone.title}`}>
              {summary.netTotalGstPayable >= 0 ? 'Cash Due' : 'Carried Forward'}
            </span>
          </div>
          <div>
            <span className={`text-[11px] font-semibold block ${netTone.title}`}>
              {summary.netTotalGstPayable >= 0 ? 'Net Tax Payable' : 'ITC Credit Balance'}
            </span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${netTone.value}`}>
              {formatRupee(Math.abs(summary.netTotalGstPayable))}
            </div>
            <div className={`text-[11px] mt-0.5 ${netTone.sub}`}>
              {summary.netTotalGstPayable >= 0 ? 'Payable via PMT-06' : 'Available in credit ledger'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
