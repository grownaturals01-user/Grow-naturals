import React from 'react';
import { QuotationRevision } from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';
import { X, CheckCircle2, ArrowRight, Layers, FileText } from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

interface CompareQuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  revisions: QuotationRevision[];
  currency?: string;
  enquiryCode: string;
  clientName: string;
}

export const CompareQuotationModal: React.FC<CompareQuotationModalProps> = ({
  isOpen,
  onClose,
  revisions,
  currency = '₹',
  enquiryCode,
  clientName,
}) => {
  if (!isOpen) return null;

  const sortedRevisions = [...revisions].sort((a, b) => a.versionNumber - b.versionNumber);

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Quotation Revision Comparison Matrix"
      subtitle={`Client: ${clientName} · Comparing ${sortedRevisions.length} revision versions side-by-side`}
      icon={<Layers className="w-5 h-5" />}
      badge={
        <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200">
          {enquiryCode}
        </span>
      }
      popupWidth="max-w-5xl"
      sidebarWidth="w-full lg:w-[88vw] xl:w-[1200px] max-w-[96vw]"
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Side-by-side category & GST comparison</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Close Matrix
          </button>
        </>
      }
    >
      <div className="overflow-x-auto space-y-6">
          {sortedRevisions.length === 0 ? (
            <div className="text-center py-12 text-neutral-500">
              No quotation revisions found for comparison.
            </div>
          ) : (
            <>
              {/* Top Summary Table */}
              <div className="overflow-x-auto no-scrollbar rounded-xl border border-neutral-200">
                <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-neutral-50 text-neutral-600 border-b border-neutral-200">
                      <th className="py-3 px-4 font-semibold w-48">Cost Category</th>
                      {sortedRevisions.map((rev) => (
                        <th key={rev.id} className="py-3 px-4 font-semibold text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-bold text-neutral-900">{rev.revisionCode}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                rev.status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : rev.status === 'Superseded'
                                  ? 'bg-neutral-100 text-neutral-600'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {rev.status}
                            </span>
                            <span className="text-[11px] text-neutral-400 font-normal">
                              {rev.createdDate}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-800">
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Plants & Flora
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3 px-4 text-right font-medium">
                          {formatCurrency(rev.plantsAmount, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        Pots & Planters
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3 px-4 text-right font-medium">
                          {formatCurrency(rev.potsAmount, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-stone-500" />
                        Soil & Fertilizers
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3 px-4 text-right font-medium">
                          {formatCurrency(rev.soilFertilizersAmount, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                        Labour & Installation
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3 px-4 text-right font-medium">
                          {formatCurrency(rev.labourInstallationAmount, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-neutral-50/50">
                      <td className="py-3 px-4 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-purple-500" />
                        Transport & Other
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3 px-4 text-right font-medium">
                          {formatCurrency(rev.transportOtherAmount, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-neutral-50/80 font-bold text-neutral-900 border-t border-neutral-200">
                      <td className="py-3.5 px-4">Subtotal (Excl. Tax)</td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-3.5 px-4 text-right">
                          {formatCurrency(rev.subtotal, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr className="text-neutral-600">
                      <td className="py-2.5 px-4 text-xs">Applicable GST</td>
                      {sortedRevisions.map((rev) => (
                        <td key={rev.id} className="py-2.5 px-4 text-right text-xs">
                          {formatCurrency(rev.taxAmount, currency)} ({rev.taxPercent}%)
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-emerald-50/60 font-extrabold text-neutral-900 border-t-2 border-emerald-500">
                      <td className="py-4 px-4 text-sm sm:text-base text-emerald-950">
                        Total Quotation
                      </td>
                      {sortedRevisions.map((rev) => (
                        <td
                          key={rev.id}
                          className={`py-4 px-4 text-right text-sm sm:text-base ${
                            rev.status === 'Approved' ? 'text-emerald-700' : 'text-neutral-900'
                          }`}
                        >
                          <div className="flex flex-col items-end">
                            <span>{formatCurrency(rev.grandTotal, currency)}</span>
                            {rev.status === 'Approved' && (
                              <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Approved by Client
                              </span>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Version Evolution Notes */}
              <div className="bg-neutral-50 rounded-xl p-4 border border-neutral-200">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider mb-2">
                  Revision History & Customer Negotiation Notes
                </h4>
                <div className="space-y-2">
                  {sortedRevisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="text-xs flex items-start gap-2 bg-white p-2.5 rounded-lg border border-neutral-200/80"
                    >
                      <span className="font-bold text-emerald-800 shrink-0 w-24">
                        {rev.revisionCode}:
                      </span>
                      <span className="text-neutral-600">
                        {rev.changeDescription || rev.notes || 'Original baseline estimation.'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
    </AdaptiveModalShell>
  );
};
