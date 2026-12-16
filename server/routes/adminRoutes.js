import { Router } from 'express';
import {
  getActivityLogs,
  getAdminAnalytics,
  getAdminDashboard,
  listAllUsers,
  updateAdminSettings,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', listAllUsers);
router.patch('/users/:id', updateUserByAdmin);
router.get('/analytics', getAdminAnalytics);
router.get('/activity-logs', getActivityLogs);
router.patch('/settings', updateAdminSettings);

export default router;

