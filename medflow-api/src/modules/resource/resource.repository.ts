import { prisma as _prisma } from '../../lib/prisma';
import { ResourceType, ResourceStatus, AllocationStatus, CreateResourceDTO, UpdateResourceDTO } from '../../types/agent.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const resourceRepository = {
  findAll(type?: ResourceType, status?: ResourceStatus) {
    return prisma.hospitalResource.findMany({
      where: {
        ...(type   ? { type:   type   as any } : {}),
        ...(status ? { status: status as any } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findById(id: string) {
    return prisma.hospitalResource.findUnique({ where: { id } });
  },

  findAvailableByTypes(types: ResourceType[]) {
    return prisma.hospitalResource.findMany({
      where: { type: { in: types as any[] }, status: ResourceStatus.AVAILABLE as any },
    });
  },

  findByIds(ids: string[]) {
    return prisma.hospitalResource.findMany({ where: { id: { in: ids } } });
  },

  create(data: CreateResourceDTO) {
    return prisma.hospitalResource.create({ data: data as any });
  },

  update(id: string, data: UpdateResourceDTO) {
    return prisma.hospitalResource.update({ where: { id }, data: data as any });
  },

  updateStatus(id: string, status: ResourceStatus) {
    return prisma.hospitalResource.update({ where: { id }, data: { status: status as any } });
  },

  updateManyStatus(ids: string[], status: ResourceStatus) {
    return prisma.hospitalResource.updateMany({
      where: { id: { in: ids } },
      data:  { status: status as any },
    });
  },

  delete(id: string) {
    return prisma.hospitalResource.delete({ where: { id } });
  },

  findActiveAllocationsByResource(resourceId: string) {
    return prisma.resourceAllocation.findMany({
      where: {
        resourceId,
        status: { in: [AllocationStatus.RESERVED, AllocationStatus.ACTIVE] as any[] },
      },
    });
  },

  findAllocationsByPatient(patientId: string) {
    return prisma.resourceAllocation.findMany({
      where:   { patientId },
      include: { resource: true },
      orderBy: { allocatedAt: 'desc' },
    });
  },

  createAllocation(data: {
    patientId:        string;
    resourceId:       string;
    recommendationId?: string;
    status:           AllocationStatus;
    notes?:           string;
  }) {
    return prisma.resourceAllocation.create({ data: data as any });
  },

  createManyAllocations(records: Array<{
    patientId:        string;
    resourceId:       string;
    recommendationId?: string;
    status:           AllocationStatus;
  }>) {
    return prisma.resourceAllocation.createMany({ data: records as any[] });
  },

  releaseAllocationsByRecommendation(recommendationId: string) {
    return prisma.resourceAllocation.updateMany({
      where: {
        recommendationId,
        status: { in: [AllocationStatus.RESERVED, AllocationStatus.ACTIVE] as any[] },
      },
      data: { status: AllocationStatus.CANCELLED as any, releasedAt: new Date() },
    });
  },

  activateAllocationsByRecommendation(recommendationId: string) {
    return prisma.resourceAllocation.updateMany({
      where: { recommendationId, status: AllocationStatus.RESERVED as any },
      data:  { status: AllocationStatus.ACTIVE as any },
    });
  },
};
