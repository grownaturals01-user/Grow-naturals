import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  ArrowUpRight,
  Clock,
  Truck,
  PackageCheck,
  Bell,
  Phone,
  X,
  Info,
  BookOpen,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { loadRequirements, saveRequirements } from '../../data/initialRequirements';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  CustomerRequirement,
  RequirementPriority,
  RequirementStatus,
} from '../../types/requirements';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
  MINT_PILL_BTN,
} from '../../utils/cardTheme';

const STATUS_BADGE: Record<RequirementStatus, string> = {
  Pending: 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be]',
  Sourcing: 'bg-[#eef5fc] text-[#1d4870] border-[#d0e2f4]',
  Arrived: 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]',
  Notified: 'bg-[#f2edfc] text-[#482a82] border-[#ddd3f5]',
  Completed: 'bg-[#faf7f2] text-[#4b4640] border-[#ebe4d8]',
  Cancelled: 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]',
};

export const CustomerRequirementsWidget: React.FC = () => {
  const { setActiveTab } = useFinance();
  const [requirements, setRequirements] = useState(() => loadRequirements());
  const [showQuickForm, setShowQuickForm] = useState(false);

  // Quick-fill form state
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [productName, setProductName] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [variety, setVariety] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [minBudget, setMinBudget] = useState(0);
  const [maxBudget, setMaxBudget] = useState(0);
  const [requiredBy, setRequiredBy] = useState('2026-11-20');
  const [priority, setPriority] = useState<RequirementPriority>('Normal');
  const [notes, setNotes] = useState('');
  const [isPriorityMenuOpen, setIsPriorityMenuOpen] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [materialEstimate, setMaterialEstimate] = useState(0);
  const [laborEstimate, setLaborEstimate] = useState(0);

  const handleQuickSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !productName.trim()) return;

    const nextNum =
      requirements.reduce((max, r) => {
        const n = parseInt(r.id.replace(/\D/g, ''), 10);
        return Number.isNaN(n) ? max : Math.max(max, n);
      }, 0) + 1;

    const newReq: CustomerRequirement = {
      id: `REQ-${String(nextNum).padStart(3, '0')}`,
      customerName: customerName.trim(),
      mobileNumber: mobileNumber.trim(),
      requiredBy,
      priority,
      notes: notes.trim() || undefined,
      isRecurring,
      recurringInterval: isRecurring ? recurringInterval : undefined,
      tags: selectedTags.length > 0 ? selectedTags : undefined,
      materialEstimate: materialEstimate || undefined,
      laborEstimate: laborEstimate || undefined,
      estimatedProjectCost:
        materialEstimate + laborEstimate > 0 ? materialEstimate + laborEstimate : undefined,
      createdAt: new Date().toISOString(),
      items: [
        {
          id: `item-${Date.now()}`,
          productName: productName.trim(),
          size: size.trim(),
          color: color.trim(),
          variety: variety.trim(),
          quantity: Math.max(1, Number(quantity) || 1),
          minBudget: Number(minBudget) || 0,
          maxBudget: Number(maxBudget) || 0,
          referencePhotos: [],
          status: 'Pending',
          stockAvailableQty: 0,
        },
      ],
    };

    const updated = [newReq, ...requirements];
    setRequirements(updated);
    saveRequirements(updated);

    setCustomerName('');
    setMobileNumber('');
    setProductName('');
    setSize('');
    setColor('');
    setVariety('');
    setQuantity(1);
    setMinBudget(0);
    setMaxBudget(0);
    setNotes('');
    setIsRecurring(false);
    setRecurringInterval('Weekly');
    setSelectedTags([]);
    setMaterialEstimate(0);
    setLaborEstimate(0);
    setShowQuickForm(false);
  };

  const flatItems = useMemo(() => {
    return requirements.flatMap((req) =>
      req.items.map((item) => ({
        req,
        item,
      }))
    );
  }, [requirements]);

  const counts = useMemo(() => {
    return {
      Pending: flatItems.filter((x) => x.item.status === 'Pending').length,
      Sourcing: flatItems.filter((x) => x.item.status === 'Sourcing').length,
      Arrived: flatItems.filter((x) => x.item.status === 'Arrived').length,
      Notified: flatItems.filter((x) => x.item.status === 'Notified').length,
    };
  }, [flatItems]);

  const activeItems = useMemo(() => {
    return flatItems
      .filter((x) => x.item.status !== 'Completed' && x.item.status !== 'Cancelled')
      .slice(0, 4);
  }, [flatItems]);

  return (
    <div className={SECTION_CARD}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                Customer Requirements &amp; Purchase Follow-up
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                {flatItems.length} Requests
              </span>
            </div>
            <p className="text-xs text-[#6b655e]">
              Track multi-product requests, supplier sourcing &amp; arrival notifications
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('brochures')}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#6b5122]" />
            <span>Brochures</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customer-requirements')}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
          >
            <span>Open Module</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Responsive Quick Add */}
      <form
        onSubmit={handleQuickSave}
        className="bg-[#fdfbf8] p-3.5 rounded-[20px] border border-[#ebe4d8] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 items-center text-xs"
      >
        <input
          type="text"
          required
          minLength={2}
          placeholder="Customer Name *"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
        />
        <input
          type="tel"
          required
          pattern="[0-9]{10}"
          title="Enter a valid 10-digit mobile number"
          placeholder="Phone No (10 digits) *"
          value={mobileNumber}
          onChange={(e) => setMobileNumber(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
        />
        <input
          type="text"
          required
          minLength={2}
          placeholder="Product Name *"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
        />
        <input
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
        />
        <div className="relative w-full">
          <button
            type="button"
            onClick={() => setIsPriorityMenuOpen((prev) => !prev)}
            className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] hover:bg-white text-left font-semibold text-[#262422] flex items-center justify-between transition-colors"
          >
            <span>{priority}</span>
            <span className="text-[#78716c] text-[10px]">▾</span>
          </button>

          {isPriorityMenuOpen && (
            <div className="absolute left-0 top-11 z-50 w-48 bg-white rounded-2xl border border-[#ece5db] shadow-xl p-2 space-y-1 text-xs">
              <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-[#78716c] border-b border-[#f0ece5] mb-1">
                Priority Level
              </div>
              {(['Normal', 'High', 'Urgent'] as RequirementPriority[]).map((p) => {
                const isSelected = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPriority(p);
                      setIsPriorityMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be]'
                        : 'text-[#1e1e24] hover:bg-[#fdfbf8]'
                    }`}
                  >
                    <span>{p}</span>
                    {isSelected && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white text-[#3c2a1d] font-bold shadow-2xs">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="submit"
          className="w-full px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
        >
          + Quick Add
        </button>
      </form>

      {/* Inline Quick-Fill Form */}
      {showQuickForm && (
        <form
          onSubmit={handleQuickSave}
          className="bg-white p-4 rounded-2xl border border-[#ece5db] shadow-xs space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              placeholder="Customer Name *"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="tel"
              placeholder="Mobile Number"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="text"
              required
              placeholder="Product Name *"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="number"
              min={1}
              placeholder="Qty"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="text"
              placeholder="Size (e.g. 12 inch)"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="text"
              placeholder="Color (e.g. White)"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <input
              type="text"
              placeholder="Variety / Model"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                placeholder="Min ₹"
                value={minBudget || ''}
                onChange={(e) => setMinBudget(Number(e.target.value))}
                className="w-1/2 px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
              <input
                type="number"
                min={0}
                placeholder="Max ₹"
                value={maxBudget || ''}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-1/2 px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={requiredBy}
                onChange={(e) => setRequiredBy(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as RequirementPriority)}
                className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
            >
              Save Request
            </button>
          </div>
        </form>
      )}

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setActiveTab('customer-requirements')}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2 group`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
              <Clock className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Pending</div>
            <div className={`text-2xl font-black tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>{counts.Pending}</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('customer-requirements')}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2 group`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
              <Truck className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Sourcing</div>
            <div className={`text-2xl font-black tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>{counts.Sourcing}</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('customer-requirements')}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2 group`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
              <PackageCheck className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Arrived</div>
            <div className={`text-2xl font-black tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>{counts.Arrived}</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('customer-requirements')}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2 group`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
              <Bell className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title}`}>Notified</div>
            <div className={`text-2xl font-black tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}>{counts.Notified}</div>
          </div>
        </div>
      </div>

      {/* Active Requests Preview */}
      {activeItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeItems.map(({ req, item }) => {
            const reminderMs = req.followUpReminderDate
              ? new Date(req.followUpReminderDate).setHours(23, 59, 59, 999) - Date.now()
              : Infinity;
            const isReminderDue = Boolean(req.followUpReminderDate && reminderMs <= 86400000);
            return (
              <div
                key={item.id}
                onClick={() => setActiveTab('customer-requirements')}
                className={`${SUB_CARD} cursor-pointer flex items-start justify-between gap-3`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.brochureSource?.croppedImage ? (
                      <img
                        src={item.brochureSource.croppedImage}
                        alt={item.productName}
                        className="w-7 h-7 rounded-full object-cover border border-[#ebe4d8] shrink-0"
                      />
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                        {req.id}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[item.status]
                      }`}
                    >
                      {item.status}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        req.paymentType && req.paymentType !== 'Unpaid'
                          ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                          : 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be]'
                      }`}
                    >
                      {req.paymentType && req.paymentType !== 'Unpaid'
                        ? `${req.paymentType} · ${req.paymentMode || ''}`
                        : 'Unpaid'}
                    </span>
                  </div>

                  <div className="text-sm font-extrabold text-[#1e1e24] truncate">
                    {item.productName} ({item.quantity} qty)
                  </div>
                  <div className="text-xs text-[#6b655e] truncate">
                    {req.customerName}
                    {req.mobileNumber ? ` · ${req.mobileNumber}` : ''}
                    {[item.size, item.color, item.variety].filter(Boolean).length > 0
                      ? ` · ${[item.size, item.color, item.variety].filter(Boolean).join(' · ')}`
                      : ''}
                  </div>
                  {(item.brochureSource || req.followUpReminderDate) && (
                    <div className="text-[11px] text-[#6b655e] flex flex-wrap items-center gap-2">
                      {item.brochureSource && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            try {
                              sessionStorage.setItem(
                                'gn_brochure_jump',
                                JSON.stringify({
                                  brochureId: item.brochureSource?.brochureId,
                                  pageNumber: item.brochureSource?.pageNumber,
                                })
                              );
                            } catch {
                              // ignore
                            }
                            setActiveTab('brochures');
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-[#5e481b] hover:underline"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>
                            {item.brochureSource.brochureTitle} · p.{item.brochureSource.pageNumber}
                          </span>
                        </button>
                      )}
                      {req.followUpReminderDate && (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isReminderDue ? 'text-[#9b2c43]' : 'text-[#7c6131]'
                          }`}
                          title={`Follow-up reminder: ${formatDateDisplay(req.followUpReminderDate)}${
                            req.notes ? ` — ${req.notes}` : ''
                          }`}
                        >
                          <Bell className="w-3 h-3" />
                          <span>Follow-up: {formatDateDisplay(req.followUpReminderDate)}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="text-sm font-black text-[#1e1e24] tabular-nums">
                    {formatRupee(item.maxBudget || item.minBudget)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {req.mobileNumber && (
                      <a
                        href={`tel:${req.mobileNumber}`}
                        onClick={(e) => e.stopPropagation()}
                        className="w-7 h-7 rounded-full bg-[#eef5fc] hover:bg-[#dfecf9] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center transition-colors"
                        title={`Call ${req.customerName}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <span className={MINT_PILL_BTN}>Open</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
