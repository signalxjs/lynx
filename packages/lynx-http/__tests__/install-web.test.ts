/**
 * The global install on Lynx for the web (#1365): web-core gives the app's
 * worker `lynx` and `NativeModules` too, but no `Http` module, and the browser
 * has a whole fetch stack. All four globals stay the browser's, together: a
 * sigx `FormData` or `Headers` means nothing to the browser's `fetch`.
 *
 * Separate file so the import-time side effect is isolated.
 */
import { afterAll, expect, it, vi } from 'vitest';

const G = globalThis as unknown as Record<string, unknown>;
const NAMES = ['fetch', 'Headers', 'FormData', 'Response', 'TextDecoder'] as const;
const browser = Object.fromEntries(NAMES.map((n) => [n, G[n]]));
vi.stubGlobal('__WEB__', true); // what @sigx/lynx-plugin defines in a web bundle
vi.stubGlobal('NativeModules', {});
vi.stubGlobal('lynx', {});

const mod = await import('../src/index.js');

afterAll(() => {
    vi.unstubAllGlobals();
    Object.assign(globalThis, browser);
});

it('keeps the browser fetch stack, all of it', () => {
    for (const name of NAMES) expect(G[name], name).toBe(browser[name]);
    expect(G['fetch']).not.toBe(mod.fetch);
});

it('fills a gap a host leaves', async () => {
    vi.resetModules();
    delete G['Response'];
    const again = await import('../src/index.js');
    expect(G['Response']).toBe(again.Response);
    expect(G['fetch']).toBe(browser['fetch']);
});
