import type { ReactElement } from 'react'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, onChange }: PaginationProps): ReactElement {
  return (
    <div className="join flex justify-center">
      <button type="button" className="join-item btn" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        «
      </button>
      <span className="join-item btn btn-disabled">
        หน้า {page} / {Math.max(totalPages, 1)}
      </span>
      <button type="button" className="join-item btn" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        »
      </button>
    </div>
  )
}
