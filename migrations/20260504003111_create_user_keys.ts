import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('user_keys', (table) => {
    table.uuid('id').primary();

    table
      .uuid('user_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.text('identity_public_key').notNullable();
    table.text('signed_prekey').notNullable();
    table.text('signed_prekey_signature').notNullable();
    table.timestamp('signed_prekey_ts', { useTz: true }).notNullable();
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['user_id'], 'user_keys_user_id_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_keys');
}