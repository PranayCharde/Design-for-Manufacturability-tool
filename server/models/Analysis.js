import mongoose from 'mongoose';

const dfmCheckSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pass', 'Warning', 'Failure', 'Not supported', 'Unknown'],
      required: true,
    },
    severity: { type: String, enum: ['info', 'low', 'medium', 'high', 'critical'], default: 'info' },
    measuredValue: { type: String, default: '' },
    recommendedValue: { type: String, default: '' },
    unit: { type: String, default: '' },
    explanation: { type: String, default: '' },
    suggestion: { type: String, default: '' },
    isApproximate: { type: Boolean, default: false },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    cadModelId: { type: mongoose.Schema.Types.ObjectId, ref: 'CADModel', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    processCode: { type: String, required: true, index: true },
    materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', default: null },
    score: { type: Number, required: true, min: 0, max: 100 },
    overallStatus: {
      type: String,
      enum: ['Pass', 'Warning', 'Failure', 'Not supported', 'Unknown'],
      required: true,
    },
    evaluatedCheckCount: { type: Number, default: 0 },
    totalCheckCount: { type: Number, default: 0 },
    checks: [dfmCheckSchema],
    recommendations: [{ type: String }],
    evaluatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Analysis = mongoose.model('Analysis', analysisSchema);

