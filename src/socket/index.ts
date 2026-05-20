import { Server, Socket } from 'socket.io';
import { socketAuth } from './middleware/socketAuth';
import { registerConnection, removeConnection } from './registry';
import { registerConversationHandlers } from './handlers/conversationHandlers';
import { registerTypingHandlers } from './handlers/typingHandlers';
import { registerMessageHandlers } from './handlers/messageHandlers';

export const registerSocketHandlers = (io: Server): void => {
  io.use(socketAuth);

  io.on('connection', async (socket: Socket) => {
    const user = socket.data.user;

    console.warn(`User connected: ${user.id} (${socket.id})`);

    await registerConnection(user.id, socket.id);

    //registering handlers for the socket
    registerConversationHandlers(socket);
    registerTypingHandlers(socket);
    registerMessageHandlers(io, socket);

    socket.on('disconnect', async () => {
      console.warn(`User disconnected: ${user.id} (${socket.id})`);
      await removeConnection(user.id);
    });
  });
};
