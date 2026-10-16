import nodemailer from 'nodemailer';
import env from '../config/env';

/** Fail closed without tying an unavailable-mail response to account existence. */
export function passwordResetEmailConfigured(): boolean {
  try {
    const origin = new URL(env.appUrl);
    const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
    if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash ||
      (env.isProduction && origin.protocol !== 'https:' && !localHost)) return false;
    return smtpConfigured();
  } catch { return false; }
}

export function smtpConfigured(): boolean {
  const { host, port, user, password, from, configurationError } = env.smtp;
  return !configurationError && !!host && !/[\r\n]/.test(host) && Number.isInteger(port) && port > 0 && port <= 65535 &&
    !!from && !/[\r\n]/.test(from) && /(?:^|<)[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>?$/.test(from) &&
    (!!user === !!password);
}

/** Shared by delivery and the no-message SMTP verification command. */
export function createSmtpTransport() {
  const { host, port, secure, user, password } = env.smtp;
  return nodemailer.createTransport({
    host, port, secure,
    auth: user ? { user, pass: password } : undefined,
    // Port 465 starts TLS immediately. Credentials must never be sent without
    // STARTTLS on other ports, even during development. The local test sink is
    // unauthenticated; production relays always require encrypted submission.
    requireTLS: (env.isProduction || !!user) && !secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

export async function verifySmtpConnection(): Promise<void> {
  const transport = createSmtpTransport();
  try { await transport.verify(); }
  finally { transport.close(); }
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const transport = createSmtpTransport();
  const url = `${new URL(env.appUrl).origin}/reset-password#token=${token}`;
  try {
    await transport.sendMail({
      from: env.smtp.from, to: { address: email, name: '' },
      subject: 'Reset your Ashamei Foundation password',
      text: `A password reset was requested for your Ashamei Foundation account.\n\nChoose a new password using this link:\n${url}\n\nThis link expires in 15 minutes and can only be used once. If you did not request this, you can ignore this email; your password has not changed.\n\nAshamei Foundation`,
    });
  } finally {
    transport.close();
  }
}
