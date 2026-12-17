import express, { Router } from 'express';
import {
  downloadCadFile,
  getCadById,
  listMyCadModels,
  reanalyzeCad,
  saveCadAnalysis,
  uploadCadFile,
  validateCad,
} from '../controllers/cadController.js';
import { authenticate } from '../middleware/auth.js';
import { env } from '../config/env.js';

const router = Router();

router.post('/validate', authenticate, validateCad);
router.post('/save-analysis', authenticate, saveCadAnalysis);
router.get('/', authenticate, listMyCadModels);
router.get('/:id', authenticate, getCadById);
router.post('/:id/reanalyze', authenticate, reanalyzeCad);
router.post(
  '/:id/file',
  authenticate,
  express.raw({ type: 'application/octet-stream', limit: env.maxUploadBytes }),
  uploadCadFile
);
router.get('/:id/file', authenticate, downloadCadFile);

export default router;
