#!/usr/bin/env npx tsx
import { parseArgs } from 'node:util';
import { PaprikaClient } from '../client.js';

function main() {
  const { values } = parseArgs({
    options: {
      'include-purchased': { type: 'boolean', default: false },
    },
    strict: true,
  });

  const client = new PaprikaClient();

  client.getGroceries().then(items => {
    let filtered = items.filter(i => !i.deleted);

    if (!values['include-purchased']) {
      filtered = filtered.filter(i => !i.purchased);
    }

    // Sort by aisle, then order_flag
    filtered.sort((a, b) => {
      const aisleCmp = a.aisle.localeCompare(b.aisle);
      if (aisleCmp !== 0) return aisleCmp;
      return a.order_flag - b.order_flag;
    });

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
