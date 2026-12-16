import { CADModel } from '../models/CADModel.js';
import { Material } from '../models/Material.js';
import { ManufacturingProcess } from '../models/ManufacturingProcess.js';
import { PricingConfiguration } from '../models/PricingConfiguration.js';
import { calculateTrustedPricing } from '../services/pricing-engine/pricingService.js';
import { runDfmEvaluation } from '../services/dfm-engine/dfmService.js';
import { calculateManufacturingQuote } from '../../shared/pricing/calculatePricing.js';
import { pricingCalculateSchema } from '../validators/schemas.js';

export async function calculatePricing(req, res, next) {
  try {
    const data = pricingCalculateSchema.parse(req.body);
    let geometry = data.geometry;

    if (data.cadModelId) {
      const cadModel = await CADModel.findById(data.cadModelId).lean();
      if (!cadModel) {
        return res.status(404).json({ error: 'CAD model not found.' });
      }
      if (
        cadModel.ownerId.toString() !== req.user._id.toString() &&
        req.user.role === 'customer'
      ) {
        return res.status(403).json({ error: 'Access denied to this CAD model.' });
      }
      geometry = cadModel.geometrySummary;
    }

    if (!geometry) {
      return res.status(400).json({ error: 'Either cadModelId or geometry must be provided.' });
    }

    const result = await calculateTrustedPricing({
      geometry,
      materialId: data.materialId,
      processId: data.processId,
      quantity: data.quantity,
      finishingCode: data.finishingCode,
    });

    return res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function compareOptions(req, res, next) {
  try {
    const { cadModelId, geometry: rawGeometry, materialIds = [], processIds = [], quantities = [1] } = req.body;
    let geometry = rawGeometry;
    let formatCategory = 'mesh';
    let hasBrep = false;

    if (cadModelId) {
      const cadModel = await CADModel.findById(cadModelId).lean();
      if (!cadModel) {
        return res.status(404).json({ error: 'CAD model not found.' });
      }
      if (cadModel.ownerId.toString() !== req.user._id.toString() && req.user.role === 'customer') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      geometry = cadModel.geometrySummary;
      formatCategory = cadModel.formatCategory;
      hasBrep = cadModel.hasBrep;
    }

    if (!geometry) {
      return res.status(400).json({ error: 'Geometry or cadModelId is required.' });
    }

    const [materials, processes, globalConfig] = await Promise.all([
      materialIds.length ? Material.find({ _id: { $in: materialIds } }).lean() : Material.find({ available: true }).limit(6).lean(),
      processIds.length ? ManufacturingProcess.find({ _id: { $in: processIds } }).lean() : ManufacturingProcess.find({ active: true }).lean(),
      PricingConfiguration.findOne({ scope: 'global' }).lean(),
    ]);

    const comparisons = [];
    for (const processDoc of processes) {
      const dfm = await runDfmEvaluation({
        geometry: { ...geometry, formatCategory, hasBrep },
        processCode: processDoc.code,
      });

      for (const material of materials) {
        const compatible =
          !material.compatibleProcesses?.length ||
          material.compatibleProcesses.includes(processDoc.code);

        for (const qty of quantities.slice(0, 5)) {
          const pricing = calculateManufacturingQuote({
            geometry,
            material,
            process: processDoc,
            quantity: Number(qty) || 1,
            pricingConfig: globalConfig || {},
          });

          comparisons.push({
            materialId: material._id,
            materialName: material.name,
            materialCategory: material.category,
            processId: processDoc._id,
            processCode: processDoc.code,
            processName: processDoc.name,
            quantity: pricing.quantity,
            compatible,
            suitability: !compatible
              ? 'Not Recommended'
              : dfm.overallStatus === 'Failure'
              ? 'Requires Design Change'
              : dfm.overallStatus === 'Warning'
              ? 'Suitable with Advisories'
              : 'Optimal',
            dfmScore: dfm.score,
            dfmStatus: dfm.overallStatus,
            warningsCount: dfm.checks.filter((c) => c.status === 'Warning').length,
            failuresCount: dfm.checks.filter((c) => c.status === 'Failure').length,
            partWeightKg: pricing.weightMetrics.finishedPartWeightKg,
            indicativeHoursTotal: pricing.timeMetrics.totalMachiningHours,
            leadTimeDays: pricing.timeMetrics.estimatedLeadTimeDays,
            unitCostInr: pricing.unitCost,
            totalCostInr: pricing.totalCost,
          });
        }
      }
    }

    return res.json({ comparisons });
  } catch (err) {
    next(err);
  }
}

export async function getPricingConfig(_req, res, next) {
  try {
    let config = await PricingConfiguration.findOne({ scope: 'global' }).lean();
    if (!config) {
      config = await PricingConfiguration.create({ scope: 'global' });
    }
    return res.json({ config });
  } catch (err) {
    next(err);
  }
}

export async function updatePricingConfig(req, res, next) {
  try {
    const allowed = [
      'stockAllowancePerSideMm',
      'sheetNestingWastageRatio',
      'additiveSupportWastageRatio',
      'inspectionRatePercent',
      'packagingBaseInr',
      'packagingPerPartInr',
      'overheadPercent',
      'profitMarginPercent',
      'dfmThresholds',
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    const config = await PricingConfiguration.findOneAndUpdate(
      { scope: 'global' },
      { $set: update },
      { new: true, upsert: true }
    );
    return res.json({ config });
  } catch (err) {
    next(err);
  }
}

