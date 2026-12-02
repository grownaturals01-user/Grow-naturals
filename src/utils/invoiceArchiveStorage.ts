export interface StoredInvoicePageDoc {
  pageNumber: number;
  imageDataUrl: string;
  textHints?: string;
}

export interface StoredUploadedInvoiceDoc {
  invoiceId: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'excel';
  fileSizeLabel: string;
  uploadedAt: string;
  pages: StoredInvoicePageDoc[];
  excelRowsText?: string;
}

export interface StoredInvoiceDocMeta {
  invoiceId: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'excel';
  fileSizeLabel: string;
  uploadedAt: string;
  pageCount: number;
  hasExcelText: boolean;
}

const DB_NAME = 'gn_invoice_vault_db';
const DB_VERSION = 1;
const STORE_NAME = 'uploaded_invoice_docs';
export const ACTIVE_INVOICE_SELECTION_KEY = 'gn_active_purchase_invoice_id_v1';

export function getActivePurchaseInvoiceId(): string {
  try {
    return localStorage.getItem(ACTIVE_INVOICE_SELECTION_KEY) || '';
  } catch {
    return '';
  }
}

export function setActivePurchaseInvoiceId(invoiceId: string): void {
  try {
    if (invoiceId) {
      localStorage.setItem(ACTIVE_INVOICE_SELECTION_KEY, invoiceId);
    } else {
      localStorage.removeItem(ACTIVE_INVOICE_SELECTION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function openVaultDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'invoiceId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveUploadedInvoiceDoc(
  doc: StoredUploadedInvoiceDoc
): Promise<boolean> {
  const db = await openVaultDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(doc);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function getUploadedInvoiceDoc(
  invoiceId: string
): Promise<StoredUploadedInvoiceDoc | null> {
  if (!invoiceId) return null;
  const db = await openVaultDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(invoiceId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredUploadedInvoiceDoc | undefined) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function getAllUploadedInvoiceDocMeta(): Promise<
  Record<string, StoredInvoiceDocMeta>
> {
  const db = await openVaultDb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const docs = (req.result as StoredUploadedInvoiceDoc[] | undefined) || [];
        const map: Record<string, StoredInvoiceDocMeta> = {};
        docs.forEach((d) => {
          map[d.invoiceId] = {
            invoiceId: d.invoiceId,
            fileName: d.fileName,
            fileType: d.fileType,
            fileSizeLabel: d.fileSizeLabel,
            uploadedAt: d.uploadedAt,
            pageCount: Array.isArray(d.pages) ? d.pages.length : 0,
            hasExcelText: Boolean(d.excelRowsText && d.excelRowsText.trim()),
          };
        });
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
      resolve({});
    }
  });
}

export async function deleteUploadedInvoiceDoc(invoiceId: string): Promise<void> {
  if (!invoiceId) return;
  const db = await openVaultDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(invoiceId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
