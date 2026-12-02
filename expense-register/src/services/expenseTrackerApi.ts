export interface ExpenseTrackerStatePayload {
  finance?: Record<string, any>;
  collections?: Record<string, any>;
  version?: string;
  savedAt?: string;
}

export async function fetchExpenseTrackerState(): Promise<ExpenseTrackerStatePayload | null> {
  try {
    const res = await fetch('/api/expense-tracker/state');
    if (!res.ok) return null;
    const data = await res.json();
    return data?.state ?? null;
  } catch {
    return null;
  }
}

export async function persistExpenseTrackerState(payload: ExpenseTrackerStatePayload): Promise<boolean> {
  try {
    const res = await fetch('/api/expense-tracker/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearExpenseTrackerState(): Promise<boolean> {
  try {
    const res = await fetch('/api/expense-tracker/state', {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}
