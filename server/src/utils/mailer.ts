import env from '../config/env';
import { createSmtpTransport, smtpConfigured } from './passwordResetEmail';

/* -------------------------------------------------------------------------- */
/*  Generic, reusable mailer. Every send is best-effort: when SMTP is not      */
/*  configured (e.g. local dev) nothing is sent and the caller is told so,      */
/*  rather than throwing — subscribing or donating must never fail because      */
/*  mail delivery is unavailable.                                               */
/* -------------------------------------------------------------------------- */

export interface MailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: MailAttachment[];
}

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** The public website origin used for links and the logo inside emails. */
export function webOrigin(): string {
  const candidate = env.appUrl || env.publicUrl || '';
  try {
    return new URL(candidate).origin;
  } catch {
    return '';
  }
}

/** Absolute unsubscribe link for a subscriber token (empty when no origin). */
export function buildUnsubscribeUrl(token: string): string {
  const origin = webOrigin();
  return origin ? `${origin}/unsubscribe?token=${encodeURIComponent(token)}` : '';
}

const BRAND = { teal: '#042F2E', orange: '#ff8904', ink: '#1f2937', muted: '#6b7280' };

interface LayoutParts {
  title: string;
  intro?: string;
  bodyHtml: string;
  cta?: { label: string; url: string };
  unsubscribeUrl?: string;
}

/** Wraps content in a responsive, email-client-safe branded shell. */
function emailLayout({ title, intro, bodyHtml, cta, unsubscribeUrl }: LayoutParts): string {
  const origin = webOrigin();
  const logo = origin
    ? `<img src="${origin}/ashamei.png" alt="Ashamei Foundation" width="180" style="max-width:180px;height:auto;display:block;margin:0 auto;" />`
    : `<div style="font-size:22px;font-weight:800;color:#ffffff;text-align:center;">Ashamei Foundation</div>`;

  const ctaHtml = cta
    ? `<tr><td style="padding:8px 32px 28px;text-align:center;">
         <a href="${cta.url}" style="display:inline-block;background:${BRAND.orange};color:${BRAND.teal};font-weight:800;text-decoration:none;padding:14px 28px;border-radius:12px;font-size:15px;">${escapeHtml(cta.label)}</a>
       </td></tr>`
    : '';

  const unsubHtml = unsubscribeUrl
    ? `You are receiving this because you subscribed to Ashamei Foundation updates.<br/>
       <a href="${unsubscribeUrl}" style="color:${BRAND.muted};text-decoration:underline;">Unsubscribe</a> at any time.`
    : 'Ashamei Foundation';

  return `<!doctype html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f4f5f3;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f3;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
        <tr><td style="background:${BRAND.teal};padding:28px 32px;">${logo}</td></tr>
        <tr><td style="padding:32px 32px 8px;">
          <h1 style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.3;color:${BRAND.teal};">${escapeHtml(title)}</h1>
          ${intro ? `<p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:${BRAND.muted};">${escapeHtml(intro)}</p>` : ''}
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:${BRAND.ink};">${bodyHtml}</div>
        </td></tr>
        ${ctaHtml}
        <tr><td style="padding:20px 32px 28px;border-top:1px solid #eef0ee;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${BRAND.muted};">
          ${unsubHtml}
        </td></tr>
      </table>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#9ca3af;padding:16px;">© ${new Date().getFullYear()} Ashamei Foundation</div>
    </td></tr>
  </table>
</body></html>`;
}

/**
 * Sends one email. Returns true only when it was actually handed to the SMTP
 * server. Never throws for a delivery problem — it logs and returns false.
 */
export async function sendMail(opts: SendMailOptions): Promise<boolean> {
  if (!smtpConfigured()) return false;
  const transport = createSmtpTransport();
  try {
    await transport.sendMail({
      from: env.smtp.from,
      to: { address: opts.to, name: '' },
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      attachments: opts.attachments,
    });
    return true;
  } catch (error) {
    console.error('[mailer] send failed:', (error as Error)?.message || error);
    return false;
  } finally {
    transport.close();
  }
}

/* --------------------------------- Templates ------------------------------- */

export async function sendWelcomeEmail(email: string, unsubscribeToken: string): Promise<boolean> {
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeToken);
  const origin = webOrigin();
  const html = emailLayout({
    title: 'Welcome to Ashamei Foundation',
    intro: 'Thank you for subscribing. You will now receive our latest stories, programme updates and impact reports.',
    bodyHtml: `<p style="margin:0 0 12px;">We work at the grassroots across India in healthcare, education, livelihoods and sustainability — and we are glad to have you with us.</p>
               <p style="margin:0;">You can expect occasional updates, never spam.</p>`,
    cta: origin ? { label: 'Read our latest stories', url: `${origin}/blogs` } : undefined,
    unsubscribeUrl,
  });
  const text = `Welcome to Ashamei Foundation\n\nThank you for subscribing. You will now receive our latest stories, programme updates and impact reports.\n\n${origin ? `Read our latest stories: ${origin}/blogs\n\n` : ''}${unsubscribeUrl ? `Unsubscribe any time: ${unsubscribeUrl}\n` : ''}`;
  return sendMail({ to: email, subject: 'Welcome to Ashamei Foundation', html, text });
}

export interface BlogEmailData {
  title: string;
  slug: string;
  excerpt?: string;
  category?: string;
}

export async function sendBlogNotification(email: string, unsubscribeToken: string, blog: BlogEmailData): Promise<boolean> {
  const unsubscribeUrl = buildUnsubscribeUrl(unsubscribeToken);
  const origin = webOrigin();
  const url = origin ? `${origin}/blogs/${encodeURIComponent(blog.slug)}` : '';
  const html = emailLayout({
    title: blog.title,
    intro: blog.category ? `New story · ${blog.category}` : 'A new story from Ashamei Foundation',
    bodyHtml: `<p style="margin:0 0 12px;">${escapeHtml(blog.excerpt || 'We just published a new story on our work across India. Read the full piece on our website.')}</p>`,
    cta: url ? { label: 'Read the full story', url } : undefined,
    unsubscribeUrl,
  });
  const text = `${blog.title}\n\n${blog.excerpt || 'We just published a new story on our work across India.'}\n\n${url ? `Read it here: ${url}\n\n` : ''}${unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}\n` : ''}`;
  return sendMail({ to: email, subject: `New from Ashamei: ${blog.title}`, html, text });
}

