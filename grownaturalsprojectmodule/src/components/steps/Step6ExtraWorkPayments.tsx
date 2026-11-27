import React, { useState } from 'react';
import { LandscapingProject, ExtraWorkItem, PartPayment } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { Layers, Plus, CheckCircle, ArrowRight, Banknote, ShieldAlert, Check, Clock, XCircle, Receipt, Pencil, Trash2, X } from 'lucide-react';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface Step6ExtraWorkPaymentsProps {
  project: LandscapingProject;
}

export const Step6ExtraWorkPayments: React.FC<Step6ExtraWorkPaymentsProps> = ({ project }) => {
  const { addExtraWorkItem, updateExtraWorkItem, deleteExtraWorkItem, updateExtraWorkStatus, addPartPayment, updatePartPayment, deletePartPayment, setSelectedStep, currency } = useProjects();
  const financials = calculateProjectFinancials(project);

  // New Extra work form state
  const [ewTitle, setEwTitle] = useState('');
  const [ewCategory, setEwCategory] = useState<ExtraWorkItem['category']>('Hardscaping');
  const [ewDesc, setEwDesc] = useState('');
  const [ewQuoted, setEwQuoted] = useState(25000);
  const [ewCost, setEwCost] = useState(15000);

  // New Part payment form state
  const [ppMilestone, setPpMilestone] = useState('');
  const [ppAmount, setPpAmount] = useState(100000);
  const [ppDate, setPpDate] = useState(new Date().toISOString().split('T')[0]);
  const [ppMode, setPpMode] = useState<PartPayment['paymentMode']>('Bank Transfer');
  const [ppRef, setPpRef] = useState(`TXN-${Date.now().toString().slice(-6)}`);
  const [ppReceipt, setPpReceipt] = useState(`TF-REC-${project.code}-0${(project.step6ExtraWork?.partPayments?.length || 0) + 2}`);
  const [ppNotes, setPpNotes] = useState('');
  const [ewFormError, setEwFormError] = useState<string | null>(null);
  const [ppFormError, setPpFormError] = useState<string | null>(null);

  // Extra work editing state
  const [editingEwId, setEditingEwId] = useState<string | null>(null);
  const [editEwTitle, setEditEwTitle] = useState('');
  const [editEwCategory, setEditEwCategory] = useState<ExtraWorkItem['category']>('Hardscaping');
  const [editEwQuoted, setEditEwQuoted] = useState(0);
  const [editEwCost, setEditEwCost] = useState(0);
  const [editEwDesc, setEditEwDesc] = useState('');

  const startEditEw = (ew: ExtraWorkItem) => {
    setEditingEwId(ew.id);
    setEditEwTitle(ew.title);
    setEditEwCategory(ew.category);
    setEditEwQuoted(ew.quotedToClient);
    setEditEwCost(ew.estimatedInternalCost);
    setEditEwDesc(ew.description);
  };

  const saveEditEw = (id: string) => {
    if (!editEwTitle.trim()) return;
    updateExtraWorkItem(project.id, id, {
      title: editEwTitle.trim(),
      category: editEwCategory,
      quotedToClient: Number(editEwQuoted) || 0,
      estimatedInternalCost: Number(editEwCost) || 0,
      description: editEwDesc.trim(),
    });
    setEditingEwId(null);
  };

  // Part payment editing state
  const [editingPpId, setEditingPpId] = useState<string | null>(null);
  const [editPpMilestone, setEditPpMilestone] = useState('');
  const [editPpAmount, setEditPpAmount] = useState(0);
  const [editPpDate, setEditPpDate] = useState('');
  const [editPpMode, setEditPpMode] = useState<PartPayment['paymentMode']>('Bank Transfer');
  const [editPpRef, setEditPpRef] = useState('');
  const [editPpReceipt, setEditPpReceipt] = useState('');

  const startEditPp = (pp: PartPayment) => {
    setEditingPpId(pp.id);
    setEditPpMilestone(pp.milestoneTitle);
    setEditPpAmount(pp.amount);
    setEditPpDate(pp.date);
    setEditPpMode(pp.paymentMode);
    setEditPpRef(pp.referenceNo || '');
    setEditPpReceipt(pp.receiptNumber || '');
  };

  const saveEditPp = (id: string) => {
    if (!editPpMilestone.trim()) return;
    updatePartPayment(project.id, id, {
      milestoneTitle: editPpMilestone.trim(),
      amount: Number(editPpAmount) || 0,
      date: editPpDate,
      paymentMode: editPpMode,
      referenceNo: editPpRef.trim(),
      receiptNumber: editPpReceipt.trim(),
    });
    setEditingPpId(null);
  };

  const handleAddExtraWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ewTitle.trim()) {
      setEwFormError('Please enter a title for the extra work order.');
      return;
    }
    if (Number(ewQuoted) <= 0) {
      setEwFormError('Billed amount to client must be greater than 0.');
      return;
    }
    setEwFormError(null);

    addExtraWorkItem(project.id, {
      title: ewTitle.trim(),
      category: ewCategory,
      description: ewDesc.trim() || 'Client requested project scope addition.',
      requestedDate: new Date().toISOString().split('T')[0],
      quotedToClient: Number(ewQuoted) || 0,
      estimatedInternalCost: Number(ewCost) || 0,
      status: 'Client Approved',
      approvedDate: new Date().toISOString().split('T')[0],
    });

    setEwTitle('');
    setEwDesc('');
  };

  const handleAddPartPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ppMilestone.trim()) {
      setPpFormError('Please enter a milestone or payment description.');
      return;
    }
    if (Number(ppAmount) <= 0) {
      setPpFormError('Payment amount must be greater than 0.');
      return;
    }
    setPpFormError(null);

    addPartPayment(project.id, {
      milestoneTitle: ppMilestone.trim(),
      date: ppDate,
      amount: Number(ppAmount) || 0,
      paymentMode: ppMode,
      referenceNo: ppRef,
      receiptNumber: ppReceipt,
      notes: ppNotes.trim() || 'Received against progress milestone.',
    });

    setPpMilestone('');
    setPpNotes('');
  };

  const handleNextStep = () => {
    setSelectedStep('settlement');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            Scope Additions &amp; Progress Collections
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">Extra Work &amp; Running Part Payments</h2>
          <p className="text-xs text-neutral-500 mt-1">
            Add approved extra work to the project and quotation; track each client payment and monitor remaining balance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs"
          >
            <span>Proceed to Completion & Settlement</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Contract & Collection Health Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <span className="text-xs font-medium text-neutral-500">Base Quotation</span>
          <div className="text-lg font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(financials.baseQuotationTotal, currency)}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-neutral-500">Approved Extra Work</span>
          <div className="text-lg font-bold text-emerald-800 tabular-nums mt-0.5">
            +{formatCurrency(financials.approvedExtraWorkTotal, currency)}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-neutral-500">Total Contract Value</span>
          <div className="text-lg font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(financials.totalContractValue, currency)}
          </div>
        </div>

        <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex flex-col justify-center">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
            <span>Collected So Far</span>
            <span className="tabular-nums">{financials.collectionProgressPercent}%</span>
          </div>
          <div className="text-lg font-bold text-emerald-950 tabular-nums mt-0.5">
            {formatCurrency(financials.totalCollected, currency)}
          </div>
          <div className="text-[11px] text-emerald-800 mt-0.5">
            Remaining: {formatCurrency(financials.outstandingReceivable, currency)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Extra Work / Change Orders */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-700" />
                <span>Extra Work Orders & Scope Changes</span>
              </span>
              <span className="text-xs font-semibold text-neutral-600">
                {project.step6ExtraWork?.extraWorks?.length || 0} items
              </span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Client requests during execution (e.g., extra pathway, misting, lighting).
            </p>
          </div>

          {/* List of extra work */}
          <div className="space-y-3">
            {(project.step6ExtraWork?.extraWorks || []).length === 0 ? (
              <div className="text-xs text-neutral-500 p-4 bg-neutral-50 rounded-lg text-center border border-dashed border-neutral-200">
                No extra work orders recorded. Use the form below to add approved additions.
              </div>
            ) : (
              project.step6ExtraWork.extraWorks.map(ew => {
                const isEditing = editingEwId === ew.id;
                if (isEditing) {
                  return (
                    <div key={ew.id} className="p-3 bg-emerald-50/80 rounded-lg border border-emerald-300 text-xs space-y-2.5">
                      <div className="flex items-center justify-between font-bold text-emerald-950">
                        <span>Edit Extra Work Order</span>
                        <button
                          type="button"
                          onClick={() => setEditingEwId(null)}
                          className="text-neutral-400 hover:text-neutral-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[10px] text-neutral-600 mb-0.5">Title</label>
                        <input
                          type="text"
                          value={editEwTitle}
                          onChange={e => setEditEwTitle(e.target.value)}
                          className="w-full px-2.5 py-1 text-xs bg-white border border-emerald-400 rounded font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Category</label>
                          <select
                            value={editEwCategory}
                            onChange={e => setEditEwCategory(e.target.value as any)}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                          >
                            <option value="Hardscaping">Hardscaping</option>
                            <option value="Planting & Flora">Planting & Flora</option>
                            <option value="Water Feature">Water Feature</option>
                            <option value="Irrigation Automation">Irrigation</option>
                            <option value="Lighting">Lighting</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Billed ({currency})</label>
                          <input
                            type="number"
                            value={editEwQuoted}
                            onChange={e => setEditEwQuoted(Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Internal Cost ({currency})</label>
                          <input
                            type="number"
                            value={editEwCost}
                            onChange={e => setEditEwCost(Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-neutral-600 mb-0.5">Scope Description</label>
                        <input
                          type="text"
                          value={editEwDesc}
                          onChange={e => setEditEwDesc(e.target.value)}
                          className="w-full px-2.5 py-1 text-xs bg-white border border-emerald-300 rounded"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => saveEditEw(ew.id)}
                          className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEwId(null)}
                          className="px-2.5 py-1 text-xs font-medium text-neutral-600 bg-neutral-200 hover:bg-neutral-300 rounded flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={ew.id} className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs space-y-2 hover:border-emerald-200 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-neutral-900">{ew.title}</div>
                        <div className="text-[11px] text-neutral-500">{ew.category} · Requested: {ew.requestedDate}</div>
                      </div>

                      <div className="flex items-start gap-2">
                        <div className="text-right">
                          <div className="font-bold text-emerald-800 tabular-nums">
                            +{formatCurrency(ew.quotedToClient, currency)}
                          </div>
                          <div className="text-[10px] text-neutral-500 tabular-nums">
                            Internal Cost: {formatCurrency(ew.estimatedInternalCost, currency)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                          <EditActionButton
                            size="sm"
                            onClick={() => startEditEw(ew)}
                            title="Edit extra work"
                          />
                          <DeleteActionButton
                            size="sm"
                            onClick={() => deleteExtraWorkItem(project.id, ew.id)}
                            title="Delete extra work"
                          />
                        </div>
                      </div>
                    </div>

                    <p className="text-neutral-600">{ew.description}</p>

                    <div className="flex items-center justify-between pt-1 border-t border-neutral-200">
                      <span className="text-[11px] text-neutral-500">Approval Status:</span>
                      <select
                        value={ew.status}
                        onChange={e => updateExtraWorkStatus(project.id, ew.id, e.target.value as any)}
                        className="px-2 py-0.5 text-xs border border-neutral-300 rounded bg-white font-medium"
                      >
                        <option value="Requested">Requested (Pending Approval)</option>
                        <option value="Client Approved">Client Approved</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Extra Work Form */}
          <form onSubmit={handleAddExtraWork} className="p-4 bg-neutral-50 rounded-lg border border-neutral-200 space-y-3">
            <div className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-emerald-700" />
              <span>Add New Approved Extra Work</span>
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Extra Work Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Automated Misting System for Bamboo Wall"
                  value={ewTitle}
                  onChange={e => setEwTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Category</label>
                  <select
                    value={ewCategory}
                    onChange={e => setEwCategory(e.target.value as any)}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="Hardscaping">Hardscaping</option>
                    <option value="Planting & Flora">Planting & Flora</option>
                    <option value="Water Feature">Water Feature</option>
                    <option value="Irrigation Automation">Irrigation</option>
                    <option value="Lighting">Lighting</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Billed to Client ({currency})</label>
                  <input
                    type="number"
                    value={ewQuoted}
                    onChange={e => setEwQuoted(Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Internal Cost ({currency})</label>
                  <input
                    type="number"
                    value={ewCost}
                    onChange={e => setEwCost(Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Scope Description & Reason</label>
                <input
                  type="text"
                  placeholder="Client requested during site review..."
                  value={ewDesc}
                  onChange={e => setEwDesc(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                />
              </div>
            </div>

            {ewFormError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {ewFormError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors"
            >
              Add Extra Work to Project Contract
            </button>
          </form>
        </div>

        {/* Right Column: Running Part Payments Tracking */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-700" />
                <span>Running Part Payments Ledger</span>
              </span>
              <span className="text-xs font-semibold text-emerald-800">
                {project.step6ExtraWork?.partPayments?.length || 0} milestone receipts
              </span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Record stage-by-stage payments and track remaining balance.
            </p>
          </div>

          {/* List of payments */}
          <div className="space-y-3">
            {/* Advance payment card */}
            <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold text-emerald-950">Mobilization Advance Received</div>
                <div className="text-[11px] text-emerald-800">
                  {project.step4Planning.advancePaymentDate || 'Paid'} · {project.step4Planning.paymentMode}
                </div>
                <div className="text-[10px] text-neutral-500 font-mono">
                  Ref: {project.step4Planning.transactionReference || 'N/A'}
                </div>
              </div>
              <div className="text-right font-bold text-emerald-900 text-sm tabular-nums">
                {formatCurrency(project.step4Planning.advanceReceivedAmount, currency)}
              </div>
            </div>

            {/* Part payments */}
            {(project.step6ExtraWork?.partPayments || []).length === 0 ? (
              <div className="p-4 bg-neutral-50 rounded-lg text-center text-xs text-neutral-400 border border-dashed border-neutral-200">
                No milestone part payments logged yet. Use the form below to record stage collections.
              </div>
            ) : (
              project.step6ExtraWork.partPayments.map(p => {
                const isEditing = editingPpId === p.id;
                if (isEditing) {
                  return (
                    <div key={p.id} className="p-3 bg-emerald-50/80 rounded-lg border border-emerald-300 text-xs space-y-2.5">
                      <div className="flex items-center justify-between font-bold text-emerald-950">
                        <span>Edit Part Payment</span>
                        <button
                          type="button"
                          onClick={() => setEditingPpId(null)}
                          className="text-neutral-400 hover:text-neutral-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[10px] text-neutral-600 mb-0.5">Milestone Description</label>
                        <input
                          type="text"
                          value={editPpMilestone}
                          onChange={e => setEditPpMilestone(e.target.value)}
                          className="w-full px-2.5 py-1 text-xs bg-white border border-emerald-400 rounded font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Amount ({currency})</label>
                          <input
                            type="number"
                            value={editPpAmount}
                            onChange={e => setEditPpAmount(Number(e.target.value))}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Payment Date</label>
                          <input
                            type="date"
                            value={editPpDate}
                            onChange={e => setEditPpDate(e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Mode</label>
                          <select
                            value={editPpMode}
                            onChange={e => setEditPpMode(e.target.value as any)}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                          >
                            <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                            <option value="UPI">UPI</option>
                            <option value="Cheque">Cheque</option>
                            <option value="Cash">Cash</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Reference No</label>
                          <input
                            type="text"
                            value={editPpRef}
                            onChange={e => setEditPpRef(e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-neutral-600 mb-0.5">Receipt Voucher</label>
                          <input
                            type="text"
                            value={editPpReceipt}
                            onChange={e => setEditPpReceipt(e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-white border border-emerald-300 rounded"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => saveEditPp(p.id)}
                          className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPpId(null)}
                          className="px-2.5 py-1 text-xs font-medium text-neutral-600 bg-neutral-200 hover:bg-neutral-300 rounded flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={p.id} className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs flex items-center justify-between hover:border-emerald-200 transition-colors">
                    <div>
                      <div className="font-bold text-neutral-900">{p.milestoneTitle}</div>
                      <div className="text-[11px] text-neutral-500">
                        {p.date} · {p.paymentMode} · Voucher: {p.receiptNumber}
                      </div>
                      {p.referenceNo && (
                        <div className="text-[10px] text-neutral-500 font-mono">Txn: {p.referenceNo}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-bold text-emerald-800 text-sm tabular-nums">
                          +{formatCurrency(p.amount, currency)}
                        </div>
                        <span className="text-[10px] text-emerald-700 font-medium">Receipt Cleared</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <EditActionButton
                          size="sm"
                          onClick={() => startEditPp(p)}
                          title="Edit payment"
                        />
                        <DeleteActionButton
                          size="sm"
                          onClick={() => deletePartPayment(project.id, p.id)}
                          title="Delete payment"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Part Payment Form */}
          <form onSubmit={handleAddPartPayment} className="p-4 bg-neutral-50 rounded-lg border border-neutral-200 space-y-3">
            <div className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-emerald-700" />
              <span>Record Client Part Payment</span>
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Milestone Description *</label>
                <input
                  type="text"
                  placeholder="e.g. Milestone 2: Hardscape & Soil Completion"
                  value={ppMilestone}
                  onChange={e => setPpMilestone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Amount Received ({currency}) *</label>
                  <input
                    type="number"
                    value={ppAmount}
                    onChange={e => setPpAmount(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums font-bold text-emerald-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Payment Date</label>
                  <input
                    type="date"
                    value={ppDate}
                    onChange={e => setPpDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Payment Channel</label>
                  <select
                    value={ppMode}
                    onChange={e => setPpMode(e.target.value as any)}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                    <option value="UPI / QR">UPI / QR Payment</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash">Cash Deposit</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 mb-0.5">Transaction Ref</label>
                  <input
                    type="text"
                    value={ppRef}
                    onChange={e => setPpRef(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white font-mono"
                    placeholder="IMPS/6291048"
                  />
                </div>
              </div>
            </div>

            {ppFormError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {ppFormError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors"
            >
              Record Payment Receipt
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
