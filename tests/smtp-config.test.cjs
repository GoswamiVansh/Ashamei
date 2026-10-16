const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { readSmtpConfig } = require('../server/dist/config/smtp');

function loadCompiled(relative, dependencies, consoleStub = console) {
  const module = { exports: {} };
  const requireStub = name => {
    assert.ok(name in dependencies, `Unexpected dependency ${name}`);
    return dependencies[name];
  };
  const code = fs.readFileSync(path.join(__dirname, '../server/dist', relative), 'utf8');
  vm.runInNewContext(code, { module, exports: module.exports, require: requireStub, console: consoleStub, URL });
  return module.exports;
}
function mailHelper({ production = true, config = {}, verifyError } = {}) {
  const calls = { options: [], sent: [], verified: 0, closed: 0 };
  const env = {
    appUrl: 'https://foundation.example.test', isProduction: production,
    smtp: readSmtpConfig({ SMTP_HOST: 'smtp.example.test', SMTP_USER: 'sender@example.test', SMTP_PASSWORD: 'dummy-test-secret', ...config }),
  };
  const helper = loadCompiled('utils/passwordResetEmail.js', {
    '../config/env': env,
    nodemailer: { createTransport(options) {
      calls.options.push(options);
      return {
        async sendMail(message) { calls.sent.push(message); },
        async verify() { calls.verified++; if (verifyError) throw verifyError; },
        close() { calls.closed++; },
      };
    } },
  });
  return { helper, env, calls };
}

test('SMTP-01 hosting aliases map host, mailbox, password and fallback sender', () => {
  const config = readSmtpConfig({ EMAIL_HOST: 'smtpout.secureserver.net', MAIL_USERNAME: 'support@example.test', MAIL_PASSWORD: 'mailbox-secret' });
  assert.equal(config.host, 'smtpout.secureserver.net');
  assert.equal(config.user, 'support@example.test');
  assert.equal(config.password, 'mailbox-secret');
  assert.equal(config.from, 'support@example.test');
  assert.equal(config.port, 587); assert.equal(config.secure, false);
});

test('SMTP-02 nonempty canonical variables take precedence over aliases', () => {
  const config = readSmtpConfig({
    SMTP_HOST: 'canonical.example.test', EMAIL_HOST: 'alias.example.test',
    SMTP_USER: 'canonical@example.test', MAIL_USERNAME: 'alias@example.test',
    SMTP_PASSWORD: 'canonical-secret', MAIL_PASSWORD: 'alias-secret',
    SMTP_FROM: 'Custom Sender <custom@example.test>', MAIL_FROM: 'alias@example.test',
    SMTP_PORT: '465', MAIL_PORT: '587', EMAIL_PORT: '2525',
    SMTP_SECURE: 'true', MAIL_SECURE: 'false', EMAIL_SECURE: 'false',
  });
  assert.equal(config.host, 'canonical.example.test');
  assert.equal(config.user, 'canonical@example.test');
  assert.equal(config.password, 'canonical-secret');
  assert.equal(config.from, 'Custom Sender <custom@example.test>');
  assert.equal(config.port, 465); assert.equal(config.secure, true);
});

test('SMTP-03 blank template entries fall back to hosting aliases', () => {
  const config = readSmtpConfig({ SMTP_HOST: '', SMTP_USER: ' ', SMTP_PASSWORD: '', SMTP_FROM: '', SMTP_PORT: '', SMTP_SECURE: '',
    EMAIL_HOST: 'smtp.example.test', MAIL_USERNAME: 'sender@example.test', MAIL_PASSWORD: 'alias-secret', MAIL_PORT: '465' });
  assert.equal(config.host, 'smtp.example.test'); assert.equal(config.user, 'sender@example.test');
  assert.equal(config.password, 'alias-secret'); assert.equal(config.from, 'sender@example.test');
  assert.equal(config.port, 465); assert.equal(config.secure, true);
});

test('SMTP-04 explicit port 465 infers direct TLS when secure is omitted', () => {
  for (const name of ['SMTP_PORT', 'MAIL_PORT', 'EMAIL_PORT']) {
    const config = readSmtpConfig({ [name]: '465' });
    assert.equal(config.port, 465); assert.equal(config.secure, true);
  }
});

test('SMTP-05 secure flag alone derives the matching conventional port', () => {
  for (const name of ['SMTP_SECURE', 'MAIL_SECURE', 'EMAIL_SECURE']) {
    assert.equal(readSmtpConfig({ [name]: 'true' }).port, 465);
    assert.equal(readSmtpConfig({ [name]: ' FALSE ' }).port, 587);
  }
});

test('SMTP-06 MAIL port and security aliases take precedence over EMAIL aliases', () => {
  const config = readSmtpConfig({ MAIL_PORT: '587', EMAIL_PORT: '465', MAIL_SECURE: 'false', EMAIL_SECURE: 'true', MAIL_FROM: 'team@example.test', MAIL_USERNAME: 'login@example.test' });
  assert.equal(config.port, 587); assert.equal(config.secure, false); assert.equal(config.from, 'team@example.test');
});

test('SMTP-07 significant password whitespace is preserved', () => {
  assert.equal(readSmtpConfig({ MAIL_PASSWORD: '  a mailbox password  ' }).password, '  a mailbox password  ');
});

