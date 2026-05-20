import { db } from '../knex';

export type MessageStatusRow = {
  id: string;
  message_id: string;
  recipient_id: string;
  status: string;
  delivered_at: Date | null;
  read_at: Date | null;
};

export type CreateMessageStatusInput = {
  id: string;
  message_id: string;
  recipient_id: string;
  status: string;
  delivered_at?: Date | null;
  read_at?: Date | null;
};

export const messageStatusModel = {
  async findByMessageId(messageId: string): Promise<MessageStatusRow[]> {
    return db<MessageStatusRow>('message_status').where({
      message_id: messageId,
    });
  },

  async findByMessageAndRecipient(
    messageId: string,
    recipientId: string,
  ): Promise<MessageStatusRow | undefined> {
    return db<MessageStatusRow>('message_status')
      .where({
        message_id: messageId,
        recipient_id: recipientId,
      })
      .first();
  },

  async create(input: CreateMessageStatusInput): Promise<MessageStatusRow> {
    const [messageStatus] = await db<MessageStatusRow>('message_status')
      .insert(input)
      .returning('*');

    return messageStatus;
  },

  async createMany(inputs: CreateMessageStatusInput[]): Promise<MessageStatusRow[]> {
  if (inputs.length === 0) {
    return [];
  }

  return db<MessageStatusRow>('message_status')
    .insert(inputs)
    .onConflict(['message_id', 'recipient_id'])
    .ignore()
    .returning('*');
},

  async markDelivered(
    messageId: string,
    recipientId: string,
    deliveredAt: Date = new Date(),
  ): Promise<MessageStatusRow | undefined> {
    const [messageStatus] = await db<MessageStatusRow>('message_status')
      .where({
        message_id: messageId,
        recipient_id: recipientId,
      })
      .update({
        status: 'delivered',
        delivered_at: deliveredAt,
      })
      .returning('*');

    return messageStatus;
  },

  async markRead(
    messageId: string,
    recipientId: string,
    readAt: Date = new Date(),
  ): Promise<MessageStatusRow | undefined> {
    const [messageStatus] = await db<MessageStatusRow>('message_status')
      .where({
        message_id: messageId,
        recipient_id: recipientId,
      })
      .update({
        status: 'read',
        read_at: readAt,
      })
      .returning('*');

    return messageStatus;
  },
};