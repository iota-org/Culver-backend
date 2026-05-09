import { Socket } from 'socket.io';
import { AppError } from '../../middleware/errorHandler';
import { conversationMembersModel } from '../../db/models/conversation-members.model';

export const registerConversationHandlers = (socket: Socket): void => {
  const user = socket.data.user;

  // Client emits this when they open a conversation
  socket.on(
    'conversation:join',
    async (conversationId: string, callback?: (err?: string) => void) => {
      try {
        if (!conversationId) {
          throw new AppError('conversationId is required', 400);
        }

        // Verify the user is actually a member of this conversation
        const isMember = await conversationMembersModel.isMember(
          conversationId,
          user.id,
        );

        if (!isMember) {
          throw new AppError('You are not a member of this conversation', 403);
        }

        // Join the Socket.io room for this conversation
        await socket.join(conversationId);

        console.warn(
          `User ${user.id} joined conversation room: ${conversationId}`,
        );

        // Acknowledge the client that they successfully joined
        if (callback) callback();
      } catch (err) {
        const message =
          err instanceof AppError ? err.message : 'Failed to join conversation';
        console.error(`conversation:join error — ${message}`);
        if (callback) callback(message);
      }
    },
  );

  // Client emits conversation leave when they close or leave a conversation
  socket.on(
    'conversation:leave',
    async (conversationId: string, callback?: (err?: string) => void) => {
      try {
        if (!conversationId) {
          throw new AppError('conversationId is required', 400);
        }

        await socket.leave(conversationId);

        console.warn(
          `User ${user.id} left conversation room: ${conversationId}`,
        );

        if (callback) callback();
      } catch (err) {
        const message =
          err instanceof AppError
            ? err.message
            : 'Failed to leave conversation';
        console.error(`conversation:leave error — ${message}`);
        if (callback) callback(message);
      }
    },
  );
};
