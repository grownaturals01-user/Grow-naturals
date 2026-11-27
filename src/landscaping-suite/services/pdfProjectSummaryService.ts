import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LandscapingProject } from '../types/landscaping';
import { calculateProjectFinancials } from '../utils/calculations';
import { loadBrandLogoDataUrl } from '../utils/brandLogo';

export interface ProjectSummaryPdfOptions {
  companyName?: string;
  tagline?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  taxRegistrationNumber?: string;
  includeDailyLogs?: boolean;
  includeMilestones?: boolean;
}

export const DEFAULT_SUMMARY_OPTIONS: ProjectSummaryPdfOptions = {
  companyName: 'TerraFlow Landscaping & Contracting OS',
  tagline: 'Landscape Architecture · Civil Hardscape · Living Turf & Flora Operations',
  companyAddress: 'Central Nursery & Design Hub, 14/B Green Meadows Highway, Bengaluru 560035',
  companyPhone: '+91 94441 55210 / +91 98401 23456',
  companyEmail: 'contracts@terraflow.in',
  taxRegistrationNumber: 'GSTIN: 29AAAAA0000A1Z5 · PAN: AABCT1234F',
  includeDailyLogs: true,
  includeMilestones: true,
};

export class PdfProjectSummaryService {
  /**
   * Helper to draw the Grow Naturals logo (or fallback vector emblem) in jsPDF.
   * Returns the horizontal width occupied so header text aligns cleanly.
   */
  private static drawBrandEmblem(
    doc: jsPDF,
    x: number,
    y: number,
    size: number = 15,
    logoDataUrl?: string | null
  ): number {
    if (logoDataUrl) {
      try {
        const badgeW = 44;
        const badgeH = 14;
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x, y + 0.5, badgeW, badgeH, 2.2, 2.2, 'F');
        doc.addImage(logoDataUrl, 'JPEG', x + 1.5, y + 2.2, 41, 10.3);
        return badgeW;
      } catch {
        // Fallback to vector emblem below
      }
    }

    doc.setFillColor(15, 61, 35); // #0f3d23
    doc.roundedRect(x, y, size, size, 2.5, 2.5, 'F');

    doc.setDrawColor(245, 158, 11); // Amber 500
    doc.setLineWidth(0.3);
    doc.roundedRect(x + 0.6, y + 0.6, size - 1.2, size - 1.2, 2, 2, 'D');

    const cx = x + size / 2;
    const cy = y + size / 2 + 1;

    // Stem
    doc.setDrawColor(167, 227, 191); // #A7E3BF
    doc.setLineWidth(0.6);
    doc.line(cx, cy + 3.5, cx, cy - 2.5);

