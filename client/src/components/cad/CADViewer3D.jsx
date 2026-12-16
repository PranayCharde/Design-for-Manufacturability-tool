import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Box,
  Grid as GridIcon,
  Maximize2,
  Minimize2,
  RotateCcw,
  Ruler,
  Trash2,
} from 'lucide-react';

const CAMERA_VIEWS = [
  { id: 'iso', label: 'ISO', dir: [1, 1, 1] },
  { id: 'front', label: 'Front', dir: [0, 0, 1] },
  { id: 'back', label: 'Back', dir: [0, 0, -1] },
  { id: 'top', label: 'Top', dir: [0, 1, 0.001] },
  { id: 'bottom', label: 'Bottom', dir: [0, -1, 0.001] },
  { id: 'left', label: 'Left', dir: [-1, 0, 0] },
  { id: 'right', label: 'Right', dir: [1, 0, 0] },
];

function CameraController({ bounds, activeView, viewTrigger }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  useEffect(() => {
    if (!bounds || !controlsRef.current) return;
    const { center, radius } = bounds;
    const view = CAMERA_VIEWS.find((v) => v.id === activeView) || CAMERA_VIEWS[0];
    const dir = new THREE.Vector3(...view.dir).normalize();
    const dist = Math.max(radius * 2.5, 40);

    camera.position.copy(center).addScaledVector(dir, dist);
    camera.near = Math.max(0.1, dist / 500);
    camera.far = Math.max(5000, dist * 20);
    camera.updateProjectionMatrix();

    controlsRef.current.target.copy(center);
    controlsRef.current.update();
  }, [bounds, activeView, viewTrigger, camera]);

  return <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} />;
}

