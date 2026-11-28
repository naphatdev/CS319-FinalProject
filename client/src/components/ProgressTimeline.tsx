import type { ReactElement } from 'react'
import type { ReportStatus, ReportUpdate } from '../types'
import { formatThaiDateTime } from '../utils/date'
import { StatusBadge } from './StatusBadge'

const dotColor: Record<ReportStatus, string> = {
  PENDING: 'bg-amber-400',
  IN_PROGRESS: 'bg-sky-600',
  RESOLVED: 'bg-emerald-600',
}

interface ProgressTimelineProps {
  updates: ReportUpdate[]
  createdAt: string
  status: ReportStatus
}

export function ProgressTimeline({ updates, createdAt, status }: ProgressTimelineProps): ReactElement {
  // Old reports (made before history existed) have no rows. Show only real facts, never invented steps.
  if (updates.length === 0) {
    return (
      <div className="alert alert-soft flex flex-wrap gap-2 text-sm">
        <span>
          ยังไม่มีบันทึกความคืบหน้าในระบบสำหรับรายงานนี้ (แจ้งเมื่อ {formatThaiDateTime(createdAt)} ก่อนเริ่มเก็บประวัติ)
        </span>
        <span className="flex items-center gap-1">
          สถานะปัจจุบัน <StatusBadge status={status} />
        </span>
      </div>
    )
  }
  return (
    <ol className="relative ms-3 border-s-2 border-base-300 space-y-5">
      {updates.map((u) => (
        <li key={u.id} className="ms-6">
          <span
            className={`absolute -start-[9px] mt-1.5 size-4 rounded-full ring-4 ring-base-100 ${dotColor[u.status]}`}
            aria-hidden
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={u.status} />
            <time dateTime={u.createdAt} className="text-sm text-base-content/60">
              {formatThaiDateTime(u.createdAt)}
            </time>
          </div>
          <p className="mt-1">{u.message}</p>
          <p className="text-sm text-base-content/60">โดย {u.actor?.name ?? 'บัญชีที่ถูกลบแล้ว'}</p>
        </li>
      ))}
    </ol>
  )
}
