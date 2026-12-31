import { existsSync } from 'node:fs';

// Next reads .env on its own. The migration, seed and test commands run outside
// Next, so they import this file first.
if (existsSync('.env')) process.loadEnvFile('.env');
