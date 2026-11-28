import { useCallback, useState } from 'react'
import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { useDeleteReport, useReports, useStats } from '../api/queries'
import { AdminTabs } from '../components/AdminTabs'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ErrorAlert, SuccessAlert } from '../components/Feedback'
import { Pagination } from '../components/Pagination'
import { StatusChangeModal } from '../components/StatusChangeModal'
import { useUiStore } from '../stores/uiStore'
import type { Report, ReportStatus } from '../types'

const ADMIN_PAGE_SIZE = 10

export function AdminPage(): ReactElement {
  const filters = useUiStore((s) => s.filters)
  const setFilters = useUiStore((s) => s.setFilters)
  const stats = useStats()
  const reports = useReports(filters, ADMIN_PAGE_SIZE)
  const remove = useDeleteReport()
  // which report/status the dialog is asking about (null = dialog closed)
  const [pending, setPending] = useState<{ report: Report; status: ReportStatus } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const clearNotice = useCallback(() => setNotice(null), [])
  // report waiting for delete confirmation (null = popup closed)
  const [toDelete, setToDelete] = useState<Report | null>(null)

  const askDelete = (report: Report): void => {
    remove.reset()
    setToDelete(report)
  }
  const closeDelete = useCallback(() => setToDelete(null), [])
  const confirmDelete = (): void => {
    if (!toDelete) return
    const { id, title } = toDelete
    remove.mutate(id, {
      onSuccess: () => {
        setToDelete(null)
        setNotice(`ลบรายงาน "${title}" แล้ว`)
      },
    })
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">จัดการระบบ (ผู้ดูแล)</h1>
      <AdminTabs />

      <div className="stats stats-vertical sm:stats-horizontal shadow bg-base-100 w-full">
        <div className="stat">
          <div className="stat-title">ทั้งหมด</div>
          <div className="stat-value">{stats.data?.total ?? '-'}</div>
        </div>
        <div className="stat">
          <div className="stat-title">รอดำเนินการ</div>
          <div className="stat-value">{stats.data?.pending ?? '-'}</div>
        </div>
        <div className="stat">
          <div className="stat-title">กำลังแก้ไข</div>
          <div className="stat-value">{stats.data?.inProgress ?? '-'}</div>
        </div>
        <div className="stat">
          <div className="stat-title">แก้ไขแล้ว</div>
          <div className="stat-value">{stats.data?.resolved ?? '-'}</div>
        </div>
      </div>

      {notice && <SuccessAlert message={notice} onClose={clearNotice} />}

      <h2 className="text-xl font-bold pt-2">รายงานทั้งหมด</h2>
      <input
        type="search"
        className="input input-bordered w-full sm:max-w-sm"
        placeholder="ค้นหารายงาน"
        value={filters.search}
        onChange={(e) => setFilters({ search: e.target.value })}
      />
      {reports.isError && <ErrorAlert message={reports.error.message} onRetry={() => void reports.refetch()} />}

      <div className="overflow-x-auto bg-base-100 rounded-box shadow-sm">
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>หัวข้อ</th>
              <th>หมวดหมู่</th>
              <th>👍</th>
              <th>สถานะ</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {reports.isLoading &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i}>
                  <td colSpan={6}>
                    <div className="skeleton h-6 w-full" />
                  </td>
                </tr>
              ))}
            {reports.data?.data.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>
                  <Link to={`/reports/${r.id}`} className="link">
                    {r.title}
                  </Link>
                </td>
                <td>
                  {r.category.icon} {r.category.name}
                </td>
                <td>{r._count.votes}</td>
                <td>
                  {/* value stays the saved status; picking another one only opens the dialog */}
                  <select
                    className="select select-bordered select-sm"
                    value={r.status}
                    aria-label={`เปลี่ยนสถานะของ ${r.title}`}
                    onChange={(e) => setPending({ report: r, status: e.target.value as ReportStatus })}
                  >
                    <option value="PENDING">รอดำเนินการ</option>
                    <option value="IN_PROGRESS">กำลังแก้ไข</option>
                    <option value="RESOLVED">แก้ไขแล้ว</option>
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-error btn-outline btn-sm"
                    disabled={remove.isPending}
                    onClick={() => askDelete(r)}
                  >
                    ลบ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reports.data && (
        <Pagination
          page={reports.data.meta.page}
          totalPages={reports.data.meta.totalPages}
          onChange={(page) => setFilters({ page })}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="ลบรายงานนี้?"
          confirmLabel={remove.isPending ? 'กำลังลบ...' : 'ลบรายงาน'}
          tone="danger"
          busy={remove.isPending}
          error={remove.isError ? remove.error.message : null}
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        >
          <p>
            ต้องการลบ <b>"{toDelete.title}"</b> ใช่ไหม?
          </p>
          <p className="mt-2 text-sm text-base-content/70">
            โหวต ประวัติความคืบหน้า และรูปของรายงานนี้จะถูกลบไปด้วย และกู้คืนไม่ได้
          </p>
        </ConfirmDialog>
      )}

      {pending && (
        <StatusChangeModal
          report={pending.report}
          status={pending.status}
          onClose={() => setPending(null)}
          onSaved={setNotice}
        />
      )}
    </div>
  )
}
