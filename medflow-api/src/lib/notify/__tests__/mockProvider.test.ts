import { sendPush, sendSMS, sendEmail, sendInApp } from '../mockProvider';

describe('mockProvider', () => {
  test('sendPush fails without token and succeeds with token', async () => {
    const fail = await sendPush(undefined, 'hi');
    expect(fail.status).toBe('FAILED');
    const ok = await sendPush('token123', 'hi');
    expect(ok.status).toBe('SENT');
  });

  test('sendSMS and sendEmail and sendInApp behave', async () => {
    const s = await sendSMS('555-1234', 'msg');
    expect(s.status).toBe('SENT');
    const e = await sendEmail('a@b.com', 'sub', 'msg');
    expect(e.status).toBe('SENT');
    const ia = await sendInApp('user1', 'msg');
    expect(ia.status).toBe('SENT');
  });
});
