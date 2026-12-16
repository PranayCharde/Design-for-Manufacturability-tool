import { Router } from 'express';
import {
  createMaterial,
  listMaterials,
  updateMaterial,
} from '../controllers/materialController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', listMaterials);
router.post('/', authenticate, authorize('manufacturer', 'admin'), createMaterial);
router.patch('/:id', authenticate, authorize('manufacturer', 'admin'), updateMaterial);

export default router;

