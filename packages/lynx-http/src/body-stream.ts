/** The chunk queue behind a native `Response.body`. Its own file, because the web build has no use for the rest of `response.ts`. */
interface PendingRead {
    resolve: (r: { done: boolean; value?: Uint8Array }) => void;
    reject: (e: unknown) => void;
}

/**
 * Minimal ReadableStream-like backing `Response.body`. Exposes exactly
 * what byte consumers use: `getReader()` → `{ read, cancel, releaseLock }`.
 * Backpressure is not implemented — chunks queue in JS until read (same
 * tradeoff as `@sigx/lynx-websocket`).
 */
export class BodyStream {
    private chunks: Uint8Array[] = [];
    private ended = false;
    private error: unknown = null;
    private pending: PendingRead[] = [];
    private lockedFlag = false;
    private disturbedFlag = false;
    /** Called when the consumer cancels mid-stream — aborts the request. */
    onCancel: ((reason?: unknown) => void) | null = null;

    get locked(): boolean {
        return this.lockedFlag;
    }

    /** WHATWG "disturbed": a reader has been acquired on this stream. */
    get disturbed(): boolean {
        return this.disturbedFlag;
    }

    /** Native side delivered body bytes. */
    push(chunk: Uint8Array): void {
        if (this.ended || this.error) return;
        const waiter = this.pending.shift();
        if (waiter) waiter.resolve({ done: false, value: chunk });
        else this.chunks.push(chunk);
    }

    /** Native side signalled `done`. */
    end(): void {
        if (this.ended || this.error) return;
        this.ended = true;
        for (const w of this.pending.splice(0)) w.resolve({ done: true });
    }

    /** Native side signalled `error` (or the request was aborted). */
    fail(err: unknown): void {
        if (this.ended || this.error) return;
        this.error = err;
        for (const w of this.pending.splice(0)) w.reject(err);
    }

    getReader(): {
        read(): Promise<{ done: boolean; value?: Uint8Array }>;
        cancel(reason?: unknown): Promise<void>;
        releaseLock(): void;
    } {
        if (this.lockedFlag) {
            throw new TypeError('[@sigx/lynx-http] BodyStream.getReader failed: already locked to a reader');
        }
        this.lockedFlag = true;
        this.disturbedFlag = true;
        return {
            read: () => {
                if (this.error) return Promise.reject(this.error);
                const queued = this.chunks.shift();
                if (queued) return Promise.resolve({ done: false, value: queued });
                if (this.ended) return Promise.resolve({ done: true });
                return new Promise((resolve, reject) => {
                    this.pending.push({ resolve, reject });
                });
            },
            cancel: (reason?: unknown) => {
                this.chunks = [];
                if (!this.ended && !this.error) {
                    this.onCancel?.(reason);
                    this.end();
                }
                return Promise.resolve();
            },
            releaseLock: () => {
                this.lockedFlag = false;
            },
        };
    }
}
