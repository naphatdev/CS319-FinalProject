import { useState } from 'react'
import type { FormEvent, ReactElement } from 'react'
import { useCreateStatusRequest, useUploadImage } from '../api/queries'
import type { Report, ReportStatus } from '../types'
import { ErrorAlert } from './Feedback'
import { ImagePicker } from './ImagePicker'
import { StatusBadge, statusMap } from './StatusBadge'

const ALL_STATUSES: ReportStatus[] = ['PENDING', 'IN_PROGRESS', 'RESOLVED']

interface RequestStatusModalProps {
  report: Report
  onClose: () => void
  onSent: () => void
}

// สมาชิกเสนอสถานะใหม่ + รายละเอียด + รูป -> รอแอดมินอนุมัติ
export function RequestStatusModal({ report, onClose, onSent }: RequestStatusModalProps): ReactElement {
  const choices = ALL_STATUSES.filter((s) => s !== report.status)
  const [status, setStatus] = useState<ReportStatus>(choices[0])
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const upload = useUploadImage()
  const send = useCreateStatusRequest()
  const busy = upload.isPending || send.isPending
  const trimmed = message.trim()
  const canSave = trimmed.length >= 5 && photo !== null && !busy

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (!canSave || !photo) return
    // 1) อัปโหลดรูปก่อน 2) ส่งคำขอพร้อม URL (รูปบังคับ)
    let imageUrl: string
    try {
      imageUrl = (await upload.mutateAsync(photo)).url
    } catch {
      return
    }
    send.mutate(
      { reportId: report.id, status, message: trimmed, imageUrl },
      {
        onSuccess: () => {
          onSent()
          onClose()
        },
      },
    )
  }

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="request-modal-title">
      <form className="modal-box space-y-4" onSubmit={(e) => void onSubmit(e)}>
        <h3 id="request-modal-title" className="text-lg font-bold">
          แจ้งเปลี่ยนสถานะ
        </h3>
        <p className="text-sm text-base-content/70">คำขอจะถูกส่งให้ผู้ดูแลระบบตรวจสอบก่อน</p>
        <div className="flex items-center gap-2">
          <StatusBadge status={report.status} />
          <span aria-hidden>→</span>
          <select
            className="select select-bordered select-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReportStatus)}
            disabled={busy}
          >
            {choices.map((s) => (
              <option key={s} value={s}>
                {statusMap[s].label}
              </option>
            ))}
          </select>
        </div>
        <label className="form-control w-full">
          <span className="label font-medium">รายละเอียด *</span>
          <textarea
            className="textarea textarea-bordered w-full"
            placeholder="เช่น เห็นช่างมาซ่อมแล้วเมื่อเช้านี้"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={5}
            maxLength={500}
            disabled={busy}
          />
          <span className="label text-xs">{trimmed.length}/500 ตัวอักษร</span>
        </label>
        <ImagePicker label="รูปประกอบ * (ต้องแนบ, ไม่เกิน 5 MB)" file={photo} onChange={setPhoto} disabled={busy} />
        {!photo && <p className="text-xs text-base-content/60">แนบรูปที่เห็นสภาพปัจจุบัน เพื่อให้ผู้ดูแลระบบใช้ยืนยันได้</p>}
        {upload.isError && <ErrorAlert message={`อัปโหลดรูปไม่สำเร็จ: ${upload.error.message}`} />}
        {send.isError && <ErrorAlert message={send.error.message} />}
        <div className="modal-action">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            ยกเลิก
          </button>
          <button type="submit" className="btn btn-primary" disabled={!canSave}>
            {busy && <span className="loading loading-spinner loading-sm" />}
            {upload.isPending ? 'กำลังอัปโหลดรูป...' : send.isPending ? 'กำลังส่ง...' : 'ส่งคำขอ'}
          </button>
        </div>
      </form>
      <button type="button" className="modal-backdrop" aria-label="ปิด" onClick={busy ? undefined : onClose} />
    </div>
  )
}