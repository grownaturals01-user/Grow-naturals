import { Request, Response } from 'express';
import { ExpenseTrackerModel } from '../models/expenseTracker.model.js';

function getBusinessId(req: Request): string | undefined {
  return (req.query.business_id as string) || (req.headers['x-business-id'] as string) || undefined;
}

export class ExpenseTrackerController {
  static async getState(req: Request, res: Response): Promise<void> {
    try {
      const businessId = getBusinessId(req);
      const result = await ExpenseTrackerModel.getState(businessId);
      res.json(result);
    } catch (error: any) {
      console.error('[ExpenseTrackerController] Error getting state:', error);
      res.status(500).json({ error: error.message || 'Failed to load expense tracker state' });
    }
  }

  static async saveState(req: Request, res: Response): Promise<void> {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        res.status(400).json({ error: 'Invalid expense tracker state payload' });
        return;
      }
      const businessId = getBusinessId(req);
      const result = await ExpenseTrackerModel.saveState(payload, businessId);
      res.json({ ok: true, ...result });
    } catch (error: any) {
      console.error('[ExpenseTrackerController] Error saving state:', error);
      res.status(500).json({ error: error.message || 'Failed to persist expense tracker state' });
    }
  }

  static async clearState(req: Request, res: Response): Promise<void> {
    try {
      const businessId = getBusinessId(req);
      const result = await ExpenseTrackerModel.clearState(businessId);
      res.json({ ok: true, ...result });
    } catch (error: any) {
      console.error('[ExpenseTrackerController] Error clearing state:', error);
      res.status(500).json({ error: error.message || 'Failed to clear expense tracker state' });
    }
  }

  static async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const businessId = getBusinessId(req);
      const summary = await ExpenseTrackerModel.getSummary(businessId);
      res.json(summary);
    } catch (error: any) {
      console.error('[ExpenseTrackerController] Error getting summary:', error);
      res.status(500).json({ error: error.message || 'Failed to compute expense tracker summary' });
    }
  }
}
