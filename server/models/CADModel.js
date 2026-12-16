import mongoose from 'mongoose';

const cadModelSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalFilename: { type: String, required: true, trim: true },
    format: { type: String, required: true, lowercase: true, index: true },
    formatCategory: { type: String, enum: ['brep', 'mesh', 'drawing_2d'], required: true },
    fileSizeBytes: { type: Number, required: true, min: 1 },
    fileHashSha256: { type: String, default: '' },
    storageKey: { type: String, default: '' }, // private server storage ref when saved
    units: { type: String, enum: ['mm', 'cm', 'm', 'inch'], default: 'mm' },
    hasBrep: { type: Boolean, default: false },
    geometrySummary: {
      dimensionsMm: {
        x: { type: Number, default: 0 },
        y: { type: Number, default: 0 },
        z: { type: Number, default: 0 },
      },
      boundingBoxMinMm: { type: [Number], default: [0, 0, 0] },
      boundingBoxMaxMm: { type: [Number], default: [0, 0, 0] },
      volumeCm3: { type: Number, default: 0 },
      surfaceAreaCm2: { type: Number, default: 0 },
      triangleCount: { type: Number, default: 0 },
      vertexCount: { type: Number, default: 0 },
      solidCount: { type: Number, default: null },
      faceCount: { type: Number, default: null },
      edgeCount: { type: Number, default: null },
      isClosedWatertight: { type: Boolean, default: null },
      isValidGeometry: { type: Boolean, default: true },
      dfmMetrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    validationNotes: [{ type: String }],
    status: { type: String, enum: ['validated', 'analyzed', 'archived'], default: 'analyzed' },
  },
  { timestamps: true }
);

export const CADModel = mongoose.model('CADModel', cadModelSchema);

