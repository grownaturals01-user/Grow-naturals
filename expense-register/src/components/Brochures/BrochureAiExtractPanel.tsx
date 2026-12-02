import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Upload,
  FileText,
  Check,
  AlertTriangle,
  Eye,
  Trash2,
  Plus,
  RefreshCw,
  ArrowUpRight,
  X,
  CheckCircle2,
  FolderPlus,
} from 'lucide-react';
import {
  Brochure,
  BrochureCategory,
  BrochureHotspot,
  BrochurePage,
} from '../../types/brochures';
import {
  extractPagesFromImages,
  extractPagesFromPdfFile,
} from '../../utils/pdfBrochureLoader';
import { cropProductImageFromPage } from '../../data/initialGallery';
import {
  BrochureUploadProgressBar,
  BrochureUploadToast,
  BrochureUploadedNotice,
} from '../Common/BrochureUploadPopup';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  HEADER_ICON_BOX,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export interface BrochureAiSeedSource {
  mode: 'existing' | 'upload';
  brochureId?: string;
  title?: string;
  supplierName?: string;
  category?: string;
  fileName?: string;
  fileType?: 'pdf' | 'images';
  pages?: BrochurePage[];
  pageCount?: number;
  targetPageNumber?: number;
}

export interface BrochureAiExtractedDraft {
  draftId: string;
  include: boolean;
  pageNumber: number;
  croppedImageDataUrl: string;
  sourcePageImageUrl?: string;
  cropBox: { x: number; y: number; width: number; height: number };
  productName: string;
  sku: string;
  dimensions: string;
  colorVariety: string;
  expectedPrice: number | null;
  categoryMode: 'existing' | 'new';
  mappedCategory: string;
  newCategoryName: string;
  aiSuggestedCategory: string;
  aiProposedNewCategory: boolean;
  notes: string;
  uncertainFields: string[];
  confidenceNote: string;
  verified: boolean;
}

interface RawGeminiBrochureItem {
  pageNumber?: number;
  productName?: string;
  sku?: string;
  dimensions?: string;
  colorVariety?: string;
  expectedPrice?: number | null;
  suggestedCategory?: string;
  isNewCategory?: boolean;
  notes?: string;
  cropBox?: { x: number; y: number; width: number; height: number };
  uncertainFields?: string[];
  confidenceNote?: string;
}

interface BrochureAiExtractPanelProps {
  brochures: Brochure[];
  existingCategories: BrochureCategory[];
  seedSource?: BrochureAiSeedSource | null;
  onApplyExtractedItems: (params: {
    sourceMode: 'existing' | 'upload';
    existingBrochureId?: string;
    brochureTitle: string;
    supplierName: string;
    defaultCategory: string;
    fileName: string;
    fileType: 'pdf' | 'images';
    pages: BrochurePage[];
    totalPageCount: number;
    verifiedDrafts: BrochureAiExtractedDraft[];
    openSelectorAfter: boolean;
  }) => {
    brochure: Brochure;
    addedHotspotsCount: number;
    newCategoriesAdded: string[];
  };
  onOpenLibrary: () => void;
  onOpenInSelector: (brochure: Brochure, pageNum?: number) => void;
  onBrochureUploaded?: (title: string, detail: string) => void;
}

