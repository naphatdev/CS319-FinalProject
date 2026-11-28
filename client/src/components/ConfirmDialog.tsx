import { useEffect } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { ErrorAlert } from './Feedback'

interface ConfirmDialogProps {
  title: string
  children: ReactNode
  confirmLabel: string
  // "danger" = red button for actions that cannot be undone (e.g. delete)
  tone?: 'danger' | 'primary'
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

// In-page popup (DaisyUI modal) used instead of the browser's window.confirm().
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  tone = 'primary',
  busy = false,
  error = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): ReactElement {
  // Esc closes the popup (but not while saving)
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div className="modal modal-open" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="modal-box space-y-4">
        <h3 id="confirm-dialog-title" className="text-lg font-bold">
          {title}
        </h3>
        <div>{children}</div>
        {error && <ErrorAlert message={error} />}
        <div className="modal-action">
          {/* focus starts on "cancel" so pressing Enter by accident does not delete */}
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy} autoFocus>
            ยกเลิก
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-error' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy && <span className="loading loading-spinner loading-sm" />}
            {confirmLabel}
          </button>
        </div>
      </div>
      <button type="button" className="modal-backdrop" aria-label="ปิด" onClick={busy ? undefined : onCancel} />
    </div>
  )
}
