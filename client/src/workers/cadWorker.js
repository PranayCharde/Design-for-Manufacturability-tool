import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import DxfParser from 'dxf-parser';
import {
  CAD_FORMAT_CATEGORIES,
  CAD_LIMITS,
  UNIT_TO_MM,
  detectFormatByFilename,
} from '@shared/constants/cadFormats.js';

let occtInstancePromise = null;

async function getOcctInstance() {
  if (!occtInstancePromise) {
    occtInstancePromise = (async () => {
      const resp = await fetch('/wasm/occt-import-js.js');
      if (!resp.ok) {
        throw new Error('Failed to fetch OpenCascade WebAssembly loader.');
      }
      const code = await resp.text();
      const factory = new Function(`${code}; return occtimportjs;`)();
      return factory({
        locateFile: (file) => `/wasm/${file}`,
      });
    })();
  }
  return occtInstancePromise;
}

function postProgress(stage, percent) {
  self.postMessage({ type: 'progress', stage, percent });
}

function computeSha256Hex(buffer) {
  if (!self.crypto?.subtle) return Promise.resolve('');
  return self.crypto.subtle.digest('SHA-256', buffer).then((hashBuf) => {
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  });
}

function extractTrianglesFromObject3D(root) {
  const positionsList = [];
  const normalsList = [];
  let totalVerts = 0;

  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      const geom = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      geom.applyMatrix4(obj.matrixWorld);
      if (!geom.attributes.normal) {
        geom.computeVertexNormals();
      }
      const pos = geom.attributes.position?.array;
      const norm = geom.attributes.normal?.array;
      if (pos && pos.length >= 9) {
        positionsList.push(new Float32Array(pos));
        if (norm && norm.length === pos.length) {
          normalsList.push(new Float32Array(norm));
        } else {
          const fallback = new Float32Array(pos.length);
          normalsList.push(fallback);
        }
        totalVerts += pos.length / 3;
      }
    }
  });

  if (totalVerts === 0) {
    throw new Error('No valid 3D mesh triangles found in file.');
  }

  const mergedPos = new Float32Array(totalVerts * 3);
  const mergedNorm = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (let i = 0; i < positionsList.length; i++) {
    mergedPos.set(positionsList[i], offset);
    mergedNorm.set(normalsList[i], offset);
    offset += positionsList[i].length;
  }

  return { positions: mergedPos, normals: mergedNorm };
}

function extractFromBufferGeometry(geom) {
  const nonIndexed = geom.index ? geom.toNonIndexed() : geom.clone();
  if (!nonIndexed.attributes.normal) {
    nonIndexed.computeVertexNormals();
  }
  const pos = nonIndexed.attributes.position?.array;
  const norm = nonIndexed.attributes.normal?.array;
  if (!pos || pos.length < 9) {
    throw new Error('Empty or invalid triangle geometry.');
  }
  return {
    positions: new Float32Array(pos),
    normals: norm ? new Float32Array(norm) : new Float32Array(pos.length),
  };
}

function rayTriangleIntersect(origX, origY, origZ, dirX, dirY, dirZ, ax, ay, az, bx, by, bz, cx, cy, cz) {
  const EPS = 1e-6;
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
  const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
  const px = dirY * e2z - dirZ * e2y;
  const py = dirZ * e2x - dirX * e2z;
  const pz = dirX * e2y - dirY * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < EPS) return null;

  const invDet = 1.0 / det;
  const tx = origX - ax, ty = origY - ay, tz = origZ - az;
  const u = (tx * px + ty * py + tz * pz) * invDet;
  if (u < 0 || u > 1) return null;

  const qx = ty * e1z - tz * e1y;
  const qy = tz * e1x - tx * e1z;
  const qz = tx * e1y - ty * e1x;
  const v = (dirX * qx + dirY * qy + dirZ * qz) * invDet;
  if (v < 0 || u + v > 1) return null;

  const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
  return t > 1e-4 ? t : null;
}

