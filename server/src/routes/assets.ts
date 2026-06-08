import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import * as XLSX from 'xlsx';
import { AssetCategory, AssetStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, authorize, canWrite, canManage } from '../middleware/auth.js';
import { logAudit } from '../middleware/audit.js';
import { generateQRCodeData } from '../utils/qr.js';
import { paramId } from '../utils/params.js';

const router = Router();
const uploadDir = process.env.UPLOAD_DIR || './uploads';

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const assetSchema = z.object({
  name: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  assetTag: z.string().min(1),
  serialNumber: z.string().min(1),
  category: z.nativeEnum(AssetCategory),
  status: z.nativeEnum(AssetStatus).optional(),
  purchaseDate: z.string().optional().nullable(),
  warrantyDate: z.string().optional().nullable(),
  supplier: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  locationId: z.string().min(1),
  assignedToId: z.string().optional().nullable(),
});

router.get('/', authenticate, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const where: Prisma.AssetWhereInput = {
    isArchived: req.query.archived === 'true',
  };

  if (req.query.status) where.status = req.query.status as AssetStatus;
  if (req.query.category) where.category = req.query.category as AssetCategory;
  if (req.query.locationId) where.locationId = String(req.query.locationId);
  if (req.query.search) {
    const q = String(req.query.search);
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { assetTag: { contains: q, mode: 'insensitive' } },
      { serialNumber: { contains: q, mode: 'insensitive' } },
      { brand: { contains: q, mode: 'insensitive' } },
      { model: { contains: q, mode: 'insensitive' } },
    ];
  }

  const sortBy = String(req.query.sortBy || 'createdAt');
  const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';
  const orderBy: Prisma.AssetOrderByWithRelationInput = { [sortBy]: sortOrder };

  const [assets, total] = await Promise.all([
    prisma.asset.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        location: true,
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        photos: true,
        repeater: true,
      },
    }),
    prisma.asset.count({ where }),
  ]);

  res.json({ assets, total, page, limit, totalPages: Math.ceil(total / limit) });
});

