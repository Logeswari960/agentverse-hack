import { prisma as _prisma } from '../../lib/prisma';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const auditRepository = {
  create(entry: {
    userId?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    data?: any;
  }) {
    return prisma.auditLog.create({ data: entry });
  },
};

