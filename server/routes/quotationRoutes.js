import { Router } from 'express';
import {
  addEnquiryMessage,
  createQuotation,
  downloadQuotationPdf,
  getEnquiriesForQuote,
  getQuotationById,
  listQuotations,
  updateQuotationStatus,
} from '../controllers/quotationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/', authenticate, createQuotation);
router.get('/', authenticate, listQuotations);
router.get('/:id', authenticate, getQuotationById);
router.patch('/:id/status', authenticate, updateQuotationStatus);
router.get('/:id/pdf', authenticate, downloadQuotationPdf);
router.post('/:id/enquiries', authenticate, addEnquiryMessage);
router.get('/:id/enquiries', authenticate, getEnquiriesForQuote);

export default router;

