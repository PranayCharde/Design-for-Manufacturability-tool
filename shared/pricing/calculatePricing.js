import { PROCESS_IDS } from '../constants/dfmRules.js';

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function getQuantityDiscountFactor(quantity) {
  if (quantity >= 500) return 0.72;
  if (quantity >= 100) return 0.80;
  if (quantity >= 50) return 0.86;
  if (quantity >= 25) return 0.90;
  if (quantity >= 10) return 0.94;
  if (quantity >= 5) return 0.97;
  return 1.0;
}

/**
 * Modular, deterministic manufacturing pricing engine.
 * Currency: INR (₹) by default.
 * Note: Machining time uses configurable heuristic approximations and is explicitly flagged isIndicative: true.
 */
export function calculateManufacturingQuote({
  geometry,
  material,
  process,
  quantity = 1,
  finishingOption = null,
  pricingConfig = {},
}) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const dims = geometry?.dimensionsMm || { x: 50, y: 50, z: 20 };
  const volumeCm3 = Math.max(0.01, Number(geometry?.volumeCm3) || 0.01);
  const surfaceAreaCm2 = Math.max(0.1, Number(geometry?.surfaceAreaCm2) || 1);

  const densityGPerCm3 = Math.max(0.1, Number(material?.densityGPerCm3) || 2.7);
  const pricePerKgInr = Math.max(1, Number(material?.pricePerKgInr) || 450);
  const machinabilityFactor = clampMachinability(material?.machinabilityIndex);

  const processId = process?.code || PROCESS_IDS.CNC_MILLING;
  const isSubtractive = processId === PROCESS_IDS.CNC_MILLING || processId === PROCESS_IDS.CNC_TURNING;
  const isSheet = processId === PROCESS_IDS.SHEET_METAL;

  // Raw stock allowance & wastage
  const stockAllowanceMm = Number(pricingConfig.stockAllowancePerSideMm ?? 3.0);
  const rawVolumeCm3 = isSubtractive
    ? ((dims.x + 2 * stockAllowanceMm) *
        (dims.y + 2 * stockAllowanceMm) *
        (dims.z + 2 * stockAllowanceMm)) /
      1000
    : isSheet
    ? volumeCm3 * (1 + Number(pricingConfig.sheetNestingWastageRatio ?? 0.22))
    : volumeCm3 * (1 + Number(pricingConfig.additiveSupportWastageRatio ?? 0.15));

  const effectiveRawVolumeCm3 = Math.max(volumeCm3, rawVolumeCm3);
  const finishedPartWeightKg = (volumeCm3 * densityGPerCm3) / 1000;
  const rawStockWeightKg = (effectiveRawVolumeCm3 * densityGPerCm3) / 1000;
  const wastageWeightKg = Math.max(0, rawStockWeightKg - finishedPartWeightKg);

  // Material cost = Raw stock weight × price per kg (per part, scaled by batch efficiency)
  const bulkMaterialDiscount = qty >= 50 ? 0.92 : qty >= 10 ? 0.96 : 1.0;
  const rawMaterialCostPerPart = finishedPartWeightKg * pricePerKgInr * bulkMaterialDiscount;
  const materialWastageCostPerPart = wastageWeightKg * pricePerKgInr * bulkMaterialDiscount;

  // Heuristic machining / print hours per part (EXPLICITLY INDICATIVE)
  const removalVolumeCm3 = Math.max(0, effectiveRawVolumeCm3 - volumeCm3);
  const boundingVolCm3 = Math.max((dims.x * dims.y * dims.z) / 1000, 0.1);
  const complexityMultiplier = Math.min(3.5, Math.max(1.0, surfaceAreaCm2 / Math.pow(boundingVolCm3, 2 / 3) / 6));

  let indicativeHoursPerPart = 0.25;
  if (isSubtractive) {
    // Base MRR heuristic: ~45 cm³/hr adjusted by machinability + surface finishing pass
    const baseMrrCm3PerHr = processId === PROCESS_IDS.CNC_TURNING ? 65 : 45;
    const effectiveMrr = baseMrrCm3PerHr * machinabilityFactor;
    const roughingHours = removalVolumeCm3 / Math.max(5, effectiveMrr);
    const finishingHours = (surfaceAreaCm2 / 180) * complexityMultiplier;
    indicativeHoursPerPart = Math.max(0.2, roughingHours + finishingHours);
  } else if (isSheet) {
    const perimeterHeuristicMm = 2 * (dims.x + dims.y) + surfaceAreaCm2 * 0.4;
    indicativeHoursPerPart = Math.max(0.08, perimeterHeuristicMm / 25000 + 0.05);
  } else {
    // Additive (FDM / SLA / SLS) volumetric deposition rate heuristic (cm³/hr)
    const depRate =
      processId === PROCESS_IDS.SLS_3DP
        ? 45
        : processId === PROCESS_IDS.SLA_3DP
        ? 25
        : 18;
    indicativeHoursPerPart = Math.max(0.35, (volumeCm3 * 1.15) / depRate + 0.15);
  }

  const batchTimeEfficiency = getQuantityDiscountFactor(qty);
  const totalMachiningHours = indicativeHoursPerPart * qty * batchTimeEfficiency;

  const machineHourlyRate = Number(process?.machineHourlyRateInr ?? 1200);
  const setupCostBase = Number(process?.setupCostInr ?? 1500);
  const toolingCostBase = Number(process?.toolingCostInr ?? 500);
  const labourHourlyRate = Number(process?.labourCostPerHourInr ?? 450);

  // Batch totals
  const rawMaterialCost = round2(rawMaterialCostPerPart * qty);
  const materialWastageCost = round2(materialWastageCostPerPart * qty);
  const machiningCost = round2(totalMachiningHours * machineHourlyRate);
  const setupCost = round2(setupCostBase);
  const toolingCost = round2(toolingCostBase * (1 + Math.floor(qty / 100) * 0.25));
  const labourHours = Math.max(0.25, totalMachiningHours * 0.35 + 0.25);
  const labourCost = round2(labourHours * labourHourlyRate);

  const finishingRatePerCm2 = Number(finishingOption?.ratePerCm2Inr ?? 0);
  const finishingBaseFee = Number(finishingOption?.baseCostInr ?? 0);
  const finishingCost = finishingOption
    ? round2(finishingBaseFee + surfaceAreaCm2 * finishingRatePerCm2 * qty * batchTimeEfficiency)
    : 0;

  const inspectionRate = Number(pricingConfig.inspectionRatePercent ?? 0.04);
  const packagingPerPart = Number(pricingConfig.packagingPerPartInr ?? 45);
  const packagingBase = Number(pricingConfig.packagingBaseInr ?? 150);

  const directManufacturingCost =
    rawMaterialCost +
    materialWastageCost +
    machiningCost +
    setupCost +
    toolingCost +
    labourCost +
    finishingCost;

  const inspectionCost = round2(directManufacturingCost * inspectionRate);
  const packagingCost = round2(packagingBase + packagingPerPart * qty);

  const subtotalBeforeOverhead = directManufacturingCost + inspectionCost + packagingCost;

  const overheadPercent = Number(pricingConfig.overheadPercent ?? 0.12);
  const profitMarginPercent = Number(pricingConfig.profitMarginPercent ?? 0.18);

  const overheadCost = round2(subtotalBeforeOverhead * overheadPercent);
  const profitMarginCost = round2((subtotalBeforeOverhead + overheadCost) * profitMarginPercent);
  const totalCost = round2(subtotalBeforeOverhead + overheadCost + profitMarginCost);
  const unitCost = round2(totalCost / qty);

  const baseLeadDays = Number(process?.estimatedLeadTimeDays ?? 5);
  const estimatedLeadTimeDays = Math.max(
    2,
    Math.ceil(baseLeadDays + totalMachiningHours / 16 + (finishingOption ? 1 : 0))
  );

  return {
    currency: 'INR',
    quantity: qty,
    isIndicativeMachiningTime: true,
    weightMetrics: {
      finishedPartWeightKg: Number(finishedPartWeightKg.toFixed(4)),
      rawStockWeightKg: Number(rawStockWeightKg.toFixed(4)),
      wastageWeightKg: Number(wastageWeightKg.toFixed(4)),
      volumeCm3: Number(volumeCm3.toFixed(3)),
      rawVolumeCm3: Number(effectiveRawVolumeCm3.toFixed(3)),
    },
    timeMetrics: {
      indicativeHoursPerPart: Number(indicativeHoursPerPart.toFixed(2)),
      totalMachiningHours: Number(totalMachiningHours.toFixed(2)),
      estimatedLeadTimeDays,
    },
    breakdown: {
      rawMaterialCost,
      materialWastageCost,
      machiningCost,
      setupCost,
      toolingCost,
      labourCost,
      finishingCost,
      inspectionCost,
      packagingCost,
      overheadCost,
      profitMarginCost,
    },
    subtotal: round2(subtotalBeforeOverhead),
    totalCost,
    unitCost,
    ratesSnapshot: {
      materialName: material?.name || 'Custom Material',
      pricePerKgInr,
      densityGPerCm3,
      processName: process?.name || 'CNC Milling',
      machineHourlyRateInr: machineHourlyRate,
      setupCostInr: setupCostBase,
      toolingCostInr: toolingCostBase,
      labourCostPerHourInr: labourHourlyRate,
      overheadPercent,
      profitMarginPercent,
      stockAllowancePerSideMm: stockAllowanceMm,
      finishingName: finishingOption?.name || 'As Machined / Standard',
    },
  };
}

function clampMachinability(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0.75;
  return Math.max(0.25, Math.min(1.5, num));
}

