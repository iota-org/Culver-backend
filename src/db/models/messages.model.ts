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

export type MessageWithStatus = MessageRow & {
  recipient_status?: string | null;
  recipient_read_at?: Date | null;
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
  userId?: string;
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
  ): Promise<MessageWithStatus[]> {
    const limit = input.limit ?? 50;

    let query = db('messages as m');

    if (input.userId) {
      query = query
        .leftJoin('message_status as ms', function () {
          this.on('m.id', '=', 'ms.message_id').andOn(
            'ms.recipient_id',
            '=',
            db.raw('?', [input.userId!]),
          );
        })
        .select(
          'm.id',
          'm.conversation_id',
          'm.sender_id',
          'm.ciphertext',
          'm.message_type',
          'm.reply_to_id',
          'm.status',
          'm.is_deleted',
          'm.sent_at',
          'm.created_at',
          'ms.status as recipient_status',
          'ms.read_at as recipient_read_at',
        );
    } else {
      query = query.select(
        'm.id',
        'm.conversation_id',
        'm.sender_id',
        'm.ciphertext',
        'm.message_type',
        'm.reply_to_id',
        'm.status',
        'm.is_deleted',
        'm.sent_at',
        'm.created_at',
      );
    }

    query = query
      .where('m.conversation_id', input.conversationId)
      .orderBy('m.sent_at', 'desc')
      .limit(limit);

    if (input.before) {
      query = query.andWhere('m.sent_at', '<', input.before);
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
