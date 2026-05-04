import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('messages', (table) => {
    table.uuid('id').primary();

    table
      .uuid('conversation_id')
      .notNullable()
      .references('id')
      .inTable('conversations')
      .onDelete('CASCADE');

    table
      .uuid('sender_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');

    table.text('ciphertext').notNullable();
    table.string('message_type').notNullable();

    table
      .uuid('reply_to_id')
      .references('id')
      .inTable('messages')
      .onDelete('SET NULL');

    table.string('status').notNullable().defaultTo('sent');
    table.boolean('is_deleted').notNullable().defaultTo(false);
    table.timestamp('sent_at', { useTz: true }).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['sender_id'], 'messages_sender_id_idx');
    table.index(['reply_to_id'], 'messages_reply_to_id_idx');
  });

  await knex.raw(`
    CREATE INDEX messages_conversation_id_sent_at_desc_idx
    ON messages (conversation_id, sent_at DESC)
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP INDEX IF EXISTS messages_conversation_id_sent_at_desc_idx');
  await knex.schema.dropTableIfExists('messages');
}