import { prisma } from './db';

const DEFAULT_PRODUCTS = [
  { name: 'Emida Bottle', note: 'Agro chemical bottle' },
  { name: 'Glypho Bottle', note: 'Herbicide & pesticide bottle' },
  { name: 'Corozon Bottle', note: 'Crop protection bottle' },
  { name: 'PET Bottle', note: 'Multi-purpose industrial' },
];

// Returns the single settings row; on the very first run creates it (and the starter products).
export async function getSettings() {
  let s = await prisma.setting.findUnique({ where: { id: 1 } });
  if (s) return s;
  try {
    s = await prisma.setting.create({ data: { id: 1 } });
    if ((await prisma.product.count()) === 0) {
      await prisma.product.createMany({ data: DEFAULT_PRODUCTS });
    }
  } catch (e) {
    s = await prisma.setting.findUnique({ where: { id: 1 } });
    if (!s) throw e;
  }
  return s;
}
