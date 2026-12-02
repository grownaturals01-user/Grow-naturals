import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaction } from '../types/finance';
import { formatRupee } from './formatters';

export interface GstReportFilterOptions {
  periodLabel: string;
  startDate?: string;
  endDate?: string;
  businessGstin?: string;
  businessName?: string;
  stateCode?: string;
}

export interface GstComputedSummary {
  totalOutwardTaxable: number;
  totalOutputCgst: number;
  totalOutputSgst: number;
  totalOutputIgst: number;
  totalOutputTax: number;

  totalInwardTaxable: number;
  totalInputCgst: number;
  totalInputSgst: number;
  totalInputIgst: number;
  totalInputTaxCredit: number;

  netCgstPayable: number;
  netSgstPayable: number;
  netIgstPayable: number;
  netTotalGstPayable: number;

  rateWiseBreakdown: {
    rate: number;
    outwardTaxable: number;
    outputTax: number;
    inwardTaxable: number;
    inputTax: number;
    netTax: number;
  }[];

  hsnSummary: {
    hsn: string;
    description: string;
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  }[];
}

export const generateGstPdfReport = (
  summary: GstComputedSummary,
  transactions: Transaction[],
  options: GstReportFilterOptions
) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Primary Theme Colors (Grow Naturals Emerald & Gold Theme)
  const primaryColor: [number, number, number] = [22, 101, 52]; // Emerald 800
  const secondaryColor: [number, number, number] = [217, 119, 6]; // Amber 600
  const darkTextColor: [number, number, number] = [38, 36, 34]; // Stone 900
  const lightBgColor: [number, number, number] = [250, 247, 242]; // Neutral 50
  const accentGray: [number, number, number] = [120, 113, 108]; // Stone 500

  // 1. Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, pageWidth, 26, 'F');

  // Brand and Report Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('GROW NATURALS — GST CALCULATION & AUDIT REPORT', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'Comprehensive Tax Computation, GSTR-1 Outward Supplies, GSTR-2B Input Tax Credit (ITC) & Net Liability',
    14,
    18
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    `FILING PERIOD: ${options.periodLabel.toUpperCase()} | GEN: ${new Date().toLocaleDateString('en-IN')}`,
    pageWidth - 14,
    11,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.text(
    `GSTIN: ${options.businessGstin || '33AAACG1234F1Z9'} | STATE: ${options.stateCode || '33 - Tamil Nadu'}`,
    pageWidth - 14,
    18,
    { align: 'right' }
  );

  let currentY = 32;

  // 2. Executive Tax Position Cards (Rendered as 3 summary blocks)
  const cardWidth = (pageWidth - 28 - 12) / 3;
  const cardHeight = 24;

  // Card 1: Outward Supplies (Output Liability)
  doc.setFillColor(240, 253, 244); // light green
  doc.setDrawColor(187, 247, 208);
  doc.roundedRect(14, currentY, cardWidth, cardHeight, 3, 3, 'FD');
  doc.setTextColor(22, 101, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('1. OUTWARD SUPPLIES (OUTPUT GST)', 18, currentY + 6);
  doc.setFontSize(14);
  doc.text(formatRupee(summary.totalOutputTax), 18, currentY + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(
    `Taxable Sales: ${formatRupee(summary.totalOutwardTaxable)} (CGST: ${formatRupee(
      summary.totalOutputCgst
    )}, SGST: ${formatRupee(summary.totalOutputSgst)}, IGST: ${formatRupee(summary.totalOutputIgst)})`,
    18,
    currentY + 20
  );

  // Card 2: Inward Supplies (Input Tax Credit - ITC)
  const card2X = 14 + cardWidth + 6;
  doc.setFillColor(239, 246, 255); // light blue
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(card2X, currentY, cardWidth, cardHeight, 3, 3, 'FD');
  doc.setTextColor(30, 64, 175);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('2. INPUT TAX CREDIT (ITC AVAILABLE)', card2X + 4, currentY + 6);
  doc.setFontSize(14);
  doc.text(formatRupee(summary.totalInputTaxCredit), card2X + 4, currentY + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(
    `Taxable Purchases: ${formatRupee(summary.totalInwardTaxable)} (CGST: ${formatRupee(
      summary.totalInputCgst
    )}, SGST: ${formatRupee(summary.totalInputSgst)}, IGST: ${formatRupee(summary.totalInputIgst)})`,
    card2X + 4,
    currentY + 20
  );

  // Card 3: Net GST Payable / Refund Balance
  const card3X = card2X + cardWidth + 6;
  const isPayable = summary.netTotalGstPayable >= 0;
  doc.setFillColor(isPayable ? 254 : 240, isPayable ? 242 : 253, isPayable ? 242 : 250);
  doc.setDrawColor(isPayable ? 254 : 167, isPayable ? 202 : 243, isPayable ? 202 : 208);
  doc.roundedRect(card3X, currentY, cardWidth, cardHeight, 3, 3, 'FD');
  doc.setTextColor(isPayable ? 185 : 6, isPayable ? 28 : 95, isPayable ? 28 : 70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    isPayable ? '3. NET CASH PAYABLE TO GOVT' : '3. ACCUMULATED ITC CARRIED FORWARD',
    card3X + 4,
    currentY + 6
  );
  doc.setFontSize(14);
  doc.text(formatRupee(Math.abs(summary.netTotalGstPayable)), card3X + 4, currentY + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(
    isPayable
      ? 'Output GST exceeds Eligible ITC. Due by 20th of next month.'
      : 'Excess ITC available in Electronic Credit Ledger for next tax period.',
    card3X + 4,
    currentY + 20
  );

  currentY += cardHeight + 8;

  // 3. Rate-Wise Slab Summary Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('RATE-WISE GST SLAB COMPUTATION (GSTR-3B ALIGNED)', 14, currentY);

  currentY += 3;

  const rateTableData = summary.rateWiseBreakdown.map((r) => [
    `${r.rate}% Slab`,
    formatRupee(r.outwardTaxable),
    formatRupee(r.outputTax),
    formatRupee(r.inwardTaxable),
    formatRupee(r.inputTax),
    formatRupee(r.netTax),
  ]);

  // Add Totals Row
  rateTableData.push([
    'TOTAL',
    formatRupee(summary.totalOutwardTaxable),
    formatRupee(summary.totalOutputTax),
    formatRupee(summary.totalInwardTaxable),
    formatRupee(summary.totalInputTaxCredit),
    formatRupee(summary.netTotalGstPayable),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [
      [
        'Tax Slab Rate',
        'Outward Taxable (Sales)',
        'Output GST Liability',
        'Inward Taxable (Purchases)',
        'Input Tax Credit (ITC)',
        'Net Tax Position',
      ],
    ],
    body: rateTableData,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: darkTextColor },
    headStyles: {
      fillColor: [30, 41, 59], // Slate 800
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right' },
      2: { halign: 'right', textColor: [185, 28, 28] },
      3: { halign: 'right' },
      4: { halign: 'right', textColor: [22, 101, 52] },
      5: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (data.row.index === rateTableData.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [243, 244, 246];
      }
    },
  });

  // 4. HSN / SAC Summary Section
  const lastTableInfo = (doc as any).lastAutoTable;
  currentY = (lastTableInfo ? lastTableInfo.finalY : currentY) + 8;

  if (currentY > pageHeight - 50) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('HSN / SAC CLASSIFICATION SUMMARY (COMMODITY / SERVICE WISE)', 14, currentY);

  currentY += 3;

  const hsnTableData = summary.hsnSummary.map((h) => [
    h.hsn,
    h.description,
    formatRupee(h.taxable),
    formatRupee(h.cgst),
    formatRupee(h.sgst),
    formatRupee(h.igst),
    formatRupee(h.totalTax),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [
      ['HSN / SAC', 'Description', 'Taxable Value', 'Central Tax (CGST)', 'State Tax (SGST)', 'Integrated Tax (IGST)', 'Total Tax'],
    ],
    body: hsnTableData,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2, textColor: darkTextColor },
    headStyles: {
      fillColor: primaryColor as [number, number, number],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { fontStyle: 'bold' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // 5. Individual Transaction GST Register Table (New Page)
  doc.addPage();
  currentY = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('ITEMIZED GST TRANSACTION AUDIT REGISTER', 14, currentY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(accentGray[0], accentGray[1], accentGray[2]);
  doc.text(
    'Detailed voucher ledger showing party GSTIN, invoice reference, tax split and ITC classification',
    14,
    currentY + 5
  );

  currentY += 8;

  const gstTxRows = transactions.map((t) => {
    const isIncome = t.type === 'income';
    const gst = t.gstDetails;
    const invNo = gst?.invoiceNumber || t.referenceNumber || 'N/A';
    const party = gst?.partyName || t.paidTo || (isIncome ? 'Client / Buyer' : 'Supplier');
    const gstin = gst?.gstin || (isIncome ? 'B2C' : 'URP / Regular');
    const rate = gst?.gstRate ?? (isIncome ? 0 : 5);
    const taxable = gst?.taxableAmount ?? t.amount;
    const cgst = gst?.cgstAmount ?? 0;
    const sgst = gst?.sgstAmount ?? 0;
    const igst = gst?.igstAmount ?? 0;
    const totalTax = gst?.totalTaxAmount ?? (cgst + sgst + igst);
    const totalAmount = t.amount;

    return [
      t.date,
      invNo,
      party,
      gstin,
      isIncome ? 'Outward (Sale)' : 'Inward (Purchase)',
      `${rate}%`,
      formatRupee(taxable),
      formatRupee(cgst),
      formatRupee(sgst),
      formatRupee(igst),
      formatRupee(totalTax),
      formatRupee(totalAmount),
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [
      [
        'Date',
        'Invoice #',
        'Party / Trader Name',
        'GSTIN',
        'Supply Type',
        'Rate',
        'Taxable Val',
        'CGST',
        'SGST',
        'IGST',
        'Total GST',
        'Invoice Total',
      ],
    ],
    body: gstTxRows,
    theme: 'grid',
    styles: { fontSize: 7, cellPadding: 1.5, textColor: darkTextColor },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 22 },
      2: { cellWidth: 40 },
      3: { cellWidth: 28 },
      4: { cellWidth: 25 },
      5: { halign: 'center', cellWidth: 12 },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right' },
      10: { halign: 'right', fontStyle: 'bold' },
      11: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // Footer on each page: page number & declaration
  const totalPages = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(229, 231, 235);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text(
      'Grow Naturals Finance & Cash Flow System | Certified Electronic GST Audit Trail | Subject to GST Portal Reconciliations',
      14,
      pageHeight - 7
    );

    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }

  // Trigger browser download
  const cleanFilename = `GrowNaturals_GST_Report_${options.periodLabel.replace(/[\s/]/g, '_')}_${
    new Date().toISOString().split('T')[0]
  }.pdf`;
  doc.save(cleanFilename);
};
