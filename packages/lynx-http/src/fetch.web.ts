/**
 * Web implementation (runs in `@lynx-js/web-core`'s Worker): the browser's own
 * `fetch`. It knows nothing of the native extras: `onUploadProgress` is
 * ignored, and a cross-origin server must allow the page (CORS).
 *
 * The web bundle swaps this file in through the plugin's `.web.js`
 * `extensionAlias` (signalxjs/lynx#697), and the native code leaves it.
 */

const host = globalThis as { fetch?: (...args: unknown[]) => unknown };

/** The browser's `fetch`, bound: called as `http.fetch(url)` it would throw "Illegal invocation". */
export const fetch = host.fetch?.bind(globalThis) as unknown as typeof import('./fetch.js').fetch;

/** Whether the host has a `fetch` (true in every browser and Worker). */
export function isHttpAvailable(): boolean {
    return typeof host.fetch === 'function';
}
