# @sigx/lynx-http

WHATWG `fetch` for sigx-lynx — the HTTP transport the Lynx BG runtime doesn't ship. URLSession on iOS, OkHttp on Android, exposed behind the fetch API so portable web code works unchanged.

This completes the web-platform networking split:

| Package | Web analog |
| --- | --- |
| `@sigx/lynx-http` | `fetch` |
| [`@sigx/lynx-websocket`](https://sigx.dev/lynx/modules/websocket/overview/) | `WebSocket` |
| [`@sigx/lynx-network`](https://sigx.dev/lynx/modules/network/overview/) | `navigator.onLine` (status only) |

## 📚 Documentation

Full API, spec deviations, multipart uploads, streaming/SSE and live examples → **[sigx.dev/lynx/modules/http/overview](https://sigx.dev/lynx/modules/http/overview/)**

## Install

**You usually don't.** The umbrella `@sigx/lynx` depends on this package and imports it for its side effect, so every app gets a global `fetch` (plus `Headers`, `FormData`, `Response`, a UTF-8 `TextDecoder`) out of the box. Standalone installs (`pnpm add @sigx/lynx-http`) work the same way. Opt out with `excludeModules: ['@sigx/lynx-http']` in `signalx.config.ts`.

> ⚠️ **Don't call a *bare* `fetch(...)` on-device.** The Lynx BG runtime wraps the bundle in a factory whose `fetch` parameter shadows `globalThis.fetch`. Import it explicitly — **`import { fetch } from '@sigx/lynx'`** (recommended) or read **`globalThis.fetch(...)`** directly — so it resolves to the sigx implementation. (signalxjs/lynx#373, #378.)

## A taste

```ts
import { fetch } from '@sigx/lynx'; // required on-device (see warning above)

const res = await fetch('https://api.example.com/items', {
    headers: { Authorization: `Bearer ${token}` },
});
const items = await res.json();
```

Multipart uploads stream file bytes natively (without crossing the JS bridge), and streaming responses (`res.body.getReader()`) deliver SSE chunks incrementally. The full API, the spec deviations, request logging (under the `http` namespace) and the bridge protocol are documented on the docs site.

## Web

On the web this package is the browser's own `fetch`, `Headers`, `FormData` and `Response`. That holds for the imports and for the globals, which it leaves alone. The native code is not in the web bundle. `isHttpAvailable()` is `true`.

What differs from native:

- **Cross-origin requests** follow the browser's rules: the server must allow your page (CORS).
- **Files** go into a `FormData` as a `Blob`. The browser turns a `{ uri }` handle into the text `[object Object]` without an error. For a picked file, use `form.append('file', await (await globalThis.fetch(asset.uri)).blob(), asset.name)`. (`globalThis.fetch` is the same function, but TypeScript knows `blob()` there. The imported `Response` has the types of the native one.) On a device a `Blob` throws a `TypeError`.
- **`onUploadProgress`** is ignored.
- **`Response.body`** is a standard `ReadableStream`.

## License

MIT
