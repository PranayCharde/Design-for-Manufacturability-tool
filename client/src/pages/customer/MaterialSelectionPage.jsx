import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCard } from '../../components/common/UIPrimitives';
import { api } from '../../services/api';
import { useCadWorkspaceStore } from '../../store/cadWorkspaceStore';
import { toast } from '../../store/toastStore';

const CATEGORIES = ['All', 'Aluminium', 'Steel', 'Brass', 'Plastics'];

export function MaterialSelectionPage() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const { selectedMaterialId, setWorkspaceData } = useCadWorkspaceStore();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/materials?available=true')
      .then((res) => setMaterials(res.materials || []))
      .catch((err) => toast.error('Load Failed', err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = category === 'All' ? materials : materials.filter((m) => m.category === category);

  const handleSelect = (mat) => {
    setWorkspaceData({ selectedMaterialId: mat._id });
    toast.success('Material Selected', `${mat.name} set for your active quotation.`);
    navigate('/app/new-quote');
  };

  return (
    <AppShell
      title="Engineering Material Library"
      subtitle="Compare mechanical properties, density, machinability, and INR/kg stock rates."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                category === cat
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((m) => {
              const isSelected = selectedMaterialId === m._id;
              return (
                <div
                  key={m._id}
                  className={`rounded-xl border bg-white dark:bg-slate-900 p-5 flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-tech uppercase text-blue-600 font-semibold">
                          {m.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{m.name}</h3>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold font-tech text-slate-900 dark:text-white">
                          ₹{m.pricePerKgInr}/kg
                        </div>
                        {m.isDemoRate && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                            Demo Rate
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                      {m.properties?.notes}
                    </p>

                    <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <dt className="text-slate-400">Density</dt>
                        <dd className="font-tech font-semibold">{m.densityGPerCm3} g/cm³</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Machinability</dt>
                        <dd className="font-tech font-semibold">{m.machinabilityIndex}×</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Tensile Strength</dt>
                        <dd className="font-tech font-semibold">
                          {m.properties?.tensileStrengthMpa ? `${m.properties.tensileStrengthMpa} MPa` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Min Wall Guide</dt>
                        <dd className="font-tech font-semibold">
                          ≥ {m.minFeatureRecommendations?.minWallThicknessMm || 0.8} mm
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelect(m)}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    {isSelected ? 'Selected for Quote' : 'Select Material'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

