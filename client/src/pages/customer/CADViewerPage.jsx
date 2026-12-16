import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { CADDropzone } from '../../components/cad/CADDropzone';
import { CADViewer3D } from '../../components/cad/CADViewer3D';
import { ModelInfoPanel } from '../../components/cad/ModelInfoPanel';
import { DFMReportView } from '../../components/dfm/DFMReportView';
import { useCadProcessor } from '../../hooks/useCadProcessor';
import { useCadWorkspaceStore } from '../../store/cadWorkspaceStore';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';

export function CADViewerPage() {
  const { processFile, processing, progress } = useCadProcessor();
  const { fileMeta, meshBuffers, geometrySummary, savedCadModel, latestAnalysis, selectedProcessCode, setWorkspaceData } =
    useCadWorkspaceStore();
  const [units, setUnits] = useState(fileMeta?.units || 'mm');
  const [processes, setProcesses] = useState([]);

  useEffect(() => {
    api
      .get('/processes')
      .then((res) => setProcesses(res.processes || []))
      .catch(() => {});
  }, []);

  const handleFileSelected = async (file) => {
    await processFile(file, {
      units,
      processCode: selectedProcessCode,
      persistToServer: true,
    });
  };

  const handleProcessSwitch = async (processCode) => {
    setWorkspaceData({ selectedProcessCode: processCode });
    if (savedCadModel?._id) {
      try {
        const res = await api.post(`/cad/${savedCadModel._id}/reanalyze`, { processCode });
        setWorkspaceData({ latestAnalysis: res.analysis });
      } catch (err) {
        toast.error('DFM Analysis Failed', err.message);
      }
    }
  };

  return (
    <AppShell
      title="3D CAD Viewer & DFM Inspector"
      subtitle="Inspect STEP, IGES, STL, OBJ, PLY, GLTF/GLB, and DXF geometry in a dedicated Web Worker."
      actions={
        geometrySummary && (
          <Link
            to="/app/new-quote"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold"
          >
            Proceed to Quote
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )
      }
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <CADDropzone
            onFileSelected={handleFileSelected}
            processing={processing}
            progress={progress}
            units={units}
            onUnitsChange={setUnits}
          />
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <CADViewer3D meshBuffers={meshBuffers} filename={fileMeta?.name} />
          </div>
          <div className="lg:col-span-4">
            {geometrySummary ? (
              <ModelInfoPanel fileMeta={fileMeta} geometrySummary={geometrySummary} />
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-xs text-slate-500">
                Upload a CAD model or choose a sample part above to extract dimensions, volume, surface area, B-Rep counts, and DFM checks.
              </div>
            )}
          </div>
        </div>

        {latestAnalysis && (
          <DFMReportView
            analysis={latestAnalysis}
            availableProcesses={processes}
            onProcessSwitch={handleProcessSwitch}
          />
        )}
      </div>
    </AppShell>
  );
}

