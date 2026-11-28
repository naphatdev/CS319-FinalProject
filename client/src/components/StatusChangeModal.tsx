import { useState } from 'react'
import type { FormEvent, ReactElement } from 'react'
import { useChangeStatus, useUploadImage } from '../api/queries'
import type { Report, ReportStatus } from '../types'
import { ErrorAlert } from './Feedback'
import { ImagePicker } from './ImagePicker'
import { StatusBadge, statusMap } from './StatusBadge'

const placeholders: Record<ReportStatus, string> = {
  PENDING: 'เช่น ส่งเรื่องกลับไปรอตรวจสอบอีกครั้ง',
  IN_PROGRESS: 'เช่น ประสานทีมช่างเข้าตรวจสอบแล้ว',
  RESOLVED: 'เช่น เปลี่ยนหลอดไฟเรียบร้อย',
}

interface StatusChangeModalProps {
  report: Report
  status: ReportStatus
  onClose: () => void
  onSaved: (message: string) => void
}

// Admin dialog: new status + short message (+ optional "after fix" photo when RESOLVED).
export function StatusChangeModal({ report, status, onClose, onSaved }: StatusChangeModalProps): ReactElement {
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const upload = useUploadImage()
  const change = useChangeStatus()
  const busy = upload.isPending || change.isPending
  const trimmed = message.trim()
  const canSave = trimmed.length >= 2 && !busy

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (!canSave) return
    // 1) upload the photo (reuses POST /api/uploads), 2) PATCH the status with its URL
    let resolvedImageUrl: string | undefined
    if (status === 'RESOLVED' && photo) {
      try {
        resolvedImageUrl = (await upload.mutateAsync(photo)).url
      } catch {
        return
      }
    }
    change.mutate(
      { id: report.id, status, message: trimmed, ...(resolvedImageUrl && { resolvedImageUrl }) },
      {
        onSuccess: () => {
          onSaved(`เปลี่ยนสถานะ "${report.title}" เป็น "${statusMap[status].label}" แล้ว`)
          onClose()
        },
      },
    )
  }

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="status-modal-title">
      <form className="modal-box space-y-4" onSubmit={(e) => void onSubmit(e)}>
        <h3 id="status-modal-title" className="text-lg font-bold">
          เปลี่ยนสถานะรายงาน
        </h3>
        <p className="font-medium">{report.title}</p>
        <div className="flex items-center gap-2">
          <StatusBadge status={report.status} />
          <span aria-hidden>→</span>
          <StatusBadge status={status} />
        </div>
        <label className="form-control w-full">
          <span className="label font-medium">ข้อความอัปเดต *</span>
          <textarea
            className="textarea textarea-bordered w-full"
            placeholder={placeholders[status]}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={2}
            maxLength={300}
            disabled={busy}
          />
          <span className="label text-xs">{trimmed.length}/300 ตัวอักษร</span>
        </label>
        {status === 'RESOLVED' && (
          <ImagePicker label="รูปหลังแก้ไข (ไม่บังคับ, ไม่เกิน 5 MB)" file={photo} onChange={setPhoto} disabled={busy} />
        )}
        {upload.isError && <ErrorAlert message={`อัปโหลดรูปไม่สำเร็จ: ${upload.error.message}`} />}
        {change.isError && <ErrorAlert message={change.error.message} />}
        <div className="modal-action">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            ยกเลิก
          </button>
          <button type="submit" className="btn btn-primary" disabled={!canSave}>
            {busy && <span className="loading loading-spinner loading-sm" />}
            {upload.isPending ? 'กำลังอัปโหลดรูป...' : change.isPending ? 'กำลังบันทึก...' : 'ยืนยัน'}
          </button>
        </div>
      </form>
      <button type="button" className="modal-backdrop" aria-label="ปิด" onClick={busy ? undefined : onClose} />
    </div>
  )
}
