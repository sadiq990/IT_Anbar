import { PrismaClient, AssetCategory, AssetStatus, LocationType, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateQRCodeData } from '../src/utils/qr.js';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  console.log('Seeding Maven Inventory database...');

  await prisma.changeHistory.deleteMany();
  await prisma.maintenanceRecord.deleteMany();
  await prisma.transferHistory.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.assetPhoto.deleteMany();
  await prisma.repeater.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.location.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@maven.io',
        passwordHash,
        firstName: 'Elvin',
        lastName: 'Mammadov',
        role: UserRole.SUPER_ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        email: 'manager@maven.io',
        passwordHash,
        firstName: 'Leyla',
        lastName: 'Həsənova',
        role: UserRole.INVENTORY_MANAGER,
      },
    }),
    prisma.user.create({
      data: {
        email: 'tech@maven.io',
        passwordHash,
        firstName: 'Rəşad',
        lastName: 'Quliyev',
        role: UserRole.TECHNICIAN,
      },
    }),
    prisma.user.create({
      data: {
        email: 'viewer@maven.io',
        passwordHash,
        firstName: 'Nərgiz',
        lastName: 'Əliyeva',
        role: UserRole.VIEWER,
      },
    }),
  ]);

  const [admin, manager, tech] = users;

  const locations = await Promise.all([
    prisma.location.create({
      data: {
        name: 'Central Warehouse Baku',
        code: 'WH-BAK-01',
        type: LocationType.WAREHOUSE,
        address: 'Hövsan sənaye zonası, Bina 12',
        city: 'Baku',
        description: 'Primary IT equipment warehouse',
      },
    }),
    prisma.location.create({
      data: {
        name: 'Ganja Regional Warehouse',
        code: 'WH-GAN-01',
        type: LocationType.WAREHOUSE,
        address: 'Sədərək küçəsi 45',
        city: 'Ganja',
      },
    }),
    prisma.location.create({
      data: {
        name: 'Head Office - Nizami',
        code: 'OFF-NIZ-01',
        type: LocationType.OFFICE,
        address: 'Nizami küçəsi 98',
        city: 'Baku',
      },
    }),
    prisma.location.create({
      data: {
        name: 'Sumqayit Field Hub',
        code: 'FLD-SUM-01',
        type: LocationType.FIELD,
        address: 'Koroglu prospekti',
        city: 'Sumqayit',
        description: 'Field operations center',
      },
    }),
    prisma.location.create({
      data: {
        name: 'Sheki Mountain Site',
        code: 'FLD-SHK-01',
        type: LocationType.FIELD,
        city: 'Sheki',
        description: 'Remote mountain coverage site',
      },
    }),
  ]);

  const [whBaku, whGanja, office, fieldSum, fieldSheki] = locations;

  const assetTemplates: Array<{
    name: string;
    brand: string;
    model: string;
    category: AssetCategory;
    status: AssetStatus;
    locationId: string;
    assignedToId?: string;
    supplier?: string;
  }> = [
    { name: 'Cisco Catalyst 9300', brand: 'Cisco', model: 'C9300-48P', category: 'SWITCH', status: 'IN_USE', locationId: office.id, assignedToId: tech.id, supplier: 'Cisco Azerbaijan' },
    { name: 'Ubiquiti UniFi AP', brand: 'Ubiquiti', model: 'U6-Pro', category: 'ACCESS_POINT', status: 'ASSIGNED', locationId: fieldSum.id, assignedToId: tech.id, supplier: 'NetDistrib' },
    { name: 'Dell PowerEdge R750', brand: 'Dell', model: 'R750', category: 'SERVER', status: 'IN_USE', locationId: whBaku.id, supplier: 'Dell EMC' },
    { name: 'Lenovo ThinkPad X1', brand: 'Lenovo', model: 'Gen 11', category: 'LAPTOP', status: 'ASSIGNED', locationId: office.id, assignedToId: manager.id, supplier: 'Lenovo' },
    { name: 'HP EliteBook 840', brand: 'HP', model: 'G10', category: 'LAPTOP', status: 'AVAILABLE', locationId: whBaku.id, supplier: 'HP Inc.' },
    { name: 'MikroTik CCR2004', brand: 'MikroTik', model: 'CCR2004-16G-2S+', category: 'ROUTER', status: 'IN_USE', locationId: fieldSum.id, assignedToId: tech.id, supplier: 'MikroTik' },
    { name: 'Juniper EX4300', brand: 'Juniper', model: 'EX4300-48P', category: 'SWITCH', status: 'AVAILABLE', locationId: whGanja.id, supplier: 'Juniper Networks' },
    { name: 'Aruba AP-635', brand: 'Aruba', model: 'AP-635', category: 'ACCESS_POINT', status: 'UNDER_MAINTENANCE', locationId: whBaku.id, supplier: 'HPE Aruba' },
    { name: 'Dell OptiPlex 7090', brand: 'Dell', model: '7090 MT', category: 'DESKTOP', status: 'AVAILABLE', locationId: office.id, supplier: 'Dell EMC' },
    { name: 'Samsung Monitor 27"', brand: 'Samsung', model: 'S27A600', category: 'MONITOR', status: 'IN_USE', locationId: office.id, supplier: 'Samsung' },
    { name: 'HP LaserJet Pro', brand: 'HP', model: 'M404dn', category: 'PRINTER', status: 'DAMAGED', locationId: whBaku.id, supplier: 'HP Inc.' },
    { name: 'Fortinet FortiGate 60F', brand: 'Fortinet', model: 'FG-60F', category: 'ROUTER', status: 'AVAILABLE', locationId: whGanja.id, supplier: 'Fortinet' },
    { name: 'Repeater Alpha Site', brand: 'Huawei', model: 'RTN 950A', category: 'REPEATER', status: 'IN_USE', locationId: fieldSheki.id, assignedToId: tech.id, supplier: 'Huawei' },
    { name: 'Repeater Beta Ridge', brand: 'Ericsson', model: 'MINI-LINK 6363', category: 'REPEATER', status: 'IN_USE', locationId: fieldSum.id, assignedToId: tech.id, supplier: 'Ericsson' },
    { name: 'Repeater Gamma Peak', brand: 'Nokia', model: 'Wavence UBT-m', category: 'REPEATER', status: 'ASSIGNED', locationId: fieldSheki.id, assignedToId: tech.id, supplier: 'Nokia' },
    { name: 'Repeater Delta Valley', brand: 'Huawei', model: 'RTN 380', category: 'REPEATER', status: 'UNDER_MAINTENANCE', locationId: fieldSum.id, supplier: 'Huawei' },
    { name: 'Repeater Echo Hills', brand: 'Ceragon', model: 'IP-20C', category: 'REPEATER', status: 'AVAILABLE', locationId: whBaku.id, supplier: 'Ceragon' },
    { name: 'Legacy Switch 2960', brand: 'Cisco', model: 'WS-C2960X-48FPS-L', category: 'SWITCH', status: 'RETIRED', locationId: whBaku.id, supplier: 'Cisco Azerbaijan' },
    { name: 'Old Laptop T420', brand: 'Lenovo', model: 'ThinkPad T420', category: 'LAPTOP', status: 'RETIRED', locationId: whBaku.id },
    { name: 'Missing AP Unit', brand: 'Ubiquiti', model: 'UAP-AC-PRO', category: 'ACCESS_POINT', status: 'LOST', locationId: fieldSum.id },
  ];

  const assets = [];
  for (let i = 0; i < assetTemplates.length; i++) {
    const t = assetTemplates[i];
    const tag = `MVN-${String(i + 1).padStart(5, '0')}`;
    const serial = `SN${Date.now().toString(36).toUpperCase()}${i}`;
    const qrCodeData = await generateQRCodeData(tag, serial);

    const asset = await prisma.asset.create({
      data: {
        name: t.name,
        brand: t.brand,
        model: t.model,
        assetTag: tag,
        serialNumber: serial,
        category: t.category,
        status: t.status,
        locationId: t.locationId,
        assignedToId: t.assignedToId,
        supplier: t.supplier,
        purchaseDate: new Date(2022 + (i % 3), i % 12, (i % 28) + 1),
        warrantyDate: new Date(2025 + (i % 2), i % 12, (i % 28) + 1),
        notes: i % 3 === 0 ? 'Standard deployment configuration applied.' : undefined,
        qrCodeData,
      },
    });
    assets.push(asset);
  }

  const repeaterAssets = assets.filter((a) => a.category === 'REPEATER');
  const repeaterSites = [
    { site: 'Sheki Ridge Tower A', code: 'RPT-SHK-001', coverage: '15 km radius', signal: 87 },
    { site: 'Sumqayit Coastal Link', code: 'RPT-SUM-002', coverage: '8 km radius', signal: 72 },
    { site: 'Ganja Highland Relay', code: 'RPT-GAN-003', coverage: '12 km radius', signal: 91 },
    { site: 'Absheron Valley Node', code: 'RPT-ABS-004', coverage: '6 km radius', signal: 45 },
    { site: 'Baku Metro Extension', code: 'RPT-BAK-005', coverage: '10 km radius', signal: 78 },
  ];

  for (let i = 0; i < repeaterAssets.length; i++) {
    const site = repeaterSites[i];
    const repeater = await prisma.repeater.create({
      data: {
        assetId: repeaterAssets[i].id,
        signalStrength: site.signal,
        installationSite: site.site,
        coverageArea: site.coverage,
        siteCode: site.code,
        lastInspectionDate: new Date(2025, 4, 15 - i * 3),
        assignedTechnicianId: tech.id,
      },
    });

    await prisma.maintenanceRecord.createMany({
      data: [
        {
          repeaterId: repeater.id,
          technicianId: tech.id,
          description: 'Routine signal strength calibration',
          performedAt: new Date(2025, 2, 10),
          notes: 'All parameters within spec',
        },
        {
          repeaterId: repeater.id,
          technicianId: tech.id,
          description: 'Antenna alignment adjustment',
          performedAt: new Date(2025, 0, 22),
        },
      ],
    });
  }

  await prisma.transferHistory.createMany({
    data: [
      {
        assetId: assets[0].id,
        fromLocationId: whBaku.id,
        toLocationId: office.id,
        transferredBy: manager.email,
        reason: 'Deployed to head office network rack',
        transferredAt: new Date(2025, 1, 5),
      },
      {
        assetId: assets[5].id,
        fromLocationId: whBaku.id,
        toLocationId: fieldSum.id,
        transferredBy: tech.email,
        reason: 'Field deployment for regional hub',
        transferredAt: new Date(2025, 3, 12),
      },
    ],
  });

  const auditEntries = [
    { userId: admin.id, action: 'LOGIN', entityType: 'User', entityId: admin.id, details: 'Admin login' },
    { userId: manager.id, action: 'CREATE', entityType: 'Asset', entityId: assets[0].id, assetId: assets[0].id, details: 'Created asset MVN-00001' },
    { userId: tech.id, action: 'UPDATE', entityType: 'Repeater', entityId: repeaterAssets[0].id, details: 'Updated signal strength' },
    { userId: manager.id, action: 'TRANSFER', entityType: 'Asset', entityId: assets[0].id, assetId: assets[0].id, details: 'Transferred to Head Office' },
    { userId: tech.id, action: 'MAINTENANCE', entityType: 'Repeater', entityId: repeaterAssets[1].id, details: 'Antenna alignment completed' },
    { userId: admin.id, action: 'EXPORT', entityType: 'Asset', entityId: 'bulk', details: 'Exported asset inventory to Excel' },
  ];

  for (const entry of auditEntries) {
    await prisma.auditLog.create({ data: entry });
  }

  await prisma.changeHistory.createMany({
    data: [
      { assetId: assets[0].id, field: 'status', oldValue: 'AVAILABLE', newValue: 'IN_USE', changedBy: manager.email },
      { assetId: assets[7].id, field: 'status', oldValue: 'IN_USE', newValue: 'UNDER_MAINTENANCE', changedBy: tech.email },
    ],
  });

  console.log('Seed completed successfully!');
  console.log('Demo accounts (password: password123):');
  console.log('  admin@maven.io      - Super Admin');
  console.log('  manager@maven.io    - Inventory Manager');
  console.log('  tech@maven.io       - Technician');
  console.log('  viewer@maven.io     - Viewer');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
