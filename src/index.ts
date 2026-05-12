import './config/env';
import http from 'http';
import app from './app';
import { initSocket } from './config/socket';
import { registerSocketHandlers } from './socket';

const PORT = process.env.PORT || 3000;

// Create HTTP server and initialize Socket.io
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
