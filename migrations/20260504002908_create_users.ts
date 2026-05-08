import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary();
    table.string('phone_number').notNullable().unique();
    table.string('name').notNullable();
    table.text('avatar_url');
    table.string('bio', 160);
    table.boolean('is_verified').notNullable().defaultTo(false);
    table.timestamp('last_seen_at', { useTz: true });
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['phone_number'], 'users_phone_number_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('users');
}