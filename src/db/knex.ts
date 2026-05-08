import knex, { type Knex } from 'knex';
import { env } from '../config/env';

export const db: Knex = knex({
  client: 'pg',
  connection: env.DATABASE_URL,
  pool: {
    min: env.NODE_ENV === 'test' ? 1 : 2,
    max: env.NODE_ENV === 'production' ? 20 : 10,
  },
});

export const closeDbConnection = async (): Promise<void> => {
  await db.destroy();
};