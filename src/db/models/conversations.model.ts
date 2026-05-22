import { db } from '../knex';

export type ConversationRow = {
  id: string;
  type: string;
  name: string | null;
  avatar_url: string | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
};

export type ConversationListItem = ConversationRow & {
  last_message_id: string | null;
  last_message_ciphertext: string | null;
  last_message_type: string | null;
  last_message_sender_id: string | null;
  last_message_sent_at: Date | null;
  unread_count: number;
};

export type CreateConversationInput = {
  id: string;
  type: string;
  name?: string | null;
  avatar_url?: string | null;
  created_by?: string | null;
};

export type UpdateConversationInput = {
  name?: string | null;
  avatar_url?: string | null;
  updated_at?: Date;
};

export const conversationsModel = {
  async findById(id: string): Promise<ConversationRow | undefined> {
    return db<ConversationRow>('conversations').where({ id }).first();
  },

  async findByCreatorId(userId: string): Promise<ConversationRow[]> {
    return db<ConversationRow>('conversations')
      .where({ created_by: userId })
      .orderBy('updated_at', 'desc');
  },

  async create(input: CreateConversationInput): Promise<ConversationRow> {
    const [conversation] = await db<ConversationRow>('conversations')
      .insert(input)
      .returning('*');

    return conversation;
  },

  async findForUserWithLastMessageAndUnreadCount(
    userId: string,
  ): Promise<ConversationListItem[]> {
    const rows = await db('conversation_members as cm')
      .join('conversations as c', 'c.id', 'cm.conversation_id')
      .leftJoin(
        db('messages')
          .select(
            'messages.id',
            'messages.conversation_id',
            'messages.sender_id',
            'messages.ciphertext',
            'messages.message_type',
            'messages.sent_at',
          )
          .distinctOn('messages.conversation_id')
          .orderBy('messages.conversation_id')
          .orderBy('messages.sent_at', 'desc')
          .as('last_message'),
        'last_message.conversation_id',
        'c.id',
      )
      .where('cm.user_id', userId)
      .orderByRaw('last_message.sent_at DESC NULLS LAST')
      .select<ConversationListItem[]>([
        'c.id',
        'c.type',
        'c.name',
        'c.avatar_url',
        'c.created_by',
        'c.created_at',
        'c.updated_at',
        db.raw('last_message.id as last_message_id'),
        db.raw('last_message.ciphertext as last_message_ciphertext'),
        db.raw('last_message.message_type as last_message_type'),
        db.raw('last_message.sender_id as last_message_sender_id'),
        db.raw('last_message.sent_at as last_message_sent_at'),
        db.raw(
          `(
          SELECT COUNT(ms.id)::int
          FROM message_status ms
          JOIN messages m ON m.id = ms.message_id
          WHERE m.conversation_id = c.id
          AND ms.recipient_id = ?
          AND ms.status <> 'read'
        ) as unread_count`,
          [userId],
        ),
      ]);

    return rows;
  },

  async updateById(
    id: string,
    input: UpdateConversationInput,
  ): Promise<ConversationRow | undefined> {
    const [conversation] = await db<ConversationRow>('conversations')
      .where({ id })
      .update({
        ...input,
        updated_at: input.updated_at ?? new Date(),
      })
      .returning('*');

    return conversation;
  },

  async deleteById(id: string): Promise<number> {
    return db<ConversationRow>('conversations').where({ id }).delete();
  },
};
