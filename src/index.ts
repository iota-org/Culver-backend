import './config/env';
import http from 'http';
import app from './app';
import { initSocket } from './config/socket';
// import { redisClient, redisSubscriber } from './config/redis';
import { registerSocketHandlers } from './socket/index';
import './queues/notification.worker';

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer(app);
const io = initSocket(httpServer);

registerSocketHandlers(io);

const start = async (): Promise<void> => {
  try {
    httpServer.listen(PORT, () => {
      console.warn(`Server running on port ${PORT}`);
      console.warn(`Socket.io ready`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

export { io };

start();
