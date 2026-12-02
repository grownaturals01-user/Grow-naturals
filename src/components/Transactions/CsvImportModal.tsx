import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Download,
  Info,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { Transaction, TransactionType } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';

export const CsvImportModal: React.FC = () => {
  const {
    isCsvImportModalOpen,
    setIsCsvImportModalOpen,
    accounts,
    importTransactionsCSV,
    checkDuplicateTransaction,
  } = useFinance();

  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || '');
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [importResult, setImportResult] = useState<{ added: number; dups: number } | null>(null);

  if (!isCsvImportModalOpen) return null;

  const targetAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];

  // Parse CSV text into preview rows
  const parsedRows: Array<{
    date: string;
    description: string;
    amount: number;
    type: TransactionType;
    category: string;
    isDuplicate: boolean;
  }> = React.useMemo(() => {
    if (!csvRawText.trim()) return [];

    const lines = csvRawText.trim().split('\n');
    if (lines.length < 2) return [];

    const results = [];
    const headers = lines[0].toLowerCase();
    const startIndex = headers.includes('date') || headers.includes('amount') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle CSV comma splitting (supporting quotes)
      const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((c) => c.replace(/^"|"$/g, '').trim());
      if (cols.length < 3) continue;

      // Expected columns: Date, Description, Amount, Type/Category (or Debit, Credit)
      const dateVal = cols[0] || new Date().toISOString().split('T')[0];
      const descVal = cols[1] || 'Bank Statement Entry';
      const amtVal = Math.abs(parseFloat(cols[2]?.replace(/[^0-9.-]/g, '')) || 0);

      const rawType = (cols[3] || '').toLowerCase();
      const txType: TransactionType =
        rawType.includes('credit') || rawType.includes('income') || rawType.includes('deposit')
          ? 'income'
          : 'expense';

      const catVal = cols[4] || (txType === 'income' ? 'Salary' : 'Household');

      const isDup = !!checkDuplicateTransaction(amtVal, selectedAccountId, dateVal, descVal);

      results.push({
        date: dateVal,
        description: descVal,
        amount: amtVal,
        type: txType,
        category: catVal,
        isDuplicate: isDup,
      });
    }

    return results;
  }, [csvRawText, selectedAccountId, checkDuplicateTransaction]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvRawText(event.target?.result as string);
    };
    reader.readAsText(file);
  };

  const handleLoadSampleCSV = () => {
    const sample = `Date,Description,Amount,Type,Category\n2026-11-01,Supermarket Groceries provisions,2450,Debit,Household\n2026-11-02,Indian Oil Fuel pump refill,1800,Debit,Vehicle\n2026-11-02,Consulting invoice client receipt,35000,Credit,Business\n2026-11-03,Apollo Pharmacy medicines,680,Debit,Personal`;
    setCsvRawText(sample);
  };

  const handleCommitImport = () => {
    if (parsedRows.length === 0) return;

    const transactionsToImport = parsedRows
      .filter((r) => !r.isDuplicate)
      .map((r) => ({
        date: r.date,
        type: r.type,
        amount: r.amount,
        accountId: selectedAccountId,
        category: r.category,
        subcategory: r.description,
        description: r.description,
      }));

    const res = importTransactionsCSV(transactionsToImport);
    setImportResult({
      added: res.addedCount,
      dups: parsedRows.filter((r) => r.isDuplicate).length,
    });

    setTimeout(() => {
      setIsCsvImportModalOpen(false);
      setImportResult(null);
      setCsvRawText('');
    }, 1500);
  };

  const sidebarContent = (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <span className="text-[10px] font-bold text-[#6b655e] uppercase block">
          Target Import Account
        </span>
        <div className="text-base font-black text-[#111115]">{targetAccount?.name}</div>
        <div className="text-[#165e3b] font-bold">
          Current Balance: {formatRupee(targetAccount?.currentBalance || 0)}
        </div>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Duplicate Detection Built-in</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          The parser cross-checks your existing ledger. Any row with identical amount, date, and account will be flagged as duplicate and skipped to prevent repeat entries.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isCsvImportModalOpen}
      onClose={() => setIsCsvImportModalOpen(false)}
      title="Import Bank Statement (CSV)"
      subtitle="Parse bank transactions with automatic duplicate prevention"
      icon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <div className="space-y-4">
        {/* Account Selector */}
        <div>
          <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
            Select Destination Bank Account
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} — Balance: {formatRupee(acc.currentBalance)}
              </option>
            ))}
          </select>
        </div>

        {/* Upload or Paste CSV */}
        <div className="p-4 bg-[#fdfbf8] border border-[#ebe4d8] rounded-[22px] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111115]">Provide Statement Data</span>
            <button
              type="button"
              onClick={handleLoadSampleCSV}
              className="text-xs font-bold text-[#5e481b] hover:text-[#111115] underline"
            >
              + Load Sample CSV Data
            </button>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="w-full text-xs text-[#6b655e] file:mr-2 file:py-1.5 file:px-3.5 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#111115] file:text-white"
          />

          <textarea
            rows={4}
            value={csvRawText}
            onChange={(e) => setCsvRawText(e.target.value)}
            placeholder="Or paste CSV rows here (Date, Description, Amount, Debit/Credit, Category)..."
            className="w-full p-3 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-mono"
          />
        </div>

        {/* Parsed Preview Table */}
        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#262422]">
                Parsed Rows Preview ({parsedRows.length} total)
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-emerald-700 font-bold">
                  ✓ {parsedRows.filter((r) => !r.isDuplicate).length} New
                </span>
                {parsedRows.some((r) => r.isDuplicate) && (
                  <span className="text-amber-700 font-bold">
                    ⚠️ {parsedRows.filter((r) => r.isDuplicate).length} Duplicates (will skip)
                  </span>
                )}
              </div>
            </div>

            <div className="overflow-x-auto max-h-56 rounded-2xl border border-[#ece5db]">
              <table className="w-full text-left text-xs bg-white">
                <thead className="bg-[#f8f5ef] text-[10px] font-bold text-[#78716c] uppercase tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2">Amount</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece5db]/60 font-medium">
                  {parsedRows.map((r, i) => (
                    <tr key={i} className={r.isDuplicate ? 'bg-amber-50/60' : 'hover:bg-[#fcfaf7]'}>
                      <td className="px-3 py-2 font-mono text-[11px]">{r.date}</td>
                      <td className="px-3 py-2 font-bold text-[#262422] truncate max-w-xs">{r.description}</td>
                      <td className="px-3 py-2 font-black">{formatRupee(r.amount)}</td>
                      <td className="px-3 py-2 uppercase text-[10px] font-bold">
                        <span className={r.type === 'income' ? 'text-emerald-700' : 'text-rose-600'}>
                          {r.type}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {r.isDuplicate ? (
                          <span className="text-amber-800 text-[10px] font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                            Duplicate (Skip)
                          </span>
                        ) : (
                          <span className="text-emerald-800 text-[10px] font-bold bg-emerald-100 px-1.5 py-0.5 rounded">
                            Ready
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {importResult && (
          <div className="p-3 bg-emerald-100 text-emerald-900 rounded-2xl text-xs font-bold text-center border border-emerald-300">
            ✓ Successfully imported {importResult.added} transactions! (Skipped {importResult.dups} duplicates)
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => setIsCsvImportModalOpen(false)}
            className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0}
            onClick={handleCommitImport}
            className="px-5 py-2.5 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full transition-all shadow-xs disabled:opacity-50"
          >
            Import {parsedRows.filter((r) => !r.isDuplicate).length} Transactions
          </button>
        </div>
      </div>
    </RightDrawerModal>
  );
};
