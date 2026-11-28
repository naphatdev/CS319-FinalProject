const DAY_MS = 24 * 60 * 60 * 1000

// whole days between the report date and now (used for "ค้างมาแล้ว N วัน")
export function daysSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS))
}

export function formatThaiDateTime(iso: string): string {
  return new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
}
