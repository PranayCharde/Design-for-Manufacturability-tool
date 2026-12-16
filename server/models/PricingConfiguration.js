import mongoose from 'mongoose';

const pricingConfigurationSchema = new mongoose.Schema(
  {
    scope: { type: String, enum: ['global', 'manufacturer'], default: 'global', index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    stockAllowancePerSideMm: { type: Number, default: 3.0, min: 0 },
    sheetNestingWastageRatio: { type: Number, default: 0.22, min: 0, max: 1 },
    additiveSupportWastageRatio: { type: Number, default: 0.15, min: 0, max: 1 },
    inspectionRatePercent: { type: Number, default: 0.04, min: 0, max: 0.5 },
    packagingBaseInr: { type: Number, default: 150, min: 0 },
    packagingPerPartInr: { type: Number, default: 45, min: 0 },
    overheadPercent: { type: Number, default: 0.12, min: 0, max: 1 },
    profitMarginPercent: { type: Number, default: 0.18, min: 0, max: 1 },
    dfmThresholds: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const PricingConfiguration = mongoose.model('PricingConfiguration', pricingConfigurationSchema);

