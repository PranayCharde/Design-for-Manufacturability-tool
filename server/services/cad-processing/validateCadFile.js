import { CAD_LIMITS, detectFormatByFilename } from '../../../shared/constants/cadFormats.js';

export function validateCadMetadata({ filename, fileSizeBytes, headerHex = '', headerText = '' }) {
  const format = detectFormatByFilename(filename);
  if (!format) {
    return {
      valid: false,
      error: 'Unsupported CAD file extension. Supported formats: STEP, STP, IGES, IGS, STL, OBJ, PLY, GLTF, GLB, DXF.',
    };
  }

  if (!fileSizeBytes || fileSizeBytes <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }

  if (fileSizeBytes > CAD_LIMITS.MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size (${Math.round(CAD_LIMITS.MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB).`,
    };
  }

  // Magic-byte / header signature verification
  const textUpper = (headerText || '').toUpperCase();
  const hexLower = (headerHex || '').toLowerCase();

  let signatureMatched = true;
  let signatureNote = 'Header signature verified.';

  if (format.id === 'step') {
    signatureMatched = textUpper.includes('ISO-10303-21') || textUpper.includes('STEP');
    if (!signatureMatched && headerText) {
      return { valid: false, error: 'Invalid STEP file signature: missing ISO-10303-21 header.' };
    }
  } else if (format.id === 'iges') {
    signatureMatched = textUpper.includes('S') || textUpper.length >= 20;
    if (!signatureMatched && headerText) {
      return { valid: false, error: 'Invalid IGES file header.' };
    }
  } else if (format.id === 'glb') {
    // GLB magic bytes: 'glTF' => 67 6c 54 46
    if (hexLower && !hexLower.startsWith('676c5446')) {
      return { valid: false, error: 'Invalid GLB binary signature (expected glTF magic header).' };
    }
  } else if (format.id === 'gltf') {
    if (headerText && !headerText.trim().startsWith('{')) {
      return { valid: false, error: 'Invalid glTF file: expected JSON object.' };
    }
  } else if (format.id === 'ply') {
    if (headerText && !textUpper.trim().startsWith('PLY')) {
      return { valid: false, error: 'Invalid PLY file: missing ply magic header.' };
    }
  } else if (format.id === 'stl') {
    if (fileSizeBytes < 84 && !textUpper.trim().startsWith('SOLID')) {
      return { valid: false, error: 'Invalid STL file: file too small for binary or ASCII STL.' };
    }
  } else if (format.id === 'dxf') {
    if (headerText && !textUpper.includes('SECTION') && !textUpper.includes('0')) {
      signatureNote = 'DXF header parsed with fallback warning.';
    }
  }

  return {
    valid: true,
    format: format.id,
    formatLabel: format.label,
    formatCategory: format.category,
    supportsBrep: format.supportsBrep,
    maxTrianglesAllowed: CAD_LIMITS.MAX_TRIANGLES,
    signatureNote,
  };
}

