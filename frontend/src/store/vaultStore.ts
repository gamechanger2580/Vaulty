import { create } from "zustand"
import type { VaultEntry, VaultStats } from "@/types"

interface VaultState {
  entries: VaultEntry[]
  stats: VaultStats | null
  loading: boolean
  setEntries: (entries: VaultEntry[]) => void
  addEntry: (entry: VaultEntry) => void
  updateEntry: (id: string, entry: Partial<VaultEntry>) => void
  removeEntry: (id: string) => void
  setStats: (stats: VaultStats) => void
  setLoading: (loading: boolean) => void
  clearVault: () => void
}

export const useVaultStore = create<VaultState>((set) => ({
  entries: [],
  stats: null,
  loading: false,
  setEntries: (entries) => set({ entries }),
  addEntry: (entry) =>
    set((state) => ({ entries: [entry, ...state.entries] })),
  updateEntry: (id, updated) =>
    set((state) => ({
      entries: state.entries.map((e) =>
        e.id === id ? { ...e, ...updated } : e,
      ),
    })),
  removeEntry: (id) =>
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) })),
  setStats: (stats) => set({ stats }),
  setLoading: (loading) => set({ loading }),
  clearVault: () => set({ entries: [], stats: null }),
}))