import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileCheck2,
  FileCode2,
  Layers,
  ShieldCheck,
  Sliders,
  Zap,
} from 'lucide-react';
import {
  AdditivePrintIcon,
  CncMillingIcon,
  CncTurningIcon,
  MachineXLogo,
  SheetMetalIcon,
} from '../../components/common/EngineeringIcons';
import { useAuthStore } from '../../store/authStore';

function InteractiveMechanicalPart() {
  const groupRef = useRef();
  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28;
    }
  });

  const boltPositions = useMemo(() => {
    return Array.from({ length: 6 }).map((_, i) => {
      const ang = (i / 6) * Math.PI * 2;
      return [Math.cos(ang) * 1.45, 0.22, Math.sin(ang) * 1.45];
    });
  }, []);

  return (
    <group ref={groupRef} rotation={[0.32, 0.4, 0]}>
      {/* Main Precision Machined Flange Base */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.95, 1.95, 0.35, 48]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.28} />
      </mesh>
      {/* Stepped Central Collar */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[1.05, 1.15, 0.65, 48]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.22} />
      </mesh>
      {/* Upper Bearing Boss */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.35, 40]} />
        <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.32} />
      </mesh>
      {/* Inner Bore Ring */}
      <mesh position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.08, 16, 40]} />
        <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Radial Gussets / Ribs */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.38, 0]} rotation={[0, (i * Math.PI) / 3, 0]}>
          <boxGeometry args={[2.5, 0.32, 0.14]} />
          <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      {/* Bolt Head Standoffs */}
      {boltPositions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.14, 0.14, 0.14, 6]} />
          <meshStandardMaterial color="#10B981" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

const FORMATS = [
  { ext: 'STEP / STP', type: 'ISO 10303 B-Rep', engine: 'OpenCascade WASM', badge: 'Full B-Rep' },
  { ext: 'IGES / IGS', type: 'CAD Surface/Solid', engine: 'OpenCascade WASM', badge: 'Full B-Rep' },
  { ext: 'STL', type: 'Binary / ASCII Mesh', engine: 'Three.js Worker', badge: 'Mesh' },
  { ext: 'OBJ', type: 'Wavefront Mesh', engine: 'Three.js Worker', badge: 'Mesh' },
  { ext: 'PLY', type: 'Polygon Format', engine: 'Three.js Worker', badge: 'Mesh' },
  { ext: 'GLTF / GLB', type: 'Scene Mesh', engine: 'Three.js Worker', badge: 'Mesh' },
  { ext: 'DXF', type: '2D Vector Profile', engine: 'DXF Entity Parser', badge: 'Sheet / 2D' },
];

const PROCESSES = [
  {
    name: 'CNC Milling',
    icon: CncMillingIcon,
    tol: '±0.025 mm',
    desc: '3-Axis & 5-Axis pocket milling, contouring, and precision housings in metals and engineering plastics.',
  },
  {
    name: 'CNC Turning',
    icon: CncTurningIcon,
    tol: '±0.020 mm',
    desc: 'High-concentricity shafts, collars, threaded bushings, and live-tooled rotational components.',
  },
  {
    name: 'Sheet Metal',
    icon: SheetMetalIcon,
    tol: '±0.10 mm',
    desc: 'Fiber laser cutting and CNC press-brake bending from DXF flat patterns and thin-gauge solids.',
  },
  {
    name: 'FDM / SLA / SLS 3D Printing',
    icon: AdditivePrintIcon,
    tol: '±0.10 – 0.25 mm',
    desc: 'Rapid functional prototypes and complex overhang-checked geometries in PLA, ABS, Resin, and Nylon PA12.',
  },
];

const FAQS = [
  {
    q: 'Are my proprietary CAD files uploaded to external servers for 3D viewing?',
    a: 'No. CAD parsing, OpenCascade.js WASM B-Rep tessellation, and mesh geometry extraction run inside a local browser Web Worker. Only normalized geometry metadata and DFM reports are persisted when you save or request a quotation.',
  },
  {
    q: 'How does the DFM engine treat triangulated STL/OBJ files compared to STEP/IGES?',
    a: 'We never pretend a triangulated STL contains native B-Rep features. Mesh files undergo real raycast wall-thickness sampling, overhang normal checks, and dihedral corner scans, while checks requiring analytical B-Rep cylinder topology are transparently labeled as Not Supported or Unknown.',
  },
  {
    q: 'Are the Indian Rupee (INR) prices binding production quotes?',
    a: 'Initial catalog prices are clearly labeled as demonstration INR rates until manufacturers configure their live machine, material, labour, and setup tariffs. Every submitted quotation stores an immutable pricing snapshot and can be reviewed or finalized by a manufacturer.',
  },
  {
    q: 'How are machining cycle times calculated?',
    a: 'Cycle times use configurable heuristic material removal rate (MRR) and surface area formulas based on raw stock allowance, part volume, and material machinability. They are explicitly marked as indicative engineering estimates.',
  },
];

