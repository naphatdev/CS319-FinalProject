import type { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../middleware/errorHandler.js';
import { deleteUploadedImage } from '../middleware/upload.js';
import {
  OPEN_STATUSES,
  idParamSchema,
  myReportQuerySchema,
  reportBodySchema,
  reportQuerySchema,
  reportUpdateSchema,
  statusChangeSchema,
} from '../validators/report.js';
import type { ReportSort } from '../validators/report.js';
import { reportDetailInclude, reportInclude } from '../types/index.js';
import type { PaginatedResponse, ReportDetail, ReportWithRelations } from '../types/index.js';


const sortOrder: Record<ReportSort, Prisma.ReportOrderByWithRelationInput[]> = {
  latest: [{ createdAt: 'desc' }, { id: 'desc' }],
  oldest_open: [{ createdAt: 'asc' }, { id: 'asc' }],
  most_votes: [{ votes: { _count: 'desc' } }, { createdAt: 'desc' }, { id: 'desc' }],

  severity: [{ severity: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
};


async function findPage(
  where: Prisma.ReportWhereInput,
  orderBy: Prisma.ReportOrderByWithRelationInput[],
  page: number,
  pageSize: number,
): Promise<PaginatedResponse<ReportWithRelations>> {
  const [total, data] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({ where, include: reportInclude, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
}

export async function listReports(
  req: Request,
  res: Response<PaginatedResponse<ReportWithRelations>>,
): Promise<void> {
  const { search, status, categoryId, sort, page, pageSize } = reportQuerySchema.parse(req.query);
  // "oldest open" only makes sense for unfinished reports
  const statusFilter: Prisma.ReportWhereInput['status'] =
    sort === 'oldest_open' ? (status ?? { in: [...OPEN_STATUSES] }) : status;
  const where: Prisma.ReportWhereInput = {
    ...(statusFilter && { status: statusFilter }),
    ...(categoryId && { categoryId }),
    ...(search && {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };
  res.json(await findPage(where, sortOrder[sort], page, pageSize));
}

// GET /api/me/reports: the owner is the logged-in user from the JWT, not a userId sent by the browser.
export async function listMyReports(
  req: Request,
  res: Response<PaginatedResponse<ReportWithRelations>>,
): Promise<void> {
  const authorId = req.user?.id;
  if (authorId === undefined) throw new HttpError(401, 'Authentication required');
  const { status, page, pageSize } = myReportQuerySchema.parse(req.query);
  const where: Prisma.ReportWhereInput = { authorId, ...(status && { status }) };
  res.json(await findPage(where, sortOrder.latest, page, pageSize));
}

export async function getReport(req: Request, res: Response<ReportDetail>): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const report = await prisma.report.findUnique({ where: { id }, include: reportDetailInclude });
  if (!report) throw new HttpError(404, 'Report not found');
  res.json(report);
}

export async function createReport(req: Request, res: Response<ReportDetail>): Promise<void> {
  const body = reportBodySchema.parse(req.body);
  const authorId = req.user?.id;
  if (authorId === undefined) throw new HttpError(401, 'Authentication required');
  // The report and its first history row are written in ONE statement (all-or-nothing).
  const report = await prisma.report.create({
    data: {
      ...body,
      authorId,
      updates: { create: { status: 'PENDING', message: 'รับแจ้งปัญหา', actorId: authorId } },
    },
    include: reportDetailInclude,
  });
  res.status(201).json(report);
}

// PUT /api/reports/:id (admin): edit text fields only. Status is changed through changeStatus.
export async function updateReport(req: Request, res: Response<ReportWithRelations>): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const body = reportUpdateSchema.parse(req.body);
  const report = await prisma.report.update({ where: { id }, data: body, include: reportInclude });
  res.json(report);
}

// PATCH /api/reports/:id/status (admin): new status + short message (+ optional "after fix" photo).
export async function changeStatus(req: Request, res: Response<ReportDetail>): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { status, message, resolvedImageUrl } = statusChangeSchema.parse(req.body);
  const actorId = req.user?.id;
  if (actorId === undefined) throw new HttpError(401, 'Authentication required');

  const current = await prisma.report.findUnique({ where: { id }, select: { status: true, resolvedImageUrl: true } });
  if (!current) throw new HttpError(404, 'Report not found');
  if (current.status === status) throw new HttpError(409, 'Report already has this status');

  // $transaction: the history row and the new status are saved together or not at all.
  // The history row is created first so the returned report already includes it.
  const [, report] = await prisma.$transaction([
    prisma.reportUpdate.create({ data: { reportId: id, actorId, status, message } }),
    prisma.report.update({
      where: { id },
      data: { status, ...(resolvedImageUrl && { resolvedImageUrl }) },
      include: reportDetailInclude,
    }),
  ]);
  // a new "after fix" photo replaces the old one: remove the old file only after the DB commit
  if (resolvedImageUrl && current.resolvedImageUrl !== resolvedImageUrl) {
    await deleteUploadedImage(current.resolvedImageUrl);
  }
  res.json(report);
}

export async function deleteReport(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const report = await prisma.report.delete({ where: { id } });
  await deleteUploadedImage(report.imageUrl);
  await deleteUploadedImage(report.resolvedImageUrl);
  res.status(204).send();
}
