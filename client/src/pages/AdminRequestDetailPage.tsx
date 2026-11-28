import { useCallback, useState } from 'react'
import type { ReactElement } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { usePendingRequests, useReviewRequest } from '../api/queries'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ErrorAlert, SuccessAlert } from '../components/Feedback'
import { RequestCard } from '../components/RequestCard'
import { SeverityBadge, StatusBadge, statusMap } from '../components/StatusBadge'
import type { ReportStatus, StatusRequest } from '../types'
import { formatThaiDateTime } from '../utils/date'

// ลำดับสถานะ ต้องตรงกับ REPORT_STATUSES ฝั่ง server
const STATUS_ORDER: ReportStatus[] = ['PENDING', 'IN_PROGRESS', 'RESOLVED']
const rank = (s: ReportStatus): number => STATUS_ORDER.indexOf(s)

// /admin/requests/:reportId : คำขอทั้งหมดที่ค้างของปัญหาเดียว
export function AdminRequestDetailPage(): ReactElement {
  const { reportId } = useParams<{ reportId: string }>()
  const id = Number(reportId)
  const navigate = useNavigate()
  const requests = usePendingRequests(id)
  const review = useReviewRequest()
  const [notice, setNotice] = useState<string | null>(null)
  const clearNotice = useCallback(() => setNotice(null), [])
  // คำขอที่รอยืนยันใน popup (มีคำขอที่ไปไกลกว่าค้างอยู่)
  const [toConfirm, setToConfirm] = useState<StatusRequest | null>(null)
  const closeConfirm = useCallback(() => setToConfirm(null), [])

  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/admin/requests" replace />

  const list = requests.data ?? []
  const report = list[0]?.report

  // คำขออื่นที่ขอสถานะไปไกลกว่า r (server จะเก็บไว้ ไม่ลบ)
  const aheadOf = (r: StatusRequest): StatusRequest[] =>
    list.filter((o) => o.id !== r.id && rank(o.status) > rank(r.status))

  const send = (r: StatusRequest, approve: boolean): void => {
    // หลังตัดสินแล้วจะเหลือคำขออะไรบ้าง (ตรงกับกติกาฝั่ง server)
    const remaining = approve ? aheadOf(r) : list.filter((o) => o.id !== r.id)
    review.mutate(
      { id: r.id, approve },
      {
        onSuccess: () => {
          setToConfirm(null)
          const label = statusMap[r.status].label
          if (remaining.length === 0) {
            const msg = approve
              ? `อนุมัติแล้ว: "${r.report.title}" เป็น "${label}" คำขออื่นของปัญหานี้ถูกล้างออก`
              : `ปฏิเสธคำขอของ "${r.report.title}" แล้ว ไม่มีคำขอค้างสำหรับปัญหานี้`
            void navigate('/admin/requests', { state: { notice: msg } })
          } else if (approve) {
            setNotice(`อนุมัติ "${label}" แล้ว ยังมีคำขอที่รออนุมัติต่ออีก ${remaining.length} รายการ`)
          } else {
            setNotice(`ปฏิเสธคำขอของ ${r.requester.name} แล้ว`)
          }
        },
      },
    )
  }

  const decide = (r: StatusRequest, approve: boolean): void => {
    // อนุมัติสถานะที่ยังไม่สุด แต่มีคนแจ้งว่า "แก้ไขแล้ว" ค้างอยู่ -> ถามก่อน
    if (approve && aheadOf(r).length > 0) {
      review.reset()
      setToConfirm(r)
      return
    }
    send(r, approve)
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <Link to="/admin/requests" className="btn btn-ghost btn-sm">
        ← กลับไปรายงานสถานะ
      </Link>

      {requests.isLoading && <div className="skeleton h-64 w-full" />}
      {requests.isError && (
        <ErrorAlert message={requests.error.message} onRetry={() => void requests.refetch()} />
      )}

      {requests.isSuccess && list.length === 0 && (
        <div className="card bg-base-100 border border-dashed border-base-300">
          <div className="card-body items-center text-center gap-3">
            <div className="text-4xl">✅</div>
            <p className="font-medium">ปัญหานี้ไม่มีคำขอเปลี่ยนสถานะค้างแล้ว</p>
            <Link to="/admin/requests" className="btn btn-primary btn-sm">
              กลับไปรายงานสถานะ
            </Link>
          </div>
        </div>
      )}

      {report && (
        <>
          <header className="card bg-base-100 border border-base-300">
            <div className="card-body gap-2 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="badge badge-ghost font-mono">#{report.id}</span>
                <span className="badge badge-outline">
                  {report.category.icon} {report.category.name}
                </span>
                <SeverityBadge severity={report.severity} />
                <span className="text-base-content/60">สถานะตอนนี้</span>
                <StatusBadge status={report.status} />
              </div>
              <h1 className="text-2xl font-bold leading-snug">{report.title}</h1>
              <p className="text-sm text-base-content/70">
                📍 {report.location} · แจ้งเมื่อ {formatThaiDateTime(report.createdAt)}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="badge badge-warning badge-lg">📝 แจ้งมา {list.length} ครั้ง</span>
                <Link to={`/reports/${report.id}`} className="btn btn-ghost btn-sm">
                  เปิดหน้าปัญหา →
                </Link>
              </div>
              <p className="text-xs text-base-content/50">
                อนุมัติแล้วสถานะเปลี่ยนทันที คำขออื่นที่ขอสถานะเดียวกันหรือต่ำกว่าจะถูกลบ ส่วนคำขอ “แก้ไขแล้ว” ยังอยู่ให้อนุมัติต่อ
              </p>
            </div>
          </header>

          {notice && <SuccessAlert message={notice} onClose={clearNotice} />}
          {review.isError && <ErrorAlert message={review.error.message} />}

          {toConfirm && (
            <ConfirmDialog
              title="มีคำขอ “แก้ไขแล้ว” รออยู่"
              confirmLabel={`อนุมัติ "${statusMap[toConfirm.status].label}"`}
              busy={review.isPending}
              error={review.isError ? review.error.message : null}
              onConfirm={() => send(toConfirm, true)}
              onCancel={closeConfirm}
            >
              <p>
                ปัญหานี้มีสมาชิกแจ้งว่า <b>แก้ไขแล้ว</b> อยู่ {aheadOf(toConfirm).length} รายการ
              </p>
              <ul className="list-disc pl-5 text-sm text-base-content/70">
                {aheadOf(toConfirm).map((o) => (
                  <li key={o.id}>
                    {o.requester.name}: “{o.message}”
                  </li>
                ))}
              </ul>
              <p className="text-sm">
                ถ้าอนุมัติ <b>{statusMap[toConfirm.status].label}</b> ตอนนี้ คำขอ “แก้ไขแล้ว” จะยังอยู่
                และต้องกดอนุมัติอีกรอบ
              </p>
            </ConfirmDialog>
          )}

          <div className="space-y-4">
            {list.map((r, i) => (
              <RequestCard
                key={r.id}
                request={r}
                index={i + 1}
                busy={review.isPending && review.variables?.id === r.id}
                locked={review.isPending}
                onDecide={(approve) => decide(r, approve)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
