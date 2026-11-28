import type { Prisma } from '@prisma/client';

export const reportInclude = {
  category: true,
  author: { select: { id: true, name: true } },
  _count: { select: { votes: true } },
} satisfies Prisma.ReportInclude;

export type ReportWithRelations = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

// detail page = list fields + progress timeline (oldest first) with the actor's name
export const reportDetailInclude = {
  ...reportInclude,
  updates: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: { actor: { select: { id: true, name: true } } },
  },
} satisfies Prisma.ReportInclude;

export type ReportDetail = Prisma.ReportGetPayload<{ include: typeof reportDetailInclude }>;

export interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; pageSize: number; totalPages: number };
}

export interface ErrorResponse {
  error: string;
  details?: unknown;
}
