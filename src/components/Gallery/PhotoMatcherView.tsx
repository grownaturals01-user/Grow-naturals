import React, { useMemo, useState } from 'react';
import {
  Upload,
  Sparkles,
  CheckCircle2,
  Images,
  Trash2,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import {
  GalleryCategory,
  GalleryProduct,
  GalleryProductImage,
} from '../../types/gallery';
import { matchPhotoToExistingProducts } from '../../data/initialProductOperations';
import { formatRupee } from '../../utils/formatters';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  SECTION_CARD,
  SUB_CARD,
} from '../../utils/cardTheme';

interface PhotoMatcherViewProps {
  products: GalleryProduct[];
  categories: GalleryCategory[];
  onAttachPhotosToProducts: (
    attachments: Array<{
      productId: string;
      image: GalleryProductImage;
      categoryId?: string;
      subcategoryId?: string;
      publishNow?: boolean;
    }>
  ) => void;
  onBackToGallery: () => void;
}

interface PendingPhotoDraft {
  draftId: string;
  fileName: string;
  dataUrl: string;
  caption: string;
  selectedProductId: string;
  matchReason: string;
  matchScore: number;
  setAsCover: boolean;
  publishNow: boolean;
  overrideCategoryId: string;
  overrideSubcategoryId: string;
  isAiIdentifying?: boolean;
}

function readCompressedPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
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
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export const PhotoMatcherView: React.FC<PhotoMatcherViewProps> = ({
  products,
  categories,
  onAttachPhotosToProducts,
  onBackToGallery,
}) => {
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhotoDraft[]>([]);
  const [focusedProductId, setFocusedProductId] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [attachedNotice, setAttachedNotice] = useState<string | null>(null);

  const productsMissingPhotos = useMemo(
    () => products.filter((p) => p.images.length === 0),
    [products]
  );

  const handleFilesAdded = async (
    files: FileList | null,
    forcedTargetProductId?: string
  ) => {
    if (!files || files.length === 0) return;
    setAiError(null);
    setAttachedNotice(null);

    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const newDrafts: PendingPhotoDraft[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const dataUrl = await readCompressedPhoto(file);
      const cleanCaption = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      let targetProdId = forcedTargetProductId || focusedProductId || '';
      let reason = 'Pre-selected product';
      let score = 100;

      if (!targetProdId) {
        const candidates = matchPhotoToExistingProducts(cleanCaption, products);
        const top = candidates[0];
        if (top && top.score > 0) {
          targetProdId = top.productId;
          reason = top.reason;
          score = top.score;
        } else if (productsMissingPhotos[0]) {
          targetProdId = productsMissingPhotos[0].id;
          reason = 'Needs photo (confirm or change match)';
          score = 20;
        } else if (products[0]) {
          targetProdId = products[0].id;
          reason = 'Manual selection required';
          score = 0;
        }
      }

      const matchedProd = products.find((p) => p.id === targetProdId);

      newDrafts.push({
        draftId: `pm-${Date.now()}-${i}`,
        fileName: file.name,
        dataUrl,
        caption: cleanCaption || matchedProd?.name || 'Product Photo',
        selectedProductId: targetProdId,
        matchReason: reason,
        matchScore: score,
        setAsCover: matchedProd ? matchedProd.images.length === 0 : true,
        publishNow: Boolean(matchedProd?.isHidden),
        overrideCategoryId: matchedProd?.categoryId || categories[0]?.id || '',
        overrideSubcategoryId:
          matchedProd?.subcategoryId || categories[0]?.subcategories[0]?.id || '',
      });
    }

    setPendingPhotos((prev) => [...newDrafts, ...prev]);
  };

  const handleAiIdentifyDraft = async (draftId: string) => {
    const target = pendingPhotos.find((d) => d.draftId === draftId);
    if (!target) return;

    setAiError(null);
    setPendingPhotos((prev) =>
      prev.map((d) =>
        d.draftId === draftId ? { ...d, isAiIdentifying: true } : d
      )
    );

    try {
      const response = await fetch('/api/gallery/identify-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: target.dataUrl,
          fileName: target.fileName,
          existingProducts: products.map((p) => ({
            id: p.id,
            name: p.name,
            sku: p.sku,
            size: p.size,
            variety: p.variety,
            availableColors: p.availableColors,
            imageCount: p.images.length,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'AI photo matching failed.');
      }

      const m = data.match || {};
      const matchedId = products.some((p) => p.id === m.matchedProductId)
        ? String(m.matchedProductId)
        : target.selectedProductId;
      const matchedProd = products.find((p) => p.id === matchedId);

      setPendingPhotos((prev) =>
        prev.map((d) =>
          d.draftId === draftId
            ? {
                ...d,
                isAiIdentifying: false,
                selectedProductId: matchedId,
                matchScore: Number(m.confidence) || 80,
                matchReason:
                  m.reason ||
                  (m.detectedLabelOrName
                    ? `AI Vision: ${m.detectedLabelOrName}`
                    : 'AI Vision Match'),
                caption: m.detectedLabelOrName || d.caption,
                overrideCategoryId:
                  matchedProd?.categoryId || d.overrideCategoryId,
                overrideSubcategoryId:
                  matchedProd?.subcategoryId || d.overrideSubcategoryId,
                setAsCover: matchedProd ? matchedProd.images.length === 0 : d.setAsCover,
              }
            : d
        )
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Failed to run AI Vision match.'
      );
      setPendingPhotos((prev) =>
        prev.map((d) =>
          d.draftId === draftId ? { ...d, isAiIdentifying: false } : d
        )
      );
    }
  };

  const handleConfirmAttachAll = () => {
    if (pendingPhotos.length === 0) return;

    const payload = pendingPhotos
      .filter((d) => d.selectedProductId)
      .map((d, idx) => ({
        productId: d.selectedProductId,
        image: {
          id: `img-match-${Date.now()}-${idx}`,
          dataUrl: d.dataUrl,
          caption: d.caption.trim() || 'Product Photo',
          isCover: d.setAsCover,
        },
        categoryId: d.overrideCategoryId,
        subcategoryId: d.overrideSubcategoryId,
        publishNow: d.publishNow,
      }));

    onAttachPhotosToProducts(payload);
    setPendingPhotos([]);
    setFocusedProductId('');
    setAttachedNotice(
      `Attached ${payload.length} photo(s) to existing master products without creating duplicates.`
    );
  };

  return (
    <div className="space-y-5">
      {attachedNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs font-bold text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{attachedNotice}</span>
          </div>
          <button
            type="button"
            onClick={onBackToGallery}
            className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold whitespace-nowrap"
          >
            View in Product Gallery
          </button>
        </div>
      )}

      {/* Products Waiting for Photos */}
      <div className={SECTION_CARD}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#1e1e24]">
              Products Created Without Images ({productsMissingPhotos.length})
            </h2>
            <p className="text-xs text-[#6b655e]">
              Created from supplier invoices · Click a product to upload photos directly, or drop photos below to auto-match by code, name, size &amp; variety.
            </p>
          </div>
        </div>

        {productsMissingPhotos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {productsMissingPhotos.map((prod) => {
              const cat = categories.find((c) => c.id === prod.categoryId);
              const sub = cat?.subcategories.find((s) => s.id === prod.subcategoryId);
              const isTarget = focusedProductId === prod.id;
              return (
                <div
                  key={prod.id}
                  onClick={() => setFocusedProductId(isTarget ? '' : prod.id)}
                  className={`transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isTarget
                      ? 'rounded-[20px] p-4 bg-[#fbf3e1] border border-[#e3c894] shadow-2xs'
                      : SUB_CARD
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-extrabold text-[#1e1e24] truncate">
                      {prod.name} – {prod.sku}
                    </div>
                    <div className="text-[11px] text-[#57534e]">
                      {cat?.name || 'Uncategorized'}
                      {sub ? ` · ${sub.name}` : ''}
                      {prod.size ? ` · ${prod.size}` : ''}
                    </div>
                    <div className="text-[11px] font-semibold text-[#78716c] tabular-nums">
                      Retail {formatRupee(prod.retailRate ?? prod.price ?? 0)} · Wholesale{' '}
                      {formatRupee(prod.wholesaleRate ?? 0)}
                      {prod.isHidden ? ' · Hidden' : ''}
                    </div>
                  </div>
                  <label
                    onClick={(e) => e.stopPropagation()}
                    className={`${DARK_CTA_PILL} py-1.5 px-3 text-[11px] cursor-pointer shrink-0`}
                  >
                    + Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleFilesAdded(e.target.files, prod.id)}
                      className="hidden"
                    />
                  </label>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-4 px-3 rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] text-xs text-[#57534e] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1d5235]" />
            <span>All current master products already have at least one image. You can still upload additional photos below to attach to any existing product.</span>
          </div>
        )}
      </div>

      {/* Bulk Photo Dropzone */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#1e1e24]">
              Upload Product Photos &amp; Match to Existing Products
            </h2>
            <p className="text-xs text-[#78716c]">
              Attach multiple photos to existing products without recreating them
            </p>
          </div>
          {focusedProductId && (
            <span className="text-xs font-bold text-[#1e1e24]">
              Target locked:{' '}
              {products.find((p) => p.id === focusedProductId)?.name || focusedProductId}
            </span>
          )}
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesAdded(e.dataTransfer.files);
          }}
          className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-emerald-600 bg-emerald-50/40'
              : 'border-[#d8cec0] bg-[#faf7f2] hover:bg-[#f4efe7]'
          }`}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFilesAdded(e.target.files)}
            className="hidden"
          />
          <Upload className="w-7 h-7 text-[#57534e] mb-2" />
          <div className="text-xs font-extrabold text-[#1e1e24]">
            Drop product photos here or click to select multiple images
          </div>
          <div className="text-[11px] text-[#78716c] mt-0.5">
            Automatically matches by filename, SKU/code, name, size &amp; variety — or run AI Vision Match per photo
          </div>
        </label>

        {aiError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{aiError}</span>
          </div>
        )}

        {/* Pending Matched Photos Review Queue */}
        {pendingPhotos.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#1e1e24]">
                Confirm Photo Matches ({pendingPhotos.length})
              </span>
              <button
                type="button"
                onClick={handleConfirmAttachAll}
                className={`${MINT_PILL_BTN} py-2 px-4 text-xs flex items-center gap-1.5`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm &amp; Attach {pendingPhotos.length} Photo(s)</span>
              </button>
            </div>

            <div className="space-y-3">
              {pendingPhotos.map((draft) => {
                const matchedProd = products.find(
                  (p) => p.id === draft.selectedProductId
                );
                const selectedCat = categories.find(
                  (c) => c.id === draft.overrideCategoryId
                );

                return (
                  <div
                    key={draft.draftId}
                    className={`${SUB_CARD} grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center text-xs`}
                  >
                    {/* Thumbnail */}
                    <div className="md:col-span-2">
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#ece5db]">
                        <img
                          src={draft.dataUrl}
                          alt={draft.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-[10px] text-[#78716c] truncate mt-1">
                        {draft.fileName}
                      </div>
                    </div>

                    {/* Matching Controls */}
                    <div className="md:col-span-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-[#57534e]">
                            Matched Existing Product
                          </label>
                          <span className="text-[10px] font-semibold text-emerald-800">
                            {draft.matchReason}
                          </span>
                        </div>
                        <select
                          value={draft.selectedProductId}
                          onChange={(e) => {
                            const p = products.find((x) => x.id === e.target.value);
                            setPendingPhotos((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId
                                  ? {
                                      ...d,
                                      selectedProductId: e.target.value,
                                      overrideCategoryId:
                                        p?.categoryId || d.overrideCategoryId,
                                      overrideSubcategoryId:
                                        p?.subcategoryId || d.overrideSubcategoryId,
                                      setAsCover: p ? p.images.length === 0 : d.setAsCover,
                                      matchReason: 'Confirmed by admin',
                                    }
                                  : d
                              )
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold outline-none"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.sku} · {p.size || 'Std'}) — {p.images.length}{' '}
                              photo(s)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#57534e]">
                          Category
                        </label>
                        <select
                          value={draft.overrideCategoryId}
                          onChange={(e) => {
                            const nextCat = categories.find(
                              (c) => c.id === e.target.value
                            );
                            setPendingPhotos((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId
                                  ? {
                                      ...d,
                                      overrideCategoryId: e.target.value,
                                      overrideSubcategoryId:
                                        nextCat?.subcategories[0]?.id || '',
                                    }
                                  : d
                              )
                            );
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
                        <label className="text-[10px] font-bold text-[#57534e]">
                          Subcategory
                        </label>
                        <select
                          value={draft.overrideSubcategoryId}
                          onChange={(e) =>
                            setPendingPhotos((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId
                                  ? { ...d, overrideSubcategoryId: e.target.value }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        >
                          {(selectedCat?.subcategories || []).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#57534e]">
                          Photo Caption
                        </label>
                        <input
                          type="text"
                          value={draft.caption}
                          onChange={(e) =>
                            setPendingPhotos((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId
                                  ? { ...d, caption: e.target.value }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-3">
                        <label className="flex items-center gap-1.5 font-semibold text-[#262422] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.setAsCover}
                            onChange={(e) =>
                              setPendingPhotos((prev) =>
                                prev.map((d) =>
                                  d.draftId === draft.draftId
                                    ? { ...d, setAsCover: e.target.checked }
                                    : d
                                )
                              )
                            }
                            className="accent-[#1e1e24]"
                          />
                          <span>Set as cover image</span>
                        </label>
                        <label className="flex items-center gap-1.5 font-semibold text-[#262422] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.publishNow}
                            onChange={(e) =>
                              setPendingPhotos((prev) =>
                                prev.map((d) =>
                                  d.draftId === draft.draftId
                                    ? { ...d, publishNow: e.target.checked }
                                    : d
                                )
                              )
                            }
                            className="accent-emerald-700"
                          />
                          <span>Publish {matchedProd?.name || 'product'} to Gallery</span>
                        </label>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          disabled={draft.isAiIdentifying}
                          onClick={() => handleAiIdentifyDraft(draft.draftId)}
                          className={`${NEUTRAL_PILL_BTN} flex items-center gap-1 disabled:opacity-60`}
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#7c6131]" />
                          <span>
                            {draft.isAiIdentifying ? 'Matching...' : 'AI Vision Match'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingPhotos((prev) =>
                              prev.filter((d) => d.draftId !== draft.draftId)
                            )
                          }
                          className={DELETE_CIRCLE_BTN}
                          title="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
