import { Brochure, BrochureHotspot, BrochurePage } from '../types/brochures';
import { GalleryProduct } from '../types/gallery';
import { PurchaseInvoice, PurchaseInvoiceLineItem } from '../types/inventory';
import { loadBrochures, saveBrochures } from '../data/initialBrochures';
import { loadGalleryProducts, saveGalleryProducts } from '../data/initialGallery';
import {
  loadPurchaseInvoices,
  savePurchaseInvoices,
} from '../data/initialProductOperations';
import { formatDateDisplay } from './formatters';
import { StoredUploadedInvoiceDoc } from './invoiceArchiveStorage';

export type BrochureConversionPriceMode =
  | 'both'
  | 'retail'
  | 'wholesale'
  | 'none';

export type BrochureConversionSourceMode =
  | 'source_pages'
  | 'catalog_sheet'
  | 'both';

export interface ConvertInvoiceToBrochureOptions {
  invoice: PurchaseInvoice;
  storedDoc?: StoredUploadedInvoiceDoc | null;
  title: string;
  category: string;
  status: 'Active' | 'Draft';
  priceMode: BrochureConversionPriceMode;
  sourceMode: BrochureConversionSourceMode;
  products?: GalleryProduct[];
}

function formatRupeeAscii(val: number): string {
  const num = Math.round(Number(val) || 0);
  return `Rs. ${new Intl.NumberFormat('en-IN').format(num)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function resolveItemThumbUrl(
  item: PurchaseInvoiceLineItem,
  products: GalleryProduct[]
): string | undefined {
  if (item.images && item.images.length > 0) {
    return (item.images.find((i) => i.isCover) || item.images[0])?.dataUrl;
  }
  if (item.matchedProductId) {
    const prod = products.find((p) => p.id === item.matchedProductId);
    if (prod && prod.images.length > 0) {
      return (prod.images.find((i) => i.isCover) || prod.images[0])?.dataUrl;
    }
  }
  return undefined;
}

/**
 * Renders crisp visual BrochurePage sheets from an invoice's line items
 * with selectable hotspots on every card so staff & customers can click any product.
 */
async function renderCatalogPagesFromInvoiceItems(options: {
  invoice: PurchaseInvoice;
  title: string;
  priceMode: BrochureConversionPriceMode;
  products: GalleryProduct[];
  startPageNumber: number;
}): Promise<BrochurePage[]> {
  const { invoice, title, priceMode, products, startPageNumber } = options;
  const activeItems = invoice.items.filter((it) => it.include);
  const itemsToRender = activeItems.length > 0 ? activeItems : invoice.items;
  const itemsPerPage = 6;
  const totalSheetPages = Math.max(1, Math.ceil(itemsToRender.length / itemsPerPage));
  const pages: BrochurePage[] = [];

  for (let sheetIdx = 0; sheetIdx < totalSheetPages; sheetIdx++) {
    const slice = itemsToRender.slice(
      sheetIdx * itemsPerPage,
      (sheetIdx + 1) * itemsPerPage
    );

    const width = 1240;
    const height = 1660;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Warm cream background
    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(0, 0, width, height);

    // Executive Dark Header
    ctx.fillStyle = '#1e1e24';
    ctx.fillRect(0, 0, width, 180);

    ctx.fillStyle = '#fae4be';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('GROW NATURALS', 60, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(title.slice(0, 56), 60, 120);

    ctx.fillStyle = '#d6cfc4';
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Supplier: ${invoice.supplierName || 'Supplier'}  |  Invoice: ${
        invoice.invoiceNumber
      }  |  Date: ${formatDateDisplay(invoice.invoiceDate)}`,
      60,
      152
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Sheet ${sheetIdx + 1} of ${totalSheetPages}`,
      width - 60,
      74
    );
    ctx.textAlign = 'left';

    const hotspots: BrochureHotspot[] = [];
    const cols = 2;
    const marginX = 60;
    const startY = 224;
    const gapX = 36;
    const gapY = 34;
    const cardW = (width - marginX * 2 - gapX) / cols;
    const cardH = 420;

    for (let i = 0; i < slice.length; i++) {
      const item = slice[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = marginX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);

      // Card container
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 24);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ebe4d8';
      ctx.stroke();

      // Thumbnail area
      const imgPad = 22;
      const imgH = 210;
      const imgW = cardW - imgPad * 2;
      ctx.fillStyle = '#f5efe6';
      drawRoundedRect(ctx, cx + imgPad, cy + imgPad, imgW, imgH, 16);
      ctx.fill();

      const thumbUrl = resolveItemThumbUrl(item, products);
      const loadedImg = thumbUrl ? await loadImageElement(thumbUrl) : null;
      if (loadedImg) {
        ctx.save();
        drawRoundedRect(ctx, cx + imgPad, cy + imgPad, imgW, imgH, 16);
        ctx.clip();
        const scale = Math.max(
          imgW / Math.max(1, loadedImg.width),
          imgH / Math.max(1, loadedImg.height)
        );
        const dw = loadedImg.width * scale;
        const dh = loadedImg.height * scale;
        ctx.drawImage(
          loadedImg,
          cx + imgPad + (imgW - dw) / 2,
          cy + imgPad + (imgH - dh) / 2,
          dw,
          dh
        );
        ctx.restore();
      } else {
        ctx.fillStyle = '#8a7d6d';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          (item.productCode || 'NO-SKU').slice(0, 18),
          cx + cardW / 2,
          cy + imgPad + imgH / 2 - 6
        );
        ctx.font = '500 16px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          item.size || 'Standard Size',
          cx + cardW / 2,
          cy + imgPad + imgH / 2 + 22
        );
        ctx.textAlign = 'left';
      }

      // Text details
      const tx = cx + imgPad;
      let ty = cy + imgPad + imgH + 36;
      ctx.fillStyle = '#1e1e24';
      ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
      ctx.fillText((item.productName || 'Catalog Product').slice(0, 34), tx, ty);

      ty += 30;
      ctx.fillStyle = '#6b655e';
      ctx.font = '500 17px system-ui, -apple-system, sans-serif';
      const metaParts = [
        item.productCode ? `SKU: ${item.productCode}` : '',
        item.size,
        item.color,
        item.variety,
      ].filter(Boolean);
      ctx.fillText(metaParts.join('  ·  ').slice(0, 48) || 'Standard Finish', tx, ty);

      ty += 34;
      const priceBits: string[] = [];
      if ((priceMode === 'both' || priceMode === 'retail') && item.retailPrice > 0) {
        priceBits.push(`Retail: ${formatRupeeAscii(item.retailPrice)}`);
      }
      if (
        (priceMode === 'both' || priceMode === 'wholesale') &&
        item.wholesalePrice > 0
      ) {
        priceBits.push(`Wholesale: ${formatRupeeAscii(item.wholesalePrice)}`);
      }
      if (priceBits.length > 0) {
        ctx.fillStyle = '#1d5235';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(priceBits.join('   |   '), tx, ty);
      } else {
        ctx.fillStyle = '#78716c';
        ctx.font = '600 17px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Qty: ${item.quantity} ${item.unit || 'pcs'}`, tx, ty);
      }

      ty += 28;
      ctx.fillStyle = '#8a7d6d';
      ctx.font = '500 15px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Batch: ${item.batchNumber || invoice.invoiceNumber}  ·  ${
          item.gstPercent || 0
        }% GST`,
        tx,
        ty
      );

      hotspots.push({
        id: `hs-inv-${invoice.id}-${sheetIdx + 1}-${i + 1}`,
        productName: item.productName || 'Catalog Product',
        sku: item.productCode || '',
        size: item.size || '',
        colorVariety: [item.color, item.variety].filter(Boolean).join(' / '),
        expectedPrice: item.retailPrice || item.wholesalePrice || item.unitPrice || 0,
        budget: item.retailPrice || item.wholesalePrice || item.unitPrice || 0,
        notes: `From Invoice ${invoice.invoiceNumber} (${invoice.supplierName})`,
        x: Math.round((cx / width) * 1000) / 10,
        y: Math.round((cy / height) * 1000) / 10,
        width: Math.round((cardW / width) * 1000) / 10,
        height: Math.round((cardH / height) * 1000) / 10,
      });
    }

    // Footer bar
    ctx.fillStyle = '#78716c';
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Grow Naturals Catalog Sheet · Converted from Purchase Invoice ${invoice.invoiceNumber}`,
      60,
      height - 34
    );

    const keywords = Array.from(
      new Set(
        [
          invoice.supplierName,
          invoice.invoiceNumber,
          ...slice.flatMap((it) => [
            it.productName,
            it.productCode,
            it.size,
            it.color,
            it.variety,
          ]),
        ]
          .join(' ')
          .toLowerCase()
          .split(/[^a-z0-9-]+/)
          .filter((t) => t.length >= 2)
      )
    ).slice(0, 60);

    pages.push({
      pageNumber: startPageNumber + sheetIdx,
      title: `${title} — Catalog Sheet ${sheetIdx + 1}`,
      subtitle: `${invoice.supplierName} · ${invoice.invoiceNumber}`,
      imageUrl: canvas.toDataURL('image/jpeg', 0.88),
      layoutType: 'catalog-sheet',
      hotspots,
      searchKeywords: keywords,
    });
  }

  return pages;
}

