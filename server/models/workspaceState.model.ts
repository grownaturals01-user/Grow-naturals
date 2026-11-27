import { getDb, resolveBusinessId } from '../db/connection.js';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_WORKSPACE_ID = 'terraflow_workspace';

export interface WorkspaceStateRecord {
  id: string;
  businessId: string;
  state: Record<string, any>;
  savedAt: string | Date;
  updatedAt: string | Date;
}

const JSON_BACKUP_PATHS = [
  path.resolve(__dirname, '../../grownaturalsprojectmodule/.data/workspace-state.json'),
  path.resolve(__dirname, '../../test/.data/workspace-state.json'),
  path.resolve(__dirname, '../.data/workspace-state.json'),
];

export class WorkspaceStateModel {
  static async getState(businessId?: string): Promise<{ state: any; source: string; savedAt?: string | Date }> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);

    const result = await db.query(
      `SELECT state, saved_at, updated_at FROM workspace_states WHERE id = $1`,
      [DEFAULT_WORKSPACE_ID]
    );

    if (result.rows.length > 0 && result.rows[0].state) {
      return {
        state: result.rows[0].state,
        savedAt: result.rows[0].saved_at,
        source: 'database',
      };
    }

    // Try seed from JSON backup if database is initially empty
    for (const p of JSON_BACKUP_PATHS) {
      try {
        const raw = await fs.readFile(p, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          await db.query(
            `INSERT INTO workspace_states (id, business_id, state, saved_at, updated_at)
             VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             ON CONFLICT (id) DO NOTHING`,
            [DEFAULT_WORKSPACE_ID, resolvedBiz, JSON.stringify(parsed)]
          );
          return { state: parsed, source: 'migrated_json' };
        }
      } catch {
        // Continue fallback search
      }
    }

    return { state: null, source: 'none' };
  }

  static async saveState(payload: Record<string, any>, businessId?: string): Promise<{ savedAt: string; storage: string }> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);
    const savedAt = new Date().toISOString();

    await db.query(
      `INSERT INTO workspace_states (id, business_id, state, saved_at, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET
         business_id = EXCLUDED.business_id,
         state = EXCLUDED.state,
         saved_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP`,
      [DEFAULT_WORKSPACE_ID, resolvedBiz, JSON.stringify(payload)]
    );

    // Write asynchronous backup to .data/
    try {
      const backupDir = path.resolve(__dirname, '../.data');
      await fs.mkdir(backupDir, { recursive: true });
      await fs.writeFile(
        path.join(backupDir, 'workspace-state.json'),
        JSON.stringify({ ...payload, savedAt }, null, 2),
        'utf-8'
      );
    } catch {
      // Ignore background file backup errors
    }

    return { savedAt, storage: 'postgresql' };
  }
}
