import {defineConfig} from 'vitest/config';
import catalog from './src/data/catalog.json';
export default defineConfig({
 define:{__CATALOG_COUNTS__:JSON.stringify({species:catalog.species.length,forms:catalog.forms.length})},
 test:{
  include:['tests/**/*.test.ts'],
  // Real Vite startup/cleanup can exceed ten seconds in the full Windows suite.
  // Keep individual test deadlines and all serving assertions unchanged.
  hookTimeout:30_000,
 },
});
