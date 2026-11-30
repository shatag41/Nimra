import { NextResponse } from 'next/server';
import { sendEmail } from '../../../backend/controllers/mailer';

export async function POST(request: Request) {
  try {
    const { to, secret } = await request.json();

    if (secret !== process.env.SMTP_PASS) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!to) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 });
    }

    const info = await sendEmail({
      to,
      subject: 'NIMRA Hostinger SMTP Test',
      html: '<p>Hostinger SMTP is working from <strong>nimra@drinknimra.in</strong>.</p>',
    });

    return NextResponse.json({ success: true, messageId: info.messageId });
  } catch (error: any) {
    console.error('SMTP Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send email' }, { status: 500 });
  }
}