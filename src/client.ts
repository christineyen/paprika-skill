import type {
  Meal,
  GroceryItem,
  MealCreatePayload,
  GroceryCreatePayload,
  ApiResponse,
} from './types.js';
import { loadCredentials, buildAuthHeader } from './auth.js';
import { buildMultipartBody } from './compression.js';

const BASE_URL = 'https://www.paprikaapp.com/api/v1/sync/';
const ALLOWED_POST_PATHS = new Set(['meals/', 'groceries/']);

export class PaprikaClient {
  private readonly authHeader: string;

  constructor(email?: string, password?: string) {
    if (email && password) {
      this.authHeader = buildAuthHeader({ email, password });
    } else {
      const creds = loadCredentials();
      this.authHeader = buildAuthHeader(creds);
    }
  }

  // === READ operations (API) - only meals and groceries ===

  async getMeals(): Promise<Meal[]> {
    return this.get<Meal[]>('meals/');
  }

  async getGroceries(): Promise<GroceryItem[]> {
    return this.get<GroceryItem[]>('groceries/');
  }

  // === WRITE operations (API) - only meals and groceries ===

  async addMeals(meals: MealCreatePayload[]): Promise<void> {
    await this.post('meals/', meals);
  }

  async addGroceries(items: GroceryCreatePayload[]): Promise<void> {
    await this.post('groceries/', items);
  }

  // === Private helpers ===

  private async get<T>(path: string): Promise<T> {
    const url = `${BASE_URL}${path}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': this.authHeader,
      },
    });

    if (!response.ok) {
      throw new PaprikaApiError(response.status, url, await response.text());
    }

    const data = (await response.json()) as ApiResponse<T>;
    return data.result;
  }

  private async post(path: string, data: unknown): Promise<void> {
    // Security: only allow posting to meals/ and groceries/
    if (!ALLOWED_POST_PATHS.has(path)) {
      throw new Error(
        `POST to "${path}" is not allowed. ` +
        `Only meal plan and grocery list writes are permitted.`
      );
    }

    const url = `${BASE_URL}${path}`;
    const { body, contentType } = buildMultipartBody(data);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': this.authHeader,
        'Content-Type': contentType,
      },
      body: new Uint8Array(body),
    });

    if (!response.ok) {
      throw new PaprikaApiError(response.status, url, await response.text());
    }
  }
}

export class PaprikaApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly url: string,
    public readonly responseBody: string,
  ) {
    const messages: Record<number, string> = {
      401: 'Authentication failed. Check your PAPRIKA_EMAIL and PAPRIKA_PASSWORD environment variables.',
      429: 'Rate limited by Paprika API. Please wait a few minutes and try again.',
    };
    const message = messages[status] ?? `Paprika API error (HTTP ${status})`;
    super(`${message} [${url}]`);
    this.name = 'PaprikaApiError';
  }
}
