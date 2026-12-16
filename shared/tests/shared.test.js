import { describe, expect, it } from 'vitest';
import {
  calculateManufacturingQuote,
  detectFormatByFilename,
  DFM_STATUS,
  evaluateDfm,
  PROCESS_IDS,
} from '../index.js';

describe('@machinex/shared CAD format detection', () => {
  it('detects STEP and STL formats accurately', () => {
    const step = detectFormatByFilename('bracket_v2.STEP');
    expect(step?.id).toBe('step');
    expect(step?.supportsBrep).toBe(true);

    const stl = detectFormatByFilename('housing.stl');
    expect(stl?.id).toBe('stl');
    expect(stl?.supportsBrep).toBe(false);

    expect(detectFormatByFilename('malicious.exe')).toBeNull();
  });
});

describe('@machinex/shared DFM Engine', () => {
  const sampleGeometry = {
    dimensionsMm: { x: 120, y: 80, z: 35 },
    volumeCm3: 95.4,
    surfaceAreaCm2: 340,
    triangleCount: 12400,
    hasBrep: true,
    formatCategory: 'brep',
    dfmMetrics: {
      minWallThicknessMm: 0.65, // thin for CNC (< 0.8mm)
      overhangAreaRatio: 0.28,
      undercutFaceRatio: 0.04,
      sharpInternalCornerCount: 2,
      sharpInternalCornerRatio: 0.04,
      occludedFaceRatio: 0.12,
      holeMetrics: {
        detectedCount: 2,
        minDiameterMm: 4.0,
        maxDepthToDiameterRatio: 3.5,
      },
    },
  };

  it('flags thin walls as Failure on CNC Milling and reports deterministic score', () => {
    const res = evaluateDfm({
      geometry: sampleGeometry,
      processId: PROCESS_IDS.CNC_MILLING,
    });
    const wallCheck = res.checks.find((c) => c.id === 'min_wall_thickness');
    expect(wallCheck?.status).toBe(DFM_STATUS.FAILURE);
    expect(res.overallStatus).toBe(DFM_STATUS.FAILURE);
    expect(res.score).toBeGreaterThan(0);
    expect(res.score).toBeLessThan(100);
  });

  it('never fakes Pass for unmeasured hole metrics on mesh-only STL', () => {
    const meshOnlyGeom = {
      ...sampleGeometry,
      hasBrep: false,
      formatCategory: 'mesh',
      dfmMetrics: {
        minWallThicknessMm: 2.4,
        overhangAreaRatio: 0.08,
        undercutFaceRatio: 0.02,
        sharpInternalCornerCount: 0,
        sharpInternalCornerRatio: 0,
      },
    };
    const res = evaluateDfm({
      geometry: meshOnlyGeom,
      processId: PROCESS_IDS.CNC_MILLING,
    });
    const holeCheck = res.checks.find((c) => c.id === 'hole_diameter_depth');
    const deepCheck = res.checks.find((c) => c.id === 'deep_hole_detection');
    expect(holeCheck?.status).toBe(DFM_STATUS.NOT_SUPPORTED);
    expect(deepCheck?.status).toBe(DFM_STATUS.UNKNOWN);
  });
});

describe('@machinex/shared Pricing Engine', () => {
  it('computes raw stock allowance, part weight, wastage, and batch unit cost drop', () => {
    const geometry = {
      dimensionsMm: { x: 100, y: 60, z: 25 },
      volumeCm3: 80,
      surfaceAreaCm2: 240,
    };
    const material = {
      name: 'Aluminium 6061',
      densityGPerCm3: 2.7,
      pricePerKgInr: 420,
      machinabilityIndex: 1.15,
    };
    const process = {
      name: 'CNC Milling',
      code: PROCESS_IDS.CNC_MILLING,
      machineHourlyRateInr: 1450,
      setupCostInr: 1800,
      labourCostPerHourInr: 500,
      toolingCostInr: 650,
      estimatedLeadTimeDays: 5,
    };

    const single = calculateManufacturingQuote({ geometry, material, process, quantity: 1 });
    const batch = calculateManufacturingQuote({ geometry, material, process, quantity: 50 });

    expect(single.isIndicativeMachiningTime).toBe(true);
    expect(single.weightMetrics.finishedPartWeightKg).toBeCloseTo((80 * 2.7) / 1000, 4);
    expect(single.weightMetrics.rawStockWeightKg).toBeGreaterThan(single.weightMetrics.finishedPartWeightKg);
    expect(single.breakdown.materialWastageCost).toBeGreaterThan(0);
    expect(batch.unitCost).toBeLessThan(single.unitCost);
    expect(batch.totalCost).toBeGreaterThan(single.totalCost);
  });
});

