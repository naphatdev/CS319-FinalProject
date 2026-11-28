import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { useCategories, useReports } from '../api/queries'
import { CardGridSkeleton, ErrorAlert } from '../components/Feedback'
import { Pagination } from '../components/Pagination'
import { ReportCard } from '../components/ReportCard'
import { useUiStore } from '../stores/uiStore'
import type { ReportSort, ReportStatus } from '../types'

const sortOptions: { value: ReportSort; label: string }[] = [
  { value: 'latest', label: 'ปัญหาล่าสุด' },
  { value: 'oldest_open', label: 'ปัญหาค้างนานที่สุด' },
  { value: 'most_votes', label: 'โหวตมากที่สุด' },
  { value: 'severity', label: 'ระดับความรุนแรง' },
]

export function ReportsPage(): ReactElement {
  const filters = useUiStore((s) => s.filters)
  const setFilters = useUiStore((s) => s.setFilters)
  const resetFilters = useUiStore((s) => s.resetFilters)
  const categories = useCategories()
  const reports = useReports(filters)
  const openOnly = filters.sort === 'oldest_open'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">รายการปัญหาในชุมชน</h1>
          <p className="text-base-content/70">ค้นหา กรอง และโหวตสนับสนุนปัญหาที่ควรแก้ไขก่อน</p>
        </div>
        <Link to="/reports/new" className="btn btn-secondary">
          ＋ แจ้งปัญหา
        </Link>
      </div>

      <div className="card bg-base-100 border border-base-300">
        <div className="card-body p-4 gap-3">
          <input
            type="search"
            className="input input-bordered w-full"
            placeholder="🔍 ค้นหาหัวข้อ รายละเอียด หรือสถานที่"
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="form-control w-full">
              <span className="label text-xs">หมวดหมู่</span>
              <select
                aria-label="หมวดหมู่"
                className="select select-bordered w-full"
                value={filters.categoryId ?? ''}
                onChange={(e) => setFilters({ categoryId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">ทุกหมวดหมู่</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control w-full">
              <span className="label text-xs">สถานะ</span>
              <select
                aria-label="สถานะ"
                className="select select-bordered w-full"
                value={filters.status}
                onChange={(e) => setFilters({ status: e.target.value as ReportStatus | '' })}
              >
                <option value="">{openOnly ? 'ยังไม่เสร็จทั้งหมด' : 'ทุกสถานะ'}</option>
                <option value="PENDING">รอดำเนินการ</option>
                <option value="IN_PROGRESS">กำลังแก้ไข</option>
                {!openOnly && <option value="RESOLVED">แก้ไขแล้ว</option>}
              </select>
            </label>
            <label className="form-control w-full">
              <span className="label text-xs">เรียงตาม</span>
              <select
                aria-label="เรียงตาม"
                className="select select-bordered w-full"
                value={filters.sort}
                onChange={(e) => setFilters({ sort: e.target.value as ReportSort })}
              >
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {openOnly && (
            <div role="note" className="alert alert-info alert-soft py-2 text-sm">
              กำลังดูเฉพาะปัญหาที่ยังไม่แก้ไข (รอดำเนินการ / กำลังแก้ไข) เรียงจากเรื่องที่แจ้งนานที่สุด
            </div>
          )}
          <div className="flex items-center justify-between text-sm">
            <span className="text-base-content/70">{reports.data ? `พบ ${reports.data.meta.total} รายการ` : ' '}</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={resetFilters}>
              ล้างตัวกรอง
            </button>
          </div>
        </div>
      </div>

      {reports.isLoading && <CardGridSkeleton count={9} />}
      {reports.isError && (
        <ErrorAlert message={reports.error.message} onRetry={() => void reports.refetch()} />
      )}
      {reports.data && (
        <>
          {reports.data.data.length === 0 ? (
            <div className="card bg-base-100 border border-dashed border-base-300">
              <div className="card-body items-center text-center">
                <span className="text-5xl">🔎</span>
                <p>ไม่พบรายการที่ตรงกับตัวกรอง</p>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${reports.isPlaceholderData ? 'opacity-60' : ''}`}
            >
              {reports.data.data.map((r) => (
                <ReportCard key={r.id} report={r} showAge={openOnly} />
              ))}
            </div>
          )}
          <Pagination
            page={reports.data.meta.page}
            totalPages={reports.data.meta.totalPages}
            onChange={(page) => setFilters({ page })}
          />
        </>
      )}
    </div>
  )
}
