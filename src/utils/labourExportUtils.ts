import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface LabourExportRecord {
  employeeName: string;
  workerCategory?: string;
  projectName: string;
  attendanceDate: string;
  present?: boolean;
  shiftType: string;
  checkInTime?: string;
  checkOutTime?: string;
  workedHours?: number;
  paymentType: string;
  salaryAmount: number;
  advanceAmount: number;
  paidAmount: number;
  balanceSalary: number;
  paymentStatus: string;
  paymentMethod?: string;
  notes?: string;
}

export interface LabourExportSummary {
  totalEmployees: number;
  presentCount: number;
  absentCount: number;
  morningShiftCount: number;
  fullDayShiftCount: number;
  totalDailyWages: number;
  totalSalaryPaid: number;
  pendingSalaryBalance: number;
}

export interface SupervisorDailyPdfOptions {
  reportDate: string;
  projectFilter: string;
  projectLocation?: string;
  supervisorName: string;
  remarks?: string;
  includeShiftBreakdown: boolean;
  includeProjectBreakdown: boolean;
  includeAbsentWorkers: boolean;
  includeSignatureBlock: boolean;
  records: LabourExportRecord[];
}

// jsPDF's built-in Helvetica does not support the Unicode '₹' glyph, so format with 'INR' cleanly
const formatPdfInr = (amount: number): string => {
  const absFormatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(Math.abs(amount)));
  return `${amount < 0 ? '-' : ''}INR ${absFormatted}`;
};

