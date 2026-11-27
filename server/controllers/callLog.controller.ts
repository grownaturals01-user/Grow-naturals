import { Request, Response } from 'express';
import { CallLogModel } from '../models/callLog.model.js';

export class CallLogController {
  static async getCallLogs(req: Request, res: Response): Promise<void> {
    try {
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const search = req.query.search as string;
      const logs = await CallLogModel.findAll(businessId, search);
      res.json({ logs });
    } catch (error: any) {
      console.error('[CallLogController] Error getting logs:', error);
      res.status(500).json({ error: error.message || 'Failed to load call logs' });
    }
  }

  static async createCallLog(req: Request, res: Response): Promise<void> {
    try {
      const incoming = req.body;
      if (!incoming || !incoming.contactName || !incoming.phone) {
        res.status(400).json({ error: 'contactName and phone are required' });
        return;
      }
      const businessId = (req.query.business_id as string) || (req.headers['x-business-id'] as string);
      const result = await CallLogModel.upsert(incoming, businessId);
      res.status(201).json(result);
    } catch (error: any) {
      console.error('[CallLogController] Error creating log:', error);
      res.status(500).json({ error: error.message || 'Failed to save call log' });
    }
  }

  static async updateCallLog(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      const success = await CallLogModel.update(id, updates);
      if (!success) {
        res.status(404).json({ error: 'Call log not found' });
        return;
      }
      res.json({ ok: true, id });
    } catch (error: any) {
      console.error('[CallLogController] Error updating log:', error);
      res.status(500).json({ error: error.message || 'Failed to update call log' });
    }
  }

  static async deleteCallLog(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await CallLogModel.delete(id);
      res.json({ ok: true, id });
    } catch (error: any) {
      console.error('[CallLogController] Error deleting log:', error);
      res.status(500).json({ error: error.message || 'Failed to delete call log' });
    }
  }
}
