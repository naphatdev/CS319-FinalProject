import type { ReactElement } from 'react'
import type { Stats } from '../types'

interface StatCardsProps {
  stats: Stats | undefined
  loading: boolean
  totalLabel?: string
}

// four number boxes; used on the home page (all reports) and "my reports" (only mine)
export function StatCards({ stats, loading, totalLabel = 'รายงานทั้งหมด' }: StatCardsProps): ReactElement {
  const items = [
    { label: totalLabel, icon: '📋', value: stats?.total, cls: 'text-primary' },
    { label: 'รอดำเนินการ', icon: '⏳', value: stats?.pending, cls: 'text-warning' },
    { label: 'กำลังแก้ไข', icon: '🛠️', value: stats?.inProgress, cls: 'text-info' },
    { label: 'แก้ไขแล้ว', icon: '✅', value: stats?.resolved, cls: 'text-success' },
  ]
  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {items.map((it) => (
        <div key={it.label} className="card bg-base-100 border border-base-300 card-lift">
          <div className="card-body p-4 sm:p-5 gap-1">
            <div className="text-2xl">{it.icon}</div>
            <div className={`text-3xl sm:text-4xl font-bold ${it.cls}`}>
              {loading ? <span className="skeleton h-9 w-14 inline-block" /> : (it.value ?? '-')}
            </div>
            <div className="text-sm text-base-content/70">{it.label}</div>
          </div>
        </div>
      ))}
    </section>
  )
}