test('SMTP-08 invalid port and security settings disable mail configuration', () => {
  for (const config of [{ SMTP_PORT: '0' }, { SMTP_PORT: '65536' }, { SMTP_PORT: 'bad' }, { SMTP_PORT: '25.5' }, { SMTP_SECURE: 'yes' }]) {
    const { helper, env } = mailHelper({ config });
    assert.ok(env.smtp.configurationError); assert.equal(helper.smtpConfigured(), false);
    assert.equal(helper.passwordResetEmailConfigured(), false);
  }
});

test('SMTP-09 production submission uses STARTTLS and retains certificate verification', () => {
  const { helper, calls } = mailHelper();
  helper.createSmtpTransport();
  assert.equal(calls.options[0].secure, false); assert.equal(calls.options[0].requireTLS, true);
  assert.equal(calls.options[0].tls?.rejectUnauthorized, undefined);
  assert.equal(calls.options[0].logger, undefined); assert.equal(calls.options[0].debug, undefined);
});

test('SMTP-10 port 465 uses direct TLS and local test submission permits the test sink', () => {
  const direct = mailHelper({ config: { SMTP_PORT: '465' } });
  direct.helper.createSmtpTransport();
  assert.equal(direct.calls.options[0].secure, true); assert.equal(direct.calls.options[0].requireTLS, false);
  const local = mailHelper({ production: false, config: { SMTP_USER: '', SMTP_PASSWORD: '', SMTP_FROM: 'sender@example.test' } }); local.helper.createSmtpTransport();
  assert.equal(local.calls.options[0].requireTLS, false);
  const authenticatedDevelopment = mailHelper({ production: false }); authenticatedDevelopment.helper.createSmtpTransport();
  assert.equal(authenticatedDevelopment.calls.options[0].requireTLS, true);
});

test('SMTP-11 verification connects and authenticates without sending a message', async () => {
  const { helper, calls } = mailHelper();
  await helper.verifySmtpConnection();
  assert.equal(calls.verified, 1); assert.equal(calls.sent.length, 0); assert.equal(calls.closed, 1);
  assert.equal(calls.options[0].auth.user, 'sender@example.test');
});

test('SMTP-12 failed verification closes the transport', async () => {
  const { helper, calls } = mailHelper({ verifyError: new Error('test-only failure') });
  await assert.rejects(helper.verifySmtpConnection());
  assert.equal(calls.closed, 1); assert.equal(calls.sent.length, 0);
});

test('SMTP-13 reset delivery uses the same transport settings and sender fallback', async () => {
  const { helper, calls } = mailHelper({ config: { SMTP_PORT: '465' } });
  await helper.sendPasswordResetEmail('member@example.test', 'a'.repeat(64));
  assert.equal(calls.options[0].port, 465); assert.equal(calls.options[0].secure, true);
  assert.equal(calls.sent[0].from, 'sender@example.test');
  assert.equal(calls.sent[0].to.address, 'member@example.test');
  assert.ok(calls.sent[0].text.includes('https://foundation.example.test/reset-password#token='));
  assert.equal(calls.closed, 1);
});

test('SMTP-14 verify command rejects incomplete configuration before opening a connection', async () => {
  let verified = 0; const output = [];
  const cli = loadCompiled('scripts/verifySmtp.js', { '../utils/passwordResetEmail': {
    smtpConfigured: () => false, passwordResetEmailConfigured: () => true,
    verifySmtpConnection: async () => { verified++; },
  } }, { log: value => output.push(value), error: value => output.push(value) });
  assert.equal(await cli.verifySmtp(), 1); assert.equal(verified, 0);
  assert.match(output.join(' '), /configuration is incomplete or invalid/);
});

test('SMTP-15 verify command prints safe failure categories without raw errors or credentials', async () => {
  for (const code of ['EAUTH', 'ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'ETLS', 'OTHER']) {
    const output = [];
    const cli = loadCompiled('scripts/verifySmtp.js', { '../utils/passwordResetEmail': {
      smtpConfigured: () => true, passwordResetEmailConfigured: () => true,
      verifySmtpConnection: async () => { throw { code, message: 'private-mailbox-password', response: 'private-server-transcript' }; },
    } }, { log: value => output.push(value), error: value => output.push(value) });
    assert.equal(await cli.verifySmtp(), 1);
    assert.equal(output.join(' ').includes('private-'), false);
  }
});

test('SMTP-16 verify command requires a trusted frontend origin and reports successful no-message verification', async () => {
  let trustedOrigin = false, verified = 0; const output = [];
  const cli = loadCompiled('scripts/verifySmtp.js', { '../utils/passwordResetEmail': {
    smtpConfigured: () => true, passwordResetEmailConfigured: () => trustedOrigin,
    verifySmtpConnection: async () => { verified++; },
  } }, { log: value => output.push(value), error: value => output.push(value) });
  assert.equal(await cli.verifySmtp(), 1); assert.equal(verified, 0);
  trustedOrigin = true;
  assert.equal(await cli.verifySmtp(), 0); assert.equal(verified, 1);
  assert.match(output.join(' '), /No email was sent/);
});
