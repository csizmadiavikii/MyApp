import crypto from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';

const REQUIRED_SMTP_SETTINGS = ['SMTP_HOST', 'MAIL_FROM'];
const SMTP_SETTINGS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_REQUIRE_TLS'];

export function getMailStatus(env = process.env) {
  if (env.MAIL_OUTBOX_DIR) return { configured: true, mode: 'outbox', missing: [] };

  const missing = REQUIRED_SMTP_SETTINGS.filter(key => !env[key]);
  if (env.SMTP_PORT && !isValidPort(env.SMTP_PORT)) missing.push('SMTP_PORT (invalid)');
  return { configured: missing.length === 0, mode: 'smtp', missing };
}

function isValidPort(value) {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port < 65536;
}

let smtpTransport = null;
let smtpSignature = null;

function getSmtpTransport(env) {
  const signature = JSON.stringify(SMTP_SETTINGS.map(key => env[key] ?? null));
  if (!smtpTransport || signature !== smtpSignature) {
    smtpTransport?.close?.();
    const port = Number(env.SMTP_PORT) || 587;
    smtpTransport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,

      secure: port === 465,
      requireTLS: port !== 465 && env.SMTP_REQUIRE_TLS !== 'false',
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
    smtpSignature = signature;
  }
  return smtpTransport;
}

export function _smtpTransportForTest(env) {
  return getSmtpTransport(env);
}

export async function sendMail({ to, subject, text }, env = process.env) {
  const status = getMailStatus(env);
  if (!status.configured) {
    throw Object.assign(new Error('E-mail-küldés nincs beállítva.'), {
      code: 'MAIL_NOT_CONFIGURED',
    });
  }

  const message = { from: env.MAIL_FROM || 'MyApp <no-reply@localhost>', to, subject, text };

  if (status.mode === 'outbox') {
    const stream = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
    const info = await stream.sendMail(message);
    await mkdir(env.MAIL_OUTBOX_DIR, { recursive: true, mode: 0o700 });
    await writeFile(
      path.join(env.MAIL_OUTBOX_DIR, `${Date.now()}-${crypto.randomUUID()}.eml`),
      info.message,
      { mode: 0o600 },
    );
    return;
  }

  await getSmtpTransport(env).sendMail(message);
}
