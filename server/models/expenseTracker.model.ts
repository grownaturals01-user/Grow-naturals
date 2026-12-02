import { getDb, resolveBusinessId } from '../db/connection.js';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_EXPENSE_TRACKER_ID = 'expense_tracker_workspace';

export interface ExpenseTrackerStatePayload {
  finance?: Record<string, any>;
  collections?: Record<string, any>;
  version?: string;
  savedAt?: string;
}

export interface ExpenseTrackerSummary {
  hasState: boolean;
  savedAt?: string | Date;
  accountsCount: number;
  creditCardsCount: number;
  transactionsCount: number;
  loansCount: number;
  recurringCount: number;
  totalBankBalance: number;
  totalLoanOutstanding: number;
}

export class ExpenseTrackerModel {
  private static getStateKey(businessId?: string): string {
    if (!businessId || businessId === 'all' || businessId === 'combined') {
      return DEFAULT_EXPENSE_TRACKER_ID;
    }
    return `${DEFAULT_EXPENSE_TRACKER_ID}:${businessId}`;
  }

  static async getState(
    businessId?: string
  ): Promise<{ state: ExpenseTrackerStatePayload | null; source: string; savedAt?: string | Date }> {
    const db = await getDb();
    await resolveBusinessId(db, businessId);
    const stateKey = this.getStateKey(businessId);

    const result = await db.query(
      `SELECT state, saved_at, updated_at FROM expense_tracker_states WHERE id = $1`,
      [stateKey]
    );

    if (result.rows.length > 0 && result.rows[0].state) {
      return {
        state: result.rows[0].state as ExpenseTrackerStatePayload,
        savedAt: result.rows[0].saved_at,
        source: 'database',
      };
    }

    return { state: null, source: 'none' };
  }

  static async saveState(
    payload: ExpenseTrackerStatePayload,
    businessId?: string
  ): Promise<{ savedAt: string; storage: string }> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);
    const stateKey = this.getStateKey(businessId);
    const savedAt = new Date().toISOString();

    await db.query(
      `INSERT INTO expense_tracker_states (id, business_id, state, saved_at, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET
         business_id = EXCLUDED.business_id,
         state = EXCLUDED.state,
         saved_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP`,
      [stateKey, resolvedBiz, JSON.stringify({ ...payload, savedAt })]
    );

    try {
      const backupDir = path.resolve(__dirname, '../.data');
      await fs.mkdir(backupDir, { recursive: true });
      await fs.writeFile(
        path.join(backupDir, 'expense-tracker-state.json'),
        JSON.stringify({ ...payload, savedAt }, null, 2),
        'utf-8'
      );
    } catch {
      // Ignore background file backup errors
    }

    return { savedAt, storage: 'postgresql' };
  }

  static async clearState(businessId?: string): Promise<{ clearedAt: string }> {
    const db = await getDb();
    const stateKey = this.getStateKey(businessId);
    await db.query(`DELETE FROM expense_tracker_states WHERE id = $1`, [stateKey]);

    try {
      const backupPath = path.resolve(__dirname, '../.data/expense-tracker-state.json');
      await fs.unlink(backupPath).catch(() => {});
    } catch {
      // Ignore missing backup file
    }

    return { clearedAt: new Date().toISOString() };
  }

  static async getSummary(businessId?: string): Promise<ExpenseTrackerSummary> {
    const { state, savedAt } = await this.getState(businessId);
    const finance = state?.finance;

    if (!finance || typeof finance !== 'object') {
      return {
        hasState: false,
        accountsCount: 0,
        creditCardsCount: 0,
        transactionsCount: 0,
        loansCount: 0,
        recurringCount: 0,
        totalBankBalance: 0,
        totalLoanOutstanding: 0,
      };
    }

    const accounts = Array.isArray(finance.accounts) ? finance.accounts : [];
    const creditCards = Array.isArray(finance.creditCards) ? finance.creditCards : [];
    const transactions = Array.isArray(finance.transactions) ? finance.transactions : [];
    const loans = Array.isArray(finance.loans) ? finance.loans : [];
    const recurring = Array.isArray(finance.recurringPayments) ? finance.recurringPayments : [];

    const totalBankBalance = accounts.reduce(
      (sum: number, acc: any) => sum + (Number(acc?.currentBalance) || 0),
      0
    );
    const totalLoanOutstanding = loans
      .filter((l: any) => l?.status === 'active')
      .reduce((sum: number, l: any) => sum + (Number(l?.outstandingPrincipal) || 0), 0);

    return {
      hasState: true,
      savedAt,
      accountsCount: accounts.length,
      creditCardsCount: creditCards.length,
      transactionsCount: transactions.length,
      loansCount: loans.length,
      recurringCount: recurring.length,
      totalBankBalance,
      totalLoanOutstanding,
    };
  }
}
