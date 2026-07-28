import { prisma } from '../../lib/prisma';
import { CreatePatientInput, UpdatePatientInput } from './patient.schema';

export const patientService = {
  findAll() {
    return prisma.patient.findMany({ orderBy: { createdAt: 'desc' } });
  },

  findById(id: string) {
    return prisma.patient.findUnique({ where: { id } });
  },

  create(data: CreatePatientInput) {
    return prisma.patient.create({
      data: { ...data, dateOfBirth: new Date(data.dateOfBirth) },
    });
  },

  update(id: string, data: UpdatePatientInput) {
    return prisma.patient.update({
      where: { id },
      data: data.dateOfBirth
        ? { ...data, dateOfBirth: new Date(data.dateOfBirth) }
        : data,
    });
  },

  delete(id: string) {
    return prisma.patient.delete({ where: { id } });
  },
};
