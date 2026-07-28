import { prisma as _prisma } from '../../lib/prisma';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const emergencyCommRepository = {
  createAlert(data: { alertType: string; priority: number; message: string; channels: any[]; recipients: any[]; notes?: string }) {
    return prisma.communicationAlert.create({
      data: {
        alertType: data.alertType,
        priority: data.priority,
        message: data.message,
        channels: data.channels as object,
        recipients: data.recipients as object,
        notes: data.notes ?? null,
      },
    });
  },

  createDelivery(data: { alertId: string; channel: string; recipientId: string; status?: string; messageId?: string; error?: string }) {
    return prisma.deliveryRecord.create({
      data: {
        alertId: data.alertId,
        channel: data.channel,
        recipientId: data.recipientId,
        status: data.status ?? 'PENDING',
        messageId: data.messageId ?? null,
        error: data.error ?? null,
      },
    });
  },

  updateDelivery(id: string, patch: { status?: string; messageId?: string; deliveredAt?: Date; readAt?: Date; responseTime?: number; error?: string }) {
    return prisma.deliveryRecord.update({ where: { id }, data: patch as any });
  },

  findAlert(id: string) { return prisma.communicationAlert.findUnique({ where: { id }, include: { deliveries: true } }); },
  findDeliveriesByAlert(alertId: string) { return prisma.deliveryRecord.findMany({ where: { alertId } }); },
  updateAlert(id: string, patch: { status?: string; sentAt?: Date }) {
    return prisma.communicationAlert.update({ where: { id }, data: patch as any });
  },
};