export function LandingPage() {
  const { user } = useAuthStore();
  const [openFaq, setOpenFaq] = useState(0);

  const portalLink =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'manufacturer'
      ? '/manufacturer/dashboard'
      : user
      ? '/app/dashboard'
      : '/register';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <MachineXLogo className="w-8 h-8" />
            <span className="text-base font-bold font-heading tracking-tight text-slate-900">
              MachineX CAD
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-600">
            <a href="#workflow" className="hover:text-blue-600">How It Works</a>
            <a href="#formats" className="hover:text-blue-600">CAD Formats</a>
            <a href="#processes" className="hover:text-blue-600">Processes</a>
            <a href="#dfm" className="hover:text-blue-600">DFM Engine</a>
            <a href="#materials" className="hover:text-blue-600">Materials</a>
            <a href="#faq" className="hover:text-blue-600">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={portalLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold transition-colors"
              >
                Open Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold transition-colors"
                >
                  Start Free Quote
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section + Interactive 3D Mechanical Component */}
      <section className="bg-[#111827] text-white border-b border-slate-800 cad-grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-tech text-blue-300">
              <Cpu className="w-3.5 h-3.5" />
              OpenCascade WASM + Deterministic DFM + INR Cost Engine
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading leading-[1.12] tracking-tight">
              Turn 3D CAD Models into Verified DFM Reports & Production Quotes
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Built for mechanical engineers, procurement teams, and precision job shops. Inspect STEP, IGES, STL, OBJ, and DXF files locally in WebAssembly, run rule-based manufacturability checks, compare materials and batch pricing in INR, and generate PDF quotations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? '/app/new-quote' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-blue-500 text-white px-5 py-3 text-sm font-semibold transition-colors"
              >
                Launch CAD Quote Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 px-5 py-3 text-sm font-semibold transition-colors"
              >
                Explore Demo Accounts
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800 max-w-lg">
              <div>
                <div className="text-lg font-bold font-tech text-white">8 Formats</div>
                <div className="text-[11px] text-slate-400">STEP, IGES, STL, DXF+</div>
              </div>
              <div>
                <div className="text-lg font-bold font-tech text-emerald-400">0 Fake Checks</div>
                <div className="text-[11px] text-slate-400">Real raycast & normal math</div>
              </div>
              <div>
                <div className="text-lg font-bold font-tech text-blue-400">6 Processes</div>
                <div className="text-[11px] text-slate-400">CNC, Sheet, FDM/SLA/SLS</div>
              </div>
            </div>
          </motion.div>

          {/* Interactive 3D Mechanical Component */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-700/80 bg-[#0B1120] overflow-hidden shadow-2xl">
              <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-tech text-slate-400">
                <span>INTERACTIVE 3D PREVIEW — FLANGE_HUB.STEP</span>
                <span className="text-emerald-400">Drag to Orbit</span>
              </div>
              <div className="h-[340px] w-full">
                <Canvas camera={{ position: [3.8, 2.9, 4.2], fov: 38 }}>
                  <color attach="background" args={['#0B1120']} />
                  <ambientLight intensity={0.7} />
                  <directionalLight position={[5, 8, 5]} intensity={1.4} />
                  <directionalLight position={[-5, -4, -4]} intensity={0.5} />
                  <InteractiveMechanicalPart />
                  <gridHelper args={[10, 20, '#1E293B', '#1E293B']} position={[0, -0.4, 0]} />
                  <OrbitControls enableZoom={false} enablePan={false} />
                </Canvas>
              </div>
              <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-tech text-slate-300">
                <div>Bounding: 98×98×36 mm</div>
                <div>Vol: 84.2 cm³</div>
                <div className="text-right text-emerald-400">DFM: 94/100</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-tech uppercase tracking-wider text-blue-600 font-semibold">Engineering Workflow</p>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 mt-1">
            From raw CAD geometry to locked production quotation
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01',
              title: 'Browser CAD Parsing',
              desc: 'Drop STEP, IGES, STL, OBJ, PLY, GLB, or DXF. Web Workers extract bounding box, volume, area, and B-Rep counts without freezing UI.',
              icon: Box,
            },
            {
              step: '02',
              title: 'Rule-Based DFM Check',
              desc: 'Raycast wall thickness, Z-axis undercuts, >45° overhangs, sharp internal corners, and envelope limits per process.',
              icon: ShieldCheck,
            },
            {
              step: '03',
              title: 'Material & Cost Matrix',
              desc: 'Compare Aluminium, Steels, Brass, and Engineering Plastics across single-unit and batch quantities with raw stock wastage.',
              icon: Sliders,
            },
            {
              step: '04',
              title: 'PDF Quotation & RFQ',
              desc: 'Backend validates rates, stores an immutable pricing snapshot, generates downloadable PDF quotes, and routes to manufacturers.',
              icon: FileCheck2,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-tech font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded">
                    STEP {item.step}
                  </span>
                  <Icon className="w-5 h-5 text-slate-500" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-heading">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported CAD Formats */}
      <section id="formats" className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-tech uppercase tracking-wider text-blue-600 font-semibold">Format Support</p>
              <h2 className="text-2xl font-bold font-heading text-slate-900 mt-1">
                Progressive CAD & Mesh Parsing
              </h2>
            </div>
            <p className="text-xs text-slate-500 max-w-md">
              STEP and IGES retain B-Rep solid/face counts via OpenCascade.js WebAssembly; mesh formats are processed accurately as triangulated surfaces.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FORMATS.map((f) => (
              <div key={f.ext} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold font-tech text-slate-900">{f.ext}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {f.badge}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-xs font-medium text-slate-700">{f.type}</div>
                  <div className="text-[11px] font-tech text-slate-500 mt-0.5">{f.engine}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Manufacturing Processes */}
      <section id="processes" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="mb-8">
          <p className="text-xs font-tech uppercase tracking-wider text-blue-600 font-semibold">Capabilities</p>
          <h2 className="text-2xl font-bold font-heading text-slate-900 mt-1">
            Configurable Manufacturing Processes
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROCESSES.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.name} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-blue-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-heading">{p.name}</h3>
                <p className="text-[11px] font-tech text-emerald-700 font-semibold mt-0.5">
                  Std. Tolerance: {p.tol}
                </p>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* DFM Features & Material Options */}
      <section id="dfm" className="bg-[#111827] text-white py-16 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-12">
          <div>
            <p className="text-xs font-tech uppercase tracking-wider text-blue-400 font-semibold">Rule-Based DFM Engine</p>
            <h2 className="text-2xl font-bold font-heading mt-1">
              Deterministic Manufacturability Diagnostics
            </h2>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Every rule is evaluated directly against measured geometry metrics and configurable machine thresholds—never randomized or fabricated.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-6">
              {[
                'Minimum wall thickness raycasting',
                'Undercut & Z-occlusion scanning',
                '45° overhang area detection',
                'Sharp internal concave corners',
                'Machine work envelope validation',
                'Deep-hole & cavity L:D checks',
                'Geometric complexity & fill index',
                'Sheet metal & turning symmetry',
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div id="materials" className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <p className="text-xs font-tech uppercase tracking-wider text-emerald-400 font-semibold">Material Library (INR)</p>
            <h3 className="text-lg font-bold font-heading mt-1">12 Seeded Engineering Materials</h3>
            <p className="text-xs text-slate-400 mt-1">
              Editable by manufacturers and admins with density, machinability, and minimum wall guidelines.
            </p>
            <div className="grid grid-cols-2 gap-3 mt-5 text-xs">
              {[
                ['Aluminium', '6061-T6, 7075-T6'],
                ['Steels', 'Mild Steel, SS 304, SS 316'],
                ['Brass', 'C260 Cartridge, C360 Free-Cut'],
                ['Plastics', 'ABS, Nylon, POM, PLA, PETG'],
              ].map(([cat, list]) => (
                <div key={cat} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <div className="font-semibold text-white">{cat}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{list}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-tech uppercase tracking-wider text-blue-600 font-semibold">Transparent Costing</p>
            <h2 className="text-2xl font-bold font-heading text-slate-900">
              Audit-ready INR Cost Breakdown & Immutable Quote Snapshots
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Our pricing engine models raw billet stock allowance, material wastage, indicative machining hours, setup, tooling, operator labour, surface finishing, inspection, packaging, overhead, and margin. Once quoted, snapshots stay locked even if catalog rates change later.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs font-tech">
            {[
              ['Part Weight', 'Volume × Density'],
              ['Raw Stock', 'BBox + Allowance'],
              ['Batch Scale', 'Qty 1 → 500+ tiers'],
              ['PDF Export', 'PDFKit Instant Quote'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
                <div className="text-slate-500 text-[11px]">{k}</div>
                <div className="font-bold text-slate-900 mt-1">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
        <h2 className="text-2xl font-bold font-heading text-slate-900 text-center mb-8">
          Engineering & Platform FAQ
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-slate-900"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#111827] text-slate-400 border-t border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <MachineXLogo className="w-7 h-7" />
            <div>
              <div className="text-white font-semibold font-heading">MachineX CAD</div>
              <div className="text-[11px]">3D CAD Manufacturing Cost Estimation & DFM Platform</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/login" className="hover:text-white">Sign In</Link>
            <Link to="/register" className="hover:text-white">Register</Link>
            <Link to="/terms" className="hover:text-white">Terms of Service</Link>
            <Link to="/privacy" className="hover:text-white">CAD IP & Privacy</Link>
            <span className="font-tech">INR (₹) Catalog • Pure JS MERN + WASM</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

