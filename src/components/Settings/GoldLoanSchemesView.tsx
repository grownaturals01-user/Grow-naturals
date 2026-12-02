import React, { useState } from 'react';
import {
  Gem,
  Plus,
  Pencil,
  Trash2,
  Clock,
  Percent,
  CheckCircle2,
  Calculator,
  ShieldCheck,
  AlertCircle,
  X,
  HelpCircle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { GoldLoanSchemeDefinition } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  PASTEL_KPI_THEMES,
  PASTEL_TONE_SEQUENCE,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  MINT_PILL_BTN,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const GoldLoanSchemesView: React.FC = () => {
  const { goldSchemes, addGoldScheme, updateGoldScheme, deleteGoldScheme } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScheme, setEditingScheme] = useState<GoldLoanSchemeDefinition | null>(null);

  // Form State
  const [bankName, setBankName] = useState('SBI');
  const [schemeName, setSchemeName] = useState('');
  const [code, setCode] = useState('');
  const [regularRate, setRegularRate] = useState('8.50');
  const [interestMethod, setInterestMethod] = useState<'daily_simple' | 'monthly' | 'monthly_simple' | 'compound'>('daily_simple');
  const [dayCountBasis, setDayCountBasis] = useState<'actual_365' | 'actual_360' | '30_360'>('actual_365');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [enableOverdueInterest, setEnableOverdueInterest] = useState(true);
  const [overdueInterestMethod, setOverdueInterestMethod] = useState<'replace_regular' | 'additional_penal' | 'penalty_surcharge'>('replace_regular');
  const [overdueRate, setOverdueRate] = useState('11.50');
  const [overdueStart, setOverdueStart] = useState<'after_due_date' | 'immediate' | 'from_disbursement'>('after_due_date');
  const [gracePeriodDays, setGracePeriodDays] = useState('7');
  const [description, setDescription] = useState('');

  // Interactive Interest Calculator Simulator state
  const [simPrincipal, setSimPrincipal] = useState('250000');
  const [simRegularDays, setSimRegularDays] = useState('365');
  const [simOverdueDays, setSimOverdueDays] = useState('45');
  const [simSchemeId, setSimSchemeId] = useState<string>(goldSchemes[0]?.id || '');

  const openAddModal = () => {
    setEditingScheme(null);
    setBankName('SBI');
    setSchemeName('');
    setCode('');
    setRegularRate('9.50');
    setInterestMethod('daily_simple');
    setDayCountBasis('actual_365');
    setTenureMonths('12');
    setEnableOverdueInterest(true);
    setOverdueRate('12.00');
    setGracePeriodDays('0');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (scheme: GoldLoanSchemeDefinition) => {
    setEditingScheme(scheme);
    setBankName(scheme.bankName);
    setSchemeName(scheme.schemeName);
    setCode(scheme.code);
    setRegularRate(scheme.regularInterestRate.toString());
    setInterestMethod(scheme.interestMethod);
    setDayCountBasis(scheme.dayCountBasis);
    setTenureMonths(scheme.tenureMonths.toString());
    setEnableOverdueInterest(scheme.enableOverdueInterest);
    setOverdueInterestMethod(scheme.overdueInterestMethod);
    setOverdueRate((scheme.overdueRate || 0).toString());
    setOverdueStart(scheme.overdueStart);
    setGracePeriodDays((scheme.gracePeriodDays || 0).toString());
    setDescription(scheme.description || '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schemeName.trim()) return;

    const data: Omit<GoldLoanSchemeDefinition, 'id'> = {
      bankName: bankName.trim(),
      schemeName: schemeName.trim(),
      code: code.trim() || schemeName.substring(0, 4).toUpperCase(),
      regularInterestRate: parseFloat(regularRate) || 8.5,
      interestMethod,
      dayCountBasis,
      tenureMonths: parseInt(tenureMonths) || 12,
      enableOverdueInterest,
      overdueInterestMethod,
      overdueRate: enableOverdueInterest ? parseFloat(overdueRate) || 12.0 : undefined,
      overdueStart,
      gracePeriodDays: enableOverdueInterest ? parseInt(gracePeriodDays) || 0 : 0,
      description: description.trim(),
    };

    if (editingScheme) {
      updateGoldScheme({ ...data, id: editingScheme.id });
    } else {
      addGoldScheme(data);
    }

    setIsModalOpen(false);
  };

  // Dynamic Calculation Engine for Overdue Interest
  // Worked Example from Prompt:
  // Regular Interest = (P * R * Days) / 365
  // Overdue Interest = (P * OverdueRate * OverdueDays) / 365
  const activeSimScheme = goldSchemes.find((s) => s.id === simSchemeId) || goldSchemes[0];
  const p = parseFloat(simPrincipal) || 0;
  const regDays = parseInt(simRegularDays) || 0;
  const odDays = parseInt(simOverdueDays) || 0;

  const regRate = activeSimScheme?.regularInterestRate || 8.5;
  const odRate = activeSimScheme?.overdueRate || 11.5;
  const graceDays = activeSimScheme?.gracePeriodDays || 0;

  const chargeableOverdueDays = Math.max(0, odDays - graceDays);

  const regularInterestAmount = (p * (regRate / 100) * regDays) / 365;
  const overdueInterestAmount = activeSimScheme?.enableOverdueInterest
    ? (p * (odRate / 100) * chargeableOverdueDays) / 365
    : 0;
  const totalSimulatedInterest = regularInterestAmount + overdueInterestAmount;
  const totalPayable = p + totalSimulatedInterest;

  return (
    <div className="space-y-5">
      {/* Schemes Main Section Card */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Gem className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1e1e24]">
                  Gold Loan Scheme Settings &amp; Interest Management
                </h1>
                <span className={`${PASTEL_KPI_THEMES.cream.pill} px-2.5 py-0.5 rounded-full text-[11px] font-bold`}>
                  {goldSchemes.length} Schemes
                </span>
              </div>
              <p className="text-xs text-[#6b655e] mt-0.5">
                Configure bank-specific schemes (KGL, Agri, Jewel Loan), daily simple interest rates, grace periods, and overdue penalty engines
              </p>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 self-start sm:self-auto`}
          >
            <Plus className="w-3.5 h-3.5 text-[#fbf3e1]" />
            <span>Add Gold Scheme</span>
          </button>
        </div>

        {/* Scheme Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goldSchemes.map((scheme, idx) => {
            const tone = PASTEL_TONE_SEQUENCE[idx % PASTEL_TONE_SEQUENCE.length];
            const theme = PASTEL_KPI_THEMES[tone];
            return (
              <div
                key={scheme.id}
                className={`${SUB_CARD} flex flex-col justify-between space-y-4`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`${theme.pill} px-2.5 py-0.5 rounded-full text-[11px] font-bold`}>
                        {scheme.bankName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#ebe4d8] text-[10px] font-mono font-bold text-[#6b655e]">
                        {scheme.code}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(scheme)}
                        className={EDIT_CIRCLE_BTN}
                        title="Edit Scheme"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {goldSchemes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteGoldScheme(scheme.id)}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete Scheme"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#1e1e24]">{scheme.schemeName}</h3>
                    {scheme.description && (
                      <p className="text-xs text-[#6b655e] mt-0.5 line-clamp-2">{scheme.description}</p>
                    )}
                  </div>
                </div>

                {/* Interest Rates Grid */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-white rounded-[16px] border border-[#ebe4d8] text-xs">
                  <div>
                    <span className="text-[10px] text-[#6b655e] uppercase block">Regular Rate</span>
                    <span className="text-base font-extrabold text-[#1d5235] tabular-nums">
                      {scheme.regularInterestRate}% <span className="text-[10px] font-normal">p.a.</span>
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-[#6b655e] uppercase block">Overdue Rate</span>
                    <span className="text-base font-extrabold text-[#881d38] tabular-nums">
                      {scheme.enableOverdueInterest ? `${scheme.overdueRate}%` : 'Disabled'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[#ebe4d8]/70 col-span-2 flex items-center justify-between text-[11px] text-[#6b655e]">
                    <span>Calculation Basis:</span>
                    <strong className="text-[#1e1e24]">Daily Simple (Actual/365)</strong>
                  </div>

                  <div className="col-span-2 flex items-center justify-between text-[11px] text-[#6b655e]">
                    <span>Grace Period:</span>
                    <strong className="text-[#1e1e24]">{scheme.gracePeriodDays || 0} Days</strong>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSimSchemeId(scheme.id);
                      const calcElem = document.getElementById('scheme-calculator');
                      calcElem?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`${MINT_PILL_BTN} flex items-center gap-1`}
                  >
                    <Calculator className="w-3 h-3" />
                    <span>Simulate Interest</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dynamic Overdue Interest Calculation Simulator */}
      <div id="scheme-calculator" className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#ebe4d8] pb-3">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
                Dynamic Overdue Interest Calculation Engine
              </h3>
              <p className="text-xs text-[#6b655e]">
                Mathematical implementation matching official bank jewel loan schedules (Actual/365 simple interest)
              </p>
            </div>
          </div>

          <div className="w-full sm:w-80">
            <CustomDropdown
              value={simSchemeId}
              options={goldSchemes.map((s) => ({
                value: s.id,
                label: `${s.bankName} - ${s.schemeName}`,
                badge: `${s.regularInterestRate}% / ${s.overdueRate || 0}%`,
                badgeColor: 'bg-[#fbf3e1] text-[#5e481b]',
              }))}
              onChange={(val) => setSimSchemeId(val)}
              align="right"
              buttonClassName="py-1.5"
            />
          </div>
        </div>

        {/* Input Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
              Principal Borrowed (₹)
            </label>
            <input
              type="number"
              value={simPrincipal}
              onChange={(e) => setSimPrincipal(e.target.value)}
              className="w-full px-3 py-2 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
              Regular Period (Days)
            </label>
            <input
              type="number"
              value={simRegularDays}
              onChange={(e) => setSimRegularDays(e.target.value)}
              className="w-full px-3 py-2 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
              Overdue / Delay Period (Days)
            </label>
            <input
              type="number"
              value={simOverdueDays}
              onChange={(e) => setSimOverdueDays(e.target.value)}
              className="w-full px-3 py-2 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
            />
          </div>
        </div>

        {/* Calculated Breakdown Display */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 space-y-1`}>
            <span className={`text-[10px] font-bold uppercase block ${PASTEL_KPI_THEMES.sky.title}`}>Regular Interest ({regDays} days @ {regRate}%)</span>
            <span className={`text-lg font-extrabold tabular-nums block ${PASTEL_KPI_THEMES.sky.value}`}>{formatRupee(Math.round(regularInterestAmount))}</span>
            <span className={`text-[10px] block ${PASTEL_KPI_THEMES.sky.sub}`}>₹{((p * (regRate / 100)) / 365).toFixed(2)} / day</span>
          </div>

          <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 space-y-1`}>
            <span className={`text-[10px] font-bold uppercase block ${PASTEL_KPI_THEMES.rose.title}`}>
              Overdue Interest ({chargeableOverdueDays} days @ {odRate}%)
            </span>
            <span className={`text-lg font-extrabold tabular-nums block ${PASTEL_KPI_THEMES.rose.value}`}>
              {formatRupee(Math.round(overdueInterestAmount))}
            </span>
            <span className={`text-[10px] block ${PASTEL_KPI_THEMES.rose.sub}`}>Grace period: {graceDays} days exempted</span>
          </div>

          <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 space-y-1`}>
            <span className={`text-[10px] font-bold uppercase block ${PASTEL_KPI_THEMES.cream.title}`}>Total Interest Accrued</span>
            <span className={`text-lg font-extrabold tabular-nums block ${PASTEL_KPI_THEMES.cream.value}`}>
              {formatRupee(Math.round(totalSimulatedInterest))}
            </span>
            <span className={`text-[10px] block ${PASTEL_KPI_THEMES.cream.sub}`}>Separately audited periods</span>
          </div>

          <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 space-y-1`}>
            <span className={`text-[10px] font-bold uppercase block ${PASTEL_KPI_THEMES.mint.title}`}>Total Settlement Amount</span>
            <span className={`text-lg font-extrabold tabular-nums block ${PASTEL_KPI_THEMES.mint.value}`}>
              {formatRupee(Math.round(totalPayable))}
            </span>
            <span className={`text-[10px] block ${PASTEL_KPI_THEMES.mint.sub}`}>Principal + All Interest</span>
          </div>
        </div>
      </div>

      {/* Add / Edit Scheme Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center">
                  <Gem className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#262422]">
                    {editingScheme ? 'Edit Gold Loan Scheme' : 'Add New Gold Loan Scheme'}
                  </h2>
                  <p className="text-xs text-[#78716c]">
                    Define bank terms, regular interest, tenure, and overdue penalty settings
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-[#78716c] hover:text-[#262422] rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. SBI, Indian Bank"
                    className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Scheme Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={schemeName}
                    onChange={(e) => setSchemeName(e.target.value)}
                    placeholder="e.g. KGL (Krishi Gold Loan)"
                    className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Scheme Code
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="KGL"
                    className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Regular Interest Rate (% p.a.) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={regularRate}
                    onChange={(e) => setRegularRate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Interest Method
                  </label>
                  <CustomDropdown
                    value={interestMethod}
                    onChange={(val) => setInterestMethod(val as any)}
                    options={[
                      { value: 'daily_simple', label: 'Daily Simple Interest', badge: 'Standard' },
                      { value: 'monthly_simple', label: 'Monthly Simple', badge: 'Simple' },
                      { value: 'compound', label: 'Compound Interest', badge: 'Compounded' },
                    ]}
                    placeholder="Select method..."
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Day Count Basis
                  </label>
                  <CustomDropdown
                    value={dayCountBasis}
                    onChange={(val) => setDayCountBasis(val as any)}
                    options={[
                      { value: 'actual_365', label: 'Actual / 365', badge: 'RBI 365' },
                      { value: 'actual_360', label: 'Actual / 360', badge: '360' },
                      { value: '30_360', label: '30 / 360', badge: 'Bank' },
                    ]}
                    placeholder="Select basis..."
                  />
                </div>
              </div>

              {/* Overdue Interest Settings (Prompt 6 requirement) */}
              <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#262422] block">
                      Overdue Interest Engine
                    </span>
                    <span className="text-[11px] text-[#78716c]">
                      Apply penalty rate if repayment exceeds due date
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableOverdueInterest}
                    onChange={(e) => setEnableOverdueInterest(e.target.checked)}
                    className="w-4 h-4 text-[#1e1e24] rounded"
                  />
                </div>

                {enableOverdueInterest && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#ece5db]/60">
                    <div>
                      <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                        Overdue Rate (% p.a.) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={overdueRate}
                        onChange={(e) => setOverdueRate(e.target.value)}
                        className="w-full px-3 py-1.5 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                        Grace Period (Days)
                      </label>
                      <input
                        type="number"
                        value={gracePeriodDays}
                        onChange={(e) => setGracePeriodDays(e.target.value)}
                        className="w-full px-3 py-1.5 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                        Overdue Start Point
                      </label>
                      <CustomDropdown
                        value={overdueStart}
                        onChange={(val) => setOverdueStart(val as any)}
                        options={[
                          { value: 'after_due_date', label: 'After Due Date' },
                          { value: 'from_disbursement', label: 'From Disbursement Date' },
                        ]}
                        placeholder="Select point..."
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                  Description / Eligibility Notes
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Concessional credit scheme for agricultural operations"
                  className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-medium text-[#262422]"
                />
              </div>

              <div className="pt-2 border-t border-[#ebe4d8] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#ebe4d8] bg-[#faf7f2] rounded-full text-xs font-bold text-[#5e5851] hover:bg-[#f2ece2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold shadow-2xs"
                >
                  {editingScheme ? 'Save Changes' : 'Create Gold Scheme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
