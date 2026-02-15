import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { loadCredentials, buildAuthHeader } from '../../src/auth.js';

describe('auth', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('loadCredentials', () => {
    it('loads credentials from environment variables', () => {
      process.env['PAPRIKA_EMAIL'] = 'test@example.com';
      process.env['PAPRIKA_PASSWORD'] = 'secret123';

      const creds = loadCredentials();
      expect(creds.email).toBe('test@example.com');
      expect(creds.password).toBe('secret123');
    });

    it('trims whitespace from credentials', () => {
      process.env['PAPRIKA_EMAIL'] = '  test@example.com  ';
      process.env['PAPRIKA_PASSWORD'] = '  secret123  ';

      const creds = loadCredentials();
      expect(creds.email).toBe('test@example.com');
      expect(creds.password).toBe('secret123');
    });

    it('throws if PAPRIKA_EMAIL is not set', () => {
      delete process.env['PAPRIKA_EMAIL'];
      process.env['PAPRIKA_PASSWORD'] = 'secret123';

      expect(() => loadCredentials()).toThrow('PAPRIKA_EMAIL');
    });

    it('throws if PAPRIKA_PASSWORD is not set', () => {
      process.env['PAPRIKA_EMAIL'] = 'test@example.com';
      delete process.env['PAPRIKA_PASSWORD'];

      expect(() => loadCredentials()).toThrow('PAPRIKA_PASSWORD');
    });

    it('throws if PAPRIKA_EMAIL is empty string', () => {
      process.env['PAPRIKA_EMAIL'] = '';
      process.env['PAPRIKA_PASSWORD'] = 'secret123';

      expect(() => loadCredentials()).toThrow('PAPRIKA_EMAIL');
    });

    it('throws if PAPRIKA_PASSWORD is whitespace only', () => {
      process.env['PAPRIKA_EMAIL'] = 'test@example.com';
      process.env['PAPRIKA_PASSWORD'] = '   ';

      expect(() => loadCredentials()).toThrow('PAPRIKA_PASSWORD');
    });

    it('error messages do not contain credential values', () => {
      process.env['PAPRIKA_EMAIL'] = 'sensitive@email.com';
      delete process.env['PAPRIKA_PASSWORD'];

      try {
        loadCredentials();
      } catch (err) {
        expect((err as Error).message).not.toContain('sensitive@email.com');
      }
    });
  });

  describe('buildAuthHeader', () => {
    it('returns correct Basic auth header', () => {
      const header = buildAuthHeader({
        email: 'user@example.com',
        password: 'pass123',
      });

      const expected = Buffer.from('user@example.com:pass123').toString('base64');
      expect(header).toBe(`Basic ${expected}`);
    });

    it('handles special characters in password', () => {
      const header = buildAuthHeader({
        email: 'user@example.com',
        password: 'p@ss:w0rd!#$',
      });

      const decoded = Buffer.from(header.replace('Basic ', ''), 'base64').toString();
      expect(decoded).toBe('user@example.com:p@ss:w0rd!#$');
    });
  });
});
