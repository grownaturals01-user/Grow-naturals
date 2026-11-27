import React, { useState } from 'react';
import { QuotationRevision } from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';
import { X, Send, Copy, Check, MessageSquare, Mail, ExternalLink, ShieldCheck } from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

interface SendQuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  revision: QuotationRevision;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  enquiryCode: string;
  currency?: string;
}

export const SendQuotationModal: React.FC<SendQuotationModalProps> = ({
  isOpen,
  onClose,
  revision,
  clientName,
  clientPhone,
  clientEmail,
  enquiryCode,
  currency = '₹',
}) => {
  const [copiedType, setCopiedType] = useState<'whatsapp' | 'email' | null>(null);
  const [channel, setChannel] = useState<'whatsapp' | 'email'>('whatsapp');

  if (!isOpen) return null;

  const cleanPhone = clientPhone.replace(/[^0-9]/g, '');

  const whatsappMessage = `*GROW NATURALS - LANDSCAPING ESTIMATE* 🌿
Dear ${clientName},

Thank you for discussing your landscaping requirements with Grow Naturals!

Please find below our quotation summary for your review:
• *Estimate Ref:* ${revision.revisionCode} (${enquiryCode})
• *Date:* ${revision.createdDate}
• *Total Project Value:* ${formatCurrency(revision.grandTotal, currency)}

*Cost Breakdown:*
• Plants & Flora: ${formatCurrency(revision.plantsAmount, currency)}
• Pots & Planters: ${formatCurrency(revision.potsAmount, currency)}
• Soil & Fertilizers: ${formatCurrency(revision.soilFertilizersAmount, currency)}
• Labour & Installation: ${formatCurrency(revision.labourInstallationAmount, currency)}
• Transport & Site Handling: ${formatCurrency(revision.transportOtherAmount, currency)}
${revision.taxAmount > 0 ? `• Applicable GST (${revision.taxPercent}%): ${formatCurrency(revision.taxAmount, currency)}\n` : ''}
*Total Payable:* ${formatCurrency(revision.grandTotal, currency)}

${revision.changeDescription ? `_Note on this revision: ${revision.changeDescription}_\n` : ''}
Kindly let us know if you approve this quotation so we can schedule the mobilization and start date.

Warm regards,
*Grow Naturals Landscaping*
Madurai, Tamil Nadu`;

  const emailSubject = `Landscaping Project Quotation: ${revision.revisionCode} - Grow Naturals`;
  const emailBody = `Dear ${clientName},

Thank you for choosing Grow Naturals for your landscaping requirements.

We are pleased to present the detailed cost quotation (${revision.revisionCode}) for your property.

Total Estimate: ${formatCurrency(revision.grandTotal, currency)}

Breakdown:
- Plants & Living Flora: ${formatCurrency(revision.plantsAmount, currency)}
- Pots & Planters: ${formatCurrency(revision.potsAmount, currency)}
- Soil, Manure & Fertilizers: ${formatCurrency(revision.soilFertilizersAmount, currency)}
- Professional Labour & Laying: ${formatCurrency(revision.labourInstallationAmount, currency)}
- Transport & Logistics: ${formatCurrency(revision.transportOtherAmount, currency)}
- GST (${revision.taxPercent}%): ${formatCurrency(revision.taxAmount, currency)}

Approved Total: ${formatCurrency(revision.grandTotal, currency)}

Please reply with your confirmation or any revisions required.

Warm regards,
Grow Naturals Landscaping Suite
Madurai, Tamil Nadu`;

  const handleCopy = (text: string, type: 'whatsapp' | 'email') => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Send Quotation to Customer"
      subtitle={`${revision.revisionCode} · ${clientName} (${clientPhone || clientEmail || 'No contact'})`}
      icon={<Send className="w-5 h-5" />}
      popupWidth="max-w-2xl"
      sidePanel={
        <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5 text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
            Quotation Summary
          </span>
          <div className="flex items-center justify-between">
            <span className="text-[#5C6661]">Revision Ref</span>
            <span className="font-mono font-bold text-[#1E2522]">{revision.revisionCode}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C6661]">Plants & Flora</span>
            <span className="font-bold text-[#1E2522] tabular-nums">{formatCurrency(revision.plantsAmount, currency)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C6661]">Pots & Planters</span>
            <span className="font-bold text-[#1E2522] tabular-nums">{formatCurrency(revision.potsAmount, currency)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C6661]">Labour & Installation</span>
            <span className="font-bold text-[#1E2522] tabular-nums">{formatCurrency(revision.labourInstallationAmount, currency)}</span>
          </div>
          <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
            <span className="font-extrabold text-[#1E2522]">Total Payable</span>
            <span className="text-base font-extrabold text-[#143D2B] tabular-nums">{formatCurrency(revision.grandTotal, currency)}</span>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Share directly via WhatsApp or Email client</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Channel Selector */}
        <div className="flex border border-[#EAE5DC] rounded-xl overflow-hidden bg-[#FAF8F4]">
          <button
            onClick={() => setChannel('whatsapp')}
            className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              channel === 'whatsapp'
                ? 'border-emerald-600 text-emerald-800 bg-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            WhatsApp Message
          </button>
          <button
            onClick={() => setChannel('email')}
            className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              channel === 'email'
                ? 'border-blue-600 text-blue-800 bg-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <Mail className="w-4 h-4 text-blue-600" />
            Email Template
          </button>
        </div>

        {/* Message Preview */}
        <div className="p-5 space-y-4">
          {channel === 'whatsapp' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span>Recipient: <strong className="text-neutral-800">{clientPhone || 'No phone set'}</strong></span>
                <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                  Direct WhatsApp Link
                </span>
              </div>
              <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-xl p-3.5 font-mono text-xs text-emerald-950 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                {whatsappMessage}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(whatsappMessage, 'whatsapp')}
                  className="flex-1 py-2.5 px-3 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedType === 'whatsapp' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied to Clipboard!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Message Text
                    </>
                  )}
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm text-center"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Open in WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs space-y-1 bg-neutral-50 p-2.5 rounded-lg border border-neutral-200">
                <p><strong>To:</strong> {clientEmail || 'No email set'}</p>
                <p><strong>Subject:</strong> {emailSubject}</p>
              </div>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 font-mono text-xs text-neutral-800 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                {emailBody}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(emailBody, 'email')}
                  className="flex-1 py-2.5 px-3 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedType === 'email' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Email Content
                    </>
                  )}
                </button>
                <a
                  href={`mailto:${clientEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
                  className="flex-1 py-2.5 px-3 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors text-center shadow-sm"
                >
                  <Mail className="w-3.5 h-3.5" /> Open Email Client
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdaptiveModalShell>
  );
};
