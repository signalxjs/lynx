/**
 * Web implementation (runs in `@lynx-js/web-core`'s Worker): the browser's own
 * `Response`, as its `fetch` returns it.
 *
 * The web bundle swaps this file in through the plugin's `.web.js`
 * `extensionAlias` (signalxjs/lynx#697), and the native code leaves it.
 */

export const Response = (globalThis as { Response?: unknown }).Response as typeof import('./response.js').Response;
export { BodyStream } from './body-stream.js';
