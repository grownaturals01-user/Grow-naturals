import { Router } from 'express';
import { ResourceController } from '../controllers/resource.controller.js';

const router = Router();

// Resources Endpoints
router.get('/', ResourceController.getResources);
router.post('/', ResourceController.saveResource);
router.delete('/:id', ResourceController.deleteResource);

// Resource Assignments Endpoints
router.get('/assignments', ResourceController.getAssignments);
router.post('/assignments', ResourceController.saveAssignment);
router.delete('/assignments/:id', ResourceController.deleteAssignment);

export default router;
