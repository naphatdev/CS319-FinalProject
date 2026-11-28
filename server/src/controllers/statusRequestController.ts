import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../middleware/errorHandler.js';
import { deleteUploadedImage } from '../middleware/upload.js';
import {
  REPORT_STATUSES,
  idParamSchema,
  pendingRequestQuerySchema,
  requestedReportQuerySchema,
  reviewRequestSchema,
  statusRequestSchema,
} from '../validators/report.js';

const requestInclude = {
  // ข้อมูลรายงานพอให้แอดมินรู้ว่าเป็นปัญหาไหน โดยไม่ต้องเปิดหน้ารายละเอียด
  report: {
    select: {
      id: true,
      title: true,
      status: true,
      location: true,
      severity: true,
      imageUrl: true,
      createdAt: true,
      category: { select: { name: true, icon: true } },
    },
  },
  requester: { select: { id: true, name: true } },
} as const;

// POST /api/reports/:id/status-requests (สมาชิก)
export async function createStatusRequest(req: Request, res: Response): Promise<void> {
  const { id: reportId } = idParamSchema.parse(req.params);
  const body = statusRequestSchema.parse(req.body);
  const requesterId = req.user?.id;
  if (requesterId === undefined) throw new HttpError(401, 'Authentication required');

  const report = await prisma.report.findUnique({ where: { id: reportId }, select: { status: true } });
  if (!report) throw new HttpError(404, 'Report not found');
  if (report.status === body.status) throw new HttpError(409, 'Report already has this status');

  // กันสแปม: 1 คน มีคำขอค้างได้ 1 อันต่อ 1 รายงาน
  const dup = await prisma.statusRequest.findFirst({ where: { reportId, requesterId, state: 'PENDING' } });
  if (dup) throw new HttpError(409, 'You already have a pending request for this report');

  const created = await prisma.statusRequest.create({
    data: { reportId, requesterId, ...body },
    include: requestInclude,
  });
  res.status(201).json(created);
}

// GET /api/status-requests/reports (แอดมิน): ปัญหาที่มีคำขอค้าง 1 การ์ดต่อ 1 ปัญหา
// ปัญหาที่ไม่มีคำขอค้างแล้วจะไม่อยู่ในรายการนี้
export async function listRequestedReports(req: Request, res: Response): Promise<void> {
  const { search, categoryId } = requestedReportQuerySchema.parse(req.query);
  const pending = { state: 'PENDING' } as const;
  const reports = await prisma.report.findMany({
    where: {
      statusRequests: { some: pending },
      ...(categoryId && { categoryId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
    },
    select: {
      id: true,
      title: true,
      status: true,
      location: true,
      severity: true,
      imageUrl: true,
      createdAt: true,
      category: { select: { id: true, name: true, icon: true } },
      _count: { select: { statusRequests: { where: pending } } },
      // คำขอล่าสุด 1 อัน ใช้โชว์ "แจ้งล่าสุดเมื่อ"
      statusRequests: { where: pending, orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
    },
  });

  const list = reports
    .map(({ _count, statusRequests, ...report }) => ({
      ...report,
      pendingCount: _count.statusRequests,
      lastRequestAt: statusRequests[0]?.createdAt ?? null,
    }))
    // แจ้งมามากสุดขึ้นก่อน เท่ากันให้คำขอล่าสุดขึ้นก่อน
    .sort(
      (a, b) =>
        b.pendingCount - a.pendingCount ||
        (b.lastRequestAt?.getTime() ?? 0) - (a.lastRequestAt?.getTime() ?? 0) ||
        b.id - a.id,
    );
  res.json(list);
}

// GET /api/status-requests?reportId= (แอดมิน): คำขอที่รอตรวจ เก่าสุดก่อน
export async function listPendingRequests(req: Request, res: Response): Promise<void> {
  const { reportId } = pendingRequestQuerySchema.parse(req.query);
  const list = await prisma.statusRequest.findMany({
    where: { state: 'PENDING', ...(reportId && { reportId }) },
    include: requestInclude,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  res.json(list);
}

// PATCH /api/status-requests/:id (แอดมิน): { approve: true | false }
export async function reviewStatusRequest(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { approve } = reviewRequestSchema.parse(req.body);
  const reviewerId = req.user?.id;
  if (reviewerId === undefined) throw new HttpError(401, 'Authentication required');

  const request = await prisma.statusRequest.findUnique({
    where: { id },
    include: { report: { select: { status: true, resolvedImageUrl: true } } },
  });
  if (!request) throw new HttpError(404, 'Request not found');
  if (request.state !== 'PENDING') throw new HttpError(409, 'Request already reviewed');

  const reviewed = { reviewerId, reviewedAt: new Date() };

  if (!approve) {
    await prisma.statusRequest.update({ where: { id }, data: { state: 'REJECTED', ...reviewed } });
    res.status(204).send();
    return;
  }

  // สถานะอาจถูกเปลี่ยนไปแล้วระหว่างรอ
  if (request.report.status === request.status) throw new HttpError(409, 'Report already has this status');

  // รูปของสมาชิกใช้เป็น "รูปหลังแก้ไข" เฉพาะตอน RESOLVED
  const newPhoto = request.status === 'RESOLVED' ? request.imageUrl : null;

  // คำขออื่นที่ค้างของปัญหาเดียวกัน: ลบเฉพาะอันที่ไม่ได้ไปไกลกว่าสถานะที่อนุมัติ
  // เช่น อนุมัติ "กำลังแก้ไข" -> คำขอ "แก้ไขแล้ว" ยังอยู่ให้แอดมินอนุมัติต่อ
  const approvedRank = REPORT_STATUSES.indexOf(request.status);
  const outdated = REPORT_STATUSES.filter((_, i) => i <= approvedRank);
  const others = await prisma.statusRequest.findMany({
    where: { reportId: request.reportId, state: 'PENDING', id: { not: id }, status: { in: outdated } },
    select: { id: true, imageUrl: true },
  });

  // ทุกคำสั่งสำเร็จพร้อมกันหรือไม่สำเร็จเลย
  await prisma.$transaction([
    prisma.reportUpdate.create({
      data: {
        reportId: request.reportId,
        actorId: request.requesterId, // timeline แสดงชื่อสมาชิกที่แจ้ง
        status: request.status,
        message: request.message,
      },
    }),
    prisma.report.update({
      where: { id: request.reportId },
      data: { status: request.status, ...(newPhoto && { resolvedImageUrl: newPhoto }) },
    }),
    prisma.statusRequest.update({ where: { id }, data: { state: 'APPROVED', ...reviewed } }),
    prisma.statusRequest.deleteMany({ where: { id: { in: others.map((o) => o.id) } } }),
  ]);
  await Promise.all(others.map((o) => deleteUploadedImage(o.imageUrl)));

  if (newPhoto && request.report.resolvedImageUrl !== newPhoto) {
    await deleteUploadedImage(request.report.resolvedImageUrl);
  }
  res.status(204).send();
}