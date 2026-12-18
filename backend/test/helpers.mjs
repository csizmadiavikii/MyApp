import { spawn } from 'node:child_process';
import net from 'node:net';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'server.js');

const MAIL_ENV_KEYS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'MAIL_OUTBOX_DIR'];

const LOCAL_ONLY_ENV_KEYS = ['RESET_CODE_SECRET'];

export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

export async function startServer(dataDir, extraEnv = {}, { logs } = {}) {
  const port = await freePort();
  const env = {
    ...process.env,
    PORT: String(port),
    DATA_DIR: dataDir,

    OPENAI_API_KEY: '',
    OPENAI_BASE_URL: 'http://127.0.0.1:9',
  };
  [...MAIL_ENV_KEYS, ...LOCAL_ONLY_ENV_KEYS].forEach(key => delete env[key]);
  Object.assign(env, { MAIL_OUTBOX_DIR: path.join(dataDir, 'outbox') }, extraEnv);

  const child = spawn(process.execPath, [SERVER_PATH], {
    env,
    stdio: logs ? ['ignore', 'pipe', 'pipe'] : 'ignore',
  });
  if (logs) {
    child.stdout.on('data', chunk => logs.push(String(chunk)));
    child.stderr.on('data', chunk => logs.push(String(chunk)));
  }
  const exited = new Promise(resolve => child.once('exit', code => resolve(code)));
  const baseUrl = `http://127.0.0.1:${port}`;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const res = await fetch(`${baseUrl}/health`);
      if (res.ok) return { child, baseUrl, dataDir, exited };
    } catch {}
    if (child.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  child.kill();
  throw new Error('server did not start');
}

export function stopServer(server) {
  if (server.child.exitCode !== null) return Promise.resolve();
  return new Promise(resolve => {
    server.child.once('exit', resolve);
    server.child.kill();
  });
}

export function client(baseUrl) {
  return async function call(method, urlPath, { token, body, rawBody, headers } = {}) {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: {
        ...(body || rawBody ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: rawBody ?? (body ? JSON.stringify(body) : undefined),
    });
    const type = res.headers.get('content-type') || '';
    const data = type.includes('application/json')
      ? await res.json().catch(() => ({}))
      : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers };
  };
}

export async function isolatedServer(extraEnv = {}, options = {}) {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'myapp-test-'));
  const server = await startServer(dataDir, extraEnv, options);
  const call = client(server.baseUrl);
  let counter = 0;

  return {
    ...server,
    call,
    async register(extra = {}) {
      counter += 1;
      const email = `user${counter}@example.com`;
      const res = await call('POST', '/auth/register', {
        body: { name: 'Teszt', email, password: 'secret123', ...extra },
      });
      if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
      return { ...res.data, email };
    },
    async readOutbox(to) {
      const dir = path.join(dataDir, 'outbox');
      const files = (await readdir(dir).catch(() => [])).sort();
      const mails = await Promise.all(files.map(file => readFile(path.join(dir, file), 'utf8')));
      return mails.filter(mail => mail.includes(`To: ${to}`));
    },
    async close() {
      await stopServer(server);
      await rm(dataDir, { recursive: true, force: true });
    },
  };
}

export async function waitFor(check, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  let value = await check();
  while (!value && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 20));
    value = await check();
  }
  return value;
}

export function codeFromMail(mail) {
  const body = mail?.split('\n\n').slice(1).join('\n\n');
  return body?.match(/\b(\d{6})\b/)?.[1];
}