    // Leaves
    doc.setFillColor(167, 227, 191); // #A7E3BF
    doc.triangle(cx, cy - 3.5, cx - 3, cy - 0.5, cx, cy, 'F');
    doc.triangle(cx, cy - 1.5, cx + 3, cy + 1, cx, cy + 1.5, 'F');
    return size;
  }

  /**
   * Generates and downloads a comprehensive Project Status & Financial Summary PDF
   */
  public static async downloadProjectSummaryPdf(
    project: LandscapingProject,
    currency: string = '₹',
    options: ProjectSummaryPdfOptions = DEFAULT_SUMMARY_OPTIONS
  ): Promise<void> {
    const logoDataUrl = await loadBrandLogoDataUrl();
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2;
    const emeraldDark = [20, 61, 43]; // #143D2B
    const amberGold = [217, 119, 6];  // #d97706
    const stoneBg = [250, 248, 244];  // #FAF8F4

    const fin = calculateProjectFinancials(project);
    const client = project.step1Enquiry;
    const site = project.step2SiteVisit;
    const quote = project.step3Quotation;
    const plan = project.step4Planning;
    const extra = project.step6ExtraWork;
    const settlement = project.step7Settlement;

    const fmt = (num: number) => {
      return `${currency} ${Number(num || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`;
    };

    // =========================================================================
    // 1. TOP CORPORATE HEADER BANNER
    // =========================================================================
    const bannerHeight = 28;
    doc.setFillColor(emeraldDark[0], emeraldDark[1], emeraldDark[2]);
    doc.rect(0, 0, pageWidth, bannerHeight, 'F');

    // Accent line
    doc.setFillColor(amberGold[0], amberGold[1], amberGold[2]);
    doc.rect(0, bannerHeight, pageWidth, 1.2, 'F');

    // Logo & Brand
    const emblemW = this.drawBrandEmblem(doc, margin, 6.5, 15, logoDataUrl);
    const headerTextX = margin + emblemW + 4;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(options.companyName || DEFAULT_SUMMARY_OPTIONS.companyName!, headerTextX, 12, { maxWidth: 80 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(220, 235, 225);
    doc.text(options.tagline || DEFAULT_SUMMARY_OPTIONS.tagline!, headerTextX, 17, { maxWidth: 80 });
    doc.text(`${options.companyAddress} · ${options.companyPhone}`, headerTextX, 21.5, { maxWidth: 80 });

    // Document Type Pill right aligned
    doc.setFillColor(254, 223, 169);
    doc.roundedRect(pageWidth - margin - 52, 8, 52, 13, 2, 2, 'F');
    doc.setTextColor(62, 35, 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('PROJECT STATUS & AUDIT', pageWidth - margin - 26, 13, { align: 'center' });
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Doc Ref: ${project.code}`, pageWidth - margin - 26, 18, { align: 'center' });

    let currentY = bannerHeight + 6;

    // =========================================================================
    // 2. PROJECT IDENTIFICATION & CURRENT STAGE
    // =========================================================================
    const stageNames: Record<string, string> = {
      enquiry: 'Step 1: Customer Enquiry',
      site_visit: 'Step 2: Site Survey & Soil Assessment',
      quotation: 'Step 3: Commercial Quotation (BOQ)',
      advance_planning: 'Step 4: Advance Mobilization & Crew',
      daily_operations: 'Step 5: Daily Site Operations (WIP)',
      extra_work: 'Step 6: Extra Work & Part Payments',
      settlement: 'Step 7: Project Handover & Settlement',
    };

    const stageLabel = stageNames[project.currentStage] || project.currentStage;
    const statusText = project.currentStage === 'settlement' && settlement?.isCompleted
      ? 'COMPLETED & SETTLED'
      : project.isConvertedToProject
      ? 'ACTIVE CONTRACTED JOB'
      : 'OPEN ENQUIRY / PIPELINE';

    doc.setFillColor(stoneBg[0], stoneBg[1], stoneBg[2]);
    doc.setDrawColor(228, 218, 206);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, currentY, contentWidth, 23, 2, 2, 'FD');

    // Title & status
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(28, 37, 48);
    doc.text(project.title, margin + 4, currentY + 6);

    // Status Pill
    doc.setFillColor(project.currentStage === 'settlement' ? 244 : 220, project.currentStage === 'settlement' ? 244 : 242, project.currentStage === 'settlement' ? 244 : 220);
    doc.roundedRect(pageWidth - margin - 45, currentY + 2.5, 41, 6, 1.5, 1.5, 'F');
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(project.currentStage === 'settlement' ? 40 : 15, 60, 40);
    doc.text(statusText, pageWidth - margin - 24.5, currentY + 6.7, { align: 'center' });

    // Details Grid in Box
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(80, 70, 60);

    const col1 = margin + 4;
    const col2 = margin + 55;
    const col3 = margin + 115;

    doc.text(`Client: ${client?.clientName || 'N/A'} (${client?.phone || 'No phone'})`, col1, currentY + 12);
    doc.text(`Site: ${client?.siteAddress || client?.city || 'Bangalore'}`, col1, currentY + 17.5);

    doc.text(`Current Stage: ${stageLabel}`, col2, currentY + 12);
    doc.text(`Lead Supervisor: ${plan?.supervisorName || 'Unassigned'}`, col2, currentY + 17.5);

    const convertedStr = project.convertedDate || project.createdAt?.split('T')[0] || 'N/A';
    doc.text(`Converted Date: ${convertedStr}`, col3, currentY + 12);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, col3, currentY + 17.5);

    currentY += 28;

    // =========================================================================
    // 3. EXECUTIVE FINANCIAL SUMMARY MATRIX (KPI BOXES)
    // =========================================================================
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 61, 35);
    doc.text('EXECUTIVE FINANCIAL SUMMARY', margin, currentY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(120, 110, 100);
    doc.text(`Currency: ${currency} · Real-time reconciled ledger figures`, margin + 65, currentY);

    currentY += 3;

    // 4 KPI Summary Cards
    const kpiWidth = (contentWidth - 6) / 4;
    const kpiHeight = 15;

    const kpis = [
      {
        title: 'Total Contract Value',
        val: fmt(fin.totalContractValue),
        sub: `${quote?.items?.length || 0} BOQ items + extras`,
        bg: [254, 246, 232],
        border: [242, 213, 155],
        text: [62, 35, 4],
      },
      {
        title: 'Payments Collected',
        val: fmt(fin.totalCollected),
        sub: `${fin.collectionProgressPercent}% collected`,
        bg: [237, 246, 251],
        border: [158, 206, 234],
        text: [10, 53, 80],
      },
      {
        title: 'Total Site Expenses',
        val: fmt(fin.totalExpenses),
        sub: `Burn: ${Math.round((fin.totalExpenses / (fin.totalContractValue || 1)) * 100)}% of contract`,
        bg: [253, 240, 244],
        border: [241, 167, 191],
        text: [82, 12, 32],
      },
      {
        title: 'Realized Net Margin',
        val: fmt(fin.realizedProfit),
        sub: `${Math.round(fin.realizedMarginPercent)}% realized margin`,
        bg: [238, 249, 241],
        border: [158, 221, 176],
        text: [10, 62, 30],
      },
    ];

    kpis.forEach((kpi, idx) => {
      const kx = margin + idx * (kpiWidth + 2);
      doc.setFillColor(kpi.bg[0], kpi.bg[1], kpi.bg[2]);
      doc.setDrawColor(kpi.border[0], kpi.border[1], kpi.border[2]);
      doc.setLineWidth(0.3);
      doc.roundedRect(kx, currentY, kpiWidth, kpiHeight, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(80, 80, 80);
      doc.text(kpi.title, kx + 2.5, currentY + 4.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(kpi.text[0], kpi.text[1], kpi.text[2]);
      doc.text(kpi.val, kx + 2.5, currentY + 9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.8);
      doc.setTextColor(110, 110, 110);
      doc.text(kpi.sub, kx + 2.5, currentY + 13);
    });

    currentY += kpiHeight + 5;

    // =========================================================================
    // 4. IN-DEPTH CASHFLOW & EXPENSE AUDIT TABLE
    // =========================================================================
    const finTableBody = [
      [
        'Base Contract Quotation (BOQ)',
        fmt(fin.baseQuotationTotal),
        'Daily Labour Wages Paid',
        fmt(fin.expenseBreakdown?.totalLabourCost || 0),
      ],
      [
        'Approved Extra Works / Variations',
        fmt(fin.approvedExtraWorkTotal),
        'Supervisor Salary Share',
        fmt(fin.expenseBreakdown?.supervisorSalaryTotal || 0),
      ],
      [
        'Advance Mobilization Received (50%)',
        fmt(fin.advanceReceived),
        'Site Materials Delivered',
        fmt(fin.expenseBreakdown?.materialsUsedTotal || 0),
      ],
      [
        'Mid-Progress Part Payments Received',
        fmt(fin.partPaymentsTotal),
        'Incidental Micro-Expenses (Tea/Fuel/Tempo)',
        fmt(fin.expenseBreakdown?.totalDailySiteExpenses || 0),
      ],
      [
        'Final Handover Settlement Received',
        fmt(fin.settlementPaymentReceived),
        'Total Field Costs Incurred',
        fmt(fin.totalExpenses),
      ],
      [
        'TOTAL CASH INFLOW (Collected)',
        fmt(fin.totalCollected),
        'OUTSTANDING RECEIVABLE DUE',
        fmt(fin.outstandingReceivable),
      ],
    ];

    autoTable(doc, {
      startY: currentY,
      theme: 'grid',
      head: [['Client Inflows & Collections', 'Amount', 'Site Outflows & Expenses', 'Amount']],
      body: finTableBody,
      headStyles: {
        fillColor: [15, 61, 35],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
        halign: 'left',
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
        textColor: [40, 40, 40],
        lineColor: [220, 215, 205],
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { cellWidth: 55 },
        1: { cellWidth: 35, fontStyle: 'bold', halign: 'right' },
        2: { cellWidth: 58 },
        3: { cellWidth: 34, fontStyle: 'bold', halign: 'right' },
      },
      margin: { left: margin, right: margin },
      didParseCell: (data) => {
        if (data.row.index === 5) {
          data.cell.styles.fontStyle = 'bold';
          if (data.column.index === 1) {
            data.cell.styles.textColor = [15, 90, 40];
            data.cell.styles.fillColor = [235, 248, 240];
          }
          if (data.column.index === 3) {
            data.cell.styles.textColor = [160, 20, 40];
            data.cell.styles.fillColor = [254, 242, 244];
          }
        }
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 6;

    // =========================================================================
    // 5. 7-STAGE WORKFLOW LIFECYCLE PROGRESS AUDIT
    // =========================================================================
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 61, 35);
    doc.text('7-STEP OPERATIONAL WORKFLOW AUDIT', margin, currentY);

    currentY += 3;

    const measurements = site?.measurements;
    const stagesData = [
      [
        'Step 1',
        'Customer Enquiry & Requirements',
        project.completedStages.includes('enquiry') ? 'Completed' : 'Active',
        `Client: ${client?.clientName || 'N/A'} · Site: ${client?.siteAddress || client?.city || 'Bangalore'} · City: ${client?.city || 'Bangalore'}`,
      ],
      [
        'Step 2',
        'Site Survey & Agronomy Inspection',
        project.completedStages.includes('site_visit') ? 'Completed' : project.currentStage === 'site_visit' ? 'In Progress' : 'Pending',
        `Plot: ${measurements?.totalPlotAreaSqFt || 0} sq ft · Lawn: ${measurements?.lawnAreaSqFt || 0} sq ft · Soil: ${measurements?.soilType || 'Loam'} · Sun: ${measurements?.sunlightExposure || 'Direct'}`,
      ],
      [
        'Step 3',
        'BOQ Commercial Quotation',
        project.completedStages.includes('quotation') ? 'Approved' : project.currentStage === 'quotation' ? 'Under Review' : 'Pending',
        `${quote?.items?.length || 0} line items · Subtotal: ${fmt(fin.baseQuotationTotal)} · Discount: ${fmt(quote?.discountAmount || 0)} · Tax: ${quote?.taxPercent || 0}%`,
      ],
      [
        'Step 4',
        'Advance Mobilization & Supervisor',
        project.completedStages.includes('advance_planning') ? 'Completed' : project.currentStage === 'advance_planning' ? 'In Progress' : 'Pending',
        `Advance: ${fmt(plan?.advanceReceivedAmount || 0)} (${plan?.advanceRequiredPercent || 50}%) · Date: ${plan?.advancePaymentDate || 'N/A'} · Lead: ${plan?.supervisorName || 'Unassigned'}`,
      ],
      [
        'Step 5',
        'Daily Site Operations & Field Labor',
        project.completedStages.includes('daily_operations') ? 'Completed' : project.currentStage === 'daily_operations' ? 'Work In Progress' : 'Pending',
        `${project.step5DailyOperations?.length || 0} site logs recorded · Wages: ${fmt(fin.expenseBreakdown?.totalLabourCost || 0)} · Materials: ${fmt(fin.expenseBreakdown?.materialsUsedTotal || 0)}`,
      ],
      [
        'Step 6',
        'Variation Orders & Extra Work',
        (extra?.extraWorks?.length || 0) > 0 ? 'Variations Logged' : 'No Variations',
        `${extra?.extraWorks?.length || 0} extra works (${fmt(fin.approvedExtraWorkTotal)}) · Part payments: ${fmt(fin.partPaymentsTotal)}`,
      ],
      [
        'Step 7',
        'Handover & Final Settlement',
        settlement?.isCompleted ? 'Settled & Handed Over' : 'Pending Final Handover',
        settlement?.isCompleted
          ? `Cert #${settlement.completionCertificateNumber} · Sign-off: ${settlement.handoverSignedBy || 'Completed'} · Warranty: ${settlement.warrantyPeriodMonths || 3} Months`
          : `Balance due: ${fmt(fin.outstandingReceivable)}`,
      ],
    ];

    autoTable(doc, {
      startY: currentY,
      theme: 'striped',
      head: [['Step', 'Workflow Stage', 'Status', 'Technical & Operational Summary']],
      body: stagesData,
      headStyles: {
        fillColor: [30, 45, 60],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7,
      },
      styles: {
        fontSize: 6.5,
        cellPadding: 1.8,
        lineColor: [230, 225, 218],
        lineWidth: 0.15,
      },
      columnStyles: {
        0: { cellWidth: 16, fontStyle: 'bold', halign: 'center' },
        1: { cellWidth: 48, fontStyle: 'bold' },
        2: { cellWidth: 26, fontStyle: 'bold' },
        3: { cellWidth: 92 },
      },
      margin: { left: margin, right: margin },
      didParseCell: (data) => {
        if (data.column.index === 2) {
          const val = String(data.cell.raw || '');
          if (val.includes('Completed') || val.includes('Approved') || val.includes('Settled')) {
            data.cell.styles.textColor = [15, 90, 40];
          } else if (val.includes('In Progress') || val.includes('Active') || val.includes('Work In Progress')) {
            data.cell.styles.textColor = [180, 80, 0];
          }
        }
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 6;

    // =========================================================================
    // 6. PAGE BREAK OR MILESTONES & RECENT SITE LOGS
    // =========================================================================
    if (currentY > pageHeight - 50) {
      doc.addPage();
      currentY = 16;
    }

    // Milestones Table (if available)
    const milestones = (project as any).milestones || plan?.milestones || [];
    if (milestones.length > 0 && options.includeMilestones) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 61, 35);
      doc.text('PROJECT MILESTONES & SCHEDULE TRACKING', margin, currentY);
      currentY += 2.5;

      const milestoneRows = milestones.map((m: any) => [
        m.title,
        m.phase || 'Execution',
        m.startDate || 'N/A',
        m.targetEndDate || 'N/A',
        m.estimatedCompletionDate || m.targetEndDate || 'N/A',
        `${m.progressPercent || 0}%`,
        m.status || 'Pending',
      ]);

      autoTable(doc, {
        startY: currentY,
        theme: 'grid',
        head: [['Milestone', 'Phase', 'Start', 'Deadline', 'Est. Handover', 'Progress', 'Status']],
        body: milestoneRows,
        headStyles: {
          fillColor: [15, 61, 35],
          textColor: [255, 255, 255],
          fontSize: 6.8,
        },
        styles: {
          fontSize: 6.2,
          cellPadding: 1.5,
        },
        margin: { left: margin, right: margin },
      });

      currentY = (doc as any).lastAutoTable.finalY + 5;
    }

    // Recent Daily Site Logs Table (Last 5)
    const dailyLogs = project.step5DailyOperations || [];
    if (dailyLogs.length > 0 && options.includeDailyLogs) {
      if (currentY > pageHeight - 45) {
        doc.addPage();
        currentY = 16;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 61, 35);
      doc.text(`RECENT SITE ACTIVITY LOGS (Showing ${Math.min(dailyLogs.length, 5)} of ${dailyLogs.length} logs)`, margin, currentY);
      currentY += 2.5;

      const recentLogs = [...dailyLogs].reverse().slice(0, 5);
      const logRows = recentLogs.map(log => {
        const workers = log.workers || { skilledWorkersCount: 0, skilledDailyWageRate: 0, unskilledWorkersCount: 0, unskilledDailyWageRate: 0, contractLabourAmount: 0 };
        const laborCost = (workers.skilledWorkersCount * workers.skilledDailyWageRate) + (workers.unskilledWorkersCount * workers.unskilledDailyWageRate) + (workers.contractLabourAmount || 0);
        const microCost = (log.expenses || []).reduce((acc: number, e: any) => acc + (Number(e.amount) || 0), 0);
        const matCost = (log.materialsUsed || []).reduce((acc: number, m: any) => acc + (Number(m.approxValue) || 0), 0);
        const totalDayCost = laborCost + microCost + matCost + (Number(log.supervisorSalaryAllocation) || 0);

        return [
          log.date,
          log.workSummary || 'Site works and planting',
          `${workers.skilledWorkersCount} skilled, ${workers.unskilledWorkersCount} helper`,
          fmt(laborCost),
          fmt(microCost + matCost),
          fmt(totalDayCost),
        ];
      });

      autoTable(doc, {
        startY: currentY,
        theme: 'striped',
        head: [['Date', 'Work Performed Summary', 'Crew', 'Labour Wage', 'Site Expenses', 'Total Day Cost']],
        body: logRows,
        headStyles: {
          fillColor: [30, 45, 60],
          textColor: [255, 255, 255],
          fontSize: 6.8,
        },
        styles: {
          fontSize: 6.2,
          cellPadding: 1.5,
        },
        columnStyles: {
          0: { cellWidth: 20 },
          1: { cellWidth: 70 },
          2: { cellWidth: 32 },
          3: { cellWidth: 20, halign: 'right' },
          4: { cellWidth: 20, halign: 'right' },
          5: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
        },
        margin: { left: margin, right: margin },
      });

      currentY = (doc as any).lastAutoTable.finalY + 6;
    }

    // =========================================================================
    // 7. OFFICIAL VERIFICATION & SIGNATURE SEAL (PRINT-ONLY SIGNATURE SECTION)
    // =========================================================================
    if (currentY > pageHeight - 35) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFillColor(stoneBg[0], stoneBg[1], stoneBg[2]);
    doc.setDrawColor(215, 205, 195);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, currentY, contentWidth, 24, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 61, 35);
    doc.text('CERTIFICATE OF OPERATIONAL & FINANCIAL AUDIT', margin + 4, currentY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(90, 80, 70);
    doc.text(
      'This document represents the authoritative project progress and ledger reconciliation issued by TerraFlow Landscaping OS. All contract variations, labor disbursements, and payment receipts are audited in real time.',
      margin + 4,
      currentY + 8.5,
      { maxWidth: contentWidth - 8 }
    );

    // Signature lines
    const sigCol1 = margin + 10;
    const sigCol2 = margin + 70;
    const sigCol3 = margin + 130;
    const sigLineY = currentY + 19;

    doc.setDrawColor(160, 150, 140);
    doc.setLineWidth(0.2);
    doc.line(sigCol1, sigLineY, sigCol1 + 45, sigLineY);
    doc.line(sigCol2, sigLineY, sigCol2 + 45, sigLineY);
    doc.line(sigCol3, sigLineY, sigCol3 + 45, sigLineY);

    doc.setFontSize(6);
    doc.text('Prepared by Site Supervisor', sigCol1, sigLineY + 3.2);
    doc.text('Managing Landscape Architect', sigCol2, sigLineY + 3.2);
    doc.text('Client Representative / Owner', sigCol3, sigLineY + 3.2);

    // Footer page numbers on all pages
    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `TerraFlow Landscaping OS · ${project.code} · Confidential Financial Audit Report · Page ${i} of ${pageCount}`,
        pageWidth / 2,
        pageHeight - 5,
        { align: 'center' }
      );
    }

    // Save PDF
    const filename = `${project.code.replace(/[^a-zA-Z0-9_-]/g, '_')}_Status_Financial_Summary.pdf`;
    doc.save(filename);
  }

  /**
   * Generates a Portfolio-Level Summary PDF across multiple or all projects
   */
  public static async downloadPortfolioSummaryPdf(
    projects: LandscapingProject[],
    currency: string = '₹',
    options: ProjectSummaryPdfOptions = DEFAULT_SUMMARY_OPTIONS
  ): Promise<void> {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 12;
    const contentWidth = pageWidth - margin * 2;
    const emeraldDark = [15, 61, 35];

    const fmt = (num: number) => {
      return `${currency} ${Number(num || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`;
    };

    // Header Banner
    doc.setFillColor(emeraldDark[0], emeraldDark[1], emeraldDark[2]);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setFillColor(217, 119, 6);
    doc.rect(0, 24, pageWidth, 1.2, 'F');

    const logoDataUrl = await loadBrandLogoDataUrl();
    const emblemW = this.drawBrandEmblem(doc, margin, 4.5, 15, logoDataUrl);
    const portfolioTextX = margin + emblemW + 4;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(options.companyName || DEFAULT_SUMMARY_OPTIONS.companyName!, portfolioTextX, 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(220, 235, 225);
    doc.text('Portfolio Executive Project Status & Financial Summary Matrix', portfolioTextX, 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(254, 223, 169);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, pageWidth - margin - 35, 12);
    doc.text(`Total Projects: ${projects.length}`, pageWidth - margin - 35, 18);

    let totalContract = 0;
    let totalCollected = 0;
    let totalExpenses = 0;
    let totalReceivables = 0;

    const rows = projects.map(p => {
      const f = calculateProjectFinancials(p);
      totalContract += f.totalContractValue;
      totalCollected += f.totalCollected;
      totalExpenses += f.totalExpenses;
      totalReceivables += f.outstandingReceivable;

      return [
        p.code,
        p.title,
        p.step1Enquiry?.clientName || 'N/A',
        p.step1Enquiry?.city || 'Bangalore',
        p.currentStage.replace('_', ' ').toUpperCase(),
        fmt(f.totalContractValue),
        fmt(f.totalCollected),
        fmt(f.totalExpenses),
        fmt(f.realizedProfit),
        `${Math.round(f.realizedMarginPercent)}%`,
        fmt(f.outstandingReceivable),
      ];
    });

    autoTable(doc, {
      startY: 30,
      theme: 'grid',
      head: [
        [
          'Code',
          'Project Title',
          'Client',
          'Location',
          'Stage',
          'Contract Value',
          'Collected',
          'Site Costs',
          'Profit',
          'Margin',
          'Receivables Due',
        ],
      ],
      body: rows,
      foot: [
        [
          'TOTALS',
          `Portfolio (${projects.length} jobs)`,
          '-',
          '-',
          '-',
          fmt(totalContract),
          fmt(totalCollected),
          fmt(totalExpenses),
          fmt(totalCollected - totalExpenses),
          `${totalContract > 0 ? Math.round(((totalContract - totalExpenses) / totalContract) * 100) : 0}%`,
          fmt(totalReceivables),
        ],
      ],
      headStyles: {
        fillColor: [15, 61, 35],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: [240, 235, 225],
        textColor: [20, 20, 20],
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 6.8,
        cellPadding: 2,
      },
      columnStyles: {
        5: { halign: 'right' },
        6: { halign: 'right' },
        7: { halign: 'right' },
        8: { halign: 'right', fontStyle: 'bold' },
        9: { halign: 'center' },
        10: { halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: margin, right: margin },
    });

    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(6.5);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `TerraFlow Landscaping OS · Portfolio Financial Audit · Page ${i} of ${pageCount}`,
        pageWidth / 2,
        pageHeight - 6,
        { align: 'center' }
      );
    }

    doc.save(`TerraFlow_Portfolio_Financial_Summary_${new Date().toISOString().split('T')[0]}.pdf`);
  }
}
