import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Maximize2,
  MessageCircle,
  Minimize2,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import { loadRequirements } from '../../data/initialRequirements';
import { formatRupee } from '../../utils/formatters';

export interface ShareableProductImage {
  id: string;
  dataUrl: string;
  caption?: string;
}

export interface ShareableProductItem {
  id: string;
  name: string;
  sku?: string;
  categoryLabel?: string;
  size?: string;
  color?: string;
  variety?: string;
  availability?: string;
  retailPrice?: number;
  wholesalePrice?: number;
  gstPercent?: number;
  taxInclusive?: boolean;
  description?: string;
  productUrl?: string;
  images: ShareableProductImage[];
}

interface QuickWhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ShareableProductItem[];
  title?: string;
  defaultPriceMode?: 'retail' | 'wholesale' | 'none';
}

export const QuickWhatsAppShareModal: React.FC<QuickWhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  items,
  title = 'Share Product Details & Images on WhatsApp',
  defaultPriceMode = 'retail',
}) => {
  const requirements = useMemo(() => (isOpen ? loadRequirements() : []), [isOpen]);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('custom');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerMobile, setCustomerMobile] = useState<string>('');
  const [priceMode, setPriceMode] = useState<'retail' | 'wholesale' | 'none'>(
    defaultPriceMode
  );
  const [includeSpecs, setIncludeSpecs] = useState<boolean>(true);
  const [includeLinks, setIncludeLinks] = useState<boolean>(true);
  const [customNote, setCustomNote] = useState<string>('');
  const [selectedImageKeys, setSelectedImageKeys] = useState<string[]>([]);
  const [copiedMsg, setCopiedMsg] = useState<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [modalLayout, setModalLayout] = useState<'split' | 'cards' | 'list'>('split');

  const allImages = useMemo(() => {
    const list: Array<{
      key: string;
      item: ShareableProductItem;
      img: ShareableProductImage;
    }> = [];
    items.forEach((item) => {
      item.images.forEach((img) => {
        if (img?.dataUrl) {
          list.push({
            key: `${item.id}::${img.id}`,
            item,
            img,
          });
        }
      });
    });
    return list;
  }, [items]);

  const itemsKey = useMemo(
    () => items.map((item) => `${item.id}:${item.images.length}`).join('|'),
    [items]
  );

  useEffect(() => {
    if (!isOpen) return;
    setPriceMode(defaultPriceMode);
    setSelectedImageKeys(allImages.map((x) => x.key));
    setStatusFeedback(null);
    setCopiedMsg(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultPriceMode, itemsKey]);

  const handleSelectRequirement = (reqId: string) => {
    setSelectedCustomerId(reqId);
    if (reqId === 'custom') return;
    const found = requirements.find((r) => r.id === reqId);
    if (found) {
      setCustomerName(found.customerName || '');
      setCustomerMobile(found.mobileNumber || '');
    }
  };

  const chosenImages = useMemo(
    () => allImages.filter((entry) => selectedImageKeys.includes(entry.key)),
    [allImages, selectedImageKeys]
  );

  const toggleImageKey = (key: string) => {
    setSelectedImageKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const formattedMessage = useMemo(() => {
    const greetingName = customerName.trim();
    const header = greetingName
      ? `🌿 *Grow Naturals* — Hello *${greetingName}*, here are the product details${
          chosenImages.length > 0 ? ' & photos' : ''
        } you requested:`
      : `🌿 *Grow Naturals* — Product Details${
          chosenImages.length > 0 ? ' & Photos' : ''
        }:`;

    const blocks = items.map((item, idx) => {
      const prefix = items.length > 1 ? `*${idx + 1}. ${item.name}*` : `*${item.name}*`;
      const lines: string[] = [
        `🪴 ${prefix}${item.sku ? ` (${item.sku})` : ''}`,
      ];
      if (includeSpecs) {
        const specParts = [
          item.categoryLabel,
          item.size ? `Size: ${item.size}` : '',
          item.color ? `Color: ${item.color}` : '',
          item.variety ? `Variety: ${item.variety}` : '',
          item.availability ? `${item.availability}` : '',
        ].filter(Boolean);
        if (specParts.length > 0) {
          lines.push(`   📏 ${specParts.join(' · ')}`);
        }
      }
      if (priceMode === 'retail' && item.retailPrice && item.retailPrice > 0) {
        lines.push(
          `   💰 Price: *${formatRupee(item.retailPrice)}*${
            item.gstPercent
              ? ` (${item.taxInclusive ? 'Incl.' : 'Excl.'} ${item.gstPercent}% GST)`
              : ''
          }`
        );
      } else if (
        priceMode === 'wholesale' &&
        item.wholesalePrice &&
        item.wholesalePrice > 0
      ) {
        lines.push(
          `   💰 Wholesale Price: *${formatRupee(item.wholesalePrice)}*${
            item.gstPercent
              ? ` (${item.taxInclusive ? 'Incl.' : 'Excl.'} ${item.gstPercent}% GST)`
              : ''
          }`
        );
      }
      if (item.description?.trim()) {
        lines.push(`   ℹ️ ${item.description.trim()}`);
      }
      if (includeLinks && item.productUrl) {
        lines.push(`   🔗 View Product: ${item.productUrl}`);
      }
      return lines.join('\n');
    });

    return [
      header,
      '',
      ...blocks,
      customNote.trim() ? `\n📝 *Note:* ${customNote.trim()}` : null,
      '',
      `💬 Reply here with required quantity or preferred colour/size for availability & delivery.`,
    ]
      .filter((l) => l !== null)
      .join('\n');
  }, [
    items,
    customerName,
    chosenImages.length,
    includeSpecs,
    priceMode,
    includeLinks,
    customNote,
  ]);

  const cleanWaDigits = useMemo(() => {
    const digits = customerMobile.replace(/\D/g, '');
    if (!digits) return '';
    return digits.length === 10 ? `91${digits}` : digits;
  }, [customerMobile]);

  const waHref = useMemo(
    () =>
      `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(formattedMessage)}`,
    [cleanWaDigits, formattedMessage]
  );

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = formattedMessage;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMsg(true);
    setStatusFeedback('Product message copied — ready to paste in WhatsApp.');
    setTimeout(() => setCopiedMsg(false), 2200);
  };

  const downloadChosenImages = () => {
    if (chosenImages.length === 0) return;
    chosenImages.forEach(({ item, img }, idx) => {
      const safeName = `${item.sku || item.id}-${item.name}`
        .replace(/[^a-z0-9]+/gi, '_')
        .replace(/^_|_$/g, '');
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = img.dataUrl;
        a.download = `${safeName}-${idx + 1}.jpg`;
        a.click();
      }, idx * 180);
    });
    setStatusFeedback(
      `Downloading ${chosenImages.length} image(s) so you can attach them directly in WhatsApp.`
    );
  };

  const handleShareImagesAndDetails = async () => {
    await copyMessage();

    if (chosenImages.length > 0) {
      try {
        const files: File[] = [];
        for (let i = 0; i < chosenImages.length; i++) {
          const { item, img } = chosenImages[i];
          const res = await fetch(img.dataUrl);
          const blob = await res.blob();
          const ext = blob.type.includes('png') ? 'png' : 'jpg';
          const safeName = `${item.name.replace(/[^a-z0-9]+/gi, '_')}-${i + 1}.${ext}`;
          files.push(new File([blob], safeName, { type: blob.type || 'image/jpeg' }));
        }

        const navShare = navigator as Navigator & {
          canShare?: (data: { files?: File[]; text?: string; title?: string }) => boolean;
        };
        if (navShare.share && navShare.canShare && navShare.canShare({ files })) {
          await navShare.share({
            files,
            title: items.length === 1 ? items[0].name : 'Grow Naturals Products',
            text: formattedMessage,
          });
          setStatusFeedback(
            `Shared ${files.length} photo(s) and product details via WhatsApp / Share Sheet!`
          );
          return;
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }

      // Desktop/browser fallback when native file sharing isn't supported:
      // download the images + open WhatsApp with the full formatted product message
      downloadChosenImages();
    }

    const a = document.createElement('a');
    a.href = waHref;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.click();

    setStatusFeedback(
      chosenImages.length > 0
        ? `Opened WhatsApp & downloaded ${chosenImages.length} photo(s) — drop the downloaded photo(s) into chat!`
        : 'Opened WhatsApp with product details!'
    );
  };

  if (!isOpen || items.length === 0) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
        isExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl transition-all ${
          isExpanded
            ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
            : modalLayout === 'split'
            ? 'max-w-5xl w-full max-h-[92vh] rounded-[26px]'
            : modalLayout === 'cards'
            ? 'max-w-4xl w-full max-h-[92vh] rounded-[26px]'
            : 'max-w-3xl w-full max-h-[92vh] rounded-[26px]'
        }`}
      >
        {/* Header with Multi-Layout Switcher & Expand/Restore */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#f0ece5]">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#1e1e24]">{title}</h3>
              <p className="text-xs text-[#6b655e]">
                {items.length} product(s) · {chosenImages.length} image(s) ready for WhatsApp
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center p-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
              <button
                type="button"
                onClick={() => setModalLayout('split')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'split'
                    ? 'bg-[#e9f7ee] text-[#1d5235]'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
                title="Side-by-side split layout"
              >
                <Columns2 className="w-3 h-3" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => setModalLayout('cards')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'cards'
                    ? 'bg-[#e9f7ee] text-[#1d5235]'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
                title="Product cards grid layout"
              >
                <LayoutGrid className="w-3 h-3" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setModalLayout('list')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'list'
                    ? 'bg-[#e9f7ee] text-[#1d5235]'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
                title="Compact stacked list layout"
              >
                <List className="w-3 h-3" />
                <span>List</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold flex items-center gap-1"
              title={isExpanded ? 'Restore modal size' : 'Expand popup'}
            >
              {isExpanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{isExpanded ? 'Restore' : 'Expand'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
              title="Close share popup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Multi-Layout Content Container */}
        <div
          className={
            modalLayout === 'split'
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'
              : 'space-y-4'
          }
        >
          {/* Left / Top Panel: Customer + Price Options + Products/Photos */}
          <div className={modalLayout === 'split' ? 'lg:col-span-6 space-y-3.5' : 'space-y-4'}>
            {/* Customer Selection Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e] flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#1d5235]" />
                  <span>Pick Saved Customer</span>
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectRequirement(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] font-semibold outline-none"
                >
                  <option value="custom">Any Customer / Enter Manually</option>
                  {requirements.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.customerName}
                      {r.mobileNumber ? ` (${r.mobileNumber})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">
                  Customer Name (Optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setSelectedCustomerId('custom');
                  }}
                  placeholder="e.g. Rajesh Nair"
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-white font-semibold outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">
                  WhatsApp Number (Optional)
                </label>
                <input
                  type="tel"
                  value={customerMobile}
                  onChange={(e) => {
                    setCustomerMobile(e.target.value);
                    setSelectedCustomerId('custom');
                  }}
                  placeholder="10-digit mobile or leave blank"
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-white font-semibold tabular-nums outline-none"
                />
              </div>
            </div>

            {/* Price & Detail Options */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] text-xs">
              <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                <button
                  type="button"
                  onClick={() => setPriceMode('retail')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    priceMode === 'retail'
                      ? 'bg-[#e9f7ee] text-[#1d5235]'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  Retail Price
                </button>
                <button
                  type="button"
                  onClick={() => setPriceMode('wholesale')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    priceMode === 'wholesale'
                      ? 'bg-[#eef5fc] text-[#1d4870]'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  Wholesale Price
                </button>
                <button
                  type="button"
                  onClick={() => setPriceMode('none')}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    priceMode === 'none'
                      ? 'bg-[#111115] text-white'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  Hide Price
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#57534e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSpecs}
                    onChange={(e) => setIncludeSpecs(e.target.checked)}
                    className="accent-[#1e1e24]"
                  />
                  <span>Size, Color &amp; Variety</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#57534e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeLinks}
                    onChange={(e) => setIncludeLinks(e.target.checked)}
                    className="accent-[#1e1e24]"
                  />
                  <span>Product Link</span>
                </label>
              </div>
            </div>

            {/* Cards Layout: Visual Product Summary Cards */}
            {modalLayout === 'cards' && (
              <div
                className={`grid gap-2.5 ${
                  isExpanded
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {items.map((item) => {
                  const thumb = item.images[0]?.dataUrl;
                  const activePrice =
                    priceMode === 'wholesale'
                      ? item.wholesalePrice
                      : priceMode === 'retail'
                      ? item.retailPrice
                      : undefined;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3 flex items-center gap-3 text-xs"
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                        />
                      ) : (
                        <span className="w-12 h-12 rounded-xl bg-white border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                          <ImageIcon className="w-4 h-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-extrabold text-[#1e1e24] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#6b655e] truncate">
                          {[item.sku, item.size, item.color].filter(Boolean).join(' · ') ||
                            'Standard'}
                        </div>
                        {activePrice && activePrice > 0 ? (
                          <div className="text-xs font-extrabold text-[#1d5235] tabular-nums">
                            {formatRupee(activePrice)}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Select Photos to Include */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#1d5235]" />
                  <span>
                    Product Photos ({chosenImages.length}/{allImages.length} selected)
                  </span>
                </span>
                {allImages.length > 0 && (
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setSelectedImageKeys(allImages.map((x) => x.key))}
                      className="text-[#1d5235] hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedImageKeys([])}
                      className="text-[#78716c] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {allImages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#ebe4d8] bg-[#fdfbf8] p-3 text-[11px] text-[#78716c]">
                  No product photos uploaded yet — WhatsApp message will share full product details.
                </div>
              ) : (
                <div
                  className={
                    modalLayout === 'split' || modalLayout === 'cards'
                      ? `grid gap-2 ${
                          isExpanded
                            ? 'grid-cols-4 sm:grid-cols-5'
                            : 'grid-cols-3 sm:grid-cols-4'
                        }`
                      : 'flex gap-2 overflow-x-auto pb-1'
                  }
                >
                  {allImages.map(({ key, item, img }) => {
                    const isSelected = selectedImageKeys.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleImageKey(key)}
                        title={`${item.name} · click to ${isSelected ? 'deselect' : 'select'}`}
                        className={`relative rounded-xl overflow-hidden border transition-all ${
                          modalLayout === 'list' ? 'w-20 h-20 shrink-0' : 'aspect-square w-full'
                        } ${
                          isSelected
                            ? 'border-emerald-700 ring-2 ring-emerald-500/40'
                            : 'border-[#ebe4d8] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.caption || item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-1 right-1 w-4 h-4 rounded-md flex items-center justify-center ${
                            isSelected
                              ? 'bg-emerald-700 text-white'
                              : 'bg-white/90 border border-[#cfc6b8] text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[9px] font-bold px-1 py-0.5 truncate">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right / Bottom Panel: Custom Note + WhatsApp Message Preview + Share CTAs */}
          <div className={modalLayout === 'split' ? 'lg:col-span-6 space-y-3' : 'space-y-3'}>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Optional note for customer (e.g., Fresh stock arrived today / Ready for dispatch)..."
              className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white text-xs outline-none"
            />

            <div className="rounded-2xl border border-[#ebe4d8] bg-[#faf7f2] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#57534e]">
                <span>WhatsApp Message Preview</span>
                <button
                  type="button"
                  onClick={copyMessage}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] flex items-center gap-1"
                >
                  {copiedMsg ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Text</span>
                    </>
                  )}
                </button>
              </div>
              <pre
                className={`overflow-y-auto whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[#1e1e24] bg-white p-3 rounded-xl border border-[#ebe4d8] ${
                  isExpanded || modalLayout === 'split' ? 'max-h-64' : 'max-h-40'
                }`}
              >
                {formattedMessage}
              </pre>
            </div>

            {statusFeedback && (
              <div className="p-2.5 rounded-xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{statusFeedback}</span>
              </div>
            )}

            {/* Primary WhatsApp Share Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleShareImagesAndDetails}
                className="sm:col-span-2 px-4 py-3 rounded-2xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>
                  {chosenImages.length > 0
                    ? `Share ${chosenImages.length} Photo(s) + Details in WhatsApp`
                    : 'Send Product Details in WhatsApp'}
                </span>
              </button>

              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  copyMessage();
                }}
                className="px-4 py-3 rounded-2xl bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {chosenImages.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#6b655e]">
                <span>
                  On desktop browsers where WhatsApp Web prevents direct file injection, selected photos auto-download for 1-drop attachment.
                </span>
                <button
                  type="button"
                  onClick={downloadChosenImages}
                  className="px-3 py-1 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] font-bold flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Photo(s) Only</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
