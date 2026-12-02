import jsPDF from 'jspdf';
import autoTable, { RowInput } from 'jspdf-autotable';
import { Brochure } from '../types/brochures';
import { GalleryCategory, GalleryProduct, GalleryProductImage } from '../types/gallery';
import { PurchaseInvoice, PurchaseInvoiceLineItem } from '../types/inventory';
import { roundCurrency } from '../data/initialProductOperations';
import { formatDateDisplay } from './formatters';

export interface PurchaseInvoicePdfOptions {
  invoice: PurchaseInvoice;
  categories: GalleryCategory[];
  products: GalleryProduct[];
  brochures?: Brochure[];
  priceViewOption?: 'both' | 'retail' | 'wholesale';
  gstViewMode?: 'incl' | 'excl';
  includeCostColumns?: boolean;
  includeProductImages?: boolean;
}

function formatPdfRupee(amount: number, showDecimals: boolean = false): string {
  const num = Number(amount) || 0;
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: showDecimals ? 2 : 0,
    minimumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);
  return `${isNeg ? '- ' : ''}Rs. ${formatted}`;
}

function getSellingGstValues(
  rate: number,
  gstPercent: number,
  sellingTaxInclusive: boolean,
  mode: 'incl' | 'excl'
): {
  primary: number;
  secondary: number;
  primaryLabel: string;
  secondaryLabel: string;
} {
  const r = Number(rate) || 0;
  const g = Math.max(0, Number(gstPercent) || 0);
  const excl = sellingTaxInclusive
    ? roundCurrency(r / (1 + g / 100))
    : roundCurrency(r);
  const incl = sellingTaxInclusive
    ? roundCurrency(r)
    : roundCurrency(r * (1 + g / 100));

  if (mode === 'incl') {
    return {
      primary: incl,
      secondary: excl,
      primaryLabel: 'Incl. GST',
      secondaryLabel: 'Excl. GST',
    };
  }
  return {
    primary: excl,
    secondary: incl,
    primaryLabel: 'Excl. GST',
    secondaryLabel: 'Incl. GST',
  };
}

