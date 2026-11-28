import type { ReactElement } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '../api/queries'
import { useAuthStore } from '../stores/authStore'
import { useUiStore } from '../stores/uiStore'

const navClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'menu-active font-semibold' : '')

export function Layout(): ReactElement {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const bookmarkCount = useUiStore((s) => s.bookmarkIds.length)
  const token = useAuthStore((s) => s.token)
  const logout = useAuthStore((s) => s.logout)
  const me = useMe()
  const isAdmin = me.data?.role === 'ADMIN'

  // close an open dropdown after choosing an item (the menu stays open while it has focus)
  const closeMenu = (): void => {
    const active = document.activeElement
    if (active instanceof HTMLElement) active.blur()
  }

  const onLogout = (): void => {
    logout()
    qc.removeQueries({ queryKey: ['me'] })
    qc.removeQueries({ queryKey: ['myVotes'] })
    qc.removeQueries({ queryKey: ['reports', 'mine'] })
    qc.removeQueries({ queryKey: ['stats', 'mine'] })
    void navigate('/')
  }

  const links = (
    <>
      <li>
        <NavLink to="/" end className={navClass}>
          หน้าแรก
        </NavLink>
      </li>
      <li>
        <NavLink to="/reports" end className={navClass}>
          รายการปัญหา
        </NavLink>
      </li>
      <li>
        <NavLink to="/bookmarks" className={navClass}>
          บุ๊กมาร์ก
          {bookmarkCount > 0 && <span className="badge badge-sm badge-secondary">{bookmarkCount}</span>}
        </NavLink>
      </li>
      {token && (
        <li>
          <NavLink to="/my-reports" className={navClass}>
            ปัญหาของฉัน
          </NavLink>
        </li>
      )}
      {isAdmin && (
        <li>
          <NavLink to="/admin" className={navClass}>
            จัดการระบบ
          </NavLink>
        </li>
      )}
    </>
  )

  return (
    <div className="min-h-screen flex flex-col bg-base-200">
      <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100/85 backdrop-blur">
        <div className="navbar max-w-6xl mx-auto px-4">
          <div className="navbar-start">
            {/* DaisyUI dropdowns open on focus. Safari/Firefox on macOS do not focus a <button> when it
                is clicked, so the trigger is a focusable div (tabIndex 0) and the menu has tabIndex -1. */}
            <div className="dropdown lg:hidden">
              <div tabIndex={0} role="button" className="btn btn-ghost btn-square" aria-label="เมนู">
                ☰
              </div>
              <ul
                tabIndex={-1}
                className="menu dropdown-content bg-base-100 rounded-box z-10 mt-3 w-56 p-2 shadow-lg"
                onClick={closeMenu}
              >
                {links}
              </ul>
            </div>
            <Link to="/" className="flex items-center gap-2 text-lg font-bold text-primary">
              <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-content">🏘️</span>
              <span className="hidden sm:inline">JaengWai</span>
            </Link>
          </div>
          <div className="navbar-center hidden lg:flex">
            <ul className="menu menu-horizontal gap-1">{links}</ul>
          </div>
          <div className="navbar-end gap-2">
            <Link to="/reports/new" className="btn btn-secondary btn-sm sm:btn-md">
              ＋ แจ้งปัญหา
            </Link>
            {token ? (
              <div className="dropdown dropdown-end">
                <div
                  tabIndex={0}
                  role="button"
                  className="btn btn-ghost btn-circle avatar placeholder"
                  aria-label="เมนูบัญชีผู้ใช้"
                >
                  <span className="bg-primary text-primary-content w-9 rounded-full grid place-items-center">
                    {me.data?.name.charAt(0) ?? '?'}
                  </span>
                </div>
                <ul
                  tabIndex={-1}
                  className="menu dropdown-content bg-base-100 rounded-box z-10 mt-3 w-52 p-2 shadow-lg"
                  onClick={closeMenu}
                >
                  <li className="menu-title">{me.data?.name}</li>
                  <li>
                    <button type="button" onClick={onLogout}>
                      ออกจากระบบ
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <Link to="/login" className="btn btn-ghost btn-sm sm:btn-md">
                เข้าสู่ระบบ
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6">
        <Outlet />
      </main>
      <footer className="bg-neutral text-neutral-content">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm flex flex-col sm:flex-row justify-between gap-2">
          <span>🏘️ JaengWai — ช่วยกันดูแลชุมชนของเรา</span>
          <span className="opacity-70">CS319 Final Project · Phase 1</span>
        </div>
      </footer>
    </div>
  )
}
