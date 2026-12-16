import { calculateManufacturingQuote } from '../../../shared/pricing/calculatePricing.js';
import { Material } from '../../models/Material.js';
import { ManufacturingProcess } from '../../models/ManufacturingProcess.js';
import { PricingConfiguration } from '../../models/PricingConfiguration.js';

export async function calculateTrustedPricing({
  geometry,
  materialId,
  processId,
  quantity = 1,
  finishingCode = '',
}) {
  const [material, processDoc, globalConfig] = await Promise.all([
    Material.findById(materialId).lean(),
    ManufacturingProcess.findById(processId).lean(),
    PricingConfiguration.findOne({ scope: 'global' }).lean(),
  ]);

  if (!material) {
    const err = new Error('Selected material not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!processDoc) {
    const err = new Error('Selected manufacturing process not found.');
    err.statusCode = 404;
    throw err;
  }

  const finishingOption = finishingCode
    ? (processDoc.finishingOptions || []).find((f) => f.code === finishingCode) || null
    : null;

  const result = calculateManufacturingQuote({
    geometry,
    material,
    process: processDoc,
    quantity,
    finishingOption,
    pricingConfig: globalConfig || {},
  });

  return {
    material,
    process: processDoc,
    finishingOption,
    pricing: result,
  };
}

