import { Router } from 'express';
import {
  getCadById,
  listMyCadModels,
  reanalyzeCad,
  saveCadAnalysis,
  validateCad,
} from '../controllers/cadController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/validate', authenticate, validateCad);
router.post('/save-analysis', authenticate, saveCadAnalysis);
router.get('/', authenticate, listMyCadModels);
router.get('/:id', authenticate, getCadById);
router.post('/:id/reanalyze', authenticate, reanalyzeCad);

export default router;

