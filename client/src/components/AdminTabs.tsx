import type { ReactElement } from 'react'
import { NavLink } from 'react-router'
import { useRequestedReports } from '../api/queries'

const tabClass = ({ isActive }: { isActive: boolean }): string =>
  `tab gap-2 ${isActive ? 'tab-active font-semibold' : ''}`

// แท็บสลับหน้าในส่วนจัดการระบบ: จัดการรายงาน | รายงานสถานะ
export function AdminTabs(): ReactElement {
  // ใช้ query เดียวกับหน้า "รายงานสถานะ" (ไม่มีตัวกรอง) -> แชร์ cache ไม่ยิงซ้ำ
  const requested = useRequestedReports()
  const count = requested.data?.length ?? 0

  return (
    <nav role="tablist" aria-label="เมนูผู้ดูแลระบบ" className="tabs tabs-box bg-base-100 w-fit">
      <NavLink to="/admin" end role="tab" className={tabClass}>
        🗂️ จัดการรายงาน
      </NavLink>
      <NavLink to="/admin/requests" role="tab" className={tabClass}>
        📝 รายงานสถานะ
        {count > 0 && (
          <span className="badge badge-warning badge-sm" aria-label={`${count} ปัญหารอตรวจ`}>
            {count}
          </span>
        )}
      </NavLink>
    </nav>
  )
}
