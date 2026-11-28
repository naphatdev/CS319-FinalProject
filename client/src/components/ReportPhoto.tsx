import { useCallback, useState } from 'react'
import type { ReactElement } from 'react'
import { ImageViewer } from './ImageViewer'

interface ReportPhotoProps {
  src: string
  alt: string
  label?: string
  className?: string
  // true = กดที่รูปเพื่อเปิดดูขนาดเต็ม
  zoomable?: boolean
}

// <img> that disappears instead of showing a broken-image icon when the file cannot load.
export function ReportPhoto({ src, alt, label, className = '', zoomable = false }: ReportPhotoProps): ReactElement | null {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  if (failedSrc === src) return null

  const img = (
    <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />
  )
  return (
    <>
      <figure className={`group relative overflow-hidden rounded-box ${className}`}>
        {zoomable ? (
          <button
            type="button"
            className="block h-full w-full cursor-zoom-in"
            aria-label={`ดูรูปขนาดเต็ม: ${label ?? alt}`}
            onClick={() => setOpen(true)}
          >
            {img}
            <span className="badge badge-neutral absolute bottom-2 right-2 opacity-80 shadow transition group-hover:opacity-100">
              🔍 กดเพื่อดูรูป
            </span>
          </button>
        ) : (
          img
        )}
        {label && (
          <figcaption className="badge badge-neutral pointer-events-none absolute top-2 left-2 shadow">{label}</figcaption>
        )}
      </figure>
      {open && <ImageViewer src={src} alt={alt} label={label} onClose={close} />}
    </>
  )
}
