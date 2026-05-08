import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('notifications', (table) => {
    table.uuid('id').primary();

    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table
      .uuid('conversation_id')
      .notNullable()
      .references('id')
      .inTable('conversations')
      .onDelete('CASCADE');

    table.boolean('muted').notNullable().defaultTo(false);
    table.string('notify_mode').notNullable().defaultTo('all');
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.unique(['user_id', 'conversation_id'], {
      indexName: 'notifications_user_id_conversation_id_unique',
    });

    table.index(['user_id'], 'notifications_user_id_idx');
    table.index(['conversation_id'], 'notifications_conversation_id_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('notifications');
}