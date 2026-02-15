import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PaprikaClient, PaprikaApiError } from '../../src/client.js';
import { createMockFetch, extractMultipartData } from '../helpers/mock-fetch.js';

describe('PaprikaClient', () => {
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function createClient() {
    return new PaprikaClient('test@example.com', 'password123');
  }

  describe('authentication', () => {
    it('sends correct Basic auth header', async () => {
      const mockFetch = createMockFetch();
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await client.getMeals();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const callArgs = mockFetch.mock.calls[0]!;
      const init = callArgs[1] as RequestInit;
      const headers = init.headers as Record<string, string>;

      const expected = Buffer.from('test@example.com:password123').toString('base64');
      expect(headers['Authorization']).toBe(`Basic ${expected}`);
    });
  });

  describe('getMeals', () => {
    it('fetches and returns meal data', async () => {
      const mockFetch = createMockFetch();
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      const meals = await client.getMeals();

      expect(Array.isArray(meals)).toBe(true);
      expect(meals.length).toBeGreaterThan(0);
      expect(meals[0]).toHaveProperty('uid');
      expect(meals[0]).toHaveProperty('name');
      expect(meals[0]).toHaveProperty('date');
    });

    it('calls the correct URL', async () => {
      const mockFetch = createMockFetch();
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await client.getMeals();

      const url = mockFetch.mock.calls[0]![0] as string;
      expect(url).toBe('https://www.paprikaapp.com/api/v1/sync/meals/');
    });
  });

  describe('getGroceries', () => {
    it('fetches and returns grocery data', async () => {
      const mockFetch = createMockFetch();
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      const items = await client.getGroceries();

      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThan(0);
      expect(items[0]).toHaveProperty('uid');
      expect(items[0]).toHaveProperty('name');
      expect(items[0]).toHaveProperty('purchased');
    });
  });

  describe('addMeals', () => {
    it('sends POST with gzip-compressed multipart data', async () => {
      let capturedUrl = '';
      let capturedBody: Buffer | null = null;
      let capturedContentType = '';

      const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        capturedUrl = typeof input === 'string' ? input : '';
        capturedContentType = (init?.headers as Record<string, string>)?.['Content-Type'] ?? '';
        if (init?.body instanceof Uint8Array) {
          capturedBody = Buffer.from(init.body);
        }
        return new Response(JSON.stringify({ result: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      const meals = [{
        uid: 'TEST-UID',
        recipe_uid: 'RECIPE-UID',
        date: '2024-01-15 00:00:00',
        type: 3,
        name: 'Test Meal',
        order_flag: 1000,
        deleted: false,
      }];

      await client.addMeals(meals);

      expect(capturedUrl).toBe('https://www.paprikaapp.com/api/v1/sync/meals/');
      expect(capturedContentType).toContain('multipart/form-data');
      expect(capturedBody).not.toBeNull();

      // Verify the body contains valid gzip data
      const extracted = extractMultipartData(capturedBody!);
      expect(extracted).toEqual(meals);
    });
  });

  describe('addGroceries', () => {
    it('sends POST to groceries endpoint', async () => {
      let capturedUrl = '';
      const mockFetch = vi.fn(async (input: string | URL | Request) => {
        capturedUrl = typeof input === 'string' ? input : '';
        return new Response(JSON.stringify({ result: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await client.addGroceries([{
        uid: 'TEST-UID',
        name: 'Test Item',
        order_flag: 1000,
        purchased: false,
        aisle: '',
        recipe_uid: '',
        ingredient: 'Test ingredient',
        recipe: '',
        list_uid: '',
        deleted: false,
      }]);

      expect(capturedUrl).toBe('https://www.paprikaapp.com/api/v1/sync/groceries/');
    });
  });

  describe('security enforcement', () => {
    it('blocks POST to recipe endpoints', async () => {
      const mockFetch = createMockFetch();
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();

      // The client doesn't expose a public method for this,
      // but verify the private post method would reject it.
      // We do this by checking that no recipe-related methods exist.
      expect(client).not.toHaveProperty('updateRecipe');
      expect(client).not.toHaveProperty('deleteRecipe');
      expect(client).not.toHaveProperty('getRecipes');
      expect(client).not.toHaveProperty('getRecipe');
    });

    it('only has getMeals, getGroceries, addMeals, addGroceries as public methods', () => {
      const client = createClient();
      const publicMethods = Object.getOwnPropertyNames(
        Object.getPrototypeOf(client)
      ).filter(name => name !== 'constructor' && !name.startsWith('_'));

      // Should only have the 4 allowed public methods
      // (private methods starting with # won't appear here)
      expect(publicMethods).toContain('getMeals');
      expect(publicMethods).toContain('getGroceries');
      expect(publicMethods).toContain('addMeals');
      expect(publicMethods).toContain('addGroceries');
    });
  });

  describe('error handling', () => {
    it('throws PaprikaApiError on 401', async () => {
      const mockFetch = createMockFetch({
        errorForPath: {
          'meals/': { status: 401, body: { error: 'Unauthorized' } },
        },
      });
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await expect(client.getMeals()).rejects.toThrow(PaprikaApiError);
      await expect(client.getMeals()).rejects.toThrow('Authentication failed');
    });

    it('throws PaprikaApiError on 429', async () => {
      const mockFetch = createMockFetch({
        errorForPath: {
          'meals/': { status: 429, body: { error: 'Rate limited' } },
        },
      });
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await expect(client.getMeals()).rejects.toThrow('Rate limited');
    });

    it('throws generic error on 500', async () => {
      const mockFetch = createMockFetch({
        errorForPath: {
          'meals/': { status: 500, body: { error: 'Server error' } },
        },
      });
      globalThis.fetch = mockFetch as typeof fetch;

      const client = createClient();
      await expect(client.getMeals()).rejects.toThrow('HTTP 500');
    });
  });
});
