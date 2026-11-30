import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, type EmailAlias } from '../../../backend/controllers/mailer';

const EMAIL_ALIASES: EmailAlias[] = ['nimra', 'support', 'orders', 'admin', 'info'];

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const expectedSecret = process.env.SMTP_RELAY_SECRET;
  if (!expectedSecret || payload.secret !== expectedSecret) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const to = typeof payload.to === 'string' ? payload.to.trim() : '';
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const html = typeof payload.html === 'string' ? payload.html : '';
  const text = typeof payload.text === 'string' ? payload.text : '';
  if (!to || !subject || (!html && !text)) {
    return NextResponse.json({ error: 'to, subject, and html or text are required.' }, { status: 400 });
  }

  const requestedAlias = typeof payload.fromAlias === 'string' ? payload.fromAlias : 'nimra';
  if (!EMAIL_ALIASES.includes(requestedAlias as EmailAlias)) {
    return NextResponse.json({ error: 'Invalid fromAlias.' }, { status: 400 });
  }

  try {
    const info = await sendEmail({
      to,
      subject,
      html: html || `<pre>${text.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[char] || char))}</pre>`,
      ...(text ? { text } : {}),
      from: requestedAlias as EmailAlias,
      replyTo: typeof payload.replyTo === 'string' && payload.replyTo.trim()
        ? payload.replyTo.trim()
        : 'support@drinknimra.in',
    });
    return NextResponse.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('[SMTP Relay] Email delivery failed:', error);
    return NextResponse.json({ error: 'Email delivery failed.' }, { status: 500 });
  }
}
