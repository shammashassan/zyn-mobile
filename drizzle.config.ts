import type { Config } from 'drizzle-kit';

// Drizzle Kit is used here only to GENERATE SQL migration files from the
// schema in src/db/schema.ts. Those generated .sql files are then applied
// at runtime by expo-sqlite's own migrator (see src/db/client.ts), because
// Drizzle Kit's own `migrate` command targets Node/server SQLite drivers,
// not the on-device Expo SQLite engine.
export default {
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'sqlite',
  driver: 'expo',
} satisfies Config;
