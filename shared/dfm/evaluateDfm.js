import {
  DEFAULT_DFM_THRESHOLDS,
  DFM_SEVERITY,
  DFM_STATUS,
  PROCESS_IDS,
} from '../constants/dfmRules.js';
import { CAD_FORMAT_CATEGORIES } from '../constants/cadFormats.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function mergeThresholds(processId, customThresholds = {}, material = null) {
  const base = { ...(DEFAULT_DFM_THRESHOLDS[processId] || DEFAULT_DFM_THRESHOLDS[PROCESS_IDS.CNC_MILLING]) };
  const override = customThresholds?.[processId] || {};
  const merged = { ...base, ...override };

  if (material?.minFeatureRecommendations) {
    if (typeof material.minFeatureRecommendations.minWallThicknessMm === 'number') {
      merged.minWallThicknessMm = Math.max(
        merged.minWallThicknessMm || 0,
        material.minFeatureRecommendations.minWallThicknessMm
      );
    }
    if (typeof material.minFeatureRecommendations.minHoleDiameterMm === 'number') {
      merged.minHoleDiameterMm = Math.max(
        merged.minHoleDiameterMm || 0,
        material.minFeatureRecommendations.minHoleDiameterMm
      );
    }
  }
  return merged;
}

function buildCheck({
  id,
  name,
  status,
  severity,
  measuredValue,
  recommendedValue,
  unit = '',
  explanation,
  suggestion,
  isApproximate = false,
}) {
  return {
    id,
    name,
    status,
    severity,
    measuredValue,
    recommendedValue,
    unit,
    explanation,
    suggestion,
    isApproximate,
  };
}

/**
 * Deterministic rule-based DFM evaluation engine.
 * Never returns random values or assumes passing for unmeasured checks.
 */
