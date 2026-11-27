import { getDb, resolveBusinessId } from '../db/connection.js';

export interface CallLogRecord {
  id: string;
  businessId?: string;
  contactName: string;
  phone: string;
  callType: 'incoming' | 'outgoing' | 'missed';
  durationSeconds: number;
  outcome?: string;
  notes?: string;
  projectId?: string;
  timestamp: string | Date;
  data?: Record<string, any>;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export class CallLogModel {
  static async findAll(businessId?: string, search?: string): Promise<CallLogRecord[]> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);

    let query = `
      SELECT id, business_id as "businessId", contact_name as "contactName", phone, 
             call_type as "callType", duration_seconds as "durationSeconds",
             outcome, notes, project_id as "projectId", timestamp, data,
             created_at as "createdAt", updated_at as "updatedAt"
      FROM call_logs
      WHERE ($1 = 'all' OR $1 = 'combined' OR business_id = $1)
    `;
    const params: any[] = [resolvedBiz];

    if (search && search.trim()) {
      query += ` AND (contact_name ILIKE $2 OR phone ILIKE $2 OR notes ILIKE $2)`;
      params.push(`%${search.trim()}%`);
    }

    query += ` ORDER BY timestamp DESC`;

    const result = await db.query(query, params);
    return result.rows.map((row) => ({
      ...(row.data && typeof row.data === 'object' ? row.data : {}),
      id: row.id,
      businessId: row.businessId,
      contactName: row.contactName,
      phone: row.phone,
      callType: row.callType,
      durationSeconds: Number(row.durationSeconds) || 0,
      outcome: row.outcome || '',
      notes: row.notes || '',
      projectId: row.projectId || '',
      timestamp: row.timestamp,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  static async findById(id: string): Promise<CallLogRecord | null> {
    const db = await getDb();
    const result = await db.query(
      `SELECT id, business_id as "businessId", contact_name as "contactName", phone, 
              call_type as "callType", duration_seconds as "durationSeconds",
              outcome, notes, project_id as "projectId", timestamp, data,
              created_at as "createdAt", updated_at as "updatedAt"
       FROM call_logs WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      ...(row.data && typeof row.data === 'object' ? row.data : {}),
      id: row.id,
      businessId: row.businessId,
      contactName: row.contactName,
      phone: row.phone,
      callType: row.callType,
      durationSeconds: Number(row.durationSeconds) || 0,
      outcome: row.outcome || '',
      notes: row.notes || '',
      projectId: row.projectId || '',
      timestamp: row.timestamp,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  static async upsert(data: Partial<CallLogRecord> & { contactName: string; phone: string }, businessId?: string): Promise<{ log: CallLogRecord; total: number }> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, data.businessId || businessId);

    const id = data.id || `call-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const contactName = data.contactName.trim();
    const phone = data.phone.trim();
    const callType = data.callType || 'incoming';
    const durationSeconds = Number(data.durationSeconds) || 0;
    const outcome = data.outcome || '';
    const notes = data.notes || '';
    const projectId = data.projectId || '';
    const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();

    const upsertSql = `
      INSERT INTO call_logs (
        id, business_id, contact_name, phone, call_type, duration_seconds,
        outcome, notes, project_id, timestamp, data, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        contact_name = EXCLUDED.contact_name,
        phone = EXCLUDED.phone,
        call_type = EXCLUDED.call_type,
        duration_seconds = EXCLUDED.duration_seconds,
        outcome = EXCLUDED.outcome,
        notes = EXCLUDED.notes,
        project_id = EXCLUDED.project_id,
        timestamp = EXCLUDED.timestamp,
        data = EXCLUDED.data,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;

    await db.query(upsertSql, [
      id,
      resolvedBiz,
      contactName,
      phone,
      callType,
      durationSeconds,
      outcome,
      notes,
      projectId,
      timestamp,
      JSON.stringify(data),
    ]);

    const countRes = await db.query(
      `SELECT COUNT(*)::int as count FROM call_logs WHERE ($1 = 'all' OR $1 = 'combined' OR business_id = $1)`,
      [resolvedBiz]
    );
    const total = countRes.rows[0]?.count || 1;

    const savedLog: CallLogRecord = {
      ...data,
      id,
      businessId: resolvedBiz,
      contactName,
      phone,
      callType,
      durationSeconds,
      outcome,
      notes,
      projectId,
      timestamp,
    };

    return { log: savedLog, total };
  }

  static async update(id: string, updates: Partial<CallLogRecord>): Promise<boolean> {
    const db = await getDb();
    const existing = await this.findById(id);
    if (!existing) {
      if (updates.contactName && updates.phone) {
        await this.upsert({ ...updates, id, contactName: updates.contactName, phone: updates.phone });
        return true;
      }
      return false;
    }

    const mergedData = { ...(existing.data || {}), ...updates, id };

    await db.query(
      `UPDATE call_logs SET
         contact_name = COALESCE($2, contact_name),
         phone = COALESCE($3, phone),
         call_type = COALESCE($4, call_type),
         duration_seconds = COALESCE($5, duration_seconds),
         outcome = COALESCE($6, outcome),
         notes = COALESCE($7, notes),
         project_id = COALESCE($8, project_id),
         data = $9,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [
        id,
        updates.contactName !== undefined ? updates.contactName : null,
        updates.phone !== undefined ? updates.phone : null,
        updates.callType !== undefined ? updates.callType : null,
        updates.durationSeconds !== undefined ? Number(updates.durationSeconds) : null,
        updates.outcome !== undefined ? updates.outcome : null,
        updates.notes !== undefined ? updates.notes : null,
        updates.projectId !== undefined ? updates.projectId : null,
        JSON.stringify(mergedData),
      ]
    );
    return true;
  }

  static async delete(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.query(`DELETE FROM call_logs WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
