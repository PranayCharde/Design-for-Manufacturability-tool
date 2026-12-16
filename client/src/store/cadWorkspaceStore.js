import { create } from 'zustand';

export const useCadWorkspaceStore = create((set) => ({
  fileMeta: null, // { name, size, format, formatCategory, units }
  meshBuffers: null, // { positions, normals, indices, edgePositions, partsMetadata }
  geometrySummary: null,
  savedCadModel: null,
  latestAnalysis: null,
  selectedProcessCode: 'cnc_milling',
  selectedMaterialId: '',
  quantity: 1,
  finishingCode: '',

  setWorkspaceData: (patch) => set((s) => ({ ...s, ...patch })),
  resetWorkspace: () =>
    set({
      fileMeta: null,
      meshBuffers: null,
      geometrySummary: null,
      savedCadModel: null,
      latestAnalysis: null,
      quantity: 1,
      finishingCode: '',
    }),
}));

