export type NotificationChannel = 'PUSH' | 'SMS' | 'EMAIL' | 'IN_APP';

export interface Recipient {
  id: string; // internal id (doctor/nurse/team)
  name?: string;
  role?: string;
  contact?: {
    phone?: string;
    email?: string;
    pushToken?: string;
  };
}

export interface AlertInput {
  alertType: string;
  priority?: number; // 1 (highest) .. 5 (lowest)
  message: string;
  channels?: NotificationChannel[];
  recipients: Recipient[];
  notes?: string;
}

export interface DeliveryResult {
  recipientId: string;
  channel: NotificationChannel;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'READ';
  messageId?: string;
  error?: string;
}

export interface AlertRecord {
  id: string;
  alertType: string;
  priority: number;
  message: string;
  channels: NotificationChannel[];
  recipients: Recipient[];
  status: string;
  sentAt?: Date;
  createdAt: Date;
}
