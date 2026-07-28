// Mock notification provider — replace with real integrations in production.
export async function sendPush(pushToken: string | undefined, message: string) {
  if (!pushToken) return { status: 'FAILED', error: 'no_push_token' };
  // simulate async send
  await new Promise(r => setTimeout(r, 50));
  return { status: 'SENT', messageId: `push_${Date.now()}` };
}

export async function sendSMS(phone: string | undefined, message: string) {
  if (!phone) return { status: 'FAILED', error: 'no_phone' };
  await new Promise(r => setTimeout(r, 100));
  return { status: 'SENT', messageId: `sms_${Date.now()}` };
}

export async function sendEmail(email: string | undefined, subject: string, message: string) {
  if (!email) return { status: 'FAILED', error: 'no_email' };
  await new Promise(r => setTimeout(r, 80));
  return { status: 'SENT', messageId: `email_${Date.now()}` };
}

export async function sendInApp(recipientId: string, message: string) {
  // In-app always succeeds in mock
  await new Promise(r => setTimeout(r, 20));
  return { status: 'SENT', messageId: `inapp_${Date.now()}` };
}