export function evaluateDfm({
  geometry,
  processId = PROCESS_IDS.CNC_MILLING,
  material = null,
  customThresholds = {},
}) {
  if (!geometry || !geometry.dimensionsMm) {
    return {
      processId,
      score: 0,
      overallStatus: DFM_STATUS.UNKNOWN,
      checks: [
        buildCheck({
          id: 'geometry_presence',
          name: 'Geometry Availability',
          status: DFM_STATUS.UNKNOWN,
          severity: DFM_SEVERITY.CRITICAL,
          measuredValue: 'Missing',
          recommendedValue: 'Valid 3D/2D geometry',
          explanation: 'No normalized geometry metrics were provided for evaluation.',
          suggestion: 'Upload and parse a valid CAD file before running DFM analysis.',
        }),
      ],
      recommendations: ['Upload a valid CAD model to perform manufacturability analysis.'],
      evaluatedAt: new Date().toISOString(),
    };
  }

  const thresholds = mergeThresholds(processId, customThresholds, material);
  const dims = geometry.dimensionsMm; // { x, y, z }
  const sortedDims = [dims.x, dims.y, dims.z].sort((a, b) => a - b); // [min, mid, max]
  const dfmMetrics = geometry.dfmMetrics || {};
  const is2D = geometry.formatCategory === CAD_FORMAT_CATEGORIES.DRAWING_2D;
  const hasBrep = Boolean(geometry.hasBrep);
  const checks = [];

  // 1. Machine Envelope & Accessibility / Setup Check
  const envelope = thresholds.maxEnvelopeMm || [1000, 600, 500];
  const sortedEnvelope = [...envelope].sort((a, b) => a - b);
  const fitsEnvelope =
    sortedDims[0] <= sortedEnvelope[0] &&
    sortedDims[1] <= sortedEnvelope[1] &&
    sortedDims[2] <= sortedEnvelope[2];

  if (is2D && processId !== PROCESS_IDS.SHEET_METAL) {
    checks.push(
      buildCheck({
        id: 'machining_accessibility',
        name: 'Machining Envelope & 3D Accessibility',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.MEDIUM,
        measuredValue: `${dims.x.toFixed(1)} × ${dims.y.toFixed(1)} mm (2D)`,
        recommendedValue: '3D solid/mesh required for 3D process accessibility',
        explanation: 'DXF 2D profile lacks Z-depth topology for 3D machining accessibility.',
        suggestion: 'Switch to Sheet Metal 2D cutting or upload a STEP/IGES/STL 3D model.',
      })
    );
  } else if (!fitsEnvelope) {
    checks.push(
      buildCheck({
        id: 'machining_accessibility',
        name: 'Build / Machine Envelope & Accessibility',
        status: DFM_STATUS.FAILURE,
        severity: DFM_SEVERITY.HIGH,
        measuredValue: `${dims.x.toFixed(1)} × ${dims.y.toFixed(1)} × ${dims.z.toFixed(1)} mm`,
        recommendedValue: `≤ ${envelope[0]} × ${envelope[1]} × ${envelope[2]} mm`,
        unit: 'mm',
        explanation: `Part bounding box exceeds standard ${thresholds.label} work envelope.`,
        suggestion: 'Scale down the part, split into sub-assemblies, or select a larger machine.',
      })
    );
  } else {
    const accessibilityRatio = typeof dfmMetrics.occludedFaceRatio === 'number'
      ? dfmMetrics.occludedFaceRatio
      : null;
    if (accessibilityRatio === null) {
      checks.push(
        buildCheck({
          id: 'machining_accessibility',
          name: 'Build / Machine Envelope & Accessibility',
          status: DFM_STATUS.PASS,
          severity: DFM_SEVERITY.INFO,
          measuredValue: `${dims.x.toFixed(1)} × ${dims.y.toFixed(1)} × ${dims.z.toFixed(1)} mm`,
          recommendedValue: `≤ ${envelope[0]} × ${envelope[1]} × ${envelope[2]} mm`,
          unit: 'mm',
          explanation: 'Bounding box fits within standard machine work envelope. Multi-axis reachability requires toolpath verification.',
          suggestion: 'Confirm datum orientation and fixture clamping surfaces before CAM programming.',
          isApproximate: true,
        })
      );
    } else {
      const highOcclusion = accessibilityRatio > 0.3;
      checks.push(
        buildCheck({
          id: 'machining_accessibility',
          name: 'Build / Machine Envelope & Accessibility',
          status: highOcclusion ? DFM_STATUS.WARNING : DFM_STATUS.PASS,
          severity: highOcclusion ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
          measuredValue: `${(accessibilityRatio * 100).toFixed(1)}% obscured normals`,
          recommendedValue: '≤ 30.0% obscured surfaces from primary setup axis',
          unit: '%',
          explanation: highOcclusion
            ? 'Significant surface area faces away from primary +Z/-Z tool access, indicating multi-setup or 5-axis indexing.'
            : 'Fits machine envelope with good primary-axis surface accessibility.',
          suggestion: highOcclusion
            ? 'Expect 3+2 or 5-axis setups; align deep features with primary Z axis.'
            : 'No accessibility change required.',
          isApproximate: true,
        })
      );
    }
  }

  // 2. Minimum Wall Thickness
  if (is2D) {
    checks.push(
      buildCheck({
        id: 'min_wall_thickness',
        name: 'Minimum Wall Thickness',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D profile)',
        recommendedValue: `≥ ${thresholds.minWallThicknessMm} mm`,
        unit: 'mm',
        explanation: '2D DXF drawings do not specify extruded wall thickness in 3D.',
        suggestion: 'Specify sheet thickness during Sheet Metal configuration or upload a 3D CAD file.',
      })
    );
  } else if (typeof dfmMetrics.minWallThicknessMm === 'number' && dfmMetrics.minWallThicknessMm > 0) {
    const minWall = dfmMetrics.minWallThicknessMm;
    const minAllowed = thresholds.minWallThicknessMm;
    const recWall = thresholds.recommendedWallThicknessMm || minAllowed * 1.5;
    let status = DFM_STATUS.PASS;
    let severity = DFM_SEVERITY.INFO;
    if (minWall < minAllowed) {
      status = DFM_STATUS.FAILURE;
      severity = DFM_SEVERITY.HIGH;
    } else if (minWall < recWall) {
      status = DFM_STATUS.WARNING;
      severity = DFM_SEVERITY.MEDIUM;
    }
    checks.push(
      buildCheck({
        id: 'min_wall_thickness',
        name: 'Minimum Wall Thickness',
        status,
        severity,
        measuredValue: `${minWall.toFixed(2)} mm`,
        recommendedValue: `≥ ${minAllowed.toFixed(2)} mm (rec. ${recWall.toFixed(2)} mm)`,
        unit: 'mm',
        explanation:
          status === DFM_STATUS.FAILURE
            ? `Ray-cast thickness sampling detected thin sections around ${minWall.toFixed(2)} mm, below the ${minAllowed.toFixed(2)} mm minimum for ${thresholds.label}.`
            : status === DFM_STATUS.WARNING
            ? `Thin wall (~${minWall.toFixed(2)} mm) is manufacturable but risks vibration/warping.`
            : `Sampled minimum wall thickness (${minWall.toFixed(2)} mm) meets ${thresholds.label} guidelines.`,
        suggestion:
          status === DFM_STATUS.PASS
            ? 'Wall thickness is structurally sound.'
            : `Thicken thin ribs or walls to at least ${recWall.toFixed(2)} mm.`,
        isApproximate: true,
      })
    );
  } else {
    checks.push(
      buildCheck({
        id: 'min_wall_thickness',
        name: 'Minimum Wall Thickness',
        status: DFM_STATUS.UNKNOWN,
        severity: DFM_SEVERITY.LOW,
        measuredValue: 'Unmeasured',
        recommendedValue: `≥ ${thresholds.minWallThicknessMm} mm`,
        unit: 'mm',
        explanation: 'Could not reliably sample opposing surface thickness (open/non-manifold mesh or zero thickness hits).',
        suggestion: 'Ensure the model is a closed watertight solid or inspect thin walls manually.',
        isApproximate: true,
      })
    );
  }

  // 3. Undercut Detection
  if (is2D) {
    checks.push(
      buildCheck({
        id: 'undercut_detection',
        name: 'Undercut Detection',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D)',
        recommendedValue: 'No internal undercuts',
        explanation: 'Undercut analysis applies only to 3D geometries.',
        suggestion: 'N/A for 2D cutting profiles.',
      })
    );
  } else if (processId === PROCESS_IDS.FDM_3DP || processId === PROCESS_IDS.SLA_3DP || processId === PROCESS_IDS.SLS_3DP) {
    checks.push(
      buildCheck({
        id: 'undercut_detection',
        name: 'Undercut Detection',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'Additive process',
        recommendedValue: 'Handled via overhang/support check',
        explanation: 'Additive manufacturing builds layer-by-layer; CNC-style tool undercuts do not restrict additive feasibility directly.',
        suggestion: 'Review the Overhang Detection check for support structure requirements.',
      })
    );
  } else if (typeof dfmMetrics.undercutFaceRatio === 'number') {
    const ratio = dfmMetrics.undercutFaceRatio;
    const maxAllowed = thresholds.maxUndercutRatio ?? 0.12;
    const status =
      ratio > maxAllowed * 1.8
        ? DFM_STATUS.FAILURE
        : ratio > maxAllowed * 0.5
        ? DFM_STATUS.WARNING
        : DFM_STATUS.PASS;
    checks.push(
      buildCheck({
        id: 'undercut_detection',
        name: 'Undercut Detection (3-Axis Tooling)',
        status,
        severity: status === DFM_STATUS.FAILURE ? DFM_SEVERITY.HIGH : status === DFM_STATUS.WARNING ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
        measuredValue: `${(ratio * 100).toFixed(1)}% shadowed faces`,
        recommendedValue: `≤ ${(maxAllowed * 100).toFixed(0)}% shadowed area`,
        unit: '%',
        explanation:
          status === DFM_STATUS.PASS
            ? 'Minimal Z-shadowed undercut geometry detected.'
            : 'Raycast occlusion along ±Z indicates recessed features or internal overhangs unreachable by standard vertical endmills.',
        suggestion:
          status === DFM_STATUS.PASS
            ? 'Standard 3-axis machining setups should reach most features.'
            : 'Use T-slot/lollipop cutters, add 5-axis indexing, or split geometry to eliminate undercuts.',
        isApproximate: true,
      })
    );
  } else {
    checks.push(
      buildCheck({
        id: 'undercut_detection',
        name: 'Undercut Detection',
        status: DFM_STATUS.UNKNOWN,
        severity: DFM_SEVERITY.LOW,
        measuredValue: 'Not computed',
        recommendedValue: '≤ 12% shadowed faces',
        explanation: 'Undercut raycast sampling was not available for this geometry.',
        suggestion: 'Re-run full geometry inspection in the CAD viewer.',
      })
    );
  }

  // 4. Overhang Detection (critical for 3D printing)
  if (is2D) {
    checks.push(
      buildCheck({
        id: 'overhang_detection',
        name: 'Overhang Detection (3D Printing)',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D)',
        recommendedValue: '3D mesh required',
        explanation: 'Overhang angles cannot be evaluated on 2D drawings.',
        suggestion: 'Upload a 3D model for 3D printing evaluation.',
      })
    );
  } else if (processId === PROCESS_IDS.SLS_3DP) {
    checks.push(
      buildCheck({
        id: 'overhang_detection',
        name: 'Overhang Detection (SLS Powder Bed)',
        status: DFM_STATUS.PASS,
        severity: DFM_SEVERITY.INFO,
        measuredValue: `${((dfmMetrics.overhangAreaRatio || 0) * 100).toFixed(1)}% downward faces`,
        recommendedValue: 'Self-supporting in unsintered powder',
        unit: '%',
        explanation: 'SLS powder bed supports overhangs naturally without dedicated breakaway support structures.',
        suggestion: 'Ensure closed hollow volumes have powder escape holes.',
      })
    );
  } else if (typeof dfmMetrics.overhangAreaRatio === 'number') {
    const ratio = dfmMetrics.overhangAreaRatio;
    const isAdditive = processId === PROCESS_IDS.FDM_3DP || processId === PROCESS_IDS.SLA_3DP;
    if (!isAdditive) {
      checks.push(
        buildCheck({
          id: 'overhang_detection',
          name: 'Overhang / Downward Face Check',
          status: DFM_STATUS.NOT_SUPPORTED,
          severity: DFM_SEVERITY.INFO,
          measuredValue: `${(ratio * 100).toFixed(1)}% (>45° overhang faces)`,
          recommendedValue: 'Applicable primarily to FDM/SLA 3D printing',
          explanation: 'Subtractive CNC processes flip the part rather than printing layer overhangs.',
          suggestion: 'Evaluate Undercut Detection and Machining Accessibility instead.',
        })
      );
    } else {
      const limit = thresholds.maxOverhangAreaRatio ?? 0.2;
      const status =
        ratio > limit * 1.5
          ? DFM_STATUS.FAILURE
          : ratio > limit * 0.6
          ? DFM_STATUS.WARNING
          : DFM_STATUS.PASS;
      checks.push(
        buildCheck({
          id: 'overhang_detection',
          name: 'Overhang Detection (>45° from Vertical)',
          status,
          severity: status === DFM_STATUS.FAILURE ? DFM_SEVERITY.HIGH : status === DFM_STATUS.WARNING ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
          measuredValue: `${(ratio * 100).toFixed(1)}% of surface area`,
          recommendedValue: `≤ ${(limit * 100).toFixed(0)}% unsupported overhang`,
          unit: '%',
          explanation:
            status === DFM_STATUS.PASS
              ? 'Downward overhang area (>45° from vertical) is low; minimal supports needed.'
              : `${(ratio * 100).toFixed(1)}% of surface area exceeds 45° overhang angle relative to Z-up build orientation.`,
          suggestion:
            status === DFM_STATUS.PASS
              ? 'Part orientation is well suited for additive printing.'
              : 'Re-orient the part, add 45° chamfers instead of flat ledges, or enable sacrificial supports.',
          isApproximate: true,
        })
      );
    }
  } else {
    checks.push(
      buildCheck({
        id: 'overhang_detection',
        name: 'Overhang Detection',
        status: DFM_STATUS.UNKNOWN,
        severity: DFM_SEVERITY.LOW,
        measuredValue: 'Unmeasured',
        recommendedValue: '≤ 20% >45° overhang',
        explanation: 'Surface normal overhang analysis was not available.',
        suggestion: 'Re-parse the 3D mesh to evaluate build orientation overhangs.',
      })
    );
  }

  // 5. Sharp Internal Corners
  if (is2D) {
    checks.push(
      buildCheck({
        id: 'sharp_internal_corners',
        name: 'Sharp Internal Corners',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D)',
        recommendedValue: `R ≥ ${thresholds.minInternalCornerRadiusMm || 1.0} mm`,
        explanation: 'Sharp internal corner dihedral analysis requires 3D mesh adjacency.',
        suggestion: 'Add corner fillets ≥ tool/kerf radius in your 2D CAD sketch.',
      })
    );
  } else if (typeof dfmMetrics.sharpInternalCornerRatio === 'number') {
    const ratio = dfmMetrics.sharpInternalCornerRatio;
    const count = dfmMetrics.sharpInternalCornerCount || 0;
    const maxRatio = thresholds.maxSharpInternalEdgeRatio ?? 0.15;
    const isCnc = processId === PROCESS_IDS.CNC_MILLING || processId === PROCESS_IDS.CNC_TURNING;
    let status = DFM_STATUS.PASS;
    let severity = DFM_SEVERITY.INFO;
    if (isCnc && ratio > maxRatio * 1.5) {
      status = DFM_STATUS.FAILURE;
      severity = DFM_SEVERITY.MEDIUM;
    } else if (isCnc && (ratio > maxRatio * 0.5 || count > 4)) {
      status = DFM_STATUS.WARNING;
      severity = DFM_SEVERITY.LOW;
    }
    checks.push(
      buildCheck({
        id: 'sharp_internal_corners',
        name: 'Sharp Internal Corners',
        status,
        severity,
        measuredValue: `${count} sharp concave edges (${(ratio * 100).toFixed(1)}%)`,
        recommendedValue: isCnc
          ? `Internal fillets R ≥ ${(thresholds.minInternalCornerRadiusMm || 1.0).toFixed(1)} mm`
          : 'Fillet stress concentrations where feasible',
        explanation:
          status === DFM_STATUS.PASS
            ? 'No excessive unfilleted sharp internal dihedral angles detected.'
            : 'Cylindrical CNC endmills cannot machine zero-radius internal 90° corners without EDM or dog-bone reliefs.',
        suggestion:
          status === DFM_STATUS.PASS
            ? 'Corner radii appear compatible.'
            : 'Add internal radii ≥ 1/3 pocket depth (minimum 1.0 mm) or dog-bone reliefs.',
        isApproximate: true,
      })
    );
  } else {
    checks.push(
      buildCheck({
        id: 'sharp_internal_corners',
        name: 'Sharp Internal Corners',
        status: DFM_STATUS.UNKNOWN,
        severity: DFM_SEVERITY.LOW,
        measuredValue: 'Unmeasured',
        recommendedValue: 'R ≥ 1.0 mm',
        explanation: 'Dihedral edge angle scan did not complete.',
        suggestion: 'Inspect internal pocket corners manually.',
      })
    );
  }

  // 6. Deep-Hole / Cavity Detection & 7. Hole Diameter / Depth Checks
  const holeInfo = dfmMetrics.holeMetrics || null;
  if (is2D) {
    checks.push(
      buildCheck({
        id: 'deep_hole_detection',
        name: 'Deep-Hole & Pocket Aspect Ratio',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D)',
        recommendedValue: `Depth/Width ≤ ${thresholds.maxPocketDepthToWidthRatio || 4}:1`,
        explanation: '2D DXF files contain no depth information for hole/pocket L:D ratios.',
        suggestion: 'Upload a 3D STEP/IGES/STL model to check hole/pocket depth.',
      })
    );
    checks.push(
      buildCheck({
        id: 'hole_diameter_depth',
        name: 'Hole Diameter & Depth Checks',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: 'N/A (2D)',
        recommendedValue: `Ø ≥ ${thresholds.minHoleDiameterMm || 1.5} mm`,
        explanation: '3D cylindrical hole depth requires a 3D model.',
        suggestion: 'Verify minimum hole diameter ≥ sheet thickness for laser/punching.',
      })
    );
  } else if (holeInfo && holeInfo.detectedCount > 0) {
    const maxLd = holeInfo.maxDepthToDiameterRatio;
    const minDia = holeInfo.minDiameterMm;
    const maxAllowedLd = thresholds.maxHoleDepthToDiameterRatio || 8.0;
    const minAllowedDia = thresholds.minHoleDiameterMm || 1.5;

    const deepStatus =
      maxLd > maxAllowedLd
        ? DFM_STATUS.FAILURE
        : maxLd > maxAllowedLd * 0.7
        ? DFM_STATUS.WARNING
        : DFM_STATUS.PASS;
    checks.push(
      buildCheck({
        id: 'deep_hole_detection',
        name: 'Deep-Hole / Cavity L:D Ratio',
        status: deepStatus,
        severity: deepStatus === DFM_STATUS.FAILURE ? DFM_SEVERITY.HIGH : deepStatus === DFM_STATUS.WARNING ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
        measuredValue: `${maxLd.toFixed(1)}:1 max L:D (${holeInfo.detectedCount} cylindrical loops)`,
        recommendedValue: `≤ ${maxAllowedLd.toFixed(1)}:1`,
        explanation:
          deepStatus === DFM_STATUS.PASS
            ? 'Detected cylindrical cavities/holes remain within standard drill/endmill L:D limits.'
            : `Detected deep hole/cavity with L:D ~${maxLd.toFixed(1)}:1, risking tool deflection, chip evacuation issues, or trapped resin/powder.`,
        suggestion:
          deepStatus === DFM_STATUS.PASS
            ? 'Hole depths are standard.'
            : 'Reduce blind hole depth, step-drill with larger diameter entry, or make through-holes where possible.',
        isApproximate: !hasBrep,
      })
    );

    const diaStatus =
      minDia < minAllowedDia
        ? DFM_STATUS.FAILURE
        : minDia < minAllowedDia * 1.3
        ? DFM_STATUS.WARNING
        : DFM_STATUS.PASS;
    checks.push(
      buildCheck({
        id: 'hole_diameter_depth',
        name: 'Minimum Hole Diameter Check',
        status: diaStatus,
        severity: diaStatus === DFM_STATUS.FAILURE ? DFM_SEVERITY.HIGH : diaStatus === DFM_STATUS.WARNING ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
        measuredValue: `Ø ${minDia.toFixed(2)} mm min`,
        recommendedValue: `≥ Ø ${minAllowedDia.toFixed(2)} mm`,
        unit: 'mm',
        explanation:
          diaStatus === DFM_STATUS.PASS
            ? `Smallest detected cylindrical hole (Ø ${minDia.toFixed(2)} mm) exceeds minimum micro-drill/nozzle limit.`
            : `Micro-hole Ø ${minDia.toFixed(2)} mm is near or below standard tooling/print resolution limits.`,
        suggestion:
          diaStatus === DFM_STATUS.PASS
            ? 'Hole diameters are manufacturable.'
            : `Increase small hole diameters to at least Ø ${minAllowedDia.toFixed(2)} mm.`,
        isApproximate: !hasBrep,
      })
    );
  } else {
    // Honest reporting: do NOT mark Pass if no holes were reliably identified!
    checks.push(
      buildCheck({
        id: 'deep_hole_detection',
        name: 'Deep-Hole / Cavity Detection',
        status: DFM_STATUS.UNKNOWN,
        severity: DFM_SEVERITY.INFO,
        measuredValue: hasBrep ? '0 cylindrical hole loops detected' : 'Mesh-only (no B-rep cylindrical features)',
        recommendedValue: `L:D ≤ ${thresholds.maxHoleDepthToDiameterRatio || 8}:1`,
        explanation: hasBrep
          ? 'No distinct cylindrical through/blind hole loops were automatically isolated in the mesh.'
          : 'Triangulated mesh formats (STL/OBJ/PLY) lack B-rep analytical cylinder metadata; hole L:D was not definitively verified.',
        suggestion: 'Upload STEP/IGES for B-rep feature accuracy or verify pocket/hole depths using the 3D Measurement Tool.',
        isApproximate: true,
      })
    );
    checks.push(
      buildCheck({
        id: 'hole_diameter_depth',
        name: 'Hole Diameter & Depth Checks',
        status: DFM_STATUS.NOT_SUPPORTED,
        severity: DFM_SEVERITY.INFO,
        measuredValue: hasBrep ? 'No holes isolated' : 'Requires B-rep / isolated hole loops',
        recommendedValue: `Ø ≥ ${thresholds.minHoleDiameterMm || 1.5} mm`,
        explanation: 'Insufficient cylindrical feature topology to automatically verify individual hole diameters.',
        suggestion: 'Use the point-to-point caliper tool in the CAD viewer to check critical bore diameters.',
        isApproximate: true,
      })
    );
  }

  // 8. Geometric Complexity Assessment
  const triCount = geometry.triangleCount || 0;
  const volCm3 = geometry.volumeCm3 || 0;
  const areaCm2 = geometry.surfaceAreaCm2 || 0;
  const boundingVolCm3 = Math.max((dims.x * dims.y * dims.z) / 1000, 0.001);
  const fillRatio = volCm3 > 0 ? clamp(volCm3 / boundingVolCm3, 0, 1) : 0;
  const complexityIndex =
    volCm3 > 0
      ? (areaCm2 / Math.pow(volCm3, 2 / 3)) * (1 + (1 - fillRatio))
      : triCount / 10000;

  let complexityStatus = DFM_STATUS.PASS;
  let complexitySeverity = DFM_SEVERITY.INFO;
  let complexityLabel = 'Low / Moderate';
  if (complexityIndex > 18 || triCount > 350000) {
    complexityStatus = DFM_STATUS.WARNING;
    complexitySeverity = DFM_SEVERITY.MEDIUM;
    complexityLabel = 'High Geometric Complexity';
  }
  if (complexityIndex > 35) {
    complexityLabel = 'Very High (Thin/Intricate Lattice or Ribs)';
  }

  checks.push(
    buildCheck({
      id: 'geometric_complexity',
      name: 'Geometric Complexity Assessment',
      status: complexityStatus,
      severity: complexitySeverity,
      measuredValue: `${complexityLabel} (index ${complexityIndex.toFixed(1)}, ${(fillRatio * 100).toFixed(0)}% stock fill)`,
      recommendedValue: 'Complexity index ≤ 18.0 for economical CNC',
      explanation: `Evaluated from surface-to-volume ratio (${areaCm2.toFixed(1)} cm² / ${volCm3.toFixed(2)} cm³) and bounding stock fill factor (${(fillRatio * 100).toFixed(0)}%).`,
      suggestion:
        complexityStatus === DFM_STATUS.PASS
          ? 'Compact geometry with efficient material utilization.'
          : 'High surface-to-volume ratio increases machining/print time and material waste; consider additive manufacturing or multi-part assembly.',
      isApproximate: true,
    })
  );

  // Process-specific check: Sheet Metal Feasibility or CNC Turning Symmetry
  if (processId === PROCESS_IDS.SHEET_METAL) {
    const minDim = sortedDims[0];
    const isThinUniform = is2D || (minDim >= 0.5 && minDim <= (thresholds.maxSheetThicknessMm || 12) && sortedDims[1] > minDim * 4);
    checks.push(
      buildCheck({
        id: 'sheet_metal_feasibility',
        name: 'Sheet Metal Feasibility',
        status: isThinUniform ? DFM_STATUS.PASS : DFM_STATUS.WARNING,
        severity: isThinUniform ? DFM_SEVERITY.INFO : DFM_SEVERITY.MEDIUM,
        measuredValue: is2D ? '2D Laser/Punch Profile' : `Min bounding thickness ${minDim.toFixed(2)} mm`,
        recommendedValue: `Uniform gauge 0.5 – ${thresholds.maxSheetThicknessMm || 12} mm`,
        unit: 'mm',
        explanation: isThinUniform
          ? 'Dimensions are consistent with sheet/plate fabrication.'
          : '3D bounding thickness exceeds typical sheet metal gauge or lacks flat-pattern aspect ratio.',
        suggestion: isThinUniform
          ? 'Ensure bend radii ≥ material thickness.'
          : 'Verify uniform wall gauge or switch to CNC Milling.',
        isApproximate: true,
      })
    );
  } else if (processId === PROCESS_IDS.CNC_TURNING) {
    const axisSymmetry = typeof dfmMetrics.axialSymmetryScore === 'number' ? dfmMetrics.axialSymmetryScore : null;
    if (axisSymmetry !== null) {
      const status = axisSymmetry >= 0.72 ? DFM_STATUS.PASS : axisSymmetry >= 0.45 ? DFM_STATUS.WARNING : DFM_STATUS.FAILURE;
      checks.push(
        buildCheck({
          id: 'turning_symmetry',
          name: 'Rotational Symmetry (CNC Turning)',
          status,
          severity: status === DFM_STATUS.FAILURE ? DFM_SEVERITY.HIGH : status === DFM_STATUS.WARNING ? DFM_SEVERITY.MEDIUM : DFM_SEVERITY.INFO,
          measuredValue: `${(axisSymmetry * 100).toFixed(0)}% radial alignment`,
          recommendedValue: '≥ 72% rotational symmetry around primary axis',
          unit: '%',
          explanation:
            status === DFM_STATUS.PASS
              ? 'Part cross-section exhibits strong rotational symmetry suited for lathe turning.'
              : 'Low rotational symmetry indicates live-tooling mill-turn or 3-axis CNC milling is better suited.',
          suggestion:
            status === DFM_STATUS.PASS
              ? 'Well suited for bar-fed CNC turning.'
              : 'Consider CNC Milling instead of CNC Turning.',
          isApproximate: true,
        })
      );
    }
  }

  // Compute deterministic Manufacturability Score from evaluated checks ONLY
  let evaluatedCount = 0;
  let weightedPoints = 0;
  for (const chk of checks) {
    if (chk.status === DFM_STATUS.NOT_SUPPORTED || chk.status === DFM_STATUS.UNKNOWN) {
      continue;
    }
    evaluatedCount += 1;
    if (chk.status === DFM_STATUS.PASS) weightedPoints += 100;
    else if (chk.status === DFM_STATUS.WARNING) weightedPoints += 65;
    else if (chk.status === DFM_STATUS.FAILURE) weightedPoints += 15;
  }

  const score = evaluatedCount > 0 ? Math.round(weightedPoints / evaluatedCount) : 0;
  const hasFailure = checks.some((c) => c.status === DFM_STATUS.FAILURE);
  const hasWarning = checks.some((c) => c.status === DFM_STATUS.WARNING);

  const overallStatus =
    evaluatedCount === 0
      ? DFM_STATUS.UNKNOWN
      : hasFailure
      ? DFM_STATUS.FAILURE
      : hasWarning
      ? DFM_STATUS.WARNING
      : DFM_STATUS.PASS;

  const recommendations = checks
    .filter((c) => c.status === DFM_STATUS.FAILURE || c.status === DFM_STATUS.WARNING)
    .map((c) => `${c.name}: ${c.suggestion}`);

  if (recommendations.length === 0 && evaluatedCount > 0) {
    recommendations.push(`Geometry satisfies evaluated ${thresholds.label} manufacturability rules.`);
  }

  return {
    processId,
    processLabel: thresholds.label,
    score,
    overallStatus,
    evaluatedCheckCount: evaluatedCount,
    totalCheckCount: checks.length,
    checks,
    recommendations,
    evaluatedAt: new Date().toISOString(),
  };
}

