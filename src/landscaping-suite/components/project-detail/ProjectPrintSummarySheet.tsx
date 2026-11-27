import React from 'react';
import { LandscapingProject } from '../../types/landscaping';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import { normalizeExecutionStatus } from '../projects/ProjectList';

interface ProjectPrintSummarySheetProps {
  project: LandscapingProject;
  currency: string;
}

export const ProjectPrintSummarySheet: React.FC<ProjectPrintSummarySheetProps> = ({
  project,
  currency,
}) => {
  const fin = calculateProjectFinancials(project);
  const client = project.step1Enquiry;
  const siteVisit = project.step2SiteVisit;
  const measurements = siteVisit?.measurements;
  const projectCode = project.convertedProjectId || project.code || 'PRJ';
  const execStatus = normalizeExecutionStatus(project);

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const extraAndDistanceCost =
    (fin.expenseBreakdown?.extraWorkCost || 0) +
    (fin.expenseBreakdown?.distanceExpenses || 0);

  return (
    <section
      aria-label="Printable Site Assessment and Current P&L Summary"
      className="print-only w-full bg-white text-neutral-900 space-y-5 text-xs leading-normal"
    >
      {/* Letterhead Header */}
      <header className="border-b-2 border-neutral-900 pb-4 flex items-start justify-between gap-4 print-break-inside-avoid">
        <div className="flex items-center gap-3.5">
          <img
            src={BRAND_LOGO_PATH}
            alt={BRAND_LOGO_ALT}
            className="h-10 w-auto object-contain"
          />
          <div className="border-l border-neutral-300 pl-3.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-900">
              Site Assessment &amp; Current P&amp;L Report
            </div>
            <h1 className="text-lg font-extrabold text-neutral-950 tracking-tight leading-tight">
              {project.title}
            </h1>
            <div className="text-[11px] text-neutral-600 mt-0.5">
              Client: <strong className="text-neutral-900">{client?.clientName || 'N/A'}</strong>
              {' · '}
              {client?.clientType || 'Landscaping Project'}
              {' · '}
              {client?.city || 'Madurai'}
            </div>
          </div>
        </div>

        <div className="text-right text-[10px] font-mono text-neutral-600 shrink-0 space-y-0.5">
          <div className="text-xs font-extrabold text-neutral-950">REF: {projectCode}</div>
          <div>Status: {execStatus}</div>
          <div>Supervisor: {project.step4Planning?.supervisorName || 'Unassigned'}</div>
          <div>Generated: {todayFormatted}</div>
        </div>
      </header>

      {/* Client & Property Contact Row */}
      <div className="grid grid-cols-3 gap-3 border border-neutral-200 rounded-xl p-3 bg-neutral-50/60 print-break-inside-avoid text-[11px]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
            Client Contact
          </span>
          <span className="font-bold text-neutral-900 block">{client?.clientName || 'N/A'}</span>
          <span className="text-neutral-600 font-mono">{client?.phone || 'No phone'}</span>
          {client?.email && <span className="text-neutral-600 block">{client.email}</span>}
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
            Site Location
          </span>
          <span className="font-semibold text-neutral-900 block">
            {client?.siteAddress || client?.city || 'Address not recorded'}
          </span>
          <span className="text-neutral-600">
            {client?.city || 'Madurai'}
            {client?.pincode ? ` - ${client.pincode}` : ''}
            {client?.locationType ? ` (${client.locationType})` : ''}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
            Timeline &amp; Logs
          </span>
          <span className="text-neutral-800 block">
            Visit Date: <strong>{siteVisit?.visitDate || 'N/A'}</strong>
          </span>
          <span className="text-neutral-800 block">
            Daily Logs Recorded: <strong>{project.step5DailyOperations?.length || 0}</strong>
          </span>
        </div>
      </div>

      {/* SECTION 1: SITE ASSESSMENT & MEASUREMENTS */}
      <div className="space-y-3 print-break-inside-avoid">
        <div className="flex items-center justify-between border-b border-neutral-300 pb-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
            1. Site Assessment &amp; Property Survey
          </h2>
          <span className="text-[10px] font-mono text-neutral-600">
            Assessed By: {siteVisit?.assessedBy || 'Surveyor'} · Distance:{' '}
            {siteVisit?.distanceFromHubKm ?? 0} km ({siteVisit?.isFreeVisit ? 'Free Visit' : formatCurrency(siteVisit?.distanceChargeTotal || 0, currency)})
          </span>
        </div>

        {/* Area Measurements */}
        <div className="grid grid-cols-4 gap-2.5">
          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Total Plot Area</div>
            <div className="text-sm font-extrabold font-mono text-neutral-950 mt-0.5 tabular-nums">
              {(measurements?.totalPlotAreaSqFt || 0).toLocaleString()} sq ft
            </div>
          </div>
          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Lawn / Turf Area</div>
            <div className="text-sm font-extrabold font-mono text-neutral-950 mt-0.5 tabular-nums">
              {(measurements?.lawnAreaSqFt || 0).toLocaleString()} sq ft
            </div>
          </div>
          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Planting Beds</div>
            <div className="text-sm font-extrabold font-mono text-neutral-950 mt-0.5 tabular-nums">
              {(measurements?.plantingBedAreaSqFt || 0).toLocaleString()} sq ft
            </div>
          </div>
          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Hardscape Area</div>
            <div className="text-sm font-extrabold font-mono text-neutral-950 mt-0.5 tabular-nums">
              {(measurements?.hardscapeAreaSqFt || 0).toLocaleString()} sq ft
            </div>
          </div>
        </div>

        {/* Agronomy & Site Parameters Table */}
        <table className="w-full border border-neutral-200 rounded-lg text-[11px] text-left border-collapse">
          <tbody className="divide-y divide-neutral-200">
            <tr>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700 w-1/6">Soil Type</th>
              <td className="py-1.5 px-2.5 text-neutral-900 w-1/3">
                {measurements?.soilType || 'Not assessed'}
              </td>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700 w-1/6">Sunlight</th>
              <td className="py-1.5 px-2.5 text-neutral-900 w-1/3">
                {measurements?.sunlightExposure || 'Not assessed'}
              </td>
            </tr>
            <tr>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700">Slope / Grading</th>
              <td className="py-1.5 px-2.5 text-neutral-900">
                {measurements?.slopeGrading || 'Flat'}
              </td>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700">Accessibility</th>
              <td className="py-1.5 px-2.5 text-neutral-900">
                {measurements?.siteAccessibility || 'Direct Truck Access'}
              </td>
            </tr>
            <tr>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700">Water Source</th>
              <td className="py-1.5 px-2.5 text-neutral-900">
                {measurements?.waterSource || 'Not assessed'}
              </td>
              <th className="py-1.5 px-2.5 bg-neutral-50 font-bold text-neutral-700">Water TDS</th>
              <td className="py-1.5 px-2.5 font-mono text-neutral-900">
                {measurements?.waterTdsPpm ? `${measurements.waterTdsPpm} ppm` : 'Not tested'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Required Machinery & Assessment Notes */}
        {(siteVisit?.requiredMachinery?.length || siteVisit?.initialMaterialNotes || client?.notes) && (
          <div className="grid grid-cols-1 gap-2 text-[11px]">
            {siteVisit?.requiredMachinery && siteVisit.requiredMachinery.length > 0 && (
              <div className="border border-neutral-200 rounded-lg p-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                  Required Site Machinery
                </span>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-neutral-800">
                  {siteVisit.requiredMachinery.map((m, idx) => (
                    <span key={`${m.name}-${idx}`}>
                      <strong>{m.name}</strong> ({m.estimatedHours} hrs @ {formatCurrency(m.hourlyRate, currency)}/hr)
                    </span>
                  ))}
                </div>
              </div>
            )}
            {(siteVisit?.initialMaterialNotes || client?.notes) && (
              <div className="border border-neutral-200 rounded-lg p-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block mb-0.5">
                  Site Assessment Notes &amp; Scope Observations
                </span>
                <p className="text-neutral-800">
                  {siteVisit?.initialMaterialNotes || client?.notes}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 2: CURRENT PROFIT & LOSS (P&L) */}
      <div className="space-y-3 print-break-inside-avoid">
        <div className="flex items-center justify-between border-b border-neutral-300 pb-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
            2. Current Profit &amp; Loss (P&amp;L) Summary
          </h2>
          <span className="text-[10px] font-mono text-neutral-600">
            Currency: {currency} · Collection Progress: {fin.collectionProgressPercent}%
          </span>
        </div>

        {/* 5 Key P&L KPI Tiles */}
        <div className="grid grid-cols-5 gap-2">
          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[9px] font-bold uppercase text-neutral-500">Contract Value</div>
            <div className="text-sm font-black font-mono text-neutral-950 mt-0.5 tabular-nums">
              {formatCurrency(fin.totalContractValue, currency)}
            </div>
            <div className="text-[9px] text-neutral-500">Incl. approved extras</div>
          </div>

          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[9px] font-bold uppercase text-neutral-500">Total Collected</div>
            <div className="text-sm font-black font-mono text-neutral-950 mt-0.5 tabular-nums">
              {formatCurrency(fin.totalCollected, currency)}
            </div>
            <div className="text-[9px] text-neutral-500">{fin.collectionProgressPercent}% received</div>
          </div>

          <div className="border border-neutral-200 rounded-lg p-2.5">
            <div className="text-[9px] font-bold uppercase text-neutral-500">Total Site Costs</div>
            <div className="text-sm font-black font-mono text-neutral-950 mt-0.5 tabular-nums">
              {formatCurrency(fin.totalExpenses, currency)}
            </div>
            <div className="text-[9px] text-neutral-500">Labour, materials &amp; ops</div>
          </div>

          <div className="border border-neutral-300 bg-neutral-50 rounded-lg p-2.5">
            <div className="text-[9px] font-bold uppercase text-neutral-600">Realized Net P&amp;L</div>
            <div className="text-sm font-black font-mono text-neutral-950 mt-0.5 tabular-nums">
              {formatCurrency(fin.realizedProfit, currency)}
            </div>
            <div className="text-[9px] font-bold text-neutral-700">
              {Math.round(fin.realizedMarginPercent)}% margin
            </div>
          </div>

          <div className="border border-neutral-300 bg-neutral-50 rounded-lg p-2.5">
            <div className="text-[9px] font-bold uppercase text-neutral-600">Projected P&amp;L</div>
            <div className="text-sm font-black font-mono text-neutral-950 mt-0.5 tabular-nums">
              {formatCurrency(fin.projectedProfit, currency)}
            </div>
            <div className="text-[9px] font-bold text-neutral-700">
              {Math.round(fin.projectedMarginPercent)}% margin
            </div>
          </div>
        </div>

        {/* Reconciled Revenue vs Cost Breakdown Table */}
        <table className="w-full border border-neutral-300 text-[11px] text-left border-collapse">
          <thead>
            <tr className="bg-neutral-900 text-white">
              <th className="py-2 px-2.5 font-bold">Revenue &amp; Collections</th>
              <th className="py-2 px-2.5 text-right font-bold w-28">Amount</th>
              <th className="py-2 px-2.5 font-bold border-l border-neutral-700">Direct Costs &amp; Outflows</th>
              <th className="py-2 px-2.5 text-right font-bold w-28">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            <tr>
              <td className="py-1.5 px-2.5 text-neutral-800">Approved Base Quotation (BOQ)</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.baseQuotationTotal, currency)}
              </td>
              <td className="py-1.5 px-2.5 text-neutral-800 border-l border-neutral-200">
                Daily Muster &amp; Contract Labour
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.expenseBreakdown?.totalLabourCost || 0, currency)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 text-neutral-800">Approved Extra Work Variations</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.approvedExtraWorkTotal, currency)}
              </td>
              <td className="py-1.5 px-2.5 text-neutral-800 border-l border-neutral-200">
                Site Supervisor Salary Share
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.expenseBreakdown?.supervisorSalaryTotal || 0, currency)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 text-neutral-800">Advance Mobilization Received</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.advanceReceived, currency)}
              </td>
              <td className="py-1.5 px-2.5 text-neutral-800 border-l border-neutral-200">
                Materials, Turf &amp; Plants Delivered
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.expenseBreakdown?.materialsUsedTotal || 0, currency)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 text-neutral-800">Part Payments &amp; Handover Settlement</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.partPaymentsTotal + fin.settlementPaymentReceived, currency)}
              </td>
              <td className="py-1.5 px-2.5 text-neutral-800 border-l border-neutral-200">
                Site Expenses (Fuel, Food, Transport, Tools)
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.expenseBreakdown?.totalDailySiteExpenses || 0, currency)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 text-neutral-800">Chargeable Site Visit Fee</td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(fin.distanceChargeTotal, currency)}
              </td>
              <td className="py-1.5 px-2.5 text-neutral-800 border-l border-neutral-200">
                Extra Work &amp; Visit Logistics Costs
              </td>
              <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                {formatCurrency(extraAndDistanceCost, currency)}
              </td>
            </tr>
            <tr className="bg-neutral-100 font-bold border-t border-neutral-300">
              <td className="py-2 px-2.5 text-neutral-950">Total Cash Collected</td>
              <td className="py-2 px-2.5 text-right font-mono text-neutral-950 tabular-nums">
                {formatCurrency(fin.totalCollected, currency)}
              </td>
              <td className="py-2 px-2.5 text-neutral-950 border-l border-neutral-300">
                Total Accrued Expenses
              </td>
              <td className="py-2 px-2.5 text-right font-mono text-neutral-950 tabular-nums">
                {formatCurrency(fin.totalExpenses, currency)}
              </td>
            </tr>
            <tr className="bg-neutral-50 font-bold">
              <td className="py-2 px-2.5 text-neutral-800">Outstanding Client Receivable</td>
              <td className="py-2 px-2.5 text-right font-mono text-neutral-950 tabular-nums">
                {formatCurrency(fin.outstandingReceivable, currency)}
              </td>
              <td className="py-2 px-2.5 text-neutral-950 border-l border-neutral-300">
                Net Current P&amp;L (Collected − Expenses)
              </td>
              <td className="py-2 px-2.5 text-right font-mono text-neutral-950 tabular-nums">
                {formatCurrency(fin.realizedProfit, currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Sign-Off Strip */}
      <footer className="pt-6 mt-4 border-t border-dashed border-neutral-300 print-break-inside-avoid">
        <div className="grid grid-cols-3 gap-6 text-center text-[10px]">
          <div className="pt-8 border-b border-neutral-400 pb-1 font-bold text-neutral-800">
            Site Supervisor ({project.step4Planning?.supervisorName || 'Sign'})
          </div>
          <div className="pt-8 border-b border-neutral-400 pb-1 font-bold text-neutral-800">
            Accounts &amp; P&amp;L Review
          </div>
          <div className="pt-8 border-b border-neutral-400 pb-1 font-bold text-neutral-800">
            Client Acknowledgement ({client?.clientName || 'Authorized'})
          </div>
        </div>
        <div className="text-center text-[9px] text-neutral-500 font-mono mt-3">
          Grow Naturals · TerraFlow Contracting OS · {projectCode} · Printed {todayFormatted}
        </div>
      </footer>
    </section>
  );
};
