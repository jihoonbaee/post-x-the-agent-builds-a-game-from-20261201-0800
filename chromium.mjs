// A small Chrome DevTools Protocol client using Node's standard library.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function launchChromium(label = 'capture', width = 1080, height = 1920) {
  const root = resolve('.build', label);
  for (const dir of ['profile', 'tmp', 'cache', 'config', 'crashes']) {
    await mkdir(resolve(root, dir), { recursive: true });
  }
  const executable = process.env.CHROMIUM_BIN || '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
  const child = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--disable-extensions', '--disable-crash-reporter', '--no-first-run', '--no-default-browser-check',
    '--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--user-data-dir=${resolve(root, 'profile')}`, `--disk-cache-dir=${resolve(root, 'cache')}`,
    `--crash-dumps-dir=${resolve(root, 'crashes')}`, '--remote-debugging-pipe', 'about:blank'
  ], {
    stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
    env: { ...process.env, TMPDIR: resolve(root, 'tmp'), XDG_CACHE_HOME: resolve(root, 'cache'),
      XDG_CONFIG_HOME: resolve(root, 'config') }
  });
  let nextID = 0, buffer = '', errors = '';
  const pending = new Map();
  const pageErrors = [];
  child.stderr.on('data', bytes => { errors = (errors + bytes.toString()).slice(-5000); });
  child.stdio[4].on('data', bytes => {
    buffer += bytes.toString();
    for (let end; (end = buffer.indexOf('\0')) >= 0;) {
      const message = JSON.parse(buffer.slice(0, end)); buffer = buffer.slice(end + 1);
      if (message.method === 'Runtime.exceptionThrown') pageErrors.push(message.params.exceptionDetails);
      const waiter = pending.get(message.id);
      if (!waiter) continue;
      pending.delete(message.id); clearTimeout(waiter.timer);
      if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
      else waiter.resolve(message.result);
    }
  });
  function abort(error) {
    for (const waiter of pending.values()) { clearTimeout(waiter.timer); waiter.reject(error); }
    pending.clear();
  }
  child.on('error', abort);
  child.on('exit', (code, signal) => abort(new Error(`Chromium exited: ${code}/${signal}\n${errors}`)));
  function send(method, params = {}, sessionId) {
    return new Promise((resolveCall, reject) => {
      const id = ++nextID;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timed out: ${method}\n${errors}`)); }, 30000);
      pending.set(id, { resolve: resolveCall, reject, timer });
      child.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
    });
  }
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params = {}) => send(method, params, sessionId);
  await call('Page.enable'); await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  return {
    call, evaluate, pageErrors,
    async open(filename, query = '', ready = 'document.readyState === "complete"') {
      await call('Page.navigate', { url: pathToFileURL(resolve(filename)).href + query });
      for (let attempt = 0; attempt < 150; attempt++) {
        if (await evaluate(ready)) return;
        await new Promise(resolveWait => setTimeout(resolveWait, 50));
      }
      throw new Error(`Page did not become ready: ${filename}`);
    },
    async screenshot() {
      return Buffer.from((await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64');
    },
    async close() {
      try { await send('Browser.close'); } catch { /* The browser can close before its reply. */ }
      if (child.exitCode === null) {
        await new Promise(resolveExit => {
          const timer = setTimeout(() => { child.kill('SIGTERM'); resolveExit(); }, 2000);
          child.once('exit', () => { clearTimeout(timer); resolveExit(); });
        });
      }
    }
  };
}
