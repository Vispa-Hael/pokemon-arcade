import {defineConfig} from 'vitest/config';
import catalog from './src/data/catalog.json';
export default defineConfig({define:{__CATALOG_COUNTS__:JSON.stringify({species:catalog.species.length,forms:catalog.forms.length})},test:{include:['tests/**/*.test.ts']}});