function CadMeshScene({
  meshBuffers,
  wireframe,
  showBoundingBox,
  measureMode,
  measurePoints,
  onPickPoint,
  onBoundsReady,
}) {
  const { geometry, lineGeometry, bounds, boxHelperLines } = useMemo(() => {
    if (!meshBuffers) return {};

    if (meshBuffers.is2D && meshBuffers.linePositions) {
      const lGeom = new THREE.BufferGeometry();
      lGeom.setAttribute('position', new THREE.BufferAttribute(meshBuffers.linePositions, 3));
      lGeom.computeBoundingBox();
      lGeom.computeBoundingSphere();
      const box = lGeom.boundingBox;
      const center = new THREE.Vector3();
      box.getCenter(center);
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      return {
        lineGeometry: lGeom,
        bounds: { box, center, radius: Math.max(sphere.radius, 10) },
      };
    }

    if (!meshBuffers.positions) return {};
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(meshBuffers.positions, 3));
    if (meshBuffers.normals && meshBuffers.normals.length === meshBuffers.positions.length) {
      geom.setAttribute('normal', new THREE.BufferAttribute(meshBuffers.normals, 3));
    } else {
      geom.computeVertexNormals();
    }
    geom.computeBoundingBox();
    geom.computeBoundingSphere();

    const box = geom.boundingBox;
    const center = new THREE.Vector3();
    box.getCenter(center);
    const sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);

    const min = box.min;
    const max = box.max;
    const corners = [
      [min.x, min.y, min.z], [max.x, min.y, min.z],
      [max.x, min.y, min.z], [max.x, max.y, min.z],
      [max.x, max.y, min.z], [min.x, max.y, min.z],
      [min.x, max.y, min.z], [min.x, min.y, min.z],

      [min.x, min.y, max.z], [max.x, min.y, max.z],
      [max.x, min.y, max.z], [max.x, max.y, max.z],
      [max.x, max.y, max.z], [min.x, max.y, max.z],
      [min.x, max.y, max.z], [min.x, min.y, max.z],

      [min.x, min.y, min.z], [min.x, min.y, max.z],
      [max.x, min.y, min.z], [max.x, min.y, max.z],
      [max.x, max.y, min.z], [max.x, max.y, max.z],
      [min.x, max.y, min.z], [min.x, max.y, max.z],
    ];

    return {
      geometry: geom,
      bounds: { box, center, radius: Math.max(sphere.radius, 10) },
      boxHelperLines: corners,
    };
  }, [meshBuffers]);

  useEffect(() => {
    if (bounds && onBoundsReady) {
      onBoundsReady(bounds);
    }
  }, [bounds, onBoundsReady]);

  const handleClick = (e) => {
    if (!measureMode) return;
    e.stopPropagation();
    onPickPoint([e.point.x, e.point.y, e.point.z]);
  };

  return (
    <>
      {geometry && (
        <mesh geometry={geometry} onClick={handleClick} castShadow receiveShadow>
          <meshStandardMaterial
            color="#94A3B8"
            metalness={0.35}
            roughness={0.42}
            wireframe={wireframe}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {lineGeometry && (
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial color="#38BDF8" />
        </lineSegments>
      )}

      {showBoundingBox && boxHelperLines && (
        <Line points={boxHelperLines} segments color="#2563EB" lineWidth={1.2} dashed dashSize={3} gapSize={2} />
      )}

      {measurePoints.map((pt, idx) => (
        <mesh key={idx} position={pt}>
          <sphereGeometry args={[Math.max(0.8, (bounds?.radius || 40) * 0.025), 16, 16]} />
          <meshBasicMaterial color="#10B981" />
        </mesh>
      ))}

      {measurePoints.length === 2 && (
        <Line points={measurePoints} color="#10B981" lineWidth={2.5} />
      )}
    </>
  );
}

export function CADViewer3D({ meshBuffers, filename }) {
  const containerRef = useRef(null);
  const [activeView, setActiveView] = useState('iso');
  const [viewTrigger, setViewTrigger] = useState(0);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showBoundingBox, setShowBoundingBox] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [bounds, setBounds] = useState(null);

  const handleSelectView = (viewId) => {
    setActiveView(viewId);
    setViewTrigger((n) => n + 1);
  };

  const handlePickPoint = (pt) => {
    setMeasurePoints((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const measuredDistance = useMemo(() => {
    if (measurePoints.length !== 2) return null;
    const [a, b] = measurePoints;
    return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }, [measurePoints]);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1120] overflow-hidden flex flex-col ${
        fullscreen ? 'h-screen w-screen' : 'h-[500px] w-full'
      }`}
    >
      {/* Top Engineering Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border-b border-slate-800 text-xs text-slate-200 z-10">
        <div className="flex items-center gap-1 flex-wrap">
          {CAMERA_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => handleSelectView(v.id)}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                activeView === v.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {v.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleSelectView('iso')}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center gap-1"
            title="Reset Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            className={`px-2.5 py-1 rounded font-medium border transition-colors ${
              wireframe
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {wireframe ? 'Wireframe' : 'Solid'}
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`px-2 py-1 rounded border inline-flex items-center gap-1 ${
              showGrid
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Toggle Grid & Axes"
          >
            <GridIcon className="w-3.5 h-3.5" />
            Grid
          </button>

          <button
            type="button"
            onClick={() => setShowBoundingBox((b) => !b)}
            className={`px-2 py-1 rounded border inline-flex items-center gap-1 ${
              showBoundingBox
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Toggle Bounding Box"
          >
            <Box className="w-3.5 h-3.5" />
            BBox
          </button>

          <button
            type="button"
            onClick={() => {
              setMeasureMode((m) => !m);
              if (measureMode) setMeasurePoints([]);
            }}
            className={`px-2.5 py-1 rounded border inline-flex items-center gap-1 ${
              measureMode
                ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
            title="Point-to-Point Distance Caliper"
          >
            <Ruler className="w-3.5 h-3.5" />
            Measure
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700"
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="relative flex-1 w-full">
        {!meshBuffers ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-sm">
            <Box className="w-10 h-10 mb-2 opacity-40" />
            <p>Upload a CAD model to inspect it in interactive 3D</p>
          </div>
        ) : (
          <Canvas shadows camera={{ fov: 42, position: [120, 100, 120] }}>
            <color attach="background" args={['#0B1120']} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[150, 220, 140]} intensity={1.35} castShadow />
            <directionalLight position={[-140, -100, -120]} intensity={0.45} />

            <CadMeshScene
              meshBuffers={meshBuffers}
              wireframe={wireframe}
              showBoundingBox={showBoundingBox}
              measureMode={measureMode}
              measurePoints={measurePoints}
              onPickPoint={handlePickPoint}
              onBoundsReady={setBounds}
            />

            {showGrid && (
              <>
                <Grid
                  position={[bounds?.center?.x || 0, (bounds?.box?.min?.y || 0) - 0.5, bounds?.center?.z || 0]}
                  args={[400, 400]}
                  cellSize={10}
                  sectionSize={50}
                  cellColor="#1E293B"
                  sectionColor="#334155"
                  fadeDistance={650}
                />
                <axesHelper args={[Math.max(30, (bounds?.radius || 40) * 0.6)]} />
              </>
            )}

            <CameraController bounds={bounds} activeView={activeView} viewTrigger={viewTrigger} />
          </Canvas>
        )}

        {/* Measurement HUD Overlay */}
        {measureMode && (
          <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-emerald-500/40 rounded-lg px-3 py-2 text-xs text-slate-200 flex items-center gap-3 backdrop-blur-sm">
            <div>
              <span className="text-emerald-400 font-semibold">Caliper Mode:</span>{' '}
              {measurePoints.length === 0 && 'Click 1st point on model'}
              {measurePoints.length === 1 && 'Click 2nd point on model'}
              {measurePoints.length === 2 && (
                <span className="font-tech font-semibold text-white">
                  Δ = {measuredDistance?.toFixed(2)} mm
                </span>
              )}
            </div>
            {measurePoints.length > 0 && (
              <button
                type="button"
                onClick={() => setMeasurePoints([])}
                className="text-slate-400 hover:text-white inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        )}

        {filename && (
          <div className="absolute bottom-3 right-3 bg-slate-900/80 border border-slate-800 rounded-md px-2.5 py-1 text-[11px] font-tech text-slate-300">
            {filename}
          </div>
        )}
      </div>
    </div>
  );
}

