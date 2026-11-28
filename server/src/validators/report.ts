import { z } from 'zod';

export const REPORT_STATUSES = ['PENDING', 'IN_PROGRESS', 'RESOLVED'] as const;
// statuses that still need work ("not finished yet")
export const OPEN_STATUSES = ['PENDING', 'IN_PROGRESS'] as const;
export const REPORT_SORTS = ['latest', 'oldest_open', 'most_votes', 'severity'] as const;
export type ReportSort = (typeof REPORT_SORTS)[number];

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

// full http(s) URL, a file uploaded through POST /api/uploads, or a seed image in client/public/images
const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^(https?:\/\/|\/uploads\/|\/images\/)/, 'imageUrl must be an http(s) URL or an /uploads/ path');

// the "after fix" photo must be a file that was uploaded to this server
const uploadedImageSchema = z
  .string()
  .trim()
  .regex(/^\/uploads\/[\w.-]+$/, 'resolvedImageUrl must come from POST /api/uploads');

// No "status" here: a new report always starts as PENDING, and status only
// changes through PATCH /api/reports/:id/status (which also writes history).
export const reportBodySchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(5).max(2000),
  location: z.string().trim().min(2).max(200),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  imageUrl: imageUrlSchema.nullable().optional(),
  categoryId: z.number().int().positive(),
});

export const reportUpdateSchema = reportBodySchema.partial();

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(9),
};

export const reportQuerySchema = z
  .object({
    search: z.string().trim().optional(),
    status: z.enum(REPORT_STATUSES).optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    sort: z.enum(REPORT_SORTS).default('latest'),
    ...pagination,
  })
  .refine((q) => !(q.sort === 'oldest_open' && q.status === 'RESOLVED'), {
    message: 'sort=oldest_open only lists unresolved reports',
    path: ['status'],
  });

export const myReportQuerySchema = z.object({
  status: z.enum(REPORT_STATUSES).optional(),
  ...pagination,
});

export const statusChangeSchema = z
  .object({
    status: z.enum(REPORT_STATUSES),
    message: z.string().trim().min(2).max(300),
    resolvedImageUrl: uploadedImageSchema.optional(),
  })
  .refine((b) => b.resolvedImageUrl === undefined || b.status === 'RESOLVED', {
    message: 'resolvedImageUrl is only allowed when status is RESOLVED',
    path: ['resolvedImageUrl'],
  });


export const statusRequestSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  message: z.string().trim().min(5).max(500),
  // ต้องแนบรูปทุกครั้ง เพื่อให้แอดมินมีหลักฐานก่อนอนุมัติ
  imageUrl: uploadedImageSchema,
});

export const reviewRequestSchema = z.object({
  approve: z.boolean(),
});

// GET /api/status-requests?reportId= : คำขอที่รอตรวจ (เฉพาะปัญหาเดียวได้)
export const pendingRequestQuerySchema = z.object({
  reportId: z.coerce.number().int().positive().optional(),
});

// GET /api/status-requests/reports : ปัญหาที่มีคำขอค้าง ค้นหาด้วยคำ/หมวดหมู่ได้
export const requestedReportQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});
