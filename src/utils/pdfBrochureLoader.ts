import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { BrochurePage } from '../types/brochures';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface LoadedPdfResult {
  totalPdfPages: number;
  pages: BrochurePage[];
  estimatedItems: number;
}

/**
 * Loads a real PDF File in-browser using pdfjs-dist, extracts text keywords per page
 * for PDF text search, and renders pages to compressed JPEG DataURLs for zoom/crop selection.
 */
export async function extractPagesFromPdfFile(
  file: File,
  maxRenderPages = 24,
  onProgress?: (
    current: number,
    total: number,
    percent?: number,
    stage?: string
  ) => void
): Promise<LoadedPdfResult> {
  onProgress?.(0, 1, 8, `Reading ${file.name}...`);
  const buffer = await file.arrayBuffer();
  onProgress?.(0, 1, 16, `Opening ${file.name}...`);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const totalPdfPages = pdf.numPages;
  const pagesToRender = Math.min(totalPdfPages, maxRenderPages);
  const pages: BrochurePage[] = [];

  for (let pageNum = 1; pageNum <= pagesToRender; pageNum++) {
    const startPct =
      18 + Math.round(((pageNum - 1) / Math.max(1, pagesToRender)) * 80);
    onProgress?.(
      pageNum,
      pagesToRender,
      startPct,
      `Rendering PDF page ${pageNum} of ${pagesToRender}...`
    );
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.4 });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;
    }

    let keywords: string[] = [];
    let firstLineTitle = `Page ${pageNum}`;
    try {
      const textContent = await page.getTextContent();
      const rawStrings = textContent.items
        .map((item) => ('str' in item ? String(item.str).trim() : ''))
        .filter((s) => s.length > 1);
      if (rawStrings.length > 0) {
        firstLineTitle = rawStrings.slice(0, 4).join(' ').slice(0, 64);
      }
      const tokenSet = new Set<string>();
      rawStrings.forEach((line) => {
        line
          .toLowerCase()
          .split(/[^a-z0-9-]+/)
          .forEach((tok) => {
            if (tok.length >= 2) tokenSet.add(tok);
          });
      });
      keywords = Array.from(tokenSet).slice(0, 40);
    } catch {
      // Text layer optional for scanned PDFs
    }

    const imageUrl = canvas.toDataURL('image/jpeg', 0.78);
    pages.push({
      pageNumber: pageNum,
      title: firstLineTitle || `Catalogue Page ${pageNum}`,
      subtitle: `${file.name} · Page ${pageNum} of ${totalPdfPages}`,
      imageUrl,
      layoutType: 'pdf-rendered',
      hotspots: [],
      searchKeywords: keywords,
    });

    const donePct =
      18 + Math.round((pageNum / Math.max(1, pagesToRender)) * 80);
    onProgress?.(
      pageNum,
      pagesToRender,
      donePct,
      `Processed page ${pageNum} of ${pagesToRender}...`
    );
  }

  onProgress?.(
    pagesToRender,
    pagesToRender,
    100,
    `Uploaded ${pagesToRender} page${pagesToRender === 1 ? '' : 's'}`
  );

  return {
    totalPdfPages,
    pages,
    estimatedItems: Math.max(totalPdfPages * 4, pages.length * 4),
  };
}

function readAndOptimizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export async function extractPagesFromImages(
  files: FileList | File[],
  onProgress?: (current: number, total: number, percent: number) => void
): Promise<BrochurePage[]> {
  const fileArr = Array.from(files).filter((f) => f.type.startsWith('image/'));
  const pages: BrochurePage[] = [];
  if (fileArr.length === 0) return pages;

  onProgress?.(0, fileArr.length, 10);

  for (let i = 0; i < fileArr.length; i++) {
    const file = fileArr[i];
    const imageUrl = await readAndOptimizeImage(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    pages.push({
      pageNumber: i + 1,
      title: cleanName || `Catalogue Sheet ${i + 1}`,
      subtitle: `Uploaded image sheet ${i + 1}`,
      imageUrl,
      layoutType: 'uploaded-image',
      hotspots: [],
      searchKeywords: cleanName
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 2),
    });
    const pct = Math.round(((i + 1) / fileArr.length) * 100);
    onProgress?.(i + 1, fileArr.length, pct);
  }

  return pages;
}
