import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { http } from './http'
import { useAuthStore } from '../stores/authStore'
import type {
  AuthResponse,
  Category,
  MyReportFilters,
  PaginatedResponse,
  Report,
  ReportDetail,
  ReportFilters,
  ReportStatus,
  RequestedReport,
  RequestedReportFilters,
  Severity,
  Stats,
  StatusRequest,
  User,
  VoteResponse,
} from '../types'

export const PAGE_SIZE = 9

export const queryKeys = {
  reports: (filters: ReportFilters) => ['reports', filters] as const,
  report: (id: number) => ['reports', 'detail', id] as const,
  categories: ['categories'] as const,
  stats: ['stats'] as const,
  me: ['me'] as const,
  myVotes: ['myVotes'] as const,
  // ทุก key ขึ้นต้นด้วย 'statusRequests' -> invalidate ครั้งเดียวรีเฟรชทั้งหมด
  statusRequests: ['statusRequests'] as const,
  pendingRequests: (reportId: number | null) => ['statusRequests', 'pending', reportId] as const,
  requestedReports: (filters: RequestedReportFilters) => ['statusRequests', 'reports', filters] as const,
  // starts with 'reports' / 'stats' so invalidating those prefixes also refreshes "my reports"
  myReports: (token: string | null, filters: MyReportFilters) => ['reports', 'mine', token, filters] as const,
  myStats: (token: string | null) => ['stats', 'mine', token] as const,
}

function buildQuery(filters: ReportFilters, pageSize: number): string {
  const params = new URLSearchParams({ page: String(filters.page), pageSize: String(pageSize) })
  if (filters.search) params.set('search', filters.search)
  if (filters.status) params.set('status', filters.status)
  if (filters.categoryId) params.set('categoryId', String(filters.categoryId))
  if (filters.sort !== 'latest') params.set('sort', filters.sort)
  return params.toString()
}

export function useReports(
  filters: ReportFilters,
  pageSize: number = PAGE_SIZE,
): UseQueryResult<PaginatedResponse<Report>> {
  return useQuery({
    queryKey: [...queryKeys.reports(filters), pageSize],
    queryFn: () => http<PaginatedResponse<Report>>(`/reports?${buildQuery(filters, pageSize)}`),
    placeholderData: keepPreviousData,
  })
}

export function useReport(id: number): UseQueryResult<ReportDetail> {
  return useQuery({
    queryKey: queryKeys.report(id),
    queryFn: () => http<ReportDetail>(`/reports/${id}`),
    enabled: Number.isFinite(id),
  })
}

export function useCategories(): UseQueryResult<Category[]> {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => http<Category[]>('/categories'),
    staleTime: 1000 * 60 * 30,
  })
}

export function useStats(): UseQueryResult<Stats> {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => http<Stats>('/stats'),
  })
}

// ---- my reports (owner comes from the JWT on the server) ----

export function useMyReports(
  filters: MyReportFilters,
  pageSize: number = PAGE_SIZE,
): UseQueryResult<PaginatedResponse<Report>> {
  const token = useAuthStore((s) => s.token)
  const params = new URLSearchParams({ page: String(filters.page), pageSize: String(pageSize) })
  if (filters.status) params.set('status', filters.status)
  return useQuery({
    queryKey: [...queryKeys.myReports(token, filters), pageSize],
    queryFn: () => http<PaginatedResponse<Report>>(`/me/reports?${params.toString()}`),
    enabled: token !== null,
    placeholderData: keepPreviousData,
  })
}

export function useMyStats(): UseQueryResult<Stats> {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: queryKeys.myStats(token),
    queryFn: () => http<Stats>('/me/stats'),
    enabled: token !== null,
  })
}

// ---- auth ----

export function useMe(): UseQueryResult<User> {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: [...queryKeys.me, token],
    queryFn: () => http<User>('/auth/me'),
    enabled: token !== null,
    retry: false,
  })
}

interface Credentials {
  email: string
  password: string
  name?: string
}

export function useAuth(mode: 'login' | 'register'): UseMutationResult<AuthResponse, Error, Credentials> {
  const setToken = useAuthStore((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Credentials) => http<AuthResponse>(`/auth/${mode}`, { method: 'POST', body }),
    onSuccess: (res) => {
      setToken(res.token)
      qc.setQueryData([...queryKeys.me, res.token], res.user)
      void qc.invalidateQueries({ queryKey: queryKeys.myVotes })
    },
  })
}

