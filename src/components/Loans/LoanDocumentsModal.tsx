import React, { useState } from 'react';
import {
  X,
  FileText,
  Upload,
  Trash2,
  Download,
  Eye,
  CheckCircle2,
  Calendar,
  Search,
  Filter,
  Tag,
  Clock,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan, LoanDocument, LoanDocumentType } from '../../types/finance';

interface Props {
  loan: Loan;
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<string, { label: string; color: string; badge: string }> = {
  agreement: { label: 'Loan Agreement', color: 'bg-blue-50 text-blue-800 border-blue-200', badge: '📜 Agreement' },
  loan_agreement: { label: 'Loan Agreement', color: 'bg-blue-50 text-blue-800 border-blue-200', badge: '📜 Agreement' },
  cash_receipt: { label: 'Cash Receipt', color: 'bg-emerald-50 text-emerald-800 border-emerald-200', badge: '💵 Cash Receipt' },
  gold_receipt: { label: 'Gold Receipt (Pledge)', color: 'bg-amber-50 text-amber-800 border-amber-200', badge: '✨ Gold Pledge Slip' },
  interest_receipt: { label: 'Interest Receipt', color: 'bg-purple-50 text-purple-800 border-purple-200', badge: '🧾 Interest Slip' },
  bank_statement: { label: 'Bank Statement', color: 'bg-sky-50 text-sky-800 border-sky-200', badge: '🏛️ Bank Stmt' },
  noc: { label: 'No Objection Certificate (NOC)', color: 'bg-teal-50 text-teal-800 border-teal-200', badge: '🛡️ Bank NOC' },
  closure_cert: { label: 'Closure Certificate', color: 'bg-emerald-100 text-emerald-900 border-emerald-300', badge: '🏆 Closure Cert' },
  closure_certificate: { label: 'Closure Certificate', color: 'bg-emerald-100 text-emerald-900 border-emerald-300', badge: '🏆 Closure Cert' },
  other: { label: 'Other Document', color: 'bg-stone-100 text-stone-800 border-stone-200', badge: '📁 Other' },
};

export const LoanDocumentsModal: React.FC<Props> = ({ loan, isOpen, onClose }) => {
  const { addLoanDocument, deleteLoanDocument } = useFinance();

  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);