function loadImageAsDataUrl(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    if (url.startsWith('data:image/')) {
      // Re-encode via canvas to ensure JPEG compatibility (handles png/webp/transparent pixels cleanly)
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const maxDim = 420;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(url);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          resolve(url);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getCategoryLabel(
  item: PurchaseInvoiceLineItem,
  categories: GalleryCategory[]
): string {
  const cat = categories.find((c) => c.id === item.categoryId);
  const sub = cat?.subcategories.find((s) => s.id === item.subcategoryId);
  return [cat?.name, sub?.name].filter(Boolean).join(' / ') || 'General';
}

function resolveLineThumb(
  item: PurchaseInvoiceLineItem,
  products: GalleryProduct[]
): GalleryProductImage | undefined {
  if (item.images && item.images.length > 0) {
    return item.images.find((im) => im.isCover) || item.images[0];
  }
  if (item.matchedProductId) {
    const linked = products.find((p) => p.id === item.matchedProductId);
    if (linked && linked.images.length > 0) {
      return linked.images.find((im) => im.isCover) || linked.images[0];
    }
  }
  return undefined;
}

export async function exportPurchaseInvoicePdf(
  options: PurchaseInvoicePdfOptions
): Promise<string> {
  const {
    invoice,
    categories,
    products,
    brochures = [],
    priceViewOption = 'both',
    gstViewMode = 'incl',
    includeCostColumns = true,
    includeProductImages = true,
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const includedItems = invoice.items.filter((it) => it.include);
  const activeItems = includedItems.length > 0 ? includedItems : invoice.items;
  const totalQty = activeItems.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);

  let totalRetailValue = 0;
  let totalRetailExclGst = 0;
  let totalRetailInclGst = 0;
  let totalWholesaleValue = 0;
  let totalWholesaleExclGst = 0;
  let totalWholesaleInclGst = 0;
  let recoverableGst = 0;
  let nonClaimableGst = 0;

  activeItems.forEach((it) => {
    const qty = Number(it.quantity) || 0;
    const rGst = getSellingGstValues(
      it.retailPrice,
      it.gstPercent,
      it.sellingTaxInclusive,
      gstViewMode
    );
    const wGst = getSellingGstValues(
      it.wholesalePrice,
      it.gstPercent,
      it.sellingTaxInclusive,
      gstViewMode
    );
    totalRetailValue += rGst.primary * qty;
    totalRetailExclGst +=
      (gstViewMode === 'excl' ? rGst.primary : rGst.secondary) * qty;
    totalRetailInclGst +=
      (gstViewMode === 'incl' ? rGst.primary : rGst.secondary) * qty;

    totalWholesaleValue += wGst.primary * qty;
    totalWholesaleExclGst +=
      (gstViewMode === 'excl' ? wGst.primary : wGst.secondary) * qty;
    totalWholesaleInclGst +=
      (gstViewMode === 'incl' ? wGst.primary : wGst.secondary) * qty;

    if (it.isGstRecoverable) {
      recoverableGst += Number(it.gstLineAmount) || 0;
    } else {
      nonClaimableGst += Number(it.gstLineAmount) || 0;
    }
  });

  // 1. Dark Charcoal Executive Header Banner
  doc.setFillColor(30, 30, 36);
  doc.rect(0, 0, pageWidth, 31, 'F');

  // Brand + Document Type
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(250, 228, 190); // #fae4be warm gold
  doc.text('GROW NATURALS', marginX, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(228, 224, 216);
  const subtitle = includeCostColumns
    ? 'PURCHASE INVOICE & LANDED COST STATEMENT'
    : 'PRODUCT CATALOG & PRICING INVOICE SHEET';
  doc.text(subtitle, marginX, 18);

  const priceLabel =
    priceViewOption === 'both'
      ? 'Wholesale & Retail'
      : priceViewOption === 'retail'
      ? 'Retail Price'
      : 'Wholesale Price';
  const gstLabel = gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST';
  doc.setFontSize(7.8);
  doc.setTextColor(187, 247, 208); // soft mint
  doc.text(`View Mode: ${priceLabel}  |  GST Display: ${gstLabel}`, marginX, 24.5);

  // Invoice Number & Status on Right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(invoice.invoiceNumber || 'PURCHASE INVOICE', pageWidth - marginX, 12, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(228, 224, 216);
  doc.text(
    `Invoice Date: ${formatDateDisplay(invoice.invoiceDate, true)}`,
    pageWidth - marginX,
    18,
    { align: 'right' }
  );

  const payStatus = invoice.paymentStatus || 'Pending';
  const statusText =
    invoice.status === 'Confirmed'
      ? `CONFIRMED${invoice.confirmedAt ? ` (${formatDateDisplay(invoice.confirmedAt, true)})` : ''}`
      : 'DRAFT REVIEW';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  if (invoice.status === 'Confirmed') {
    doc.setTextColor(134, 239, 172);
  } else {
    doc.setTextColor(253, 224, 71);
  }
  doc.text(`Status: ${statusText}  |  Payment: ${payStatus.toUpperCase()}`, pageWidth - marginX, 24.5, {
    align: 'right',
  });

  // 2. Supplier & Metadata Card
  let cursorY = 37;
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(235, 228, 216);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2.5, 2.5, 'FD');

  const midX = marginX + contentWidth * 0.54;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text('SUPPLIER / COMPANY DETAILS', marginX + 4, cursorY + 5.5);
  doc.text('DOCUMENT & ALLOCATION META', midX, cursorY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 36);
  doc.text(invoice.supplierName || 'Unnamed Supplier', marginX + 4, cursorY + 11.5, {
    maxWidth: contentWidth * 0.48,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  const supplierMetaLine1 = [
    invoice.supplierGstin ? `GSTIN: ${invoice.supplierGstin}` : 'GSTIN: —',
    invoice.supplierCity || '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(supplierMetaLine1, marginX + 4, cursorY + 16.5);
  if (invoice.supplierPhone) {
    doc.text(`Phone: ${invoice.supplierPhone}`, marginX + 4, cursorY + 21);
  } else {
    doc.text(`Items Included: ${activeItems.length} (${totalQty} units)`, marginX + 4, cursorY + 21);
  }

  // Right meta block
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(60, 56, 52);
  const allocLabel =
    invoice.expenseAllocationMethod === 'by_quantity'
      ? 'Proportional by Quantity'
      : 'Proportional by Value';
  doc.text(
    `Source: ${invoice.sourceFileName || invoice.sourceFileType.toUpperCase()}`,
    midX,
    cursorY + 11.5,
    { maxWidth: contentWidth * 0.43 }
  );
  doc.text(`Expense Allocation: ${allocLabel}`, midX, cursorY + 16.5);
  doc.text(
    `Default ITC: ${invoice.isGstRecoverableDefault ? 'Recoverable GST' : 'Non-Claimable GST'}`,
    midX,
    cursorY + 21
  );

  cursorY += 29;

  // 3. Executive Summary Cards
  interface SummaryBox {
    title: string;
    value: string;
    sub: string;
    fill: [number, number, number];
    border: [number, number, number];
    titleColor: [number, number, number];
    valueColor: [number, number, number];
  }

  const summaryBoxes: SummaryBox[] = [
    {
      title: `BILL TOTAL (${gstLabel.toUpperCase()})`,
      value: formatPdfRupee(
        gstViewMode === 'incl' ? invoice.grandInvoiceTotal : invoice.subtotalTaxable
      ),
      sub:
        gstViewMode === 'incl'
          ? `Excl. GST: ${formatPdfRupee(invoice.subtotalTaxable)}`
          : `Incl. GST: ${formatPdfRupee(invoice.grandInvoiceTotal)}`,
      fill: [253, 240, 232],
      border: [240, 209, 190],
      titleColor: [110, 45, 24],
      valueColor: [42, 18, 10],
    },
  ];

  if (includeCostColumns) {
    summaryBoxes.push({
      title: 'LANDED INVENTORY COST',
      value: formatPdfRupee(invoice.totalLandedInventoryCost),
      sub: `Exp: ${formatPdfRupee(invoice.totalAdditionalExpenses)} | ITC: ${formatPdfRupee(recoverableGst)}`,
      fill: [251, 243, 225],
      border: [236, 218, 177],
      titleColor: [107, 81, 34],
      valueColor: [30, 30, 36],
    });
  }

  if (priceViewOption !== 'wholesale') {
    summaryBoxes.push({
      title: `RETAIL VALUE (${gstLabel.toUpperCase()})`,
      value: formatPdfRupee(totalRetailValue),
      sub:
        gstViewMode === 'incl'
          ? `Excl. GST: ${formatPdfRupee(totalRetailExclGst)}`
          : `Incl. GST: ${formatPdfRupee(totalRetailInclGst)}`,
      fill: [233, 247, 238],
      border: [190, 226, 204],
      titleColor: [29, 82, 53],
      valueColor: [18, 43, 29],
    });
  }

  if (priceViewOption !== 'retail') {
    summaryBoxes.push({
      title: `WHOLESALE VALUE (${gstLabel.toUpperCase()})`,
      value: formatPdfRupee(totalWholesaleValue),
      sub:
        gstViewMode === 'incl'
          ? `Excl. GST: ${formatPdfRupee(totalWholesaleExclGst)}`
          : `Incl. GST: ${formatPdfRupee(totalWholesaleInclGst)}`,
      fill: [238, 245, 252],
      border: [205, 223, 242],
      titleColor: [29, 72, 112],
      valueColor: [20, 37, 56],
    });
  }

  const gap = 3.5;
  const boxWidth =
    (contentWidth - gap * Math.max(0, summaryBoxes.length - 1)) /
    Math.max(1, summaryBoxes.length);
  const boxHeight = 19.5;

  summaryBoxes.forEach((box, idx) => {
    const bx = marginX + idx * (boxWidth + gap);
    doc.setFillColor(box.fill[0], box.fill[1], box.fill[2]);
    doc.setDrawColor(box.border[0], box.border[1], box.border[2]);
    doc.roundedRect(bx, cursorY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(box.titleColor[0], box.titleColor[1], box.titleColor[2]);
    doc.text(box.title, bx + 3, cursorY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(box.valueColor[0], box.valueColor[1], box.valueColor[2]);
    doc.text(box.value, bx + 3, cursorY + 11.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(87, 83, 78);
    doc.text(box.sub, bx + 3, cursorY + 16.5, { maxWidth: boxWidth - 6 });
  });

  cursorY += boxHeight + 6;

  // 4. Line Items Table
  const tableHeadCols: string[] = ['#', 'Product & Specifications', 'Qty'];
  if (includeCostColumns) {
    tableHeadCols.push('Rate / Disc', 'GST', 'Landed/u');
  }
  if (priceViewOption !== 'wholesale') {
    tableHeadCols.push(`Retail (${gstLabel})`);
  }
  if (priceViewOption !== 'retail') {
    tableHeadCols.push(`Wholesale (${gstLabel})`);
  }
  if (includeCostColumns) {
    tableHeadCols.push(`Line Total (${gstLabel})`);
  }

  const tableRows: RowInput[] = activeItems.map((item, idx) => {
    const catLabel = getCategoryLabel(item, categories);
    const specs = [
      item.productCode || 'NO-SKU',
      item.hsnCode ? `HSN ${item.hsnCode}` : '',
      catLabel,
      item.size,
      item.color,
      item.variety,
    ]
      .filter(Boolean)
      .join(' · ');

    const row: string[] = [
      String(idx + 1),
      `${item.productName || 'Untitled Product'}\n${specs}`,
      `${item.quantity} ${item.unit || 'pcs'}`,
    ];

    if (includeCostColumns) {
      row.push(
        `${formatPdfRupee(item.unitPrice, true)}${
          item.discountPercent > 0 ? `\n-${item.discountPercent}% disc` : ''
        }`,
        `${item.gstPercent}%\n${item.isGstRecoverable ? 'ITC' : 'Non-ITC'}`,
        formatPdfRupee(item.landedCostPerUnit, true)
      );
    }

    if (priceViewOption !== 'wholesale') {
      const rGst = getSellingGstValues(
        item.retailPrice,
        item.gstPercent,
        item.sellingTaxInclusive,
        gstViewMode
      );
      row.push(
        `${formatPdfRupee(rGst.primary)}\n${rGst.secondaryLabel}: ${formatPdfRupee(
          rGst.secondary
        )}`
      );
    }

    if (priceViewOption !== 'retail') {
      const wGst = getSellingGstValues(
        item.wholesalePrice,
        item.gstPercent,
        item.sellingTaxInclusive,
        gstViewMode
      );
      row.push(
        `${formatPdfRupee(wGst.primary)}\n${wGst.secondaryLabel}: ${formatPdfRupee(
          wGst.secondary
        )}`
      );
    }

    if (includeCostColumns) {
      const primaryLine =
        gstViewMode === 'incl' ? item.lineTotal : item.taxableLineTotal;
      const secondaryLine =
        gstViewMode === 'incl' ? item.taxableLineTotal : item.lineTotal;
      row.push(
        `${formatPdfRupee(primaryLine)}\n${
          gstViewMode === 'incl' ? 'Excl' : 'Incl'
        }: ${formatPdfRupee(secondaryLine)}`
      );
    }

    return row;
  });

  // Build right-aligned column styles dynamically
  const colStyles: Record<number, { halign?: 'left' | 'right' | 'center'; cellWidth?: number }> = {
    0: { halign: 'center', cellWidth: 8 },
    1: { halign: 'left' },
    2: { halign: 'right', cellWidth: 16 },
  };
  for (let c = 3; c < tableHeadCols.length; c++) {
    colStyles[c] = { halign: 'right' };
  }

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 18 },
    head: [tableHeadCols],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: 2.3,
      textColor: [30, 30, 36],
      lineColor: [235, 228, 216],
      lineWidth: 0.2,
      valign: 'top',
    },
    headStyles: {
      fillColor: [30, 30, 36],
      textColor: [250, 228, 190],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [253, 251, 248],
    },
    columnStyles: colStyles,
    didParseCell: (hookData) => {
      if (hookData.section === 'head' && hookData.column.index >= 2) {
        hookData.cell.styles.halign = 'right';
      }
    },
  });

  cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ||
      cursorY + 30) + 7;

  // 5. Financial Totals & Notes / Linked Brochures Block
  const linkedBrochureIds = invoice.linkedBrochureIds || [];
  const linkedBrochures = brochures.filter((b) => linkedBrochureIds.includes(b.id));

  if (cursorY > pageHeight - 62) {
    doc.addPage();
    cursorY = 18;
  }

  const leftBlockWidth = includeCostColumns ? contentWidth * 0.5 : contentWidth;
  let leftY = cursorY;

  if (invoice.notes && invoice.notes.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 36);
    doc.text('INVOICE NOTES & TERMS', marginX, leftY);
    leftY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(87, 83, 78);
    const wrapped = doc.splitTextToSize(invoice.notes.trim(), leftBlockWidth - 4);
    doc.text(wrapped, marginX, leftY);
    leftY += wrapped.length * 4 + 4;
  }

  if (linkedBrochures.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(29, 82, 53);
    doc.text('LINKED PRODUCT BROCHURES', marginX, leftY);
    leftY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(60, 56, 52);
    linkedBrochures.slice(0, 6).forEach((br) => {
      doc.text(`• ${br.title} (${br.pageCount} pages)`, marginX + 1.5, leftY, {
        maxWidth: leftBlockWidth - 6,
      });
      leftY += 4.2;
    });
  }

  let rightY = cursorY;
  if (includeCostColumns) {
    const totalsX = marginX + contentWidth * 0.54;
    const totalsW = contentWidth * 0.46;
    const summaryLines: Array<{
      label: string;
      val: string;
      bold?: boolean;
      highlight?: boolean;
    }> = [
      { label: 'Taxable Subtotal', val: formatPdfRupee(invoice.subtotalTaxable, true) },
      { label: 'Discount Allowed', val: formatPdfRupee(invoice.totalDiscount, true) },
      {
        label: `Total GST (ITC ${formatPdfRupee(recoverableGst)} | Non-ITC ${formatPdfRupee(
          nonClaimableGst
        )})`,
        val: formatPdfRupee(invoice.totalGst, true),
      },
      {
        label: 'Transport + Loading/Packing',
        val: formatPdfRupee(invoice.totalAdditionalExpenses, true),
      },
      {
        label: 'Grand Invoice Total (Incl. GST)',
        val: formatPdfRupee(invoice.grandInvoiceTotal),
        bold: true,
        highlight: true,
      },
      {
        label: 'Total Landed Inventory Cost',
        val: formatPdfRupee(invoice.totalLandedInventoryCost),
        bold: true,
      },
    ];

    const panelH = summaryLines.length * 6.5 + 5;
    doc.setFillColor(250, 247, 242);
    doc.setDrawColor(227, 215, 195);
    doc.roundedRect(totalsX, rightY - 3, totalsW, panelH, 2.5, 2.5, 'FD');

    let rowY = rightY + 2;
    summaryLines.forEach((line, idx) => {
      if (line.highlight) {
        doc.setFillColor(30, 30, 36);
        doc.roundedRect(totalsX + 2, rowY - 4, totalsW - 4, 6.2, 1.5, 1.5, 'F');
        doc.setTextColor(250, 228, 190);
      } else {
        doc.setTextColor(line.bold ? 30 : 87, line.bold ? 30 : 83, line.bold ? 36 : 78);
      }
      doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
      doc.setFontSize(line.highlight ? 8.2 : 7.6);
      doc.text(line.label, totalsX + 4, rowY, { maxWidth: totalsW - 34 });
      doc.text(line.val, totalsX + totalsW - 4, rowY, { align: 'right' });
      rowY += idx === summaryLines.length - 2 ? 7 : 6.2;
    });
    rightY += panelH;
  }

  cursorY = Math.max(leftY, rightY) + 8;

  // 6. Embedded Product & Company Catalog Visual Showcase
  if (includeProductImages) {
    const itemsWithPhotos = activeItems
      .map((item) => ({
        item,
        thumb: resolveLineThumb(item, products),
      }))
      .filter((entry): entry is { item: PurchaseInvoiceLineItem; thumb: GalleryProductImage } =>
        Boolean(entry.thumb?.dataUrl)
      );

    const companyImages = invoice.companyCatalogImages || [];

    if (itemsWithPhotos.length > 0 || companyImages.length > 0) {
      if (cursorY > pageHeight - 55) {
        doc.addPage();
        cursorY = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 30, 36);
      doc.text(
        `Product Visual Reference (${itemsWithPhotos.length + companyImages.length} Photos)`,
        marginX,
        cursorY
      );
      cursorY += 5;

      if (itemsWithPhotos.length > 0) {
        const cardW = (contentWidth - 5) / 2;
        const cardH = 26;

        for (let i = 0; i < itemsWithPhotos.length; i += 2) {
          if (cursorY + cardH > pageHeight - 20) {
            doc.addPage();
            cursorY = 18;
          }

          for (let col = 0; col < 2; col++) {
            const entry = itemsWithPhotos[i + col];
            if (!entry) continue;
            const cx = marginX + col * (cardW + 5);
            doc.setFillColor(253, 251, 248);
            doc.setDrawColor(235, 228, 216);
            doc.roundedRect(cx, cursorY, cardW, cardH, 2, 2, 'FD');

            const dataUrl = await loadImageAsDataUrl(entry.thumb.dataUrl);
            if (dataUrl) {
              try {
                doc.addImage(dataUrl, 'JPEG', cx + 2.5, cursorY + 2.5, 21, 21);
              } catch {
                // Skip invalid image
              }
            }

            const tx = cx + 26;
            const tw = cardW - 28.5;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            doc.setTextColor(30, 30, 36);
            doc.text(entry.item.productName || 'Product', tx, cursorY + 6.5, {
              maxWidth: tw,
            });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.2);
            doc.setTextColor(107, 101, 94);
            const subSpecs = [
              entry.item.productCode,
              entry.item.size,
              entry.item.color,
            ]
              .filter(Boolean)
              .join(' · ');
            doc.text(subSpecs || 'Standard', tx, cursorY + 11.5, { maxWidth: tw });

            const priceBits: string[] = [];
            if (priceViewOption !== 'wholesale') {
              const rGst = getSellingGstValues(
                entry.item.retailPrice,
                entry.item.gstPercent,
                entry.item.sellingTaxInclusive,
                gstViewMode
              );
              priceBits.push(`Retail: ${formatPdfRupee(rGst.primary)}`);
            }
            if (priceViewOption !== 'retail') {
              const wGst = getSellingGstValues(
                entry.item.wholesalePrice,
                entry.item.gstPercent,
                entry.item.sellingTaxInclusive,
                gstViewMode
              );
              priceBits.push(`W/sale: ${formatPdfRupee(wGst.primary)}`);
            }
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(29, 82, 53);
            doc.text(priceBits.join('  |  '), tx, cursorY + 17.5, { maxWidth: tw });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(120, 113, 108);
            doc.text(
              `Qty: ${entry.item.quantity} ${entry.item.unit || 'pcs'}`,
              tx,
              cursorY + 22,
              { maxWidth: tw }
            );
          }

          cursorY += cardH + 3.5;
        }
      }

      if (companyImages.length > 0) {
        if (cursorY > pageHeight - 38) {
          doc.addPage();
          cursorY = 18;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(94, 72, 27);
        doc.text(
          `${invoice.supplierName || 'Company'} Catalog Photos (${companyImages.length})`,
          marginX,
          cursorY + 2
        );
        cursorY += 5.5;

        let thumbX = marginX;
        const thumbSize = 26;
        for (let k = 0; k < companyImages.length; k++) {
          const im = companyImages[k];
          if (thumbX + thumbSize > pageWidth - marginX) {
            thumbX = marginX;
            cursorY += thumbSize + 8;
          }
          if (cursorY + thumbSize + 6 > pageHeight - 18) {
            doc.addPage();
            cursorY = 18;
            thumbX = marginX;
          }
          const dataUrl = await loadImageAsDataUrl(im.dataUrl);
          if (dataUrl) {
            try {
              doc.setDrawColor(235, 228, 216);
              doc.roundedRect(thumbX, cursorY, thumbSize, thumbSize, 1.5, 1.5, 'D');
              doc.addImage(dataUrl, 'JPEG', thumbX + 0.5, cursorY + 0.5, thumbSize - 1, thumbSize - 1);
            } catch {
              // skip invalid image
            }
          }
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(87, 83, 78);
          doc.text(im.caption || im.categoryName || 'Photo', thumbX, cursorY + thumbSize + 3.5, {
            maxWidth: thumbSize,
          });
          thumbX += thumbSize + 4;
        }
      }
    }
  }

  // 7. Page Footers Across All Pages
  const totalPages = doc.getNumberOfPages();
  const generatedLabel = `Generated: ${new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })}`;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(235, 228, 216);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(120, 113, 108);
    doc.text(
      `Grow Naturals  ·  ${invoice.invoiceNumber || 'Invoice'}  ·  ${
        invoice.supplierName || 'Supplier'
      }`,
      marginX,
      pageHeight - 8
    );
    doc.text(
      `${generatedLabel}   |   Page ${p} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const safeInv = (invoice.invoiceNumber || 'Purchase-Invoice')
    .replace(/[^a-z0-9-_]+/gi, '_')
    .replace(/^_+|_+$/g, '');
  const safeSup = (invoice.supplierName || 'Supplier')
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const fileName = `GrowNaturals-${safeInv}${safeSup ? `-${safeSup}` : ''}.pdf`;
  doc.save(fileName);
  return fileName;
}
