/**
 * Web implementation (runs in `@lynx-js/web-core`'s Worker): the browser's own
 * `FormData`. A file goes in as a `Blob` or `File`. A `{ uri }` handle, which
 * the native one takes, would become the text "[object Object]" here: read it
 * first, `form.append('file', await (await globalThis.fetch(asset.uri)).blob(), asset.name)`.
 *
 * The web bundle swaps this file in through the plugin's `.web.js`
 * `extensionAlias` (signalxjs/lynx#697), and the native code leaves it.
 */

export const FormData = (globalThis as { FormData?: unknown }).FormData as typeof import('./form-data.js').FormData;
export { isFileHandle } from './file-handle.js';
