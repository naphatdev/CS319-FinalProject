import type { ReactElement } from 'react'
import { Outlet } from 'react-router'
import { useAuthStore } from '../stores/authStore'
import { LoginPrompt } from './LoginPrompt'

// Pages under this route need a logged-in user.
// (This only hides the page; the API still checks the JWT on every request.)
export function RequireAuth(): ReactElement {
  const token = useAuthStore((s) => s.token)
  if (!token) return <LoginPrompt message="กรุณาเข้าสู่ระบบเพื่อดูปัญหาที่คุณแจ้งไว้" />
  return <Outlet />
}
