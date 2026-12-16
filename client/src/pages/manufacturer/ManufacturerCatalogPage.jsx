import React, { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';

export function ManufacturerCatalogPage() {
  const [materials, setMaterials] = useState([]);
  const [machines, setMachines] = useState([]);
  const [newMat, setNewMat] = useState({
    name: '',
    category: 'Aluminium',
    densityGPerCm3: 2.7,
    pricePerKgInr: 450,
    machinabilityIndex: 1.0,
  });
  const [newMachine, setNewMachine] = useState({
    name: '',
    processCode: 'cnc_milling',
    controllerType: '',
    axesCount: 3,
    hourlyRateInr: 1500,
    toleranceMm: 0.025,
  });

  const loadCatalog = () => {
    Promise.all([api.get('/materials'), api.get('/machines')])
      .then(([mRes, macRes]) => {
        setMaterials(mRes.materials || []);
        setMachines(macRes.machines || []);
      })
      .catch((err) => toast.error('Load Failed', err.message));
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const handleMaterialRateSave = async (mat, pricePerKgInr, available) => {
    try {
      await api.patch(`/materials/${mat._id}`, {
        pricePerKgInr: Number(pricePerKgInr),
        available,
        isDemoRate: false,
      });
      toast.success('Material Updated', `${mat.name} rate updated.`);
      loadCatalog();
    } catch (err) {
      toast.error('Save Failed', err.message);
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/materials', {
        ...newMat,
        densityGPerCm3: Number(newMat.densityGPerCm3),
        pricePerKgInr: Number(newMat.pricePerKgInr),
        machinabilityIndex: Number(newMat.machinabilityIndex),
        isDemoRate: false,
      });
      toast.success('Material Added', newMat.name);
      setNewMat({ name: '', category: 'Aluminium', densityGPerCm3: 2.7, pricePerKgInr: 450, machinabilityIndex: 1.0 });
      loadCatalog();
    } catch (err) {
      toast.error('Create Failed', err.message);
    }
  };

  const handleAddMachine = async (e) => {
    e.preventDefault();
    try {
      await api.post('/machines', newMachine);
      toast.success('Machine Added', newMachine.name);
      setNewMachine({ name: '', processCode: 'cnc_milling', controllerType: '', axesCount: 3, hourlyRateInr: 1500, toleranceMm: 0.025 });
      loadCatalog();
    } catch (err) {
      toast.error('Create Machine Failed', err.message);
    }
  };

  return (
    <AppShell
      title="Materials & Machine Fleet"
      subtitle="Configure raw material INR/kg pricing, availability, and shop floor machine hourly rates."
    >
      <div className="space-y-8">
        {/* Materials Table */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Material Library (INR / kg)</h2>
            <span className="text-[11px] text-slate-500">Editing a rate clears the Demo Rate label</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                <tr>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Density (g/cm³)</th>
                  <th className="px-4 py-3">Price (INR/kg)</th>
                  <th className="px-4 py-3">Rate Source</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {materials.map((m) => (
                  <MaterialRow key={m._id} material={m} onSave={handleMaterialRateSave} />
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddMaterial} className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 items-end">
            <div>
              <label className="block text-[11px] font-medium mb-1">New Material Name</label>
              <input
                type="text"
                required
                value={newMat.name}
                onChange={(e) => setNewMat({ ...newMat, name: e.target.value })}
                placeholder="Titanium Ti-6Al-4V"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Category</label>
              <select
                value={newMat.category}
                onChange={(e) => setNewMat({ ...newMat, category: e.target.value })}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              >
                <option>Aluminium</option>
                <option>Steel</option>
                <option>Brass</option>
                <option>Plastics</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Density</label>
              <input
                type="number"
                step="0.01"
                value={newMat.densityGPerCm3}
                onChange={(e) => setNewMat({ ...newMat, densityGPerCm3: e.target.value })}
                className="w-20 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-tech"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">INR / kg</label>
              <input
                type="number"
                value={newMat.pricePerKgInr}
                onChange={(e) => setNewMat({ ...newMat, pricePerKgInr: e.target.value })}
                className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-tech"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 text-white px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Material
            </button>
          </form>
        </section>

        {/* Machines Table */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Registered Shop Floor Machines</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                <tr>
                  <th className="px-4 py-3">Machine Name</th>
                  <th className="px-4 py-3">Process</th>
                  <th className="px-4 py-3">Controller</th>
                  <th className="px-4 py-3">Envelope (mm)</th>
                  <th className="px-4 py-3">Hourly Rate</th>
                  <th className="px-4 py-3">Tolerance</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {machines.map((mac) => (
                  <tr key={mac._id}>
                    <td className="px-4 py-3 font-semibold">{mac.name}</td>
                    <td className="px-4 py-3 font-tech">{mac.processCode}</td>
                    <td className="px-4 py-3">{mac.controllerType || '—'}</td>
                    <td className="px-4 py-3 font-tech">{(mac.workEnvelopeMm || []).join('×')}</td>
                    <td className="px-4 py-3 font-tech">₹{mac.hourlyRateInr}/hr</td>
                    <td className="px-4 py-3 font-tech">±{mac.toleranceMm} mm</td>
                    <td className="px-4 py-3 uppercase font-tech text-[11px] text-emerald-600">{mac.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddMachine} className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 items-end">
            <div>
              <label className="block text-[11px] font-medium mb-1">Machine Model</label>
              <input
                type="text"
                required
                value={newMachine.name}
                onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                placeholder="DMG Mori CTX 310"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Process</label>
              <select
                value={newMachine.processCode}
                onChange={(e) => setNewMachine({ ...newMachine, processCode: e.target.value })}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              >
                <option value="cnc_milling">cnc_milling</option>
                <option value="cnc_turning">cnc_turning</option>
                <option value="sheet_metal">sheet_metal</option>
                <option value="fdm_3dp">fdm_3dp</option>
                <option value="sla_3dp">sla_3dp</option>
                <option value="sls_3dp">sls_3dp</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Hourly Rate (INR)</label>
              <input
                type="number"
                value={newMachine.hourlyRateInr}
                onChange={(e) => setNewMachine({ ...newMachine, hourlyRateInr: Number(e.target.value) })}
                className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-tech"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 text-white px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Machine
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}

function MaterialRow({ material, onSave }) {
  const [price, setPrice] = useState(material.pricePerKgInr);
  const [avail, setAvail] = useState(material.available);

  return (
    <tr>
      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{material.name}</td>
      <td className="px-4 py-2.5">{material.category}</td>
      <td className="px-4 py-2.5 font-tech">{material.densityGPerCm3}</td>
      <td className="px-4 py-2.5">
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 font-tech text-xs"
        />
      </td>
      <td className="px-4 py-2.5">
        {material.isDemoRate ? (
          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">Demo Rate</span>
        ) : (
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-medium">Configured</span>
        )}
      </td>
      <td className="px-4 py-2.5">
        <input type="checkbox" checked={avail} onChange={(e) => setAvail(e.target.checked)} />
      </td>
      <td className="px-4 py-2.5 text-right">
        <button
          type="button"
          onClick={() => onSave(material, price, avail)}
          className="inline-flex items-center gap-1 rounded bg-slate-900 dark:bg-blue-600 text-white px-2.5 py-1 text-xs font-medium"
        >
          <Save className="w-3 h-3" /> Save
        </button>
      </td>
    </tr>
  );
}