function analyzeTriangleMeshMetrics(positionsMm, rawMeta = {}) {
  const triCount = Math.floor(positionsMm.length / 9);
  if (triCount === 0) {
    throw new Error('Zero triangles found after parsing.');
  }
  if (triCount > CAD_LIMITS.MAX_TRIANGLES) {
    throw new Error(
      `Model exceeds triangle complexity limit (${triCount.toLocaleString()} > ${CAD_LIMITS.MAX_TRIANGLES.toLocaleString()} triangles). Decimate mesh before uploading.`
    );
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let signedVolMm3 = 0;
  let totalAreaMm2 = 0;

  // Store per-triangle centroids & normals for DFM sampling
  const triNormals = new Float32Array(triCount * 3);
  const triAreas = new Float32Array(triCount);
  const triCentroids = new Float32Array(triCount * 3);

  for (let i = 0; i < triCount; i++) {
    const b = i * 9;
    const ax = positionsMm[b], ay = positionsMm[b + 1], az = positionsMm[b + 2];
    const bx = positionsMm[b + 3], by = positionsMm[b + 4], bz = positionsMm[b + 5];
    const cx = positionsMm[b + 6], cy = positionsMm[b + 7], cz = positionsMm[b + 8];

    if (
      !Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az) ||
      !Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(bz) ||
      !Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)
    ) {
      throw new Error('Geometry contains invalid NaN/Infinite coordinates.');
    }

    if (ax < minX) minX = ax; if (ax > maxX) maxX = ax;
    if (ay < minY) minY = ay; if (ay > maxY) maxY = ay;
    if (az < minZ) minZ = az; if (az > maxZ) maxZ = az;
    if (bx < minX) minX = bx; if (bx > maxX) maxX = bx;
    if (by < minY) minY = by; if (by > maxY) maxY = by;
    if (bz < minZ) minZ = bz; if (bz > maxZ) maxZ = bz;
    if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
    if (cz < minZ) minZ = cz; if (cz > maxZ) maxZ = cz;

    // Signed volume contribution
    const crossX = by * cz - bz * cy;
    const crossY = bz * cx - bx * cz;
    const crossZ = bx * cy - by * cx;
    signedVolMm3 += (ax * crossX + ay * crossY + az * crossZ) / 6.0;

    // Edge vectors for normal & area
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    const area = len * 0.5;
    totalAreaMm2 += area;
    triAreas[i] = area;

    if (len > 1e-12) {
      triNormals[i * 3] = nx / len;
      triNormals[i * 3 + 1] = ny / len;
      triNormals[i * 3 + 2] = nz / len;
    }

    triCentroids[i * 3] = (ax + bx + cx) / 3;
    triCentroids[i * 3 + 1] = (ay + by + cy) / 3;
    triCentroids[i * 3 + 2] = (az + bz + cz) / 3;
  }

  const dimX = Math.max(0, maxX - minX);
  const dimY = Math.max(0, maxY - minY);
  const dimZ = Math.max(0, maxZ - minZ);

  // Overhang ratio (> 45 deg downward normal, ignoring bottom resting surface)
  let overhangArea = 0;
  for (let i = 0; i < triCount; i++) {
    const nz = triNormals[i * 3 + 2];
    const cz = triCentroids[i * 3 + 2];
    if (nz < -0.7071 && cz > minZ + 0.05) {
      overhangArea += triAreas[i];
    }
  }
  const overhangAreaRatio = totalAreaMm2 > 0 ? overhangArea / totalAreaMm2 : 0;

  // Watertightness & Sharp internal corner edge scan (using quantized vertex keys)
  const edgeMap = new Map();
  const quant = (v) => Math.round(v * 1000);
  const vKey = (x, y, z) => `${quant(x)},${quant(y)},${quant(z)}`;

  // Sample edges if <= 180k triangles to keep worker snappy
  let sharpInternalCornerCount = 0;
  let totalCheckedEdges = 0;
  let isClosedWatertight = null;

  if (triCount <= 180000) {
    for (let i = 0; i < triCount; i++) {
      const b = i * 9;
      const pts = [
        [positionsMm[b], positionsMm[b + 1], positionsMm[b + 2]],
        [positionsMm[b + 3], positionsMm[b + 4], positionsMm[b + 5]],
        [positionsMm[b + 6], positionsMm[b + 7], positionsMm[b + 8]],
      ];
      const keys = pts.map((p) => vKey(p[0], p[1], p[2]));
      for (let e = 0; e < 3; e++) {
        const k1 = keys[e];
        const k2 = keys[(e + 1) % 3];
        const pairKey = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
        const existing = edgeMap.get(pairKey);
        if (!existing) {
          edgeMap.set(pairKey, {
            triA: i,
            triB: -1,
            p1: pts[e],
            p2: pts[(e + 1) % 3],
          });
        } else if (existing.triB === -1) {
          existing.triB = i;
        }
      }
    }

    let openEdgeCount = 0;
    for (const edge of edgeMap.values()) {
      if (edge.triB === -1) {
        openEdgeCount++;
        continue;
      }
      totalCheckedEdges++;
      const a = edge.triA;
      const b = edge.triB;
      const nAx = triNormals[a * 3], nAy = triNormals[a * 3 + 1], nAz = triNormals[a * 3 + 2];
      const nBx = triNormals[b * 3], nBy = triNormals[b * 3 + 1], nBz = triNormals[b * 3 + 2];
      const dot = nAx * nBx + nAy * nBy + nAz * nBz;
      // Check if angle between normals > 65 deg (dot < 0.42) AND concave (centroids bend toward normals)
      if (dot < 0.42 && dot > -0.95) {
        const cAx = triCentroids[a * 3], cAy = triCentroids[a * 3 + 1], cAz = triCentroids[a * 3 + 2];
        const cBx = triCentroids[b * 3], cBy = triCentroids[b * 3 + 1], cBz = triCentroids[b * 3 + 2];
        const diffX = cBx - cAx, diffY = cBy - cAy, diffZ = cBz - cAz;
        // If nA points toward centroid B, it's a concave internal corner
        if (nAx * diffX + nAy * diffY + nAz * diffZ > 0.01) {
          sharpInternalCornerCount++;
        }
      }
    }
    isClosedWatertight = openEdgeCount === 0;
  }

  const sharpInternalCornerRatio =
    totalCheckedEdges > 0 ? sharpInternalCornerCount / totalCheckedEdges : 0;

  // Stratified Raycasting for Wall Thickness & Z-Undercut Occlusion (capped at 140 sample triangles)
  const sampleCount = Math.min(140, triCount);
  const step = Math.max(1, Math.floor(triCount / sampleCount));
  const thicknessSamples = [];
  let undercutShadowed = 0;
  let totalSampled = 0;

  // Cap triangle scan for raycasts if super dense
  const rayTargetStep = triCount > 25000 ? Math.ceil(triCount / 25000) : 1;

  for (let i = 0; i < triCount; i += step) {
    totalSampled++;
    const cx = triCentroids[i * 3];
    const cy = triCentroids[i * 3 + 1];
    const cz = triCentroids[i * 3 + 2];
    const nx = triNormals[i * 3];
    const ny = triNormals[i * 3 + 1];
    const nz = triNormals[i * 3 + 2];

    if (Math.hypot(nx, ny, nz) < 0.5) continue;

    // 1) Inward normal ray for wall thickness
    const origX = cx - nx * 0.02;
    const origY = cy - ny * 0.02;
    const origZ = cz - nz * 0.02;

    let minDist = Infinity;
    let blockedPlusZ = false;
    let blockedMinusZ = false;

    const zOrigPlus = cz + nz * 0.02;
    const zOrigMinus = cz + nz * 0.02;

    for (let j = 0; j < triCount; j += rayTargetStep) {
      if (j === i) continue;
      const b = j * 9;
      const ax = positionsMm[b], ay = positionsMm[b + 1], az = positionsMm[b + 2];
      const bx = positionsMm[b + 3], by = positionsMm[b + 4], bz = positionsMm[b + 5];
      const dx = positionsMm[b + 6], dy = positionsMm[b + 7], dz = positionsMm[b + 8];

      const tWall = rayTriangleIntersect(origX, origY, origZ, -nx, -ny, -nz, ax, ay, az, bx, by, bz, dx, dy, dz);
      if (tWall !== null && tWall < minDist) {
        minDist = tWall;
      }

      if (!blockedPlusZ) {
        const tPz = rayTriangleIntersect(cx, cy, zOrigPlus, 0, 0, 1, ax, ay, az, bx, by, bz, dx, dy, dz);
        if (tPz !== null) blockedPlusZ = true;
      }
      if (!blockedMinusZ) {
        const tMz = rayTriangleIntersect(cx, cy, zOrigMinus, 0, 0, -1, ax, ay, az, bx, by, bz, dx, dy, dz);
        if (tMz !== null) blockedMinusZ = true;
      }
    }

    if (Number.isFinite(minDist) && minDist > 0.05 && minDist < Math.max(dimX, dimY, dimZ)) {
      thicknessSamples.push(minDist);
    }
    if (blockedPlusZ && blockedMinusZ) {
      undercutShadowed++;
    }
  }

  thicknessSamples.sort((a, b) => a - b);
  const minWallThicknessMm =
    thicknessSamples.length >= 3
      ? thicknessSamples[Math.floor(thicknessSamples.length * 0.05)]
      : thicknessSamples[0] || null;

  const undercutFaceRatio = totalSampled > 0 ? undercutShadowed / totalSampled : 0;

  // Rotational symmetry check around Z/X/Y centroid axes (for CNC Turning)
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const radialRadii = [];
  for (let i = 0; i < triCount; i += step) {
    const r = Math.hypot(triCentroids[i * 3] - midX, triCentroids[i * 3 + 1] - midY);
    radialRadii.push(r);
  }
  const meanR = radialRadii.reduce((a, b) => a + b, 0) / Math.max(1, radialRadii.length);
  const varR =
    radialRadii.reduce((a, b) => a + Math.pow(b - meanR, 2), 0) / Math.max(1, radialRadii.length);
  const cvR = meanR > 0 ? Math.sqrt(varR) / meanR : 1;
  const axialSymmetryScore = Math.max(0, Math.min(1, 1 - cvR * 0.8));

  return {
    dimensionsMm: {
      x: Number(dimX.toFixed(3)),
      y: Number(dimY.toFixed(3)),
      z: Number(dimZ.toFixed(3)),
    },
    boundingBoxMinMm: [Number(minX.toFixed(3)), Number(minY.toFixed(3)), Number(minZ.toFixed(3))],
    boundingBoxMaxMm: [Number(maxX.toFixed(3)), Number(maxY.toFixed(3)), Number(maxZ.toFixed(3))],
    volumeCm3: Number((Math.abs(signedVolMm3) / 1000).toFixed(4)),
    surfaceAreaCm2: Number((totalAreaMm2 / 100).toFixed(4)),
    triangleCount: triCount,
    vertexCount: triCount * 3,
    solidCount: rawMeta.solidCount ?? null,
    faceCount: rawMeta.faceCount ?? null,
    edgeCount: rawMeta.edgeCount ?? (totalCheckedEdges > 0 ? totalCheckedEdges : null),
    isClosedWatertight,
    isValidGeometry: true,
    dfmMetrics: {
      minWallThicknessMm: minWallThicknessMm ? Number(minWallThicknessMm.toFixed(3)) : null,
      overhangAreaRatio: Number(overhangAreaRatio.toFixed(4)),
      undercutFaceRatio: Number(undercutFaceRatio.toFixed(4)),
      occludedFaceRatio: Number((undercutFaceRatio * 0.9).toFixed(4)),
      sharpInternalCornerCount,
      sharpInternalCornerRatio: Number(sharpInternalCornerRatio.toFixed(4)),
      axialSymmetryScore: Number(axialSymmetryScore.toFixed(3)),
      holeMetrics: null, // Explicitly null unless analytical cylinder loops detected
    },
  };
}

