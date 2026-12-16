import { Router } from 'express';
import {
  calculatePricing,
  compareOptions,
  getPricingConfig,
  updatePricingConfig,
} from '../controllers/pricingController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/calculate', authenticate, calculatePricing);
router.post('/compare', authenticate, compareOptions);
router.get('/config', authenticate, getPricingConfig);
router.patch('/config', authenticate, authorize('manufacturer', 'admin'), updatePricingConfig);

export default router;

