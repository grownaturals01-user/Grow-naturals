import { Router } from 'express';
import { WorkspaceStateController } from '../controllers/workspaceState.controller.js';

const router = Router();

// Workspace State Endpoints
router.get('/', WorkspaceStateController.getState);
router.put('/', WorkspaceStateController.saveState);

export default router;
