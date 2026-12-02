import * as XLSX from 'xlsx';
import { BankAccount, Transaction } from '../types/finance';
import {
  INITIAL_LABOUR_RECORDS,
  LabourAttendanceRecord,
  STORAGE_LABOUR_KEY,
} from '../types/labour';
import {
  loadGalleryCategories,
  loadGalleryProducts,
} from '../data/initialGallery';
import { loadInventory, InventoryItem } from '../data/initialInventory';
import { GalleryCategory, GalleryProduct } from '../types/gallery';

export interface ExportAllDataResult {
  filename: string;
  attendanceCount: number;
  expenseCount: number;
  inventoryCount: number;
  omittedPrivateCount: number;
}

function loadAttendanceRecords(): LabourAttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_LABOUR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors and fall back to initial seed
  }
  return INITIAL_LABOUR_RECORDS;
}

function formatPaymentMethodLabel(method?: string): string {
  switch (method) {
    case 'gpay':
      return 'GPay / UPI';
    case 'cash':
      return 'Cash';
    case 'debit_card':
      return 'Debit Card';
    case 'credit_card':
      return 'Credit Card';
    case 'cheque':
      return 'Cheque';
    default:
      return method || 'Unspecified';
  }
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function computeInventoryStatus(
  totalQty: number,
  minThreshold: number,
  availability?: string
): string {
  if (totalQty <= 0 || availability === 'Out of Stock') {
    return 'Out of Stock';
  }
  if (minThreshold > 0 && totalQty <= minThreshold) {
    return 'Low Stock';
  }
  return 'In Stock';
}

export function exportAllDataToExcel(params: {
  transactions: Transaction[];
  accounts: BankAccount[];
  includePrivateVault?: boolean;
}): ExportAllDataResult {
  const { transactions, accounts, includePrivateVault = false } = params;
  const workbook = XLSX.utils.book_new();
  const exportTimestamp = new Date();
  const dateStamp = exportTimestamp.toISOString().split('T')[0];
  const filename = `GrowNaturals_All_Data_Export_${dateStamp}.xlsx`;

  // =========================================================================
  // 1. PREPARE ATTENDANCE DATA
  // =========================================================================
  const attendanceRecords = [...loadAttendanceRecords()].sort((a, b) =>
    (b.attendanceDate || '').localeCompare(a.attendanceDate || '')
  );

  let totalPresent = 0;
  let totalAbsent = 0;
  let totalWorkedHours = 0;
  let totalSalary = 0;
  let totalAdvance = 0;
  let totalPaidWages = 0;
  let totalBalanceWages = 0;

  const attendanceRows: (string | number)[][] = attendanceRecords.map((rec) => {
    if (rec.present) totalPresent += 1;
    else totalAbsent += 1;

    const hours = Number(rec.workedHours ?? 0);
    const salary = Number(rec.salaryAmount ?? 0);
    const advance = Number(rec.advanceAmount ?? 0);
    const paid = Number(rec.paidAmount ?? 0);
    const balance = Number(rec.balanceSalary ?? Math.max(0, salary - paid));

    totalWorkedHours += hours;
    totalSalary += salary;
    totalAdvance += advance;
    totalPaidWages += paid;
    totalBalanceWages += balance;

    return [
      rec.id,
      rec.attendanceDate || '',
      rec.employeeName || '',
      rec.workerCategory || '',
      rec.projectName || '',
      rec.present ? 'Present' : 'Absent',
      rec.shiftType || '',
      rec.checkInTime || '',
      rec.checkOutTime || '',
      roundCurrency(hours),
      rec.paymentType || '',
      roundCurrency(salary),
      roundCurrency(advance),
      roundCurrency(paid),
      roundCurrency(balance),
      rec.paymentStatus || '',
      rec.paymentMethod || '',
      rec.notes || '',
    ];
  });

  const attendanceSheetAoA: (string | number)[][] = [
    ['GROW NATURALS — STAFF & LABOUR ATTENDANCE LOG'],
    ['Generated At:', exportTimestamp.toLocaleString('en-IN')],
    ['Total Records:', attendanceRecords.length, 'Present:', totalPresent, 'Absent:', totalAbsent],
    [],
    [
      'Record ID',
      'Attendance Date',
      'Employee Name',
      'Worker Category',
      'Project / Location',
      'Attendance Status',
      'Shift Type',
      'Check-In',
      'Check-Out',
      'Worked Hours',
      'Payment Type',
      'Salary Amount (₹)',
      'Advance Amount (₹)',
      'Paid Amount (₹)',
      'Balance Due (₹)',
      'Payment Status',
      'Payment Method',
      'Notes',
    ],
    ...attendanceRows,
    [
      'TOTAL',
      '',
      `${attendanceRecords.length} entries`,
      '',
      '',
      `${totalPresent} Present / ${totalAbsent} Absent`,
      '',
      '',
      '',
      roundCurrency(totalWorkedHours),
      '',
      roundCurrency(totalSalary),
      roundCurrency(totalAdvance),
      roundCurrency(totalPaidWages),
      roundCurrency(totalBalanceWages),
      '',
      '',
      '',
    ],
  ];

  const attendanceSheet = XLSX.utils.aoa_to_sheet(attendanceSheetAoA);
  attendanceSheet['!cols'] = [
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
    { wch: 20 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 },
    { wch: 13 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 14 },
    { wch: 15 },
    { wch: 30 },
  ];

  // =========================================================================
  // 2. PREPARE EXPENSES DATA
  // =========================================================================
  const allExpenseTxs = transactions.filter((t) => t.type === 'expense');
  let omittedPrivateCount = 0;

  const visibleExpenseTxs = allExpenseTxs
    .filter((t) => {
      const isPrivateEntry =
        t.privacyLevel === 'private_vault' ||
        t.isPrivate === true ||
        t.accountId === 'wallet_secret_1';
      if (isPrivateEntry && !includePrivateVault) {
        omittedPrivateCount += 1;
        return false;
      }
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const accountNameMap = new Map<string, string>();
  accounts.forEach((acc) => {
    accountNameMap.set(acc.id, acc.name);
  });

  let totalExpenseAmount = 0;
  let totalBusinessExpenses = 0;
  let totalPersonalExpenses = 0;
  let totalTaxableExpenses = 0;
  let totalGstInputTax = 0;

  const expenseRows: (string | number)[][] = visibleExpenseTxs.map((t) => {
    const amount = Number(t.amount ?? 0);
    const nature = t.expenseNature === 'business' ? 'Business' : 'Personal';
    const accName =
      t.accountId === 'wallet_secret_1'
        ? 'Secret Wallet'
        : accountNameMap.get(t.accountId) || t.accountId || '';

    const gstRate = t.gstDetails?.gstRate ?? 0;
    const taxableValue = t.gstDetails?.taxableAmount ?? (gstRate > 0 ? amount : amount);
    const gstTax =
      t.gstDetails?.totalTaxAmount ??
      ((t.gstDetails?.cgstAmount ?? 0) +
        (t.gstDetails?.sgstAmount ?? 0) +
        (t.gstDetails?.igstAmount ?? 0));

    totalExpenseAmount += amount;
    if (t.expenseNature === 'business') totalBusinessExpenses += amount;
    else totalPersonalExpenses += amount;
    totalTaxableExpenses += taxableValue;
    totalGstInputTax += gstTax;

    return [
      t.id,
      (t.date || '').slice(0, 10),
      t.category || '',
      t.subcategory || '',
      t.description || '',
      t.paidTo || t.gstDetails?.partyName || '',
      nature,
      t.projectName || '',
      t.materialCategory || '',
      formatPaymentMethodLabel(t.paymentMethod),
      accName,
      roundCurrency(amount),
      gstRate,
      roundCurrency(taxableValue),
      roundCurrency(gstTax),
      t.gstDetails?.invoiceNumber || '',
      t.referenceNumber || '',
      (t.tags || []).join(', '),
    ];
  });

  const expensesSheetAoA: (string | number)[][] = [
    ['GROW NATURALS — CONSOLIDATED EXPENSES LEDGER'],
    ['Generated At:', exportTimestamp.toLocaleString('en-IN')],
    [
      'Included Expenses:',
      visibleExpenseTxs.length,
      'Total Spend (₹):',
      roundCurrency(totalExpenseAmount),
      omittedPrivateCount > 0
        ? `Locked Private Entries Omitted: ${omittedPrivateCount}`
        : 'All Accessible Entries Included',
    ],
    [],
    [
      'Transaction ID',
      'Date',
      'Category',
      'Subcategory',
      'Description',
      'Paid To / Vendor',
      'Expense Nature',
      'Project / Site',
      'Material Category',
      'Payment Method',
      'Account / Wallet',
      'Amount (₹)',
      'GST Rate (%)',
      'Taxable Value (₹)',
      'GST Input Tax (₹)',
      'Invoice Number',
      'Reference Number',
      'Tags',
    ],
    ...expenseRows,
    [
      'TOTAL',
      '',
      `${visibleExpenseTxs.length} expenses`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      roundCurrency(totalExpenseAmount),
      '',
      roundCurrency(totalTaxableExpenses),
      roundCurrency(totalGstInputTax),
      '',
      '',
      '',
    ],
  ];

  const expensesSheet = XLSX.utils.aoa_to_sheet(expensesSheetAoA);
  expensesSheet['!cols'] = [
    { wch: 16 },
    { wch: 12 },
    { wch: 20 },
    { wch: 20 },
    { wch: 32 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 15 },
    { wch: 22 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
  ];

  // =========================================================================
  // 3. PREPARE INVENTORY LEVELS DATA (Master Catalogue + Material Inventory)
  // =========================================================================
  const masterProducts: GalleryProduct[] = loadGalleryProducts();
  const galleryCategories: GalleryCategory[] = loadGalleryCategories();
  const materialInventory: InventoryItem[] = loadInventory();

  const categoryMap = new Map<string, GalleryCategory>();
  galleryCategories.forEach((c) => categoryMap.set(c.id, c));

  let totalShowroomUnits = 0;
  let totalWarehouseUnits = 0;
  let totalMasterStockUnits = 0;
  let totalMasterStockValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  const linkedMaterialIds = new Set<string>();
  const linkedMaterialNames = new Set<string>();

  const masterRows: (string | number)[][] = masterProducts.map((p) => {
    const cat = categoryMap.get(p.categoryId);
    const subcat = cat?.subcategories.find((s) => s.id === p.subcategoryId);

    const showroomQty = Number(p.showroomStock ?? 0);
    const warehouseQty = Number(p.warehouseStock ?? 0);
    const totalQty = showroomQty + warehouseQty;
    const minThreshold = Number(p.minStockThreshold ?? 0);
    const status = computeInventoryStatus(totalQty, minThreshold, p.availability);

    const landedCost = Number(p.lastLandedCost ?? p.purchaseRate ?? p.supplierRate ?? 0);
    const purchaseRate = Number(p.purchaseRate ?? p.supplierRate ?? 0);
    const retailRate = Number(p.retailRate ?? p.price ?? 0);
    const wholesaleRate = Number(p.wholesaleRate ?? 0);
    const valuationRate = landedCost > 0 ? landedCost : purchaseRate > 0 ? purchaseRate : retailRate;
    const stockValue = roundCurrency(totalQty * valuationRate);

    totalShowroomUnits += showroomQty;
    totalWarehouseUnits += warehouseQty;
    totalMasterStockUnits += totalQty;
    totalMasterStockValue += stockValue;

    if (status === 'Out of Stock') outOfStockCount += 1;
    else if (status === 'Low Stock') lowStockCount += 1;

    if (p.commonProductId) linkedMaterialIds.add(p.commonProductId);
    linkedMaterialNames.add(p.name.trim().toLowerCase());

    const variantsText =
      p.variants && p.variants.length > 0
        ? p.variants
            .map(
              (v) =>
                `${[v.size, v.color, v.variety].filter(Boolean).join('/')} (₹${v.retailRate})`
            )
            .join('; ')
        : '';

    return [
      'Master Catalogue',
      p.sku || p.id,
      p.name || '',
      cat?.name || p.categoryId || '',
      subcat?.name || p.subcategoryId || '',
      [p.size, p.variety].filter(Boolean).join(' · '),
      showroomQty,
      warehouseQty,
      totalQty,
      p.unit || 'pcs',
      minThreshold,
      status,
      p.availability || '',
      roundCurrency(landedCost),
      roundCurrency(purchaseRate),
      roundCurrency(retailRate),
      roundCurrency(wholesaleRate),
      stockValue,
      p.lastSupplierName || '',
      variantsText,
    ];
  });

  // Standalone POS / Material Inventory items not already represented by a Master Product
  const standaloneMaterials = materialInventory.filter(
    (m) =>
      !linkedMaterialIds.has(m.id) &&
      !linkedMaterialNames.has(m.name.trim().toLowerCase())
  );

  let standaloneMaterialUnits = 0;

  const standaloneMaterialRows: (string | number)[][] = standaloneMaterials.map((m) => {
    const qty = Number(m.stockQty ?? 0);
    const minThresh = Number(m.minThreshold ?? 0);
    const status = computeInventoryStatus(qty, minThresh);

    standaloneMaterialUnits += qty;
    if (status === 'Out of Stock') outOfStockCount += 1;
    else if (status === 'Low Stock') lowStockCount += 1;

    return [
      'Material / POS Inventory',
      m.id,
      m.name,
      m.category || '',
      '',
      '',
      qty,
      0,
      qty,
      m.unit || 'pcs',
      minThresh,
      status,
      qty > 0 ? 'In Stock' : 'Out of Stock',
      0,
      0,
      0,
      0,
      0,
      '',
      'POS / Nursery Material Stock',
    ];
  });

  const totalInventoryRowsCount = masterRows.length + standaloneMaterialRows.length;
  const combinedTotalUnits = totalMasterStockUnits + standaloneMaterialUnits;

  const inventorySheetAoA: (string | number)[][] = [
    ['GROW NATURALS — INVENTORY LEVELS (MASTER CATALOGUE & POS STOCK)'],
    ['Generated At:', exportTimestamp.toLocaleString('en-IN')],
    [
      'Total SKUs:',
      totalInventoryRowsCount,
      'Total Units:',
      combinedTotalUnits,
      'Low Stock Alerts:',
      lowStockCount,
      'Out of Stock:',
      outOfStockCount,
    ],
    [],
    [
      'Stock Source',
      'SKU / Item ID',
      'Product / Material Name',
      'Category',
      'Subcategory',
      'Size / Variety',
      'Showroom Qty',
      'Warehouse Qty',
      'Total Stock Qty',
      'Unit',
      'Min Threshold',
      'Stock Status',
      'Availability',
      'Last Landed Cost (₹)',
      'Purchase Rate (₹)',
      'Retail Rate (₹)',
      'Wholesale Rate (₹)',
      'Est. Stock Value (₹)',
      'Last Supplier',
      'Variants / Notes',
    ],
    ...masterRows,
    ...standaloneMaterialRows,
    [
      'TOTAL',
      '',
      `${totalInventoryRowsCount} SKUs (${masterRows.length} Master, ${standaloneMaterialRows.length} Material)`,
      '',
      '',
      '',
      totalShowroomUnits + standaloneMaterialUnits,
      totalWarehouseUnits,
      combinedTotalUnits,
      '',
      '',
      `${lowStockCount} Low / ${outOfStockCount} Out`,
      '',
      '',
      '',
      '',
      '',
      roundCurrency(totalMasterStockValue),
      '',
      '',
    ],
  ];

  const inventorySheet = XLSX.utils.aoa_to_sheet(inventorySheetAoA);
  inventorySheet['!cols'] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 18 },
    { wch: 16 },
    { wch: 15 },
    { wch: 16 },
    { wch: 18 },
    { wch: 22 },
    { wch: 34 },
  ];

  // =========================================================================
  // 4. EXECUTIVE SUMMARY SHEET
  // =========================================================================
  const summarySheetAoA: (string | number)[][] = [
    ['GROW NATURALS — CONSOLIDATED DATA EXPORT'],
    ['Exported On:', exportTimestamp.toLocaleString('en-IN')],
    ['Workbook File:', filename],
    [
      'Private Vault Status:',
      includePrivateVault
        ? 'Unlocked (All private expenses included)'
        : omittedPrivateCount > 0
        ? `Locked (${omittedPrivateCount} private vault expense(s) omitted for security)`
        : 'Locked (0 private vault expenses present)',
    ],
    [],
    ['WORKBOOK TABS OVERVIEW'],
    ['Sheet Name', 'Records Exported', 'Primary Metric', 'Secondary Metric'],
    [
      'Attendance',
      attendanceRecords.length,
      `Present: ${totalPresent} | Absent: ${totalAbsent}`,
      `Salary: ₹${roundCurrency(totalSalary).toLocaleString('en-IN')} | Paid: ₹${roundCurrency(totalPaidWages).toLocaleString('en-IN')} | Due: ₹${roundCurrency(totalBalanceWages).toLocaleString('en-IN')}`,
    ],
    [
      'Expenses',
      visibleExpenseTxs.length,
      `Total Expenses: ₹${roundCurrency(totalExpenseAmount).toLocaleString('en-IN')}`,
      `Business: ₹${roundCurrency(totalBusinessExpenses).toLocaleString('en-IN')} | Personal: ₹${roundCurrency(totalPersonalExpenses).toLocaleString('en-IN')}`,
    ],
    [
      'Inventory_Levels',
      totalInventoryRowsCount,
      `Total Units: ${combinedTotalUnits} (Showroom: ${totalShowroomUnits + standaloneMaterialUnits}, Warehouse: ${totalWarehouseUnits})`,
      `Stock Valuation: ₹${roundCurrency(totalMasterStockValue).toLocaleString('en-IN')} | Low Stock: ${lowStockCount} | Out of Stock: ${outOfStockCount}`,
    ],
    [],
    ['DETAILED FINANCIAL & OPERATIONAL TOTALS'],
    ['Metric', 'Value'],
    ['Total Labour Salary Payable (₹)', roundCurrency(totalSalary)],
    ['Total Labour Advances Paid (₹)', roundCurrency(totalAdvance)],
    ['Total Labour Wages Paid (₹)', roundCurrency(totalPaidWages)],
    ['Total Labour Balance Due (₹)', roundCurrency(totalBalanceWages)],
    ['Total Worked Hours', roundCurrency(totalWorkedHours)],
    ['Total Business Expenses (₹)', roundCurrency(totalBusinessExpenses)],
    ['Total Personal Expenses (₹)', roundCurrency(totalPersonalExpenses)],
    ['Total GST Input Tax on Expenses (₹)', roundCurrency(totalGstInputTax)],
    ['Master Product SKUs Count', masterRows.length],
    ['Standalone POS Material Items Count', standaloneMaterialRows.length],
    ['Estimated Inventory Valuation (₹)', roundCurrency(totalMasterStockValue)],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summarySheetAoA);
  summarySheet['!cols'] = [{ wch: 38 }, { wch: 24 }, { wch: 46 }, { wch: 52 }];

  // Append sheets in clean order
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
  XLSX.utils.book_append_sheet(workbook, attendanceSheet, 'Attendance');
  XLSX.utils.book_append_sheet(workbook, expensesSheet, 'Expenses');
  XLSX.utils.book_append_sheet(workbook, inventorySheet, 'Inventory_Levels');

  XLSX.writeFile(workbook, filename);

  return {
    filename,
    attendanceCount: attendanceRecords.length,
    expenseCount: visibleExpenseTxs.length,
    inventoryCount: totalInventoryRowsCount,
    omittedPrivateCount,
  };
}