export const BrochureAiExtractPanel: React.FC<BrochureAiExtractPanelProps> = ({
  brochures,
  existingCategories,
  seedSource,
  onApplyExtractedItems,
  onOpenLibrary,
  onOpenInSelector,
  onBrochureUploaded,
}) => {
  const [sourceMode, setSourceMode] = useState<'upload' | 'existing'>(
    seedSource?.mode === 'existing' ? 'existing' : seedSource?.pages?.length ? 'upload' : brochures.length > 0 ? 'upload' : 'upload'
  );
  const [selectedExistingBrochureId, setSelectedExistingBrochureId] = useState<string>(
    seedSource?.brochureId || brochures[0]?.id || ''
  );
  const [scanScope, setScanScope] = useState<'all' | 'single'>(
    seedSource?.targetPageNumber ? 'single' : 'all'
  );
  const [targetPageNum, setTargetPageNum] = useState<number>(
    seedSource?.targetPageNumber || 1
  );

  const [brochureTitle, setBrochureTitle] = useState(seedSource?.title || '');
  const [supplierName, setSupplierName] = useState(seedSource?.supplierName || '');
  const [defaultCategory, setDefaultCategory] = useState<string>(
    seedSource?.category || existingCategories[0] || 'Ceramic Pots'
  );
  const [fileName, setFileName] = useState(seedSource?.fileName || '');
  const [fileType, setFileType] = useState<'pdf' | 'images'>(seedSource?.fileType || 'pdf');
  const [pages, setPages] = useState<BrochurePage[]>(seedSource?.pages || []);
  const [totalPageCount, setTotalPageCount] = useState<number>(
    seedSource?.pageCount || seedSource?.pages?.length || 0
  );

  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFiles, setIsParsingFiles] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [uploadProgressPct, setUploadProgressPct] = useState<number | null>(null);
  const [uploadProgressLabel, setUploadProgressLabel] = useState<string | null>(null);
  const [localUploadedNotice, setLocalUploadedNotice] = useState<BrochureUploadedNotice | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!localUploadedNotice) return;
    const timer = window.setTimeout(() => setLocalUploadedNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [localUploadedNotice]);

  const notifyBrochureUploaded = (detail: string) => {
    if (onBrochureUploaded) {
      onBrochureUploaded('Brochure is uploaded', detail);
    } else {
      setLocalUploadedNotice({ title: 'Brochure is uploaded', detail });
    }
  };

  const [drafts, setDrafts] = useState<BrochureAiExtractedDraft[]>([]);
  const [filterMode, setFilterMode] = useState<
    'all' | 'needs_verification' | 'new_categories' | 'verified'
  >('all');
  const [inspectPageUrl, setInspectPageUrl] = useState<string | null>(null);
  const [applySummary, setApplySummary] = useState<{
    brochure: Brochure;
    addedHotspotsCount: number;
    newCategoriesAdded: string[];
  } | null>(null);

  // Sync if user triggers AI Extract from Library / Upload / Selector with a new seedSource
  useEffect(() => {
    if (!seedSource) return;
    setApplySummary(null);
    setErrorMsg(null);
    setDrafts([]);

    if (seedSource.mode === 'existing' && seedSource.brochureId) {
      const found = brochures.find((b) => b.id === seedSource.brochureId);
      if (found) {
        setSourceMode('existing');
        setSelectedExistingBrochureId(found.id);
        setBrochureTitle(found.title);
        setSupplierName(found.supplierName);
        setDefaultCategory(found.category);
        setFileName(found.fileName || found.title);
        setFileType(found.fileType === 'images' ? 'images' : 'pdf');
        setPages(found.pages);
        setTotalPageCount(found.pageCount || found.pages.length);
        if (seedSource.targetPageNumber) {
          setScanScope('single');
          setTargetPageNum(seedSource.targetPageNumber);
        } else {
          setScanScope('all');
          setTargetPageNum(found.pages[0]?.pageNumber || 1);
        }
      }
    } else if (seedSource.pages && seedSource.pages.length > 0) {
      setSourceMode('upload');
      setBrochureTitle(seedSource.title || '');
      setSupplierName(seedSource.supplierName || '');
      setDefaultCategory(seedSource.category || existingCategories[0] || 'Ceramic Pots');
      setFileName(seedSource.fileName || 'Uploaded Brochure PDF');
      setFileType(seedSource.fileType || 'pdf');
      setPages(seedSource.pages);
      setTotalPageCount(seedSource.pageCount || seedSource.pages.length);
      setScanScope('all');
    }
  }, [seedSource, brochures, existingCategories]);

  const handleLoadExistingBrochure = (brochureId: string) => {
    setSelectedExistingBrochureId(brochureId);
    const found = brochures.find((b) => b.id === brochureId);
    if (!found) return;
    setBrochureTitle(found.title);
    setSupplierName(found.supplierName);
    setDefaultCategory(found.category);
    setFileName(found.fileName || found.title);
    setFileType(found.fileType === 'images' ? 'images' : 'pdf');
    setPages(found.pages);
    setTotalPageCount(found.pageCount || found.pages.length);
    setTargetPageNum(found.pages[0]?.pageNumber || 1);
    setDrafts([]);
    setApplySummary(null);
    setErrorMsg(null);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setApplySummary(null);
    setDrafts([]);
    setIsParsingFiles(true);
    setUploadProgressPct(5);
    setUploadProgressLabel('Reading uploaded PDF / catalogue sheets...');
    setProgressText(null);

    try {
      const files = Array.from(fileList);
      const pdfFiles = files.filter(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
      );
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));

      const totalUnits = Math.max(1, pdfFiles.length + (imageFiles.length > 0 ? 1 : 0));
      let completedUnits = 0;
      const renderedPages: BrochurePage[] = [];
      let totalPdfPagesCount = 0;

      if (pdfFiles.length > 0) {
        setFileType('pdf');
        for (const pdf of pdfFiles) {
          const baseUnit = completedUnits;
          const res = await extractPagesFromPdfFile(pdf, 16, (cur, tot, pct, stage) => {
            const innerPct =
              typeof pct === 'number'
                ? pct
                : Math.round((cur / Math.max(1, tot)) * 100);
            const overallPct = Math.min(
              99,
              Math.max(5, Math.round(((baseUnit + innerPct / 100) / totalUnits) * 100))
            );
            setUploadProgressPct(overallPct);
            setUploadProgressLabel(
              stage || `Rendering ${pdf.name} (Page ${cur} of ${tot})...`
            );
          });
          completedUnits += 1;
          totalPdfPagesCount += res.totalPdfPages;
          const offset = renderedPages.length;
          res.pages.forEach((p, idx) => {
            renderedPages.push({ ...p, pageNumber: offset + idx + 1 });
          });
        }
        setFileName(pdfFiles.map((f) => f.name).join(', '));
        if (!brochureTitle.trim()) {
          setBrochureTitle(pdfFiles[0].name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
        }
      }

      if (imageFiles.length > 0) {
        if (pdfFiles.length === 0) {
          setFileType('images');
          setFileName(imageFiles.map((f) => f.name).join(', '));
          if (!brochureTitle.trim()) {
            setBrochureTitle(
              imageFiles[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
            );
          }
        }
        const baseUnit = completedUnits;
        const imgPages = await extractPagesFromImages(imageFiles, (cur, tot, pct) => {
          const overallPct = Math.min(
            99,
            Math.max(10, Math.round(((baseUnit + pct / 100) / totalUnits) * 100))
          );
          setUploadProgressPct(overallPct);
          setUploadProgressLabel(
            cur > 0
              ? `Optimizing image sheet ${cur} of ${tot}...`
              : `Uploading ${tot} image sheet(s)...`
          );
        });
        const offset = renderedPages.length;
        imgPages.forEach((p, idx) => {
          renderedPages.push({ ...p, pageNumber: offset + idx + 1 });
        });
        totalPdfPagesCount += imgPages.length;
      }

      if (renderedPages.length === 0) {
        throw new Error('Please upload a valid .pdf file or catalogue image (.png, .jpg, .webp).');
      }

      const displayFileName =
        pdfFiles.length > 0
          ? pdfFiles.map((f) => f.name).join(', ')
          : imageFiles.map((f) => f.name).join(', ');

      setSourceMode('upload');
      setPages(renderedPages);
      setTotalPageCount(totalPdfPagesCount || renderedPages.length);
      setScanScope('all');
      setTargetPageNum(renderedPages[0]?.pageNumber || 1);
      setUploadProgressPct(100);
      setUploadProgressLabel(
        `Uploaded ${renderedPages.length} page${renderedPages.length === 1 ? '' : 's'} ready for AI Extract`
      );
      notifyBrochureUploaded(
        `${displayFileName} · ${renderedPages.length} page${renderedPages.length === 1 ? '' : 's'} ready`
      );
    } catch (err) {
      setUploadProgressPct(null);
      setUploadProgressLabel(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to read uploaded brochure file.'
      );
    } finally {
      setIsParsingFiles(false);
    }
  };

  const activePagesToScan = useMemo(() => {
    if (pages.length === 0) return [];
    if (sourceMode === 'existing' && scanScope === 'single') {
      const match = pages.find((p) => p.pageNumber === targetPageNum);
      return match ? [match] : [pages[0]];
    }
    return pages.slice(0, 16);
  }, [pages, sourceMode, scanScope, targetPageNum]);

  const handleRunGeminiExtract = async () => {
    if (activePagesToScan.length === 0) {
      setErrorMsg('Please upload a PDF or choose an existing brochure with pages first.');
      return;
    }

    setIsExtracting(true);
    setErrorMsg(null);
    setApplySummary(null);

    try {
      const batchSize = 4;
      const rawResults: RawGeminiBrochureItem[] = [];

      for (let i = 0; i < activePagesToScan.length; i += batchSize) {
        const batch = activePagesToScan.slice(i, i + batchSize);
        setProgressText(
          `Gemini AI parsing pages ${i + 1}–${Math.min(i + batchSize, activePagesToScan.length)} of ${activePagesToScan.length}...`
        );

        const response = await fetch('/api/brochures/ai-extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brochureTitle: brochureTitle.trim() || fileName || 'Supplier Brochure',
            supplierName: supplierName.trim() || 'Supplier',
            existingCategories,
            pages: batch.map((pg) => ({
              pageNumber: pg.pageNumber,
              imageDataUrl: pg.imageUrl || '',
              textHints: [pg.title, pg.subtitle, ...(pg.searchKeywords || [])]
                .filter(Boolean)
                .join(', '),
            })),
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || 'Gemini AI Extract failed on this brochure.');
        }

        if (Array.isArray(payload.extractedItems)) {
          rawResults.push(...payload.extractedItems);
        }
      }

      if (rawResults.length === 0) {
        setErrorMsg(
          'Gemini finished scanning but could not detect distinct product entries on the selected pages. Try uploading a sharper PDF or scanning another page.'
        );
        setIsExtracting(false);
        setProgressText(null);
        return;
      }

      const nextDrafts: BrochureAiExtractedDraft[] = [];
      for (let idx = 0; idx < rawResults.length; idx++) {
        const item = rawResults[idx];
        const pgNum = Number(item.pageNumber) || activePagesToScan[0]?.pageNumber || 1;
        const pageObj =
          pages.find((p) => p.pageNumber === pgNum) || activePagesToScan[0];

        const cropBox =
          item.cropBox && item.cropBox.width > 0 && item.cropBox.height > 0
            ? {
                x: Math.max(0, Math.min(95, Number(item.cropBox.x) || 0)),
                y: Math.max(0, Math.min(95, Number(item.cropBox.y) || 0)),
                width: Math.max(5, Math.min(100, Number(item.cropBox.width) || 30)),
                height: Math.max(5, Math.min(100, Number(item.cropBox.height) || 30)),
              }
            : { x: 10, y: 15, width: 35, height: 35 };

        const cropped = pageObj?.imageUrl
          ? await cropProductImageFromPage(pageObj.imageUrl, cropBox)
          : '';

        const suggestedRaw = (item.suggestedCategory || '').trim();
        const exactExisting = existingCategories.find(
          (c) => c.toLowerCase() === suggestedRaw.toLowerCase()
        );
        const partialExisting =
          exactExisting ||
          existingCategories.find(
            (c) =>
              suggestedRaw &&
              (c.toLowerCase().includes(suggestedRaw.toLowerCase()) ||
                suggestedRaw.toLowerCase().includes(c.toLowerCase()))
          );

        const isProposedNew =
          Boolean(item.isNewCategory) && !exactExisting && Boolean(suggestedRaw);
        const categoryMode: 'existing' | 'new' = isProposedNew ? 'new' : 'existing';

        const productName = (item.productName || '').trim();
        const sku = (item.sku || '').trim();
        const dimensions = (item.dimensions || '').trim();

        const uncertain = Array.isArray(item.uncertainFields)
          ? item.uncertainFields.map(String)
          : [];
        if (!productName && !uncertain.includes('productName')) {
          uncertain.push('productName');
        }
        if (!sku && !uncertain.includes('sku')) {
          uncertain.push('sku');
        }
        if (!dimensions && !uncertain.includes('dimensions')) {
          uncertain.push('dimensions');
        }

        const needsReview = uncertain.length > 0 || isProposedNew || !productName;

        nextDrafts.push({
          draftId: `ai-draft-${Date.now()}-${idx}`,
          include: true,
          pageNumber: pgNum,
          croppedImageDataUrl: cropped,
          sourcePageImageUrl: pageObj?.imageUrl,
          cropBox,
          productName: productName || `Extracted Product ${idx + 1}`,
          sku,
          dimensions,
          colorVariety: (item.colorVariety || '').trim(),
          expectedPrice:
            typeof item.expectedPrice === 'number' && !Number.isNaN(item.expectedPrice)
              ? item.expectedPrice
              : null,
          categoryMode,
          mappedCategory:
            partialExisting || exactExisting || defaultCategory || existingCategories[0] || 'Ceramic Pots',
          newCategoryName: isProposedNew ? suggestedRaw : '',
          aiSuggestedCategory: suggestedRaw,
          aiProposedNewCategory: isProposedNew,
          notes: (item.notes || '').trim(),
          uncertainFields: uncertain,
          confidenceNote: (item.confidenceNote || '').trim(),
          verified: !needsReview,
        });
      }

      setDrafts(nextDrafts);
      setFilterMode('all');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to parse PDF brochure using Gemini AI.'
      );
    } finally {
      setIsExtracting(false);
      setProgressText(null);
    }
  };

  const updateDraft = (
    draftId: string,
    patch: Partial<BrochureAiExtractedDraft>
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, ...patch } : d))
    );
  };

  const handleVerifyAll = () => {
    setDrafts((prev) => prev.map((d) => ({ ...d, verified: true })));
  };

  const handleCommitVerified = (openSelectorAfter: boolean) => {
    const selected = drafts.filter((d) => d.include);
    if (selected.length === 0) {
      setErrorMsg('Select at least one extracted product row to save.');
      return;
    }

    const result = onApplyExtractedItems({
      sourceMode,
      existingBrochureId:
        sourceMode === 'existing' ? selectedExistingBrochureId : undefined,
      brochureTitle: brochureTitle.trim() || fileName || 'AI Extracted Catalogue',
      supplierName: supplierName.trim() || 'Supplier',
      defaultCategory,
      fileName: fileName || 'uploaded-brochure.pdf',
      fileType,
      pages,
      totalPageCount: totalPageCount || pages.length,
      verifiedDrafts: selected.map((d) => ({ ...d, verified: true })),
      openSelectorAfter,
    });

    setApplySummary(result);
    if (openSelectorAfter) {
      onOpenInSelector(result.brochure, selected[0]?.pageNumber || 1);
    }
  };

  const stats = useMemo(() => {
    const included = drafts.filter((d) => d.include);
    const needsVerification = drafts.filter(
      (d) => !d.verified || d.uncertainFields.length > 0
    ).length;
    const newCatSet = new Set<string>();
    drafts.forEach((d) => {
      if (d.include && d.categoryMode === 'new' && d.newCategoryName.trim()) {
        newCatSet.add(d.newCategoryName.trim());
      }
    });
    const verifiedCount = drafts.filter((d) => d.verified).length;
    return {
      total: drafts.length,
      included: included.length,
      needsVerification,
      newCategories: Array.from(newCatSet),
      verifiedCount,
    };
  }, [drafts]);

  const filteredDrafts = useMemo(() => {
    return drafts.filter((d) => {
      if (filterMode === 'needs_verification') {
        return !d.verified || d.uncertainFields.length > 0;
      }
      if (filterMode === 'new_categories') {
        return d.categoryMode === 'new' || d.aiProposedNewCategory;
      }
      if (filterMode === 'verified') {
        return d.verified;
      }
      return true;
    });
  }, [drafts, filterMode]);

  return (
    <div className="space-y-5">
      {!onBrochureUploaded && (
        <BrochureUploadToast
          notice={localUploadedNotice}
          onClose={() => setLocalUploadedNotice(null)}
        />
      )}
      {/* Intro & Source Card */}
      <div className="bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-4">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1e1e24]">
                AI Extract — Smart PDF Catalogue Parser
              </h2>
              <p className="text-xs text-[#6b655e]">
                Automatically extract product names, SKUs, dimensions, prices &amp; map categories from supplier PDFs for human verification.
              </p>
            </div>
          </div>

          {/* Source Switcher */}
          <div className="flex items-center bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db] text-xs shrink-0">
            <button
              type="button"
              onClick={() => {
                setSourceMode('upload');
                setDrafts([]);
                setApplySummary(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                sourceMode === 'upload'
                  ? 'bg-[#1e1e24] text-white'
                  : 'text-[#57534e] hover:text-[#262422]'
              }`}
            >
              Upload PDF / Images
            </button>
            <button
              type="button"
              disabled={brochures.length === 0}
              onClick={() => {
                setSourceMode('existing');
                if (selectedExistingBrochureId) {
                  handleLoadExistingBrochure(selectedExistingBrochureId);
                } else if (brochures[0]) {
                  handleLoadExistingBrochure(brochures[0].id);
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors disabled:opacity-45 ${
                sourceMode === 'existing'
                  ? 'bg-[#1e1e24] text-white'
                  : 'text-[#57534e] hover:text-[#262422]'
              }`}
            >
              Existing Brochure ({brochures.length})
            </button>
          </div>
        </div>

        {/* Upload or Existing Picker */}
        {sourceMode === 'upload' ? (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className={`block border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-emerald-600 bg-emerald-50/50'
                : 'border-[#d8cfc2] hover:border-[#1e1e24] bg-[#faf7f2] hover:bg-[#f6f1ea]'
            }`}
          >
            <input
              type="file"
              accept=".pdf,application/pdf,image/*"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
            <div className="w-11 h-11 rounded-2xl bg-[#1e1e24] text-[#fce5be] flex items-center justify-center mx-auto mb-2.5 shadow-xs">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-sm font-bold text-[#262422]">
              {fileName
                ? `${fileName} (${pages.length} page${pages.length === 1 ? '' : 's'} ready)`
                : 'Drop supplier PDF brochure or click to browse'}
            </div>
            <div className="text-xs text-[#78716c] mt-1">
              Supports multi-page PDF catalogues (.pdf) or sheet images (.png, .jpg, .webp)
            </div>
          </label>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase text-[#78716c]">
                Choose Existing Brochure
              </label>
              <select
                value={selectedExistingBrochureId}
                onChange={(e) => handleLoadExistingBrochure(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white font-semibold outline-none"
              >
                {brochures.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} · {b.supplierName} ({b.pages.length} sheets)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-[#78716c]">
                Page Range to Scan
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={scanScope}
                  onChange={(e) => setScanScope(e.target.value as 'all' | 'single')}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-semibold outline-none"
                >
                  <option value="all">All Pages ({pages.length})</option>
                  <option value="single">Single Page</option>
                </select>
                {scanScope === 'single' && pages.length > 0 && (
                  <select
                    value={targetPageNum}
                    onChange={(e) => setTargetPageNum(Number(e.target.value))}
                    className="w-24 px-2.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-bold tabular-nums outline-none"
                  >
                    {pages.map((pg) => (
                      <option key={pg.pageNumber} value={pg.pageNumber}>
                        p.{pg.pageNumber}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        )}

        {sourceMode === 'upload' && (
          <BrochureUploadProgressBar
            percent={uploadProgressPct}
            label={uploadProgressLabel}
          />
        )}

        {/* Brochure Context Metadata + Trigger Button */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-[#78716c]">
              Brochure Title
            </label>
            <input
              type="text"
              value={brochureTitle}
              onChange={(e) => setBrochureTitle(e.target.value)}
              placeholder="e.g. Studio Ceramics 2026"
              className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-[#78716c]">
              Supplier Name
            </label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="e.g. Oasis Ceramics"
              className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-[#78716c]">
              Fallback Category
            </label>
            <select
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-semibold"
            >
              {existingCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={isParsingFiles || isExtracting || activePagesToScan.length === 0}
            onClick={handleRunGeminiExtract}
            className="w-full px-4 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white font-bold flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap"
          >
            {isExtracting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#fce5be]" />
                <span>Extracting...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#fce5be]" />
                <span>AI Extract PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Rendered Page Thumbnails Strip */}
        {pages.length > 0 && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {pages.map((p) => {
              const isInScope = activePagesToScan.some(
                (sp) => sp.pageNumber === p.pageNumber
              );
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => {
                    if (sourceMode === 'existing') {
                      setScanScope('single');
                      setTargetPageNum(p.pageNumber);
                    } else if (p.imageUrl) {
                      setInspectPageUrl(p.imageUrl);
                    }
                  }}
                  className={`w-20 shrink-0 rounded-[14px] border p-1 text-left transition-all ${
                    isInScope
                      ? 'border-[#f0e0be] bg-[#fbf3e1]'
                      : 'border-[#ebe4d8] bg-[#fdfbf8] opacity-70 hover:opacity-100'
                  }`}
                >
                  {p.imageUrl && (
                    <img
                      src={p.imageUrl}
                      alt={`Page ${p.pageNumber}`}
                      className="w-full h-14 object-cover rounded-lg"
                    />
                  )}
                  <div className="mt-1 px-1 text-[10px] font-bold text-[#262422] tabular-nums flex items-center justify-between">
                    <span>p.{p.pageNumber}</span>
                    {p.hotspots.length > 0 && (
                      <span className="text-[9px] text-emerald-700">
                        {p.hotspots.length}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {progressText && (
          <div className="p-3 rounded-2xl bg-[#faf7f2] border border-[#ece5db] text-xs font-bold text-[#262422] flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
            <span>{progressText}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {applySummary && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-extrabold text-emerald-950">
                  Verified &amp; Saved to &ldquo;{applySummary.brochure.title}&rdquo;
                </div>
                <div className="text-emerald-800">
                  Added {applySummary.addedHotspotsCount} clickable product hotspot(s) across PDF pages
                  {applySummary.newCategoriesAdded.length > 0
                    ? ` and registered ${applySummary.newCategoriesAdded.length} new category(${applySummary.newCategoriesAdded.join(', ')})`
                    : ''}
                  .
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenLibrary}
                className="px-3 py-2 rounded-xl bg-white hover:bg-[#faf7f2] border border-emerald-200 text-emerald-950 font-bold"
              >
                Brochure Library
              </button>
              <button
                type="button"
                onClick={() => onOpenInSelector(applySummary.brochure)}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5"
              >
                <span>Open PDF Selector</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Extraction Verification Workspace */}
      {drafts.length > 0 && (
        <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden">
          {/* Verification Header & Summary Bar */}
          <div className="p-5 bg-[#fdfbf8] border-b border-[#ebe4d8] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-base font-extrabold text-[#262422]">
                  Extracted Items Verification ({stats.included} selected)
                </h3>
                {stats.needsVerification > 0 && (
                  <span className="text-xs font-bold text-amber-800 inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{stats.needsVerification} need review</span>
                  </span>
                )}
                {stats.newCategories.length > 0 && (
                  <span className="text-xs font-bold text-emerald-800 inline-flex items-center gap-1">
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>
                      {stats.newCategories.length} new categor
                      {stats.newCategories.length === 1 ? 'y' : 'ies'}:{' '}
                      {stats.newCategories.join(', ')}
                    </span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#78716c]">
                Verify AI-detected product names, SKUs, dimensions, and confirm existing or new category mappings before saving to the interactive PDF brochure.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center bg-white p-1 rounded-xl border border-[#ece5db]">
                {(
                  [
                    { id: 'all', label: `All (${stats.total})` },
                    {
                      id: 'needs_verification',
                      label: `Needs Review (${stats.needsVerification})`,
                    },
                    {
                      id: 'new_categories',
                      label: `New Categories (${drafts.filter((d) => d.categoryMode === 'new' || d.aiProposedNewCategory).length})`,
                    },
                    { id: 'verified', label: `Verified (${stats.verifiedCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                      filterMode === f.id
                        ? 'bg-[#1e1e24] text-white'
                        : 'text-[#57534e] hover:text-[#262422]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleVerifyAll}
                className="px-3 py-2 rounded-xl bg-white hover:bg-[#faf7f2] border border-[#ece5db] text-[#262422] font-bold inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span>Mark All Verified</span>
              </button>
            </div>
          </div>

          {/* Extracted Item Verification Rows */}
          <div className="divide-y divide-[#f2ede6]">
            {filteredDrafts.map((draft) => {
              const skuUncertain =
                !draft.sku.trim() || draft.uncertainFields.includes('sku');
              const dimUncertain =
                !draft.dimensions.trim() || draft.uncertainFields.includes('dimensions');
              const nameUncertain =
                !draft.productName.trim() ||
                draft.uncertainFields.includes('productName');

              return (
                <div
                  key={draft.draftId}
                  className={`p-4 sm:p-5 transition-colors ${
                    !draft.include
                      ? 'opacity-50 bg-stone-50/70'
                      : !draft.verified
                      ? 'bg-amber-50/25'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex flex-col xl:flex-row gap-4 items-start">
                    {/* Selection Checkbox + Thumbnail */}
                    <div className="flex items-start gap-3 shrink-0">
                      <input
                        type="checkbox"
                        checked={draft.include}
                        onChange={(e) =>
                          updateDraft(draft.draftId, { include: e.target.checked })
                        }
                        className="mt-2 w-4 h-4 accent-[#1e1e24] rounded cursor-pointer"
                      />

                      <div className="relative w-20 h-20 rounded-2xl border border-[#ece5db] bg-[#faf7f2] overflow-hidden shrink-0 group">
                        {draft.croppedImageDataUrl ? (
                          <img
                            src={draft.croppedImageDataUrl}
                            alt={draft.productName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#a8a29e]">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        {draft.sourcePageImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectPageUrl(draft.sourcePageImageUrl || null)
                            }
                            title="Inspect source PDF page"
                            className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-bold flex items-center gap-0.5 opacity-90 hover:opacity-100"
                          >
                            <Eye className="w-2.5 h-2.5" />
                            <span>p.{draft.pageNumber}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Editable Product Fields */}
                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                      <div className="lg:col-span-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-[#78716c]">
                            Product Name *
                          </label>
                          {nameUncertain && (
                            <span className="text-[10px] font-bold text-amber-700">
                              Verify name
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={draft.productName}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              productName: e.target.value,
                              uncertainFields: draft.uncertainFields.filter(
                                (f) => f !== 'productName'
                              ),
                            })
                          }
                          className={`w-full px-3 py-2 rounded-xl border outline-none font-bold ${
                            nameUncertain
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-[#ece5db] bg-[#faf7f2] focus:bg-white'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-[#78716c]">
                            SKU / Code
                          </label>
                          {skuUncertain && (
                            <span className="text-[10px] font-bold text-amber-700">
                              Verify SKU
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={draft.sku}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              sku: e.target.value,
                              uncertainFields: draft.uncertainFields.filter(
                                (f) => f !== 'sku'
                              ),
                            })
                          }
                          placeholder="e.g. SUP-418"
                          className={`w-full px-3 py-2 rounded-xl border outline-none font-mono ${
                            skuUncertain
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-[#ece5db] bg-[#faf7f2] focus:bg-white'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-[#78716c]">
                            Dimensions / Size
                          </label>
                          {dimUncertain && (
                            <span className="text-[10px] font-bold text-amber-700">
                              Verify size
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={draft.dimensions}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              dimensions: e.target.value,
                              uncertainFields: draft.uncertainFields.filter(
                                (f) => f !== 'dimensions'
                              ),
                            })
                          }
                          placeholder="e.g. 18 x 14 inch"
                          className={`w-full px-3 py-2 rounded-xl border outline-none ${
                            dimUncertain
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-[#ece5db] bg-[#faf7f2] focus:bg-white'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-[#78716c]">
                          Colour / Variety
                        </label>
                        <input
                          type="text"
                          value={draft.colorVariety}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { colorVariety: e.target.value })
                          }
                          placeholder="e.g. Matte Charcoal"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-[#78716c]">
                          Rate (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.expectedPrice ?? ''}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              expectedPrice:
                                e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          placeholder="Optional"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none tabular-nums font-bold"
                        />
                      </div>

                      {/* Category Mapping Row */}
                      <div className="sm:col-span-2 lg:col-span-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[10px] font-bold uppercase text-[#78716c]">
                            Category Mapping
                          </label>
                          {draft.aiSuggestedCategory && (
                            <span className="text-[10px] font-semibold text-[#78716c]">
                              AI suggested: {draft.aiSuggestedCategory}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            value={
                              draft.categoryMode === 'new'
                                ? '__new__'
                                : draft.mappedCategory
                            }
                            onChange={(e) => {
                              if (e.target.value === '__new__') {
                                updateDraft(draft.draftId, {
                                  categoryMode: 'new',
                                  newCategoryName:
                                    draft.newCategoryName ||
                                    draft.aiSuggestedCategory ||
                                    '',
                                });
                              } else {
                                updateDraft(draft.draftId, {
                                  categoryMode: 'existing',
                                  mappedCategory: e.target.value,
                                });
                              }
                            }}
                            className={`flex-1 px-3 py-2 rounded-xl border outline-none font-semibold ${
                              draft.categoryMode === 'new'
                                ? 'border-emerald-300 bg-emerald-50/50 text-emerald-950'
                                : 'border-[#ece5db] bg-[#faf7f2] focus:bg-white'
                            }`}
                          >
                            {existingCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                            <option value="__new__">
                              + Create New Category
                              {draft.aiProposedNewCategory && draft.aiSuggestedCategory
                                ? ` (${draft.aiSuggestedCategory})`
                                : '...'}
                            </option>
                          </select>

                          {draft.categoryMode === 'new' && (
                            <input
                              type="text"
                              value={draft.newCategoryName}
                              onChange={(e) =>
                                updateDraft(draft.draftId, {
                                  newCategoryName: e.target.value,
                                })
                              }
                              placeholder="New category name..."
                              className="flex-1 px-3 py-2 rounded-xl border border-emerald-400 bg-white outline-none font-bold text-emerald-950"
                            />
                          )}
                        </div>
                      </div>

                      {/* Notes + Verification Actions */}
                      <div className="sm:col-span-2 lg:col-span-3 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-2.5">
                        <div className="flex-1 space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#78716c]">
                            Notes {draft.confidenceNote ? `· ${draft.confidenceNote}` : ''}
                          </label>
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              updateDraft(draft.draftId, { notes: e.target.value })
                            }
                            placeholder="Material, finish, care notes..."
                            className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(draft.draftId, {
                                verified: !draft.verified,
                              })
                            }
                            className={`px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                              draft.verified
                                ? 'bg-emerald-700 text-white'
                                : 'bg-amber-100 hover:bg-amber-200 text-amber-950'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{draft.verified ? 'Verified' : 'Verify Item'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDrafts((prev) =>
                                prev.filter((d) => d.draftId !== draft.draftId)
                              )
                            }
                            title="Discard row"
                            className={DELETE_CIRCLE_BTN}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Commit Footer */}
          <div className="p-5 bg-[#fdfbf8] border-t border-[#ebe4d8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-[#57534e]">
              Saving <strong className="text-[#1e1e24]">{stats.included}</strong> extracted
              product{stats.included === 1 ? '' : 's'} as clickable PDF hotspots
              {stats.newCategories.length > 0 && (
                <span>
                  {' '}
                  &amp; registering{' '}
                  <strong className="text-[#1d5235]">
                    {stats.newCategories.join(', ')}
                  </strong>
                </span>
              )}
              .
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={stats.included === 0}
                onClick={() => handleCommitVerified(false)}
                className={`${MINT_PILL_BTN} py-2 px-4 text-xs disabled:opacity-45 inline-flex items-center gap-1.5`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Verify &amp; Save to Brochure</span>
              </button>
              <button
                type="button"
                disabled={stats.included === 0}
                onClick={() => handleCommitVerified(true)}
                className={`${DARK_CTA_PILL} py-2.5 disabled:opacity-45 inline-flex items-center gap-1.5`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Save &amp; Open PDF Selector</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Source Page Modal */}
      {inspectPageUrl && (
        <div
          onClick={() => setInspectPageUrl(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-[#ece5db] max-w-3xl w-full max-h-[88vh] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[#f0ece5] flex items-center justify-between">
              <div className="text-sm font-extrabold text-[#262422]">
                Source Brochure Page Preview
              </div>
              <button
                type="button"
                onClick={() => setInspectPageUrl(null)}
                className="p-1.5 rounded-xl hover:bg-stone-100 text-[#57534e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-auto bg-[#faf7f2] flex justify-center">
              <img
                src={inspectPageUrl}
                alt="Brochure source page"
                className="max-w-full rounded-xl border border-[#ece5db] shadow-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
