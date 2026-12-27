/**
 * Web implementation (runs in `@lynx-js/web-core`'s Worker): the browser's own
 * `Headers`, which its `fetch` needs.
 *
 * The web bundle swaps this file in through the plugin's `.web.js`
 * `extensionAlias` (signalxjs/lynx#697), and the native code leaves it.
 */

export const Headers = (globalThis as { Headers?: unknown }).Headers as typeof import('./headers.js').Headers;
