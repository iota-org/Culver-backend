import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('message_status', (table) => {
    table.uuid('id').primary();

    table
      .uuid('message_id')
      .notNullable()
      .references('id')
      .inTable('messages')
      .onDelete('CASCADE');

    table
      .uuid('recipient_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.string('status').notNullable();
    table.timestamp('delivered_at', { useTz: true });
    table.timestamp('read_at', { useTz: true });

    table.unique(['message_id', 'recipient_id'], {
      indexName: 'message_status_message_id_recipient_id_unique',
    });

    table.index(['message_id'], 'message_status_message_id_idx');
    table.index(['recipient_id'], 'message_status_recipient_id_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('message_status');
}