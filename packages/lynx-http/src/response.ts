/**
 * WHATWG-shaped `Response` with a ReadableStream-like `.body`.
 *
 * The body is a chunk queue fed by native `chunk` events. With the
 * buffered native implementation (#249) it receives a single chunk then
 * `end()`; the streaming implementation (#250) feeds it incrementally.
 * Either way `getReader()` / `text()` / `json()` behave identically, so
 * SSE consumers written against the streaming build run unchanged on the
 * buffered one (they just see one big chunk).
 */
import { BodyStream } from './body-stream.js';
import { Headers } from './headers.js';
import { SigxTextDecoder } from './codec.js';

export { BodyStream };

export class Response {
    readonly status: number;
    readonly statusText: string;
    readonly headers: Headers;
    readonly url: string;
    readonly body: BodyStream;
    private bodyUsed_ = false;

    constructor(init: { status: number; statusText: string; headers: Headers; url: string; body: BodyStream }) {
        this.status = init.status;
        this.statusText = init.statusText;
        this.headers = init.headers;
        this.url = init.url;
        this.body = init.body;
    }

    get ok(): boolean {
        return this.status >= 200 && this.status < 300;
    }

    get bodyUsed(): boolean {
        // Reader-based consumption disturbs the body too — `bodyUsed` must
        // reflect it (WHATWG semantics), not just text()/json()/arrayBuffer().
        return this.bodyUsed_ || this.body.disturbed;
    }

    async arrayBuffer(): Promise<ArrayBuffer> {
        const parts = await this.drain();
        let total = 0;
        for (const p of parts) total += p.byteLength;
        const out = new Uint8Array(total);
        let off = 0;
        for (const p of parts) {
            out.set(p, off);
            off += p.byteLength;
        }
        return out.buffer;
    }

    async text(): Promise<string> {
        const parts = await this.drain();
        const decoder = new SigxTextDecoder();
        let out = '';
        for (const p of parts) out += decoder.decode(p, { stream: true });
        out += decoder.decode();
        return out;
    }

    async json(): Promise<unknown> {
        return JSON.parse(await this.text());
    }

    private async drain(): Promise<Uint8Array[]> {
        if (this.bodyUsed) {
            throw new TypeError('[@sigx/lynx-http] reading the response body failed: already consumed');
        }
        this.bodyUsed_ = true;
        const reader = this.body.getReader();
        try {
            const parts: Uint8Array[] = [];
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) parts.push(value);
            }
            return parts;
        } finally {
            // WHATWG behavior: the lock clears once consumption finishes,
            // even when the read loop throws.
            reader.releaseLock();
        }
    }
}
