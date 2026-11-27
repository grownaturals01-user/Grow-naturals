import { Router } from 'express';
import { MapsController } from '../controllers/maps.controller.js';

const router = Router();

// Maps Proxy Endpoints
router.post('/geocode', MapsController.geocode);

export default router;
