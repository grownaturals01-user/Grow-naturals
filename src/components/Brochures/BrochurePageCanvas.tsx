import React, { useEffect, useRef, useState } from 'react';
import { Crop, MousePointerClick, Sparkles } from 'lucide-react';
import {
  BrochureHotspot,
  BrochurePage,
  BrochureSelection,
  SelectionBoxRect,
} from '../../types/brochures';

interface BrochurePageCanvasProps {
  brochureTitle: string;
  supplierName: string;
  page: BrochurePage;
  zoom: number;
  interactionMode: 'hotspot' | 'draw';
  activeSelectionBox: SelectionBoxRect | null;
  activeHotspotId?: string | null;
  savedSelectionsOnPage: BrochureSelection[];
  onRegionSelected: (
    box: SelectionBoxRect,
    croppedDataUrl: string,
    hotspot?: BrochureHotspot
  ) => void;
}

/**
 * Crops a normalized 0..100 rectangle from a loaded HTMLImageElement or canvas fallback.
 */
export function cropImageRegionToDataUrl(
  img: HTMLImageElement,
  box: SelectionBoxRect
): string {
  const natW = img.naturalWidth || 1000;
  const natH = img.naturalHeight || 750;
  const sx = Math.max(0, Math.round((box.x / 100) * natW));
  const sy = Math.max(0, Math.round((box.y / 100) * natH));
  const sw = Math.max(24, Math.min(natW - sx, Math.round((box.width / 100) * natW)));
  const sh = Math.max(24, Math.min(natH - sy, Math.round((box.height / 100) * natH)));

  const canvas = document.createElement('canvas');
  const maxOut = 480;
  const scale = Math.min(1, maxOut / Math.max(sw, sh));
  canvas.width = Math.max(80, Math.round(sw * scale));
  canvas.height = Math.max(80, Math.round(sh * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

export const BrochurePageCanvas: React.FC<BrochurePageCanvasProps> = ({
  brochureTitle,
  supplierName,
  page,
  zoom,
  interactionMode,
  activeSelectionBox,
  activeHotspotId,
  savedSelectionsOnPage,
  onRegionSelected,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setImageLoaded(false);
    setDragStart(null);
    setDragCurrent(null);
  }, [page.pageNumber, page.imageUrl]);

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (interactionMode !== 'draw') return;
    if ((e.target as HTMLElement).closest('[data-hotspot-btn="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDragStart(pt);
    setDragCurrent(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    setDragCurrent(getNormalizedPoint(e.clientX, e.clientY));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart || !dragCurrent) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.abs(dragCurrent.x - dragStart.x);
    const height = Math.abs(dragCurrent.y - dragStart.y);

    setDragStart(null);
    setDragCurrent(null);

    // Require minimum 4% x 4% box to avoid accidental clicks registering as empty boxes
    if (width < 4 || height < 4) return;

    const box: SelectionBoxRect = {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      width: Math.round(width * 10) / 10,
      height: Math.round(height * 10) / 10,
    };

    const cropped =
      imgRef.current && imageLoaded
        ? cropImageRegionToDataUrl(imgRef.current, box)
        : page.imageUrl || '';

    // Check if drawn area overlaps center of a known hotspot for convenience autofill
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const matchedHotspot = page.hotspots.find(
      (hs) => cx >= hs.x && cx <= hs.x + hs.width && cy >= hs.y && cy <= hs.y + hs.height
    );

    onRegionSelected(box, cropped, matchedHotspot);
  };

  const handleHotspotClick = (hs: BrochureHotspot) => {
    const box: SelectionBoxRect = {
      x: hs.x,
      y: hs.y,
      width: hs.width,
      height: hs.height,
    };
    const cropped =
      imgRef.current && imageLoaded
        ? cropImageRegionToDataUrl(imgRef.current, box)
        : page.imageUrl || '';
    onRegionSelected(box, cropped, hs);
  };

  const liveDragRect: SelectionBoxRect | null =
    dragStart && dragCurrent
      ? {
          x: Math.min(dragStart.x, dragCurrent.x),
          y: Math.min(dragStart.y, dragCurrent.y),
          width: Math.abs(dragCurrent.x - dragStart.x),
          height: Math.abs(dragCurrent.y - dragStart.y),
        }
      : null;

  const baseWidthPx = 760;
  const scaledWidthPx = Math.round((baseWidthPx * zoom) / 100);

  return (
    <div className="w-full overflow-auto bg-[#faf7f2] rounded-[26px] border border-[#ebe4d8] p-4 sm:p-6 flex justify-center items-start min-h-[460px] max-h-[680px]">
      <div
        className="bg-white rounded-[20px] shadow-2xs border border-[#ebe4d8] overflow-hidden shrink-0 transition-[width] duration-150"
        style={{ width: `${scaledWidthPx}px` }}
      >
        {/* Synthetic PDF Sheet Header */}
        <div className="px-4 py-2.5 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between text-[11px]">
          <div className="min-w-0">
            <span className="font-bold text-[#262422] truncate block">{page.title}</span>
            {page.subtitle && (
              <span className="text-[10px] text-[#78716c] truncate block">{page.subtitle}</span>
            )}
          </div>
          <div className="text-right shrink-0 pl-3 font-mono text-[10px] text-[#78716c] tabular-nums">
            {brochureTitle} · p.{page.pageNumber}
          </div>
        </div>

        {/* Interactive Image + Marquee Crop Surface */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`relative w-full select-none ${
            interactionMode === 'draw' ? 'cursor-crosshair' : 'cursor-default'
          }`}
          style={{ touchAction: interactionMode === 'draw' ? 'none' : 'auto' }}
        >
          {page.imageUrl ? (
            <img
              ref={imgRef}
              src={page.imageUrl}
              alt={`${brochureTitle} Page ${page.pageNumber}`}
              onLoad={() => setImageLoaded(true)}
              draggable={false}
              className="w-full h-auto block pointer-events-none"
            />
          ) : (
            <div className="w-full aspect-[4/3] bg-[#faf7f2] flex flex-col items-center justify-center p-8 text-center">
              <Sparkles className="w-8 h-8 text-amber-600 mb-2" />
              <div className="text-sm font-bold text-[#262422]">{page.title}</div>
              <div className="text-xs text-[#78716c] mt-1">{supplierName}</div>
            </div>
          )}

          {/* Previously Saved Customer Selections on this page */}
          {savedSelectionsOnPage.map((sel, idx) => (
            <div
              key={sel.id}
              style={{
                left: `${sel.selectionBox.x}%`,
                top: `${sel.selectionBox.y}%`,
                width: `${sel.selectionBox.width}%`,
                height: `${sel.selectionBox.height}%`,
              }}
              className="absolute border-2 border-amber-500/80 bg-amber-400/10 pointer-events-none rounded-md"
              title={`Selected by ${sel.customerName}: ${sel.productName}`}
            >
              <span className="absolute -top-2.5 -left-1 px-1.5 py-0.5 rounded bg-amber-600 text-white text-[9px] font-bold shadow-xs tabular-nums">
                #{idx + 1} · {sel.customerName}
              </span>
            </div>
          ))}

          {/* Pre-mapped Clickable Product Hotspots */}
          {page.hotspots.map((hs) => {
            const isSelected = activeHotspotId === hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                data-hotspot-btn="true"
                onClick={(e) => {
                  e.stopPropagation();
                  handleHotspotClick(hs);
                }}
                style={{
                  left: `${hs.x}%`,
                  top: `${hs.y}%`,
                  width: `${hs.width}%`,
                  height: `${hs.height}%`,
                }}
                className={`group absolute rounded-lg transition-all text-left ${
                  isSelected
                    ? 'border-2 border-emerald-600 bg-emerald-500/15 ring-2 ring-emerald-400/50'
                    : interactionMode === 'hotspot'
                    ? 'border-2 border-dashed border-emerald-700/60 hover:border-emerald-600 hover:bg-emerald-500/10 cursor-pointer'
                    : 'border border-dashed border-stone-400/50 hover:border-emerald-500/80'
                }`}
                title={`Select ${hs.productName} (${hs.sku})`}
              >
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold shadow-2xs m-1 transition-opacity ${
                    isSelected
                      ? 'bg-emerald-700 text-white opacity-100'
                      : 'bg-[#1e1e24]/85 text-[#fce5be] opacity-85 group-hover:opacity-100'
                  }`}
                >
                  <MousePointerClick className="w-2.5 h-2.5" />
                  <span className="truncate max-w-[140px]">{hs.productName}</span>
                </span>
              </button>
            );
          })}

          {/* Active Selected Box Overlay (from either hotspot or manual draw) */}
          {activeSelectionBox && !activeHotspotId && (
            <div
              style={{
                left: `${activeSelectionBox.x}%`,
                top: `${activeSelectionBox.y}%`,
                width: `${activeSelectionBox.width}%`,
                height: `${activeSelectionBox.height}%`,
              }}
              className="absolute border-2 border-emerald-600 bg-emerald-500/15 rounded-md pointer-events-none shadow-sm"
            >
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[9px] font-bold m-1">
                <Crop className="w-2.5 h-2.5" />
                <span>Selected Crop</span>
              </span>
            </div>
          )}

          {/* Live Dragging Marquee Rectangle */}
          {liveDragRect && (
            <div
              style={{
                left: `${liveDragRect.x}%`,
                top: `${liveDragRect.y}%`,
                width: `${liveDragRect.width}%`,
                height: `${liveDragRect.height}%`,
              }}
              className="absolute border-2 border-dashed border-emerald-500 bg-emerald-400/20 rounded-md pointer-events-none"
            />
          )}
        </div>

        {/* Synthetic PDF Sheet Footer */}
        <div className="px-4 py-2 bg-[#faf7f2] border-t border-[#ece5db] flex items-center justify-between text-[10px] text-[#78716c]">
          <span>
            {supplierName} · {page.hotspots.length} catalogued hotspot
            {page.hotspots.length === 1 ? '' : 's'} on sheet
          </span>
          <span className="font-mono tabular-nums">
            {interactionMode === 'draw'
              ? 'Drag box anywhere on page to crop'
              : 'Click a product frame or switch to Draw Box'}
          </span>
        </div>
      </div>
    </div>
  );
};