export async function convertStoredInvoiceToBrochure(
  options: ConvertInvoiceToBrochureOptions
): Promise<Brochure> {
  const {
    invoice,
    storedDoc,
    title,
    category,
    status,
    priceMode,
    sourceMode,
    products: passedProducts,
  } = options;

  const products = passedProducts || loadGalleryProducts();
  const existingBrochures = loadBrochures();

  const rawSourcePages =
    storedDoc && storedDoc.pages.length > 0
      ? storedDoc.pages
      : invoice.sourcePreviewDataUrl
      ? [{ pageNumber: 1, imageDataUrl: invoice.sourcePreviewDataUrl, textHints: '' }]
      : [];

  const pages: BrochurePage[] = [];
  const itemKeywords = invoice.items
    .flatMap((it) => [it.productName, it.productCode, it.size, it.color, it.variety])
    .filter(Boolean);

  if (
    (sourceMode === 'source_pages' || sourceMode === 'both') &&
    rawSourcePages.length > 0
  ) {
    rawSourcePages.forEach((pg, idx) => {
      pages.push({
        pageNumber: idx + 1,
        title: `${invoice.invoiceNumber} — Bill Page ${pg.pageNumber}`,
        subtitle: `${invoice.supplierName || 'Supplier'} · ${
          invoice.sourceFileName || 'Uploaded Bill'
        }`,
        imageUrl: pg.imageDataUrl,
        layoutType:
          invoice.sourceFileType === 'image' ? 'uploaded-image' : 'pdf-rendered',
        hotspots: [],
        searchKeywords: Array.from(
          new Set(
            [
              invoice.supplierName,
              invoice.invoiceNumber,
              pg.textHints || '',
              ...itemKeywords,
            ]
              .join(' ')
              .toLowerCase()
              .split(/[^a-z0-9-]+/)
              .filter((t) => t.length >= 2)
          )
        ).slice(0, 60),
      });
    });
  }

  const needsCatalogSheets =
    sourceMode === 'catalog_sheet' ||
    sourceMode === 'both' ||
    pages.length === 0;

  if (needsCatalogSheets) {
    const catalogPages = await renderCatalogPagesFromInvoiceItems({
      invoice,
      title: title.trim() || `${invoice.supplierName} · ${invoice.invoiceNumber}`,
      priceMode,
      products,
      startPageNumber: pages.length + 1,
    });
    pages.push(...catalogPages);
  }

  const nextNum =
    existingBrochures.reduce((max, b) => {
      const m = b.id.match(/BR-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
  const brochureId = `BR-${String(nextNum).padStart(3, '0')}`;

  const newBrochure: Brochure = {
    id: brochureId,
    title:
      title.trim() ||
      `${invoice.supplierName || 'Supplier'} · ${invoice.invoiceNumber}`,
    supplierName: invoice.supplierName || 'Supplier',
    category: category || 'Ceramic Pots',
    description: `Converted from stored Purchase Invoice ${invoice.invoiceNumber} (${formatDateDisplay(
      invoice.invoiceDate
    )}) with ${invoice.items.filter((i) => i.include).length} product items.`,
    status,
    pageCount: pages.length,
    totalCatalogueItems: Math.max(
      invoice.items.filter((i) => i.include).length,
      pages.length * 4
    ),
    coverImage: pages[0]?.imageUrl,
    uploadedAt: new Date().toISOString(),
    fileType: invoice.sourceFileType === 'image' ? 'images' : 'pdf',
    fileName:
      invoice.sourceFileName || `${invoice.invoiceNumber}_Brochure.pdf`,
    pages,
  };

  saveBrochures([newBrochure, ...existingBrochures]);

  // Link the converted brochure back to the PurchaseInvoice
  const currentInvoices = loadPurchaseInvoices();
  const nextInvoices = currentInvoices.map((inv) =>
    inv.id === invoice.id
      ? {
          ...inv,
          linkedBrochureIds: Array.from(
            new Set([...(inv.linkedBrochureIds || []), brochureId])
          ),
        }
      : inv
  );
  savePurchaseInvoices(nextInvoices);

  // Also link to any matched GalleryProducts
  const matchedProdIds = new Set(
    invoice.items.map((it) => it.matchedProductId).filter(Boolean) as string[]
  );
  if (matchedProdIds.size > 0) {
    const now = new Date().toISOString();
    const updatedProducts = products.map((prod) =>
      matchedProdIds.has(prod.id)
        ? {
            ...prod,
            manualBrochureIds: Array.from(
              new Set([...(prod.manualBrochureIds || []), brochureId])
            ),
            updatedAt: now,
          }
        : prod
    );
    saveGalleryProducts(updatedProducts);
  }

  return newBrochure;
}
