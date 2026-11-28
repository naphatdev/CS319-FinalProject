import type { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../middleware/errorHandler.js';

export interface StatsResponse {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

// One GROUP BY query, shared by the public stats and "my reports" stats.
export async function countByStatus(where: Prisma.ReportWhereInput = {}): Promise<StatsResponse> {
  const grouped = await prisma.report.groupBy({ by: ['status'], where, _count: { _all: true } });
  const count = (s: string): number => grouped.find((g) => g.status === s)?._count._all ?? 0;
  const pending = count('PENDING');
  const inProgress = count('IN_PROGRESS');
  const resolved = count('RESOLVED');
  return { total: pending + inProgress + resolved, pending, inProgress, resolved };
}

export async function getStats(_req: Request, res: Response<StatsResponse>): Promise<void> {
  res.json(await countByStatus());
}

// The owner comes from the verified JWT (req.user), never from the query string.
export async function getMyStats(req: Request, res: Response<StatsResponse>): Promise<void> {
  const authorId = req.user?.id;
  if (authorId === undefined) throw new HttpError(401, 'Authentication required');
  res.json(await countByStatus({ authorId }));
}
