#!/usr/bin/env npx tsx
import { parseArgs } from 'node:util';
import { PaprikaClient } from '../client.js';

function main() {
  const { values } = parseArgs({
    options: {
      'start-date': { type: 'string' },
      'end-date': { type: 'string' },
    },
    strict: true,
  });

  // Default: 90 days ago to 14 days from now
  const now = new Date();
  const defaultStart = new Date(now);
  defaultStart.setDate(defaultStart.getDate() - 90);
  const defaultEnd = new Date(now);
  defaultEnd.setDate(defaultEnd.getDate() + 14);

  const startDate = values['start-date'] ?? defaultStart.toISOString().split('T')[0]!;
  const endDate = values['end-date'] ?? defaultEnd.toISOString().split('T')[0]!;

  const client = new PaprikaClient();

  client.getMeals().then(meals => {
    // Filter by date range and exclude deleted
    const filtered = meals
      .filter(m => !m.deleted)
      .filter(m => {
        const date = m.date.split(' ')[0]!; // Handle "YYYY-MM-DD HH:MM:SS" format
        return date >= startDate && date <= endDate;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    console.log(JSON.stringify(filtered, null, 2));
  }).catch(err => {
    console.error(JSON.stringify({
      error: true,
      code: 'API_ERROR',
      message: err instanceof Error ? err.message : String(err),
    }));
    process.exit(1);
  });
}

main();
