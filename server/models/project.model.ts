import { getDb, resolveBusinessId } from '../db/connection.js';

export interface ProjectEntity {
  id: string;
  businessId: string;
  name: string;
  clientName: string;
  company?: string;
  supervisorId?: string;
  startDate?: string;
  endDate?: string;
  status: 'planning' | 'active' | 'completed' | 'on_hold';
  budget: number;
  description?: string;
  data?: Record<string, any>;
  createdAt?: string | Date;
  collectionValue?: number;
  totalExpenses?: number;
  profit?: number;
  marginPercent?: number;
}

export interface ProjectWorkType {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  sortOrder: number;
  createdAt?: string | Date;
}

export class ProjectModel {
  static async findAll(businessId?: string, filters?: { status?: string; supervisorId?: string; search?: string }): Promise<ProjectEntity[]> {
    const db = await getDb();
    const resolvedBiz = businessId || 'all';

    let query = `
      SELECT p.*,
             b.name as business_name,
             u.name as supervisor_name,
             u.phone as supervisor_phone,
             COALESCE((SELECT SUM(i.total_amount) FROM invoices i WHERE i.project_id = p.id), 0.00) as collection_value,
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.project_id = p.id), 0.00) as total_expenses
      FROM projects p
      LEFT JOIN businesses b ON p.business_id = b.id
      LEFT JOIN users u ON p.supervisor_id = u.id
      WHERE ($1 = 'all' OR $1 = 'combined' OR p.business_id = $1)
    `;
    const params: any[] = [resolvedBiz];
    let paramIndex = 2;

    if (filters?.status) {
      query += ` AND p.status = $${paramIndex++}`;
      params.push(filters.status);
    }

    if (filters?.supervisorId) {
      query += ` AND p.supervisor_id = $${paramIndex++}`;
      params.push(filters.supervisorId);
    }

    if (filters?.search) {
      query += ` AND (p.name ILIKE $${paramIndex} OR p.client_name ILIKE $${paramIndex} OR p.company ILIKE $${paramIndex})`;
      params.push(`%${filters.search}%`);
      paramIndex++;
    }

    query += ` ORDER BY p.created_at DESC`;

    const result = await db.query(query, params);

    return result.rows.map((p) => {
      const collection = Number(p.collection_value) || 0;
      const expenses = Number(p.total_expenses) || 0;
      const profit = Number((collection - expenses).toFixed(2));
      const margin = collection > 0 ? Number(((profit / collection) * 100).toFixed(1)) : 0;
      return {
        id: p.id,
        businessId: p.business_id,
        name: p.name,
        clientName: p.client_name,
        company: p.company || '',
        supervisorId: p.supervisor_id,
        startDate: p.start_date,
        endDate: p.end_date,
        status: p.status,
        budget: Number(p.budget) || 0,
        description: p.description || '',
        data: p.data || {},
        createdAt: p.created_at,
        collectionValue: collection,
        totalExpenses: expenses,
        profit,
        marginPercent: margin,
      };
    });
  }

