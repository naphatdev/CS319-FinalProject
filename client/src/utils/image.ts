// Same limits as server/src/middleware/upload.ts (the server checks again; this is only for fast feedback).
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

// returns a Thai error message, or null when the file is OK
export function validateImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'รองรับเฉพาะไฟล์ JPG, PNG, WEBP หรือ GIF'
  if (file.size > MAX_IMAGE_BYTES) return 'ไฟล์ใหญ่เกิน 5 MB'
  return null
}
