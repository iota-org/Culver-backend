import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (table) => {
    table.string('firebase_uid').unique();
    table.index(['firebase_uid'], 'users_firebase_uid_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('users', (table) => {
    table.dropIndex(['firebase_uid'], 'users_firebase_uid_idx');
    table.dropUnique(['firebase_uid']);
    table.dropColumn('firebase_uid');
  });
}
