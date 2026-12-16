export const CAD_FORMAT_CATEGORIES = {
  BREP: 'brep',
  MESH: 'mesh',
  DRAWING_2D: 'drawing_2d',
};

export const SUPPORTED_CAD_FORMATS = {
  step: {
    id: 'step',
    label: 'STEP',
    extensions: ['.step', '.stp'],
    category: CAD_FORMAT_CATEGORIES.BREP,
    parser: 'occt-import-js',
    supportsBrep: true,
    description: 'ISO 10303 B-Rep CAD solid/surface interchange format',
  },
  iges: {
    id: 'iges',
    label: 'IGES',
    extensions: ['.iges', '.igs'],
    category: CAD_FORMAT_CATEGORIES.BREP,
    parser: 'occt-import-js',
    supportsBrep: true,
    description: 'Initial Graphics Exchange Specification CAD format',
  },
  stl: {
    id: 'stl',
    label: 'STL',
    extensions: ['.stl'],
    category: CAD_FORMAT_CATEGORIES.MESH,
    parser: 'three-stl-loader',
    supportsBrep: false,
    description: 'Stereolithography triangulated surface mesh (ASCII/Binary)',
  },
  obj: {
    id: 'obj',
    label: 'OBJ',
    extensions: ['.obj'],
    category: CAD_FORMAT_CATEGORIES.MESH,
    parser: 'three-obj-loader',
    supportsBrep: false,
    description: 'Wavefront polygonal mesh format',
  },
  ply: {
    id: 'ply',
    label: 'PLY',
    extensions: ['.ply'],
    category: CAD_FORMAT_CATEGORIES.MESH,
    parser: 'three-ply-loader',
    supportsBrep: false,
    description: 'Polygon File Format / Stanford Triangle Format',
  },
  gltf: {
    id: 'gltf',
    label: 'glTF',
    extensions: ['.gltf'],
    category: CAD_FORMAT_CATEGORIES.MESH,
    parser: 'three-gltf-loader',
    supportsBrep: false,
    description: 'GL Transmission Format (JSON + external/embedded buffers)',
  },
  glb: {
    id: 'glb',
    label: 'GLB',
    extensions: ['.glb'],
    category: CAD_FORMAT_CATEGORIES.MESH,
    parser: 'three-gltf-loader',
    supportsBrep: false,
    description: 'Binary GL Transmission Format',
  },
  dxf: {
    id: 'dxf',
    label: 'DXF',
    extensions: ['.dxf'],
    category: CAD_FORMAT_CATEGORIES.DRAWING_2D,
    parser: 'dxf-parser',
    supportsBrep: false,
    description: 'AutoCAD Drawing Exchange Format (2D/3D vector profiles)',
  },
};

export const ALL_ALLOWED_EXTENSIONS = Object.values(SUPPORTED_CAD_FORMATS).flatMap(
  (fmt) => fmt.extensions
);

export const CAD_LIMITS = {
  MAX_FILE_SIZE_BYTES: 50 * 1024 * 1024, // 50 MB
  MAX_TRIANGLES: 1_500_000,
  WARN_TRIANGLES: 400_000,
  MAX_VERTICES: 3_000_000,
};

export const UNIT_TO_MM = {
  mm: 1,
  cm: 10,
  m: 1000,
  inch: 25.4,
};

export function detectFormatByFilename(filename = '') {
  const lower = String(filename).toLowerCase().trim();
  for (const fmt of Object.values(SUPPORTED_CAD_FORMATS)) {
    if (fmt.extensions.some((ext) => lower.endsWith(ext))) {
      return fmt;
    }
  }
  return null;
}

export function convertLengthToMm(value, unit = 'mm') {
  const factor = UNIT_TO_MM[unit] ?? 1;
  return value * factor;
}

export function convertVolumeToCm3(volumeInUnitCubed, unit = 'mm') {
  const factor = UNIT_TO_MM[unit] ?? 1;
  const volumeMm3 = volumeInUnitCubed * Math.pow(factor, 3);
  return volumeMm3 / 1000;
}

export function convertAreaToCm2(areaInUnitSquared, unit = 'mm') {
  const factor = UNIT_TO_MM[unit] ?? 1;
  const areaMm2 = areaInUnitSquared * Math.pow(factor, 2);
  return areaMm2 / 100;
}

