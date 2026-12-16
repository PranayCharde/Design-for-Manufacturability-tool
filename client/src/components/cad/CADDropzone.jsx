import React, { useRef, useState } from 'react';
import { FileBox, Loader2, ShieldCheck, UploadCloud } from 'lucide-react';
import { ALL_ALLOWED_EXTENSIONS } from '@shared/constants/cadFormats.js';
import {
  createSampleMountingBracketStl,
  createSampleSheetPlateDxf,
  createSampleTurnedShaftStl,
} from '../../utils/sampleCadGenerator';

export function CADDropzone({ onFileSelected, processing, progress, units, onUnitsChange }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file && onFileSelected) {
      onFileSelected(file);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Browser-side WebAssembly / Web Worker processing — CAD geometry never leaves your browser during inspection.</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300" htmlFor="cad-units-select">
            Model Units:
          </label>
          <select
            id="cad-units-select"
            value={units}
            onChange={(e) => onUnitsChange(e.target.value)}
            disabled={processing}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-tech text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="mm">Millimeters (mm)</option>
            <option value="cm">Centimeters (cm)</option>
            <option value="m">Meters (m)</option>
            <option value="inch">Inches (in)</option>
          </select>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !processing && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !processing) inputRef.current?.click();
        }}
        className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-all cursor-pointer cad-grid-bg ${
          dragging
            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
        } ${processing ? 'pointer-events-none opacity-80' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALL_ALLOWED_EXTENSIONS.join(',')}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {processing ? (
          <div className="flex flex-col items-center py-4">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{progress.stage || 'Processing CAD...'}</p>
            <div className="w-64 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress.percent || 15}%` }}
              />
            </div>
            <p className="text-xs font-tech text-slate-500 mt-2">{progress.percent || 0}%</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-14 h-14 rounded-xl bg-slate-900 dark:bg-slate-800 text-blue-400 flex items-center justify-center mb-3 shadow-sm">
              <UploadCloud className="w-7 h-7" />
            </div>
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              Drop a 3D CAD or 2D DXF file here, or click to browse
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supported: <span className="font-tech">STEP, STP, IGES, IGS, STL, OBJ, PLY, GLTF, GLB, DXF</span> (max 50 MB)
            </p>
          </div>
        )}
      </div>

      {/* Quick sample engineering models for instant evaluation */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Load sample part:</span>
        <button
          type="button"
          disabled={processing}
          onClick={() => onFileSelected(createSampleMountingBracketStl())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <FileBox className="w-3.5 h-3.5" />
          CNC Mounting Bracket (STL)
        </button>
        <button
          type="button"
          disabled={processing}
          onClick={() => onFileSelected(createSampleTurnedShaftStl())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <FileBox className="w-3.5 h-3.5" />
          Stepped Drive Shaft (STL)
        </button>
        <button
          type="button"
          disabled={processing}
          onClick={() => onFileSelected(createSampleSheetPlateDxf())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <FileBox className="w-3.5 h-3.5" />
          Sheet Metal Chassis (DXF)
        </button>
      </div>
    </div>
  );
}

