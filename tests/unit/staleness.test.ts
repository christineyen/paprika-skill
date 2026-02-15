import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileSync, existsSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkFreshness, updateMeta } from '../../src/staleness.js';

describe('staleness', () => {
  let tmpDir: string;
  let metaPath: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'paprika-staleness-test-'));
    metaPath = join(tmpDir, '.paprika-meta.json');
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('checkFreshness', () => {
    it('returns stale=true with daysSinceUpdate=-1 when no meta file exists', () => {
      const result = checkFreshness(metaPath);

      expect(result.isStale).toBe(true);
      expect(result.daysSinceUpdate).toBe(-1);
      expect(result.meta).toBeNull();
    });

    it('returns stale=false when export was loaded recently', () => {
      writeFileSync(metaPath, JSON.stringify({
        lastExportLoaded: new Date().toISOString(),
        exportPath: '/some/path.paprikarecipes',
        recipeCount: 100,
      }));

      const result = checkFreshness(metaPath);

      expect(result.isStale).toBe(false);
      expect(result.daysSinceUpdate).toBe(0);
      expect(result.meta).not.toBeNull();
      expect(result.meta!.recipeCount).toBe(100);
    });

    it('returns stale=true when export was loaded 8+ days ago', () => {
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);

      writeFileSync(metaPath, JSON.stringify({
        lastExportLoaded: eightDaysAgo.toISOString(),
        exportPath: '/some/path.paprikarecipes',
        recipeCount: 50,
      }));

      const result = checkFreshness(metaPath);

      expect(result.isStale).toBe(true);
      expect(result.daysSinceUpdate).toBeGreaterThanOrEqual(8);
    });

    it('returns stale=false at exactly 6 days', () => {
      const sixDaysAgo = new Date();
      sixDaysAgo.setDate(sixDaysAgo.getDate() - 6);

      writeFileSync(metaPath, JSON.stringify({
        lastExportLoaded: sixDaysAgo.toISOString(),
        exportPath: '/some/path.paprikarecipes',
        recipeCount: 50,
      }));

      const result = checkFreshness(metaPath);

      expect(result.isStale).toBe(false);
      expect(result.daysSinceUpdate).toBe(6);
    });
  });

  describe('updateMeta', () => {
    it('creates the meta file', () => {
      updateMeta('/path/to/export.paprikarecipes', 42, metaPath);

      expect(existsSync(metaPath)).toBe(true);
    });

    it('writes correct metadata', () => {
      updateMeta('/path/to/export.paprikarecipes', 42, metaPath);

      const result = checkFreshness(metaPath);
      expect(result.isStale).toBe(false);
      expect(result.meta!.exportPath).toBe('/path/to/export.paprikarecipes');
      expect(result.meta!.recipeCount).toBe(42);
    });

    it('overwrites existing meta file', () => {
      updateMeta('/old/path.paprikarecipes', 10, metaPath);
      updateMeta('/new/path.paprikarecipes', 20, metaPath);

      const result = checkFreshness(metaPath);
      expect(result.meta!.exportPath).toBe('/new/path.paprikarecipes');
      expect(result.meta!.recipeCount).toBe(20);
    });
  });
});
