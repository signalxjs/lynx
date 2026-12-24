/** File handles: how a native `FormData` names a file without reading it. */
export interface FileHandleLike {
    /** `file://` or (Android) `content://` URI of the file to upload. */
    uri: string;
    /** File name for the `Content-Disposition` filename. */
    name?: string;
    /** MIME type — picker-asset spelling. */
    mimeType?: string;
    /** MIME type — React Native convention spelling. */
    type?: string;
    /** Size in bytes (informational; not sent on the wire). */
    size?: number;
}

export type FormDataEntryValueLike = string | FileHandleLike;

/**
 * A browser `Blob` or `File`, by its shape: the types also have to work in an
 * app without the DOM types.
 */
export interface BlobLike {
    readonly size: number;
    readonly type: string;
    arrayBuffer(): Promise<ArrayBuffer>;
}

export function isFileHandle(value: unknown): value is FileHandleLike {
    return typeof value === 'object'
        && value !== null
        && typeof (value as FileHandleLike).uri === 'string'
        && (value as FileHandleLike).uri.length > 0;
}
