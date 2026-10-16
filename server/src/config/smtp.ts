export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  configurationError?: string;
}

/** Canonical nonempty SMTP_* values win over compatible hosting aliases. */
export function readSmtpConfig(source: NodeJS.ProcessEnv): SmtpConfig {
  const first = (...names: string[]): string | undefined => {
    for (const name of names) {
      const value = source[name];
      if (value !== undefined && value.trim() !== '') return value;
    }
    return undefined;
  };
  const rawPort = first('SMTP_PORT', 'MAIL_PORT', 'EMAIL_PORT')?.trim();
  const rawSecure = first('SMTP_SECURE', 'MAIL_SECURE', 'EMAIL_SECURE')?.trim().toLowerCase();
  const secure = rawSecure === undefined ? Number(rawPort) === 465 : rawSecure === 'true';
  const port = rawPort === undefined ? (secure ? 465 : 587) : Number(rawPort);
  const user = (first('SMTP_USER', 'MAIL_USERNAME') || '').trim();
  const configurationError = rawSecure !== undefined && !['true', 'false'].includes(rawSecure)
    ? 'SMTP_SECURE must be true or false.'
    : !Number.isInteger(port) || port < 1 || port > 65535
      ? 'SMTP_PORT must be a valid port number.' : undefined;
  return {
    host: (first('SMTP_HOST', 'EMAIL_HOST') || '').trim(),
    port, secure, user,
    // Passwords are opaque: keep significant whitespace unchanged.
    password: first('SMTP_PASSWORD', 'MAIL_PASSWORD') || '',
    from: (first('SMTP_FROM', 'MAIL_FROM') || user).trim(),
    configurationError,
  };
}
