import { Router } from 'express';
import { CallLogController } from '../controllers/callLog.controller.js';

const router = Router();

// Call Logs Endpoints
router.get('/', CallLogController.getCallLogs);
router.post('/', CallLogController.createCallLog);
router.put('/:id', CallLogController.updateCallLog);
router.delete('/:id', CallLogController.deleteCallLog);

export default router;
