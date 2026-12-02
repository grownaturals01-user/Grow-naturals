import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CustomerRequirement } from '../types/requirements';
import { formatRupee, formatDateDisplay } from './formatters';

export function exportRequirementPdf(req: CustomerRequirement): void {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('GROW NATURALS', 14, 20);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text('Customer Requirement Quotation / Order Summary', 14, 26);

  // Meta Info
  doc.setTextColor(30);
  doc.setFontSize(10);
  doc.text(`Request ID: ${req.id}`, 140, 20);
  doc.text(`Required By: ${req.requiredBy ? formatDateDisplay(req.requiredBy) : '—'}`, 140, 26);
  doc.text(`Priority: ${req.priority}`, 140, 32);

  // Customer Details
  doc.setDrawColor(230);
  doc.line(14, 38, 196, 38);

  doc.setFont('helvetica', 'bold');
  doc.text('Customer Details', 14, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${req.customerName}`, 14, 52);
  doc.text(`Phone: ${req.mobileNumber || '—'}`, 14, 58);

  if (req.paymentType && req.paymentType !== 'Unpaid') {
    doc.text(
      `Payment: ${req.paymentType} (${req.paymentMode || '—'}) - ${formatRupee(req.paidAmount || 0)}`,
      110,
      52
    );
  }

  // Items Table
  const tableRows = req.items.map((item, idx) => [
    String(idx + 1),
    item.productName,
    [item.size, item.color, item.variety].filter(Boolean).join(' · ') || '—',
    String(item.quantity),
    `${formatRupee(item.minBudget)} - ${formatRupee(item.maxBudget)}`,
    item.status,
  ]);

  autoTable(doc, {
    startY: 66,
    head: [['#', 'Product', 'Specifications', 'Qty', 'Budget Range', 'Status']],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [30, 30, 36], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 110;

  if (req.notes) {
    doc.setFont('helvetica', 'bold');
    doc.text('Notes:', 14, finalY + 12);
    doc.setFont('helvetica', 'normal');
    doc.text(req.notes, 14, finalY + 18, { maxWidth: 180 });
  }

  doc.save(`${req.id}-${req.customerName.replace(/\s+/g, '_')}.pdf`);
}
