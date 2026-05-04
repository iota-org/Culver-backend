import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('conversation_members', (table) => {
    table.uuid('id').primary();

    table
      .uuid('conversation_id')
      .notNullable()
      .references('id')
      .inTable('conversations')
      .onDelete('CASCADE');

    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.string('role').notNullable().defaultTo('member');
    table.timestamp('joined_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('last_read_at', { useTz: true });

    table.unique(['conversation_id', 'user_id'], {
      indexName: 'conversation_members_conversation_id_user_id_unique',
    });

    table.index(['conversation_id'], 'conversation_members_conversation_id_idx');
    table.index(['user_id'], 'conversation_members_user_id_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('conversation_members');
}