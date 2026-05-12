import { Socket } from 'socket.io';
// import { io } from '../..';

export const registerTypingHandlers = (socket: Socket): void => {
  const user = socket.data.user;

  socket.on('typing:start', (conversationId: string) => {
    if (!conversationId) return;

    // Broadcast to everyone in the room EXCEPT the sender
    //switched to socket.to() to avoid sending the typing indicator back to the user who is typing
    socket.to(conversationId).emit('typing:indicator', {
      conversationId,
      userId: user.id,
      name: user.name,
      isTyping: true,
    });
  });

  socket.on('typing:stop', (conversationId: string) => {
    if (!conversationId) return;

    socket.to(conversationId).emit('typing:indicator', {
      conversationId,
      userId: user.id,
      name: user.name,
      isTyping: false,
    });
  });
};
