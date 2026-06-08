import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, canWrite } from '../middleware/auth.js';
import { logAudit } from '../middleware/audit.js';
import { paramId } from '../utils/params.js';

const router = Router();

const repeaterSchema = z.object({
  assetId: z.string().min(1),
  signalStrength: z.number().min(0).max(100).optional().nullable(),
  installationSite: z.string().min(1),
  coverageArea: z.string().optional().nullable(),
  siteCode: z.string().min(1),
  lastInspectionDate: z.string().optional().nullable(),
  assignedTechnicianId: z.string().optional().nullable(),
});

const maintenanceSchema = z.object({
  description: z.string().min(1),
  notes: z.string().optional().nullable(),
  performedAt: z.string().optional(),
});

router.get('/', authenticate, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (req.query.search) {
    const q = String(req.query.search);
    where.OR = [
      { siteCode: { contains: q, mode: 'insensitive' } },
      { installationSite: { contains: q, mode: 'insensitive' } },
      { asset: { name: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const [repeaters, total] = await Promise.all([
    prisma.repeater.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        asset: { include: { location: true, photos: true } },
        assignedTechnician: { select: { id: true, firstName: true, lastName: true } },
        maintenanceHistory: { take: 3, orderBy: { performedAt: 'desc' } },
      },
    }),
    prisma.repeater.count({ where }),
  ]);

  res.json({ repeaters, total, page, limit, totalPages: Math.ceil(total / limit) });
});

router.get('/:id', authenticate, async (req, res) => {
  const repeater = await prisma.repeater.findUnique({
    where: { id: paramId(req) },
    include: {
      asset: { include: { location: true, photos: true, changeHistory: true } },
      assignedTechnician: true,
      maintenanceHistory: {
        orderBy: { performedAt: 'desc' },
        include: { technician: { select: { firstName: true, lastName: true } } },
      },
    },
  });
  if (!repeater) return res.status(404).json({ error: 'Repeater not found' });
  res.json(repeater);
});

router.post('/', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = repeaterSchema.parse(req.body);
    const repeater = await prisma.repeater.create({
      data: {
        ...data,
        lastInspectionDate: data.lastInspectionDate ? new Date(data.lastInspectionDate) : null,
      },
      include: { asset: true, assignedTechnician: true },
    });
    await logAudit(req, 'CREATE', 'Repeater', repeater.id, `Created repeater ${repeater.siteCode}`);
    res.status(201).json(repeater);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to create repeater' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = repeaterSchema.partial().parse(req.body);
    const repeater = await prisma.repeater.update({
      where: { id: paramId(req) },
      data: {
        ...data,
        lastInspectionDate: data.lastInspectionDate !== undefined
          ? data.lastInspectionDate ? new Date(data.lastInspectionDate) : null
          : undefined,
      },
      include: { asset: true, assignedTechnician: true },
    });
    await logAudit(req, 'UPDATE', 'Repeater', repeater.id, `Updated repeater ${repeater.siteCode}`);
    res.json(repeater);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to update repeater' });
  }
});

router.post('/:id/maintenance', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = maintenanceSchema.parse(req.body);
    const record = await prisma.maintenanceRecord.create({
      data: {
        repeaterId: paramId(req),
        technicianId: req.user!.userId,
        description: data.description,
        notes: data.notes,
        performedAt: data.performedAt ? new Date(data.performedAt) : new Date(),
      },
      include: { technician: { select: { firstName: true, lastName: true } } },
    });

    await prisma.repeater.update({
      where: { id: paramId(req) },
      data: { lastInspectionDate: new Date() },
    });

    await logAudit(req, 'MAINTENANCE', 'Repeater', paramId(req), data.description);
    res.status(201).json(record);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to add maintenance record' });
  }
});

export default router;
