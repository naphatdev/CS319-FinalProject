import type { ReactElement } from 'react'
import type { ReportStatus, StatusRequest } from '../types'
import { formatThaiDateTime } from '../utils/date'
import { ReportPhoto } from './ReportPhoto'
import { StatusBadge } from './StatusBadge'

// สีขอบซ้ายของการ์ด = สถานะที่สมาชิกขอเปลี่ยนไป
const targetBorder: Record<ReportStatus, string> = {
  PENDING: 'border-l-amber-400',
  IN_PROGRESS: 'border-l-sky-600',
  RESOLVED: 'border-l-emerald-600',
}

interface RequestCardProps {
  request: StatusRequest
  index: number
  busy: boolean
  locked: boolean
  onDecide: (approve: boolean) => void
}

// คำขอเปลี่ยนสถานะ 1 อัน: เปลี่ยนจากอะไรเป็นอะไร + รูปเดิมเทียบรูปใหม่ + ข้อความ + ปุ่มตัดสิน
export function RequestCard({ request: r, index, busy, locked, onDecide }: RequestCardProps): ReactElement {
  const report = r.report
  return (
    <article
      className={`card bg-base-100 border border-base-300 border-l-8 shadow-sm ${targetBorder[r.status]}`}
      aria-label={`คำขอที่ ${index} จาก ${r.requester.name}`}
    >
      <div className="card-body gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-box bg-base-200 px-4 py-2">
            <span className="text-sm text-base-content/70">ขอเปลี่ยนสถานะ</span>
            <StatusBadge status={report.status} />
            <span aria-hidden className="text-lg font-bold">
              →
            </span>
            <span className="sr-only">เป็น</span>
            <span className="inline-flex scale-110">
              <StatusBadge status={r.status} />
            </span>
          </div>
          <span className="text-sm text-base-content/60">คำขอที่ {index}</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <PhotoSlot src={report.imageUrl} label="รูปตอนแจ้ง (รายงานเดิม)" alt={`รูปตอนแจ้ง: ${report.title}`} />
          <PhotoSlot src={r.imageUrl} label="รูปจากสมาชิก (ล่าสุด)" alt={`รูปที่ ${r.requester.name} แนบ`} highlight />
        </div>

        <blockquote className="rounded-box border border-base-300 p-3">
          <p className="whitespace-pre-line">{r.message}</p>
          <footer className="mt-2 text-sm text-base-content/60">
            — {r.requester.name} · ส่งเมื่อ {formatThaiDateTime(r.createdAt)}
          </footer>
        </blockquote>

        <div className="card-actions justify-end">
          <button
            type="button"
            className="btn btn-outline btn-error btn-sm"
            disabled={locked}
            onClick={() => onDecide(false)}
          >
            ปฏิเสธ
          </button>
          <button type="button" className="btn btn-success btn-sm" disabled={locked} onClick={() => onDecide(true)}>
            {busy && <span className="loading loading-spinner loading-xs" />}
            อนุมัติ
          </button>
        </div>
      </div>
    </article>
  )
}

interface PhotoSlotProps {
  src: string | null
  label: string
  alt: string
  highlight?: boolean
}

function PhotoSlot({ src, label, alt, highlight = false }: PhotoSlotProps): ReactElement {
  if (!src) {
    return (
      <div className="grid h-44 place-items-center rounded-box border border-dashed border-base-300 text-sm text-base-content/50">
        {label}: ไม่มีรูป
      </div>
    )
  }
  return (
    <ReportPhoto
      src={src}
      alt={alt}
      label={label}
      zoomable
      className={`h-44 border ${highlight ? 'border-2 border-primary' : 'border-base-300'}`}
    />
  )
}
