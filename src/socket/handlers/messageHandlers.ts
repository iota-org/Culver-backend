import { randomUUID } from 'crypto';
import { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { conversationMembersModel } from '../../db/models/conversation-members.model';
import { messageStatusModel } from '../../db/models/message-status.model';
import { messagesModel } from '../../db/models/messages.model';
import { AppError } from '../../middleware/errorHandler';
import { queueNotification } from '../../queues';
import { isUserOnline } from '../registry';

const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  ciphertext: z.string().min(1),
  messageType: z
    .enum(['text', 'image', 'video', 'audio', 'file', 'system'])
    .default('text'),
  replyToId: z.string().uuid().nullable().optional(),
  sentAt: z.string().datetime().optional(),
});

const messageStatusSchema = z.object({
  messageId: z.string().uuid(),
  conversationId: z.string().uuid(),
  status: z.enum(['delivered', 'read']),
});

type SocketCallback<T = unknown> = (response: {
  error?: string;
  data?: T;
}) => void;

/**
 * Registers message send and status event handlers for an authenticated socket.
 */
export const registerMessageHandlers = (io: Server, socket: Socket): void => {
  const user = socket.data.user;

  socket.on(
    'message:send',
    async (payload: unknown, callback?: SocketCallback) => {
      try {
        const parsed = sendMessageSchema.parse(payload);

        const senderMembership =
          await conversationMembersModel.findByConversationAndUser(
            parsed.conversationId,
            user.id,
          );

        if (!senderMembership) {
          throw new AppError('You are not a member of this conversation', 403);
        }

        const members = await conversationMembersModel.findByConversationId(
          parsed.conversationId,
        );

        const recipients = members.filter(
          (member) => member.user_id !== user.id,
        );

        const message = await messagesModel.create({
          id: randomUUID(),
          conversation_id: parsed.conversationId,
          sender_id: user.id,
          ciphertext: parsed.ciphertext,
          message_type: parsed.messageType,
          reply_to_id: parsed.replyToId ?? null,
          status: 'sent',
          is_deleted: false,
          sent_at: parsed.sentAt ? new Date(parsed.sentAt) : new Date(),
        });

        const recipientStatuses = recipients.map((member) => ({
          id: randomUUID(),
          message_id: message.id,
          recipient_id: member.user_id,
          status: 'sent',
          delivered_at: null,
          read_at: null,
        }));

        const statuses = await messageStatusModel.createMany(recipientStatuses);

        const offlineRecipients = await Promise.all(
          recipients.map(async (member) => {
            const online = await isUserOnline(member.user_id);

            if (online) {
              return null;
            }

            await queueNotification({
              messageId: message.id,
              conversationId: parsed.conversationId,
              senderId: user.id,
              recipientId: member.user_id,
              messageType: message.message_type,
              sentAt: message.sent_at.toISOString(),
            });

            return member.user_id;
          }),
        ).then((recipientIds) =>
          recipientIds.filter(
            (recipientId): recipientId is string => recipientId !== null,
          ),
        );

        io.to(parsed.conversationId).emit('message:new', {
          message,
          statuses,
        });

        if (callback) {
          callback({
            data: {
              message,
              statuses,
              offlineRecipients,
            },
          });
        }
      } catch (err) {
        const message =
          err instanceof AppError
            ? err.message
            : err instanceof z.ZodError
              ? 'Invalid message payload'
              : 'Failed to send message';

        console.error(`message:send error — ${message}`);

        if (callback) {
          callback({ error: message });
        }
      }
    },
  );

  socket.on(
    'message:status',
    async (payload: unknown, callback?: SocketCallback) => {
      try {
        const parsed = messageStatusSchema.parse(payload);

        const isMember = await conversationMembersModel.isMember(
          parsed.conversationId,
          user.id,
        );

        if (!isMember) {
          throw new AppError('You are not a member of this conversation', 403);
        }

        const existingMessage = await messagesModel.findById(parsed.messageId);

        if (
          !existingMessage ||
          existingMessage.conversation_id !== parsed.conversationId
        ) {
          throw new AppError('Message not found', 404);
        }

        const message =
          parsed.status === 'read'
            ? await messageStatusModel.markRead(parsed.messageId, user.id)
            : await messageStatusModel.markDelivered(parsed.messageId, user.id);

        if (!message) {
          throw new AppError('Message status not found', 404);
        }

        io.to(parsed.conversationId).emit('message:status', {
          messageId: parsed.messageId,
          userId: user.id,
          status: parsed.status,
        });

        if (callback) {
          callback({ data: message });
        }
      } catch (err) {
        const message =
          err instanceof AppError
            ? err.message
            : err instanceof z.ZodError
              ? 'Invalid status payload'
              : 'Failed to update message status';

        console.error(`message:status error — ${message}`);

        if (callback) {
          callback({ error: message });
        }
      }
    },
  );
};