  static async findById(id: string): Promise<any | null> {
    const db = await getDb();
    const result = await db.query(
      `SELECT p.*,
              b.name as business_name,
              u.name as supervisor_name,
              u.phone as supervisor_phone
       FROM projects p
       LEFT JOIN businesses b ON p.business_id = b.id
       LEFT JOIN users u ON p.supervisor_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;
    const project = result.rows[0];

    // Get linked invoices
    const invoicesRes = await db.query(
      `SELECT id, invoice_number, total_amount, payment_status, created_at
       FROM invoices WHERE project_id = $1 ORDER BY created_at DESC`,
      [id]
    );

    // Get linked quotations
    const quotationsRes = await db.query(
      `SELECT id, quotation_number, total_amount, status, created_at
       FROM quotations WHERE project_id = $1 ORDER BY created_at DESC`,
      [id]
    );

    // Get linked expenses
    const expensesRes = await db.query(
      `SELECT id, category, amount, description, expense_date, image_url
       FROM expenses WHERE project_id = $1 ORDER BY expense_date DESC, created_at DESC`,
      [id]
    );

    // Get daily tasks
    const tasksRes = await db.query(
      `SELECT * FROM project_daily_tasks WHERE project_id = $1 ORDER BY task_date DESC, created_at DESC`,
      [id]
    );

    // Get supervisor updates
    const updatesRes = await db.query(
      `SELECT su.*, u.name as supervisor_name
       FROM supervisor_updates su
       LEFT JOIN users u ON su.supervisor_id = u.id
       WHERE su.project_id = $1 ORDER BY su.created_at DESC`,
      [id]
    );

    const totalCollection = invoicesRes.rows.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
    const totalExpenses = expensesRes.rows.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    const profit = totalCollection - totalExpenses;
    const margin = totalCollection > 0 ? (profit / totalCollection) * 100 : 0;

    return {
      ...project,
      invoices: invoicesRes.rows,
      quotations: quotationsRes.rows,
      expenses: expensesRes.rows,
      daily_tasks: tasksRes.rows,
      supervisor_updates: updatesRes.rows,
      collection_value: totalCollection,
      total_expenses: totalExpenses,
      profit: Number(profit.toFixed(2)),
      margin_percent: Number(margin.toFixed(1)),
    };
  }

  static async findWorkTypes(businessId?: string): Promise<ProjectWorkType[]> {
    const db = await getDb();
    const resolvedBiz = businessId || 'all';
    const result = await db.query(
      `SELECT id, business_id as "businessId", name, description, sort_order as "sortOrder", created_at as "createdAt"
       FROM project_work_types
       WHERE ($1 = 'all' OR $1 = 'combined' OR business_id = $1)
       ORDER BY sort_order ASC, name ASC`,
      [resolvedBiz]
    );
    return result.rows;
  }

  static async createWorkType(data: { name: string; description?: string; sortOrder?: number; businessId?: string }): Promise<ProjectWorkType> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, data.businessId);
    const id = `pwt-${resolvedBiz}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;

    const result = await db.query(
      `INSERT INTO project_work_types (id, business_id, name, description, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, business_id as "businessId", name, description, sort_order as "sortOrder", created_at as "createdAt"`,
      [id, resolvedBiz, data.name.trim(), data.description ? data.description.trim() : '', Number(data.sortOrder) || 0]
    );
    return result.rows[0];
  }

  // Dynamic Landscaping Projects (TerraFlow)
  static async findLandscapingProjects(): Promise<any[]> {
    const db = await getDb();
    const result = await db.query(
      `SELECT id, name, client_name, status, budget, data, created_at
       FROM projects
       WHERE data IS NOT NULL AND data != '{}'::jsonb
       ORDER BY created_at DESC`
    );

    return result.rows.map((r) => {
      let pData = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
      if (!pData || typeof pData !== 'object') pData = {};
      return {
        ...pData,
        id: r.id || pData.id,
      };
    });
  }

  static async saveLandscapingProject(projectData: any, businessId?: string): Promise<any> {
    const db = await getDb();
    const resolvedBiz = await resolveBusinessId(db, businessId || projectData.business_id);
    const id = projectData.id || `proj-${Date.now()}`;
    const name = projectData.title || projectData.name || 'Untitled Landscape Work';
    const clientName = projectData.step1Enquiry?.clientName || projectData.client_name || 'Valued Client';
    const budget = Number(projectData.step3Quotation?.quotationGrandTotal || projectData.budget) || 0;
    const status = projectData.status || 'active';

    const sql = `
      INSERT INTO projects (id, business_id, name, client_name, status, budget, data, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        business_id = EXCLUDED.business_id,
        name = EXCLUDED.name,
        client_name = EXCLUDED.client_name,
        status = EXCLUDED.status,
        budget = EXCLUDED.budget,
        data = EXCLUDED.data
      RETURNING *;
    `;

    const res = await db.query(sql, [id, resolvedBiz, name, clientName, status, budget, JSON.stringify(projectData)]);
    return {
      ...projectData,
      id,
      business_id: resolvedBiz,
    };
  }

  static async deleteLandscapingProject(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.query(`DELETE FROM projects WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
