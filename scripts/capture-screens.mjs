#!/usr/bin/env node
/**
 * Visual QA harness (development only).
 *
 * Launches headless Chrome, authenticates through the dev-login route, then
 * drives the dashboard over the DevTools protocol to capture screens that need
 * interaction (drawer, template studio, cadence dialog, connection sheet) and
 * exercises a real manual send through the BFF proxy.
 *
 *   node scripts/capture-screens.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SignJWT } from 'jose/jwt/sign';

const BASE = process.argv[2] ?? 'http://localhost:4000';
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const OUT = join(process.cwd(), 'shots');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDebugger() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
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
    '--user-data-dir=' + join(process.cwd(), '.chrome-cdp'),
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

  const navigate = async (path, wait = 2_500) => {
    await cdp.send('Page.navigate', { url: `${BASE}${path}` });
    await sleep(wait);
  };

  const clickTab = async (label) => {
    const result = await cdp.evaluate(`
      (() => {
        const tab = [...document.querySelectorAll('[role="tab"]')].find((element) =>
          element.textContent.trim().startsWith(${JSON.stringify(label)}),
        );
        if (!tab) return 'missing';
        tab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
        tab.click();
        return 'clicked';
      })()
    `);
    await sleep(1_000);
    return result;
  };

  await navigate(`/api/auth/dev-login?next=/dashboard/leads`, 3_500);
  await navigate('/dashboard/leads', 3_000);
  await cdp.evaluate(`localStorage.clear()`);
  await cdp.send('Page.reload');
  await sleep(2_500);
  await cdp.screenshot('cdp-leads');

  await cdp.evaluate(`
    (() => {
      const button = document.querySelector('button[aria-label^="Open details for"]');
      if (!button) return 'missing';
      button.click();
      return 'clicked';
    })()
  `);
  await sleep(1_200);
  await cdp.screenshot('cdp-lead-drawer');

  // Scroll the drawer to the outreach composer.
  await cdp.evaluate(`
    (() => {
      const panels = [...document.querySelectorAll('[data-slot="sheet-content"] div')];
      const scroller = panels.find((element) => element.scrollHeight > element.clientHeight + 200 && element.classList.contains('overflow-y-auto'));
      if (!scroller) return 'missing';
      scroller.scrollTop = scroller.scrollHeight;
      return 'scrolled';
    })()
  `);
  await sleep(700);
  await cdp.screenshot('cdp-drawer-outreach');

  // Exercise a real manual send through the BFF proxy.
  console.log(
    '[send]',
    await cdp.evaluate(`
      (() => {
        const subject = document.querySelector('#outreach-subject');
        const body = document.querySelector('#outreach-body');
        if (!subject || !body) return 'missing fields';
        const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        const setTextarea = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setInput.call(subject, 'Quick question about your loft');
        subject.dispatchEvent(new Event('input', { bubbles: true }));
        setTextarea.call(body, 'Hi {{firstName}}, thanks for your enquiry. Can I call you this afternoon?');
        body.dispatchEvent(new Event('input', { bubbles: true }));
        return 'filled';
      })()
    `),
  );
  await sleep(500);
  console.log(
    '[send]',
    await cdp.evaluate(`
      (() => {
        const button = [...document.querySelectorAll('button')].find((element) =>
          element.textContent.trim().startsWith('Send Email'),
        );
        if (!button) return 'missing button';
        button.click();
        return 'submitted';
      })()
    `),
  );
  await sleep(2_000);
  await cdp.screenshot('cdp-send-success');

  await cdp.evaluate(`document.querySelector('button[aria-label="Close panel"]')?.click()`);
  await sleep(600);
  await cdp.evaluate(`document.querySelector('button[aria-label="Table view"]')?.click()`);
  await sleep(800);
  await cdp.screenshot('cdp-table');

  await cdp.evaluate(`document.querySelector('button[aria-label="Select Sarah Mitchell"]')?.click()`);
  await sleep(500);
  await cdp.evaluate(`
    (() => {
      const button = [...document.querySelectorAll('button')].find((element) =>
        element.textContent.trim() === 'Send follow-up',
      );
      if (!button) return 'missing';
      button.click();
      return 'clicked';
    })()
  `);
  await sleep(900);
  await cdp.screenshot('cdp-bulk-dialog');
  await cdp.evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel')?.click()`);

  await navigate('/dashboard/outreach', 2_500);
  console.log('[tabs]', await clickTab('Templates'));
  await cdp.screenshot('cdp-templates');

  console.log(
    '[template]',
    await cdp.evaluate(`
      (() => {
        const item = [...document.querySelectorAll('aside button')].find((element) =>
          element.textContent.includes('hot_lead_email'),
        );
        if (!item) return 'missing';
        item.click();
        return 'clicked';
      })()
    `),
  );
  await sleep(1_200);
  await cdp.screenshot('cdp-template-editor');

  await navigate('/dashboard/outreach', 2_500);
  console.log(
    '[cadence]',
    await cdp.evaluate(`
      (() => {
        const button = [...document.querySelectorAll('button')].find((element) =>
          element.textContent.includes('New cadence'),
        );
        if (!button) return 'missing';
        button.click();
        return 'clicked';
      })()
    `),
  );
  await sleep(1_000);
  await cdp.screenshot('cdp-cadence-dialog');

  await navigate('/dashboard/outreach', 2_500);
  console.log('[tabs]', await clickTab('Activity'));
  await sleep(6_000);
  await cdp.screenshot('cdp-activity');

  await navigate('/dashboard/discovery', 3_000);
  console.log(
    '[connect]',
    await cdp.evaluate(`
      (() => {
        const button = [...document.querySelectorAll('button')].find((element) =>
          element.textContent.includes('Connect account'),
        );
        if (!button) return 'missing';
        button.click();
        return 'clicked';
      })()
    `),
  );
  await sleep(1_200);
  await cdp.screenshot('cdp-connect-sheet');

  await navigate('/dashboard/billing', 3_000);
  await cdp.screenshot('cdp-billing');

  await navigate('/dashboard/discovery', 3_000);
  await cdp.screenshot('cdp-discovery');

  await navigate('/dashboard/settings', 3_000);
  const settingsSummary = await cdp.evaluate(
    `JSON.stringify({
      title: document.querySelector('h2')?.textContent?.trim(),
      sections: [...document.querySelectorAll('h3')].map((node) => node.textContent.trim()),
      roleRows: document.querySelectorAll('table tbody tr').length,
    })`,
  );
  console.log('[settings]', settingsSummary);
  await cdp.screenshot('cdp-settings');

  // Full-page capture so the role matrix below the fold is reviewable.
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 2600,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(700);
  await cdp.screenshot('cdp-settings-full');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1100,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(500);

  // Zod validation: an empty name must never reach the gateway.
  const setWorkspaceName = async (name) => {
    return cdp.evaluate(`
      (() => {
        const input = document.querySelector('#workspace-name');
        if (!input) return 'missing';
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(name)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return input.value;
      })()
    `);
  };
  const clickSave = `
    (() => {
      const button = [...document.querySelectorAll('button')].find((element) =>
        element.textContent.trim() === 'Save changes',
      );
      if (!button) return 'missing';
      button.click();
      return 'clicked';
    })()
  `;

  await setWorkspaceName('');
  await sleep(300);
  await cdp.evaluate(clickSave);
  await sleep(900);
  console.log(
    '[settings validation]',
    await cdp.evaluate(
      `JSON.stringify({
        error: [...document.querySelectorAll('[role="alert"]')].map((node) => node.textContent.trim()),
        name: document.querySelector('#workspace-name')?.getAttribute('aria-invalid'),
      })`,
    ),
  );
  await cdp.screenshot('cdp-settings-validation');

  // Round-trip a real rename through the BFF, then restore the fixture name.
  await setWorkspaceName('North & Co Lofts (QA)');
  await sleep(300);
  await cdp.evaluate(clickSave);
  await sleep(2_500);
  console.log(
    '[settings rename]',
    await cdp.evaluate(
      `JSON.stringify({
        name: document.querySelector('#workspace-name')?.value,
        sidebar: document.querySelector('aside')?.textContent?.includes('North & Co Lofts (QA)') ?? false,
        saved: document.body.textContent.includes('Workspace updated'),
      })`,
    ),
  );
  await cdp.screenshot('cdp-settings-renamed');

  await setWorkspaceName('North & Co Lofts');
  await sleep(300);
  await cdp.evaluate(clickSave);
  await sleep(2_500);

  await navigate('/api/auth/logout', 2_000);
  await cdp.screenshot('cdp-login');

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await cdp.evaluate(`localStorage.clear()`);
  await navigate('/api/auth/dev-login?next=/dashboard/leads', 3_000);
  await navigate('/dashboard/leads', 3_000);
  await cdp.screenshot('cdp-mobile-leads');
  await navigate('/dashboard/settings', 3_000);
  await cdp.screenshot('cdp-mobile-settings');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1100,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Operator RBAC: a session whose role must not see billing or write controls.
  const operatorToken = await new SignJWT({
    session: {
      provider: 'dev',
      user: {
        userId: '00000000-0000-4000-8000-000000000002',
        tenantId: '00000000-0000-4000-8000-000000000000',
        role: 'operator',
        name: 'Priya Shah',
        email: 'priya@loftbuild.os',
      },
    },
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer('loftbuild-web')
    .setAudience('loftbuild-web-session')
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET ?? 'loftbuild-local-verification-secret-0123456789abcdef'));

  await cdp.send('Network.enable');
  await cdp.send('Network.setCookie', {
    name: 'lb_session',
    value: operatorToken,
    url: BASE,
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
  });
  await navigate('/dashboard/leads', 3_000);
  const operatorNav = await cdp.evaluate(
    `JSON.stringify([...document.querySelectorAll('aside a')].map((link) => link.textContent.trim()))`,
  );
  console.log('[operator nav]', operatorNav);
  await cdp.screenshot('cdp-operator-leads');

  await navigate('/dashboard/billing', 2_500);
  const billingDenied = await cdp.evaluate(`document.body.textContent.includes('Billing is restricted')`);
  console.log('[operator billing denied]', billingDenied);
  await cdp.screenshot('cdp-operator-billing');

  const consoleErrors = cdp.events.filter(
    (event) => event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error',
  );
  const exceptions = cdp.events.filter((event) => event.method === 'Runtime.exceptionThrown');
  console.log(`[console] errors=${consoleErrors.length} exceptions=${exceptions.length}`);
  for (const exception of exceptions.slice(0, 5)) {
    console.log(
      '[exception]',
      exception.params.exceptionDetails?.text,
      exception.params.exceptionDetails?.exception?.description,
    );
  }
  for (const error of consoleErrors.slice(0, 5)) {
    console.log('[console.error]', error.params.args?.map((arg) => arg.value ?? arg.description).join(' '));
  }

  await cdp.send('Browser.close').catch(() => undefined);
} catch (error) {
  console.error('[capture] failed:', error);
  process.exitCode = 1;
} finally {
  chrome.kill();
}
