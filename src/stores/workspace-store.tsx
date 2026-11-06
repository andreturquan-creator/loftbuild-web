'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type LeadsView = 'board' | 'table';
export type BoardGrouping = 'stage' | 'warmth';

interface WorkspaceState {
  sidebarCollapsed: boolean;
  leadsView: LeadsView;
  boardGrouping: BoardGrouping;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setLeadsView: (view: LeadsView) => void;
  setBoardGrouping: (grouping: BoardGrouping) => void;
}

/**
 * UI preferences only — never server data.
 *
 * Hydration is deferred (`skipHydration`) so the server-rendered markup and the
 * first client render agree; `StoreHydrator` rehydrates immediately after mount.
 */
export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      leadsView: 'board',
      boardGrouping: 'stage',
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setLeadsView: (view) => set({ leadsView: view }),
      setBoardGrouping: (grouping) => set({ boardGrouping: grouping }),
    }),
    {
      name: 'loftbuild.workspace',
      skipHydration: true,
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        leadsView: state.leadsView,
        boardGrouping: state.boardGrouping,
      }),
    },
  ),
);

export function StoreHydrator() {
  useEffect(() => {
    void useWorkspaceStore.persist.rehydrate();
  }, []);
  return null;
}
