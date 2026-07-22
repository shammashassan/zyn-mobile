import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

export const DATABASE_NAME = 'zynmobile.db';

// enableChangeListener lets TanStack Query hooks react to writes made
// from anywhere else in the app (e.g. a repository call in a different screen).
export const expoDb = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });

export const db = drizzle(expoDb, { schema });

export type DB = typeof db;
