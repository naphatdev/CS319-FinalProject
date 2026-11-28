import { useCallback, useDeferredValue, useState } from 'react'
import type { ReactElement } from 'react'
import { Link, useLocation } from 'react-router'
import { useCategories, useRequestedReports } from '../api/queries'
import { AdminTabs } from '../components/AdminTabs'
import { ErrorAlert, SuccessAlert } from '../components/Feedback'
import { ReportPhoto } from '../components/ReportPhoto'
import { SeverityBadge, StatusBadge, severityMap } from '../components/StatusBadge'
import type { RequestedReport } from '../types'
import { formatThaiDateTime } from '../utils/date'

// หน้า "รายงานสถานะ": 1 การ์ด = 1 ปัญหาที่มีสมาชิกแจ้งเปลี่ยนสถานะค้างอยู่
export function AdminRequestsPage(): ReactElement {
  const location = useLocation()
  const [notice, setNotice] = useState<string | null>(
    (location.state as { notice?: string } | null)?.notice ?? null,
  )
  const clearNotice = useCallback(() => setNotice(null), [])

  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  // พิมพ์ต่อเนื่องไม่ยิง API ทุกตัวอักษรจนหน้ากระตุก
  const deferredSearch = useDeferredValue(search.trim())

  const categories = useCategories()
  const all = useRequestedReports() // ไม่กรอง: ใช้นับจำนวนต่อหมวด
  const filtered = useRequestedReports({ search: deferredSearch, categoryId })
  const list = filtered.data ?? []

  const countIn = (id: number): number => all.data?.filter((r) => r.category.id === id).length ?? 0
  const totalRequests = all.data?.reduce((sum, r) => sum + r.pendingCount, 0) ?? 0
  const hasFilter = search !== '' || categoryId !== ''

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">จัดการระบบ (ผู้ดูแล)</h1>
        <AdminTabs />
      </div>

      <div>
        <h2 className="text-xl font-bold">📝 รายงานสถานะจากสมาชิก</h2>
        <p className="text-sm text-base-content/60">
          {all.data
            ? `${all.data.length} ปัญหา · รวม ${totalRequests} คำขอที่รอตรวจ`
            : 'ปัญหาที่สมาชิกแจ้งเปลี่ยนสถานะเข้ามา กดการ์ดเพื่อตรวจคำขอ'}
        </p>
      </div>

      {notice && <SuccessAlert message={notice} onClose={clearNotice} />}

      {/* ค้นหา + หมวดหมู่ */}
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body gap-3 p-4">
          <input
            type="search"
            className="input input-bordered w-full"
            placeholder="🔍 ค้นหาชื่อปัญหาหรือสถานที่"
            aria-label="ค้นหาปัญหา"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap" role="group" aria-label="หมวดหมู่">
            <button
              type="button"
              className={`btn btn-sm shrink-0 rounded-full ${categoryId === '' ? 'btn-neutral' : 'btn-outline'}`}
              aria-pressed={categoryId === ''}
              onClick={() => setCategoryId('')}
            >
              ทั้งหมด <span className="badge badge-sm">{all.data?.length ?? 0}</span>
            </button>
            {categories.data?.map((c) => {
              const n = countIn(c.id)
              const active = categoryId === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`btn btn-sm shrink-0 rounded-full ${active ? 'btn-neutral' : 'btn-outline'} ${n === 0 && !active ? 'opacity-50' : ''}`}
                  aria-pressed={active}
                  onClick={() => setCategoryId(active ? '' : c.id)}
                >
                  {c.icon} {c.name} <span className="badge badge-sm">{n}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {filtered.isError && (
        <ErrorAlert message={filtered.error.message} onRetry={() => void filtered.refetch()} />
      )}

      {filtered.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-72 w-full" />
          ))}
        </div>
      )}

      {filtered.isSuccess && list.length === 0 && (
        <div className="card bg-base-100 border border-dashed border-base-300">
          <div className="card-body items-center text-center gap-2">
            <div className="text-4xl">{hasFilter ? '🔍' : '✅'}</div>
            <p className="font-medium">
              {hasFilter ? 'ไม่พบปัญหาที่ตรงกับการค้นหา' : 'ไม่มีคำขอเปลี่ยนสถานะที่รอตรวจ'}
            </p>
            {hasFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearch('')
                  setCategoryId('')
                }}
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>
        </div>
      )}

      {list.length > 0 && (
        <div
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${filtered.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          {list.map((r) => (
            <RequestedReportCard key={r.id} report={r} />
          ))}
        </div>
      )}
    </div>
  )
}

function RequestedReportCard({ report: r }: { report: RequestedReport }): ReactElement {
  return (
    <Link
      to={`/admin/requests/${r.id}`}
      className={`card card-lift bg-base-100 border border-base-300 border-t-4 ${severityMap[r.severity].border} focus-visible:outline-2 focus-visible:outline-primary`}
      aria-label={`${r.title} แจ้งเปลี่ยนสถานะมา ${r.pendingCount} ครั้ง`}
    >
      {r.imageUrl && (
        <div className="px-3 pt-3">
          <ReportPhoto src={r.imageUrl} alt={r.title} className="h-36" />
        </div>
      )}
      <div className="card-body gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="badge badge-outline">
            {r.category.icon} {r.category.name}
          </span>
          <span className="font-mono text-xs text-base-content/50">#{r.id}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug">{r.title}</h3>
        <p className="text-sm text-base-content/70">📍 {r.location}</p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={r.status} />
          <SeverityBadge severity={r.severity} />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-box bg-warning/15 px-3 py-2">
          <span className="font-semibold">📝 แจ้งมา {r.pendingCount} ครั้ง</span>
          {r.lastRequestAt && (
            <span className="text-xs text-base-content/60">ล่าสุด {formatThaiDateTime(r.lastRequestAt)}</span>
          )}
        </div>
        <span className="btn btn-primary btn-sm self-end">ดูรายงาน →</span>
      </div>
    </Link>
  )
}
