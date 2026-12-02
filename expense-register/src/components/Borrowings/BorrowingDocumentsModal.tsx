import React, { useState } from 'react';
import {
  X,
  FileText,
  Upload,
  Download,
  Trash2,
  Eye,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  FileCheck,
} from 'lucide-react';
import { BorrowingLoan, BorrowingDocument } from '../../types/borrowing';
import { formatDateDisplay } from '../../utils/formatters';
import { DELETE_CIRCLE_BTN } from '../../utils/cardTheme';

interface BorrowingDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  loan: BorrowingLoan;
  onAddDocument: (loanId: string, doc: BorrowingDocument) => void;
  onDeleteDocument: (loanId: string, docId: string) => void;
}

export const BorrowingDocumentsModal: React.FC<BorrowingDocumentsModalProps> = ({
  isOpen,
  onClose,
  loan,
  onAddDocument,
  onDeleteDocument,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<BorrowingDocument['type']>('promissory_note');
  const [docDate, setDocDate] = useState(new Date().toISOString().split('T')[0]);
  const [docNotes, setDocNotes] = useState('');
  const [mockFileName, setMockFileName] = useState('');

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<BorrowingDocument | null>(null);

  if (!isOpen) return null;

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;

    const newDoc: BorrowingDocument = {
      id: `doc_${Date.now()}`,
      name: docName.trim(),
      type: docType,
      fileName: mockFileName.trim() || `${docName.replace(/\s+/g, '_')}.pdf`,
      fileSize: `${(0.8 + Math.random() * 2.5).toFixed(1)} MB`,
      documentDate: docDate,
      uploadedAt: new Date().toISOString(),
      notes: docNotes.trim() || undefined,
    };

    onAddDocument(loan.id, newDoc);
    setDocName('');
    setDocNotes('');
    setMockFileName('');
    setShowAddForm(false);
  };

  const getDocTypeBadge = (type: BorrowingDocument['type']) => {
    switch (type) {
      case 'promissory_note':
        return { label: 'Promissory Note (DPN)', color: 'bg-amber-100 text-amber-900 border-amber-300' };
      case 'loan_agreement':
        return { label: 'Loan Agreement', color: 'bg-blue-100 text-blue-900 border-blue-300' };
      case 'receipt':
        return { label: 'Payment Receipt', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
      case 'bank_transfer_proof':
        return { label: 'Bank Transfer / UTR', color: 'bg-purple-100 text-purple-900 border-purple-300' };
      case 'cheque_copy':
        return { label: 'Cheque Copy', color: 'bg-rose-100 text-rose-900 border-rose-300' };
      case 'noc':
        return { label: 'NOC / Settlement', color: 'bg-teal-100 text-teal-900 border-teal-300' };
      default:
        return { label: 'Document', color: 'bg-stone-100 text-stone-800 border-stone-300' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-[#ebe4d8] w-full max-w-2xl rounded-[26px] shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#fdfbf8] px-6 py-4 border-b border-[#ebe4d8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-[#111115]">
                  Loan Documents Repository
                </h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#6b655e]">
                  {loan.loanNumber}
                </span>
              </div>
              <p className="text-[11px] text-[#6b655e]">
                Promissory notes, signed contracts, transfer receipts &amp; settlement NOCs for{' '}
                <strong>{loan.lenderName}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#6b655e] hover:text-[#111115] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Action Bar */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111115]">
              Attached Files ({loan.documents?.length || 0})
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Close Form' : '+ Upload Document'}</span>
            </button>
          </div>

          {/* Upload Form */}
          {showAddForm && (
            <form
              onSubmit={handleUploadSubmit}
              className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#f0e0be] shadow-2xs space-y-3 animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#f4efe8]">
                <span className="text-xs font-bold text-[#262422] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-amber-800" />
                  <span>Attach New Loan Agreement or Proof</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Demand Promissory Note (DPN) ₹3 Lakhs"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Document Category *
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white font-bold outline-none cursor-pointer"
                  >
                    <option value="promissory_note">Promissory Note (DPN)</option>
                    <option value="loan_agreement">Loan Agreement / Contract</option>
                    <option value="receipt">Cash / Physical Receipt</option>
                    <option value="bank_transfer_proof">Bank Transfer / UTR Proof</option>
                    <option value="cheque_copy">Cheque Photocopy</option>
                    <option value="noc">NOC / Settlement Certificate</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Execution Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={docDate}
                    onChange={(e) => setDocDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-bold outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Simulated File Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. signed_promissory_note_stamp.pdf"
                    value={mockFileName}
                    onChange={(e) => setMockFileName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Notes / Witness Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. Signed on ₹100 stamp paper with 2 witnesses"
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#ebe4d8]">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#ebe4d8] text-xs font-bold text-[#6b655e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#111115] text-white text-xs font-bold rounded-full shadow-2xs"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          )}

          {/* Documents List */}
          {loan.documents && loan.documents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {loan.documents.map((doc) => {
                const badge = getDocTypeBadge(doc.type);
                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-[#fdfbf8] hover:bg-white rounded-[20px] border border-[#ebe4d8] transition-all flex flex-col justify-between space-y-3 group shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md border uppercase ${badge.color}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-[#78716c]">{doc.fileSize || '1.2 MB'}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[#262422] mt-2 group-hover:text-amber-900 transition-colors">
                        {doc.name}
                      </h4>
                      <p className="text-[10px] text-[#78716c] mt-0.5 font-mono truncate">{doc.fileName}</p>
                      {doc.notes && (
                        <p className="text-[10px] text-stone-500 mt-1 line-clamp-2 bg-[#faf7f2] p-1.5 rounded-lg border border-[#f0ece5]">
                          {doc.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#f4efe8] text-[10px]">
                      <span className="text-[#78716c]">
                        Dated: <strong>{formatDateDisplay(doc.documentDate)}</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          title="Preview Document"
                          className="p-1 rounded-lg hover:bg-stone-100 text-[#78716c] hover:text-[#1e1e24] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => alert(`Downloading: ${doc.fileName}`)}
                          title="Download Document"
                          className="p-1 rounded-lg hover:bg-stone-100 text-[#78716c] hover:text-emerald-700 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete document "${doc.name}"?`)) {
                              onDeleteDocument(loan.id, doc.id);
                            }
                          }}
                          title="Delete Document"
                          className={`${DELETE_CIRCLE_BTN} cursor-pointer`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-[#78716c] space-y-2 bg-white rounded-2xl border border-dashed border-[#ece5db]">
              <FileText className="w-8 h-8 mx-auto opacity-40 text-stone-400" />
              <p className="text-xs">No documents attached to this borrowing yet.</p>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="text-xs font-bold text-amber-900 underline cursor-pointer"
              >
                Upload Promissory Note or Agreement
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#fdfbf8] px-6 py-3 border-t border-[#ebe4d8] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#111115] font-bold text-xs rounded-full cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Simulated Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] max-w-lg w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5e481b]">
                  Document Preview
                </span>
                <h3 className="text-base font-bold text-[#111115]">{previewDoc.name}</h3>
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)}>
                <X className="w-5 h-5 text-[#6b655e]" />
              </button>
            </div>

            <div className="bg-[#fdfbf8] p-5 rounded-[20px] border border-[#ebe4d8] space-y-3 font-mono text-xs">
              <div className="text-center pb-2 border-b border-[#ebe4d8]">
                <p className="font-bold uppercase tracking-widest text-[#111115]">Official Record Copy</p>
                <p className="text-[10px] text-[#6b655e]">Loan: {loan.loanNumber} · Lender: {loan.lenderName}</p>
              </div>
              <div className="space-y-1 text-[11px] text-[#111115]">
                <p><strong>File Name:</strong> {previewDoc.fileName}</p>
                <p><strong>Execution Date:</strong> {formatDateDisplay(previewDoc.documentDate)}</p>
                <p><strong>Uploaded:</strong> {new Date(previewDoc.uploadedAt).toLocaleString()}</p>
                {previewDoc.notes && <p><strong>Remarks:</strong> {previewDoc.notes}</p>}
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ebe4d8] text-center text-xs text-[#6b655e] italic">
                [Verified Digital Hash &amp; Stamp Attachment: {previewDoc.type.toUpperCase()}]
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#111115] text-xs font-bold rounded-full"
              >
                Print
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2 bg-[#111115] text-white text-xs font-bold rounded-full"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
