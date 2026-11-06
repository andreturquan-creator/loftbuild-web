#!/usr/bin/env node
/**
 * Focused visual QA for the command center and the surfaces it links to.
 *
 *   node scripts/capture-command-center.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:4000';
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9334;
const OUT = join(process.cwd(), 'shots');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDebugger() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) {
        return;
      }
    } catch {
      // not ready yet
    }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 0;
    this.pending = new Map();
    this.events = [];
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== undefined && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) {
          reject(new Error(`${message.error.message} (${message.error.code})`));
        } else {
          resolve(message.result);
        }
      } else if (message.method) {
        this.events.push(message);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      return `exception: ${result.exceptionDetails.text}`;
    }
    return result.result?.value;
  }

  async screenshot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
    console.log(`[shot] ${name}.png`);
  }
}

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=' + PORT,
    '--remote-allow-origins=*',
    '--user-data-dir=' + join(process.cwd(), '.chrome-command'),
    '--window-size=1440,1100',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

try {
  await mkdir(OUT, { recursive: true });
  await waitForDebugger();

  const target = await fetch(`http://127.0.0.1:${PORT}/json/new?url=about:blank`, {
    method: 'PUT',
  }).then((response) => response.json());

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  const cdp = new Cdp(socket);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1100,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const navigate = async (path, wait = 3_000) => {
    await cdp.send('Page.navigate', { url: `${BASE}${path}` });
    await sleep(wait);
  };

  await navigate('/api/auth/dev-login?next=/dashboard', 4_000);
  await cdp.evaluate(`localStorage.clear()`);
  await cdp.send('Page.reload');
  await sleep(3_500);

  console.log('[page]', await cdp.evaluate(`document.title`));
  console.log(
    '[heading]',
    await cdp.evaluate(`document.querySelector('h2')?.textContent?.trim()`),
  );
  await cdp.screenshot('cc-overview');

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(800);
  await cdp.screenshot('cc-overview-full');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1100,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(500);

  await navigate('/dashboard/leads');
  await cdp.screenshot('cc-leads');
  await cdp.evaluate(`
    (() => {
      const button = document.querySelector('button[aria-label^="Open details for"]');
      if (!button) return 'missing';
      button.click();
      return 'clicked';
    })()
  `);
  await sleep(1_200);
  await cdp.screenshot('cc-lead-drawer');
  await cdp.evaluate(`document.querySelector('button[aria-label="Close panel"]')?.click()`);
  await sleep(500);

  await navigate('/dashboard/discovery');
  await cdp.screenshot('cc-discovery');

  // Exercise a budget slider end to end: move £75 → £85 and confirm the
  // gateway round-trip settles back into the "Live" state.
  const setBudget = async (label, value) =>
    cdp.evaluate(`
      (() => {
        const input = document.querySelector('input[aria-label=${JSON.stringify(`Daily budget for ${label}`)}]');
        if (!input) return 'missing slider';
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(String(value))});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
        return input.value;
      })()
    `);

  console.log('[budget]', await setBudget('Loft conversions — London', 8_500));
  await sleep(1_000);
  console.log(
    '[budget saved]',
    await cdp.evaluate(`document.body.textContent.includes('Live')`),
  );
  await cdp.screenshot('cc-budget-slider');
  await setBudget('Loft conversions — London', 7_500);
  await sleep(1_500);

  await navigate('/dashboard/outreach');
  await cdp.evaluate(`
    (() => {
      const tab = [...document.querySelectorAll('[role="tab"]')].find((element) =>
        element.textContent.trim().startsWith('Activity'),
      );
      if (!tab) return 'missing';
      tab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      tab.click();
      return 'clicked';
    })()
  `);
  await sleep(2_000);
  await cdp.screenshot('cc-activity');

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await navigate('/dashboard', 3_000);
  await cdp.screenshot('cc-mobile');

  const consoleErrors = cdp.events.filter(
    (event) => event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error',
  );
  const exceptions = cdp.events.filter((event) => event.method === 'Runtime.exceptionThrown');
  console.log(`[console] errors=${consoleErrors.length} exceptions=${exceptions.length}`);
  for (const exception of exceptions.slice(0, 6)) {
    console.log(
      '[exception]',
      exception.params.exceptionDetails?.text,
      exception.params.exceptionDetails?.exception?.description,
    );
  }
  for (const error of consoleErrors.slice(0, 6)) {
    console.log('[console.error]', error.params.args?.map((arg) => arg.value ?? arg.description).join(' '));
  }

  await cdp.send('Browser.close').catch(() => undefined);
} catch (error) {
  console.error('[capture] failed:', error);
  process.exitCode = 1;
} finally {
  chrome.kill();
}
