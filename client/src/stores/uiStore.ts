import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MyReportFilters, ReportFilters } from '../types'

// Client-only UI state. Server data lives in TanStack Query, never here.
interface UiState {
  bookmarkIds: number[]
  filters: ReportFilters
  myFilters: MyReportFilters
  toggleBookmark: (id: number) => void
  setFilters: (patch: Partial<ReportFilters>) => void
  resetFilters: () => void
  setMyFilters: (patch: Partial<MyReportFilters>) => void
}

type PersistedUi = Pick<UiState, 'bookmarkIds' | 'filters' | 'myFilters'>

export const defaultFilters: ReportFilters = { search: '', status: '', categoryId: null, sort: 'latest', page: 1 }
const defaultMyFilters: MyReportFilters = { status: '', page: 1 }

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      bookmarkIds: [],
      filters: defaultFilters,
      myFilters: defaultMyFilters,
      toggleBookmark: (id) =>
        set((s) => ({
          bookmarkIds: s.bookmarkIds.includes(id)
            ? s.bookmarkIds.filter((b) => b !== id)
            : [...s.bookmarkIds, id],
        })),
      // changing any filter other than page resets to page 1
      setFilters: (patch) =>
        set((s) => {
          const next: ReportFilters = { ...s.filters, page: 1, ...patch }
          // "oldest open" only lists unfinished reports, so RESOLVED cannot stay selected
          if (next.sort === 'oldest_open' && next.status === 'RESOLVED') next.status = ''
          return { filters: next }
        }),
      // "clear filters" also returns the sort to "latest"
      resetFilters: () => set({ filters: defaultFilters }),
      setMyFilters: (patch) =>
        set((s) => ({
          myFilters: { ...s.myFilters, page: 1, ...patch },
        })),
    }),
    {
      name: 'community-reports-ui',
      // version 1 added filters.sort and myFilters; migrate fills them for browsers that saved version 0
      version: 1,
      migrate: (persisted): PersistedUi => {
        const old = (persisted ?? {}) as Partial<PersistedUi>
        return {
          bookmarkIds: old.bookmarkIds ?? [],
          filters: { ...defaultFilters, ...old.filters, page: 1 },
          myFilters: defaultMyFilters,
        }
      },
      partialize: (s): PersistedUi => ({ bookmarkIds: s.bookmarkIds, filters: s.filters, myFilters: s.myFilters }),
    },
  ),
)
