import { ResourceType, ResourceStatus, CreateResourceDTO, UpdateResourceDTO } from '../../types/agent.types';
import { resourceRepository } from './resource.repository';

export const resourceService = {
  findAll(type?: ResourceType, status?: ResourceStatus) {
    return resourceRepository.findAll(type, status);
  },

  async findById(id: string) {
    const resource = await resourceRepository.findById(id);
    if (!resource) throw new Error(`Resource ${id} not found`);
    return resource;
  },

  create(data: CreateResourceDTO) {
    return resourceRepository.create(data);
  },

  async update(id: string, data: UpdateResourceDTO) {
    await resourceService.findById(id);
    return resourceRepository.update(id, data);
  },

  async delete(id: string) {
    await resourceService.findById(id);
    return resourceRepository.delete(id);
  },

  getAvailabilitySummary() {
  return resourceRepository.findAll().then((resources: any[]) => {
      const summary: Record<string, { total: number; available: number; allocated: number; reserved: number }> = {};
      for (const r of resources) {
        if (!summary[r.type]) summary[r.type] = { total: 0, available: 0, allocated: 0, reserved: 0 };
        summary[r.type].total++;
        if (r.status === ResourceStatus.AVAILABLE) summary[r.type].available++;
        if (r.status === ResourceStatus.ALLOCATED) summary[r.type].allocated++;
        if (r.status === ResourceStatus.RESERVED)  summary[r.type].reserved++;
      }
      return summary;
    });
  },

  getAllocationsByPatient(patientId: string) {
    return resourceRepository.findAllocationsByPatient(patientId);
  },
};
