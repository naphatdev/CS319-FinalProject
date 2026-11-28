import type { ReactElement } from 'react'
import { Link, useLocation } from 'react-router'

// Shown instead of a protected page when nobody is logged in.
// "from" tells the login page where to come back to after a successful login.
export function LoginPrompt({ message }: { message: string }): ReactElement {
  const location = useLocation()
  return (
    <div className="card bg-base-100 border border-base-300 max-w-lg mx-auto">
      <div className="card-body items-center text-center gap-3">
        <span className="text-5xl">🔐</span>
        <p>{message}</p>
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary">
          เข้าสู่ระบบ
        </Link>
      </div>
    </div>
  )
}
