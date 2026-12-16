import { Quotation } from '../models/Quotation.js';
import { CADModel } from '../models/CADModel.js';
import { Analysis } from '../models/Analysis.js';
import { Enquiry } from '../models/Enquiry.js';
import { User } from '../models/User.js';
import { calculateTrustedPricing } from '../services/pricing-engine/pricingService.js';
import { runDfmEvaluation } from '../services/dfm-engine/dfmService.js';
import { generateQuotationPdfBuffer } from '../services/quotation-engine/pdfGenerator.js';
import { logActivity } from '../middleware/activityLogger.js';
import { createQuoteSchema, updateQuoteStatusSchema } from '../validators/schemas.js';

function generateQuoteNumber() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MXQ-${y}${m}${d}-${rand}`;
}

export async function createQuotation(req, res, next) {
  try {
    const data = createQuoteSchema.parse(req.body);
    const cadModel = await CADModel.findById(data.cadModelId).lean();
    if (!cadModel) {
      return res.status(404).json({ error: 'CAD model not found.' });
    }
    if (cadModel.ownerId.toString() !== req.user._id.toString() && req.user.role === 'customer') {
      return res.status(403).json({ error: 'Access denied to this CAD model.' });
    }

    // Backend independently validates & recalculates using trusted pricing config
    const { material, process: processDoc, finishingOption, pricing } = await calculateTrustedPricing({
      geometry: cadModel.geometrySummary,
      materialId: data.materialId,
      processId: data.processId,
      quantity: data.quantity,
      finishingCode: data.finishingCode,
    });

    // Run or load DFM evaluation
    let dfmDoc = data.analysisId ? await Analysis.findById(data.analysisId).lean() : null;
    if (!dfmDoc || dfmDoc.processCode !== processDoc.code) {
      const evaluated = await runDfmEvaluation({
        geometry: {
          ...cadModel.geometrySummary,
          formatCategory: cadModel.formatCategory,
          hasBrep: cadModel.hasBrep,
        },
        processCode: processDoc.code,
        material,
      });
      dfmDoc = await Analysis.create({
        cadModelId: cadModel._id,
        ownerId: req.user._id,
        processCode: processDoc.code,
        materialId: material._id,
        score: evaluated.score,
        overallStatus: evaluated.overallStatus,
        evaluatedCheckCount: evaluated.evaluatedCheckCount,
        totalCheckCount: evaluated.totalCheckCount,
        checks: evaluated.checks,
        recommendations: evaluated.recommendations,
      });
    }

    const defaultMfg = await User.findOne({ role: 'manufacturer', isActive: true }).select('_id').lean();
    const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const quotation = await Quotation.create({
      quoteNumber: generateQuoteNumber(),
      customerId: req.user._id,
      manufacturerId: defaultMfg?._id || null,
      cadModelId: cadModel._id,
      analysisId: dfmDoc._id,
      materialId: material._id,
      processId: processDoc._id,
      quantity: pricing.quantity,
      finishingCode: finishingOption?.code || 'standard',
      finishingName: finishingOption?.name || 'As Machined / Standard',
      dfmSummary: {
        score: dfmDoc.score,
        overallStatus: dfmDoc.overallStatus,
        warningsCount: (dfmDoc.checks || []).filter((c) => c.status === 'Warning').length,
        failuresCount: (dfmDoc.checks || []).filter((c) => c.status === 'Failure').length,
      },
      pricingSnapshot: pricing,
      estimatedLeadTimeDays: pricing.timeMetrics.estimatedLeadTimeDays,
      unitPriceInr: pricing.unitCost,
      totalPriceInr: pricing.totalCost,
      validUntil,
      status: data.status,
      customerNotes: data.customerNotes || '',
    });

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'quote.create',
      resourceType: 'Quotation',
      resourceId: quotation._id,
      details: { quoteNumber: quotation.quoteNumber, totalPriceInr: quotation.totalPriceInr },
      ipAddress: req.ip,
    });

    return res.status(201).json({ quotation });
  } catch (err) {
    next(err);
  }
}

export async function listQuotations(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'customer') {
      filter.customerId = req.user._id;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const quotations = await Quotation.find(filter)
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email')
      .populate('cadModelId', 'originalFilename format geometrySummary')
      .populate('materialId', 'name category')
      .populate('processId', 'name code')
      .lean();

    return res.json({ quotations });
  } catch (err) {
    next(err);
  }
}

export async function getQuotationById(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate('customerId', 'name email phone companyId')
      .populate('cadModelId')
      .populate('analysisId')
      .populate('materialId')
      .populate('processId')
      .lean();

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found.' });
    }

    const isOwner = quotation.customerId?._id?.toString() === req.user._id.toString();
    if (req.user.role === 'customer' && !isOwner) {
      return res.status(403).json({ error: 'Access denied to this quotation.' });
    }

    return res.json({ quotation });
  } catch (err) {
    next(err);
  }
}

export async function updateQuotationStatus(req, res, next) {
  try {
    const data = updateQuoteStatusSchema.parse(req.body);
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found.' });
    }

    const isCustomer = req.user.role === 'customer';
    if (isCustomer) {
      if (quotation.customerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: 'Access denied.' });
      }
      if (!['Submitted', 'Accepted', 'Rejected'].includes(data.status)) {
        return res.status(403).json({ error: 'Customers can only submit, accept, or reject quotations.' });
      }
    }

    quotation.status = data.status;
    if (data.manufacturerNotes !== undefined && !isCustomer) {
      quotation.manufacturerNotes = data.manufacturerNotes;
    }
    if (data.estimatedLeadTimeDays !== undefined && !isCustomer) {
      quotation.estimatedLeadTimeDays = data.estimatedLeadTimeDays;
    }
    if (data.overrideTotalPriceInr !== undefined && !isCustomer) {
      quotation.totalPriceInr = data.overrideTotalPriceInr;
      quotation.unitPriceInr = Math.round((data.overrideTotalPriceInr / quotation.quantity) * 100) / 100;
    }
    if (!isCustomer && !quotation.manufacturerId) {
      quotation.manufacturerId = req.user._id;
    }

    await quotation.save();

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'quote.status_update',
      resourceType: 'Quotation',
      resourceId: quotation._id,
      details: { status: quotation.status },
      ipAddress: req.ip,
    });

    return res.json({ quotation });
  } catch (err) {
    next(err);
  }
}

export async function downloadQuotationPdf(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate({ path: 'customerId', populate: { path: 'companyId' } })
      .populate('cadModelId')
      .populate('materialId')
      .populate('processId')
      .lean();

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found.' });
    }
    const isOwner = quotation.customerId?._id?.toString() === req.user._id.toString();
    if (req.user.role === 'customer' && !isOwner) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const pdfBuffer = await generateQuotationPdfBuffer({
      quotation,
      customer: quotation.customerId,
      cadModel: quotation.cadModelId,
      material: quotation.materialId,
      processDoc: quotation.processId,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${quotation.quoteNumber}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function addEnquiryMessage(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found.' });
    }
    if (req.user.role === 'customer' && quotation.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const body = String(req.body.message || '').trim();
    if (!body) {
      return res.status(400).json({ error: 'Message body is required.' });
    }

    let enquiry = await Enquiry.findOne({ quotationId: quotation._id });
    if (!enquiry) {
      enquiry = await Enquiry.create({
        quotationId: quotation._id,
        customerId: quotation.customerId,
        manufacturerId: quotation.manufacturerId,
        subject: `Enquiry for ${quotation.quoteNumber}`,
        messages: [],
      });
    }

    enquiry.messages.push({
      senderId: req.user._id,
      senderRole: req.user.role,
      body,
    });
    enquiry.status = req.user.role === 'customer' ? 'open' : 'responded';
    await enquiry.save();

    return res.status(201).json({ enquiry });
  } catch (err) {
    next(err);
  }
}

export async function getEnquiriesForQuote(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id).lean();
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found.' });
    }
    if (req.user.role === 'customer' && quotation.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const enquiry = await Enquiry.findOne({ quotationId: quotation._id })
      .populate('messages.senderId', 'name role')
      .lean();
    return res.json({ enquiry: enquiry || null });
  } catch (err) {
    next(err);
  }
}

