import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: ['Aluminium', 'Steel', 'Brass', 'Plastics', 'Other'],
      required: true,
      index: true,
    },
    densityGPerCm3: { type: Number, required: true, min: 0.1 },
    pricePerKgInr: { type: Number, required: true, min: 1 },
    isDemoRate: { type: Boolean, default: true },
    machinabilityIndex: { type: Number, default: 0.75, min: 0.1, max: 2.0 },
    compatibleProcesses: [{ type: String }],
    properties: {
      tensileStrengthMpa: { type: Number, default: null },
      yieldStrengthMpa: { type: Number, default: null },
      hardness: { type: String, default: '' },
      maxServiceTempC: { type: Number, default: null },
      corrosionResistance: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
    minFeatureRecommendations: {
      minWallThicknessMm: { type: Number, default: 0.8 },
      minHoleDiameterMm: { type: Number, default: 1.5 },
    },
    available: { type: Boolean, default: true, index: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Material = mongoose.model('Material', materialSchema);

