import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { useMyReports, useMyStats } from '../api/queries'
import { CardGridSkeleton, ErrorAlert } from '../components/Feedback'
import { Pagination } from '../components/Pagination'
import { ReportCard } from '../components/ReportCard'
import { StatCards } from '../components/StatCards'
import { useUiStore } from '../stores/uiStore'
import type { ReportStatus } from '../types'

const statusTabs: { value: ReportStatus | ''; label: string }[] = [
  { value: '', label: 'ทั้งหมด' },
  { value: 'PENDING', label: 'รอดำเนินการ' },
  { value: 'IN_PROGRESS', label: 'กำลังแก้ไข' },
  { value: 'RESOLVED', label: 'แก้ไขแล้ว' },
]

// Route is wrapped by <RequireAuth />; the API also only returns reports of the JWT owner.
export function MyReportsPage(): ReactElement {
  const filters = useUiStore((s) => s.myFilters)
  const setMyFilters = useUiStore((s) => s.setMyFilters)
  const stats = useMyStats()
  const reports = useMyReports(filters)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">ปัญหาของฉัน</h1>
          <p className="text-base-content/70">ติดตามเรื่องที่คุณเป็นผู้แจ้ง</p>
        </div>
        <Link to="/reports/new" className="btn btn-secondary">
          ＋ แจ้งปัญหาใหม่
        </Link>
      </div>

      <StatCards stats={stats.data} loading={stats.isLoading} totalLabel="เรื่องที่ฉันแจ้ง" />
      {stats.isError && <ErrorAlert message={stats.error.message} onRetry={() => void stats.refetch()} />}

      <div role="tablist" aria-label="กรองตามสถานะ" className="join flex-wrap">
        {statusTabs.map((t) => (
          <button
            key={t.value || 'all'}
            type="button"
            role="tab"
            aria-selected={filters.status === t.value}
            className={`join-item btn btn-sm ${filters.status === t.value ? 'btn-neutral' : ''}`}
            onClick={() => setMyFilters({ status: t.value })}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reports.isLoading && <CardGridSkeleton count={6} />}
      {reports.isError && <ErrorAlert message={reports.error.message} onRetry={() => void reports.refetch()} />}
      {reports.data && (
        <>
          {reports.data.data.length === 0 ? (
            <div className="card bg-base-100 border border-dashed border-base-300">
              <div className="card-body items-center text-center gap-3">
                <span className="text-5xl">📝</span>
                <p>{filters.status ? 'ไม่มีเรื่องของคุณในสถานะนี้' : 'คุณยังไม่ได้แจ้งปัญหาเลย'}</p>
                <Link to="/reports/new" className="btn btn-primary">
                  แจ้งปัญหาเรื่องแรก
                </Link>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${reports.isPlaceholderData ? 'opacity-60' : ''}`}
            >
              {reports.data.data.map((r) => (
                <ReportCard key={r.id} report={r} />
              ))}
            </div>
          )}
          {reports.data.meta.totalPages > 1 && (
            <Pagination
              page={reports.data.meta.page}
              totalPages={reports.data.meta.totalPages}
              onChange={(page) => setMyFilters({ page })}
            />
          )}
        </>
      )}
    </div>
  )
}
