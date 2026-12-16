import { evaluateDfm } from '../../../shared/dfm/evaluateDfm.js';
import { PricingConfiguration } from '../../models/PricingConfiguration.js';

export async function runDfmEvaluation({ geometry, processCode, material = null }) {
  const globalConfig = await PricingConfiguration.findOne({ scope: 'global' }).lean();
  const customThresholds = globalConfig?.dfmThresholds || {};

  return evaluateDfm({
    geometry,
    processId: processCode,
    material,
    customThresholds,
  });
}

