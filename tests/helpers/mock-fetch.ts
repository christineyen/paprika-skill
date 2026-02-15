import { vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(__dirname, '..', 'fixtures');

function loadFixture(name: string): unknown {
  const raw = readFileSync(join(fixturesDir, name), 'utf-8');
  return JSON.parse(raw);
}

interface MockFetchConfig {
  meals?: unknown;
  groceries?: unknown;
  postHandler?: (url: string, body: Buffer) => { status: number; body: unknown };
  errorForPath?: Record<string, { status: number; body: unknown }>;
}

/**
 * Creates a mock for global.fetch that routes requests based on URL patterns.
 * Returns the mock function for assertions.
 */
export function createMockFetch(config: MockFetchConfig = {}) {
  const mealsData = config.meals ?? loadFixture('meals.json');
  const groceriesData = config.groceries ?? loadFixture('groceries.json');

  const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? 'GET';

    // Check for error overrides
    if (config.errorForPath) {
      for (const [pathPattern, error] of Object.entries(config.errorForPath)) {
        if (url.includes(pathPattern)) {
          return new Response(JSON.stringify(error.body), {
            status: error.status,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }
    }

    if (method === 'GET') {
      if (url.includes('/sync/meals/')) {
        return new Response(JSON.stringify(mealsData), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/sync/groceries/')) {
        return new Response(JSON.stringify(groceriesData), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    if (method === 'POST') {
      if (config.postHandler) {
        // Extract and decompress the body for validation
        let bodyBuffer: Buffer;
        if (init?.body instanceof Uint8Array) {
          bodyBuffer = Buffer.from(init.body);
        } else if (Buffer.isBuffer(init?.body)) {
          bodyBuffer = init.body;
        } else {
          bodyBuffer = Buffer.from(String(init?.body ?? ''));
        }

        const result = config.postHandler(url, bodyBuffer);
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Default: accept all posts to allowed paths
      if (url.includes('/sync/meals/') || url.includes('/sync/groceries/')) {
        return new Response(JSON.stringify({ result: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response('Not Found', { status: 404 });
  });

  return mockFetch;
}

/**
 * Extracts and decompresses the gzip data from a multipart form body.
 * Used in tests to verify POST payloads.
 */
export function extractMultipartData(body: Buffer): unknown {
  // Find the gzip data by looking for the gzip magic bytes (1F 8B)
  const bodyStr = body.toString('binary');
  const gzipMagic = '\x1f\x8b';
  const startIdx = bodyStr.indexOf(gzipMagic);

  if (startIdx === -1) {
    throw new Error('No gzip data found in multipart body');
  }

  // Find the end boundary (--boundary--)
  // The gzip data ends before the next \r\n--
  const endMarker = '\r\n--';
  const endIdx = bodyStr.indexOf(endMarker, startIdx);

  const gzipData = Buffer.from(
    bodyStr.slice(startIdx, endIdx === -1 ? undefined : endIdx),
    'binary'
  );

  const decompressed = gunzipSync(gzipData);
  return JSON.parse(decompressed.toString('utf-8'));
}
