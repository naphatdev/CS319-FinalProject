export type ReportStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED'
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH'

// must match REPORT_SORTS in server/src/validators/report.ts
export type ReportSort = 'latest' | 'oldest_open' | 'most_votes' | 'severity'

export interface Category {
  id: number
  name: string
  icon: string
}

export interface Report {
  id: number
  title: string
  description: string
  location: string
  status: ReportStatus
  severity: Severity
  imageUrl: string | null
  resolvedImageUrl: string | null
  createdAt: string
  updatedAt: string
  categoryId: number
  authorId: number
  category: Category
  author: { id: number; name: string }
  _count: { votes: number }
}

// one step in the progress timeline (table ReportUpdate)
export interface ReportUpdate {
  id: number
  status: ReportStatus
  message: string
  createdAt: string
  actor: { id: number; name: string } | null
}

// GET /api/reports/:id returns the report plus its timeline, oldest first
export interface ReportDetail extends Report {
  updates: ReportUpdate[]
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: { total: number; page: number; pageSize: number; totalPages: number }
}

export interface Stats {
  total: number
  pending: number
  inProgress: number
  resolved: number
}

export type Role = 'USER' | 'ADMIN'

export interface User {
  id: number
  name: string
  email: string
  role: Role
}

export interface AuthResponse {
  token: string
  user: User
}

export interface VoteResponse {
  voted: boolean
  votes: number
}

export interface ReportFilters {
  search: string
  status: ReportStatus | ''
  categoryId: number | null
  sort: ReportSort
  page: number
}

export interface MyReportFilters {
  status: ReportStatus | ''
  page: number
}

export type RequestState = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface StatusRequest {
  id: number
  reportId: number
  status: ReportStatus
  message: string
  imageUrl: string | null // บังคับแนบตั้งแต่คำขอใหม่ แต่คำขอเก่าอาจไม่มีรูป
  state: RequestState
  createdAt: string
  report: Pick<Report, 'id' | 'title' | 'status' | 'location' | 'severity' | 'imageUrl' | 'createdAt'> & {
    category: Pick<Category, 'name' | 'icon'>
  }
  requester: { id: number; name: string }
}

// GET /api/status-requests/reports : 1 แถว = 1 ปัญหาที่มีคำขอค้าง
export interface RequestedReport
  extends Pick<Report, 'id' | 'title' | 'status' | 'location' | 'severity' | 'imageUrl' | 'createdAt' | 'category'> {
  pendingCount: number
  lastRequestAt: string | null
}

export interface RequestedReportFilters {
  search: string
  categoryId: number | ''
}