  // New Document Form
  const [docName, setDocName] = useState('');
  const [category, setCategory] = useState<LoanDocumentType>('agreement');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [refNumber, setRefNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState<LoanDocument | null>(null);

  if (!isOpen) return null;

  const docs = loan.documents || [];

  const filteredDocs = docs.filter((doc) => {
    if (selectedFilter !== 'all' && doc.category !== selectedFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchName = doc.name.toLowerCase().includes(term);
      const matchRef = (doc.referenceNumber || '').toLowerCase().includes(term);
      const matchNotes = (doc.notes || '').toLowerCase().includes(term);
      if (!matchName && !matchRef && !matchNotes) return false;
    }
    return true;
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!docName) {
      setDocName(file.name.replace(/\.[^/.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setFileUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateDoc = () => {
    const defaultName = `${loan.bankName} ${CATEGORY_LABELS[category].label}`;
    setDocName(defaultName);
    setRefNumber(`DOC-${loan.loanAccountNumber.slice(-4)}-${Date.now().toString().slice(-4)}`);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="400" viewBox="0 0 500 400" fill="#ffffff"><rect width="500" height="400" fill="#fcfaf7"/><rect x="20" y="20" width="460" height="360" rx="14" fill="#ffffff" stroke="#ece5db" stroke-width="2"/><text x="40" y="65" font-family="sans-serif" font-size="18" font-weight="bold" fill="#262422">${CATEGORY_LABELS[category].label.toUpperCase()}</text><text x="40" y="90" font-family="sans-serif" font-size="12" fill="#78716c">Issued by: ${loan.bankName} · Loan Acct: ${loan.loanAccountNumber}</text><line x1="40" y1="110" x2="460" y2="110" stroke="#ece5db" stroke-width="1.5"/><text x="40" y="150" font-family="sans-serif" font-size="12" fill="#78716c">Document Title:</text><text x="460" y="150" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">${defaultName}</text><text x="40" y="190" font-family="sans-serif" font-size="12" fill="#78716c">Issue Date:</text><text x="460" y="190" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">${issueDate}</text><text x="40" y="230" font-family="sans-serif" font-size="12" fill="#78716c">Document Reference:</text><text x="460" y="230" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">DOC-${Date.now().toString().slice(-6)}</text><rect x="40" y="270" width="420" height="60" rx="10" fill="#e0f2fe" fill-opacity="0.5" stroke="#bae6fd"/><text x="60" y="305" font-family="sans-serif" font-size="11" font-weight="bold" fill="#0369a1">AUTHENTICATED BANK RECORD · DIGITALLY PRESERVED</text></svg>`;
    setFileUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;

    addLoanDocument(loan.id, {
      name: docName.trim(),
      category,
      documentType: 'application/pdf',
      issueDate,
      referenceNumber: refNumber || undefined,
      fileUrl: fileUrl || undefined,
      notes: notes || undefined,
    });

    // Reset Form
    setDocName('');
    setRefNumber('');
    setNotes('');
    setFileUrl('');
    setShowUploadForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#1e1e24]">
                  Loan Document Vault ({docs.length})
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
                  {loan.bankName}
                </span>
              </div>
              <p className="text-xs text-[#6b655e]">
                Agreement, pledge slips, interest receipts, statements, and bank NOC certificates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUploadForm(!showUploadForm)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#111115] text-white hover:bg-black rounded-full text-xs font-bold transition-colors shadow-2xs whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{showUploadForm ? 'Close Upload' : '+ Upload Document'}</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upload Drawer / Form */}
        {showUploadForm && (
          <form
            onSubmit={handleAddSubmit}
            className="p-5 bg-[#fdfbf8] border-b border-[#ebe4d8] space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                Upload New Loan Document
              </h3>
              <button
                type="button"
                onClick={handleSimulateDoc}
                className="text-xs font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] px-3 py-1 rounded-full transition-colors"
              >
                Auto-Fill Sample Document
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g. Sanction Letter / Gold Receipt"
                  className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LoanDocumentType)}
                  className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
                >
                  <option value="agreement">Loan Agreement / Sanction Letter</option>
                  <option value="gold_receipt">Gold Receipt (Pledge Slip)</option>
                  <option value="interest_receipt">Interest Payment Receipt</option>
                  <option value="cash_receipt">Cash Receipt</option>
                  <option value="bank_statement">Bank Statement / Ledger</option>
                  <option value="noc">No Objection Certificate (NOC)</option>
                  <option value="closure_cert">Loan Closure Certificate</option>
                  <option value="other">Other Supporting Document</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Issue Date *
                </label>
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Reference / Slip Number
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="e.g. PLG-984210"
                  className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  File Attachment
                </label>
                <label className="flex items-center justify-center gap-2 py-2 px-3 bg-white border border-dashed border-[#d8cebe] rounded-2xl text-xs font-bold text-[#6b655e] hover:bg-[#fbf3e1] cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#6b5122]" />
                  <span>{fileUrl ? 'File Loaded (Click to Replace)' : 'Choose PDF / Image'}</span>
                  <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                Audit Notes / Details
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Countersigned at branch, includes locker voucher"
                className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#ebe4d8]">
              <button
                type="button"
                onClick={() => setShowUploadForm(false)}
                className="px-4 py-1.5 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full text-xs font-bold text-[#6b655e] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-1.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold shadow-2xs transition-colors"
              >
                Save to Vault
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <div className="p-4 bg-white border-b border-[#ebe4d8] flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 text-xs font-bold">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                selectedFilter === 'all'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8] hover:bg-[#f2ece2]'
              }`}
            >
              All ({docs.length})
            </button>
            <button
              onClick={() => setSelectedFilter('agreement')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                selectedFilter === 'agreement'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8] hover:bg-[#f2ece2]'
              }`}
            >
              Agreements
            </button>
            <button
              onClick={() => setSelectedFilter('gold_receipt')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                selectedFilter === 'gold_receipt'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8] hover:bg-[#f2ece2]'
              }`}
            >
              Gold Receipts
            </button>
            <button
              onClick={() => setSelectedFilter('interest_receipt')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                selectedFilter === 'interest_receipt'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8] hover:bg-[#f2ece2]'
              }`}
            >
              Interest
            </button>
            <button
              onClick={() => setSelectedFilter('noc')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                selectedFilter === 'noc'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8] hover:bg-[#f2ece2]'
              }`}
            >
              NOC / Closure
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6b655e] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search document or ref..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-full text-xs font-medium text-[#1e1e24]"
            />
          </div>
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#faf7f2]/40">
          {filteredDocs.length === 0 ? (
            <div className="p-10 text-center bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2">
              <FileText className="w-8 h-8 text-[#c9bfb0] mx-auto" />
              <p className="text-xs font-bold text-[#1e1e24]">No documents found</p>
              <p className="text-[11px] text-[#6b655e]">
                Upload loan agreements, gold appraisal slips, or bank NOC letters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredDocs.map((doc) => {
                const catKey = doc.category || doc.type || 'other';
                const catDef = CATEGORY_LABELS[catKey] || CATEGORY_LABELS.other;
                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-[#fdfbf8] hover:bg-white rounded-[20px] border border-[#ebe4d8] hover:border-[#d8cebe] shadow-2xs flex flex-col justify-between space-y-3 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${catDef.color}`}>
                          {catDef.badge}
                        </span>
                        <div className="flex items-center gap-1">
                          {doc.fileUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="w-7 h-7 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] transition-colors"
                              title="Preview Document"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteLoanDocument(loan.id, doc.id)}
                            className="w-7 h-7 flex items-center justify-center rounded-full bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-[#1e1e24] line-clamp-1">{doc.name}</h4>
                      {doc.notes && <p className="text-[11px] text-[#6b655e] line-clamp-2">{doc.notes}</p>}
                    </div>

                    <div className="pt-2 border-t border-[#ebe4d8]/80 flex items-center justify-between text-[10px] text-[#6b655e]">
                      <span>Ref: <strong className="text-[#1e1e24]">{doc.referenceNumber || 'N/A'}</strong></span>
                      <span>Issued: <strong className="text-[#1e1e24]">{doc.issueDate}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Document In-App Preview Modal */}
        {previewDoc && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-5 max-w-2xl w-full max-h-[85vh] flex flex-col space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#1e1e24]">{previewDoc.name}</h3>
                  <span className="text-[11px] text-[#6b655e]">
                    Issued: {previewDoc.issueDate} · Ref: {previewDoc.referenceNumber || 'N/A'}
                  </span>
                </div>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="w-8 h-8 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 bg-[#fdfbf8] border border-[#ebe4d8] rounded-[20px] p-4 flex items-center justify-center overflow-auto min-h-[300px]">
                {previewDoc.fileUrl?.startsWith('data:image/svg+xml') || previewDoc.fileUrl?.startsWith('data:image/') ? (
                  <img src={previewDoc.fileUrl} alt={previewDoc.name} className="max-w-full max-h-[360px] object-contain rounded-xl" />
                ) : (
                  <div className="text-center space-y-2">
                    <FileText className="w-12 h-12 text-[#1e1e24] mx-auto opacity-70" />
                    <p className="text-xs font-bold text-[#1e1e24]">PDF Document Attached</p>
                    <span className="text-[11px] text-[#6b655e]">
                      Verified binary attachment archived inside the local storage vault.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