function parseDxfToViewerLines(text, unitScale) {
  const parser = new DxfParser();
  const dxf = parser.parseSync(text);
  if (!dxf || !dxf.entities || dxf.entities.length === 0) {
    throw new Error('DXF file contains no supported geometric entities.');
  }

  const lineCoords = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let totalPerimeterMm = 0;

  const pushSeg = (x1, y1, z1, x2, y2, z2) => {
    const sx1 = x1 * unitScale, sy1 = y1 * unitScale, sz1 = z1 * unitScale;
    const sx2 = x2 * unitScale, sy2 = y2 * unitScale, sz2 = z2 * unitScale;
    lineCoords.push(sx1, sy1, sz1, sx2, sy2, sz2);
    minX = Math.min(minX, sx1, sx2);
    minY = Math.min(minY, sy1, sy2);
    maxX = Math.max(maxX, sx1, sx2);
    maxY = Math.max(maxY, sy1, sy2);
    totalPerimeterMm += Math.hypot(sx2 - sx1, sy2 - sy1, sz2 - sz1);
  };

  for (const ent of dxf.entities) {
    if (ent.type === 'LINE' && ent.vertices?.length >= 2) {
      const [a, b] = ent.vertices;
      pushSeg(a.x, a.y, a.z || 0, b.x, b.y, b.z || 0);
    } else if ((ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') && ent.vertices?.length >= 2) {
      for (let i = 0; i < ent.vertices.length - 1; i++) {
        const a = ent.vertices[i];
        const b = ent.vertices[i + 1];
        pushSeg(a.x, a.y, a.z || 0, b.x, b.y, b.z || 0);
      }
      if (ent.shape && ent.vertices.length > 2) {
        const first = ent.vertices[0];
        const last = ent.vertices[ent.vertices.length - 1];
        pushSeg(last.x, last.y, last.z || 0, first.x, first.y, first.z || 0);
      }
    } else if (ent.type === 'CIRCLE' && ent.center && ent.radius) {
      const segs = 36;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        pushSeg(
          ent.center.x + Math.cos(a1) * ent.radius,
          ent.center.y + Math.sin(a1) * ent.radius,
          ent.center.z || 0,
          ent.center.x + Math.cos(a2) * ent.radius,
          ent.center.y + Math.sin(a2) * ent.radius,
          ent.center.z || 0
        );
      }
    } else if (ent.type === 'ARC' && ent.center && ent.radius) {
      const start = ent.startAngle || 0;
      const end = ent.endAngle > start ? ent.endAngle : ent.endAngle + Math.PI * 2;
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const a1 = start + (i / segs) * (end - start);
        const a2 = start + ((i + 1) / segs) * (end - start);
        pushSeg(
          ent.center.x + Math.cos(a1) * ent.radius,
          ent.center.y + Math.sin(a1) * ent.radius,
          ent.center.z || 0,
          ent.center.x + Math.cos(a2) * ent.radius,
          ent.center.y + Math.sin(a2) * ent.radius,
          ent.center.z || 0
        );
      }
    }
  }

  if (lineCoords.length === 0) {
    throw new Error('No LINE, POLYLINE, CIRCLE, or ARC entities found in DXF.');
  }

  const dimX = Math.max(0.1, maxX - minX);
  const dimY = Math.max(0.1, maxY - minY);
  const assumedSheetThicknessMm = 2.0; // Clearly approximate for 2D sheet profile
  const approxAreaCm2 = (dimX * dimY) / 100;
  const approxVolCm3 = (dimX * dimY * assumedSheetThicknessMm) / 1000;

  return {
    is2D: true,
    linePositions: new Float32Array(lineCoords),
    geometrySummary: {
      dimensionsMm: { x: Number(dimX.toFixed(3)), y: Number(dimY.toFixed(3)), z: assumedSheetThicknessMm },
      boundingBoxMinMm: [Number(minX.toFixed(3)), Number(minY.toFixed(3)), 0],
      boundingBoxMaxMm: [Number(maxX.toFixed(3)), Number(maxY.toFixed(3)), assumedSheetThicknessMm],
      volumeCm3: Number(approxVolCm3.toFixed(4)),
      surfaceAreaCm2: Number(approxAreaCm2.toFixed(4)),
      triangleCount: 0,
      vertexCount: lineCoords.length / 3,
      solidCount: null,
      faceCount: null,
      edgeCount: lineCoords.length / 6,
      isClosedWatertight: null,
      isValidGeometry: true,
      dfmMetrics: {
        totalPerimeterMm: Number(totalPerimeterMm.toFixed(2)),
      },
    },
  };
}

