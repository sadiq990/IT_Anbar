import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { isActive: true },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      avatarUrl: true,
    },
    orderBy: { firstName: 'asc' },
  });
  res.json(users);
});

router.get('/technicians', authenticate, async (_req, res) => {
  const technicians = await prisma.user.findMany({
    where: {
      isActive: true,
      role: { in: ['TECHNICIAN', 'INVENTORY_MANAGER', 'SUPER_ADMIN'] },
    },
    select: { id: true, firstName: true, lastName: true, email: true, role: true },
  });
  res.json(technicians);
});

router.get('/all', authenticate, authorize('SUPER_ADMIN'), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

export default router;
