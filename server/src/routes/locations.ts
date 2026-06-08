import { Router } from 'express';
import { z } from 'zod';
import { LocationType } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, canManage } from '../middleware/auth.js';
import { logAudit } from '../middleware/audit.js';
import { paramId } from '../utils/params.js';

const router = Router();

const locationSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  type: z.nativeEnum(LocationType),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  country: z.string().optional(),
  description: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

router.get('/', authenticate, async (req, res) => {
  const locations = await prisma.location.findMany({
    where: req.query.active === 'false' ? {} : { isActive: true },
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { assets: true } },
    },
  });
  res.json(locations);
});

router.get('/:id', authenticate, async (req, res) => {
  const id = paramId(req);
  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      assets: {
        where: { isArchived: false },
        include: { assignedTo: { select: { firstName: true, lastName: true } } },
      },
      _count: { select: { assets: true } },
    },
  });
  if (!location) return res.status(404).json({ error: 'Location not found' });

  const transferHistory = await prisma.transferHistory.findMany({
    where: { OR: [{ toLocationId: id }, { fromLocationId: id }] },
    take: 20,
    orderBy: { transferredAt: 'desc' },
    include: {
      asset: { select: { name: true, assetTag: true } },
      fromLocation: true,
      toLocation: true,
    },
  });

  res.json({ ...location, transferHistory });
});

router.post('/', authenticate, async (req, res) => {
  if (!canManage(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = locationSchema.parse(req.body);
    const location = await prisma.location.create({ data });
    await logAudit(req, 'CREATE', 'Location', location.id, `Created location ${location.name}`);
    res.status(201).json(location);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to create location' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  if (!canManage(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = locationSchema.partial().parse(req.body);
    const location = await prisma.location.update({
      where: { id: paramId(req) },
      data,
    });
    await logAudit(req, 'UPDATE', 'Location', location.id, `Updated location ${location.name}`);
    res.json(location);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to update location' });
  }
});

export default router;
