import { AlertInput } from '../../types/emergencyComm.types';
import { emergencyCommRepository } from './emergencyComm.repository';
import * as provider from '../../lib/notify/mockProvider';

function defaultChannelsForRole(role?: string) {
  // map roles to preferred channels
  switch ((role || '').toLowerCase()) {
    case 'doctor': return ['PUSH','SMS','EMAIL'];
    case 'nurse': return ['PUSH','IN_APP','SMS'];
    case 'icu team': return ['PUSH','SMS'];
    case 'ambulance': return ['SMS'];
    case 'operation theatre': return ['PUSH','SMS'];
    case 'laboratory': return ['EMAIL','IN_APP'];
    case 'pharmacy': return ['IN_APP','EMAIL'];
    default: return ['PUSH','IN_APP'];
  }
}

export const emergencyCommService = {
  async sendAlert(input: AlertInput) {
    const channels = input.channels && input.channels.length ? input.channels : [];
    const alertRec = await emergencyCommRepository.createAlert({
      alertType: input.alertType,
      priority: input.priority ?? 3,
      message: input.message,
      channels: channels.length ? channels : (input.recipients.flatMap(r => defaultChannelsForRole(r.role)).filter(Boolean)),
      recipients: input.recipients,
      notes: input.notes,
    });

    const alertId = alertRec.id;

    // create initial delivery records and send
    const deliveries: any[] = [];

    for (const rec of input.recipients) {
      const preferred = channels && channels.length ? channels : defaultChannelsForRole(rec.role);
      for (const ch of preferred) {
        // create delivery record (pending)
        const dr = await emergencyCommRepository.createDelivery({ alertId, channel: ch, recipientId: rec.id });
        deliveries.push({ rec, ch, dr });
      }
    }

    // update alert status to SENDING
    await emergencyCommRepository.updateAlert(alertId, { status: 'SENDING' });

    // send concurrently but limit small batch size
    const sendPromises = deliveries.map(async (item) => {
      const rec = item.rec as any;
      const ch: string = item.ch;
      let res: any = { status: 'FAILED', error: 'unsupported_channel' };
      try {
        if (ch === 'PUSH') res = await provider.sendPush(rec.contact?.pushToken, input.message);
        else if (ch === 'SMS') res = await provider.sendSMS(rec.contact?.phone, input.message);
        else if (ch === 'EMAIL') res = await provider.sendEmail(rec.contact?.email, `ALERT: ${input.alertType}`, input.message);
        else if (ch === 'IN_APP') res = await provider.sendInApp(rec.id, input.message);
      } catch (err: any) {
        res = { status: 'FAILED', error: String(err?.message ?? err) };
      }

      const status = res.status === 'SENT' ? 'SENT' : 'FAILED';
      // update delivery record
      await emergencyCommRepository.updateDelivery(item.dr.id, { status, messageId: res.messageId, deliveredAt: status === 'SENT' ? new Date() : undefined, error: res.error });
      return { recipientId: rec.id, channel: ch, status, messageId: res.messageId, error: res.error };
    });

    const results = await Promise.all(sendPromises);

    await emergencyCommRepository.updateAlert(alertId, { status: 'SENT', sentAt: new Date() });

    return { alertId, results };
  },

  getAlert(id: string) { return emergencyCommRepository.findAlert(id); },
  getDeliveries(alertId: string) { return emergencyCommRepository.findDeliveriesByAlert(alertId); },
};
