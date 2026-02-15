import { describe, it, expect } from 'vitest';
import { gunzipSync } from 'node:zlib';
import { compressPayload, buildMultipartBody } from '../../src/compression.js';

describe('compression', () => {
  describe('compressPayload', () => {
    it('produces valid gzip output', () => {
      const data = { hello: 'world', count: 42 };
      const compressed = compressPayload(data);

      // Check gzip magic bytes
      expect(compressed[0]).toBe(0x1f);
      expect(compressed[1]).toBe(0x8b);

      // Decompress and verify
      const decompressed = gunzipSync(compressed).toString('utf-8');
      expect(JSON.parse(decompressed)).toEqual(data);
    });

    it('handles arrays', () => {
      const data = [{ name: 'item1' }, { name: 'item2' }];
      const compressed = compressPayload(data);
      const decompressed = gunzipSync(compressed).toString('utf-8');
      expect(JSON.parse(decompressed)).toEqual(data);
    });

    it('handles empty object', () => {
      const compressed = compressPayload({});
      const decompressed = gunzipSync(compressed).toString('utf-8');
      expect(JSON.parse(decompressed)).toEqual({});
    });

    it('handles unicode data', () => {
      const data = { name: 'Crème Brûlée', notes: '日本語テスト' };
      const compressed = compressPayload(data);
      const decompressed = gunzipSync(compressed).toString('utf-8');
      expect(JSON.parse(decompressed)).toEqual(data);
    });
  });

  describe('buildMultipartBody', () => {
    it('produces a valid multipart body with gzip data', () => {
      const data = { test: true };
      const { body, contentType } = buildMultipartBody(data);

      // Content-Type should include boundary
      expect(contentType).toMatch(/^multipart\/form-data; boundary=.+/);

      // Extract boundary
      const boundary = contentType.split('boundary=')[1]!;

      // Body should contain opening and closing boundaries
      const bodyStr = body.toString();
      expect(bodyStr).toContain(`--${boundary}`);
      expect(bodyStr).toContain(`--${boundary}--`);

      // Should contain Content-Disposition with data field
      expect(bodyStr).toContain('Content-Disposition: form-data; name="data"');
    });

    it('contains valid gzip data inside the multipart body', () => {
      const data = [{ name: 'test meal', uid: '123' }];
      const { body } = buildMultipartBody(data);

      // Find gzip magic bytes in the body
      const bodyBuf = Buffer.isBuffer(body) ? body : Buffer.from(body);
      let gzipStart = -1;
      for (let i = 0; i < bodyBuf.length - 1; i++) {
        if (bodyBuf[i] === 0x1f && bodyBuf[i + 1] === 0x8b) {
          gzipStart = i;
          break;
        }
      }
      expect(gzipStart).toBeGreaterThan(-1);

      // Find the end of gzip data (before the closing boundary)
      const closingBoundary = Buffer.from('\r\n--');
      let gzipEnd = bodyBuf.indexOf(closingBoundary, gzipStart);
      if (gzipEnd === -1) gzipEnd = bodyBuf.length;

      const gzipData = bodyBuf.subarray(gzipStart, gzipEnd);
      const decompressed = gunzipSync(gzipData).toString('utf-8');
      expect(JSON.parse(decompressed)).toEqual(data);
    });

    it('uses a UUID-format boundary', () => {
      const { contentType } = buildMultipartBody({});
      const boundary = contentType.split('boundary=')[1]!;

      // UUID format: 8-4-4-4-12 hex chars
      expect(boundary).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
      );
    });
  });
});
