import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Brochure } from '../types/brochures';
import {
  BrochureScopeLink,
  GalleryCategory,
  GalleryProduct,
  SharedBrochurePageRef,
} from '../types/gallery';
import { getMatchingBrochuresForProduct } from '../data/initialGallery';
import { formatDateDisplay } from './formatters';

function formatPdfRupee(amount: number): string {
  const isNegative = amount < 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  return `${isNegative ? '- ' : ''}Rs. ${formatted}`;
}

function loadImageAsDataUrl(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    if (url.startsWith('data:image/')) {
      resolve(url);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 480;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function exportGalleryCollectionPdf(params: {
  customerName: string;
  projectName?: string;
  includePrices: boolean;
  priceDisplayMode?: 'retail' | 'wholesale' | 'both' | 'custom' | 'none';
  audienceType?: 'retail' | 'wholesale' | 'both';
  brochureTitle?: string;
  customPricesByProduct?: Record<string, number>;
  resolvedRatesByProduct?: Record<
    string,
    { retailRate?: number; wholesaleRate?: number }
  >;
  selectedVariantsByProduct?: Record<
    string,
    { size: string; color: string; variety?: string }
  >;
  products: GalleryProduct[];
  selectedImageIdsByProduct?: Record<string, string[]>;
  categories: GalleryCategory[];
  allBrochures: Brochure[];
  scopeLinks: BrochureScopeLink[];
  brochurePageRefs?: SharedBrochurePageRef[];
  notes?: string;
}): Promise<void> {
  const doc = new jsPDF();
  const effectiveMode =
    params.priceDisplayMode !== undefined
      ? params.priceDisplayMode
      : params.includePrices
      ? 'retail'
      : 'none';
  const showPrices = effectiveMode !== 'none';

  const getProductRates = (prod: GalleryProduct) => {
    const resolved = params.resolvedRatesByProduct?.[prod.id];
    const selVar = params.selectedVariantsByProduct?.[prod.id];
    let matchedVar = undefined;
    if (selVar && prod.variants && prod.variants.length > 0) {
      const sz = (selVar.size || '').trim().toLowerCase();
      const clr = (selVar.color || '').trim().toLowerCase();
      const vty = (selVar.variety || '').trim().toLowerCase();
      matchedVar =
        prod.variants.find(
          (v) =>
            (!sz || v.size.trim().toLowerCase() === sz) &&
            (!clr || v.color.trim().toLowerCase() === clr) &&
            (!vty || !v.variety || v.variety.trim().toLowerCase() === vty)
        ) ||
        prod.variants.find(
          (v) =>
            (!sz || v.size.trim().toLowerCase() === sz) &&
            (!clr || v.color.trim().toLowerCase() === clr)
        );
    }

    const retailRate =
      resolved?.retailRate ??
      matchedVar?.retailRate ??
      prod.retailRate ??
      prod.price;
    const wholesaleRate =
      resolved?.wholesaleRate ??
      matchedVar?.wholesaleRate ??
      prod.wholesaleRate;
    const customRate =
      effectiveMode === 'custom' &&
      params.customPricesByProduct?.[prod.id] !== undefined
        ? params.customPricesByProduct[prod.id]
        : retailRate;

    return { retailRate, wholesaleRate, customRate };
  };

  const audienceLabel =
    params.audienceType === 'wholesale'
      ? 'Wholesale'
      : params.audienceType === 'both'
      ? 'Wholesale & Retail'
      : params.audienceType === 'retail'
      ? 'Retail'
      : effectiveMode === 'wholesale'
      ? 'Wholesale'
      : effectiveMode === 'both'
      ? 'Wholesale & Retail'
      : effectiveMode === 'retail'
      ? 'Retail'
      : 'Curated';

  const subtitleText =
    params.brochureTitle ||
    (params.audienceType
      ? `${audienceLabel} Product Brochure · ${
          showPrices ? 'With Rates' : 'Without Rates'
        }`
      : 'Curated Product Gallery & Brochure Collection');

  // Brand Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 36);
  doc.text('GROW NATURALS', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(95, 95, 95);
  doc.text(subtitleText, 14, 26);

  doc.setTextColor(30, 30, 36);
  doc.text(`Prepared for: ${params.customerName}`, 130, 20);
  if (params.projectName) {
    doc.text(`Project: ${params.projectName}`, 130, 26);
  }
  doc.text(`Date: ${formatDateDisplay(new Date().toISOString())}`, 130, 32);

  doc.setDrawColor(230, 224, 214);
  doc.line(14, 38, 196, 38);

  const getCatLabel = (p: GalleryProduct) => {
    const cat = params.categories.find((c) => c.id === p.categoryId);
    const sub = cat?.subcategories.find((s) => s.id === p.subcategoryId);
    return [cat?.name, sub?.name].filter(Boolean).join(' / ') || 'General';
  };

  // Summary Table
  const headCols =
    effectiveMode === 'both'
      ? [
          [
            '#',
            'Product',
            'Category',
            'Specs & Colours',
            'Wholesale Rate',
            'Retail Rate',
            'Brochure Match',
          ],
        ]
      : effectiveMode === 'wholesale'
      ? [['#', 'Product', 'Category', 'Specs & Colours', 'Wholesale Rate', 'Brochure Match']]
      : effectiveMode === 'retail'
      ? [['#', 'Product', 'Category', 'Specs & Colours', 'Retail Rate', 'Brochure Match']]
      : effectiveMode === 'custom'
      ? [['#', 'Product', 'Category', 'Specs & Colours', 'Price', 'Brochure Match']]
      : [['#', 'Product', 'Category', 'Specs & Colours', 'Availability', 'Brochure Match']];

  const rows = params.products.map((prod, idx) => {
    const matched = getMatchingBrochuresForProduct(
      prod,
      params.allBrochures,
      params.scopeLinks
    )
      .map((m) => m.brochure.title)
      .join(', ');
    const selVar = params.selectedVariantsByProduct?.[prod.id];
    const specs = [
      selVar?.size || prod.size,
      selVar?.color ||
        (prod.availableColors.length > 0 ? prod.availableColors.join(', ') : ''),
      selVar?.variety || prod.variety,
    ]
      .filter(Boolean)
      .join(' · ');
    const { retailRate, wholesaleRate, customRate } = getProductRates(prod);

    if (effectiveMode === 'both') {
      return [
        String(idx + 1),
        `${prod.name}\n(${prod.sku})`,
        getCatLabel(prod),
        specs || '—',
        wholesaleRate && wholesaleRate > 0 ? formatPdfRupee(wholesaleRate) : 'On Request',
        retailRate && retailRate > 0 ? formatPdfRupee(retailRate) : 'On Request',
        matched || '—',
      ];
    }

    const singlePrice =
      effectiveMode === 'wholesale'
        ? wholesaleRate
        : effectiveMode === 'retail'
        ? retailRate
        : effectiveMode === 'custom'
        ? customRate
        : undefined;

    return [
      String(idx + 1),
      `${prod.name}\n(${prod.sku})`,
      getCatLabel(prod),
      specs || '—',
      showPrices
        ? singlePrice && singlePrice > 0
          ? formatPdfRupee(singlePrice)
          : 'On Request'
        : prod.availability,
      matched || '—',
    ];
  });

  autoTable(doc, {
    startY: 44,
    head: headCols,
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [30, 30, 36], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, valign: 'top' },
  });

  let cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ||
      100) + 12;

  // Embedded Product Photo Showcase
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Product Visual Lookbook', 14, cursorY);
  cursorY += 8;

  for (let i = 0; i < params.products.length; i++) {
    const prod = params.products[i];
    if (cursorY > 230) {
      doc.addPage();
      cursorY = 20;
    }

    const chosenIds = params.selectedImageIdsByProduct?.[prod.id];
    const chosenImages =
      chosenIds && chosenIds.length > 0
        ? prod.images.filter((im) => chosenIds.includes(im.id))
        : [];
    const fallbackCover = prod.images.find((im) => im.isCover) || prod.images[0];
    const imagesToRender =
      chosenImages.length > 0
        ? chosenImages
        : fallbackCover
        ? [fallbackCover]
        : [];

    const primaryDataUrl = imagesToRender[0]
      ? await loadImageAsDataUrl(imagesToRender[0].dataUrl)
      : null;

    if (primaryDataUrl) {
      try {
        doc.addImage(primaryDataUrl, 'JPEG', 14, cursorY, 44, 33);
      } catch {
        // skip invalid image
      }
    }

    const textX = primaryDataUrl ? 64 : 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 36);
    doc.text(`${prod.name} (${prod.sku})`, textX, cursorY + 6);

    const { retailRate, wholesaleRate, customRate } = getProductRates(prod);
    const selVar = params.selectedVariantsByProduct?.[prod.id];
    const sizeText = selVar?.size || prod.size;
    const colorText = selVar?.color ? ` · ${selVar.color}` : '';

    let rateSnippet = '';
    if (effectiveMode === 'both') {
      const parts: string[] = [];
      if (wholesaleRate && wholesaleRate > 0) {
        parts.push(`Wholesale: ${formatPdfRupee(wholesaleRate)}`);
      }
      if (retailRate && retailRate > 0) {
        parts.push(`Retail: ${formatPdfRupee(retailRate)}`);
      }
      rateSnippet = parts.length > 0 ? ` · ${parts.join(' | ')}` : '';
    } else if (effectiveMode === 'wholesale') {
      if (wholesaleRate && wholesaleRate > 0) {
        rateSnippet = ` · Wholesale: ${formatPdfRupee(wholesaleRate)}`;
      }
    } else if (effectiveMode === 'retail') {
      if (retailRate && retailRate > 0) {
        rateSnippet = ` · Retail: ${formatPdfRupee(retailRate)}`;
      }
    } else if (effectiveMode === 'custom') {
      if (customRate && customRate > 0) {
        rateSnippet = ` · ${formatPdfRupee(customRate)}`;
      }
    } else {
      rateSnippet = ` · ${prod.availability}`;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(95, 95, 95);
    doc.text(
      `${getCatLabel(prod)}${sizeText ? ` · ${sizeText}` : ''}${colorText}${rateSnippet}`,
      textX,
      cursorY + 12
    );

    if (prod.description) {
      doc.setTextColor(60, 60, 60);
      doc.text(prod.description, textX, cursorY + 18, { maxWidth: 130 });
    }

    cursorY += 38;

    // Render additional selected images for this product as clean gallery strip
    if (imagesToRender.length > 1) {
      let thumbX = 14;
      for (let imgIdx = 1; imgIdx < imagesToRender.length; imgIdx++) {
        if (thumbX + 34 > 196) {
          thumbX = 14;
          cursorY += 28;
        }
        if (cursorY > 255) {
          doc.addPage();
          cursorY = 20;
          thumbX = 14;
        }
        const extraUrl = await loadImageAsDataUrl(imagesToRender[imgIdx].dataUrl);
        if (extraUrl) {
          try {
            doc.addImage(extraUrl, 'JPEG', thumbX, cursorY, 32, 24);
          } catch {
            // skip invalid image
          }
          thumbX += 36;
        }
      }
      cursorY += 29;
    } else {
      cursorY += 6;
    }
  }

  if (params.notes?.trim()) {
    if (cursorY > 255) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 36);
    doc.text('Notes:', 14, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(75, 75, 75);
    doc.text(params.notes.trim(), 14, cursorY + 5, { maxWidth: 180 });
    cursorY += 16;
  }

  if (params.brochurePageRefs && params.brochurePageRefs.length > 0) {
    if (cursorY > 250) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Attached Brochure Page References', 14, cursorY);
    cursorY += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    params.brochurePageRefs.forEach((ref) => {
      doc.text(`• ${ref.brochureTitle} — Page ${ref.pageNumber}`, 16, cursorY);
      cursorY += 5;
    });
  }

  const safeName = params.customerName.replace(/[^a-z0-9]+/gi, '_');
  if (params.audienceType) {
    const audienceSlug =
      params.audienceType === 'both'
        ? 'Wholesale-Retail'
        : params.audienceType === 'wholesale'
        ? 'Wholesale'
        : 'Retail';
    const rateSlug = showPrices ? 'With-Rates' : 'Without-Rates';
    doc.save(`GrowNaturals-${audienceSlug}-Brochure-${rateSlug}.pdf`);
  } else {
    doc.save(`GrowNaturals-Collection-${safeName}.pdf`);
  }
}
