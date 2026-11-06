#!/usr/bin/env node
/**
 * In-process Next.js development server.
 *
 * The default `next dev` CLI forks a worker process, which some confined
 * environments deny. This custom server prepares Next on the main thread and
 * serves it through Node's HTTP server, so `pnpm dev:local` works there too.
 *
 *   node scripts/dev-server.mjs [port]
 */
import { createServer } from 'node:http';
import nextEnv from '@next/env';
import next from 'next';

const { loadEnvConfig } = nextEnv;

const port = Number(process.argv[2] ?? process.env.PORT ?? 4000);
const hostname = '127.0.0.1';
const dev = !process.argv.includes('--prod');

// The `next` CLI loads .env.local for you; a custom server must do it explicitly.
process.env.NODE_ENV = dev ? 'development' : 'production';
loadEnvConfig(process.cwd(), dev);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error('[dev-server] request failed', error);
    response.statusCode = 500;
    response.end('Internal server error');
  });
}).listen(port, hostname, () => {
  console.log(`[dev-server] ${dev ? 'development' : 'production'} http://${hostname}:${port}`);
});
