import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/stats', authenticate, async (_req, res) => {
  const [total, available, assigned, underRepair, retired, byCategory, byLocation, byStatus, recentActivity] =
    await Promise.all([
      prisma.asset.count({ where: { isArchived: false } }),
      prisma.asset.count({ where: { status: 'AVAILABLE', isArchived: false } }),
      prisma.asset.count({ where: { status: { in: ['ASSIGNED', 'IN_USE'] }, isArchived: false } }),
      prisma.asset.count({ where: { status: 'UNDER_MAINTENANCE', isArchived: false } }),
      prisma.asset.count({ where: { status: 'RETIRED', isArchived: false } }),
      prisma.asset.groupBy({
        by: ['category'],
        where: { isArchived: false },
        _count: true,
      }),
      prisma.asset.groupBy({
        by: ['locationId'],
        where: { isArchived: false },
        _count: true,
      }),
      prisma.asset.groupBy({
        by: ['status'],
        where: { isArchived: false },
        _count: true,
      }),
      prisma.auditLog.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          asset: { select: { name: true, assetTag: true } },
        },
      }),
    ]);

  const locations = await prisma.location.findMany({
    where: { id: { in: byLocation.map((l) => l.locationId) } },
    select: { id: true, name: true },
  });
  const locationMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));

  res.json({
    kpis: { total, available, assigned, underRepair, retired },
    charts: {
      byCategory: byCategory.map((c) => ({ name: c.category, value: c._count })),
      byLocation: byLocation.map((l) => ({
        name: locationMap[l.locationId] || 'Unknown',
        value: l._count,
      })),
      byStatus: byStatus.map((s) => ({ name: s.status, value: s._count })),
    },
    recentActivity,
  });
});

router.get('/search', authenticate, async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q || q.length < 2) {
    return res.json({ assets: [], repeaters: [], locations: [] });
  }

  const [assets, repeaters, locations] = await Promise.all([
    prisma.asset.findMany({
      where: {
        isArchived: false,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { assetTag: { contains: q, mode: 'insensitive' } },
          { serialNumber: { contains: q, mode: 'insensitive' } },
          { brand: { contains: q, mode: 'insensitive' } },
          { model: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 10,
      include: { location: { select: { name: true } } },
    }),
    prisma.repeater.findMany({
      where: {
        OR: [
          { siteCode: { contains: q, mode: 'insensitive' } },
          { installationSite: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      include: { asset: { select: { name: true, assetTag: true } } },
    }),
    prisma.location.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
    }),
  ]);

  res.json({ assets, repeaters, locations });
});

export default router;