const formatPdfDate = (dateStr: string): string => {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

const resolveWorkedHours = (r: LabourExportRecord): number => {
  if (r.present === false) return 0;
  if (typeof r.workedHours === 'number' && !Number.isNaN(r.workedHours) && r.workedHours >= 0) {
    return r.workedHours;
  }
  if (r.checkInTime && r.checkOutTime) {
    const [inH, inM] = r.checkInTime.split(':').map(Number);
    const [outH, outM] = r.checkOutTime.split(':').map(Number);
    if (!Number.isNaN(inH) && !Number.isNaN(outH)) {
      return Math.max(0, Number(((outH * 60 + outM - (inH * 60 + inM)) / 60).toFixed(1)));
    }
  }
  switch (r.shiftType) {
    case 'Morning Shift':
    case 'Full Day Shift':
      return 8;
    case 'Half Day':
      return 4;
    case 'Hourly':
      return 9;
    default:
      return 8;
  }
};

export const exportLabourToExcel = (
  records: LabourExportRecord[],
  periodLabel: string,
  summary: LabourExportSummary
) => {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Summary Overview
  const summaryData = [
    ['NURSERY & LANDSCAPE LABOUR ATTENDANCE & SALARY REPORT'],
    [`Generated Period: ${periodLabel}`],
    [`Export Date: ${new Date().toLocaleDateString('en-IN')}`],
    [],
    ['METRIC', 'VALUE'],
    ['Total Employee Headcount', summary.totalEmployees],
    ['Present Workers', summary.presentCount],
    ['Absent Workers', summary.absentCount],
    ['Morning Shift Headcount', summary.morningShiftCount],
    ['Full Day Shift Headcount', summary.fullDayShiftCount],
    ['Total Wages / Earned (INR)', summary.totalDailyWages],
    ['Total Salary Disbursed (INR)', summary.totalSalaryPaid],
    ['Pending Salary Balance (INR)', summary.pendingSalaryBalance],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Executive_Summary');

  // Sheet 2: Detailed Attendance & Wages
  const headers = [
    'Employee Name',
    'Project Name',
    'Attendance Date',
    'Shift Type',
    'Payment Type',
    'Salary Amount (INR)',
    'Advance Paid (INR)',
    'Direct Paid (INR)',
    'Balance Due (INR)',
    'Payment Status',
    'Payment Method',
  ];

  const rows = records.map((r) => [
    r.employeeName,
    r.projectName,
    r.attendanceDate,
    r.shiftType,
    r.paymentType,
    r.salaryAmount,
    r.advanceAmount,
    r.paidAmount,
    r.balanceSalary,
    r.paymentStatus,
    r.paymentMethod || 'Cash',
  ]);

  const detailsData = [
    ['LABOUR ATTENDANCE & PAYROLL REGISTER'],
    [`Period: ${periodLabel}`],
    [],
    headers,
    ...rows,
    [],
    [
      'TOTALS',
      '',
      '',
      '',
      '',
      summary.totalDailyWages,
      records.reduce((s, r) => s + r.advanceAmount, 0),
      records.reduce((s, r) => s + r.paidAmount, 0),
      summary.pendingSalaryBalance,
      '',
      '',
    ],
  ];

  const detailsSheet = XLSX.utils.aoa_to_sheet(detailsData);
  XLSX.utils.book_append_sheet(workbook, detailsSheet, 'Labour_Register');

  const filename = `Labour_Attendance_Salary_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(workbook, filename);
};

export const exportLabourToPdf = (
  records: LabourExportRecord[],
  periodLabel: string,
  summary: LabourExportSummary
) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header banner
  doc.setFillColor(30, 30, 36);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(250, 228, 190); // Sand cream
  doc.text('GROW NATURALS & LANDSCAPING', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(230, 230, 230);
  doc.text(`Labour Attendance & Salary Statement  |  Period: ${periodLabel}`, 14, 18);

  doc.text(
    `Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    pageWidth - 14,
    18,
    { align: 'right' }
  );

  // Summary Metrics Bar
  doc.setFillColor(251, 249, 246);
  doc.setDrawColor(236, 229, 219);
  doc.roundedRect(14, 28, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(60, 50, 40);

  const colW = (pageWidth - 28) / 5;
  doc.text(`WORKERS: ${summary.totalEmployees}`, 18, 38);
  doc.text(`ATTENDANCE: ${summary.presentCount} Present / ${summary.absentCount} Absent`, 18 + colW, 38);
  doc.text(`TOTAL WAGES: ${formatPdfInr(summary.totalDailyWages)}`, 18 + colW * 2, 38);
  doc.text(`DISBURSED: ${formatPdfInr(summary.totalSalaryPaid)}`, 18 + colW * 3, 38);
  doc.text(`PENDING DUE: ${formatPdfInr(summary.pendingSalaryBalance)}`, 18 + colW * 4, 38);

  const totalAdv = records.reduce((s, r) => s + r.advanceAmount, 0);
  const totalPaid = records.reduce((s, r) => s + r.paidAmount, 0);

  // Table Data
  const tableHeaders = [
    '#',
    'Employee',
    'Project / Site',
    'Date',
    'Attendance',
    'Shift',
    'Wage (INR)',
    'Advance',
    'Settled',
    'Balance',
    'Status',
  ];

  const tableBody = records.map((r, idx) => [
    String(idx + 1),
    r.employeeName,
    r.projectName,
    r.attendanceDate,
    r.present === false ? 'Absent' : 'Present',
    `${r.shiftType} (${resolveWorkedHours(r)}h)`,
    formatPdfInr(r.salaryAmount),
    formatPdfInr(r.advanceAmount),
    formatPdfInr(r.paidAmount),
    formatPdfInr(r.balanceSalary),
    r.paymentStatus,
  ]);

  tableBody.push([
    '',
    'TOTALS',
    `${records.length} record(s)`,
    '',
    `${summary.presentCount} P / ${summary.absentCount} A`,
    '',
    formatPdfInr(summary.totalDailyWages),
    formatPdfInr(totalAdv),
    formatPdfInr(totalPaid),
    formatPdfInr(summary.pendingSalaryBalance),
    '',
  ]);

  autoTable(doc, {
    startY: 48,
    head: [tableHeaders],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [40, 36, 34],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [30, 30, 36],
      textColor: [250, 228, 190],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [250, 247, 242],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { fontStyle: 'bold', cellWidth: 38 },
      2: { cellWidth: 48 },
      3: { cellWidth: 21 },
      4: { halign: 'center', cellWidth: 19 },
      5: { cellWidth: 30 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
      7: { halign: 'right', cellWidth: 21 },
      8: { halign: 'right', cellWidth: 21 },
      9: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
      10: { halign: 'center', cellWidth: 18 },
    },
    margin: { left: 14, right: 14, bottom: 18 },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === tableBody.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [245, 238, 225];
        data.cell.styles.textColor = [30, 30, 36];
        return;
      }
      if (data.section === 'body' && data.column.index === 4) {
        const val = data.cell.raw as string;
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = val === 'Present' ? [22, 101, 52] : [185, 28, 28];
      }
      if (data.section === 'body' && data.column.index === 10) {
        const val = data.cell.raw as string;
        if (val === 'Paid') {
          data.cell.styles.textColor = [16, 120, 70];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Pending') {
          data.cell.styles.textColor = [190, 80, 20];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Partial') {
          data.cell.styles.textColor = [30, 90, 180];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(230, 224, 214);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 113, 108);
    doc.text('Grow Naturals & Landscaping  |  Labour Attendance & Salary Statement', 14, pageHeight - 7);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }

  const filename = `Labour_Attendance_Salary_Statement_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
};

export const exportSupervisorDailyPdfReport = (options: SupervisorDailyPdfOptions) => {
  const {
    reportDate,
    projectFilter,
    projectLocation,
    supervisorName,
    remarks,
    includeShiftBreakdown,
    includeProjectBreakdown,
    includeAbsentWorkers,
    includeSignatureBlock,
    records,
  } = options;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const filteredByPresence = includeAbsentWorkers
    ? records
    : records.filter((r) => r.present !== false);

  const presentRecords = records.filter((r) => r.present !== false);
  const absentRecords = records.filter((r) => r.present === false);
  const totalHours = Number(
    presentRecords.reduce((sum, r) => sum + resolveWorkedHours(r), 0).toFixed(1)
  );
  const activeSites = new Set(presentRecords.map((r) => r.projectName || 'General Facility'));
  const totalWages = presentRecords.reduce((sum, r) => sum + r.salaryAmount, 0);
  const totalAdvance = records.reduce((sum, r) => sum + r.advanceAmount, 0);
  const totalDirectPaid = records.reduce((sum, r) => sum + r.paidAmount, 0);
  const totalDisbursed = totalAdvance + totalDirectPaid;
  const totalBalance = presentRecords.reduce((sum, r) => sum + r.balanceSalary, 0);

  const docRef = `SUP-${reportDate.replace(/-/g, '')}`;
  const formattedReportDate = formatPdfDate(reportDate);
  const siteScopeLabel = projectFilter === 'ALL' ? 'All Active Sites & Facilities' : projectFilter;

  // 1. Top Header Banner
  doc.setFillColor(24, 34, 29); // Deep forest charcoal
  doc.rect(0, 0, pageWidth, 27, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(250, 228, 190);
  doc.text('GROW NATURALS & LANDSCAPING', marginX, 10.5);

  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('DAILY WORKER ATTENDANCE & WAGES — SUPERVISOR DOCUMENTATION REPORT', marginX, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(215, 225, 218);
  doc.text(
    `Site Scope: ${siteScopeLabel}${projectLocation ? ` (${projectLocation})` : ''}`,
    marginX,
    22.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(250, 228, 190);
  doc.text(`MUSTER DATE: ${formattedReportDate.toUpperCase()}`, pageWidth - marginX, 10.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(230, 235, 232);
  doc.text(`Supervisor: ${supervisorName.trim() || 'Site Supervisor'}`, pageWidth - marginX, 16.5, {
    align: 'right',
  });
  doc.text(`Doc Ref: ${docRef}`, pageWidth - marginX, 22.5, { align: 'right' });

  let currentY = 32;

  // 2. Five Executive Daily KPI Cards
  const gap = 3;
  const kpiW = (contentWidth - gap * 4) / 5;
  const kpiH = 17;

  const kpiCards: Array<{
    label: string;
    value: string;
    sub: string;
    fill: [number, number, number];
    border: [number, number, number];
    text: [number, number, number];
  }> = [
    {
      label: 'DAILY HEADCOUNT',
      value: `${presentRecords.length} Present / ${absentRecords.length} Absent`,
      sub: `${records.length} total muster entries`,
      fill: [233, 247, 238],
      border: [190, 226, 204],
      text: [29, 82, 53],
    },
    {
      label: 'WORKER HOURS & SITES',
      value: `${totalHours} hrs`,
      sub: `${activeSites.size} active site(s) logged`,
      fill: [251, 243, 225],
      border: [240, 224, 190],
      text: [94, 72, 27],
    },
    {
      label: 'TOTAL DAILY WAGES',
      value: formatPdfInr(totalWages),
      sub: 'Earned wages for day',
      fill: [250, 247, 242],
      border: [235, 228, 216],
      text: [30, 30, 36],
    },
    {
      label: 'PAID & ADVANCES',
      value: formatPdfInr(totalDisbursed),
      sub: `Adv ${formatPdfInr(totalAdvance)} | Settled ${formatPdfInr(totalDirectPaid)}`,
      fill: [238, 245, 252],
      border: [208, 226, 244],
      text: [29, 72, 112],
    },
    {
      label: 'BALANCE PAYABLE',
      value: formatPdfInr(totalBalance),
      sub: totalBalance > 0 ? 'Pending worker settlement' : 'All wages settled',
      fill: totalBalance > 0 ? [253, 236, 239] : [233, 247, 238],
      border: totalBalance > 0 ? [246, 202, 211] : [190, 226, 204],
      text: totalBalance > 0 ? [136, 29, 56] : [29, 82, 53],
    },
  ];

  kpiCards.forEach((card, idx) => {
    const x = marginX + idx * (kpiW + gap);
    doc.setFillColor(card.fill[0], card.fill[1], card.fill[2]);
    doc.setDrawColor(card.border[0], card.border[1], card.border[2]);
    doc.roundedRect(x, currentY, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(card.text[0], card.text[1], card.text[2]);
    doc.text(card.label, x + 3, currentY + 4.8);

    doc.setFontSize(9.5);
    doc.text(card.value, x + 3, currentY + 10.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(95, 90, 85);
    doc.text(card.sub, x + 3, currentY + 14.8, { maxWidth: kpiW - 6 });
  });

  currentY += kpiH + 6;

  // 3. Optional Shift Breakdown Table
  if (includeShiftBreakdown) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 30, 36);
    doc.text('1. SHIFT-WISE ATTENDANCE, HOURS & WAGE SUMMARY', marginX, currentY);
    currentY += 2.5;

    const shiftList = ['Morning Shift', 'Full Day Shift', 'Half Day', 'Hourly'];
    const shiftRows = shiftList
      .map((shiftName) => {
        const shiftAll = records.filter((r) => r.shiftType === shiftName);
        const shiftPres = shiftAll.filter((r) => r.present !== false);
        const shiftAbs = shiftAll.filter((r) => r.present === false);
        if (shiftAll.length === 0) return null;
        const hrs = Number(
          shiftPres.reduce((s, r) => s + resolveWorkedHours(r), 0).toFixed(1)
        );
        const wages = shiftPres.reduce((s, r) => s + r.salaryAmount, 0);
        const adv = shiftAll.reduce((s, r) => s + r.advanceAmount, 0);
        const paid = shiftAll.reduce((s, r) => s + r.paidAmount, 0);
        const bal = shiftPres.reduce((s, r) => s + r.balanceSalary, 0);
        const sites = new Set(shiftPres.map((r) => r.projectName)).size;
        return [
          shiftName,
          String(shiftPres.length),
          String(shiftAbs.length),
          `${hrs} hrs`,
          `${sites} site(s)`,
          formatPdfInr(wages),
          formatPdfInr(adv + paid),
          formatPdfInr(bal),
        ];
      })
      .filter((row): row is string[] => row !== null);

    if (shiftRows.length === 0) {
      shiftRows.push(['No shift logs recorded for this date', '0', '0', '0 hrs', '0', 'INR 0', 'INR 0', 'INR 0']);
    }

    autoTable(doc, {
      startY: currentY,
      head: [
        [
          'Shift Category',
          'Present',
          'Absent',
          'Total Hours',
          'Sites Active',
          'Wages Incurred',
          'Disbursed (Adv+Paid)',
          'Balance Due',
        ],
      ],
      body: shiftRows,
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, textColor: [40, 36, 34] },
      headStyles: {
        fillColor: [46, 56, 50],
        textColor: [250, 228, 190],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 46 },
        1: { halign: 'center', cellWidth: 22 },
        2: { halign: 'center', cellWidth: 22 },
        3: { halign: 'right', cellWidth: 28 },
        4: { halign: 'center', cellWidth: 28 },
        5: { halign: 'right', fontStyle: 'bold', cellWidth: 41 },
        6: { halign: 'right', cellWidth: 42 },
        7: { halign: 'right', fontStyle: 'bold', cellWidth: 40 },
      },
      margin: { left: marginX, right: marginX },
    });

    currentY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || currentY) + 6;
  }

  // 4. Optional Project / Site Breakdown Table (when multiple sites or enabled)
  if (includeProjectBreakdown) {
    const projectMap = new Map<
      string,
      { present: number; absent: number; hours: number; wages: number; disbursed: number; balance: number }
    >();

    records.forEach((r) => {
      const key = r.projectName || 'General Facility';
      const cur = projectMap.get(key) || {
        present: 0,
        absent: 0,
        hours: 0,
        wages: 0,
        disbursed: 0,
        balance: 0,
      };
      if (r.present !== false) {
        cur.present += 1;
        cur.hours = Number((cur.hours + resolveWorkedHours(r)).toFixed(1));
        cur.wages += r.salaryAmount;
        cur.balance += r.balanceSalary;
      } else {
        cur.absent += 1;
      }
      cur.disbursed += r.advanceAmount + r.paidAmount;
      projectMap.set(key, cur);
    });

    if (projectMap.size > 0) {
      if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = 18;
      }
      const sectionNum = includeShiftBreakdown ? '2' : '1';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 30, 36);
      doc.text(`${sectionNum}. PROJECT / SITE-WISE LABOUR COST SUMMARY`, marginX, currentY);
      currentY += 2.5;

      const projectRows = Array.from(projectMap.entries()).map(([site, stats]) => [
        site,
        String(stats.present),
        String(stats.absent),
        `${stats.hours} hrs`,
        formatPdfInr(stats.wages),
        formatPdfInr(stats.disbursed),
        formatPdfInr(stats.balance),
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Project / Workplace', 'Present', 'Absent', 'Man-Hours', 'Wages Incurred', 'Disbursed', 'Balance Due']],
        body: projectRows,
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2, textColor: [40, 36, 34] },
        headStyles: {
          fillColor: [68, 56, 44],
          textColor: [255, 250, 240],
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 94 },
          1: { halign: 'center', cellWidth: 22 },
          2: { halign: 'center', cellWidth: 22 },
          3: { halign: 'right', cellWidth: 27 },
          4: { halign: 'right', fontStyle: 'bold', cellWidth: 36 },
          5: { halign: 'right', cellWidth: 34 },
          6: { halign: 'right', fontStyle: 'bold', cellWidth: 34 },
        },
        margin: { left: marginX, right: marginX },
      });

      currentY =
        ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || currentY) + 6;
    }
  }

  // 5. Main Detailed Worker Attendance & Wages Muster Register
  if (currentY > pageHeight - 55) {
    doc.addPage();
    currentY = 18;
  }

  const musterSectionNum =
    1 + (includeShiftBreakdown ? 1 : 0) + (includeProjectBreakdown ? 1 : 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 36);
  doc.text(
    `${musterSectionNum}. DAILY WORKER ATTENDANCE & WAGES REGISTER (${filteredByPresence.length} WORKER${
      filteredByPresence.length === 1 ? '' : 'S'
    })`,
    marginX,
    currentY
  );
  currentY += 2.5;

  const musterBody = filteredByPresence.map((r, idx) => {
    const isPresent = r.present !== false;
    const hrs = resolveWorkedHours(r);
    const shiftDetail =
      isPresent && r.shiftType === 'Hourly' && r.checkInTime && r.checkOutTime
        ? `Hourly ${r.checkInTime}-${r.checkOutTime} (${hrs}h)`
        : isPresent
        ? `${r.shiftType} (${hrs}h)`
        : `${r.shiftType} (0h)`;

    const workerLabel = r.workerCategory ? `${r.employeeName}\n[${r.workerCategory}]` : r.employeeName;
    const statusLabel = isPresent
      ? `${r.paymentStatus}${r.paymentMethod ? `\n(${r.paymentMethod})` : ''}`
      : 'Absent';

    return [
      String(idx + 1),
      workerLabel,
      r.projectName,
      isPresent ? 'Present' : 'Absent',
      shiftDetail,
      r.paymentType,
      formatPdfInr(isPresent ? r.salaryAmount : 0),
      formatPdfInr(r.advanceAmount),
      formatPdfInr(r.paidAmount),
      formatPdfInr(isPresent ? r.balanceSalary : 0),
      statusLabel,
      r.notes || '—',
    ];
  });

  if (musterBody.length === 0) {
    musterBody.push([
      '—',
      'No worker attendance entries found for selected date & site',
      siteScopeLabel,
      '—',
      '—',
      '—',
      'INR 0',
      'INR 0',
      'INR 0',
      'INR 0',
      '—',
      '—',
    ]);
  } else {
    musterBody.push([
      '',
      'DAILY TOTALS',
      `${activeSites.size} active site(s)`,
      `${presentRecords.length} P / ${absentRecords.length} A`,
      `${totalHours} hrs total`,
      '',
      formatPdfInr(totalWages),
      formatPdfInr(totalAdvance),
      formatPdfInr(totalDirectPaid),
      formatPdfInr(totalBalance),
      '',
      '',
    ]);
  }

  autoTable(doc, {
    startY: currentY,
    head: [
      [
        '#',
        'Worker & Category',
        'Project / Workplace',
        'Duty',
        'Shift & Hours',
        'Wage Type',
        'Daily Wage',
        'Advance',
        'Paid',
        'Balance',
        'Status / Mode',
        'Work Remarks',
      ],
    ],
    body: musterBody,
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      cellPadding: 1.9,
      textColor: [38, 36, 34],
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [24, 34, 29],
      textColor: [250, 228, 190],
      fontStyle: 'bold',
      fontSize: 7.4,
    },
    alternateRowStyles: {
      fillColor: [250, 247, 242],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { fontStyle: 'bold', cellWidth: 33 },
      2: { cellWidth: 37 },
      3: { halign: 'center', cellWidth: 15 },
      4: { cellWidth: 27 },
      5: { cellWidth: 21 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 20 },
      7: { halign: 'right', cellWidth: 18 },
      8: { halign: 'right', cellWidth: 18 },
      9: { halign: 'right', fontStyle: 'bold', cellWidth: 20 },
      10: { halign: 'center', cellWidth: 22 },
      11: { cellWidth: 30 },
    },
    margin: { left: marginX, right: marginX, bottom: 20 },
    didParseCell: (data) => {
      if (data.section === 'body' && filteredByPresence.length > 0 && data.row.index === musterBody.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [245, 238, 225];
        data.cell.styles.textColor = [24, 34, 29];
        return;
      }
      if (data.section === 'body' && data.column.index === 3) {
        const val = String(data.cell.raw || '');
        data.cell.styles.fontStyle = 'bold';
        if (val === 'Present') {
          data.cell.styles.textColor = [22, 101, 52];
        } else if (val === 'Absent') {
          data.cell.styles.textColor = [185, 28, 28];
        }
      }
      if (data.section === 'body' && data.column.index === 10) {
        const val = String(data.cell.raw || '');
        if (val.startsWith('Paid')) {
          data.cell.styles.textColor = [22, 101, 52];
          data.cell.styles.fontStyle = 'bold';
        } else if (val.startsWith('Pending')) {
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fontStyle = 'bold';
        } else if (val.startsWith('Partial')) {
          data.cell.styles.textColor = [29, 78, 216];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Absent') {
          data.cell.styles.textColor = [120, 113, 108];
        }
      }
    },
  });

  currentY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || currentY) + 7;

  // 6. Supervisor Remarks & Sign-Off Verification Block
  if (includeSignatureBlock) {
    const neededHeight = remarks?.trim() ? 48 : 38;
    if (currentY + neededHeight > pageHeight - 16) {
      doc.addPage();
      currentY = 20;
    }

    // Remarks Box
    doc.setFillColor(252, 250, 247);
    doc.setDrawColor(230, 222, 210);
    const remarksBoxH = remarks?.trim() ? 16 : 12;
    doc.roundedRect(marginX, currentY, contentWidth, remarksBoxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 50, 40);
    doc.text('SUPERVISOR SITE OBSERVATIONS / HANDOVER NOTES:', marginX + 3, currentY + 4.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(55, 50, 46);
    doc.text(
      remarks?.trim() ||
        'All daily attendance logs, shifts, and wage advances verified at site close. Remarks (if any): _______________________________________________',
      marginX + 3,
      currentY + 10,
      { maxWidth: contentWidth - 6 }
    );

    currentY += remarksBoxH + 5;

    // Certification + 3 Signature Boxes
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.2);
    doc.setTextColor(95, 90, 85);
    doc.text(
      'Declaration: Certified that the workers listed above were deployed for the recorded hours/shifts and that wage/advance entries match physical site muster.',
      marginX,
      currentY
    );

    currentY += 4;

    const sigGap = 8;
    const sigW = (contentWidth - sigGap * 2) / 3;
    const sigH = 19;

    const sigBoxes = [
      {
        role: 'PREPARED & VERIFIED BY (SITE SUPERVISOR)',
        person: supervisorName.trim() || 'Site Supervisor',
      },
      {
        role: 'REVIEWED BY (OPERATIONS / HR LEAD)',
        person: 'Authorized Signatory',
      },
      {
        role: 'APPROVED FOR PAYROLL (ACCOUNTS)',
        person: 'Finance / Proprietor',
      },
    ];

    sigBoxes.forEach((box, idx) => {
      const bx = marginX + idx * (sigW + sigGap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(225, 218, 206);
      doc.roundedRect(bx, currentY, sigW, sigH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(100, 92, 84);
      doc.text(box.role, bx + 3, currentY + 4.2);

      doc.setDrawColor(190, 182, 170);
      doc.line(bx + 3, currentY + 12.5, bx + sigW - 3, currentY + 12.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(40, 36, 34);
      doc.text(`Name / Sign: ${box.person}`, bx + 3, currentY + 16.5);
    });
  }

  // Page Footer across all pages
  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  const generatedStamp = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(230, 224, 214);
    doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(120, 113, 108);
    doc.text(
      `Grow Naturals & Landscaping  |  Daily Supervisor Attendance & Wages Report (${docRef})`,
      marginX,
      pageHeight - 6.5
    );
    doc.text(`Generated ${generatedStamp}  |  Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 6.5, {
      align: 'right',
    });
  }

  const siteSlug =
    projectFilter === 'ALL'
      ? 'All_Sites'
      : projectFilter.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const filename = `Supervisor_Daily_Labour_Report_${reportDate}_${siteSlug}.pdf`;
  doc.save(filename);
};

export interface DailyAttendanceCsvRow {
  attendanceDate: string;
  employeeName: string;
  workerCategory: string;
  projectName: string;
  attendanceStatus: 'Present' | 'Half-Day' | 'Absent';
  shiftType: string;
  payFactorPct: number;
  defaultDailyRate: number;
  appliedDailyRate: number;
  isOverridden: boolean;
  overtimeHours: number;
  overtimePay: number;
  calculatedWage: number;
  advanceAmount: number;
  paidAmount: number;
  totalDisbursed: number;
  netDue: number;
  paymentStatus: string;
  paymentMethod: string;
  notes?: string;
}

const escapeCsvField = (value: string | number | boolean | undefined): string => {
  if (value === undefined || value === null) return '';
  let str = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportDailyAttendanceCsv = (
  reportDate: string,
  rows: DailyAttendanceCsvRow[]
) => {
  const headers = [
    'Date',
    'Worker Name',
    'Category',
    'Project / Site',
    'Attendance Status',
    'Shift Type',
    'Pay Factor (%)',
    'Default Daily Rate (INR)',
    'Applied Daily Rate (INR)',
    'Rate Overridden',
    'Overtime Hours',
    'Overtime Pay (INR)',
    'Calculated Daily Wage (INR)',
    'Advance Paid (INR)',
    'Direct Paid (INR)',
    'Total Disbursed (INR)',
    'Net Balance Due (INR)',
    'Payment Status',
    'Payment Method',
    'Notes',
  ];

  const dataLines = rows.map((r) =>
    [
      r.attendanceDate,
      r.employeeName,
      r.workerCategory,
      r.projectName,
      r.attendanceStatus,
      r.shiftType,
      `${r.payFactorPct}%`,
      r.defaultDailyRate,
      r.appliedDailyRate,
      r.isOverridden ? 'Yes' : 'No',
      r.overtimeHours,
      r.overtimePay,
      r.calculatedWage,
      r.advanceAmount,
      r.paidAmount,
      r.totalDisbursed,
      r.netDue,
      r.paymentStatus,
      r.paymentMethod,
      r.notes || '',
    ]
      .map(escapeCsvField)
      .join(',')
  );

  const totals = rows.reduce(
    (acc, r) => ({
      overtimeHours: Number((acc.overtimeHours + r.overtimeHours).toFixed(2)),
      overtimePay: acc.overtimePay + r.overtimePay,
      calculatedWage: acc.calculatedWage + r.calculatedWage,
      advanceAmount: acc.advanceAmount + r.advanceAmount,
      paidAmount: acc.paidAmount + r.paidAmount,
      totalDisbursed: acc.totalDisbursed + r.totalDisbursed,
      netDue: acc.netDue + r.netDue,
    }),
    {
      overtimeHours: 0,
      overtimePay: 0,
      calculatedWage: 0,
      advanceAmount: 0,
      paidAmount: 0,
      totalDisbursed: 0,
      netDue: 0,
    }
  );

  const summaryLine = [
    reportDate,
    `TOTAL (${rows.length} workers)`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    totals.overtimeHours,
    totals.overtimePay,
    totals.calculatedWage,
    totals.advanceAmount,
    totals.paidAmount,
    totals.totalDisbursed,
    totals.netDue,
    '',
    '',
    '',
  ]
    .map(escapeCsvField)
    .join(',');

  const csvContent = '\uFEFF' + [headers.map(escapeCsvField).join(','), ...dataLines, summaryLine].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Labour_Daily_Attendance_Wages_${reportDate}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

