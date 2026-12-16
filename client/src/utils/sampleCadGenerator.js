import * as THREE from 'three';

function boxToTriangles(w, h, d, cx = 0, cy = 0, cz = 0) {
  const geom = new THREE.BoxGeometry(w, h, d);
  geom.translate(cx, cy, cz);
  const nonIdx = geom.index ? geom.toNonIndexed() : geom;
  return nonIdx.attributes.position.array;
}

function cylinderToTriangles(rTop, rBot, h, segs = 28, cx = 0, cy = 0, cz = 0) {
  const geom = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  geom.rotateX(Math.PI / 2); // Align cylinder axis along Z
  geom.translate(cx, cy, cz);
  const nonIdx = geom.index ? geom.toNonIndexed() : geom;
  return nonIdx.attributes.position.array;
}

function buildBinaryStlFromArrays(arrays, filename) {
  let totalFloats = 0;
  for (const arr of arrays) totalFloats += arr.length;
  const triCount = Math.floor(totalFloats / 9);

  const buffer = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buffer);
  const header = 'MachineX CAD Generated Engineering Sample';
  for (let i = 0; i < Math.min(80, header.length); i++) {
    view.setUint8(i, header.charCodeAt(i));
  }
  view.setUint32(80, triCount, true);

  let offset = 84;
  for (const arr of arrays) {
    for (let i = 0; i < arr.length; i += 9) {
      const ax = arr[i], ay = arr[i + 1], az = arr[i + 2];
      const bx = arr[i + 3], by = arr[i + 4], bz = arr[i + 5];
      const cx = arr[i + 6], cy = arr[i + 7], cz = arr[i + 8];
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      view.setFloat32(offset, nx, true);
      view.setFloat32(offset + 4, ny, true);
      view.setFloat32(offset + 8, nz, true);

      view.setFloat32(offset + 12, ax, true);
      view.setFloat32(offset + 16, ay, true);
      view.setFloat32(offset + 20, az, true);

      view.setFloat32(offset + 24, bx, true);
      view.setFloat32(offset + 28, by, true);
      view.setFloat32(offset + 32, bz, true);

      view.setFloat32(offset + 36, cx, true);
      view.setFloat32(offset + 40, cy, true);
      view.setFloat32(offset + 44, cz, true);

      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
  }

  return new File([buffer], filename, { type: 'application/octet-stream' });
}

export function createSampleMountingBracketStl() {
  // Multi-section L-bracket assembly in mm (90 x 60 x 45 mm)
  const basePlate = boxToTriangles(90, 60, 8, 0, 0, 4);
  const verticalWall = boxToTriangles(90, 10, 38, 0, -25, 27);
  const gussetLeft = boxToTriangles(6, 28, 28, -32, -6, 22);
  const gussetRight = boxToTriangles(6, 28, 28, 32, -6, 22);
  const boss = cylinderToTriangles(12, 12, 14, 32, 0, 10, 15);
  return buildBinaryStlFromArrays(
    [basePlate, verticalWall, gussetLeft, gussetRight, boss],
    'cnc_mounting_bracket_90x60.stl'
  );
}

export function createSampleTurnedShaftStl() {
  // Stepped cylindrical shaft in mm (Ø48 x 110 mm)
  const flange = cylinderToTriangles(24, 24, 18, 36, 0, 0, 9);
  const journal = cylinderToTriangles(15, 15, 52, 36, 0, 0, 44);
  const tip = cylinderToTriangles(10, 10, 40, 36, 0, 0, 90);
  return buildBinaryStlFromArrays([flange, journal, tip], 'stepped_drive_shaft.stl');
}

export function createSampleSheetPlateDxf() {
  const dxf = `0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
0
90
4
70
1
10
0.0
20
0.0
10
180.0
20
0.0
10
180.0
20
110.0
10
0.0
20
110.0
0
CIRCLE
8
0
10
25.0
20
25.0
40
6.0
0
CIRCLE
8
0
10
155.0
20
25.0
40
6.0
0
CIRCLE
8
0
10
155.0
20
85.0
40
6.0
0
CIRCLE
8
0
10
25.0
20
85.0
40
6.0
0
ENDSEC
0
EOF`;
  return new File([dxf], 'chassis_panel_180x110.dxf', { type: 'text/plain' });
}

