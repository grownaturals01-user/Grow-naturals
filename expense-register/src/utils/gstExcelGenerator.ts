import * as XLSX from 'xlsx';
import { Transaction } from '../types/finance';
import { GstComputedSummary, GstReportFilterOptions } from './gstPdfGenerator';

export const generateGstExcelReport = (
  summary: GstComputedSummary,
  transactions: Transaction[],
  options: GstReportFilterOptions
) => {
  const workbook = XLSX.utils.book_new();

  // 1. SHEET 1: EXECUTIVE GST SUMMARY
  const summarySheetData: any[][] = [
    ['GROW NATURALS — GST CALCULATION & AUDIT REPORT'],
    ['Filing Period:', options.periodLabel],
    ['GSTIN:', options.businessGstin || '33AAACG1234F1Z9'],
    ['Legal Name:', options.businessName || 'Grow Naturals Private Limited'],
    ['State Code & Name:', options.stateCode || '33 - Tamil Nadu'],
    ['Report Generation Date:', new Date().toLocaleString('en-IN')],
    [],
    ['EXECUTIVE TAX POSITION SUMMARY (GSTR-3B ALIGNED)'],
    ['Supply Section', 'Taxable Amount (₹)', 'CGST (₹)', 'SGST (₹)', 'IGST (₹)', 'Total Tax (₹)'],
    [
      '1. Outward Supplies (Gross Sales & Revenue Liability)',
      summary.totalOutwardTaxable,
      summary.totalOutputCgst,
      summary.totalOutputSgst,
      summary.totalOutputIgst,
      summary.totalOutputTax,
    ],
    [
      '2. Inward Supplies (Eligible Input Tax Credit - ITC)',
      summary.totalInwardTaxable,
      summary.totalInputCgst,
      summary.totalInputSgst,
      summary.totalInputIgst,
      summary.totalInputTaxCredit,
    ],
    [
      '3. Net Tax Position (Payable / Credit Carried Forward)',
      summary.totalOutwardTaxable - summary.totalInwardTaxable,
      summary.netCgstPayable,
      summary.netSgstPayable,
      summary.netIgstPayable,
      summary.netTotalGstPayable,
    ],
    [],
    ['RATE-WISE GST SLAB COMPUTATION'],
    ['Rate Slab', 'Outward Taxable (₹)', 'Output GST (₹)', 'Inward Taxable (₹)', 'Input ITC (₹)', 'Net Tax (₹)'],
  ];

  summary.rateWiseBreakdown.forEach((r) => {
    summarySheetData.push([
      `${r.rate}% Slab`,
      r.outwardTaxable,
      r.outputTax,
      r.inwardTaxable,
      r.inputTax,
      r.netTax,
    ]);
  });

  summarySheetData.push([
    'TOTAL',
    summary.totalOutwardTaxable,
    summary.totalOutputTax,
    summary.totalInwardTaxable,
    summary.totalInputTaxCredit,
    summary.netTotalGstPayable,
  ]);

  const summaryWorksheet = XLSX.utils.aoa_to_sheet(summarySheetData);

  // Column widths for summary sheet
  summaryWorksheet['!cols'] = [
    { wch: 45 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
  ];

  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'GST_Executive_Summary');

  // 2. SHEET 2: GSTR-1 OUTWARD SUPPLIES (SALES)
  const outwardTxs = transactions.filter((t) => t.type === 'income');
  const outwardSheetData: any[][] = [
    [
      'Invoice / Ref #',
      'Invoice Date',
      'Customer / Buyer Name',
      'Buyer GSTIN',
      'Place of Supply',
      'HSN / SAC Code',
      'Rate %',
      'Taxable Value (₹)',
      'Central Tax CGST (₹)',
      'State Tax SGST (₹)',
      'Integrated Tax IGST (₹)',
      'Total GST Amount (₹)',
      'Invoice Total Value (₹)',
      'Payment Method',
    ],
  ];

  outwardTxs.forEach((t) => {
    const gst = t.gstDetails;
    const invNo = gst?.invoiceNumber || t.referenceNumber || t.id;
    const party = gst?.partyName || t.paidTo || 'Customer / Wholesale Buyer';
    const gstin = gst?.gstin || 'B2C Consumer';
    const pos = gst?.placeOfSupply || '33-Tamil Nadu';
    const hsn = gst?.hsnSacCode || '0602';
    const rate = gst?.gstRate ?? 0;
    const taxable = gst?.taxableAmount ?? t.amount;
    const cgst = gst?.cgstAmount ?? 0;
    const sgst = gst?.sgstAmount ?? 0;
    const igst = gst?.igstAmount ?? 0;
    const totalTax = gst?.totalTaxAmount ?? (cgst + sgst + igst);
    const invoiceTotal = t.amount;

    outwardSheetData.push([
      invNo,
      t.date,
      party,
      gstin,
      pos,
      hsn,
      rate,
      taxable,
      cgst,
      sgst,
      igst,
      totalTax,
      invoiceTotal,
      t.paymentMethod || 'Bank / UPI',
    ]);
  });

  const outwardWorksheet = XLSX.utils.aoa_to_sheet(outwardSheetData);
  outwardWorksheet['!cols'] = [
    { wch: 18 },
    { wch: 14 },
    { wch: 32 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(workbook, outwardWorksheet, 'GSTR1_Outward_Supplies');

  // 3. SHEET 3: GSTR-2B INWARD SUPPLIES (PURCHASES & ITC)
  const inwardTxs = transactions.filter((t) => t.type === 'expense' || t.type === 'loan_payment');
  const inwardSheetData: any[][] = [
    [
      'Bill / Voucher #',
      'Bill Date',
      'Supplier / Vendor Name',
      'Supplier GSTIN',
      'Place of Supply',
      'HSN / SAC Code',
      'Rate %',
      'Taxable Purchases (₹)',
      'Input CGST (₹)',
      'Input SGST (₹)',
      'Input IGST (₹)',
      'Total Input GST (₹)',
      'Total Bill Value (₹)',
      'ITC Eligibility',
      'Payment Method',
    ],
  ];

  inwardTxs.forEach((t) => {
    const gst = t.gstDetails;
    const invNo = gst?.invoiceNumber || t.referenceNumber || t.id;
    const party = gst?.partyName || t.paidTo || t.category;
    const gstin = gst?.gstin || 'URP / Registered';
    const pos = gst?.placeOfSupply || '33-Tamil Nadu';
    const hsn = gst?.hsnSacCode || '8424';
    const rate = gst?.gstRate ?? (t.expenseNature === 'business' ? 12 : 5);
    const taxable = gst?.taxableAmount ?? (t.amount / (1 + rate / 100));
    const cgst = gst?.cgstAmount ?? ((taxable * (rate / 2)) / 100);
    const sgst = gst?.sgstAmount ?? ((taxable * (rate / 2)) / 100);
    const igst = gst?.igstAmount ?? 0;
    const totalTax = gst?.totalTaxAmount ?? (cgst + sgst + igst);
    const billTotal = t.amount;
    const itcEligible = gst?.itcEligibility === 'ineligible' ? 'No (Ineligible)' : 'Yes (Eligible)';

    inwardSheetData.push([
      invNo,
      t.date,
      party,
      gstin,
      pos,
      hsn,
      rate,
      Math.round(taxable),
      Math.round(cgst),
      Math.round(sgst),
      Math.round(igst),
      Math.round(totalTax),
      billTotal,
      itcEligible,
      t.paymentMethod || 'Cash / GPay',
    ]);
  });

  const inwardWorksheet = XLSX.utils.aoa_to_sheet(inwardSheetData);
  inwardWorksheet['!cols'] = [
    { wch: 18 },
    { wch: 14 },
    { wch: 32 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 20 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(workbook, inwardWorksheet, 'GSTR2B_Inward_ITC');

  // 4. SHEET 4: HSN / SAC SUMMARY
  const hsnSheetData: any[][] = [
    ['HSN / SAC Code', 'Description', 'Total Taxable Value (₹)', 'Central Tax CGST (₹)', 'State Tax SGST (₹)', 'Integrated Tax IGST (₹)', 'Total Tax Amount (₹)'],
  ];

  summary.hsnSummary.forEach((h) => {
    hsnSheetData.push([
      h.hsn,
      h.description,
      h.taxable,
      h.cgst,
      h.sgst,
      h.igst,
      h.totalTax,
    ]);
  });

  const hsnWorksheet = XLSX.utils.aoa_to_sheet(hsnSheetData);
  hsnWorksheet['!cols'] = [
    { wch: 16 },
    { wch: 45 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(workbook, hsnWorksheet, 'HSN_SAC_Summary');

  // Export and download
  const cleanFilename = `GrowNaturals_GST_Report_${options.periodLabel.replace(/[\s/]/g, '_')}_${
    new Date().toISOString().split('T')[0]
  }.xlsx`;

  XLSX.writeFile(workbook, cleanFilename);
};
