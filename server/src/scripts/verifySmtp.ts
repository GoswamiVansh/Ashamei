import { passwordResetEmailConfigured, smtpConfigured, verifySmtpConnection } from '../utils/passwordResetEmail';

export async function verifySmtp(): Promise<number> {
  if (!smtpConfigured()) {
    console.error('SMTP configuration is incomplete or invalid. Check host, port, security, username, password and sender settings.');
    return 1;
  }
  if (!passwordResetEmailConfigured()) {
    console.error('APP_URL must be a trusted frontend origin before password reset email can be enabled.');
    return 1;
  }
  try {
    await verifySmtpConnection();
    console.log('SMTP connection and authentication verified. No email was sent.');
    return 0;
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    // SMTP errors may contain credentials, addresses or server transcripts.
    // Only print fixed, actionable categories, never raw errors or responses.
    if (code === 'EAUTH') console.error('SMTP authentication failed. Check the configured mailbox username and password.');
    else if (code === 'ETIMEDOUT' || code === 'ECONNECTION') console.error('SMTP connection failed. Check the host, port and network access.');
    else if (code === 'ESOCKET' || code === 'ETLS') console.error('SMTP secure connection failed. Check TLS settings and the mail server certificate.');
    else console.error('SMTP verification failed. Check the mail service configuration and availability.');
    return 1;
  }
}

if (require.main === module) {
  void verifySmtp().then(code => { process.exitCode = code; });
}