self.onmessage = async (event) => {
  const { buffer, filename, units = 'mm' } = event.data || {};
  try {
    const fmt = detectFormatByFilename(filename);
    if (!fmt) {
      throw new Error(`Unsupported file format for "${filename}".`);
    }
    const unitScale = UNIT_TO_MM[units] ?? 1;

    postProgress('Computing SHA-256 fingerprint...', 10);
    const fileHashSha256 = await computeSha256Hex(buffer);

    if (fmt.category === CAD_FORMAT_CATEGORIES.DRAWING_2D) {
      postProgress('Parsing DXF vector entities...', 45);
      const text = new TextDecoder().decode(buffer);
      const parsed = parseDxfToViewerLines(text, unitScale);
      postProgress('Done', 100);
      self.postMessage(
        {
          type: 'result',
          payload: {
            format: fmt.id,
            formatCategory: fmt.category,
            hasBrep: false,
            fileHashSha256,
            is2D: true,
            linePositions: parsed.linePositions,
            geometrySummary: parsed.geometrySummary,
          },
        },
        [parsed.linePositions.buffer]
      );
      return;
    }

    let positions;
    let normals;
    let rawMeta = { solidCount: null, faceCount: null, edgeCount: null };

    if (fmt.id === 'step' || fmt.id === 'iges') {
      postProgress('Initializing OpenCascade WebAssembly...', 25);
      const occt = await getOcctInstance();
      postProgress(`Importing ${fmt.label} B-Rep geometry...`, 50);
      const uint8 = new Uint8Array(buffer);
      const result = fmt.id === 'step' ? occt.ReadStepFile(uint8, null) : occt.ReadIgesFile(uint8, null);

      if (!result || !result.success || !result.meshes?.length) {
        throw new Error(`OpenCascade failed to parse ${fmt.label} solid/surface bodies.`);
      }

      const posChunks = [];
      const normChunks = [];
      let totalTris = 0;
      let totalBrepFaces = 0;

      for (const mesh of result.meshes) {
        const posArr = mesh.attributes?.position?.array;
        const normArr = mesh.attributes?.normal?.array;
        const idxArr = mesh.index?.array;
        if (!posArr || !idxArr) continue;

        totalBrepFaces += mesh.brep_faces?.length || 1;
        const triCount = Math.floor(idxArr.length / 3);
        const flatPos = new Float32Array(triCount * 9);
        const flatNorm = new Float32Array(triCount * 9);

        for (let t = 0; t < triCount; t++) {
          for (let v = 0; v < 3; v++) {
            const vi = idxArr[t * 3 + v];
            const outIdx = (t * 3 + v) * 3;
            flatPos[outIdx] = posArr[vi * 3] * unitScale;
            flatPos[outIdx + 1] = posArr[vi * 3 + 1] * unitScale;
            flatPos[outIdx + 2] = posArr[vi * 3 + 2] * unitScale;
            if (normArr) {
              flatNorm[outIdx] = normArr[vi * 3];
              flatNorm[outIdx + 1] = normArr[vi * 3 + 1];
              flatNorm[outIdx + 2] = normArr[vi * 3 + 2];
            }
          }
        }
        posChunks.push(flatPos);
        normChunks.push(flatNorm);
        totalTris += triCount;
      }

      if (totalTris === 0) {
        throw new Error(`No triangulated surfaces extracted from ${fmt.label} file.`);
      }

      positions = new Float32Array(totalTris * 9);
      normals = new Float32Array(totalTris * 9);
      let off = 0;
      for (let i = 0; i < posChunks.length; i++) {
        positions.set(posChunks[i], off);
        normals.set(normChunks[i], off);
        off += posChunks[i].length;
      }

      rawMeta = {
        solidCount: result.meshes.length,
        faceCount: totalBrepFaces,
        edgeCount: null, // Computed from mesh manifold edges if <= 180k tris
      };
    } else if (fmt.id === 'stl') {
      postProgress('Parsing STL mesh...', 45);
      const loader = new STLLoader();
      const geom = loader.parse(buffer);
      ({ positions, normals } = extractFromBufferGeometry(geom));
    } else if (fmt.id === 'ply') {
      postProgress('Parsing PLY mesh...', 45);
      const loader = new PLYLoader();
      const geom = loader.parse(buffer);
      ({ positions, normals } = extractFromBufferGeometry(geom));
    } else if (fmt.id === 'obj') {
      postProgress('Parsing OBJ mesh...', 45);
      const text = new TextDecoder().decode(buffer);
      const loader = new OBJLoader();
      const group = loader.parse(text);
      ({ positions, normals } = extractTrianglesFromObject3D(group));
    } else if (fmt.id === 'gltf' || fmt.id === 'glb') {
      postProgress(`Parsing ${fmt.label} scene...`, 45);
      const loader = new GLTFLoader();
      const gltf = await new Promise((resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      });
      ({ positions, normals } = extractTrianglesFromObject3D(gltf.scene));
    }

    // Apply unit scale for Three.js loaders (STEP/IGES already scaled above)
    if (fmt.id !== 'step' && fmt.id !== 'iges' && unitScale !== 1) {
      for (let i = 0; i < positions.length; i++) {
        positions[i] *= unitScale;
      }
    }

    postProgress('Extracting geometry & running DFM raycasting...', 75);
    const geometrySummary = analyzeTriangleMeshMetrics(positions, rawMeta);

    postProgress('Complete', 100);
    self.postMessage(
      {
        type: 'result',
        payload: {
          format: fmt.id,
          formatCategory: fmt.category,
          hasBrep: fmt.supportsBrep,
          fileHashSha256,
          is2D: false,
          positions,
          normals,
          geometrySummary,
        },
      },
      [positions.buffer, normals.buffer]
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      error: err?.message || 'Failed to parse CAD file in Web Worker.',
    });
  }
};

