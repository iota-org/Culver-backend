import type { Knex } from 'knex';

const now = new Date();

export async function seed(knex: Knex): Promise<void> {
  await knex('notifications').del();
  await knex('attachments').del();
  await knex('message_status').del();
  await knex('messages').del();
  await knex('conversation_members').del();
  await knex('conversations').del();
  await knex('contacts').del();
  await knex('otps').del();
  await knex('user_keys').del();
  await knex('sessions').del();
  await knex('devices').del();
  await knex('users').del();

  const users = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      phone_number: '+2348011111111',
      name: 'Donald Demo',
      avatar_url: null,
      bio: 'Culver test user',
      is_verified: true,
      last_seen_at: now,
      created_at: now,
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      phone_number: '+2348022222222',
      name: 'Glory Demo',
      avatar_url: null,
      bio: 'Backend test contact',
      is_verified: true,
      last_seen_at: now,
      created_at: now,
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      phone_number: '+2348033333333',
      name: 'Culver Test User',
      avatar_url: null,
      bio: null,
      is_verified: false,
      last_seen_at: null,
      created_at: now,
    },
  ];

  await knex('users').insert(users);

  await knex('contacts').insert([
    {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      owner_id: '11111111-1111-1111-1111-111111111111',
      contact_user_id: '22222222-2222-2222-2222-222222222222',
      display_name: 'Glory',
      created_at: now,
    },
  ]);

  await knex('conversations').insert([
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      type: 'direct',
      name: null,
      avatar_url: null,
      created_by: '11111111-1111-1111-1111-111111111111',
      created_at: now,
      updated_at: now,
    },
  ]);

  await knex('conversation_members').insert([
    {
      id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      conversation_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      user_id: '11111111-1111-1111-1111-111111111111',
      role: 'member',
      joined_at: now,
      last_read_at: now,
    },
    {
      id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      conversation_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      user_id: '22222222-2222-2222-2222-222222222222',
      role: 'member',
      joined_at: now,
      last_read_at: null,
    },
  ]);

  await knex('messages').insert([
    {
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      conversation_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      sender_id: '11111111-1111-1111-1111-111111111111',
      ciphertext: 'encrypted-demo-message-1',
      message_type: 'text',
      reply_to_id: null,
      status: 'sent',
      is_deleted: false,
      sent_at: now,
      created_at: now,
    },
  ]);

  await knex('message_status').insert([
    {
      id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
      message_id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      recipient_id: '22222222-2222-2222-2222-222222222222',
      status: 'delivered',
      delivered_at: now,
      read_at: null,
    },
  ]);

  await knex('notifications').insert([
    {
      id: '99999999-9999-9999-9999-999999999999',
      user_id: '11111111-1111-1111-1111-111111111111',
      conversation_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      muted: false,
      notify_mode: 'all',
      updated_at: now,
    },
  ]);
}
