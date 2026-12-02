import { Router } from 'express';
import { ExpenseTrackerController } from '../controllers/expenseTracker.controller.js';

const router = Router();

// Expense Tracker State & Summary Endpoints
router.get('/state', ExpenseTrackerController.getState);
router.put('/state', ExpenseTrackerController.saveState);
router.delete('/state', ExpenseTrackerController.clearState);
router.get('/summary', ExpenseTrackerController.getSummary);

export default router;
