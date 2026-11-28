import { useEffect } from 'react'
import type { ReactElement } from 'react'

interface ImageViewerProps {
  src: string
  alt: string
  label?: string
  onClose: () => void
}

// popup แสดงรูปขนาดเต็ม: กดพื้นหลัง, ปุ่ม ✕ หรือ Esc เพื่อปิด
export function ImageViewer({ src, alt, label, onClose }: ImageViewerProps): ReactElement {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label={label ?? alt}>
      <div className="modal-box max-w-5xl w-11/12 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="font-semibold">{label ?? alt}</span>
          <button type="button" className="btn btn-sm btn-circle btn-ghost" aria-label="ปิดรูป" onClick={onClose} autoFocus>
            ✕
          </button>
        </div>
        <img src={src} alt={alt} className="max-h-[78vh] w-full rounded-box object-contain bg-base-200" />
        <div className="mt-2 text-right">
          <a href={src} target="_blank" rel="noreferrer" className="link text-sm">
            เปิดรูปในแท็บใหม่ ↗
          </a>
        </div>
      </div>
      <button type="button" className="modal-backdrop" aria-label="ปิด" onClick={onClose} />
    </div>
  )
}
