import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { redisClient, redisSubscriber } from './redis';
import type { Server as HTTPServer } from 'http';

export let io: Server;

export const initSocket = (httpServer: HTTPServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Attach Redis adapter for cross-instance routing
  io.adapter(createAdapter(redisClient, redisSubscriber));

  console.warn('Socket.io server initialised');

  return io;
};
