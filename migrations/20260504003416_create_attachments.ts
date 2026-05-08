import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('attachments', (table) => {
    table.uuid('id').primary();

    table
      .uuid('message_id')
      .notNullable()
      .references('id')
      .inTable('messages')
      .onDelete('CASCADE');

    table.text('file_url').notNullable();
    table.string('media_type').notNullable();
    table.integer('file_size_bytes').notNullable();
    table.text('encrypted_key').notNullable();
    table.text('thumbnail_url');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['message_id'], 'attachments_message_id_idx');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('attachments');
}