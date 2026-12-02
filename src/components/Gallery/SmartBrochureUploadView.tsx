import React, { useMemo, useState } from 'react';
import {
  Upload,
  Sparkles,
  Check,
  AlertTriangle,
  FileText,
  Plus,
  RefreshCw,
  ArrowRight,
  Trash2,
  Eye,
  X,
} from 'lucide-react';
import { Brochure, BrochurePage } from '../../types/brochures';
import {
  DuplicateResolutionAction,
  ExtractedBrochureProductDraft,
  GalleryCategory,
  GalleryProduct,
  ProductApprovalStatus,
} from '../../types/gallery';
import {
  extractPagesFromImages,
  extractPagesFromPdfFile,
} from '../../utils/pdfBrochureLoader';
import {
  cropProductImageFromPage,
  findCategoryMatchForExtracted,
  findDuplicateGalleryProduct,
} from '../../data/initialGallery';
import {
  BrochureUploadProgressBar,
  BrochureUploadToast,
  BrochureUploadedNotice,
} from '../Common/BrochureUploadPopup';
import {
  DELETE_CIRCLE_BTN,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
} from '../../utils/cardTheme';

interface SmartBrochureUploadViewProps {
  brochures: Brochure[];
  categories: GalleryCategory[];
  existingProducts: GalleryProduct[];
  onCreateCategoryAndSubcategory: (
    mainName: string,
    subName: string
  ) => { categoryId: string; subcategoryId: string };
  onPublishExtractedProducts: (params: {
    savedBrochure: Brochure;
    draftsToProcess: ExtractedBrochureProductDraft[];
    isRevisionUpdate: boolean;
  }) => { createdCount: number; updatedCount: number };
  onCancelToGallery: () => void;
  onGoToCustomerShare: () => void;
}

interface RawAiExtractedItem {
  pageNumber?: number;
  productName?: string;
  productCode?: string;
  suggestedMainCategory?: string;
  suggestedSubcategory?: string;
  isNewCategorySuggested?: boolean;
  size?: string;
  colors?: string[];
  variety?: string;
  rate?: number | null;
  currency?: string;
  description?: string;
  cropBox?: { x: number; y: number; width: number; height: number };
  uncertainFields?: string[];
  confidenceNote?: string;
}

const WORKFLOW_STEPS = [
  { step: 1, title: 'Upload Brochure', desc: 'PDF, JPG, PNG or WEBP' },
  { step: 2, title: 'AI Extraction', desc: 'Crop photos & read specs' },
  { step: 3, title: 'Category Mapping', desc: 'Match or suggest new' },
  { step: 4, title: 'Review & Edit', desc: 'Verify uncertain fields' },
  { step: 5, title: 'Publish to Gallery', desc: 'Master catalogue & variants' },
  { step: 6, title: 'Share Collection', desc: 'WhatsApp, Email or PDF' },
];

