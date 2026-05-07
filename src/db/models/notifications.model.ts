import { db } from '../knex';

export type NotificationRow = {
  id: string;
  user_id: string;
  conversation_id: string;
  muted: boolean;
  notify_mode: string;
  updated_at: Date;
};

export type UpsertNotificationInput = {
  id: string;
  user_id: string;
  conversation_id: string;
  muted?: boolean;
  notify_mode?: string;
};

export type UpdateNotificationInput = {
  muted?: boolean;
  notify_mode?: string;
};

export const notificationsModel = {
  async findByUserAndConversation(
    userId: string,
    conversationId: string,
  ): Promise<NotificationRow | undefined> {
    return db<NotificationRow>('notifications')
      .where({
        user_id: userId,
        conversation_id: conversationId,
      })
      .first();
  },

  async findByUserId(userId: string): Promise<NotificationRow[]> {
    return db<NotificationRow>('notifications').where({ user_id: userId });
  },

  async upsert(input: UpsertNotificationInput): Promise<NotificationRow> {
    const [notification] = await db<NotificationRow>('notifications')
      .insert({
        ...input,
        updated_at: new Date(),
      })
      .onConflict(['user_id', 'conversation_id'])
      .merge({
        muted: input.muted ?? false,
        notify_mode: input.notify_mode ?? 'all',
        updated_at: new Date(),
      })
      .returning('*');

    return notification;
  },

  async updateByUserAndConversation(
    userId: string,
    conversationId: string,
    input: UpdateNotificationInput,
  ): Promise<NotificationRow | undefined> {
    const [notification] = await db<NotificationRow>('notifications')
      .where({
        user_id: userId,
        conversation_id: conversationId,
      })
      .update({
        ...input,
        updated_at: new Date(),
      })
      .returning('*');

    return notification;
  },
};