// ---- votes ----

export function useMyVotes(): UseQueryResult<number[]> {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: [...queryKeys.myVotes, token],
    queryFn: () => http<number[]>('/me/votes'),
    enabled: token !== null,
  })
}

export function useToggleVote(): UseMutationResult<VoteResponse, Error, number> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (reportId: number) => http<VoteResponse>(`/reports/${reportId}/vote`, { method: 'POST' }),
    onSuccess: () => {
      // zero-refresh: refetch every list/detail that shows vote counts
      void qc.invalidateQueries({ queryKey: ['reports'] })
      void qc.invalidateQueries({ queryKey: queryKeys.myVotes })
    },
  })
}

export interface NewReportInput {
  title: string
  description: string
  location: string
  severity: Severity
  categoryId: number
  imageUrl?: string | null
}

// ---- image upload ----

export interface UploadResponse {
  url: string
}

export function useUploadImage(): UseMutationResult<UploadResponse, Error, File> {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('image', file)
      return http<UploadResponse>('/uploads', { method: 'POST', body: form })
    },
  })
}

export function useCreateReport(): UseMutationResult<Report, Error, NewReportInput> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: NewReportInput) => http<Report>('/reports', { method: 'POST', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reports'] })
      void qc.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

// ---- admin ----

export interface StatusChangeInput {
  id: number
  status: ReportStatus
  message: string
  resolvedImageUrl?: string
}

// PATCH /api/reports/:id/status: the server saves the new status and a history row in one transaction
export function useChangeStatus(): UseMutationResult<ReportDetail, Error, StatusChangeInput> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => http<ReportDetail>(`/reports/${id}/status`, { method: 'PATCH', body }),
    onSuccess: () => {
      // ['reports'] covers lists, details and "my reports"; ['stats'] covers both stats
      void qc.invalidateQueries({ queryKey: ['reports'] })
      void qc.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export function useDeleteReport(): UseMutationResult<void, Error, number> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => http<void>(`/reports/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reports'] })
      void qc.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}




export interface StatusRequestInput {
  reportId: number
  status: ReportStatus
  message: string
  imageUrl: string
}

export function useCreateStatusRequest(): UseMutationResult<StatusRequest, Error, StatusRequestInput> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ reportId, ...body }) =>
      http<StatusRequest>(`/reports/${reportId}/status-requests`, { method: 'POST', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.statusRequests })
    },
  })
}

// reportId = null -> คำขอค้างทั้งหมด
export function usePendingRequests(reportId: number | null = null): UseQueryResult<StatusRequest[]> {
  return useQuery({
    queryKey: queryKeys.pendingRequests(reportId),
    queryFn: () => http<StatusRequest[]>(`/status-requests${reportId ? `?reportId=${reportId}` : ''}`),
  })
}

export const noRequestFilters: RequestedReportFilters = { search: '', categoryId: '' }

// ปัญหาที่มีคำขอเปลี่ยนสถานะค้าง (หน้า "รายงานสถานะ" ของแอดมิน)
export function useRequestedReports(
  filters: RequestedReportFilters = noRequestFilters,
): UseQueryResult<RequestedReport[]> {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: queryKeys.requestedReports(filters),
    queryFn: () => {
      const params = new URLSearchParams()
      if (filters.search) params.set('search', filters.search)
      if (filters.categoryId) params.set('categoryId', String(filters.categoryId))
      const qs = params.toString()
      return http<RequestedReport[]>(`/status-requests/reports${qs ? `?${qs}` : ''}`)
    },
    enabled: !!token,
    placeholderData: keepPreviousData,
  })
}

export function useReviewRequest(): UseMutationResult<void, Error, { id: number; approve: boolean }> {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, approve }) => http<void>(`/status-requests/${id}`, { method: 'PATCH', body: { approve } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.statusRequests })
      // อนุมัติแล้วสถานะเปลี่ยน -> รีเฟรชรายการ/รายละเอียด/สถิติ
      void qc.invalidateQueries({ queryKey: ['reports'] })
      void qc.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}