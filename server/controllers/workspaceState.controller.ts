import { Request, Response } from 'express';
import { WorkspaceStateModel } from '../models/workspaceState.model.js';

export class WorkspaceStateController {
  static async getState(req: Request, res: Response): Promise<void> {
    try {
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const result = await WorkspaceStateModel.getState(businessId);
      res.json(result);
    } catch (error: any) {
      console.error('[WorkspaceStateController] Error getting state:', error);
      res.status(500).json({ error: error.message || 'Failed to load workspace state' });
    }
  }

  static async saveState(req: Request, res: Response): Promise<void> {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object') {
        res.status(400).json({ error: 'Invalid workspace state payload' });
        return;
      }
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const result = await WorkspaceStateModel.saveState(payload, businessId);
      res.json({ ok: true, ...result });
    } catch (error: any) {
      console.error('[WorkspaceStateController] Error saving state:', error);
      res.status(500).json({ error: error.message || 'Failed to persist workspace state' });
    }
  }
}
