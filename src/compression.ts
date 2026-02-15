import { gzipSync } from 'node:zlib';
import { randomUUID } from 'node:crypto';

/**
 * Gzip-compresses a JSON-serializable value.
 */
export function compressPayload(data: unknown): Buffer {
  const json = JSON.stringify(data);
  return gzipSync(Buffer.from(json, 'utf-8'));
}

/**
 * Builds a multipart/form-data body with a gzip-compressed `data` field.
 * Returns the body buffer and the Content-Type header with boundary.
 */
export function buildMultipartBody(data: unknown): {
  body: Buffer;
  contentType: string;
} {
  const boundary = randomUUID();
  const compressed = compressPayload(data);

  const parts: Buffer[] = [];

  // Opening boundary
  parts.push(Buffer.from(`--${boundary}\r\n`));

  // Headers for the data field
  parts.push(Buffer.from(
    `Content-Disposition: form-data; name="data"; filename="data"\r\n` +
    `Content-Type: application/octet-stream\r\n` +
    `\r\n`
  ));

  // Compressed data
  parts.push(compressed);

  // Closing boundary
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  return {
    body: Buffer.concat(parts),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}