export const SmartBrochureUploadView: React.FC<SmartBrochureUploadViewProps> = ({
  brochures,
  categories,
  existingProducts,
  onCreateCategoryAndSubcategory,
  onPublishExtractedProducts,
  onCancelToGallery,
  onGoToCustomerShare,
}) => {
  const [uploadMode, setUploadMode] = useState<'new' | 'revision'>('new');
  const [revisionBrochureId, setRevisionBrochureId] = useState<string>(
    () => brochures[0]?.id || ''
  );
  const [brochureTitle, setBrochureTitle] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [categoryHint, setCategoryHint] = useState('Ceramic Pots');
  const [uploadedPages, setUploadedPages] = useState<BrochurePage[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFileType, setUploadedFileType] = useState<'pdf' | 'images'>('pdf');
  const [isDragging, setIsDragging] = useState(false);

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [fileProgressText, setFileProgressText] = useState('');
  const [fileProgressPct, setFileProgressPct] = useState<number | null>(null);
  const [brochureUploadedNotice, setBrochureUploadedNotice] =
    useState<BrochureUploadedNotice | null>(null);
  const [isExtractingAi, setIsExtractingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!brochureUploadedNotice) return;
    const timer = window.setTimeout(() => setBrochureUploadedNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [brochureUploadedNotice]);

  const [drafts, setDrafts] = useState<ExtractedBrochureProductDraft[]>([]);
  const [reviewFilter, setReviewFilter] = useState<
    'all' | 'needs_review' | 'duplicates'
  >('all');
  const [inspectPageImageUrl, setInspectPageImageUrl] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<{
    createdCount: number;
    updatedCount: number;
  } | null>(null);

  const activeStep = useMemo(() => {
    if (publishResult) return 5;
    if (drafts.length > 0) return 4;
    if (isExtractingAi) return 2;
    return 1;
  }, [publishResult, drafts.length, isExtractingAi]);

  const supplierSuggestions = useMemo(() => {
    const names = new Set<string>(
      brochures.map((b) => b.supplierName).filter(Boolean)
    );
    existingProducts.forEach((p) =>
      p.supplierMappings?.forEach((m) => {
        if (m.supplierName) names.add(m.supplierName);
      })
    );
    return Array.from(names);
  }, [brochures, existingProducts]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAiError(null);
    setPublishResult(null);
    setIsLoadingFiles(true);
    setFileProgressPct(5);
    setFileProgressText('Reading uploaded brochure files...');

    try {
      const fileArray = Array.from(files);
      const pdfFiles = fileArray.filter(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
      );
      const imageFiles = fileArray.filter((f) => f.type.startsWith('image/'));

      const totalUnits = Math.max(1, pdfFiles.length + (imageFiles.length > 0 ? 1 : 0));
      let completedUnits = 0;
      const combinedPages: BrochurePage[] = [];

      if (pdfFiles.length > 0) {
        setUploadedFileType('pdf');
        for (const pdfFile of pdfFiles) {
          const baseUnit = completedUnits;
          const res = await extractPagesFromPdfFile(pdfFile, 16, (cur, tot, pct, stage) => {
            const innerPct =
              typeof pct === 'number'
                ? pct
                : Math.round((cur / Math.max(1, tot)) * 100);
            const overallPct = Math.min(
              99,
              Math.max(5, Math.round(((baseUnit + innerPct / 100) / totalUnits) * 100))
            );
            setFileProgressPct(overallPct);
            setFileProgressText(stage || `Rendering ${pdfFile.name} (Page ${cur} of ${tot})...`);
          });
          completedUnits += 1;
          const offset = combinedPages.length;
          res.pages.forEach((pg, idx) =>
            combinedPages.push({ ...pg, pageNumber: offset + idx + 1 })
          );
        }
        if (!brochureTitle.trim()) {
          setBrochureTitle(
            pdfFiles[0].name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ')
          );
        }
        setUploadedFileName(pdfFiles.map((f) => f.name).join(', '));
      }

      if (imageFiles.length > 0) {
        if (pdfFiles.length === 0) {
          setUploadedFileType('images');
          setUploadedFileName(imageFiles.map((f) => f.name).join(', '));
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
          setFileProgressPct(overallPct);
          setFileProgressText(
            cur > 0
              ? `Optimizing image sheet ${cur} of ${tot}...`
              : `Uploading ${tot} image sheet(s)...`
          );
        });
        const offset = combinedPages.length;
        imgPages.forEach((pg, idx) =>
          combinedPages.push({ ...pg, pageNumber: offset + idx + 1 })
        );
      }

      setUploadedPages(combinedPages);
      if (combinedPages.length > 0) {
        const displayName =
          pdfFiles.length > 0
            ? pdfFiles.map((f) => f.name).join(', ')
            : imageFiles.map((f) => f.name).join(', ');
        setFileProgressPct(100);
        setFileProgressText(
          `Uploaded ${combinedPages.length} page${combinedPages.length === 1 ? '' : 's'}`
        );
        setBrochureUploadedNotice({
          title: 'Brochure is uploaded',
          detail: `${displayName} · ${combinedPages.length} page${combinedPages.length === 1 ? '' : 's'} ready`,
        });
      } else {
        setFileProgressPct(null);
        setFileProgressText('');
      }
    } catch (err) {
      setFileProgressPct(null);
      setFileProgressText('');
      setAiError(
        err instanceof Error ? err.message : 'Failed to parse uploaded brochure files.'
      );
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleLoadExistingBrochurePages = () => {
    const existing = brochures.find((b) => b.id === revisionBrochureId);
    if (!existing) return;
    setUploadMode('revision');
    setBrochureTitle(existing.title);
    setSupplierName(existing.supplierName);
    setCategoryHint(existing.category);
    setUploadedFileName(existing.fileName || existing.title);
    setUploadedFileType(existing.fileType === 'images' ? 'images' : 'pdf');
    setUploadedPages(existing.pages.slice(0, 12));
    setDrafts([]);
    setPublishResult(null);
    setAiError(null);
  };

  const handleRunAiExtraction = async () => {
    if (uploadedPages.length === 0) return;
    setIsExtractingAi(true);
    setAiError(null);
    setPublishResult(null);

    try {
      const batchSize = 4;
      const allExtracted: RawAiExtractedItem[] = [];

      for (let i = 0; i < uploadedPages.length; i += batchSize) {
        const batch = uploadedPages.slice(i, i + batchSize);
        setFileProgressText(
          `AI scanning pages ${i + 1}–${Math.min(i + batchSize, uploadedPages.length)} of ${uploadedPages.length}...`
        );

        const response = await fetch('/api/gallery/extract-brochure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            supplierName: supplierName.trim() || 'Supplier',
            brochureTitle: brochureTitle.trim() || uploadedFileName || 'Supplier Catalogue',
            existingCategories: categories.map((c) => ({
              id: c.id,
              name: c.name,
              subcategories: c.subcategories.map((s) => ({ id: s.id, name: s.name })),
            })),
            pages: batch.map((pg) => ({
              pageNumber: pg.pageNumber,
              imageDataUrl: pg.imageUrl || '',
              textHints: pg.searchKeywords?.join(', ') || pg.title,
            })),
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'AI extraction request failed.');
        }

        if (Array.isArray(data.extractedProducts)) {
          allExtracted.push(...data.extractedProducts);
        }
      }

      if (allExtracted.length === 0) {
        setAiError(
          'AI completed scanning but did not detect distinct product entries on these pages. Try uploading clearer product catalogue pages.'
        );
        setIsExtractingAi(false);
        setFileProgressText('');
        return;
      }

      const builtDrafts: ExtractedBrochureProductDraft[] = [];
      for (let idx = 0; idx < allExtracted.length; idx++) {
        const raw = allExtracted[idx];
        const pageNum = Number(raw.pageNumber) || uploadedPages[0]?.pageNumber || 1;
        const pageObj =
          uploadedPages.find((p) => p.pageNumber === pageNum) || uploadedPages[0];
        const croppedImageDataUrl = pageObj?.imageUrl
          ? await cropProductImageFromPage(pageObj.imageUrl, raw.cropBox)
          : '';

        const mainSuggested = raw.suggestedMainCategory?.trim() || categoryHint || 'Indoor Plants';
        const subSuggested = raw.suggestedSubcategory?.trim() || '';
        const catMatch = findCategoryMatchForExtracted(
          mainSuggested,
          subSuggested,
          categories
        );

        const productName = (raw.productName || '').trim();
        const productCode = (raw.productCode || '').trim();
        const duplicate = findDuplicateGalleryProduct(
          { name: productName, code: productCode, size: raw.size },
          existingProducts
        );

        const uncertain = Array.isArray(raw.uncertainFields)
          ? raw.uncertainFields.map((x) => String(x))
          : [];
        if (!raw.size?.trim() && !uncertain.includes('size')) uncertain.push('size');
        if (raw.rate === null || raw.rate === undefined) {
          if (!uncertain.includes('rate')) uncertain.push('rate');
        }
        if (!productCode && !uncertain.includes('productCode')) {
          uncertain.push('productCode');
        }

        const hasRate = typeof raw.rate === 'number' && raw.rate > 0;
        const approvalStatus: ProductApprovalStatus =
          uncertain.length > 0 || !productName ? 'Needs Review' : 'Approved';

        builtDrafts.push({
          draftId: `draft-${Date.now()}-${idx}`,
          include: true,
          pageNumber: pageNum,
          croppedImageDataUrl,
          sourcePageImageUrl: pageObj?.imageUrl,
          cropBox: raw.cropBox,
          productName: productName || `Extracted Item ${idx + 1}`,
          productCode,
          suggestedMainCategory: mainSuggested,
          suggestedSubcategory: subSuggested,
          mappedCategoryId: catMatch.categoryId,
          mappedSubcategoryId: catMatch.subcategoryId,
          isNewCategorySuggested:
            Boolean(raw.isNewCategorySuggested) || !catMatch.matchedExact,
          size: (raw.size || '').trim(),
          colors: Array.isArray(raw.colors)
            ? raw.colors.map((c) => String(c).trim()).filter(Boolean)
            : [],
          variety: (raw.variety || '').trim(),
          supplierRate: hasRate ? Number(raw.rate) : null,
          currency: raw.currency || 'INR',
          retailRate: hasRate ? Math.round(Number(raw.rate) * 1.45) : null,
          wholesaleRate: hasRate ? Math.round(Number(raw.rate) * 1.25) : null,
          purchaseRate: hasRate ? Number(raw.rate) : null,
          gstPercent: mainSuggested.toLowerCase().includes('pot') ? 12 : 0,
          taxInclusive: true,
          description: (raw.description || '').trim(),
          uncertainFields: uncertain,
          confidenceNote: raw.confidenceNote,
          approvalStatus,
          matchedExistingProductId: duplicate?.product.id,
          duplicateReason: duplicate?.reason,
          duplicateAction: duplicate ? 'update_supplier_rate_only' : 'create_new',
        });
      }

      setDrafts(builtDrafts);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Failed during AI extraction.'
      );
    } finally {
      setIsExtractingAi(false);
      setFileProgressText('');
    }
  };

  const updateDraft = (
    draftId: string,
    patch: Partial<ExtractedBrochureProductDraft>
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, ...patch } : d))
    );
  };

  const filteredDrafts = useMemo(() => {
    if (reviewFilter === 'needs_review') {
      return drafts.filter(
        (d) => d.approvalStatus === 'Needs Review' || d.uncertainFields.length > 0
      );
    }
    if (reviewFilter === 'duplicates') {
      return drafts.filter((d) => Boolean(d.matchedExistingProductId));
    }
    return drafts;
  }, [drafts, reviewFilter]);

  const reviewStats = useMemo(() => {
    return {
      total: drafts.length,
      selected: drafts.filter((d) => d.include && d.duplicateAction !== 'skip').length,
      needsReview: drafts.filter(
        (d) => d.approvalStatus === 'Needs Review' || d.uncertainFields.length > 0
      ).length,
      duplicates: drafts.filter((d) => Boolean(d.matchedExistingProductId)).length,
    };
  }, [drafts]);

  const handlePublish = () => {
    const activeDrafts = drafts.filter(
      (d) => d.include && d.duplicateAction !== 'skip'
    );
    if (activeDrafts.length === 0) return;

    const existingRevision =
      uploadMode === 'revision'
        ? brochures.find((b) => b.id === revisionBrochureId)
        : undefined;

    const nextNum =
      brochures.reduce((max, b) => {
        const m = b.id.match(/BR-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;

    const savedBrochure: Brochure = existingRevision
      ? {
          ...existingRevision,
          title: brochureTitle.trim() || existingRevision.title,
          supplierName: supplierName.trim() || existingRevision.supplierName,
          category: categoryHint || existingRevision.category,
          pageCount: Math.max(existingRevision.pageCount, uploadedPages.length),
          totalCatalogueItems: Math.max(
            existingRevision.totalCatalogueItems,
            activeDrafts.length
          ),
          coverImage: uploadedPages[0]?.imageUrl || existingRevision.coverImage,
          uploadedAt: new Date().toISOString(),
          fileName: uploadedFileName || existingRevision.fileName,
          pages: uploadedPages.length > 0 ? uploadedPages : existingRevision.pages,
        }
      : {
          id: `BR-${String(nextNum).padStart(3, '0')}`,
          title:
            brochureTitle.trim() || uploadedFileName || `Supplier Catalogue ${nextNum}`,
          supplierName: supplierName.trim() || 'Supplier',
          category: categoryHint || 'Indoor Plants',
          description: `AI-extracted catalogue (${activeDrafts.length} verified items)`,
          status: 'Active',
          pageCount: uploadedPages.length,
          totalCatalogueItems: activeDrafts.length,
          coverImage: uploadedPages[0]?.imageUrl,
          uploadedAt: new Date().toISOString(),
          fileType: uploadedFileType,
          fileName: uploadedFileName,
          pages: uploadedPages,
        };

    const res = onPublishExtractedProducts({
      savedBrochure,
      draftsToProcess: activeDrafts,
      isRevisionUpdate: Boolean(existingRevision),
    });
    setPublishResult(res);
  };

  return (
    <div className="space-y-5">
      {/* 6-Step Brochure Processing Workflow Strip */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-[#ebe4d8]">
          <div>
            <h2 className="text-base font-extrabold text-[#1e1e24]">
              Smart Brochure Upload &amp; AI Product Extraction
            </h2>
            <p className="text-xs text-[#6b655e]">
              Upload supplier PDFs or images → AI crops photos &amp; extracts specs → verify uncertain fields → publish with separate supplier &amp; retail rates
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelToGallery}
            className={`${NEUTRAL_PILL_BTN} self-start sm:self-auto`}
          >
            Back to Gallery
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          {WORKFLOW_STEPS.map((st) => {
            const isCurrent = activeStep === st.step;
            const isDone = activeStep > st.step;
            return (
              <div
                key={st.step}
                className={`p-3 rounded-[20px] transition-colors ${
                  isCurrent
                    ? PASTEL_KPI_THEMES.cream.card
                    : isDone
                    ? PASTEL_KPI_THEMES.mint.card
                    : 'bg-[#fdfbf8] border border-[#ebe4d8]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-extrabold text-[#1e1e24]">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-[#1d5235] text-white'
                        : isCurrent
                        ? 'bg-[#111115] text-white'
                        : 'bg-white border border-[#ebe4d8] text-[#57534e]'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : st.step}
                  </span>
                  <span className="truncate">{st.title}</span>
                </div>
                <div className="text-[10px] text-[#6b655e] mt-1 pl-6.5 truncate">
                  {st.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1 & 2: Brochure Upload & AI Trigger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-1.5 bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
            <button
              type="button"
              onClick={() => setUploadMode('new')}
              className={`py-2 rounded-lg font-bold transition-colors ${
                uploadMode === 'new'
                  ? 'bg-[#1e1e24] text-white'
                  : 'text-[#57534e]'
              }`}
            >
              New Supplier Brochure
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('revision')}
              className={`py-2 rounded-lg font-bold transition-colors ${
                uploadMode === 'revision'
                  ? 'bg-[#1e1e24] text-white'
                  : 'text-[#57534e]'
              }`}
            >
              Re-upload / Revision
            </button>
          </div>

          {uploadMode === 'revision' && (
            <div className="p-3 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2">
              <label className="text-[10px] font-bold text-[#78716c] uppercase block">
                Select Existing Brochure to Update or Scan
              </label>
              <div className="flex gap-2">
                <select
                  value={revisionBrochureId}
                  onChange={(e) => setRevisionBrochureId(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold outline-none"
                >
                  {brochures.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} · {b.title} ({b.supplierName})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleLoadExistingBrochurePages}
                  className="px-3 py-2 rounded-full bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] font-bold whitespace-nowrap"
                >
                  Load Pages
                </button>
              </div>
              <p className="text-[10px] text-[#78716c]">
                Re-uploads update supplier rates &amp; source pages while preserving verified retail &amp; wholesale selling prices.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">
                Supplier Name *
              </label>
              <input
                type="text"
                list="gn-supplier-suggestions"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Supplier A, TerraStone"
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              />
              <datalist id="gn-supplier-suggestions">
                {supplierSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">
                Default Category Hint
              </label>
              <select
                value={categoryHint}
                onChange={(e) => setCategoryHint(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-medium outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#78716c] uppercase">
              Brochure / Catalogue Title
            </label>
            <input
              type="text"
              value={brochureTitle}
              onChange={(e) => setBrochureTitle(e.target.value)}
              placeholder="e.g. Premium Ceramic Planters 2026"
              className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
            />
          </div>

          {/* Drag-and-Drop Multi-File Uploader */}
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
            className={`block p-5 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-emerald-700 bg-emerald-50'
                : 'border-[#d8cfc2] bg-[#faf7f2] hover:bg-[#f4efe8]'
            }`}
          >
            <Upload className="w-6 h-6 mx-auto text-[#57534e] mb-2" />
            <div className="font-bold text-[#262422]">
              Drop multiple PDF brochures or JPG / PNG / WEBP images
            </div>
            <div className="text-[11px] text-[#78716c] mt-0.5">
              Or click to browse files · Renders pages &amp; extracts individual products
            </div>
            <input
              type="file"
              multiple
              accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
          </label>

          <BrochureUploadToast
            notice={brochureUploadedNotice}
            onClose={() => setBrochureUploadedNotice(null)}
          />

          <BrochureUploadProgressBar
            percent={fileProgressPct}
            label={isLoadingFiles || fileProgressPct === 100 ? fileProgressText : null}
          />

          {isExtractingAi && fileProgressText && (
            <div className="p-3 rounded-xl bg-[#f8ecd0]/70 border border-[#e7d3a3] text-[#3c2a1d] font-bold flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>{fileProgressText}</span>
            </div>
          )}

          {aiError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={uploadedPages.length === 0 || isExtractingAi || isLoadingFiles}
            onClick={handleRunAiExtraction}
            className="w-full py-3 rounded-full bg-[#111115] hover:bg-black disabled:opacity-45 text-white font-extrabold flex items-center justify-center gap-2 shadow-2xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {isExtractingAi
                ? 'Extracting Products with AI...'
                : `Extract Products (${uploadedPages.length} page${
                    uploadedPages.length === 1 ? '' : 's'
                  } loaded)`}
            </span>
          </button>
        </div>

        {/* Uploaded Pages Strip Preview */}
        <div className="lg:col-span-7 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
            <div>
              <h3 className="text-sm font-extrabold text-[#262422]">
                Source Brochure Pages ({uploadedPages.length})
              </h3>
              <p className="text-[11px] text-[#78716c]">
                {uploadedFileName || 'Upload PDF/images or load an existing catalogue to preview pages before AI extraction'}
              </p>
            </div>
            {uploadedPages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUploadedPages([]);
                  setDrafts([]);
                  setUploadedFileName('');
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold"
              >
                Clear Pages
              </button>
            )}
          </div>

          {uploadedPages.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-80 overflow-y-auto pr-1">
              {uploadedPages.map((pg) => (
                <div
                  key={pg.pageNumber}
                  onClick={() => pg.imageUrl && setInspectPageImageUrl(pg.imageUrl)}
                  className="rounded-xl border border-[#ece5db] bg-[#faf7f2] overflow-hidden cursor-pointer hover:border-[#1e1e24] transition-colors"
                >
                  <div className="aspect-[4/3] bg-white overflow-hidden">
                    {pg.imageUrl ? (
                      <img
                        src={pg.imageUrl}
                        alt={`Page ${pg.pageNumber}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#78716c]">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <span className="font-bold text-[#262422] truncate">
                      Page {pg.pageNumber}
                    </span>
                    <Eye className="w-3.5 h-3.5 text-[#78716c] shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-[#78716c] space-y-2">
              <FileText className="w-8 h-8 mx-auto opacity-45" />
              <div className="font-semibold text-[#262422]">
                No brochure pages loaded yet
              </div>
              <div className="text-[11px]">
                Drop a supplier PDF/image sheet on the left, or switch to Re-upload / Revision and click Load Pages.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Step 3, 4 & 5: Editable Extraction Review & Verification Screen */}
      {drafts.length > 0 && (
        <div className={`${SECTION_CARD} text-xs`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#262422]">
                Extraction Review &amp; Verification Table ({reviewStats.total} detected)
              </h3>
              <p className="text-[11px] text-[#78716c]">
                Fields marked Needs Verification were missing or uncertain in the brochure — edit values, resolve duplicates, and approve before publishing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    reviewFilter === 'all' ? 'bg-[#1e1e24] text-white' : 'text-[#57534e]'
                  }`}
                >
                  All ({reviewStats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('needs_review')}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    reviewFilter === 'needs_review'
                      ? 'bg-amber-700 text-white'
                      : 'text-amber-900'
                  }`}
                >
                  Needs Verification ({reviewStats.needsReview})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('duplicates')}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    reviewFilter === 'duplicates'
                      ? 'bg-[#1e1e24] text-white'
                      : 'text-[#57534e]'
                  }`}
                >
                  Duplicates ({reviewStats.duplicates})
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDrafts((prev) =>
                    prev.map((d) => ({ ...d, approvalStatus: 'Approved' }))
                  )
                }
                className={NEUTRAL_PILL_BTN}
              >
                Approve All
              </button>

              <button
                type="button"
                disabled={reviewStats.selected === 0}
                onClick={handlePublish}
                className={`${MINT_PILL_BTN} py-2 px-4 text-xs disabled:opacity-45 flex items-center gap-1.5`}
              >
                <Check className="w-4 h-4" />
                <span>Publish Selected ({reviewStats.selected}) to Gallery</span>
              </button>
            </div>
          </div>

          {publishResult && (
            <div className="p-4 rounded-2xl bg-[#dff5e6] border border-[#b9e6c7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#184b2c]">
              <div>
                <div className="font-extrabold text-sm">
                  Published to Product Gallery!
                </div>
                <div className="text-xs">
                  Created {publishResult.createdCount} new product(s) and updated{' '}
                  {publishResult.updatedCount} existing product supplier mapping(s) with preserved selling prices.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onCancelToGallery}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#184b2c] font-bold border border-[#b9e6c7]"
                >
                  View in Product Gallery
                </button>
                <button
                  type="button"
                  onClick={onGoToCustomerShare}
                  className="px-3.5 py-2 rounded-xl bg-[#1e1e24] text-white font-bold flex items-center gap-1"
                >
                  <span>Share with Customers</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Editable Product Cards / Rows */}
          <div className="space-y-3">
            {filteredDrafts.map((draft) => {
              const matchedCat = categories.find(
                (c) => c.id === draft.mappedCategoryId
              );
              const existingMatch = draft.matchedExistingProductId
                ? existingProducts.find((p) => p.id === draft.matchedExistingProductId)
                : undefined;

              return (
                <div
                  key={draft.draftId}
                  className={`space-y-3 ${
                    !draft.include || draft.duplicateAction === 'skip'
                      ? 'rounded-[20px] p-4 bg-stone-50 border border-stone-200 opacity-60'
                      : draft.uncertainFields.length > 0
                      ? 'rounded-[20px] p-4 bg-[#fbf3e1]/60 border border-[#f0e0be]'
                      : SUB_CARD
                  }`}
                >
                  {/* Top Bar: Include toggle, Source Page, Uncertain fields alert, Duplicate resolution */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ece5db]/70">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="flex items-center gap-2 font-extrabold text-[#262422] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.include}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { include: e.target.checked })
                          }
                          className="accent-emerald-700"
                        />
                        <span>Source: Page {draft.pageNumber}</span>
                      </label>

                      {draft.uncertainFields.length > 0 && (
                        <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Verify: {draft.uncertainFields.join(', ')}
                        </span>
                      )}

                      {existingMatch && (
                        <span className="text-[11px] font-bold text-indigo-900 bg-indigo-100 px-2 py-0.5 rounded-lg">
                          Duplicate: {draft.duplicateReason}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {existingMatch && (
                        <select
                          value={draft.duplicateAction}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              duplicateAction: e.target
                                .value as DuplicateResolutionAction,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-white font-bold text-[11px] text-indigo-950 outline-none"
                        >
                          <option value="update_supplier_rate_only">
                            Update Supplier Rate Only (Keep Selling Prices)
                          </option>
                          <option value="create_new">Create Separate New Product</option>
                          <option value="skip">Skip Duplicate</option>
                        </select>
                      )}

                      <select
                        value={draft.approvalStatus}
                        onChange={(e) =>
                          updateDraft(draft.draftId, {
                            approvalStatus: e.target.value as ProductApprovalStatus,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg border border-[#ece5db] bg-white font-bold text-[11px] outline-none"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Needs Review">Needs Review</option>
                        <option value="Approved">Approved</option>
                        <option value="Published">Published</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setDrafts((prev) =>
                            prev.filter((x) => x.draftId !== draft.draftId)
                          )
                        }
                        className={DELETE_CIRCLE_BTN}
                        title="Remove row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Main Editable Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                    {/* Cropped Image + Page Inspection */}
                    <div className="md:col-span-2 space-y-1.5">
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#ece5db]">
                        {draft.croppedImageDataUrl ? (
                          <img
                            src={draft.croppedImageDataUrl}
                            alt={draft.productName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#78716c]">
                            No crop
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        {draft.sourcePageImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectPageImageUrl(draft.sourcePageImageUrl || null)
                            }
                            className="font-bold text-[#262422] hover:underline"
                          >
                            View Page {draft.pageNumber}
                          </button>
                        )}
                        <label className="font-bold text-emerald-800 hover:underline cursor-pointer">
                          Replace
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                updateDraft(draft.draftId, {
                                  croppedImageDataUrl: reader.result as string,
                                });
                              };
                              reader.readAsDataURL(file);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Product Details */}
                    <div className="md:col-span-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          value={draft.productName}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { productName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Product Code / SKU
                          {draft.uncertainFields.includes('productCode') && (
                            <span className="text-amber-700 ml-1">· Check</span>
                          )}
                        </label>
                        <input
                          type="text"
                          value={draft.productCode}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { productCode: e.target.value })
                          }
                          placeholder="Missing — enter SKU"
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white outline-none ${
                            draft.uncertainFields.includes('productCode') &&
                            !draft.productCode
                              ? 'border-amber-400'
                              : 'border-[#ece5db]'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Main Category
                        </label>
                        <select
                          value={draft.mappedCategoryId}
                          onChange={(e) => {
                            const nextCat = categories.find(
                              (c) => c.id === e.target.value
                            );
                            updateDraft(draft.draftId, {
                              mappedCategoryId: e.target.value,
                              mappedSubcategoryId: nextCat?.subcategories[0]?.id || '',
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Subcategory
                        </label>
                        <select
                          value={draft.mappedSubcategoryId}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              mappedSubcategoryId: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        >
                          {(matchedCat?.subcategories || []).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {draft.isNewCategorySuggested && (
                        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#f8ecd0]/60 border border-[#e7d3a3]">
                          <span className="text-[11px] font-semibold text-[#3c2a1d]">
                            AI suggested category:{' '}
                            <strong>
                              {draft.suggestedMainCategory}
                              {draft.suggestedSubcategory
                                ? ` / ${draft.suggestedSubcategory}`
                                : ''}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const created = onCreateCategoryAndSubcategory(
                                draft.suggestedMainCategory,
                                draft.suggestedSubcategory
                              );
                              updateDraft(draft.draftId, {
                                mappedCategoryId: created.categoryId,
                                mappedSubcategoryId: created.subcategoryId,
                                isNewCategorySuggested: false,
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#1e1e24] text-white text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Create &amp; Map Category</span>
                          </button>
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Size / Dimensions
                          {draft.uncertainFields.includes('size') && (
                            <span className="text-amber-700 ml-1">· Check</span>
                          )}
                        </label>
                        <input
                          type="text"
                          value={draft.size}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { size: e.target.value })
                          }
                          placeholder='e.g. 12 inch / 8"'
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white outline-none ${
                            draft.uncertainFields.includes('size') && !draft.size
                              ? 'border-amber-400'
                              : 'border-[#ece5db]'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Colors (comma separated)
                        </label>
                        <input
                          type="text"
                          value={draft.colors.join(', ')}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              colors: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="White, Black, Green"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Variety / Model
                        </label>
                        <input
                          type="text"
                          value={draft.variety}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { variety: e.target.value })
                          }
                          placeholder="Enter variety/model"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Supplier Rate ({draft.currency || 'INR'})
                          {draft.uncertainFields.includes('rate') && (
                            <span className="text-amber-700 ml-1">· Check</span>
                          )}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.supplierRate ?? ''}
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : null;
                            updateDraft(draft.draftId, {
                              supplierRate: val,
                              purchaseRate: val,
                            });
                          }}
                          placeholder="Missing in brochure"
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white tabular-nums outline-none ${
                            draft.uncertainFields.includes('rate') &&
                            !draft.supplierRate
                              ? 'border-amber-400'
                              : 'border-[#ece5db]'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Retail Rate (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.retailRate ?? ''}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              retailRate: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="Selling price"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Wholesale Rate (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.wholesaleRate ?? ''}
                          onChange={(e) =>
                            updateDraft(draft.draftId, {
                              wholesaleRate: e.target.value
                                ? Number(e.target.value)
                                : null,
                            })
                          }
                          placeholder="Wholesale rate"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          GST % &amp; Tax Basis
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={28}
                            value={draft.gstPercent}
                            onChange={(e) =>
                              updateDraft(draft.draftId, {
                                gstPercent: Number(e.target.value || 0),
                              })
                            }
                            className="w-16 px-2 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                          />
                          <select
                            value={draft.taxInclusive ? 'inc' : 'exc'}
                            onChange={(e) =>
                              updateDraft(draft.draftId, {
                                taxInclusive: e.target.value === 'inc',
                              })
                            }
                            className="flex-1 px-2 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                          >
                            <option value="inc">Tax Inclusive</option>
                            <option value="exc">Tax Exclusive</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Description / Note
                        </label>
                        <input
                          type="text"
                          value={draft.description}
                          onChange={(e) =>
                            updateDraft(draft.draftId, { description: e.target.value })
                          }
                          placeholder={draft.confidenceNote || 'Product notes...'}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Source Page Inspection Modal */}
      {inspectPageImageUrl && (
        <div
          onClick={() => setInspectPageImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-[#ece5db] max-w-4xl w-full max-h-[90vh] overflow-auto p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#262422]">
                Source Brochure Page Preview
              </span>
              <button
                type="button"
                onClick={() => setInspectPageImageUrl(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={inspectPageImageUrl}
              alt="Source brochure page"
              referrerPolicy="no-referrer"
              className="w-full rounded-xl border border-[#ece5db]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
