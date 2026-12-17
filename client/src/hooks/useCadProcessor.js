import { useCallback, useState } from 'react';
import { CAD_LIMITS, detectFormatByFilename } from '@shared/constants/cadFormats.js';
import { api } from '../services/api';
import { useCadWorkspaceStore } from '../store/cadWorkspaceStore';
import { toast } from '../store/toastStore';

export function useCadProcessor() {
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ stage: '', percent: 0 });
  const [error, setError] = useState(null);
  const setWorkspaceData = useCadWorkspaceStore((s) => s.setWorkspaceData);

  const processFile = useCallback(
    async (file, { units = 'mm', processCode = 'cnc_milling', materialId = null, persistToServer = true } = {}) => {
      setError(null);
      if (!file) return null;

      const fmt = detectFormatByFilename(file.name);
      if (!fmt) {
        const msg = 'Unsupported CAD file format. Supported: STEP, STP, IGES, IGS, STL, OBJ, PLY, GLTF, GLB, DXF.';
        setError(msg);
        toast.error('Unsupported Format', msg);
        return null;
      }

      if (file.size === 0 || file.size > CAD_LIMITS.MAX_FILE_SIZE_BYTES) {
        const msg =
          file.size === 0
            ? 'File is empty (0 bytes).'
            : `File exceeds ${Math.round(CAD_LIMITS.MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`;
        setError(msg);
        toast.error('File Size Error', msg);
        return null;
      }

      setProcessing(true);
      setProgress({ stage: 'Validating file signature...', percent: 5 });

      try {
        // Read first 512 bytes for server-side header validation (no full CAD upload)
        const headerSlice = await file.slice(0, 512).arrayBuffer();
        const headerBytes = new Uint8Array(headerSlice);
        const headerHex = Array.from(headerBytes.slice(0, 16))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const headerText = new TextDecoder('utf-8', { fatal: false }).decode(headerBytes);

        if (persistToServer) {
          await api.post('/cad/validate', {
            filename: file.name,
            fileSizeBytes: file.size,
            headerHex,
            headerText,
          });
        }

        const buffer = await file.arrayBuffer();

        const workerResult = await new Promise((resolve, reject) => {
          const worker = new Worker(new URL('../workers/cadWorker.js', import.meta.url), {
            type: 'module',
          });

          worker.onmessage = (e) => {
            const msg = e.data;
            if (msg.type === 'progress') {
              setProgress({ stage: msg.stage, percent: msg.percent });
            } else if (msg.type === 'result') {
              worker.terminate();
              resolve(msg.payload);
            } else if (msg.type === 'error') {
              worker.terminate();
              reject(new Error(msg.error || 'CAD parsing failed.'));
            }
          };

          worker.onerror = (err) => {
            worker.terminate();
            reject(new Error(err?.message || 'Web Worker crashed while parsing CAD file.'));
          };

          worker.postMessage({ buffer, filename: file.name, units }, [buffer]);
        });

        let savedCadModel = null;
        let latestAnalysis = null;

        if (persistToServer) {
          setProgress({ stage: 'Running DFM rules & saving geometry metadata...', percent: 95 });
          const saved = await api.post('/cad/save-analysis', {
            originalFilename: file.name,
            format: workerResult.format,
            formatCategory: workerResult.formatCategory,
            fileSizeBytes: file.size,
            fileHashSha256: workerResult.fileHashSha256,
            units,
            hasBrep: workerResult.hasBrep,
            geometrySummary: workerResult.geometrySummary,
            processCode,
            materialId,
          });
          savedCadModel = saved.cadModel;
          latestAnalysis = saved.analysis;
        }

        setWorkspaceData({
          rawFile: file,
          fileMeta: {
            name: file.name,
            size: file.size,
            format: workerResult.format,
            formatCategory: workerResult.formatCategory,
            hasBrep: workerResult.hasBrep,
            units,
          },
          meshBuffers: {
            is2D: workerResult.is2D,
            positions: workerResult.positions || null,
            normals: workerResult.normals || null,
            linePositions: workerResult.linePositions || null,
          },
          geometrySummary: workerResult.geometrySummary,
          savedCadModel,
          latestAnalysis,
          selectedProcessCode: processCode,
        });

        setProgress({ stage: 'Ready', percent: 100 });
        toast.success('CAD Model Loaded', `${file.name} analyzed cleanly in browser Web Worker.`);
        return { workerResult, savedCadModel, latestAnalysis };
      } catch (err) {
        const msg = err?.message || 'Unable to process CAD file.';
        setError(msg);
        toast.error('CAD Processing Failed', msg);
        return null;
      } finally {
        setProcessing(false);
      }
    },
    [setWorkspaceData]
  );

  return { processFile, processing, progress, error };
}

