import mongoose from 'mongoose';
import { QUOTATION_STATUSES } from '../../shared/constants/dfmRules.js';

const quotationSchema = new mongoose.Schema(
  {
    quoteNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    manufacturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    cadModelId: { type: mongoose.Schema.Types.ObjectId, ref: 'CADModel', required: true },
    analysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'Analysis', default: null },
    materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
    processId: { type: mongoose.Schema.Types.ObjectId, ref: 'ManufacturingProcess', required: true },
    quantity: { type: Number, required: true, min: 1 },
    finishingCode: { type: String, default: 'standard' },
    finishingName: { type: String, default: 'As Machined / Standard' },
    dfmSummary: {
      score: { type: Number, default: 0 },
      overallStatus: { type: String, default: 'Unknown' },
      warningsCount: { type: Number, default: 0 },
      failuresCount: { type: Number, default: 0 },
    },
    // Immutable pricing snapshot so old quotations never change when master rates change
    pricingSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    estimatedLeadTimeDays: { type: Number, required: true, min: 1 },
    unitPriceInr: { type: Number, required: true, min: 0 },
    totalPriceInr: { type: Number, required: true, min: 0 },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: QUOTATION_STATUSES,
      default: 'Submitted',
      index: true,
    },
    customerNotes: { type: String, default: '', maxlength: 2000 },
    manufacturerNotes: { type: String, default: '', maxlength: 2000 },
  },
  { timestamps: true }
);

export const Quotation = mongoose.model('Quotation', quotationSchema);
