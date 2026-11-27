import React, { useMemo, useState } from 'react';
import {
  ExtraProductBillingItem,
  LandscapingProject,
  PartPayment,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import {
  calculateExtraProductsBillingSummary,
  calculateProjectFinancials,
  formatCurrency,
} from '../../utils/calculations';
import {
  BookOpen,
  Coins,
  CreditCard,
  Wallet,
  Plus,
  CheckCircle2,
  Edit2,
  Trash2,
  Search,
  X,
  ArrowUpDown,
  Filter,
  Receipt,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface ProjectBillingPaymentsSectionProps {
  project: LandscapingProject;
  onOpenPaymentModal: () => void;
}

type LedgerType = 'advance' | 'partial' | 'settlement';

interface ProjectLedgerEntry {
  id: string;
  sourceKind: 'advance' | 'part_payment' | 'settlement';
  type: LedgerType;
  typeLabel: string;
  date: string;
  title: string;
  notes?: string;
  paymentMethod: string;
  referenceNo: string;
  receiptNumber: string;
  amount: number;
  rawPartPayment?: PartPayment;
  balanceDueAfter: number;
}

const normalizePaymentMethod = (mode?: string): string => {
  if (!mode) return 'Bank Transfer';
  if (mode === 'UPI') return 'UPI / QR';
  return mode;
};

const getMethodBadgeStyle = (method: string): string => {
  const m = method.toLowerCase();
  if (m.includes('upi')) return 'bg-[#E9F2FC] text-[#184B8C] border-[#D6E6F9]';
  if (m.includes('cash')) return 'bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8]';
  if (m.includes('cheque')) return 'bg-[#EFEBFB] text-[#42307D] border-[#DFD8F7]';
  if (m.includes('card')) return 'bg-[#FAE8EC] text-[#7D263A] border-[#F2D1D9]';
  return 'bg-[#E2F2E8] text-[#165738] border-[#CBE4D4]';
};

const getTypeBadgeStyle = (type: LedgerType): string => {
  if (type === 'advance') return 'bg-[#E2F2E8] text-[#143D2B] border-[#CBE4D4]';
  if (type === 'settlement') return 'bg-[#EFEBFB] text-[#42307D] border-[#DFD8F7]';
  return 'bg-[#E9F2FC] text-[#184B8C] border-[#D6E6F9]';
};

export const ProjectBillingPaymentsSection: React.FC<ProjectBillingPaymentsSectionProps> = ({
  project,
  onOpenPaymentModal,
}) => {
  const { updateProject, currency } = useProjects();
  const fin = calculateProjectFinancials(project);

  const planning = project.step4Planning;
  const advance = Number(planning?.advanceReceivedAmount ?? 0);
  const expectedAdvance = Number(planning?.advanceTargetAmount ?? 0);
  const partPayments = project.step6ExtraWork?.partPayments || [];
  const settlementReceived = Number(project.step7Settlement?.finalSettlementPaymentReceived ?? 0);
  const extraProductBills = project.extraProductBills || [];
  const extraBillSummary = useMemo(
    () => calculateExtraProductsBillingSummary(extraProductBills),
    [extraProductBills]
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'all' | LedgerType>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('oldest');

  // Edit Advance Modal State
  const [showEditAdvanceModal, setShowEditAdvanceModal] = useState(false);
  const [advanceAmountInput, setAdvanceAmountInput] = useState<number>(advance);
  const [advanceDateInput, setAdvanceDateInput] = useState<string>(
    planning?.advancePaymentDate || new Date().toISOString().split('T')[0]
  );
  const [advanceModeInput, setAdvanceModeInput] = useState<string>(
    normalizePaymentMethod(planning?.paymentMode)
  );
  const [advanceRefInput, setAdvanceRefInput] = useState<string>(planning?.transactionReference || '');
  const [advanceReceiptNoInput, setAdvanceReceiptNoInput] = useState<string>(
    planning?.advanceReceiptNumber || ''
  );

  // Edit Part Payment Modal State
  const [editingPartPayment, setEditingPartPayment] = useState<PartPayment | null>(null);
  const [editPaymentDate, setEditPaymentDate] = useState('');
  const [editPaymentTitle, setEditPaymentTitle] = useState('');
  const [editPaymentAmount, setEditPaymentAmount] = useState<number>(0);
  const [editPaymentMode, setEditPaymentMode] = useState<string>('Bank Transfer');
  const [editPaymentRef, setEditPaymentRef] = useState('');
  const [editPaymentReceiptNo, setEditPaymentReceiptNo] = useState('');
  const [editPaymentNotes, setEditPaymentNotes] = useState('');

  // Edit Settlement Modal State
  const [showEditSettlementModal, setShowEditSettlementModal] = useState(false);
  const [settleAmountInput, setSettleAmountInput] = useState<number>(settlementReceived);
  const [settleDateInput, setSettleDateInput] = useState<string>(
    project.step7Settlement?.settlementPaymentDate || new Date().toISOString().split('T')[0]
  );
  const [settleModeInput, setSettleModeInput] = useState<string>(
    normalizePaymentMethod(project.step7Settlement?.settlementPaymentMode)
  );
  const [settleRefInput, setSettleRefInput] = useState<string>(
    project.step7Settlement?.settlementRef || ''
  );
  const [settleCertInput, setSettleCertInput] = useState<string>(
    project.step7Settlement?.completionCertificateNumber || ''
  );

  // Delete Part Payment State
  const [deletePartPaymentItem, setDeletePartPaymentItem] = useState<PartPayment | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Build chronological entries with running balance due
  const ledgerEntries = useMemo(() => {
    const raw: Array<Omit<ProjectLedgerEntry, 'balanceDueAfter'>> = [];

    if (advance > 0) {
      raw.push({
        id: 'advance-primary',
        sourceKind: 'advance',
        type: 'advance',
        typeLabel: 'Advance Payment',
        date: planning?.advancePaymentDate || project.convertedDate || project.createdAt,
        title: 'Client Project Mobilization Advance',
        notes:
          expectedAdvance > 0
            ? `Expected Advance Requested: ${formatCurrency(expectedAdvance, currency)}`
            : 'Milestone 1 Advance Deposit',
        paymentMethod: normalizePaymentMethod(planning?.paymentMode),
        referenceNo: planning?.transactionReference || '—',
        receiptNumber: planning?.advanceReceiptNumber || 'ADV-REC',
        amount: advance,
      });
    }

    partPayments.forEach((p) => {
      const isAdvanceInstallment = p.milestoneTitle?.toLowerCase().includes('advance');
      raw.push({
        id: p.id,
        sourceKind: 'part_payment',
        type: isAdvanceInstallment ? 'advance' : 'partial',
        typeLabel: isAdvanceInstallment ? 'Advance Payment' : 'Partial Payment',
        date: p.date,
        title: p.milestoneTitle || 'Milestone Partial Payment',
        notes: p.notes,
        paymentMethod: normalizePaymentMethod(p.paymentMode),
        referenceNo: p.referenceNo || '—',
        receiptNumber: p.receiptNumber || 'REC',
        amount: Number(p.amount || 0),
        rawPartPayment: p,
      });
    });

    if (settlementReceived > 0) {
      raw.push({
        id: 'settlement-final',
        sourceKind: 'settlement',
        type: 'settlement',
        typeLabel: 'Final Settlement',
        date:
          project.step7Settlement?.settlementPaymentDate ||
          project.step7Settlement?.completionDate ||
          project.updatedAt,
        title: 'Final Handover & Settlement Payment',
        notes: project.step7Settlement?.handoverSignedBy
          ? `Handover signed by ${project.step7Settlement.handoverSignedBy}`
          : 'Final project completion settlement',
        paymentMethod: normalizePaymentMethod(project.step7Settlement?.settlementPaymentMode),
        referenceNo: project.step7Settlement?.settlementRef || '—',
        receiptNumber: project.step7Settlement?.completionCertificateNumber || 'FINAL-SET',
        amount: settlementReceived,
      });
    }

    // Sort oldest -> newest to compute cumulative paid & running balance due
    raw.sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      if (cmp !== 0) return cmp;
      const order = { advance: 0, partial: 1, settlement: 2 };
      return order[a.type] - order[b.type];
    });

    let cumulativePaid = 0;
    return raw.map((entry) => {
      cumulativePaid += entry.amount;
      return {
        ...entry,
        balanceDueAfter: Math.max(0, fin.totalContractValue - cumulativePaid),
      };
    });
  }, [
    advance,
    expectedAdvance,
    partPayments,
    settlementReceived,
    planning,
    project,
    currency,
    fin.totalContractValue,
  ]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ledgerEntries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (methodFilter !== 'all' && e.paymentMethod !== methodFilter) return false;
      if (q) {
        const hit =
          e.title.toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q) ||
          e.paymentMethod.toLowerCase().includes(q) ||
          e.referenceNo.toLowerCase().includes(q) ||
          e.receiptNumber.toLowerCase().includes(q) ||
          e.date.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return sortOrder === 'newest' ? [...list].reverse() : list;
  }, [ledgerEntries, typeFilter, methodFilter, searchQuery, sortOrder]);

  const counts = useMemo(
    () => ({
      all: ledgerEntries.length,
      advance: ledgerEntries.filter((e) => e.type === 'advance').length,
      partial: ledgerEntries.filter((e) => e.type === 'partial').length,
      settlement: ledgerEntries.filter((e) => e.type === 'settlement').length,
    }),
    [ledgerEntries]
  );

  // Sum of extra advance installments logged via partPayments
  const advanceTotal = useMemo(
    () => ledgerEntries.filter((e) => e.type === 'advance').reduce((s, e) => s + e.amount, 0),
    [ledgerEntries]
  );
  const partialTotal = useMemo(
    () => ledgerEntries.filter((e) => e.type !== 'advance').reduce((s, e) => s + e.amount, 0),
    [ledgerEntries]
  );

  const handleOpenEditAdvance = () => {
    setAdvanceAmountInput(advance > 0 ? advance : expectedAdvance);
    setAdvanceDateInput(planning?.advancePaymentDate || new Date().toISOString().split('T')[0]);
    setAdvanceModeInput(normalizePaymentMethod(planning?.paymentMode));
    setAdvanceRefInput(planning?.transactionReference || '');
    setAdvanceReceiptNoInput(
      planning?.advanceReceiptNumber || `REC-${new Date().getFullYear()}-001`
    );
    setShowEditAdvanceModal(true);
  };

  const handleSaveAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: LandscapingProject = {
      ...project,
      step4Planning: {
        ...project.step4Planning,
        advanceReceivedAmount: Number(advanceAmountInput),
        advancePaymentDate: advanceDateInput,
        paymentMode: advanceModeInput as any,
        transactionReference: advanceRefInput.trim(),
        advanceReceiptNumber: advanceReceiptNoInput.trim(),
        isAdvanceReceived: Number(advanceAmountInput) > 0,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    };
    updateProject(updated);
    setShowEditAdvanceModal(false);
    showToast('Advance payment details updated in Payment Ledger.');
  };

  const handleOpenEditPartPayment = (p: PartPayment) => {
    setEditingPartPayment(p);
    setEditPaymentDate(p.date);
    setEditPaymentTitle(p.milestoneTitle);
    setEditPaymentAmount(p.amount);
    setEditPaymentMode(normalizePaymentMethod(p.paymentMode));
    setEditPaymentRef(p.referenceNo || '');
    setEditPaymentReceiptNo(p.receiptNumber || '');
    setEditPaymentNotes(p.notes || '');
  };

  const handleSavePartPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartPayment || editPaymentAmount <= 0) return;

    const updatedPayments = (project.step6ExtraWork?.partPayments || []).map((p) =>
      p.id === editingPartPayment.id
        ? {
            ...p,
            date: editPaymentDate,
            milestoneTitle: editPaymentTitle.trim() || p.milestoneTitle,
            amount: Number(editPaymentAmount),
            paymentMode: editPaymentMode as any,
            referenceNo: editPaymentRef.trim(),
            receiptNumber: editPaymentReceiptNo.trim(),
            notes: editPaymentNotes.trim(),
          }
        : p
    );

    updateProject({
      ...project,
      step6ExtraWork: {
        ...(project.step6ExtraWork || { extraWorks: [], partPayments: [] }),
        partPayments: updatedPayments,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setEditingPartPayment(null);
    showToast('Payment receipt updated in Payment Ledger.');
  };

  const handleSaveSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    updateProject({
      ...project,
      step7Settlement: {
        ...project.step7Settlement,
        finalSettlementPaymentReceived: Number(settleAmountInput),
        settlementPaymentDate: settleDateInput,
        settlementPaymentMode: settleModeInput,
        settlementRef: settleRefInput.trim(),
        completionCertificateNumber: settleCertInput.trim(),
        isFullySettled: Number(settleAmountInput) > 0 && fin.outstandingReceivable <= Number(settleAmountInput),
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setShowEditSettlementModal(false);
    showToast('Final settlement payment updated.');
  };

  const handleDeletePartPayment = () => {
    if (!deletePartPaymentItem) return;

    const updatedPayments = (project.step6ExtraWork?.partPayments || []).filter(
      (p) => p.id !== deletePartPaymentItem.id
    );

    updateProject({
      ...project,
      step6ExtraWork: {
        ...(project.step6ExtraWork || { extraWorks: [], partPayments: [] }),
        partPayments: updatedPayments,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setDeletePartPaymentItem(null);
    showToast('Payment record deleted from ledger.');
  };

  const handleUpdateExtraBillStatus = (
    itemId: string,
    billingStatus: ExtraProductBillingItem['billingStatus']
  ) => {
    const nextBills = extraProductBills.map((item) => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        billingStatus,
        paidAmount:
          billingStatus === 'Paid'
            ? item.total
            : billingStatus === 'Unbilled'
            ? 0
            : item.paidAmount || 0,
      };
    });
    updateProject({
      ...project,
      extraProductBills: nextBills,
      updatedAt: new Date().toISOString().split('T')[0],
    });
    showToast(`Updated separate customer bill status to "${billingStatus}".`);
  };

  const handleDeleteExtraBill = (itemId: string, itemName: string) => {
    const nextBills = extraProductBills.filter((b) => b.id !== itemId);
    updateProject({
      ...project,
      extraProductBills: nextBills,
      updatedAt: new Date().toISOString().split('T')[0],
    });
    showToast(`Removed "${itemName}" from separate customer billing.`);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="p-3.5 bg-[#E2F2E8] border border-[#B8DEC6] text-[#143D2B] rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#165738] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E9F2FC] text-[#184B8C] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="font-mono text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
              Section 15 · {project.convertedProjectId || project.code}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight">
              Project Payment Ledger
            </h2>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Track advance payments received, partial milestone installments, balance due, payment dates & methods
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPaymentModal}
          className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Payment</span>
        </button>
      </div>

      {/* 4 Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5E4A2C]">Project Contract Value</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-[#6B4E1B]" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#1E1A14] tabular-nums">
            {formatCurrency(fin.totalContractValue, currency)}
          </div>
          <span className="text-[11px] font-medium text-[#7A6647] block">
            Original {formatCurrency(fin.baseQuotationTotal, currency)}
            {fin.approvedExtraWorkTotal > 0 ? ` + ${formatCurrency(fin.approvedExtraWorkTotal, currency)} extra` : ''}
          </span>
        </div>

        <div className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2A5C43]">Advance Payments Received</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <Coins className="w-4 h-4 text-[#185437]" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#123825] tabular-nums">
            {formatCurrency(advanceTotal, currency)}
          </div>
          <span className="text-[11px] font-medium text-[#3B6E54] block tabular-nums">
            {advance > 0
              ? `Paid on ${planning?.advancePaymentDate || '—'} · ${normalizePaymentMethod(planning?.paymentMode)}`
              : expectedAdvance > 0
              ? `Expected Advance: ${formatCurrency(expectedAdvance, currency)}`
              : 'No advance logged yet'}
          </span>
        </div>

        <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2E5072]">Partial & Milestone Paid</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-[#1B4D7E]" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#102438] tabular-nums">
            {formatCurrency(partialTotal, currency)}
          </div>
          <span className="text-[11px] font-medium text-[#46688A] block">
            {counts.partial + counts.settlement} installment
            {counts.partial + counts.settlement === 1 ? '' : 's'} · Total collected{' '}
            {formatCurrency(fin.totalCollected, currency)}
          </span>
        </div>

        <div className="bg-[#EFEBFB] border border-[#DFD8F7] rounded-[22px] p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4E3E78]">Balance Due</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-[#42307D]" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#1E143B] tabular-nums">
            {formatCurrency(fin.outstandingReceivable, currency)}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-white/80 rounded-full h-1.5 overflow-hidden">
              <div
                style={{ width: `${Math.min(100, fin.collectionProgressPercent)}%` }}
                className="bg-[#143D2B] h-full rounded-full"
              />
            </div>
            <span className="text-[11px] font-bold text-[#4E3E78] tabular-nums">
              {fin.collectionProgressPercent}% paid
            </span>
          </div>
        </div>
      </div>

      {/* Milestone Disbursement Schedule */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#F1EDE5] flex-wrap gap-2">
          <h3 className="text-base font-extrabold text-[#1E2522]">
            Contractual Milestone Payment Schedule
          </h3>
          <span className="text-xs text-[#6B726E] font-bold bg-[#F7F3EC] px-3 py-1 rounded-full border border-[#EAE5DC]">
            50 - 40 - 10 Term Policy
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Milestone 1 */}
          <div
            className={`p-4 rounded-2xl border space-y-2 ${
              advance > 0
                ? 'bg-[#E2F2E8]/60 border-[#CBE4D4]'
                : 'bg-[#FCF3E1]/70 border-[#F3E5C8]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#143D2B] bg-white px-2.5 py-0.5 rounded-full border border-[#CBE4D4]">
                Milestone 1 · Mobilization
              </span>
              <span
                className={`text-xs font-bold ${
                  advance > 0 ? 'text-[#165738]' : 'text-[#7A5108]'
                }`}
              >
                {advance > 0 ? 'Advance Cleared' : 'Advance Pending'}
              </span>
            </div>
            <div className="text-xl font-extrabold text-[#1E2522] tabular-nums">
              {formatCurrency(advance, currency)}{' '}
              <span className="text-xs font-semibold text-[#6B726E]">received</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-[#4B524E] font-medium">
                {expectedAdvance > 0 ? (
                  <>
                    Expected Advance:{' '}
                    <strong className="tabular-nums">{formatCurrency(expectedAdvance, currency)}</strong>
                    {advance === 0
                      ? ' (Pending)'
                      : ` · ${normalizePaymentMethod(planning?.paymentMode)}`}
                  </>
                ) : (
                  `Method: ${normalizePaymentMethod(planning?.paymentMode)}${
                    planning?.transactionReference ? ` (Ref: ${planning.transactionReference})` : ''
                  }`
                )}
              </p>
              <button
                type="button"
                onClick={handleOpenEditAdvance}
                className="text-[11px] font-bold text-[#143D2B] hover:underline cursor-pointer shrink-0"
              >
                {advance > 0 ? 'Edit' : 'Record'}
              </button>
            </div>
          </div>

          {/* Milestone 2 */}
          <div className="p-4 rounded-2xl bg-[#E9F2FC]/60 border border-[#D6E6F9] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#184B8C] bg-white px-2.5 py-0.5 rounded-full border border-[#D6E6F9]">
                Milestone 2 · Turf & Plants
              </span>
              <span className="text-xs font-bold text-[#184B8C]">
                {fin.partPaymentsTotal > 0 ? `${partPayments.length} Partial Paid` : 'Pending'}
              </span>
            </div>
            <div className="text-xl font-extrabold text-[#102438] tabular-nums">
              {formatCurrency(fin.totalContractValue * 0.4, currency)}
            </div>
            <p className="text-[11px] text-[#2E5072] font-medium">
              40% milestone target due upon sod rolling, irrigation testing & specimen placement.
              {fin.partPaymentsTotal > 0 && (
                <>
                  {' '}
                  Collected:{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(fin.partPaymentsTotal, currency)}
                  </strong>
                </>
              )}
            </p>
          </div>

          {/* Milestone 3 */}
          <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4B524E] bg-white px-2.5 py-0.5 rounded-full border border-[#EAE5DC]">
                Milestone 3 · Handover
              </span>
              <span
                className={`text-xs font-bold ${
                  fin.outstandingReceivable <= 0 ? 'text-[#165738]' : 'text-[#6B726E]'
                }`}
              >
                {fin.outstandingReceivable <= 0 ? 'Settled' : 'Pending'}
              </span>
            </div>
            <div className="text-xl font-extrabold text-[#1E2522] tabular-nums">
              {formatCurrency(fin.totalContractValue * 0.1, currency)}
            </div>
            <p className="text-[11px] text-[#6B726E] font-medium">
              10% final settlement upon walkthrough inspection & completion certificate issuance.
            </p>
          </div>
        </div>
      </div>

      {/* Main Chronological Payment Ledger Table */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
              Payment Ledger & Running Balance Due
            </h3>
            <p className="text-xs text-[#6B726E]">
              Every advance, partial installment & settlement logged with payment date, method & balance due
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'oldest' ? 'newest' : 'oldest'))}
              className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#3B423D] border border-[#E6DFD3] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortOrder === 'oldest' ? 'Chronological (Oldest)' : 'Newest First'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPaymentModal}
              className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Payment</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'all', label: 'All', count: counts.all },
                { id: 'advance', label: 'Advance', count: counts.advance },
                { id: 'partial', label: 'Partial Payments', count: counts.partial },
                { id: 'settlement', label: 'Settlement', count: counts.settlement },
              ] as const
            ).map((tab) => {
              const isActive = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-black text-white'
                      : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                      isActive ? 'bg-white/20 text-white' : 'bg-white text-[#4B524E]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-lg">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3.5 py-2 text-xs font-bold bg-[#FAF8F4] border border-[#EAE5DC] rounded-full text-[#1E2522] focus:outline-none focus:border-[#143D2B] cursor-pointer"
              aria-label="Filter by payment method"
            >
              <option value="all">All Payment Methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI / QR">UPI / QR</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="Card">Card</option>
            </select>

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search milestone, UTR, receipt #..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF8F4] border border-[#EAE5DC] rounded-full focus:outline-none focus:border-[#143D2B] text-[#1E2522] placeholder:text-[#8A918D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        {filteredEntries.length === 0 && advance > 0 ? (
          <div className="p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#EAE5DC] text-[#6B726E] flex items-center justify-center mx-auto">
              <Filter className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-[#6B726E]">
              No payment ledger entries match your active filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setMethodFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-1.5 rounded-full bg-black text-white text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
            <table className="w-full min-w-[760px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4">Type & Description</th>
                  <th className="py-3 px-4">Method & Reference</th>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4 text-right">Amount Received</th>
                  <th className="py-3 px-4 text-right">Balance Due After</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE7]">
                {/* Pending Advance Prompt Row if advance === 0 */}
                {advance === 0 && (typeFilter === 'all' || typeFilter === 'advance') && (
                  <tr className="bg-[#FCF3E1]/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#7A5108]">Awaiting</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8] mb-1">
                        Advance Pending
                      </span>
                      <div className="font-bold text-[#1E2522]">Client Project Mobilization Advance</div>
                      {expectedAdvance > 0 && (
                        <div className="text-[11px] text-[#7A6647] tabular-nums">
                          Expected Advance Requested: {formatCurrency(expectedAdvance, currency)}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#7A6647] font-semibold">Pending Receipt</td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] font-bold text-[#6B726E] bg-white px-2.5 py-0.5 rounded-md border border-[#EAE5DC]">
                        Not Issued
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-[#7A6647] tabular-nums">
                      {formatCurrency(0, currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#1E2522] tabular-nums">
                      {formatCurrency(fin.totalContractValue, currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={handleOpenEditAdvance}
                        className="px-3 py-1 rounded-full text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Record Advance</span>
                      </button>
                    </td>
                  </tr>
                )}

                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#4B524E] whitespace-nowrap tabular-nums">
                      {entry.date}
                    </td>

                    <td className="py-3.5 px-4 min-w-[200px]">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border mb-1 ${getTypeBadgeStyle(
                          entry.type
                        )}`}
                      >
                        {entry.typeLabel}
                      </span>
                      <div className="font-bold text-[#1E2522]">{entry.title}</div>
                      {entry.notes && (
                        <div className="text-[11px] text-[#6B726E] truncate max-w-[260px]">
                          {entry.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getMethodBadgeStyle(
                          entry.paymentMethod
                        )}`}
                      >
                        {entry.paymentMethod}
                      </span>
                      <div className="font-mono text-[11px] text-[#6B726E] mt-1">
                        Ref: {entry.referenceNo}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold text-[#4B524E] bg-[#F7F3EC] px-2.5 py-0.5 rounded-md border border-[#EAE5DC]">
                        {entry.receiptNumber}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-extrabold text-[#165738] text-sm tabular-nums whitespace-nowrap">
                      + {formatCurrency(entry.amount, currency)}
                    </td>

                    <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                      {entry.balanceDueAfter > 0 ? (
                        <span className="font-bold text-[#1E2522]">
                          {formatCurrency(entry.balanceDueAfter, currency)}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#165738]">
                          Settled
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {entry.sourceKind === 'advance' ? (
                        <EditActionButton
                          onClick={handleOpenEditAdvance}
                          title="Edit advance payment"
                        />
                      ) : entry.sourceKind === 'settlement' ? (
                        <EditActionButton
                          onClick={() => {
                            setSettleAmountInput(settlementReceived);
                            setSettleDateInput(
                              project.step7Settlement?.settlementPaymentDate ||
                                new Date().toISOString().split('T')[0]
                            );
                            setSettleModeInput(
                              normalizePaymentMethod(project.step7Settlement?.settlementPaymentMode)
                            );
                            setSettleRefInput(project.step7Settlement?.settlementRef || '');
                            setSettleCertInput(
                              project.step7Settlement?.completionCertificateNumber || ''
                            );
                            setShowEditSettlementModal(true);
                          }}
                          title="Edit final settlement"
                        />
                      ) : (
                        entry.rawPartPayment && (
                          <div className="flex items-center justify-end gap-1.5">
                            <EditActionButton
                              onClick={() => handleOpenEditPartPayment(entry.rawPartPayment!)}
                              title="Edit payment"
                            />
                            <DeleteActionButton
                              onClick={() => setDeletePartPaymentItem(entry.rawPartPayment!)}
                              title="Delete payment"
                            />
                          </div>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Ledger Footer Totals */}
        <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between text-xs text-[#6B726E] flex-wrap gap-3">
          <span>
            Showing <strong className="text-[#1E2522] tabular-nums">{filteredEntries.length}</strong>{' '}
            payment receipt{filteredEntries.length === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-4 flex-wrap tabular-nums">
            <span>
              Total Collected:{' '}
              <strong className="text-[#165738] font-extrabold">
                {formatCurrency(fin.totalCollected, currency)}
              </strong>
            </span>
            <span>
              Current Balance Due:{' '}
              <strong
                className={`font-extrabold ${
                  fin.outstandingReceivable > 0 ? 'text-[#8C2D19]' : 'text-[#165738]'
                }`}
              >
                {formatCurrency(fin.outstandingReceivable, currency)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* SEPARATE CUSTOMER BILLING — EXTRA PRODUCTS (ISOLATED FROM BASE CONTRACT LEDGER) */}
      {extraProductBills.length > 0 && (
        <div className="bg-white rounded-[26px] border border-[#DFD8F7] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EFEBFB] text-[#42307D] flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#42307D] block">
                  Separate Customer Invoice · Extra Products
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                  Extra Products Separate Billing to Customer ({extraBillSummary.itemCount})
                </h3>
                <p className="text-xs text-[#6B726E]">
                  Billed independently from the main project contract ({formatCurrency(fin.baseQuotationTotal, currency)}).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
              <div className="px-3 py-2 rounded-2xl bg-[#EFEBFB] border border-[#DFD8F7]">
                <span className="text-[10px] text-[#42307D] block font-semibold">Separate Total</span>
                <strong className="text-[#2B1D54] font-extrabold">
                  {formatCurrency(extraBillSummary.grandTotal, currency)}
                </strong>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-[#E2F2E8] border border-[#CBE4D4]">
                <span className="text-[10px] text-[#17593A] block font-semibold">Paid</span>
                <strong className="text-[#143D2B] font-extrabold">
                  {formatCurrency(extraBillSummary.paidTotal, currency)}
                </strong>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8]">
                <span className="text-[10px] text-[#7A5108] block font-semibold">Balance Due</span>
                <strong className="text-[#1E1A14] font-extrabold">
                  {formatCurrency(extraBillSummary.balanceDue, currency)}
                </strong>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
            <table className="w-full min-w-[760px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEBFB]/60 border-b border-[#DFD8F7] text-[11px] font-bold text-[#42307D]">
                  <th className="py-2.5 px-4">Extra Product &amp; Specs</th>
                  <th className="py-2.5 px-4">Size / Color / Variety</th>
                  <th className="py-2.5 px-4 text-right">Qty &amp; Rate</th>
                  <th className="py-2.5 px-4 text-right">GST</th>
                  <th className="py-2.5 px-4 text-right">Separate Total</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE7]">
                {extraProductBills.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#1E2522]">{item.name}</div>
                      {item.spec && <div className="text-[11px] text-[#6B726E]">{item.spec}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {item.size && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px]">
                            {item.size}
                          </span>
                        )}
                        {item.color && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[10px]">
                            {item.color}
                          </span>
                        )}
                        {item.variety && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[10px]">
                            {item.variety}
                          </span>
                        )}
                        {!item.size && !item.color && !item.variety && (
                          <span className="text-[11px] text-[#8A918D]">Standard</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                      {item.quantity} {item.unit} × {formatCurrency(item.unitPrice, currency)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-[#6B726E]">
                      {item.taxPercent}%
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-extrabold text-[#1E2522] whitespace-nowrap">
                      {formatCurrency(item.total, currency)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={item.billingStatus}
                        onChange={(e) =>
                          handleUpdateExtraBillStatus(
                            item.id,
                            e.target.value as ExtraProductBillingItem['billingStatus']
                          )
                        }
                        className="text-[11px] font-bold py-1 px-2.5 rounded-full border border-[#DFD8F7] bg-[#EFEBFB] text-[#42307D] cursor-pointer"
                      >
                        <option value="Unbilled">Unbilled</option>
                        <option value="Billed Separately">Billed Separately</option>
                        <option value="Paid">Paid</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <DeleteActionButton
                        size="sm"
                        onClick={() => handleDeleteExtraBill(item.id, item.name)}
                        title="Remove extra product bill"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EDIT ADVANCE PAYMENT MODAL */}
      <AdaptiveModalShell
        isOpen={showEditAdvanceModal}
        onClose={() => setShowEditAdvanceModal(false)}
        title="Record / Edit Mobilization Advance"
        subtitle="Update advance payment amount, payment date, payment method, and reference"
      >
        <form onSubmit={handleSaveAdvance} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">
                Advance Amount ({currency}) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={advanceAmountInput}
                onChange={(e) => setAdvanceAmountInput(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Date *</label>
              <input
                type="date"
                required
                value={advanceDateInput}
                onChange={(e) => setAdvanceDateInput(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Method</label>
              <select
                value={advanceModeInput}
                onChange={(e) => setAdvanceModeInput(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold cursor-pointer"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                <option value="UPI / QR">UPI / GPay / PhonePe / QR</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Transaction Reference</label>
              <input
                type="text"
                value={advanceRefInput}
                onChange={(e) => setAdvanceRefInput(e.target.value)}
                placeholder="UTR / Cheque / Ref Number"
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#1E2522]">Receipt Voucher Number</label>
            <input
              type="text"
              value={advanceReceiptNoInput}
              onChange={(e) => setAdvanceReceiptNoInput(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
            />
          </div>

          <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditAdvanceModal(false)}
              className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-bold bg-black hover:bg-[#1E1E1E] text-white cursor-pointer"
            >
              Save Advance
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* EDIT PART PAYMENT MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(editingPartPayment)}
        onClose={() => setEditingPartPayment(null)}
        title="Edit Partial Payment Receipt"
        subtitle="Modify payment date, method, amount, and reference"
      >
        <form onSubmit={handleSavePartPayment} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#1E2522]">Milestone / Description *</label>
            <input
              type="text"
              required
              value={editPaymentTitle}
              onChange={(e) => setEditPaymentTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">
                Amount Received ({currency}) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={editPaymentAmount}
                onChange={(e) => setEditPaymentAmount(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Date *</label>
              <input
                type="date"
                required
                value={editPaymentDate}
                onChange={(e) => setEditPaymentDate(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Method</label>
              <select
                value={editPaymentMode}
                onChange={(e) => setEditPaymentMode(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold cursor-pointer"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                <option value="UPI / QR">UPI / GPay / PhonePe / QR</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Transaction Reference</label>
              <input
                type="text"
                value={editPaymentRef}
                onChange={(e) => setEditPaymentRef(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Receipt Voucher Number</label>
              <input
                type="text"
                value={editPaymentReceiptNo}
                onChange={(e) => setEditPaymentReceiptNo(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Notes</label>
              <input
                type="text"
                value={editPaymentNotes}
                onChange={(e) => setEditPaymentNotes(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingPartPayment(null)}
              className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-bold bg-black hover:bg-[#1E1E1E] text-white cursor-pointer"
            >
              Save Payment
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* EDIT SETTLEMENT MODAL */}
      <AdaptiveModalShell
        isOpen={showEditSettlementModal}
        onClose={() => setShowEditSettlementModal(false)}
        title="Edit Final Settlement Payment"
        subtitle="Update handover settlement amount, date, payment method, and certificate number"
      >
        <form onSubmit={handleSaveSettlement} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">
                Settlement Amount ({currency}) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={settleAmountInput}
                onChange={(e) => setSettleAmountInput(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Date *</label>
              <input
                type="date"
                required
                value={settleDateInput}
                onChange={(e) => setSettleDateInput(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Payment Method</label>
              <select
                value={settleModeInput}
                onChange={(e) => setSettleModeInput(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold cursor-pointer"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                <option value="UPI / QR">UPI / GPay / PhonePe / QR</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#1E2522]">Transaction Reference</label>
              <input
                type="text"
                value={settleRefInput}
                onChange={(e) => setSettleRefInput(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#1E2522]">Certificate / Receipt #</label>
            <input
              type="text"
              value={settleCertInput}
              onChange={(e) => setSettleCertInput(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-mono"
            />
          </div>

          <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditSettlementModal(false)}
              className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-bold bg-black hover:bg-[#1E1E1E] text-white cursor-pointer"
            >
              Save Settlement
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* CONFIRM DELETE MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(deletePartPaymentItem)}
        onClose={() => setDeletePartPaymentItem(null)}
        title="Delete Payment Receipt"
        subtitle="Are you sure you want to remove this payment record?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-[#4B524E]">
            This will permanently remove the payment of{' '}
            <strong>{formatCurrency(deletePartPaymentItem?.amount || 0, currency)}</strong> for "
            {deletePartPaymentItem?.milestoneTitle}" from the project payment ledger.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeletePartPaymentItem(null)}
              className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeletePartPayment}
              className="px-4 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
