import { Request, Response } from 'express';
import { ProjectModel } from '../models/project.model.js';
import { getDb, resolveBusinessId } from '../db/connection.js';

function getBusinessId(req: Request): string {
  return (req.query.business_id as string) || (req.headers['x-business-id'] as string) || 'all';
}

export class ProjectController {
  static async getProjects(req: Request, res: Response): Promise<void> {
    try {
      const businessId = getBusinessId(req);
      const { status, supervisor_id, search } = req.query;
      const projects = await ProjectModel.findAll(businessId, {
        status: status as string,
        supervisorId: supervisor_id as string,
        search: search as string,
      });
      res.json(projects);
    } catch (error: any) {
      console.error('[ProjectController] Error fetching projects:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getProjectById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const project = await ProjectModel.findById(id);
      if (!project) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json(project);
    } catch (error: any) {
      console.error('[ProjectController] Error fetching project by id:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getWorkTypes(req: Request, res: Response): Promise<void> {
    try {
      const businessId = getBusinessId(req);
      const workTypes = await ProjectModel.findWorkTypes(businessId);
      res.json(workTypes);
    } catch (error: any) {
      console.error('[ProjectController] Error fetching work types:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async createWorkType(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, sort_order } = req.body;
      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Work type name is required' });
        return;
      }
      const businessId = req.body.business_id || getBusinessId(req);
      const workType = await ProjectModel.createWorkType({
        name,
        description,
        sortOrder: sort_order,
        businessId,
      });
      res.status(201).json(workType);
    } catch (error: any) {
      console.error('[ProjectController] Error creating work type:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Dynamic Landscaping Projects (TerraFlow)
  static async getLandscapingProjects(_req: Request, res: Response): Promise<void> {
    try {
      const projects = await ProjectModel.findLandscapingProjects();
      res.json(projects);
    } catch (error: any) {
      console.error('[ProjectController] Error fetching landscaping projects:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async saveLandscapingProject(req: Request, res: Response): Promise<void> {
    try {
      const projectData = req.body;
      if (!projectData) {
        res.status(400).json({ error: 'Project data is required' });
        return;
      }
      const businessId = getBusinessId(req);
      const saved = await ProjectModel.saveLandscapingProject(projectData, businessId);
      res.status(201).json(saved);
    } catch (error: any) {
      console.error('[ProjectController] Error saving landscaping project:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async updateLandscapingProject(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const projectData = req.body || {};
      const businessId = getBusinessId(req);
      const saved = await ProjectModel.saveLandscapingProject({ ...projectData, id }, businessId);
      res.json(saved);
    } catch (error: any) {
      console.error('[ProjectController] Error updating landscaping project:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async deleteLandscapingProject(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await ProjectModel.deleteLandscapingProject(id);
      res.json({ success: true, message: 'Landscaping project deleted' });
    } catch (error: any) {
      console.error('[ProjectController] Error deleting landscaping project:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Project Creation, Updates, Linking
  static async createProject(req: Request, res: Response): Promise<void> {
    try {
      const {
        name,
        client_name,
        client_id,
        company,
        supervisor_id,
        start_date,
        end_date,
        budget,
        description,
        address,
        phone,
        gst_number,
        location,
        referred_by,
        category_id,
        category_name,
        work_type,
        work_nature,
        rework_source,
        site_visit_amount,
        allowance_amount,
        allowance_notes,
        appointment_date,
        advance_amount,
        assigned_work,
        assigned_labour,
        labour_count,
        expected_completion_date,
        data,
      } = req.body;

      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Project name is required' });
        return;
      }
      if (!client_name || !client_name.trim()) {
        res.status(400).json({ error: 'Client name is required' });
        return;
      }

      const db = await getDb();
      const rawBizId = req.body.business_id || getBusinessId(req);
      const businessId = await resolveBusinessId(db, rawBizId);
      const id = req.body.id || `proj-${businessId}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;

      const insertSql = `
        INSERT INTO projects (
          id, business_id, name, client_name, client_id, company, supervisor_id,
          start_date, end_date, budget, description, address, phone,
          gst_number, location, referred_by, category_id, category_name,
          work_type, work_nature, rework_source, site_visit_amount,
          allowance_amount, allowance_notes, appointment_date, advance_amount,
          assigned_work, assigned_labour, labour_count, expected_completion_date,
          status, data, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24,
          $25, $26, $27, $28, $29, $30, 'active', $31, CURRENT_TIMESTAMP
        )
        RETURNING *;
      `;

      const result = await db.query(insertSql, [
        id,
        businessId,
        name.trim(),
        client_name.trim(),
        client_id || null,
        company ? company.trim() : '',
        supervisor_id || null,
        start_date || null,
        end_date || null,
        Number(budget) || 0.0,
        description || '',
        address || '',
        phone || '',
        gst_number || '',
        location || '',
        referred_by || '',
        category_id || '',
        category_name || '',
        work_type || '',
        work_nature || 'new',
        rework_source || '',
        Number(site_visit_amount) || 0.0,
        Number(allowance_amount) || 0.0,
        allowance_notes || '',
        appointment_date || null,
        Number(advance_amount) || 0.0,
        assigned_work || '',
        assigned_labour || '',
        Number(labour_count) || 0,
        expected_completion_date || null,
        JSON.stringify(data || {}),
      ]);

      res.status(201).json(result.rows[0]);
    } catch (error: any) {
      console.error('[ProjectController] Error creating project:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async updateProject(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;
      const db = await getDb();

      const existing = await db.query(`SELECT * FROM projects WHERE id = $1`, [id]);
      if (existing.rows.length === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      const updateSql = `
        UPDATE projects SET
          name = COALESCE($2, name),
          client_name = COALESCE($3, client_name),
          company = COALESCE($4, company),
          supervisor_id = COALESCE($5, supervisor_id),
          start_date = COALESCE($6, start_date),
          end_date = COALESCE($7, end_date),
          status = COALESCE($8, status),
          budget = COALESCE($9, budget),
          description = COALESCE($10, description),
          address = COALESCE($11, address),
          phone = COALESCE($12, phone),
          gst_number = COALESCE($13, gst_number),
          location = COALESCE($14, location),
          referred_by = COALESCE($15, referred_by),
          category_id = COALESCE($16, category_id),
          category_name = COALESCE($17, category_name),
          work_type = COALESCE($18, work_type),
          work_nature = COALESCE($19, work_nature),
          rework_source = COALESCE($20, rework_source),
          site_visit_amount = COALESCE($21, site_visit_amount),
          allowance_amount = COALESCE($22, allowance_amount),
          allowance_notes = COALESCE($23, allowance_notes),
          appointment_date = COALESCE($24, appointment_date),
          advance_amount = COALESCE($25, advance_amount),
          assigned_work = COALESCE($26, assigned_work),
          assigned_labour = COALESCE($27, assigned_labour),
          labour_count = COALESCE($28, labour_count),
          expected_completion_date = COALESCE($29, expected_completion_date),
          data = COALESCE($30, data)
        WHERE id = $1
        RETURNING *;
      `;

      const result = await db.query(updateSql, [
        id,
        updates.name,
        updates.client_name,
        updates.company,
        updates.supervisor_id,
        updates.start_date,
        updates.end_date,
        updates.status,
        updates.budget !== undefined ? Number(updates.budget) : null,
        updates.description,
        updates.address,
        updates.phone,
        updates.gst_number,
        updates.location,
        updates.referred_by,
        updates.category_id,
        updates.category_name,
        updates.work_type,
        updates.work_nature,
        updates.rework_source,
        updates.site_visit_amount !== undefined ? Number(updates.site_visit_amount) : null,
        updates.allowance_amount !== undefined ? Number(updates.allowance_amount) : null,
        updates.allowance_notes,
        updates.appointment_date,
        updates.advance_amount !== undefined ? Number(updates.advance_amount) : null,
        updates.assigned_work,
        updates.assigned_labour,
        updates.labour_count !== undefined ? Number(updates.labour_count) : null,
        updates.expected_completion_date,
        updates.data ? JSON.stringify(updates.data) : null,
      ]);

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('[ProjectController] Error updating project:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async deleteProject(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const db = await getDb();
      await db.query(`DELETE FROM projects WHERE id = $1`, [id]);
      res.json({ message: 'Project deleted successfully' });
    } catch (error: any) {
      console.error('[ProjectController] Error deleting project:', error);
      res.status(500).json({ error: error.message });
    }
  }
}
