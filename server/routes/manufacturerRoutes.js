import { Router } from 'express';
import {
  getManufacturerCustomers,
  getManufacturerDashboard,
  getManufacturerRequests,
} from '../controllers/manufacturerController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('manufacturer', 'admin'));

router.get('/dashboard', getManufacturerDashboard);
router.get('/requests', getManufacturerRequests);
router.get('/customers', getManufacturerCustomers);

export default router;

