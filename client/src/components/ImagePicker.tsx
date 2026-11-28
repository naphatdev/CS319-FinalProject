import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, ReactElement } from 'react'
import { IMAGE_TYPES, validateImage } from '../utils/image'

interface ImagePickerProps {
  label: string
  file: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
}

// File input + preview + remove button. Used by the report form and the admin "resolved" photo.
// It only keeps the File in the browser; uploading happens when the form is submitted.
export function ImagePicker({ label, file, onChange, disabled = false }: ImagePickerProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])

  // free the temporary blob: URL when the preview changes or the component unmounts
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const clear = (): void => {
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const onPick = (e: ChangeEvent<HTMLInputElement>): void => {
    const picked = e.target.files?.[0] ?? null
    const problem = picked ? validateImage(picked) : null
    if (problem) {
      setError(problem)
      clear()
      return
    }
    setError(null)
    onChange(picked)
  }

  return (
    <fieldset>
      <legend className="label font-medium">{label}</legend>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="file-input file-input-bordered w-full"
        onChange={onPick}
        disabled={disabled}
      />
      {error && <p className="mt-1 text-sm text-error">{error}</p>}
      {preview && (
        <div className="relative mt-3">
          <img
            src={preview}
            alt="ตัวอย่างรูปที่เลือก"
            className="w-full max-h-72 object-cover rounded-box border border-base-300"
          />
          <button
            type="button"
            className="btn btn-sm btn-circle absolute top-2 right-2"
            aria-label="นำรูปออก"
            onClick={clear}
            disabled={disabled}
          >
            ✕
          </button>
        </div>
      )}
    </fieldset>
  )
}
