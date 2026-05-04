import type { Knex } from 'knex';
import { env } from './src/config/env';

const commonConfig: Knex.Config = {
  client: 'pg',
  connection: env.DATABASE_URL,
  migrations: {
    directory: './migrations',
    extension: 'ts',
  },
  seeds: {
    directory: './seeds',
    extension: 'ts',
  },
};

const config: Record<string, Knex.Config> = {
  development: {
    ...commonConfig,
    pool: {
      min: 2,
      max: 10,
    },
  },

  test: {
    ...commonConfig,
    pool: {
      min: 1,
      max: 5,
    },
  },

  production: {
    ...commonConfig,
    pool: {
      min: 2,
      max: 20,
    },
  },
};

export default config[env.NODE_ENV];