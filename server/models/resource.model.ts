import { getDb, resolveBusinessId } from '../db/connection.js';

export interface LandscapingResource {
  id: string;
  businessId: string;
  name: string;
  role: string;
  type: 'member' | 'machinery' | 'vendor';
  phone?: string;
  dailyRate?: number;
  skills?: string[];
  status: 'available' | 'assigned' | 'leave' | 'inactive';
  data?: Record<string, any>;
  updatedAt?: string | Date;
}

export interface LandscapingAssignment {
  id: string;
  businessId: string;
  resourceId: string;
  projectId: string;
  startDate: string;
  endDate: string;
  taskTitle?: string;
  status?: string;
  data?: Record<string, any>;
  updatedAt?: string | Date;
}

export class ResourceModel {
  static async findAll(businessId?: string): Promise<LandscapingResource[]> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);

    const result = await db.query(
      `SELECT id, business_id as "businessId", data, updated_at as "updatedAt"
       FROM landscaping_resources
       WHERE ($1 = 'all' OR $1 = 'combined' OR business_id = $1)
       ORDER BY updated_at DESC`,
      [resolvedBiz]
    );

    return result.rows.map((row) => ({
      id: row.id,
      businessId: row.businessId,
      name: row.data?.name || '',
      role: row.data?.role || '',
      type: row.data?.type || 'member',
      phone: row.data?.phone || '',
      dailyRate: row.data?.dailyRate || 0,
      skills: row.data?.skills || [],
      status: row.data?.status || 'available',
      data: row.data,
      updatedAt: row.updatedAt,
    }));
  }

  static async upsert(resource: Partial<LandscapingResource> & { id: string }, businessId?: string): Promise<LandscapingResource> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, resource.businessId || businessId);

    const sql = `
      INSERT INTO landscaping_resources (id, business_id, data, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        business_id = EXCLUDED.business_id,
        data = EXCLUDED.data,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;

    await db.query(sql, [resource.id, resolvedBiz, JSON.stringify(resource)]);
    return {
      ...resource,
      id: resource.id,
      businessId: resolvedBiz,
      name: resource.name || '',
      role: resource.role || '',
      type: resource.type || 'member',
      status: resource.status || 'available',
    };
  }

  static async delete(id: string): Promise<boolean> {
    const db = await getDb();
    const res = await db.query(`DELETE FROM landscaping_resources WHERE id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }

  // Assignments
  static async findAssignments(businessId?: string, projectId?: string): Promise<LandscapingAssignment[]> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId);

    let query = `
      SELECT id, business_id as "businessId", data, updated_at as "updatedAt"
      FROM landscaping_resource_assignments
      WHERE ($1 = 'all' OR $1 = 'combined' OR business_id = $1)
    `;
    const params: any[] = [resolvedBiz];

    if (projectId) {
      query += ` AND data->>'projectId' = $2`;
      params.push(projectId);
    }

    query += ` ORDER BY updated_at DESC`;

    const result = await db.query(query, params);
    return result.rows.map((row) => ({
      id: row.id,
      businessId: row.businessId,
      resourceId: row.data?.resourceId || '',
      projectId: row.data?.projectId || '',
      startDate: row.data?.startDate || '',
      endDate: row.data?.endDate || '',
      taskTitle: row.data?.taskTitle || '',
      status: row.data?.status || 'active',
      data: row.data,
      updatedAt: row.updatedAt,
    }));
  }

  static async saveAssignment(assignment: Partial<LandscapingAssignment> & { id: string }, businessId?: string): Promise<LandscapingAssignment> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, assignment.businessId || businessId);

    const sql = `
      INSERT INTO landscaping_resource_assignments (id, business_id, data, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        business_id = EXCLUDED.business_id,
        data = EXCLUDED.data,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;

    await db.query(sql, [assignment.id, resolvedBiz, JSON.stringify(assignment)]);
    return {
      ...assignment,
      id: assignment.id,
      businessId: resolvedBiz,
      resourceId: assignment.resourceId || '',
      projectId: assignment.projectId || '',
      startDate: assignment.startDate || '',
      endDate: assignment.endDate || '',
    };
  }

  static async deleteAssignment(id: string): Promise<boolean> {
    const db = await getDb();
    const res = await db.query(`DELETE FROM landscaping_resource_assignments WHERE id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }
}
