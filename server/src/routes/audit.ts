import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, authorize('SUPER_ADMIN', 'INVENTORY_MANAGER'), async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 30));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (req.query.entityType) where.entityType = String(req.query.entityType);
  if (req.query.action) where.action = String(req.query.action);
  if (req.query.assetId) where.assetId = String(req.query.assetId);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        asset: { select: { name: true, assetTag: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  res.json({ logs, total, page, limit, totalPages: Math.ceil(total / limit) });
});

export default router;
