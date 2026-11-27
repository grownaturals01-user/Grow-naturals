import { Router } from 'express';
import { AiController } from '../controllers/ai.controller.js';

const router = Router();

// AI Quick Quote Estimation Endpoints
router.post('/quick-quote', AiController.generateQuickQuote);

export default router;
