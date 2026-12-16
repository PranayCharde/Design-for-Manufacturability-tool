import mongoose from 'mongoose';

const machineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    manufacturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    processCode: { type: String, required: true, lowercase: true, index: true },
    controllerType: { type: String, default: '' },
    axesCount: { type: Number, default: 3 },
    workEnvelopeMm: { type: [Number], default: [800, 500, 500] },
    hourlyRateInr: { type: Number, required: true, min: 10 },
    toleranceMm: { type: Number, default: 0.05 },
    status: { type: String, enum: ['active', 'maintenance', 'offline'], default: 'active' },
  },
  { timestamps: true }
);

export const Machine = mongoose.model('Machine', machineSchema);

