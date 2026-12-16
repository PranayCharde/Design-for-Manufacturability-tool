import { z } from 'zod';
import { QUOTATION_STATUSES } from '../../shared/constants/dfmRules.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(['customer', 'manufacturer']).default('customer'),
  companyName: z.string().trim().min(2).max(160).optional(),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  jobTitle: z.string().trim().max(80).optional(),
  companyName: z.string().trim().min(2).max(160).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  gstin: z.string().trim().max(30).optional(),
});

export const cadValidateSchema = z.object({
  filename: z.string().trim().min(1).max(260),
  fileSizeBytes: z.number().int().positive(),
  headerHex: z.string().max(1024).optional(),
  headerText: z.string().max(2048).optional(),
});

export const saveAnalysisSchema = z.object({
  originalFilename: z.string().trim().min(1).max(260),
  format: z.string().trim().min(1).max(20),
  formatCategory: z.enum(['brep', 'mesh', 'drawing_2d']),
  fileSizeBytes: z.number().int().positive(),
  fileHashSha256: z.string().max(128).optional(),
  units: z.enum(['mm', 'cm', 'm', 'inch']).default('mm'),
  hasBrep: z.boolean().default(false),
  geometrySummary: z.object({
    dimensionsMm: z.object({
      x: z.number().nonnegative(),
      y: z.number().nonnegative(),
      z: z.number().nonnegative(),
    }),
    boundingBoxMinMm: z.array(z.number()).length(3).optional(),
    boundingBoxMaxMm: z.array(z.number()).length(3).optional(),
    volumeCm3: z.number().nonnegative(),
    surfaceAreaCm2: z.number().nonnegative(),
    triangleCount: z.number().int().nonnegative(),
    vertexCount: z.number().int().nonnegative().optional(),
    solidCount: z.number().int().nonnegative().nullable().optional(),
    faceCount: z.number().int().nonnegative().nullable().optional(),
    edgeCount: z.number().int().nonnegative().nullable().optional(),
    isClosedWatertight: z.boolean().nullable().optional(),
    isValidGeometry: z.boolean().default(true),
    dfmMetrics: z.record(z.any()).optional(),
  }),
  processCode: z.string().trim().default('cnc_milling'),
  materialId: z.string().optional().nullable(),
});

export const materialSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(60).optional(),
  category: z.enum(['Aluminium', 'Steel', 'Brass', 'Plastics', 'Other']),
  densityGPerCm3: z.number().positive().max(30),
  pricePerKgInr: z.number().positive().max(500000),
  isDemoRate: z.boolean().optional(),
  machinabilityIndex: z.number().min(0.1).max(2.0).default(0.8),
  compatibleProcesses: z.array(z.string()).optional(),
  properties: z
    .object({
      tensileStrengthMpa: z.number().nullable().optional(),
      yieldStrengthMpa: z.number().nullable().optional(),
      hardness: z.string().optional(),
      maxServiceTempC: z.number().nullable().optional(),
      corrosionResistance: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
  minFeatureRecommendations: z
    .object({
      minWallThicknessMm: z.number().positive().optional(),
      minHoleDiameterMm: z.number().positive().optional(),
    })
    .optional(),
  available: z.boolean().optional(),
});

export const pricingCalculateSchema = z.object({
  cadModelId: z.string().optional(),
  geometry: z
    .object({
      dimensionsMm: z.object({
        x: z.number().positive(),
        y: z.number().positive(),
        z: z.number().positive(),
      }),
      volumeCm3: z.number().positive(),
      surfaceAreaCm2: z.number().positive(),
    })
    .optional(),
  materialId: z.string().min(1),
  processId: z.string().min(1),
  quantity: z.number().int().min(1).max(100000).default(1),
  finishingCode: z.string().optional(),
});

export const createQuoteSchema = z.object({
  cadModelId: z.string().min(1),
  analysisId: z.string().optional().nullable(),
  materialId: z.string().min(1),
  processId: z.string().min(1),
  quantity: z.number().int().min(1).max(100000),
  finishingCode: z.string().optional(),
  customerNotes: z.string().max(2000).optional(),
  status: z.enum(['Draft', 'Submitted']).default('Submitted'),
});

export const updateQuoteStatusSchema = z.object({
  status: z.enum(QUOTATION_STATUSES),
  manufacturerNotes: z.string().max(2000).optional(),
  overrideTotalPriceInr: z.number().positive().optional(),
  estimatedLeadTimeDays: z.number().int().positive().optional(),
});

