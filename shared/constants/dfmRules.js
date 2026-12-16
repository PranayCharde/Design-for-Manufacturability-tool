export const DFM_STATUS = {
  PASS: 'Pass',
  WARNING: 'Warning',
  FAILURE: 'Failure',
  NOT_SUPPORTED: 'Not supported',
  UNKNOWN: 'Unknown',
};

export const DFM_SEVERITY = {
  INFO: 'info',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

export const PROCESS_IDS = {
  CNC_MILLING: 'cnc_milling',
  CNC_TURNING: 'cnc_turning',
  SHEET_METAL: 'sheet_metal',
  FDM_3DP: 'fdm_3dp',
  SLA_3DP: 'sla_3dp',
  SLS_3DP: 'sls_3dp',
};

export const DEFAULT_DFM_THRESHOLDS = {
  [PROCESS_IDS.CNC_MILLING]: {
    label: 'CNC Milling (3-Axis / 5-Axis)',
    minWallThicknessMm: 0.8,
    recommendedWallThicknessMm: 1.5,
    maxPocketDepthToWidthRatio: 4.0,
    minInternalCornerRadiusMm: 1.0,
    minHoleDiameterMm: 1.5,
    maxHoleDepthToDiameterRatio: 8.0,
    maxOverhangRatio: 0.35, // downward-facing / obscured pockets requiring multi-setup
    maxUndercutRatio: 0.12,
    maxSharpInternalEdgeRatio: 0.15,
    maxEnvelopeMm: [1000, 600, 500],
  },
  [PROCESS_IDS.CNC_TURNING]: {
    label: 'CNC Turning',
    minWallThicknessMm: 1.0,
    recommendedWallThicknessMm: 1.5,
    maxPocketDepthToWidthRatio: 5.0,
    minInternalCornerRadiusMm: 0.5,
    minHoleDiameterMm: 2.0,
    maxHoleDepthToDiameterRatio: 10.0,
    maxRadialAsymmetryRatio: 0.25,
    maxUndercutRatio: 0.15,
    maxSharpInternalEdgeRatio: 0.2,
    maxEnvelopeMm: [350, 350, 600],
  },
  [PROCESS_IDS.FDM_3DP]: {
    label: 'FDM 3D Printing',
    minWallThicknessMm: 1.2,
    recommendedWallThicknessMm: 2.0,
    maxOverhangAngleDeg: 45,
    maxOverhangAreaRatio: 0.2,
    minHoleDiameterMm: 2.0,
    maxHoleDepthToDiameterRatio: 12.0,
    maxSharpInternalEdgeRatio: 0.35,
    maxEnvelopeMm: [350, 350, 350],
  },
  [PROCESS_IDS.SLA_3DP]: {
    label: 'SLA Resin 3D Printing',
    minWallThicknessMm: 0.6,
    recommendedWallThicknessMm: 1.2,
    maxOverhangAngleDeg: 45,
    maxOverhangAreaRatio: 0.25,
    minHoleDiameterMm: 1.0,
    maxHoleDepthToDiameterRatio: 12.0,
    maxSharpInternalEdgeRatio: 0.4,
    maxEnvelopeMm: [300, 300, 300],
  },
  [PROCESS_IDS.SLS_3DP]: {
    label: 'SLS Nylon 3D Printing',
    minWallThicknessMm: 0.8,
    recommendedWallThicknessMm: 1.5,
    maxOverhangAngleDeg: 90, // self-supporting powder bed
    maxOverhangAreaRatio: 1.0,
    minHoleDiameterMm: 1.5,
    maxHoleDepthToDiameterRatio: 15.0,
    maxSharpInternalEdgeRatio: 0.45,
    maxEnvelopeMm: [340, 340, 600],
  },
  [PROCESS_IDS.SHEET_METAL]: {
    label: 'Sheet Metal Fabrication',
    minWallThicknessMm: 0.5,
    maxSheetThicknessMm: 12.0,
    minHoleDiameterToThicknessRatio: 1.0,
    minBendRadiusMm: 1.0,
    maxEnvelopeMm: [2500, 1250, 25],
  },
};

export const QUOTATION_STATUSES = [
  'Draft',
  'Submitted',
  'Under review',
  'Quoted',
  'Accepted',
  'Rejected',
  'Completed',
];

