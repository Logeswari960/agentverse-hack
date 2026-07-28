import { prisma as _prisma } from '../../lib/prisma';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const hospitalOpsRepository = {
  createSnapshot(data: any) {
    return prisma.operationSnapshot.create({ data });
  },

  createInsight(data: any) {
    return prisma.opsInsight.create({ data });
  },

  findInsight(id: string) { return prisma.opsInsight.findUnique({ where: { id } }); },
  findSnapshots(limit = 50) { return prisma.operationSnapshot.findMany({ orderBy: { timestamp: 'desc' }, take: limit }); },
};
