import nodemailer from 'nodemailer';

export type EmailAlias = 'nimra' | 'support' | 'orders' | 'admin' | 'info';

const EMAIL_SENDERS: Record<EmailAlias, string> = {
  nimra: process.env.EMAIL_FROM || '"NIMRA" <nimra@drinknimra.in>',
  support: '"NIMRA Support" <support@drinknimra.in>',
  orders: '"NIMRA Orders" <orders@drinknimra.in>',
  admin: '"NIMRA Admin" <admin@drinknimra.in>',
  info: '"NIMRA" <info@drinknimra.in>',
};

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.hostinger.com',
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  from = 'nimra',
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  from?: EmailAlias;
}) {
  return transporter.sendMail({
    from: EMAIL_SENDERS[from],
    to,
    replyTo: replyTo || 'support@drinknimra.in',
    subject,
    html,
    ...(text ? { text } : {}),
  });
}

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>\"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;',
}[char] || char));

export const emailTemplates = {
  registrationOtp: (name: unknown, otp: unknown) => brandedEmail('Verify your NIMRA account', `<p>Hello ${escapeHtml(name)},</p><p>Use this one-time code to complete your registration:</p>${codeBlock(otp)}<p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`),
  passwordResetOtp: (otp: unknown) => brandedEmail('Reset your NIMRA password', `<p>We received a request to reset your password.</p><p>Use this one-time code to continue:</p>${codeBlock(otp)}<p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`),
  passwordResetConfirmation: () => brandedEmail('Your NIMRA password was changed', '<p>Your NIMRA account password was changed successfully.</p><p>If you did not make this change, contact our support team.</p>'),
  orderConfirmation: (order: Record<string, any>) => brandedEmail(`Order ${escapeHtml(order.orderId)} confirmed`, `<p>Hello ${escapeHtml(order.customer?.name || 'Customer')},</p><p>Thank you for your order. We have received it and will keep you updated.</p><p><strong>Order:</strong> ${escapeHtml(order.orderId)}<br><strong>Total:</strong> ${escapeHtml(order.total)}<br><strong>Payment:</strong> ${escapeHtml(order.paymentMethod || 'Cash on Delivery')}</p>${itemsList(order.items)}`),
  shippingUpdate: (orderId: unknown, status: unknown) => brandedEmail(`Order ${escapeHtml(orderId)} update`, `<p>Your order <strong>${escapeHtml(orderId)}</strong> is now <strong>${escapeHtml(status)}</strong>.</p><p>Thank you for choosing NIMRA.</p>`),
  paymentNotification: (orderId: unknown, status: unknown, total: unknown) => brandedEmail(`Payment update for ${escapeHtml(orderId)}`, `<p>Payment status for order <strong>${escapeHtml(orderId)}</strong>: ${escapeHtml(status)}.</p><p><strong>Amount:</strong> ${escapeHtml(total)}</p>`),
  adminOrder: (order: Record<string, any>) => brandedEmail(`New order ${escapeHtml(order.orderId)}`, `<p>A new order has been placed.</p><p><strong>Customer:</strong> ${escapeHtml(order.customer?.name || 'Customer')}<br><strong>Email:</strong> ${escapeHtml(order.customer?.email)}<br><strong>Phone:</strong> ${escapeHtml(order.customer?.mobile)}<br><strong>Total:</strong> ${escapeHtml(order.total)}<br><strong>Payment:</strong> ${escapeHtml(order.paymentMethod || 'Cash on Delivery')}</p>${itemsList(order.items)}`),
  adminInquiry: (inquiry: Record<string, any>) => brandedEmail('New contact enquiry', `<p><strong>Name:</strong> ${escapeHtml(inquiry.name)}<br><strong>Email:</strong> ${escapeHtml(inquiry.email)}<br><strong>Phone:</strong> ${escapeHtml(inquiry.phone)}<br><strong>Subject:</strong> ${escapeHtml(inquiry.subject)}</p><p>${escapeHtml(inquiry.message)}</p>`),
  adminAlert: (title: unknown, message: unknown) => brandedEmail(escapeHtml(title), `<p>${escapeHtml(message)}</p>`),
};

function brandedEmail(title: string, content: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f8f8;font-family:Arial,sans-serif;color:#18333a"><div style="max-width:600px;margin:24px auto;background:#fff;border:1px solid #dce9e9;border-radius:12px;overflow:hidden"><div style="padding:20px 26px;background:#087f8c;color:#fff;font-size:20px;font-weight:700">NIMRA</div><div style="padding:26px"><h1 style="margin:0 0 18px;font-size:20px">${title}</h1><div style="font-size:15px;line-height:1.65">${content}</div></div><div style="padding:16px 26px;background:#f7fbfb;color:#607579;font-size:12px">NIMRA · Pure hydration, delivered.</div></div></body></html>`;
}

function codeBlock(otp: unknown) {
  return `<div style="margin:20px 0;padding:14px;text-align:center;background:#edf8f8;border-radius:8px;color:#087f8c;font-size:28px;font-weight:700;letter-spacing:8px">${escapeHtml(otp)}</div>`;
}

function itemsList(items: unknown) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return `<ul>${items.map((item: any) => `<li>${escapeHtml(item.name || item.productName || 'Item')} × ${escapeHtml(item.quantity || 1)}</li>`).join('')}</ul>`;
}
