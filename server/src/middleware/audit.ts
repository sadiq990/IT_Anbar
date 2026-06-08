import { Request } from 'express';
import { prisma } from '../lib/prisma.js';

export async function logAudit(
  req: Request,
  action: string,
  entityType: string,
  entityId: string,
  details?: string,
  assetId?: string
) {
  await prisma.auditLog.create({
    data: {
      userId: req.user?.userId,
      assetId,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip,
    },
  });
}
