import type { Request, Response } from 'express';
import { HttpError } from '../middleware/errorHandler.js';

export interface UploadResponse {
  url: string;
}

export async function uploadDone(req: Request, res: Response<UploadResponse>): Promise<void> {
  if (!req.file) throw new HttpError(400, 'No image file (use form field "image")');
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
}
