/**
 * The upload line the README gives for the web. `pnpm typecheck` compiles it
 * here; the test keeps it the same line as in the README and the source.
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FormData, type FileHandleLike } from '../src/index.js';

export async function readmeUpload(form: FormData, asset: FileHandleLike): Promise<void> {
    form.append('file', await (await globalThis.fetch(asset.uri)).blob(), asset.name);
    // @ts-expect-error neither a string, a handle nor a Blob
    form.append('file', { name: 'x' });
}

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

it('is the line in the README and in form-data.web.ts', () => {
    const line = /form\.append\('file', await .*;/.exec(read('./web-upload-readme.test.ts'))![0].slice(0, -1);
    expect(read('../README.md')).toContain(`\`${line}\``);
    expect(read('../src/form-data.web.ts')).toContain(`\`${line}\``);
});
