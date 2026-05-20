import { db } from '../knex';

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  ciphertext: string;
  message_type: string;
  reply_to_id: string | null;
  status: string;
  is_deleted: boolean;
  sent_at: Date;
  created_at: Date;
};

export type CreateMessageInput = {
  id: string;
  conversation_id: string;
  sender_id: string;
  ciphertext: string;
  message_type: string;
  reply_to_id?: string | null;
  status?: string;
  is_deleted?: boolean;
  sent_at: Date;
};

export type MessagePaginationInput = {
  conversationId: string;
  before?: Date;
  limit?: number;
};

export const messagesModel = {
  async findById(id: string): Promise<MessageRow | undefined> {
    return db<MessageRow>('messages').where({ id }).first();
  },

  async findByConversationId(
    conversationId: string,
    limit = 50,
  ): Promise<MessageRow[]> {
    return db<MessageRow>('messages')
      .where({ conversation_id: conversationId })
      .orderBy('sent_at', 'desc')
      .limit(limit);
  },

  async create(input: CreateMessageInput): Promise<MessageRow> {
    const [message] = await db<MessageRow>('messages')
      .insert(input)
      .returning('*');

    return message;
  },

  async findByConversationPaginated(
  input: MessagePaginationInput,
): Promise<MessageRow[]> {
  const limit = input.limit ?? 50;

  const query = db<MessageRow>('messages')
    .where({ conversation_id: input.conversationId })
    .orderBy('sent_at', 'desc')
    .limit(limit);

  if (input.before) {
    query.andWhere('sent_at', '<', input.before);
  }

  return query;
},

  async softDeleteById(id: string): Promise<MessageRow | undefined> {
    const [message] = await db<MessageRow>('messages')
      .where({ id })
      .update({
        is_deleted: true,
      })
      .returning('*');

    return message;
  },
};