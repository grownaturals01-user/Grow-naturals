import { Request, Response } from 'express';
import { ResourceModel } from '../models/resource.model.js';

export class ResourceController {
  static async getResources(req: Request, res: Response): Promise<void> {
    try {
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const resources = await ResourceModel.findAll(businessId);
      res.json(resources);
    } catch (error: any) {
      console.error('[ResourceController] Error getting resources:', error);
      res.status(500).json({ error: error.message || 'Failed to load resources' });
    }
  }

  static async saveResource(req: Request, res: Response): Promise<void> {
    try {
      const resource = req.body;
      if (!resource || !resource.id) {
        res.status(400).json({ error: 'Resource id is required' });
        return;
      }
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const saved = await ResourceModel.upsert(resource, businessId);
      res.status(201).json(saved);
    } catch (error: any) {
      console.error('[ResourceController] Error saving resource:', error);
      res.status(500).json({ error: error.message || 'Failed to save resource' });
    }
  }

  static async deleteResource(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await ResourceModel.delete(id);
      res.json({ ok: true, id });
    } catch (error: any) {
      console.error('[ResourceController] Error deleting resource:', error);
      res.status(500).json({ error: error.message || 'Failed to delete resource' });
    }
  }

  static async getAssignments(req: Request, res: Response): Promise<void> {
    try {
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const projectId = req.query.projectId as string;
      const assignments = await ResourceModel.findAssignments(businessId, projectId);
      res.json(assignments);
    } catch (error: any) {
      console.error('[ResourceController] Error getting assignments:', error);
      res.status(500).json({ error: error.message || 'Failed to load assignments' });
    }
  }

  static async saveAssignment(req: Request, res: Response): Promise<void> {
    try {
      const assignment = req.body;
      if (!assignment || !assignment.id) {
        res.status(400).json({ error: 'Assignment id is required' });
        return;
      }
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const saved = await ResourceModel.saveAssignment(assignment, businessId);
      res.status(201).json(saved);
    } catch (error: any) {
      console.error('[ResourceController] Error saving assignment:', error);
      res.status(500).json({ error: error.message || 'Failed to save assignment' });
    }
  }

  static async deleteAssignment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await ResourceModel.deleteAssignment(id);
      res.json({ ok: true, id });
    } catch (error: any) {
      console.error('[ResourceController] Error deleting assignment:', error);
      res.status(500).json({ error: error.message || 'Failed to delete assignment' });
    }
  }
}
