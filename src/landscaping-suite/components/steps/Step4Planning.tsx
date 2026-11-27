import React, { useMemo, useState } from 'react';
import { LandscapingProject, AdvancePlanningData, MaterialProcurementItem } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateQuotationSummary, formatCurrency } from '../../utils/calculations';
import { VendorPriceComparison } from '../project-detail/VendorPriceComparison';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { ShieldCheck, User, Plus, CheckCircle, ArrowRight, Save, PackageCheck, Scale, X, Check } from 'lucide-react';

interface Step4PlanningProps {
  project: LandscapingProject;
}

const DEFAULT_VENDOR_DIRECTORY = [
  'Mysore Premium Turf Farms',
  'GreenPastures Agro Supplies',
  'Deccan Lawn Growers Ltd',
  'Hoskote Red Earth Movers',
  'Sarjapur Soil & Sand Suppliers',
  'Royal Stone Quarries Betamcherla',
  'Bangalore Granites & Natural Slabs',
  'Madurai Nursery & Agro Mart',
  'Kaveri Irrigation & Pipes',
  'Sri Murugan Planters & Pots',
];

export const Step4Planning: React.FC<Step4PlanningProps> = ({ project }) => {
  const { projects, callLogs, updateProjectStep, recordAdvancePayment, setSelectedStep, currency } = useProjects();
  const [data, setData] = useState<AdvancePlanningData>(project.step4Planning);
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [showVendorModal, setShowVendorModal] = useState(false);

  // Build deduplicated list of vendor names from current project quotes, all projects, call logs, and directory presets
  const vendorOptions = useMemo(() => {
    const seen = new Map<string, string>();
    const addName = (raw?: string) => {
      const trimmed = (raw || '').trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    };

    (project.vendorComparisons || []).forEach((mat) => {
      (mat.quotes || []).forEach((q) => addName(q.vendorName));
    });
    (data.procurementPlan || []).forEach((p) => addName(p.vendorName));
    (projects || []).forEach((p) => {
      (p.vendorComparisons || []).forEach((mat) => {
        (mat.quotes || []).forEach((q) => addName(q.vendorName));
      });
      (p.step4Planning?.procurementPlan || []).forEach((item) => addName(item.vendorName));
    });
    (callLogs || []).forEach((log) => {
      if (log.contactType === 'Vendor / Nursery') addName(log.contactName);
    });
    DEFAULT_VENDOR_DIRECTORY.forEach((name) => addName(name));

    return Array.from(seen.values());
  }, [project.vendorComparisons, data.procurementPlan, projects, callLogs]);

  // New procurement item state
  const [procName, setProcName] = useState('');
  const [procQty, setProcQty] = useState(1);
  const [procUnit, setProcUnit] = useState('Nos');
  const [procSource, setProcSource] = useState<'Nursery Stock' | 'External Vendor Purchase'>('Nursery Stock');
  const [procVendorName, setProcVendorName] = useState('');
  const [procCustomVendorMode, setProcCustomVendorMode] = useState(false);
  const [procCost, setProcCost] = useState(5000);

  // Inline custom vendor entry state per procurement row
  const [customVendorRowId, setCustomVendorRowId] = useState<string | null>(null);
  const [customVendorInput, setCustomVendorInput] = useState('');

  const quoteSummary = calculateQuotationSummary(
    project.step3Quotation.items,
    project.step3Quotation.taxPercent,
    project.step3Quotation.discountAmount
  );

  const recommendedAdvance = Math.round((quoteSummary.totalQuotation * (data.advanceRequiredPercent || 50)) / 100);

  const persistPlanningData = (nextData: AdvancePlanningData) => {
    setData(nextData);
    updateProjectStep(project.id, 'step4Planning', nextData);
  };

  const handleSave = () => {
    updateProjectStep(project.id, 'step4Planning', data);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  const handleRecordAdvance = () => {
    recordAdvancePayment(project.id, {
      amount: Number(data.advanceReceivedAmount) || 0,
      date: data.advancePaymentDate || new Date().toISOString().split('T')[0],
      mode: data.paymentMode,
      reference: data.transactionReference || `TXN-${Date.now()}`,
      receiptNo: data.advanceReceiptNumber || `TF-REC-${project.code}-01`,
    });
    handleSave();
  };

  const addProcurementItem = () => {
    if (!procName.trim()) return;
    const newItem: MaterialProcurementItem = {
      id: `proc-${Date.now()}`,
      name: procName.trim(),
      quantity: Number(procQty) || 1,
      unit: procUnit.trim() || 'Nos',
      source: procSource,
      vendorName: procSource === 'External Vendor Purchase' ? procVendorName.trim() || undefined : undefined,
      estimatedCost: Number(procCost) || 0,
      status: 'Pending',
    };
    persistPlanningData({
      ...data,
      procurementPlan: [...data.procurementPlan, newItem],
    });
    setProcName('');
    setProcVendorName('');
    setProcCustomVendorMode(false);
  };

  // Procurement item edit state
  const [editingProcId, setEditingProcId] = useState<string | null>(null);
  const [editProcName, setEditProcName] = useState('');
  const [editProcQty, setEditProcQty] = useState(1);
  const [editProcUnit, setEditProcUnit] = useState('Nos');
  const [editProcSource, setEditProcSource] = useState<MaterialProcurementItem['source']>('Nursery Stock');
  const [editProcVendorName, setEditProcVendorName] = useState('');
  const [editProcCustomVendorMode, setEditProcCustomVendorMode] = useState(false);
  const [editProcCost, setEditProcCost] = useState(0);

  const startEditProc = (item: MaterialProcurementItem) => {
    setEditingProcId(item.id);
    setEditProcName(item.name);
    setEditProcQty(item.quantity);
    setEditProcUnit(item.unit);
    setEditProcSource(item.source);
    setEditProcVendorName(item.vendorName || '');
    setEditProcCustomVendorMode(false);
    setEditProcCost(item.estimatedCost);
  };

  const saveEditProc = (id: string) => {
    if (!editProcName.trim()) return;
    const updated = data.procurementPlan.map(p =>
      p.id === id
        ? {
            ...p,
            name: editProcName.trim(),
            quantity: Number(editProcQty) || 1,
            unit: editProcUnit.trim() || 'Nos',
            source: editProcSource,
            vendorName:
              editProcSource === 'External Vendor Purchase'
                ? editProcVendorName.trim() || undefined
                : undefined,
            estimatedCost: Number(editProcCost) || 0,
          }
        : p
    );
    persistPlanningData({ ...data, procurementPlan: updated });
    setEditingProcId(null);
  };

  const removeProcurementItem = (id: string) => {
    persistPlanningData({
      ...data,
      procurementPlan: data.procurementPlan.filter(p => p.id !== id),
    });
    if (editingProcId === id) setEditingProcId(null);
  };

  const updateProcSourceAndVendor = (
    id: string,
    updates: { source?: MaterialProcurementItem['source']; vendorName?: string }
  ) => {
    persistPlanningData({
      ...data,
      procurementPlan: data.procurementPlan.map(p => {
        if (p.id !== id) return p;
        const nextSource = updates.source ?? p.source;
        const nextVendor =
          nextSource === 'Nursery Stock'
            ? undefined
            : updates.vendorName !== undefined
            ? updates.vendorName.trim() || undefined
            : p.vendorName;
        return { ...p, source: nextSource, vendorName: nextVendor };
      }),
    });
  };

  const updateProcStatus = (id: string, status: MaterialProcurementItem['status']) => {
    persistPlanningData({
      ...data,
      procurementPlan: data.procurementPlan.map(p => (p.id === id ? { ...p, status } : p)),
    });
  };

  const handleNextStep = () => {
    handleSave();
    setSelectedStep('daily_operations');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            Mobilization &amp; Advance Planning
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">Advance Received, Supervisor Assignment &amp; Work Plan</h2>
          <p className="text-xs text-neutral-500 mt-1">
            Log initial advance receipt, allocate nursery stock vs purchases, and assign site supervisor.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isSavedNotice && (
            <span className="text-xs text-emerald-700 flex items-center gap-1 font-medium">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Planning</span>
          </button>
          <button
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors"
          >
            <span>Site Logs &amp; Wages</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 1: Advance Payment Recording */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Customer Advance Collection</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Secure initial mobilization deposit prior to purchasing materials and deploying daily labour.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 font-medium">Quoted Total:</span>
            <span className="text-sm font-bold text-neutral-900 tabular-nums">
              {formatCurrency(quoteSummary.totalQuotation, currency)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Required Advance %</label>
            <select
              value={data.advanceRequiredPercent}
              onChange={e =>
                setData({
                  ...data,
                  advanceRequiredPercent: Number(e.target.value),
                  advanceTargetAmount: Math.round((quoteSummary.totalQuotation * Number(e.target.value)) / 100),
                })
              }
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
            >
              <option value={30}>30% Advance Deposit</option>
              <option value={40}>40% Advance Deposit</option>
              <option value={50}>50% Advance Deposit (Standard)</option>
              <option value={60}>60% Advance Deposit</option>
            </select>
            <span className="text-[11px] text-neutral-500 mt-1 block tabular-nums">
              Target: {formatCurrency(recommendedAdvance, currency)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Advance Received ({currency}) *</label>
            <input
              type="number"
              value={data.advanceReceivedAmount}
              onChange={e => setData({ ...data, advanceReceivedAmount: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg font-bold text-emerald-900 tabular-nums"
              placeholder="150000"
            />
            <span className="text-[11px] text-emerald-700 mt-1 block">
              {data.advanceReceivedAmount > 0 ? '✓ Advance Confirmed' : 'Awaiting deposit'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Payment Date</label>
            <input
              type="date"
              value={data.advancePaymentDate}
              onChange={e => setData({ ...data, advancePaymentDate: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Payment Channel</label>
            <select
              value={data.paymentMode}
              onChange={e => setData({ ...data, paymentMode: e.target.value as any })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
            >
              <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
              <option value="UPI / QR">UPI / QR Payment</option>
              <option value="Cheque">Bank Cheque</option>
              <option value="Cash">Cash Deposit</option>
              <option value="Card">Credit / Debit Card</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Txn Ref / Voucher ID</label>
            <input
              type="text"
              value={data.transactionReference}
              onChange={e => setData({ ...data, transactionReference: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg font-mono"
              placeholder="e.g. NEFT/HDFC/029381"
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="text-xs text-neutral-500">
            Receipt: <span className="font-mono font-medium text-neutral-700">{data.advanceReceiptNumber || `TF-REC-${project.code}-01`}</span>
          </div>
          <button
            type="button"
            onClick={handleRecordAdvance}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs"
          >
            Update Advance Ledger
          </button>
        </div>
      </div>

      {/* Row 2: Supervisor & Site Staffing */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="border-b border-neutral-100 pb-3 mb-4">
          <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-700" />
            <span>Assigned Site Supervisor & Project Crew</span>
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Designate the on-site supervisor whose daily salary will be allocated to this project's daily operations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Lead Supervisor Name</label>
            <input
              type="text"
              value={data.supervisorName}
              onChange={e => setData({ ...data, supervisorName: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
              placeholder="e.g. Raghavan K."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Supervisor Phone Number</label>
            <input
              type="text"
              value={data.supervisorPhone}
              onChange={e => setData({ ...data, supervisorPhone: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
              placeholder="+91 94441 55210"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Supervisor Daily Salary Allocation ({currency}/day)
            </label>
            <input
              type="number"
              value={data.supervisorSalaryDailyRate}
              onChange={e => setData({ ...data, supervisorSalaryDailyRate: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg tabular-nums font-semibold"
              placeholder="1200"
            />
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              Auto-allocated to Site Logs &amp; Wages daily operational expenses
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: Material Procurement Plan (Stock vs Buy) */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-emerald-700" />
              <span>Material Procurement: Nursery Stock vs External Purchase</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Specify which materials are drawn directly from existing central nursery yard vs new vendor orders.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowVendorModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-2xs"
              title="Compare supplier and nursery price quotes"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-700" />
              <span>Vendor Price Comparison</span>
            </button>
            <span className="text-xs text-neutral-500">
              {data.procurementPlan.length} procurement items planned
            </span>
          </div>
        </div>

        {/* Procurement Table */}
        <div className="overflow-x-auto no-scrollbar mb-4">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-600 font-semibold border-b border-neutral-200">
              <tr>
                <th className="py-2.5 px-3">Item Name</th>
                <th className="py-2.5 px-3">Quantity</th>
                <th className="py-2.5 px-3">Inventory Sourcing</th>
                <th className="py-2.5 px-3 text-right">Est. Cost ({currency})</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-2 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.procurementPlan.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-neutral-400">
                    <p className="font-semibold text-xs text-neutral-600">No material procurement items planned yet</p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">Use the form below to add yard stock allocations or external vendor purchases.</p>
                  </td>
                </tr>
              ) : (
                data.procurementPlan.map(item => {
                  const isEditing = editingProcId === item.id;
                  if (isEditing) {
                    return (
                      <tr key={item.id} className="bg-emerald-50/80 border-y-2 border-emerald-300">
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={editProcName}
                            onChange={e => setEditProcName(e.target.value)}
                            placeholder="Material name"
                            className="w-full px-2 py-1 text-xs border border-emerald-400 rounded bg-white font-medium"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={editProcQty}
                              onChange={e => setEditProcQty(Number(e.target.value))}
                              className="w-14 px-1.5 py-1 text-xs border border-emerald-400 rounded bg-white tabular-nums text-right"
                            />
                            <input
                              type="text"
                              value={editProcUnit}
                              onChange={e => setEditProcUnit(e.target.value)}
                              className="w-14 px-1.5 py-1 text-xs border border-emerald-400 rounded bg-white"
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top min-w-[220px] space-y-1.5">
                          <select
                            value={editProcSource}
                            onChange={e => setEditProcSource(e.target.value as any)}
                            className="w-full pl-2.5 pr-8 py-1 text-xs border border-emerald-400 rounded bg-white"
                          >
                            <option value="Nursery Stock">Nursery Stock</option>
                            <option value="External Vendor Purchase">External Vendor Purchase</option>
                          </select>
                          {editProcSource === 'External Vendor Purchase' && (
                            editProcCustomVendorMode ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={editProcVendorName}
                                  onChange={e => setEditProcVendorName(e.target.value)}
                                  placeholder="Enter vendor name..."
                                  className="flex-1 px-2 py-1 text-[11px] border border-emerald-400 rounded bg-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => setEditProcCustomVendorMode(false)}
                                  className="px-1.5 py-1 text-[10px] font-semibold text-neutral-600 bg-neutral-100 rounded hover:bg-neutral-200"
                                  title="Back to vendor list"
                                >
                                  List
                                </button>
                              </div>
                            ) : (
                              <select
                                value={
                                  editProcVendorName && !vendorOptions.includes(editProcVendorName)
                                    ? '__custom__'
                                    : editProcVendorName
                                }
                                onChange={e => {
                                  if (e.target.value === '__custom__') {
                                    setEditProcCustomVendorMode(true);
                                    setEditProcVendorName('');
                                  } else {
                                    setEditProcVendorName(e.target.value);
                                  }
                                }}
                                className="w-full pl-2 pr-8 py-1 text-[11px] font-medium border border-emerald-300 rounded bg-white text-neutral-800"
                              >
                                <option value="">-- Choose Vendor Name --</option>
                                {vendorOptions.map(v => (
                                  <option key={v} value={v}>{v}</option>
                                ))}
                                <option value="__custom__">+ Enter Custom Vendor...</option>
                              </select>
                            )
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            value={editProcCost}
                            onChange={e => setEditProcCost(Number(e.target.value))}
                            className="w-24 px-1.5 py-1 text-xs border border-emerald-400 rounded bg-white tabular-nums text-right font-medium"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={item.status}
                            onChange={e => updateProcStatus(item.id, e.target.value as any)}
                            className="pl-2.5 pr-8 py-1 text-xs border border-neutral-300 rounded bg-white"
                          >
                            <option value="Allocated">Allocated</option>
                            <option value="Ordered">Ordered</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Pending">Pending</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveEditProc(item.id)}
                              className="p-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                              title="Save"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProcId(null)}
                              className="p-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-700 transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-neutral-900">{item.name}</td>
                      <td className="py-2.5 px-3">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2.5 px-3 min-w-[220px]">
                        <div className="space-y-1.5">
                          <select
                            value={item.source}
                            onChange={e => {
                              const nextSource = e.target.value as MaterialProcurementItem['source'];
                              updateProcSourceAndVendor(item.id, { source: nextSource });
                              if (nextSource === 'Nursery Stock' && customVendorRowId === item.id) {
                                setCustomVendorRowId(null);
                              }
                            }}
                            className={`w-full pl-2.5 pr-8 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.source === 'Nursery Stock'
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                : 'bg-amber-50/70 text-amber-950 border-amber-200'
                            }`}
                          >
                            <option value="Nursery Stock">Nursery Stock</option>
                            <option value="External Vendor Purchase">External Vendor Purchase</option>
                          </select>

                          {item.source === 'External Vendor Purchase' && (
                            customVendorRowId === item.id ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  autoFocus
                                  value={customVendorInput}
                                  onChange={e => setCustomVendorInput(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      updateProcSourceAndVendor(item.id, { vendorName: customVendorInput });
                                      setCustomVendorRowId(null);
                                    } else if (e.key === 'Escape') {
                                      setCustomVendorRowId(null);
                                    }
                                  }}
                                  placeholder="Type vendor name..."
                                  className="flex-1 px-2 py-1 text-[11px] border border-amber-300 rounded bg-white text-neutral-900"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateProcSourceAndVendor(item.id, { vendorName: customVendorInput });
                                    setCustomVendorRowId(null);
                                  }}
                                  className="p-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white"
                                  title="Save vendor name"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCustomVendorRowId(null)}
                                  className="p-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-700"
                                  title="Cancel"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <select
                                value={item.vendorName || ''}
                                onChange={e => {
                                  if (e.target.value === '__custom__') {
                                    setCustomVendorRowId(item.id);
                                    setCustomVendorInput(item.vendorName || '');
                                  } else {
                                    updateProcSourceAndVendor(item.id, { vendorName: e.target.value });
                                  }
                                }}
                                className="w-full pl-2 pr-8 py-1 text-[11px] font-semibold border border-neutral-300 rounded bg-white text-neutral-800 cursor-pointer"
                              >
                                <option value="">Choose Vendor Name...</option>
                                {item.vendorName && !vendorOptions.includes(item.vendorName) && (
                                  <option value={item.vendorName}>{item.vendorName}</option>
                                )}
                                {vendorOptions.map(v => (
                                  <option key={v} value={v}>{v}</option>
                                ))}
                                <option value="__custom__">+ Enter Custom Vendor Name...</option>
                              </select>
                            )
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-neutral-900">
                        {formatCurrency(item.estimatedCost, currency)}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={item.status}
                          onChange={e => updateProcStatus(item.id, e.target.value as any)}
                          className="pl-2.5 pr-8 py-1 text-xs border border-neutral-300 rounded bg-white"
                        >
                          <option value="Allocated">Allocated</option>
                          <option value="Ordered">Ordered</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <EditActionButton
                            size="sm"
                            onClick={() => startEditProc(item)}
                            title="Edit procurement item"
                          />
                          <DeleteActionButton
                            size="sm"
                            onClick={() => removeProcurementItem(item.id)}
                            title="Remove"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Add procurement item form */}
        <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
          <div className="text-xs font-bold text-neutral-800">Add Material Sourcing Entry:</div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Material / Plant Name (e.g. Bermuda Grass 1,800 sq.ft)"
              value={procName}
              onChange={e => setProcName(e.target.value)}
              className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            />
            <input
              type="number"
              placeholder="Qty"
              value={procQty}
              onChange={e => setProcQty(Number(e.target.value))}
              className="sm:col-span-1 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
            />
            <input
              type="text"
              placeholder="Unit"
              value={procUnit}
              onChange={e => setProcUnit(e.target.value)}
              className="sm:col-span-1 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            />
            <select
              value={procSource}
              onChange={e => setProcSource(e.target.value as any)}
              className="sm:col-span-3 pl-2.5 pr-8 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            >
              <option value="Nursery Stock">Nursery Stock (Own Yard)</option>
              <option value="External Vendor Purchase">External Vendor Purchase</option>
            </select>
            <input
              type="number"
              placeholder="Cost"
              value={procCost}
              onChange={e => setProcCost(Number(e.target.value))}
              className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
            />
            <button
              type="button"
              onClick={addProcurementItem}
              className="sm:col-span-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {procSource === 'External Vendor Purchase' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-neutral-600 shrink-0">
                External Vendor Name:
              </span>
              {procCustomVendorMode ? (
                <div className="flex items-center gap-1.5 flex-1 max-w-md">
                  <input
                    type="text"
                    value={procVendorName}
                    onChange={e => setProcVendorName(e.target.value)}
                    placeholder="Enter external vendor / supplier name..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setProcCustomVendorMode(false);
                      setProcVendorName('');
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-100"
                  >
                    Vendor List
                  </button>
                </div>
              ) : (
                <select
                  value={procVendorName}
                  onChange={e => {
                    if (e.target.value === '__custom__') {
                      setProcCustomVendorMode(true);
                      setProcVendorName('');
                    } else {
                      setProcVendorName(e.target.value);
                    }
                  }}
                  className="sm:w-72 pl-2.5 pr-8 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white font-medium"
                >
                  <option value="">-- Choose External Vendor Name --</option>
                  {vendorOptions.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                  <option value="__custom__">+ Enter Custom Vendor Name...</option>
                </select>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Vendor Price Comparison Adaptive Multi-Layout Modal */}
      {showVendorModal && (
        <AdaptiveModalShell
          isOpen={showVendorModal}
          onClose={() => setShowVendorModal(false)}
          title="Vendor Price Comparison"
          subtitle={`Multi-supplier quotes and comparison for ${project.code}`}
          icon={<Scale className="w-5 h-5 text-[#713f12]" />}
          defaultMode="popup"
          defaultSize="extend"
        >
          <VendorPriceComparison
            project={project}
            isModal={true}
            onClose={() => setShowVendorModal(false)}
          />
        </AdaptiveModalShell>
      )}
    </div>
  );
};
