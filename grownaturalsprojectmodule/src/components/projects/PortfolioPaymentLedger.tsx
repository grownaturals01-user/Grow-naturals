import React, { useMemo, useState } from 'react';
import {
  LandscapingProject,
  PartPayment,
  Currency,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import {
  BookOpen,
  Plus,
  Search,
  X,
  CheckCircle2,
  Coins,
  CreditCard,
  Wallet,
  Calendar,
  ArrowRight,
  Receipt,
  Check,
  Filter,
  ArrowUpDown,
  Pencil,
  Trash2,
} from 'lucide-react';

interface PortfolioPaymentLedgerProps {
  projects: LandscapingProject[];
  currency: Currency;
  onSelectProject: (projectId: string) => void;
}

type PaymentTypeCategory = 'advance' | 'partial' | 'settlement';
type PaymentMethodValue = 'Bank Transfer' | 'UPI / QR' | 'Cash' | 'Cheque' | 'Card';

interface PortfolioLedgerRow {
  id: string;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  clientName: string;
  date: string;
  type: PaymentTypeCategory;
  typeLabel: string;
  description: string;
  paymentMethod: string;
  referenceNo: string;
  receiptNo: string;
  amount: number;
  notes?: string;
  balanceDueAfter: number;
  contractValue: number;
  sourceKind: 'advance' | 'part_payment' | 'settlement';
  rawPartPaymentId?: string;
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

const getTypeBadgeStyle = (type: PaymentTypeCategory): string => {
  if (type === 'advance') return 'bg-[#E2F2E8] text-[#143D2B] border-[#CBE4D4]';
  if (type === 'settlement') return 'bg-[#EFEBFB] text-[#42307D] border-[#DFD8F7]';
  return 'bg-[#E9F2FC] text-[#184B8C] border-[#D6E6F9]';
};

export const PortfolioPaymentLedger: React.FC<PortfolioPaymentLedgerProps> = ({
  projects,
  currency,
  onSelectProject,
}) => {
  const {
    recordAdvancePayment,
    addPartPayment,
    recordFinalSettlement,
    updateProject,
    updatePartPayment,
    deletePartPayment,
  } = useProjects();

  // Filters
  const [typeFilter, setTypeFilter] = useState<'all' | PaymentTypeCategory>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Log Payment Modal State
  const [showLogModal, setShowLogModal] = useState(false);
  const [modalProjectId, setModalProjectId] = useState<string>(projects[0]?.id || '');
  const [modalType, setModalType] = useState<PaymentTypeCategory>('partial');
  const [modalDate, setModalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [modalMethod, setModalMethod] = useState<PaymentMethodValue>('UPI / QR');
  const [modalAmount, setModalAmount] = useState<number>(0);
  const [modalMilestone, setModalMilestone] = useState<string>('Milestone Partial Payment');
  const [modalReference, setModalReference] = useState<string>('');
  const [modalReceiptNo, setModalReceiptNo] = useState<string>('');
  const [modalNotes, setModalNotes] = useState<string>('');

  // Edit / Delete Payment Ledger Entry State
  const [editingRow, setEditingRow] = useState<PortfolioLedgerRow | null>(null);
  const [deleteConfirmRow, setDeleteConfirmRow] = useState<PortfolioLedgerRow | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editMethod, setEditMethod] = useState<PaymentMethodValue>('UPI / QR');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editMilestone, setEditMilestone] = useState<string>('');
  const [editReference, setEditReference] = useState<string>('');
  const [editReceiptNo, setEditReceiptNo] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');

  // Portfolio-level metrics & project summaries
  const portfolioSummary = useMemo(() => {
    let totalContract = 0;
    let totalAdvanceReceived = 0;
    let totalExpectedAdvance = 0;
    let totalPartialReceived = 0;
    let totalSettlementReceived = 0;
    let totalBalanceDue = 0;
    let projectsWithBalanceDue = 0;

    const projectSummaries = projects.map((project) => {
      const fin = calculateProjectFinancials(project);
      const advance = fin.advanceReceived;
      const expectedAdvance = Number(project.step4Planning?.advanceTargetAmount ?? 0);
      const partialOnly = fin.partPaymentsTotal;
      const settlementOnly = fin.settlementPaymentReceived;
      const partialPlusSettlement = partialOnly + settlementOnly;

      totalContract += fin.totalContractValue;
      totalAdvanceReceived += advance;
      totalExpectedAdvance += expectedAdvance;
      totalPartialReceived += partialOnly;
      totalSettlementReceived += settlementOnly;
      totalBalanceDue += fin.outstandingReceivable;
      if (fin.outstandingReceivable > 0) projectsWithBalanceDue += 1;

      return {
        project,
        code: project.convertedProjectId || project.code,
        fin,
        advance,
        expectedAdvance,
        partialCount: (project.step6ExtraWork?.partPayments || []).length,
        partialPlusSettlement,
      };
    });

    const totalCollected = totalAdvanceReceived + totalPartialReceived + totalSettlementReceived;
    const collectionPercent =
      totalContract > 0 ? Math.min(100, Math.round((totalCollected / totalContract) * 100)) : 0;

    return {
      totalContract,
      totalAdvanceReceived,
      totalExpectedAdvance,
      totalPartialReceived,
      totalSettlementReceived,
      totalCollected,
      totalBalanceDue,
      projectsWithBalanceDue,
      collectionPercent,
      projectSummaries,
    };
  }, [projects]);

  // Build chronological payment ledger entries with running project balance due
  const allLedgerRows = useMemo(() => {
    const rows: PortfolioLedgerRow[] = [];

    projects.forEach((project) => {
      const fin = calculateProjectFinancials(project);
      const code = project.convertedProjectId || project.code;
      const clientName = project.step1Enquiry?.clientName || 'Client';
      const contractValue = fin.totalContractValue;

      const projectEntries: Array<Omit<PortfolioLedgerRow, 'balanceDueAfter' | 'contractValue'>> = [];

      // 1. Advance Payment (Step 4)
      const advAmount = Number(project.step4Planning?.advanceReceivedAmount || 0);
      if (advAmount > 0) {
        projectEntries.push({
          id: `${project.id}-adv`,
          projectId: project.id,
          projectCode: code,
          projectTitle: project.title,
          clientName,
          date: project.step4Planning?.advancePaymentDate || project.convertedDate || project.createdAt,
          type: 'advance',
          typeLabel: 'Advance Payment',
          description: 'Project Mobilization Advance',
          paymentMethod: normalizePaymentMethod(project.step4Planning?.paymentMode),
          referenceNo: project.step4Planning?.transactionReference || '—',
          receiptNo: project.step4Planning?.advanceReceiptNumber || 'ADV-REC',
          amount: advAmount,
          notes:
            project.step4Planning?.advanceTargetAmount > 0
              ? `Expected Advance: ${formatCurrency(project.step4Planning.advanceTargetAmount, currency)}`
              : undefined,
          sourceKind: 'advance',
        });
      }

      // 2. Partial Payments (Step 6)
      (project.step6ExtraWork?.partPayments || []).forEach((pp: PartPayment) => {
        const isAdvInstallment = pp.milestoneTitle?.toLowerCase().includes('advance');
        projectEntries.push({
          id: `${project.id}-pp-${pp.id}`,
          projectId: project.id,
          projectCode: code,
          projectTitle: project.title,
          clientName,
          date: pp.date,
          type: isAdvInstallment ? 'advance' : 'partial',
          typeLabel: isAdvInstallment ? 'Advance Payment' : 'Partial Payment',
          description: pp.milestoneTitle || 'Milestone Part Payment',
          paymentMethod: normalizePaymentMethod(pp.paymentMode),
          referenceNo: pp.referenceNo || '—',
          receiptNo: pp.receiptNumber || 'REC',
          amount: Number(pp.amount || 0),
          notes: pp.notes,
          sourceKind: 'part_payment',
          rawPartPaymentId: pp.id,
        });
      });

      // 3. Final Settlement (Step 7)
      const setAmount = Number(project.step7Settlement?.finalSettlementPaymentReceived || 0);
      if (setAmount > 0) {
        projectEntries.push({
          id: `${project.id}-settle`,
          projectId: project.id,
          projectCode: code,
          projectTitle: project.title,
          clientName,
          date:
            project.step7Settlement?.settlementPaymentDate ||
            project.step7Settlement?.completionDate ||
            project.updatedAt,
          type: 'settlement',
          typeLabel: 'Final Settlement',
          description: 'Final Handover & Settlement Receipt',
          paymentMethod: normalizePaymentMethod(project.step7Settlement?.settlementPaymentMode),
          referenceNo: project.step7Settlement?.settlementRef || '—',
          receiptNo: project.step7Settlement?.completionCertificateNumber || 'FINAL-SET',
          amount: setAmount,
          notes: project.step7Settlement?.handoverSignedBy
            ? `Signed by ${project.step7Settlement.handoverSignedBy}`
            : undefined,
          sourceKind: 'settlement',
        });
      }

      // Sort chronologically inside this project to calculate running balance due after each entry
      projectEntries.sort((a, b) => {
        const cmp = (a.date || '').localeCompare(b.date || '');
        if (cmp !== 0) return cmp;
        const order = { advance: 0, partial: 1, settlement: 2 };
        return order[a.type] - order[b.type];
      });

      let runningPaid = 0;
      projectEntries.forEach((entry) => {
        runningPaid += entry.amount;
        rows.push({
          ...entry,
          contractValue,
          balanceDueAfter: Math.max(0, contractValue - runningPaid),
        });
      });
    });

    return rows;
  }, [projects, currency]);

  // Apply user filters & sort
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allLedgerRows.filter((r) => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (methodFilter !== 'all' && r.paymentMethod !== methodFilter) return false;
      if (projectFilter !== 'all' && r.projectId !== projectFilter) return false;
      if (q) {
        const matches =
          r.projectCode.toLowerCase().includes(q) ||
          r.projectTitle.toLowerCase().includes(q) ||
          r.clientName.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.referenceNo.toLowerCase().includes(q) ||
          r.receiptNo.toLowerCase().includes(q) ||
          r.paymentMethod.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      return sortOrder === 'newest' ? -cmp : cmp;
    });
  }, [allLedgerRows, typeFilter, methodFilter, projectFilter, searchQuery, sortOrder]);

  const counts = useMemo(() => {
    return {
      all: allLedgerRows.length,
      advance: allLedgerRows.filter((r) => r.type === 'advance').length,
      partial: allLedgerRows.filter((r) => r.type === 'partial').length,
      settlement: allLedgerRows.filter((r) => r.type === 'settlement').length,
    };
  }, [allLedgerRows]);

  // Open Log Payment Modal
  const openLogPaymentModal = (targetProject?: LandscapingProject) => {
    const p = targetProject || projects.find((pr) => pr.id === projectFilter) || projects[0];
    if (!p) return;
    const fin = calculateProjectFinancials(p);
    const hasAdvance = fin.advanceReceived > 0;
    const initialType: PaymentTypeCategory = !hasAdvance ? 'advance' : 'partial';
    const suggestedAmount =
      !hasAdvance && Number(p.step4Planning?.advanceTargetAmount || 0) > 0
        ? Number(p.step4Planning.advanceTargetAmount)
        : fin.outstandingReceivable > 0
        ? Math.min(fin.outstandingReceivable, Math.round(fin.outstandingReceivable))
        : 25000;

    setModalProjectId(p.id);
    setModalType(initialType);
    setModalDate(new Date().toISOString().split('T')[0]);
    setModalMethod('UPI / QR');
    setModalAmount(suggestedAmount);
    setModalMilestone(
      initialType === 'advance' ? 'Project Mobilization Advance' : 'Milestone Partial Payment'
    );
    setModalReference(`TXN-${Date.now().toString().slice(-6)}`);
    setModalReceiptNo(`REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setModalNotes('');
    setShowLogModal(true);
  };

  const selectedModalProject = useMemo(
    () => projects.find((p) => p.id === modalProjectId) || projects[0],
    [projects, modalProjectId]
  );

  const selectedModalFin = useMemo(
    () => (selectedModalProject ? calculateProjectFinancials(selectedModalProject) : null),
    [selectedModalProject]
  );

  const handleProjectChangeInModal = (newProjectId: string) => {
    setModalProjectId(newProjectId);
    const p = projects.find((pr) => pr.id === newProjectId);
    if (!p) return;
    const fin = calculateProjectFinancials(p);
    if (fin.outstandingReceivable > 0) {
      setModalAmount(fin.outstandingReceivable);
    }
  };

  const handleTypeChangeInModal = (newType: PaymentTypeCategory) => {
    setModalType(newType);
    if (newType === 'advance') {
      setModalMilestone('Project Mobilization Advance');
    } else if (newType === 'settlement') {
      setModalMilestone('Final Handover Settlement');
      if (selectedModalFin && selectedModalFin.outstandingReceivable > 0) {
        setModalAmount(selectedModalFin.outstandingReceivable);
      }
    } else {
      setModalMilestone('Milestone Partial Payment');
    }
  };

  const handleLogPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModalProject || Number(modalAmount) <= 0) return;

    const amt = Number(modalAmount);
    const receipt = modalReceiptNo.trim() || `REC-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    const ref = modalReference.trim() || `REF-${Date.now().toString().slice(-6)}`;
    const existingAdvance = Number(selectedModalProject.step4Planning?.advanceReceivedAmount || 0);
    const existingSettlement = Number(
      selectedModalProject.step7Settlement?.finalSettlementPaymentReceived || 0
    );

    if (modalType === 'advance' && existingAdvance === 0) {
      recordAdvancePayment(selectedModalProject.id, {
        amount: amt,
        date: modalDate,
        mode: modalMethod,
        reference: ref,
        receiptNo: receipt,
      });
    } else if (modalType === 'settlement' && existingSettlement === 0) {
      recordFinalSettlement(selectedModalProject.id, {
        amount: amt,
        date: modalDate,
        mode: modalMethod,
        ref,
        signedBy: selectedModalProject.step1Enquiry?.clientName || 'Client',
      });
    } else {
      const titlePrefix =
        modalType === 'advance'
          ? 'Advance Payment'
          : modalType === 'settlement'
          ? 'Final Settlement'
          : modalMilestone.trim() || 'Partial Payment';
      const fullTitle =
        modalType === 'advance' && modalMilestone.trim() && !modalMilestone.toLowerCase().includes('advance')
          ? `Advance Payment — ${modalMilestone.trim()}`
          : titlePrefix;

      addPartPayment(selectedModalProject.id, {
        milestoneTitle: fullTitle,
        date: modalDate,
        amount: amt,
        paymentMode: modalMethod,
        referenceNo: ref,
        receiptNumber: receipt,
        notes: modalNotes.trim() || `${modalMethod} payment logged on ${modalDate}`,
      });
    }

    setShowLogModal(false);
    triggerToast(
      `Logged ${formatCurrency(amt, currency)} (${modalMethod}) for ${
        selectedModalProject.convertedProjectId || selectedModalProject.code
      }`
    );
  };

  const handleOpenEditRow = (row: PortfolioLedgerRow) => {
    const validMethods: PaymentMethodValue[] = ['Bank Transfer', 'UPI / QR', 'Cash', 'Cheque', 'Card'];
    const matchedMethod = validMethods.includes(row.paymentMethod as PaymentMethodValue)
      ? (row.paymentMethod as PaymentMethodValue)
      : 'Bank Transfer';
    setEditingRow(row);
    setEditDate(row.date || new Date().toISOString().split('T')[0]);
    setEditMethod(matchedMethod);
    setEditAmount(row.amount || 0);
    setEditMilestone(row.description || '');
    setEditReference(row.referenceNo === '—' ? '' : row.referenceNo);
    setEditReceiptNo(row.receiptNo || '');
    setEditNotes(row.notes || '');
  };

  const handleSaveEditRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow || Number(editAmount) <= 0) return;
    const targetProject = projects.find((p) => p.id === editingRow.projectId);
    if (!targetProject) return;

    const amt = Number(editAmount);
    if (editingRow.sourceKind === 'advance') {
      updateProject({
        ...targetProject,
        step4Planning: {
          ...targetProject.step4Planning,
          advanceReceivedAmount: amt,
          advancePaymentDate: editDate,
          paymentMode: editMethod,
          transactionReference: editReference.trim() || targetProject.step4Planning.transactionReference,
          advanceReceiptNumber: editReceiptNo.trim() || targetProject.step4Planning.advanceReceiptNumber,
          isAdvanceReceived: amt > 0,
        },
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else if (editingRow.sourceKind === 'part_payment' && editingRow.rawPartPaymentId) {
      updatePartPayment(targetProject.id, editingRow.rawPartPaymentId, {
        milestoneTitle: editMilestone.trim() || editingRow.description,
        date: editDate,
        amount: amt,
        paymentMode: editMethod,
        referenceNo: editReference.trim() || '—',
        receiptNumber: editReceiptNo.trim() || 'REC',
        notes: editNotes.trim() || undefined,
      });
    } else if (editingRow.sourceKind === 'settlement') {
      updateProject({
        ...targetProject,
        step7Settlement: {
          ...targetProject.step7Settlement,
          finalSettlementPaymentReceived: amt,
          settlementPaymentDate: editDate,
          settlementPaymentMode: editMethod,
          settlementRef: editReference.trim() || targetProject.step7Settlement.settlementRef,
          completionCertificateNumber:
            editReceiptNo.trim() || targetProject.step7Settlement.completionCertificateNumber,
        },
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }

    setEditingRow(null);
    triggerToast(`Updated payment entry (${formatCurrency(amt, currency)}) for ${editingRow.projectCode}`);
  };

  const handleConfirmDeleteRow = () => {
    if (!deleteConfirmRow) return;
    const targetProject = projects.find((p) => p.id === deleteConfirmRow.projectId);
    if (!targetProject) {
      setDeleteConfirmRow(null);
      return;
    }

    if (deleteConfirmRow.sourceKind === 'advance') {
      updateProject({
        ...targetProject,
        step4Planning: {
          ...targetProject.step4Planning,
          advanceReceivedAmount: 0,
          isAdvanceReceived: false,
          advancePaymentDate: '',
          transactionReference: '',
        },
        updatedAt: new Date().toISOString().split('T')[0],
      });
    } else if (deleteConfirmRow.sourceKind === 'part_payment' && deleteConfirmRow.rawPartPaymentId) {
      deletePartPayment(targetProject.id, deleteConfirmRow.rawPartPaymentId);
    } else if (deleteConfirmRow.sourceKind === 'settlement') {
      updateProject({
        ...targetProject,
        step7Settlement: {
          ...targetProject.step7Settlement,
          finalSettlementPaymentReceived: 0,
          settlementPaymentDate: '',
          settlementRef: '',
          isFullySettled: false,
        },
        updatedAt: new Date().toISOString().split('T')[0],
      });
    }

    triggerToast(`Deleted ${deleteConfirmRow.typeLabel} from ${deleteConfirmRow.projectCode}`);
    setDeleteConfirmRow(null);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-3.5 bg-[#E2F2E8] border border-[#B8DEC6] text-[#143D2B] rounded-2xl text-xs font-bold flex items-center gap-2 shadow-2xs animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#165738] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ROW 1: 4 PASTEL KPI CARDS (PORTFOLIO PAYMENT LEDGER SUMMARY)              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 sm:p-5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5E4A2C]">Total Contract Value</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-[#6B4E1B]" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E1A14] tabular-nums">
              {formatCurrency(portfolioSummary.totalContract, currency)}
            </div>
            <p className="text-[11px] font-medium text-[#7A6647] mt-0.5">
              Across {projects.length} active project{projects.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-[22px] p-4 sm:p-5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2A5C43]">Advance Payments Received</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <Coins className="w-4 h-4 text-[#185437]" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#123825] tabular-nums">
              {formatCurrency(portfolioSummary.totalAdvanceReceived, currency)}
            </div>
            <p className="text-[11px] font-medium text-[#3B6E54] mt-0.5 tabular-nums">
              {portfolioSummary.totalExpectedAdvance > 0
                ? `Expected Advance: ${formatCurrency(portfolioSummary.totalExpectedAdvance, currency)}`
                : `${counts.advance} advance receipt${counts.advance === 1 ? '' : 's'} logged`}
            </p>
          </div>
        </div>

        <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[22px] p-4 sm:p-5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#2E5072]">Partial & Milestone Paid</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-[#1B4D7E]" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#102438] tabular-nums">
              {formatCurrency(
                portfolioSummary.totalPartialReceived + portfolioSummary.totalSettlementReceived,
                currency
              )}
            </div>
            <p className="text-[11px] font-medium text-[#46688A] mt-0.5">
              {counts.partial + counts.settlement} partial / settlement receipt
              {counts.partial + counts.settlement === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="bg-[#FAE8EC] border border-[#F2D1D9] rounded-[22px] p-4 sm:p-5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E2D3D]">Total Balance Due</span>
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-[#7D263A]" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="text-xl sm:text-2xl font-extrabold text-[#2B0D15] tabular-nums">
              {formatCurrency(portfolioSummary.totalBalanceDue, currency)}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-white/80 h-1.5 rounded-full overflow-hidden">
                <div
                  style={{ width: `${portfolioSummary.collectionPercent}%` }}
                  className="bg-[#143D2B] h-full rounded-full"
                />
              </div>
              <span className="text-[11px] font-bold text-[#6E2D3D] tabular-nums">
                {portfolioSummary.collectionPercent}% collected
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: PROJECT-WISE ADVANCE, PARTIAL & BALANCE DUE SUMMARY                */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                Project Balance Due Summary
              </h2>
              <p className="text-xs text-[#6B726E]">
                Track advance received, partial payments, and remaining balance due per project
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openLogPaymentModal()}
            className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Payment</span>
          </button>
        </div>

        <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
          <table className="w-full min-w-[780px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                <th className="py-3 px-4">Project & Client</th>
                <th className="py-3 px-4 text-right">Contract Value</th>
                <th className="py-3 px-4 text-right">Advance Received</th>
                <th className="py-3 px-4 text-right">Partial Payments</th>
                <th className="py-3 px-4 min-w-[150px]">Collected</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE7]">
              {portfolioSummary.projectSummaries.map(
                ({ project, code, fin, advance, expectedAdvance, partialCount, partialPlusSettlement }) => {
                  const pct = fin.collectionProgressPercent;
                  return (
                    <tr
                      key={project.id}
                      onClick={() => onSelectProject(project.id)}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 min-w-[210px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2 py-0.5 rounded-md whitespace-nowrap">
                            {code}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-[#1E2522] group-hover:text-black truncate max-w-[200px]">
                              {project.title}
                            </div>
                            <div className="text-[11px] text-[#6B726E] truncate">
                              {project.step1Enquiry?.clientName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-bold text-[#1E2522] tabular-nums whitespace-nowrap">
                        {formatCurrency(fin.totalContractValue, currency)}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#165738]">
                          {formatCurrency(advance, currency)}
                        </div>
                        {expectedAdvance > 0 && advance < expectedAdvance && (
                          <div className="text-[10px] text-[#7A6647]">
                            Req: {formatCurrency(expectedAdvance, currency)}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#184B8C]">
                          {formatCurrency(partialPlusSettlement, currency)}
                        </div>
                        <div className="text-[10px] text-[#6B726E]">
                          {partialCount} receipt{partialCount === 1 ? '' : 's'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                            <span className="text-[#165738]">
                              {formatCurrency(fin.totalCollected, currency)}
                            </span>
                            <span className="text-[#6B726E]">{pct}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-[#EFE9DF] rounded-full overflow-hidden">
                            <div
                              style={{ width: `${Math.min(100, pct)}%` }}
                              className="h-full bg-[#143D2B] rounded-full"
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        {fin.outstandingReceivable > 0 ? (
                          <span className="font-extrabold text-[#8C2D19]">
                            {formatCurrency(fin.outstandingReceivable, currency)}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#165738]">
                            Settled
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openLogPaymentModal(project);
                            }}
                            className="px-3 py-1 rounded-full bg-[#E9F4ED] hover:bg-[#D5EAD9] text-[#143D2B] text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Log Payment</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectProject(project.id);
                            }}
                            className="p-1.5 rounded-full text-[#6B726E] hover:text-black hover:bg-[#F7F3EC] cursor-pointer"
                            title="Open project ledger"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 3: CHRONOLOGICAL PAYMENT LEDGER (ADVANCE, PARTIAL, METHODS & DATES)   */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E9F2FC] text-[#184B8C] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                Payment Ledger Register
              </h3>
              <p className="text-xs text-[#6B726E]">
                Complete receipt log with payment dates, payment methods, UTR references & running balance due
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#3B423D] border border-[#E6DFD3] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>

            <button
              type="button"
              onClick={() => openLogPaymentModal()}
              className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log New Payment</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Payment Type Filter Pills */}
          <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'all', label: 'All Payments', count: counts.all },
                { id: 'advance', label: 'Advance', count: counts.advance },
                { id: 'partial', label: 'Partial Payments', count: counts.partial },
                { id: 'settlement', label: 'Final Settlement', count: counts.settlement },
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

          {/* Method + Project + Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 xl:max-w-2xl">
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

            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3.5 py-2 text-xs font-bold bg-[#FAF8F4] border border-[#EAE5DC] rounded-full text-[#1E2522] focus:outline-none focus:border-[#143D2B] cursor-pointer max-w-[220px]"
              aria-label="Filter by project"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.convertedProjectId || p.code} · {p.title}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search receipt, UTR, client..."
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
        {filteredRows.length === 0 ? (
          <div className="p-10 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#EAE5DC] text-[#6B726E] flex items-center justify-center mx-auto">
              <Filter className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-[#6B726E]">
              No payment ledger entries match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setMethodFilter('all');
                setProjectFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-1.5 rounded-full bg-black text-white text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
            <table className="w-full min-w-[840px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4">Project & Client</th>
                  <th className="py-3 px-4">Type & Description</th>
                  <th className="py-3 px-4">Method & Reference</th>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4 text-right">Amount Received</th>
                  <th className="py-3 px-4 text-right">Balance Due After</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE7]">
                {filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => onSelectProject(row.projectId)}
                    className="hover:bg-[#FAF8F4] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#4B524E] whitespace-nowrap tabular-nums">
                      {row.date}
                    </td>

                    <td className="py-3 px-4 min-w-[180px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2 py-0.5 rounded-md whitespace-nowrap">
                          {row.projectCode}
                        </span>
                        <span className="font-bold text-[#1E2522] truncate max-w-[170px]">
                          {row.projectTitle}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#6B726E] block mt-0.5 truncate">
                        {row.clientName}
                      </span>
                    </td>

                    <td className="py-3 px-4 min-w-[190px]">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border mb-1 ${getTypeBadgeStyle(
                          row.type
                        )}`}
                      >
                        {row.typeLabel}
                      </span>
                      <div className="font-bold text-[#1E2522]">{row.description}</div>
                      {row.notes && (
                        <div className="text-[11px] text-[#6B726E] truncate max-w-[220px]">
                          {row.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getMethodBadgeStyle(
                          row.paymentMethod
                        )}`}
                      >
                        {row.paymentMethod}
                      </span>
                      <div className="font-mono text-[11px] text-[#6B726E] mt-1">
                        Ref: {row.referenceNo}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold text-[#4B524E] bg-[#F7F3EC] px-2.5 py-0.5 rounded-md border border-[#EAE5DC]">
                        {row.receiptNo}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-extrabold text-[#165738] tabular-nums whitespace-nowrap">
                      + {formatCurrency(row.amount, currency)}
                    </td>

                    <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                      {row.balanceDueAfter > 0 ? (
                        <span className="font-bold text-[#1E2522]">
                          {formatCurrency(row.balanceDueAfter, currency)}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#165738]">
                          Settled
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <EditActionButton
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditRow(row);
                          }}
                          title="Edit payment entry"
                        />
                        <DeleteActionButton
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmRow(row);
                          }}
                          title="Delete payment entry"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between text-[11px] text-[#6B726E] flex-wrap gap-2">
          <span>
            Showing <strong className="text-[#1E2522] tabular-nums">{filteredRows.length}</strong> of{' '}
            <strong className="text-[#1E2522] tabular-nums">{allLedgerRows.length}</strong> payment receipts
          </span>
          <span>
            Filtered Collected:{' '}
            <strong className="text-[#165738] font-extrabold tabular-nums">
              {formatCurrency(
                filteredRows.reduce((s, r) => s + r.amount, 0),
                currency
              )}
            </strong>
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LOG PAYMENT MODAL (PORTFOLIO-WIDE)                                        */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={showLogModal}
        onClose={() => setShowLogModal(false)}
        title="Log Client Payment"
        subtitle="Record advance, partial milestone payment, or final settlement with payment date & method"
      >
        <form onSubmit={handleLogPaymentSubmit} className="p-6 space-y-4 text-xs">
          {/* Project Select */}
          <div className="space-y-1">
            <label className="font-bold text-[#1E2522] block">Project *</label>
            <select
              required
              value={modalProjectId}
              onChange={(e) => handleProjectChangeInModal(e.target.value)}
              className="w-full font-bold py-2.5 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.convertedProjectId || p.code} · {p.title} ({p.step1Enquiry?.clientName})
                </option>
              ))}
            </select>
          </div>

          {/* Live Financial Snapshot for Selected Project */}
          {selectedModalFin && (
            <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
                  Contract Value
                </span>
                <span className="font-extrabold text-[#1E2522] tabular-nums">
                  {formatCurrency(selectedModalFin.totalContractValue, currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-[#2A5C43] block">
                  Total Received
                </span>
                <span className="font-extrabold text-[#165738] tabular-nums">
                  {formatCurrency(selectedModalFin.totalCollected, currency)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-[#7D263A] block">
                  Balance Due
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold text-[#8C2D19] tabular-nums">
                    {formatCurrency(selectedModalFin.outstandingReceivable, currency)}
                  </span>
                  {selectedModalFin.outstandingReceivable > 0 && (
                    <button
                      type="button"
                      onClick={() => setModalAmount(selectedModalFin.outstandingReceivable)}
                      className="text-[10px] font-bold text-[#143D2B] bg-[#E2F2E8] px-1.5 py-0.5 rounded-md hover:bg-[#CBE4D4] cursor-pointer"
                    >
                      Fill Due
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Payment Type Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#1E2522] block">Payment Type *</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'advance', label: 'Advance Payment' },
                  { id: 'partial', label: 'Partial Payment' },
                  { id: 'settlement', label: 'Final Settlement' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTypeChangeInModal(opt.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    modalType === opt.id
                      ? 'bg-black text-white border-black'
                      : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:border-[#143D2B]/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#6B726E]" />
                  Payment Date *
                </span>
              </label>
              <input
                type="date"
                required
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Payment Method *</label>
              <select
                value={modalMethod}
                onChange={(e) => setModalMethod(e.target.value as PaymentMethodValue)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
              >
                <option value="UPI / QR">UPI / QR</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Amount Received (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={modalAmount || ''}
                onChange={(e) => setModalAmount(Number(e.target.value))}
                className="w-full font-mono text-sm font-black py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Receipt Voucher #</label>
              <input
                type="text"
                value={modalReceiptNo}
                onChange={(e) => setModalReceiptNo(e.target.value)}
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Milestone / Description *</label>
              <input
                type="text"
                required
                value={modalMilestone}
                onChange={(e) => setModalMilestone(e.target.value)}
                placeholder="e.g. Milestone 2 - Turf & Irrigation"
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Reference / UTR / Cheque No.</label>
              <input
                type="text"
                value={modalReference}
                onChange={(e) => setModalReference(e.target.value)}
                placeholder="UTR / UPI Ref / Cheque #"
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[#1E2522] block">Notes (Optional)</label>
            <input
              type="text"
              value={modalNotes}
              onChange={(e) => setModalNotes(e.target.value)}
              placeholder="Any remarks about payment mode or milestone release..."
              className="w-full font-medium py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
            />
          </div>

          <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogModal(false)}
              className="px-4 py-2 rounded-full text-[#4B524E] hover:bg-[#F7F3EC] font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save to Payment Ledger</span>
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* EDIT PAYMENT ENTRY MODAL                                                  */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title={`Edit ${editingRow?.typeLabel || 'Payment'}`}
        subtitle={
          editingRow
            ? `${editingRow.projectCode} · ${editingRow.projectTitle} (${editingRow.clientName})`
            : ''
        }
      >
        <form onSubmit={handleSaveEditRow} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Payment Date *</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Payment Method *</label>
              <select
                value={editMethod}
                onChange={(e) => setEditMethod(e.target.value as PaymentMethodValue)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
              >
                <option value="UPI / QR">UPI / QR</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Amount Received ({currency}) *</label>
              <input
                type="number"
                required
                min="1"
                value={editAmount || ''}
                onChange={(e) => setEditAmount(Number(e.target.value))}
                className="w-full font-mono text-sm font-black py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Receipt / Cert #</label>
              <input
                type="text"
                value={editReceiptNo}
                onChange={(e) => setEditReceiptNo(e.target.value)}
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {editingRow?.sourceKind === 'part_payment' && (
              <div className="space-y-1">
                <label className="font-bold text-[#1E2522] block">Milestone / Description *</label>
                <input
                  type="text"
                  required
                  value={editMilestone}
                  onChange={(e) => setEditMilestone(e.target.value)}
                  className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
                />
              </div>
            )}

            <div className={`space-y-1 ${editingRow?.sourceKind !== 'part_payment' ? 'col-span-2' : ''}`}>
              <label className="font-bold text-[#1E2522] block">Reference / UTR / Cheque No.</label>
              <input
                type="text"
                value={editReference}
                onChange={(e) => setEditReference(e.target.value)}
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          {editingRow?.sourceKind === 'part_payment' && (
            <div className="space-y-1">
              <label className="font-bold text-[#1E2522] block">Notes (Optional)</label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full font-medium py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          )}

          <div className="pt-3 border-t border-[#F1EDE5] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="px-4 py-2 rounded-full text-[#4B524E] hover:bg-[#F7F3EC] font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* DELETE PAYMENT CONFIRMATION MODAL                                         */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteConfirmRow)}
        onClose={() => setDeleteConfirmRow(null)}
        title="Delete Payment Receipt"
        subtitle="Remove this payment entry from the project ledger?"
      >
        <div className="p-6 space-y-4 text-xs">
          <p className="text-[#4B524E] leading-relaxed">
            Are you sure you want to delete the{' '}
            <strong>{deleteConfirmRow?.typeLabel}</strong> of{' '}
            <strong className="text-[#143D2B] tabular-nums">
              {deleteConfirmRow ? formatCurrency(deleteConfirmRow.amount, currency) : ''}
            </strong>{' '}
            recorded on <strong>{deleteConfirmRow?.date}</strong> for{' '}
            <strong>{deleteConfirmRow?.projectCode}</strong>? Project balance due will recalculate automatically.
          </p>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeleteConfirmRow(null)}
              className="px-4 py-2 rounded-full font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteRow}
              className="px-5 py-2 rounded-full font-bold bg-[#991B1B] hover:bg-[#7F1D1D] text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Receipt</span>
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