export interface ContributionEmailData {
  to: string;
  name: string;
  amountLabel: string;
  dateLabel: string;
  receiptNumber?: string;
  program?: string;
  certificate?: Buffer;
  certificateFilename?: string;
}

export async function sendContributionEmail(data: ContributionEmailData): Promise<boolean> {
  const origin = webOrigin();
  const rows = [
    ['Amount', data.amountLabel],
    ['Date', data.dateLabel],
    data.program ? ['Programme', data.program] : null,
    data.receiptNumber ? ['Receipt number', data.receiptNumber] : null,
  ].filter(Boolean) as [string, string][];

  const tableRows = rows
    .map(([k, v]) => `<tr><td style="padding:6px 0;color:${BRAND.muted};">${escapeHtml(k)}</td><td style="padding:6px 0;text-align:right;font-weight:700;color:${BRAND.ink};">${escapeHtml(v)}</td></tr>`)
    .join('');

  const html = emailLayout({
    title: `Thank you, ${data.name || 'friend'}!`,
    intro: 'Your contribution to Ashamei Foundation has been received. It directly funds our work across India.',
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;border-top:1px solid #eef0ee;border-bottom:1px solid #eef0ee;margin:4px 0 16px;">${tableRows}</table>
               <p style="margin:0 0 8px;">Your Certificate of Appreciation is attached to this email.</p>
               <p style="margin:0;color:${BRAND.muted};font-size:13px;">Contributions are eligible for tax exemption under Section 80G.</p>`,
    cta: origin ? { label: 'View your contributions', url: `${origin}/my-donations` } : undefined,
  });
  const text = `Thank you, ${data.name || 'friend'}!\n\nYour contribution to Ashamei Foundation has been received.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nYour Certificate of Appreciation is attached. Contributions are eligible for tax exemption under Section 80G.\n`;

  const attachments: MailAttachment[] = data.certificate
    ? [{ filename: data.certificateFilename || 'ashamei-certificate.pdf', content: data.certificate, contentType: 'application/pdf' }]
    : [];

  return sendMail({ to: data.to, subject: 'Thank you for your contribution to Ashamei Foundation', html, text, attachments });
}
