import mongoose from 'mongoose';

const finishingOptionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    baseCostInr: { type: Number, default: 0 },
    ratePerCm2Inr: { type: Number, default: 0 },
    leadTimeAddDays: { type: Number, default: 1 },
  },
  { _id: false }
);

const manufacturingProcessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: '' },
    machineHourlyRateInr: { type: Number, required: true, min: 10 },
    setupCostInr: { type: Number, required: true, min: 0 },
    labourCostPerHourInr: { type: Number, required: true, min: 0 },
    toolingCostInr: { type: Number, required: true, min: 0 },
    minOrderQuantity: { type: Number, default: 1, min: 1 },
    estimatedLeadTimeDays: { type: Number, default: 5, min: 1 },
    isDemoRate: { type: Boolean, default: true },
    constraints: {
      maxEnvelopeMm: { type: [Number], default: [1000, 600, 500] },
      toleranceMm: { type: String, default: '±0.05 mm' },
      minWallThicknessMm: { type: Number, default: 0.8 },
    },
    finishingOptions: [finishingOptionSchema],
    active: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const ManufacturingProcess = mongoose.model('ManufacturingProcess', manufacturingProcessSchema);