router.get('/export', authenticate, authorize('SUPER_ADMIN', 'INVENTORY_MANAGER'), async (_req, res) => {
  const assets = await prisma.asset.findMany({
    include: { location: true, assignedTo: true },
  });

  const rows = assets.map((a) => ({
    Name: a.name,
    Brand: a.brand,
    Model: a.model,
    'Asset Tag': a.assetTag,
    'Serial Number': a.serialNumber,
    Category: a.category,
    Status: a.status,
    Location: a.location.name,
    Supplier: a.supplier || '',
    'Purchase Date': a.purchaseDate?.toISOString().split('T')[0] || '',
    'Warranty Date': a.warrantyDate?.toISOString().split('T')[0] || '',
    Notes: a.notes || '',
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Assets');
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=maven-inventory-assets.xlsx');
  res.send(buffer);
});

router.get('/:id', authenticate, async (req, res) => {
  const asset = await prisma.asset.findUnique({
    where: { id: paramId(req) },
    include: {
      location: true,
      assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      photos: true,
      repeater: { include: { maintenanceHistory: true, assignedTechnician: true } },
      transferHistory: {
        include: { fromLocation: true, toLocation: true },
        orderBy: { transferredAt: 'desc' },
      },
      changeHistory: { orderBy: { changedAt: 'desc' }, take: 50 },
    },
  });
  if (!asset) return res.status(404).json({ error: 'Asset not found' });
  res.json(asset);
});

router.get('/:id/qr', authenticate, async (req, res) => {
  const asset = await prisma.asset.findUnique({ where: { id: paramId(req) } });
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  const qr = asset.qrCodeData || (await generateQRCodeData(asset.assetTag, asset.serialNumber));
  if (!asset.qrCodeData) {
    await prisma.asset.update({ where: { id: asset.id }, data: { qrCodeData: qr } });
  }
  res.json({ qrCode: qr, assetTag: asset.assetTag, serialNumber: asset.serialNumber });
});

router.post('/', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const data = assetSchema.parse(req.body);
    const qrCodeData = await generateQRCodeData(data.assetTag, data.serialNumber);

    const asset = await prisma.asset.create({
      data: {
        ...data,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        warrantyDate: data.warrantyDate ? new Date(data.warrantyDate) : null,
        status: data.status || 'AVAILABLE',
        qrCodeData,
      },
      include: { location: true },
    });

    await logAudit(req, 'CREATE', 'Asset', asset.id, `Created asset ${asset.assetTag}`, asset.id);
    res.status(201).json(asset);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    if ((err as { code?: string }).code === 'P2002') {
      return res.status(409).json({ error: 'Asset tag or serial number already exists' });
    }
    res.status(500).json({ error: 'Failed to create asset' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  try {
    const existing = await prisma.asset.findUnique({ where: { id: paramId(req) } });
    if (!existing) return res.status(404).json({ error: 'Asset not found' });

    const data = assetSchema.partial().parse(req.body);
    const changes: { field: string; oldValue: string | null; newValue: string | null }[] = [];

    for (const [key, value] of Object.entries(data)) {
      const oldVal = existing[key as keyof typeof existing];
      if (String(oldVal ?? '') !== String(value ?? '')) {
        changes.push({
          field: key,
          oldValue: oldVal != null ? String(oldVal) : null,
          newValue: value != null ? String(value) : null,
        });
      }
    }

    const asset = await prisma.asset.update({
      where: { id: paramId(req) },
      data: {
        ...data,
        purchaseDate: data.purchaseDate !== undefined
          ? data.purchaseDate ? new Date(data.purchaseDate) : null
          : undefined,
        warrantyDate: data.warrantyDate !== undefined
          ? data.warrantyDate ? new Date(data.warrantyDate) : null
          : undefined,
      },
      include: { location: true, assignedTo: true, photos: true },
    });

    if (changes.length) {
      await prisma.changeHistory.createMany({
        data: changes.map((c) => ({
          assetId: asset.id,
          field: c.field,
          oldValue: c.oldValue,
          newValue: c.newValue,
          changedBy: req.user!.email,
        })),
      });
    }

    await logAudit(req, 'UPDATE', 'Asset', asset.id, `Updated asset ${asset.assetTag}`, asset.id);
    res.json(asset);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to update asset' });
  }
});

router.post('/:id/transfer', authenticate, async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  const { toLocationId, reason } = req.body;
  if (!toLocationId) return res.status(400).json({ error: 'toLocationId required' });

  const asset = await prisma.asset.findUnique({ where: { id: paramId(req) } });
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  const [updated, transfer] = await prisma.$transaction([
    prisma.asset.update({
      where: { id: asset.id },
      data: { locationId: toLocationId },
      include: { location: true },
    }),
    prisma.transferHistory.create({
      data: {
        assetId: asset.id,
        fromLocationId: asset.locationId,
        toLocationId,
        transferredBy: req.user!.email,
        reason,
      },
      include: { fromLocation: true, toLocation: true },
    }),
  ]);

  await logAudit(
    req,
    'TRANSFER',
    'Asset',
    asset.id,
    `Transferred from ${transfer.fromLocation?.name} to ${transfer.toLocation.name}`,
    asset.id
  );

  res.json({ asset: updated, transfer });
});

router.post('/:id/photos', authenticate, upload.array('photos', 10), async (req, res) => {
  if (!canWrite(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  const asset = await prisma.asset.findUnique({ where: { id: paramId(req) } });
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  const files = req.files as Express.Multer.File[];
  if (!files?.length) return res.status(400).json({ error: 'No files uploaded' });

  const photos = await Promise.all(
    files.map((f) =>
      prisma.assetPhoto.create({
        data: {
          assetId: asset.id,
          filename: f.filename,
          url: `/uploads/${f.filename}`,
        },
      })
    )
  );

  res.status(201).json(photos);
});

router.post('/:id/archive', authenticate, async (req, res) => {
  if (!canManage(req.user!.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  const asset = await prisma.asset.update({
    where: { id: paramId(req) },
    data: { isArchived: true, status: 'RETIRED' },
  });
  await logAudit(req, 'ARCHIVE', 'Asset', asset.id, `Archived asset ${asset.assetTag}`, asset.id);
  res.json(asset);
});

router.delete('/:id', authenticate, authorize('SUPER_ADMIN', 'INVENTORY_MANAGER'), async (req, res) => {
  await prisma.asset.delete({ where: { id: paramId(req) } });
  await logAudit(req, 'DELETE', 'Asset', paramId(req), 'Deleted asset');
  res.status(204).send();
});

export default router;
